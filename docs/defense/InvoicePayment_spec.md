用例编号：UC-06
用例名称：发票与付款（Invoice & Payment）

参与者：财务（Finance）、销售（Sales）、客户（Customer）

摘要：从订单生成发票，记录付款状态与金额，支持按订单/客户生成对账单。

前置条件：订单已完成或待付款，发票数据模型见 `backend/models/Invoice.js`、`backend/models/Payment.js`。

主要场景：
1. 销售或系统根据订单生成发票（POST /api/invoices）。
2. 财务录入付款（POST /api/payments），更新发票付款状态与客户应收。

测试用例：
- TC-01: 根据订单生成发票（金额与订单一致）
- TC-02: 录入部分付款并更新付款状态

示例：

请求：根据订单生成发票
POST /api/invoices
Content-Type: application/json

{
	"orderId": "64d4c8a2e4f5a6b7c8d9e012",
	"issueDate": "2025-12-31",
	"dueDate": "2026-01-31"
}

成功响应：201 Created
{
	"message": "发票创建成功",
	"invoice": { "_id": "6518fc46c9d0e1f234567890", "amount": 2000, "status": "未付款" }
}

请求：记录付款
POST /api/payments
Content-Type: application/json

{
	"invoiceId": "6518fc46c9d0e1f234567890",
	"amount": 1000,
	"method": "银行转账",
	"paidAt": "2026-01-05T08:00:00.000Z"
}

成功响应：201 Created
{
	"message": "付款记录已保存",
	"payment": { "_id": "6529fd57d0e1f23456789012", "amount": 1000 }
}

