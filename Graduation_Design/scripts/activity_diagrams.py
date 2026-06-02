"""
活动图生成脚本 - 使用 Graphviz 自动布局生成 9 个模块的活动图

风格：StarUML 黑白手绘风
要点：
  1. 起始节点：黑色实心圆
  2. 终止节点：黑色双圈（牛眼）
  3. 动作：圆角矩形
  4. 判断/合并：菱形（decision 带文字，merge 不带）
  5. 并行：黑色横条 fork/join bar
  6. 失败分支必须有落点（不能飞到画布外）
  7. 全部黑白线条；自动布局，不再手摆坐标

作者: ziye
日期: 2026-03-10
"""

import graphviz
from config import (
    TEXT_COLOR, FONT_NAME, FONT_SIZE_TITLE, FONT_SIZE_NORMAL, FONT_SIZE_SMALL,
    GRAPHVIZ_DPI, get_output_path, get_render_stem, ensure_output_dir
)


# ============================================================
# 节点辅助函数
# ============================================================
def _new_graph(title):
    g = graphviz.Digraph(format='pdf')
    g.attr(rankdir='TB', dpi=GRAPHVIZ_DPI, bgcolor='white', splines='line',
           label=title, labelloc='t', fontname=FONT_NAME,
           fontsize=str(FONT_SIZE_TITLE), pad='0.35',
           nodesep='0.35', ranksep='0.42')
    g.attr('edge', color=TEXT_COLOR, fontname=FONT_NAME,
           fontsize=str(FONT_SIZE_NORMAL - 3), penwidth='1.1', arrowsize='0.85')
    return g


def n_start(g, nid):
    g.node(nid, label='', shape='circle', style='filled',
           fillcolor='black', color='black',
           width='0.30', height='0.30', fixedsize='true')


def n_end(g, nid):
    g.node(nid, label='', shape='doublecircle', style='filled',
           fillcolor='black', color='black',
           width='0.32', height='0.32', fixedsize='true')


def n_action(g, nid, label):
    g.node(nid, label=label, shape='box', style='rounded',
           color='black', fontname=FONT_NAME,
           fontsize=str(FONT_SIZE_TITLE - 6),
           penwidth='1.3', margin='0.16,0.10')


def n_decision(g, nid, label=''):
    g.node(nid, label=label, shape='diamond', style='solid',
           color='black', fontname=FONT_NAME, fontsize=str(FONT_SIZE_NORMAL - 3),
           penwidth='1.2', width='1.2', height='0.7', fixedsize='false')


def n_merge(g, nid):
    g.node(nid, label='', shape='diamond', style='solid',
           color='black', fontname=FONT_NAME, fontsize=str(FONT_SIZE_NORMAL - 3),
           penwidth='1.2', width='0.5', height='0.35', fixedsize='true')


def n_bar(g, nid):
    """fork / join 同步条（黑色粗横线）"""
    g.node(nid, label='', shape='box', style='filled',
           fillcolor='black', color='black',
           width='2.4', height='0.06', fixedsize='true')


def e(g, src, dst, label=''):
    if label:
        g.edge(src, dst, label=f'  {label}  ')
    else:
        g.edge(src, dst)


