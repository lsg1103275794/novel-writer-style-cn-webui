/**
 * AI Provider Store
 * 管理 AI 平台状态和 Claude WebSocket 执行
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const WS_URL = `ws://${window.location.hostname}:6988/ws/claude`;

const useAIStore = create(
  persist(
    (set, get) => ({
      // WebSocket 连接
      ws: null,
      isConnected: false,
      
      // AI Provider 列表
      providers: [
        { id: 'claude-code', name: 'Claude Code', icon: '🤖', available: false },
        { id: 'gemini', name: 'Gemini CLI', icon: '✨', available: false },
        { id: 'cursor', name: 'Cursor', icon: '⚡', available: false }
      ],
      
      // 当前活动的 Provider
      activeProvider: 'claude-code',
      
      // Claude CLI 可用性
      claudeAvailable: null,
      
      // 加载状态
      loading: false,
      
      // 错误信息
      error: null,
      
      // AI 输出流
      aiOutput: '',
      
      // AI 执行状态
      aiStatus: 'idle', // idle, connecting, running, completed, error, cancelled
      
      // 当前会话 ID
      sessionId: null,

      /**
       * 连接 WebSocket
       */
      connect: () => {
        const { ws } = get();
        if (ws?.readyState === WebSocket.OPEN) {
          return;
        }

        set({ aiStatus: 'connecting' });
        console.log('[AIStore] Connecting to:', WS_URL);

        const newWs = new WebSocket(WS_URL);

        newWs.onopen = () => {
          console.log('[AIStore] Connected');
          set({ ws: newWs, isConnected: true, aiStatus: 'idle', error: null });
          // 检查 Claude CLI 可用性
          get().checkClaude();
        };

        newWs.onmessage = (event) => {
          try {
            const message = JSON.parse(event.data);
            console.log('[AIStore] Message:', message.type);
            get().handleMessage(message);
          } catch (err) {
            console.error('[AIStore] Parse error:', err);
          }
        };

        newWs.onclose = () => {
          console.log('[AIStore] Disconnected');
          set({ ws: null, isConnected: false });
          // 3秒后自动重连
          setTimeout(() => get().connect(), 3000);
        };

        newWs.onerror = (err) => {
          console.error('[AIStore] WebSocket error:', err);
          set({ error: 'WebSocket 连接错误' });
        };

        set({ ws: newWs });
      },

      /**
       * 处理 WebSocket 消息
       */
      handleMessage: (message) => {
        switch (message.type) {
          case 'connected':
            console.log('[AIStore] Server acknowledged');
            break;

          case 'check_result':
            set({ claudeAvailable: message.available });
            if (message.available) {
              // 更新 providers 可用性
              set(state => ({
                providers: state.providers.map(p => 
                  p.id === 'claude-code' ? { ...p, available: true } : p
                )
              }));
            } else {
              set({ error: `Claude CLI 不可用: ${message.error}` });
            }
            break;

          case 'start':
            set({ 
              sessionId: message.sessionId, 
              aiStatus: 'running',
              aiOutput: '',
              error: null 
            });
            break;

          case 'output':
            set(state => ({ aiOutput: state.aiOutput + message.content }));
            break;

          case 'error':
            const errorContent = message.content || message.message || '未知错误';
            if (message.fatal) {
              set({ 
                error: errorContent,
                aiStatus: 'error'
              });
            } else {
              set(state => ({ 
                aiOutput: state.aiOutput + `\n[Error] ${errorContent}\n` 
              }));
            }
            break;

          case 'complete':
            set({ 
              aiStatus: message.status === 'completed' ? 'completed' : 'error'
            });
            break;

          case 'cancelled':
            set({ aiStatus: 'cancelled' });
            break;

          case 'cancel_result':
            if (message.success) {
              set({ aiStatus: 'cancelled' });
            }
            break;
        }
      },

      /**
       * 检查 Claude CLI 可用性
       */
      checkClaude: () => {
        const { ws } = get();
        if (ws?.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ command_type: 'check' }));
        }
      },

      /**
       * 执行 Claude 命令
       */
      execute: (options) => {
        const { ws } = get();
        const { projectName, projectPath, prompt, model, workingDirectory } = options;

        if (!ws || ws.readyState !== WebSocket.OPEN) {
          set({ error: 'WebSocket 未连接' });
          return false;
        }

        if (!prompt) {
          set({ error: '请输入命令' });
          return false;
        }

        console.log('[AIStore] Executing:', { projectName, prompt, model, workingDirectory });

        ws.send(JSON.stringify({
          command_type: 'execute',
          project_name: projectName,
          project_path: workingDirectory || projectPath, // 优先使用工作目录
          prompt,
          model: model || 'claude-sonnet-4-5-20250929'
        }));

        return true;
      },

      /**
       * 取消执行
       */
      cancel: () => {
        const { ws, sessionId } = get();
        if (ws?.readyState === WebSocket.OPEN && sessionId) {
          ws.send(JSON.stringify({
            command_type: 'cancel',
            session_id: sessionId
          }));
        }
      },

      /**
       * 执行风格学习 (Step 4)
       */
      runStyleLearning: async (analysisFile, options = {}) => {
        const { execute, isConnected, claudeAvailable } = get();
        
        if (!isConnected) {
          throw new Error('WebSocket 未连接，请刷新页面');
        }
        
        if (!claudeAvailable) {
          throw new Error('Claude CLI 不可用，请确保已安装');
        }

        const prompt = `/style-learn ${analysisFile}${options.styleName ? ` --name="${options.styleName}"` : ''}`;
        
        const success = execute({
          projectPath: options.projectPath || process.cwd(),
          prompt,
          model: options.model
        });

        if (!success) {
          throw new Error(get().error || '执行失败');
        }

        return { success: true };
      },

      /**
       * 执行 AI 创作 (Step 5)
       */
      runAICreation: async (styleConfig, prompt, options = {}) => {
        const { execute, isConnected, claudeAvailable } = get();
        
        if (!isConnected) {
          throw new Error('WebSocket 未连接，请刷新页面');
        }
        
        if (!claudeAvailable) {
          throw new Error('Claude CLI 不可用，请确保已安装');
        }

        const fullPrompt = `/write-styled "${prompt}"${options.wordCount ? ` --words=${options.wordCount}` : ''}`;
        
        const success = execute({
          projectPath: options.projectPath || process.cwd(),
          prompt: fullPrompt,
          model: options.model
        });

        if (!success) {
          throw new Error(get().error || '执行失败');
        }

        return { success: true };
      },

      /**
       * 设置活动 Provider
       */
      setActive: (providerName) => {
        set({ activeProvider: providerName });
      },

      /**
       * 追加 AI 输出 (用于流式更新)
       */
      appendAIOutput: (text) => {
        set(state => ({ aiOutput: state.aiOutput + text }));
      },

      /**
       * 清空 AI 输出
       */
      clearAIOutput: () => {
        set({ aiOutput: '', aiStatus: 'idle', error: null });
      },

      /**
       * 设置 AI 状态
       */
      setAIStatus: (status) => {
        set({ aiStatus: status });
      },

      /**
       * 获取活动 Provider 对象
       */
      getActiveProviderInfo: () => {
        const { providers, activeProvider } = get();
        return providers.find(p => p.id === activeProvider);
      },

      /**
       * 检查是否有可用的 Provider
       */
      hasAvailableProvider: () => {
        const { claudeAvailable } = get();
        return claudeAvailable === true;
      }
    }),
    {
      name: 'novel-webui-ai',
      partialize: (state) => ({
        activeProvider: state.activeProvider
      })
    }
  )
);

export default useAIStore;
