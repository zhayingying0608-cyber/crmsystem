# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

基于大数据分析的制造企业客户关系管理系统，专注于**汽车行业**。采用 React 前端 + Express 后端的全栈架构，使用 MongoDB 存储数据。

## 常用命令

### 后端 (端口 3001)
```bash
cd backend
npm install          # 安装依赖
npm start            # 启动服务器 (node server.js)
npm run dev          # 开发模式热重载 (nodemon)
npm run seed         # 初始化数据库种子数据
```

### 前端 (端口 3000)
```bash
cd frontend
npm install          # 安装依赖
npm run dev          # 启动 Vite 开发服务器
npm run build        # 生产构建
npm run preview      # 预览生产构建
```

### 快速启动
```bash
./start.sh           # 一键启动（检查 MongoDB，启动前后端）
```

### MongoDB
```bash
brew services start mongodb-community    # 启动 MongoDB (macOS)
mongosh                                   # 连接 MongoDB shell
```

## 架构设计

### 技术栈
| 层级 | 技术 |
|------|------|
| 前端 | React 18 + TypeScript + Ant Design + ECharts |
| 后端 | Express.js + Mongoose 7.5 |
| 数据库 | MongoDB |
| 认证 | JWT (jsonwebtoken + bcryptjs) |
| 构建 | Vite 4.5 |

### 后端结构
```
backend/
├── server.js              # Express 入口，中间件配置，MongoDB 连接
├── models/                # 17 个 Mongoose 模型
│   ├── Customer.js        # 核心：客户数据，含行业分类
│   ├── Order.js           # 核心：订单，含嵌套的 vehicleInfo 对象
│   ├── Product.js         # 核心：产品，9 大汽配分类
│   ├── Contract.js        # 合同，含付款计划
│   ├── Opportunity.js     # 销售机会（7 个阶段）
│   ├── Employee.js        # 员工，关联部门/角色
│   ├── Department.js      # 部门，树形结构（parentId）
│   ├── Role.js            # RBAC 权限（模块 + 操作）
│   ├── Approval.js        # 多级审批流程
│   └── AuditLog.js        # 操作日志追踪，含索引
├── routes/                # 19 个 RESTful API 模块
│   ├── auth.js            # JWT 认证
│   ├── analytics.js       # 复杂聚合管道（最复杂的路由）
│   └── [module].js        # 标准 CRUD + 批量操作 + 导入导出
└── middleware/
    ├── auth.js            # JWT 验证中间件
    └── auditLog.js        # 自动日志中间件（拦截 res.json）
```

### 前端结构
```
frontend/src/
├── App.tsx                # 路由配置，含 ProtectedRoute
├── contexts/
│   └── AuthContext.tsx    # 认证状态（user, login, logout, loading）
├── services/
│   └── api.ts             # Axios 实例，含拦截器（token 注入，401 跳转）
├── components/Layout/
│   └── AppLayout.tsx      # 侧边栏 + 顶栏 + 内容区布局
└── pages/                 # 22 个页面组件
    ├── Dashboard.tsx      # KPI 卡片 + ECharts 图表
    ├── Customers.tsx      # 完整 CRUD + 批量操作 + 导入导出（列表页模板）
    ├── Orders.tsx         # 复杂筛选，vehicleInfo 嵌套展示
    ├── Analytics.tsx      # 标签页，含 6 个子分析
    └── Analytics/         # 细分分析页面
```

### 数据模型关系
```
Customer ──┬──► Contact (1:N)
           ├──► FollowUp (1:N)
           ├──► Opportunity (1:N) ──► Contract (1:N)
           └──► Order (1:N) ──┬──► Product (N:N，通过 products[])
                              ├──► Invoice (1:N)
                              └──► Payment (1:N)

Employee ◄──► Department (N:1，通过 parentId 支持树形)
         ◄──► Role (N:1，RBAC 权限)
         ──► Approval (申请人/审批人)
```

### 核心业务特性

**汽车行业特化：**
- `Order.vehicleInfo`：20+ 车辆字段（制造商、车型、年份、里程、燃料类型、车况、价格区间）
- 产品分类：9 大汽配类别（发动机、传动、制动、悬挂、电气、滤清、车身、冷却、排气）
- 分析维度：车型热度、价格分布、燃料类型分析

