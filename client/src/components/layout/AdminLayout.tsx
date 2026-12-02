import React, { useState } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Tags,
  FileCheck,
  BarChart3,
  Briefcase,
  Building2,
  UserCheck,
  Sun,
  Moon,
  LogOut,
  ShieldCheck,
  ExternalLink,
  CreditCard
} from 'lucide-react';
import Sidebar, { SidebarItem } from './Sidebar';
import NotificationBell from '@/components/common/NotificationBell';
import AIChatWidget from '@/components/ai/AIChatWidget';
import useAuthStore from '@/store/authStore';
import useThemeStore from '@/store/themeStore';

interface AdminLayoutProps {
  children?: React.ReactNode;
}

const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
  const [collapsed, setCollapsed] = useState(false);
  const { user, logout } = useAuthStore();
  const { isDark, toggleTheme } = useThemeStore();
  const navigate = useNavigate();

  const sidebarItems: SidebarItem[] = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/admin/dashboard' },
    { icon: Users, label: 'Quản lý người dùng', path: '/admin/users' },
    { icon: Building2, label: 'Doanh nghiệp đăng ký', path: '/admin/companies' },
    { icon: CreditCard, label: 'Thanh toán Premium', path: '/admin/payments' },
    { icon: Tags, label: 'Ngành nghề & Danh mục', path: '/admin/job-categories' },
    { icon: FileCheck, label: 'Duyệt tin tuyển dụng', path: '/admin/pending-jobs' },
    { icon: Briefcase, label: 'Quản lý tin toàn sàn', path: '/employer/jobs' },
    { icon: UserCheck, label: 'Hồ sơ ứng viên toàn sàn', path: '/employer/candidates' },
    { icon: BarChart3, label: 'Báo cáo & Phân tích', path: '/admin/analytics' },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 text-gray-900 dark:text-gray-100 flex">
      {/* Sidebar */}
      <Sidebar
        items={sidebarItems}
        collapsed={collapsed}
        onToggle={() => setCollapsed(!collapsed)}
      />

      {/* Main Content Area */}
      <div className={`flex-1 flex flex-col transition-all duration-300 ${collapsed ? 'ml-[72px]' : 'ml-64'}`}>
        {/* Top Navbar */}
        <header className="h-16 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 px-6 flex items-center justify-between sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin Portal
            </span>
            <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
              Hệ thống Quản trị Viên
            </span>
          </div>

          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="text-xs text-gray-500 hover:text-primary-600 dark:text-gray-400 dark:hover:text-primary-400 flex items-center gap-1 font-medium transition-colors"
              target="_blank"
            >
              <span>Xem trang chính</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>

            <NotificationBell />

            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              title="Đổi giao diện"
            >
              {isDark ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-gray-600" />}
            </button>

            <div className="flex items-center gap-3 pl-3 border-l border-gray-200 dark:border-gray-800">
              <div className="w-8 h-8 rounded-full bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-400 flex items-center justify-center font-bold text-xs">
                AD
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-sm font-medium leading-none text-gray-900 dark:text-white">
                  Quản trị viên
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{user?.email || 'admin@jobportal.com'}</p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="p-1.5 text-gray-400 hover:text-red-500 dark:hover:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors ml-2"
                title="Đăng xuất"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-6 md:p-8 flex-1 overflow-y-auto">
          {children || <Outlet />}
        </main>
      </div>

      {/* Floating Admin AI Copilot Chatbot */}
      <AIChatWidget />
    </div>
  );
};

export default AdminLayout;

