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
      return <Navigate to="/student-dashboard" replace />;
    }
    if (userRole === 'organization') {
      return <Navigate to="/org-dashboard" replace />;
    }
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}