# ============================================================
# 各模块活动图
# ============================================================
def generate_customer_activity():
    """客户管理活动图"""
    g = _new_graph('客户管理活动图')

    # ── 节点 ──────────────────────────────────────────
    n_start(g, 'start')
    n_action(g, 'enter', '进入客户管理页面')
    n_decision(g, 'op', '操作类型?')

    # 新增分支
    n_action(g, 'fill',      '填写客户信息')
    n_decision(g, 'valid',   '校验通过?')
    n_action(g, 'showError', '提示校验错误\n重新填写')
    n_action(g, 'submit',    '提交后端保存')
    n_action(g, 'evalAdd',   '记录客户基础分类')

    # 编辑分支
    n_action(g, 'modify',       '修改客户信息')
    n_action(g, 'updateSubmit', '提交更新')
    n_action(g, 'evalEdit',     '更新客户分类信息')

    # 删除分支
    n_action(g, 'confirm',  '弹出确认对话框')
    n_decision(g, 'related','存在关联订单?')
    n_action(g, 'reject',   '拒绝删除\n（提示有关联）')
    n_action(g, 'doDelete', '执行删除')

    # 汇聚后
    n_merge(g, 'm1')
    n_action(g, 'refresh', '刷新客户列表')
    n_action(g, 'audit',   '写入审计日志')
    n_end(g, 'end')

    # ── 同行约束：三条分支平行展开 ─────────────────────
    with g.subgraph() as s:
        s.attr(rank='same')
        s.node('fill'); s.node('modify'); s.node('confirm')

    # ── 边 ────────────────────────────────────────────
    e(g, 'start', 'enter')
    e(g, 'enter', 'op')
    e(g, 'op', 'fill',    '新增')
    e(g, 'op', 'modify',  '编辑')
    e(g, 'op', 'confirm', '删除')

    # 新增流程
    e(g, 'fill',      'valid')
    e(g, 'valid',     'submit',    '通过')
    e(g, 'valid',     'showError', '失败')
    # 校验失败：回到填写（constraint=false 避免引入额外空行）
    g.edge('showError', 'fill', label='  重新填写  ',
           constraint='false',
           style='dashed',
           color=TEXT_COLOR,
           fontname=FONT_NAME,
           fontsize=str(FONT_SIZE_NORMAL - 3),
           penwidth='1.1', arrowsize='0.85')
    e(g, 'submit', 'evalAdd')

    # 编辑流程
    e(g, 'modify',       'updateSubmit')
    e(g, 'updateSubmit', 'evalEdit')

    # 删除流程
    e(g, 'confirm', 'related')
    e(g, 'related', 'reject',   '是')
    e(g, 'related', 'doDelete', '否')

    # 汇聚
    e(g, 'evalAdd',   'm1')
    e(g, 'evalEdit',  'm1')
    e(g, 'doDelete',  'm1')
    e(g, 'reject',    'm1')

    e(g, 'm1',     'refresh')
    e(g, 'refresh', 'audit')
    e(g, 'audit',   'end')

    output = get_output_path('customer', 'activity')
    for fmt in ('pdf', 'png'):
        g.format = fmt
        g.render(get_render_stem(output), cleanup=True)
    print(f"  [OK] {output.name}")


def generate_order_activity():
    """订单管理活动图"""
    g = _new_graph('订单管理活动图')

    n_start(g, 'start')
    n_action(g, 'pickCust', '选择客户')
    n_action(g, 'addItems', '添加产品明细')
    n_action(g, 'calc', '自动计算总金额')
    n_action(g, 'fillVeh', '填写车辆信息')
    n_decision(g, 'valid', '校验通过?')
    n_action(g, 'fix', '提示错误并修正')
    n_action(g, 'save', '保存订单（待确认）')
    n_action(g, 'updateStat', '更新客户统计信息')
    n_action(g, 'reEval', '支撑客户价值分析')
    n_action(g, 'audit', '写入审计日志')
    n_end(g, 'end')

    e(g, 'start', 'pickCust')
    e(g, 'pickCust', 'addItems')
    e(g, 'addItems', 'calc')
    e(g, 'calc', 'fillVeh')
    e(g, 'fillVeh', 'valid')
    e(g, 'valid', 'save', '通过')
    e(g, 'valid', 'fix', '失败')
    e(g, 'fix', 'fillVeh', '重新填写')
    e(g, 'save', 'updateStat')
    e(g, 'updateStat', 'reEval')
    e(g, 'reEval', 'audit')
    e(g, 'audit', 'end')

    output = get_output_path('order', 'activity')
    g.render(get_render_stem(output), cleanup=True)
    print(f"  [OK] {output.name}")


