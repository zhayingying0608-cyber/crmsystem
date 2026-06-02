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

import os
from pathlib import Path

os.environ.setdefault('MPLCONFIGDIR', str(Path(__file__).parent / '.mpl_cache'))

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
        rankdir='TB', dpi=GRAPHVIZ_DPI, bgcolor='white', splines='ortho',
        label='MongoDB 聚合管道数据分析流程图', labelloc='t',
        fontname=FONT_NAME, fontsize=str(FONT_SIZE_TITLE),
        pad='0.35', nodesep='0.45', ranksep='0.65'
    )
    g.attr('edge', color=TEXT_COLOR, fontname=FONT_NAME, fontsize=str(FONT_SIZE_SMALL),
           penwidth='1.0', arrowsize='0.75')

    _start_node(g, 'start')
    _process(g, 'req', '前端发起分析请求\n获取经营分析数据')
    _process(g, 'ctrl', '后端控制器接收请求\n解析时间范围与筛选条件')
    _process(g, 'prepare', '构建聚合管道\n筛选、分组、排序、字段整理', bold=True)
    _process(g, 'promise', '并行执行多个分析维度\n减少接口等待时间', bold=True)

    for nid, label in [
        ('p1', '销售趋势分析\n按日期分组统计'),
        ('p2', '价格区间分析\n按金额区间统计'),
        ('p3', '车辆特征分析\n燃料、颜色、车况统计'),
        ('p4', '客户结构分析\n类型与价值分布统计'),
    ]:
        _process(g, nid, label)

    _process(g, 'merge', '合并查询结果\n生成统一响应对象')
    _process(g, 'resp', '返回分析结果\n供前端组件消费')
    _process(g, 'render', '前端 ECharts 渲染\n柱状图、饼图和折线图')
    _end_node(g, 'end')

    g.edge('start', 'req')
    g.edge('req', 'ctrl')
    g.edge('ctrl', 'prepare')
    g.edge('prepare', 'promise')

    for p in ['p1', 'p2', 'p3', 'p4']:
        g.edge('promise', p)
        g.edge(p, 'merge')

    g.edge('merge', 'resp')
    g.edge('resp', 'render')
    g.edge('render', 'end')

    with g.subgraph() as s:
        s.attr(rank='same')
        s.node('p1'); s.node('p2'); s.node('p3'); s.node('p4')

    output_path = OUTPUT_DIR / 'forecast_pipeline.png'
    for fmt in ['pdf', 'png']:
        g.format = fmt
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
      - R   形成 生命周期分类参考（新/活跃/休眠/流失/潜在）
      - 两条分类独立计算，最后合并为前端分析结果
    """
    g = graphviz.Digraph(format='pdf')
    g.attr(
        rankdir='TB', dpi=GRAPHVIZ_DPI, bgcolor='white', splines='ortho',
        label='RFM 客户价值分析流程图', labelloc='t',
        fontname=FONT_NAME, fontsize=str(FONT_SIZE_TITLE),
        pad='0.35', nodesep='0.55', ranksep='0.6'
    )
    g.attr('edge', color=TEXT_COLOR, fontname=FONT_NAME, fontsize=str(FONT_SIZE_SMALL),
           penwidth='1.0', arrowsize='0.75')

    _start_node(g, 'start')
    _process(g, 'trigger', '数据分析请求触发')
    _process(g, 'aggregate', '聚合客户订单数据\n提取 R、F、M 指标', bold=True)

    _process(g, 'value_rules',
             '客户价值规则\n高价值：金额≥20000 或订单≥3\n中价值：金额≥8000 或订单≥2\n低价值：其余客户')
    _process(g, 'life_rules',
             '生命周期规则\n无订单：潜在\nR<30：新客户；R<90：活跃\nR<180：休眠；其余：流失')

    _process(g, 'value_result', '形成客户价值等级')
    _process(g, 'life_result', '形成生命周期分类')
    _process(g, 'save', '合并分析结果\n返回前端展示', bold=True)
    _end_node(g, 'end')

    g.edge('start', 'trigger')
    g.edge('trigger', 'aggregate')
    g.edge('aggregate', 'value_rules')
    g.edge('aggregate', 'life_rules')
    g.edge('value_rules', 'value_result')
    g.edge('life_rules', 'life_result')
    g.edge('value_result', 'save')
    g.edge('life_result', 'save')
    g.edge('save', 'end')

    with g.subgraph() as s:
        s.attr(rank='same')
        s.node('value_rules'); s.node('life_rules')
    with g.subgraph() as s:
        s.attr(rank='same')
        s.node('value_result'); s.node('life_result')

    output_path = OUTPUT_DIR / 'rfm_flow.png'
    for fmt in ['pdf', 'png']:
        g.format = fmt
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
