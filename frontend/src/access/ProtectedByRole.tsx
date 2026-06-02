import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { getDefaultRouteForRole, hasRouteAccess } from './roleAccess';

interface ProtectedByRoleProps {
  children: React.ReactNode;
  path: string;
}

const ProtectedByRole: React.FC<ProtectedByRoleProps> = ({ children, path }) => {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!hasRouteAccess(user.role, path)) {
    return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
  }

  return <>{children}</>;
};

export default ProtectedByRole;
