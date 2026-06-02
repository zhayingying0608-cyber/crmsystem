// shadcn 风格的应用主布局：浅色侧栏 + 中性顶栏，避免渐变与重色块
import React, { useState } from 'react';
import { Layout, Menu, Avatar, Dropdown, Space, Button, Tooltip } from 'antd';
import {
  DashboardOutlined,
  UserOutlined,
  ShoppingCartOutlined,
  AppstoreOutlined,
  BarChartOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  LogoutOutlined,
  RobotOutlined,
  FileTextOutlined,
  RocketOutlined,
  CheckSquareOutlined,
  InboxOutlined,
  TeamOutlined,
  ContactsOutlined,
  HistoryOutlined,
  GlobalOutlined,
  DollarOutlined,
  FileProtectOutlined,
  SettingOutlined,
  UsergroupAddOutlined,
  ApartmentOutlined,
  SafetyOutlined,
  AuditOutlined,
  FormOutlined,
  UnorderedListOutlined,
  PieChartOutlined,
  FunnelPlotOutlined,
  LineChartOutlined,
  AreaChartOutlined,
  RadarChartOutlined,
  StockOutlined,
} from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import AIAssistant from '../AIAssistant/AIAssistant';
import { shadcnPalette, accents } from '../../theme/shadcnTheme';
import { getRoleLabel, hasRouteAccess } from '../../access/roleAccess';

const { Header, Sider, Content } = Layout;

interface AppLayoutProps {
  children: React.ReactNode;
}

