"""
顺序图生成脚本 - 使用 matplotlib 生成 9 个模块的顺序图

风格：StarUML 黑白手绘风
要点：
  1. 加入 activation bar（执行规约条）：根据 solid/dashed 自动推断激活区间
  2. self message 画为右侧折回箭头（不再是一个点）
  3. 返回消息：虚线 + 开口箭头
  4. 全部黑白线条

作者: ziye
日期: 2026-03-10
"""

import os
from pathlib import Path

os.environ.setdefault('MPLCONFIGDIR', str(Path(__file__).parent / '.mpl_cache'))

import matplotlib
matplotlib.use('Agg')   # 非交互后端，避免在无显示环境下挂起
import matplotlib.pyplot as plt
import matplotlib.patches as patches
from config import (
    TEXT_COLOR, DPI, FONT_SIZE_TITLE, FONT_SIZE_NORMAL, FONT_SIZE_SMALL,
    get_output_path, ensure_output_dir, setup_matplotlib
)


# ============================================================
# 自动推断 activation 区间
# ============================================================
def _compute_activations(n_participants, messages):
    """
    根据消息流自动推断每个参与者的 activation 区间。

    规则：
      - solid 请求：被调方 to_i 入栈一个新 activation（start=msg_idx）
      - dashed 响应：在 from_i 上找到最近未关闭的 activation 并关闭（end=msg_idx）
      - self message (from==to)：仍然给 to 入栈一个 activation
      - 末尾未关闭的强制关闭到最后一条消息

    Returns:
        list of (par_idx, start_msg_idx, end_msg_idx)
    """
    open_stacks = [[] for _ in range(n_participants)]   # par -> [start_idx,...]
    intervals = []
    for idx, (from_i, to_i, _label, style) in enumerate(messages):
        if style == 'solid':
            open_stacks[to_i].append(idx)
        else:  # dashed -> 表示返回，关闭 from_i 最近一个
            if open_stacks[from_i]:
                start = open_stacks[from_i].pop()
                intervals.append((from_i, start, idx))
            # 无对应栈时忽略（说明该响应无配对，宽松处理）

    # 关闭遗留 activation 到最后
    last_idx = len(messages) - 1
    for par_idx, stack in enumerate(open_stacks):
        for start in stack:
            intervals.append((par_idx, start, last_idx))

    return intervals