def generate_product_activity():
    """产品管理活动图"""
    g = _new_graph('产品管理活动图')

    n_start(g, 'start')
    n_action(g, 'enter', '进入产品管理页面')
    n_decision(g, 'op', '操作类型?')

    n_action(g, 'fill', '填写产品信息')
    n_action(g, 'spec', '设置规格参数')
    n_action(g, 'price', '设置价格成本')
    n_decision(g, 'unique', '编码唯一?')
    n_action(g, 'dupErr', '提示编码重复')
    n_action(g, 'saveAdd', '保存产品')

    n_action(g, 'modify', '修改产品信息')
    n_action(g, 'updateSpec', '更新规格 / 价格')
    n_action(g, 'saveEdit', '保存更新')

    n_merge(g, 'm1')
    n_action(g, 'refresh', '刷新产品列表')
    n_action(g, 'audit', '写入审计日志')
    n_end(g, 'end')

    e(g, 'start', 'enter')
    e(g, 'enter', 'op')
    e(g, 'op', 'fill', '新增')
    e(g, 'op', 'modify', '编辑')

    e(g, 'fill', 'spec')
    e(g, 'spec', 'price')
    e(g, 'price', 'unique')
    e(g, 'unique', 'saveAdd', '是')
    e(g, 'unique', 'dupErr', '否')
    e(g, 'dupErr', 'fill', '重新填写')

    e(g, 'modify', 'updateSpec')
    e(g, 'updateSpec', 'saveEdit')

    e(g, 'saveAdd', 'm1')
    e(g, 'saveEdit', 'm1')
    e(g, 'm1', 'refresh')
    e(g, 'refresh', 'audit')
    e(g, 'audit', 'end')

    output = get_output_path('product', 'activity')
    g.render(get_render_stem(output), cleanup=True)
    print(f"  [OK] {output.name}")


def generate_inventory_activity():
    """库存管理活动图"""
    g = _new_graph('库存管理活动图')

    n_start(g, 'start')
    n_action(g, 'enter', '进入库存管理页面')
    n_decision(g, 'op', '操作类型?')

    n_action(g, 'pickIn', '选择产品')
    n_action(g, 'qtyIn', '输入入库数量')
    n_action(g, 'reasonIn', '记录入库原因')
    n_action(g, 'updIn', '更新产品库存（+）')

    n_action(g, 'pickOut', '选择产品')
    n_action(g, 'qtyOut', '输入出库数量')
    n_decision(g, 'enough', '库存足够?')
    n_action(g, 'shortErr', '提示库存不足')
    n_action(g, 'updOut', '更新产品库存（-）')

    n_merge(g, 'm1')
    n_action(g, 'rec', '生成库存变动记录')
    n_action(g, 'alert', '检查库存预警')
    n_action(g, 'audit', '写入审计日志')
    n_end(g, 'end')

    e(g, 'start', 'enter')
    e(g, 'enter', 'op')
    e(g, 'op', 'pickIn', '入库')
    e(g, 'op', 'pickOut', '出库')

    e(g, 'pickIn', 'qtyIn')
    e(g, 'qtyIn', 'reasonIn')
    e(g, 'reasonIn', 'updIn')

    e(g, 'pickOut', 'qtyOut')
    e(g, 'qtyOut', 'enough')
    e(g, 'enough', 'updOut', '是')
    e(g, 'enough', 'shortErr', '否')
    e(g, 'shortErr', 'qtyOut', '修正')

    e(g, 'updIn', 'm1')
    e(g, 'updOut', 'm1')
    e(g, 'm1', 'rec')
    e(g, 'rec', 'alert')
    e(g, 'alert', 'audit')
    e(g, 'audit', 'end')

    output = get_output_path('inventory', 'activity')
    g.render(get_render_stem(output), cleanup=True)
    print(f"  [OK] {output.name}")


