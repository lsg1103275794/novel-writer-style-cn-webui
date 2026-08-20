/**
 * Claude Code 执行服务
 * 通过子进程调用 Claude CLI，实现斜杠命令的真实执行
 * 
 * 基于 opcode 项目的架构设计
 */

const { spawn, execSync } = require('child_process');
const EventEmitter = require('events');
const path = require('path');
const fs = require('fs');

// 默认模型 - 使用最新的 Claude Sonnet 4.5
const DEFAULT_MODEL = 'claude-sonnet-4-5-20250929';

class ClaudeExecutor extends EventEmitter {
  constructor() {
    super();
    this.sessions = new Map();
    this.claudeCliPath = null; // 缓存 Claude CLI 路径
  }

  /**
   * 动态查找 Claude CLI 路径
   * 支持多种安装方式和路径
   */
  findClaudeCliPath() {
    if (this.claudeCliPath) {
      return this.claudeCliPath;
    }

    const isWindows = process.platform === 'win32';

    if (isWindows) {
      // Windows: 尝试多种方式查找 Claude CLI
      const possiblePaths = [];

      // 1. 从环境变量 CLAUDE_CLI_PATH 获取（用户可自定义）
      if (process.env.CLAUDE_CLI_PATH) {
        possiblePaths.push(process.env.CLAUDE_CLI_PATH);
      }

      // 2. 从 npm prefix 获取
      try {
        const npmPrefix = execSync('npm config get prefix', { encoding: 'utf8' }).trim();
        if (npmPrefix) {
          possiblePaths.push(path.join(npmPrefix, 'node_modules', '@anthropic-ai', 'claude-code', 'cli.js'));
        }
      } catch (e) {
        // 忽略错误
      }

      // 3. 从 where claude 命令获取 .cmd 文件位置，推断 cli.js 路径
      try {
        const claudeCmdPath = execSync('where claude', { encoding: 'utf8' }).trim().split('\n')[0];
        if (claudeCmdPath) {
          const cmdDir = path.dirname(claudeCmdPath);
          possiblePaths.push(path.join(cmdDir, 'node_modules', '@anthropic-ai', 'claude-code', 'cli.js'));
        }
      } catch (e) {
        // 忽略错误
      }

      // 4. 常见的 npm 全局安装路径
      const commonPaths = [
        path.join(process.env.APPDATA || '', 'npm', 'node_modules', '@anthropic-ai', 'claude-code', 'cli.js'),
        path.join(process.env.LOCALAPPDATA || '', 'npm', 'node_modules', '@anthropic-ai', 'claude-code', 'cli.js'),
        'C:\\Program Files\\nodejs\\node_modules\\@anthropic-ai\\claude-code\\cli.js',
        'D:\\Program Files\\nodejs\\node_global\\node_modules\\@anthropic-ai\\claude-code\\cli.js',
      ];
      possiblePaths.push(...commonPaths);

      // 5. 用户目录下的 npm 全局安装
      if (process.env.USERPROFILE) {
        possiblePaths.push(path.join(process.env.USERPROFILE, 'AppData', 'Roaming', 'npm', 'node_modules', '@anthropic-ai', 'claude-code', 'cli.js'));
      }

      // 查找第一个存在的路径
      for (const p of possiblePaths) {
        if (p && fs.existsSync(p)) {
          console.log(`[ClaudeExecutor] Found Claude CLI at: ${p}`);
          this.claudeCliPath = p;
          return p;
        }
      }

      console.log(`[ClaudeExecutor] Claude CLI not found in any of the searched paths`);
      return null;
    } else {
      // Unix/Mac: 直接使用 claude 命令
      return 'claude';
    }
  }

