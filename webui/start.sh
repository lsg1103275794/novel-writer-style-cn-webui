#!/bin/bash
# Novel Writer Style CN WebUI 启动脚本 (Linux/Mac)
# 用法: ./webui/start.sh

echo "============================================================"
echo "Novel Writer Style CN - WebUI 启动脚本"
echo "============================================================"
echo ""

# 检查 Node.js
echo "[1/5] 检查 Node.js..."
if ! command -v node &> /dev/null; then
    echo "✗ 未找到 Node.js，请先安装 Node.js >= 18.0.0"
    echo "下载地址: https://nodejs.org/"
    exit 1
fi

NODE_VERSION=$(node --version)
echo "✓ Node.js 版本: $NODE_VERSION"

# 检查依赖
echo ""
echo "[2/5] 检查依赖..."

if [ ! -d "webui/server/node_modules" ]; then
    echo "安装后端依赖..."
    cd webui/server
    npm install
    cd ../..
fi

if [ ! -d "webui/client/node_modules" ]; then
    echo "安装前端依赖..."
    cd webui/client
    npm install
    cd ../..
fi

echo "✓ 依赖检查完成"

# 创建必要目录
echo ""
echo "[3/5] 创建必要目录..."
mkdir -p samples/uploads nlp clean output
echo "✓ 目录创建完成"

# 检查端口占用
echo ""
echo "[4/5] 检查端口..."

if lsof -Pi :6988 -sTCP:LISTEN -t >/dev/null 2>&1; then
    echo "⚠ 端口 6988 已被占用，尝试终止..."
    kill -9 $(lsof -t -i:6988) 2>/dev/null
    sleep 1
fi

if lsof -Pi :36889 -sTCP:LISTEN -t >/dev/null 2>&1; then
    echo "⚠ 端口 36889 已被占用，尝试终止..."
    kill -9 $(lsof -t -i:36889) 2>/dev/null
    sleep 1
fi

echo "✓ 端口检查完成"

# 启动服务
echo ""
echo "[5/5] 启动服务..."
echo ""

# 启动后端
echo "启动后端服务器 (http://localhost:6988)..."
cd webui/server
npm run dev > ../../logs/backend.log 2>&1 &
BACKEND_PID=$!
cd ../..
sleep 3

# 启动前端
echo "启动前端服务器 (http://localhost:36889)..."
cd webui/client
npm run dev > ../../logs/frontend.log 2>&1 &
FRONTEND_PID=$!
cd ../..
sleep 3

# 保存 PID
mkdir -p logs
echo $BACKEND_PID > logs/backend.pid
echo $FRONTEND_PID > logs/frontend.pid

# 运行测试
echo ""
echo "运行功能测试..."
sleep 2
node webui/test-upload.js

echo ""
echo "============================================================"
echo "✓ WebUI 启动完成！"
echo "============================================================"
echo ""
echo "前端地址: http://localhost:36889"
echo "后端地址: http://localhost:6988"
echo ""
echo "后端 PID: $BACKEND_PID"
echo "前端 PID: $FRONTEND_PID"
echo ""
echo "提示:"
echo "- 日志文件: logs/backend.log, logs/frontend.log"
echo "- 停止服务: ./webui/stop.sh"
echo "- 查看日志: tail -f logs/backend.log"
echo "- 如遇问题，请查看 webui/TROUBLESHOOTING.md"
echo ""

# 打开浏览器 (macOS)
if [[ "$OSTYPE" == "darwin"* ]]; then
    echo "打开浏览器..."
    open http://localhost:36889
fi

# 打开浏览器 (Linux with xdg-open)
if command -v xdg-open &> /dev/null; then
    echo "打开浏览器..."
    xdg-open http://localhost:36889 2>/dev/null
fi

echo ""
echo "祝使用愉快！"
echo ""
