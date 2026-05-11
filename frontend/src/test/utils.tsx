// 测试通用渲染封装：注入 ConfigProvider + Router + AuthProvider，与生产链路保持一致
import React from 'react';
import { ConfigProvider, App as AntdApp } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { MemoryRouter } from 'react-router-dom';
import { render, type RenderOptions } from '@testing-library/react';
import shadcnTheme from '../theme/shadcnTheme';
import { AuthProvider } from '../contexts/AuthContext';

interface RenderProvidersOptions extends Omit<RenderOptions, 'wrapper'> {
  route?: string;
  withAuth?: boolean;
}

export function renderWithProviders(
  ui: React.ReactElement,
  { route = '/', withAuth = false, ...options }: RenderProvidersOptions = {}
) {
  const Wrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const tree = (
      <ConfigProvider locale={zhCN} theme={shadcnTheme}>
        <AntdApp>
          <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>
        </AntdApp>
      </ConfigProvider>
    );
    return withAuth ? <AuthProvider>{tree}</AuthProvider> : tree;
  };
  return render(ui, { wrapper: Wrapper, ...options });
}

export * from '@testing-library/react';
