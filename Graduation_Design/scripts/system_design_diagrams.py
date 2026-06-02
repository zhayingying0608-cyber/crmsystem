"""
系统设计图生成脚本 - 功能结构图、架构图、E-R 图、模块概览图

风格：StarUML 黑白手绘风（全部纯黑白）

作者: ziye
日期: 2026-03-11
"""

import graphviz
from config import (
    TEXT_COLOR, FONT_NAME, FONT_SIZE_TITLE, FONT_SIZE_NORMAL, FONT_SIZE_SMALL,
    GRAPHVIZ_DPI, ensure_output_dir, OUTPUT_DIR, get_render_stem
)


# ============================================================
# 系统功能结构图
# ============================================================
def generate_function_structure():
    """系统功能结构图（三层模块卡片结构，全黑白）"""
    g = graphviz.Digraph(format='pdf')
    g.attr(
        rankdir='TB', dpi=GRAPHVIZ_DPI, bgcolor='white', splines='ortho',
        label='系统功能结构图', labelloc='t',
        fontname=FONT_NAME, fontsize=str(FONT_SIZE_TITLE),
        pad='0.18', nodesep='0.30', ranksep='0.45',
    )

    # 根节点
    g.node('root', label='基于数据分析的制造企业\nCRM 客户关系管理系统', shape='box',
           style='solid,bold', color='black',
           fontname=FONT_NAME, fontsize=str(FONT_SIZE_TITLE - 2),
           penwidth='2.0', margin='0.20,0.12')

    # 分组节点样式
    group_attrs = dict(shape='box', style='rounded,bold',
                       color='black', fontname=FONT_NAME,
                       fontsize=str(FONT_SIZE_NORMAL + 2),
                       penwidth='1.8', margin='0.16,0.10')

    # 模块卡片样式（字号放大到 FONT_SIZE_NORMAL）
    mod_attrs = dict(shape='record', style='rounded',
                     color='black', fontname=FONT_NAME,
                     fontsize=str(FONT_SIZE_NORMAL),
                     penwidth='1.3', margin='0.14,0.09')

    edge_attrs = dict(color=TEXT_COLOR, penwidth='1.1', arrowsize='0.7')

    modules = {
        'm1': ('客户管理', ['信息维护', '分类管理', '价值评估', '搜索筛选', '导入导出']),
        'm2': ('订单管理', ['订单创建', '状态流转', '金额计算', '车辆信息', '付款跟踪']),
        'm3': ('产品管理', ['产品信息', '分类管理', '规格参数', '价格成本']),
        'm4': ('库存管理', ['出入库', '库存调整', '变动历史', '库存预警']),
        'm5': ('合同管理', ['合同维护', '状态跟踪', '付款计划', '日期维护']),
        'm6': ('销售机会', ['机会创建', '阶段推进', '负责分配', '转化分析']),
        'm7': ('任务管理', ['任务分配', '优先级', '进度跟踪', '关联对象']),
        'm8': ('数据分析', ['销售趋势', '客户细分', '价格分布', '车型热度', '趋势预测']),
        'm9': ('系统管理', ['用户认证', '角色权限', '审计日志', '组织管理']),
    }
    groups = {
        'g1': ('核心业务模块', ['m1', 'm2', 'm6']),
        'g2': ('业务支撑模块', ['m3', 'm4', 'm5', 'm7']),
        'g3': ('分析与系统模块', ['m8', 'm9']),
    }

    for gid, (gname, mids) in groups.items():
        g.node(gid, label=gname, **group_attrs)
        g.edge('root', gid, **edge_attrs)
        for mid in mids:
            mname, funcs = modules[mid]
            func_lines = '\\l'.join(funcs) + '\\l'
            g.node(mid, label=f'{{{mname}|{func_lines}}}', **mod_attrs)
            g.edge(gid, mid, **edge_attrs)

    with g.subgraph() as r:
        r.attr(rank='same')
        for gid in groups:
            r.node(gid)

    for mids in [groups['g1'][1], groups['g2'][1], groups['g3'][1]]:
        with g.subgraph() as r:
            r.attr(rank='same')
            for mid in mids:
                r.node(mid)

    # 用不可见边控制三组从左到右排列，减少 Graphviz 自动布局抖动。
    g.edge('g1', 'g2', style='invis', weight='8')
    g.edge('g2', 'g3', style='invis', weight='8')
    for left, right in [('m1', 'm2'), ('m2', 'm6'),
                        ('m3', 'm4'), ('m4', 'm5'), ('m5', 'm7'),
                        ('m8', 'm9')]:
        g.edge(left, right, style='invis', weight='5')

    output_path = OUTPUT_DIR / 'function_structure.png'
    g.format = 'pdf'
    g.render(get_render_stem(output_path), cleanup=True)
    g.format = 'png'
    g.render(get_render_stem(output_path), cleanup=True)
    print(f"  [OK] function_structure.png")


