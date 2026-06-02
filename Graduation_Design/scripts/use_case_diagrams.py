"""
用例图生成脚本 - 使用 Graphviz 生成 9 个模块的用例图

风格：StarUML 黑白手绘风
要点：
  1. extend 方向：扩展用例 ──<<extend>>──▶ 基用例（UML 标准）
  2. include 方向：基用例 ──<<include>>──▶ 被包含用例
  3. 全部黑白，纯线条

作者: ziye
日期: 2026-03-10
"""

import graphviz
from config import (
    TEXT_COLOR, FONT_NAME, FONT_SIZE_TITLE, FONT_SIZE_NORMAL, FONT_SIZE_SMALL,
    GRAPHVIZ_DPI, get_output_path, get_render_stem, ensure_output_dir
)


def create_use_case_graph(title):
    """创建用例图基础 Graphviz 对象"""
    g = graphviz.Digraph(format='pdf')
    g.attr(rankdir='LR', dpi=GRAPHVIZ_DPI, bgcolor='white', splines='line',
           label=title, labelloc='t', fontname=FONT_NAME,
           fontsize=str(FONT_SIZE_TITLE), pad='0.35',
           nodesep='0.45', ranksep='0.95')
    return g


def add_actor(g, actor_id, label):
    """添加参与者（StarUML 风：矩形框 + 文字）"""
    g.node(actor_id, label=label, shape='box', style='solid',
           fillcolor='white', fontname=FONT_NAME,
           fontsize=str(FONT_SIZE_TITLE - 4),
           color='black', penwidth='1.4')


def add_use_case(g, uc_id, label):
    """添加用例（椭圆）"""
    g.node(uc_id, label=label, shape='ellipse', style='solid',
           fillcolor='white', fontname=FONT_NAME,
           fontsize=str(FONT_SIZE_TITLE - 6),
           color='black', penwidth='1.4')


def add_association(g, actor_id, uc_id):
    """添加关联关系（实线、无箭头）"""
    g.edge(actor_id, uc_id, color=TEXT_COLOR, penwidth='1.0',
           arrowhead='none')


def add_include(g, base_uc, included_uc):
    """
    UML include：base ──«include»──▶ included
    （基用例 调用 被包含用例）
    """
    g.edge(base_uc, included_uc, label='  «include»  ', style='dashed',
           color='black', fontname=FONT_NAME, fontsize=str(FONT_SIZE_NORMAL - 3),
           fontcolor='black', arrowhead='vee', arrowsize='0.8')


def add_extend(g, extending_uc, base_uc):
    """
    UML extend：extending ──«extend»──▶ base
    （扩展用例 指向 被扩展的基用例）
    """
    g.edge(extending_uc, base_uc, label='  «extend»  ', style='dashed',
           color='black', fontname=FONT_NAME, fontsize=str(FONT_SIZE_NORMAL - 3),
           fontcolor='black', arrowhead='vee', arrowsize='0.8')


# ============================================================
# 各模块用例图
# ============================================================
def generate_customer_use_case():
    """客户管理用例图"""
    g = create_use_case_graph('客户管理用例图')

    add_actor(g, 'admin', '管理员')
    add_actor(g, 'staff', '业务人员')

    use_cases = [
        ('uc_list', '查看客户列表'),
        ('uc_search', '搜索筛选客户'),
        ('uc_add', '新增客户'),
        ('uc_edit', '编辑客户信息'),
        ('uc_delete', '删除客户'),
        ('uc_import', '批量导入客户'),
        ('uc_export', '导出客户数据'),
        ('uc_value', '客户价值查看'),
    ]
    for uc_id, label in use_cases:
        add_use_case(g, uc_id, label)

    for uc_id, _ in use_cases:
        add_association(g, 'staff', uc_id)
    add_association(g, 'admin', 'uc_import')
    add_association(g, 'admin', 'uc_export')
    add_association(g, 'admin', 'uc_delete')

    add_include(g, 'uc_add', 'uc_value')
    add_include(g, 'uc_edit', 'uc_value')
    # 搜索是查看列表的扩展用例（按需触发）
    add_extend(g, 'uc_search', 'uc_list')

    output = get_output_path('customer', 'use_case')
    g.render(get_render_stem(output), cleanup=True)
    print(f"  [OK] {output.name}")


