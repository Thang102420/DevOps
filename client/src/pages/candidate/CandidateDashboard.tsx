import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Clock,
  CheckCircle2,
  XCircle,
  Bookmark,
  Sparkles,
  FileText,
  ArrowRight,
  MapPin,
  Eye,
  Bell,
  History,
  UserCheck,
} from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import useAuthStore from '@/store/authStore';
import { candidateService } from '@/services/candidateService';
import { savedJobService } from '@/services/savedJobService';
import StatCard from '@/components/common/StatCard';
import StatusBadge from '@/components/common/StatusBadge';
import Spinner from '@/components/common/Spinner';
import { formatSalary } from '@/components/jobs/JobCard';
import toast from 'react-hot-toast';

const PIE_COLORS = ['#0ea5e9', '#f59e0b', '#6366f1', '#10b981', '#ef4444'];

const STATUS_LABELS: Record<string, string> = {
  received: 'Đã tiếp nhận',
  reviewing: 'Đang xem xét',
  interview: 'Mời phỏng vấn',
  accepted: 'Được chấp nhận',
  rejected: 'Bị từ chối',
};

const CandidateDashboard: React.FC = () => {
  const { user, profile } = useAuthStore();
  const [data, setData] = useState<any>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const [dashRes, idsRes] = await Promise.all([
        candidateService.getDashboard(),
        savedJobService.getSavedIds().catch(() => ({ data: [] })),
      ]);
      setData(dashRes);
      setSavedIds(new Set(idsRes.data || []));
    } catch (err) {
      console.error('Failed to load candidate dashboard', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const toggleSave = async (jobId: string) => {
    try {
      if (savedIds.has(jobId)) {
        await savedJobService.unsaveJob(jobId);
        setSavedIds((prev) => {
          const next = new Set(prev);
          next.delete(jobId);
          return next;
        });
        toast.success('Đã bỏ lưu việc làm.');
      } else {
        await savedJobService.saveJob(jobId);
        setSavedIds((prev) => new Set(prev).add(jobId));
        toast.success('Đã lưu việc làm vào danh sách!');
      }
    } catch {
      toast.error('Không thể cập nhật trạng thái lưu.');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Spinner size="lg" />
      </div>
    );
  }

  const stats = data?.stats || {};
  const pieData = (data?.statusBreakdown || [])
    .filter((s: any) => Number(s.count) > 0)
    .map((s: any) => ({
      name: STATUS_LABELS[s.status] || s.status,
      value: Number(s.count) || 0,
    }));

  const recentApps = data?.recentApplications || [];
  const recommendedJobs = data?.recommendedJobs || [];
  const activityHistory = data?.activityHistory || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Welcome & Profile Completeness */}
      <div className="bg-gradient-to-r from-primary-600 via-indigo-600 to-blue-700 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-wider font-semibold text-blue-100">
            <UserCheck className="w-4 h-4" />
            Bảng điều khiển Ứng viên
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold">
            Xin chào, {profile?.full_name || user?.email}!
          </h1>
          <p className="text-xs sm:text-sm text-blue-100">
            Theo dõi tiến độ ứng tuyển, việc làm đã lưu, gợi ý phù hợp với hồ sơ và lịch sử hoạt động của bạn.
          </p>
        </div>

        <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-4 sm:min-w-[280px]">
          <div className="flex items-center justify-between text-xs font-semibold mb-2">
            <span>Mức độ hoàn thiện hồ sơ</span>
            <span>{stats.profileCompleteness ?? 0}%</span>
          </div>
          <div className="w-full bg-white/20 h-2 rounded-full overflow-hidden">
            <div
              className="bg-emerald-400 h-full rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, stats.profileCompleteness ?? 0)}%` }}
            />
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <Link
              to="/profile"
              className="text-xs font-bold text-white hover:underline inline-flex items-center gap-1"
            >
              Cập nhật Hồ sơ & CV <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/jobs"
              className="px-3 py-1.5 rounded-xl bg-white text-primary-700 text-xs font-bold hover:bg-gray-100 transition-colors"
            >
              Tìm việc ngay
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          title="Đã ứng tuyển"
          value={stats.totalApplications || 0}
          icon={Briefcase}
          color="indigo"
          to="/applied-jobs"
        />
        <StatCard
          title="Đang chờ xử lý"
          value={stats.pendingApplications || 0}
          icon={Clock}
          color="amber"
          to="/applied-jobs"
        />
        <StatCard
          title="Được chấp nhận"
          value={stats.acceptedApplications || 0}
          icon={CheckCircle2}
          color="emerald"
          to="/applied-jobs"
        />
        <StatCard
          title="Bị từ chối"
          value={stats.rejectedApplications || 0}
          icon={XCircle}
          color="danger"
          to="/applied-jobs"
        />
        <StatCard
          title="Việc làm đã lưu"
          value={stats.savedJobsCount || 0}
          icon={Bookmark}
          color="blue"
          to="/saved-jobs"
        />
        <StatCard
          title="Thông báo mới"
          value={stats.unreadNotifications || 0}
          icon={Bell}
          color="info"
          to="/notifications"
        />
      </div>

      {/* Middle Section: Application Status Chart + Recent Applications + Activity History */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Status Donut Chart */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm flex flex-col">
          <h2 className="font-bold text-base text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary-600" />
            <span>Trạng thái hồ sơ ứng tuyển</span>
          </h2>
          <div className="h-64 w-full flex-1 flex items-center justify-center">
            {pieData.length === 0 ? (
              <div className="text-center text-xs text-gray-400">
                Bạn chưa nộp hồ sơ ứng tuyển nào.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={76}
                    paddingAngle={3}
                    dataKey="value"
                    isAnimationActive={false}
                  >
                    {pieData.map((_: any, i: number) => (
                      <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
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

        {/* Recent Applications */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100 dark:border-gray-800">
            <h2 className="font-bold text-base text-gray-900 dark:text-white flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-primary-600" />
              <span>Hồ sơ ứng tuyển gần đây</span>
            </h2>
            <Link to="/applied-jobs" className="text-xs font-semibold text-primary-600 hover:underline">
              Tất cả
            </Link>
          </div>

          {recentApps.length === 0 ? (
            <p className="text-xs text-gray-400 py-10 text-center">Chưa có hồ sơ nào được nộp.</p>
          ) : (
            <div className="space-y-3">
              {recentApps.slice(0, 5).map((app: any) => (
                <Link
                  key={app.id}
                  to={`/jobs/${app.job_id}`}
                  className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800/60 hover:bg-primary-50/50 dark:hover:bg-primary-950/20 flex items-center justify-between gap-3 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-xs sm:text-sm text-gray-900 dark:text-white truncate">
                      {app.job_title}
                    </p>
                    <p className="text-[11px] text-gray-500 mt-0.5 truncate">
                      {app.company_name} • {new Date(app.applied_at).toLocaleDateString('vi-VN')}
                    </p>
                  </div>
                  <StatusBadge status={app.status} />
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Activity Timeline */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100 dark:border-gray-800">
            <h2 className="font-bold text-base text-gray-900 dark:text-white flex items-center gap-2">
              <History className="w-4 h-4 text-emerald-600" />
              <span>Lịch sử hoạt động</span>
            </h2>
            <Link to="/notifications" className="text-xs font-semibold text-primary-600 hover:underline">
              Thông báo
            </Link>
          </div>

          {activityHistory.length === 0 ? (
            <p className="text-xs text-gray-400 py-10 text-center">Chưa có hoạt động gần đây.</p>
          ) : (
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {activityHistory.slice(0, 8).map((item: any) => (
                <Link
                  key={item.id}
                  to={item.link || '/jobs'}
                  className="block p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                >
                  <p className="text-xs font-semibold text-gray-900 dark:text-white line-clamp-1">
                    {item.title}
                  </p>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 line-clamp-1 mt-0.5">
                    {item.description}
                  </p>
                  <p className="text-[10px] text-gray-400 mt-1">
                    {new Date(item.occurred_at).toLocaleString('vi-VN')}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recommended Jobs Section */}
      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-600" />
              <span>Công việc phù hợp được đề xuất cho bạn</span>
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Hệ thống tự động đối chiếu kỹ năng, khu vực và mức độ quan tâm từ SQL Server.
            </p>
          </div>
          <Link
            to="/ai/recommendations"
            className="text-xs font-bold text-indigo-600 hover:underline inline-flex items-center gap-1"
          >
            Phân tích chuyên sâu bằng AI <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {recommendedJobs.length === 0 ? (
          <p className="text-xs text-gray-400 py-8 text-center">Hiện chưa có đề xuất mới.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {recommendedJobs.map((job: any) => {
              const isSaved = savedIds.has(job.id);
              return (
                <div
                  key={job.id}
                  className="p-4 rounded-2xl border border-gray-100 dark:border-gray-800 hover:border-primary-300 dark:hover:border-primary-700 transition-all flex flex-col justify-between gap-3 bg-gray-50/50 dark:bg-gray-800/30"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/jobs/${job.id}`}
                        className="font-bold text-sm text-gray-900 dark:text-white hover:text-primary-600 line-clamp-2"
                      >
                        {job.title}
                      </Link>
                      <button
                        type="button"
                        onClick={() => toggleSave(job.id)}
                        className={`p-1.5 rounded-lg transition-colors flex-shrink-0 ${
                          isSaved
                            ? 'text-primary-600 bg-primary-50 dark:bg-primary-950/40'
                            : 'text-gray-400 hover:text-primary-600 hover:bg-gray-100 dark:hover:bg-gray-800'
                        }`}
                        title={isSaved ? 'Bỏ lưu' : 'Lưu việc làm'}
                      >
                        <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                    <p className="text-xs text-gray-600 dark:text-gray-400 font-medium mt-1 truncate">
                      {job.company_name}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px] text-gray-500">
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                        {formatSalary(job.salary_min, job.salary_max)}
                      </span>
                      <span>•</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        {job.location || 'Toàn quốc'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-gray-100 dark:border-gray-800 text-[11px] text-gray-400">
                    <span className="inline-flex items-center gap-1">
                      <Eye className="w-3 h-3" />
                      {(job.views_count || 0).toLocaleString('vi-VN')} lượt xem
                    </span>
                    <Link
                      to={`/jobs/${job.id}`}
                      className="font-semibold text-primary-600 hover:underline"
                    >
                      Xem chi tiết →
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default CandidateDashboard;
