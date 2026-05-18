"""
类图生成脚本 - 使用 Graphviz record 节点生成 9 个模块的类图

风格：StarUML 黑白手绘风
要点：
  1. 多重性使用 taillabel/headlabel 在两端分别标注
  2. 路由类（XxxRoute）→ 业务模型 用 «use» 依赖（dashed + open arrow）
  3. 真正的整体-部分用聚合（空心菱形）/ 组合（实心菱形）
  4. 全部黑白线条

作者: ziye
日期: 2026-03-10
"""

import graphviz
from config import (
    TEXT_COLOR, FONT_NAME, FONT_SIZE_TITLE, FONT_SIZE_NORMAL, FONT_SIZE_SMALL,
    GRAPHVIZ_DPI, get_output_path, get_render_stem, ensure_output_dir
)


def create_class_graph(title):
    """创建类图基础 Graphviz 对象"""
    g = graphviz.Digraph(format='pdf')
    g.attr(rankdir='TB', dpi=GRAPHVIZ_DPI, bgcolor='white', splines='line',
           label=title, labelloc='t', fontname=FONT_NAME,
           fontsize=str(FONT_SIZE_TITLE), pad='0.35',
           nodesep='0.55', ranksep='0.8')
    return g


def add_class_node(g, class_id, class_name, attributes, methods):
    """
    添加类节点（record 格式：类名|属性|方法）

    Args:
        g: Graphviz 图对象
        class_id: 节点 ID
        class_name: 类名
        attributes: 属性列表 [(可见性, 名称, 类型), ...]
        methods: 方法列表 [(可见性, 名称, 返回类型), ...]
    """
    attr_str = '\\l'.join([f'{v} {n}: {t}' for v, n, t in attributes]) + '\\l'
    method_str = '\\l'.join([f'{v} {n}: {t}' for v, n, t in methods]) + '\\l'

    label = f'{{{class_name}|{attr_str}|{method_str}}}'

    g.node(class_id, label=label, shape='record', style='solid',
           fillcolor='white', fontname=FONT_NAME,
           fontsize=str(FONT_SIZE_NORMAL - 4),
           color='black', penwidth='1.4')


def add_assoc(g, from_id, to_id, tail_mult='', head_mult='', label=''):
    """
    添加普通关联（实线，无箭头），多重性写在两端
    """
    g.edge(from_id, to_id, label=f'  {label}  ' if label else '',
           taillabel=f' {tail_mult} ' if tail_mult else '',
           headlabel=f' {head_mult} ' if head_mult else '',
           fontname=FONT_NAME, fontsize=str(FONT_SIZE_NORMAL - 4), color=TEXT_COLOR,
           arrowhead='none', arrowtail='none', dir='none')


def add_aggregation(g, whole_id, part_id, tail_mult='1', head_mult='*', label=''):
    """
    添加聚合关系（空心菱形在 whole 端）
    UML：whole ◇──── part
    """
    g.edge(whole_id, part_id, label=f'  {label}  ' if label else '',
           taillabel=f' {tail_mult} ' if tail_mult else '',
           headlabel=f' {head_mult} ' if head_mult else '',
           fontname=FONT_NAME, fontsize=str(FONT_SIZE_NORMAL - 4), color=TEXT_COLOR,
           arrowtail='odiamond', arrowhead='none', dir='back')


def add_composition(g, whole_id, part_id, tail_mult='1', head_mult='*', label=''):
    """
    添加组合关系（实心菱形在 whole 端）
    UML：whole ◆──── part
    """
    g.edge(whole_id, part_id, label=f'  {label}  ' if label else '',
           taillabel=f' {tail_mult} ' if tail_mult else '',
           headlabel=f' {head_mult} ' if head_mult else '',
           fontname=FONT_NAME, fontsize=str(FONT_SIZE_NORMAL - 4), color=TEXT_COLOR,
           arrowtail='diamond', arrowhead='none', dir='back')


def add_dependency(g, from_id, to_id, label='use'):
    """
    依赖关系：虚线 + 开口箭头
    """
    g.edge(from_id, to_id, label=f'  «{label}»  ',
           style='dashed', fontname=FONT_NAME, fontsize=str(FONT_SIZE_NORMAL - 5),
           color=TEXT_COLOR, arrowhead='vee', arrowsize='0.8')


