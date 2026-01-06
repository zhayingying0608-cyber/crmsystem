代码实现映射（关键文件）

- 客户管理
  - Model: backend/models/Customer.js
  - Routes: backend/routes/customers.js
  - Frontend: frontend/src/pages/Customers.tsx

- 商机管理
  - Model: backend/models/Opportunity.js
  - Routes: backend/routes/opportunities.js
  - Frontend: frontend/src/pages/Opportunities.tsx

- 订单与车辆管理
  - Model: backend/models/Order.js
  - Routes: backend/routes/orders.js
  - Frontend: frontend/src/pages/Orders.tsx

常用 API 路径示例：
- GET /api/customers
- POST /api/customers
- GET /api/opportunities
- POST /api/opportunities
- GET /api/orders
- POST /api/orders

注意：API 受 `backend/middleware/auth.js` 保护，需要在前端通过 `frontend/src/services/api.ts` 注入 token。