# ============================================================
# 系统总体架构图
# ============================================================
def generate_architecture():
    """系统总体架构图（分层架构，全黑白）"""
    g = graphviz.Digraph(format='pdf')
    g.attr(
        rankdir='TB', dpi=GRAPHVIZ_DPI, bgcolor='white', splines='line',
        label='系统总体架构图', labelloc='t',
        fontname=FONT_NAME, fontsize=str(FONT_SIZE_TITLE),
        pad='0.35', nodesep='0.35', ranksep='0.55'
    )

    layer_style = dict(style='solid', fontname=FONT_NAME, fontsize=str(FONT_SIZE_NORMAL),
                       shape='record', penwidth='1.8', color='black')

    g.node('presentation', label='{表示层（浏览器端）|'
           'React 18 + TypeScript 单页应用\\l'
           'Ant Design 5.x 组件库\\l'
           'ECharts 5.4 数据可视化\\l'
           'Axios HTTP 客户端（拦截器自动注入 Token）\\l'
           'React Router 路由管理\\l}',
           **layer_style)

    g.node('protocol', label='HTTP / HTTPS + RESTful JSON API',
           shape='box', style='solid', color='black',
           fontname=FONT_NAME, fontsize=str(FONT_SIZE_NORMAL), penwidth='1.4')

    g.node('business', label='{业务逻辑层（Node.js 服务端 :3001）|'
           'Express.js 4.18 路由分发（19 个 API 模块）\\l'
           'JWT 认证中间件（jsonwebtoken + bcryptjs）\\l'
           '审计日志中间件（自动拦截 res.json）\\l'
           '数据校验 + 错误处理中间件\\l'
           'Promise.all 并行聚合查询\\l}',
           **layer_style)

    g.node('data_access', label='{数据访问层|'
           'Mongoose 7.5 ORM（17 个 Schema 模型）\\l'
           '聚合管道（$match / $group / $bucket / $sort）\\l'
           '唯一索引 + 复合索引\\l}',
           **layer_style)

    g.node('storage', label='{数据存储层|'
           'MongoDB 7.x（:27017）\\l'
           '9 个核心集合 + 7 个辅助集合\\l'
           '嵌套文档 + 数组字段\\l}',
           **layer_style)

    edge_attrs = dict(color=TEXT_COLOR, penwidth='1.4', arrowsize='0.8')
    g.edge('presentation', 'protocol', **edge_attrs)
    g.edge('protocol', 'business', **edge_attrs)
    g.edge('business', 'data_access', **edge_attrs)
    g.edge('data_access', 'storage', **edge_attrs)

    # 公共服务层（横切关注点）
    g.node('common', label='{公共服务|'
           'JWT 认证\\l'
           '操作日志\\l'
           '错误处理\\l'
           '数据校验\\l'
           'CORS 跨域\\l}',
           shape='record', style='solid', color='black',
           fontname=FONT_NAME, fontsize=str(FONT_SIZE_SMALL), penwidth='1.4')

    g.edge('common', 'business', style='dashed', color='black',
           penwidth='1.0', label=' «横切关注点» ',
           fontname=FONT_NAME, fontsize=str(FONT_SIZE_SMALL - 1), fontcolor='black',
           arrowhead='vee', arrowsize='0.7')

    output_path = OUTPUT_DIR / 'architecture_overview.png'
    g.render(get_render_stem(output_path), cleanup=True)
    print(f"  [OK] architecture_overview.png")