# ============================================================
# 各模块类图
# ============================================================
def generate_customer_class():
    """客户管理类图"""
    g = create_class_graph('客户管理模块类图')

    add_class_node(g, 'Customer', 'Customer', [
        ('+', 'name', 'String'),
        ('+', 'company', 'String'),
        ('+', 'email', 'String'),
        ('+', 'phone', 'String'),
        ('+', 'industry', 'String'),
        ('+', 'customerType', 'String'),
        ('+', 'customerValue', 'String'),
        ('+', 'totalOrders', 'Number'),
        ('+', 'totalAmount', 'Number'),
    ], [
        ('+', 'create()', 'void'),
        ('+', 'update()', 'void'),
        ('+', 'delete()', 'void'),
        ('+', 'search()', 'List'),
        ('+', 'evaluateValue()', 'void'),
    ])

    add_class_node(g, 'CustomerRoute', 'CustomerRoute', [
        ('-', 'router', 'Router'),
    ], [
        ('+', 'getAll()', 'Response'),
        ('+', 'getById()', 'Response'),
        ('+', 'create()', 'Response'),
        ('+', 'update()', 'Response'),
        ('+', 'delete()', 'Response'),
        ('+', 'batchDelete()', 'Response'),
        ('+', 'export()', 'Response'),
        ('+', 'import()', 'Response'),
    ])

    add_class_node(g, 'AuthMiddleware', 'AuthMiddleware', [
        ('-', 'jwtSecret', 'String'),
    ], [
        ('+', 'verifyToken()', 'void'),
        ('+', 'checkRole()', 'void'),
    ])

    # 路由层调用模型 → 依赖
    add_dependency(g, 'CustomerRoute', 'Customer', 'use')
    add_dependency(g, 'CustomerRoute', 'AuthMiddleware', 'use')

    output = get_output_path('customer', 'class')
    g.render(get_render_stem(output), cleanup=True)
    print(f"  [OK] {output.name}")


def generate_order_class():
    """订单管理类图"""
    g = create_class_graph('订单管理模块类图')

    add_class_node(g, 'Order', 'Order', [
        ('+', 'orderNumber', 'String'),
        ('+', 'customerId', 'ObjectId'),
        ('+', 'customerName', 'String'),
        ('+', 'products', 'Array'),
        ('+', 'totalAmount', 'Number'),
        ('+', 'status', 'String'),
        ('+', 'paymentStatus', 'String'),
        ('+', 'vehicleInfo', 'Object'),
    ], [
        ('+', 'create()', 'void'),
        ('+', 'updateStatus()', 'void'),
        ('+', 'calcTotal()', 'Number'),
    ])

    add_class_node(g, 'VehicleInfo', 'VehicleInfo', [
        ('+', 'manufacturer', 'String'),
        ('+', 'model', 'String'),
        ('+', 'year', 'Number'),
        ('+', 'fuelType', 'String'),
        ('+', 'miles', 'String'),
        ('+', 'condition', 'String'),
        ('+', 'priceRange', 'String'),
    ], [
        ('+', 'validate()', 'Boolean'),
    ])

    add_class_node(g, 'Customer', 'Customer', [
        ('+', 'name', 'String'),
        ('+', 'totalOrders', 'Number'),
        ('+', 'totalAmount', 'Number'),
    ], [
        ('+', 'updateStats()', 'void'),
    ])

    add_class_node(g, 'Product', 'Product', [
        ('+', 'name', 'String'),
        ('+', 'price', 'Number'),
        ('+', 'stock', 'Number'),
    ], [
        ('+', 'updateSales()', 'void'),
    ])

    # 订单组合车辆信息（嵌套文档）
    add_composition(g, 'Order', 'VehicleInfo', tail_mult='1', head_mult='1')
    # 订单关联客户（多对一）
    add_assoc(g, 'Order', 'Customer', tail_mult='*', head_mult='1', label='归属')
    # 订单关联产品（多对多）
    add_assoc(g, 'Order', 'Product', tail_mult='*', head_mult='*', label='包含')

    output = get_output_path('order', 'class')
    g.render(get_render_stem(output), cleanup=True)
    print(f"  [OK] {output.name}")


