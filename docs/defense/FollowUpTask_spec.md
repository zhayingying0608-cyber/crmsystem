用例编号：UC-05
用例名称：跟进与任务管理（FollowUp & Task）

参与者：销售（Sales）、客服（Support）、系统（System）

摘要：记录与客户的跟进记录、创建任务并分配，支持任务升级与完成回执。

前置条件：用户已登录并拥有相应权限；模型见 `backend/models/FollowUp.js`、`backend/models/Task.js`。

主要场景：
1. 销售为客户创建跟进记录（内容、联系人、结果）。
2. 若需要行动，创建任务并指派给用户或客服，设置优先级与截止日期。
3. 任务处理者更新任务状态并填写处理结果。

测试用例：
- TC-01: 创建跟进记录并查看历史
- TC-02: 创建任务并指派，任务被接收并标记完成

示例：

请求：创建跟进记录
POST /api/followUps
Content-Type: application/json

{
	"customerId": "64a1f5e8b9f1b2c3d4e5f678",
	"contact": "李四",
	"content": "致电客户，确认需求",
	"result": "客户有意向，安排下周到访"
}

成功响应：201 Created
{
	"message": "跟进记录创建成功",
	"followUp": { "_id": "64f6ea24a7b8c9d0e1f23456", "content": "致电客户，确认需求" }
}

请求：创建任务并指派
POST /api/tasks
Content-Type: application/json

{
	"title": "客户回访",
	"assignedTo": "64aa11bb22cc33dd44ee55ff",
	"priority": "高",
	"dueDate": "2026-01-05T00:00:00.000Z"
}

成功响应：201 Created
{
	"message": "任务创建成功",
	"task": { "_id": "6507fb35b8c9d0e1f2345678", "title": "客户回访", "status": "待处理" }
}

任务更新示例：
PUT /api/tasks/6507fb35b8c9d0e1f2345678
{
	"status": "已完成",
	"result": "问题已处理，客户满意"
}

成功响应：200 OK
{
	"message": "任务已更新",
	"task": { "_id": "6507fb35b8c9d0e1f2345678", "status": "已完成" }
}