# ============================================================
# E-R 图
# ============================================================
def generate_er_diagram():
    """数据库 E-R 图（全黑白，去掉散落的椭圆属性，把属性塞进实体框内更清晰）"""
    g = graphviz.Graph(format='pdf')
    g.attr(
        rankdir='TB', dpi=GRAPHVIZ_DPI, bgcolor='white', splines='line',
        label='系统 E-R 图', labelloc='t',
        fontname=FONT_NAME, fontsize=str(FONT_SIZE_TITLE),
        pad='0.35', nodesep='0.45', ranksep='0.7'
    )

    # 实体使用 record 节点，把核心字段直接列在框里
    entity_core = dict(shape='record', style='solid', color='black',
                       fontname=FONT_NAME, fontsize=str(FONT_SIZE_NORMAL), penwidth='1.8')
    entity_aux = dict(shape='record', style='solid', color='black',
                      fontname=FONT_NAME, fontsize=str(FONT_SIZE_SMALL), penwidth='1.2')

    rel_attrs = dict(shape='diamond', style='solid', color='black',
                     fontname=FONT_NAME, fontsize=str(FONT_SIZE_SMALL), penwidth='1.2',
                     width='1.2', height='0.6')

    edge_attrs = dict(color=TEXT_COLOR, penwidth='1.0',
                      fontname=FONT_NAME, fontsize=str(FONT_SIZE_SMALL))

    # 核心实体
    g.node('Customer', label='{客户 Customer|姓名\\l公司\\l邮箱\\l类型\\l价值等级\\l}',
           **entity_core)
    g.node('Order', label='{订单 Order|订单编号\\l总金额\\l状态\\l车辆信息\\l}',
           **entity_core)
    g.node('Product', label='{产品 Product|名称\\l分类\\l价格\\l库存\\l}',
           **entity_core)

    # 辅助实体
    g.node('User', label='{用户 User|用户名\\l角色\\l部门\\l}', **entity_aux)
    g.node('Contract', label='{合同 Contract|合同编号\\l金额\\l起止日期\\l}', **entity_aux)
    g.node('Opportunity', label='{销售机会 Opportunity|预期金额\\l阶段\\l概率\\l}', **entity_aux)
    g.node('Inventory', label='{库存变动 Inventory|类型\\l数量\\l操作员\\l}', **entity_aux)
    g.node('Task', label='{任务 Task|标题\\l优先级\\l截止日期\\l}', **entity_aux)
    g.node('AuditLog', label='{审计日志 AuditLog|操作类型\\l模块\\l描述\\l}', **entity_aux)

    # 关系节点 + 两端基数
    relations = [
        ('r_co', '下单', 'Customer', '1', 'Order', 'N'),
        ('r_op', '包含', 'Order', 'N', 'Product', 'M'),
        ('r_cc', '签订', 'Customer', '1', 'Contract', 'N'),
        ('r_cs', '跟进', 'Customer', '1', 'Opportunity', 'N'),
        ('r_pi', '变动', 'Product', '1', 'Inventory', 'N'),
        ('r_um', '管理', 'User', 'N', 'Customer', 'M'),
        ('r_ut', '分配', 'User', '1', 'Task', 'N'),
        ('r_ua', '记录', 'User', '1', 'AuditLog', 'N'),
    ]
    for rid, rname, e1, c1, e2, c2 in relations:
        g.node(rid, label=rname, **rel_attrs)
        g.edge(e1, rid, label=f' {c1} ', **edge_attrs)
        g.edge(rid, e2, label=f' {c2} ', **edge_attrs)

    output_path = OUTPUT_DIR / 'er_diagram.png'
    g.render(get_render_stem(output_path), cleanup=True)
    print(f"  [OK] er_diagram.png")