def generate_order_use_case():
    """订单管理用例图"""
    g = create_use_case_graph('订单管理用例图')

    add_actor(g, 'staff', '业务人员')
    add_actor(g, 'admin', '管理员')

    use_cases = [
        ('uc_list', '查看订单列表'),
        ('uc_create', '创建订单'),
        ('uc_edit', '编辑订单'),
        ('uc_delete', '删除订单'),
        ('uc_status', '更新订单状态'),
        ('uc_payment', '管理付款状态'),
        ('uc_vehicle', '录入车辆信息'),
        ('uc_export', '导出订单数据'),
    ]
    for uc_id, label in use_cases:
        add_use_case(g, uc_id, label)

    for uc_id, _ in use_cases[:6]:
        add_association(g, 'staff', uc_id)
    add_association(g, 'admin', 'uc_delete')
    add_association(g, 'admin', 'uc_export')

    # 创建订单必含车辆信息录入
    add_include(g, 'uc_create', 'uc_vehicle')

    output = get_output_path('order', 'use_case')
    g.render(get_render_stem(output), cleanup=True)
    print(f"  [OK] {output.name}")


def generate_product_use_case():
    """产品管理用例图"""
    g = create_use_case_graph('产品管理用例图')

    add_actor(g, 'staff', '业务人员')
    add_actor(g, 'admin', '管理员')

    use_cases = [
        ('uc_list', '查看产品列表'),
        ('uc_add', '新增产品'),
        ('uc_edit', '编辑产品信息'),
        ('uc_delete', '删除产品'),
        ('uc_category', '分类管理'),
        ('uc_spec', '规格参数管理'),
        ('uc_price', '价格成本管理'),
        ('uc_export', '导出产品数据'),
    ]
    for uc_id, label in use_cases:
        add_use_case(g, uc_id, label)

    add_association(g, 'staff', 'uc_list')
    add_association(g, 'staff', 'uc_add')
    add_association(g, 'staff', 'uc_edit')
    add_association(g, 'staff', 'uc_spec')
    add_association(g, 'staff', 'uc_price')
    add_association(g, 'admin', 'uc_delete')
    add_association(g, 'admin', 'uc_category')
    add_association(g, 'admin', 'uc_export')

    add_include(g, 'uc_add', 'uc_spec')
    add_include(g, 'uc_add', 'uc_price')
    # 分类管理可在编辑时扩展
    add_extend(g, 'uc_category', 'uc_edit')

    output = get_output_path('product', 'use_case')
    g.render(get_render_stem(output), cleanup=True)
    print(f"  [OK] {output.name}")


def generate_inventory_use_case():
    """库存管理用例图"""
    g = create_use_case_graph('库存管理用例图')

    add_actor(g, 'staff', '仓库人员')
    add_actor(g, 'admin', '管理员')

    use_cases = [
        ('uc_list', '查看库存列表'),
        ('uc_in', '入库操作'),
        ('uc_out', '出库操作'),
        ('uc_adjust', '库存调整'),
        ('uc_check', '库存盘点'),
        ('uc_history', '查看变动记录'),
        ('uc_alert', '库存预警'),
        ('uc_export', '导出库存报表'),
    ]
    for uc_id, label in use_cases:
        add_use_case(g, uc_id, label)

    add_association(g, 'staff', 'uc_list')
    add_association(g, 'staff', 'uc_in')
    add_association(g, 'staff', 'uc_out')
    add_association(g, 'staff', 'uc_history')
    add_association(g, 'admin', 'uc_adjust')
    add_association(g, 'admin', 'uc_check')
    add_association(g, 'admin', 'uc_alert')
    add_association(g, 'admin', 'uc_export')

    # 入/出库必然生成历史记录
    add_include(g, 'uc_in', 'uc_history')
    add_include(g, 'uc_out', 'uc_history')
    # 库存预警是查看列表的扩展用例
    add_extend(g, 'uc_alert', 'uc_list')

    output = get_output_path('inventory', 'use_case')
    g.render(get_render_stem(output), cleanup=True)
    print(f"  [OK] {output.name}")


