import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Users,
  CheckCircle,
  Clock,
  PlusCircle,
  Eye,
  TrendingUp,
  ArrowRight,
  Crown,
  XCircle,
  AlertCircle,
  FileCheck,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Job, Application } from '@/types';
import { jobService } from '@/services/jobService';
import { applicationService } from '@/services/applicationService';
import { employerService } from '@/services/employerService';
import useAuthStore from '@/store/authStore';
import StatCard from '@/components/common/StatCard';
import StatusBadge from '@/components/common/StatusBadge';
import Spinner from '@/components/common/Spinner';
import PremiumBadge from '@/components/common/PremiumBadge';
import EmployerAIInsightsPanel from '@/components/employer/EmployerAIInsightsPanel';
import { jobTypeLabels } from '@/components/jobs/JobCard';

const STATUS_COLORS = ['#0ea5e9', '#f59e0b', '#6366f1', '#10b981', '#ef4444'];
const STATUS_LABELS: Record<string, string> = {
  received: 'Mới nhận',
  reviewing: 'Đang xem xét',
  interview: 'Phỏng vấn',
  accepted: 'Đã duyệt',
  rejected: 'Từ chối',
};

const EmployerDashboard: React.FC = () => {
  const { company, user } = useAuthStore();
  const [period, setPeriod] = useState<'day' | 'week' | 'month' | 'year'>('month');
  const [dashData, setDashData] = useState<any>(null);
  const [recentJobs, setRecentJobs] = useState<Job[]>([]);
  const [recentApps, setRecentApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const [empDash, jobsRes, appsRes] = await Promise.all([
          employerService.getDashboard({ period }),
          jobService.getMyJobs({ page: 1, limit: 5 }),
          applicationService.getCompanyApplications({ page: 1, limit: 5 }),
        ]);
        setDashData(empDash);
        setRecentJobs(jobsRes.data || []);
        setRecentApps(appsRes.data || []);
      } catch (err) {
        console.error('Failed to load employer dashboard data', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, [period]);

  if (loading && !dashData) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Spinner size="lg" />
      </div>
    );
  }

  const stats = dashData?.stats || {};
  const trendData = (dashData?.applicationsTrend || []).map((item: any) => ({
    label: item.label,
    applications: Number(item.applications) || 0,
    views: Number(item.views) || 0,
  }));

  const statusData = (dashData?.applicationsByStatus || [])
    .filter((s: any) => Number(s.count) > 0)
    .map((s: any) => ({
      name: STATUS_LABELS[s.status] || s.status,
      value: Number(s.count) || 0,
    }));

  const topJobs = dashData?.topJobs || [];

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-primary-600 to-indigo-700 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs uppercase tracking-wider font-semibold text-primary-200">
              Kênh Quản Trị Tuyển Dụng
            </span>
            {company?.is_premium && <PremiumBadge plan={company.premium_plan || 'vip'} size="sm" />}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
            Chào mừng, {company?.company_name || user?.email}!
          </h1>
          <p className="text-xs sm:text-sm text-primary-100 mt-1">
            Theo dõi hiệu quả tuyển dụng, lượt xem tin và tiến độ xử lý hồ sơ ứng viên theo thời gian thực.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/employer/premium"
            className="px-4 py-3 bg-amber-400 hover:bg-amber-300 text-gray-950 font-bold text-xs rounded-xl shadow-md inline-flex items-center gap-2 transition-all flex-shrink-0"
          >
            <Crown className="w-4 h-4 fill-current" />
            <span>{company?.is_premium ? 'Quản lý Gói VIP' : 'Nâng cấp VIP'}</span>
          </Link>
          <Link
            to="/employer/post-job"
            className="px-5 py-3 bg-white text-primary-700 hover:bg-gray-100 font-bold text-xs rounded-xl shadow-md inline-flex items-center gap-2 transition-all flex-shrink-0"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Tạo tin mới</span>
          </Link>
        </div>
      </div>

      {/* 8 KPI Cards (Section 4 requirements) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Tổng số tin tuyển dụng"
          value={stats.totalJobs || 0}
          icon={Briefcase}
          color="indigo"
          subtitle={`${stats.pendingJobs || 0} tin đang chờ duyệt`}
          to="/employer/jobs"
        />
        <StatCard
          title="Tin đang hoạt động"
          value={stats.activeJobs || 0}
          icon={CheckCircle}
          color="emerald"
          subtitle={`${stats.hiddenJobs || 0} tin đang tạm ẩn`}
          to="/employer/jobs?status=approved"
        />
        <StatCard
          title="Tin đã hết hạn"
          value={stats.expiredJobs || 0}
          icon={AlertCircle}
          color="amber"
          to="/employer/jobs?status=expired"
        />
        <StatCard
          title="Tổng lượt xem tin"
          value={stats.totalViews || 0}
          icon={Eye}
          color="info"
          to="/employer/jobs"
        />
        <StatCard
          title="Tổng hồ sơ nhận được"
          value={stats.totalApplications || 0}
          icon={Users}
          color="blue"
          to="/employer/candidates"
        />
        <StatCard
          title="Hồ sơ chờ duyệt"
          value={stats.pendingApplications || 0}
          icon={Clock}
          color="warning"
          subtitle={`${stats.interviewApplications || 0} ứng viên vòng phỏng vấn`}
          to="/employer/candidates"
        />
        <StatCard
          title="Hồ sơ đã duyệt (Trúng tuyển)"
          value={stats.approvedApplications || 0}
          icon={FileCheck}
          color="success"
          to="/employer/candidates"
        />
        <StatCard
          title="Hồ sơ bị từ chối"
          value={stats.rejectedApplications || 0}
          icon={XCircle}
          color="danger"
          to="/employer/candidates"
        />
      </div>

      {/* Analytics Row: Time Series + Status Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <h2 className="font-bold text-base text-gray-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary-600" />
              <span>Biểu đồ lượt ứng tuyển & lượt xem theo thời gian</span>
            </h2>
            <div className="flex items-center gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl">
              {[
                { key: 'day', label: 'Ngày' },
                { key: 'week', label: 'Tuần' },
                { key: 'month', label: 'Tháng' },
                { key: 'year', label: 'Năm' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setPeriod(opt.key as any)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                    period === opt.key
                      ? 'bg-white dark:bg-gray-900 text-primary-600 shadow-sm'
                      : 'text-gray-500 hover:text-gray-800 dark:hover:text-gray-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-72 w-full">
            {trendData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-gray-400">
                Chưa có dữ liệu ứng tuyển trong chu kỳ này.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                  <XAxis dataKey="label" fontSize={11} stroke="#888888" />
                  <YAxis fontSize={11} stroke="#888888" />
                  <Tooltip
                    formatter={(v: any) => Number(v || 0).toLocaleString('vi-VN')}
                    contentStyle={{
                      backgroundColor: '#1f2937',
                      borderRadius: '10px',
                      border: 'none',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Area type="monotone" dataKey="views" name="Lượt xem tin" stroke="#6366f1" fill="#6366f1" fillOpacity={0.16} isAnimationActive={false} />
                  <Area type="monotone" dataKey="applications" name="Hồ sơ ứng tuyển" stroke="#10b981" fill="#10b981" fillOpacity={0.25} isAnimationActive={false} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Application Status Donut */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm flex flex-col">
          <h2 className="font-bold text-base text-gray-900 dark:text-white mb-4">
            Cơ cấu trạng thái hồ sơ
          </h2>
          <div className="h-72 w-full flex items-center justify-center flex-1">
            {statusData.length === 0 ? (
              <p className="text-xs text-gray-400">Chưa có hồ sơ ứng tuyển nào.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                    isAnimationActive={false}
                  >
                    {statusData.map((_: any, i: number) => (
                      <Cell key={i} fill={STATUS_COLORS[i % STATUS_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v: any) => [`${Number(v || 0).toLocaleString('vi-VN')} hồ sơ`, 'Số lượng']}
                    contentStyle={{
                      backgroundColor: '#1f2937',
                      borderRadius: '10px',
                      border: 'none',
                      color: '#fff',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Top Performing Jobs Table */}
      <EmployerAIInsightsPanel />

      {topJobs.length > 0 && (
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
          <h2 className="font-bold text-base text-gray-900 dark:text-white mb-4">
            Tin tuyển dụng thu hút nhiều hồ sơ nhất
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800 text-gray-500 text-xs uppercase">
                  <th className="py-2.5 pr-4">Vị trí tuyển dụng</th>
                  <th className="py-2.5 px-4">Trạng thái</th>
                  <th className="py-2.5 px-4 text-right">Lượt xem</th>
                  <th className="py-2.5 pl-4 text-right">Hồ sơ nộp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {topJobs.map((j: any) => (
                  <tr key={j.id}>
                    <td className="py-3 pr-4 font-semibold text-gray-900 dark:text-white">
                      <Link to={`/employer/candidates?jobId=${j.id}`} className="hover:text-primary-600">
                        {j.title}
                      </Link>
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={j.status} />
                    </td>
                    <td className="py-3 px-4 text-right text-gray-600 dark:text-gray-400">
                      {(Number(j.views_count) || 0).toLocaleString('vi-VN')}
                    </td>
                    <td className="py-3 pl-4 text-right font-bold text-primary-600">
                      {(Number(j.applications_count) || 0).toLocaleString('vi-VN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Grid: Recent Jobs & Recent Applications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100 dark:border-gray-800">
            <h2 className="font-bold text-base text-gray-900 dark:text-white flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-primary-600" />
              <span>Tin tuyển dụng gần đây</span>
            </h2>
            <Link to="/employer/jobs" className="text-xs text-primary-600 hover:underline font-semibold flex items-center gap-1">
              Tất cả <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {recentJobs.length === 0 ? (
            <div className="text-center py-8 text-gray-500 text-xs">Chưa có tin tuyển dụng nào được tạo.</div>
          ) : (
            <div className="space-y-3">
              {recentJobs.map((job) => (
                <div key={job.id} className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-xs sm:text-sm text-gray-900 dark:text-white truncate">{job.title}</p>
                    <div className="flex items-center gap-2 mt-1 text-[11px] text-gray-500">
                      <span>{job.location || 'Toàn quốc'}</span>
                      <span>•</span>
                      <span>{jobTypeLabels[job.job_type] || job.job_type}</span>
                      <span>•</span>
                      <span>{(job.views_count || 0).toLocaleString('vi-VN')} lượt xem</span>
                    </div>
                  </div>
                  <StatusBadge status={job.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100 dark:border-gray-800">
            <h2 className="font-bold text-base text-gray-900 dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-primary-600" />
              <span>Ứng viên mới nộp hồ sơ</span>
            </h2>
            <Link to="/employer/candidates" className="text-xs text-primary-600 hover:underline font-semibold flex items-center gap-1">
              Tất cả <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {recentApps.length === 0 ? (
            <div className="text-center py-8 text-gray-500 text-xs">Chưa có hồ sơ ứng tuyển mới nào.</div>
          ) : (
            <div className="space-y-3">
              {recentApps.map((app) => (
                <div key={app.id} className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-xs sm:text-sm text-gray-900 dark:text-white truncate">
                      {app.candidate_name || app.candidate?.profile?.full_name || app.candidate_email || app.candidate?.email || 'Ứng viên'}
                    </p>
                    <p className="text-[11px] text-gray-500 mt-0.5 truncate">
                      Ứng tuyển: {app.job_title || app.job?.title || 'Việc làm'}
                    </p>
                  </div>
                  <StatusBadge status={app.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EmployerDashboard;
