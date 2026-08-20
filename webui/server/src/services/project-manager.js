/**
 * 项目管理服务
 * 管理 WebUI 创建的小说项目
 */

const path = require('path');
const fs = require('fs').promises;
const NovelCLI = require('../utils/cli-wrapper');

class ProjectManager {
  constructor(config = {}) {
    // WebUI 项目存储目录
    this.projectsDir = config.projectsDir || path.join(__dirname, '../../../projects');
    this.novelCLI = new NovelCLI();
  }

  /**
   * 初始化项目管理器
   */
  async init() {
    // 确保项目目录存在
    await fs.mkdir(this.projectsDir, { recursive: true });
    console.log(`[ProjectManager] Projects directory: ${this.projectsDir}`);
  }

  /**
   * 创建新项目
   * @param {string} projectName - 项目名称
   * @param {Object} options - 项目选项
   */
  async createProject(projectName, options = {}) {
    const { aiPlatform = 'claude', plugins = [] } = options;
    
    const projectPath = path.join(this.projectsDir, projectName);
    
    // 检查项目是否已存在
    try {
      await fs.access(projectPath);
      throw new Error(`Project "${projectName}" already exists`);
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
    }

    console.log(`[ProjectManager] Creating project: ${projectName}`);
    console.log(`[ProjectManager] AI Platform: ${aiPlatform}`);
    console.log(`[ProjectManager] Plugins: ${plugins.join(', ')}`);

    // 调用 novel init
    const args = [projectName, '--here'];
    
    if (aiPlatform) {
      args.push('--ai', aiPlatform);
    }
    
    if (plugins.length > 0) {
      args.push('--plugins', plugins.join(','));
    }

    // 创建项目目录
    await fs.mkdir(projectPath, { recursive: true });

    // 在项目目录中执行 novel init
    const novelCLI = new NovelCLI({ projectRoot: projectPath });
    const result = await novelCLI.exec('init', args, { cwd: projectPath });

    return {
      projectName,
      projectPath,
      aiPlatform,
      plugins,
      result
    };
  }

  /**
   * 列出所有项目
   */
  async listProjects() {
    try {
      const entries = await fs.readdir(this.projectsDir, { withFileTypes: true });
      const projects = [];

      for (const entry of entries) {
        if (entry.isDirectory()) {
          const projectPath = path.join(this.projectsDir, entry.name);
          const info = await this.getProjectInfo(entry.name);
          projects.push(info);
        }
      }

      return projects;
    } catch (err) {
      if (err.code === 'ENOENT') {
        return [];
      }
      throw err;
    }
  }

  /**
   * 获取项目信息
   */
  async getProjectInfo(projectName) {
    const projectPath = path.join(this.projectsDir, projectName);
    
    try {
      await fs.access(projectPath);
    } catch {
      throw new Error(`Project "${projectName}" not found`);
    }

    // 读取项目配置
    const info = {
      name: projectName,
      path: projectPath,
      exists: true
    };

    // 尝试读取 .claude/settings.json 或其他配置
    try {
      const claudeSettings = path.join(projectPath, '.claude', 'settings.json');
      const settings = JSON.parse(await fs.readFile(claudeSettings, 'utf-8'));
      info.aiPlatform = 'claude';
      info.settings = settings;
    } catch {
      // 配置文件不存在或读取失败
    }

    // 检查 samples 目录
    try {
      const samplesDir = path.join(projectPath, 'samples');
      const samples = await fs.readdir(samplesDir);
      info.samplesCount = samples.length;
    } catch {
      info.samplesCount = 0;
    }

    return info;
  }

  /**
   * 删除项目
   */
  async deleteProject(projectName) {
    const projectPath = path.join(this.projectsDir, projectName);
    
    try {
      await fs.access(projectPath);
    } catch {
      throw new Error(`Project "${projectName}" not found`);
    }

    await fs.rm(projectPath, { recursive: true, force: true });
    console.log(`[ProjectManager] Deleted project: ${projectName}`);
  }

  /**
   * 获取项目路径
   */
  getProjectPath(projectName) {
    return path.join(this.projectsDir, projectName);
  }

