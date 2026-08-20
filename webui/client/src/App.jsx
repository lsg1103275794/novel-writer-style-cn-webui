import { useEffect, useState } from 'react';
import useThemeStore from './stores/themeStore';
import useSocket from './hooks/useSocket';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import MainPanel from './components/MainPanel';
import LogConsole from './components/LogConsole';
import ToastContainer from './components/Toast';
import './App.css';

/**
 * Novel Writer Style CN - WebUI
 * 风格学习工作流可视化界面
 */
function App() {
  const { theme, initTheme } = useThemeStore();
  const isDark = theme === 'dark';

  // 项目管理状态
  const [projectName, setProjectName] = useState(
    localStorage.getItem('currentProject') || 'test-project'
  );

  // 初始化 WebSocket 连接
  useSocket();

  // 初始化主题
  useEffect(() => {
    initTheme();
  }, [initTheme]);

  // 处理项目切换
  const handleProjectChange = (name) => {
    setProjectName(name);
    localStorage.setItem('currentProject', name);
    // 触发全局事件，通知其他组件项目已切换
    window.dispatchEvent(new CustomEvent('projectChanged', { detail: name }));
  };

  return (
    <div className={`h-screen flex flex-col ${isDark ? 'dark' : 'light'}`}>
      {/* 顶部导航 */}
      <Header />

      {/* 项目选择器 */}
      <div className={`px-6 py-3 border-b ${isDark ? 'bg-dark-surface border-dark-border' : 'bg-light-surface border-light-border'}`}>
        <div className="flex items-center space-x-3">
          <label className={`text-sm font-medium ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
            当前项目:
          </label>
          <input
            type="text"
            value={projectName}
            onChange={(e) => handleProjectChange(e.target.value)}
            className={`
              px-3 py-1.5 rounded-lg text-sm
              ${isDark ? 'bg-dark-elevated text-dark-text-primary' : 'bg-white text-light-text-primary'}
              border ${isDark ? 'border-dark-border' : 'border-light-border'}
              focus:outline-none focus:border-accent-blue
            `}
            placeholder="项目名称"
          />
          <span className={`text-xs ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
            (项目将自动创建在 webui/projects/ 目录)
          </span>
        </div>
      </div>

      {/* 主内容区域 */}
      <div className="flex flex-1 pt-14 overflow-hidden">
        {/* 左侧边栏 - 工作流步骤 */}
        <Sidebar />

        {/* 中间主面板 */}
        <MainPanel />

        {/* 右侧日志面板 */}
        <div className="w-80">
          <LogConsole />
        </div>
      </div>

      {/* Toast 通知 */}
      <ToastContainer />
    </div>
  );
}

export default App;
