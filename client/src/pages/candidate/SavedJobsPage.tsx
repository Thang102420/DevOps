import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Building2, MapPin, Eye, Trash2, ArrowRight } from 'lucide-react';
import { savedJobService } from '@/services/savedJobService';
import { formatSalary, jobTypeLabels } from '@/components/jobs/JobCard';
import StatusBadge from '@/components/common/StatusBadge';
import Pagination from '@/components/common/Pagination';
import Spinner from '@/components/common/Spinner';
import EmptyState from '@/components/common/EmptyState';
import toast from 'react-hot-toast';

const SavedJobsPage: React.FC = () => {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchSaved = async (targetPage: number = page) => {
    try {
      setLoading(true);
      const res = await savedJobService.getSavedJobs({ page: targetPage, limit: 10 });
      setItems(res.data || []);
      if (res.pagination) {
        setTotalPages(res.pagination.totalPages || 1);
        setTotal(res.pagination.total || 0);
      }
    } catch (err) {
      console.error('Failed to load saved jobs', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSaved(page);
  }, [page]);

  const handleUnsave = async (jobId: string) => {
    try {
      await savedJobService.unsaveJob(jobId);
      toast.success('Đã bỏ lưu việc làm.');
      fetchSaved(page);
    } catch {
      toast.error('Không thể bỏ lưu việc làm.');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white flex items-center gap-2.5">
            <Bookmark className="w-7 h-7 text-primary-600" />
            <span>Việc làm đã lưu</span>
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            Bạn đang lưu {total.toLocaleString('vi-VN')} vị trí tuyển dụng để theo dõi và ứng tuyển sau.
          </p>
        </div>
        <Link
          to="/jobs"
          className="px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <span>Khám phá thêm việc làm</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner size="lg" />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="Chưa có việc làm nào được lưu"
          description="Hãy nhấn nút Lưu trên các tin tuyển dụng bạn quan tâm để theo dõi tại đây."
          action={
            <Link
              to="/jobs"
              className="mt-4 px-6 py-2.5 bg-primary-600 text-white rounded-xl text-xs font-semibold hover:bg-primary-700 inline-flex items-center gap-2"
            >
              <span>Tìm việc làm ngay</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-4 min-w-0">
                <div className="w-12 h-12 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 overflow-hidden flex items-center justify-center flex-shrink-0">
                  {item.company_logo ? (
                    <img src={item.company_logo} alt={item.company_name} className="w-full h-full object-cover" />
                  ) : (
                    <Building2 className="w-6 h-6 text-gray-400" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/jobs/${item.job_id}`}
                      className="font-bold text-base text-gray-900 dark:text-white hover:text-primary-600 transition-colors line-clamp-1"
                    >
                      {item.title}
                    </Link>
                    <StatusBadge status={item.status} />
                  </div>
                  <p className="text-xs font-medium text-gray-600 dark:text-gray-400 mt-0.5">
                    {item.company_name} • {item.category_name}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 mt-2 text-xs text-gray-500">
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      {formatSalary(item.salary_min, item.salary_max)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {item.location || 'Toàn quốc'}
                    </span>
                    <span>{jobTypeLabels[item.job_type] || item.job_type}</span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5" />
                      {(item.views_count || 0).toLocaleString('vi-VN')} lượt xem
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                <Link
                  to={`/jobs/${item.job_id}`}
                  className="px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold transition-colors"
                >
                  Xem & Ứng tuyển
                </Link>
                <button
                  type="button"
                  onClick={() => handleUnsave(item.job_id)}
                  className="p-2 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-500 hover:text-red-600 hover:border-red-300 transition-colors"
                  title="Bỏ lưu"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}

          <div className="pt-2">
            <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
          </div>
        </div>
      )}
    </div>
  );
};

export default SavedJobsPage;
