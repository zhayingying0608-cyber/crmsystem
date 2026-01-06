用例编号：UC-01
用例名称：客户管理（Customer Management）

参与者：销售（Sales）、管理员（Admin）、客户（Customer）

摘要：创建、查看、编辑、删除客户；批量导入/导出；查看客户订单统计。

前置条件：用户已登录并具备客户管理权限；系统已连接 MongoDB。

后置条件：客户数据持久化，相关统计字段（若下单）更新。

主要场景（基本流程）：
1. 销售点击“新建客户”。
2. 前端弹出表单，填写 `name, company, email, phone` 等必填项。
3. 前端校验字段并调用 `POST /api/customers`。
4. 后端验证并保存，返回 201 并携带新建客户对象。
5. 前端关闭表单并刷新客户列表。

异常流程：
- 3a. 若 `email` 已存在 → 后端返回 400，前端显示冲突错误。
- 3b. 若缺少必填字段 → 后端返回 400，前端高亮错误字段。

扩展流程：
- 批量导入：前端上传 Excel → `POST /api/customers/import` → 后端解析每行并尝试创建 → 返回成功与失败条目统计。
- 批量更新/删除：前端选择多条记录并调用相应 batch API。

界面：`frontend/src/pages/Customers.tsx`（列表、搜索、筛选、导入/导出、详情 Drawer）

接口：
- `GET /api/customers` (分页、搜索、过滤)
- `GET /api/customers/:id` (详情 + 订单统计)
- `POST /api/customers`
- `PUT /api/customers/:id`
- `DELETE /api/customers/:id`
- `POST /api/customers/import`
- `GET /api/customers/export`

示例：

请求：创建客户
POST /api/customers
Content-Type: application/json

{
  "name": "张三",
  "company": "示例汽车有限公司",
  "email": "zhangsan@example.com",
  "phone": "+86-13800000000",
  "industry": "汽车制造",
  "address": { "province": "广东", "city": "广州", "district": "天河", "detail": "XXX路100号" },
  "customerType": "潜在客户",
  "tags": ["VIP","重点跟进"]
}

成功响应：201 Created
{
  "message": "客户创建成功",
  "customer": {
    "_id": "64a1f5e8b9f1b2c3d4e5f678",
    "name": "张三",
    "company": "示例汽车有限公司",
    "email": "zhangsan@example.com",
    "phone": "+86-13800000000",
    "createdAt": "2025-12-31T02:00:00.000Z"
  }
}

失败示例：email 重复
400 Bad Request
{
  "message": "创建客户失败",
  "error": "E11000 duplicate key error collection: crm.customers index: email_1 dup key: { email: \"zhangsan@example.com\" }"
}

请求：获取客户详情与订单统计
GET /api/customers/64a1f5e8b9f1b2c3d4e5f678

成功响应：200 OK
{
  "customer": { "_id": "64a1f5e8b9f1b2c3d4e5f678", "name": "张三", "email": "zhangsan@example.com" },
  "orderStats": { "totalOrders": 2, "totalAmount": 35000, "lastOrderDate": "2025-11-20T08:00:00.000Z" }
}

测试用例：
- TC-01: 创建客户（成功）
  - 前置：无
  - 步骤：POST 包含 {name, company, email, phone}
  - 期望：返回 201，响应包含 `_id`，数据库新增记录

- TC-02: 创建客户（email 重复）
  - 前置：已存在客户 A 使用 email a@example.com
  - 步骤：POST 使用相同 email
  - 期望：返回 400，错误消息指示 email 重复，数据库记录数不变

- TC-03: 导入客户（包含错误行）
  - 步骤：上传包含 10 行的 Excel，其中 2 行 email 重复、1 行缺失必填
  - 期望：返回 import summary：success=7, failed=3，失败条目附错误原因

- TC-04: 查看客户详情及订单统计
  - 前置：客户 B 有 2 笔订单
  - 步骤：GET /api/customers/:id
  - 期望：返回 customer 对象与 orderStats（totalOrders=2, totalAmount=sum）