def generate_contract_activity():
    """合同管理活动图"""
    g = _new_graph('合同管理活动图')

    n_start(g, 'start')
    n_action(g, 'draft', '创建合同草稿')
    n_action(g, 'linkCust', '关联客户信息')
    n_action(g, 'terms', '设置合同条款')
    n_action(g, 'plan', '制定付款计划')
    n_decision(g, 'review', '审核结果?')
    n_action(g, 'reject', '驳回\n回到草稿')
    n_action(g, 'sign', '签署合同')
    n_action(g, 'effective', '合同生效（执行中）')
    n_decision(g, 'expire', '到期处理?')
    n_action(g, 'renew', '续签新合同')
    n_action(g, 'finish', '合同完成')

    n_merge(g, 'm1')
    n_end(g, 'end')

    e(g, 'start', 'draft')
    e(g, 'draft', 'linkCust')
    e(g, 'linkCust', 'terms')
    e(g, 'terms', 'plan')
    e(g, 'plan', 'review')
    e(g, 'review', 'sign', '通过')
    e(g, 'review', 'reject', '驳回')
    e(g, 'reject', 'draft', '重新修订')
    e(g, 'sign', 'effective')
    e(g, 'effective', 'expire')
    e(g, 'expire', 'finish', '到期')
    e(g, 'expire', 'renew', '续签')
    e(g, 'finish', 'm1')
    e(g, 'renew', 'm1')
    e(g, 'm1', 'end')

    output = get_output_path('contract', 'activity')
    g.render(get_render_stem(output), cleanup=True)
    print(f"  [OK] {output.name}")


def generate_opportunity_activity():
    """销售机会活动图"""
    g = _new_graph('销售机会活动图')

    n_start(g, 'start')
    n_action(g, 'create', '创建销售机会')
    n_action(g, 'contact', '初步接触')
    n_action(g, 'analyze', '需求分析')
    n_action(g, 'quote', '方案报价')
    n_action(g, 'negotiate', '商务谈判')
    n_decision(g, 'result', '谈判结果?')

    n_action(g, 'wonSign', '合同签署')
    n_action(g, 'markWon', '标记已成交')
    n_action(g, 'reasonWon', '记录赢单原因')

    n_action(g, 'markLost', '标记已丢失')
    n_action(g, 'reasonLost', '记录丢单原因')

    n_merge(g, 'm1')
    n_action(g, 'funnel', '更新销售漏斗统计')
    n_end(g, 'end')

    e(g, 'start', 'create')
    e(g, 'create', 'contact')
    e(g, 'contact', 'analyze')
    e(g, 'analyze', 'quote')
    e(g, 'quote', 'negotiate')
    e(g, 'negotiate', 'result')

    e(g, 'result', 'wonSign', '成交')
    e(g, 'wonSign', 'markWon')
    e(g, 'markWon', 'reasonWon')

    e(g, 'result', 'markLost', '丢失')
    e(g, 'markLost', 'reasonLost')

    e(g, 'reasonWon', 'm1')
    e(g, 'reasonLost', 'm1')
    e(g, 'm1', 'funnel')
    e(g, 'funnel', 'end')

    output = get_output_path('opportunity', 'activity')
    g.render(get_render_stem(output), cleanup=True)
    print(f"  [OK] {output.name}")


