import React, { useState } from 'react';
import { Outlet, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  Briefcase,
  Users,
  Sun,
  Moon,
  LogOut,
  Building2,
  ExternalLink,
  Crown
} from 'lucide-react';
import Sidebar, { SidebarItem } from './Sidebar';
import NotificationBell from '@/components/common/NotificationBell';
import AIChatWidget from '@/components/ai/AIChatWidget';
import useAuthStore from '@/store/authStore';
import useThemeStore from '@/store/themeStore';
import PremiumBadge from '@/components/common/PremiumBadge';

interface EmployerLayoutProps {
  children?: React.ReactNode;
}

const EmployerLayout: React.FC<EmployerLayoutProps> = ({ children }) => {
  const [collapsed, setCollapsed] = useState(false);
  const { user, company, logout } = useAuthStore();
  const { isDark, toggleTheme } = useThemeStore();
  const navigate = useNavigate();

  const sidebarItems: SidebarItem[] = [
    { icon: LayoutDashboard, label: 'Tổng quan', path: '/employer/dashboard' },
    { icon: PlusCircle, label: 'Đăng tin tuyển dụng', path: '/employer/post-job' },
    { icon: Briefcase, label: 'Quản lý tin đăng', path: '/employer/jobs' },
    { icon: Users, label: 'Hồ sơ ứng viên', path: '/employer/candidates' },
    { icon: Crown, label: 'Gói Premium VIP', path: '/employer/premium' },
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
            <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-primary-100 text-primary-700 dark:bg-primary-900/30 dark:text-primary-400">
              Nhà Tuyển Dụng
            </span>
            <span className="text-sm font-medium text-gray-600 dark:text-gray-300">
              {company?.company_name || 'Quản lý tuyển dụng'}
            </span>
            {company?.is_premium ? (
              <Link to="/employer/premium" className="hover:opacity-90 transition-opacity">
                <PremiumBadge plan={company.premium_plan || 'vip'} size="sm" />
              </Link>
            ) : (
              <Link
                to="/employer/premium"
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 hover:bg-amber-200 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 transition-colors"
              >
                <Crown className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                <span>Nâng cấp VIP</span>
              </Link>
            )}
          </div>

          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="text-xs text-gray-500 hover:text-primary-600 dark:text-gray-400 dark:hover:text-primary-400 flex items-center gap-1 font-medium transition-colors"
              target="_blank"
            >
              <span>Xem trang việc làm</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>

            <NotificationBell />

            <button
              onClick={toggleTheme}
              className="p-2 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
              title="Đổi giao diện"
            >
              {isDark ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-gray-600" />}
            </button>

            <div className="flex items-center gap-3 pl-3 border-l border-gray-200 dark:border-gray-800">
              <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-900/40 text-primary-600 dark:text-primary-400 flex items-center justify-center font-bold text-xs">
                {company?.company_name ? company.company_name.charAt(0).toUpperCase() : 'E'}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-sm font-medium leading-none text-gray-900 dark:text-white">
                  {company?.company_name || user?.email}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{user?.email}</p>
              </div>
              <button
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

      {/* Floating Employer AI Recruitment Copilot */}
      <AIChatWidget />
    </div>
  );
};

export default EmployerLayout;

