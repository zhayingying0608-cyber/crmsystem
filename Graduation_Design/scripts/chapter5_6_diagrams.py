"""
第 5 章和第 6 章图表生成脚本 - 聚合管道流程图、可视化渲染流程图、
测试流程图、RFM 分析流程图、分析界面示意图

风格：StarUML 黑白手绘风（全黑白）
要点：
  1. start = 黑色实心圆，end = 黑色双圈（牛眼）
  2. forecast_pipeline 的 "通用阶段说明" 改为 note 节点（不在主流上）
  3. RFM 拆成 RFM 价值分级 与 生命周期分类 两个独立分支
  4. UI mock 用 matplotlib 真实绘制示意图（不再用 ASCII =====）

作者: ziye
日期: 2026-03-11
"""

import graphviz
import matplotlib.pyplot as plt
import matplotlib.patches as patches
from config import (
    TEXT_COLOR, FONT_NAME, DPI, FONT_SIZE_TITLE, FONT_SIZE_NORMAL, FONT_SIZE_SMALL,
    GRAPHVIZ_DPI, ensure_output_dir, OUTPUT_DIR,
    get_render_stem, setup_matplotlib
)


# ============================================================
# 黑白通用样式
# ============================================================
def _start_node(g, nid):
    g.node(nid, label='', shape='circle', style='filled',
           fillcolor='black', color='black',
           width='0.30', height='0.30', fixedsize='true')


def _end_node(g, nid):
    g.node(nid, label='', shape='doublecircle', style='filled',
           fillcolor='black', color='black',
           width='0.32', height='0.32', fixedsize='true')


def _process(g, nid, label, bold=False):
    g.node(nid, label=label, shape='box', style='rounded',
           color='black', fontname=FONT_NAME, fontsize=str(FONT_SIZE_NORMAL),
           penwidth='1.6' if bold else '1.2', margin='0.18,0.10')


def _decision(g, nid, label):
    g.node(nid, label=label, shape='diamond', style='solid',
           color='black', fontname=FONT_NAME, fontsize=str(FONT_SIZE_SMALL),
           penwidth='1.2', width='1.4', height='0.8', fixedsize='false')


def _note(g, nid, label):
    g.node(nid, label=label, shape='note', style='solid',
           color='black', fontname=FONT_NAME, fontsize=str(FONT_SIZE_SMALL),
           penwidth='1.0')


# ============================================================
# 1) MongoDB 聚合管道流程图
# ============================================================
def generate_forecast_pipeline():
    """MongoDB 聚合管道数据分析流程图（第 5 章 5.2 节）"""
    g = graphviz.Digraph(format='pdf')
    g.attr(
        rankdir='TB', dpi=GRAPHVIZ_DPI, bgcolor='white', splines='line',
        label='MongoDB 聚合管道数据分析流程图', labelloc='t',
        fontname=FONT_NAME, fontsize=str(FONT_SIZE_TITLE),
        pad='0.35', nodesep='0.3', ranksep='0.55'
    )
    g.attr('edge', color=TEXT_COLOR, fontname=FONT_NAME, fontsize=str(FONT_SIZE_SMALL),
           penwidth='1.0', arrowsize='0.75')

    _start_node(g, 'start')
    _process(g, 'req', '前端发起分析请求\n(GET /api/analytics)')
    _process(g, 'ctrl', '后端控制器接收请求\n解析查询参数')
    _process(g, 'promise', 'Promise.all 并行执行\n6 个聚合管道查询', bold=True)

    for nid, label in [
        ('p1', '价格分布\n$bucket 分桶'),
        ('p2', '制造商排名\n$group + $sort'),
        ('p3', '燃料类型占比\n$group + $project'),
        ('p4', '车况统计\n$group 计数'),
        ('p5', '颜色分布\n$group 计数'),
        ('p6', '车型 Top10\n$group + $limit'),
    ]:
        _process(g, nid, label)

    # 聚合管道阶段说明 - 用 note 而非主流节点
    _note(g, 'pipeline_note',
          '聚合管道处理阶段：\n$match 筛选 → $group 分组\n→ $sort 排序 → $project 投影')

    _process(g, 'merge', '合并所有查询结果\n构建 JSON 响应对象')
    _process(g, 'resp', '返回统一 JSON 响应\n(平均响应 286ms)')
    _process(g, 'render', '前端 ECharts 渲染\n柱状图 / 饼图 / 折线图')
    _end_node(g, 'end')

    g.edge('start', 'req')
    g.edge('req', 'ctrl')
    g.edge('ctrl', 'promise')

    for p in ['p1', 'p2', 'p3', 'p4', 'p5', 'p6']:
        g.edge('promise', p)
        g.edge(p, 'merge')

    # note 用虚线连到 promise，作为说明
    g.edge('pipeline_note', 'promise', style='dashed', color='black',
           penwidth='0.8', arrowhead='none')

    g.edge('merge', 'resp')
    g.edge('resp', 'render')
    g.edge('render', 'end')

    with g.subgraph() as s:
        s.attr(rank='same'); s.node('p1'); s.node('p2'); s.node('p3')
    with g.subgraph() as s:
        s.attr(rank='same'); s.node('p4'); s.node('p5'); s.node('p6')

    output_path = OUTPUT_DIR / 'forecast_pipeline.png'
    g.render(get_render_stem(output_path), cleanup=True)
    print(f"  [OK] forecast_pipeline.png")


