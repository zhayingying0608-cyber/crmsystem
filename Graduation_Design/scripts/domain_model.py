"""
领域模型图生成脚本 - 使用 Graphviz 生成业务领域模型图

风格：StarUML 黑白手绘风
要点：
  1. 全黑白
  2. 多重性放在两端（taillabel/headlabel）
  3. 关系名作为边的中央 label

作者: ziye
日期: 2026-03-11
"""

import graphviz
from config import (
    TEXT_COLOR, FONT_NAME, FONT_SIZE_TITLE, FONT_SIZE_NORMAL, FONT_SIZE_SMALL,
    GRAPHVIZ_DPI, ensure_output_dir, OUTPUT_DIR, get_render_stem
)


def _edge(g, src, dst, name, t_mult, h_mult, style='solid', penwidth='1.2'):
    """通用边：两端写多重性，中间写关系名"""
    g.edge(src, dst,
           label=f' {name} ',
           taillabel=f' {t_mult} ',
           headlabel=f' {h_mult} ',
           fontname=FONT_NAME, fontsize=str(FONT_SIZE_NORMAL - 4),
           color=TEXT_COLOR, penwidth=penwidth,
           style=style, arrowhead='none', arrowtail='none', dir='none')


def generate_domain_model():
    """生成业务领域模型图（用于 3.1 业务需求分析）"""

    g = graphviz.Digraph(format='pdf')
    g.attr(
        rankdir='TB', dpi=GRAPHVIZ_DPI, bgcolor='white', splines='polyline',
        label='业务领域模型图', labelloc='t',
        fontname=FONT_NAME, fontsize=str(FONT_SIZE_TITLE),
        pad='0.35', nodesep='0.55', ranksep='0.8'
    )

    # 核心实体（粗框）
    core_attrs = dict(
        shape='Mrecord', style='solid',
        fillcolor='white', color='black',
        fontname=FONT_NAME, fontsize=str(FONT_SIZE_TITLE - 6), penwidth='1.8'
    )
    aux_attrs = dict(
        shape='Mrecord', style='solid',
        fillcolor='white', color='black',
        fontname=FONT_NAME, fontsize=str(FONT_SIZE_TITLE - 6), penwidth='1.2'
    )

    g.node('customer', label='{客户 Customer|姓名、公司、邮箱、电话\\l行业、类型、价值等级\\l订单统计（自动维护）\\l}', **core_attrs)
    g.node('order', label='{订单 Order|订单编号、产品明细\\l总金额、订单/付款状态\\l车辆信息（嵌套文档）\\l}', **core_attrs)
    g.node('product', label='{产品 Product|名称、代码、分类(9 大类)\\l价格、成本、库存数量\\l规格参数\\l}', **core_attrs)

    g.node('contract', label='{合同 Contract|合同编号、金额\\l起止日期、状态\\l付款计划\\l}', **aux_attrs)
    g.node('opportunity', label='{销售机会 Opportunity|预期金额、概率\\l阶段(7 个)、来源\\l}', **aux_attrs)
    g.node('task', label='{任务 Task|标题、优先级\\l状态、截止日期\\l}', **aux_attrs)
    g.node('inventory', label='{库存变动 Inventory|类型、数量\\l前后库存、操作员\\l}', **aux_attrs)
    g.node('user', label='{用户 User|用户名、角色\\l部门\\l}', **aux_attrs)
    g.node('auditlog', label='{审计日志 AuditLog|操作类型、模块\\l描述、IP 地址\\l}', **aux_attrs)

    # 核心关系
    _edge(g, 'customer', 'order', '下单', '1', '*', penwidth='1.6')
    _edge(g, 'customer', 'contract', '签订', '1', '*', penwidth='1.6')
    _edge(g, 'customer', 'opportunity', '跟进', '1', '*', penwidth='1.6')

    _edge(g, 'order', 'product', '包含', '*', '*')
    _edge(g, 'product', 'inventory', '变动', '1', '*')

    _edge(g, 'user', 'task', '分配', '1', '*')
    _edge(g, 'user', 'auditlog', '记录', '1', '*')
    _edge(g, 'user', 'customer', '管理', '*', '*', style='dashed')

    _edge(g, 'opportunity', 'contract', '转化', '0..1', '0..1', style='dashed')
    _edge(g, 'contract', 'order', '关联', '1', '*', style='dashed')

    output_path = OUTPUT_DIR / 'domain_model.png'
    g.render(get_render_stem(output_path), cleanup=True)
    print(f"  [OK] domain_model.png")


