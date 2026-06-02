// Login 页面 shadcn × Violet 风格回归测试
import { describe, it, expect, vi, beforeEach } from 'vitest';
import userEvent from '@testing-library/user-event';
import { renderWithProviders, screen, waitFor } from '../test/utils';

vi.mock('../services/api', () => ({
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

import api from '../services/api';
import Login from './Login';

describe('Login 页面 (shadcn × Violet)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('渲染欢迎文案与表单字段', () => {
    renderWithProviders(<Login />, { withAuth: true });
    expect(screen.getByText(/欢迎回来/)).toBeInTheDocument();
    expect(screen.getByLabelText('邮箱')).toBeInTheDocument();
    expect(screen.getByLabelText('密码')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /登录/ })).toBeInTheDocument();
  });

  it('左侧 hero 区使用极光渐变 (bg-aurora) 作为 shadcn × Violet 点缀', () => {
    renderWithProviders(<Login />, { withAuth: true });
    const hero = screen.getByTestId('login-hero');
    expect(hero).toBeInTheDocument();
    expect(hero.className).toContain('bg-aurora');
  });

  it('展示三组特性卡片 (智能销售助手 / 业绩看板 / 客户全生命周期)', () => {
    renderWithProviders(<Login />, { withAuth: true });
    expect(screen.getByText('智能销售助手')).toBeInTheDocument();
    expect(screen.getByText('实时业绩看板')).toBeInTheDocument();
    expect(screen.getByText('客户全生命周期')).toBeInTheDocument();
  });

  it('显示测试账号提示信息', () => {
    renderWithProviders(<Login />, { withAuth: true });
    expect(screen.getByText('测试账号')).toBeInTheDocument();
    expect(screen.getByText(/admin@test\.com/)).toBeInTheDocument();
    expect(screen.getByText(/manager@test\.com/)).toBeInTheDocument();
    expect(screen.getByText(/sales@test\.com/)).toBeInTheDocument();
    expect(screen.getByText(/finance@test\.com/)).toBeInTheDocument();
  });

  it('表单校验：空邮箱时阻止提交', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Login />, { withAuth: true });
    const submit = screen.getByRole('button', { name: /登录/ });
    await user.click(submit);
    await waitFor(() => {
      expect(screen.getByText('请输入邮箱')).toBeInTheDocument();
    });
    expect(api.post).not.toHaveBeenCalled();
  });
});
