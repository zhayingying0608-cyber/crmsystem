# 期中答辩 PPT 内容大纲

## 基本信息

- 答辩类型：毕业设计期中答辩
- 答辩日期：2026年1月8日
- PPT风格：简洁专业、学术风格
- 配色建议：蓝白色系或深色科技风

---

## 第1页：封面

- 标题：基于大数据分析的制造企业客户关系管理系统设计与开发
- 副标题：期中答辩汇报
- 学生姓名：查莹莹
- 学号：20221110011
- 专业班级：信息管理与信息系统 22管信A1
- 答辩日期：2026年1月8日

---

## 第2页：目录

1. 项目概述
2. 技术架构
3. 用例设计与实现
   - 客户管理
   - 订单管理
   - 数据分析
4. 系统功能演示
5. 总结与展望

---

## 第3页：项目概述

### 项目背景
- 制造企业客户关系管理的数字化转型需求
- 传统CRM系统缺乏大数据分析能力
- 本项目聚焦于**汽车制造行业**的CRM需求

### 项目目标
- 实现客户全生命周期管理
- 实现订单全流程管理
- 基于大数据的客户行为分析与销售预测

### 核心功能模块
- 客户管理、订单管理、产品管理
- 销售机会管理、合同管理
- 数据分析与可视化（仪表盘、RFM分析、销售预测）

---

## 第4页：技术架构

### 整体架构图（三层架构）

```
┌─────────────────────────────────────────────┐
│              前端展示层 (React)              │
│   React 18 + TypeScript + Ant Design        │
│   ECharts 数据可视化 | Vite 构建             │
└─────────────────────┬───────────────────────┘
                      │ RESTful API
┌─────────────────────▼───────────────────────┐
│              后端服务层 (Express)            │
│   Express.js + JWT认证 + Mongoose           │
│   19个API模块 | 聚合管道分析                 │
└─────────────────────┬───────────────────────┘
                      │ Mongoose ODM
┌─────────────────────▼───────────────────────┐
│              数据存储层 (MongoDB)            │
│   17个数据集合 | 非关系型存储                │
└─────────────────────────────────────────────┘
```

### 技术选型
| 层级 | 技术栈 |
|------|--------|
| 前端 | React 18 + TypeScript + Ant Design + ECharts |
| 后端 | Express.js + Mongoose 7.5 |
| 数据库 | MongoDB |
| 认证 | JWT (JSON Web Token) |

---

## 第5页：用例1 - 客户管理（用例图）

### 用例图

参与者：
- 销售人员：查询、新增、编辑、查看详情、导出
- 管理员：全部操作权限（含删除、批量操作、导入、统计分析）

核心用例：
1. 查询客户列表
2. 新增客户
3. 编辑客户
4. 删除客户
5. 查看客户详情
6. 批量删除/更新
7. 导入/导出客户数据
8. 客户统计分析

---

## 第6页：用例1 - 客户管理（用例规约）

### 新增客户用例规约

| 项目 | 内容 |
|------|------|
| 用例名称 | 新增客户 |
| 用例编号 | UC-CUST-001 |
| 参与者 | 销售人员、管理员 |
| 前置条件 | 用户已登录系统并具有客户管理权限 |
| 后置条件 | 系统中新增一条客户记录 |

### 基本流程
1. 用户点击"新增客户"按钮
2. 系统弹出客户信息表单
3. 用户填写客户基本信息（姓名、公司、邮箱、电话等）
4. 用户选择客户类型和客户价值等级
5. 用户点击"确定"按钮
6. 系统验证表单数据
7. 系统保存客户信息到数据库
8. 系统提示"创建成功"并刷新列表

### 业务规则
- 姓名、公司、邮箱、电话为必填项
- 邮箱格式必须正确且全局唯一
- 客户类型默认为"潜在客户"
- 客户价值默认为"中价值"

---

## 第7页：用例1 - 客户管理（顺序图）

### 新增客户顺序图

