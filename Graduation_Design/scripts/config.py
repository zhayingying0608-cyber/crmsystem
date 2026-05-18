"""
全局配置文件 - UML 图表生成样式配置（StarUML 黑白手绘风格）

作者: ziye
日期: 2026-03-10
"""

import os
from pathlib import Path

# matplotlib font cache 目录（必须在 import matplotlib 之前设置，否则每次
# 在沙箱环境会重建 font cache，import 耗时 ~14s 且每次都要重新扫描字体）
_MPL_CACHE = Path(__file__).parent / '.mpl_cache'
_MPL_CACHE.mkdir(parents=True, exist_ok=True)
os.environ.setdefault('MPLCONFIGDIR', str(_MPL_CACHE))

# ============================================================
# 黑白配色（学校要求 StarUML 风格，全部 #000 / #FFF）
# ============================================================
PRIMARY_COLOR = '#000000'
SECONDARY_COLOR = '#FFFFFF'
TEXT_COLOR = '#000000'
BORDER_COLOR = '#000000'

# ============================================================
# 字体配置（多平台 fallback，避免在 Linux/Windows 上丢字）
# ============================================================
FONT_NAME = 'Songti SC'  # 优先与论文正文接近的宋体
FONT_FALLBACK = [
    'Songti SC', 'STSong', 'SimSun', 'Noto Serif CJK SC',
    'Source Han Serif SC', 'STHeiti', 'PingFang SC', 'Heiti SC',
    'Hiragino Sans GB', 'Microsoft YaHei', 'SimHei',
    'WenQuanYi Zen Hei', 'Arial Unicode MS', 'sans-serif'
]

FONT_SIZE_TITLE = 28
FONT_SIZE_NORMAL = 18
FONT_SIZE_SMALL = 15

# ============================================================
# 图片配置
# ============================================================
DPI = 420
FIGURE_WIDTH = 13.5
FIGURE_HEIGHT = 9.2

# ============================================================
# 路径配置
# ============================================================
SCRIPT_DIR = Path(__file__).parent
OUTPUT_DIR = SCRIPT_DIR.parent / 'images'

# ============================================================
# Graphviz 配置
# ============================================================
GRAPHVIZ_ENGINE = 'dot'
GRAPHVIZ_FORMAT = 'pdf'  # 矢量 PDF，论文中 \includegraphics 不写后缀自动找
GRAPHVIZ_DPI = '420'

# ============================================================
# 模块列表
# ============================================================
MODULES = [
    'customer', 'order', 'product', 'inventory', 'contract',
    'opportunity', 'approval', 'task', 'analytics'
]

MODULE_NAMES = {
    'customer': '客户管理',
    'order': '订单管理',
    'product': '产品管理',
    'inventory': '库存管理',
    'contract': '合同管理',
    'opportunity': '销售机会',
    'approval': '审批管理',
    'task': '任务管理',
    'analytics': '数据分析',
}


# ============================================================
# 工具函数
# ============================================================
def ensure_output_dir():
    """确保输出目录存在"""
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    return OUTPUT_DIR


def get_output_path(module_name, diagram_type):
    """
    获取输出文件路径

    Args:
        module_name: 模块名称（如 'customer'）
        diagram_type: 图表类型（'use_case', 'sequence', 'activity', 'class'）

    Returns:
        完整的输出文件路径（含 .png 后缀）
    """
    ensure_output_dir()
    filename = f"{module_name}_{diagram_type}.png"
    return OUTPUT_DIR / filename


def get_render_stem(output_path):
    """从带 .png 的路径返回 Graphviz render 用的 stem（去后缀）。"""
    return str(Path(output_path).with_suffix(''))


def setup_matplotlib():
    """配置 matplotlib 中文字体和样式"""
    import matplotlib.pyplot as plt

    plt.rcParams['font.family'] = 'serif'
    plt.rcParams['font.serif'] = FONT_FALLBACK
    plt.rcParams['axes.unicode_minus'] = False
    plt.rcParams['figure.dpi'] = DPI
    plt.rcParams['savefig.dpi'] = DPI
    plt.rcParams['figure.figsize'] = (FIGURE_WIDTH, FIGURE_HEIGHT)
    plt.rcParams['font.size'] = FONT_SIZE_NORMAL
    plt.rcParams['axes.titlesize'] = FONT_SIZE_TITLE
    plt.rcParams['axes.labelsize'] = FONT_SIZE_NORMAL
    plt.rcParams['xtick.labelsize'] = FONT_SIZE_SMALL
    plt.rcParams['ytick.labelsize'] = FONT_SIZE_SMALL
    plt.rcParams['legend.fontsize'] = FONT_SIZE_SMALL
    plt.rcParams['figure.titlesize'] = FONT_SIZE_TITLE
