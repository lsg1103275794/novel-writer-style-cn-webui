import { useState, useRef, useEffect } from 'react';
import useThemeStore from '../stores/themeStore';
import useSocketStore from '../stores/socketStore';

/**
 * 日志控制台组件
 * 显示实时操作日志
 */
function LogConsole() {
  const { theme } = useThemeStore();
  const { logs, clearLogs } = useSocketStore();
  const isDark = theme === 'dark';

  const [filter, setFilter] = useState('all'); // all, info, success, warning, error
  const [searchTerm, setSearchTerm] = useState('');
  const [autoScroll, setAutoScroll] = useState(true);
  const logContainerRef = useRef(null);

  // 过滤日志
  const filteredLogs = logs.filter(log => {
    if (filter !== 'all' && log.type !== filter) return false;
    if (searchTerm && !log.message.toLowerCase().includes(searchTerm.toLowerCase())) return false;
    return true;
  });

  // 自动滚动到底部
  useEffect(() => {
    if (autoScroll && logContainerRef.current) {
      logContainerRef.current.scrollTop = logContainerRef.current.scrollHeight;
    }
  }, [logs, autoScroll]);

  // 导出日志
  const handleExport = () => {
    const content = logs.map(log =>
      `[${new Date(log.timestamp).toLocaleString('zh-CN')}] [${log.type.toUpperCase()}] ${log.message}`
    ).join('\n');
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `logs-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={`
      h-full flex flex-col
      ${isDark ? 'bg-dark-surface' : 'bg-light-surface'}
      border-l ${isDark ? 'border-dark-border' : 'border-light-border'}
    `}>
      {/* 头部 */}
      <div className={`
        px-4 py-3 flex items-center justify-between
        border-b ${isDark ? 'border-dark-border' : 'border-light-border'}
      `}>
        <h3 className={`text-sm font-medium ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
          执行日志 ({filteredLogs.length})
        </h3>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setAutoScroll(!autoScroll)}
            className={`
              p-1 rounded text-xs
              ${autoScroll ? 'text-accent-blue' : (isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary')}
            `}
            title={autoScroll ? '自动滚动: 开' : '自动滚动: 关'}
          >
            {autoScroll ? '⬇️' : '⏸️'}
          </button>
          <button
            onClick={handleExport}
            className={`p-1 rounded text-xs ${isDark ? 'text-dark-text-tertiary hover:text-dark-text-secondary' : 'text-light-text-tertiary hover:text-light-text-secondary'}`}
            title="导出日志"
          >
            📥
          </button>
          <button
            onClick={clearLogs}
            className={`p-1 rounded text-xs ${isDark ? 'text-dark-text-tertiary hover:text-accent-red' : 'text-light-text-tertiary hover:text-accent-red'}`}
            title="清空日志"
          >
            🗑️
          </button>
        </div>
      </div>

      {/* 过滤器 */}
      <div className={`px-4 py-2 flex items-center space-x-2 border-b ${isDark ? 'border-dark-border' : 'border-light-border'}`}>
        {/* 类型过滤 */}
        <div className="flex space-x-1">
          {[
            { key: 'all', label: '全部' },
            { key: 'info', label: '信息', color: 'text-accent-blue' },
            { key: 'success', label: '成功', color: 'text-accent-green' },
            { key: 'warning', label: '警告', color: 'text-accent-orange' },
            { key: 'error', label: '错误', color: 'text-accent-red' }
          ].map(item => (
            <button
              key={item.key}
              onClick={() => setFilter(item.key)}
              className={`
                px-2 py-0.5 text-xs rounded transition-colors
                ${filter === item.key
                  ? (isDark ? 'bg-dark-elevated' : 'bg-light-bg') + ' ' + (item.color || '')
                  : isDark ? 'text-dark-text-tertiary hover:text-dark-text-secondary' : 'text-light-text-tertiary hover:text-light-text-secondary'
                }
              `}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* 搜索框 */}
      <div className={`px-4 py-2 border-b ${isDark ? 'border-dark-border' : 'border-light-border'}`}>
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="搜索日志..."
          className={`
            w-full px-2 py-1 text-xs rounded
            ${isDark ? 'bg-dark-elevated text-dark-text-primary placeholder-dark-text-tertiary' : 'bg-light-bg text-light-text-primary placeholder-light-text-tertiary'}
            border ${isDark ? 'border-dark-border' : 'border-light-border'}
            focus:outline-none focus:border-accent-blue
          `}
        />
      </div>

      {/* 日志列表 */}
      <div
        ref={logContainerRef}
        className="flex-1 overflow-y-auto p-2 font-mono text-xs"
      >
        {filteredLogs.length === 0 ? (
          <div className={`p-4 text-center ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
            {logs.length === 0 ? '暂无日志' : '无匹配的日志'}
          </div>
        ) : (
          filteredLogs.map((log) => (
            <LogLine key={log.id} log={log} isDark={isDark} searchTerm={searchTerm} />
          ))
        )}
      </div>

      {/* 统计信息 */}
      <div className={`
        px-4 py-2 flex justify-between text-xs
        border-t ${isDark ? 'border-dark-border' : 'border-light-border'}
      `}>
        <span className={isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}>
          总计: {logs.length} 条
        </span>
        <div className="flex space-x-3">
          <span className="text-accent-blue">
            {logs.filter(l => l.type === 'info').length} 信息
          </span>
          <span className="text-accent-green">
            {logs.filter(l => l.type === 'success').length} 成功
          </span>
          <span className="text-accent-red">
            {logs.filter(l => l.type === 'error').length} 错误
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * 单条日志
 */
function LogLine({ log, isDark, searchTerm }) {
  const typeColors = {
    info: {
      border: 'border-accent-blue',
      text: isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary',
      bg: ''
    },
    success: {
      border: 'border-accent-green',
      text: 'text-accent-green',
      bg: isDark ? 'bg-accent-green/5' : 'bg-green-50'
    },
    warning: {
      border: 'border-accent-orange',
      text: 'text-accent-orange',
      bg: isDark ? 'bg-accent-orange/5' : 'bg-orange-50'
    },
    error: {
      border: 'border-accent-red',
      text: 'text-accent-red',
      bg: isDark ? 'bg-accent-red/5' : 'bg-red-50'
    }
  };

  const colors = typeColors[log.type] || typeColors.info;

  // 格式化时间
  const time = new Date(log.timestamp).toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });

  // 高亮搜索词
  const highlightText = (text, term) => {
    if (!term) return text;
    const parts = text.split(new RegExp(`(${term})`, 'gi'));
    return parts.map((part, i) =>
      part.toLowerCase() === term.toLowerCase()
        ? <mark key={i} className="bg-accent-blue/30 text-inherit">{part}</mark>
        : part
    );
  };

  return (
    <div className={`py-1 px-2 border-l-2 ${colors.border} ${colors.bg} mb-1 rounded-r`}>
      <span className={isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}>
        [{time}]
      </span>
      <span className={`ml-2 ${colors.text}`}>
        {highlightText(log.message, searchTerm)}
      </span>
    </div>
  );
}

export default LogConsole;
