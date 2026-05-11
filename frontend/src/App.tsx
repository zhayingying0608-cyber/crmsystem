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
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <AppLayout>
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/customers" element={<Customers />} />
                <Route path="/public-customers" element={<PublicCustomers />} />
                <Route path="/contacts" element={<Contacts />} />
                <Route path="/follow-ups" element={<FollowUps />} />
                <Route path="/orders" element={<Orders />} />
                <Route path="/products" element={<Products />} />
                <Route path="/contracts" element={<Contracts />} />
                <Route path="/payments" element={<Payments />} />
                <Route path="/invoices" element={<Invoices />} />
                <Route path="/inventory" element={<Inventory />} />
                <Route path="/analytics" element={<Analytics />} />
                <Route path="/opportunities" element={<Opportunities />} />
                <Route path="/tasks" element={<Tasks />} />
                <Route path="/employees" element={<Employees />} />
                <Route path="/departments" element={<Departments />} />
                <Route path="/roles" element={<Roles />} />
                <Route path="/approvals" element={<Approvals />} />
                <Route path="/create-approval" element={<CreateApproval />} />
                <Route path="/analytics/customer" element={<CustomerAnalytics />} />
                <Route path="/analytics/funnel" element={<FunnelAnalytics />} />
                <Route path="/analytics/followup" element={<FollowUpAnalytics />} />
                <Route path="/analytics/contract" element={<ContractAnalytics />} />
                <Route path="/analytics/department" element={<DepartmentAnalytics />} />
                <Route path="/analytics/employee" element={<EmployeeAnalytics />} />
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