def generate_contract_use_case():
    """合同管理用例图"""
    g = create_use_case_graph('合同管理用例图')

    add_actor(g, 'staff', '业务人员')
    add_actor(g, 'admin', '管理员')

    use_cases = [
        ('uc_list', '查看合同列表'),
        ('uc_create', '创建合同'),
        ('uc_edit', '编辑合同'),
        ('uc_sign', '签署合同'),
        ('uc_status', '更新合同状态'),
        ('uc_payment', '付款计划管理'),
        ('uc_expire', '到期日期维护'),
        ('uc_export', '导出合同数据'),
    ]
    for uc_id, label in use_cases:
        add_use_case(g, uc_id, label)

    add_association(g, 'staff', 'uc_list')
    add_association(g, 'staff', 'uc_create')
    add_association(g, 'staff', 'uc_edit')
    add_association(g, 'staff', 'uc_status')
    add_association(g, 'admin', 'uc_sign')
    add_association(g, 'admin', 'uc_payment')
    add_association(g, 'admin', 'uc_expire')
    add_association(g, 'admin', 'uc_export')

    add_include(g, 'uc_create', 'uc_payment')
    # 到期日期维护是查看列表的扩展用例
    add_extend(g, 'uc_expire', 'uc_list')

    output = get_output_path('contract', 'use_case')
    g.render(get_render_stem(output), cleanup=True)
    print(f"  [OK] {output.name}")


def generate_opportunity_use_case():
    """销售机会用例图"""
    g = create_use_case_graph('销售机会管理用例图')

    add_actor(g, 'staff', '销售人员')
    add_actor(g, 'admin', '管理员')

    use_cases = [
        ('uc_list', '查看机会列表'),
        ('uc_create', '创建销售机会'),
        ('uc_edit', '编辑机会信息'),
        ('uc_stage', '推进销售阶段'),
        ('uc_win', '标记成交'),
        ('uc_lose', '标记丢失'),
        ('uc_funnel', '销售漏斗分析'),
        ('uc_export', '导出机会数据'),
    ]
    for uc_id, label in use_cases:
        add_use_case(g, uc_id, label)

    add_association(g, 'staff', 'uc_list')
    add_association(g, 'staff', 'uc_create')
    add_association(g, 'staff', 'uc_edit')
    add_association(g, 'staff', 'uc_stage')
    add_association(g, 'staff', 'uc_win')
    add_association(g, 'staff', 'uc_lose')
    add_association(g, 'admin', 'uc_funnel')
    add_association(g, 'admin', 'uc_export')

    add_include(g, 'uc_win', 'uc_stage')
    add_include(g, 'uc_lose', 'uc_stage')
    # 销售漏斗分析是查看列表的扩展用例
    add_extend(g, 'uc_funnel', 'uc_list')

    output = get_output_path('opportunity', 'use_case')
    g.render(get_render_stem(output), cleanup=True)
    print(f"  [OK] {output.name}")


def generate_approval_use_case():
    """审批管理用例图"""
    g = create_use_case_graph('审批管理用例图')

    add_actor(g, 'applicant', '申请人')
    add_actor(g, 'approver', '审批人')

    use_cases = [
        ('uc_submit', '提交审批申请'),
        ('uc_list', '查看审批列表'),
        ('uc_approve', '审批通过'),
        ('uc_reject', '审批驳回'),
        ('uc_withdraw', '撤回申请'),
        ('uc_cc', '抄送通知'),
        ('uc_detail', '查看审批详情'),
        ('uc_history', '审批历史记录'),
    ]
    for uc_id, label in use_cases:
        add_use_case(g, uc_id, label)

    add_association(g, 'applicant', 'uc_submit')
    add_association(g, 'applicant', 'uc_list')
    add_association(g, 'applicant', 'uc_withdraw')
    add_association(g, 'applicant', 'uc_detail')
    add_association(g, 'approver', 'uc_list')
    add_association(g, 'approver', 'uc_approve')
    add_association(g, 'approver', 'uc_reject')
    add_association(g, 'approver', 'uc_detail')

    add_include(g, 'uc_submit', 'uc_cc')
    add_include(g, 'uc_approve', 'uc_history')
    add_include(g, 'uc_reject', 'uc_history')

    output = get_output_path('approval', 'use_case')
    g.render(get_render_stem(output), cleanup=True)
    print(f"  [OK] {output.name}")