交互流程：
1. 用户 → 前端页面：点击"新增客户"
2. 前端页面：显示表单弹窗
3. 用户 → 前端页面：填写客户信息，点击"确定"
4. 前端页面：表单验证
5. 前端页面 → API服务：POST /api/customers
6. API服务：JWT认证验证
7. API服务 → CustomerController：调用创建方法
8. CustomerController → Customer模型：new Customer(data)
9. Customer模型：数据验证
10. Customer模型 → MongoDB：save()
11. MongoDB → Customer模型：返回保存结果
12. 逐层返回响应
13. 前端页面：显示成功提示，刷新列表

---

## 第8页：用例1 - 客户管理（活动图）

### 新增客户活动图

流程节点：
1. 开始 → 点击新增客户按钮
2. 显示客户表单
3. 填写客户信息
4. 判断：表单验证
   - 验证失败 → 显示错误提示 → 返回填写
   - 验证通过 → 继续
5. 发送创建请求
6. 判断：JWT认证
   - 认证失败 → 跳转登录页 → 结束
   - 认证通过 → 继续
7. 判断：邮箱是否存在
   - 已存在 → 提示邮箱重复 → 返回填写
   - 不存在 → 继续
8. 保存到数据库
9. 返回成功响应
10. 显示成功提示
11. 刷新客户列表 → 结束

---

## 第9页：用例1 - 客户管理（类图）

### 核心类

**Customer（客户实体类）**
- 属性：_id, name, company, email, phone, industry, address, customerType, customerValue, totalOrders, totalAmount, lastOrderDate, tags, notes, createdAt, updatedAt
- 方法：save(), findById(), findByIdAndUpdate(), findByIdAndDelete()

**Address（地址值对象）**
- 属性：province, city, district, detail

**CustomerController（控制器类）**
- 方法：getCustomers(), getCustomerById(), createCustomer(), updateCustomer(), deleteCustomer(), batchUpdate(), batchDelete(), exportCustomers(), importCustomers(), getStats()

**关系**
- Customer 1:1 Address（包含关系）
- CustomerController → Customer（操作关系）

---

## 第10页：用例1 - 客户管理（数据表设计）

### customers 集合结构

| 字段名 | 数据类型 | 约束 | 说明 |
|--------|----------|------|------|
| _id | ObjectId | PK | 主键 |
| name | String | required | 客户姓名 |
| company | String | required | 公司名称 |
| email | String | required, unique | 邮箱地址 |
| phone | String | required | 联系电话 |
| industry | String | enum | 所属行业 |
| customerType | String | enum, default:'潜在客户' | 客户类型 |
| customerValue | String | enum, default:'中价值' | 客户价值 |
| totalOrders | Number | default: 0 | 订单总数 |
| totalAmount | Number | default: 0 | 累计金额 |

### 枚举值
- industry：汽车制造、新能源汽车、汽车零部件、汽车维修、汽车销售、汽车改装
- customerType：潜在客户、新客户、活跃客户、休眠客户、流失客户
- customerValue：高价值、中价值、低价值

---

## 第11页：用例2 - 订单管理（用例图）

### 用例图

参与者：
- 销售人员：查询、创建、编辑、查看详情、更新状态、导出
- 管理员：全部操作权限（含删除、批量操作、导入、统计分析）
- 系统：自动更新客户统计、自动更新产品销量

核心用例：
1. 查询订单列表
2. 创建订单
3. 编辑订单
4. 删除订单
5. 查看订单详情
6. 更新订单状态
7. 批量更新状态/删除
8. 导入/导出订单数据
9. 订单统计分析

---

## 第12页：用例2 - 订单管理（用例规约）

### 创建订单用例规约

| 项目 | 内容 |
|------|------|
| 用例名称 | 创建订单 |
| 用例编号 | UC-ORD-001 |
| 参与者 | 销售人员、管理员 |
| 前置条件 | 用户已登录，系统中存在客户和产品数据 |
| 后置条件 | 新增订单，更新客户统计和产品销量 |

