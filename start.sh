#!/bin/bash

# CRM 系统快速启动脚本

set -euo pipefail

wait_for_port() {
    local port="$1"
    local retries="${2:-15}"
    local delay="${3:-1}"

    for ((i = 0; i < retries; i++)); do
        if lsof -nP -iTCP:"$port" -sTCP:LISTEN > /dev/null 2>&1; then
            return 0
        fi
        sleep "$delay"
    done

    return 1
}

cleanup() {
    echo ""
    echo "🛑 正在停止服务..."
    if [[ -n "${BACKEND_PID:-}" ]]; then
        kill "$BACKEND_PID" 2>/dev/null || true
    fi
    if [[ -n "${FRONTEND_PID:-}" ]]; then
        kill "$FRONTEND_PID" 2>/dev/null || true
    fi
}

trap cleanup INT TERM EXIT

echo "🚀 正在启动 CRM 系统..."
echo ""

# 检查 MongoDB 是否运行
echo "📊 检查 MongoDB 状态..."
if lsof -nP -iTCP:27017 -sTCP:LISTEN > /dev/null 2>&1; then
    echo "✅ MongoDB 正在运行"
else
    echo "❌ MongoDB 未运行，正在尝试启动..."
    if command -v brew &> /dev/null; then
        brew services start mongodb-community
    else
        echo "⚠️  当前环境没有 brew，请手动启动 MongoDB"
        exit 1
    fi

    if wait_for_port 27017 20 1; then
        echo "✅ MongoDB 启动成功"
    else
        echo "❌ MongoDB 启动失败，27017 端口不可用"
        exit 1
    fi
fi

echo ""
echo "🔧 启动后端服务..."
cd "$(dirname "$0")/backend"
if [ ! -d "node_modules" ]; then
    echo "📦 安装后端依赖..."
    npm install
fi

# 在后台启动后端
npm start > /dev/null 2>&1 &
BACKEND_PID=$!

if wait_for_port 3001 20 1; then
    echo "✅ 后端服务已启动 (PID: $BACKEND_PID)"
    echo "   后端地址: http://localhost:3001"
else
    echo "❌ 后端服务启动失败，请检查 backend/logs/"
    exit 1
fi

echo ""
echo "🎨 启动前端服务..."
cd "../frontend"
if [ ! -d "node_modules" ]; then
    echo "📦 安装前端依赖..."
    npm install
fi

# 在后台启动前端
npm run dev > /dev/null 2>&1 &
FRONTEND_PID=$!
echo "✅ 前端服务已启动 (PID: $FRONTEND_PID)"
echo "   前端地址: http://localhost:3000"

echo ""
echo "✨ 启动完成！"
echo ""
echo "📝 服务信息："
echo "   - 前端: http://localhost:3000"
echo "   - 后端: http://localhost:3001"
echo ""
echo "💡 提示："
echo "   - 停止服务: 按 Ctrl+C 或运行 pkill -f 'node.*server.js' 和 pkill -f 'vite'"
echo "   - 查看日志: backend/logs/ 目录"
echo ""
echo "🌐 正在打开浏览器..."
sleep 2
open http://localhost:3000 2>/dev/null || xdg-open http://localhost:3000 2>/dev/null || echo "请手动访问 http://localhost:3000"

echo ""
echo "按 Ctrl+C 停止服务..."
wait
