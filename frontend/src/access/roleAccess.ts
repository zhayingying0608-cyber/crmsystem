/**
 * 用户角色枚举。
 */
export type UserRole = 'admin' | 'manager' | 'sales' | 'analyst';

/**
 * 演示账号定义，用于登录页快速切换多角色视角。
 */
export interface DemoAccount {
  role: UserRole;
  roleLabel: string;
  email: string;
  password: string;
}

/**
 * 前端路由访问控制表。
 */
const ROUTE_ACCESS: Record<string, UserRole[]> = {
  '/': ['admin', 'manager', 'sales', 'analyst'],
  '/customers': ['admin', 'manager', 'sales'],
  '/public-customers': ['admin', 'manager', 'sales'],
  '/contacts': ['admin', 'manager', 'sales'],
  '/follow-ups': ['admin', 'manager', 'sales'],
  '/orders': ['admin', 'manager', 'sales', 'analyst'],
  '/products': ['admin', 'manager', 'sales'],
  '/contracts': ['admin', 'manager', 'sales', 'analyst'],
  '/payments': ['admin', 'manager', 'analyst'],
  '/invoices': ['admin', 'manager', 'analyst'],
  '/inventory': ['admin', 'manager'],
  '/analytics': ['admin', 'manager'],
  '/analytics/customer': ['admin', 'manager'],
  '/analytics/funnel': ['admin', 'manager'],
  '/analytics/followup': ['admin', 'manager'],
  '/analytics/contract': ['admin', 'manager', 'analyst'],
  '/analytics/department': ['admin', 'manager'],
  '/analytics/employee': ['admin', 'manager'],
  '/opportunities': ['admin', 'manager', 'sales'],
  '/tasks': ['admin', 'manager', 'sales'],
  '/employees': ['admin', 'manager'],
  '/departments': ['admin', 'manager'],
  '/roles': ['admin'],
  '/approvals': ['admin', 'manager', 'sales', 'analyst'],
  '/create-approval': ['admin', 'manager', 'sales', 'analyst'],
};

/**
 * 角色默认首页，用于登录后和越权跳转时落到最合适的页面。
 */
const DEFAULT_ROUTE_BY_ROLE: Record<UserRole, string> = {
  admin: '/',
  manager: '/approvals',
  sales: '/customers',
  analyst: '/payments',
};

/**
 * 角色展示文案。
 */
const ROLE_LABELS: Record<UserRole, string> = {
  admin: '系统管理员',
  manager: '销售经理',
  sales: '销售员',
  analyst: '财务专员',
};

/**
 * 演示账号列表。
 */
export const demoAccounts: DemoAccount[] = [
  { role: 'admin', roleLabel: ROLE_LABELS.admin, email: 'admin@test.com', password: 'password123' },
  { role: 'manager', roleLabel: ROLE_LABELS.manager, email: 'manager@test.com', password: 'password123' },
  { role: 'sales', roleLabel: ROLE_LABELS.sales, email: 'sales@test.com', password: 'password123' },
  { role: 'analyst', roleLabel: ROLE_LABELS.analyst, email: 'finance@test.com', password: 'password123' },
];

/**
 * 返回角色对应的展示名称。
 */
export function getRoleLabel(role?: string, roleName?: string) {
  if (roleName) {
    return roleName;
  }

  if (!role) {
    return '未分配角色';
  }

  return ROLE_LABELS[role as UserRole] || role;
}

/**
 * 判断当前角色是否允许访问指定路由。
 */
export function hasRouteAccess(role: string | undefined, path: string) {
  if (!role) {
    return false;
  }

  const allowedRoles = ROUTE_ACCESS[path];
  if (!allowedRoles) {
    return false;
  }

  return allowedRoles.includes(role as UserRole);
}

/**
 * 返回角色的默认落地路由。
 */
export function getDefaultRouteForRole(role?: string) {
  if (!role) {
    return '/login';
  }

  return DEFAULT_ROUTE_BY_ROLE[role as UserRole] || '/';
}
