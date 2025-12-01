# 登录功能测试指南

## 📋 问题说明

你访问 `http://localhost:3000/login` 时看到 **304 Not Modified** 状态码是**完全正常**的！

### 为什么是 304？

- `http://localhost:3000/login` 是**前端路由**（React Router），不是 API 端点
- 304 表示浏览器使用了缓存的页面，这是正常的浏览器行为
- 这**不影响**登录功能的正常使用

## 🔍 登录 API 端点

实际的登录 API 端点是：
- **URL**: `http://localhost:3000/api/auth/login`（通过 Vite 代理）
- **实际后端**: `http://localhost:3001/api/auth/login`
- **方法**: `POST`
- **Content-Type**: `application/json`

## 🧪 测试方法

### 方法 1：使用前端页面（推荐）

1. 打开浏览器访问：`http://localhost:3000/login`
2. 输入测试账号：
   - **邮箱**: `admin@test.com`
   - **密码**: `password123`
3. 点击"登录"按钮
4. 如果登录成功，会跳转到首页

### 方法 2：使用 curl 命令

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@test.com","password":"password123"}'
```

**成功响应示例**：
```json
{
  "message": "登录成功",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "...",
    "username": "admin",
    "email": "admin@test.com",
    "role": "admin",
    "name": "管理员"
  }
}
```

**失败响应示例**：
```json
{
  "message": "邮箱或密码错误"
}
```

### 方法 3：使用测试脚本

```bash
cd backend
node test-login.js
```

这会运行多个测试用例，包括：
- ✅ 正确邮箱和密码
- ❌ 错误密码
- ❌ 不存在的邮箱
- ❌ 缺少邮箱
- ❌ 缺少密码

### 方法 4：使用 Postman 或类似工具

1. **URL**: `http://localhost:3000/api/auth/login`
2. **Method**: `POST`
3. **Headers**:
   ```
   Content-Type: application/json
   ```
4. **Body** (raw JSON):
   ```json
   {
     "email": "admin@test.com",
     "password": "password123"
   }
   ```

## 👤 创建测试用户

如果测试用户不存在，运行：

```bash
cd backend
node create-test-user.js
```

这会创建一个测试用户：
- **邮箱**: `admin@test.com`
- **密码**: `password123`
- **角色**: `admin`

## 🔧 故障排查

### 问题 1: 登录失败，提示"邮箱或密码错误"

**解决方案**：
1. 确认测试用户已创建（运行 `node create-test-user.js`）
2. 检查 MongoDB 是否正常运行
3. 检查后端日志：`tail -f backend/logs/server-$(date +%Y-%m-%d).log`

### 问题 2: 无法连接到后端

**检查**：
1. 后端是否运行在端口 3001：
   ```bash
   lsof -i :3001
   ```
2. 前端代理配置是否正确（`frontend/vite.config.js`）

### 问题 3: CORS 错误

**检查**：
1. 后端是否启用了 CORS（`backend/server.js`）
2. 前端是否通过代理访问（`/api` 前缀）

### 问题 4: 网络错误

**检查**：
1. 后端服务是否启动：
   ```bash
   cd backend && npm start
   ```
2. 查看后端日志确认是否有错误

## 📊 API 请求流程

```
前端页面 (localhost:3000/login)
    ↓ 用户输入邮箱和密码
    ↓ 点击登录按钮
前端代码调用: api.post('/auth/login', { email, password })
    ↓ baseURL: '/api'
实际请求: POST http://localhost:3000/api/auth/login
    ↓ Vite 代理
转发到: POST http://localhost:3001/api/auth/login
    ↓ 后端路由
处理: routes/auth.js -> router.post('/login', ...)
    ↓ 验证用户
返回: { token, user }
```

## ✅ 验证登录成功

登录成功后，前端会：
1. 将 `token` 保存到 `localStorage`
2. 将 `user` 信息保存到 `localStorage`
3. 设置 API 请求的 `Authorization` header
4. 跳转到首页 (`/`)

你可以在浏览器控制台检查：
```javascript
localStorage.getItem('token')
localStorage.getItem('user')
```

## 📝 注意事项

1. **304 状态码是正常的**：这是浏览器缓存机制，不影响功能
2. **API 端点不同**：前端路由是 `/login`，API 端点是 `/api/auth/login`
3. **需要 POST 请求**：登录 API 只接受 POST 请求，GET 请求会返回 404
4. **需要 JSON 格式**：请求体必须是 JSON 格式

