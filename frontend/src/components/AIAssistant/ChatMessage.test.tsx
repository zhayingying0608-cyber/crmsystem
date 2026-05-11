// ChatMessage shadcn × Violet 风格回归测试
import React from 'react';
import { describe, it, expect } from 'vitest';
import { renderWithProviders, screen } from '../../test/utils';
import ChatMessage from './ChatMessage';
import { accents } from '../../theme/shadcnTheme';

describe('ChatMessage (shadcn × Violet)', () => {
  it('用户消息使用 Violet 主色背景 + 白字 + 阴影', () => {
    const { container } = renderWithProviders(
      <ChatMessage role="user" content="你好" />
    );
    const bubble = container.querySelector('div > div:nth-child(2)');
    expect(bubble).not.toBeNull();
    const style = (bubble as HTMLElement).style;
    // backgroundColor fallback = violet base #7c3aed → rgb(124, 58, 237)
    expect(style.backgroundColor).toContain('rgb(124, 58, 237)');
    // 文字为白色
    expect(style.color).toMatch(/rgb\(255,\s*255,\s*255\)|white/i);
    // 包含主色渐变（design 点缀）
    expect(style.background).toContain('linear-gradient');
    // 不再是黑色 #09090b
    expect(style.backgroundColor).not.toContain('rgb(9, 9, 11)');
    expect(accents.violet.base).toBe('#7c3aed');
  });

  it('助手消息使用 muted 浅灰底 + 中性边框', () => {
    const { container } = renderWithProviders(
      <ChatMessage role="assistant" content="**hi**" />
    );
    const bubble = container.querySelector('div > div:nth-child(2)');
    expect(bubble).not.toBeNull();
    const style = (bubble as HTMLElement).style;
    expect(style.backgroundColor).toContain('rgb(244, 244, 245)');
    expect(style.border).toContain('rgb(228, 228, 231)');
  });

  it('loading 态显示 "思考中..." 文案', () => {
    renderWithProviders(<ChatMessage role="assistant" content="" loading />);
    expect(screen.getByText('思考中...')).toBeInTheDocument();
  });
});
