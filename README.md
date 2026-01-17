# Novel Writer Style CN - WebUI 版本

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Node](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen.svg)](https://nodejs.org/)
[![Status](https://img.shields.io/badge/status-development-orange.svg)](https://github.com/lsg1103275794/novel-writer-style-cn-webui)

> 🚀 基于规格驱动开发（SDD）的 AI 智能小说创作助手 - WebUI 可视化版本
>
> 🎨 **全新功能**：AI风格学习与模仿 + 可视化 6 步工作流
>
> ⚠️ **开发状态**：本版本处于开发阶段，功能和文档持续完善中，不保证稳定性

---

## ⚠️ 重要说明

### 开发状态

- **当前版本**：v0.23.0-dev（开发中）
- **测试环境**：Windows 10/11
- **测试平台**：Claude Code CLI
- **WebUI 状态**：基础功能可用，部分功能待完善
- **文档状态**：持续更新中

### 已测试功能

✅ **Windows 环境**：
- Claude Code CLI 调用 ✓
- WebUI 前端界面 ✓
- 后端 API 服务 ✓
- 文件上传功能 ✓
- NLP 分析功能 ✓
- 实时流式输出 ✓

⏳ **待测试**：
- Mac/Linux 环境
- 其他 AI 平台集成
- 大规模文件处理
- 长时间运行稳定性

### 纯 CLI 版本

如果你需要稳定的生产环境版本，请使用纯 CLI 版本：

**GitHub 仓库**: [lsg1103275794/novel-writer-style-cn](https://github.com/lsg1103275794/novel-writer-style-cn)

```bash
# 安装纯 CLI 版本（稳定）
npm install -g novel-writer-style-cn
```

---

## ✨ 核心特性

### 🎨 **WebUI 可视化界面**（本版本特色）

#### 6 步工作流可视化
- **Step 1: 样本准备** - 拖拽上传或选择样本文件
- **Step 2: 文本预处理** - 智能清理和格式化
- **Step 3: NLP 分析** - 词汇、句法、情感三维度分析
- **Step 4: 风格学习** - Claude AI 深度学习作者风格
- **Step 5: AI 创作** - 基于学习风格的创作
- **Step 6: 一致性检测** - 实时验证风格匹配度

#### 实时交互体验
- 🔄 **实时流式输出** - 在浏览器中实时查看 Claude 的分析过程
- 📁 **工作目录管理** - 支持项目选择和自定义路径
- 🎯 **可视化分析** - NLP 分析结果图表展示
- 🌙 **深色/浅色主题** - 苹果风格设计，护眼模式

### 📚 **传统优势功能**（继承自纯 CLI 版本）

- 🎯 **七步方法论** - 基于规格驱动开发（SDD）的系统化创作流程
- 🎨 **风格学习系统** - AI 学习任何作者的写作风格并进行高质量模仿
- 📊 **NLP 分析引擎** - 基于真实算法的量化分析（词汇、句法、情感）
- 🤖 **智能辅助** - AI 理解上下文，提供针对性创作建议
- 📝 **中文优化** - 专为中文小说创作设计
- 🔌 **插件系统** - 可扩展功能，如真实人声、翻译、风格模仿等

---

## 🚀 快速开始

### 前置要求

- **Node.js** >= 18.0.0
- **Claude CLI** (用于 AI 功能)
- **npm** 或 **yarn**
- **操作系统**: Windows 10/11（已测试）/ Mac / Linux（待测试）

### 安装步骤

#### 1. 克隆仓库

```bash
git clone https://github.com/lsg1103275794/novel-writer-style-cn-webui.git
cd novel-writer-style-cn-webui
```

#### 2. 安装依赖

```bash
# 安装 CLI 依赖
npm install

# 安装 WebUI 后端依赖
cd webui/server
npm install

# 安装 WebUI 前端依赖
cd ../client
npm install

# 返回根目录
cd ../..
```

#### 3. 安装 Claude CLI

```bash
# 使用 npm 全局安装
npm install -g @anthropic-ai/claude-code

# 验证安装
claude --version
```

#### 4. 启动 WebUI

**Windows (PowerShell)**:
```powershell
.\webui\start.ps1
```

**Mac/Linux (Bash)**:
```bash
chmod +x webui/start.sh
./webui/start.sh
```

#### 5. 访问界面

打开浏览器访问: **http://localhost:36889**

> 💡 **端口说明**：
> - 前端界面：http://localhost:36889
> - 后端 API：http://localhost:6988

---

## 📖 使用指南

### WebUI 工作流

#### Step 1: 样本准备

1. 点击"📁 样本准备"步骤
2. 选择上传方式：
   - **拖拽上传** - 直接拖拽 .txt 或 .md 文件
   - **选择文件** - 从已有样本中选择
   - **输入路径** - 手动输入文件路径

#### Step 2: 文本预处理

1. 选择样本文件
2. 点击"🔧 开始预处理"
3. 查看清理后的文本和质量评估

#### Step 3: NLP 分析

1. 选择预处理后的文件
2. 点击"🔬 开始分析"
3. 查看分析结果：
   - **词汇特征** - 词汇丰富度、平均词长、高频词
   - **句法特征** - 句长分布、复杂句比例
   - **情感特征** - 情感倾向、情感强度

#### Step 4: 风格学习 (Claude AI)

1. 选择 NLP 分析结果文件
2. 输入风格名称（如"金庸风格"）
3. 点击"🚀 开始风格学习"
4. 实时查看 Claude 的分析过程
5. 风格配置自动保存到 `memory/styles/`

#### Step 5: AI 创作

1. 输入创作提示词
2. 选择风格配置
3. 设置字数要求
4. 点击"✍️ 开始创作"
5. 查看 AI 生成的内容

#### Step 6: 一致性检测

1. 选择创作内容和风格配置
2. 点击"✅ 开始检测"
3. 查看匹配度报告和改进建议

### 工作目录管理

#### 使用项目管理

1. 点击顶部的"➕ 新建"按钮
2. 输入项目名称（如 `my-novel`）
3. 项目自动创建在 `webui/projects/my-novel/`

#### 使用自定义路径

1. 点击顶部的"📂 浏览"按钮
2. 输入绝对路径（如 `D:\my-novels\project-name`）
3. 点击"确定"

**支持的路径格式**:
```
Windows: D:\my-novels\project-name
Mac:     /Users/yourname/novels/project-name
Linux:   /home/yourname/novels/project-name
```

### CLI 命令（仍然可用）

WebUI 版本保留了所有 CLI 功能：

```bash
# 初始化项目
novel init my-novel

# 文本预处理
novel preprocess samples/example.txt

# NLP 分析
novel analyze samples/example.txt --verbose

# 风格一致性检测
novel check-style content.txt style-config.json

# 查看帮助
novel --help
```

---

## 🏗️ 架构说明

### 技术栈

**前端**:
- React 18
- Vite
- Zustand (状态管理)
- Tailwind CSS
- Socket.IO Client

**后端**:
- Node.js + Express
- Socket.IO (实时通信)
- fs-extra (文件操作)

**CLI 核心**:
- Commander.js
- Inquirer.js
- Segment (中文分词)

### 寄生式架构

```
WebUI 前端 → WebSocket → Node.js 后端 → spawn() → Claude CLI → Claude AI API
                                    ↓
                              stdout streaming
                                    ↓
                         WebSocket push to 前端
```

**核心理念**：
- WebUI 不直接调用 Claude API
- 通过 `child_process.spawn()` 调用 Claude CLI
- 保证与纯 CLI 版本功能完全一致
- 实时捕获 stdout 并通过 WebSocket 推送到前端

### 目录结构

```
novel-writer-style-cn-webui/
├── webui/                    # WebUI 相关
│   ├── client/              # React 前端
│   │   ├── src/
│   │   │   ├── components/  # React 组件
│   │   │   ├── stores/      # Zustand 状态管理
│   │   │   ├── hooks/       # 自定义 Hooks
│   │   │   └── utils/       # 工具函数
│   │   └── package.json
│   ├── server/              # Node.js 后端
│   │   ├── src/
│   │   │   ├── routes/      # API 路由
│   │   │   ├── services/    # 业务逻辑
│   │   │   └── utils/       # 工具函数
│   │   └── package.json
│   ├── projects/            # 项目工作区
│   ├── webui_docs/          # WebUI 文档
│   └── start.ps1/start.sh   # 启动脚本
├── dist/                    # CLI 核心代码
├── plugins/                 # 插件系统
├── templates/               # 项目模板
├── docs/                    # 文档
└── package.json             # CLI 包配置
```

---

## 🔧 配置

### 环境变量

创建 `webui/server/.env` 文件：

```env
# 服务器端口
PORT=6988

# Claude CLI 路径（可选，自动检测）
CLAUDE_CLI_PATH=D:\Program Files\nodejs\node_global\node_modules\@anthropic-ai\claude-code\cli.js

# 项目目录
PROJECTS_DIR=./projects
```

### Claude CLI 配置

确保 Claude CLI 已正确配置：

```bash
# 检查 Claude CLI
claude --version

# 登录（如果需要）
claude login
```

---

## 📚 文档

### WebUI 文档

- [工作目录功能](webui/webui_docs/WORKING_DIRECTORY_FEATURE.md)
- [自定义路径功能](webui/webui_docs/CUSTOM_PATH_FEATURE.md)
- [快速开始指南](webui/webui_docs/WORKING_DIRECTORY_QUICKSTART.md)
- [实现总结](webui/webui_docs/IMPLEMENTATION_SUMMARY_WORKING_DIRECTORY.md)

### CLI 文档（继承自纯 CLI 版本）

- [完整使用指南](docs/usage-guide.md)
- [七步方法论](docs/METHODOLOGY.md)
- [NLP 分析流程](docs/nlp-analysis-flow.md)
- [风格学习集成](docs/STYLE_LEARNING_INTEGRATION.md)

---

## 🎯 使用场景

### 适合使用 WebUI 版本

✅ **图形化操作** - 喜欢可视化界面，不熟悉命令行  
✅ **实时反馈** - 需要看到 AI 的实时分析过程  
✅ **学习探索** - 初次使用，想了解各个功能  
✅ **项目管理** - 需要在多个项目间快速切换  
✅ **Windows 用户** - 已在 Windows 上测试通过

### 适合使用纯 CLI 版本

✅ **自动化脚本** - 需要在脚本中调用  
✅ **CI/CD 集成** - 持续集成/部署流程  
✅ **远程服务器** - 无图形界面的服务器环境  
✅ **批量处理** - 需要批量处理大量文件  
✅ **稳定性要求** - 需要生产环境稳定版本

---

## 🐛 故障排除

### WebUI 无法启动

**问题**: 端口被占用

```bash
# Windows
netstat -ano | findstr :6988
taskkill /PID <PID> /F

# Mac/Linux
lsof -ti:6988 | xargs kill -9
```

**问题**: Claude CLI 未找到

```bash
# 检查安装
npm list -g @anthropic-ai/claude-code

# 重新安装
npm install -g @anthropic-ai/claude-code
```

### Claude 执行失败

**问题**: 权限错误

```bash
# 检查 Claude CLI 权限
claude --version

# 重新登录
claude login
```

**问题**: 工作目录不存在

确保指定的工作目录存在且有读写权限。

---

## 🔄 从纯 CLI 迁移

如果你已经在使用纯 CLI 版本，可以无缝迁移到 WebUI 版本：

### 1. 保留现有项目

你的现有项目可以直接在 WebUI 中使用：

```
1. 点击 "📂 浏览" 按钮
2. 输入现有项目的路径
3. 所有文件和配置都会被识别
```

### 2. CLI 命令仍然可用

WebUI 版本包含完整的 CLI 功能，所有命令都可以继续使用。

### 3. 共享配置

`.claude/commands/` 目录中的斜杠命令在 CLI 和 WebUI 中都可用。

---

## 🤝 贡献

欢迎贡献代码、报告问题或提出建议！

### 开发环境设置

```bash
# 克隆仓库
git clone https://github.com/lsg1103275794/novel-writer-style-cn-webui.git

# 安装依赖
npm install
cd webui/server && npm install
cd ../client && npm install

# 开发模式
# 终端 1: 启动后端
cd webui/server && npm start

# 终端 2: 启动前端
cd webui/client && npm run dev
```

### 提交规范

遵循 [Conventional Commits](https://www.conventionalcommits.org/zh-hans/) 规范：

```
feat(webui): 添加项目导出功能
fix(cli): 修复文件路径解析问题
docs(readme): 更新安装说明
```

---

## 📄 许可证

MIT License - 详见 [LICENSE](LICENSE) 文件

---

## 🔗 相关链接

- **纯 CLI 版本（稳定）**: [lsg1103275794/novel-writer-style-cn](https://github.com/lsg1103275794/novel-writer-style-cn)
- **NPM 包**: [novel-writer-style-cn](https://www.npmjs.com/package/novel-writer-style-cn)
- **问题反馈**: [GitHub Issues](https://github.com/lsg1103275794/novel-writer-style-cn-webui/issues)

---

## 📮 联系方式

- **GitHub**: [@lsg1103275794](https://github.com/lsg1103275794)
- **项目主页**: [Novel Writer Style CN](https://github.com/lsg1103275794/novel-writer-style-cn)

---

## 🌟 项目矩阵

WordFlowLab 围绕 AI 辅助小说创作展开多维度探索：

| 项目 | 类型 | 状态 | 说明 |
|------|------|------|------|
| **[Novel-Writer-Style-CN](https://github.com/lsg1103275794/novel-writer-style-cn)** | CLI | ✅ 稳定 | 纯命令行版本，生产环境推荐 |
| **[Novel-Writer-Style-CN-WebUI](https://github.com/lsg1103275794/novel-writer-style-cn-webui)** | WebUI | 🚧 开发中 | 可视化版本，本仓库 |

---

<div align="center">

**Novel Writer Style CN - WebUI 版本**

让 AI 辅助创作更直观、更高效

[⬆ 回到顶部](#novel-writer-style-cn---webui-版本)

</div>
