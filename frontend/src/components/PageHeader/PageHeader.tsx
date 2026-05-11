// 业务页面统一页头：pill + 渐变标题 + subtitle + 可选 actions + 可选 mini KPI 槽位
// 接入方式：在每个业务页面 return 的最顶部加一行 <PageHeader pill title subtitle accent />
// 不带 stats / actions 时只渲染标题区，对原页面侵入最小
import React from 'react';
import { accents, shadcnPalette, AccentColor } from '../../theme/shadcnTheme';

export type AccentKey = keyof typeof accents;

export interface PageHeaderStat {
  label: string;
  value: React.ReactNode;
  suffix?: string;
  accent?: AccentKey;
  icon?: React.ReactNode;
  trend?: { value: number; positive?: boolean };
}

export interface PageHeaderProps {
  /** 主标题，例如 "客户管理" */
  title: string;
  /** 副标题，描述页面用途 */
  subtitle?: string;
  /** 顶部 pill 标签（小写英文，例如 "Customers"），用于品牌节奏 */
  pill?: string;
  /** pill 前的 icon */
  pillIcon?: React.ReactNode;
  /** 主标题渐变后缀（例如 "· Customer Management"） */
  gradientSuffix?: string;
  /** 主色色系 */
  accent?: AccentKey;
  /** 右上角 actions 区（按钮组等） */
  actions?: React.ReactNode;
  /** 顶部 breadcrumb */
  breadcrumb?: React.ReactNode;
  /** 可选 mini-KPI 卡片组（4 张为佳） */
  stats?: PageHeaderStat[];
  /** 是否显示底部分隔线（默认 true） */
  divider?: boolean;
  style?: React.CSSProperties;
  className?: string;
}

const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  subtitle,
  pill,
  pillIcon,
  gradientSuffix,
  accent = 'violet',
  actions,
  breadcrumb,
  stats,
  divider = true,
  style,
  className,
}) => {
  const a: AccentColor = accents[accent] || accents.violet;

  return (
    <div
      data-testid="page-header"
      className={className}
      style={{
        marginBottom: 20,
        paddingBottom: divider ? 20 : 0,
        borderBottom: divider ? `1px solid ${shadcnPalette.border}` : 'none',
        ...style,
      }}
    >
      {breadcrumb && (
        <div data-testid="page-header-breadcrumb" style={{ marginBottom: 8 }}>
          {breadcrumb}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ minWidth: 0, flex: 1 }}>
          {pill && (
            <div
              data-testid="page-header-pill"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '3px 10px',
                borderRadius: 999,
                background: a.soft,
                color: a.deep,
                border: `1px solid ${a.ring}`,
                fontSize: 11.5,
                fontWeight: 600,
                marginBottom: 8,
                letterSpacing: '0.02em',
              }}
            >
              {pillIcon}
              {pill}
            </div>
          )}
          <h2
            data-testid="page-header-title"
            style={{
              fontSize: 24,
              fontWeight: 700,
              color: shadcnPalette.foreground,
              margin: 0,
              letterSpacing: '-0.02em',
              lineHeight: 1.2,
            }}
          >
            {title}
            {gradientSuffix && (
              <span style={{ marginLeft: 8 }} className="text-gradient-violet">
                {gradientSuffix}
              </span>
            )}
          </h2>
          {subtitle && (
            <div
              data-testid="page-header-subtitle"
              style={{
                color: shadcnPalette.mutedForeground,
                fontSize: 13,
                marginTop: 4,
                lineHeight: 1.6,
              }}
            >
              {subtitle}
            </div>
          )}
        </div>
        {actions && (
          <div
            data-testid="page-header-actions"
            style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}
          >
            {actions}
          </div>
        )}
      </div>

      {stats && stats.length > 0 && (
        <div
          data-testid="page-header-stats"
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${Math.min(stats.length, 4)}, minmax(0, 1fr))`,
            gap: 12,
            marginTop: 16,
          }}
        >
          {stats.map((s, i) => {
            const sa = accents[s.accent || 'violet'];
            return (
              <div
                key={`${s.label}-${i}`}
                data-testid={`page-header-stat-${i}`}
                style={{
                  position: 'relative',
                  background: shadcnPalette.background,
                  border: `1px solid ${shadcnPalette.border}`,
                  borderRadius: 10,
                  padding: '12px 14px',
                  overflow: 'hidden',
                  transition: 'border-color 160ms ease, box-shadow 160ms ease',
                }}
              >
                <div
                  aria-hidden
                  style={{
                    position: 'absolute',
                    inset: '0 0 auto 0',
                    height: 2,
                    background: sa.gradient,
                  }}
                />
                <div
                  aria-hidden
                  style={{
                    position: 'absolute',
                    right: -30,
                    bottom: -30,
                    width: 90,
                    height: 90,
                    borderRadius: '50%',
                    background: sa.base,
                    opacity: 0.06,
                    filter: 'blur(8px)',
                    pointerEvents: 'none',
                  }}
                />
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    color: shadcnPalette.mutedForeground,
                    fontSize: 12,
                    fontWeight: 500,
                    marginTop: 2,
                    marginBottom: 4,
                  }}
                >
                  <span>{s.label}</span>
                  {s.icon && (
                    <span
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: 6,
                        background: sa.soft,
                        color: sa.deep,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 11,
                      }}
                    >
                      {s.icon}
                    </span>
                  )}
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    gap: 6,
                    color: shadcnPalette.foreground,
                    fontSize: 20,
                    fontWeight: 700,
                    letterSpacing: '-0.02em',
                    fontVariantNumeric: 'tabular-nums',
                    position: 'relative',
                  }}
                >
                  {s.value}
                  {s.suffix && (
                    <span style={{ fontSize: 12, fontWeight: 400, color: shadcnPalette.mutedForeground }}>
                      {s.suffix}
                    </span>
                  )}
                  {s.trend && (
                    <span
                      style={{
                        marginLeft: 'auto',
                        fontSize: 11,
                        fontWeight: 600,
                        color: s.trend.positive
                          ? accents.emerald.deep
                          : accents.rose.deep,
                        background: s.trend.positive
                          ? accents.emerald.soft
                          : accents.rose.soft,
                        padding: '1px 6px',
                        borderRadius: 999,
                      }}
                    >
                      {s.trend.positive ? '↑' : '↓'} {Math.abs(s.trend.value).toFixed(1)}%
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default PageHeader;
