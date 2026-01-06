本地运行与演示步骤（精简）

1) 启动 MongoDB
  - macOS (Homebrew):
```bash
brew services start mongodb-community
```
  - 或使用 `start-mongodb.sh`（项目根目录）

2) 启动后端
```bash
cd backend
npm install
# 在 backend/.env 中设置 MONGODB_URI 和 JWT_SECRET
node server.js
```

3) 启动前端
```bash
cd frontend
npm install
npm run dev
```

4) 演示要点（建议顺序）
- 展示 `Customers` 页面：创建、查看详情、导入/导出、批量操作。
- 展示 `Opportunities` 页面：新建商机、阶段推进、导出报告（加权金额）。
- 展示 `Orders` 页面：创建订单（含车辆信息）、按车辆属性筛选、导出订单明细。

5) 调试与日志
- 后端日志在 `backend/logs/` 或控制台输出；请求追踪可在 `backend/middleware/auditLog.js` 中查看实现。
