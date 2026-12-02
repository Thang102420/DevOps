import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Briefcase,
  PlusCircle,
  Eye,
  EyeOff,
  Trash2,
  Edit,
  Users,
  Search,
  Sparkles,
} from 'lucide-react';
import { Job } from '@/types';
import { jobService } from '@/services/jobService';
import { adminService } from '@/services/adminService';
import { formatSalary } from '@/components/jobs/JobCard';
import StatusBadge from '@/components/common/StatusBadge';
import Spinner from '@/components/common/Spinner';
import EmptyState from '@/components/common/EmptyState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import Pagination from '@/components/common/Pagination';
import AdminJobModerationModal from '@/components/admin/AdminJobModerationModal';
import useAuthStore from '@/store/authStore';
import toast from 'react-hot-toast';

const JOB_TYPE_LABELS: Record<string, string> = {
  'full-time': 'Toàn thời gian',
  'part-time': 'Bán thời gian',
  remote: 'Remote',
  contract: 'Hợp đồng',
  internship: 'Thực tập',
};

const ManageJobsPage: React.FC = () => {
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'admin';
  const [searchParams, setSearchParams] = useSearchParams();
  const urlStatus = searchParams.get('status') || '';

  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(urlStatus);
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [totalPages, setTotalPages] = useState(1);
  const [totalJobs, setTotalJobs] = useState(0);
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({
    all: 0,
    approved: 0,
    pending: 0,
    hidden: 0,
    expired: 0,
  });

  // Sync status filter when URL changes (e.g. clicking dashboard cards or browser back/forward)
  useEffect(() => {
    const paramStatus = searchParams.get('status') || '';
    setStatusFilter(paramStatus);
    setPage(1);
  }, [searchParams]);

  const handleStatusFilterChange = (newStatus: string) => {
    setStatusFilter(newStatus);
    setPage(1);
    if (newStatus) {
      setSearchParams({ status: newStatus });
    } else {
      setSearchParams({});
    }
  };

  // Delete & Admin AI moderation modal state
  const [deleteJobId, setDeleteJobId] = useState<string | null>(null);
  const [aiAuditJob, setAiAuditJob] = useState<Job | null>(null);

  const fetchJobs = async (targetPage = page, keyword = search, status = statusFilter) => {
    try {
      setLoading(true);
      const res = await jobService.getMyJobs({
        page: targetPage,
        limit: pageSize,
        search: keyword.trim() || undefined,
        status: status || undefined,
      });
      setJobs(res.data || []);
      if (res.statusCounts) {
        setStatusCounts(res.statusCounts);
      }
      if (res.pagination) {
        setTotalPages(res.pagination.totalPages || 1);
        setTotalJobs(res.pagination.total || 0);
      }
    } catch (err) {
      console.error('Failed to load my jobs', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchJobs(page, search, statusFilter);
    }, search ? 300 : 0);
    return () => window.clearTimeout(timer);
  }, [page, search, statusFilter]);

  const handleToggleStatus = async (job: Job) => {
    const newStatus = job.status === 'hidden' ? 'approved' : 'hidden';
    try {
      await jobService.updateJobStatus(job.id, newStatus);
      toast.success(newStatus === 'hidden' ? 'Đã ẩn tin tuyển dụng.' : 'Đã hiển thị lại tin.');
      fetchJobs(page, search, statusFilter);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Không thể cập nhật trạng thái tin.');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteJobId) return;
    try {
      await jobService.deleteJob(deleteJobId);
      toast.success('Đã xóa tin tuyển dụng thành công.');
      setDeleteJobId(null);
      fetchJobs(page, search, statusFilter);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Không thể xóa tin tuyển dụng.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white">
            {isAdmin ? 'Quản lý tin tuyển dụng (Toàn sàn)' : 'Quản lý tin tuyển dụng'}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            {isAdmin
              ? `Theo dõi, chỉnh sửa, ẩn/hiện hoặc kiểm duyệt ${statusCounts.all.toLocaleString('vi-VN')} vị trí tuyển dụng trên toàn hệ thống.`
              : 'Theo dõi, chỉnh sửa, ẩn/hiện hoặc xóa các vị trí đang tuyển của doanh nghiệp bạn.'}
          </p>
        </div>

        {!isAdmin && (
          <Link
            to="/employer/post-job"
            className="px-5 py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-semibold text-xs rounded-xl shadow-md inline-flex items-center gap-2 self-start sm:self-auto"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Đăng tin mới</span>
          </Link>
        )}
      </div>

      {/* Quick Status Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { key: '', label: 'Tổng số tin', count: statusCounts.all || 0 },
          { key: 'approved', label: 'Đang tuyển', count: statusCounts.approved || 0 },
          { key: 'pending', label: 'Chờ duyệt', count: statusCounts.pending || 0 },
          { key: 'hidden', label: 'Đã ẩn', count: statusCounts.hidden || 0 },
          { key: 'expired', label: 'Đã hết hạn', count: statusCounts.expired || 0 },
        ].map((tab) => (
          <button
            key={tab.key || 'all'}
            type="button"
            onClick={() => handleStatusFilterChange(tab.key)}
            className={`p-3.5 rounded-2xl border text-left transition-all ${
              statusFilter === tab.key
                ? 'bg-primary-50 dark:bg-primary-900/20 border-primary-300 dark:border-primary-700'
                : 'bg-white dark:bg-gray-900 border-gray-100 dark:border-gray-800 hover:border-gray-200 dark:hover:border-gray-700'
            }`}
          >
            <p className="text-xs text-gray-500 dark:text-gray-400">{tab.label}</p>
            <p className="text-xl font-extrabold text-gray-900 dark:text-white mt-0.5">{tab.count.toLocaleString('vi-VN')}</p>
          </button>
        ))}
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-100 dark:border-gray-800 flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Tìm theo tiêu đề công việc, tên công ty hoặc địa điểm..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full pl-10 pr-3 py-2 text-xs bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => handleStatusFilterChange(e.target.value)}
          className="sm:w-48 px-3 py-2 text-xs bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="approved">Đang tuyển (Approved)</option>
          <option value="pending">Chờ duyệt (Pending)</option>
          <option value="hidden">Đã ẩn (Hidden)</option>
          <option value="expired">Đã hết hạn (Expired)</option>
          <option value="rejected">Bị từ chối (Rejected)</option>
        </select>
      </div>

      {/* Jobs Table */}
      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner size="lg" />
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="Không tìm thấy tin tuyển dụng nào"
          description="Hãy tạo tin tuyển dụng đầu tiên của bạn để nhận hồ sơ ứng viên."
          action={
            <Link
              to="/employer/post-job"
              className="mt-4 px-6 py-2 bg-primary-600 text-white rounded-xl text-xs font-semibold hover:bg-primary-700 inline-block"
            >
              Đăng tin ngay
            </Link>
          }
        />
      ) : (
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/40 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                  <th className="py-4 px-6">Tiêu đề công việc</th>
                  <th className="py-4 px-6">Hình thức & Nơi làm</th>
                  <th className="py-4 px-6">Hạn nộp</th>
                  <th className="py-4 px-6">Trạng thái</th>
                  <th className="py-4 px-6 text-right">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-xs">
                {jobs.map((job) => (
                  <tr key={job.id} className="hover:bg-gray-50/60 dark:hover:bg-gray-800/40 transition-colors">
                    <td className="py-4 px-6">
                      <Link
                        to={`/jobs/${job.id}`}
                        target="_blank"
                        className="font-bold text-gray-900 dark:text-white hover:text-primary-600 dark:hover:text-primary-400 line-clamp-1"
                      >
                        {job.title}
                      </Link>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <p className="text-[11px] text-gray-400">
                          {job.company_name ? `${job.company_name} • ` : ''}
                          Ngày tạo: {new Date(job.created_at).toLocaleDateString('vi-VN')}
                        </p>
                        {job.application_count !== undefined && job.application_count > 0 && (
                          <Link
                            to={`/employer/candidates?jobId=${job.id}`}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary-50 text-primary-700 dark:bg-primary-950/60 dark:text-primary-300 hover:bg-primary-100 transition-colors"
                            title="Bấm để xem danh sách hồ sơ ứng tuyển"
                          >
                            <Users className="w-3 h-3" />
                            <span>{job.application_count} ứng viên</span>
                          </Link>
                        )}
                      </div>
                    </td>

                    <td className="py-4 px-6 text-gray-600 dark:text-gray-300">
                      <div>
                        {JOB_TYPE_LABELS[job.job_type] || job.job_type}
                        {!job.location
                          ? ' • Toàn quốc'
                          : job.location.trim().toLowerCase() !== job.job_type.toLowerCase()
                          ? ` • ${job.location}`
                          : ''}
                      </div>
                      <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium mt-0.5">
                        {formatSalary(job.salary_min, job.salary_max)}
                      </div>
                    </td>

                    <td className="py-4 px-6 text-gray-500 whitespace-nowrap">
                      {job.deadline ? new Date(job.deadline).toLocaleDateString('vi-VN') : 'Không thời hạn'}
                    </td>

                    <td className="py-4 px-6 whitespace-nowrap">
                      <StatusBadge status={job.status} />
                    </td>

                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1">
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => setAiAuditJob(job)}
                            className="p-1.5 text-indigo-600 hover:text-indigo-700 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors"
                            title="AI Kiểm duyệt tin tuyển dụng"
                          >
                            <Sparkles className="w-4 h-4" />
                          </button>
                        )}
                        <Link
                          to={`/employer/candidates?jobId=${job.id}`}
                          className="p-1.5 text-gray-500 hover:text-primary-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                          title="Xem ứng viên"
                        >
                          <Users className="w-4 h-4" />
                        </Link>

                        <Link
                          to={`/employer/jobs/${job.id}/edit`}
                          className="p-1.5 text-gray-500 hover:text-blue-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                          title="Chỉnh sửa tin"
                        >
                          <Edit className="w-4 h-4" />
                        </Link>

                        {/* Toggle hide/show */}
                        {(job.status === 'approved' || job.status === 'hidden') && (
                          <button
                            onClick={() => handleToggleStatus(job)}
                            className="p-1.5 text-gray-500 hover:text-amber-500 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                            title={job.status === 'hidden' ? 'Hiển thị lại' : 'Ẩn tin'}
                          >
                            {job.status === 'hidden' ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                          </button>
                        )}

                        <button
                          onClick={() => setDeleteJobId(job.id)}
                          className="p-1.5 text-gray-500 hover:text-red-500 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                          title="Xóa tin"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="p-4 border-t border-gray-100 dark:border-gray-800 flex justify-between items-center text-xs">
              <span className="text-gray-500">
                Hiển thị {(page - 1) * pageSize + 1} - {Math.min(page * pageSize, totalJobs)} trong {totalJobs.toLocaleString('vi-VN')} tin
              </span>
              <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
            </div>
          )}
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!deleteJobId}
        onClose={() => setDeleteJobId(null)}
        onConfirm={handleDeleteConfirm}
        title="Xóa tin tuyển dụng"
        message="Bạn có chắc chắn muốn xóa vĩnh viễn tin tuyển dụng này? Mọi dữ liệu ứng tuyển liên quan cũng sẽ bị xóa."
        confirmText="Xác nhận xóa"
        variant="danger"
      />

      {isAdmin && (
        <AdminJobModerationModal
          job={aiAuditJob}
          onClose={() => setAiAuditJob(null)}
          onApprove={async (jobId) => {
            await adminService.approveJob(jobId);
            toast.success('Đã phê duyệt tin tuyển dụng!');
            fetchJobs(page, search, statusFilter);
          }}
          onReject={async (jobId) => {
            await adminService.rejectJob(jobId);
            toast.success('Đã từ chối tin tuyển dụng.');
            fetchJobs(page, search, statusFilter);
          }}
        />
      )}
    </div>
  );
};

export default ManageJobsPage;

