import React, { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { BarChart3, TrendingUp, Users, Briefcase, FileCheck } from 'lucide-react';
import { adminService } from '@/services/adminService';
import Spinner from '@/components/common/Spinner';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#f97316'];

const APP_STATUS_LABELS: Record<string, string> = {
  received: 'Đã nhận',
  reviewing: 'Đang xem xét',
  interview: 'Phỏng vấn',
  accepted: 'Trúng tuyển',
  rejected: 'Từ chối',
};

const formatMonthLabel = (ym: string) => {
  const parts = ym.split('-');
  if (parts.length !== 2) return ym;
  return `T${Number(parts[1])}/${parts[0].slice(2)}`;
};

const buildMonthlyTimeline = (
  monthlyJobs: { month: string; count: number }[] = [],
  monthlyApplications: { month: string; count: number }[] = [],
  monthlyUsers: { month: string; count: number }[] = []
) => {
  const jobsMap = new Map(monthlyJobs.map((i) => [i.month, Number(i.count) || 0]));
  const appsMap = new Map(monthlyApplications.map((i) => [i.month, Number(i.count) || 0]));
  const usersMap = new Map(monthlyUsers.map((i) => [i.month, Number(i.count) || 0]));

  const allMonths = Array.from(
    new Set([
      ...monthlyJobs.map((i) => i.month),
      ...monthlyApplications.map((i) => i.month),
      ...monthlyUsers.map((i) => i.month),
    ])
  ).sort();

  const latest = allMonths[allMonths.length - 1];
  const anchor = latest
    ? new Date(Number(latest.split('-')[0]), Number(latest.split('-')[1]) - 1, 1)
    : new Date();

  const timeline: { month: string; jobs: number; applications: number; users: number }[] = [];
  for (let offset = 5; offset >= 0; offset--) {
    const d = new Date(anchor.getFullYear(), anchor.getMonth() - offset, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    timeline.push({
      month: formatMonthLabel(key),
      jobs: jobsMap.get(key) || 0,
      applications: appsMap.get(key) || 0,
      users: usersMap.get(key) || 0,
    });
  }
  return timeline;
};

const AdminAnalyticsPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        const res = await adminService.getAnalytics();
        setData(res.analytics || {});
      } catch (err) {
        console.error('Failed to load analytics', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Spinner size="lg" />
      </div>
    );
  }

  const monthlyData = buildMonthlyTimeline(
    data?.monthlyJobs,
    data?.monthlyApplications,
    data?.monthlyUsers
  );

  const categoryData = (data?.jobsByCategory || []).map((item: any) => ({
    name: item.name || item.category || 'Khác',
    count: Number(item.count) || 0,
  }));

  const rawStatuses: { status: string; count: number }[] = data?.applicationsByStatus || [];
  const totalAppsCount = rawStatuses.reduce((sum, s) => sum + (Number(s.count) || 0), 0);
  const appStatusData = rawStatuses
    .filter((s) => Number(s.count) > 0)
    .map((s) => ({
      name: APP_STATUS_LABELS[s.status] || s.status,
      value: Number(s.count) || 0,
    }));

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white">
          Báo cáo phân tích hệ thống
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Dữ liệu thống kê xu hướng tăng trưởng việc làm, hồ sơ ứng tuyển và cơ cấu ngành nghề.
        </p>
      </div>

      {/* Main Trends Chart */}
      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
        <h2 className="text-base font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
          <TrendingUp className="w-5 h-5 text-primary-600" />
          <span>Xu hướng tăng trưởng qua các tháng (Tin tuyển dụng vs Hồ sơ CV)</span>
        </h2>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
              <XAxis dataKey="month" stroke="#888888" fontSize={12} />
              <YAxis stroke="#888888" fontSize={12} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#1f2937',
                  borderRadius: '12px',
                  border: 'none',
                  color: '#fff',
                  fontSize: '12px'
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
              <Bar dataKey="jobs" name="Việc làm mới" fill="#6366f1" radius={[6, 6, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="applications" name="Lượt nộp CV" fill="#10b981" radius={[6, 6, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="users" name="Người dùng mới" fill="#f59e0b" radius={[6, 6, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Two Columns Grid Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Category distribution */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
          <h2 className="text-base font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-indigo-600" />
            <span>Phân bố việc làm theo ngành nghề</span>
          </h2>

          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} layout="vertical" margin={{ top: 5, right: 24, left: 8, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} horizontal={false} />
                <XAxis type="number" domain={[0, 'dataMax']} fontSize={11} stroke="#888888" allowDecimals={false} />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={165}
                  interval={0}
                  fontSize={12}
                  stroke="#888888"
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1f2937',
                    borderRadius: '12px',
                    border: 'none',
                    color: '#fff',
                    fontSize: '12px'
                  }}
                />
                <Bar dataKey="count" name="Số việc làm" fill="#8b5cf6" radius={[0, 6, 6, 0]} barSize={20} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Application status distribution */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
          <h2 className="text-base font-bold text-gray-900 dark:text-white mb-6 flex items-center gap-2">
            <FileCheck className="w-5 h-5 text-emerald-600" />
            <span>Tỷ lệ phân bổ trạng thái ứng tuyển</span>
          </h2>

          <div className="h-72 w-full flex items-center justify-center">
            {appStatusData.length === 0 ? (
              <p className="text-sm text-gray-400">Chưa có dữ liệu hồ sơ ứng tuyển.</p>
            ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={appStatusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={4}
                  dataKey="value"
                  isAnimationActive={false}
                  label={({ percent }) => `${((percent || 0) * 100).toFixed(0)}%`}
                >
                  {appStatusData.map((_entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: any, name: any) => {
                    const v = Number(value) || 0;
                    const pct = totalAppsCount > 0 ? ((v / totalAppsCount) * 100).toFixed(1) : '0';
                    return [`${v} hồ sơ (${pct}%)`, name];
                  }}
                  contentStyle={{
                    backgroundColor: '#1f2937',
                    borderRadius: '12px',
                    border: 'none',
                    color: '#fff',
                    fontSize: '12px'
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminAnalyticsPage;