def generate_task_use_case():
    """任务管理用例图"""
    g = create_use_case_graph('任务管理用例图')

    add_actor(g, 'manager', '管理人员')
    add_actor(g, 'staff', '执行人员')

    use_cases = [
        ('uc_list', '查看任务列表'),
        ('uc_create', '创建任务'),
        ('uc_assign', '分配任务'),
        ('uc_edit', '编辑任务'),
        ('uc_status', '更新任务状态'),
        ('uc_complete', '完成任务'),
        ('uc_remind', '任务提醒'),
        ('uc_relate', '关联业务对象'),
    ]
    for uc_id, label in use_cases:
        add_use_case(g, uc_id, label)

    add_association(g, 'manager', 'uc_create')
    add_association(g, 'manager', 'uc_assign')
    add_association(g, 'manager', 'uc_list')
    add_association(g, 'manager', 'uc_edit')
    add_association(g, 'staff', 'uc_list')
    add_association(g, 'staff', 'uc_status')
    add_association(g, 'staff', 'uc_complete')

    add_include(g, 'uc_create', 'uc_relate')
    add_include(g, 'uc_complete', 'uc_status')
    # 任务提醒是查看列表的扩展用例
    add_extend(g, 'uc_remind', 'uc_list')

    output = get_output_path('task', 'use_case')
    g.render(get_render_stem(output), cleanup=True)
    print(f"  [OK] {output.name}")


def generate_analytics_use_case():
    """数据分析用例图"""
    g = create_use_case_graph('数据分析用例图')

    add_actor(g, 'admin', '管理员')
    add_actor(g, 'staff', '业务人员')

    use_cases = [
        ('uc_dashboard', '查看数据概览'),
        ('uc_sales', '销售趋势分析'),
        ('uc_customer', '客户价值分析'),
        ('uc_product', '产品销售分析'),
        ('uc_vehicle', '车辆数据分析'),
        ('uc_funnel', '销售漏斗分析'),
        ('uc_filter', '筛选分析维度'),
        ('uc_export', '导出分析报表'),
    ]
    for uc_id, label in use_cases:
        add_use_case(g, uc_id, label)

    for uc_id, _ in use_cases[:6]:
        add_association(g, 'staff', uc_id)
    add_association(g, 'admin', 'uc_export')
    add_association(g, 'admin', 'uc_dashboard')

    add_include(g, 'uc_sales', 'uc_filter')
    add_include(g, 'uc_customer', 'uc_filter')
    add_include(g, 'uc_vehicle', 'uc_filter')
    # 导出报表是数据概览的扩展用例
    add_extend(g, 'uc_export', 'uc_dashboard')

    output = get_output_path('analytics', 'use_case')
    g.render(get_render_stem(output), cleanup=True)
    print(f"  [OK] {output.name}")


def generate_all():
    """生成所有用例图"""
    print("\n[用例图] 开始生成...")
    ensure_output_dir()

    generators = [
        generate_customer_use_case,
        generate_order_use_case,
        generate_product_use_case,
        generate_inventory_use_case,
        generate_contract_use_case,
        generate_opportunity_use_case,
        generate_approval_use_case,
        generate_task_use_case,
        generate_analytics_use_case,
    ]

    success = 0
    for gen in generators:
        try:
            gen()
            success += 1
        except Exception as e:
            print(f"  [FAIL] {gen.__name__}: {e}")

    print(f"[用例图] 完成: {success}/9")
    return success


if __name__ == '__main__':
    generate_all()
