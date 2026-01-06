用例编号：UC-03
用例名称：订单与车辆信息管理（Order & Vehicle Management）

参与者：销售（Sales）、仓库/出货（Inventory）、客户（Customer）

摘要：创建订单、验证产品与客户、计算金额、更新客户统计，支持车辆信息的录入与筛选。

前置条件：客户存在，产品存在并有价格。

后置条件：订单入库，客户统计更新，产品销量调整。

主要场景：
1. 前端选择客户与产品，填写数量、交付日期、车辆信息（可选）。
2. 前端调用 `POST /api/orders`。
3. 后端验证客户与产品、填充 unitPrice、计算 subtotal 与 totalAmount，保存订单并更新客户/产品统计。
4. 返回 201，前端展示订单详情。

异常场景：
- 若产品不存在或缺货 → 返回 404 或错误提示。
- 若客户不存在 → 返回 404。

界面功能点（前端）：
- 基于 `vehicleInfo` 字段支持按车辆属性筛选（年限、里程、价格区间、是否新车等）。

接口：
- `GET /api/orders`
- `GET /api/orders/:id`
- `POST /api/orders`
- `PUT /api/orders/:id`
- `PUT /api/orders/batch/update-status`
- `POST /api/orders/import`
- `GET /api/orders/export`

示例：

请求：创建订单
POST /api/orders
Content-Type: application/json

{
  "customerId": "64a1f5e8b9f1b2c3d4e5f678",
  "products": [ { "productId": "64c3b7f1d2e3f4a5b6c7d890", "quantity": 2 } ],
  "deliveryDate": "2026-01-10T00:00:00.000Z",
  "paymentMethod": "银行转账",
  "vehicleInfo": {
    "manufacturer": "丰田",
    "model": "Corolla",
    "year": 2020,
    "milesNumber": 30000,
    "priceRange": "中"
  }
}

成功响应：201 Created
{
  "message": "订单创建成功",
  "order": {
    "_id": "64d4c8a2e4f5a6b7c8d9e012",
    "orderNumber": "ORD202512310001",
    "totalAmount": 2000,
    "status": "待确认"
  }
}

失败示例：产品不存在
404 Not Found
{
  "message": "产品 64c3b7f1d2e3f4a5b6c7d999 不存在"
}

请求：按车辆里程筛选（前端筛选示例）
GET /api/orders?milesRange=high

期望：返回包含 vehicleInfo.milesNumber >= 100000 的订单列表

测试用例：
- TC-01: 创建订单（成功）
  - 前置：客户 C 存在，产品 P 存在且 price=100
  - 步骤：POST 包含 products: [{productId: P, quantity: 2}], customerId: C
  - 期望：返回 201，order.totalAmount == 200，customer.totalOrders++，product.salesCount += 2

- TC-02: 创建订单（产品不存在）
  - 步骤：POST 包含 products: [{productId: nonexist, quantity:1}]
  - 期望：返回 404，订单未创建

- TC-03: 车辆筛选
  - 前置：存在多笔订单，其中 vehicleInfo.milesNumber 不同
  - 步骤：在前端选择 milesRange=high
  - 期望：仅展示 milesNumber >= 100000 的订单
