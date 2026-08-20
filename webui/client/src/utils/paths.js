/**
 * 路径工具函数
 * 保持与 CLI 命令行路径逻辑一致
 *
 * CLI 路径结构:
 * - 样本文件: samples/[author]/[book].txt
 * - 预处理输出: clean/[author]/[book].txt
 * - NLP 分析: nlp/[author]/[book].json
 * - 风格配置: memory/styles/[name].json
 * - 输出文件: styled-output/
 */

/**
 * 从样本路径生成预处理输出路径
 * samples/jinyong/射雕英雄传.txt -> clean/jinyong/射雕英雄传.txt
 *
 * @param {string} samplePath - 样本文件路径
 * @returns {string} 预处理输出路径
 */
export function getPreprocessOutputPath(samplePath) {
  if (!samplePath) return '';

  // 标准化路径分隔符
  const normalizedPath = samplePath.replace(/\\/g, '/');

  // 如果路径以 samples/ 开头，替换为 clean/
  if (normalizedPath.includes('samples/')) {
    return normalizedPath.replace('samples/', 'clean/');
  }

  // 其他情况，在文件名前添加 .clean
  const lastDotIndex = normalizedPath.lastIndexOf('.');
  if (lastDotIndex > 0) {
    return normalizedPath.slice(0, lastDotIndex) + '.clean' + normalizedPath.slice(lastDotIndex);
  }

  return normalizedPath + '.clean.txt';
}

/**
 * 从预处理路径生成 NLP 分析输出路径
 * clean/jinyong/射雕英雄传.txt -> nlp/jinyong/射雕英雄传.json
 *
 * @param {string} preprocessedPath - 预处理文件路径
 * @returns {string} NLP 分析输出路径
 */
export function getAnalysisOutputPath(preprocessedPath) {
  if (!preprocessedPath) return '';

  // 标准化路径分隔符
  const normalizedPath = preprocessedPath.replace(/\\/g, '/');

  // 替换目录和扩展名
  let outputPath = normalizedPath;

  // clean/ -> nlp/
  if (outputPath.includes('clean/')) {
    outputPath = outputPath.replace('clean/', 'nlp/');
  }
  // samples/ -> nlp/
  else if (outputPath.includes('samples/')) {
    outputPath = outputPath.replace('samples/', 'nlp/');
  }

  // 替换扩展名为 .json
  const lastDotIndex = outputPath.lastIndexOf('.');
  if (lastDotIndex > 0) {
    outputPath = outputPath.slice(0, lastDotIndex) + '.json';
  } else {
    outputPath = outputPath + '.json';
  }

  return outputPath;
}

/**
 * 从样本路径提取作者和作品名
 * samples/jinyong/射雕英雄传.txt -> { author: 'jinyong', book: '射雕英雄传' }
 *
 * @param {string} samplePath - 样本文件路径
 * @returns {object} { author, book }
 */
export function extractPathInfo(samplePath) {
  if (!samplePath) return { author: '', book: '' };

  // 标准化路径分隔符
  const normalizedPath = samplePath.replace(/\\/g, '/');

  // 尝试匹配 samples/author/book.txt 格式
  const match = normalizedPath.match(/(?:samples|clean|nlp)\/([^/]+)\/([^/]+?)(?:\.[^.]+)?$/);

  if (match) {
    return {
      author: match[1],
      book: match[2]
    };
  }

  // 回退: 提取文件名
  const fileName = normalizedPath.split('/').pop() || '';
  const bookName = fileName.replace(/\.[^.]+$/, '');

  return {
    author: '',
    book: bookName
  };
}

/**
 * 生成风格配置文件路径
 * @param {string} styleName - 风格名称
 * @returns {string} 风格配置路径
 */
export function getStyleConfigPath(styleName) {
  if (!styleName) return '';
  return `memory/styles/${styleName}.json`;
}

/**
 * 生成风格输出文件路径
 * @param {string} fileName - 文件名
 * @returns {string} 输出路径
 */
export function getStyledOutputPath(fileName) {
  if (!fileName) return '';
  return `styled-output/${fileName}`;
}

/**
 * 检查路径是否为有效的样本路径
 * @param {string} filePath - 文件路径
 * @returns {boolean}
 */
export function isValidSamplePath(filePath) {
  if (!filePath) return false;
  const normalizedPath = filePath.replace(/\\/g, '/');
  return normalizedPath.includes('samples/') || normalizedPath.endsWith('.txt') || normalizedPath.endsWith('.md');
}

/**
 * 获取相对于项目根目录的路径
 * @param {string} absolutePath - 绝对路径
 * @param {string} projectRoot - 项目根目录
 * @returns {string} 相对路径
 */
export function getRelativePath(absolutePath, projectRoot) {
  if (!absolutePath) return '';
  if (!projectRoot) return absolutePath;

  const normalizedAbsolute = absolutePath.replace(/\\/g, '/');
  const normalizedRoot = projectRoot.replace(/\\/g, '/');

  if (normalizedAbsolute.startsWith(normalizedRoot)) {
    return normalizedAbsolute.slice(normalizedRoot.length).replace(/^\//, '');
  }

  return absolutePath;
}

/**
 * 路径常量 - 与 CLI 保持一致
 */
export const PATH_CONSTANTS = {
  SAMPLES_DIR: 'samples',
  CLEAN_DIR: 'clean',
  NLP_DIR: 'nlp',
  STYLES_DIR: 'memory/styles',
  OUTPUT_DIR: 'styled-output',
  REPORTS_DIR: 'analysis-reports'
};

export default {
  getPreprocessOutputPath,
  getAnalysisOutputPath,
  extractPathInfo,
  getStyleConfigPath,
  getStyledOutputPath,
  isValidSamplePath,
  getRelativePath,
  PATH_CONSTANTS
};