### 基本流程
1. 用户点击"新增订单"按钮
2. 系统弹出订单创建表单
3. 用户选择客户（从下拉列表）
4. 用户添加产品（可添加多个）
5. 用户为每个产品设置数量
6. **系统自动计算每项小计和订单总额**
7. 用户填写其他信息（交货日期、付款方式、备注）
8. 用户点击"确定"按钮
9. 系统验证数据完整性
10. **系统生成唯一订单号（格式：ORDyyyyMMddxxxx）**
11. 系统保存订单到数据库
12. **系统自动更新客户统计（totalOrders+1, totalAmount累加）**
13. **系统自动更新产品销量（salesCount累加）**
14. 系统提示"创建成功"并刷新列表

---

## 第13页：用例2 - 订单管理（顺序图）

### 创建订单顺序图

关键交互：
1. 用户选择客户、添加产品
2. 前端自动计算金额
3. POST /api/orders 提交
4. 后端验证客户和产品存在性
5. 生成订单号
6. **pre-save hook 自动计算小计和总额**
7. 保存订单
8. **并行更新：客户统计 + 产品销量**
9. 返回成功响应

### 自动计算逻辑（pre-save hook）
```javascript
this.products.forEach(product => {
  product.subtotal = product.quantity * product.unitPrice;
});
this.totalAmount = this.products.reduce((sum, p) => sum + p.subtotal, 0);
```

---

## 第14页：用例2 - 订单管理（活动图）

### 订单状态流转活动图

状态流转：
```
订单创建 → [待确认]
              ↓
         确认订单 → [生产中]
              ↓
           发货 → [已发货]
              ↓
         确认收货 → [已完成] → 结束

任意状态 → 取消订单 → [已取消] → 结束
```

状态枚举：待确认、生产中、已发货、已完成、已取消

---

## 第15页：用例2 - 订单管理（类图）

### 核心类

**Order（订单实体类）**
- 属性：_id, orderNumber, customerId, customerName, products[], totalAmount, status, orderDate, deliveryDate, paymentStatus, paymentMethod, vehicleInfo, notes
- 方法：save(), calculateTotals()

**OrderProduct（订单产品值对象）**
- 属性：productId, productName, quantity, unitPrice, subtotal

**VehicleInfo（车辆信息值对象）**
- 属性：manufacturer, model, year, miles, fuelType, color, gearBox, condition, priceRange

**关系**
- Order 1:N OrderProduct（包含关系）
- Order 0..1 VehicleInfo（包含关系）
- Order N:1 Customer（关联关系）

---

## 第16页：用例2 - 订单管理（数据表设计）

### orders 集合结构

| 字段名 | 数据类型 | 说明 |
|--------|----------|------|
| _id | ObjectId | 主键 |
| orderNumber | String (unique) | 订单号，格式ORDyyyyMMddxxxx |
| customerId | ObjectId (ref) | 客户ID外键 |
| products | Array | 产品列表（嵌套文档） |
| products.productId | ObjectId | 产品ID |
| products.quantity | Number | 数量 |
| products.unitPrice | Number | 单价 |
| products.subtotal | Number | 小计（自动计算） |
| totalAmount | Number | 订单总额（自动计算） |
| status | String (enum) | 订单状态 |
| vehicleInfo | Object | 车辆信息（嵌套文档，20+字段） |

### 索引设计
- orderNumber：唯一索引
- customerId：普通索引（按客户查询优化）
- status：普通索引（按状态查询优化）
- orderDate：降序索引（按日期排序优化）

---

## 第17页：用例3 - 数据分析（用例图）

### 用例图

参与者：
- 销售人员：查看仪表盘、销售趋势、销售漏斗
- 管理员/数据分析师：全部分析功能

