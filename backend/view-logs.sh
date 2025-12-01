#!/bin/bash

# 后端日志查看脚本

LOG_DIR="logs"

echo "=== 后端日志查看工具 ==="
echo ""

# 检查日志目录是否存在
if [ ! -d "$LOG_DIR" ]; then
    echo "❌ 日志目录不存在，后端可能还没有运行过"
    exit 1
fi

# 显示所有日志文件
echo "📁 可用的日志文件："
ls -lh "$LOG_DIR"/*.log 2>/dev/null | awk '{print "  - " $9 " (" $5 ")"}'
echo ""

# 获取最新的日志文件
LATEST_LOG=$(ls -t "$LOG_DIR"/*.log 2>/dev/null | head -1)

if [ -z "$LATEST_LOG" ]; then
    echo "❌ 没有找到日志文件"
    exit 1
fi

echo "📄 最新日志文件: $LATEST_LOG"
echo ""
echo "=== 实时日志（按 Ctrl+C 退出）==="
echo ""

# 实时查看日志
tail -f "$LATEST_LOG"