# ============================================================
# 2) 可视化渲染流程图
# ============================================================
def generate_recommendation_flow():
    """数据可视化渲染流程图（第 5 章 5.4 节）"""
    g = graphviz.Digraph(format='pdf')
    g.attr(
        rankdir='TB', dpi=GRAPHVIZ_DPI, bgcolor='white', splines='line',
        label='数据可视化渲染流程图', labelloc='t',
        fontname=FONT_NAME, fontsize=str(FONT_SIZE_TITLE),
        pad='0.35', nodesep='0.3', ranksep='0.55'
    )
    g.attr('edge', color=TEXT_COLOR, fontname=FONT_NAME, fontsize=str(FONT_SIZE_SMALL),
           penwidth='1.0', arrowsize='0.75')

    _start_node(g, 'start')
    _process(g, 'mount', 'React 组件挂载\n(useEffect 触发)')
    _process(g, 'req', 'Axios 发送 GET 请求\n获取分析数据')
    _process(g, 'wait', '显示 Loading 状态\n(Spin 组件)')
    _decision(g, 'check_net', '请求是否成功?')
    _process(g, 'error', '显示错误提示\n提供重试按钮')
    _process(g, 'parse', '解析 JSON 响应\n提取各维度数据')
    _decision(g, 'check_data', '数据是否为空?')
    _process(g, 'empty', '渲染 Empty 组件\n（暂无数据）')
    _process(g, 'select', '根据数据特征\n选择图表类型')

    for nid, label in [
        ('bar', '柱状图\n(排名对比)'),
        ('line', '折线图\n(时间趋势)'),
        ('pie', '饼图\n(占比分布)'),
        ('card', '统计卡片\n(KPI 数字)'),
    ]:
        _process(g, nid, label)

    _process(g, 'echarts', 'ECharts 实例渲染\n(echarts-for-react)')
    _process(g, 'interact', '支持交互操作\ntooltip 悬浮 / 图例切换')
    _end_node(g, 'end')

    g.edge('start', 'mount')
    g.edge('mount', 'req')
    g.edge('req', 'wait')
    g.edge('wait', 'check_net')
    g.edge('check_net', 'error', label=' 失败 ')
    g.edge('error', 'req', label=' 重试 ', style='dashed')
    g.edge('check_net', 'parse', label=' 成功 ')
    g.edge('parse', 'check_data')
    g.edge('check_data', 'empty', label=' 是 ')
    g.edge('check_data', 'select', label=' 否 ')

    for c in ['bar', 'line', 'pie', 'card']:
        g.edge('select', c)
        g.edge(c, 'echarts')

    g.edge('echarts', 'interact')
    g.edge('interact', 'end')
    g.edge('empty', 'end')

    with g.subgraph() as s:
        s.attr(rank='same')
        s.node('bar'); s.node('line'); s.node('pie'); s.node('card')

    output_path = OUTPUT_DIR / 'recommendation_flow.png'
    g.render(get_render_stem(output_path), cleanup=True)
    print(f"  [OK] recommendation_flow.png")


