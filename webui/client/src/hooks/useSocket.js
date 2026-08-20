import { useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';
import useSocketStore from '../stores/socketStore';
import useAIStore from '../stores/aiStore';

const SOCKET_URL = 'http://localhost:6988';

/**
 * WebSocket 连接 Hook
 */
function useSocket() {
  const socketRef = useRef(null);
  const { setConnected, addLog } = useSocketStore();
  const { appendAIOutput, setAIStatus } = useAIStore();

  // 初始化连接
  useEffect(() => {
    socketRef.current = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    });

    const socket = socketRef.current;

    // 连接成功
    socket.on('connect', () => {
      console.log('[Socket] Connected:', socket.id);
      setConnected(true, socket.id);
      addLog({
        type: 'success',
        message: `WebSocket 连接成功 (${socket.id})`
      });

      // 自动订阅 AI 事件
      socket.emit('ai:subscribe');
    });

    // 欢迎消息
    socket.on('welcome', (data) => {
      console.log('[Socket] Welcome:', data);
      addLog({
        type: 'info',
        message: data.message
      });
    });

    // 断开连接
    socket.on('disconnect', (reason) => {
      console.log('[Socket] Disconnected:', reason);
      setConnected(false, null);
      addLog({
        type: 'warning',
        message: `WebSocket 断开连接: ${reason}`
      });
    });

    // 连接错误
    socket.on('connect_error', (error) => {
      console.error('[Socket] Connection error:', error);
      addLog({
        type: 'error',
        message: `连接错误: ${error.message}`
      });
    });

    // CLI 输出事件
    socket.on('cli:start', (data) => {
      addLog({
        type: 'info',
        message: `开始执行: ${data.command}`
      });
    });

    socket.on('cli:output', (data) => {
      addLog({
        type: 'info',
        message: data.data
      });
    });

    socket.on('cli:error', (data) => {
      addLog({
        type: 'error',
        message: data.data || data.error
      });
    });

    socket.on('cli:complete', (data) => {
      addLog({
        type: data.success ? 'success' : 'error',
        message: `命令完成: ${data.command} (${data.success ? '成功' : '失败'})`
      });
    });

    // AI 事件处理
    socket.on('ai:start', (data) => {
      setAIStatus('running');
      addLog({
        type: 'info',
        message: `AI 开始执行 (Step ${data.step}, ${data.provider})`
      });
    });

    socket.on('ai:output', (data) => {
      appendAIOutput(data.text);
    });

    socket.on('ai:progress', (data) => {
      if (data.type === 'output') {
        appendAIOutput(data.data);
      }
    });

    socket.on('ai:complete', (data) => {
      setAIStatus('completed');
      addLog({
        type: 'success',
        message: `AI 执行完成 (Step ${data.step})`
      });
    });

    socket.on('ai:error', (data) => {
      setAIStatus('error');
      addLog({
        type: 'error',
        message: `AI 错误: ${data.error}`
      });
    });

    // 心跳
    const heartbeat = setInterval(() => {
      if (socket.connected) {
        socket.emit('ping');
      }
    }, 30000);

    socket.on('pong', () => {
      // 心跳响应
    });

    // 清理
    return () => {
      clearInterval(heartbeat);
      socket.emit('ai:unsubscribe');
      socket.disconnect();
    };
  }, [setConnected, addLog, appendAIOutput, setAIStatus]);

  // 发送消息
  const emit = useCallback((event, data) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit(event, data);
    }
  }, []);

  // 订阅事件
  const on = useCallback((event, callback) => {
    socketRef.current?.on(event, callback);
    return () => socketRef.current?.off(event, callback);
  }, []);

  return {
    socket: socketRef.current,
    emit,
    on
  };
}

export default useSocket;