# ============================================================
# 主绘制函数
# ============================================================
def draw_sequence_diagram(title, participants, messages, output_path, show_legend=False):
    """
    绘制通用顺序图

    Args:
        title: 图表标题
        participants: 参与者列表 [(id, name), ...]
        messages: 消息列表 [(from_idx, to_idx, label, style), ...]
                  style: 'solid' 请求, 'dashed' 响应
        output_path: 输出路径
    """
    setup_matplotlib()

    n_participants = len(participants)
    n_messages = len(messages)

    fig_width = max(12, n_participants * 2.7)
    fig_height = max(7.8, n_messages * 0.82 + 3.4)
    fig, ax = plt.subplots(1, 1, figsize=(fig_width, fig_height))

    # 留出左右 padding
    ax.set_xlim(-0.8, n_participants - 0.2)
    ax.set_ylim(-n_messages - 1.8, 1.8)
    ax.axis('off')
    ax.set_title(title, fontsize=FONT_SIZE_TITLE + 2, fontweight='bold', pad=18, color=TEXT_COLOR)

    x_positions = list(range(n_participants))

    # ----------- 1) 参与者头部框 + 生命线 -----------
    box_width = 1.7
    box_height = 0.7
    for i, (_pid, pname) in enumerate(participants):
        x = x_positions[i]
        rect = patches.Rectangle(
            (x - box_width / 2, 0.45), box_width, box_height,
            facecolor='white', edgecolor='black', linewidth=1.4
        )
        ax.add_patch(rect)
        ax.text(x, 0.45 + box_height / 2, pname, ha='center', va='center',
                fontsize=FONT_SIZE_TITLE - 6, fontweight='bold', color='black')

        # 生命线（黑色虚线）
        ax.plot([x, x], [0.45, -n_messages - 1.0],
                color='black', linestyle=(0, (4, 4)), linewidth=0.8, zorder=0)

    # ----------- 2) Activation bar（执行规约条）-----------
    bar_width = 0.16
    activations = _compute_activations(n_participants, messages)
    for par_idx, start_idx, end_idx in activations:
        x = x_positions[par_idx]
        y_top = -start_idx - 0.55
        y_bot = -end_idx - 1.05
        rect = patches.Rectangle(
            (x - bar_width / 2, y_bot), bar_width, y_top - y_bot,
            facecolor='white', edgecolor='black', linewidth=1.0, zorder=2
        )
        ax.add_patch(rect)

    # ----------- 3) 消息箭头 -----------
    for idx, (from_i, to_i, label, style) in enumerate(messages):
        y = -idx - 0.85
        x_from = x_positions[from_i]
        x_to = x_positions[to_i]

        # 起止点贴到 activation bar 边缘
        if from_i != to_i:
            if x_to > x_from:
                xs = x_from + bar_width / 2
                xe = x_to - bar_width / 2
            else:
                xs = x_from - bar_width / 2
                xe = x_to + bar_width / 2
        else:
            xs = xe = x_from + bar_width / 2

        if style == 'solid':
            ls = '-'
            arrow = '-|>'      # 实心三角（同步消息）
        else:
            ls = (0, (5, 3))   # 虚线
            arrow = '->'       # 开口箭头（返回消息）

        if from_i == to_i:
            # ----- self message：右侧画一个矩形折回 -----
            loop_w = 0.55
            loop_h = 0.35
            x0 = x_from + bar_width / 2
            ax.annotate('',
                        xy=(x0, y - loop_h), xytext=(x0, y),
                        arrowprops=dict(arrowstyle='-', color='black',
                                        lw=1.0, linestyle='-'))
            ax.annotate('',
                        xy=(x0 + loop_w, y), xytext=(x0, y),
                        arrowprops=dict(arrowstyle='-', color='black',
                                        lw=1.0, linestyle='-'))
            ax.annotate('',
                        xy=(x0 + loop_w, y - loop_h), xytext=(x0 + loop_w, y),
                        arrowprops=dict(arrowstyle='-', color='black',
                                        lw=1.0, linestyle='-'))
            ax.annotate('',
                        xy=(x0 + bar_width / 2, y - loop_h),
                        xytext=(x0 + loop_w, y - loop_h),
                        arrowprops=dict(arrowstyle=arrow, color='black',
                                        lw=1.0, linestyle=ls))
            # 标签放右侧
            ax.text(x0 + loop_w + 0.1, y - loop_h / 2, label,
                    ha='left', va='center', fontsize=FONT_SIZE_NORMAL - 2, color='black',
                    bbox=dict(boxstyle='round,pad=0.18', facecolor='white',
                              edgecolor='black', linewidth=0.6))
        else:
            ax.annotate('', xy=(xe, y), xytext=(xs, y),
                        arrowprops=dict(arrowstyle=arrow, color='black',
                                        lw=1.1, linestyle=ls,
                                        mutation_scale=14))
            mid_x = (xs + xe) / 2
            ax.text(mid_x, y + 0.18, label, ha='center', va='bottom',
                    fontsize=FONT_SIZE_NORMAL - 2, color='black',
                    bbox=dict(boxstyle='round,pad=0.18', facecolor='white',
                              edgecolor='black', linewidth=0.6))

    pdf_path = str(output_path).replace('.png', '.pdf')

    # ----------- 4) 底部图例（可选）-----------
    if show_legend:
        legend_y = -n_messages - 1.45
        xlim = ax.get_xlim()
        xlim_w = xlim[1] - xlim[0]

        # 实线图例（左半）
        x0 = xlim[0] + 0.1
        x1 = x0 + min(1.5, xlim_w * 0.3)
        ax.annotate('', xy=(x1, legend_y), xytext=(x0, legend_y),
                    arrowprops=dict(arrowstyle='-', color='black', lw=1.3))
        ax.text(x1 + 0.1, legend_y, '实线：请求/处理',
                va='center', fontsize=FONT_SIZE_SMALL, color='black')

        # 虚线图例（右半，始终在 xlim 中间往右）
        x2 = xlim[0] + xlim_w * 0.50
        x3 = x2 + min(1.5, xlim_w * 0.3)
        ax.annotate('', xy=(x3, legend_y), xytext=(x2, legend_y),
                    arrowprops=dict(arrowstyle='-', color='black', lw=1.3,
                                    linestyle=(0, (5, 3))))
        ax.text(x3 + 0.1, legend_y, '虚线：返回结果',
                va='center', fontsize=FONT_SIZE_SMALL, color='black')

        # 图例外框
        legend_box = patches.FancyBboxPatch(
            (xlim[0] + 0.05, legend_y - 0.3),
            xlim_w * 0.96, 0.6,
            boxstyle='square,pad=0.05',
            facecolor='white', edgecolor='black', linewidth=0.8
        )
        ax.add_patch(legend_box)

    plt.savefig(pdf_path, facecolor='white', edgecolor='none')
    plt.savefig(output_path, facecolor='white', edgecolor='none', dpi=180)
    plt.close(fig)


