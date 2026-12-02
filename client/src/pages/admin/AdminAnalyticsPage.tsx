import React, { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  ComposedChart,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  BarChart3,
  TrendingUp,
  Users,
  Briefcase,
  FileCheck,
  Building2,
  Award,
  Crown,
  Filter,
  Eye,
} from 'lucide-react';
import { adminService } from '@/services/adminService';
import Spinner from '@/components/common/Spinner';
import AdminAIAnalyticsPanel from '@/components/admin/AdminAIAnalyticsPanel';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#f97316'];

const APP_STATUS_LABELS: Record<string, string> = {
  received: 'Đã nhận',
  reviewing: 'Đang xem xét',
  interview: 'Phỏng vấn',
  accepted: 'Trúng tuyển',
  rejected: 'Từ chối',
};

const PERIOD_OPTIONS = [
  { key: 'day', label: 'Theo ngày' },
  { key: 'week', label: 'Theo tuần' },
  { key: 'month', label: 'Theo tháng' },
  { key: 'year', label: 'Theo năm' },
];

const formatLabel = (raw: string, period: string) => {
  if (!raw) return '';
  if (period === 'month') {
    const [y, m] = raw.split('-');
    return y && m ? `T${Number(m)}/${y.slice(2)}` : raw;
  }
  if (period === 'day' || period === 'week') {
    const parts = raw.split('-');
    return parts.length === 3 ? `${parts[2]}/${parts[1]}` : raw;
  }
  return raw;
};

