/**
 * Project Store
 * 管理项目和工作目录
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useProjectStore = create(
  persist(
    (set, get) => ({
      // 当前工作目录（相对于 projects/ 目录）
      workingDirectory: 'test-project',
      
      // 工作目录的绝对路径（由后端返回）
      workingDirectoryPath: null,
      
      // 可用的项目列表
      availableProjects: [],
      
      // 加载状态
      loading: false,
      error: null,

      /**
       * 设置工作目录
       */
      setWorkingDirectory: (directory) => {
        set({ 
          workingDirectory: directory,
          workingDirectoryPath: null // 清空，等待后端更新
        });
        
        // 通知后端更新工作目录
        get().notifyWorkingDirectoryChange(directory);
      },

      /**
       * 设置工作目录的绝对路径
       */
      setWorkingDirectoryPath: (path) => {
        set({ workingDirectoryPath: path });
      },

      /**
       * 加载可用项目列表
       */
      loadProjects: async () => {
        set({ loading: true, error: null });
        
        try {
          const response = await fetch('http://localhost:6988/api/projects');
          const data = await response.json();
          
          if (data.success) {
            set({ 
              availableProjects: data.projects,
              loading: false 
            });
          } else {
            throw new Error(data.error || '加载项目列表失败');
          }
        } catch (err) {
          set({ 
            error: err.message,
            loading: false 
          });
          console.error('[ProjectStore] Load projects error:', err);
        }
      },

      /**
       * 通知后端工作目录变更
       */
      notifyWorkingDirectoryChange: async (directory) => {
        try {
          const response = await fetch('http://localhost:6988/api/projects/set-working-directory', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ directory })
          });
          
          const data = await response.json();
          
          if (data.success) {
            set({ 
              workingDirectoryPath: data.path,
              error: null 
            });
            console.log('[ProjectStore] Working directory set to:', data.path);
          } else {
            throw new Error(data.error || '设置工作目录失败');
          }
        } catch (err) {
          set({ error: err.message });
          console.error('[ProjectStore] Set working directory error:', err);
        }
      },

      /**
       * 创建新项目
       */
      createProject: async (projectName) => {
        set({ loading: true, error: null });
        
        try {
          const response = await fetch('http://localhost:6988/api/projects/create', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: projectName })
          });
          
          const data = await response.json();
          
          if (data.success) {
            // 重新加载项目列表
            await get().loadProjects();
            
            // 切换到新项目
            set({ 
              workingDirectory: projectName,
              loading: false 
            });
            
            return true;
          } else {
            throw new Error(data.error || '创建项目失败');
          }
        } catch (err) {
          set({ 
            error: err.message,
            loading: false 
          });
          console.error('[ProjectStore] Create project error:', err);
          return false;
        }
      },

      /**
       * 获取当前工作目录的完整路径
       */
      getWorkingPath: () => {
        const { workingDirectoryPath, workingDirectory } = get();
        return workingDirectoryPath || `projects/${workingDirectory}`;
      },

      /**
       * 清除错误
       */
      clearError: () => {
        set({ error: null });
      }
    }),
    {
      name: 'novel-webui-project',
      partialize: (state) => ({
        workingDirectory: state.workingDirectory
      })
    }
  )
);

export default useProjectStore;
