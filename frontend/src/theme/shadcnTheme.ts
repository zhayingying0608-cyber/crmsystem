// shadcn-inspired Ant Design theme tokens.
// 在中性 zinc 体系上引入 Violet 作为主点缀色，并提供一组协调的 accent 调色板，
// 用于 KPI 卡片、图表、徽章等位置形成层次与节奏感。
import type { ThemeConfig } from 'antd';
import { theme as antdTheme } from 'antd';

// shadcn 设计语言中的语义色 (HSL → HEX)
export const shadcnPalette = {
  background: '#ffffff',
  foreground: '#09090b', // zinc-950
  muted: '#f4f4f5', // zinc-100
  mutedForeground: '#71717a', // zinc-500
  border: '#e4e4e7', // zinc-200
  input: '#e4e4e7',
  // ↓ Violet 主点缀色（参考 shadcn/ui Violet 主题）
  primary: '#7c3aed', // violet-600
  primaryHover: '#6d28d9', // violet-700
  primaryForeground: '#fafafa',
  ring: 'rgba(124, 58, 237, 0.45)',
  // 中性 ink（用于纯黑文字、深色块）
  ink: '#09090b',
  inkForeground: '#fafafa',
  secondary: '#f4f4f5',
  accent: '#f4f4f5',
  destructive: '#ef4444',
  success: '#10b981',
  warning: '#f59e0b',
  info: '#3b82f6',
  card: '#ffffff',
  popover: '#ffffff',
} as const;

// 多色 accent 调色板：每个色系包含 base / soft（背景）/ deep（文字）/ ring（描边）
// 参考 Tailwind 500/100/700 三个层级，保证可读性与对比度
export interface AccentColor {
  name: string;
  base: string; // 主色
  soft: string; // 浅底
  deep: string; // 深色文字
  ring: string; // 半透明描边
  gradient: string; // 同色相渐变
}

export const accents: Record<string, AccentColor> = {
  violet: {
    name: 'violet',
    base: '#7c3aed',
    soft: '#f5f3ff',
    deep: '#5b21b6',
    ring: 'rgba(124, 58, 237, 0.18)',
    gradient: 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)',
  },
  indigo: {
    name: 'indigo',
    base: '#4f46e5',
    soft: '#eef2ff',
    deep: '#3730a3',
    ring: 'rgba(79, 70, 229, 0.18)',
    gradient: 'linear-gradient(135deg, #6366f1 0%, #4338ca 100%)',
  },
  blue: {
    name: 'blue',
    base: '#2563eb',
    soft: '#eff6ff',
    deep: '#1d4ed8',
    ring: 'rgba(37, 99, 235, 0.18)',
    gradient: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
  },
  emerald: {
    name: 'emerald',
    base: '#10b981',
    soft: '#ecfdf5',
    deep: '#047857',
    ring: 'rgba(16, 185, 129, 0.18)',
    gradient: 'linear-gradient(135deg, #34d399 0%, #059669 100%)',
  },
  amber: {
    name: 'amber',
    base: '#f59e0b',
    soft: '#fffbeb',
    deep: '#b45309',
    ring: 'rgba(245, 158, 11, 0.18)',
    gradient: 'linear-gradient(135deg, #fbbf24 0%, #d97706 100%)',
  },
  rose: {
    name: 'rose',
    base: '#f43f5e',
    soft: '#fff1f2',
    deep: '#be123c',
    ring: 'rgba(244, 63, 94, 0.18)',
    gradient: 'linear-gradient(135deg, #fb7185 0%, #e11d48 100%)',
  },
  cyan: {
    name: 'cyan',
    base: '#06b6d4',
    soft: '#ecfeff',
    deep: '#0e7490',
    ring: 'rgba(6, 182, 212, 0.18)',
    gradient: 'linear-gradient(135deg, #22d3ee 0%, #0891b2 100%)',
  },
};

// 图表统一使用的多色调色板（按观感节奏排列）
export const chartPalette = [
  accents.violet.base,
  accents.blue.base,
  accents.emerald.base,
  accents.amber.base,
  accents.rose.base,
  accents.cyan.base,
  accents.indigo.base,
  '#a855f7', // purple-500
  '#14b8a6', // teal-500
  '#f97316', // orange-500
];

export const shadcnRadius = {
  sm: 4,
  base: 8,
  lg: 12,
} as const;

export const shadcnFontFamily =
  "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Helvetica Neue', Arial, 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif";

