import { useState, useCallback, useEffect, useMemo } from 'react';
import useThemeStore from '../stores/themeStore';
import useWorkflowStore from '../stores/workflowStore';
import useSocketStore from '../stores/socketStore';
import useAIStore from '../stores/aiStore';
import useProjectStore from '../stores/projectStore';
import WorkingDirectorySelector from './WorkingDirectorySelector';
import { executePreprocess, executeAnalyze, executeCheckStyle, uploadSampleFile, listSampleFiles, listNlpFiles } from '../utils/api';
import {
  getPreprocessOutputPath,
  getAnalysisOutputPath,
  extractPathInfo,
  getStyleConfigPath,
  PATH_CONSTANTS
} from '../utils/paths';

/**
 * 主内容面板
 * 根据当前步骤显示相应内容
 */
function MainPanel() {
  const { theme } = useThemeStore();
  const { currentStep, steps, stepStatus, nextStep, prevStep, setStepStatus, setStepResult } = useWorkflowStore();
  const { addLog } = useSocketStore();
  const { workingDirectory } = useProjectStore(); // 使用 workingDirectory 而不是 workingDirectoryPath
  const isDark = theme === 'dark';

  const step = steps.find(s => s.id === currentStep);
  const status = stepStatus[currentStep];

  return (
    <main className={`
      flex-1 h-full overflow-y-auto
      ${isDark ? 'bg-dark-bg' : 'bg-light-bg'}
    `}>
      {/* 工作目录选择器 */}
      <WorkingDirectorySelector />

      {/* 主内容区域 */}
      <div className="p-6">
        {/* 步骤标题 */}
        <div className="mb-6 animate-fade-in">
          <div className="flex items-center space-x-3 mb-2">
            <span className="text-3xl">{step?.icon}</span>
            <div>
              <h2 className={`text-2xl font-semibold ${isDark ? 'text-dark-text-primary' : 'text-light-text-primary'}`}>
                Step {currentStep}: {step?.name}
              </h2>
              <p className={`text-sm ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
                {step?.description}
              </p>
            </div>
          </div>

          {/* 状态徽章 */}
          <StatusBadge status={status} isDark={isDark} />
        </div>

        {/* 步骤内容 */}
        <div className={`
          rounded-xl p-6 mb-6 animate-slide-up
          ${isDark ? 'bg-dark-surface border border-dark-border' : 'bg-light-surface border border-light-border'}
        `}>
          <StepContent
            step={currentStep}
            isDark={isDark}
            setStepStatus={setStepStatus}
            setStepResult={setStepResult}
            addLog={addLog}
            workingDirectory={workingDirectory} // 传递工作目录名称
          />
        </div>

        {/* 导航按钮 */}
        <div className="flex justify-between">
          <button
            onClick={prevStep}
            disabled={currentStep === 1}
            className={`
              btn ${currentStep === 1 ? 'opacity-50 cursor-not-allowed' : 'btn-secondary'}
            `}
          >
            ← 上一步
          </button>

          <button
            onClick={nextStep}
            disabled={currentStep === 6}
            className={`
              btn ${currentStep === 6 ? 'opacity-50 cursor-not-allowed' : 'btn-primary'}
            `}
          >
            下一步 →
          </button>
        </div>
      </div>
    </main>
  );
}

/**
 * 状态徽章
 */
function StatusBadge({ status, isDark }) {
  const statusConfig = {
    pending: {
      text: '待处理',
      bg: isDark ? 'bg-gray-800' : 'bg-gray-200',
      color: isDark ? 'text-gray-400' : 'text-gray-600'
    },
    active: {
      text: '执行中',
      bg: 'bg-accent-blue/20',
      color: 'text-accent-blue'
    },
    completed: {
      text: '已完成',
      bg: 'bg-accent-green/20',
      color: 'text-accent-green'
    },
    error: {
      text: '错误',
      bg: 'bg-accent-red/20',
      color: 'text-accent-red'
    }
  };

  const config = statusConfig[status] || statusConfig.pending;

  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${config.bg} ${config.color}`}>
      {status === 'active' && <span className="w-2 h-2 rounded-full bg-accent-blue animate-pulse mr-2" />}
      {config.text}
    </span>
  );
}

/**
 * 步骤内容组件
 */
function StepContent({ step, isDark, setStepStatus, setStepResult, addLog, workingDirectory }) {
  const contents = {
    1: <Step1Content isDark={isDark} workingDirectory={workingDirectory} />,
    2: <Step2Content isDark={isDark} setStepStatus={setStepStatus} setStepResult={setStepResult} addLog={addLog} workingDirectory={workingDirectory} />,
    3: <Step3Content isDark={isDark} setStepStatus={setStepStatus} setStepResult={setStepResult} addLog={addLog} workingDirectory={workingDirectory} />,
    4: <Step4Content isDark={isDark} setStepStatus={setStepStatus} setStepResult={setStepResult} addLog={addLog} workingDirectory={workingDirectory} />,
    5: <Step5Content isDark={isDark} setStepStatus={setStepStatus} setStepResult={setStepResult} addLog={addLog} workingDirectory={workingDirectory} />,
    6: <Step6Content isDark={isDark} setStepStatus={setStepStatus} setStepResult={setStepResult} addLog={addLog} workingDirectory={workingDirectory} />
  };

  return contents[step] || <div>未知步骤</div>;
}

