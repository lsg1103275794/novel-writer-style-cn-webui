# 环境变量配置指南

## 快速开始

### 1. 复制示例文件

```bash
cp .env.example .env
```

### 2. 编辑配置

根据需要修改 `.env` 文件中的配置项。

### 3. 重启服务器

```bash
npm start
```

## 配置项说明

### 服务器配置

#### PORT
- **说明**: 服务器监听端口
- **默认值**: 6988
- **示例**: `PORT=6988`

#### NODE_ENV
- **说明**: Node 运行环境
- **可选值**: `development`, `production`
- **默认值**: `development`
- **示例**: `NODE_ENV=development`

### CORS 配置

#### ALLOWED_ORIGINS
- **说明**: 生产环境允许的跨域源
- **格式**: 逗号分隔的 URL 列表
- **开发环境**: 自动允许所有 localhost 端口
- **生产环境**: 必须明确指定允许的域名
- **示例**: 
  ```env
  ALLOWED_ORIGINS=https://your-domain.com,https://www.your-domain.com
  ```

### 项目路径配置

#### NOVEL_CLI_PATH
- **说明**: Novel CLI 工具路径
- **默认值**: `../../../dist/cli.js`
- **示例**: `NOVEL_CLI_PATH=../../../dist/cli.js`

#### PROJECT_ROOT
- **说明**: 项目根目录路径
- **默认值**: `../../..`
- **示例**: `PROJECT_ROOT=../../..`

### Claude Code 配置

#### CLAUDE_CLI_PATH
- **说明**: Claude Code CLI 路径
- **默认值**: `claude` (从 PATH 查找)
- **示例**: `CLAUDE_CLI_PATH=/usr/local/bin/claude`

#### CLAUDE_CODE_GIT_BASH_PATH
- **说明**: Git Bash 路径（仅 Windows）
- **用途**: 当自动检测失败时使用
- **示例**: `CLAUDE_CODE_GIT_BASH_PATH=C:\Program Files\Git\bin\bash.exe`

### AI API Keys

#### ANTHROPIC_API_KEY
- **说明**: Anthropic Claude API 密钥
- **用途**: 直接调用 Claude API（可选）
- **示例**: `ANTHROPIC_API_KEY=sk-ant-xxxxx`

#### OPENAI_API_KEY
- **说明**: OpenAI GPT API 密钥
- **用途**: 调用 GPT API（可选）
- **示例**: `OPENAI_API_KEY=sk-xxxxx`

### 文件上传配置

#### MAX_FILE_SIZE
- **说明**: 最大文件上传大小（字节）
- **默认值**: `52428800` (50MB)
- **示例**: `MAX_FILE_SIZE=104857600` (100MB)

#### ALLOWED_FILE_TYPES
- **说明**: 允许上传的文件类型
- **默认值**: `.txt,.md`
- **示例**: `ALLOWED_FILE_TYPES=.txt,.md,.doc,.docx`

### 日志配置

#### LOG_LEVEL
- **说明**: 日志级别
- **可选值**: `debug`, `info`, `warn`, `error`
- **默认值**: `info`
- **示例**: `LOG_LEVEL=debug`

#### VERBOSE
- **说明**: 启用详细日志
- **可选值**: `true`, `false`
- **默认值**: `false`
- **示例**: `VERBOSE=true`

### 安全配置

#### ENABLE_API_KEY
- **说明**: 启用 API 密钥验证
- **可选值**: `true`, `false`
- **默认值**: `false`
- **建议**: 生产环境启用
- **示例**: `ENABLE_API_KEY=true`

#### API_KEY
- **说明**: API 访问密钥
- **用途**: 保护 API 端点
- **示例**: `API_KEY=your-secret-key-here`

### 性能配置

#### REQUEST_TIMEOUT
- **说明**: 请求超时时间（毫秒）
- **默认值**: `300000` (5 分钟)
- **示例**: `REQUEST_TIMEOUT=600000` (10 分钟)

#### WORKERS
- **说明**: 工作进程数
- **默认值**: `0` (自动 = CPU 核心数)
- **示例**: `WORKERS=4`

### 开发配置

#### DEBUG
- **说明**: 启用调试模式
- **可选值**: `true`, `false`
- **默认值**: `false`
- **示例**: `DEBUG=true`

#### HOT_RELOAD
- **说明**: 启用热重载
- **可选值**: `true`, `false`
- **默认值**: `true`
- **示例**: `HOT_RELOAD=true`

## 环境示例

### 开发环境

```env
PORT=6988
NODE_ENV=development
PROJECT_ROOT=../../..
NOVEL_CLI_PATH=../../../dist/cli.js
LOG_LEVEL=debug
VERBOSE=true
DEBUG=true
```

### 生产环境

```env
PORT=6988
NODE_ENV=production
PROJECT_ROOT=/var/www/novel-writer-style-cn
NOVEL_CLI_PATH=/var/www/novel-writer-style-cn/dist/cli.js
ALLOWED_ORIGINS=https://your-domain.com,https://www.your-domain.com
LOG_LEVEL=warn
ENABLE_API_KEY=true
API_KEY=your-secret-production-key
REQUEST_TIMEOUT=600000
```

### Docker 环境

```env
PORT=6988
NODE_ENV=production
PROJECT_ROOT=/app
NOVEL_CLI_PATH=/app/dist/cli.js
ALLOWED_ORIGINS=https://your-domain.com
LOG_LEVEL=info
```

## 安全最佳实践

### 1. 不要提交 .env 文件

确保 `.env` 在 `.gitignore` 中：

```gitignore
# 环境变量
.env
.env.local
.env.*.local
```

### 2. 使用不同的密钥

开发和生产环境使用不同的 API 密钥。

### 3. 限制 CORS 源

生产环境明确指定允许的域名：

```env
ALLOWED_ORIGINS=https://your-domain.com
```

### 4. 启用 API 密钥验证

生产环境启用 API 密钥：

```env
ENABLE_API_KEY=true
API_KEY=strong-random-key-here
```

### 5. 使用环境变量管理工具

推荐使用：
- **dotenv-vault** - 加密环境变量
- **AWS Secrets Manager** - AWS 环境
- **Azure Key Vault** - Azure 环境
- **HashiCorp Vault** - 企业级密钥管理

## 故障排查

### 问题 1: 环境变量未生效

**解决**:
1. 确认 `.env` 文件在正确位置（`webui/server/.env`）
2. 重启服务器
3. 检查文件编码（应为 UTF-8）

### 问题 2: CORS 错误

**解决**:
1. 开发环境：确认 `NODE_ENV=development`
2. 生产环境：检查 `ALLOWED_ORIGINS` 配置
3. 重启服务器

### 问题 3: 端口被占用

**解决**:
1. 修改 `PORT` 为其他值
2. 或终止占用端口的进程

### 问题 4: Claude Code 无法启动

**解决**:
1. 检查 `CLAUDE_CLI_PATH` 是否正确
2. Windows 用户检查 `CLAUDE_CODE_GIT_BASH_PATH`
3. 确认 Claude Code CLI 已安装

## 相关文档

- `README.md` - 项目说明
- `TROUBLESHOOTING.md` - 故障排查
- `fix-cors.md` - CORS 配置详解

## 参考资料

- [dotenv 文档](https://github.com/motdotla/dotenv)
- [Node.js 环境变量](https://nodejs.org/api/process.html#process_process_env)
- [Express CORS](https://expressjs.com/en/resources/middleware/cors.html)

---

**更新日期**: 2026-01-16  
**版本**: 1.0.0
