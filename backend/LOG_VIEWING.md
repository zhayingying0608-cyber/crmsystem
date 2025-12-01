# 后端日志查看指南

## 📋 查看日志的方法

### 方法 1：使用日志查看脚本（推荐）

在 `backend` 目录下运行：

```bash
cd backend
./view-logs.sh
```

这个脚本会：
- 显示所有可用的日志文件
- 自动打开最新的日志文件
- 实时跟踪日志更新（类似 `tail -f`）

按 `Ctrl+C` 退出实时查看。

### 方法 2：直接查看日志文件

日志文件保存在 `backend/logs/` 目录下，文件名格式为：`server-YYYY-MM-DD.log`

#### 查看最新日志文件的最后 50 行：
```bash
tail -n 50 backend/logs/server-$(date +%Y-%m-%d).log
```

#### 实时查看日志（跟随新日志）：
```bash
tail -f backend/logs/server-$(date +%Y-%m-%d).log
```

#### 查看所有日志文件：
```bash
ls -lh backend/logs/
```

#### 查看特定日期的日志：
```bash
cat backend/logs/server-2025-11-16.log
```

### 方法 3：在终端中查看（如果后端在前台运行）

如果你在终端中直接运行 `npm start`（不是后台运行），日志会直接显示在终端中。

## 📁 日志文件位置

- **目录**：`backend/logs/`
- **格式**：`server-YYYY-MM-DD.log`
- **示例**：`server-2025-11-16.log`

## 🔍 日志格式

每条日志包含：
- **时间戳**：ISO 格式（例如：`2025-11-16T04:56:37.228Z`）
- **日志级别**：`INFO` 或 `ERROR`
- **消息内容**：具体的日志信息

示例：
```
[2025-11-16T04:56:37.228Z] [INFO] 服务器运行在端口 3001
[2025-11-16T04:56:37.403Z] [INFO] MongoDB连接成功
[2025-11-16T04:56:40.123Z] [ERROR] MongoDB连接失败: connect ECONNREFUSED
```

## 💡 常用命令

### 搜索错误日志：
```bash
grep ERROR backend/logs/server-$(date +%Y-%m-%d).log
```

### 搜索特定关键词：
```bash
grep "MongoDB" backend/logs/server-$(date +%Y-%m-%d).log
```

### 查看日志文件大小：
```bash
du -h backend/logs/*.log
```

### 清空今天的日志（谨慎使用）：
```bash
> backend/logs/server-$(date +%Y-%m-%d).log
```

## ⚠️ 注意事项

1. 日志文件会自动按日期创建，每天一个文件
2. 日志文件会持续增长，建议定期清理旧日志
3. 日志文件已添加到 `.gitignore`，不会被提交到 Git