// Step 1: 样本准备
function Step1Content({ isDark }) {
  const { inputFiles, setInputFile, setStepStatus } = useWorkflowStore();
  const { addLog } = useSocketStore();
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePath, setFilePath] = useState(inputFiles.sample || '');
  const [author, setAuthor] = useState('uploads');
  const [isUploading, setIsUploading] = useState(false);
  const [existingFiles, setExistingFiles] = useState([]);

  // 从路径提取信息
  const pathInfo = useMemo(() => extractPathInfo(filePath), [filePath]);

  // 加载已有文件列表
  useEffect(() => {
    listSampleFiles().then(res => {
      if (res.success) {
        setExistingFiles(res.files);
      }
    }).catch(() => {});
  }, []);

  const handleFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setSelectedFile(file);
    setIsUploading(true);
    addLog({ type: 'info', message: `正在上传文件: ${file.name}` });

    try {
      // 添加详细日志
      console.log('[Upload] Starting upload:', {
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type,
        author: author
      });

      // 上传文件到 samples 目录
      const result = await uploadSampleFile(file, author);
      
      console.log('[Upload] Upload result:', result);
      
      if (result.success) {
        const uploadedPath = result.file.path;
        setFilePath(uploadedPath);
        setInputFile('sample', uploadedPath);
        setStepStatus(1, 'completed');
        addLog({ type: 'success', message: `文件已上传到: ${uploadedPath}` });
        // 刷新文件列表
        const listRes = await listSampleFiles();
        if (listRes.success) {
          setExistingFiles(listRes.files);
        }
      }
    } catch (error) {
      console.error('[Upload] Upload failed:', error);
      addLog({ type: 'error', message: `上传失败: ${error.message}` });
      // 添加更详细的错误信息
      if (error.message.includes('fetch')) {
        addLog({ type: 'error', message: '提示: 请确保后端服务器正在运行 (http://localhost:6988)' });
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handlePathChange = (e) => {
    const path = e.target.value;
    setFilePath(path);
    setInputFile('sample', path);
    if (path) {
      setStepStatus(1, 'completed');
    }
  };

  const handleSelectExisting = (file) => {
    setFilePath(file.path);
    setInputFile('sample', file.path);
    setStepStatus(1, 'completed');
    addLog({ type: 'info', message: `已选择: ${file.path}` });
  };

  return (
    <div className="space-y-4">
      <p className={isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}>
        选择或上传您想要学习风格的样本文本。支持 .txt 和 .md 格式。
      </p>

      {/* CLI 路径规范提示 */}
      <div className={`p-3 rounded-lg ${isDark ? 'bg-dark-elevated' : 'bg-blue-50'}`}>
        <p className={`text-xs font-medium mb-1 ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
          📁 CLI 路径规范
        </p>
        <p className={`text-xs ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
          样本文件应放置在: <code className="text-accent-blue">{PATH_CONSTANTS.SAMPLES_DIR}/[作者]/[书名].txt</code>
        </p>
        <p className={`text-xs mt-1 ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
          示例: <code className="text-accent-blue">samples/jinyong/射雕英雄传.txt</code>
        </p>
      </div>

      {/* 作者/目录名输入 */}
      <div className="space-y-2">
        <label className={`text-sm ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
          作者/目录名称 (用于上传分类):
        </label>
        <input
          type="text"
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
          placeholder="例如: jinyong, luyao"
          className={`
            w-full p-3 rounded-lg
            ${isDark ? 'bg-dark-elevated text-dark-text-primary placeholder-dark-text-tertiary' : 'bg-light-bg text-light-text-primary placeholder-light-text-tertiary'}
            border ${isDark ? 'border-dark-border' : 'border-light-border'}
            focus:outline-none focus:border-accent-blue
          `}
        />
      </div>

      {/* 文件路径输入 */}
      <div className="space-y-2">
        <label className={`text-sm ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
          输入文件路径 (或选择已有文件):
        </label>
        <input
          type="text"
          value={filePath}
          onChange={handlePathChange}
          placeholder="例如: samples/jinyong/射雕英雄传.txt"
          className={`
            w-full p-3 rounded-lg
            ${isDark ? 'bg-dark-elevated text-dark-text-primary placeholder-dark-text-tertiary' : 'bg-light-bg text-light-text-primary placeholder-light-text-tertiary'}
            border ${isDark ? 'border-dark-border' : 'border-light-border'}
            focus:outline-none focus:border-accent-blue
          `}
        />
      </div>

      {/* 已有文件列表 */}
      {existingFiles.length > 0 && (
        <div className="space-y-2">
          <label className={`text-sm ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
            选择已有样本文件:
          </label>
          <div className={`max-h-32 overflow-y-auto rounded-lg border ${isDark ? 'border-dark-border' : 'border-light-border'}`}>
            {existingFiles.map((file, idx) => (
              <div
                key={idx}
                onClick={() => handleSelectExisting(file)}
                className={`
                  p-2 cursor-pointer text-sm flex justify-between items-center
                  ${isDark ? 'hover:bg-dark-elevated' : 'hover:bg-light-bg'}
                  ${filePath === file.path ? (isDark ? 'bg-accent-blue/20' : 'bg-blue-100') : ''}
                `}
              >
                <span className={isDark ? 'text-dark-text-primary' : 'text-light-text-primary'}>
                  {file.path}
                </span>
                <span className={`text-xs ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
                  {(file.size / 1024).toFixed(1)} KB
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 文件上传区域 */}
      <label className={`
        block border-2 border-dashed rounded-xl p-8 text-center cursor-pointer
        ${isDark ? 'border-dark-border hover:border-accent-blue/50' : 'border-light-border hover:border-accent-blue/50'}
        ${isUploading ? 'opacity-50 cursor-wait' : ''}
        transition-colors
      `}>
        <input
          type="file"
          accept=".txt,.md"
          onChange={handleFileChange}
          disabled={isUploading}
          className="hidden"
        />
        <div className="text-4xl mb-2">{isUploading ? '⏳' : '📄'}</div>
        <p className={isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}>
          {isUploading ? '上传中...' : (selectedFile ? selectedFile.name : '拖放文件到此处，或点击选择')}
        </p>
        <p className={`text-xs mt-2 ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
          文件将自动上传到 samples/{author}/ 目录
        </p>
      </label>

      {(selectedFile || filePath) && (
        <div className={`p-3 rounded-lg ${isDark ? 'bg-accent-green/10' : 'bg-green-50'}`}>
          <p className="text-accent-green text-sm">
            ✓ 已选择: {filePath || selectedFile?.name}
          </p>
          {pathInfo.author && (
            <p className={`text-xs mt-1 ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
              作者: {pathInfo.author} | 作品: {pathInfo.book}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// Step 2: 文本预处理
function Step2Content({ isDark, setStepStatus, setStepResult, addLog }) {
  const { inputFiles, setInputFile } = useWorkflowStore();
  const [inputFile, setInputFileLocal] = useState(inputFiles.sample || '');
  const [outputFile, setOutputFile] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState(null);

  // 当 store 中的样本文件更新时，自动填充
  useEffect(() => {
    if (inputFiles.sample) {
      setInputFileLocal(inputFiles.sample);
    }
  }, [inputFiles.sample]);

  // 自动计算输出路径 (遵循 CLI 规范: samples/ -> clean/)
  const computedOutputPath = useMemo(() => {
    if (outputFile) return outputFile;
    return getPreprocessOutputPath(inputFile);
  }, [inputFile, outputFile]);

  const handleExecute = useCallback(async () => {
    if (!inputFile) {
      addLog({ type: 'error', message: '请输入文件路径' });
      return;
    }

    setIsRunning(true);
    setStepStatus(2, 'active');
    addLog({ type: 'info', message: `开始预处理: ${inputFile}` });

    try {
      // 使用 CLI 兼容的输出路径
      const actualOutputFile = computedOutputPath;
      const response = await executePreprocess(inputFile, actualOutputFile || null);

      if (response.success) {
        setResult(response);
        setStepResult(2, response);
        setStepStatus(2, 'completed');
        // 保存预处理后的文件路径 (CLI 规范路径)
        const processedFile = response.outputFile || actualOutputFile;
        setInputFile('preprocessed', processedFile);
        addLog({ type: 'success', message: `预处理完成: ${processedFile}` });
      } else {
        setStepStatus(2, 'error');
        addLog({ type: 'error', message: response.error || '预处理失败' });
      }
    } catch (error) {
      setStepStatus(2, 'error');
      addLog({ type: 'error', message: error.message });
    } finally {
      setIsRunning(false);
    }
  }, [inputFile, computedOutputPath, setStepStatus, setStepResult, setInputFile, addLog]);

  return (
    <div className="space-y-4">
      <p className={isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}>
        对样本文本进行清理和规范化处理，包括去除特殊字符、统一标点等。
      </p>

      {/* CLI 路径规范提示 */}
      <div className={`p-3 rounded-lg ${isDark ? 'bg-dark-elevated' : 'bg-blue-50'}`}>
        <p className={`text-xs font-medium mb-1 ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
          📁 CLI 路径规范
        </p>
        <p className={`text-xs ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
          预处理输出: <code className="text-accent-blue">{PATH_CONSTANTS.SAMPLES_DIR}/... → {PATH_CONSTANTS.CLEAN_DIR}/...</code>
        </p>
        <p className={`text-xs mt-1 ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
          示例: samples/jinyong/射雕.txt → <code className="text-accent-green">clean/jinyong/射雕.txt</code>
        </p>
      </div>

      {/* 自动填充提示 */}
      {inputFiles.sample && (
        <div className={`p-3 rounded-lg ${isDark ? 'bg-accent-blue/10' : 'bg-blue-50'}`}>
          <p className="text-accent-blue text-sm">
            ℹ️ 已自动填充步骤 1 的样本文件路径
          </p>
        </div>
      )}

      {/* 输入文件 */}
      <div className="space-y-2">
        <label className={`text-sm font-medium ${isDark ? 'text-dark-text-primary' : 'text-light-text-primary'}`}>
          输入文件路径 *
        </label>
        <input
          type="text"
          value={inputFile}
          onChange={(e) => setInputFileLocal(e.target.value)}
          placeholder="例如: samples/jinyong/射雕英雄传.txt"
          className={`
            w-full p-3 rounded-lg
            ${isDark ? 'bg-dark-elevated text-dark-text-primary placeholder-dark-text-tertiary' : 'bg-light-bg text-light-text-primary placeholder-light-text-tertiary'}
            border ${isDark ? 'border-dark-border' : 'border-light-border'}
            focus:outline-none focus:border-accent-blue
          `}
        />
      </div>

      {/* 输出文件 */}
      <div className="space-y-2">
        <label className={`text-sm font-medium ${isDark ? 'text-dark-text-primary' : 'text-light-text-primary'}`}>
          输出文件路径 (可选，自动生成)
        </label>
        <input
          type="text"
          value={outputFile}
          onChange={(e) => setOutputFile(e.target.value)}
          placeholder={computedOutputPath || `自动: ${PATH_CONSTANTS.CLEAN_DIR}/...`}
          className={`
            w-full p-3 rounded-lg
            ${isDark ? 'bg-dark-elevated text-dark-text-primary placeholder-dark-text-tertiary' : 'bg-light-bg text-light-text-primary placeholder-light-text-tertiary'}
            border ${isDark ? 'border-dark-border' : 'border-light-border'}
            focus:outline-none focus:border-accent-blue
          `}
        />
        {inputFile && !outputFile && (
          <p className={`text-xs ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
            将输出到: <code className="text-accent-green">{computedOutputPath}</code>
          </p>
        )}
      </div>

      {/* 命令预览 */}
      <div className={`p-4 rounded-lg ${isDark ? 'bg-dark-elevated' : 'bg-light-bg'}`}>
        <p className={`text-xs mb-1 ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
          将执行命令:
        </p>
        <code className="text-sm font-mono text-accent-blue">
          novel preprocess --input {inputFile || '<文件路径>'} {computedOutputPath ? `--output ${computedOutputPath}` : ''}
        </code>
      </div>

      {/* 执行按钮 */}
      <button
        className={`btn btn-primary ${isRunning ? 'opacity-50 cursor-not-allowed' : ''}`}
        onClick={handleExecute}
        disabled={isRunning}
      >
        {isRunning ? '执行中...' : '执行预处理'}
      </button>

      {/* 结果展示 */}
      {result && (
        <div className={`p-4 rounded-lg ${isDark ? 'bg-dark-elevated' : 'bg-light-bg'}`}>
          <h4 className={`text-sm font-medium mb-2 ${isDark ? 'text-dark-text-primary' : 'text-light-text-primary'}`}>
            执行结果
          </h4>
          <pre className={`text-xs overflow-auto max-h-40 ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
            {result.result?.stdout || JSON.stringify(result, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}

// Step 3: NLP 分析
function Step3Content({ isDark, setStepStatus, setStepResult, addLog }) {
  const { inputFiles, setInputFile } = useWorkflowStore();
  const [inputFile, setInputFileLocal] = useState(inputFiles.preprocessed || '');
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState(null);

  // 当 store 中的预处理文件更新时，自动填充
  useEffect(() => {
    if (inputFiles.preprocessed) {
      setInputFileLocal(inputFiles.preprocessed);
    }
  }, [inputFiles.preprocessed]);

  // 自动计算分析输出路径 (遵循 CLI 规范: clean/ -> nlp/)
  const computedOutputPath = useMemo(() => {
    return getAnalysisOutputPath(inputFile);
  }, [inputFile]);

  const handleExecute = useCallback(async () => {
    if (!inputFile) {
      addLog({ type: 'error', message: '请输入文件路径' });
      return;
    }

    setIsRunning(true);
    setStepStatus(3, 'active');
    addLog({ type: 'info', message: `开始 NLP 分析: ${inputFile}` });

    try {
      const response = await executeAnalyze(inputFile);

      if (response.success) {
        setResult(response);
        setStepResult(3, response);
        setStepStatus(3, 'completed');
        // 保存分析结果文件路径 (CLI 规范路径)
        const analyzedFile = response.outputFile || computedOutputPath;
        setInputFile('analyzed', analyzedFile);
        addLog({ type: 'success', message: `NLP 分析完成: ${analyzedFile}` });
      } else {
        setStepStatus(3, 'error');
        addLog({ type: 'error', message: response.error || '分析失败' });
      }
    } catch (error) {
      setStepStatus(3, 'error');
      addLog({ type: 'error', message: error.message });
    } finally {
      setIsRunning(false);
    }
  }, [inputFile, computedOutputPath, setStepStatus, setStepResult, setInputFile, addLog]);

  return (
    <div className="space-y-4">
      <p className={isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}>
        提取文本的词汇、句法和情感特征，生成风格指纹。
      </p>

      {/* CLI 路径规范提示 */}
      <div className={`p-3 rounded-lg ${isDark ? 'bg-dark-elevated' : 'bg-blue-50'}`}>
        <p className={`text-xs font-medium mb-1 ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
          📁 CLI 路径规范
        </p>
        <p className={`text-xs ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
          NLP 分析输出: <code className="text-accent-blue">{PATH_CONSTANTS.CLEAN_DIR}/... → {PATH_CONSTANTS.NLP_DIR}/...</code>
        </p>
        <p className={`text-xs mt-1 ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
          示例: clean/jinyong/射雕.txt → <code className="text-accent-green">nlp/jinyong/射雕.json</code>
        </p>
      </div>

      {/* 自动填充提示 */}
      {inputFiles.preprocessed && (
        <div className={`p-3 rounded-lg ${isDark ? 'bg-accent-blue/10' : 'bg-blue-50'}`}>
          <p className="text-accent-blue text-sm">
            ℹ️ 已自动填充步骤 2 的预处理文件路径
          </p>
        </div>
      )}

      {/* 输入文件 */}
      <div className="space-y-2">
        <label className={`text-sm font-medium ${isDark ? 'text-dark-text-primary' : 'text-light-text-primary'}`}>
          输入文件路径 *
        </label>
        <input
          type="text"
          value={inputFile}
          onChange={(e) => setInputFileLocal(e.target.value)}
          placeholder="例如: clean/jinyong/射雕英雄传.txt"
          className={`
            w-full p-3 rounded-lg
            ${isDark ? 'bg-dark-elevated text-dark-text-primary placeholder-dark-text-tertiary' : 'bg-light-bg text-light-text-primary placeholder-light-text-tertiary'}
            border ${isDark ? 'border-dark-border' : 'border-light-border'}
            focus:outline-none focus:border-accent-blue
          `}
        />
        {inputFile && (
          <p className={`text-xs ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
            将输出到: <code className="text-accent-green">{computedOutputPath}</code>
          </p>
        )}
      </div>

      {/* 分析维度展示 */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { name: '词汇分析', icon: '📝', desc: '词汇丰富度、用词偏好' },
          { name: '句法分析', icon: '🔗', desc: '句长分布、句式结构' },
          { name: '情感分析', icon: '❤️', desc: '情感倾向、情感强度' }
        ].map((item, i) => (
          <div key={i} className={`p-4 rounded-lg text-center ${isDark ? 'bg-dark-elevated' : 'bg-light-bg'}`}>
            <div className="text-2xl mb-2">{item.icon}</div>
            <div className={`text-sm font-medium ${isDark ? 'text-dark-text-primary' : 'text-light-text-primary'}`}>
              {item.name}
            </div>
            <div className={`text-xs mt-1 ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
              {item.desc}
            </div>
          </div>
        ))}
      </div>

      {/* 执行按钮 */}
      <button
        className={`btn btn-primary ${isRunning ? 'opacity-50 cursor-not-allowed' : ''}`}
        onClick={handleExecute}
        disabled={isRunning}
      >
        {isRunning ? '分析中...' : '执行分析'}
      </button>

      {/* 结果展示 */}
      {result && (
        <div className={`p-4 rounded-lg ${isDark ? 'bg-dark-elevated' : 'bg-light-bg'}`}>
          <h4 className={`text-sm font-medium mb-2 ${isDark ? 'text-dark-text-primary' : 'text-light-text-primary'}`}>
            分析结果
          </h4>
          <pre className={`text-xs overflow-auto max-h-60 ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
            {result.analysisData
              ? JSON.stringify(result.analysisData, null, 2)
              : result.result?.stdout || JSON.stringify(result, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}

// Step 4: 风格学习 (Claude Code 集成版)
function Step4Content({ isDark, setStepStatus, setStepResult, addLog, workingDirectory }) {
  const { inputFiles, setInputFile } = useWorkflowStore();
  const {
    isConnected,
    claudeAvailable,
    aiStatus,
    aiOutput,
    error: aiError,
    connect,
    execute,
    cancel,
    clearAIOutput
  } = useAIStore();

  const [analysisFile, setAnalysisFile] = useState('');
  const [styleName, setStyleName] = useState('');
  const [nlpFiles, setNlpFiles] = useState([]);
  const [showFilePicker, setShowFilePicker] = useState(false);
  const [isRunning, setIsRunning] = useState(false);

  // 自动连接 WebSocket
  useEffect(() => {
    if (!isConnected) {
      connect();
    }
  }, [isConnected, connect]);

  // 自动填充上一步的 NLP 分析文件路径
  useEffect(() => {
    if (inputFiles.analyzed) {
      setAnalysisFile(inputFiles.analyzed);
      addLog({ type: 'info', message: `已自动填充 NLP 分析文件: ${inputFiles.analyzed}` });
    }
  }, [inputFiles.analyzed]);

  // 加载 nlp 目录文件列表
  useEffect(() => {
    loadNlpFiles();
  }, []);

  // 监听 AI 状态变化
  useEffect(() => {
    if (aiStatus === 'completed') {
      setIsRunning(false);
      setStepStatus(4, 'completed');
      // 保存风格配置路径
      const styleConfigPath = `memory/styles/${styleName}.json`;
      setInputFile('styleConfig', styleConfigPath);
      setStepResult(4, {
        analysisFile,
        styleName,
        output: aiOutput,
        styleConfigPath
      });
      addLog({ type: 'success', message: '✅ 风格学习完成！' });
    } else if (aiStatus === 'error') {
      setIsRunning(false);
      setStepStatus(4, 'error');
      addLog({ type: 'error', message: aiError || '风格学习失败' });
    } else if (aiStatus === 'cancelled') {
      setIsRunning(false);
      addLog({ type: 'warning', message: '风格学习已取消' });
    }
  }, [aiStatus]);

  const loadNlpFiles = async () => {
    try {
      const res = await listNlpFiles();
      if (res.success) {
        setNlpFiles(res.files || []);
      }
    } catch (error) {
      console.error('Failed to load NLP files:', error);
    }
  };

  const handleSelectNlpFile = (file) => {
    setAnalysisFile(file.path);
    setShowFilePicker(false);
    addLog({ type: 'info', message: `已选择 NLP 文件: ${file.path}` });
  };

  const handleRefreshFiles = async () => {
    addLog({ type: 'info', message: '刷新 NLP 文件列表...' });
    await loadNlpFiles();
    addLog({ type: 'success', message: `找到 ${nlpFiles.length} 个 NLP 分析文件` });
  };

  const handleExecute = () => {
    if (!analysisFile) {
      addLog({ type: 'error', message: '请选择 NLP 分析文件' });
      return;
    }
    if (!styleName) {
      addLog({ type: 'error', message: '请输入风格名称' });
      return;
    }
    if (!isConnected) {
      addLog({ type: 'error', message: 'WebSocket 未连接，正在重连...' });
      connect();
      return;
    }
    if (!claudeAvailable) {
      addLog({ type: 'error', message: 'Claude CLI 不可用，请确保已安装 Claude Code' });
      return;
    }

    setIsRunning(true);
    setStepStatus(4, 'active');
    clearAIOutput();
    addLog({ type: 'info', message: `开始风格学习: ${styleName}` });
    addLog({ type: 'info', message: `工作目录: ${workingDirectory || '默认'}` });

    const prompt = `/novel.style-learn ${analysisFile} --name="${styleName}"`;
    execute({
      projectName: workingDirectory || 'current', // 使用工作目录作为项目名
      workingDirectory: workingDirectory, // 使用工作目录
      prompt,
      model: 'claude-sonnet-4-5-20250929'
    });
  };

  const handleCancel = () => {
    cancel();
    setIsRunning(false);
    addLog({ type: 'warning', message: '正在取消...' });
  };

  // 从文件路径提取信息
  const pathInfo = useMemo(() => extractPathInfo(analysisFile), [analysisFile]);

  return (
    <div className="space-y-4">
      <p className={isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}>
        使用 Claude Code 执行风格学习，AI 将分析样本并生成风格配置。
      </p>

      {/* 连接状态 */}
      <div className={`p-3 rounded-lg flex items-center justify-between ${
        isConnected && claudeAvailable
          ? isDark ? 'bg-accent-green/10' : 'bg-green-50'
          : isDark ? 'bg-accent-yellow/10' : 'bg-yellow-50'
      }`}>
        <div className="flex items-center space-x-2">
          <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-accent-green' : 'bg-accent-yellow'}`} />
          <span className={isConnected && claudeAvailable ? 'text-accent-green' : 'text-accent-yellow'}>
            {!isConnected ? 'WebSocket 连接中...' : 
             !claudeAvailable ? 'Claude CLI 检测中...' : 
             '✓ Claude Code 已就绪'}
          </span>
        </div>
        {!isConnected && (
          <button onClick={connect} className="text-xs text-accent-blue hover:underline">
            重新连接
          </button>
        )}
      </div>

      {/* 自动填充提示 */}
      {inputFiles.analyzed && (
        <div className={`p-3 rounded-lg ${isDark ? 'bg-accent-blue/10' : 'bg-blue-50'}`}>
          <p className="text-accent-blue text-sm">
            ℹ️ 已自动填充步骤 3 的 NLP 分析结果文件
          </p>
        </div>
      )}

      {/* NLP 分析文件输入 */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className={`text-sm font-medium ${isDark ? 'text-dark-text-primary' : 'text-light-text-primary'}`}>
            NLP 分析文件路径 *
          </label>
          <div className="flex space-x-2">
            <button
              onClick={handleRefreshFiles}
              className={`text-xs px-2 py-1 rounded ${isDark ? 'bg-dark-elevated hover:bg-dark-border' : 'bg-light-bg hover:bg-light-border'} transition-colors`}
            >
              🔄 刷新
            </button>
            <button
              onClick={() => setShowFilePicker(!showFilePicker)}
              className={`text-xs px-2 py-1 rounded ${isDark ? 'bg-dark-elevated hover:bg-dark-border' : 'bg-light-bg hover:bg-light-border'} transition-colors`}
            >
              📁 选择文件
            </button>
          </div>
        </div>
        <input
          type="text"
          value={analysisFile}
          onChange={(e) => setAnalysisFile(e.target.value)}
          placeholder={`例如: ${PATH_CONSTANTS.NLP_DIR}/jinyong/射雕英雄传.json`}
          className={`
            w-full p-3 rounded-lg
            ${isDark ? 'bg-dark-elevated text-dark-text-primary placeholder-dark-text-tertiary' : 'bg-light-bg text-light-text-primary placeholder-light-text-tertiary'}
            border ${isDark ? 'border-dark-border' : 'border-light-border'}
            focus:outline-none focus:border-accent-blue
          `}
        />

        {/* NLP 文件选择器 */}
        {showFilePicker && (
          <div className={`mt-2 rounded-lg border ${isDark ? 'border-dark-border bg-dark-elevated' : 'border-light-border bg-light-bg'}`}>
            <div className={`p-2 border-b ${isDark ? 'border-dark-border' : 'border-light-border'}`}>
              <span className={`text-xs font-medium ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
                可用的 NLP 分析文件 ({nlpFiles.length}个)
              </span>
            </div>
            <div className="max-h-40 overflow-y-auto">
              {nlpFiles.length === 0 ? (
                <div className={`p-4 text-center text-sm ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
                  暂无 NLP 分析文件，请先执行步骤 3
                </div>
              ) : (
                nlpFiles.map((file, idx) => (
                  <div
                    key={idx}
                    onClick={() => handleSelectNlpFile(file)}
                    className={`
                      p-2 cursor-pointer text-sm flex justify-between items-center
                      ${isDark ? 'hover:bg-dark-surface' : 'hover:bg-white'}
                      ${analysisFile === file.path ? (isDark ? 'bg-accent-blue/20' : 'bg-blue-100') : ''}
                    `}
                  >
                    <div>
                      <span className={isDark ? 'text-dark-text-primary' : 'text-light-text-primary'}>
                        {file.path}
                      </span>
                      <span className={`ml-2 text-xs ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
                        [{file.author}]
                      </span>
                    </div>
                    <span className={`text-xs ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
                      {(file.size / 1024).toFixed(1)} KB
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* 路径信息提示 */}
        {analysisFile && pathInfo.author && (
          <p className={`text-xs ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
            作者: <span className="text-accent-blue">{pathInfo.author}</span> |
            作品: <span className="text-accent-green">{pathInfo.book}</span>
          </p>
        )}
      </div>

      {/* 风格名称输入 */}
      <div className="space-y-2">
        <label className={`text-sm font-medium ${isDark ? 'text-dark-text-primary' : 'text-light-text-primary'}`}>
          风格名称 *
        </label>
        <input
          type="text"
          value={styleName}
          onChange={(e) => setStyleName(e.target.value)}
          placeholder="例如: 金庸风格、路遥风格"
          className={`
            w-full p-3 rounded-lg
            ${isDark ? 'bg-dark-elevated text-dark-text-primary placeholder-dark-text-tertiary' : 'bg-light-bg text-light-text-primary placeholder-light-text-tertiary'}
            border ${isDark ? 'border-dark-border' : 'border-light-border'}
            focus:outline-none focus:border-accent-blue
          `}
        />
        <p className={`text-xs ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
          风格配置将保存到: <code className="text-accent-green">memory/styles/{styleName || '[名称]'}.json</code>
        </p>
      </div>

      {/* 命令预览 */}
      {analysisFile && styleName && (
        <div className={`p-4 rounded-lg ${isDark ? 'bg-dark-elevated' : 'bg-light-bg'}`}>
          <p className={`text-xs mb-1 ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
            将执行命令:
          </p>
          <code className="text-sm font-mono text-accent-blue">
            /novel.style-learn {analysisFile} --name="{styleName}"
          </code>
        </div>
      )}

      {/* 执行/取消按钮 */}
      <div className="flex space-x-3">
        <button
          className={`btn btn-primary flex-1 ${(isRunning || !isConnected || !claudeAvailable) ? 'opacity-50 cursor-not-allowed' : ''}`}
          onClick={handleExecute}
          disabled={isRunning || !isConnected || !claudeAvailable}
        >
          {isRunning ? '🔄 学习中...' : '🚀 开始风格学习'}
        </button>
        {isRunning && (
          <button
            className="btn btn-secondary"
            onClick={handleCancel}
          >
            ❌ 取消
          </button>
        )}
      </div>

      {/* AI 输出展示 */}
      {(aiStatus !== 'idle' || aiOutput) && (
        <div className={`p-4 rounded-lg ${isDark ? 'bg-dark-elevated' : 'bg-light-bg'}`}>
          <div className="flex items-center justify-between mb-2">
            <h4 className={`text-sm font-medium ${isDark ? 'text-dark-text-primary' : 'text-light-text-primary'}`}>
              🤖 Claude 输出
            </h4>
            <span className={`text-xs px-2 py-1 rounded ${
              aiStatus === 'running' ? 'bg-accent-blue/20 text-accent-blue animate-pulse' :
              aiStatus === 'completed' ? 'bg-accent-green/20 text-accent-green' :
              aiStatus === 'error' ? 'bg-accent-red/20 text-accent-red' :
              aiStatus === 'cancelled' ? 'bg-accent-yellow/20 text-accent-yellow' :
              'bg-gray-500/20 text-gray-500'
            }`}>
              {aiStatus === 'running' ? '执行中...' :
               aiStatus === 'completed' ? '已完成' :
               aiStatus === 'error' ? '错误' :
               aiStatus === 'cancelled' ? '已取消' : '空闲'}
            </span>
          </div>
          <pre className={`text-xs overflow-auto max-h-60 whitespace-pre-wrap p-3 rounded ${isDark ? 'bg-dark-bg text-dark-text-secondary' : 'bg-white text-light-text-secondary'}`}>
            {aiOutput || '等待输出...'}
          </pre>
          {aiError && (
            <p className="text-accent-red text-xs mt-2">错误: {aiError}</p>
          )}
        </div>
      )}
    </div>
  );
}// Step 5: AI 创作 (Claude Code 集成版)
function Step5Content({ isDark, setStepStatus, setStepResult, addLog }) {
  const {
    isConnected,
    claudeAvailable,
    aiStatus,
    aiOutput,
    error: aiError,
    connect,
    execute,
    cancel,
    clearAIOutput
  } = useAIStore();

  const { stepResults, inputFiles } = useWorkflowStore();

  const [prompt, setPrompt] = useState('');
  const [wordCount, setWordCount] = useState(500);
  const [isRunning, setIsRunning] = useState(false);

  // 获取步骤 4 的风格配置
  const styleConfig = stepResults[4] || null;

  // 自动连接 WebSocket
  useEffect(() => {
    if (!isConnected) {
      connect();
    }
  }, [isConnected, connect]);

  // 监听 AI 状态变化
  useEffect(() => {
    if (aiStatus === 'completed') {
      setIsRunning(false);
      setStepStatus(5, 'completed');
      setStepResult(5, {
        prompt,
        wordCount,
        output: aiOutput
      });
      addLog({ type: 'success', message: '✅ AI 创作完成！' });
    } else if (aiStatus === 'error') {
      setIsRunning(false);
      setStepStatus(5, 'error');
      addLog({ type: 'error', message: aiError || 'AI 创作失败' });
    } else if (aiStatus === 'cancelled') {
      setIsRunning(false);
      addLog({ type: 'warning', message: 'AI 创作已取消' });
    }
  }, [aiStatus]);

  const handleExecute = () => {
    if (!prompt) {
      addLog({ type: 'error', message: '请输入创作提示' });
      return;
    }
    if (!isConnected) {
      addLog({ type: 'error', message: 'WebSocket 未连接，正在重连...' });
      connect();
      return;
    }
    if (!claudeAvailable) {
      addLog({ type: 'error', message: 'Claude CLI 不可用，请确保已安装 Claude Code' });
      return;
    }
    if (!styleConfig) {
      addLog({ type: 'warning', message: '未检测到风格配置，将使用默认风格' });
    }

    setIsRunning(true);
    setStepStatus(5, 'active');
    clearAIOutput();
    addLog({ type: 'info', message: `开始 AI 创作 (目标字数: ${wordCount})...` });

    // 获取当前项目名称
    const currentProject = localStorage.getItem('currentProject') || 'test-project';

    const fullPrompt = `/write-styled "${prompt}" --words=${wordCount}`;
    execute({
      projectName: currentProject,
      prompt: fullPrompt,
      model: 'claude-sonnet-4-5-20250929'
    });
  };

  const handleCancel = () => {
    cancel();
    setIsRunning(false);
    addLog({ type: 'warning', message: '正在取消...' });
  };

  return (
    <div className="space-y-4">
      <p className={isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}>
        基于学习的风格进行 AI 辅助创作。
      </p>

      {/* 连接状态 */}
      <div className={`p-3 rounded-lg flex items-center justify-between ${
        isConnected && claudeAvailable
          ? isDark ? 'bg-accent-green/10' : 'bg-green-50'
          : isDark ? 'bg-accent-yellow/10' : 'bg-yellow-50'
      }`}>
        <div className="flex items-center space-x-2">
          <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-accent-green' : 'bg-accent-yellow'}`} />
          <span className={isConnected && claudeAvailable ? 'text-accent-green' : 'text-accent-yellow'}>
            {!isConnected ? 'WebSocket 连接中...' : 
             !claudeAvailable ? 'Claude CLI 检测中...' : 
             '✓ Claude Code 已就绪'}
          </span>
        </div>
      </div>

      {/* 风格配置状态 */}
      <div className={`p-3 rounded-lg flex items-center space-x-2 ${
        styleConfig
          ? isDark ? 'bg-accent-green/10' : 'bg-green-50'
          : isDark ? 'bg-accent-yellow/10' : 'bg-yellow-50'
      }`}>
        <span className="text-xl">{styleConfig ? '✓' : '⚠️'}</span>
        <p className={styleConfig ? 'text-accent-green' : 'text-accent-yellow'}>
          {styleConfig 
            ? `已加载风格配置: ${styleConfig.styleName || '未命名'}` 
            : '未检测到风格配置，请先完成步骤 4'}
        </p>
      </div>

      {/* 创作提示输入 */}
      <div className="space-y-2">
        <label className={`text-sm font-medium ${isDark ? 'text-dark-text-primary' : 'text-light-text-primary'}`}>
          创作提示 *
        </label>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="描述您想要创作的内容，例如：写一个关于黄土高原上的农民在春耕时节的场景描写..."
          className={`
            w-full h-32 p-4 rounded-lg resize-none
            ${isDark ? 'bg-dark-elevated text-dark-text-primary placeholder-dark-text-tertiary' : 'bg-light-bg text-light-text-primary placeholder-light-text-tertiary'}
            border ${isDark ? 'border-dark-border' : 'border-light-border'}
            focus:outline-none focus:border-accent-blue
          `}
        />
      </div>

      {/* 字数设置 */}
      <div className="space-y-2">
        <label className={`text-sm font-medium ${isDark ? 'text-dark-text-primary' : 'text-light-text-primary'}`}>
          目标字数: {wordCount}
        </label>
        <input
          type="range"
          min="100"
          max="2000"
          step="100"
          value={wordCount}
          onChange={(e) => setWordCount(Number(e.target.value))}
          className="w-full"
        />
        <div className={`flex justify-between text-xs ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
          <span>100</span>
          <span>500</span>
          <span>1000</span>
          <span>1500</span>
          <span>2000</span>
        </div>
      </div>

      {/* 命令预览 */}
      {prompt && (
        <div className={`p-4 rounded-lg ${isDark ? 'bg-dark-elevated' : 'bg-light-bg'}`}>
          <p className={`text-xs mb-1 ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
            将执行命令:
          </p>
          <code className="text-sm font-mono text-accent-blue">
            /write-styled "{prompt.substring(0, 50)}{prompt.length > 50 ? '...' : ''}" --words={wordCount}
          </code>
        </div>
      )}

      {/* 执行/取消按钮 */}
      <div className="flex space-x-3">
        <button
          className={`btn btn-primary flex-1 ${(isRunning || !isConnected || !claudeAvailable) ? 'opacity-50 cursor-not-allowed' : ''}`}
          onClick={handleExecute}
          disabled={isRunning || !isConnected || !claudeAvailable}
        >
          {isRunning ? '🔄 创作中...' : '✨ 开始创作'}
        </button>
        {isRunning && (
          <button
            className="btn btn-secondary"
            onClick={handleCancel}
          >
            ❌ 取消
          </button>
        )}
      </div>

      {/* AI 输出展示 */}
      {(aiStatus !== 'idle' || aiOutput) && (
        <div className={`p-4 rounded-lg ${isDark ? 'bg-dark-elevated' : 'bg-light-bg'}`}>
          <div className="flex items-center justify-between mb-2">
            <h4 className={`text-sm font-medium ${isDark ? 'text-dark-text-primary' : 'text-light-text-primary'}`}>
              ✨ 创作内容
            </h4>
            <span className={`text-xs px-2 py-1 rounded ${
              aiStatus === 'running' ? 'bg-accent-blue/20 text-accent-blue animate-pulse' :
              aiStatus === 'completed' ? 'bg-accent-green/20 text-accent-green' :
              aiStatus === 'error' ? 'bg-accent-red/20 text-accent-red' :
              aiStatus === 'cancelled' ? 'bg-accent-yellow/20 text-accent-yellow' :
              'bg-gray-500/20 text-gray-500'
            }`}>
              {aiStatus === 'running' ? '创作中...' :
               aiStatus === 'completed' ? '已完成' :
               aiStatus === 'error' ? '错误' :
               aiStatus === 'cancelled' ? '已取消' : '空闲'}
            </span>
          </div>
          <div className={`
            prose prose-sm max-w-none overflow-auto max-h-80
            ${isDark ? 'prose-invert text-dark-text-secondary' : 'text-light-text-secondary'}
          `}>
            <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed p-3 rounded ${isDark ? 'bg-dark-bg' : 'bg-white'}">
              {aiOutput || '等待创作...'}
            </pre>
          </div>
          {aiOutput && (
            <div className={`mt-3 pt-3 border-t ${isDark ? 'border-dark-border' : 'border-light-border'}`}>
              <span className={`text-xs ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
                字数: {aiOutput.length}
              </span>
            </div>
          )}
          {aiError && (
            <p className="text-accent-red text-xs mt-2">错误: {aiError}</p>
          )}
        </div>
      )}
    </div>
  );
}

// Step 6: 一致性检测
function Step6Content({ isDark, setStepStatus, setStepResult, addLog }) {
  const [targetFile, setTargetFile] = useState('');
  const [referenceFile, setReferenceFile] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [result, setResult] = useState(null);

  const handleExecute = useCallback(async () => {
    if (!targetFile) {
      addLog({ type: 'error', message: '请输入目标文件路径' });
      return;
    }

    setIsRunning(true);
    setStepStatus(6, 'active');
    addLog({ type: 'info', message: `开始一致性检测: ${targetFile}` });

    try {
      const response = await executeCheckStyle(targetFile, referenceFile || null);

      if (response.success) {
        setResult(response);
        setStepResult(6, response);
        setStepStatus(6, 'completed');
        addLog({ type: 'success', message: '一致性检测完成' });
      } else {
        setStepStatus(6, 'error');
        addLog({ type: 'error', message: response.error || '检测失败' });
      }
    } catch (error) {
      setStepStatus(6, 'error');
      addLog({ type: 'error', message: error.message });
    } finally {
      setIsRunning(false);
    }
  }, [targetFile, referenceFile, setStepStatus, setStepResult, addLog]);

  // 模拟评分数据
  const scores = result?.checkData?.scores || {
    vocabulary: '--',
    syntax: '--',
    sentiment: '--',
    rhythm: '--'
  };

  return (
    <div className="space-y-4">
      <p className={isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}>
        验证创作内容与目标风格的匹配度。
      </p>

      {/* 目标文件 */}
      <div className="space-y-2">
        <label className={`text-sm font-medium ${isDark ? 'text-dark-text-primary' : 'text-light-text-primary'}`}>
          待检测文件 *
        </label>
        <input
          type="text"
          value={targetFile}
          onChange={(e) => setTargetFile(e.target.value)}
          placeholder="例如: C:/output/generated.txt"
          className={`
            w-full p-3 rounded-lg
            ${isDark ? 'bg-dark-elevated text-dark-text-primary placeholder-dark-text-tertiary' : 'bg-light-bg text-light-text-primary placeholder-light-text-tertiary'}
            border ${isDark ? 'border-dark-border' : 'border-light-border'}
            focus:outline-none focus:border-accent-blue
          `}
        />
      </div>

      {/* 参考文件 */}
      <div className="space-y-2">
        <label className={`text-sm font-medium ${isDark ? 'text-dark-text-primary' : 'text-light-text-primary'}`}>
          参考风格文件 (可选)
        </label>
        <input
          type="text"
          value={referenceFile}
          onChange={(e) => setReferenceFile(e.target.value)}
          placeholder="例如: C:/samples/luyao.txt"
          className={`
            w-full p-3 rounded-lg
            ${isDark ? 'bg-dark-elevated text-dark-text-primary placeholder-dark-text-tertiary' : 'bg-light-bg text-light-text-primary placeholder-light-text-tertiary'}
            border ${isDark ? 'border-dark-border' : 'border-light-border'}
            focus:outline-none focus:border-accent-blue
          `}
        />
      </div>

      {/* 评分展示 */}
      <div className="grid grid-cols-4 gap-4">
        {[
          { name: '词汇', score: scores.vocabulary, weight: '30%' },
          { name: '句法', score: scores.syntax, weight: '30%' },
          { name: '情感', score: scores.sentiment, weight: '20%' },
          { name: '节奏', score: scores.rhythm, weight: '20%' }
        ].map((item, i) => (
          <div key={i} className={`p-4 rounded-lg text-center ${isDark ? 'bg-dark-elevated' : 'bg-light-bg'}`}>
            <div className={`text-2xl font-bold ${isDark ? 'text-dark-text-primary' : 'text-light-text-primary'}`}>
              {item.score}
            </div>
            <div className={`text-sm ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
              {item.name}
            </div>
            <div className={`text-xs ${isDark ? 'text-dark-text-tertiary' : 'text-light-text-tertiary'}`}>
              权重 {item.weight}
            </div>
          </div>
        ))}
      </div>

      {/* 执行按钮 */}
      <button
        className={`btn btn-primary ${isRunning ? 'opacity-50 cursor-not-allowed' : ''}`}
        onClick={handleExecute}
        disabled={isRunning}
      >
        {isRunning ? '检测中...' : '执行检测'}
      </button>

      {/* 结果展示 */}
      {result && (
        <div className={`p-4 rounded-lg ${isDark ? 'bg-dark-elevated' : 'bg-light-bg'}`}>
          <h4 className={`text-sm font-medium mb-2 ${isDark ? 'text-dark-text-primary' : 'text-light-text-primary'}`}>
            检测结果
          </h4>
          <pre className={`text-xs overflow-auto max-h-40 ${isDark ? 'text-dark-text-secondary' : 'text-light-text-secondary'}`}>
            {result.checkData
              ? JSON.stringify(result.checkData, null, 2)
              : result.result?.stdout || JSON.stringify(result, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
}

export default MainPanel;

