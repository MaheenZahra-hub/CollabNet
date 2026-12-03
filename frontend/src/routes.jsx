import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/layout/ProtectedRoute';
import RoleBasedRoute from './components/layout/RoleBasedRoute';
import StudentLayout from './components/layout/StudentLayout';
import OrganizationLayout from './components/layout/OrganizationLayout';

// Public Views
import LandingPage from './features/student/pages/LandingPage';
import AuthEntry from './features/auth/pages/AuthEntry';
import Register from './features/auth/pages/Register';
import RegisterStudent from './features/auth/pages/RegisterStudent';
import RegisterOrg from './features/auth/pages/RegisterOrg';
import PendingApproval from './features/auth/pages/PendingApproval';
import Login from './features/auth/pages/Login';
import ForgotPassword from './features/auth/pages/ForgotPassword';
import SharedPortfolio from './features/student/pages/SharedPortfolio';

// Protected Views
import StudentDashboard from './features/student/pages/StudentDashboard';
import OrgDashboard from './features/organization/pages/OrgDashboard';
import CareerRoadmap from './features/ai-hub/pages/CareerRoadmap';
import OpportunityEngine from './features/ai-hub/pages/OpportunityEngine';
import StudentProfile from './features/student/pages/StudentProfile';
import StudentPortfolio from './features/student/pages/StudentPortfolio';
import TeammateDiscovery from './features/student/pages/TeammateDiscovery';
import PortfolioBuilder from './features/ai-hub/pages/PortfolioBuilder';
import StudentOnboarding from './features/student/pages/StudentOnboarding';
import AdminDashboard from './features/admin/pages/AdminDashboard';
import MyProjects from './features/student/pages/MyProjects';
import MyTeams from './features/student/pages/MyTeams';
import OpportunityFeed from './features/student/pages/OpportunityFeed';
import OpportunityDetail from './features/student/pages/OpportunityDetail';
import SavedOpportunities from './features/student/pages/SavedOpportunities';
import ApplicationTracking from './features/student/pages/ApplicationTracking';
import StudentNotifications from './features/student/pages/StudentNotifications';
import StudentSettings from './features/student/pages/StudentSettings';
import OrganizationOpportunities from './features/organization/pages/OrganizationOpportunities';
import OrganizationApplicants from './features/organization/pages/OrganizationApplicants';
import OrganizationSettings from './features/organization/pages/OrganizationSettings';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Pages */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/portfolio/:uid" element={<SharedPortfolio />} />
      <Route path="/auth" element={<AuthEntry />} />
      <Route path="/register" element={<Register />} />
      <Route path="/signup" element={<Register />} />
      <Route path="/register-student" element={<RegisterStudent />} />
      <Route path="/register-org" element={<RegisterOrg />} />
      <Route path="/login" element={<Login />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      {/* Protected Routes */}
      <Route element={<ProtectedRoute />}>
        {/* Student Workspace with Persistent Side Menu */}
        <Route element={<RoleBasedRoute allowedRoles={['student']} />}>
          <Route element={<StudentLayout />}>
            {/* Embedded Platform Overview (keeps Sidebar mounted on navbar anchor clicks) */}
            <Route path="/student/explore" element={<LandingPage />} />

            {/* Student Onboarding */}
            <Route path="/student-onboarding" element={<StudentOnboarding />} />
            <Route path="/student/onboarding" element={<StudentOnboarding />} />

            {/* Dashboard routes */}
            <Route path="/student-dashboard" element={<StudentDashboard />} />
            <Route path="/student/dashboard" element={<StudentDashboard />} />
            <Route path="/dashboard" element={<Navigate to="/student/dashboard" replace />} />
            <Route path="/dashboard/projects" element={<Navigate to="/student/projects" replace />} />

            {/* Student Sub-Pages */}
            <Route path="/student/projects" element={<MyProjects />} />
            <Route path="/student/teams" element={<MyTeams />} />
            <Route path="/student/applications" element={<MyTeams />} />
            <Route path="/student/opportunities" element={<OpportunityFeed />} />
            <Route path="/student/opportunities/:id" element={<OpportunityDetail />} />
            <Route path="/student/saved-opportunities" element={<SavedOpportunities />} />
            <Route path="/student/application-tracker" element={<ApplicationTracking />} />
            <Route path="/student/notifications" element={<StudentNotifications />} />
            <Route path="/student/settings" element={<StudentSettings />} />

            {/* Profile & Portfolio routes */}
            <Route path="/student/profile" element={<StudentProfile />} />
            <Route path="/profile/edit" element={<StudentProfile />} />
            <Route path="/student/portfolio" element={<StudentPortfolio />} />

            {/* Teammate Discovery */}
            <Route path="/student/discovery" element={<TeammateDiscovery />} />

            {/* AI Career Roadmap (both short and descriptive paths) */}
            <Route path="/ai-hub/roadmap" element={<CareerRoadmap />} />
            <Route path="/ai-hub/career-roadmap" element={<CareerRoadmap />} />

            {/* AI Opportunity Engine */}
            <Route path="/ai-hub/opportunities" element={<OpportunityEngine />} />
            <Route path="/ai-hub/opportunity-engine" element={<OpportunityEngine />} />

            {/* AI Portfolio Builder (both short and descriptive paths) */}
            <Route path="/ai-hub/portfolio" element={<PortfolioBuilder />} />
            <Route path="/ai-hub/portfolio-builder" element={<PortfolioBuilder />} />
          </Route>
        </Route>

        {/* Organization Workspace */}
        <Route element={<RoleBasedRoute allowedRoles={['organization']} />}>
          <Route path="/pending-approval" element={<PendingApproval />} />
          <Route element={<OrganizationLayout />}>
            <Route path="/org-dashboard" element={<Navigate to="/org/dashboard" replace />} />
            <Route path="/org/dashboard" element={<OrgDashboard />} />
            <Route path="/org/opportunities" element={<OrganizationOpportunities />} />
            <Route path="/org/applications" element={<OrganizationApplicants />} />
            <Route path="/org/profile" element={<RegisterOrg />} />
            <Route path="/org/settings" element={<OrganizationSettings />} />
          </Route>
        </Route>

        {/* Admin Workspace */}
        <Route element={<RoleBasedRoute allowedRoles={['admin']} />}>
          <Route path="/admin-dashboard" element={<AdminDashboard />} />
        </Route>
      </Route>

      {/* Catch-all fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}


