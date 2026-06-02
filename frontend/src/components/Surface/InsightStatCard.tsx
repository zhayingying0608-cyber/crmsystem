import React from 'react';
import { Card } from 'antd';
import { accents, shadcnPalette } from '../../theme/shadcnTheme';

type AccentKey = keyof typeof accents;

interface InsightStatCardProps {
  accent?: AccentKey;
  label: string;
  value: React.ReactNode;
  suffix?: string;
  icon?: React.ReactNode;
  helper?: React.ReactNode;
}

/**
 * 统一分析页 KPI 卡，替代各页面各自绘制的大渐变统计块。
 */
const InsightStatCard: React.FC<InsightStatCardProps> = ({
  accent = 'violet',
  label,
  value,
  suffix,
  icon,
  helper,
}) => {
  const tone = accents[accent];

  return (
    <Card
      bordered={false}
      style={{
        borderRadius: 12,
        border: `1px solid ${tone.ring}`,
        background: `linear-gradient(180deg, ${tone.soft} 0%, ${shadcnPalette.background} 100%)`,
      }}
      styles={{ body: { padding: '20px 22px' } }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ color: shadcnPalette.mutedForeground, fontSize: 13, marginBottom: 8 }}>
            {label}
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              gap: 6,
              color: shadcnPalette.foreground,
              fontSize: 28,
              fontWeight: 700,
              letterSpacing: '-0.03em',
              fontVariantNumeric: 'tabular-nums',
              lineHeight: 1.1,
            }}
          >
            {value}
            {suffix && (
              <span style={{ fontSize: 13, fontWeight: 500, color: shadcnPalette.mutedForeground }}>
                {suffix}
              </span>
            )}
          </div>
          {helper && (
            <div style={{ marginTop: 8, color: shadcnPalette.mutedForeground, fontSize: 12 }}>
              {helper}
            </div>
          )}
        </div>
        {icon && (
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: tone.gradient,
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 20,
              flexShrink: 0,
              boxShadow: `0 10px 24px -12px ${tone.base}`,
            }}
          >
            {icon}
          </div>
        )}
      </div>
    </Card>
  );
};

export default InsightStatCard;
