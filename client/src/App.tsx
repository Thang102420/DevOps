import React, { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';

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
import CandidateDashboard from '@/pages/candidate/CandidateDashboard';
import SavedJobsPage from '@/pages/candidate/SavedJobsPage';
import NotificationsPage from '@/pages/common/NotificationsPage';
import JobRecommendationsPage from '@/pages/candidate/JobRecommendationsPage';
import CVAnalyzerPage from '@/pages/candidate/CVAnalyzerPage';
import AIInterviewPage from '@/pages/candidate/AIInterviewPage';

// Auth Pages
import LoginPage from '@/pages/auth/LoginPage';
import RegisterPage from '@/pages/auth/RegisterPage';

// Employer Pages
import EmployerDashboard from '@/pages/employer/EmployerDashboard';
import PostJobPage from '@/pages/employer/PostJobPage';
import ManageJobsPage from '@/pages/employer/ManageJobsPage';
import CandidatesPage from '@/pages/employer/CandidatesPage';
import EmployerPremiumPage from '@/pages/employer/EmployerPremiumPage';
import EmployerRegisterPage from '@/pages/employer/EmployerRegisterPage';
import EmployerPortalPage, { EmployerFeatureType } from '@/pages/employer/EmployerPortalPage';

// Admin Pages
import AdminDashboard from '@/pages/admin/AdminDashboard';
import AdminUsersPage from '@/pages/admin/AdminUsersPage';
import AdminCompaniesPage from '@/pages/admin/AdminCompaniesPage';
import AdminCategoriesPage from '@/pages/admin/AdminCategoriesPage';
import AdminPendingJobsPage from '@/pages/admin/AdminPendingJobsPage';
import AdminAnalyticsPage from '@/pages/admin/AdminAnalyticsPage';
import AdminPaymentsPage from '@/pages/admin/AdminPaymentsPage';

// Unauthorized Redirect Helper (shows toast once cleanly)
const UnauthorizedRedirect: React.FC<{ to: string; message: string }> = ({ to, message }) => {
  useEffect(() => {
    toast.error(message, { id: 'rbac-unauthorized' });
  }, [message]);
  return <Navigate to={to} replace />;
};

function getRoleHomePath(role?: string): string {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'employer') return '/employer/dashboard';
  return '/';
}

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
    return (
      <UnauthorizedRedirect
        to={getRoleHomePath(user.role)}
        message="Bạn không có quyền truy cập vào trang này."
      />
    );
  }

  return children;
};

const EmployerFeatureRoute: React.FC<{
  feature: EmployerFeatureType;
  children: React.ReactElement;
  allowAdmin?: boolean;
}> = ({ feature, children, allowAdmin = false }) => {
  const { user, isAuthenticated, isLoading } = useAuthStore();

  if (isLoading || (isAuthenticated && !user)) {
    return <div className="min-h-screen flex items-center justify-center">Đang tải...</div>;
  }

  if (isAuthenticated && user?.role === 'employer') {
    return <EmployerLayout>{children}</EmployerLayout>;
  }

  if (isAuthenticated && user?.role === 'admin') {
    if (allowAdmin) {
      return <AdminLayout>{children}</AdminLayout>;
    }
    return (
      <UnauthorizedRedirect
        to="/admin/dashboard"
        message="Chức năng đăng tin tuyển dụng chỉ dành cho tài khoản Nhà tuyển dụng."
      />
    );
  }

  if (isAuthenticated && user?.role === 'candidate') {
    return (
      <UnauthorizedRedirect
        to="/"
        message="Tài khoản Ứng viên không có quyền truy cập khu vực Nhà tuyển dụng."
      />
    );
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
            path="/dashboard"
            element={
              <ProtectedRoute roles={['candidate']}>
                <CandidateDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/saved-jobs"
            element={
              <ProtectedRoute roles={['candidate']}>
                <SavedJobsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/notifications"
            element={
              <ProtectedRoute>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />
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
          <Route
            path="/ai/recommendations"
            element={
              <ProtectedRoute roles={['candidate']}>
                <JobRecommendationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/ai/cv-analyzer"
            element={
              <ProtectedRoute roles={['candidate']}>
                <CVAnalyzerPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/ai/interview"
            element={
              <ProtectedRoute roles={['candidate']}>
                <AIInterviewPage />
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
            <EmployerFeatureRoute feature="post-job" allowAdmin={false}>
              <PostJobPage />
            </EmployerFeatureRoute>
          }
        />
        <Route
          path="/employer/jobs"
          element={
            <EmployerFeatureRoute feature="manage-jobs" allowAdmin={true}>
              <ManageJobsPage />
            </EmployerFeatureRoute>
          }
        />
        <Route
          path="/employer/candidates"
          element={
            <EmployerFeatureRoute feature="candidates" allowAdmin={true}>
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

        {/* Protected Employer-Only Routes (EmployerLayout) */}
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
          <Route path="premium" element={<EmployerPremiumPage />} />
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
          <Route path="companies" element={<AdminCompaniesPage />} />
          <Route path="payments" element={<AdminPaymentsPage />} />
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

