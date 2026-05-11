import React, { useState, useRef, useEffect } from 'react';
import { Drawer, Input, Button, Card, Space, message } from 'antd';
import { SendOutlined, DeleteOutlined } from '@ant-design/icons';
import ChatMessage from './ChatMessage';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface AIAssistantProps {
  open: boolean;
  onClose: () => void;
}

const quickQuestions = [
  '本月销售业绩如何？',
  '有哪些高价值客户？',
  '目前有多少待确认订单？',
  '销售漏斗各阶段情况',
];

const AIAssistant: React.FC<AIAssistantProps> = ({ open, onClose }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async (content: string) => {
    if (!content.trim() || loading) return;

    const userMessage: Message = { role: 'user', content: content.trim() };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setLoading(true);

    // 添加空的 assistant 消息占位
    setMessages([...newMessages, { role: 'assistant', content: '' }]);

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages.map(m => ({ role: m.role, content: m.content }))
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'AI 服务请求失败');
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('无法读取响应流');

      const decoder = new TextDecoder();
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n').filter(line => line.trim());

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const data = line.slice(6);
          if (data === '[DONE]') continue;

          try {
            const parsed = JSON.parse(data);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              accumulated += delta;
              setMessages(prev => {
                const updated = [...prev];
                updated[updated.length - 1] = { role: 'assistant', content: accumulated };
                return updated;
              });
            }
          } catch {
            // 忽略解析失败的 chunk
          }
        }
      }

      // 如果没有任何内容回来
      if (!accumulated) {
        setMessages(prev => {
          const updated = [...prev];
          updated[updated.length - 1] = { role: 'assistant', content: '抱歉，未能获取到回复，请重试。' };
          return updated;
        });
      }
    } catch (error: any) {
      message.error(error.message || 'AI 服务异常');
      setMessages(prev => {
        const updated = [...prev];
        updated[updated.length - 1] = {
          role: 'assistant',
          content: `请求失败: ${error.message || '未知错误'}`,
        };
        return updated;
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => {
    setMessages([]);
  };

  return (
    <Drawer
      title={
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>AI 智能助手</span>
          <Button
            type="text"
            icon={<DeleteOutlined />}
            onClick={handleClear}
            size="small"
            title="清空对话"
          />
        </div>
      }
      placement="right"
      width={460}
      open={open}
      onClose={onClose}
      styles={{
        body: {
          padding: 0,
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
        },
      }}
    >
      {/* 消息列表 */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: 16,
        }}
      >
        {messages.length === 0 ? (
          <div style={{ padding: '20px 0' }}>
            <div style={{ textAlign: 'center', color: '#999', marginBottom: 20 }}>
              你好！我是 CRM 智能助手，可以帮你查询客户、订单、销售数据等信息。
            </div>
            <Space direction="vertical" style={{ width: '100%' }} size={8}>
              {quickQuestions.map((q) => (
                <Card
                  key={q}
                  size="small"
                  hoverable
                  onClick={() => sendMessage(q)}
                  style={{ cursor: 'pointer' }}
                >
                  {q}
                </Card>
              ))}
            </Space>
          </div>
        ) : (
          messages.map((msg, index) => (
            <ChatMessage
              key={index}
              role={msg.role}
              content={msg.content}
              loading={loading && index === messages.length - 1 && msg.role === 'assistant' && !msg.content}
            />
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* 输入框 */}
      <div
        style={{
          padding: '12px 16px',
          borderTop: '1px solid #f0f0f0',
        }}
      >
        <Input.Search
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onSearch={sendMessage}
          enterButton={
            <Button type="primary" icon={<SendOutlined />} loading={loading}>
              发送
            </Button>
          }
          placeholder="输入你的问题..."
          allowClear
        />
      </div>

      {/* Markdown 样式 */}
      <style>{`
        .ai-markdown-content p { margin: 0 0 8px; }
        .ai-markdown-content p:last-child { margin: 0; }
        .ai-markdown-content table {
          border-collapse: collapse;
          width: 100%;
          margin: 8px 0;
          font-size: 13px;
        }
        .ai-markdown-content th,
        .ai-markdown-content td {
          border: 1px solid #d9d9d9;
          padding: 4px 8px;
          text-align: left;
        }
        .ai-markdown-content th {
          background: #fafafa;
          font-weight: 600;
        }
        .ai-markdown-content ul, .ai-markdown-content ol {
          padding-left: 20px;
          margin: 4px 0;
        }
        .ai-markdown-content code {
          background: #f5f5f5;
          padding: 1px 4px;
          border-radius: 3px;
          font-size: 13px;
        }
        .ai-markdown-content pre {
          background: #f5f5f5;
          padding: 8px;
          border-radius: 4px;
          overflow-x: auto;
        }
        .ai-markdown-content blockquote {
          border-left: 3px solid #d9d9d9;
          padding-left: 12px;
          color: #666;
          margin: 8px 0;
        }
      `}</style>
    </Drawer>
  );
};

export default AIAssistant;