# ============================================================
# 3) 系统测试流程图
# ============================================================
def generate_test_process_flow():
    """系统测试流程图（第 6 章 6.3.1 节）"""
    g = graphviz.Digraph(format='pdf')
    g.attr(
        rankdir='TB', dpi=GRAPHVIZ_DPI, bgcolor='white', splines='line',
        label='系统测试流程图', labelloc='t',
        fontname=FONT_NAME, fontsize=str(FONT_SIZE_TITLE),
        pad='0.35', nodesep='0.3', ranksep='0.55'
    )
    g.attr('edge', color=TEXT_COLOR, fontname=FONT_NAME, fontsize=str(FONT_SIZE_SMALL),
           penwidth='1.0', arrowsize='0.75')

    _start_node(g, 'start')
    g.node('d1', label='需求规格说明书\n设计文档', shape='note',
           style='solid', color='black',
           fontname=FONT_NAME, fontsize=str(FONT_SIZE_SMALL), penwidth='1.0')
    _process(g, 'write', '编写测试用例\n覆盖正常流程和异常场景')
    _process(g, 'method', '测试方法选择\n等价类划分 / 边界值分析\n/ 错误推测')

    _process(g, 'env', '搭建测试环境\nNode.js + MongoDB + React')
    _process(g, 'data', '导入测试数据\n8500 订单 + 500 客户 + 200 产品')

    _process(g, 'func', '功能测试\n登录 / 客户 / 订单 / 分析')
    _process(g, 'perf', '性能测试\n50~100 并发 + 响应时间')
    _process(g, 'sec', '安全性测试\nJWT 验证 + 注入防护')

    _process(g, 'record', '记录测试结果\n生成测试报告')
    _decision(g, 'check', '是否全部通过?')
    _process(g, 'fix', '缺陷修复\n定位问题并修改代码', bold=True)
    _process(g, 'regression', '回归测试\n验证修复不影响其他功能')
    _process(g, 'done', '测试通过\n系统具备部署条件')
    _end_node(g, 'end')

    g.edge('start', 'd1')
    g.edge('d1', 'write')
    g.edge('write', 'method')
    g.edge('method', 'env')
    g.edge('env', 'data')

    g.edge('data', 'func')
    g.edge('data', 'perf')
    g.edge('data', 'sec')

    g.edge('func', 'record')
    g.edge('perf', 'record')
    g.edge('sec', 'record')

    g.edge('record', 'check')
    g.edge('check', 'done', label=' 是 ')
    g.edge('check', 'fix', label=' 否 ')
    g.edge('fix', 'regression')
    g.edge('regression', 'record', style='dashed', label=' 重新执行 ')
    g.edge('done', 'end')

    with g.subgraph() as s:
        s.attr(rank='same'); s.node('func'); s.node('perf'); s.node('sec')

    output_path = OUTPUT_DIR / 'test_process_flow.png'
    g.render(get_render_stem(output_path), cleanup=True)
    print(f"  [OK] test_process_flow.png")


# ============================================================
# 4) RFM 客户价值分析流程图
# ============================================================
def generate_rfm_flow():
    """RFM 客户价值分析流程图（第 5 章）

    说明：
      - F + M 决定 价值等级（高/中/低）
      - R   决定 生命周期类型（新/活跃/休眠/流失/潜在）
      - 两条分类是 独立的，最后合并写入客户记录
    """
    g = graphviz.Digraph(format='pdf')
    g.attr(
        rankdir='TB', dpi=GRAPHVIZ_DPI, bgcolor='white', splines='line',
        label='RFM 客户价值分析流程图', labelloc='t',
        fontname=FONT_NAME, fontsize=str(FONT_SIZE_TITLE),
        pad='0.35', nodesep='0.35', ranksep='0.5'
    )
    g.attr('edge', color=TEXT_COLOR, fontname=FONT_NAME, fontsize=str(FONT_SIZE_SMALL),
           penwidth='1.0', arrowsize='0.75')

    _start_node(g, 'start')
    _process(g, 'trigger', '订单事件触发\n(创建 / 修改 / 删除)')
    _process(g, 'identify', '识别关联客户')
    _process(g, 'aggregate', 'MongoDB 聚合管道\n统计客户数据')

    _process(g, 'recency', '计算 Recency\n(最近购买天数)')
    _process(g, 'frequency', '计算 Frequency\n(购买频次)')
    _process(g, 'monetary', '计算 Monetary\n(累计金额)')

    # 价值等级（用 F + M）
    _decision(g, 'd1', '金额≥20000\n或订单≥3?')
    _process(g, 'high', '价值等级：高价值')
    _decision(g, 'd2', '金额≥8000\n或订单≥2?')
    _process(g, 'mid', '价值等级：中价值')
    _process(g, 'low', '价值等级：低价值')

    # 生命周期（用 R）
    _decision(g, 'r1', '是否有订单?')
    _process(g, 'potential', '生命周期：潜在')
    _decision(g, 'r2', 'R < 30 天?')
    _process(g, 'newC', '生命周期：新客户')
    _decision(g, 'r3', 'R < 90 天?')
    _process(g, 'active', '生命周期：活跃')
    _decision(g, 'r4', 'R < 180 天?')
    _process(g, 'dormant', '生命周期：休眠')
    _process(g, 'lost', '生命周期：流失')

    _process(g, 'save', '合并两类标签\n保存更新后的客户记录', bold=True)
    _end_node(g, 'end')

    g.edge('start', 'trigger')
    g.edge('trigger', 'identify')
    g.edge('identify', 'aggregate')

    g.edge('aggregate', 'recency')
    g.edge('aggregate', 'frequency')
    g.edge('aggregate', 'monetary')

    # F + M 分支
    g.edge('frequency', 'd1')
    g.edge('monetary', 'd1')
    g.edge('d1', 'high', label=' 是 ')
    g.edge('d1', 'd2', label=' 否 ')
    g.edge('d2', 'mid', label=' 是 ')
    g.edge('d2', 'low', label=' 否 ')

    # R 分支
    g.edge('recency', 'r1')
    g.edge('r1', 'potential', label=' 否 ')
    g.edge('r1', 'r2', label=' 是 ')
    g.edge('r2', 'newC', label=' 是 ')
    g.edge('r2', 'r3', label=' 否 ')
    g.edge('r3', 'active', label=' 是 ')
    g.edge('r3', 'r4', label=' 否 ')
    g.edge('r4', 'dormant', label=' 是 ')
    g.edge('r4', 'lost', label=' 否 ')

    # 全部汇聚到 save
    for nid in ['high', 'mid', 'low',
                'potential', 'newC', 'active', 'dormant', 'lost']:
        g.edge(nid, 'save', style='dashed', penwidth='0.8', arrowsize='0.5')

    g.edge('save', 'end')

    with g.subgraph() as s:
        s.attr(rank='same')
        s.node('recency'); s.node('frequency'); s.node('monetary')

    output_path = OUTPUT_DIR / 'rfm_flow.png'
    g.render(get_render_stem(output_path), cleanup=True)
    print(f"  [OK] rfm_flow.png")


