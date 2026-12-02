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
  ShieldCheck,
  Eye,
  TrendingUp,
  UserPlus,
  FilePlus2,
  Activity,
  FileText,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { adminService } from '@/services/adminService';
import StatCard from '@/components/common/StatCard';
import Spinner from '@/components/common/Spinner';
import AdminAIAlertsPanel from '@/components/admin/AdminAIAlertsPanel';

const formatMonthShort = (ym: string) => {
  const parts = String(ym).split('-');
  if (parts.length !== 2) return ym;
  return `T${Number(parts[1])}/${parts[0].slice(2)}`;
};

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

  const userGrowth = Number(stats?.userGrowthRate || 0);
  const jobGrowth = Number(stats?.jobGrowthRate || 0);
  const appGrowth = Number(stats?.applicationGrowthRate || 0);

  const activityData = (stats?.activitySeries || []).map((item: any) => ({
    month: formatMonthShort(item.month),
    users: Number(item.users) || 0,
    jobs: Number(item.jobs) || 0,
    applications: Number(item.applications) || 0,
    views: Number(item.views) || 0,
  }));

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
            Giám sát vận hành sàn tuyển dụng theo thời gian thực từ cơ sở dữ liệu Microsoft SQL Server.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 flex-shrink-0">
          {stats?.pendingJobs > 0 && (
            <Link
              to="/admin/pending-jobs"
              className="px-5 py-3 bg-white text-red-700 hover:bg-gray-100 font-bold text-xs rounded-xl shadow-md inline-flex items-center gap-2 transition-all"
            >
              <Clock className="w-4 h-4" />
              <span>Duyệt {Number(stats.pendingJobs).toLocaleString('vi-VN')} tin chờ</span>
            </Link>
          )}
          <Link
            to="/admin/analytics"
            className="px-5 py-3 bg-white/15 hover:bg-white/25 border border-white/25 text-white font-bold text-xs rounded-xl inline-flex items-center gap-2 transition-all"
          >
            <BarChart3 className="w-4 h-4" />
            <span>Báo cáo chi tiết</span>
          </Link>
        </div>
      </div>

      {/* Primary Metrics Grid (8 KPI Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Tổng người dùng"
          value={stats?.totalUsers || 0}
          icon={Users}
          color="blue"
          change={Math.abs(userGrowth)}
          changeType={userGrowth >= 0 ? 'increase' : 'decrease'}
          subtitle={`${(stats?.newUsersThisMonth || 0).toLocaleString('vi-VN')} người dùng mới tháng này`}
          to="/admin/users"
        />
        <StatCard
          title="Tổng ứng viên"
          value={stats?.totalCandidates || 0}
          icon={UserPlus}
          color="emerald"
          subtitle={`${(stats?.totalResumes || 0).toLocaleString('vi-VN')} hồ sơ CV trong hệ thống`}
          to="/admin/users?role=candidate"
        />
        <StatCard
          title="Tổng nhà tuyển dụng"
          value={stats?.totalEmployers || 0}
          icon={Building2}
          color="indigo"
          subtitle={`${(stats?.totalCompanies || 0).toLocaleString('vi-VN')} doanh nghiệp đã đăng ký`}
          to="/admin/users?role=employer"
        />
        <StatCard
          title="Tổng công ty"
          value={stats?.totalCompanies || 0}
          icon={CheckCircle}
          color="primary"
          to="/admin/companies"
        />
        <StatCard
          title="Tổng số việc làm"
          value={stats?.totalJobs || 0}
          icon={Briefcase}
          color="indigo"
          change={Math.abs(jobGrowth)}
          changeType={jobGrowth >= 0 ? 'increase' : 'decrease'}
          subtitle={`${(stats?.newJobsThisMonth || 0).toLocaleString('vi-VN')} việc làm mới tháng này`}
          to="/employer/jobs"
        />
        <StatCard
          title="Việc làm đang tuyển"
          value={stats?.approvedJobs || 0}
          icon={CheckCircle}
          color="emerald"
          subtitle={`${(stats?.pendingJobs || 0).toLocaleString('vi-VN')} chờ duyệt • ${(stats?.expiredJobs || 0).toLocaleString('vi-VN')} hết hạn`}
          to="/employer/jobs?status=approved"
        />
        <StatCard
          title="Tổng hồ sơ ứng tuyển"
          value={stats?.totalApplications || 0}
          icon={FileText}
          color="amber"
          change={Math.abs(appGrowth)}
          changeType={appGrowth >= 0 ? 'increase' : 'decrease'}
          subtitle={`${(stats?.newApplicationsThisMonth || 0).toLocaleString('vi-VN')} hồ sơ mới tháng này`}
          to="/admin/analytics"
        />
        <StatCard
          title="Tổng lượt xem & truy cập"
          value={stats?.totalVisits || 0}
          icon={Eye}
          color="info"
          subtitle={`${(stats?.totalSavedJobs || 0).toLocaleString('vi-VN')} lượt lưu tin • ${(stats?.totalNotifications || 0).toLocaleString('vi-VN')} thông báo`}
          to="/admin/analytics"
        />
      </div>

      {/* Monthly Growth Highlights */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-gray-500">
            <span>Người dùng mới tháng này</span>
            <UserPlus className="w-4 h-4 text-blue-600" />
          </div>
          <p className="text-2xl font-extrabold text-gray-900 dark:text-white mt-2">
            {(stats?.newUsersThisMonth || 0).toLocaleString('vi-VN')}
          </p>
          <p className="text-[11px] text-gray-500 mt-1">
            Tháng trước: {(stats?.newUsersLastMonth || 0).toLocaleString('vi-VN')} ({userGrowth >= 0 ? '+' : ''}{userGrowth}%)
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-gray-500">
            <span>Công việc mới tháng này</span>
            <FilePlus2 className="w-4 h-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-extrabold text-gray-900 dark:text-white mt-2">
            {(stats?.newJobsThisMonth || 0).toLocaleString('vi-VN')}
          </p>
          <p className="text-[11px] text-gray-500 mt-1">
            Tháng trước: {(stats?.newJobsLastMonth || 0).toLocaleString('vi-VN')} ({jobGrowth >= 0 ? '+' : ''}{jobGrowth}%)
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between text-xs font-semibold text-gray-500">
            <span>Ứng tuyển mới tháng này</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-extrabold text-gray-900 dark:text-white mt-2">
            {(stats?.newApplicationsThisMonth || 0).toLocaleString('vi-VN')}
          </p>
          <p className="text-[11px] text-gray-500 mt-1">
            Tháng trước: {(stats?.newApplicationsLastMonth || 0).toLocaleString('vi-VN')} ({appGrowth >= 0 ? '+' : ''}{appGrowth}%)
          </p>
        </div>

        <Link
          to="/admin/pending-jobs"
          className="p-5 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/50 shadow-sm hover:shadow-md transition-all"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-amber-700 dark:text-amber-300">
            <span>Tin đang chờ kiểm duyệt</span>
            <Clock className="w-4 h-4" />
          </div>
          <p className="text-2xl font-extrabold text-amber-800 dark:text-amber-200 mt-2">
            {(stats?.pendingJobs || 0).toLocaleString('vi-VN')}
          </p>
          <p className="text-[11px] text-amber-700/80 dark:text-amber-300/80 mt-1">
            Nhấn để kiểm duyệt & phê duyệt tin mới →
          </p>
        </Link>
      </div>

      {/* Admin AI Operational Alerts & Priority Recommendations */}
      <AdminAIAlertsPanel />

      {/* Activity Over Time Chart */}
      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary-600" />
              <span>Biểu đồ hoạt động toàn hệ thống theo tháng</span>
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Theo dõi xu hướng người dùng mới, tin tuyển dụng mới và lượt ứng tuyển trong 12 tháng gần nhất.
            </p>
          </div>
          <Link
            to="/admin/analytics"
            className="text-xs font-bold text-primary-600 hover:underline"
          >
            Xem 8 biểu đồ phân tích chi tiết →
          </Link>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={activityData} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
              <XAxis dataKey="month" stroke="#888888" fontSize={12} />
              <YAxis stroke="#888888" fontSize={12} />
              <Tooltip
                formatter={(val: any) => Number(val || 0).toLocaleString('vi-VN')}
                contentStyle={{
                  backgroundColor: '#1f2937',
                  borderRadius: '12px',
                  border: 'none',
                  color: '#fff',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
              <Area type="monotone" dataKey="applications" name="Lượt ứng tuyển" stroke="#10b981" fill="#10b981" fillOpacity={0.18} isAnimationActive={false} />
              <Area type="monotone" dataKey="users" name="Người dùng mới" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.18} isAnimationActive={false} />
              <Area type="monotone" dataKey="jobs" name="Tin tuyển dụng mới" stroke="#6366f1" fill="#6366f1" fillOpacity={0.22} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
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
            Quản lý người dùng ({(stats?.totalUsers || 0).toLocaleString('vi-VN')})
          </h3>
          <p className="text-xs text-gray-500 mt-1">
            Tra cứu ứng viên, nhà tuyển dụng, khóa/mở khóa hoặc cấp quyền VIP cho doanh nghiệp.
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
            Duyệt tin tuyển dụng ({(stats?.pendingJobs || 0).toLocaleString('vi-VN')} chờ)
          </h3>
          <p className="text-xs text-gray-500 mt-1">
            Kiểm duyệt nội dung các tin tuyển dụng mới nộp trước khi xuất bản trên sàn việc làm.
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
            Báo cáo & Phân tích Chuyên sâu
          </h3>
          <p className="text-xs text-gray-500 mt-1">
            Lọc theo ngày, tuần, tháng, năm cho 8 biểu đồ tổng hợp trực tiếp từ SQL Server.
          </p>
        </Link>
      </div>
    </div>
  );
};

export default AdminDashboard;
