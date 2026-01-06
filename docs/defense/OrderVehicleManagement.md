用例：订单与车辆信息管理（Order & Vehicle Management）

简述：订单创建、验证产品、计算金额、维护与展示车辆相关信息（车辆属性用于筛选与报告）。

参与者：销售（Sales）、仓库（Inventory）、客户（Customer）、系统（System）

前置条件：客户存在；下单时产品存在且有价格。

后置条件：订单存入 `orders` 集合，相关 `customer` 的统计字段更新（`totalOrders`、`totalAmount`），`product` 的 `salesCount` 增加。

基本流程：
1. 前端 `Orders` 页面填写订单（选择客户、产品、数量、交付日期等），调用 `POST /api/orders`。
2. 后端验证客户与产品存在，填充产品单价和小计，计算 `totalAmount`，保存订单。
3. 更新客户统计、更新产品销量字段，返回订单创建成功。

扩展流程：
- 批量更新订单状态、批量导入订单模板、导出订单清单（按产品拆行导出）。

PlantUML - 用例图：
@startuml
left to right direction
actor Sales
actor Inventory
rectangle System {
  Sales -- (Create Order)
  Sales -- (Edit Order)
  Inventory -- (Update Order Status)
  Sales -- (Import Orders)
  Inventory -- (Export Orders)
}
@enduml

PlantUML - 顺序图（创建订单）：
@startuml
participant Frontend
participant "API /orders" as API
participant Controller
participant CustomerModel
participant ProductModel
participant OrderModel
participant MongoDB

Frontend -> API: POST /orders
API -> Controller: createOrder(req.body)
Controller -> CustomerModel: findById(customerId)
Controller -> ProductModel: findById(productId) [for each product]
Controller -> OrderModel: new Order({...}).save()
OrderModel -> MongoDB: insert document
MongoDB --> OrderModel: inserted doc
Controller -> CustomerModel: update totals
Controller -> ProductModel: inc salesCount
Controller --> API: 201 { order }
API --> Frontend: 201 { order }
@enduml

车辆信息（Order.vehicleInfo）说明（选取字段）：
- manufacturer, model, modelType, year, miles, milesNumber, fuelTank, fuelTankCapacity,
- color, gearBox, fuelType, airbags, cylinders, owner, services,
- vehicleAge, priceRange, condition, averageMilesPerYear, isNewVehicle, isHighMileage

数据表（Mongo Schema 节选）:
- Collection: orders
  - _id: ObjectId
  - orderNumber: String (unique)
  - customerId: ObjectId (ref Customer)
  - products: [{ productId, productName, quantity, unitPrice, subtotal }]
  - totalAmount: Number
  - status: String (enum)
  - orderDate, deliveryDate
  - paymentStatus, paymentMethod
  - vehicleInfo: embedded document (see字段说明)
  - createdAt/updatedAt: Date

重要文件映射：
- Model: backend/models/Order.js
- Routes/API: backend/routes/orders.js
- Frontend Page: frontend/src/pages/Orders.tsx