export const shadcnTheme: ThemeConfig = {
  algorithm: antdTheme.defaultAlgorithm,
  cssVar: true,
  hashed: true,
  token: {
    colorPrimary: shadcnPalette.primary,
    colorPrimaryHover: shadcnPalette.primaryHover,
    colorPrimaryActive: shadcnPalette.primaryHover,
    colorInfo: shadcnPalette.info,
    colorSuccess: shadcnPalette.success,
    colorWarning: shadcnPalette.warning,
    colorError: shadcnPalette.destructive,
    colorTextBase: shadcnPalette.foreground,
    colorBgBase: shadcnPalette.background,
    colorBgContainer: shadcnPalette.card,
    colorBgLayout: shadcnPalette.muted,
    colorBorder: shadcnPalette.border,
    colorBorderSecondary: shadcnPalette.border,
    colorTextSecondary: shadcnPalette.mutedForeground,
    colorTextTertiary: shadcnPalette.mutedForeground,
    colorTextPlaceholder: shadcnPalette.mutedForeground,
    borderRadius: shadcnRadius.base,
    borderRadiusLG: shadcnRadius.lg,
    borderRadiusSM: shadcnRadius.sm,
    borderRadiusXS: shadcnRadius.sm,
    fontFamily: shadcnFontFamily,
    fontSize: 14,
    lineHeight: 1.5,
    controlHeight: 36,
    controlHeightSM: 30,
    controlHeightLG: 40,
    boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
    boxShadowSecondary:
      '0 4px 6px -1px rgba(0, 0, 0, 0.06), 0 2px 4px -2px rgba(0, 0, 0, 0.04)',
    boxShadowTertiary: '0 1px 2px 0 rgba(0, 0, 0, 0.03)',
    wireframe: false,
  },
  components: {
    Layout: {
      headerBg: shadcnPalette.background,
      headerHeight: 56,
      headerPadding: '0 24px',
      siderBg: shadcnPalette.background,
      bodyBg: shadcnPalette.muted,
      triggerBg: shadcnPalette.muted,
      triggerColor: shadcnPalette.foreground,
    },
    Menu: {
      itemBg: 'transparent',
      subMenuItemBg: 'transparent',
      itemColor: shadcnPalette.foreground,
      itemHoverColor: shadcnPalette.foreground,
      itemHoverBg: shadcnPalette.muted,
      itemSelectedBg: accents.violet.soft,
      itemSelectedColor: accents.violet.deep,
      itemActiveBg: accents.violet.soft,
      itemBorderRadius: shadcnRadius.base,
      itemMarginInline: 8,
      itemHeight: 36,
      iconSize: 16,
      collapsedIconSize: 16,
      groupTitleColor: shadcnPalette.mutedForeground,
    },
    Button: {
      borderRadius: shadcnRadius.base,
      controlHeight: 36,
      paddingInline: 16,
      fontWeight: 500,
      defaultBg: shadcnPalette.background,
      defaultColor: shadcnPalette.foreground,
      defaultBorderColor: shadcnPalette.border,
      primaryShadow: 'none',
      defaultShadow: 'none',
      dangerShadow: 'none',
      colorPrimary: shadcnPalette.primary,
      colorPrimaryHover: shadcnPalette.primaryHover,
    },
    Card: {
      borderRadiusLG: shadcnRadius.lg,
      headerBg: 'transparent',
      headerFontSize: 16,
      headerFontSizeSM: 14,
      paddingLG: 24,
      colorBorderSecondary: shadcnPalette.border,
      boxShadowTertiary: '0 1px 2px 0 rgba(0, 0, 0, 0.04)',
    },
    Input: {
      controlHeight: 36,
      borderRadius: shadcnRadius.base,
      activeBorderColor: shadcnPalette.primary,
      hoverBorderColor: shadcnPalette.primary,
      activeShadow: '0 0 0 3px rgba(124, 58, 237, 0.18)',
    },
    Select: {
      controlHeight: 36,
      borderRadius: shadcnRadius.base,
      optionSelectedBg: accents.violet.soft,
      optionSelectedColor: accents.violet.deep,
      optionActiveBg: shadcnPalette.muted,
    },
    Table: {
      headerBg: shadcnPalette.muted,
      headerColor: shadcnPalette.mutedForeground,
      headerSplitColor: 'transparent',
      borderColor: shadcnPalette.border,
      rowHoverBg: shadcnPalette.muted,
      cellPaddingBlock: 12,
      cellPaddingInline: 16,
      headerBorderRadius: shadcnRadius.base,
    },
    Tabs: {
      itemColor: shadcnPalette.mutedForeground,
      itemHoverColor: shadcnPalette.foreground,
      itemSelectedColor: shadcnPalette.primary,
      inkBarColor: shadcnPalette.primary,
      titleFontSize: 14,
    },
    Tag: {
      borderRadiusSM: shadcnRadius.sm,
      defaultBg: shadcnPalette.muted,
      defaultColor: shadcnPalette.foreground,
    },
    Modal: {
      borderRadiusLG: shadcnRadius.lg,
      paddingLG: 24,
      titleFontSize: 16,
      headerBg: shadcnPalette.background,
      contentBg: shadcnPalette.background,
      footerBg: 'transparent',
    },
    Drawer: {
      colorBgElevated: shadcnPalette.background,
      paddingLG: 24,
    },
    Form: {
      labelColor: shadcnPalette.foreground,
      labelFontSize: 14,
      itemMarginBottom: 20,
      verticalLabelPadding: '0 0 6px',
    },
    Tooltip: {
      colorBgSpotlight: shadcnPalette.foreground,
      colorTextLightSolid: shadcnPalette.primaryForeground,
      borderRadius: shadcnRadius.sm,
      fontSize: 12,
    },
    Dropdown: {
      borderRadiusLG: shadcnRadius.base,
      paddingBlock: 6,
      controlPaddingHorizontal: 12,
    },
    Notification: {
      borderRadiusLG: shadcnRadius.lg,
    },
    Message: {
      borderRadiusLG: shadcnRadius.base,
    },
    Pagination: {
      itemActiveBg: shadcnPalette.primary,
      itemBg: shadcnPalette.background,
      borderRadius: shadcnRadius.base,
    },
    Progress: {
      defaultColor: shadcnPalette.primary,
      remainingColor: shadcnPalette.muted,
    },
    Divider: {
      colorSplit: shadcnPalette.border,
    },
    Avatar: {
      borderRadius: shadcnRadius.base,
      colorTextPlaceholder: shadcnPalette.mutedForeground,
    },
    Switch: {
      colorPrimary: shadcnPalette.primary,
      colorPrimaryHover: shadcnPalette.primaryHover,
    },
    Radio: {
      colorPrimary: shadcnPalette.primary,
    },
    Checkbox: {
      colorPrimary: shadcnPalette.primary,
    },
    Slider: {
      colorPrimary: shadcnPalette.primary,
      colorPrimaryBorder: shadcnPalette.primary,
    },
  },
};

export default shadcnTheme;
