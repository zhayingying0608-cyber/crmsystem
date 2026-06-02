import React from 'react';
import { Tooltip } from 'antd';

interface EllipsisTextCellProps {
  text?: React.ReactNode;
  width?: string | number;
  color?: string;
  fontWeight?: React.CSSProperties['fontWeight'];
}

/**
 * 统一表格长文本单元格，避免列宽过窄时把中文一字一行竖着排。
 */
const EllipsisTextCell: React.FC<EllipsisTextCellProps> = ({
  text,
  width = '100%',
  color = 'inherit',
  fontWeight = 400,
}) => {
  const content = text === undefined || text === null || text === '' ? '-' : text;

  return (
    <Tooltip title={content}>
      <div
        style={{
          width,
          minWidth: 0,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          color,
          fontWeight,
        }}
      >
        {content}
      </div>
    </Tooltip>
  );
};

export default EllipsisTextCell;
