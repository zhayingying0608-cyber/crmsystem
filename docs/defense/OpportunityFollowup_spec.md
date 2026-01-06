用例编号：UC-02
用例名称：销售商机跟进（Opportunity Follow-up）

参与者：销售（Sales）、销售经理（Manager）、系统（System）

摘要：商机从创建、分配、阶段推进到最终成单/丢失，支持导入/导出与批量阶段更新。

前置条件：相关客户存在或在创建商机时一并关联；用户有创建/编辑权限。

后置条件：商机写入 `opportunities` 集合，并可参与加权预测计算。

主要场景：
1. 销售在 `Opportunities` 页面填写商机信息（customerId、title、expectedAmount、probability）。
2. 前端调用 `POST /api/opportunities`。
3. 后端生成 `opportunityNumber`，关联客户名并保存。
4. 返回 201，前端展示新建商机。

异常场景：
- 若 `customerId` 不存在，返回 404。
- 导入时若 `opportunityNumber` 重复或客户 email 不存在，该行失败并记录错误。

主要业务规则：
- `probability` 在 0-100 之间。
- 加权值 = `expectedAmount * probability / 100` 用于汇总预测。

接口：
- `GET /api/opportunities`
- `GET /api/opportunities/:id`
- `POST /api/opportunities`
- `PUT /api/opportunities/:id`
- `PUT /api/opportunities/batch/update-stage`
- `POST /api/opportunities/import`
- `GET /api/opportunities/export`

示例：

请求：创建商机
POST /api/opportunities
Content-Type: application/json

{
  "customerId": "64a1f5e8b9f1b2c3d4e5f678",
  "title": "企业用车项目",
  "description": "为客户提供车队采购方案",
  "expectedAmount": 120000,
  "probability": 60,
  "stage": "初步接触"
}

成功响应：201 Created
{
  "_id": "64b2a6d9c0e2f3a4b5c6d789",
  "opportunityNumber": "OPP000123",
  "customerId": "64a1f5e8b9f1b2c3d4e5f678",
  "title": "企业用车项目",
  "expectedAmount": 120000,
  "probability": 60,
  "stage": "初步接触",
  "createdAt": "2025-12-31T02:10:00.000Z"
}

失败示例：customerId 不存在
404 Not Found
{
  "message": "客户不存在"
}

请求：批量更新阶段
PUT /api/opportunities/batch/update-stage
Content-Type: application/json

{
  "ids": ["64b2a6d9c0e2f3a4b5c6d789", "64b2a6e0c0e2f3a4b5c6d78a"],
  "stage": "合同签署"
}

成功响应：200 OK
{
  "message": "批量更新成功"
}

测试用例：
- TC-01: 创建商机（成功）
  - 步骤：POST 包含 {customerId, title, expectedAmount, probability}
  - 期望：返回 201，响应含 opportunityNumber 和 customerName

- TC-02: 创建商机（customerId 不存在）
  - 步骤：POST 使用不存在的 customerId
  - 期望：返回 404 错误，说明客户不存在

- TC-03: 批量阶段更新
  - 前置：存在 3 个商机 id
  - 步骤：PUT /api/opportunities/batch/update-stage { ids: [...], stage: '已成交' }
  - 期望：返回 success，3 个商机阶段更新

- TC-04: 导入含错误行的文件
  - 步骤：上传 Excel，其中包含 case: 客户 email 不存在、重复 opportunityNumber
  - 期望：返回导入结果，失败条目列出错误
