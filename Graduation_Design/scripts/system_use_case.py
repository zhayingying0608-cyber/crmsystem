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
        pad='0.35', nodesep='0.55', ranksep='1.0',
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

        # 系统总图只展示高层用例；细化用例由各模块用例图展开。
        c.node('uc_business', label='核心业务管理\n(客户/订单/产品/合同/库存/机会)', **uc_attrs)
        c.node('uc_task', label='任务协同管理', **uc_attrs)
        c.node('uc_analytics', label='数据分析与报表', **uc_attrs)
        c.node('uc_approval', label='审批流程管理', **uc_attrs)
        c.node('uc_auth', label='用户认证与授权', **uc_attrs)
        c.node('uc_audit', label='审计日志管理', **uc_attrs)
        c.node('uc_backup', label='数据导入导出', **uc_attrs)

        with c.subgraph() as r:
            r.attr(rank='same')
            r.node('uc_business'); r.node('uc_task')

        with c.subgraph() as r:
            r.attr(rank='same')
            r.node('uc_analytics'); r.node('uc_approval')

        with c.subgraph() as r:
            r.attr(rank='same')
            r.node('uc_auth'); r.node('uc_audit'); r.node('uc_backup')

    # 关联线：参与者 → 用例（无箭头实线）
    assoc = dict(color=TEXT_COLOR, penwidth='1.0', arrowhead='none')

    for uc in ['uc_business', 'uc_task', 'uc_analytics']:
        g.edge('staff', uc, **assoc)

    for uc in ['uc_auth', 'uc_audit', 'uc_backup']:
        g.edge('admin', uc, **assoc)

    g.edge('applicant', 'uc_approval', **assoc)
    g.edge('approver', 'uc_approval', **assoc)

    output_path = OUTPUT_DIR / 'use_case_diagram.png'
    g.format = 'pdf'
    g.render(get_render_stem(output_path), cleanup=True)
    g.format = 'png'
    g.render(get_render_stem(output_path), cleanup=True)
    print(f"  [OK] use_case_diagram.png")


if __name__ == '__main__':
    ensure_output_dir()
    generate_system_use_case()
