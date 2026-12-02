/**
 * @file RoleBasedRoute.jsx
 * @description Route guard restricting access by user role and redirecting cross-role or un-onboarded users safely.
 */

import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/authContext';
import Spinner from '../ui/Spinner';

export default function RoleBasedRoute({ allowedRoles }) {
  const { userRole, loading } = useAuth();

  if (loading) {
    return <Spinner label="Verifying access..." />;
  }

  if (!allowedRoles.includes(userRole)) {
    if (userRole === 'student') {
      return <Navigate to="/student/dashboard" replace />;
    }
    if (userRole === 'organization') {
      return <Navigate to="/org/dashboard" replace />;
    }
    // Authenticated users without a finalized role are sent to complete registration
    return <Navigate to="/register" replace />;
  }

  return <Outlet />;
}