/**
 * API 工具函数
 * 封装与后端的 HTTP 请求
 */

const API_BASE = 'http://localhost:6988/api';

/**
 * 获取当前项目名称
 * 从 localStorage 读取，如果不存在则使用默认值
 */
function getCurrentProject() {
  return localStorage.getItem('currentProject') || 'test-project';
}

/**
 * 通用请求函数
 */
async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers
    },
    ...options
  };

  if (options.body && typeof options.body === 'object') {
    config.body = JSON.stringify(options.body);
  }

  try {
    const response = await fetch(url, config);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || `HTTP ${response.status}`);
    }

    return data;
  } catch (error) {
    console.error(`API Error [${endpoint}]:`, error);
    throw error;
  }
}

/**
 * 健康检查
 */
export async function checkHealth() {
  return request('/health');
}

/**
 * 获取服务器状态
 */
export async function getStatus() {
  return request('/status');
}

/**
 * 获取 CLI 命令列表
 */
export async function getCommands() {
  return request('/cli/commands');
}

/**
 * 执行 CLI 命令
 */
export async function executeCLI(command, args = [], options = {}) {
  return request('/cli/execute', {
    method: 'POST',
    body: { command, args, options }
  });
}

/**
 * 获取工作流状态
 */
export async function getWorkflowStatus() {
  return request('/steps/status');
}

/**
 * Step 2: 执行文本预处理
 */
export async function executePreprocess(inputFile, outputFile = null, options = {}) {
  const projectName = getCurrentProject();
  return request('/nlp/preprocess', {
    method: 'POST',
    body: { projectName, inputFile, outputFile, ...options }
  });
}

/**
 * Step 3: 执行 NLP 分析
 */
export async function executeAnalyze(inputFile, options = {}) {
  const projectName = getCurrentProject();
  const verbose = options.verbose !== undefined ? options.verbose : true;
  return request('/nlp/analyze', {
    method: 'POST',
    body: { projectName, inputFile, verbose, ...options }
  });
}

/**
 * Step 6: 执行一致性检测
 */
export async function executeCheckStyle(targetFile, referenceFile = null, styleConfig = null, options = {}) {
  const projectName = getCurrentProject();
  return request('/nlp/check-style', {
    method: 'POST',
    body: { projectName, targetFile, referenceFile, styleConfig, ...options }
  });
}

/**
 * 重置工作流
 */
export async function resetWorkflow() {
  return request('/steps/reset', { method: 'POST' });
}

/**
 * 获取配置
 */
export async function getConfig() {
  return request('/config');
}

/**
 * 更新配置
 */
export async function updateConfig(config) {
  return request('/config', {
    method: 'PUT',
    body: { config }
  });
}

/**
 * 更新主题
 */
export async function updateTheme(theme) {
  return request('/config/theme', {
    method: 'PUT',
    body: { theme }
  });
}

// ============ 文件上传 API ============

/**
 * 上传样本文件到 samples 目录
 * @param {File} file - 要上传的文件
 * @param {string} author - 作者/目录名称
 */
export async function uploadSampleFile(file, author = 'uploads') {
  console.log('[API] uploadSampleFile called:', { fileName: file.name, author });
  
  const projectName = getCurrentProject();
  const formData = new FormData();
  formData.append('file', file);
  formData.append('projectName', projectName);
  formData.append('author', author);

  const url = `${API_BASE}/upload`;
  console.log('[API] Uploading to:', url);

  try {
    const response = await fetch(url, {
      method: 'POST',
      body: formData
      // 注意: 不设置 Content-Type，让浏览器自动设置 multipart/form-data
    });

    console.log('[API] Response status:', response.status);

    const data = await response.json();
    console.log('[API] Response data:', data);

    if (!response.ok) {
      throw new Error(data.error || `上传失败: HTTP ${response.status}`);
    }
    return data;
  } catch (error) {
    console.error('[API] Upload error:', error);
    // 提供更友好的错误信息
    if (error.message.includes('Failed to fetch')) {
      throw new Error('无法连接到服务器，请确保后端服务正在运行 (http://localhost:6988)');
    }
    throw error;
  }
}

/**
 * 获取 samples 目录文件列表
 */
export async function listSampleFiles() {
  const projectName = getCurrentProject();
  const response = await request(`/projects/${projectName}/samples`);
  return {
    success: response.success,
    files: response.samples || []
  };
}

/**
 * 获取 nlp 目录文件列表 (NLP 分析结果)
 */
export async function listNlpFiles() {
  const projectName = getCurrentProject();
  const response = await request(`/projects/${projectName}/nlp-files`);
  return {
    success: response.success,
    files: response.files || []
  };
}

/**
 * 获取 clean 目录文件列表 (预处理结果)
 */
export async function listCleanFiles() {
  const projectName = getCurrentProject();
  // TODO: 后端需要实现这个 API
  return request(`/projects/${projectName}/clean-files`);
}

// ============ AI Provider API ============

/**
 * 获取所有 AI Provider 状态
 */
export async function getAIProviders() {
  return request('/ai/providers');
}

/**
 * 检查所有 AI Provider 可用性
 */
export async function checkAIProviders() {
  return request('/ai/check', { method: 'POST' });
}

/**
 * 设置活动 AI Provider
 */
export async function setActiveAIProvider(provider) {
  return request('/ai/set-active', {
    method: 'POST',
    body: { provider }
  });
}

/**
 * Step 4: 执行风格学习
 */
export async function executeStyleLearning(analysisFile, options = {}) {
  return request('/ai/step4/learn', {
    method: 'POST',
    body: { analysisFile, options }
  });
}

/**
 * Step 5: 执行 AI 创作
 */
export async function executeAICreation(styleConfig, prompt, options = {}) {
  return request('/ai/step5/create', {
    method: 'POST',
    body: { styleConfig, prompt, options }
  });
}

export default {
  checkHealth,
  getStatus,
  getCommands,
  executeCLI,
  getWorkflowStatus,
  executePreprocess,
  executeAnalyze,
  executeCheckStyle,
  resetWorkflow,
  getConfig,
  updateConfig,
  updateTheme,
  // AI Provider
  getAIProviders,
  checkAIProviders,
  setActiveAIProvider,
  executeStyleLearning,
  executeAICreation
};
