"""
系统用例图生成脚本 - 使用 Graphviz 生成系统总体用例图

风格：StarUML 黑白手绘风
统一：所有 include/extend 用 «xxx»（与模块用例图一致）

作者: ziye
日期: 2026-03-11
"""

import graphviz
from config import (
    TEXT_COLOR, BORDER_COLOR, FONT_NAME, FONT_SIZE_TITLE, FONT_SIZE_NORMAL, FONT_SIZE_SMALL,
    GRAPHVIZ_DPI, ensure_output_dir, OUTPUT_DIR, get_render_stem
)


def generate_system_use_case():
    """生成系统总体用例图（用于 3.2.2 用例图设计）"""

    g = graphviz.Digraph(format='pdf')
    g.attr(
        rankdir='LR', dpi=GRAPHVIZ_DPI, bgcolor='white', splines='polyline',
        label='CRM 系统用例图', labelloc='t',
        fontname=FONT_NAME, fontsize=str(FONT_SIZE_TITLE + 2),
        pad='0.35', nodesep='0.35', ranksep='1.1',
        compound='true'
    )

    # 参与者样式（StarUML 黑白矩形 actor）
    actor_attrs = dict(
        shape='box', style='solid',
        fillcolor='white', fontname=FONT_NAME, fontsize=str(FONT_SIZE_TITLE - 4),
        color='black', penwidth='1.4'
    )
    g.node('admin', label='管理员', **actor_attrs)
    g.node('staff', label='业务人员', **actor_attrs)
    g.node('applicant', label='申请人', **actor_attrs)
    g.node('approver', label='审批人', **actor_attrs)

    # 系统边界（虚线方框）
    with g.subgraph(name='cluster_system') as c:
        c.attr(
            label='CRM 客户关系管理系统', labelloc='t',
            fontname=FONT_NAME, fontsize=str(FONT_SIZE_TITLE - 2),
            style='dashed', color='black', penwidth='1.0',
            bgcolor='white'
        )

        uc_attrs = dict(
            shape='ellipse', style='solid',
            fillcolor='white', fontname=FONT_NAME, fontsize=str(FONT_SIZE_TITLE - 6),
            color='black', penwidth='1.4'
        )

        # 核心业务用例
        c.node('uc_customer', label='客户管理', **uc_attrs)
        c.node('uc_order', label='订单管理', **uc_attrs)
        c.node('uc_product', label='产品管理', **uc_attrs)
        c.node('uc_inventory', label='库存管理', **uc_attrs)
        c.node('uc_contract', label='合同管理', **uc_attrs)
        c.node('uc_opportunity', label='销售机会管理', **uc_attrs)
        c.node('uc_task', label='任务管理', **uc_attrs)
        c.node('uc_approval', label='审批管理', **uc_attrs)

        # 分析用例
        c.node('uc_analytics', label='数据分析与报表', **uc_attrs)

        # 系统管理用例
        c.node('uc_auth', label='用户认证与授权', **uc_attrs)
        c.node('uc_audit', label='审计日志管理', **uc_attrs)
        c.node('uc_backup', label='数据备份与恢复', **uc_attrs)

        def _inc(src, dst):
            c.edge(src, dst, label=' «include» ', style='dashed',
                   color=BORDER_COLOR, fontname=FONT_NAME, fontsize=str(FONT_SIZE_NORMAL - 3),
                   fontcolor=BORDER_COLOR, arrowhead='vee', arrowsize='0.8')

        # include：基用例必然调用的子用例
        _inc('uc_order', 'uc_customer')
        _inc('uc_order', 'uc_product')
        _inc('uc_contract', 'uc_customer')
        _inc('uc_opportunity', 'uc_customer')
        _inc('uc_inventory', 'uc_product')
        _inc('uc_analytics', 'uc_order')

    # 关联线：参与者 → 用例（无箭头实线）
    assoc = dict(color=TEXT_COLOR, penwidth='1.0', arrowhead='none')

    for uc in ['uc_customer', 'uc_order', 'uc_product', 'uc_inventory',
               'uc_contract', 'uc_opportunity', 'uc_task', 'uc_analytics']:
        g.edge('staff', uc, **assoc)

    for uc in ['uc_customer', 'uc_order', 'uc_analytics',
               'uc_auth', 'uc_audit', 'uc_backup']:
        g.edge('admin', uc, **assoc)

    g.edge('applicant', 'uc_approval', **assoc)
    g.edge('approver', 'uc_approval', **assoc)

    output_path = OUTPUT_DIR / 'use_case_diagram.png'
    g.render(get_render_stem(output_path), cleanup=True)
    print(f"  [OK] use_case_diagram.png")


if __name__ == '__main__':
    ensure_output_dir()
    generate_system_use_case()
