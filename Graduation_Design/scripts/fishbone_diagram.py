"""
鱼骨图（石川图）生成脚本 - 用于第 3.1 节业务需求分析

分析问题：传统手工方式难以满足汽车制造企业客户关系管理需求
四个大类原因：
  - 数据管理：数据分散、重复录入、格式不统一、版本难追溯
  - 业务流程：依赖手工、缺少标准、跨部门协作低效、状态难追溯
  - 决策支持：统计费力、依赖经验、响应滞后、口径不一
  - 客户视角：画像不全、跟进遗漏、价值难量化、商机流失

风格：StarUML 黑白手绘风（与全篇统一）

作者: ziye
日期: 2026-04-27
"""

# 必须先 import config，其中已经把 MPLCONFIGDIR 设置到脚本目录的 .mpl_cache，
# 否则 matplotlib 会去 ~/.matplotlib 重建字体缓存导致 import 卡十几秒甚至卡死
from config import (
    DPI, FONT_NAME, FONT_SIZE_NORMAL, FONT_SIZE_SMALL, FONT_SIZE_TITLE,
    ensure_output_dir, OUTPUT_DIR, setup_matplotlib
)
import matplotlib.pyplot as plt
import matplotlib.patches as patches


# ============================================================
# 鱼骨图布局参数（坐标单位：英寸级别的相对值，最后用 set_xlim/ylim 缩放）
# ============================================================
SPINE_LEFT = 1.0      # 主轴起点 x
SPINE_RIGHT = 16.0    # 主轴终点 x（鱼头连接处）
SPINE_Y = 0.0         # 主轴 y

# 鱼头框
HEAD_W = 4.9
HEAD_H = 2.15

# 大骨（主类）参数
BRANCH_DX = 3.7       # 大骨水平投影长度（沿主轴方向回退量）
BRANCH_DY = 3.9       # 大骨垂直投影长度（向上/向下抬升量）

# 大类标签框（放在大骨末端"外延"位置）
CAT_BOX_W = 2.2
CAT_BOX_H = 0.82

# 小骨参数
SUB_LEN = 1.75        # 小骨水平长度

# 四个大类：(显示名, 与主轴相交的 x, 方向 +1上/-1下, 子原因列表)
# 子原因顺序：从靠近主轴 → 靠近大骨末端
CATEGORIES = [
    ('数据管理', 5.5, +1, [
        '数据分散\n多份台账并存',
        '同一客户被\n多次重复录入',
        '历史变更\n难以追溯',
    ]),
    ('业务流程', 11.5, +1, [
        '订单/合同\n依赖手工录入',
        '操作流程\n缺少统一规范',
        '跨部门协作\n沟通成本高',
    ]),
    ('决策支持', 5.5, -1, [
        '月度报表\n手工汇总费力',
        '关键决策\n依赖个人经验',
        '数据响应\n严重滞后',
    ]),
    ('客户视角', 11.5, -1, [
        '客户画像\n碎片化不完整',
        '跟进任务\n容易遗漏',
        '潜在商机\n流失严重',
    ]),
]


def _draw_spine(ax):
    """绘制主轴 + 鱼头 + 鱼尾。"""
    # 主轴线 + 末端箭头
    ax.annotate('', xy=(SPINE_RIGHT, SPINE_Y), xytext=(SPINE_LEFT, SPINE_Y),
                arrowprops=dict(arrowstyle='-|>', color='black',
                                linewidth=2.0, mutation_scale=24))

    # 鱼头：圆角矩形
    head_x = SPINE_RIGHT + 0.05
    head_y = SPINE_Y - HEAD_H / 2
    head = patches.FancyBboxPatch(
        (head_x, head_y), HEAD_W, HEAD_H,
        boxstyle='round,pad=0.05,rounding_size=0.30',
        linewidth=1.8, edgecolor='black', facecolor='white'
    )
    ax.add_patch(head)
    ax.text(head_x + HEAD_W / 2, SPINE_Y,
            '传统手工管理方式\n难以满足汽车制造企业\nCRM 业务需求',
            ha='center', va='center', fontsize=FONT_SIZE_TITLE - 2, fontweight='bold')

    # 鱼尾装饰
    tail = patches.Polygon(
        [(SPINE_LEFT, SPINE_Y),
         (SPINE_LEFT - 1.0, SPINE_Y + 0.55),
         (SPINE_LEFT - 1.0, SPINE_Y - 0.55)],
        closed=True, linewidth=1.5, edgecolor='black', facecolor='white'
    )
    ax.add_patch(tail)


