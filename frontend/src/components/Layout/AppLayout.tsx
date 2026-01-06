//布局
import React, { useState } from 'react';
import { Layout, Menu, Avatar, Dropdown, Space } from 'antd';
import {
  DashboardOutlined,
  UserOutlined,
  ShoppingCartOutlined,
  AppstoreOutlined,
  BarChartOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  LogoutOutlined,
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
  StockOutlined
} from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

const { Header, Sider, Content } = Layout;

interface AppLayoutProps {
  children: React.ReactNode;
}

const AppLayout: React.FC<AppLayoutProps> = ({ children }) => {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  const menuItems = [
    {
      key: '/',
      icon: <DashboardOutlined />,
      label: '仪表盘'
    },
    {
      key: 'customers-group',
      icon: <UserOutlined />,
      label: '客户',
      children: [
        {
          key: '/customers',
          icon: <TeamOutlined />,
          label: '客户列表'
        },
        {
          key: '/public-customers',
          icon: <GlobalOutlined />,
          label: '公海客户'
        },
        {
          key: '/contacts',
          icon: <ContactsOutlined />,
          label: '联系人'
        },
        {
          key: '/follow-ups',
          icon: <HistoryOutlined />,
          label: '跟进记录'
        }
      ]
    },
    {
      key: 'orders-group',
      icon: <ShoppingCartOutlined />,
      label: '订单',
      children: [
        {
          key: '/orders',
          icon: <ShoppingCartOutlined />,
          label: '订单列表'
        },
        {
          key: '/products',
          icon: <AppstoreOutlined />,
          label: '产品'
        },
        {
          key: '/contracts',
          icon: <FileTextOutlined />,
          label: '合同'
        },
        {
          key: '/payments',
          icon: <DollarOutlined />,
          label: '回款'
        },
        {
          key: '/invoices',
          icon: <FileProtectOutlined />,
          label: '发票'
        }
      ]
    },
    {
      key: '/inventory',
      icon: <InboxOutlined />,
      label: '库存管理'
    },
    {
      key: '/opportunities',
      icon: <RocketOutlined />,
      label: '销售机会'
    },
    {
      key: '/tasks',
      icon: <CheckSquareOutlined />,
      label: '任务管理'
    },
    {
      key: 'analytics-group',
      icon: <BarChartOutlined />,
      label: '数据分析',
      children: [
        {
          key: '/analytics/customer',
          icon: <PieChartOutlined />,
          label: '客户分析'
        },
        {
          key: '/analytics/funnel',
          icon: <FunnelPlotOutlined />,
          label: '销售漏斗分析'
        },
        {
          key: '/analytics/followup',
          icon: <LineChartOutlined />,
          label: '客户跟进分析'
        },
        {
          key: '/analytics/contract',
          icon: <AreaChartOutlined />,
          label: '合同回款分析'
        },
        {
          key: '/analytics/department',
          icon: <RadarChartOutlined />,
          label: '部门业绩分析'
        },
        {
          key: '/analytics/employee',
          icon: <StockOutlined />,
          label: '员工业绩分析'
        }
      ]
    },
    {
      key: 'approvals-group',
      icon: <AuditOutlined />,
      label: '审批',
      children: [
        {
          key: '/create-approval',
          icon: <FormOutlined />,
          label: '发起审批'
        },
        {
          key: '/approvals',
          icon: <UnorderedListOutlined />,
          label: '审批列表'
        }
      ]
    },
    {
      key: 'settings-group',
      icon: <SettingOutlined />,
      label: '设置',
      children: [
        {
          key: '/employees',
          icon: <UsergroupAddOutlined />,
          label: '员工管理'
        },
        {
          key: '/departments',
          icon: <ApartmentOutlined />,
          label: '部门管理'
        },
        {
          key: '/roles',
          icon: <SafetyOutlined />,
          label: '角色管理'
        }
      ]
    }
  ];

  const userMenuItems = [
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: () => {
        logout();
        navigate('/login');
      }
    }
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider trigger={null} collapsible collapsed={collapsed}>
        <div style={{
          height: 64,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
          fontSize: 18,
          fontWeight: 'bold'
        }}>
          {collapsed ? 'CRM' : 'CRM系统'}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
        />
      </Sider>
      <Layout>
        <Header style={{
          padding: '0 24px',
          background: '#fff',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div
            style={{ fontSize: 18, cursor: 'pointer' }}
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
          </div>
          <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
            <Space style={{ cursor: 'pointer' }}>
              <Avatar icon={<UserOutlined />} />
              <span>{user?.name || user?.username}</span>
            </Space>
          </Dropdown>
        </Header>
        <Content style={{
          margin: '24px',
          padding: 24,
          background: '#fff',
          borderRadius: 8
        }}>
          {children}
        </Content>
      </Layout>
    </Layout>
  );
};

export default AppLayout;

