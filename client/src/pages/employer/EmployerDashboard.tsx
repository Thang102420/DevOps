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
  Calendar,
  Building2
} from 'lucide-react';
import { Job, Application } from '@/types';
import { jobService } from '@/services/jobService';
import { applicationService } from '@/services/applicationService';
import useAuthStore from '@/store/authStore';
import StatCard from '@/components/common/StatCard';
import StatusBadge from '@/components/common/StatusBadge';
import Spinner from '@/components/common/Spinner';

const EmployerDashboard: React.FC = () => {
  const { company, user } = useAuthStore();
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const jobsRes = await jobService.getMyJobs({ limit: 50 });
        const myJobs = jobsRes.data || [];
        setJobs(myJobs);

        // Fetch applications for all my jobs
        let allApps: Application[] = [];
        for (const j of myJobs.slice(0, 5)) {
          try {
            const appsRes = await applicationService.getJobApplications(j.id, { limit: 10 });
            if (appsRes.data) {
              const withJobTitle = appsRes.data.map((a) => ({ ...a, job_title: j.title }));
              allApps = [...allApps, ...withJobTitle];
            }
          } catch (e) {
            // ignore
          }
        }
        setApplications(allApps);
      } catch (err) {
        console.error('Failed to load employer dashboard data', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  const totalJobs = jobs.length;
  const approvedJobs = jobs.filter((j) => j.status === 'approved').length;
  const pendingJobs = jobs.filter((j) => j.status === 'pending').length;
  const totalApplications = applications.length;

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-primary-600 to-indigo-700 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <span className="text-xs uppercase tracking-wider font-semibold text-primary-200">
            Kênh Quản Trị Tuyển Dụng
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold mt-1">
            Chào mừng, {company?.company_name || user?.email}!
          </h1>
          <p className="text-xs sm:text-sm text-primary-100 mt-1">
            Theo dõi hiệu quả tuyển dụng và quản lý hồ sơ ứng viên nhanh chóng, thuận tiện.
          </p>
        </div>

        <Link
          to="/employer/post-job"
          className="px-6 py-3 bg-white text-primary-700 hover:bg-gray-100 font-bold text-xs rounded-xl shadow-md inline-flex items-center gap-2 transition-all flex-shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Tạo tin tuyển dụng mới</span>
        </Link>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Tổng số tin đã đăng"
          value={totalJobs}
          icon={Briefcase}
          color="indigo"
        />
        <StatCard
          title="Tin đang hoạt động"
          value={approvedJobs}
          icon={CheckCircle}
          color="emerald"
        />
        <StatCard
          title="Tin đang chờ duyệt"
          value={pendingJobs}
          icon={Clock}
          color="amber"
        />
        <StatCard
          title="Hồ sơ ứng viên nộp"
          value={totalApplications}
          icon={Users}
          color="blue"
        />
      </div>

      {/* Grid: Recent Jobs & Recent Applications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Jobs */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100 dark:border-gray-800">
            <h2 className="font-bold text-base text-gray-900 dark:text-white flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-primary-600" />
              <span>Tin tuyển dụng gần đây</span>
            </h2>
            <Link
              to="/employer/jobs"
              className="text-xs text-primary-600 hover:underline font-semibold flex items-center gap-1"
            >
              Tất cả <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {jobs.length === 0 ? (
            <div className="text-center py-8 text-gray-500 text-xs">Chưa có tin tuyển dụng nào được tạo.</div>
          ) : (
            <div className="space-y-3">
              {jobs.slice(0, 5).map((job) => (
                <div
                  key={job.id}
                  className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-xs sm:text-sm text-gray-900 dark:text-white truncate">
                      {job.title}
                    </p>
                    <div className="flex items-center gap-2 mt-1 text-[11px] text-gray-500">
                      <span>{job.location || 'Toàn quốc'}</span>
                      <span>•</span>
                      <span className="capitalize">{job.job_type}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <StatusBadge status={job.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Applications */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100 dark:border-gray-800">
            <h2 className="font-bold text-base text-gray-900 dark:text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-primary-600" />
              <span>Ứng viên mới nộp hồ sơ</span>
            </h2>
            <Link
              to="/employer/candidates"
              className="text-xs text-primary-600 hover:underline font-semibold flex items-center gap-1"
            >
              Tất cả <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {applications.length === 0 ? (
            <div className="text-center py-8 text-gray-500 text-xs">Chưa có hồ sơ ứng tuyển mới nào.</div>
          ) : (
            <div className="space-y-3">
              {applications.slice(0, 5).map((app) => (
                <div
                  key={app.id}
                  className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-xs sm:text-sm text-gray-900 dark:text-white truncate">
                      {app.candidate_name || app.candidate?.profile?.full_name || app.candidate_email || app.candidate?.email || 'Ứng viên'}
                    </p>
                    <p className="text-[11px] text-gray-500 mt-0.5 truncate">
                      Ứng tuyển: {app.job_title || app.job?.title || 'Việc làm'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <StatusBadge status={app.status} />
                  </div>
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