# ============================================================
# 各模块顺序图（消息按"请求-响应"配对，确保 activation bar 正确）
# ============================================================
def generate_customer_sequence():
    """客户管理顺序图（参照订单顺序图风格：业务命名参与者 + 图例）"""
    participants = [
        ('user',     '业务人员'),
        ('frontend', '客户页面'),
        ('route',    '客户接口'),
        ('db',       '客户集合'),
        ('audit',    '审计日志'),
    ]
    messages = [
        (0, 1, '填写客户信息',              'solid'),
        (1, 2, 'POST /api/customers',       'solid'),
        (2, 2, '身份认证与字段校验',         'solid'),
        (2, 2, '校验完成',                  'dashed'),
        (2, 3, '检查邮箱唯一性',             'solid'),
        (3, 2, '返回查询结果',               'dashed'),
        (2, 3, '保存客户记录',               'solid'),
        (3, 2, '返回客户数据',               'dashed'),
        (2, 4, '写入审计日志',               'solid'),
        (4, 2, '日志写入完成',               'dashed'),
        (2, 1, '返回创建成功结果',            'dashed'),
        (1, 0, '刷新列表并提示成功',          'dashed'),
    ]
    output = get_output_path('customer', 'sequence')
    draw_sequence_diagram('客户管理模块顺序图', participants, messages, output, show_legend=True)
    print(f"  [OK] {output.stem}.pdf")


def generate_order_sequence():
    """订单管理顺序图"""
    participants = [
        ('user', '业务人员'),
        ('frontend', '订单页面'),
        ('route', '订单接口'),
        ('orders', '订单集合'),
        ('customers', '客户集合'),
        ('audit', '审计日志'),
    ]
    messages = [
        (0, 1, '填写客户、产品与车辆信息', 'solid'),
        (1, 2, 'POST /api/orders', 'solid'),
        (2, 2, '认证、校验并计算金额', 'solid'),
        (2, 2, '校验完成', 'dashed'),
        (2, 3, '保存订单与产品明细', 'solid'),
        (3, 2, '返回订单记录', 'dashed'),
        (2, 4, '同步订单数量和累计金额', 'solid'),
        (4, 2, '客户统计更新完成', 'dashed'),
        (2, 5, '记录订单创建日志', 'solid'),
        (5, 2, '日志写入完成', 'dashed'),
        (2, 1, '返回创建成功结果', 'dashed'),
        (1, 0, '刷新列表并提示成功', 'dashed'),
    ]
    output = get_output_path('order', 'sequence')
    draw_sequence_diagram('订单管理交互时序图', participants, messages, output)
    print(f"  [OK] {output.stem}.pdf")


def generate_product_sequence():
    """产品管理顺序图"""
    participants = [
        ('frontend', 'React\n前端'),
        ('backend', 'Express\n路由层'),
        ('middleware', 'Auth\n中间件'),
        ('db', 'MongoDB\n数据库'),
    ]
    messages = [
        (0, 1, 'POST /api/products', 'solid'),
        (1, 2, 'JWT Token 验证', 'solid'),
        (2, 1, '验证通过', 'dashed'),
        (1, 3, '检查产品编码唯一性', 'solid'),
        (3, 1, '返回查询结果', 'dashed'),
        (1, 3, 'Product.create()', 'solid'),
        (3, 1, '返回产品数据', 'dashed'),
        (1, 3, '写入审计日志', 'solid'),
        (3, 1, '日志写入完成', 'dashed'),
        (1, 0, '返回 201 Created', 'dashed'),
    ]
    output = get_output_path('product', 'sequence')
    draw_sequence_diagram('产品管理交互时序图', participants, messages, output)
    print(f"  [OK] {output.stem}.pdf")


