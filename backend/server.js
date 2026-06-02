const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');
const util = require('util');

dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();

// 创建日志目录
const logDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir);
}

// 日志文件路径
const logFile = path.join(logDir, `server-${new Date().toISOString().split('T')[0]}.log`);

// 保存原始的 console 方法
const originalLog = console.log.bind(console);
const originalError = console.error.bind(console);

const formatLogArg = (arg) => {
  if (arg instanceof Error) {
    return arg.stack || arg.message;
  }

  if (typeof arg === 'string') {
    return arg;
  }

  return util.inspect(arg, { depth: null, breakLength: Infinity });
};

// 日志函数：同时输出到控制台和文件
const log = (message, type = 'info') => {
  const timestamp = new Date().toISOString();
  const logMessage = `[${timestamp}] [${type.toUpperCase()}] ${message}\n`;

  // 输出到控制台（使用原始方法避免递归）
  if (type === 'error') {
    originalError(logMessage.trim());
  } else {
    originalLog(logMessage.trim());
  }

  // 写入文件
  fs.appendFileSync(logFile, logMessage);
};

// 重写 console.log 和 console.error 以同时写入文件
console.log = (...args) => {
  const message = args.map(formatLogArg).join(' ');
  log(message, 'info');
};

console.error = (...args) => {
  const message = args.map(formatLogArg).join(' ');
  log(message, 'error');
};

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 路由
app.use('/api/auth', require('./routes/auth'));
app.use('/api/customers', require('./routes/customers'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/products', require('./routes/products'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/contracts', require('./routes/contracts'));
app.use('/api/opportunities', require('./routes/opportunities'));
app.use('/api/tasks', require('./routes/tasks'));
app.use('/api/inventory', require('./routes/inventory'));
app.use('/api/audit-logs', require('./routes/auditLogs'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/contacts', require('./routes/contacts'));
app.use('/api/follow-ups', require('./routes/followUps'));
app.use('/api/payments', require('./routes/payments'));
app.use('/api/invoices', require('./routes/invoices'));
app.use('/api/employees', require('./routes/employees'));
app.use('/api/departments', require('./routes/departments'));
app.use('/api/roles', require('./routes/roles'));
app.use('/api/approvals', require('./routes/approvals'));
app.use('/api/ai', require('./routes/ai'));

// 错误处理中间件（必须放在所有路由之后）
app.use((err, req, res, next) => {
  console.error('服务器错误:', err);
  res.status(err.status || 500).json({
    message: err.message || '服务器内部错误',
    error: process.env.NODE_ENV === 'development' ? err : {}
  });
});

// 处理未捕获的 Promise 拒绝
process.on('unhandledRejection', (reason, promise) => {
  console.error('未处理的 Promise 拒绝:', reason);
});

// 处理未捕获的异常
process.on('uncaughtException', (err) => {
  console.error('未捕获的异常:', err);
  process.exit(1);
});

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/crm_system';
const PORT = process.env.PORT || 3001;

const startServer = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('MongoDB连接成功');

    app.listen(PORT, () => {
      console.log(`服务器运行在端口 ${PORT}`);
      console.log(`日志文件: ${logFile}`);
    });
  } catch (err) {
    console.error('MongoDB连接失败:', err);
    process.exit(1);
  }
};

startServer();