  /**
   * 检测 Claude CLI 是否可用
   */
  async checkClaudeAvailable() {
    return new Promise((resolve) => {
      const isWindows = process.platform === 'win32';
      let testProcess;

      if (isWindows) {
        const cliPath = this.findClaudeCliPath();
        if (!cliPath) {
          console.log(`[ClaudeExecutor] Claude CLI path not found`);
          resolve({ available: false, error: 'Claude CLI not found. Please set CLAUDE_CLI_PATH environment variable.' });
          return;
        }

        console.log(`[ClaudeExecutor] Checking Claude CLI at: ${cliPath}`);
        testProcess = spawn('node', [cliPath, '--version'], { stdio: 'pipe' });
      } else {
        testProcess = spawn('claude', ['--version'], { stdio: 'pipe' });
      }

      let output = '';
      testProcess.stdout.on('data', (data) => {
        output += data.toString();
      });

      testProcess.on('close', (code) => {
        const hasVersion = output.toLowerCase().includes('claude') || /\d+\.\d+\.\d+/.test(output);
        if (code === 0 && hasVersion) {
          console.log(`[ClaudeExecutor] Claude CLI detected: ${output.trim()}`);
          resolve({ available: true, version: output.trim() });
        } else {
          console.log(`[ClaudeExecutor] Claude CLI check failed, code=${code}, output=${output}`);
          resolve({ available: false, error: 'Claude CLI not found' });
        }
      });

      testProcess.on('error', (err) => {
        console.log(`[ClaudeExecutor] Claude CLI error: ${err.message}`);
        resolve({ available: false, error: 'Claude CLI not installed' });
      });

      setTimeout(() => {
        testProcess.kill();
        console.log(`[ClaudeExecutor] Claude CLI check timeout`);
        resolve({ available: false, error: 'Claude CLI check timeout' });
      }, 10000);
    });
  }

  /**
   * 执行 Claude Code 命令
   */
  async execute(options) {
    const {
      projectPath,
      prompt,
      model = DEFAULT_MODEL,
      sessionId = null,
      workingDirectory = null // 新增：可选的工作目录约束
    } = options;

    const sid = sessionId || this.generateSessionId();
    
    // 如果指定了工作目录，验证 projectPath 是否在其中
    let effectiveProjectPath = projectPath;
    if (workingDirectory) {
      const path = require('path');
      const fs = require('fs');
      
      // 确保工作目录存在
      if (!fs.existsSync(workingDirectory)) {
        throw new Error(`工作目录不存在: ${workingDirectory}`);
      }
      
      // 使用工作目录作为执行路径
      effectiveProjectPath = workingDirectory;
      console.log(`[ClaudeExecutor] Using working directory: ${workingDirectory}`);
    }
    
    console.log(`[ClaudeExecutor] Starting execution:`);
    console.log(`  Session ID: ${sid}`);
    console.log(`  Project Path: ${effectiveProjectPath}`);
    console.log(`  Prompt: ${prompt.substring(0, 100)}...`);
    console.log(`  Model: ${model}`);

    const isWindows = process.platform === 'win32';
    let claudeProcess;

    const baseArgs = [
      '--dangerously-skip-permissions',
      '--permission-mode', 'bypassPermissions',
      '--print',
      '--model', model
    ];

    if (sessionId) {
      baseArgs.unshift('--resume', sessionId);
    }

    if (isWindows) {
      const cliPath = this.findClaudeCliPath();
      if (!cliPath) {
        throw new Error('Claude CLI not found. Please set CLAUDE_CLI_PATH environment variable.');
      }

      const args = [cliPath, ...baseArgs, '-p', prompt];
      
      // Windows 兼容性配置 - 借鉴 claude-launcher.js
      const windowsEnv = {
        ...process.env,
        CLAUDE_PROJECT_DIR: projectPath,
        CLAUDE_CODE_WINDOWS_MODE: 'true',
        PYTHONIOENCODING: 'utf-8',
        LANG: 'en_US.UTF-8',
        // 移除 --encoding=utf8，这个选项在 NODE_OPTIONS 中不被允许
        // 使用 PYTHONIOENCODING 和 LANG 来处理编码问题
      };

      console.log(`[ClaudeExecutor] Windows command: node ${cliPath} ${baseArgs.join(' ')} -p "${prompt.substring(0, 50)}..."`);

      claudeProcess = spawn('node', args, {
        cwd: effectiveProjectPath,
        env: windowsEnv,
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: false // 确保可以看到进程
      });

      // 立即关闭 stdin，防止 Claude CLI 等待输入
      claudeProcess.stdin.end();
      
      console.log(`[ClaudeExecutor] Process spawned, PID: ${claudeProcess.pid}`);
    } else {
      const args = [...baseArgs, '-p', prompt];
      console.log(`[ClaudeExecutor] Unix command: claude ${baseArgs.join(' ')} -p "${prompt.substring(0, 50)}..."`);

      claudeProcess = spawn('claude', args, {
        cwd: effectiveProjectPath,
        env: { ...process.env, CLAUDE_PROJECT_DIR: effectiveProjectPath }
      });

      // 立即关闭 stdin
      claudeProcess.stdin.end();
      
      console.log(`[ClaudeExecutor] Process spawned, PID: ${claudeProcess.pid}`);
    }

    console.log(`[ClaudeExecutor] Platform: ${process.platform}`);

    const session = {
      id: sid,
      process: claudeProcess,
      projectPath: effectiveProjectPath,
      prompt,
      model,
      startTime: Date.now(),
      status: 'running',
      output: '',
      error: ''
    };

    this.sessions.set(sid, session);

    claudeProcess.stdout.on('data', (data) => {
      const content = data.toString('utf8');
      session.output += content;
      console.log(`[ClaudeExecutor] Output (${sid}): ${content.substring(0, 100)}...`);
      this.emit('output', { sessionId: sid, content, timestamp: Date.now() });
    });

    claudeProcess.stderr.on('data', (data) => {
      const content = data.toString('utf8');
      session.error += content;
      console.log(`[ClaudeExecutor] Error (${sid}): ${content}`);
      this.emit('error', { sessionId: sid, content, timestamp: Date.now() });
    });

    claudeProcess.on('close', (code) => {
      const duration = Date.now() - session.startTime;
      session.status = code === 0 ? 'completed' : 'error';
      session.exitCode = code;
      session.duration = duration;
      console.log(`[ClaudeExecutor] Process closed (${sid}): code=${code}, duration=${duration}ms`);
      this.emit('complete', { sessionId: sid, exitCode: code, status: session.status, duration, output: session.output });
    });

    claudeProcess.on('error', (err) => {
      console.error(`[ClaudeExecutor] Process error (${sid}):`, err);
      session.status = 'error';
      session.error = err.message;
      this.emit('error', { sessionId: sid, content: `Process error: ${err.message}`, fatal: true });
    });

    return sid;
  }