def generate_approval_activity():
    """审批管理活动图"""
    g = _new_graph('审批管理活动图')

    n_start(g, 'start')
    n_action(g, 'fill', '填写审批申请')
    n_action(g, 'pickType', '选择审批类型')
    n_action(g, 'attach', '上传附件（可选）')
    n_action(g, 'submit', '提交审批')
    n_action(g, 'cc', '发送抄送通知')
    n_action(g, 'todo', '审批人收到待办')
    n_decision(g, 'judge', '审批结果?')

    n_decision(g, 'hasNext', '还有节点?')
    n_action(g, 'next', '推进到下一节点')
    n_action(g, 'doneOk', '审批完成（已通过）')

    n_action(g, 'rejectAct', '审批驳回')
    n_action(g, 'notify', '通知申请人')

    n_merge(g, 'm1')
    n_action(g, 'history', '记录审批历史')
    n_end(g, 'end')

    e(g, 'start', 'fill')
    e(g, 'fill', 'pickType')
    e(g, 'pickType', 'attach')
    e(g, 'attach', 'submit')
    e(g, 'submit', 'cc')
    e(g, 'cc', 'todo')
    e(g, 'todo', 'judge')

    e(g, 'judge', 'hasNext', '通过')
    e(g, 'hasNext', 'next', '是')
    e(g, 'hasNext', 'doneOk', '否')
    e(g, 'next', 'todo', '下一审批人')

    e(g, 'judge', 'rejectAct', '驳回')
    e(g, 'rejectAct', 'notify')

    e(g, 'doneOk', 'm1')
    e(g, 'notify', 'm1')
    e(g, 'm1', 'history')
    e(g, 'history', 'end')

    output = get_output_path('approval', 'activity')
    g.render(get_render_stem(output), cleanup=True)
    print(f"  [OK] {output.name}")


def generate_task_activity():
    """任务管理活动图"""
    g = _new_graph('任务管理活动图')

    n_start(g, 'start')
    n_action(g, 'create', '创建任务')
    n_action(g, 'priority', '设置优先级 / 截止日期')
    n_action(g, 'assign', '分配负责人')
    n_action(g, 'relate', '关联业务对象（可选）')
    n_action(g, 'pending', '任务状态：待处理')
    n_action(g, 'start_exec', '负责人开始执行')
    n_action(g, 'doing', '任务状态：进行中')
    n_decision(g, 'done', '是否完成?')
    n_action(g, 'doComplete', '标记完成')
    n_action(g, 'doCancel', '标记取消')

    n_merge(g, 'm1')
    n_action(g, 'audit', '写入审计日志')
    n_end(g, 'end')

    e(g, 'start', 'create')
    e(g, 'create', 'priority')
    e(g, 'priority', 'assign')
    e(g, 'assign', 'relate')
    e(g, 'relate', 'pending')
    e(g, 'pending', 'start_exec')
    e(g, 'start_exec', 'doing')
    e(g, 'doing', 'done')
    e(g, 'done', 'doComplete', '是')
    e(g, 'done', 'doCancel', '取消')
    e(g, 'doComplete', 'm1')
    e(g, 'doCancel', 'm1')
    e(g, 'm1', 'audit')
    e(g, 'audit', 'end')

    output = get_output_path('task', 'activity')
    g.render(get_render_stem(output), cleanup=True)
    print(f"  [OK] {output.name}")


def generate_analytics_activity():
    """数据分析活动图（含 fork / join 同步条）"""
    g = _new_graph('数据分析活动图')

    n_start(g, 'start')
    n_action(g, 'enter', '进入数据分析页面')
    n_action(g, 'pickDim', '选择分析维度')
    n_action(g, 'sendReq', '前端发送分析请求')
    n_action(g, 'jwt', '后端 JWT 身份验证')

    n_bar(g, 'fork')
    n_action(g, 'p1', '销售趋势聚合')
    n_action(g, 'p2', '客户价值聚合')
    n_action(g, 'p3', '车辆数据聚合')
    n_bar(g, 'join')

    n_action(g, 'merge', '合并聚合结果')
    n_action(g, 'resp', '返回 JSON 数据')
    n_action(g, 'render', 'ECharts 渲染图表')
    n_decision(g, 'export', '是否导出?')
    n_action(g, 'gen', '生成报表文件')

    n_merge(g, 'm1')
    n_end(g, 'end')

    e(g, 'start', 'enter')
    e(g, 'enter', 'pickDim')
    e(g, 'pickDim', 'sendReq')
    e(g, 'sendReq', 'jwt')
    e(g, 'jwt', 'fork')

    # 并行三路
    e(g, 'fork', 'p1')
    e(g, 'fork', 'p2')
    e(g, 'fork', 'p3')
    e(g, 'p1', 'join')
    e(g, 'p2', 'join')
    e(g, 'p3', 'join')

    e(g, 'join', 'merge')
    e(g, 'merge', 'resp')
    e(g, 'resp', 'render')
    e(g, 'render', 'export')
    e(g, 'export', 'gen', '是')
    e(g, 'export', 'm1', '否')
    e(g, 'gen', 'm1')
    e(g, 'm1', 'end')

    # 同一行排列并行节点
    with g.subgraph() as s:
        s.attr(rank='same')
        s.node('p1')
        s.node('p2')
        s.node('p3')

    output = get_output_path('analytics', 'activity')
    g.render(get_render_stem(output), cleanup=True)
    print(f"  [OK] {output.name}")


