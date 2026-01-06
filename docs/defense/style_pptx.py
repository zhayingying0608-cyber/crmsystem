#!/usr/bin/env python3
"""
美化 presentation.pptx：蓝白简洁风格
- 设置幻灯片背景为白色
- 标题使用深蓝色
- 正文使用深灰色
- 调整图片居中并适当缩放
"""

from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.util import Emu
from pptx.enum.text import PP_ALIGN
from pptx.enum.shapes import MSO_SHAPE_TYPE
import os

# 使用 pptx 内置的 RGBColor
from pptx.dml.color import RGBColor as RgbColor

# 颜色定义（蓝白简洁风格）
TITLE_COLOR = RgbColor(0x1a, 0x47, 0x8c)  # 深蓝色
BODY_COLOR = RgbColor(0x33, 0x33, 0x33)   # 深灰色
ACCENT_COLOR = RgbColor(0x2e, 0x75, 0xb6) # 浅蓝色

def set_slide_background_white(slide):
    """设置幻灯片背景为白色"""
    background = slide.background
    fill = background.fill
    fill.solid()
    fill.fore_color.rgb = RgbColor(0xff, 0xff, 0xff)

def style_text_frame(text_frame, color, font_size=None, bold=False):
    """统一设置文本框样式"""
    for paragraph in text_frame.paragraphs:
        for run in paragraph.runs:
            run.font.color.rgb = color
            run.font.name = "微软雅黑"
            if font_size:
                run.font.size = Pt(font_size)
            run.font.bold = bold

def process_slide(slide, slide_idx):
    """处理单个幻灯片"""
    # 设置白色背景
    set_slide_background_white(slide)
    
    for shape in slide.shapes:
        # 处理标题
        if shape.has_text_frame:
            if shape.is_placeholder:
                ph_type = shape.placeholder_format.type
                # 标题占位符
                if ph_type in [1, 3]:  # TITLE or CENTER_TITLE
                    style_text_frame(shape.text_frame, TITLE_COLOR, font_size=32, bold=True)
                # 副标题或正文
                elif ph_type in [2, 7]:  # BODY or SUBTITLE
                    style_text_frame(shape.text_frame, BODY_COLOR, font_size=18)
            else:
                # 普通文本框
                style_text_frame(shape.text_frame, BODY_COLOR, font_size=16)
        
        # 处理图片：调整大小和位置
        if shape.shape_type == 13:  # MSO_SHAPE_TYPE.PICTURE
            # 获取幻灯片尺寸
            slide_width = slide.part.package.presentation_part.presentation.slide_width
            slide_height = slide.part.package.presentation_part.presentation.slide_height
            
            # 计算最大图片尺寸（幻灯片宽度的60%，高度的50%）
            max_width = int(slide_width * 0.6)
            max_height = int(slide_height * 0.45)
            
            # 保持宽高比缩放
            img_width = shape.width
            img_height = shape.height
            
            ratio = min(max_width / img_width, max_height / img_height, 1.0)
            new_width = int(img_width * ratio)
            new_height = int(img_height * ratio)
            
            shape.width = new_width
            shape.height = new_height
            
            # 水平居中
            shape.left = int((slide_width - new_width) / 2)
            # 垂直位置：偏下方
            shape.top = int(slide_height * 0.45)

def main():
    input_path = "/Users/zhayingying/Desktop/毕设/crmsystem/docs/defense/presentation.pptx"
    output_path = "/Users/zhayingying/Desktop/毕设/crmsystem/docs/defense/presentation_styled.pptx"
    
    print(f"正在读取: {input_path}")
    prs = Presentation(input_path)
    
    print(f"共有 {len(prs.slides)} 张幻灯片，开始美化...")
    
    for idx, slide in enumerate(prs.slides):
        process_slide(slide, idx)
        print(f"  已处理幻灯片 {idx + 1}")
    
    print(f"保存到: {output_path}")
    prs.save(output_path)
    print("完成！")

if __name__ == "__main__":
    main()
