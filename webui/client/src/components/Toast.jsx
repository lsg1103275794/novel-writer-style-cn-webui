import { useState, useEffect, useCallback } from 'react';
import { create } from 'zustand';
import useThemeStore from '../stores/themeStore';

/**
 * Toast Store - 管理全局通知状态
 */
export const useToastStore = create((set) => ({
  toasts: [],
  addToast: (toast) => {
    const id = Date.now();
    set((state) => ({
      toasts: [...state.toasts, { id, ...toast }]
    }));
    // 自动移除
    setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id)
      }));
    }, toast.duration || 3000);
    return id;
  },
  removeToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id)
    }));
  },
  clearAll: () => set({ toasts: [] })
}));

/**
 * 单个 Toast 组件
 */
function ToastItem({ toast, onClose }) {
  const { theme } = useThemeStore();
  const isDark = theme === 'dark';

  const icons = {
    success: '✓',
    error: '✕',
    warning: '⚠',
    info: 'ℹ'
  };

  return (
    <div
      className={`
        toast ${isDark ? 'dark' : 'light'} ${toast.type || 'info'}
        flex items-center space-x-3 min-w-[280px] max-w-[400px]
      `}
    >
      <span className={`
        flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-sm font-bold
        ${toast.type === 'success' ? 'bg-accent-green/20 text-accent-green' :
          toast.type === 'error' ? 'bg-accent-red/20 text-accent-red' :
          toast.type === 'warning' ? 'bg-accent-orange/20 text-accent-orange' :
          'bg-accent-blue/20 text-accent-blue'}
      `}>
        {icons[toast.type] || icons.info}
      </span>
      <div className="flex-1 min-w-0">
        {toast.title && (
          <p className={`text-sm font-medium ${isDark ? 'text-dark-text-primary' : 'text-light-text-primary'}`}>
            {toast.title}
          </p>
        )}
        <p className={`text-sm ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'} truncate`}>
          {toast.message}
        </p>
      </div>
      <button
        onClick={() => onClose(toast.id)}
        className={`
          flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center
          ${isDark ? 'hover:bg-dark-border text-dark-text-tertiary' : 'hover:bg-light-border text-light-text-tertiary'}
          transition-colors
        `}
      >
        ×
      </button>
    </div>
  );
}

/**
 * Toast 容器组件
 */
function ToastContainer() {
  const { toasts, removeToast } = useToastStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2">
      {toasts.map((toast) => (
        <ToastItem
          key={toast.id}
          toast={toast}
          onClose={removeToast}
        />
      ))}
    </div>
  );
}

/**
 * useToast Hook - 便捷使用 Toast
 */
export function useToast() {
  const { addToast, removeToast, clearAll } = useToastStore();

  const toast = useCallback((message, options = {}) => {
    return addToast({ message, ...options });
  }, [addToast]);

  const success = useCallback((message, options = {}) => {
    return addToast({ message, type: 'success', ...options });
  }, [addToast]);

  const error = useCallback((message, options = {}) => {
    return addToast({ message, type: 'error', ...options });
  }, [addToast]);

  const warning = useCallback((message, options = {}) => {
    return addToast({ message, type: 'warning', ...options });
  }, [addToast]);

  const info = useCallback((message, options = {}) => {
    return addToast({ message, type: 'info', ...options });
  }, [addToast]);

  return {
    toast,
    success,
    error,
    warning,
    info,
    remove: removeToast,
    clearAll
  };
}

export default ToastContainer;