def generate_overview_activity():
    """系统核心业务活动图（CRM 主业务链：线索→机会→合同→订单→回款→售后）。

    输出文件名 activity_diagram.png，对应 chapter3 第 192 行引用。
    """
    g = _new_graph('系统核心业务活动图')

    n_start(g, 'start')
    n_action(g, 'lead', '录入潜在客户线索')
    n_action(g, 'qualify', '评估线索价值')
    n_decision(g, 'isOpp', '转为销售机会?')
    n_action(g, 'archive', '归档为普通客户')

    n_action(g, 'opp', '创建销售机会')
    n_action(g, 'quote', '方案报价')
    n_action(g, 'negotiate', '商务谈判')
    n_decision(g, 'won', '谈判结果?')
    n_action(g, 'lost', '记录丢单原因')

    n_action(g, 'contract', '签署合同')
    n_action(g, 'order', '生成订单')
    n_action(g, 'stock', '出库与发货')
    n_action(g, 'invoice', '开具发票')
    n_action(g, 'pay', '收款入账')
    n_action(g, 'after', '售后跟进与回访')

    n_merge(g, 'm1')
    n_action(g, 'audit', '写入业务审计日志')
    n_end(g, 'end')

    e(g, 'start', 'lead')
    e(g, 'lead', 'qualify')
    e(g, 'qualify', 'isOpp')
    e(g, 'isOpp', 'opp', '是')
    e(g, 'isOpp', 'archive', '否')

    e(g, 'opp', 'quote')
    e(g, 'quote', 'negotiate')
    e(g, 'negotiate', 'won')
    e(g, 'won', 'contract', '成交')
    e(g, 'won', 'lost', '丢失')

    e(g, 'contract', 'order')
    e(g, 'order', 'stock')
    e(g, 'stock', 'invoice')
    e(g, 'invoice', 'pay')
    e(g, 'pay', 'after')

    e(g, 'after', 'm1')
    e(g, 'lost', 'm1')
    e(g, 'archive', 'm1')

    e(g, 'm1', 'audit')
    e(g, 'audit', 'end')

    from config import OUTPUT_DIR
    output = OUTPUT_DIR / 'activity_diagram.png'
    g.render(get_render_stem(output), cleanup=True)
    print(f"  [OK] {output.name}")


def generate_all():
    """生成所有活动图"""
    print("\n[活动图] 开始生成...")
    ensure_output_dir()

    generators = [
        generate_customer_activity,
        generate_order_activity,
        generate_product_activity,
        generate_inventory_activity,
        generate_contract_activity,
        generate_opportunity_activity,
        generate_approval_activity,
        generate_task_activity,
        generate_analytics_activity,
        generate_overview_activity,
    ]

    success = 0
    for gen in generators:
        try:
            gen()
            success += 1
        except Exception as e:
            print(f"  [FAIL] {gen.__name__}: {e}")

    print(f"[活动图] 完成: {success}/{len(generators)}")
    return success


if __name__ == '__main__':
    generate_all()
