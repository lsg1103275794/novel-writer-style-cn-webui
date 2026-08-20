/**
 * Claude Code WebSocket 路由
 * 处理 Claude CLI 的实时执行和输出流
 */

const WebSocket = require('ws');
const { getClaudeExecutor } = require('../services/claude-executor');
const path = require('path');

/**
 * 设置 Claude WebSocket 服务
 * @param {http.Server} server - HTTP 服务器实例
 * @param {string} projectsDir - 项目目录路径
 */
function setupClaudeWebSocket(server, projectsDir) {
  // 使用 noServer 模式，手动处理升级请求
  const wss = new WebSocket.Server({ noServer: true });

  const executor = getClaudeExecutor();

  console.log('[Claude WS] WebSocket server initialized at /ws/claude');

  // 处理 HTTP 升级请求
  server.on('upgrade', (request, socket, head) => {
    const pathname = new URL(request.url, `http://${request.headers.host}`).pathname;
    
    // 只处理 /ws/claude 路径
    if (pathname === '/ws/claude') {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
    // 其他路径（如 /socket.io/）由 Socket.IO 处理
  });

  wss.on('connection', (ws, req) => {
    const clientId = `client-${Date.now()}`;
    console.log(`[Claude WS] Client connected: ${clientId}`);

    // 当前会话 ID
    let currentSessionId = null;

    // 发送消息的辅助函数
    const send = (type, data) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type, ...data, timestamp: Date.now() }));
      }
    };

    // 处理客户端消息
    ws.on('message', async (message) => {
      try {
        const request = JSON.parse(message.toString());
        console.log(`[Claude WS] Received request:`, request);

        const { 
          command_type,      // execute | continue | resume | cancel | check
          project_name,      // 项目名称
          project_path,      // 项目路径（可选，优先使用）
          prompt,            // 斜杠命令或提示
          model,             // 模型名称
          session_id         // 会话 ID（用于恢复）
        } = request;

        // 处理不同的命令类型
        switch (command_type) {
          case 'check':
            // 检查 Claude CLI 可用性
            const checkResult = await executor.checkClaudeAvailable();
            send('check_result', checkResult);
            break;

          case 'execute':
          case 'continue':
          case 'resume':
            // 确定项目路径
            let resolvedPath = project_path;
            if (!resolvedPath && project_name) {
              // 如果 project_name 是绝对路径，直接使用
              if (path.isAbsolute(project_name)) {
                resolvedPath = project_name;
              } else {
                // 否则，拼接到 projects 目录
                resolvedPath = path.join(projectsDir, project_name);
              }
            }

            if (!resolvedPath) {
              send('error', { message: 'Project path or name required', fatal: true });
              return;
            }

            if (!prompt) {
              send('error', { message: 'Prompt required', fatal: true });
              return;
            }

            // 确保项目目录存在
            const fs = require('fs');
            if (!fs.existsSync(resolvedPath)) {
              fs.mkdirSync(resolvedPath, { recursive: true });
              console.log(`[Claude WS] Created project directory: ${resolvedPath}`);
            }

            console.log(`[Claude WS] Executing in: ${resolvedPath}`);
            console.log(`[Claude WS] Prompt: ${prompt}`);

            // 执行 Claude 命令（使用 resolvedPath 作为工作目录）
            currentSessionId = await executor.execute({
              projectPath: resolvedPath,
              workingDirectory: resolvedPath, // 明确指定工作目录
              prompt,
              model: model || 'claude-sonnet-4-5-20250929',
              sessionId: command_type === 'resume' ? session_id : null
            });

            // 发送开始消息
            send('start', {
              sessionId: currentSessionId,
              message: 'Claude execution started',
              projectPath: resolvedPath,
              prompt: prompt.substring(0, 100)
            });

            // 设置事件监听器
            const outputHandler = (data) => {
              if (data.sessionId === currentSessionId) {
                send('output', { 
                  sessionId: data.sessionId,
                  content: data.content 
                });
              }
            };

            const errorHandler = (data) => {
              if (data.sessionId === currentSessionId) {
                send('error', {
                  sessionId: data.sessionId,
                  content: data.content,
                  fatal: data.fatal
                });
              }
            };

            const completeHandler = (data) => {
              if (data.sessionId === currentSessionId) {
                send('complete', {
                  sessionId: data.sessionId,
                  status: data.status,
                  exitCode: data.exitCode,
                  duration: data.duration
                });

                // 清理监听器
                executor.off('output', outputHandler);
                executor.off('error', errorHandler);
                executor.off('complete', completeHandler);
                executor.off('cancelled', cancelledHandler);
              }
            };

            const cancelledHandler = (data) => {
              if (data.sessionId === currentSessionId) {
                send('cancelled', {
                  sessionId: data.sessionId,
                  message: 'Execution cancelled'
                });

                // 清理监听器
                executor.off('output', outputHandler);
                executor.off('error', errorHandler);
                executor.off('complete', completeHandler);
                executor.off('cancelled', cancelledHandler);
              }
            };

            executor.on('output', outputHandler);
            executor.on('error', errorHandler);
            executor.on('complete', completeHandler);
            executor.on('cancelled', cancelledHandler);
            break;

          case 'cancel':
            // 取消执行
            const cancelSessionId = session_id || currentSessionId;
            if (cancelSessionId) {
              const cancelled = executor.cancel(cancelSessionId);
              send('cancel_result', {
                sessionId: cancelSessionId,
                success: cancelled
              });
            } else {
              send('error', { message: 'No session to cancel' });
            }
            break;

          case 'status':
            // 获取会话状态
            const statusSessionId = session_id || currentSessionId;
            if (statusSessionId) {
              const session = executor.getSession(statusSessionId);
              send('status', { session });
            } else {
              send('error', { message: 'No session specified' });
            }
            break;

          case 'list':
            // 列出运行中的会话
            const running = executor.getRunningSessions();
            send('list', { sessions: running });
            break;

          default:
            send('error', { message: `Unknown command type: ${command_type}` });
        }

      } catch (error) {
        console.error(`[Claude WS] Error processing message:`, error);
        send('error', { 
          message: error.message,
          fatal: true
        });
      }
    });

    // 处理连接关闭
    ws.on('close', () => {
      console.log(`[Claude WS] Client disconnected: ${clientId}`);
      
      // 可选：取消当前会话
      // if (currentSessionId) {
      //   executor.cancel(currentSessionId);
      // }
    });

    // 处理错误
    ws.on('error', (error) => {
      console.error(`[Claude WS] WebSocket error:`, error);
    });

    // 发送欢迎消息
    send('connected', {
      message: 'Connected to Claude WebSocket',
      clientId
    });
  });

  // 定期清理旧会话
  setInterval(() => {
    executor.cleanup(3600000); // 1小时
  }, 600000); // 每10分钟

  return wss;
}

module.exports = { setupClaudeWebSocket };
