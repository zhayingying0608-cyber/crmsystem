//路由
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import AppLayout from './components/Layout/AppLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Customers from './pages/Customers';
import PublicCustomers from './pages/PublicCustomers';
import Contacts from './pages/Contacts';
import FollowUps from './pages/FollowUps';
import Orders from './pages/Orders';
import Products from './pages/Products';
import Contracts from './pages/Contracts';
import Payments from './pages/Payments';
import Invoices from './pages/Invoices';
import Inventory from './pages/Inventory';
import Analytics from './pages/Analytics';
import CustomerAnalytics from './pages/Analytics/CustomerAnalytics';
import FunnelAnalytics from './pages/Analytics/FunnelAnalytics';
import FollowUpAnalytics from './pages/Analytics/FollowUpAnalytics';
import ContractAnalytics from './pages/Analytics/ContractAnalytics';
import DepartmentAnalytics from './pages/Analytics/DepartmentAnalytics';
import EmployeeAnalytics from './pages/Analytics/EmployeeAnalytics';
import Opportunities from './pages/Opportunities';
import Tasks from './pages/Tasks';
import Employees from './pages/Employees';
import Departments from './pages/Departments';
import Roles from './pages/Roles';
import Approvals from './pages/Approvals';
import CreateApproval from './pages/CreateApproval';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import ProtectedByRole from './access/ProtectedByRole';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '100vh',
          color: 'var(--muted-foreground)',
          fontSize: 14,
          fontFamily:
            "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
          background: 'var(--background)',
        }}
      >
        加载中...
      </div>
    );
  }

  return user ? <>{children}</> : <Navigate to="/login" />;
};

const AppRoutes = () => {
  const withRoleGuard = (path: string, element: React.ReactNode) => (
    <ProtectedByRole path={path}>{element}</ProtectedByRole>
  );

  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <AppLayout>
              <Routes>
                <Route path="/" element={withRoleGuard('/', <Dashboard />)} />
                <Route path="/customers" element={withRoleGuard('/customers', <Customers />)} />
                <Route path="/public-customers" element={withRoleGuard('/public-customers', <PublicCustomers />)} />
                <Route path="/contacts" element={withRoleGuard('/contacts', <Contacts />)} />
                <Route path="/follow-ups" element={withRoleGuard('/follow-ups', <FollowUps />)} />
                <Route path="/orders" element={withRoleGuard('/orders', <Orders />)} />
                <Route path="/products" element={withRoleGuard('/products', <Products />)} />
                <Route path="/contracts" element={withRoleGuard('/contracts', <Contracts />)} />
                <Route path="/payments" element={withRoleGuard('/payments', <Payments />)} />
                <Route path="/invoices" element={withRoleGuard('/invoices', <Invoices />)} />
                <Route path="/inventory" element={withRoleGuard('/inventory', <Inventory />)} />
                <Route path="/analytics" element={withRoleGuard('/analytics', <Analytics />)} />
                <Route path="/opportunities" element={withRoleGuard('/opportunities', <Opportunities />)} />
                <Route path="/tasks" element={withRoleGuard('/tasks', <Tasks />)} />
                <Route path="/employees" element={withRoleGuard('/employees', <Employees />)} />
                <Route path="/departments" element={withRoleGuard('/departments', <Departments />)} />
                <Route path="/roles" element={withRoleGuard('/roles', <Roles />)} />
                <Route path="/approvals" element={withRoleGuard('/approvals', <Approvals />)} />
                <Route path="/create-approval" element={withRoleGuard('/create-approval', <CreateApproval />)} />
                <Route path="/create-approval/:id" element={withRoleGuard('/create-approval', <CreateApproval />)} />
                <Route path="/analytics/customer" element={withRoleGuard('/analytics/customer', <CustomerAnalytics />)} />
                <Route path="/analytics/funnel" element={withRoleGuard('/analytics/funnel', <FunnelAnalytics />)} />
                <Route path="/analytics/followup" element={withRoleGuard('/analytics/followup', <FollowUpAnalytics />)} />
                <Route path="/analytics/contract" element={withRoleGuard('/analytics/contract', <ContractAnalytics />)} />
                <Route path="/analytics/department" element={withRoleGuard('/analytics/department', <DepartmentAnalytics />)} />
                <Route path="/analytics/employee" element={withRoleGuard('/analytics/employee', <EmployeeAnalytics />)} />
              </Routes>
            </AppLayout>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
};

const App: React.FC = () => {
  return (
    <Router future={{ v7_relativeSplatPath: true }}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </Router>
  );
};

export default App;
