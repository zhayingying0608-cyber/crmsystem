# MongoDB 安装和启动指南

## 问题
登录失败是因为 MongoDB 数据库未运行。后端无法连接数据库，导致无法验证用户登录。

## 解决方案

### 方案 1：使用 Homebrew 安装 MongoDB（推荐）

```bash
# 安装 MongoDB
brew tap mongodb/brew
brew install mongodb-community

# 启动 MongoDB 服务
brew services start mongodb-community

# 或者手动启动（不随系统启动）
mongod --config /opt/homebrew/etc/mongod.conf
```

### 方案 2：使用 Docker 运行 MongoDB

```bash
# 拉取 MongoDB 镜像
docker pull mongo:latest

# 运行 MongoDB 容器
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

### 方案 3：使用 MongoDB Atlas（云服务）

1. 访问 https://www.mongodb.com/cloud/atlas
2. 创建免费账户和集群
3. 获取连接字符串
4. 更新 `backend/.env` 文件中的 `MONGODB_URI`

## 验证 MongoDB 是否运行

```bash
# 检查进程
ps aux | grep mongod

# 或者尝试连接
mongosh
```

## 重启后端服务

MongoDB 启动后，需要重启后端服务：

```bash
cd backend
npm start
```

