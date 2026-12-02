import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Briefcase,
  Sun,
  Moon,
  Menu,
  X,
  User,
  FileText,
  LogOut,
  ChevronDown,
  ShieldCheck,
  LayoutDashboard,
  PlusCircle,
  Users,
  Crown,
  BarChart3,
  FileCheck,
  Sparkles,
  Bookmark,
} from 'lucide-react';
import useAuthStore from '@/store/authStore';
import useThemeStore from '@/store/themeStore';
import NotificationBell from '@/components/common/NotificationBell';

const ROLE_META: Record<string, { label: string; badgeClass: string }> = {
  admin: {
    label: 'QTV • Quản trị viên',
    badgeClass: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  },
  employer: {
    label: 'NTD • Nhà tuyển dụng',
    badgeClass: 'bg-primary-100 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300',
  },
  candidate: {
    label: 'UV • Ứng viên',
    badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  },
};

const Header: React.FC = () => {
  const { user, profile, company, isAuthenticated, logout } = useAuthStore();
  const { isDark, toggleTheme } = useThemeStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [aiDropdownOpen, setAiDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const aiDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
      if (aiDropdownRef.current && !aiDropdownRef.current.contains(e.target as Node)) {
        setAiDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setAiDropdownOpen(false);
  }, [location.pathname]);

  const navLinks = [
    { to: '/', label: 'Trang chủ' },
    { to: '/jobs', label: 'Việc làm' },
    { to: '/companies', label: 'Công ty' },
    ...(isAuthenticated && user?.role === 'candidate'
      ? [
          { to: '/dashboard', label: 'Tổng quan' },
          { to: '/saved-jobs', label: 'Việc đã lưu' },
          { to: '/applied-jobs', label: 'Việc đã nộp' },
        ]
      : []),
    ...(!isAuthenticated ? [{ to: '/employer/register', label: 'Nhà tuyển dụng' }] : []),
  ];

  const roleMeta = user?.role ? ROLE_META[user.role] : null;

  const isActive = (path: string) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
    setDropdownOpen(false);
  };

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-white/80 dark:bg-gray-950/80 backdrop-blur-xl border-b border-gray-100 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="w-9 h-9 bg-primary-600 rounded-xl flex items-center justify-center group-hover:bg-primary-700 transition-colors">
                <Briefcase className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-gray-900 dark:text-white">
                Job<span className="text-primary-600">Portal</span>
              </span>
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
                    isActive(link.to)
                      ? 'text-primary-600 bg-primary-50 dark:bg-primary-900/20 dark:text-primary-400'
                      : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  {link.label}
                </Link>
              ))}

              {(!isAuthenticated || user?.role === 'candidate') && (
                <div className="relative" ref={aiDropdownRef}>
                  <button
                    type="button"
                    onClick={() => setAiDropdownOpen(!aiDropdownOpen)}
                    className={`px-3.5 py-2 rounded-xl text-sm font-semibold inline-flex items-center gap-1.5 transition-all duration-200 ${
                      isActive('/ai')
                        ? 'text-indigo-700 bg-indigo-50 dark:bg-indigo-950/40 dark:text-indigo-300'
                        : 'text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/30'
                    }`}
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Trợ lý AI</span>
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>

                  {aiDropdownOpen && (
                    <div className="absolute left-0 mt-2 w-60 z-50 bg-white dark:bg-gray-900 rounded-xl shadow-lg border border-gray-100 dark:border-gray-800 py-1.5 animate-fade-in">
                      <Link
                        to="/ai/recommendations"
                        onClick={() => setAiDropdownOpen(false)}
                        className="block px-4 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 hover:text-indigo-600"
                      >
                        <p className="font-semibold">AI Gợi ý việc làm</p>
                        <p className="text-[11px] text-gray-400">Đề xuất việc làm hợp hồ sơ</p>
                      </Link>
                      <Link
                        to="/ai/cv-analyzer"
                        onClick={() => setAiDropdownOpen(false)}
                        className="block px-4 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 hover:text-indigo-600"
                      >
                        <p className="font-semibold">AI Phân tích & So khớp CV</p>
                        <p className="text-[11px] text-gray-400">Chấm điểm & đối chiếu JD</p>
                      </Link>
                      <Link
                        to="/ai/interview"
                        onClick={() => setAiDropdownOpen(false)}
                        className="block px-4 py-2.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 hover:text-indigo-600"
                      >
                        <p className="font-semibold">AI Luyện phỏng vấn</p>
                        <p className="text-[11px] text-gray-400">Thực hành & góp ý câu trả lời</p>
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </nav>

            {/* Right Side */}
            <div className="flex items-center gap-2">
              {/* Quick Role Workspace Buttons */}
              {isAuthenticated && user?.role === 'employer' && (
                <div className="hidden lg:flex items-center gap-2 mr-1">
                  <Link
                    to="/employer/dashboard"
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-primary-50 text-primary-700 hover:bg-primary-100 dark:bg-primary-900/30 dark:text-primary-300 transition-colors inline-flex items-center gap-1.5"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span>Kênh Tuyển Dụng</span>
                  </Link>
                  <Link
                    to="/employer/post-job"
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-primary-600 text-white hover:bg-primary-700 transition-colors inline-flex items-center gap-1.5 shadow-sm"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>Đăng tin</span>
                  </Link>
                </div>
              )}

              {isAuthenticated && user?.role === 'admin' && (
                <Link
                  to="/admin/dashboard"
                  className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 mr-1 rounded-xl text-xs font-semibold bg-red-600 hover:bg-red-700 text-white transition-colors shadow-sm"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Trang Quản Trị</span>
                </Link>
              )}

              {/* Notification Bell */}
              {isAuthenticated && <NotificationBell />}

              {/* Theme Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                className="p-2 rounded-xl text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 transition-colors"
                aria-label="Toggle theme"
              >
                {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>

              {isAuthenticated && user ? (
                <div className="relative hidden md:block" ref={dropdownRef}>
                  <button
                    type="button"
                    onClick={() => setDropdownOpen(!dropdownOpen)}
                    className="flex items-center gap-2 p-1.5 pr-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                  >
                    {profile?.avatar ? (
                      <img
                        src={profile.avatar}
                        alt={profile.full_name}
                        className="w-8 h-8 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-lg bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                        <User className="w-4 h-4 text-primary-600 dark:text-primary-400" />
                      </div>
                    )}
                    <div className="text-left">
                      <span className="block text-sm font-medium text-gray-700 dark:text-gray-300 max-w-[140px] truncate leading-tight">
                        {company?.company_name || profile?.full_name || user.email}
                      </span>
                      {roleMeta && (
                        <span className={`inline-block px-1.5 py-0.2 rounded text-[10px] font-bold mt-0.5 ${roleMeta.badgeClass}`}>
                          {roleMeta.label}
                        </span>
                      )}
                    </div>
                    <ChevronDown className="w-4 h-4 text-gray-400" />
                  </button>

                  {dropdownOpen && (
                    <div className="absolute right-0 mt-2 w-60 z-50 bg-white dark:bg-gray-900 rounded-xl shadow-lg border border-gray-100 dark:border-gray-800 py-1.5 animate-fade-in">
                      <div className="px-4 py-2.5 border-b border-gray-100 dark:border-gray-800">
                        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                          {company?.company_name || profile?.full_name || user.email}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 truncate">{user.email}</p>
                        {roleMeta && (
                          <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold mt-1.5 ${roleMeta.badgeClass}`}>
                            {roleMeta.label}
                          </span>
                        )}
                      </div>

                      {user.role === 'candidate' && (
                        <>
                          <Link
                            to="/dashboard"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                          >
                            <LayoutDashboard className="w-4 h-4" />
                            Dashboard ứng viên
                          </Link>
                          <Link
                            to="/profile"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                          >
                            <User className="w-4 h-4" />
                            Hồ sơ & CV của tôi
                          </Link>
                          <Link
                            to="/saved-jobs"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                          >
                            <Bookmark className="w-4 h-4" />
                            Việc làm đã lưu
                          </Link>
                          <Link
                            to="/applied-jobs"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                          >
                            <FileText className="w-4 h-4" />
                            Việc đã ứng tuyển
                          </Link>
                        </>
                      )}

                      {user.role === 'employer' && (
                        <>
                          <Link
                            to="/employer/dashboard"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                          >
                            <LayoutDashboard className="w-4 h-4" />
                            Tổng quan tuyển dụng
                          </Link>
                          <Link
                            to="/employer/post-job"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                          >
                            <PlusCircle className="w-4 h-4" />
                            Đăng tin mới
                          </Link>
                          <Link
                            to="/employer/jobs"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                          >
                            <Briefcase className="w-4 h-4" />
                            Quản lý tin đăng
                          </Link>
                          <Link
                            to="/employer/candidates"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                          >
                            <Users className="w-4 h-4" />
                            Hồ sơ ứng viên
                          </Link>
                          <Link
                            to="/employer/premium"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/20 transition-colors font-medium"
                          >
                            <Crown className="w-4 h-4" />
                            Gói VIP Premium
                          </Link>
                        </>
                      )}

                      {user.role === 'admin' && (
                        <>
                          <Link
                            to="/admin/dashboard"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                          >
                            <ShieldCheck className="w-4 h-4 text-red-500" />
                            Trang quản trị hệ thống
                          </Link>
                          <Link
                            to="/admin/users"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                          >
                            <Users className="w-4 h-4" />
                            Quản lý tài khoản
                          </Link>
                          <Link
                            to="/admin/pending-jobs"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                          >
                            <FileCheck className="w-4 h-4" />
                            Duyệt tin tuyển dụng
                          </Link>
                          <Link
                            to="/admin/analytics"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                          >
                            <BarChart3 className="w-4 h-4" />
                            Báo cáo & Phân tích
                          </Link>
                        </>
                      )}

                      <div className="border-t border-gray-100 dark:border-gray-800 mt-1.5 pt-1.5">
                        <button
                          onClick={handleLogout}
                          className="flex items-center gap-2.5 w-full px-4 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                        >
                          <LogOut className="w-4 h-4" />
                          Đăng xuất
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="hidden md:flex items-center gap-2">
                  <Link
                    to="/login"
                    className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-xl transition-colors"
                  >
                    Đăng nhập
                  </Link>
                  <Link
                    to="/register"
                    className="px-4 py-2 text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 rounded-xl transition-colors shadow-sm"
                  >
                    Đăng ký
                  </Link>
                </div>
              )}

              {/* Mobile Menu Button */}
              <button
                onClick={() => setMobileOpen(!mobileOpen)}
                className="p-2 rounded-xl text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 transition-colors md:hidden"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-30 md:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
          <div className="absolute top-16 right-0 w-72 h-[calc(100vh-4rem)] bg-white dark:bg-gray-950 border-l border-gray-100 dark:border-gray-800 animate-slide-in overflow-y-auto">
            <nav className="p-4 space-y-1">
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`block px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                    isActive(link.to)
                      ? 'text-primary-600 bg-primary-50 dark:bg-primary-900/20 dark:text-primary-400'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
                  }`}
                >
                  {link.label}
                </Link>
              ))}

              <div className="border-t border-gray-100 dark:border-gray-800 my-3 pt-3">
                {isAuthenticated && user ? (
                  <>
                    <div className="px-4 py-2 mb-2">
                      <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {company?.company_name || profile?.full_name || user.email}
                      </p>
                      <p className="text-xs text-gray-500 truncate">{user.email}</p>
                      {roleMeta && (
                        <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold mt-1.5 ${roleMeta.badgeClass}`}>
                          {roleMeta.label}
                        </span>
                      )}
                    </div>

                    {user.role === 'candidate' && (
                      <>
                        <Link
                          to="/dashboard"
                          className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
                        >
                          <LayoutDashboard className="w-4 h-4" />
                          Dashboard ứng viên
                        </Link>
                        <Link
                          to="/profile"
                          className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
                        >
                          <User className="w-4 h-4" />
                          Hồ sơ & CV của tôi
                        </Link>
                        <Link
                          to="/saved-jobs"
                          className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
                        >
                          <Bookmark className="w-4 h-4" />
                          Việc làm đã lưu
                        </Link>
                        <Link
                          to="/applied-jobs"
                          className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
                        >
                          <FileText className="w-4 h-4" />
                          Việc đã ứng tuyển
                        </Link>
                        <Link
                          to="/ai/recommendations"
                          className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 font-medium"
                        >
                          <Sparkles className="w-4 h-4" />
                          AI Gợi ý việc làm
                        </Link>
                        <Link
                          to="/ai/cv-analyzer"
                          className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 font-medium"
                        >
                          <Sparkles className="w-4 h-4" />
                          AI Phân tích CV
                        </Link>
                        <Link
                          to="/ai/interview"
                          className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 font-medium"
                        >
                          <Sparkles className="w-4 h-4" />
                          AI Luyện phỏng vấn
                        </Link>
                      </>
                    )}

                    {user.role === 'employer' && (
                      <>
                        <Link
                          to="/employer/dashboard"
                          className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
                        >
                          <LayoutDashboard className="w-4 h-4" />
                          Tổng quan tuyển dụng
                        </Link>
                        <Link
                          to="/employer/post-job"
                          className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
                        >
                          <PlusCircle className="w-4 h-4" />
                          Đăng tin mới
                        </Link>
                        <Link
                          to="/employer/jobs"
                          className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
                        >
                          <Briefcase className="w-4 h-4" />
                          Quản lý tin đăng
                        </Link>
                        <Link
                          to="/employer/candidates"
                          className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
                        >
                          <Users className="w-4 h-4" />
                          Hồ sơ ứng viên
                        </Link>
                        <Link
                          to="/employer/premium"
                          className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-900/20 font-medium"
                        >
                          <Crown className="w-4 h-4" />
                          Gói VIP Premium
                        </Link>
                      </>
                    )}

                    {user.role === 'admin' && (
                      <>
                        <Link
                          to="/admin/dashboard"
                          className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
                        >
                          <ShieldCheck className="w-4 h-4 text-red-500" />
                          Trang quản trị hệ thống
                        </Link>
                        <Link
                          to="/admin/users"
                          className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
                        >
                          <Users className="w-4 h-4" />
                          Quản lý tài khoản
                        </Link>
                        <Link
                          to="/admin/pending-jobs"
                          className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
                        >
                          <FileCheck className="w-4 h-4" />
                          Duyệt tin tuyển dụng
                        </Link>
                        <Link
                          to="/admin/analytics"
                          className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
                        >
                          <BarChart3 className="w-4 h-4" />
                          Báo cáo & Phân tích
                        </Link>
                      </>
                    )}

                    <button
                      onClick={handleLogout}
                      className="flex items-center gap-2.5 w-full px-4 py-3 rounded-xl text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20"
                    >
                      <LogOut className="w-4 h-4" />
                      Đăng xuất
                    </button>
                  </>
                ) : (
                  <div className="space-y-2">
                    <Link
                      to="/login"
                      className="block w-full px-4 py-3 text-center text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-700"
                    >
                      Đăng nhập
                    </Link>
                    <Link
                      to="/register"
                      className="block w-full px-4 py-3 text-center text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 rounded-xl"
                    >
                      Đăng ký
                    </Link>
                  </div>
                )}
              </div>
            </nav>
          </div>
        </div>
      )}
    </>
  );
};

export default Header;
