import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/layout/ProtectedRoute';
import RoleBasedRoute from './components/layout/RoleBasedRoute';

// Public Views
import LandingPage from './features/student/pages/LandingPage';
import RegisterStudent from './features/auth/pages/RegisterStudent';
import Login from './features/auth/pages/Login';

// Protected Views
import StudentDashboard from './features/student/pages/StudentDashboard';
import OrgDashboard from './features/organization/pages/OrgDashboard';
import CareerRoadmap from './features/ai-hub/pages/CareerRoadmap';
import StudentPortfolio from './features/student/pages/StudentPortfolio';
import TeammateDiscovery from './features/student/pages/TeammateDiscovery';
import PortfolioBuilder from './features/ai-hub/pages/PortfolioBuilder';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Pages */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/register-student" element={<RegisterStudent />} />
      <Route path="/login" element={<Login />} />

      {/* Protected Routes */}
      <Route element={<ProtectedRoute />}>
        {/* Student Access */}
        <Route element={<RoleBasedRoute allowedRoles={['student']} />}>
          <Route path="/student-dashboard" element={<StudentDashboard />} />
          <Route path="/student/dashboard" element={<StudentDashboard />} />
          <Route path="/student/profile" element={<StudentPortfolio />} />
          <Route path="/student/portfolio" element={<StudentPortfolio />} />
          <Route path="/student/discovery" element={<TeammateDiscovery />} />
          <Route path="/ai-hub/roadmap" element={<CareerRoadmap />} />
          <Route path="/ai-hub/portfolio" element={<PortfolioBuilder />} />
        </Route>

        {/* Organization Access */}
        <Route element={<RoleBasedRoute allowedRoles={['organization']} />}>
          <Route path="/org-dashboard" element={<OrgDashboard />} />
        </Route>
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}