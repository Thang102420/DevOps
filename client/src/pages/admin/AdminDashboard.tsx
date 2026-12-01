import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Briefcase,
  Building2,
  FileCheck,
  BarChart3,
  CheckCircle,
  Clock,
  ArrowRight,
  ShieldCheck,
  Tags
} from 'lucide-react';
import { adminService } from '@/services/adminService';
import StatCard from '@/components/common/StatCard';
import Spinner from '@/components/common/Spinner';

const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        const res = await adminService.getDashboard();
        setStats(res.stats || {});
      } catch (err) {
        console.error('Failed to load admin stats', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Banner */}
      <div className="bg-gradient-to-r from-red-600 via-rose-600 to-indigo-700 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <span className="text-xs uppercase tracking-wider font-semibold text-rose-200 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            Hệ thống Quản Trị Viên Toàn Quyền
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
            Bảng điều khiển Tổng quan Hệ thống
          </h1>
          <p className="text-xs sm:text-sm text-rose-100 mt-1">
            Giám sát vận hành sàn tuyển dụng, kiểm duyệt tin và quản lý tài khoản người dùng.
          </p>
        </div>

        {stats?.pendingJobs > 0 && (
          <Link
            to="/admin/pending-jobs"
            className="px-6 py-3 bg-white text-red-700 hover:bg-gray-100 font-bold text-xs rounded-xl shadow-md inline-flex items-center gap-2 transition-all flex-shrink-0 animate-pulse"
          >
            <Clock className="w-4 h-4" />
            <span>Duyệt {stats.pendingJobs} tin tuyển dụng mới</span>
          </Link>
        )}
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Tổng người dùng"
          value={stats?.totalUsers || 0}
          icon={Users}
          color="blue"
        />
        <StatCard
          title="Tin chờ duyệt"
          value={stats?.pendingJobs || 0}
          icon={Clock}
          color="amber"
        />
        <StatCard
          title="Tin đang hoạt động"
          value={stats?.approvedJobs || 0}
          icon={CheckCircle}
          color="emerald"
        />
        <StatCard
          title="Lượt nộp hồ sơ CV"
          value={stats?.totalApplications || 0}
          icon={Briefcase}
          color="indigo"
        />
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-6 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-500 font-medium">Ứng viên tìm việc</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
              {stats?.totalCandidates || 0}
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 flex items-center justify-center font-bold">
            <Users className="w-6 h-6" />
          </div>
        </div>

        <div className="p-6 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-500 font-medium">Nhà tuyển dụng</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
              {stats?.totalEmployers || 0}
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 flex items-center justify-center font-bold">
            <Building2 className="w-6 h-6" />
          </div>
        </div>

        <div className="p-6 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs text-gray-500 font-medium">Doanh nghiệp đã đăng ký</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
              {stats?.totalCompanies || 0}
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center font-bold">
            <CheckCircle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Quick Navigation Panels */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link
          to="/admin/users"
          className="p-6 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-sm hover:border-red-300 dark:hover:border-red-800 hover:shadow-lg transition-all group"
        >
          <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <Users className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-base text-gray-900 dark:text-white group-hover:text-red-600 transition-colors">
            Quản lý người dùng
          </h3>
          <p className="text-xs text-gray-500 mt-1">
            Xem danh sách ứng viên, nhà tuyển dụng, khóa hoặc mở khóa tài khoản người dùng vi phạm.
          </p>
        </Link>

        <Link
          to="/admin/pending-jobs"
          className="p-6 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-sm hover:border-red-300 dark:hover:border-red-800 hover:shadow-lg transition-all group"
        >
          <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <FileCheck className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-base text-gray-900 dark:text-white group-hover:text-red-600 transition-colors">
            Duyệt tin tuyển dụng
          </h3>
          <p className="text-xs text-gray-500 mt-1">
            Kiểm duyệt nội dung các tin tuyển dụng mới nộp trước khi hiển thị công khai trên trang chủ.
          </p>
        </Link>

        <Link
          to="/admin/analytics"
          className="p-6 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-sm hover:border-red-300 dark:hover:border-red-800 hover:shadow-lg transition-all group"
        >
          <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <BarChart3 className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-base text-gray-900 dark:text-white group-hover:text-red-600 transition-colors">
            Báo cáo & Phân tích
          </h3>
          <p className="text-xs text-gray-500 mt-1">
            Biểu đồ xu hướng tăng trưởng tin đăng, lượt ứng tuyển CV và người dùng qua các tháng.
          </p>
        </Link>
      </div>
    </div>
  );
};

export default AdminDashboard;