def generate_inventory_sequence():
    """库存管理顺序图"""
    participants = [
        ('frontend', 'React\n前端'),
        ('backend', 'Express\n路由层'),
        ('middleware', 'Auth\n中间件'),
        ('db', 'MongoDB\n数据库'),
    ]
    messages = [
        (0, 1, 'POST /api/inventory/stock-in', 'solid'),
        (1, 2, 'JWT Token 验证', 'solid'),
        (2, 1, '验证通过', 'dashed'),
        (1, 3, '查询当前库存', 'solid'),
        (3, 1, '返回库存数据', 'dashed'),
        (1, 1, '计算新库存量', 'solid'),
        (1, 1, '计算完成', 'dashed'),
        (1, 3, 'Inventory.create() 记录', 'solid'),
        (3, 1, '记录写入完成', 'dashed'),
        (1, 3, 'Product.updateStock()', 'solid'),
        (3, 1, '库存更新完成', 'dashed'),
        (1, 0, '返回 200 OK', 'dashed'),
    ]
    output = get_output_path('inventory', 'sequence')
    draw_sequence_diagram('库存管理交互时序图', participants, messages, output)
    print(f"  [OK] {output.stem}.pdf")


def generate_contract_sequence():
    """合同管理顺序图"""
    participants = [
        ('frontend', 'React\n前端'),
        ('backend', 'Express\n路由层'),
        ('middleware', 'Auth\n中间件'),
        ('db', 'MongoDB\n数据库'),
    ]
    messages = [
        (0, 1, 'POST /api/contracts', 'solid'),
        (1, 2, 'JWT Token 验证', 'solid'),
        (2, 1, '验证通过', 'dashed'),
        (1, 3, '验证客户存在性', 'solid'),
        (3, 1, '返回客户数据', 'dashed'),
        (1, 3, 'Contract.create()', 'solid'),
        (3, 1, '返回合同数据', 'dashed'),
        (1, 3, '创建付款计划', 'solid'),
        (3, 1, '付款计划创建完成', 'dashed'),
        (1, 3, '写入审计日志', 'solid'),
        (3, 1, '日志写入完成', 'dashed'),
        (1, 0, '返回 201 Created', 'dashed'),
    ]
    output = get_output_path('contract', 'sequence')
    draw_sequence_diagram('合同管理交互时序图', participants, messages, output)
    print(f"  [OK] {output.stem}.pdf")


def generate_opportunity_sequence():
    """销售机会顺序图"""
    participants = [
        ('frontend', 'React\n前端'),
        ('backend', 'Express\n路由层'),
        ('middleware', 'Auth\n中间件'),
        ('db', 'MongoDB\n数据库'),
    ]
    messages = [
        (0, 1, 'PUT /api/opportunities/:id/stage', 'solid'),
        (1, 2, 'JWT Token 验证', 'solid'),
        (2, 1, '验证通过', 'dashed'),
        (1, 3, '查询当前机会', 'solid'),
        (3, 1, '返回机会数据', 'dashed'),
        (1, 1, '校验阶段流转合法性', 'solid'),
        (1, 1, '校验通过', 'dashed'),
        (1, 3, '更新销售阶段', 'solid'),
        (3, 1, '返回更新结果', 'dashed'),
        (1, 3, '写入审计日志', 'solid'),
        (3, 1, '日志写入完成', 'dashed'),
        (1, 0, '返回 200 OK', 'dashed'),
    ]
    output = get_output_path('opportunity', 'sequence')
    draw_sequence_diagram('销售机会交互时序图', participants, messages, output)
    print(f"  [OK] {output.stem}.pdf")


