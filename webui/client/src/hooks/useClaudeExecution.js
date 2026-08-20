/**
 * Claude Code 执行 Hook
 * 通过 WebSocket 与后端通信，实现斜杠命令的实时执行
 */

import { useState, useEffect, useCallback, useRef } from 'react';

const WS_URL = `ws://${window.location.hostname}:6988/ws/claude`;

export function useClaudeExecution() {
  const [isConnected, setIsConnected] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [output, setOutput] = useState('');
  const [error, setError] = useState(null);
  const [sessionId, setSessionId] = useState(null);
  const [status, setStatus] = useState('idle'); // idle | connecting | executing | completed | error | cancelled
  const [claudeAvailable, setClaudeAvailable] = useState(null);
  
  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);

  // 连接 WebSocket
  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      return;
    }

    setStatus('connecting');
    console.log('[useClaudeExecution] Connecting to:', WS_URL);

    const ws = new WebSocket(WS_URL);

    ws.onopen = () => {
      console.log('[useClaudeExecution] Connected');
      setIsConnected(true);
      setStatus('idle');
      setError(null);
    };

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        console.log('[useClaudeExecution] Message:', message.type, message);

        switch (message.type) {
          case 'connected':
            console.log('[useClaudeExecution] Server acknowledged connection');
            break;

          case 'check_result':
            setClaudeAvailable(message.available);
            if (!message.available) {
              setError(`Claude CLI 不可用: ${message.error}`);
            }
            break;

          case 'start':
            setSessionId(message.sessionId);
            setIsExecuting(true);
            setStatus('executing');
            setOutput('');
            setError(null);
            break;

          case 'output':
            setOutput(prev => prev + message.content);
            break;

          case 'error':
            const errorContent = message.content || message.message || '未知错误';
            if (message.fatal) {
              setError(errorContent);
              setStatus('error');
              setIsExecuting(false);
            } else {
              // 非致命错误，追加到输出
              setOutput(prev => prev + `\n[Error] ${errorContent}\n`);
            }
            break;

          case 'complete':
            setIsExecuting(false);
            setStatus(message.status === 'completed' ? 'completed' : 'error');
            break;

          case 'cancelled':
            setIsExecuting(false);
            setStatus('cancelled');
            break;

          case 'cancel_result':
            if (message.success) {
              setIsExecuting(false);
              setStatus('cancelled');
            }
            break;

          default:
            console.log('[useClaudeExecution] Unknown message type:', message.type);
        }
      } catch (err) {
        console.error('[useClaudeExecution] Parse error:', err);
      }
    };

    ws.onclose = () => {
      console.log('[useClaudeExecution] Disconnected');
      setIsConnected(false);
      setIsExecuting(false);
      
      // 自动重连
      reconnectTimeoutRef.current = setTimeout(() => {
        console.log('[useClaudeExecution] Attempting reconnect...');
        connect();
      }, 3000);
    };

    ws.onerror = (err) => {
      console.error('[useClaudeExecution] WebSocket error:', err);
      setError('WebSocket 连接错误');
    };

    wsRef.current = ws;
  }, []);

  // 断开连接
  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setIsConnected(false);
  }, []);

  // 检查 Claude CLI 可用性
  const checkClaude = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        command_type: 'check'
      }));
    }
  }, []);

  // 执行命令
  const execute = useCallback((options) => {
    const { projectName, projectPath, prompt, model } = options;

    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      setError('WebSocket 未连接');
      return false;
    }

    if (!prompt) {
      setError('请输入命令');
      return false;
    }

    console.log('[useClaudeExecution] Executing:', { projectName, prompt, model });

    wsRef.current.send(JSON.stringify({
      command_type: 'execute',
      project_name: projectName,
      project_path: projectPath,
      prompt,
      model: model || 'claude-sonnet-4-5-20250929'
    }));

    return true;
  }, []);

  // 取消执行
  const cancel = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN && sessionId) {
      wsRef.current.send(JSON.stringify({
        command_type: 'cancel',
        session_id: sessionId
      }));
    }
  }, [sessionId]);

  // 清除输出
  const clearOutput = useCallback(() => {
    setOutput('');
    setError(null);
    setStatus('idle');
  }, []);

  // 自动连接
  useEffect(() => {
    connect();
    return () => disconnect();
  }, [connect, disconnect]);

  // 连接后检查 Claude 可用性
  useEffect(() => {
    if (isConnected && claudeAvailable === null) {
      checkClaude();
    }
  }, [isConnected, claudeAvailable, checkClaude]);

  return {
    // 状态
    isConnected,
    isExecuting,
    output,
    error,
    sessionId,
    status,
    claudeAvailable,
    
    // 方法
    connect,
    disconnect,
    checkClaude,
    execute,
    cancel,
    clearOutput
  };
}

export default useClaudeExecution;