核心用例：
1. 查看仪表盘（核心KPI指标）
2. 客户行为分析
3. 销售趋势分析
4. 销售预测（线性回归）
5. 客户细分分析（RFM模型）
6. 销售漏斗分析
7. 销售KPI分析
8. 跟进统计分析
9. 车辆数据分析
10. 导出分析报表

---

## 第18页：用例3 - 数据分析（用例规约 - 仪表盘）

### 查看仪表盘用例规约

| 项目 | 内容 |
|------|------|
| 用例名称 | 查看仪表盘 |
| 用例编号 | UC-ANA-001 |
| 参与者 | 销售人员、管理员、数据分析师 |
| 前置条件 | 用户已登录系统 |
| 后置条件 | 展示系统核心数据指标 |

### 基本流程
1. 用户进入仪表盘页面
2. 系统**并行执行多个统计查询**
3. 系统计算核心指标（客户总数、订单总数、总收入）
4. 系统生成客户增长趋势图
5. 系统生成销售趋势图
6. 系统生成客户类型/价值/行业分布图
7. 系统生成订单状态分布图
8. 系统展示热门产品排行TOP10
9. 系统展示高价值客户排行TOP10
10. 前端渲染所有图表和数据卡片

### 技术实现
- 使用MongoDB聚合管道统计
- 数据实时计算（非缓存）
- 图表使用ECharts渲染

---

## 第19页：用例3 - 数据分析（用例规约 - RFM分析）

### 客户细分分析（RFM模型）用例规约

| 项目 | 内容 |
|------|------|
| 用例名称 | 客户细分分析 |
| 用例编号 | UC-ANA-004 |
| 参与者 | 管理员、数据分析师 |
| 前置条件 | 系统中存在客户数据 |
| 后置条件 | 展示基于RFM模型的客户细分结果 |

### RFM模型说明
- **R（Recency）**：最近一次购买距今天数
  - R高：≤30天 | R中：31-90天 | R低：>90天
- **F（Frequency）**：购买频率/订单数
  - F高：≥10次 | F中：5-9次 | F低：<5次
- **M（Monetary）**：累计消费金额
  - M高：≥10万 | M中：5-10万 | M低：<5万

### 8类客户群
1. 重要价值客户（R高F高M高）
2. 重要发展客户（R高F低M高）
3. 重要保持客户（R低F高M高）
4. 重要挽留客户（R低F低M高）
5. 一般价值客户（R高F高M低）
6. 一般发展客户（R高F低M低）
7. 一般保持客户（R低F高M低）
8. 一般挽留客户（R低F低M低）

---

## 第20页：用例3 - 数据分析（顺序图 - 仪表盘）

### 仪表盘加载顺序图

关键交互：
1. 用户进入仪表盘页面
2. GET /api/analytics/dashboard
3. JWT认证验证
4. **并行查询**（提升性能）：
   - Customer.countDocuments() → 客户总数
   - Order.countDocuments() → 订单总数
   - Order.aggregate([{$group}]) → 总收入
5. Customer.aggregate() → 客户增长趋势
6. Order.aggregate() → 销售趋势
7. Customer.aggregate() → 分布统计
8. Product.find().sort({salesCount: -1}) → TOP10产品
9. Customer.find().sort({totalAmount: -1}) → TOP10客户
10. 返回完整数据到前端
11. 前端渲染ECharts图表

---

## 第21页：用例3 - 数据分析（活动图 - RFM分析）

### RFM客户细分活动图

流程节点：
1. 开始 → 获取所有客户数据
2. 判断：客户列表是否为空
   - 是 → 返回空结果 → 结束
   - 否 → 继续
3. 初始化8个客户群组
4. 循环：取下一个客户
5. 计算距最后订单天数
6. 判断R等级（≤30天/31-90天/>90天）
7. 判断F等级（≥10次/5-9次/<5次）
8. 判断M等级（≥10万/5-10万/<5万）
9. 根据RFM组合确定客户群
10. 将客户加入对应群组
11. 判断：是否还有客户
    - 是 → 返回步骤4
    - 否 → 继续
