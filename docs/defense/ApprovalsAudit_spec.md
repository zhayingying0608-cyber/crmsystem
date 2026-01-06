用例编号：UC-07
用例名称：审批与审计日志（Approvals & Audit Log）

参与者：审批人（Manager）、审计员（Auditor）、系统（System）

摘要：支持创建审批流程（如大额订单、退款等）并记录审计日志用于合规追溯。

前置条件：审批流程与权限配置；审计中间件见 `backend/middleware/auditLog.js`，模型见 `backend/models/Approval.js`、`backend/models/AuditLog.js`。

主要场景：
1. 用户提交审批请求（Create Approval）。
2. 审批人处理审批（通过/拒绝），系统记录审批结果并触发相应操作（如取消订单、生成凭证）。
3. 审计日志记录所有关键操作供后续查询。

测试用例：
- TC-01: 提交审批并由审批人通过
- TC-02: 审计日志记录审批操作并可查询

示例：

请求：提交审批
POST /api/approvals
Content-Type: application/json

{
	"type": "退款审批",
	"referenceId": "64d4c8a2e4f5a6b7c8d9e012",
	"amount": 500,
	"reason": "客户退货"
}

成功响应：201 Created
{
	"message": "审批请求已创建",
	"approval": { "_id": "6530fe68e1f2345678901234", "status": "待审批" }
}

请求：查询审计日志
GET /api/audit-logs?referenceId=64d4c8a2e4f5a6b7c8d9e012

成功响应：200 OK
[
	{ "_id": "6531ff79f234567890123456", "action": "create_approval", "user": "manager1", "timestamp": "2026-01-02T10:00:00Z", "detail": "申请退款 500" }
]

