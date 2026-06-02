import React from 'react';
import { Modal, Typography } from 'antd';
import { shadcnPalette } from '../../theme/shadcnTheme';

const { Paragraph } = Typography;

interface StandardFormModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  width?: number;
  confirmLoading?: boolean;
  onOk: () => void;
  onCancel: () => void;
  children: React.ReactNode;
}

/**
 * 统一表单弹窗壳，避免各业务页继续使用原始标题 + 直铺字段的旧式 Modal。
 */
const StandardFormModal: React.FC<StandardFormModalProps> = ({
  open,
  title,
  subtitle,
  width = 720,
  confirmLoading = false,
  onOk,
  onCancel,
  children,
}) => {
  return (
    <Modal
      title={null}
      open={open}
      onOk={onOk}
      onCancel={onCancel}
      width={width}
      confirmLoading={confirmLoading}
      styles={{
        body: { paddingTop: 20 },
      }}
    >
      <div style={{ marginBottom: 20 }}>
        <div
          style={{
            fontSize: 20,
            fontWeight: 700,
            color: shadcnPalette.foreground,
            letterSpacing: '-0.02em',
          }}
        >
          {title}
        </div>
        {subtitle && (
          <Paragraph
            style={{
              margin: '6px 0 0',
              color: shadcnPalette.mutedForeground,
              fontSize: 13,
              lineHeight: 1.65,
            }}
          >
            {subtitle}
          </Paragraph>
        )}
      </div>
      {children}
    </Modal>
  );
};

export default StandardFormModal;