12. 统计各群组数据
13. 返回分析结果 → 结束

---

## 第22页：用例3 - 数据分析（类图）

### 核心类

**AnalyticsController**
- 方法：getSummary(), getDashboard(), getCustomerBehavior(), getSalesForecast(), getCustomerSegmentation(), getSalesFunnel(), getSalesKpi(), getFollowUpStats()

**DashboardData（仪表盘数据类）**
- 属性：overview, trends, distributions, topLists

**CustomerSegment（客户细分类）**
- 属性：segment, count, totalAmount, customers[]

**RFMAnalyzer（RFM分析器类）**
- 方法：calculateRecency(), calculateFrequency(), calculateMonetary(), getSegment()

**SalesForecast（销售预测类）**
- 属性：historical[], forecast[]
- 方法：calculateGrowthRate(), predictNextMonths()

---

## 第23页：用例3 - 数据分析（API接口设计）

### 数据分析API清单

| 接口 | 方法 | 路径 | 说明 |
|------|------|------|------|
| 综合统计 | GET | /api/analytics/summary | 大屏综合数据 |
| 仪表盘 | GET | /api/analytics/dashboard | 首页仪表盘 |
| 客户行为 | GET | /api/analytics/customer-behavior | 客户行为分析 |
| 销售预测 | GET | /api/analytics/sales-forecast | 线性回归预测 |
| 客户细分 | GET | /api/analytics/customer-segmentation | RFM分析 |
| 销售漏斗 | GET | /api/analytics/sales-funnel | 漏斗分析 |
| 销售KPI | GET | /api/analytics/sales-kpi | 销售人员KPI |
| 跟进统计 | GET | /api/analytics/follow-up-stats | 跟进任务统计 |

### 销售预测算法
```javascript
// 基于最近3个月数据计算平均增长率
avgGrowth = Σ(本月-上月)/上月 / 2
// 预测未来3个月
predictedAmount = lastMonth × (1 + avgGrowth)^n
```

---

## 第24页：系统功能演示

### 已完成功能清单

| 模块 | 功能 | 前端文件 | 后端路由 |
|------|------|---------|---------|
| 客户管理 | 列表、CRUD、批量操作、导入导出 | Customers.tsx | /api/customers |
| 订单管理 | 列表、CRUD、状态流转、自动计算 | Orders.tsx | /api/orders |
| 数据分析 | 仪表盘、RFM分析、销售预测 | Dashboard.tsx, Analytics.tsx | /api/analytics |

### 技术亮点
1. **自动计算**：订单小计和总额通过 pre-save hook 自动计算
2. **并行查询**：仪表盘使用 Promise.all 并行执行多个统计查询
3. **RFM分析**：基于真实业务数据的客户价值细分
4. **销售预测**：简单线性回归算法预测未来3个月销售额

---

## 第25页：总结与展望

### 本阶段完成情况

| 任务 | 状态 |
|------|------|
| 客户管理模块设计与开发 | ✅ 已完成 |
| 订单管理模块设计与开发 | ✅ 已完成 |
| 数据分析模块设计与开发 | ✅ 已完成 |
| 用例图、用例规约 | ✅ 已完成 |
| 顺序图、活动图 | ✅ 已完成 |
| 类图、数据表设计 | ✅ 已完成 |

### 后续工作计划
1. 系统功能完善与优化
2. 大数据分析模块增强（更多分析维度）
3. 系统测试（单元测试、集成测试）
4. 毕业论文撰写

---

## 第26页：致谢

感谢各位老师的指导！

请各位老师批评指正。

---

## PPT生成提示词

请使用以上内容生成一份学术风格的PPT，要求：
1. 配色：蓝白色系或深色科技风
2. 每页内容精简，重点突出
3. 架构图、流程图使用图形化表示
4. 表格清晰规范
5. 代码片段使用等宽字体
6. 总页数：约25-26页