const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  const [collapsed, setCollapsed] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  const roleLabel = getRoleLabel(user?.role, user?.roleName);

  const menuItems = [
    { key: '/', icon: <DashboardOutlined />, label: '仪表盘' },
    {
      key: 'customers-group',
      icon: <UserOutlined />,
      label: '客户',
      children: [
        { key: '/customers', icon: <TeamOutlined />, label: '客户列表' },
        { key: '/public-customers', icon: <GlobalOutlined />, label: '公海客户' },
        { key: '/contacts', icon: <ContactsOutlined />, label: '联系人' },
        { key: '/follow-ups', icon: <HistoryOutlined />, label: '跟进记录' },
      ],
    },
    {
      key: 'orders-group',
      icon: <ShoppingCartOutlined />,
      label: '订单',
      children: [
        { key: '/orders', icon: <ShoppingCartOutlined />, label: '订单列表' },
        { key: '/products', icon: <AppstoreOutlined />, label: '产品' },
        { key: '/contracts', icon: <FileTextOutlined />, label: '合同' },
        { key: '/payments', icon: <DollarOutlined />, label: '回款' },
        { key: '/invoices', icon: <FileProtectOutlined />, label: '发票' },
      ],
    },
    { key: '/inventory', icon: <InboxOutlined />, label: '库存管理' },
    { key: '/opportunities', icon: <RocketOutlined />, label: '销售机会' },
    { key: '/tasks', icon: <CheckSquareOutlined />, label: '任务管理' },
    {
      key: 'analytics-group',
      icon: <BarChartOutlined />,
      label: '数据分析',
      children: [
        { key: '/analytics/customer', icon: <PieChartOutlined />, label: '客户分析' },
        { key: '/analytics/funnel', icon: <FunnelPlotOutlined />, label: '销售漏斗分析' },
        { key: '/analytics/followup', icon: <LineChartOutlined />, label: '客户跟进分析' },
        { key: '/analytics/contract', icon: <AreaChartOutlined />, label: '合同回款分析' },
        { key: '/analytics/department', icon: <RadarChartOutlined />, label: '部门业绩分析' },
        { key: '/analytics/employee', icon: <StockOutlined />, label: '员工业绩分析' },
      ],
    },
    {
      key: 'approvals-group',
      icon: <AuditOutlined />,
      label: '审批',
      children: [
        { key: '/create-approval', icon: <FormOutlined />, label: '发起审批' },
        { key: '/approvals', icon: <UnorderedListOutlined />, label: '审批列表' },
      ],
    },
    {
      key: 'settings-group',
      icon: <SettingOutlined />,
      label: '设置',
      children: [
        { key: '/employees', icon: <UsergroupAddOutlined />, label: '员工管理' },
        { key: '/departments', icon: <ApartmentOutlined />, label: '部门管理' },
        { key: '/roles', icon: <SafetyOutlined />, label: '角色管理' },
      ],
    },
  ];

  const filteredMenuItems = menuItems
    .map((item) => {
      if ('children' in item && item.children) {
        const children = item.children.filter((child) => hasRouteAccess(user?.role, child.key));
        return children.length > 0 ? { ...item, children } : null;
      }

      return hasRouteAccess(user?.role, item.key) ? item : null;
    })
    .filter(Boolean);

  const userMenuItems = [
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: () => {
        logout();
        navigate('/login');
      },
    },
  ];

  return (
    <Layout style={{ minHeight: '100vh', background: shadcnPalette.muted }}>
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        width={232}
        theme="light"
        style={{
          background: shadcnPalette.background,
          borderRight: `1px solid ${shadcnPalette.border}`,
          overflow: 'auto',
          height: '100vh',
          position: 'sticky',
          top: 0,
          left: 0,
        }}
      >
        {/* 品牌区 */}
        <div
          style={{
            height: 56,
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'flex-start',
            padding: collapsed ? 0 : '0 20px',
            gap: 10,
            borderBottom: `1px solid ${shadcnPalette.border}`,
          }}
        >
          <div
            aria-label="brand-mark"
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              background: accents.violet.gradient,
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: 13,
              flexShrink: 0,
              boxShadow: '0 6px 16px -6px rgba(124, 58, 237, 0.55)',
            }}
          >
            C
          </div>
          {!collapsed && (
            <span
              style={{
                fontSize: 15,
                fontWeight: 600,
                color: shadcnPalette.foreground,
                letterSpacing: '-0.01em',
              }}
            >
              CRM <span className="text-gradient-violet">系统</span>
            </span>
          )}
        </div>

        <Menu
          mode="inline"
          theme="light"
          selectedKeys={[location.pathname]}
          items={filteredMenuItems}
          onClick={({ key }) => {
            if (!key.startsWith('/')) return;
            navigate(key);
          }}
          style={{
            border: 'none',
            background: 'transparent',
            padding: '8px 0',
          }}
        />
      </Sider>

      <Layout style={{ background: shadcnPalette.muted }}>
        <Header
          style={{
            padding: '0 20px',
            background: shadcnPalette.background,
            borderBottom: `1px solid ${shadcnPalette.border}`,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            height: 56,
            position: 'sticky',
            top: 0,
            zIndex: 10,
          }}
        >
          <Space size={10} align="center">
            <Tooltip title={collapsed ? '展开侧栏' : '收起侧栏'}>
              <Button
                type="text"
                aria-label="toggle-sider"
                icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
                onClick={() => setCollapsed(!collapsed)}
                style={{ color: shadcnPalette.mutedForeground }}
              />
            </Tooltip>
            {/* 环境徽标：increases visual interest in header */}
            <span
              data-testid="env-pill"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '3px 10px',
                borderRadius: 999,
                background: accents.emerald.soft,
                color: accents.emerald.deep,
                border: `1px solid rgba(16, 185, 129, 0.25)`,
                fontSize: 11.5,
                fontWeight: 600,
                lineHeight: 1.2,
              }}
            >
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: accents.emerald.base,
                  boxShadow: `0 0 6px ${accents.emerald.base}`,
                }}
              />
              在线
            </span>
            <span
              data-testid="role-pill"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '3px 10px',
                borderRadius: 999,
                background: accents.violet.soft,
                color: accents.violet.deep,
                border: `1px solid ${accents.violet.ring}`,
                fontSize: 11.5,
                fontWeight: 600,
                lineHeight: 1.2,
              }}
            >
              {roleLabel}
            </span>
          </Space>

          <Space size={12} align="center">
            <Button
              type="primary"
              icon={<RobotOutlined />}
              onClick={() => setAiOpen(true)}
              style={{
                fontWeight: 500,
              }}
            >
              AI 助手
            </Button>
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight" trigger={['click']}>
              <Space style={{ cursor: 'pointer', padding: '4px 8px', borderRadius: 8 }}>
                <Avatar
                  size={28}
                  icon={<UserOutlined />}
                  style={{
                    background: accents.violet.gradient,
                    color: '#fff',
                  }}
                />
                <span style={{ fontSize: 14, color: shadcnPalette.foreground, fontWeight: 500 }}>
                  {user?.name || user?.username}
                </span>
              </Space>
            </Dropdown>
          </Space>
        </Header>

        <Content
          style={{
            margin: 20,
            padding: 24,
            background: shadcnPalette.background,
            border: `1px solid ${shadcnPalette.border}`,
            borderRadius: 12,
            minHeight: 'calc(100vh - 96px)',
          }}
        >
          {children}
        </Content>
      </Layout>

      <AIAssistant open={aiOpen} onClose={() => setAiOpen(false)} />
    </Layout>
  );
};

export default AppLayout;
