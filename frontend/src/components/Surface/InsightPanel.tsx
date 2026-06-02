import React from 'react';
import { Card } from 'antd';
import { shadcnPalette } from '../../theme/shadcnTheme';

interface InsightPanelProps {
  title: React.ReactNode;
  children: React.ReactNode;
  loading?: boolean;
  extra?: React.ReactNode;
  style?: React.CSSProperties;
}

/**
 * 统一分析内容卡，用于图表、表格和详情区，保证标题区与容器密度一致。
 */
const InsightPanel: React.FC<InsightPanelProps> = ({
  title,
  children,
  loading = false,
  extra,
  style,
}) => {
  return (
    <Card
      title={title}
      extra={extra}
      bordered={false}
      loading={loading}
      style={{
        borderRadius: 12,
        border: `1px solid ${shadcnPalette.border}`,
        ...style,
      }}
      styles={{
        header: {
          borderBottom: `1px solid ${shadcnPalette.border}`,
          paddingBottom: 12,
          marginBottom: 4,
        },
        body: {
          paddingTop: 18,
        },
      }}
    >
      {children}
    </Card>
  );
};

export default InsightPanel;
