/**
 * 文件上传路由
 * 上传样本文件到项目的 samples 目录
 */

const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;

// 配置 multer 存储
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    // 临时存储目录
    const uploadDir = path.join(__dirname, '../../uploads');
    await fs.mkdir(uploadDir, { recursive: true });
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // 使用原始文件名
    cb(null, Buffer.from(file.originalname, 'latin1').toString('utf8'));
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 50 * 1024 * 1024 // 50MB
  },
  fileFilter: (req, file, cb) => {
    // 只允许文本文件
    const allowedTypes = ['.txt', '.md', '.json'];
    const ext = path.extname(file.originalname).toLowerCase();
    
    if (allowedTypes.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error(`File type not allowed: ${ext}`));
    }
  }
});

/**
 * POST /upload
 * 上传文件到项目
 */
router.post('/', upload.single('file'), async (req, res) => {
  const io = req.app.get('io');

  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No file uploaded' });
    }

    const { projectName, author } = req.body;
    
    if (!projectName) {
      // 清理临时文件
      await fs.unlink(req.file.path);
      return res.status(400).json({ success: false, error: 'Project name required' });
    }

    console.log(`[Upload] File: ${req.file.originalname} to project: ${projectName}, author: ${author || 'root'}`);

    // 发送开始事件
    io.emit('upload:start', {
      fileName: req.file.originalname,
      projectName,
      author: author || null,
      size: req.file.size,
      timestamp: new Date().toISOString()
    });

    // 读取文件内容
    const fileContent = await fs.readFile(req.file.path, 'utf-8');

    // 获取项目管理器（从 projects 路由）
    const projectsRouter = require('./projects');
    const projectManager = projectsRouter.projectManager;

    // 上传到项目（遵循 CLI 规范：samples/[作者]/[文件名]）
    const result = await projectManager.uploadSample(
      projectName,
      req.file.originalname,
      fileContent,
      author || null  // 如果指定了作者，上传到子目录
    );

    // 清理临时文件
    await fs.unlink(req.file.path);

    // 发送完成事件
    io.emit('upload:complete', {
      fileName: req.file.originalname,
      projectName,
      success: true,
      timestamp: new Date().toISOString()
    });

    res.json({
      success: true,
      file: result
    });
  } catch (error) {
    console.error('[Upload] Error:', error);

    // 清理临时文件
    if (req.file) {
      try {
        await fs.unlink(req.file.path);
      } catch {}
    }

    io.emit('upload:error', {
      error: error.message,
      timestamp: new Date().toISOString()
    });

    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
