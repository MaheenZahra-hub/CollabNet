import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/authContext';
import Spinner from '../ui/Spinner';

export default function ProtectedRoute() {
  const { user, loading } = useAuth();

  if (loading) {
    return <Spinner label="Checking your session..." />;
  }

  // Redirect unauthenticated visitors to login
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}