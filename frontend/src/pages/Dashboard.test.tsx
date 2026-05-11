// Dashboard shadcn 风格回归测试：扁平 KPI 卡片、白底中性边框
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderWithProviders, screen, waitFor } from '../test/utils';

const mockGet = vi.fn();
vi.mock('../services/api', () => ({
  default: {
    get: (...args: unknown[]) => mockGet(...args),
    post: vi.fn(),
    defaults: { headers: { common: {} as Record<string, string> } },
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  },
}));

// echarts 在 jsdom 中无法正常 measure，使用轻量 stub 即可
vi.mock('echarts-for-react', () => ({
  default: ({ option }: { option: unknown }) => (
    <div data-testid="echarts" data-option={JSON.stringify(option).slice(0, 32)} />
  ),
}));

import Dashboard from './Dashboard';

const mockData = {
  overview: {
    totalCustomers: 128,
    totalOrders: 64,
    totalRevenue: 1234567,
  },
  trends: {
    salesTrend: [{ _id: { year: 2025, month: 1 }, count: 10, amount: 5000 }],
    customerGrowth: [
      { _id: { year: 2024 }, count: 30 },
      { _id: { year: 2025 }, count: 45 },
    ],
  },
  distributions: {
    orderStatus: [{ _id: '已完成', count: 5 }],
    customerType: [{ _id: '企业', count: 8 }],
    industry: [{ _id: '制造', count: 6 }],
  },
  topLists: {
    customers: [
      { name: '客户A', company: '甲公司', totalAmount: 100000, totalOrders: 5 },
    ],
    products: [
      { name: '产品A', code: 'P001', salesCount: 20, price: 100 },
    ],
  },
};

describe('Dashboard (shadcn 风格)', () => {
  beforeEach(() => {
    mockGet.mockReset();
    mockGet.mockResolvedValue({ data: mockData });
  });

  it('完成数据加载后渲染页面标题', async () => {
    renderWithProviders(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('仪表盘')).toBeInTheDocument();
    });
    expect(screen.getByText('关键业务指标与趋势一览')).toBeInTheDocument();
  });

  it('渲染 4 张 KPI 卡片，每张拥有独立 accent 顶部彩条', async () => {
    renderWithProviders(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByTestId('kpi-card-totalCustomers')).toBeInTheDocument();
    });
    const keys = ['totalCustomers', 'totalOrders', 'totalRevenue', 'avgOrder'];
    for (const k of keys) {
      const card = screen.getByTestId(`kpi-card-${k}`);
      const stripe = screen.getByTestId(`kpi-stripe-${k}`);
      expect(card).toBeInTheDocument();
      expect(stripe).toBeInTheDocument();
      // 顶条带渐变
      expect(stripe.style.background).toContain('linear-gradient');
      // 不再使用旧版彩虹/霓虹色
      expect(card.outerHTML).not.toMatch(/#667eea|#f5576c|#4facfe|#43e97b/i);
    }
  });

  it('4 张 KPI 顶部彩条颜色互不相同 (violet/blue/emerald/amber)', async () => {
    renderWithProviders(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByTestId('kpi-stripe-totalCustomers')).toBeInTheDocument();
    });
    const stripes = ['totalCustomers', 'totalOrders', 'totalRevenue', 'avgOrder']
      .map((k) => screen.getByTestId(`kpi-stripe-${k}`).style.background);
    const unique = new Set(stripes);
    expect(unique.size).toBe(4);
  });

  it('KPI 文案显示正确（总客户数 / 总订单数 / 总销售额 / 平均订单额）', async () => {
    renderWithProviders(<Dashboard />);
    await waitFor(() => {
      expect(screen.getByText('总客户数')).toBeInTheDocument();
    });
    expect(screen.getByText('总订单数')).toBeInTheDocument();
    expect(screen.getByText('总销售额')).toBeInTheDocument();
    expect(screen.getByText('平均订单额')).toBeInTheDocument();
    // 数值格式化
    expect(screen.getByText('128')).toBeInTheDocument();
  });

  it('图表容器被正确渲染 (mock 后)', async () => {
    renderWithProviders(<Dashboard />);
    await waitFor(() => {
      expect(screen.getAllByTestId('echarts').length).toBeGreaterThanOrEqual(4);
    });
  });
});