def generate_product_class():
    """产品管理类图"""
    g = create_class_graph('产品管理模块类图')

    add_class_node(g, 'Product', 'Product', [
        ('+', 'name', 'String'),
        ('+', 'code', 'String'),
        ('+', 'category', 'String'),
        ('+', 'price', 'Number'),
        ('+', 'cost', 'Number'),
        ('+', 'stock', 'Number'),
        ('+', 'specifications', 'Map'),
        ('+', 'status', 'String'),
        ('+', 'salesCount', 'Number'),
    ], [
        ('+', 'create()', 'void'),
        ('+', 'update()', 'void'),
        ('+', 'updateStock()', 'void'),
    ])

    add_class_node(g, 'ProductRoute', 'ProductRoute', [
        ('-', 'router', 'Router'),
    ], [
        ('+', 'getAll()', 'Response'),
        ('+', 'create()', 'Response'),
        ('+', 'update()', 'Response'),
        ('+', 'delete()', 'Response'),
        ('+', 'export()', 'Response'),
    ])

    add_class_node(g, 'Inventory', 'Inventory', [
        ('+', 'productId', 'ObjectId'),
        ('+', 'quantity', 'Number'),
        ('+', 'type', 'String'),
    ], [
        ('+', 'record()', 'void'),
    ])

    add_dependency(g, 'ProductRoute', 'Product', 'use')
    # 产品 1 ── * 库存变动记录（关联）
    add_assoc(g, 'Product', 'Inventory', tail_mult='1', head_mult='*', label='产生')

    output = get_output_path('product', 'class')
    g.render(get_render_stem(output), cleanup=True)
    print(f"  [OK] {output.name}")


def generate_inventory_class():
    """库存管理类图"""
    g = create_class_graph('库存管理模块类图')

    add_class_node(g, 'Inventory', 'Inventory', [
        ('+', 'productId', 'ObjectId'),
        ('+', 'productName', 'String'),
        ('+', 'type', 'String'),
        ('+', 'quantity', 'Number'),
        ('+', 'beforeStock', 'Number'),
        ('+', 'afterStock', 'Number'),
        ('+', 'reason', 'String'),
        ('+', 'operator', 'ObjectId'),
    ], [
        ('+', 'stockIn()', 'void'),
        ('+', 'stockOut()', 'void'),
        ('+', 'adjust()', 'void'),
        ('+', 'getHistory()', 'List'),
    ])

    add_class_node(g, 'Product', 'Product', [
        ('+', 'name', 'String'),
        ('+', 'stock', 'Number'),
    ], [
        ('+', 'updateStock()', 'void'),
    ])

    add_class_node(g, 'Order', 'Order', [
        ('+', 'orderNumber', 'String'),
    ], [
        ('+', 'getById()', 'Order'),
    ])

    # 库存变动 *──1 产品
    add_assoc(g, 'Inventory', 'Product', tail_mult='*', head_mult='1', label='针对')
    # 库存变动可关联订单（0..1，可选）
    add_assoc(g, 'Inventory', 'Order', tail_mult='*', head_mult='0..1', label='关联')

    output = get_output_path('inventory', 'class')
    g.render(get_render_stem(output), cleanup=True)
    print(f"  [OK] {output.name}")


