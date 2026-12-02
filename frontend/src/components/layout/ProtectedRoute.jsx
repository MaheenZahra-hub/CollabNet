import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/authContext";
import Spinner from "../ui/Spinner";

export default function ProtectedRoute() {
  const { user, emailVerified, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Spinner label="Checking your session..." />;
  }

  // Redirect unauthenticated visitors to login.
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Require email verification before accessing protected routes.
  if (!emailVerified) {
    return <Navigate to="/verify-email" replace />;
  }

  return <Outlet />;
}
