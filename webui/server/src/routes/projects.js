/**
 * 项目管理路由
 */

const express = require('express');
const router = express.Router();
const ProjectManager = require('../services/project-manager');

// 初始化项目管理器
const projectManager = new ProjectManager();
projectManager.init();

// 全局工作目录状态
let currentWorkingDirectory = 'test-project';
let currentWorkingDirectoryPath = null;

/**
 * GET /projects
 * 列出所有项目
 */
router.get('/', async (req, res) => {
  try {
    const projects = await projectManager.listProjects();
    res.json({ success: true, projects });
  } catch (error) {
    console.error('[Projects] List error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /projects
 * 创建新项目
 */
router.post('/', async (req, res) => {
  const io = req.app.get('io');

  try {
    const { projectName, aiPlatform, plugins } = req.body;

    if (!projectName) {
      return res.status(400).json({ success: false, error: 'Project name required' });
    }

    console.log(`[Projects] Creating project: ${projectName}`);

    // 发送开始事件
    io.emit('project:create:start', {
      projectName,
      timestamp: new Date().toISOString()
    });

    const result = await projectManager.createProject(projectName, {
      aiPlatform,
      plugins: plugins || []
    });

    // 发送完成事件
    io.emit('project:create:complete', {
      projectName,
      success: true,
      timestamp: new Date().toISOString()
    });

    res.json({ success: true, project: result });
  } catch (error) {
    console.error('[Projects] Create error:', error);
    
    io.emit('project:create:error', {
      error: error.message,
      timestamp: new Date().toISOString()
    });

    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /projects/create
 * 创建新项目（别名路由）
 */
router.post('/create', async (req, res) => {
  const { name } = req.body;
  
  if (!name) {
    return res.status(400).json({ success: false, error: '项目名称不能为空' });
  }

  // 验证项目名称格式
  if (!/^[a-z0-9-]+$/.test(name)) {
    return res.status(400).json({ 
      success: false, 
      error: '项目名称只能包含小写字母、数字和连字符' 
    });
  }

  const projectPath = projectManager.getProjectPath(name);
  
  // 检查项目是否已存在
  const fs = require('fs-extra');
  if (await fs.pathExists(projectPath)) {
    return res.status(409).json({ success: false, error: '项目已存在' });
  }

  try {
    // 创建项目目录结构
    await fs.ensureDir(projectPath);
    await fs.ensureDir(`${projectPath}/samples`);
    await fs.ensureDir(`${projectPath}/clean`);
    await fs.ensureDir(`${projectPath}/nlp`);
    await fs.ensureDir(`${projectPath}/memory/styles`);
    await fs.ensureDir(`${projectPath}/spec/styles`);
    await fs.ensureDir(`${projectPath}/.claude/commands`);

    // 创建 README
    await fs.writeFile(
      `${projectPath}/README.md`,
      `# ${name}\n\n创建时间: ${new Date().toISOString()}\n\n这是一个小说创作项目。\n`
    );

    console.log(`[Projects] Created project: ${name} at ${projectPath}`);

    res.json({ 
      success: true, 
      name,
      path: projectPath 
    });
  } catch (error) {
    console.error('[Projects] Create project error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /projects/:name
 * 获取项目信息
 */
router.get('/:name', async (req, res) => {
  try {
    const { name } = req.params;
    const info = await projectManager.getProjectInfo(name);
    res.json({ success: true, project: info });
  } catch (error) {
    console.error('[Projects] Get info error:', error);
    res.status(404).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /projects/:name
 * 删除项目
 */
router.delete('/:name', async (req, res) => {
  try {
    const { name } = req.params;
    await projectManager.deleteProject(name);
    res.json({ success: true, message: `Project "${name}" deleted` });
  } catch (error) {
    console.error('[Projects] Delete error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /projects/:name/samples
 * 列出项目的样本文件
 */
router.get('/:name/samples', async (req, res) => {
  try {
    const { name } = req.params;
    const samples = await projectManager.listSamples(name);
    res.json({ success: true, samples });
  } catch (error) {
    console.error('[Projects] List samples error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /projects/:name/nlp-files
 * 列出项目的 NLP 分析文件
 */
router.get('/:name/nlp-files', async (req, res) => {
  try {
    const { name } = req.params;
    const files = await projectManager.listNlpFiles(name);
    res.json({ success: true, files });
  } catch (error) {
    console.error('[Projects] List NLP files error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /projects/:name/files/*
 * 读取项目文件（支持嵌套路径）
 * 使用正则表达式匹配任意路径
 */
router.get(/^\/([^\/]+)\/files\/(.+)$/, async (req, res) => {
  try {
    const name = req.params[0];
    const filepath = req.params[1];
    
    const content = await projectManager.readFile(name, filepath);
    res.json({ success: true, content });
  } catch (error) {
    console.error('[Projects] Read file error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /projects/set-custom-path
 * 设置自定义工作目录（任意绝对路径）
 */
router.post('/set-custom-path', async (req, res) => {
  try {
    const { path: customPath } = req.body;
    
    if (!customPath) {
      return res.status(400).json({ success: false, error: '路径不能为空' });
    }

    // 验证路径是否存在
    const fs = require('fs-extra');
    if (!await fs.pathExists(customPath)) {
      return res.status(404).json({ success: false, error: '指定的路径不存在' });
    }

    // 验证是否为目录
    const stats = await fs.stat(customPath);
    if (!stats.isDirectory()) {
      return res.status(400).json({ success: false, error: '指定的路径不是目录' });
    }

    // 更新全局工作目录
    currentWorkingDirectory = customPath;
    currentWorkingDirectoryPath = customPath;

    console.log(`[Projects] Custom working directory set to: ${customPath}`);

    res.json({ 
      success: true, 
      directory: customPath,
      path: customPath 
    });
  } catch (error) {
    console.error('[Projects] Set custom path error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /projects/set-working-directory
 * 设置当前工作目录
 */
router.post('/set-working-directory', async (req, res) => {
  try {
    const { directory } = req.body;
    
    if (!directory) {
      return res.status(400).json({ success: false, error: '目录名称不能为空' });
    }

    const projectPath = projectManager.getProjectPath(directory);
    
    // 验证目录是否存在
    const fs = require('fs-extra');
    if (!await fs.pathExists(projectPath)) {
      return res.status(404).json({ success: false, error: '项目目录不存在' });
    }

    // 更新全局工作目录
    currentWorkingDirectory = directory;
    currentWorkingDirectoryPath = projectPath;

    console.log(`[Projects] Working directory set to: ${projectPath}`);

    res.json({ 
      success: true, 
      directory,
      path: projectPath 
    });
  } catch (error) {
    console.error('[Projects] Set working directory error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /projects/working-directory
 * 获取当前工作目录
 */
router.get('/working-directory', (req, res) => {
  res.json({
    success: true,
    directory: currentWorkingDirectory,
    path: currentWorkingDirectoryPath
  });
});

// 导出工作目录访问函数（供其他模块使用）
function getCurrentWorkingDirectory() {
  return currentWorkingDirectory;
}

function getCurrentWorkingDirectoryPath() {
  return currentWorkingDirectoryPath || projectManager.getProjectPath(currentWorkingDirectory);
}

// 导出项目管理器实例，供其他路由使用
router.projectManager = projectManager;
router.getCurrentWorkingDirectory = getCurrentWorkingDirectory;
router.getCurrentWorkingDirectoryPath = getCurrentWorkingDirectoryPath;

module.exports = router;