# ============================================================
# 5) 数据分析可视化界面示意图（matplotlib 真实绘制）
# ============================================================
def generate_sales_report_mock():
    """数据分析可视化界面示意图（第 6 章 6.2.3 节）

    用 matplotlib 真实绘制柱状图 / 饼图 / 折线图 / KPI 卡片，
    全部黑白。
    """
    setup_matplotlib()

    fig = plt.figure(figsize=(14.5, 10.5))
    fig.patch.set_facecolor('white')

    # ------- 顶部标签页 + 标题 -------
    ax_tab = fig.add_axes([0.05, 0.92, 0.90, 0.05])
    ax_tab.axis('off')
    tab_labels = ['综合统计', '销售趋势', '客户分析', '车辆分析']
    ax_tab.add_patch(patches.Rectangle((0, 0), 1, 1, transform=ax_tab.transAxes,
                                       facecolor='black', edgecolor='black'))
    for i, t in enumerate(tab_labels):
        weight = 'bold' if i == 0 else 'normal'
        ax_tab.text((i + 0.5) / 4, 0.5, t, transform=ax_tab.transAxes,
                    ha='center', va='center', fontsize=FONT_SIZE_NORMAL,
                    color='white', fontweight=weight)

    fig.suptitle('数据分析可视化界面示意图', fontsize=FONT_SIZE_TITLE, fontweight='bold', y=0.99)

    # ------- KPI 卡片区 -------
    kpi_data = [
        ('订单总数', '8,500'),
        ('总销售额', '￥2847 万'),
        ('客户总数', '500'),
        ('平均订单额', '￥3.35 万'),
    ]
    for i, (label, value) in enumerate(kpi_data):
        x = 0.05 + i * 0.225
        ax_kpi = fig.add_axes([x, 0.78, 0.21, 0.10])
        ax_kpi.axis('off')
        ax_kpi.add_patch(patches.Rectangle((0, 0), 1, 1, transform=ax_kpi.transAxes,
                                           facecolor='white', edgecolor='black',
                                           linewidth=1.4))
        ax_kpi.text(0.5, 0.7, label, transform=ax_kpi.transAxes,
                    ha='center', va='center', fontsize=FONT_SIZE_NORMAL, color='black')
        ax_kpi.text(0.5, 0.32, value, transform=ax_kpi.transAxes,
                    ha='center', va='center', fontsize=FONT_SIZE_TITLE - 2,
                    fontweight='bold', color='black')

    # ------- 上排：柱状图 + 饼图 -------
    # 柱状图（制造商 Top5）
    ax1 = fig.add_axes([0.06, 0.42, 0.40, 0.30])
    brands = ['BMW', 'Toyota', 'Mercedes', 'Honda', 'Audi']
    counts = [1850, 1620, 1280, 980, 720]
    bars = ax1.barh(brands, counts, color='white', edgecolor='black',
                    linewidth=1.4, hatch='///')
    for b, c in zip(bars, counts):
        ax1.text(c + 30, b.get_y() + b.get_height() / 2, str(c),
                 va='center', fontsize=FONT_SIZE_NORMAL)
    ax1.set_title('制造商排名 Top5（柱状图）', fontsize=FONT_SIZE_NORMAL, fontweight='bold')
    ax1.set_xlim(0, max(counts) * 1.2)
    ax1.tick_params(axis='both', labelsize=FONT_SIZE_SMALL)
    for spine in ['top', 'right']:
        ax1.spines[spine].set_visible(False)

    # 饼图（燃料类型占比）
    ax2 = fig.add_axes([0.55, 0.42, 0.38, 0.30])
    fuel_labels = ['汽油 42%', '柴油 28%', '混动 18%', '电动 12%']
    fuel_sizes = [42, 28, 18, 12]
    hatches = ['', '///', '...', 'xxx']
    wedges, _ = ax2.pie(fuel_sizes, labels=fuel_labels,
                        colors=['white'] * 4,
                        wedgeprops=dict(edgecolor='black', linewidth=1.2),
                        textprops=dict(fontsize=FONT_SIZE_NORMAL, color='black'))
    for w, h in zip(wedges, hatches):
        w.set_hatch(h)
    ax2.set_title('燃料类型占比（饼图）', fontsize=FONT_SIZE_NORMAL, fontweight='bold')

    # ------- 下排：折线图 + 区间柱状 -------
    # 折线图（月度销售趋势）
    ax3 = fig.add_axes([0.06, 0.07, 0.40, 0.28])
    months = list(range(1, 13))
    sales = [180, 195, 210, 245, 260, 285, 290, 310, 325, 340, 360, 380]
    ax3.plot(months, sales, marker='o', color='black',
             linewidth=1.4, markersize=5,
             markerfacecolor='white', markeredgecolor='black')
    ax3.set_title('月度销售趋势（折线图）', fontsize=FONT_SIZE_NORMAL, fontweight='bold')
    ax3.set_xlabel('月份', fontsize=FONT_SIZE_NORMAL)
    ax3.set_ylabel('销售额（万元）', fontsize=FONT_SIZE_NORMAL)
    ax3.set_xticks(months)
    ax3.tick_params(axis='both', labelsize=FONT_SIZE_SMALL)
    ax3.grid(True, linestyle=':', linewidth=0.5, color='black', alpha=0.4)
    for spine in ['top', 'right']:
        ax3.spines[spine].set_visible(False)

    # 价格区间柱状
    ax4 = fig.add_axes([0.55, 0.07, 0.38, 0.28])
    price_labels = ['0-1 万', '1-3 万', '3-8 万', '8 万以上']
    price_counts = [1200, 2400, 3600, 1300]
    bars = ax4.bar(price_labels, price_counts, color='white',
                   edgecolor='black', linewidth=1.4, hatch='\\\\\\')
    for b, c in zip(bars, price_counts):
        ax4.text(b.get_x() + b.get_width() / 2, c + 80, str(c),
                 ha='center', fontsize=FONT_SIZE_NORMAL)
    ax4.set_title('价格区间分布（柱状图）', fontsize=FONT_SIZE_NORMAL, fontweight='bold')
    ax4.set_ylim(0, max(price_counts) * 1.2)
    ax4.tick_params(axis='both', labelsize=FONT_SIZE_SMALL)
    for spine in ['top', 'right']:
        ax4.spines[spine].set_visible(False)

    output_path = OUTPUT_DIR / 'sales_report_mock.pdf'
    plt.savefig(str(output_path), facecolor='white', edgecolor='none')
    plt.close(fig)
    print(f"  [OK] sales_report_mock.pdf")


def generate_all():
    print("\n[第5/6章图] 开始生成...")
    ensure_output_dir()
    success = 0
    for fn in [generate_forecast_pipeline, generate_recommendation_flow,
               generate_test_process_flow, generate_rfm_flow,
               generate_sales_report_mock]:
        try:
            fn()
            success += 1
        except Exception as ex:
            print(f"  [FAIL] {fn.__name__}: {ex}")
    print(f"[第5/6章图] 完成: {success}/5")
    return success


if __name__ == '__main__':
    generate_all()
