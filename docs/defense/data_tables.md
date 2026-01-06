数据表 / Schema 汇总（节选）

1) customers
- _id: ObjectId
- name: String (required)
- company: String
- email: String (required, unique)
- phone: String
- industry: String
- address: { province, city, district, detail }
- customerType: String
- customerValue: String
- totalOrders: Number
- totalAmount: Number
- lastOrderDate: Date
- tags: [String]
- notes: String
- createdAt, updatedAt: Date

索引建议：
- email 唯一索引
- customerType / customerValue 用于聚合查询的复合索引

2) opportunities
- _id: ObjectId
- opportunityNumber: String (unique)
- customerId: ObjectId
- title, description
- expectedAmount: Number
- probability: Number
- stage: String
- assignedTo: ObjectId
- createdAt, updatedAt

索引建议：
- opportunityNumber 唯一索引
- stage 用于快速统计的索引

3) orders
- _id: ObjectId
- orderNumber: String (unique)
- customerId: ObjectId
- products: [{ productId, productName, quantity, unitPrice, subtotal }]
- totalAmount: Number
- status, orderDate, deliveryDate
- paymentStatus, paymentMethod
- vehicleInfo: embedded document
- createdAt, updatedAt

索引建议：
- orderDate 索引用于时间范围查询
- customerId 索引用于客户订单历史查询