**销售漏斗 (Opportunity.stage)：**
初步接触 → 需求分析 → 方案报价 → 商务谈判 → 合同签署 → 已成交/已丢失

**审批流程 (Approval)：**
- 类型：人事/考勤/财务/行政
- 多节点流程，使用 `approvalFlow[]` 数组
- 抄送机制，支持已读追踪

### API 设计模式

所有列表接口支持：
- 分页：`?page=1&limit=10`
- 搜索：`?search=keyword`（多字段正则匹配）
- 筛选：`?status=xxx&customerType=xxx`
- 日期范围：`?startDate=xxx&endDate=xxx`

批量操作：
- `DELETE /api/[module]/batch/delete`，请求体 `{ ids: [...] }`
- `PUT /api/[module]/batch/update`，请求体 `{ ids: [...], updates: {...} }`

导入导出：
- `GET /api/[module]/export` 返回 xlsx 文件流
- `POST /api/[module]/import` 接收 multipart/form-data
- `GET /api/[module]/import/template` 下载导入模板

### 页面组件模式

标准列表页结构（参考 Customers.tsx）：
```typescript
// 状态
const [data, setData] = useState([]);
const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
const [filters, setFilters] = useState({});
const [selectedRowKeys, setSelectedRowKeys] = useState([]);
const [form] = Form.useForm();

// 筛选/分页变化时重新获取数据
useEffect(() => { fetchData(); }, [pagination.current, filters]);

// CRUD 处理函数
handleAdd() / handleEdit(record) / handleDelete(id) / handleSubmit()
handleBatchDelete() / handleBatchUpdate()
handleExport() / handleImport()
```

### 非规范化存储模式

模型同时存储 ObjectId 引用和名称字符串，提升查询性能：
```javascript
customerId: ObjectId  // 用于关联查询
customerName: String  // 用于展示，无需 populate
```

更新被引用实体时，需同步更新两个字段。

### 环境变量

后端 `.env` 文件：
```
MONGODB_URI=mongodb://localhost:27017/crm_system
JWT_SECRET=your_secret_key
PORT=3001
```

### 端口配置
- 前端：3000（Vite 代理 `/api` 到后端）
- 后端：3001
- MongoDB：27017

---

## 毕业设计进度

### 项目信息
| 项目 | 内容 |
|------|------|
| 题目 | 基于大数据分析的制造企业客户关系管理系统设计与开发 |
| 学生 | 查莹莹 |
| 学号 | 20221110011 |
| 专业 | 信息管理与信息系统 |
| 班级 | 22管信A1 |

### 期中答辩（2026-01-08）

**状态：✅ 准备完成**

答辩要求：完成 3 个用例的全套设计和开发工作

| 用例 | 用例图 | 用例规约 | 顺序图 | 活动图 | 类图 | 数据表设计 | 系统功能 |
|------|:------:|:--------:|:------:|:------:|:----:|:----------:|:--------:|
| 客户管理 | ✅ | ✅ 4个 | ✅ 2个 | ✅ 2个 | ✅ | ✅ ER图+字段 | ✅ 已完成 |
| 订单管理 | ✅ | ✅ 4个 | ✅ 2个 | ✅ 2个 | ✅ | ✅ ER图+字段 | ✅ 已完成 |
| 数据分析 | ✅ | ✅ 5个 | ✅ 3个 | ✅ 2个 | ✅ | ✅ API接口设计 | ✅ 已完成 |

**文档位置：**
```
docs/毕设相关文档/
├── 任务书_查莹莹.docx
├── 毕业设计开题报告_查莹莹.docx
└── 期中答辩/
    ├── README.md               # 汇总说明
    ├── 01-客户管理用例设计.md   # 完整 UML 设计
    ├── 02-订单管理用例设计.md   # 完整 UML 设计
    └── 03-数据分析用例设计.md   # 完整 UML 设计
```

**UML 图查看方式：**
- VS Code：安装 "Markdown Preview Mermaid Support" 插件
- Typora：直接支持 Mermaid 渲染
- 在线：https://mermaid.live/

### 后续任务（期末答辩前）

根据开题报告，剩余工作：
- [ ] 系统功能完善与优化
- [ ] 大数据分析模块增强（更多分析维度）
- [ ] 系统测试（单元测试、集成测试）
- [ ] 毕业论文撰写

---

*最后更新：2026-01-07*
