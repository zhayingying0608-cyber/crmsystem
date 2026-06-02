import React from 'react';

interface LabeledFilterItemProps {
  label: string;
  children: React.ReactNode;
  minWidth?: number;
}

/**
 * 统一列表页筛选项结构，避免出现只有输入框/下拉框、没有语义标题的筛选控件。
 */
const LabeledFilterItem: React.FC<LabeledFilterItemProps> = ({
  label,
  children,
  minWidth = 180,
}) => {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        minWidth,
      }}
    >
      <span style={{ whiteSpace: 'nowrap', color: '#52525b' }}>{label}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        {children}
      </div>
    </div>
  );
};

export default LabeledFilterItem;
