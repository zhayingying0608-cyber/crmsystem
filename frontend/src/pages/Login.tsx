//登录
import React from 'react';
import { Form, Input, Button, Card, Typography } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const Login: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const onFinish = async (values: { email: string; password: string }) => {
    try {
      await login(values.email, values.password);
      navigate('/');
    } catch (error) {
      // 错误已在AuthContext中处理
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'stretch',
        background: 'radial-gradient(circle at top left, #4c6fff 0, #2b3467 35%, #0f172a 100%)',
      }}
    >
      {/* 左侧品牌/宣传区域 */}
      <div
        style={{
          flex: 1,
          color: 'white',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '0 8vw',
        }}
      >
        <Typography.Title
          level={1}
          style={{
            color: '#fff',
            fontSize: 40,
            marginBottom: 16,
          }}
        >
          制造企业 CRM 系统
        </Typography.Title>
        <Typography.Paragraph
          style={{
            color: 'rgba(255,255,255,0.75)',
            fontSize: 16,
            maxWidth: 420,
          }}
        >
          从线索到回款，全流程数字化管理客户、订单与合同，助力制造企业提升销售效率与客户满意度。
        </Typography.Paragraph>

        <div
          style={{
            marginTop: 32,
            display: 'flex',
            gap: 16,
            flexWrap: 'wrap',
          }}
        >
          <div
            style={{
              padding: '12px 16px',
              borderRadius: 12,
              background: 'rgba(15,23,42,0.45)',
              border: '1px solid rgba(148,163,184,0.35)',
              minWidth: 180,
            }}
          >
            <Typography.Text style={{ color: '#e5e7eb', fontWeight: 500 }}>
              实时销售看板
            </Typography.Text>
            <div style={{ color: '#9ca3af', fontSize: 12, marginTop: 4 }}>
              掌握关键指标，决策更敏捷。
            </div>
          </div>
          <div
            style={{
              padding: '12px 16px',
              borderRadius: 12,
              background: 'rgba(15,23,42,0.45)',
              border: '1px solid rgba(148,163,184,0.35)',
              minWidth: 180,
            }}
          >
            <Typography.Text style={{ color: '#e5e7eb', fontWeight: 500 }}>
              客户全生命周期
            </Typography.Text>
            <div style={{ color: '#9ca3af', fontSize: 12, marginTop: 4 }}>
              跟进记录完整留痕，服务更贴心。
            </div>
          </div>
        </div>
      </div>

      {/* 右侧登录卡片区域 */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '40px 32px',
        }}
      >
        <Card
          style={{
            width: 420,
            background: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(20px)',
            borderRadius: 16,
            boxShadow:
              '0 24px 60px rgba(15,23,42,0.5), 0 0 0 1px rgba(148,163,184,0.25)',
            border: 'none',
          }}
          styles={{ body: { padding: '32px 32px 24px' } }}
        >
          <div style={{ marginBottom: 24, textAlign: 'center' }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 16,
                margin: '0 auto 12px',
                background:
                  'conic-gradient(from 220deg at 50% 50%, #4f46e5, #06b6d4, #a855f7, #4f46e5)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                fontWeight: 700,
                fontSize: 22,
                boxShadow: '0 10px 30px rgba(79,70,229,0.5)',
              }}
            >
              CRM
            </div>
            <Typography.Title level={3} style={{ marginBottom: 4 }}>
              欢迎登录
            </Typography.Title>
            <Typography.Text type="secondary">
              使用企业账号登录，开始管理客户与销售机会
            </Typography.Text>
          </div>

          <Form
            name="login"
            onFinish={onFinish}
            autoComplete="off"
            size="large"
            layout="vertical"
          >
            <Form.Item
              name="email"
              label="邮箱"
              rules={[
                { required: true, message: '请输入邮箱' },
                { type: 'email', message: '邮箱格式不正确' },
              ]}
            >
              <Input
                prefix={<UserOutlined style={{ color: '#9ca3af' }} />}
                placeholder="例如：admin@company.com"
              />
            </Form.Item>

            <Form.Item
              name="password"
              label="密码"
              rules={[{ required: true, message: '请输入密码' }]}
            >
              <Input.Password
                prefix={<LockOutlined style={{ color: '#9ca3af' }} />}
                placeholder="请输入密码"
              />
            </Form.Item>

            <Form.Item style={{ marginBottom: 8 }}>
              <Button
                type="primary"
                htmlType="submit"
                block
                style={{
                  height: 44,
                  borderRadius: 999,
                  fontWeight: 500,
                }}
              >
                登录
              </Button>
            </Form.Item>
          </Form>

          <div
            style={{
              textAlign: 'center',
              color: '#9ca3af',
              marginTop: 16,
              fontSize: 12,
            }}
          >
            <div>测试账号：admin@test.com / password123</div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default Login;