const AdminAnalyticsPage: React.FC = () => {
  const [period, setPeriod] = useState<'day' | 'week' | 'month' | 'year'>('month');
  const [year, setYear] = useState<string>('all');
  const [month, setMonth] = useState<string>('all');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        const res = await adminService.getAnalytics({
          period,
          year: year !== 'all' ? year : undefined,
          month: period === 'day' && year !== 'all' && month !== 'all' ? month : undefined,
        });
        setData(res.analytics || {});
      } catch (err) {
        console.error('Failed to load analytics', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, [period, year, month]);

  const timeline = (data?.unifiedTimeline || []).map((item: any) => ({
    ...item,
    displayLabel: formatLabel(item.label, period),
  }));

  const categoryData = (data?.jobsByCategory || []).map((item: any) => ({
    name: item.name || item.category || 'Khác',
    count: Number(item.count) || 0,
    applications_count: Number(item.applications_count) || 0,
  }));

  const rawStatuses: { status: string; count: number }[] = data?.applicationsByStatus || [];
  const totalAppsCount = rawStatuses.reduce((sum, s) => sum + (Number(s.count) || 0), 0);
  const appStatusData = rawStatuses
    .filter((s) => Number(s.count) > 0)
    .map((s) => ({
      name: APP_STATUS_LABELS[s.status] || s.status,
      value: Number(s.count) || 0,
    }));

  const topJobsData = (data?.topAppliedJobs || []).map((j: any) => ({
    ...j,
    shortTitle: j.title.length > 34 ? `${j.title.slice(0, 32)}...` : j.title,
    applications_count: Number(j.applications_count) || 0,
    views_count: Number(j.views_count) || 0,
  }));

  const topCompaniesData = (data?.topRecruitingCompanies || []).map((c: any) => ({
    ...c,
    shortName: c.company_name.length > 26 ? `${c.company_name.slice(0, 24)}...` : c.company_name,
    jobs_count: Number(c.jobs_count) || 0,
    applications_count: Number(c.applications_count) || 0,
    views_count: Number(c.views_count) || 0,
  }));

  const summary = data?.summaryTotals || {};

  return (
    <div className="space-y-8">
      {/* Header & Filter Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white flex items-center gap-2.5">
            <BarChart3 className="w-7 h-7 text-primary-600" />
            <span>Báo cáo Phân tích Chuyên sâu (SQL Server)</span>
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Toàn bộ 8 biểu đồ thống kê được tổng hợp trực tiếp từ cơ sở dữ liệu theo bộ lọc thời gian.
          </p>
        </div>

        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-2 flex flex-wrap items-center gap-2 shadow-sm">
          <div className="flex items-center gap-1.5 px-2 text-xs font-semibold text-gray-500">
            <Filter className="w-3.5 h-3.5" />
            <span>Chu kỳ:</span>
          </div>
          {PERIOD_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setPeriod(opt.key as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                period === opt.key
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              {opt.label}
            </button>
          ))}

          <select
            aria-label="Lọc theo năm"
            value={year}
            onChange={(e) => {
              setYear(e.target.value);
              if (e.target.value === 'all') setMonth('all');
            }}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 outline-none"
          >
            <option value="all">Khoảng mặc định</option>
            <option value="2026">Năm 2026</option>
            <option value="2025">Năm 2025</option>
          </select>

          {period === 'day' && year !== 'all' && (
            <select
              aria-label="Lọc theo tháng"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 outline-none"
            >
              <option value="all">Cả năm {year}</option>
              {Array.from({ length: 12 }, (_, idx) => (
                <option key={idx + 1} value={String(idx + 1)}>
                  Tháng {idx + 1}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Period Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {[
          { label: 'Ứng viên trong kỳ', val: summary.candidates || 0, color: 'text-emerald-600' },
          { label: 'Nhà tuyển dụng trong kỳ', val: summary.employers || 0, color: 'text-blue-600' },
          { label: 'Việc làm đăng mới', val: summary.jobs || 0, color: 'text-indigo-600' },
          { label: 'Lượt nộp hồ sơ', val: summary.applications || 0, color: 'text-amber-600' },
          { label: 'Lượt xem việc làm', val: summary.views || 0, color: 'text-purple-600' },
        ].map((item) => (
          <div
            key={item.label}
            className="p-4 rounded-2xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 shadow-sm"
          >
            <p className="text-xs text-gray-500">{item.label}</p>
            <p className={`text-xl font-extrabold mt-1 ${item.color}`}>
              {Number(item.val).toLocaleString('vi-VN')}
            </p>
          </div>
        ))}
      </div>

      {/* AI Trend Analysis, Posting Quality & Period Comparison */}
      <AdminAIAnalyticsPanel period={period} year={year} month={month} />

      {loading ? (
        <div className="flex justify-center items-center py-24">
          <Spinner size="lg" />
        </div>
      ) : (
        <>
          {/* Row 1: Chart 1 (Candidates) & Chart 2 (Employers) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
              <h2 className="text-base font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <Users className="w-5 h-5 text-emerald-600" />
                <span>1. Số lượng ứng viên đăng ký mới</span>
              </h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={timeline}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                    <XAxis dataKey="displayLabel" fontSize={11} stroke="#888888" />
                    <YAxis fontSize={11} stroke="#888888" />
                    <Tooltip formatter={(v: any) => Number(v || 0).toLocaleString('vi-VN')} contentStyle={{ backgroundColor: '#1f2937', borderRadius: '10px', border: 'none', color: '#fff', fontSize: '12px' }} />
                    <Area type="monotone" dataKey="candidates" name="Ứng viên mới" stroke="#10b981" fill="#10b981" fillOpacity={0.22} isAnimationActive={false} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
              <h2 className="text-base font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-blue-600" />
                <span>2. Số lượng nhà tuyển dụng mới</span>
              </h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={timeline}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                    <XAxis dataKey="displayLabel" fontSize={11} stroke="#888888" />
                    <YAxis fontSize={11} stroke="#888888" allowDecimals={false} />
                    <Tooltip formatter={(v: any) => Number(v || 0).toLocaleString('vi-VN')} contentStyle={{ backgroundColor: '#1f2937', borderRadius: '10px', border: 'none', color: '#fff', fontSize: '12px' }} />
                    <Bar dataKey="employers" name="Nhà tuyển dụng mới" fill="#3b82f6" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Row 2: Chart 3 (Jobs Posted) & Chart 4 (Applications + Views) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
              <h2 className="text-base font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-indigo-600" />
                <span>3. Việc làm được đăng theo thời gian</span>
              </h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={timeline}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                    <XAxis dataKey="displayLabel" fontSize={11} stroke="#888888" />
                    <YAxis fontSize={11} stroke="#888888" />
                    <Tooltip formatter={(v: any) => Number(v || 0).toLocaleString('vi-VN')} contentStyle={{ backgroundColor: '#1f2937', borderRadius: '10px', border: 'none', color: '#fff', fontSize: '12px' }} />
                    <Bar dataKey="jobs" name="Tin tuyển dụng mới" fill="#6366f1" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
              <h2 className="text-base font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-amber-600" />
                <span>4. Lượt ứng tuyển & Lượt xem tin theo thời gian</span>
              </h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={timeline}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                    <XAxis dataKey="displayLabel" fontSize={11} stroke="#888888" />
                    <YAxis yAxisId="left" fontSize={11} stroke="#10b981" />
                    <YAxis yAxisId="right" orientation="right" fontSize={11} stroke="#8b5cf6" />
                    <Tooltip formatter={(v: any) => Number(v || 0).toLocaleString('vi-VN')} contentStyle={{ backgroundColor: '#1f2937', borderRadius: '10px', border: 'none', color: '#fff', fontSize: '12px' }} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar yAxisId="left" dataKey="applications" name="Lượt ứng tuyển" fill="#10b981" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                    <Line yAxisId="right" type="monotone" dataKey="views" name="Lượt xem việc làm" stroke="#8b5cf6" strokeWidth={2.5} dot={{ r: 3 }} isAnimationActive={false} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Row 3: Chart 5 (Category Distribution) & Chart 6 (Application Status Pie) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
              <h2 className="text-base font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-purple-600" />
                <span>5. Phân bố theo ngành nghề (Top 15 ngành)</span>
              </h2>
              <div className="h-96 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryData} layout="vertical" margin={{ top: 5, right: 24, left: 8, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.15} horizontal={false} />
                    <XAxis type="number" fontSize={11} stroke="#888888" allowDecimals={false} />
                    <YAxis dataKey="name" type="category" width={185} interval={0} fontSize={11} stroke="#888888" tickLine={false} />
                    <Tooltip formatter={(v: any) => Number(v || 0).toLocaleString('vi-VN')} contentStyle={{ backgroundColor: '#1f2937', borderRadius: '10px', border: 'none', color: '#fff', fontSize: '12px' }} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="count" name="Số tin tuyển dụng" fill="#8b5cf6" radius={[0, 4, 4, 0]} barSize={12} isAnimationActive={false} />
                    <Bar dataKey="applications_count" name="Lượt ứng tuyển" fill="#06b6d4" radius={[0, 4, 4, 0]} barSize={12} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
              <h2 className="text-base font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <FileCheck className="w-5 h-5 text-emerald-600" />
                <span>6. Tỷ lệ trạng thái hồ sơ ứng tuyển</span>
              </h2>
              <div className="h-96 w-full flex items-center justify-center">
                {appStatusData.length === 0 ? (
                  <p className="text-sm text-gray-400">Không có hồ sơ ứng tuyển trong khoảng thời gian đã chọn.</p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={appStatusData}
                        cx="50%"
                        cy="50%"
                        innerRadius={70}
                        outerRadius={110}
                        paddingAngle={4}
                        dataKey="value"
                        isAnimationActive={false}
                        label={({ percent }) => `${((percent || 0) * 100).toFixed(1)}%`}
                      >
                        {appStatusData.map((_entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: any, name: any) => {
                          const v = Number(value) || 0;
                          const pct = totalAppsCount > 0 ? ((v / totalAppsCount) * 100).toFixed(1) : '0';
                          return [`${v.toLocaleString('vi-VN')} hồ sơ (${pct}%)`, name];
                        }}
                        contentStyle={{ backgroundColor: '#1f2937', borderRadius: '10px', border: 'none', color: '#fff', fontSize: '12px' }}
                      />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          {/* Row 4: Chart 7 (Top Jobs by Applications) & Chart 8 (Top Companies) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top Applied Jobs */}
            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm space-y-5">
              <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-500" />
                <span>7. Top 10 công việc nhiều lượt ứng tuyển nhất</span>
              </h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topJobsData} layout="vertical" margin={{ top: 5, right: 24, left: 8, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.15} horizontal={false} />
                    <XAxis type="number" fontSize={11} stroke="#888888" allowDecimals={false} />
                    <YAxis dataKey="shortTitle" type="category" width={190} interval={0} fontSize={11} stroke="#888888" tickLine={false} />
                    <Tooltip formatter={(v: any) => Number(v || 0).toLocaleString('vi-VN')} contentStyle={{ backgroundColor: '#1f2937', borderRadius: '10px', border: 'none', color: '#fff', fontSize: '12px' }} />
                    <Bar dataKey="applications_count" name="Hồ sơ ứng tuyển" fill="#f59e0b" radius={[0, 6, 6, 0]} barSize={16} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="divide-y divide-gray-100 dark:divide-gray-800 text-xs">
                {topJobsData.slice(0, 5).map((j: any, i: number) => (
                  <div key={j.id} className="py-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-bold text-gray-400 mr-2">#{i + 1}</span>
                      <span className="font-semibold text-gray-800 dark:text-gray-200">{j.title}</span>
                      <span className="text-gray-400 ml-1">({j.company_name})</span>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className="text-gray-500 inline-flex items-center gap-1">
                        <Eye className="w-3 h-3" /> {j.views_count.toLocaleString('vi-VN')}
                      </span>
                      <span className="font-bold text-amber-600">{j.applications_count} CV</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Top Recruiting Companies */}
            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm space-y-5">
              <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Crown className="w-5 h-5 text-indigo-600" />
                <span>8. Top 10 công ty tuyển dụng nhiều nhất</span>
              </h2>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topCompaniesData} layout="vertical" margin={{ top: 5, right: 24, left: 8, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.15} horizontal={false} />
                    <XAxis type="number" fontSize={11} stroke="#888888" allowDecimals={false} />
                    <YAxis dataKey="shortName" type="category" width={175} interval={0} fontSize={11} stroke="#888888" tickLine={false} />
                    <Tooltip formatter={(v: any) => Number(v || 0).toLocaleString('vi-VN')} contentStyle={{ backgroundColor: '#1f2937', borderRadius: '10px', border: 'none', color: '#fff', fontSize: '12px' }} />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="jobs_count" name="Số tin đã đăng" fill="#6366f1" radius={[0, 4, 4, 0]} barSize={12} isAnimationActive={false} />
                    <Bar dataKey="applications_count" name="Hồ sơ nhận được" fill="#10b981" radius={[0, 4, 4, 0]} barSize={12} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="divide-y divide-gray-100 dark:divide-gray-800 text-xs">
                {topCompaniesData.slice(0, 5).map((c: any, i: number) => (
                  <div key={c.id} className="py-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="font-bold text-gray-400 mr-2">#{i + 1}</span>
                      <span className="font-semibold text-gray-800 dark:text-gray-200">{c.company_name}</span>
                      {Boolean(c.is_premium) && (
                        <span className="ml-1.5 px-1.5 py-0.5 text-[10px] font-bold bg-amber-100 text-amber-800 rounded">VIP</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      <span className="font-semibold text-indigo-600">{c.jobs_count} tin</span>
                      <span className="font-bold text-emerald-600">{c.applications_count} CV</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminAnalyticsPage;