  cancel(sessionId) {
    const session = this.sessions.get(sessionId);
    if (!session) {
      console.log(`[ClaudeExecutor] Session not found: ${sessionId}`);
      return false;
    }
    if (session.process && session.status === 'running') {
      console.log(`[ClaudeExecutor] Cancelling session: ${sessionId}`);
      session.process.kill('SIGTERM');
      session.status = 'cancelled';
      this.emit('cancelled', { sessionId, timestamp: Date.now() });
      return true;
    }
    return false;
  }

  getSession(sessionId) {
    const session = this.sessions.get(sessionId);
    if (!session) return null;
    return {
      id: session.id,
      status: session.status,
      startTime: session.startTime,
      duration: session.duration || (Date.now() - session.startTime),
      output: session.output,
      error: session.error,
      exitCode: session.exitCode
    };
  }

  getRunningSessions() {
    const running = [];
    for (const [id, session] of this.sessions) {
      if (session.status === 'running') {
        running.push({
          id,
          projectPath: session.projectPath,
          prompt: session.prompt,
          startTime: session.startTime,
          duration: Date.now() - session.startTime
        });
      }
    }
    return running;
  }

  cleanup(maxAge = 3600000) {
    const now = Date.now();
    let cleaned = 0;
    for (const [id, session] of this.sessions) {
      if (session.status !== 'running' && (now - session.startTime) > maxAge) {
        this.sessions.delete(id);
        cleaned++;
      }
    }
    console.log(`[ClaudeExecutor] Cleaned up ${cleaned} old sessions`);
    return cleaned;
  }

  generateSessionId() {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 9);
    return `claude-${timestamp}-${random}`;
  }
}

let instance = null;
function getClaudeExecutor() {
  if (!instance) {
    instance = new ClaudeExecutor();
  }
  return instance;
}

module.exports = { ClaudeExecutor, getClaudeExecutor, DEFAULT_MODEL };
