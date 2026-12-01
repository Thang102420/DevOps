import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Search,
  MapPin,
  Users,
  Globe,
  Crown,
  ExternalLink,
  Calendar,
} from 'lucide-react';
import { Company } from '@/types';
import { companyService } from '@/services/companyService';
import { adminService } from '@/services/adminService';
import Spinner from '@/components/common/Spinner';
import EmptyState from '@/components/common/EmptyState';
import PremiumBadge from '@/components/common/PremiumBadge';
import toast from 'react-hot-toast';

const AdminCompaniesPage: React.FC = () => {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [tierFilter, setTierFilter] = useState<'all' | 'vip' | 'free'>('all');

  const fetchCompanies = async () => {
    try {
      setLoading(true);
      const res = await companyService.getCompanies({ page: 1, limit: 100 });
      setCompanies(res.data || []);
    } catch (err) {
      console.error('Failed to load companies', err);
      toast.error('Không thể tải danh sách doanh nghiệp.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies();
  }, []);

  const handleTogglePremium = async (comp: Company) => {
    const nextState = !Boolean(comp.is_premium);
    try {
      await adminService.toggleCompanyPremium(comp.user_id, nextState, 'vip');
      toast.success(
        nextState
          ? `Đã kích hoạt VIP cho ${comp.company_name}`
          : `Đã hủy trạng thái VIP của ${comp.company_name}`
      );
      fetchCompanies();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể cập nhật trạng thái VIP.');
    }
  };

  const filtered = companies.filter((comp) => {
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      comp.company_name.toLowerCase().includes(q) ||
      (comp.industry || '').toLowerCase().includes(q) ||
      (comp.location || '').toLowerCase().includes(q);
    const matchTier =
      tierFilter === 'all' ||
      (tierFilter === 'vip' && Boolean(comp.is_premium)) ||
      (tierFilter === 'free' && !Boolean(comp.is_premium));
    return matchSearch && matchTier;
  });

  const vipCount = companies.filter((c) => Boolean(c.is_premium)).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white">
            Doanh nghiệp đã đăng ký
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Danh sách toàn bộ doanh nghiệp ({companies.length} doanh nghiệp • {vipCount} đối tác VIP) đang hoạt động trên hệ thống.
          </p>
        </div>

        <Link
          to="/companies"
          target="_blank"
          className="px-4 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 hover:border-primary-400 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 text-gray-700 dark:text-gray-200 transition-colors self-start sm:self-auto"
        >
          <span>Xem trang công ty công khai</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-100 dark:border-gray-800 flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            id="admin-companies-search"
            name="search"
            aria-label="Tìm doanh nghiệp"
            type="text"
            placeholder="Tìm tên doanh nghiệp, ngành nghề hoặc địa điểm..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-3.5 py-2 text-xs bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
          />
        </div>

        <select
          id="admin-companies-tier"
          name="tier"
          aria-label="Lọc theo gói tài khoản"
          value={tierFilter}
          onChange={(e) => setTierFilter(e.target.value as 'all' | 'vip' | 'free')}
          className="sm:w-48 px-3 py-2 text-xs bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
        >
          <option value="all">Tất cả gói tài khoản</option>
          <option value="vip">Doanh nghiệp VIP</option>
          <option value="free">Tài khoản tiêu chuẩn</option>
        </select>
      </div>

      {/* Companies List */}
      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner size="lg" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="Không tìm thấy doanh nghiệp nào"
          description="Hãy thử thay đổi từ khóa tìm kiếm hoặc bộ lọc gói tài khoản."
        />
      ) : (
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/40 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                  <th className="py-4 px-6">Doanh nghiệp</th>
                  <th className="py-4 px-6">Ngành nghề & Quy mô</th>
                  <th className="py-4 px-6">Địa điểm</th>
                  <th className="py-4 px-6 whitespace-nowrap">Ngày đăng ký</th>
                  <th className="py-4 px-6 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-xs">
                {filtered.map((comp) => (
                  <tr
                    key={comp.id}
                    className="hover:bg-gray-50/60 dark:hover:bg-gray-800/40 transition-colors"
                  >
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 overflow-hidden flex items-center justify-center flex-shrink-0">
                          {comp.logo ? (
                            <img
                              src={comp.logo}
                              alt={comp.company_name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Building2 className="w-5 h-5 text-gray-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-bold text-gray-900 dark:text-white text-sm">
                              {comp.company_name}
                            </p>
                            {Boolean(comp.is_premium) && (
                              <PremiumBadge plan={comp.premium_plan || 'vip'} size="sm" />
                            )}
                          </div>
                          {comp.website && (
                            <a
                              href={comp.website}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-primary-600 dark:text-primary-400 hover:underline mt-0.5"
                            >
                              <Globe className="w-3 h-3" />
                              <span>{comp.website.replace(/^https?:\/\//, '')}</span>
                            </a>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-6">
                      <p className="font-medium text-gray-800 dark:text-gray-200">
                        {comp.industry || 'Công nghệ thông tin'}
                      </p>
                      <p className="text-[11px] text-gray-500 mt-0.5 flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        <span>{comp.size || 'Chưa cập nhật quy mô'}</span>
                      </p>
                    </td>

                    <td className="py-4 px-6 text-gray-600 dark:text-gray-300">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
                        <span>{comp.location || 'Toàn quốc'}</span>
                      </span>
                    </td>

                    <td className="py-4 px-6 text-gray-500 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>
                          {comp.created_at
                            ? new Date(comp.created_at).toLocaleDateString('vi-VN')
                            : 'N/A'}
                        </span>
                      </span>
                    </td>

                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleTogglePremium(comp)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                            comp.is_premium
                              ? 'bg-amber-100 text-amber-900 hover:bg-amber-200 dark:bg-amber-950/60 dark:text-amber-300'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'
                          }`}
                          title={comp.is_premium ? 'Hủy trạng thái VIP' : 'Cấp quyền VIP'}
                        >
                          <Crown
                            className={`w-3.5 h-3.5 ${
                              comp.is_premium
                                ? 'fill-current text-amber-600 dark:text-amber-400'
                                : 'text-gray-400'
                            }`}
                          />
                          <span>{comp.is_premium ? 'VIP ON' : 'Cấp VIP'}</span>
                        </button>

                        <Link
                          to={`/companies/${comp.id}`}
                          target="_blank"
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-primary-50 text-primary-700 hover:bg-primary-100 dark:bg-primary-950/40 dark:text-primary-300 transition-colors inline-flex items-center gap-1"
                        >
                          <span>Chi tiết</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCompaniesPage;
