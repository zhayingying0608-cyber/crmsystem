用例：销售商机跟进（Opportunity Follow-up）

简述：管理从商机创建、分配、阶段推进到成单或丢失的全过程，包含批量阶段更新与统计（加权金额）功能。

参与者：销售（Sales）、销售经理（Manager）、系统（System）、客户（Customer）

前置条件：客户已存在或在创建商机时指定客户信息；用户需要有创建/编辑商机的权限。

后置条件：商机数据保存在 `backend/models/Opportunity.js`，可用于生成销售预测和报表。

基本流程（主成功场景）：
1. 在 `Opportunities` 页面，销售选择客户并填写商机信息，提交 `POST /api/opportunities`。
2. 后端生成唯一 `opportunityNumber`，关联客户，保存商机。
3. 系统返回创建成功并刷新列表；销售在后续流程中更新 `stage`、`probability`、`nextStep` 等字段。

扩展/替代流程：
- 批量阶段更新：`PUT /api/opportunities/batch/update-stage`，对多个商机同时更新阶段。
- 导出/导入：支持 Excel 导出和按模板批量导入，导入时会校验客户邮件并查找用户分配人。

异常流程：
- 若指定的 `customerId` 不存在，返回 404 错误。
- 导入时若 `opportunityNumber` 重复或客户不存在，该行记录失败并汇总错误信息返回。

PlantUML - 用例图：
@startuml
left to right direction
actor Sales
actor Manager
rectangle System {
  Sales -- (Create Opportunity)
  Sales -- (Edit Opportunity)
  Sales -- (View Opportunity)
  Sales -- (Import Opportunities)
  Manager -- (Batch Update Stage)
  Manager -- (Export Opportunities)
}
@enduml

PlantUML - 顺序图（创建商机）：
@startuml
participant Frontend
participant "API /opportunities" as API
participant Controller
participant OpportunityModel
participant CustomerModel
participant MongoDB

Frontend -> API: POST /opportunities
API -> Controller: createOpportunity(req.body)
Controller -> CustomerModel: findById(customerId)
Controller <- CustomerModel: customer
Controller -> OpportunityModel: new Opportunity({...}).save()
OpportunityModel -> MongoDB: insert document
MongoDB --> OpportunityModel: inserted doc
OpportunityModel --> Controller: saved opportunity
Controller --> API: 201 { opportunity }
API --> Frontend: 201 { opportunity }
@enduml

PlantUML - 活动图（阶段推进与加权金额计算）：
@startuml
start
partition Sales {
  :Update stage/probability/expectedAmount;
}
partition Backend {
  :Save fields;
  :Recalculate weighted value = expectedAmount * probability / 100;
  :Aggregate for reports;
}
stop
@enduml

数据表（Mongo Schema 节选）:
- Collection: opportunities
  - _id: ObjectId
  - opportunityNumber: String (unique)
  - customerId: ObjectId (ref Customer)
  - title: String
  - description: String
  - expectedAmount: Number
  - probability: Number (0-100)
  - stage: String (enum)
  - assignedTo: ObjectId (ref User)
  - nextStep, nextStepDate, tags, notes
  - createdAt/updatedAt: Date

重要文件映射：
- Model: backend/models/Opportunity.js
- Routes/API: backend/routes/opportunities.js
- Frontend Page: frontend/src/pages/Opportunities.tsx
