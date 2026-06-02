// AppLayout shadcn 风格回归测试：浅色侧栏、品牌标识、菜单项可点击导航
import { describe, it, expect, vi, beforeEach } from 'vitest';
import userEvent from '@testing-library/user-event';
import { renderWithProviders, screen, waitFor } from '../../test/utils';

vi.mock('../../services/api', () => ({
  default: {
    post: vi.fn(),
    get: vi.fn(),
    defaults: { headers: { common: {} as Record<string, string> } },
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  },
}));

import AppLayout from './AppLayout';

beforeEach(() => {
  // 模拟一个已登录用户，避免 useAuth 未定义渲染异常
  localStorage.setItem('token', 'test-token');
  localStorage.setItem(
    'user',
    JSON.stringify({ id: '1', username: 'admin', email: 'admin@test.com', role: 'admin', name: '管理员' })
  );
});

describe('AppLayout (shadcn 风格)', () => {
  it('品牌区显示 "CRM 系统" 文案 (CRM 与渐变 系统 可拆分)', async () => {
    renderWithProviders(
      <AppLayout>
        <div data-testid="page-content">Hello</div>
      </AppLayout>,
      { withAuth: true }
    );
    await waitFor(() => {
      // 系统 在渐变 span 中，单独成为一个文本节点
      expect(screen.getByText('系统')).toBeInTheDocument();
    });
    // CRM 文本被父 span 包裹，使用 textContent 模糊匹配
    const brandSpan = screen.getByText('系统').parentElement;
    expect(brandSpan?.textContent).toMatch(/CRM\s*系统/);
    expect(screen.getByTestId('page-content')).toBeInTheDocument();
  });

  it('侧栏使用浅色主题 (light)，且非黑色背景', async () => {
    const { container } = renderWithProviders(
      <AppLayout>
        <div>X</div>
      </AppLayout>,
      { withAuth: true }
    );
    await waitFor(() => {
      expect(container.querySelector('.ant-layout-sider')).toBeInTheDocument();
    });
    const sider = container.querySelector('.ant-layout-sider')!;
    expect(sider.classList.contains('ant-layout-sider-dark')).toBe(false);
    expect(sider.classList.contains('ant-layout-sider-light')).toBe(true);
  });

  it('包含核心一级菜单项：仪表盘 / 库存 / 销售机会 / 任务管理', async () => {
    renderWithProviders(
      <AppLayout>
        <div>X</div>
      </AppLayout>,
      { withAuth: true }
    );
    await waitFor(() => {
      expect(screen.getByText('仪表盘')).toBeInTheDocument();
    });
    expect(screen.getByText('库存管理')).toBeInTheDocument();
    expect(screen.getByText('销售机会')).toBeInTheDocument();
    expect(screen.getByText('任务管理')).toBeInTheDocument();
  });

  it('顶栏 AI 助手按钮可点击 (打开 Drawer)', async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <AppLayout>
        <div>X</div>
      </AppLayout>,
      { withAuth: true }
    );
    const aiBtn = await screen.findByRole('button', { name: /AI 助手/ });
    await user.click(aiBtn);
    await waitFor(() => {
      expect(screen.getByText('AI 智能助手')).toBeInTheDocument();
    });
  });

  it('顶栏展示在线环境徽标 (绿色 emerald accent)', async () => {
    renderWithProviders(
      <AppLayout>
        <div>X</div>
      </AppLayout>,
      { withAuth: true }
    );
    await waitFor(() => {
      expect(screen.getByTestId('env-pill')).toBeInTheDocument();
    });
    const pill = screen.getByTestId('env-pill');
    expect(pill.textContent).toContain('在线');
  });

  it('显示当前登录用户名', async () => {
    renderWithProviders(
      <AppLayout>
        <div>X</div>
      </AppLayout>,
      { withAuth: true }
    );
    await waitFor(() => {
      expect(screen.getByText('管理员')).toBeInTheDocument();
    });
  });

  it('销售角色不会看到组织设置与回款模块', async () => {
    localStorage.setItem(
      'user',
      JSON.stringify({ id: '2', username: 'sales.demo', email: 'sales@test.com', role: 'sales', roleName: '销售员', name: '销售代表' })
    );

    renderWithProviders(
      <AppLayout>
        <div>X</div>
      </AppLayout>,
      { withAuth: true }
    );

    await waitFor(() => {
      expect(screen.getByText('客户')).toBeInTheDocument();
    });

    expect(screen.queryByText('设置')).not.toBeInTheDocument();
    expect(screen.queryByText('回款')).not.toBeInTheDocument();
    expect(screen.getByTestId('role-pill').textContent).toContain('销售员');
  });
});
