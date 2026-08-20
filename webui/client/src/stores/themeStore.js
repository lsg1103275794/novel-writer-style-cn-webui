import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * 主题状态管理
 */
const useThemeStore = create(
  persist(
    (set, get) => ({
      // 当前主题: 'dark' | 'light'
      theme: 'dark',

      // 切换主题
      toggleTheme: () => {
        const newTheme = get().theme === 'dark' ? 'light' : 'dark';
        set({ theme: newTheme });

        // 更新 body class
        if (newTheme === 'light') {
          document.body.classList.add('light');
          document.body.classList.remove('dark');
        } else {
          document.body.classList.add('dark');
          document.body.classList.remove('light');
        }
      },

      // 设置主题
      setTheme: (theme) => {
        set({ theme });
        if (theme === 'light') {
          document.body.classList.add('light');
          document.body.classList.remove('dark');
        } else {
          document.body.classList.add('dark');
          document.body.classList.remove('light');
        }
      },

      // 初始化主题 (应用保存的主题)
      initTheme: () => {
        const theme = get().theme;
        if (theme === 'light') {
          document.body.classList.add('light');
          document.body.classList.remove('dark');
        } else {
          document.body.classList.add('dark');
          document.body.classList.remove('light');
        }
      }
    }),
    {
      name: 'novel-webui-theme',
    }
  )
);

export default useThemeStore;
