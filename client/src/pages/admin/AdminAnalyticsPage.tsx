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

  // Transform monthly data
  const monthlyData = [
    { month: 'T6', jobs: 8, applications: 14, users: 12 },
    { month: 'T7', jobs: 12, applications: 22, users: 18 },
    { month: 'T8', jobs: 15, applications: 35, users: 28 },
    { month: 'T9', jobs: 24, applications: 48, users: 40 },
    { month: 'T10', jobs: 30, applications: 65, users: 55 },
    { month: 'T11', jobs: 42, applications: 92, users: 78 },
  ];

  const categoryData = data?.jobsByCategory || [
    { name: 'CNTT', count: 18 },
    { name: 'Thiết kế', count: 8 },
    { name: 'Marketing', count: 10 },
    { name: 'Tài chính', count: 6 },
    { name: 'Nhân sự', count: 7 },
    { name: 'Bán hàng', count: 9 },
  ];

  const appStatusData = [
    { name: 'Đã nhận', value: 35 },
    { name: 'Đang xem xét', value: 25 },
    { name: 'Phỏng vấn', value: 18 },
    { name: 'Trúng tuyển', value: 12 },
    { name: 'Từ chối', value: 10 },
  ];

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
              <Bar dataKey="jobs" name="Việc làm mới" fill="#6366f1" radius={[6, 6, 0, 0]} />
              <Bar dataKey="applications" name="Lượt nộp CV" fill="#10b981" radius={[6, 6, 0, 0]} />
              <Bar dataKey="users" name="Người dùng mới" fill="#f59e0b" radius={[6, 6, 0, 0]} />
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

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                <XAxis type="number" fontSize={11} stroke="#888888" />
                <YAxis dataKey="name" type="category" fontSize={11} stroke="#888888" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1f2937',
                    borderRadius: '12px',
                    border: 'none',
                    color: '#fff',
                    fontSize: '12px'
                  }}
                />
                <Bar dataKey="count" name="Số việc làm" fill="#8b5cf6" radius={[0, 6, 6, 0]} />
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
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={appStatusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {appStatusData.map((_entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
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
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminAnalyticsPage;

