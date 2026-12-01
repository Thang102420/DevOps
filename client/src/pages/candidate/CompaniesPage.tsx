import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, MapPin, Search, ExternalLink, Users, Briefcase } from 'lucide-react';
import { Company } from '@/types';
import { companyService } from '@/services/companyService';
import Pagination from '@/components/common/Pagination';
import Spinner from '@/components/common/Spinner';
import EmptyState from '@/components/common/EmptyState';
import PremiumBadge from '@/components/common/PremiumBadge';

const CompaniesPage: React.FC = () => {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCompanies = async () => {
      try {
        setLoading(true);
        const res = await companyService.getCompanies({ page, limit: 9, search });
        setCompanies(res.data || []);
        if (res.pagination) {
          setTotalPages(res.pagination.totalPages);
        }
      } catch (err) {
        console.error('Failed to load companies', err);
      } finally {
        setLoading(false);
      }
    };
    fetchCompanies();
  }, [page, search]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      {/* Header */}
      <div className="max-w-2xl mb-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
          Nhà tuyển dụng nổi bật
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
          Khám phá văn hóa, môi trường làm việc và các cơ hội tuyển dụng từ các doanh nghiệp hàng đầu
        </p>

        {/* Search input */}
        <div className="mt-6 relative">
          <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            id="companies-search"
            name="search"
            aria-label="Tìm kiếm công ty theo tên hoặc lĩnh vực"
            type="text"
            placeholder="Tìm kiếm công ty theo tên hoặc lĩnh vực..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full pl-12 pr-4 py-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl text-sm focus:ring-2 focus:ring-primary-500 outline-none shadow-sm text-gray-900 dark:text-white"
          />
        </div>
      </div>

      {/* Companies Grid */}
      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner size="lg" />
        </div>
      ) : companies.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="Không tìm thấy công ty nào"
          description="Hãy thử tìm kiếm với từ khóa khác."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {companies.map((comp) => (
            <Link
              key={comp.id}
              to={`/companies/${comp.id}`}
              className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm hover:shadow-xl hover:border-primary-300 dark:hover:border-primary-700 transition-all flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-14 h-14 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 overflow-hidden flex items-center justify-center flex-shrink-0">
                    {comp.logo ? (
                      <img src={comp.logo} alt={comp.company_name} className="w-full h-full object-cover" />
                    ) : (
                      <Building2 className="w-7 h-7 text-gray-400" />
                    )}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-base text-gray-900 dark:text-white group-hover:text-primary-600 transition-colors">
                        {comp.company_name}
                      </h3>
                      {Boolean(comp.is_premium) && (
                        <PremiumBadge plan={comp.premium_plan || 'vip'} size="sm" />
                      )}
                    </div>
                    <span className="text-xs text-primary-600 dark:text-primary-400 font-medium">
                      {comp.industry || 'Công nghệ thông tin'}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-3 mb-4 leading-relaxed">
                  {comp.description || 'Chưa cập nhật thông tin giới thiệu công ty.'}
                </p>

                <div className="space-y-1.5 text-xs text-gray-500 mb-4">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-gray-400" />
                    <span>{comp.location || 'Toàn quốc'}</span>
                  </div>
                  {comp.size && (
                    <div className="flex items-center gap-2">
                      <Users className="w-3.5 h-3.5 text-gray-400" />
                      <span>{comp.size}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 font-semibold text-primary-600 dark:text-primary-400">
                  <Briefcase className="w-3.5 h-3.5" />
                  {comp.job_count || 0} việc làm đang tuyển
                </span>
                <span className="text-gray-400 group-hover:text-primary-600 flex items-center gap-1 font-medium">
                  Chi tiết <ExternalLink className="w-3 h-3" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pt-8">
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={(p) => {
              setPage(p);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </div>
      )}
    </div>
  );
};

export default CompaniesPage;

