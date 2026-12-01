import React, { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';

import useAuthStore from '@/store/authStore';
import useThemeStore from '@/store/themeStore';

// Layouts
import CandidateLayout from '@/components/layout/CandidateLayout';
import EmployerLayout from '@/components/layout/EmployerLayout';
import AdminLayout from '@/components/layout/AdminLayout';

// Public & Candidate Pages
import HomePage from '@/pages/candidate/HomePage';
import JobListPage from '@/pages/candidate/JobListPage';
import JobDetailPage from '@/pages/candidate/JobDetailPage';
import CompaniesPage from '@/pages/candidate/CompaniesPage';
import CompanyDetailPage from '@/pages/candidate/CompanyDetailPage';
import ProfilePage from '@/pages/candidate/ProfilePage';
import AppliedJobsPage from '@/pages/candidate/AppliedJobsPage';

// Auth Pages
import LoginPage from '@/pages/auth/LoginPage';
import RegisterPage from '@/pages/auth/RegisterPage';

// Employer Pages
import EmployerDashboard from '@/pages/employer/EmployerDashboard';
import PostJobPage from '@/pages/employer/PostJobPage';
import ManageJobsPage from '@/pages/employer/ManageJobsPage';
import CandidatesPage from '@/pages/employer/CandidatesPage';
import EmployerRegisterPage from '@/pages/employer/EmployerRegisterPage';
import EmployerPortalPage, { EmployerFeatureType } from '@/pages/employer/EmployerPortalPage';

// Admin Pages
import AdminDashboard from '@/pages/admin/AdminDashboard';
import AdminUsersPage from '@/pages/admin/AdminUsersPage';
import AdminCategoriesPage from '@/pages/admin/AdminCategoriesPage';
import AdminPendingJobsPage from '@/pages/admin/AdminPendingJobsPage';
import AdminAnalyticsPage from '@/pages/admin/AdminAnalyticsPage';

// Protected Route Guard
interface ProtectedRouteProps {
  children: React.ReactElement;
  roles?: string[];
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, roles }) => {
  const { user, isAuthenticated, isLoading } = useAuthStore();
  const location = useLocation();

  if (isLoading || (isAuthenticated && !user)) {
    return <div className="min-h-screen flex items-center justify-center">Đang tải...</div>;
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    // If not authorized for this role, redirect to appropriate home
    if (user.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
    if (user.role === 'employer') return <Navigate to="/employer/dashboard" replace />;
    return <Navigate to="/" replace />;
  }

  return children;
};

const EmployerFeatureRoute: React.FC<{
  feature: EmployerFeatureType;
  children: React.ReactElement;
}> = ({ feature, children }) => {
  const { user, isAuthenticated, isLoading } = useAuthStore();

  if (isLoading || (isAuthenticated && !user)) {
    return <div className="min-h-screen flex items-center justify-center">Đang tải...</div>;
  }

  if (isAuthenticated && user?.role === 'employer') {
    return <EmployerLayout>{children}</EmployerLayout>;
  }

  if (isAuthenticated && user?.role === 'admin') {
    return <AdminLayout>{children}</AdminLayout>;
  }

  return (
    <CandidateLayout>
      <EmployerPortalPage feature={feature} />
    </CandidateLayout>
  );
};

const EmployerOrAdminLayout: React.FC = () => {
  const { user } = useAuthStore();
  if (user?.role === 'admin') {
    return <AdminLayout />;
  }
  return <EmployerLayout />;
};

const App: React.FC = () => {
  const { loadUser } = useAuthStore();
  const { isDark } = useThemeStore();
  const location = useLocation();

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  // Apply dark mode class to html document
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDark]);

  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            borderRadius: '12px',
            background: isDark ? '#1f2937' : '#ffffff',
            color: isDark ? '#f3f4f6' : '#111827',
            border: isDark ? '1px solid #374151' : '1px solid #e5e7eb',
            fontSize: '13px',
          },
        }}
      />

      <Routes>
        {/* Candidate & Public Routes (CandidateLayout) */}
        <Route element={<CandidateLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/jobs" element={<JobListPage />} />
          <Route path="/jobs/:id" element={<JobDetailPage />} />
          <Route path="/companies" element={<CompaniesPage />} />
          <Route path="/companies/:id" element={<CompanyDetailPage />} />
          <Route path="/employer/register" element={<EmployerRegisterPage />} />

          {/* Protected Candidate routes */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute roles={['candidate']}>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/applied-jobs"
            element={
              <ProtectedRoute roles={['candidate']}>
                <AppliedJobsPage />
              </ProtectedRoute>
            }
          />
        </Route>

        {/* Auth routes without main header/footer */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Employer Feature Routes (Public Portal for Guests, Workspace for Employers) */}
        <Route
          path="/employer/post-job"
          element={
            <EmployerFeatureRoute feature="post-job">
              <PostJobPage />
            </EmployerFeatureRoute>
          }
        />
        <Route
          path="/employer/jobs"
          element={
            <EmployerFeatureRoute feature="manage-jobs">
              <ManageJobsPage />
            </EmployerFeatureRoute>
          }
        />
        <Route
          path="/employer/candidates"
          element={
            <EmployerFeatureRoute feature="candidates">
              <CandidatesPage />
            </EmployerFeatureRoute>
          }
        />

        {/* Protected Employer / Admin Shared Job Edit Route */}
        <Route
          path="/employer/jobs/:id/edit"
          element={
            <ProtectedRoute roles={['employer', 'admin']}>
              <EmployerOrAdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<PostJobPage />} />
        </Route>

        {/* Protected Employer Routes (EmployerLayout) */}
        <Route
          path="/employer"
          element={
            <ProtectedRoute roles={['employer']}>
              <EmployerLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/employer/dashboard" replace />} />
          <Route path="dashboard" element={<EmployerDashboard />} />
        </Route>

        {/* Admin Routes (AdminLayout) */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={['admin']}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="job-categories" element={<AdminCategoriesPage />} />
          <Route path="pending-jobs" element={<AdminPendingJobsPage />} />
          <Route path="analytics" element={<AdminAnalyticsPage />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
};

export default App;

