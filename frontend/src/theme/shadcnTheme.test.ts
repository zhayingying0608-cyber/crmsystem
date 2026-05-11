// 验证 shadcn × Violet 主题 token 与设计规范一致
import { describe, it, expect } from 'vitest';
import shadcnTheme, {
  shadcnPalette,
  shadcnRadius,
  shadcnFontFamily,
  accents,
  chartPalette,
} from './shadcnTheme';

describe('shadcnTheme', () => {
  it('中性 zinc 调色板正确', () => {
    expect(shadcnPalette.background).toBe('#ffffff');
    expect(shadcnPalette.foreground).toBe('#09090b');
    expect(shadcnPalette.border).toBe('#e4e4e7');
    expect(shadcnPalette.muted).toBe('#f4f4f5');
    expect(shadcnPalette.mutedForeground).toBe('#71717a');
  });

  it('主色升级为 Violet (#7c3aed)，且 ink 仍保留为近黑', () => {
    expect(shadcnPalette.primary).toBe('#7c3aed');
    expect(shadcnPalette.primaryHover).toBe('#6d28d9');
    expect(shadcnPalette.ink).toBe('#09090b');
  });

  it('圆角层级符合 shadcn 规范 (4 / 8 / 12)', () => {
    expect(shadcnRadius.sm).toBe(4);
    expect(shadcnRadius.base).toBe(8);
    expect(shadcnRadius.lg).toBe(12);
  });

  it('使用 Inter 作为首选字体', () => {
    expect(shadcnFontFamily.startsWith("'Inter'")).toBe(true);
  });

  it('antd token 中主色 / hover / 圆角 / 字体已与 Violet 主题对齐', () => {
    expect(shadcnTheme.token?.colorPrimary).toBe('#7c3aed');
    expect(shadcnTheme.token?.colorPrimaryHover).toBe('#6d28d9');
    expect(shadcnTheme.token?.borderRadius).toBe(8);
    expect(shadcnTheme.token?.borderRadiusLG).toBe(12);
    expect(shadcnTheme.token?.fontFamily).toContain('Inter');
    expect(shadcnTheme.token?.colorBgContainer).toBe('#ffffff');
    expect(shadcnTheme.token?.colorBorder).toBe('#e4e4e7');
  });

  it('Button 组件保留扁平阴影规则（去除 antd 默认阴影）', () => {
    expect(shadcnTheme.components?.Button?.primaryShadow).toBe('none');
    expect(shadcnTheme.components?.Button?.defaultShadow).toBe('none');
    expect(shadcnTheme.components?.Button?.colorPrimary).toBe('#7c3aed');
  });

  it('Menu 组件 hover/selected 使用 violet soft 背景 + violet deep 文字', () => {
    expect(shadcnTheme.components?.Menu?.itemHoverBg).toBe(shadcnPalette.muted);
    expect(shadcnTheme.components?.Menu?.itemSelectedBg).toBe(accents.violet.soft);
    expect(shadcnTheme.components?.Menu?.itemSelectedColor).toBe(accents.violet.deep);
  });

  it('Tabs / Pagination / Switch 等控件主色统一为 Violet', () => {
    expect(shadcnTheme.components?.Tabs?.inkBarColor).toBe(shadcnPalette.primary);
    expect(shadcnTheme.components?.Pagination?.itemActiveBg).toBe(shadcnPalette.primary);
    expect(shadcnTheme.components?.Switch?.colorPrimary).toBe(shadcnPalette.primary);
    expect(shadcnTheme.components?.Checkbox?.colorPrimary).toBe(shadcnPalette.primary);
    expect(shadcnTheme.components?.Radio?.colorPrimary).toBe(shadcnPalette.primary);
  });

  it('Layout 侧栏与顶栏使用白底 + muted 主体背景', () => {
    expect(shadcnTheme.components?.Layout?.siderBg).toBe(shadcnPalette.background);
    expect(shadcnTheme.components?.Layout?.headerBg).toBe(shadcnPalette.background);
    expect(shadcnTheme.components?.Layout?.bodyBg).toBe(shadcnPalette.muted);
  });

  it('未使用 Ant Design 默认蓝色 #1677ff/#1890ff 作为主色', () => {
    expect(shadcnTheme.token?.colorPrimary).not.toBe('#1677ff');
    expect(shadcnTheme.token?.colorPrimary).not.toBe('#1890ff');
  });

  describe('多色 accent 调色板', () => {
    it('包含至少 6 个语义色 (violet/indigo/blue/emerald/amber/rose)', () => {
      const requiredKeys = ['violet', 'indigo', 'blue', 'emerald', 'amber', 'rose'];
      for (const k of requiredKeys) {
        expect(accents[k]).toBeDefined();
        expect(accents[k].base).toMatch(/^#[0-9a-f]{6}$/i);
        expect(accents[k].soft).toMatch(/^#[0-9a-f]{6}$/i);
        expect(accents[k].deep).toMatch(/^#[0-9a-f]{6}$/i);
        expect(accents[k].gradient).toContain('linear-gradient');
      }
    });

    it('每个 accent 都自带半透明 ring 描边色', () => {
      Object.values(accents).forEach((a) => {
        expect(a.ring).toMatch(/rgba\(/);
      });
    });
  });

  it('chartPalette 至少 6 色，避免重复', () => {
    expect(chartPalette.length).toBeGreaterThanOrEqual(6);
    const unique = new Set(chartPalette);
    expect(unique.size).toBe(chartPalette.length);
  });
});
