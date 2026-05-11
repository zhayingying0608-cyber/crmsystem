// shadcn 风格的聊天气泡：用户消息使用 foreground 黑底白字，助手消息使用 muted 浅灰
import React from 'react';
import { Avatar, Spin } from 'antd';
import { UserOutlined, RobotOutlined } from '@ant-design/icons';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { shadcnPalette, accents } from '../../theme/shadcnTheme';

interface ChatMessageProps {
  role: 'user' | 'assistant';
  content: string;
  loading?: boolean;
}

const ChatMessage: React.FC<ChatMessageProps> = ({ role, content, loading }) => {
  const isUser = role === 'user';

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: isUser ? 'row-reverse' : 'row',
        gap: 8,
        marginBottom: 16,
        alignItems: 'flex-start',
      }}
    >
      <Avatar
        size={32}
        icon={isUser ? <UserOutlined /> : <RobotOutlined />}
        style={{
          background: isUser ? accents.violet.gradient : shadcnPalette.muted,
          color: isUser ? '#fff' : accents.violet.deep,
          flexShrink: 0,
          border: isUser ? 'none' : `1px solid ${shadcnPalette.border}`,
        }}
      />
      <div
        style={{
          maxWidth: '80%',
          padding: '10px 14px',
          borderRadius: 12,
          background: isUser ? accents.violet.gradient : shadcnPalette.muted,
          backgroundColor: isUser ? accents.violet.base : shadcnPalette.muted,
          color: isUser ? '#fff' : shadcnPalette.foreground,
          border: isUser ? 'none' : `1px solid ${shadcnPalette.border}`,
          boxShadow: isUser
            ? '0 6px 16px -8px rgba(124, 58, 237, 0.55)'
            : 'none',
          wordBreak: 'break-word',
          lineHeight: 1.6,
          fontSize: 14,
        }}
      >
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Spin size="small" />
            <span style={{ color: shadcnPalette.mutedForeground }}>思考中...</span>
          </div>
        ) : isUser ? (
          <span>{content}</span>
        ) : (
          <div className="ai-markdown-content">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatMessage;
