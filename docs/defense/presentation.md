---
title: 制造企业客户关系管理系统（CRM）
subtitle: 毕业设计答辩
author: 答辩人
date: 2025年1月
---

# 第一部分：项目概述

---

# 项目简介

- **项目名称**：基于大数据分析的制造企业客户关系管理系统
- **技术栈**：
  - 前端：React + TypeScript + Ant Design
  - 后端：Node.js + Express
  - 数据库：MongoDB
- **核心功能**：客户管理、商机跟进、订单车辆管理、数据分析

---

# 研究背景与目标

**问题分析**：
- 客户信息分散，难以统一管理和分析
- 销售商机跟进不透明，转化率难以量化
- 车辆信息筛选困难，决策效率低下

**设计目标**：
- 构建统一的客户数据管理平台
- 实现商机全生命周期可视化管理
- 支持车辆属性驱动的智能筛选与决策

---

# 系统技术架构

**三层架构设计**：

| 层级 | 技术选型 | 职责 |
|------|---------|------|
| 表现层 | React + Ant Design | 响应式用户界面 |
| 业务层 | Express RESTful API | 业务逻辑处理 |
| 数据层 | MongoDB | 数据持久化存储 |
| 认证 | JWT Token | 用户身份验证 |

---

# 第二部分：用例设计与实现

---

# 用例概览（7个核心用例）

| 编号 | 用例名称 | 主要参与者 | 核心功能 |
|------|---------|-----------|---------|
| UC-01 | 客户管理 | 销售、管理员 | 客户CRUD、导入导出 |
| UC-02 | 商机跟进 | 销售、经理 | 阶段推进、预测分析 |
| UC-03 | 订单与车辆管理 | 销售、仓库 | 订单处理、车辆筛选 |
| UC-04 | 产品与库存 | 仓库管理员 | 库存管理、预警 |
| UC-05 | 跟进与任务 | 销售、客服 | 任务分配、跟进记录 |
| UC-06 | 发票与付款 | 财务、销售 | 开票、收款管理 |
| UC-07 | 审批与审计 | 审批人、审计员 | 流程审批、日志追溯 |

---

# UC-01 客户管理 - 用例图

![客户管理用例图](images/CustomerManagement.png)

**主要功能**：客户信息CRUD、批量导入导出、客户分类与价值评估、客户订单统计关联

---

# UC-01 客户管理 - 顺序图

![客户管理顺序图](images/seq_CustomerManagement.png)

---

# UC-01 客户管理 - 活动图

![客户管理活动图](images/act_CustomerManagement.png)

---

# UC-02 商机跟进 - 用例图

![商机跟进用例图](images/OpportunityFollowup.png)

**主要功能**：商机创建与分配、阶段推进管理、加权金额预测、批量状态更新

---

# UC-02 商机跟进 - 顺序图

![商机跟进顺序图](images/seq_OpportunityFollowup.png)

---

# UC-02 商机跟进 - 活动图

![商机跟进活动图](images/act_OpportunityFollowup.png)

---

# UC-03 订单与车辆管理 - 用例图

![订单管理用例图](images/OrderVehicleManagement.png)

**主要功能**：订单创建与产品关联、车辆信息记录、按车辆属性智能筛选、订单状态跟踪

---

# UC-03 订单与车辆管理 - 顺序图

![订单管理顺序图](images/seq_OrderVehicleManagement.png)

---

# UC-03 订单与车辆管理 - 活动图

![订单管理活动图](images/act_OrderVehicleManagement.png)

---

# UC-04 产品与库存 - 用例图

![产品库存用例图](images/ProductInventory.png)

**主要功能**：产品信息管理、库存维护与预警、下单时库存校验、库存统计报表

---

# UC-04 产品与库存 - 顺序图

![产品库存顺序图](images/seq_ProductInventory.png)

---

# UC-04 产品与库存 - 活动图

![产品库存活动图](images/act_ProductInventory.png)

---

# UC-05 跟进与任务 - 用例图

![跟进任务用例图](images/FollowUpTask.png)

**主要功能**：客户跟进记录、任务创建与分配、任务处理与完成回执、跟进历史查询

---

# UC-05 跟进与任务 - 顺序图

![跟进任务顺序图](images/seq_FollowUpTask.png)

---

# UC-05 跟进与任务 - 活动图

![跟进任务活动图](images/act_FollowUpTask.png)

---

# UC-06 发票与付款 - 用例图

![发票付款用例图](images/InvoicePayment.png)

**主要功能**：从订单生成发票、付款记录与核销、应收账款管理、财务对账

---

# UC-06 发票与付款 - 顺序图

![发票付款顺序图](images/seq_InvoicePayment.png)

---

# UC-06 发票与付款 - 活动图

![发票付款活动图](images/act_InvoicePayment.png)

---

# UC-07 审批与审计 - 用例图

![审批审计用例图](images/ApprovalsAudit.png)

**主要功能**：审批流程管理、审计日志记录、操作追溯与合规、权限控制

---

# UC-07 审批与审计 - 顺序图

![审批审计顺序图](images/seq_ApprovalsAudit.png)

---

# UC-07 审批与审计 - 活动图

![审批审计活动图](images/act_ApprovalsAudit.png)

---

# 第三部分：数据库设计

---

# 数据表设计概览

| 集合名称 | 主要字段 | 说明 |
|---------|---------|------|
| customers | name, email, customerType, totalOrders | 客户信息 |
| opportunities | opportunityNumber, stage, expectedAmount | 商机信息 |
| orders | orderNumber, products[], vehicleInfo | 订单与车辆 |
| products | name, code, price, stock | 产品信息 |
| invoices | orderId, amount, status | 发票信息 |
| payments | invoiceId, amount, method | 付款记录 |
| approvals | type, status, referenceId | 审批记录 |
| auditLogs | action, userId, details | 审计日志 |

---

# 系统类图

![系统类图](images/class_diagram.png)

---

# 第四部分：系统演示

---

# 演示流程

1. **环境准备**
   - 启动 MongoDB 数据库
   - 启动后端服务（端口5001）
   - 启动前端应用（端口5173）

2. **功能演示**
   - 客户管理：创建客户 → 批量导入 → 查看详情
   - 商机管理：创建商机 → 阶段推进 → 查看预测
   - 订单管理：创建订单 → 车辆信息 → 智能筛选

3. **扩展功能**
   - 产品库存管理、发票付款处理、审批流程

---

# 第五部分：总结与展望

---

# 项目成果

✅ 完成7个核心用例的设计与开发

✅ 实现完整的前后端分离架构

✅ 支持数据导入导出与批量操作

✅ 车辆信息智能筛选功能

✅ 审批流程与审计日志追溯

✅ 完整的UML设计文档（用例图、顺序图、活动图、类图）

---

# 后续工作展望

- **权限管理**：基于角色的访问控制（RBAC）细化
- **数据分析**：增强仪表盘与BI报表功能
- **移动端**：响应式设计优化与移动端适配
- **系统集成**：与ERP、财务系统的数据同步
- **性能优化**：大数据量下的查询与导出优化

---

# 谢谢各位老师！

## 欢迎提问

---

# 附录

- 详细用例规约：`docs/defense/*_spec.md`
- 数据表设计：`docs/defense/data_tables.md`
- 类图与映射：`docs/defense/class_diagram.puml`
- 演示说明：`docs/defense/demo_instructions.md`