def generate_contract_class():
    """合同管理类图"""
    g = create_class_graph('合同管理模块类图')

    add_class_node(g, 'Contract', 'Contract', [
        ('+', 'contractNumber', 'String'),
        ('+', 'customerId', 'ObjectId'),
        ('+', 'title', 'String'),
        ('+', 'type', 'String'),
        ('+', 'amount', 'Number'),
        ('+', 'startDate', 'Date'),
        ('+', 'endDate', 'Date'),
        ('+', 'status', 'String'),
        ('+', 'paymentSchedule', 'Array'),
    ], [
        ('+', 'create()', 'void'),
        ('+', 'sign()', 'void'),
        ('+', 'updateStatus()', 'void'),
        ('+', 'checkExpiry()', 'Boolean'),
    ])

    add_class_node(g, 'PaymentSchedule', 'PaymentSchedule', [
        ('+', 'amount', 'Number'),
        ('+', 'dueDate', 'Date'),
        ('+', 'status', 'String'),
    ], [
        ('+', 'markPaid()', 'void'),
    ])

    add_class_node(g, 'Customer', 'Customer', [
        ('+', 'name', 'String'),
        ('+', 'company', 'String'),
    ], [
        ('+', 'getContracts()', 'List'),
    ])

    # 合同 ◆── 付款计划（组合：付款计划生命周期由合同决定）
    add_composition(g, 'Contract', 'PaymentSchedule', tail_mult='1', head_mult='*')
    # 合同 *──1 客户
    add_assoc(g, 'Contract', 'Customer', tail_mult='*', head_mult='1', label='签订方')

    output = get_output_path('contract', 'class')
    g.render(get_render_stem(output), cleanup=True)
    print(f"  [OK] {output.name}")


def generate_opportunity_class():
    """销售机会类图"""
    g = create_class_graph('销售机会管理模块类图')

    add_class_node(g, 'Opportunity', 'Opportunity', [
        ('+', 'opportunityNumber', 'String'),
        ('+', 'customerId', 'ObjectId'),
        ('+', 'title', 'String'),
        ('+', 'expectedAmount', 'Number'),
        ('+', 'probability', 'Number'),
        ('+', 'stage', 'String'),
        ('+', 'source', 'String'),
        ('+', 'assignedTo', 'ObjectId'),
    ], [
        ('+', 'create()', 'void'),
        ('+', 'advanceStage()', 'void'),
        ('+', 'markWon()', 'void'),
        ('+', 'markLost()', 'void'),
    ])

    add_class_node(g, 'Customer', 'Customer', [
        ('+', 'name', 'String'),
        ('+', 'company', 'String'),
    ], [
        ('+', 'getOpportunities()', 'List'),
    ])

    add_class_node(g, 'Employee', 'Employee', [
        ('+', 'name', 'String'),
        ('+', 'department', 'String'),
    ], [
        ('+', 'getAssigned()', 'List'),
    ])

    add_assoc(g, 'Opportunity', 'Customer', tail_mult='*', head_mult='1', label='跟进')
    add_assoc(g, 'Opportunity', 'Employee', tail_mult='*', head_mult='1', label='负责人')

    output = get_output_path('opportunity', 'class')
    g.render(get_render_stem(output), cleanup=True)
    print(f"  [OK] {output.name}")


def generate_approval_class():
    """审批管理类图"""
    g = create_class_graph('审批管理模块类图')

    add_class_node(g, 'Approval', 'Approval', [
        ('+', 'approvalNumber', 'String'),
        ('+', 'type', 'String'),
        ('+', 'title', 'String'),
        ('+', 'content', 'String'),
        ('+', 'applicantId', 'ObjectId'),
        ('+', 'status', 'String'),
        ('+', 'currentNode', 'Number'),
        ('+', 'approvalFlow', 'Array'),
        ('+', 'ccList', 'Array'),
        ('+', 'urgency', 'String'),
    ], [
        ('+', 'submit()', 'void'),
        ('+', 'approve()', 'void'),
        ('+', 'reject()', 'void'),
        ('+', 'withdraw()', 'void'),
    ])

    add_class_node(g, 'ApprovalNode', 'ApprovalNode', [
        ('+', 'nodeId', 'Number'),
        ('+', 'approverId', 'ObjectId'),
        ('+', 'approverName', 'String'),
        ('+', 'action', 'String'),
        ('+', 'comment', 'String'),
    ], [
        ('+', 'process()', 'void'),
    ])

    add_class_node(g, 'Employee', 'Employee', [
        ('+', 'name', 'String'),
        ('+', 'department', 'String'),
        ('+', 'position', 'String'),
    ], [
        ('+', 'getApprovals()', 'List'),
    ])

    # 审批 ◆── 审批节点
    add_composition(g, 'Approval', 'ApprovalNode', tail_mult='1', head_mult='*')
    # 审批 *──1 申请人(员工)
    add_assoc(g, 'Approval', 'Employee', tail_mult='*', head_mult='1', label='申请人')

    output = get_output_path('approval', 'class')
    g.render(get_render_stem(output), cleanup=True)
    print(f"  [OK] {output.name}")


