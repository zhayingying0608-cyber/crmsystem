"""
UML 图表批量生成主入口

作者: ziye
日期: 2026-03-10

使用方法:
    cd Graduation_Design/scripts
    python generate_all.py
"""

import time
import sys
import os

# 确保脚本目录在 Python 路径中
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from config import ensure_output_dir


def main():
    """主入口：依次生成所有 UML 图表"""
    start_time = time.time()
    total_success = 0

    # 9 用例 + 9 类 + 9 顺序 + (9+1 总览) 活动 + 1 系统用例
    # + 4 系统设计 + 2 领域(model + 类图) + 1 鱼骨图 + 5 第5/6章 = 50
    total_expected = 9 + 9 + 9 + 10 + 1 + 4 + 2 + 1 + 5

    print("=" * 50)
    print("  UML 图表批量生成工具（StarUML 黑白风）")
    print("=" * 50)

    ensure_output_dir()

    # 1. 模块用例图（9）
    try:
        from use_case_diagrams import generate_all as gen_use_case
        total_success += gen_use_case()
    except Exception as e:
        print(f"[ERROR] 用例图生成失败: {e}")

    # 2. 类图（9）
    try:
        from class_diagrams import generate_all as gen_class
        total_success += gen_class()
    except Exception as e:
        print(f"[ERROR] 类图生成失败: {e}")

    # 3. 顺序图（9）
    try:
        from sequence_diagrams import generate_all as gen_sequence
        total_success += gen_sequence()
    except Exception as e:
        print(f"[ERROR] 顺序图生成失败: {e}")

    # 4. 活动图（9）
    try:
        from activity_diagrams import generate_all as gen_activity
        total_success += gen_activity()
    except Exception as e:
        print(f"[ERROR] 活动图生成失败: {e}")

    # 5. 系统总体用例图（1）
    try:
        from system_use_case import generate_system_use_case
        generate_system_use_case()
        total_success += 1
    except Exception as e:
        print(f"[ERROR] 系统用例图生成失败: {e}")

    # 6. 系统设计图（4）
    try:
        from system_design_diagrams import generate_all as gen_sd
        total_success += gen_sd()
    except Exception as e:
        print(f"[ERROR] 系统设计图生成失败: {e}")

    # 7. 领域模型图 + 领域类图（2）
    try:
        from domain_model import generate_all as gen_domain
        total_success += gen_domain()
    except Exception as e:
        print(f"[ERROR] 领域模型图生成失败: {e}")

    # 7.5 业务痛点鱼骨图（1）
    try:
        from fishbone_diagram import generate_all as gen_fishbone
        total_success += gen_fishbone()
    except Exception as e:
        print(f"[ERROR] 鱼骨图生成失败: {e}")

    # 8. 第 5/6 章流程图（5）
    try:
        from chapter5_6_diagrams import generate_all as gen_56
        total_success += gen_56()
    except Exception as e:
        print(f"[ERROR] 第5/6章图生成失败: {e}")

    elapsed = time.time() - start_time

    print("\n" + "=" * 50)
    print(f"  生成完成: {total_success}/{total_expected} 张图表")
    print(f"  耗时: {elapsed:.1f} 秒")
    if total_success == total_expected:
        print("  状态: ALL PASS")
    else:
        print(f"  状态: {total_expected - total_success} 张失败")
    print("=" * 50)

    return 0 if total_success == total_expected else 1


if __name__ == '__main__':
    sys.exit(main())