# ============================================================
# 模块概览图
# ============================================================
def generate_module_overview():
    """核心模块结构图（功能模块 + 公共服务，业务模块经公共服务访问数据库）"""
    g = graphviz.Digraph(format='pdf')
    g.attr(
        rankdir='TB', dpi=GRAPHVIZ_DPI, bgcolor='white', splines='ortho',
        label='系统核心模块结构图', labelloc='t',
        fontname=FONT_NAME, fontsize=str(FONT_SIZE_TITLE),
        pad='0.35', nodesep='0.32', ranksep='0.65',
        compound='true'
    )

    # 功能模块层
    with g.subgraph(name='cluster_modules') as c:
        c.attr(label='功能模块层', labelloc='t',
               fontname=FONT_NAME, fontsize=str(FONT_SIZE_TITLE - 2),
               style='dashed', color='black', penwidth='1.2')

        mod_attrs = dict(shape='box', style='rounded',
                         color='black', fontname=FONT_NAME, fontsize=str(FONT_SIZE_NORMAL),
                         penwidth='1.4')

        modules = [
            ('m_customer', '客户管理\n模块'),
            ('m_order', '订单管理\n模块'),
            ('m_product', '产品管理\n模块'),
            ('m_inventory', '库存管理\n模块'),
            ('m_contract', '合同管理\n模块'),
            ('m_opportunity', '销售机会\n管理模块'),
            ('m_task', '任务管理\n模块'),
            ('m_analytics', '数据分析\n模块'),
            ('m_system', '系统管理\n模块'),
        ]
        for mid, mlabel in modules:
            c.node(mid, label=mlabel, **mod_attrs)

        # 排成 3 行 3 列，避免单行过宽
        with c.subgraph() as r:
            r.attr(rank='same')
            r.node('m_customer'); r.node('m_order'); r.node('m_product')
        with c.subgraph() as r:
            r.attr(rank='same')
            r.node('m_inventory'); r.node('m_contract'); r.node('m_opportunity')
        with c.subgraph() as r:
            r.attr(rank='same')
            r.node('m_task'); r.node('m_analytics'); r.node('m_system')

    # 统一路由层
    g.node('api', label='统一 REST API 路由层\n(请求分发 / 参数解析 / 响应封装)',
           shape='box', style='rounded', color='black',
           fontname=FONT_NAME, fontsize=str(FONT_SIZE_NORMAL), penwidth='1.4')

    # 公共服务层
    with g.subgraph(name='cluster_common') as c:
        c.attr(label='公共服务层', labelloc='t',
               fontname=FONT_NAME, fontsize=str(FONT_SIZE_NORMAL + 2),
               style='dashed', color='black', penwidth='1.2')

        svc_attrs = dict(shape='box', style='rounded',
                         color='black', fontname=FONT_NAME, fontsize=str(FONT_SIZE_NORMAL - 3),
                         penwidth='1.2')

        c.node('s_auth', label='JWT认证', **svc_attrs)
        c.node('s_validate', label='数据校验', **svc_attrs)
        c.node('s_error', label='错误处理', **svc_attrs)
        c.node('s_audit', label='操作日志', **svc_attrs)

        with c.subgraph() as r:
            r.attr(rank='same')
            r.node('s_auth'); r.node('s_validate')
            r.node('s_error'); r.node('s_audit')

    # 数据库
    g.node('db', label='MongoDB 数据库\n(9 核心集合 + 7 辅助集合)',
           shape='cylinder', style='solid', color='black',
           fontname=FONT_NAME, fontsize=str(FONT_SIZE_TITLE - 4), penwidth='1.4')

    edge_attrs = dict(color=TEXT_COLOR, penwidth='1.1', arrowsize='0.7')

    # 业务模块 → 统一路由层。多条线汇聚到一个节点，避免模块直接连到多个公共服务造成交叉。
    for mid in ['m_customer', 'm_order', 'm_product', 'm_inventory',
                'm_contract', 'm_opportunity', 'm_task', 'm_analytics',
                'm_system']:
        g.edge(mid, 'api', color='black', penwidth='0.8', arrowsize='0.5')

    # API 层依次经过公共服务并访问数据库
    g.edge('api', 's_auth', style='dashed', color='black', penwidth='0.9',
           arrowsize='0.6')
    g.edge('api', 's_validate', style='dashed', color='black', penwidth='0.9',
           arrowsize='0.6')
    g.edge('api', 's_error', style='dashed', color='black', penwidth='0.9',
           arrowsize='0.6')
    g.edge('api', 's_audit', style='dashed', color='black', penwidth='0.9',
           arrowsize='0.6')

    g.edge('api', 'db', **edge_attrs)
    g.edge('s_audit', 'db', **edge_attrs)

    output_path = OUTPUT_DIR / 'impl_module_overview.png'
    g.format = 'pdf'
    g.render(get_render_stem(output_path), cleanup=True)
    g.format = 'png'
    g.render(get_render_stem(output_path), cleanup=True)
    print(f"  [OK] impl_module_overview.png")


def generate_all():
    print("\n[系统设计图] 开始生成...")
    ensure_output_dir()
    success = 0
    for fn in [generate_function_structure, generate_architecture,
               generate_er_diagram, generate_module_overview]:
        try:
            fn()
            success += 1
        except Exception as ex:
            print(f"  [FAIL] {fn.__name__}: {ex}")
    print(f"[系统设计图] 完成: {success}/4")
    return success


if __name__ == '__main__':
    generate_all()
