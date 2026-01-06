用例：客户管理（Customer Management）

简述：管理潜在客户/正式客户的生命周期，包括创建、更新、查看详情、导入/导出、批量操作与统计视图。

参与者：销售（Sales）、客户（Customer）、管理员（Admin）、系统（System）

前置条件：用户已登录并具有访问客户管理权限（参见 `backend/middleware/auth.js`）。

后置条件：客户数据被正确持久化到 MongoDB（`backend/models/Customer.js`）。

基本流程（主成功场景）：
1. 销售在前端 `Customers` 页面发起“创建客户”请求。
2. 前端调用 `POST /api/customers`（`backend/routes/customers.js`）发送客户数据。
3. 后端验证并调用 `Customer` 模型保存数据。
4. 返回创建成功响应，前端刷新列表显示新记录。

扩展/替代流程：
- 导入流程：前端上传 Excel → `POST /api/customers/import` → 后端解析、验证、逐行创建或汇总错误并返回结果。
- 批量更新/删除：前端调用 `PUT /api/customers/batch/update` 或 `DELETE /api/customers/batch/delete`。

异常流程：
- 若后端验证失败（缺少必填字段或 email 重复），返回 400 错误并在前端显示提示。

重要业务规则：
- `email` 字段唯一。
- 创建/更新时自动维护 `createdAt`/`updatedAt`。
- 导入时跳过重复 email 的记录并返回失败行信息。

PlantUML - 用例图（复制到 PlantUML 渲染器）：
@startuml
left to right direction
actor Sales
actor Admin
actor Customer
rectangle System {
  Sales -- (Create Customer)
  Sales -- (Edit Customer)
  Sales -- (View Customer Details)
  Sales -- (Import Customers)
  Admin -- (Export Customers)
  Admin -- (Batch Update/Delete)
  Customer -- (View Own Info)
}
@enduml

PlantUML - 顺序图（创建客户）：
@startuml
participant Frontend
participant "API /customers" as API
participant Controller
participant CustomerModel
participant MongoDB

Frontend -> API: POST /customers
API -> Controller: createCustomer(req.body)
Controller -> CustomerModel: new Customer(data).save()
CustomerModel -> MongoDB: insert document
MongoDB --> CustomerModel: inserted doc
CustomerModel --> Controller: saved customer
Controller --> API: 201 { customer }
API --> Frontend: 201 { customer }
@enduml

PlantUML - 活动图（导入流程）：
@startuml
start
partition Frontend {
  :Upload Excel;
}
partition Backend {
  :Receive file;
  :Parse rows;
  :Validate required fields;
  if (valid?) then (yes)
    :Create customer or skip if duplicate;
  else (no)
    :Record error row;
  endif
  :Return import summary;
}
stop
@enduml

数据表（Mongo Schema 节选）:
- Collection: customers
  - _id: ObjectId
  - name: String (required)
  - company: String (required)
  - email: String (required, unique, lowercase)
  - phone: String
  - industry: String (enum)
  - address: { province, city, district, detail }
  - customerType: String (enum)
  - customerValue: String (enum)
  - totalOrders: Number
  - totalAmount: Number
  - lastOrderDate: Date
  - tags: [String]
  - notes: String
  - createdAt/updatedAt: Date

重要文件映射（快速参考）：
- Model: backend/models/Customer.js
- Routes/API: backend/routes/customers.js
- Frontend Page: frontend/src/pages/Customers.tsx
