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


def _html_box(title, attrs, border='1.0'):
    """生成 HTML-like 节点标签（兼容 Graphviz dot/neato）。"""
    rows = [f'<TR><TD ALIGN="CENTER"><B>{title}</B></TD></TR>']
    if attrs:
        rows.append('<HR/>')
        # 将所有属性拼成一行（用 <BR/> 分隔），减少行高
        body = '<BR/>'.join(attrs)
        rows.append(f'<TR><TD ALIGN="LEFT">{body}</TD></TR>')
    inner = ''.join(rows)
    return f'<<TABLE BORDER="{border}" CELLBORDER="0" CELLSPACING="0" CELLPADDING="5">{inner}</TABLE>>'


def generate_domain_model():
    """生成业务领域模型图（用于 3.1 业务需求分析）"""

    g = graphviz.Digraph(format='pdf')
    g.attr(
        rankdir='TB', dpi=GRAPHVIZ_DPI, bgcolor='white', splines='polyline',
        fontname=FONT_NAME, fontsize=str(FONT_SIZE_TITLE),
        pad='0.18', nodesep='0.5', ranksep='0.65'
    )

    fs = str(FONT_SIZE_TITLE - 2)          # 字号放大：26pt
    base = dict(shape='none', fontname=FONT_NAME, fontsize=fs)

    # ── 节点 ──────────────────────────────────────────
    g.node('user',        label=_html_box('用户 User',      ['用户名、角色', '部门'],              border='1'), **base)
    g.node('customer',    label=_html_box('客户 Customer',  ['姓名、公司、邮箱、电话', '行业、类型、价值等级', '订单统计（自动维护）'], border='2'), **base)
    g.node('task',        label=_html_box('任务 Task',      ['标题、优先级', '状态、截止日期'],     border='1'), **base)
    g.node('auditlog',    label=_html_box('审计日志 AuditLog', ['操作类型、模块', '描述、IP 地址'], border='1'), **base)
    g.node('opportunity', label=_html_box('销售机会 Opportunity', ['预期金额、概率', '阶段(7 个)、来源'], border='1'), **base)
    g.node('contract',    label=_html_box('合同 Contract',  ['合同编号、金额', '起止日期、状态', '付款计划'], border='1'), **base)
    g.node('order',       label=_html_box('订单 Order',     ['订单编号、产品明细', '总金额、订单/付款状态', '车辆信息（嵌套文档）'], border='2'), **base)
    g.node('product',     label=_html_box('产品 Product',   ['名称、代码、分类(9 大类)', '价格、成本、库存数量', '规格参数'], border='2'), **base)
    g.node('inventory',   label=_html_box('库存变动 Inventory', ['类型、数量', '前后库存、操作员'], border='1'), **base)

    # ── 分层约束 ──────────────────────────────────────
    # 第1行：User
    with g.subgraph() as s:
        s.attr(rank='same')
        s.node('user')

    # 第2行：Customer（中）+ Task（右侧，用 constraint=false 不强制此行排名）
    with g.subgraph() as s:
        s.attr(rank='same')
        s.node('customer')
        s.node('task')

    # 第3行：Opportunity（左）+ Contract（中）+ Order（右）+ AuditLog（最右）
    with g.subgraph() as s:
        s.attr(rank='same')
        s.node('opportunity')
        s.node('contract')
        s.node('order')
        s.node('auditlog')

    # 第4行：Product
    with g.subgraph() as s:
        s.attr(rank='same')
        s.node('product')

    # 第5行：Inventory
    with g.subgraph() as s:
        s.attr(rank='same')
        s.node('inventory')

    # ── 业务关系边 ────────────────────────────────────
    def e(src, dst, name, t, h, style='solid', pw='1.2', constraint='true'):
        g.edge(src, dst,
               label=f' {name} ', taillabel=f' {t} ', headlabel=f' {h} ',
               fontname=FONT_NAME, fontsize=str(FONT_SIZE_NORMAL - 4),
               color=TEXT_COLOR, penwidth=pw,
               style=style, arrowhead='none', arrowtail='none', dir='none',
               constraint=constraint)

    e('user', 'customer',    '管理',  '*',    '*',    style='dashed')
    e('user', 'task',        '分配',  '1',    '*',    constraint='false')   # 侧边不强制排名
    e('user', 'auditlog',    '',      '1',    '*',    constraint='false')   # 侧边不强制排名（去掉浮动标签）

    e('customer', 'opportunity', '跟进', '1', '*',    pw='1.8')
    e('customer', 'contract',    '签订', '1', '*',    pw='1.8')
    e('customer', 'order',       '下单', '1', '*',    pw='1.8')

    e('opportunity', 'contract', '转化', '0..1', '0..1', style='dashed', constraint='false')
    e('contract',    'order',    '关联', '1',    '*',    style='dashed', constraint='false')

    e('order',   'product',   '包含', '*', '*', pw='1.8')
    e('product', 'inventory', '变动', '1', '*')

    for fmt in ('pdf', 'png'):
        g.format = fmt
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
        fontname=FONT_NAME, fontsize=str(FONT_SIZE_TITLE + 4),
        pad='0.18', nodesep='0.22', ranksep='0.42',
        margin='0.02', ratio='compress'
    )

    cls_attrs = dict(
        shape='box', style='solid',
        fillcolor='white', color='black',
        fontname=FONT_NAME, fontcolor='black',
        fontsize=str(FONT_SIZE_TITLE - 5), penwidth='1.8',
        margin='0.16,0.08'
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
               fontname=FONT_NAME, fontcolor='black',
               fontsize=str(FONT_SIZE_NORMAL),
               color='black', penwidth='1.25',
               arrowhead='none', arrowtail='none', dir='none')

    def _agg(s, t, ts, hs):
        """聚合：空心菱形在整体端"""
        g.edge(s, t,
               taillabel=f' {ts} ', headlabel=f' {hs} ',
               fontname=FONT_NAME, fontcolor='black',
               fontsize=str(FONT_SIZE_NORMAL),
               color='black', penwidth='1.25',
               arrowhead='none', arrowtail='odiamond', dir='back')

    def _comp(s, t, ts, hs):
        """组合：实心菱形在整体端"""
        g.edge(s, t,
               taillabel=f' {ts} ', headlabel=f' {hs} ',
               fontname=FONT_NAME, fontcolor='black',
               fontsize=str(FONT_SIZE_NORMAL),
               color='black', penwidth='1.25',
               arrowhead='none', arrowtail='diamond', dir='back')

    def _dep(s, t, name=''):
        """依赖：虚线 + 开口箭头"""
        g.edge(s, t,
               label=(f' «{name}» ' if name else ''),
               fontname=FONT_NAME, fontcolor='black',
               fontsize=str(FONT_SIZE_NORMAL),
               color='black', penwidth='1.25',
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
    for fmt in ['pdf', 'png']:
        g.format = fmt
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