def generate_domain_class_diagram():
    """生成领域类图（用于 3.3 领域类图设计）。

    与 domain_model 区别：本图突出类之间的关联关系（含聚合/组合/依赖），
    不展示属性方法明细，更接近 StarUML 中"概念类图"的呈现。

    输出文件名 domain_class_diagram.png，对应 chapter3 第 238 行引用。
    """
    g = graphviz.Digraph(format='pdf')
    g.attr(
        rankdir='TB', dpi=GRAPHVIZ_DPI, bgcolor='white', splines='polyline',
        label='系统领域类图', labelloc='t',
        fontname=FONT_NAME, fontsize=str(FONT_SIZE_TITLE),
        pad='0.35', nodesep='0.45', ranksep='0.7'
    )

    cls_attrs = dict(
        shape='box', style='solid',
        fillcolor='white', color='black',
        fontname=FONT_NAME, fontsize=str(FONT_SIZE_NORMAL), penwidth='1.4',
        margin='0.20,0.10'
    )

    classes = [
        ('user', '用户 User'),
        ('role', '角色 Role'),
        ('dept', '部门 Department'),
        ('customer', '客户 Customer'),
        ('contact', '联系人 Contact'),
        ('opportunity', '销售机会 Opportunity'),
        ('contract', '合同 Contract'),
        ('order', '订单 Order'),
        ('orderItem', '订单项 OrderItem'),
        ('product', '产品 Product'),
        ('inventory', '库存变动 Inventory'),
        ('invoice', '发票 Invoice'),
        ('payment', '收款 Payment'),
        ('task', '任务 Task'),
        ('approval', '审批 Approval'),
        ('auditlog', '审计日志 AuditLog'),
    ]
    for cid, label in classes:
        g.node(cid, label=label, **cls_attrs)

    def _assoc(s, t, name, ts, hs):
        g.edge(s, t,
               label=f' {name} ',
               taillabel=f' {ts} ', headlabel=f' {hs} ',
               fontname=FONT_NAME, fontsize=str(FONT_SIZE_NORMAL - 4),
               color='black', penwidth='1.0',
               arrowhead='none', arrowtail='none', dir='none')

    def _agg(s, t, ts, hs):
        """聚合：空心菱形在整体端"""
        g.edge(s, t,
               taillabel=f' {ts} ', headlabel=f' {hs} ',
               fontname=FONT_NAME, fontsize=str(FONT_SIZE_NORMAL - 4),
               color='black', penwidth='1.0',
               arrowhead='none', arrowtail='odiamond', dir='back')

    def _comp(s, t, ts, hs):
        """组合：实心菱形在整体端"""
        g.edge(s, t,
               taillabel=f' {ts} ', headlabel=f' {hs} ',
               fontname=FONT_NAME, fontsize=str(FONT_SIZE_NORMAL - 4),
               color='black', penwidth='1.0',
               arrowhead='none', arrowtail='diamond', dir='back')

    def _dep(s, t, name=''):
        """依赖：虚线 + 开口箭头"""
        g.edge(s, t,
               label=(f' «{name}» ' if name else ''),
               fontname=FONT_NAME, fontsize=str(FONT_SIZE_NORMAL - 4),
               color='black', penwidth='1.0',
               style='dashed', arrowhead='vee', arrowsize='0.7')

    _assoc('user', 'role', '拥有', '*', '1')
    _assoc('user', 'dept', '所属', '*', '0..1')
    _assoc('dept', 'dept', '上下级', '0..1', '*')

    _comp('customer', 'contact', '1', '*')
    _assoc('user', 'customer', '管理', '*', '*')

    _assoc('customer', 'opportunity', '关联', '1', '*')
    _assoc('customer', 'contract', '签订', '1', '*')
    _assoc('customer', 'order', '下单', '1', '*')
    _assoc('customer', 'invoice', '开票', '1', '*')
    _assoc('customer', 'payment', '回款', '1', '*')

    _comp('order', 'orderItem', '1', '*')
    _assoc('orderItem', 'product', '引用', '*', '1')
    _assoc('product', 'inventory', '变动', '1', '*')

    _dep('opportunity', 'contract', 'convert')
    _assoc('contract', 'order', '关联', '1', '*')
    _assoc('order', 'invoice', '产生', '1', '*')
    _assoc('invoice', 'payment', '冲销', '1', '*')

    _assoc('user', 'task', '负责', '1', '*')
    _assoc('user', 'approval', '发起', '1', '*')
    _assoc('user', 'auditlog', '产生', '1', '*')

    output_path = OUTPUT_DIR / 'domain_class_diagram.png'
    g.render(get_render_stem(output_path), cleanup=True)
    print(f"  [OK] domain_class_diagram.png")


def generate_all():
    print("\n[领域图] 开始生成...")
    ensure_output_dir()
    success = 0
    for fn in [generate_domain_model, generate_domain_class_diagram]:
        try:
            fn()
            success += 1
        except Exception as exc:
            print(f"  [FAIL] {fn.__name__}: {exc}")
    print(f"[领域图] 完成: {success}/2")
    return success


if __name__ == '__main__':
    generate_all()