  /**
   * 上传文件到项目的 samples 目录
   * @param {string} projectName - 项目名称
   * @param {string} fileName - 文件名
   * @param {string} fileContent - 文件内容
   * @param {string} author - 作者/子目录名称（可选）
   */
  async uploadSample(projectName, fileName, fileContent, author = null) {
    const projectPath = this.getProjectPath(projectName);
    
    // 如果指定了作者，上传到 samples/[作者]/ 子目录
    // 否则上传到 samples/ 根目录
    const samplesDir = author 
      ? path.join(projectPath, 'samples', author)
      : path.join(projectPath, 'samples');
    
    // 确保目录存在
    await fs.mkdir(samplesDir, { recursive: true });
    
    const filePath = path.join(samplesDir, fileName);
    await fs.writeFile(filePath, fileContent, 'utf-8');
    
    // 计算相对于项目根目录的路径（CLI 规范格式）
    const relativePath = path.relative(projectPath, filePath).replace(/\\/g, '/');
    
    console.log(`[ProjectManager] Uploaded sample: ${fileName} to ${projectName} (${relativePath})`);
    
    return {
      fileName,
      path: relativePath,  // CLI 规范路径: samples/[作者]/[文件名]
      size: fileContent.length
    };
  }

  /**
   * 列出项目的样本文件（递归扫描子目录）
   */
  async listSamples(projectName) {
    const projectPath = this.getProjectPath(projectName);
    const samplesDir = path.join(projectPath, 'samples');
    
    try {
      const samples = [];
      
      // 递归读取 samples 目录
      const readDir = async (dir, prefix = '') => {
        const items = await fs.readdir(dir, { withFileTypes: true });
        
        for (const item of items) {
          const fullPath = path.join(dir, item.name);
          
          if (item.isDirectory()) {
            // 递归读取子目录
            await readDir(fullPath, `${prefix}${item.name}/`);
          } else if (item.name.endsWith('.txt') || item.name.endsWith('.md')) {
            // 只列出文本文件
            const stats = await fs.stat(fullPath);
            const relativePath = `samples/${prefix}${item.name}`;
            const pathParts = prefix.split('/').filter(p => p);
            
            samples.push({
              name: item.name,
              path: relativePath,  // CLI 规范路径
              author: pathParts.length > 0 ? pathParts[0] : 'root',
              size: stats.size,
              modified: stats.mtime
            });
          }
        }
      };
      
      await readDir(samplesDir);
      return samples;
    } catch (err) {
      if (err.code === 'ENOENT') {
        return [];
      }
      throw err;
    }
  }

  /**
   * 列出项目的 NLP 分析文件
   */
  async listNlpFiles(projectName) {
    const projectPath = this.getProjectPath(projectName);
    const nlpDir = path.join(projectPath, 'nlp');
    
    try {
      const files = [];
      
      // 递归读取 nlp 目录
      const readDir = async (dir, prefix = '') => {
        const items = await fs.readdir(dir, { withFileTypes: true });
        
        for (const item of items) {
          const fullPath = path.join(dir, item.name);
          
          if (item.isDirectory()) {
            // 递归读取子目录
            await readDir(fullPath, `${prefix}${item.name}/`);
          } else if (item.name.endsWith('.json')) {
            // 只列出 JSON 文件
            const stats = await fs.stat(fullPath);
            const pathParts = `${prefix}${item.name}`.split('/');
            
            files.push({
              path: `nlp/${prefix}${item.name}`,
              author: pathParts.length > 1 ? pathParts[0] : 'unknown',
              book: item.name.replace('.json', ''),
              size: stats.size,
              modified: stats.mtime
            });
          }
        }
      };
      
      await readDir(nlpDir);
      return files;
    } catch (err) {
      if (err.code === 'ENOENT') {
        return [];
      }
      throw err;
    }
  }

  /**
   * 读取项目文件
   */
  async readFile(projectName, relativePath) {
    const projectPath = this.getProjectPath(projectName);
    const filePath = path.join(projectPath, relativePath);
    
    // 安全检查：确保文件在项目目录内
    const resolvedPath = path.resolve(filePath);
    const resolvedProjectPath = path.resolve(projectPath);
    
    if (!resolvedPath.startsWith(resolvedProjectPath)) {
      throw new Error('Access denied: file outside project directory');
    }
    
    return fs.readFile(filePath, 'utf-8');
  }

  /**
   * 获取项目的 Novel CLI 实例
   */
  getNovelCLI(projectName) {
    const projectPath = this.getProjectPath(projectName);
    return new NovelCLI({ projectRoot: projectPath });
  }
}

module.exports = ProjectManager;
