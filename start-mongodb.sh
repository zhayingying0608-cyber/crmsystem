#!/bin/bash

# MongoDB 启动脚本
# brew services start mongodb-community

echo "正在检查 MongoDB 安装..."

# 检查是否已安装 MongoDB
if command -v mongod &> /dev/null; then
    echo "找到 MongoDB，正在启动..."
    mongod --dbpath ~/data/db &
    echo "MongoDB 已启动"
elif [ -f "/opt/homebrew/bin/mongod" ]; then
    echo "找到 MongoDB，正在启动..."
    /opt/homebrew/bin/mongod --dbpath ~/data/db &
    echo "MongoDB 已启动"
elif [ -f "/usr/local/bin/mongod" ]; then
    echo "找到 MongoDB，正在启动..."
    /usr/local/bin/mongod --dbpath ~/data/db &
    echo "MongoDB 已启动"
else
    echo "❌ MongoDB 未安装"
    echo ""
    echo "请选择以下方式之一安装 MongoDB："
    echo ""
    echo "方式 1：使用 Homebrew 安装（推荐）"
    echo "  brew tap mongodb/brew"
    echo "  brew install mongodb-community"
    echo "  brew services start mongodb-community"
    echo ""
    echo "方式 2：下载安装包"
    echo "  访问：https://www.mongodb.com/try/download/community"
    echo "  选择 macOS 版本下载安装"
    echo ""
    echo "方式 3：使用 MongoDB Atlas（云服务，免费）"
    echo "  1. 访问 https://www.mongodb.com/cloud/atlas"
    echo "  2. 创建免费账户"
    echo "  3. 创建集群并获取连接字符串"
    echo "  4. 更新 backend/.env 中的 MONGODB_URI"
    echo ""
    exit 1
fi

# 创建数据目录（如果不存在）
mkdir -p ~/data/db

