import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './features/auth/pages/Login';
import StudentDashboard from './features/student/pages/StudentDashboard';

export default function AppRoutes() {
  const isAuthenticated = false;

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/login" element={<Login />} />
      <Route
        path="/dashboard"
        element={isAuthenticated ? <StudentDashboard /> : <Navigate to="/login" replace />}
      />
    </Routes>
  );
}
