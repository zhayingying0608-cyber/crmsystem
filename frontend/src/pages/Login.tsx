// shadcn × Violet 风格登录页：左侧极光渐变 hero + 点阵装饰，右侧白底卡片表单
import React from 'react';
import { Form, Input, Button, Typography } from 'antd';
import {
  UserOutlined,
  LockOutlined,
  ArrowRightOutlined,
  ThunderboltFilled,
  RiseOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { shadcnPalette, accents } from '../theme/shadcnTheme';
import { demoAccounts, getDefaultRouteForRole } from '../access/roleAccess';

const features: { icon: React.ReactNode; title: string; desc: string }[] = [
  {
    icon: <ThunderboltFilled />,
    title: '智能销售助手',
    desc: '基于大模型的客户洞察与下一步建议',
  },
  {
    icon: <RiseOutlined />,
    title: '实时业绩看板',
    desc: '全公司业绩、回款、漏斗一图掌握',
  },
  {
    icon: <TeamOutlined />,
    title: '客户全生命周期',
    desc: '从线索到回款，每一次触达都有迹可循',
  },
];

const Login: React.FC = () => {
  const [form] = Form.useForm();
  const navigate = useNavigate();
  const { login } = useAuth();

  const onFinish = async (values: { email: string; password: string }) => {
    try {
      await login(values.email, values.password);
      const selectedAccount = demoAccounts.find((account) => account.email === values.email);
      navigate(getDefaultRouteForRole(selectedAccount?.role));
    } catch {
      // 错误已在 AuthContext 处理
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'grid',
        gridTemplateColumns: '1.05fr 1fr',
        background: shadcnPalette.background,
      }}
    >
      {/* 左侧：极光渐变 hero */}
      <aside
        data-testid="login-hero"
        className="bg-aurora"
        style={{
          color: shadcnPalette.primaryForeground,
          padding: '48px 56px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* 点阵装饰层 */}
        <div
          aria-hidden
          className="bg-dot-grid"
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0.6,
            pointerEvents: 'none',
          }}
        />
        {/* 顶部 violet 光环 */}
        <div
          aria-hidden
          style={{
            position: 'absolute',
            top: -120,
            right: -80,
            width: 360,
            height: 360,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(139,92,246,0.6) 0%, transparent 70%)',
            filter: 'blur(20px)',
            pointerEvents: 'none',
          }}
        />
        {/* 底部 indigo 光环 */}
        <div
          aria-hidden
          style={{
            position: 'absolute',
            bottom: -140,
            left: -60,
            width: 380,
            height: 380,
            borderRadius: '50%',
            background:
              'radial-gradient(circle, rgba(79,70,229,0.5) 0%, transparent 70%)',
            filter: 'blur(20px)',
            pointerEvents: 'none',
          }}
        />

        {/* 顶部品牌 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, position: 'relative', zIndex: 1 }}>
          <div
            aria-label="brand-mark"
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: accents.violet.gradient,
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: 15,
              boxShadow: '0 8px 24px -8px rgba(124,58,237,0.6)',
            }}
          >
            C
          </div>
          <span
            style={{
              fontSize: 16,
              fontWeight: 600,
              letterSpacing: '-0.01em',
              color: '#fff',
            }}
          >
            CRM 系统
          </span>
        </div>

        {/* 中部宣传文案 */}
        <div style={{ maxWidth: 440, position: 'relative', zIndex: 1 }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '4px 12px',
              borderRadius: 999,
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.14)',
              color: 'rgba(250, 250, 250, 0.85)',
              fontSize: 12,
              fontWeight: 500,
              marginBottom: 20,
              backdropFilter: 'blur(8px)',
            }}
          >
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: '50%',
                background: '#a78bfa',
                boxShadow: '0 0 8px #a78bfa',
              }}
            />
            v2.0 · AI 智能销售助手已上线
          </div>
          <Typography.Title
            level={2}
            style={{
              color: '#fff',
              fontWeight: 700,
              fontSize: 32,
              lineHeight: 1.25,
              marginBottom: 14,
              letterSpacing: '-0.02em',
            }}
          >
            把客户、订单与回款，<br />
            <span
              style={{
                background: 'linear-gradient(90deg, #c4b5fd 0%, #818cf8 50%, #67e8f9 100%)',
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                color: 'transparent',
              }}
            >
              集中在一处管理。
            </span>
          </Typography.Title>
          <Typography.Paragraph
            style={{
              color: 'rgba(250, 250, 250, 0.7)',
              fontSize: 14.5,
              lineHeight: 1.65,
              marginBottom: 24,
            }}
          >
            从线索到回款的全流程数字化协同，帮助制造企业沉淀客户资产、提升销售效率。
          </Typography.Paragraph>

          {/* 特性卡片 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {features.map((f) => (
              <div
                key={f.title}
                style={{
                  display: 'flex',
                  gap: 12,
                  alignItems: 'flex-start',
                  padding: '12px 14px',
                  borderRadius: 10,
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  backdropFilter: 'blur(6px)',
                }}
              >
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    flexShrink: 0,
                    background: 'rgba(139, 92, 246, 0.18)',
                    color: '#c4b5fd',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 16,
                  }}
                >
                  {f.icon}
                </div>
                <div>
                  <div style={{ color: '#fff', fontSize: 13.5, fontWeight: 600 }}>{f.title}</div>
                  <div style={{ color: 'rgba(250,250,250,0.6)', fontSize: 12, marginTop: 2 }}>
                    {f.desc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 底部小字 */}
        <div
          style={{
            color: 'rgba(250, 250, 250, 0.45)',
            fontSize: 12,
            position: 'relative',
            zIndex: 1,
          }}
        >
          © {new Date().getFullYear()} CRM. Crafted with care.
        </div>
      </aside>

      {/* 右侧：登录表单 */}
      <main
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '48px 32px',
          background: shadcnPalette.background,
          position: 'relative',
        }}
      >
        {/* 极淡点阵装饰 */}
        <div
          aria-hidden
          className="bg-dot-grid-dark"
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0.5,
            pointerEvents: 'none',
          }}
        />
        <div style={{ width: '100%', maxWidth: 380, position: 'relative' }}>
          <div style={{ marginBottom: 28 }}>
            <Typography.Title
              level={3}
              style={{
                fontWeight: 700,
                fontSize: 24,
                marginBottom: 6,
                color: shadcnPalette.foreground,
                letterSpacing: '-0.02em',
              }}
            >
              欢迎回来 <span className="text-gradient-violet">👋</span>
            </Typography.Title>
            <Typography.Text style={{ color: shadcnPalette.mutedForeground, fontSize: 14 }}>
              使用企业账号登录，继续管理你的客户与销售。
            </Typography.Text>
          </div>

          <Form
            form={form}
            name="login"
            onFinish={onFinish}
            autoComplete="off"
            size="large"
            layout="vertical"
            requiredMark={false}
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
                prefix={<UserOutlined style={{ color: shadcnPalette.mutedForeground }} />}
                placeholder="name@company.com"
              />
            </Form.Item>

            <Form.Item
              name="password"
              label="密码"
              rules={[{ required: true, message: '请输入密码' }]}
            >
              <Input.Password
                prefix={<LockOutlined style={{ color: shadcnPalette.mutedForeground }} />}
                placeholder="请输入密码"
              />
            </Form.Item>

            <Form.Item style={{ marginBottom: 12, marginTop: 8 }}>
              <Button
                type="primary"
                htmlType="submit"
                block
                style={{ height: 42, fontWeight: 500, fontSize: 14 }}
                icon={<ArrowRightOutlined />}
                iconPosition="end"
              >
                登录
              </Button>
            </Form.Item>
          </Form>

          {/* 测试账号信息：accent 软底卡 */}
          <div
            style={{
              marginTop: 18,
              padding: '12px 14px',
              border: `1px solid ${accents.violet.ring.replace('0.18', '0.25')}`,
              borderRadius: 10,
              background: accents.violet.soft,
              color: accents.violet.deep,
              fontSize: 12.5,
              lineHeight: 1.6,
              display: 'flex',
              gap: 10,
              alignItems: 'flex-start',
            }}
          >
            <div
              aria-hidden
              style={{
                width: 24,
                height: 24,
                borderRadius: 6,
                background: accents.violet.base,
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 11,
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              i
            </div>
            <div>
              <div style={{ fontWeight: 600, color: accents.violet.deep }}>测试账号</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
                {demoAccounts.map((account) => (
                  <button
                    key={account.email}
                    type="button"
                    onClick={() => {
                      form.setFieldsValue({
                        email: account.email,
                        password: account.password,
                      });
                    }}
                    style={{
                      border: 'none',
                      background: '#ffffff',
                      borderRadius: 8,
                      padding: '8px 10px',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ fontWeight: 600, color: accents.violet.deep }}>{account.roleLabel}</div>
                    <div style={{ color: '#6b21a8', fontFamily: 'monospace', fontSize: 12 }}>
                      {account.email} / {account.password}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Login;
