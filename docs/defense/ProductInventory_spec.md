用例编号：UC-04
用例名称：产品与库存管理（Product & Inventory）

参与者：仓库（Inventory）、销售（Sales）、管理员（Admin）

摘要：管理产品信息、库存数量、产品分类与导入导出；支持前端展示与下单时的库存校验。

前置条件：管理员或仓库人员有权限管理产品；产品模型见 `backend/models/Product.js`。

后置条件：产品信息或库存变动持久化，影响下单校验与库存统计。

主要场景：
1. 仓库新增产品（POST /api/products），填写 name, code, price, stock。
2. 前端展示产品列表并支持搜索、筛选与导出。
3. 出货时减少库存，或通过批量导入更新库存。

测试用例：
- TC-01: 新增产品成功
- TC-02: 下单时库存不足导致订单失败
- TC-03: 批量导入更新库存

示例：

请求：新增产品
POST /api/products
Content-Type: application/json

{
	"name": "前刹车片",
	"code": "BP-001",
	"category": "制动系统",
	"price": 120,
	"stock": 100
}

成功响应：201 Created
{
	"message": "产品创建成功",
	"product": { "_id": "64e5d9b3f6a7b8c9d0e1f234", "name": "前刹车片", "code": "BP-001" }
}

失败示例：code 冲突
400 Bad Request
{
	"message": "产品创建失败",
	"error": "E11000 duplicate key error collection: crm.products index: code_1 dup key: { code: \"BP-001\" }"
}

库存扣减场景（下单时）
- API: POST /api/orders 创建订单，若库存不足返回 400/404 错误并说明商品库存不足

