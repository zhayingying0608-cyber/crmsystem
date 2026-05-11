// PageHeader 业务页头组件回归测试
import React from 'react';
import { describe, it, expect } from 'vitest';
import { TeamOutlined } from '@ant-design/icons';
import { renderWithProviders, screen } from '../../test/utils';
import PageHeader from './PageHeader';
import { accents } from '../../theme/shadcnTheme';

describe('PageHeader', () => {
  it('渲染 title 与可选 subtitle / pill', () => {
    renderWithProviders(
      <PageHeader
        pill="Customers"
        pillIcon={<TeamOutlined />}
        title="客户管理"
        subtitle="集中维护客户档案"
      />
    );
    expect(screen.getByTestId('page-header')).toBeInTheDocument();
    expect(screen.getByTestId('page-header-pill').textContent).toContain('Customers');
    expect(screen.getByTestId('page-header-title').textContent).toContain('客户管理');
    expect(screen.getByTestId('page-header-subtitle').textContent).toContain(
      '集中维护客户档案'
    );
  });

  it('gradientSuffix 用渐变文字 span 渲染', () => {
    renderWithProviders(
      <PageHeader title="客户管理" gradientSuffix="· Customer" />
    );
    const grad = screen.getByText('· Customer');
    expect(grad.className).toContain('text-gradient-violet');
  });

  it('actions slot 可放按钮', () => {
    renderWithProviders(
      <PageHeader title="订单管理" actions={<button>新建</button>} />
    );
    expect(screen.getByTestId('page-header-actions')).toBeInTheDocument();
    expect(screen.getByText('新建')).toBeInTheDocument();
  });

  it('未传 pill / subtitle / actions / stats 时仅渲染标题（最小化模式）', () => {
    renderWithProviders(<PageHeader title="部门管理" />);
    expect(screen.getByTestId('page-header-title')).toBeInTheDocument();
    expect(screen.queryByTestId('page-header-pill')).toBeNull();
    expect(screen.queryByTestId('page-header-subtitle')).toBeNull();
    expect(screen.queryByTestId('page-header-actions')).toBeNull();
    expect(screen.queryByTestId('page-header-stats')).toBeNull();
  });

  it('accent 切换色系会作用到 pill 背景', () => {
    renderWithProviders(
      <PageHeader title="商机" pill="Pipeline" accent="rose" />
    );
    const pill = screen.getByTestId('page-header-pill');
    // accent rose.soft = #fff1f2 → rgb(255, 241, 242)
    expect(pill.style.background.toLowerCase()).toContain('rgb(255, 241, 242)');
    expect(accents.rose.soft).toBe('#fff1f2');
  });

  it('传入 stats 时渲染 mini KPI 卡组', () => {
    renderWithProviders(
      <PageHeader
        title="客户管理"
        stats={[
          { label: '总数', value: 128, suffix: '位', accent: 'violet' },
          { label: '本月新增', value: 12, accent: 'emerald', trend: { value: 12.3, positive: true } },
          { label: '沉睡', value: 4, accent: 'amber' },
        ]}
      />
    );
    expect(screen.getByTestId('page-header-stats')).toBeInTheDocument();
    expect(screen.getByTestId('page-header-stat-0').textContent).toContain('总数');
    expect(screen.getByTestId('page-header-stat-0').textContent).toContain('128');
    expect(screen.getByTestId('page-header-stat-1').textContent).toContain('12.3%');
  });
});