def generate_approval_sequence():
    """审批管理顺序图"""
    participants = [
        ('frontend', 'React\n前端'),
        ('backend', 'Express\n路由层'),
        ('middleware', 'Auth\n中间件'),
        ('db', 'MongoDB\n数据库'),
    ]
    messages = [
        (0, 1, 'POST /api/approvals', 'solid'),
        (1, 2, 'JWT Token 验证', 'solid'),
        (2, 1, '验证通过', 'dashed'),
        (1, 3, '创建审批记录', 'solid'),
        (3, 1, '返回审批数据', 'dashed'),
        (1, 3, '初始化审批流程节点', 'solid'),
        (3, 1, '节点初始化完成', 'dashed'),
        (1, 3, '发送抄送通知', 'solid'),
        (3, 1, '通知发送完成', 'dashed'),
        (1, 0, '返回 201 Created', 'dashed'),
        (0, 1, 'PUT /api/approvals/:id/approve', 'solid'),
        (1, 3, '更新审批节点状态', 'solid'),
        (3, 1, '节点状态更新完成', 'dashed'),
        (1, 3, '推进到下一节点', 'solid'),
        (3, 1, '推进完成', 'dashed'),
        (1, 0, '返回审批结果', 'dashed'),
    ]
    output = get_output_path('approval', 'sequence')
    draw_sequence_diagram('审批管理交互时序图', participants, messages, output)
    print(f"  [OK] {output.stem}.pdf")


def generate_task_sequence():
    """任务管理顺序图"""
    participants = [
        ('frontend', 'React\n前端'),
        ('backend', 'Express\n路由层'),
        ('middleware', 'Auth\n中间件'),
        ('db', 'MongoDB\n数据库'),
    ]
    messages = [
        (0, 1, 'POST /api/tasks', 'solid'),
        (1, 2, 'JWT Token 验证', 'solid'),
        (2, 1, '验证通过', 'dashed'),
        (1, 3, '验证负责人存在性', 'solid'),
        (3, 1, '返回用户数据', 'dashed'),
        (1, 3, 'Task.create()', 'solid'),
        (3, 1, '返回任务数据', 'dashed'),
        (1, 3, '设置任务提醒', 'solid'),
        (3, 1, '提醒写入完成', 'dashed'),
        (1, 3, '写入审计日志', 'solid'),
        (3, 1, '日志写入完成', 'dashed'),
        (1, 0, '返回 201 Created', 'dashed'),
    ]
    output = get_output_path('task', 'sequence')
    draw_sequence_diagram('任务管理交互时序图', participants, messages, output)
    print(f"  [OK] {output.stem}.pdf")


def generate_analytics_sequence():
    """数据分析顺序图（参照订单顺序图风格：业务命名参与者 + 图例）"""
    participants = [
        ('user',     '业务人员'),
        ('frontend', '分析页面'),
        ('route',    '分析接口'),
        ('db',       'MongoDB\n数据库'),
    ]
    messages = [
        (0, 1, '选择分析维度',                 'solid'),
        (1, 2, 'GET /api/analytics/overview',  'solid'),
        (2, 2, '身份认证与参数解析',             'solid'),
        (2, 2, '认证通过',                      'dashed'),
        (2, 3, '销售趋势聚合管道',               'solid'),
        (3, 2, '返回销售聚合结果',               'dashed'),
        (2, 3, '客户价值聚合管道',               'solid'),
        (3, 2, '返回客户聚合结果',               'dashed'),
        (2, 3, '车辆数据聚合管道',               'solid'),
        (3, 2, '返回车辆聚合结果',               'dashed'),
        (2, 2, '合并聚合结果为 JSON',            'solid'),
        (2, 2, '合并完成',                      'dashed'),
        (2, 1, '返回分析数据',                  'dashed'),
        (1, 0, '渲染 ECharts 图表',             'dashed'),
    ]
    output = get_output_path('analytics', 'sequence')
    draw_sequence_diagram('数据分析模块顺序图', participants, messages, output, show_legend=True)
    print(f"  [OK] {output.stem}.pdf")


def generate_all():
    """生成所有顺序图"""
    print("\n[顺序图] 开始生成...")
    ensure_output_dir()

    generators = [
        generate_customer_sequence,
        generate_order_sequence,
        generate_product_sequence,
        generate_inventory_sequence,
        generate_contract_sequence,
        generate_opportunity_sequence,
        generate_approval_sequence,
        generate_task_sequence,
        generate_analytics_sequence,
    ]

    success = 0
    for gen in generators:
        try:
            gen()
            success += 1
        except Exception as e:
            print(f"  [FAIL] {gen.__name__}: {e}")

    print(f"[顺序图] 完成: {success}/9")
    return success


if __name__ == '__main__':
    generate_all()
