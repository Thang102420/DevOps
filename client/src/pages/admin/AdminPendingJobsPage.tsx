import React, { useEffect, useState } from 'react';
import { FileCheck, CheckCircle2, XCircle, Building2, MapPin, Calendar, Eye, AlertCircle, Search } from 'lucide-react';
import { Job } from '@/types';
import { adminService } from '@/services/adminService';
import { formatSalary, jobTypeLabels } from '@/components/jobs/JobCard';
import Spinner from '@/components/common/Spinner';
import EmptyState from '@/components/common/EmptyState';
import Modal from '@/components/common/Modal';
import Pagination from '@/components/common/Pagination';
import toast from 'react-hot-toast';

const AdminPendingJobsPage: React.FC = () => {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalJobs, setTotalJobs] = useState(0);

  const fetchPendingJobs = async (targetPage: number = page, keyword: string = search) => {
    try {
      setLoading(true);
      const res = await adminService.getPendingJobs({
        page: targetPage,
        limit: 10,
        search: keyword.trim() || undefined,
      });
      setJobs(res.data || []);
      if (res.pagination) {
        setTotalPages(res.pagination.totalPages || 1);
        setTotalJobs(res.pagination.total || 0);
      }
    } catch (err) {
      console.error('Failed to load pending jobs', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchPendingJobs(page, search);
    }, search ? 300 : 0);
    return () => window.clearTimeout(timer);
  }, [page, search]);

  const handleApprove = async (id: string) => {
    try {
      await adminService.approveJob(id);
      toast.success('Đã duyệt tin tuyển dụng thành công! Tin sẽ hiển thị trên trang chủ.');
      if (selectedJob?.id === id) setSelectedJob(null);
      fetchPendingJobs(page, search);
    } catch (err) {
      toast.error('Không thể duyệt tin.');
    }
  };

  const handleReject = async (id: string) => {
    try {
      await adminService.rejectJob(id);
      toast.success('Đã từ chối tin tuyển dụng.');
      if (selectedJob?.id === id) setSelectedJob(null);
      fetchPendingJobs(page, search);
    } catch (err) {
      toast.error('Không thể từ chối tin.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white">
            Duyệt tin tuyển dụng
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Kiểm duyệt nội dung tin đăng từ các nhà tuyển dụng ({totalJobs} tin đang chờ).
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            id="admin-pending-search"
            name="search"
            aria-label="Tìm tin chờ duyệt theo tiêu đề, công ty hoặc địa điểm"
            type="text"
            placeholder="Tìm tiêu đề, công ty, địa điểm..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full pl-10 pr-3.5 py-2 text-xs bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
          />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner size="lg" />
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title="Không có tin tuyển dụng nào đang chờ duyệt"
          description="Tất cả tin đăng đều đã được xử lý và xuất bản hợp lệ."
        />
      ) : (
        <div className="space-y-4">
          {jobs.map((job) => (
            <div
              key={job.id}
              className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6 hover:border-amber-300 transition-colors"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 flex items-center justify-center flex-shrink-0">
                  {((job as any).company_logo || job.company?.logo) ? (
                    <img
                      src={(job as any).company_logo || job.company?.logo}
                      alt=""
                      className="w-full h-full object-cover rounded-xl"
                    />
                  ) : (
                    <Building2 className="w-6 h-6 text-gray-400" />
                  )}
                </div>

                <div>
                  <h3 className="font-bold text-base text-gray-900 dark:text-white">
                    {job.title}
                  </h3>
                  <p className="text-xs text-primary-600 font-medium mt-0.5">
                    {(job as any).company_name || job.company?.company_name || 'Doanh nghiệp tuyển dụng'}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-gray-500">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {job.location || 'Toàn quốc'}
                    </span>
                    <span>•</span>
                    <span className="font-semibold text-emerald-600">
                      {formatSalary(job.salary_min, job.salary_max)}
                    </span>
                    <span>•</span>
                    <span>{jobTypeLabels[job.job_type] || job.job_type}</span>
                    <span>•</span>
                    <span>Ngày gửi: {new Date(job.created_at).toLocaleDateString('vi-VN')}</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 self-end md:self-auto flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedJob(job)}
                  className="px-3.5 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Chi tiết</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleReject(job.id)}
                  className="px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-950/40 dark:hover:bg-red-900/60 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Từ chối</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleApprove(job.id)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 shadow-md transition-all"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Duyệt tin</span>
                </button>
              </div>
            </div>
          ))}

          {totalPages > 1 && (
            <div className="pt-4">
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={(nextPage) => {
                  setPage(nextPage);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </div>
          )}
        </div>
      )}

      {/* Review Detail Modal */}
      {selectedJob && (
        <Modal
          isOpen={!!selectedJob}
          onClose={() => setSelectedJob(null)}
          title={`Kiểm duyệt tin: ${selectedJob.title}`}
          size="lg"
        >
          <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
            <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-xl space-y-1 text-xs">
              <p>
                Công ty:{' '}
                <span className="font-semibold text-gray-900 dark:text-white">
                  {(selectedJob as any).company_name || selectedJob.company?.company_name || 'Doanh nghiệp tuyển dụng'}
                </span>
              </p>
              <p>
                Địa điểm: <span className="font-semibold text-gray-900 dark:text-white">{selectedJob.location}</span>
              </p>
              <p>
                Mức lương:{' '}
                <span className="font-semibold text-emerald-600">
                  {formatSalary(selectedJob.salary_min, selectedJob.salary_max)}
                </span>
              </p>
            </div>

            <div>
              <h4 className="font-bold text-xs uppercase text-gray-500 mb-1">Mô tả công việc:</h4>
              <div className="text-xs text-gray-800 dark:text-gray-200 whitespace-pre-line leading-relaxed p-3 bg-gray-50/60 dark:bg-gray-800/40 rounded-xl">
                {selectedJob.description}
              </div>
            </div>

            {selectedJob.requirements && (
              <div>
                <h4 className="font-bold text-xs uppercase text-gray-500 mb-1">Yêu cầu ứng viên:</h4>
                <div className="text-xs text-gray-800 dark:text-gray-200 whitespace-pre-line leading-relaxed p-3 bg-gray-50/60 dark:bg-gray-800/40 rounded-xl">
                  {selectedJob.requirements}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
              <button
                onClick={() => handleReject(selectedJob.id)}
                className="px-4 py-2 bg-red-100 text-red-700 font-semibold text-xs rounded-xl"
              >
                Từ chối
              </button>
              <button
                onClick={() => handleApprove(selectedJob.id)}
                className="px-5 py-2 bg-emerald-600 text-white font-semibold text-xs rounded-xl shadow-md"
              >
                Duyệt tin ngay
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default AdminPendingJobsPage;

