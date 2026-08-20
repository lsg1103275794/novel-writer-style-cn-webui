/**
 * Novel CLI 包装器
 * 提供统一的接口调用 novel CLI 工具
 */

const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs').promises;

class NovelCLI {
  constructor(config = {}) {
    // CLI 路径（指向 dist/cli.js）
    this.cliPath = config.cliPath || path.join(__dirname, '../../../../dist/cli.js');
    this.projectRoot = config.projectRoot || process.cwd();
  }

  /**
   * 执行 novel 命令
   * @param {string} command - 命令名称（如 'preprocess', 'analyze'）
   * @param {Array} args - 命令参数
   * @param {Object} options - 执行选项
   */
  async exec(command, args = [], options = {}) {
    const { onProgress, onOutput, cwd } = options;

    return new Promise((resolve, reject) => {
      console.log(`[Novel CLI] Executing: novel ${command} ${args.join(' ')}`);
      console.log(`[Novel CLI] Working directory: ${cwd || this.projectRoot}`);

      const proc = spawn('node', [this.cliPath, command, ...args], {
        cwd: cwd || this.projectRoot,
        shell: false,
        stdio: ['ignore', 'pipe', 'pipe']
      });

      let stdout = '';
      let stderr = '';

      proc.stdout.on('data', (data) => {
        const text = data.toString();
        stdout += text;
        
        if (onOutput) {
          onOutput(text, 'stdout');
        }
        if (onProgress) {
          onProgress({ type: 'output', data: text });
        }
        
        console.log(`[Novel CLI stdout] ${text}`);
      });

      proc.stderr.on('data', (data) => {
        const text = data.toString();
        stderr += text;
        
        if (onOutput) {
          onOutput(text, 'stderr');
        }
        
        console.error(`[Novel CLI stderr] ${text}`);
      });

      proc.on('close', (code) => {
        console.log(`[Novel CLI] Process exited with code: ${code}`);
        
        if (code === 0) {
          resolve({
            success: true,
            stdout,
            stderr,
            exitCode: code
          });
        } else {
          reject(new Error(`Command failed with exit code ${code}\n${stderr}`));
        }
      });

      proc.on('error', (err) => {
        console.error(`[Novel CLI] Process error:`, err);
        reject(err);
      });
    });
  }

  /**
   * 文本预处理
   */
  async preprocess(inputFile, outputFile, options = {}) {
    const args = [inputFile];
    
    if (outputFile) {
      args.push('-o', outputFile);
    }

    return this.exec('preprocess', args, options);
  }

  /**
   * NLP 分析
   */
  async analyze(inputFile, outputFile, options = {}) {
    const args = [inputFile];
    
    if (outputFile) {
      args.push('-o', outputFile);
    }
    
    if (options.verbose) {
      args.push('--verbose');
    }

    return this.exec('analyze', args, options);
  }

  /**
   * 风格一致性检测
   */
  async checkStyle(textFile, styleFile, options = {}) {
    const args = [textFile, styleFile];
    
    return this.exec('check-style', args, options);
  }

  /**
   * 检查环境
   */
  async check(options = {}) {
    return this.exec('check', [], options);
  }

  /**
   * 获取版本信息
   */
  async version(options = {}) {
    return this.exec('--version', [], options);
  }

  /**
   * 列出插件
   */
  async listPlugins(options = {}) {
    return this.exec('plugins', ['list'], options);
  }

  /**
   * 运行插件命令
   * @param {string} pluginName - 插件名称
   * @param {string} commandName - 命令名称
   * @param {Array} args - 命令参数
   */
  async runPluginCommand(pluginName, commandName, args = [], options = {}) {
    // 注意：这需要 CLI 支持插件命令执行
    // 如果 CLI 不支持，需要直接调用 AI 工具的斜杠命令
    return this.exec('plugins:run', [pluginName, commandName, ...args], options);
  }

  /**
   * 读取文件内容
   */
  async readFile(filePath) {
    const fullPath = path.isAbsolute(filePath)
      ? filePath
      : path.join(this.projectRoot, filePath);
    
    return fs.readFile(fullPath, 'utf-8');
  }

  /**
   * 检查文件是否存在
   */
  async fileExists(filePath) {
    const fullPath = path.isAbsolute(filePath)
      ? filePath
      : path.join(this.projectRoot, filePath);
    
    try {
      await fs.access(fullPath);
      return true;
    } catch {
      return false;
    }
  }
}

module.exports = NovelCLI;
