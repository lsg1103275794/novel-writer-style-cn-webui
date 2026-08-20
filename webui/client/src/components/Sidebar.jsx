import { useState } from 'react';
import useThemeStore from '../stores/themeStore';
import useWorkflowStore from '../stores/workflowStore';

/**
 * 侧边栏组件
 * 显示 6 步工作流进度
 */
function Sidebar() {
  const { theme } = useThemeStore();
  const {
    steps,
    currentStep,
    stepStatus,
    setCurrentStep,
    metadata,
    getProgress,
    resetWorkflow,
    exportWorkflow,
    setWorkflowName
  } = useWorkflowStore();
  const isDark = theme === 'dark';
  const progress = getProgress();

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(metadata.name);

  const handleSaveName = () => {
    setWorkflowName(editName);
    setIsEditing(false);
  };

  const handleExport = () => {
    const data = exportWorkflow();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `workflow-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <aside className={`
      w-64 h-full overflow-y-auto flex flex-col
      ${isDark ? 'bg-dark-surface' : 'bg-light-surface'}
      border-r ${isDark ? 'border-dark-border' : 'border-light-border'}
    `}>
      {/* 工作流信息 */}
      <div className={`p-4 border-b ${isDark ? 'border-dark-border' : 'border-light-border'}`}>
        {isEditing ? (
          <div className="flex items-center space-x-2">
            <input
              type="text"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className={`
                flex-1 px-2 py-1 text-sm rounded
                ${isDark ? 'bg-dark-elevated text-dark-text-primary' : 'bg-light-bg text-light-text-primary'}
                border ${isDark ? 'border-dark-border' : 'border-light-border'}
                focus:outline-none focus:border-accent-blue
              `}
              onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
              autoFocus
            />
            <button
              onClick={handleSaveName}
              className="text-accent-blue text-sm"
            >
              ✓
            </button>
          </div>
        ) : (
          <div
            className="cursor-pointer group"
            onClick={() => setIsEditing(true)}
          >
            <h3 className={`text-sm font-medium ${isDark ? 'text-dark-text-primary' : 'text-light-text-primary'}`}>
              {metadata.name}
              <span className="ml-2 opacity-0 group-hover:opacity-50 text-xs">✏️</span>
            </h3>
          </div>
        )}

        {/* 进度条 */}
        <div className="mt-3">
          <div className="flex justify-between text-xs mb-1">
            <span className={isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}>
              进度
            </span>
            <span className={isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}>
              {progress}%
            </span>
          </div>
          <div className={`h-2 rounded-full overflow-hidden ${isDark ? 'bg-dark-elevated' : 'bg-light-bg'}`}>
            <div
              className="h-full bg-accent-blue transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* 更新时间 */}
        {metadata.updatedAt && (
          <p className={`text-xs mt-2 ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
            更新于: {new Date(metadata.updatedAt).toLocaleString('zh-CN')}
          </p>
        )}
      </div>

      {/* 步骤列表 */}
      <div className="flex-1 p-4 overflow-y-auto">
        <h2 className={`text-xs font-medium mb-3 uppercase tracking-wider ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
          工作流步骤
        </h2>

        <nav className="space-y-2">
          {steps.map((step) => (
            <StepItem
              key={step.id}
              step={step}
              isActive={currentStep === step.id}
              status={stepStatus[step.id]}
              onClick={() => setCurrentStep(step.id)}
              isDark={isDark}
            />
          ))}
        </nav>
      </div>

      {/* 底部操作 */}
      <div className={`
        p-4 border-t space-y-2
        ${isDark ? 'border-dark-border bg-dark-surface' : 'border-light-border bg-light-surface'}
      `}>
        <button
          className={`
            w-full px-3 py-2 rounded-lg text-sm font-medium transition-colors
            ${isDark ? 'bg-dark-elevated hover:bg-dark-border text-dark-text-primary' : 'bg-light-bg hover:bg-light-border text-light-text-primary'}
          `}
          onClick={handleExport}
        >
          📤 导出工作流
        </button>
        <button
          className={`
            w-full px-3 py-2 rounded-lg text-sm font-medium transition-colors
            ${isDark ? 'hover:bg-accent-red/20 text-accent-red' : 'hover:bg-red-50 text-accent-red'}
          `}
          onClick={() => {
            if (confirm('确定要重置工作流吗？所有数据将丢失。')) {
              resetWorkflow();
            }
          }}
        >
          🔄 重置工作流
        </button>
      </div>
    </aside>
  );
}

/**
 * 步骤项组件
 */
function StepItem({ step, isActive, status, onClick, isDark }) {
  const statusConfig = {
    pending: {
      color: 'bg-gray-500',
      ring: ''
    },
    active: {
      color: 'bg-accent-blue',
      ring: 'ring-2 ring-accent-blue/30 animate-pulse'
    },
    completed: {
      color: 'bg-accent-green',
      ring: ''
    },
    error: {
      color: 'bg-accent-red',
      ring: 'ring-2 ring-accent-red/30'
    }
  };

  const config = statusConfig[status] || statusConfig.pending;

  return (
    <button
      onClick={onClick}
      className={`
        w-full p-3 rounded-xl text-left transition-all duration-200
        ${isActive
          ? isDark
            ? 'bg-dark-elevated border border-accent-blue/50 shadow-lg shadow-accent-blue/10'
            : 'bg-blue-50 border border-accent-blue/50 shadow-lg shadow-accent-blue/10'
          : isDark
            ? 'hover:bg-dark-elevated'
            : 'hover:bg-light-border/50'
        }
      `}
    >
      <div className="flex items-start space-x-3">
        {/* 状态指示器 */}
        <div className="mt-0.5">
          <div className={`w-3 h-3 rounded-full ${config.color} ${config.ring}`} />
        </div>

        {/* 步骤信息 */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center space-x-2">
            <span className="text-base">{step.icon}</span>
            <span className={`
              text-sm font-medium truncate
              ${status === 'completed' ? 'text-accent-green' : ''}
              ${status === 'error' ? 'text-accent-red' : ''}
              ${status === 'pending' || status === 'active' ? (isDark ? 'text-dark-text-primary' : 'text-light-text-primary') : ''}
            `}>
              {step.name}
            </span>
            {step.requiresAI && (
              <span className="text-xs px-1.5 py-0.5 rounded bg-accent-purple/20 text-accent-purple">
                AI
              </span>
            )}
          </div>
          <p className={`
            text-xs mt-1 truncate
            ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}
          `}>
            {step.description}
          </p>
        </div>

        {/* 步骤编号 */}
        <div className="flex flex-col items-end">
          <span className={`
            text-xs font-mono
            ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}
          `}>
            {step.id}/6
          </span>
          {status === 'completed' && (
            <span className="text-accent-green text-xs">✓</span>
          )}
        </div>
      </div>
    </button>
  );
}

export default Sidebar;
