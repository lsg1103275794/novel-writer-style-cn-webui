const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

// Claude WebSocket 支持
const { setupClaudeWebSocket } = require('./routes/claude-ws');

const app = express();
const server = http.createServer(app);

// 项目目录路径
const projectsDir = path.join(__dirname, '../../projects');

// Socket.IO 配置
const io = socketIo(server, {
  cors: {
    origin: process.env.NODE_ENV === 'production'
      ? (process.env.ALLOWED_ORIGINS || '').split(',')
      : true, // 开发环境允许所有来源
    methods: ['GET', 'POST'],
    credentials: true
  }
});

// 中间件
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// CORS 配置
const corsOptions = {
  origin: (origin, callback) => {
    // 开发环境：允许所有 localhost
    if (process.env.NODE_ENV !== 'production') {
      if (!origin || origin.includes('localhost') || origin.includes('127.0.0.1')) {
        return callback(null, true);
      }
    }
    
    // 生产环境：检查白名单
    const allowedOrigins = (process.env.ALLOWED_ORIGINS || '').split(',');
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};

app.use(cors(corsOptions));

// 将 io 实例附加到 app，供路由使用
app.set('io', io);

// Socket.IO 连接处理
io.on('connection', (socket) => {
  console.log(`[Socket] 客户端连接: ${socket.id}`);

  socket.on('disconnect', () => {
    console.log(`[Socket] 客户端断开: ${socket.id}`);
  });

  socket.on('subscribe', (channel) => {
    socket.join(channel);
    console.log(`[Socket] ${socket.id} 订阅 ${channel}`);
  });
});

console.log('[Socket] 服务已初始化');

// 路由
const projectsRouter = require('./routes/projects');
const uploadRouter = require('./routes/upload');
const nlpRouter = require('./routes/nlp');

app.use('/api/projects', projectsRouter);
app.use('/api/upload', uploadRouter);
app.use('/api/nlp', nlpRouter);

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// 错误处理
app.use((err, req, res, next) => {
  console.error('[Server] Error:', err);
  res.status(500).json({ 
    success: false, 
    error: err.message || 'Internal server error' 
  });
});

// 设置 Claude WebSocket
setupClaudeWebSocket(server, projectsDir);

// 启动服务器
const PORT = process.env.PORT || 6988;

server.listen(PORT, () => {
  console.log('\n╔════════════════════════════════════════════════════╗');
  console.log('║     Novel Writer Style CN - WebUI Server           ║');
  console.log('╠════════════════════════════════════════════════════╣');
  console.log(`║  🚀 Server running on http://localhost:${PORT}        ║`);
  console.log('║  📡 WebSocket ready                                ║');
  console.log('║  🤖 Claude WS ready at /ws/claude                  ║');
  console.log('║  🌙 Dark Mode: Enabled                             ║');
  console.log('╚════════════════════════════════════════════════════╝\n');
});
