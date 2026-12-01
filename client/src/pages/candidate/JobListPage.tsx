import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, ArrowUpDown, Briefcase, X } from 'lucide-react';
import { Job, Category, JobFilters as JobFiltersType } from '@/types';
import { jobService } from '@/services/jobService';
import { categoryService } from '@/services/categoryService';
import JobCard from '@/components/jobs/JobCard';
import JobFilters from '@/components/jobs/JobFilters';
import Pagination from '@/components/common/Pagination';
import Spinner from '@/components/common/Spinner';
import EmptyState from '@/components/common/EmptyState';

const JobListPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [jobs, setJobs] = useState<Job[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showMobileFilter, setShowMobileFilter] = useState(false);

  // Pagination & meta
  const [page, setPage] = useState(parseInt(searchParams.get('page') || '1'));
  const [totalPages, setTotalPages] = useState(1);
  const [totalJobs, setTotalJobs] = useState(0);

  // Filters state initialized from search params
  const [filters, setFilters] = useState<JobFiltersType>({
    keyword: searchParams.get('keyword') || undefined,
    location: searchParams.get('location') || undefined,
    category_id: searchParams.get('category_id') || undefined,
    job_type: (searchParams.get('job_type') as any) || undefined,
    level: (searchParams.get('level') as any) || undefined,
    sort: searchParams.get('sort') || 'newest',
  });

  // Load categories once
  useEffect(() => {
    categoryService.getCategories().then((res: any) => setCategories(res.data || res || []));
  }, []);

  // Fetch jobs whenever filters or page changes (debounced for keyword typing)
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        setLoading(true);
        const res = await jobService.getJobs({
          ...filters,
          page,
          limit: 10,
        });
        if (!active) return;
        setJobs(res.data || []);
        if (res.pagination) {
          setTotalPages(res.pagination.totalPages);
          setTotalJobs(res.pagination.total);
        }
      } catch (err) {
        console.error('Failed to fetch jobs', err);
      } finally {
        if (active) setLoading(false);
      }
    }, filters.keyword ? 350 : 0);

    // Sync URL search params
    const newParams = new URLSearchParams();
    if (filters.keyword) newParams.set('keyword', filters.keyword);
    if (filters.location) newParams.set('location', filters.location);
    if (filters.category_id) newParams.set('category_id', filters.category_id);
    if (filters.job_type) newParams.set('job_type', filters.job_type);
    if (filters.level) newParams.set('level', filters.level);
    if (filters.sort) newParams.set('sort', filters.sort);
    if (page > 1) newParams.set('page', page.toString());
    setSearchParams(newParams, { replace: true });

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [filters, page]);

  const handleFilterChange = (newFilters: JobFiltersType) => {
    setFilters(newFilters);
    setPage(1);
  };

  const handleResetFilters = () => {
    setFilters({ sort: 'newest' });
    setPage(1);
  };

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
          Tìm việc làm phù hợp
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
          Khám phá cơ hội việc làm chất lượng cao từ các nhà tuyển dụng hàng đầu
        </p>
      </div>

      {/* Main Grid: Filters + Job List */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
        {/* Desktop Filter Sidebar */}
        <div className="hidden lg:block lg:col-span-1 sticky top-24">
          <JobFilters
            filters={filters}
            categories={categories}
            onChange={handleFilterChange}
            onReset={handleResetFilters}
          />
        </div>

        {/* Job List Container */}
        <div className="lg:col-span-3 space-y-4">
          {/* Controls Bar: Mobile filter button, counter, sorting */}
          <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowMobileFilter(true)}
                className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 bg-gray-100 dark:bg-gray-800 rounded-xl text-xs font-semibold text-gray-700 dark:text-gray-200"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Bộ lọc</span>
              </button>
              <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                Tìm thấy <span className="text-primary-600 dark:text-primary-400">{totalJobs}</span> việc làm
              </span>
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2 text-xs">
              <label htmlFor="job-sort" className="text-gray-500 hidden sm:inline">Sắp xếp:</label>
              <div className="relative">
                <select
                  id="job-sort"
                  name="sort"
                  value={filters.sort || 'newest'}
                  onChange={(e) => {
                    setFilters({ ...filters, sort: e.target.value });
                    setPage(1);
                  }}
                  className="bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-1.5 text-xs font-medium focus:ring-2 focus:ring-primary-500 outline-none text-gray-800 dark:text-gray-200"
                >
                  <option value="newest">Mới nhất</option>
                  <option value="salary_high">Lương cao nhất</option>
                  <option value="salary_low">Lương thấp nhất</option>
                </select>
              </div>
            </div>
          </div>

          {/* Job Items */}
          {loading ? (
            <div className="flex justify-center py-20">
              <Spinner size="lg" />
            </div>
          ) : jobs.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title="Không tìm thấy việc làm phù hợp"
              description="Hãy thử thay đổi từ khóa, vị trí hoặc bộ lọc tìm kiếm của bạn để tìm thêm kết quả."
              action={
                <button
                  onClick={handleResetFilters}
                  className="mt-4 px-4 py-2 bg-primary-600 text-white rounded-xl text-xs font-semibold hover:bg-primary-700 transition-colors"
                >
                  Xóa tất cả bộ lọc
                </button>
              }
            />
          ) : (
            <div className="space-y-3.5">
              {jobs.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="pt-6">
              <Pagination
                currentPage={page}
                totalPages={totalPages}
                onPageChange={handlePageChange}
              />
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filters Drawer Modal */}
      {showMobileFilter && (
        <div className="fixed inset-0 z-[60] flex lg:hidden bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm bg-white dark:bg-gray-900 h-full overflow-y-auto p-6 ml-auto shadow-2xl flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-gray-100 dark:border-gray-800 mb-4">
                <h3 className="font-bold text-gray-900 dark:text-white text-base">Bộ lọc tìm kiếm</h3>
                <button
                  onClick={() => setShowMobileFilter(false)}
                  className="p-1 rounded-lg text-gray-400 hover:text-gray-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <JobFilters
                filters={filters}
                categories={categories}
                onChange={handleFilterChange}
                onReset={handleResetFilters}
              />
            </div>

            <button
              onClick={() => setShowMobileFilter(false)}
              className="mt-6 w-full py-3 bg-primary-600 text-white font-semibold rounded-xl"
            >
              Xem {totalJobs} việc làm
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default JobListPage;
