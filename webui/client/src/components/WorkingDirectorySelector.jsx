/**
 * 工作目录选择器组件
 * 显示在页面顶部，允许用户选择或创建工作目录
 */

import { useState, useEffect } from 'react';
import useProjectStore from '../stores/projectStore';
import useThemeStore from '../stores/themeStore';

function WorkingDirectorySelector() {
  const { theme } = useThemeStore();
  const {
    workingDirectory,
    workingDirectoryPath,
    availableProjects,
    loading,
    error,
    setWorkingDirectory,
    loadProjects,
    createProject,
    clearError
  } = useProjectStore();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [creating, setCreating] = useState(false);
  const [showCustomPathModal, setShowCustomPathModal] = useState(false);
  const [customPath, setCustomPath] = useState('');

  const isDark = theme === 'dark';

  // 组件挂载时加载项目列表
  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  // 处理创建新项目
  const handleCreateProject = async () => {
    if (!newProjectName.trim()) {
      return;
    }

    setCreating(true);
    const success = await createProject(newProjectName.trim());
    setCreating(false);

    if (success) {
      setShowCreateModal(false);
      setNewProjectName('');
    }
  };

  // 处理自定义路径
  const handleCustomPath = async () => {
    if (!customPath.trim()) {
      return;
    }

    try {
      const response = await fetch('http://localhost:6988/api/projects/set-custom-path', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: customPath.trim() })
      });

      const data = await response.json();

      if (data.success) {
        setWorkingDirectory(customPath.trim());
        setShowCustomPathModal(false);
        setCustomPath('');
        // 重新加载项目列表
        await loadProjects();
      } else {
        alert(data.error || '设置自定义路径失败');
      }
    } catch (err) {
      alert('设置自定义路径失败: ' + err.message);
    }
  };

  return (
    <>
      <div className={`
        sticky top-0 z-10 px-6 py-4 border-b
        ${isDark ? 'bg-dark-surface border-dark-border' : 'bg-light-surface border-light-border'}
      `}>
        <div className="flex items-center justify-between">
          {/* 左侧：工作目录选择 */}
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <span className="text-2xl">📁</span>
              <div>
                <label className={`text-xs font-medium ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
                  工作目录
                </label>
                <div className="flex items-center space-x-2">
                  <select
                    value={workingDirectory}
                    onChange={(e) => setWorkingDirectory(e.target.value)}
                    disabled={loading}
                    className={`
                      px-3 py-1.5 rounded-lg border font-medium
                      ${isDark 
                        ? 'bg-dark-bg border-dark-border text-dark-text-primary' 
                        : 'bg-light-bg border-light-border text-light-text-primary'}
                      ${loading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-primary-500'}
                      focus:outline-none focus:ring-2 focus:ring-primary-500
                    `}
                  >
                    {availableProjects.map(project => (
                      <option key={project.name} value={project.name}>
                        {project.name}
                      </option>
                    ))}
                  </select>

                  <button
                    onClick={() => setShowCreateModal(true)}
                    disabled={loading}
                    className={`
                      px-3 py-1.5 rounded-lg border text-sm font-medium
                      ${isDark 
                        ? 'bg-dark-bg border-dark-border text-dark-text-primary hover:bg-dark-hover' 
                        : 'bg-light-bg border-light-border text-light-text-primary hover:bg-light-hover'}
                      ${loading ? 'opacity-50 cursor-not-allowed' : ''}
                      transition-colors
                    `}
                    title="创建新项目"
                  >
                    ➕ 新建
                  </button>

                  <button
                    onClick={() => setShowCustomPathModal(true)}
                    disabled={loading}
                    className={`
                      px-3 py-1.5 rounded-lg border text-sm font-medium
                      ${isDark 
                        ? 'bg-dark-bg border-dark-border text-dark-text-primary hover:bg-dark-hover' 
                        : 'bg-light-bg border-light-border text-light-text-primary hover:bg-light-hover'}
                      ${loading ? 'opacity-50 cursor-not-allowed' : ''}
                      transition-colors
                    `}
                    title="使用自定义路径"
                  >
                    📂 浏览
                  </button>
                </div>
              </div>
            </div>

            {/* 路径显示 */}
            {workingDirectoryPath && (
              <div className={`
                px-3 py-1.5 rounded-lg text-xs font-mono
                ${isDark ? 'bg-dark-bg text-dark-text-secondary' : 'bg-light-bg text-light-text-secondary'}
              `}>
                {workingDirectoryPath}
              </div>
            )}
          </div>

          {/* 右侧：状态指示 */}
          <div className="flex items-center space-x-2">
            {loading && (
              <div className="flex items-center space-x-2">
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-primary-500 border-t-transparent"></div>
                <span className={`text-sm ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
                  加载中...
                </span>
              </div>
            )}

            {error && (
              <div className="flex items-center space-x-2">
                <span className="text-red-500 text-sm">⚠️ {error}</span>
                <button
                  onClick={clearError}
                  className="text-xs text-red-500 hover:text-red-600"
                >
                  ✕
                </button>
              </div>
            )}

            {!loading && !error && workingDirectoryPath && (
              <div className="flex items-center space-x-2">
                <span className="text-green-500 text-xl">✓</span>
                <span className={`text-sm ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
                  就绪
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 提示信息 */}
        <div className={`
          mt-2 text-xs
          ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}
        `}>
          💡 所有文件操作和 AI 命令都将在此目录下执行
        </div>
      </div>

      {/* 自定义路径模态框 */}
      {showCustomPathModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className={`
            w-full max-w-md p-6 rounded-xl shadow-2xl
            ${isDark ? 'bg-dark-surface' : 'bg-light-surface'}
          `}>
            <h3 className={`text-xl font-semibold mb-4 ${isDark ? 'text-dark-text-primary' : 'text-light-text-primary'}`}>
              使用自定义路径
            </h3>

            <div className="mb-4">
              <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
                工作目录路径
              </label>
              <input
                type="text"
                value={customPath}
                onChange={(e) => setCustomPath(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleCustomPath()}
                placeholder="D:\my-novels\project-name"
                className={`
                  w-full px-4 py-2 rounded-lg border font-mono text-sm
                  ${isDark 
                    ? 'bg-dark-bg border-dark-border text-dark-text-primary' 
                    : 'bg-light-bg border-light-border text-light-text-primary'}
                  focus:outline-none focus:ring-2 focus:ring-primary-500
                `}
                autoFocus
              />
              <p className={`mt-1 text-xs ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
                输入电脑上任意目录的绝对路径
              </p>
            </div>

            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowCustomPathModal(false);
                  setCustomPath('');
                }}
                className={`
                  px-4 py-2 rounded-lg text-sm font-medium
                  ${isDark 
                    ? 'bg-dark-bg text-dark-text-primary hover:bg-dark-hover' 
                    : 'bg-light-bg text-light-text-primary hover:bg-light-hover'}
                  transition-colors
                `}
              >
                取消
              </button>
              <button
                onClick={handleCustomPath}
                disabled={!customPath.trim()}
                className={`
                  px-4 py-2 rounded-lg text-sm font-medium text-white
                  ${!customPath.trim()
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-primary-500 hover:bg-primary-600'}
                  transition-colors
                `}
              >
                确定
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 创建项目模态框 */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
          <div className={`
            w-full max-w-md p-6 rounded-xl shadow-2xl
            ${isDark ? 'bg-dark-surface' : 'bg-light-surface'}
          `}>
            <h3 className={`text-xl font-semibold mb-4 ${isDark ? 'text-dark-text-primary' : 'text-light-text-primary'}`}>
              创建新项目
            </h3>

            <div className="mb-4">
              <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
                项目名称
              </label>
              <input
                type="text"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleCreateProject()}
                placeholder="my-novel"
                className={`
                  w-full px-4 py-2 rounded-lg border
                  ${isDark 
                    ? 'bg-dark-bg border-dark-border text-dark-text-primary' 
                    : 'bg-light-bg border-light-border text-light-text-primary'}
                  focus:outline-none focus:ring-2 focus:ring-primary-500
                `}
                autoFocus
              />
              <p className={`mt-1 text-xs ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
                使用小写字母、数字和连字符
              </p>
            </div>

            <div className="flex justify-end space-x-3">
              <button
                onClick={() => {
                  setShowCreateModal(false);
                  setNewProjectName('');
                }}
                disabled={creating}
                className={`
                  px-4 py-2 rounded-lg text-sm font-medium
                  ${isDark 
                    ? 'bg-dark-bg text-dark-text-primary hover:bg-dark-hover' 
                    : 'bg-light-bg text-light-text-primary hover:bg-light-hover'}
                  ${creating ? 'opacity-50 cursor-not-allowed' : ''}
                  transition-colors
                `}
              >
                取消
              </button>
              <button
                onClick={handleCreateProject}
                disabled={!newProjectName.trim() || creating}
                className={`
                  px-4 py-2 rounded-lg text-sm font-medium text-white
                  ${!newProjectName.trim() || creating
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-primary-500 hover:bg-primary-600'}
                  transition-colors
                `}
              >
                {creating ? '创建中...' : '创建'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default WorkingDirectorySelector;
