# 制造企业客户关系管理系统（CRM）

基于大数据分析的制造企业客户关系管理系统，提供客户管理、订单跟踪、销售分析和数据可视化功能。

## 技术栈

### 后端
- Node.js + Express
- MongoDB（大数据存储）
- JWT 身份认证
- 数据分析算法

### 前端
- React + TypeScript
- Ant Design（UI组件库）
- ECharts（数据可视化）
- Axios（HTTP请求）

## 功能模块

1. **客户管理**
   - 客户信息管理
   - 客户分类与标签
   - 客户生命周期管理

2. **订单管理**
   - 订单创建与跟踪
   - 订单统计分析
   - 销售预测

3. **数据分析**
   - 客户行为分析
   - 销售趋势分析
   - 客户价值评估
   - 市场细分分析

4. **数据可视化**
   - 实时仪表盘
   - 多维度数据图表
   - 交互式报表

## 项目结构

```
crm system/
├── backend/          # 后端服务
│   ├── models/       # 数据模型
│   ├── routes/       # API路由
│   ├── controllers/  # 控制器
│   ├── services/     # 业务逻辑
│   └── utils/        # 工具函数
├── frontend/         # 前端应用
│   ├── src/
│   │   ├── components/  # 组件
│   │   ├── pages/       # 页面
│   │   ├── services/    # API服务
│   │   └── utils/       # 工具函数
└── README.md
```

## 快速开始

### 前置要求

- Node.js >= 16.0.0
- MongoDB >= 4.4
- npm 或 yarn

### MongoDB 安装和启动

**⚠️ 重要：登录失败通常是因为 MongoDB 未运行。请先确保 MongoDB 已安装并启动。**

#### 方式 1：使用 Homebrew 安装（macOS 推荐）

```bash
# 添加 MongoDB 仓库
brew tap mongodb/brew

# 安装 MongoDB
brew install mongodb-community

# 启动 MongoDB 服务（随系统启动）
brew services start mongodb-community

# 或者手动启动（不随系统启动）
mongod --config /opt/homebrew/etc/mongod.conf
```

#### 方式 2：使用 MongoDB Atlas（云服务，免费）

1. 访问 https://www.mongodb.com/cloud/atlas
2. 创建免费账户和集群
3. 获取连接字符串（格式：`mongodb+srv://username:password@cluster.mongodb.net/crm_system`）
4. 更新 `backend/.env` 文件中的 `MONGODB_URI`

#### 方式 3：下载安装包

1. 访问 https://www.mongodb.com/try/download/community
2. 选择 macOS 版本下载
3. 按照安装向导完成安装
4. 启动 MongoDB 服务

#### 验证 MongoDB 是否运行

```bash
# 检查进程
ps aux | grep mongod

# 或者尝试连接
mongosh
```

如果看到连接成功，说明 MongoDB 正在运行。

**如果 MongoDB 未安装，可以使用项目根目录下的 `start-mongodb.sh` 脚本获取安装指导。**

### 安装依赖

后端：
```bash
cd backend
npm install
```

前端：
```bash
cd frontend
npm install
```

### 环境配置

1. 在 `backend` 目录下创建 `.env` 文件（可参考 `.env.example`）：
```env
MONGODB_URI=mongodb://localhost:27017/crm_system
JWT_SECRET=your_jwt_secret_key_here_change_this
PORT=3001
NODE_ENV=development
```

2. 确保 MongoDB 服务已启动

### 启动服务

**开发模式：**

后端（端口3001）：
```bash
cd backend
npm run dev  # 使用 nodemon 自动重启
# 或
npm start    # 直接启动
```

前端（端口3000）：
```bash
cd frontend
npm run dev
```

启动后访问：http://localhost:3000

### 首次使用

1. 系统启动后，需要先注册一个管理员账号
2. 访问登录页面，使用注册的账号登录
3. 开始使用系统功能

## API 接口

### 认证接口
- `POST /api/auth/register` - 用户注册
- `POST /api/auth/login` - 用户登录

### 客户管理
- `GET /api/customers` - 获取客户列表（支持分页、搜索、筛选）
- `GET /api/customers/:id` - 获取客户详情
- `POST /api/customers` - 创建客户
- `PUT /api/customers/:id` - 更新客户
- `DELETE /api/customers/:id` - 删除客户
- `GET /api/customers/stats/overview` - 客户统计

### 订单管理
- `GET /api/orders` - 获取订单列表
- `GET /api/orders/:id` - 获取订单详情
- `POST /api/orders` - 创建订单
- `PUT /api/orders/:id` - 更新订单
- `DELETE /api/orders/:id` - 删除订单
- `GET /api/orders/stats/overview` - 订单统计

### 产品管理
- `GET /api/products` - 获取产品列表
- `GET /api/products/:id` - 获取产品详情
- `POST /api/products` - 创建产品
- `PUT /api/products/:id` - 更新产品
- `DELETE /api/products/:id` - 删除产品
- `GET /api/products/stats/overview` - 产品统计

### 数据分析
- `GET /api/analytics/dashboard` - 仪表盘数据
- `GET /api/analytics/customer-behavior` - 客户行为分析
- `GET /api/analytics/sales-forecast` - 销售预测
- `GET /api/analytics/customer-segmentation` - 客户细分（RFM分析）

## 功能特性

### 客户管理
- ✅ 客户信息CRUD操作
- ✅ 客户分类（潜在、新、活跃、休眠、流失）
- ✅ 客户价值评估（高、中、低）
- ✅ 客户搜索和筛选
- ✅ 客户统计报表

### 订单管理
- ✅ 订单创建和管理
- ✅ 订单状态跟踪
- ✅ 订单统计分析
- ✅ 多产品订单支持

### 产品管理
- ✅ 产品信息管理
- ✅ 产品分类管理
- ✅ 库存管理
- ✅ 销售统计

### 数据分析
- ✅ 实时仪表盘
- ✅ 销售趋势分析
- ✅ 客户行为分析
- ✅ 销售预测（基于历史数据）
- ✅ RFM客户细分分析
- ✅ 多维度数据可视化

## 开发说明

### 后端开发
- 使用 Express 框架
- MongoDB 作为数据库
- JWT 用于身份认证
- 数据验证使用 express-validator

### 前端开发
- React 18 + TypeScript
- Ant Design 5 作为UI组件库
- ECharts 用于数据可视化
- Vite 作为构建工具

## 注意事项

1. 首次运行前请确保 MongoDB 服务已启动
2. 生产环境请修改 JWT_SECRET 为强密钥
3. 建议在生产环境使用环境变量管理敏感信息
4. 数据库连接失败时请检查 MongoDB 服务状态

