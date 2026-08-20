import { create } from 'zustand';

/**
 * WebSocket 连接状态管理
 */
const useSocketStore = create((set, get) => ({
  // 连接状态
  connected: false,
  socketId: null,

  // 日志
  logs: [],

  // 设置连接状态
  setConnected: (connected, socketId = null) => {
    set({ connected, socketId });
  },

  // 添加日志
  addLog: (log) => {
    const logs = get().logs;
    const newLog = {
      id: Date.now(),
      timestamp: new Date().toISOString(),
      ...log
    };
    // 保留最新的 100 条日志
    const newLogs = [...logs, newLog].slice(-100);
    set({ logs: newLogs });
  },

  // 清空日志
  clearLogs: () => {
    set({ logs: [] });
  }
}));

export default useSocketStore;
