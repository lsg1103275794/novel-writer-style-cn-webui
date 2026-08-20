/**
 * NLP 分析路由
 * 通过 Novel CLI 执行 NLP 分析
 */

const express = require('express');
const router = express.Router();
const path = require('path');

/**
 * POST /nlp/preprocess
 * 文本预处理
 */
router.post('/preprocess', async (req, res) => {
  const io = req.app.get('io');

  try {
    const { projectName, inputFile, outputFile } = req.body;

    if (!projectName || !inputFile) {
      return res.status(400).json({ 
        success: false, 
        error: 'Project name and input file required' 
      });
    }

    console.log(`[NLP] Preprocessing in project: ${projectName}`);
    console.log(`[NLP] Input: ${inputFile} -> Output: ${outputFile}`);

    // 获取项目管理器
    const projectsRouter = require('./projects');
    const projectManager = projectsRouter.projectManager;

    // 获取项目的 CLI 实例
    const novelCLI = projectManager.getNovelCLI(projectName);

    // 发送开始事件
    io.emit('nlp:start', {
      step: 'preprocess',
      projectName,
      inputFile,
      outputFile,
      timestamp: new Date().toISOString()
    });

    // 执行预处理
    const result = await novelCLI.preprocess(inputFile, outputFile, {
      onOutput: (text, type) => {
        io.emit('nlp:output', {
          step: 'preprocess',
          text,
          type,
          timestamp: new Date().toISOString()
        });
      }
    });

    // 发送完成事件
    io.emit('nlp:complete', {
      step: 'preprocess',
      projectName,
      success: true,
      outputFile,
      timestamp: new Date().toISOString()
    });

    res.json({
      success: true,
      outputFile,
      stdout: result.stdout
    });
  } catch (error) {
    console.error('[NLP] Preprocess error:', error);
    
    io.emit('nlp:error', {
      step: 'preprocess',
      error: error.message,
      timestamp: new Date().toISOString()
    });

    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /nlp/analyze
 * NLP 分析
 */
router.post('/analyze', async (req, res) => {
  const io = req.app.get('io');

  try {
    const { projectName, inputFile, outputFile, verbose } = req.body;

    if (!projectName || !inputFile) {
      return res.status(400).json({ 
        success: false, 
        error: 'Project name and input file required' 
      });
    }

    console.log(`[NLP] Analyzing in project: ${projectName}`);
    console.log(`[NLP] Input: ${inputFile} -> Output: ${outputFile}`);

    // 获取项目管理器
    const projectsRouter = require('./projects');
    const projectManager = projectsRouter.projectManager;

    // 获取项目的 CLI 实例
    const novelCLI = projectManager.getNovelCLI(projectName);

    // 发送开始事件
    io.emit('nlp:start', {
      step: 'analyze',
      projectName,
      inputFile,
      outputFile,
      timestamp: new Date().toISOString()
    });

    // 执行分析
    const result = await novelCLI.analyze(inputFile, outputFile, {
      verbose,
      onOutput: (text, type) => {
        io.emit('nlp:output', {
          step: 'analyze',
          text,
          type,
          timestamp: new Date().toISOString()
        });
      }
    });

    // 发送完成事件
    io.emit('nlp:complete', {
      step: 'analyze',
      projectName,
      success: true,
      outputFile,
      timestamp: new Date().toISOString()
    });

    res.json({
      success: true,
      outputFile,
      stdout: result.stdout
    });
  } catch (error) {
    console.error('[NLP] Analyze error:', error);
    
    io.emit('nlp:error', {
      step: 'analyze',
      error: error.message,
      timestamp: new Date().toISOString()
    });

    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /nlp/check-style
 * 风格一致性检测
 */
router.post('/check-style', async (req, res) => {
  const io = req.app.get('io');

  try {
    const { projectName, textFile, styleFile } = req.body;

    if (!projectName || !textFile || !styleFile) {
      return res.status(400).json({ 
        success: false, 
        error: 'Project name, text file and style file required' 
      });
    }

    console.log(`[NLP] Checking style in project: ${projectName}`);

    // 获取项目管理器
    const projectsRouter = require('./projects');
    const projectManager = projectsRouter.projectManager;

    // 获取项目的 CLI 实例
    const novelCLI = projectManager.getNovelCLI(projectName);

    // 发送开始事件
    io.emit('nlp:start', {
      step: 'check-style',
      projectName,
      textFile,
      styleFile,
      timestamp: new Date().toISOString()
    });

    // 执行检测
    const result = await novelCLI.checkStyle(textFile, styleFile, {
      onOutput: (text, type) => {
        io.emit('nlp:output', {
          step: 'check-style',
          text,
          type,
          timestamp: new Date().toISOString()
        });
      }
    });

    // 发送完成事件
    io.emit('nlp:complete', {
      step: 'check-style',
      projectName,
      success: true,
      timestamp: new Date().toISOString()
    });

    res.json({
      success: true,
      stdout: result.stdout
    });
  } catch (error) {
    console.error('[NLP] Check style error:', error);
    
    io.emit('nlp:error', {
      step: 'check-style',
      error: error.message,
      timestamp: new Date().toISOString()
    });

    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
