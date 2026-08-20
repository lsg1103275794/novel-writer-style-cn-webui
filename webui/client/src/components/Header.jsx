import { useRef } from 'react';
import useThemeStore from '../stores/themeStore';
import useSocketStore from '../stores/socketStore';
import useWorkflowStore from '../stores/workflowStore';

/**
 * Header 组件
 * 包含 Logo、标题、连接状态和主题切换
 */
function Header() {
  const { theme, toggleTheme } = useThemeStore();
  const { connected } = useSocketStore();
  const { importWorkflow, getProgress } = useWorkflowStore();
  const isDark = theme === 'dark';
  const fileInputRef = useRef(null);
  const progress = getProgress();

  // 导入工作流
  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const data = JSON.parse(event.target.result);
          if (importWorkflow(data)) {
            alert('工作流导入成功！');
          } else {
            alert('导入失败：无效的工作流数据');
          }
        } catch (err) {
          alert('导入失败：无法解析文件');
        }
      };
      reader.readAsText(file);
    }
  };

  return (
    <header className={`
      fixed top-0 left-0 right-0 z-50 h-14
      ${isDark ? 'bg-dark-surface/80' : 'bg-light-surface/80'}
      backdrop-blur-xl border-b
      ${isDark ? 'border-dark-border' : 'border-light-border'}
    `}>
      <div className="h-full px-6 flex items-center justify-between">
        {/* Logo 和标题 */}
        <div className="flex items-center space-x-3">
          <span className="text-2xl">📚</span>
          <div>
            <h1 className={`text-lg font-semibold ${isDark ? 'text-dark-text-primary' : 'text-light-text-primary'}`}>
              Novel Writer Style CN
            </h1>
            <p className={`text-xs ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
              风格学习工作流
            </p>
          </div>
        </div>

        {/* 中间进度指示 */}
        <div className="hidden md:flex items-center space-x-3">
          <div className={`w-32 h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-dark-elevated' : 'bg-light-bg'}`}>
            <div
              className="h-full bg-accent-blue transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className={`text-xs ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
            {progress}%
          </span>
        </div>

        {/* 右侧控制 */}
        <div className="flex items-center space-x-3">
          {/* 导入按钮 */}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImport}
            accept=".json"
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className={`
              px-3 py-1.5 rounded-lg text-xs font-medium transition-colors
              ${isDark ? 'bg-dark-elevated hover:bg-dark-border text-dark-text-secondary' : 'bg-light-bg hover:bg-light-border text-light-text-secondary'}
            `}
            title="导入工作流"
          >
            📥 导入
          </button>

          {/* 连接状态 */}
          <ConnectionStatus connected={connected} isDark={isDark} />

          {/* 主题切换 */}
          <button
            onClick={toggleTheme}
            className={`
              p-2 rounded-lg transition-all duration-200
              ${isDark ? 'hover:bg-dark-elevated' : 'hover:bg-light-border'}
            `}
            title={isDark ? '切换到亮色模式' : '切换到黑暗模式'}
          >
            {isDark ? (
              <SunIcon className="w-5 h-5 text-dark-text-secondary" />
            ) : (
              <MoonIcon className="w-5 h-5 text-light-text-secondary" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}

/**
 * 连接状态指示器
 */
function ConnectionStatus({ connected, isDark }) {
  return (
    <div className={`
      flex items-center space-x-2 px-3 py-1.5 rounded-lg
      ${isDark ? 'bg-dark-elevated' : 'bg-light-bg'}
    `}>
      <div className={`
        w-2 h-2 rounded-full
        ${connected ? 'bg-accent-green animate-pulse' : 'bg-accent-red'}
      `} />
      <span className={`text-xs ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
        {connected ? '服务已连接' : '服务未连接'}
      </span>
    </div>
  );
}

/**
 * 太阳图标
 */
function SunIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
      />
    </svg>
  );
}

/**
 * 月亮图标
 */
function MoonIcon({ className }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
        d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
      />
    </svg>
  );
}

export default Header;