def generate_task_class():
    """任务管理类图"""
    g = create_class_graph('任务管理模块类图')

    add_class_node(g, 'Task', 'Task', [
        ('+', 'title', 'String'),
        ('+', 'description', 'String'),
        ('+', 'type', 'String'),
        ('+', 'priority', 'String'),
        ('+', 'status', 'String'),
        ('+', 'dueDate', 'Date'),
        ('+', 'assignedTo', 'ObjectId'),
        ('+', 'relatedTo', 'Object'),
    ], [
        ('+', 'create()', 'void'),
        ('+', 'assign()', 'void'),
        ('+', 'updateStatus()', 'void'),
        ('+', 'complete()', 'void'),
    ])

    add_class_node(g, 'Employee', 'Employee', [
        ('+', 'name', 'String'),
        ('+', 'department', 'String'),
    ], [
        ('+', 'getTasks()', 'List'),
    ])

    add_class_node(g, 'Customer', 'Customer', [
        ('+', 'name', 'String'),
    ], [
        ('+', 'getRelatedTasks()', 'List'),
    ])

    add_assoc(g, 'Task', 'Employee', tail_mult='*', head_mult='1', label='负责人')
    add_assoc(g, 'Task', 'Customer', tail_mult='*', head_mult='0..1', label='关联客户')

    output = get_output_path('task', 'class')
    g.render(get_render_stem(output), cleanup=True)
    print(f"  [OK] {output.name}")


def generate_analytics_class():
    """数据分析类图"""
    g = create_class_graph('数据分析模块类图')

    add_class_node(g, 'AnalyticsRoute', 'AnalyticsRoute', [
        ('-', 'router', 'Router'),
    ], [
        ('+', 'getSalesOverview()', 'Response'),
        ('+', 'getCustomerAnalysis()', 'Response'),
        ('+', 'getProductAnalysis()', 'Response'),
        ('+', 'getVehicleAnalysis()', 'Response'),
        ('+', 'getFunnelAnalysis()', 'Response'),
    ])

    add_class_node(g, 'Order', 'Order', [
        ('+', 'totalAmount', 'Number'),
        ('+', 'vehicleInfo', 'Object'),
        ('+', 'orderDate', 'Date'),
    ], [
        ('+', 'aggregate()', 'Array'),
    ])

    add_class_node(g, 'Customer', 'Customer', [
        ('+', 'customerType', 'String'),
        ('+', 'customerValue', 'String'),
    ], [
        ('+', 'aggregate()', 'Array'),
    ])

    add_class_node(g, 'Opportunity', 'Opportunity', [
        ('+', 'stage', 'String'),
        ('+', 'expectedAmount', 'Number'),
    ], [
        ('+', 'aggregate()', 'Array'),
    ])

    add_dependency(g, 'AnalyticsRoute', 'Order', 'aggregate')
    add_dependency(g, 'AnalyticsRoute', 'Customer', 'aggregate')
    add_dependency(g, 'AnalyticsRoute', 'Opportunity', 'aggregate')

    output = get_output_path('analytics', 'class')
    g.render(get_render_stem(output), cleanup=True)
    print(f"  [OK] {output.name}")


def generate_all():
    """生成所有类图"""
    print("\n[类图] 开始生成...")
    ensure_output_dir()

    generators = [
        generate_customer_class,
        generate_order_class,
        generate_product_class,
        generate_inventory_class,
        generate_contract_class,
        generate_opportunity_class,
        generate_approval_class,
        generate_task_class,
        generate_analytics_class,
    ]

    success = 0
    for gen in generators:
        try:
            gen()
            success += 1
        except Exception as e:
            print(f"  [FAIL] {gen.__name__}: {e}")

    print(f"[类图] 完成: {success}/9")
    return success


if __name__ == '__main__':
    generate_all()