def _draw_branch(ax, name, x_on_spine, direction, subcauses):
    """画一根大骨 + 大类标签 + 若干子原因小骨。

    布局：
      - 大骨从 (x_on_spine, 0) 朝左上/左下延伸到 (end_x, end_y)
      - 大类标签框放在 (end_x, end_y) 沿大骨方向再向外延伸 0.6 处
      - 小骨从大骨上的若干锚点水平向左（朝鱼尾方向）伸出
      - 子原因文本写在小骨上方（direction=+1）或下方（direction=-1）
    """
    end_x = x_on_spine - BRANCH_DX
    end_y = SPINE_Y + direction * BRANCH_DY

    # 大骨
    ax.plot([x_on_spine, end_x], [SPINE_Y, end_y],
            color='black', linewidth=2.0, solid_capstyle='round')

    # 大类标签框：放在大骨末端再沿同方向外推一小段
    ext_factor = 0.22  # 外延比例（相对于大骨长度）
    cat_cx = end_x + (end_x - x_on_spine) * ext_factor
    cat_cy = end_y + (end_y - SPINE_Y) * ext_factor
    box_x = cat_cx - CAT_BOX_W / 2
    box_y = cat_cy - CAT_BOX_H / 2
    box = patches.FancyBboxPatch(
        (box_x, box_y), CAT_BOX_W, CAT_BOX_H,
        boxstyle='round,pad=0.04,rounding_size=0.14',
        linewidth=1.8, edgecolor='black', facecolor='white'
    )
    ax.add_patch(box)
    ax.text(cat_cx, cat_cy, name,
            ha='center', va='center', fontsize=FONT_SIZE_TITLE - 1, fontweight='bold')

    # 小骨锚点：在大骨参数 t∈[0.18, 0.78] 之间均匀取 n 个点
    # （t_end 留出 0.22 的空间给末端的大类标签框，避免文字被覆盖）
    n = len(subcauses)
    t_start, t_end = 0.18, 0.78
    for i, sub in enumerate(subcauses):
        t = t_start + (t_end - t_start) * (i / (n - 1)) if n > 1 else 0.55
        ax_x = x_on_spine + (end_x - x_on_spine) * t
        ay = SPINE_Y + (end_y - SPINE_Y) * t

        # 小骨：水平向左
        sx_end = ax_x - SUB_LEN
        ax.plot([ax_x, sx_end], [ay, ay],
                color='black', linewidth=1.1)

        # 文本：贴小骨，向远离大骨的一侧偏移（避开大骨穿过文字）
        # 由于大骨是斜向上/下的，所以文本应该放在小骨的"外侧"——
        # 上半部分大骨：文本写在小骨"下方"才能远离大骨
        # 实际经典画法：文字写在小骨上（与小骨平行）即可，但为避免与
        # 倾斜大骨交叠，这里把文字放在小骨"靠鱼尾一端"的水平延长线上方/下方
        offset = 0.26
        text_y = ay + (offset if direction > 0 else -offset)
        va = 'bottom' if direction > 0 else 'top'
        # 文本水平居中于小骨左半段（更靠近鱼尾），不会被斜向大骨穿过
        text_x = sx_end + SUB_LEN * 0.40
        ax.text(text_x, text_y, sub,
                ha='center', va=va, fontsize=FONT_SIZE_NORMAL, color='black',
                linespacing=1.20)


def generate_fishbone_diagram():
    """生成鱼骨图 fishbone_diagram.png（用于 3.1 业务需求分析）。"""
    setup_matplotlib()

    fig, ax = plt.subplots(figsize=(16.8, 10.2))
    fig.patch.set_facecolor('white')
    ax.set_facecolor('white')

    _draw_spine(ax)
    for name, x, direction, subs in CATEGORIES:
        _draw_branch(ax, name, x, direction, subs)

    # 标题
    ax.text((SPINE_LEFT + SPINE_RIGHT + HEAD_W) / 2 - 0.5, BRANCH_DY + 1.6,
            '业务痛点鱼骨图（石川图）',
            ha='center', va='center', fontsize=FONT_SIZE_TITLE, fontweight='bold')

    ax.set_xlim(-1.5, SPINE_RIGHT + HEAD_W + 1.5)
    ax.set_ylim(-(BRANCH_DY + 1.8), BRANCH_DY + 2.2)
    ax.set_aspect('equal')
    ax.axis('off')

    plt.tight_layout()

    output_path = OUTPUT_DIR / 'fishbone_diagram.png'
    fig.savefig(output_path, dpi=DPI, bbox_inches='tight',
                facecolor='white', edgecolor='none')

    # 同步导出 PDF（论文里 \includegraphics 不写后缀时优先匹配 PDF）
    fig.savefig(OUTPUT_DIR / 'fishbone_diagram.pdf',
                bbox_inches='tight', facecolor='white', edgecolor='none')

    plt.close(fig)
    print(f"  [OK] fishbone_diagram.png")


def generate_all():
    print("\n[鱼骨图] 开始生成...")
    ensure_output_dir()
    success = 0
    try:
        generate_fishbone_diagram()
        success += 1
    except Exception as exc:
        print(f"  [FAIL] generate_fishbone_diagram: {exc}")
    print(f"[鱼骨图] 完成: {success}/1")
    return success


if __name__ == '__main__':
    generate_all()
