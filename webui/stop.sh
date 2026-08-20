#!/bin/bash
# Novel Writer Style CN WebUI 停止脚本 (Linux/Mac)
# 用法: ./webui/stop.sh

echo "============================================================"
echo "Novel Writer Style CN - WebUI 停止脚本"
echo "============================================================"
echo ""

# 停止后端
if [ -f "logs/backend.pid" ]; then
    BACKEND_PID=$(cat logs/backend.pid)
    if ps -p $BACKEND_PID > /dev/null 2>&1; then
        echo "停止后端服务器 (PID: $BACKEND_PID)..."
        kill $BACKEND_PID
        echo "✓ 后端已停止"
    else
        echo "⚠ 后端进程不存在"
    fi
    rm logs/backend.pid
else
    echo "⚠ 未找到后端 PID 文件"
fi

# 停止前端
if [ -f "logs/frontend.pid" ]; then
    FRONTEND_PID=$(cat logs/frontend.pid)
    if ps -p $FRONTEND_PID > /dev/null 2>&1; then
        echo "停止前端服务器 (PID: $FRONTEND_PID)..."
        kill $FRONTEND_PID
        echo "✓ 前端已停止"
    else
        echo "⚠ 前端进程不存在"
    fi
    rm logs/frontend.pid
else
    echo "⚠ 未找到前端 PID 文件"
fi

# 强制清理端口
echo ""
echo "清理端口..."
if lsof -Pi :6988 -sTCP:LISTEN -t >/dev/null 2>&1; then
    kill -9 $(lsof -t -i:6988) 2>/dev/null
    echo "✓ 端口 6988 已清理"
fi

if lsof -Pi :36889 -sTCP:LISTEN -t >/dev/null 2>&1; then
    kill -9 $(lsof -t -i:36889) 2>/dev/null
    echo "✓ 端口 36889 已清理"
fi

echo ""
echo "============================================================"
echo "✓ WebUI 已停止"
echo "============================================================"
echo ""
