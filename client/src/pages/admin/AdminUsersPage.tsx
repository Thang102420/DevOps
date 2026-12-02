import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Users, Search, Lock, Unlock, ShieldCheck, Calendar, Crown, FileSearch } from 'lucide-react';
import { User } from '@/types';
import { adminService } from '@/services/adminService';
import Pagination from '@/components/common/Pagination';
import Spinner from '@/components/common/Spinner';
import EmptyState from '@/components/common/EmptyState';
import ConfirmDialog from '@/components/common/ConfirmDialog';
import PremiumBadge from '@/components/common/PremiumBadge';
import AdminCandidateAuditModal from '@/components/admin/AdminCandidateAuditModal';
import toast from 'react-hot-toast';

const roleLabels: Record<string, string> = {
  admin: 'Quản trị viên',
  employer: 'Nhà tuyển dụng',
  candidate: 'Ứng viên',
};

const AdminUsersPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialRole = searchParams.get('role') || '';

  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState(initialRole);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    const paramRole = searchParams.get('role') || '';
    setRoleFilter(paramRole);
    setPage(1);
  }, [searchParams]);

  const handleRoleFilterChange = (nextRole: string) => {
    setRoleFilter(nextRole);
    setPage(1);
    if (nextRole) {
      setSearchParams({ role: nextRole });
    } else {
      setSearchParams({});
    }
  };

  // Confirm dialog & AI audit modal state
  const [targetUser, setTargetUser] = useState<User | null>(null);
  const [auditUser, setAuditUser] = useState<User | null>(null);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await adminService.getUsers({
        page,
        limit: 10,
        search: search || undefined,
        role: roleFilter || undefined,
        status: statusFilter || undefined,
      });
      setUsers(res.data || []);
      if (res.pagination) {
        setTotalPages(res.pagination.totalPages);
      }
    } catch (err) {
      console.error('Failed to load users', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [page, search, roleFilter, statusFilter]);

  const handleToggleStatus = async () => {
    if (!targetUser) return;
    const newStatus = targetUser.status === 'active' ? 'blocked' : 'active';
    try {
      await adminService.updateUserStatus(targetUser.id, newStatus);
      toast.success(`Đã ${newStatus === 'blocked' ? 'khóa' : 'mở khóa'} tài khoản thành công!`);
      setTargetUser(null);
      fetchUsers();
    } catch (err: any) {
      toast.error('Không thể thay đổi trạng thái tài khoản.');
    }
  };

  const handleTogglePremium = async (u: any) => {
    const newPremium = !Boolean(u.company_is_premium);
    try {
      await adminService.toggleCompanyPremium(u.id, newPremium, 'vip');
      toast.success(newPremium ? 'Đã kích hoạt quyền VIP cho công ty!' : 'Đã hủy trạng thái VIP của công ty.');
      fetchUsers();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Không thể thay đổi quyền VIP.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white">
          Quản lý người dùng
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Danh sách tài khoản ứng viên, nhà tuyển dụng và quản trị viên trong toàn hệ thống.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-100 dark:border-gray-800 flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Tìm theo email hoặc họ tên..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full pl-10 pr-3.5 py-2 text-xs bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => handleRoleFilterChange(e.target.value)}
          className="sm:w-44 px-3 py-2 text-xs bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
        >
          <option value="">Tất cả vai trò</option>
          <option value="candidate">Ứng viên</option>
          <option value="employer">Nhà tuyển dụng</option>
          <option value="admin">Quản trị viên</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="sm:w-44 px-3 py-2 text-xs bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="active">Hoạt động (Active)</option>
          <option value="blocked">Đã khóa (Blocked)</option>
        </select>
      </div>

      {/* Users Table */}
      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner size="lg" />
        </div>
      ) : users.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Không tìm thấy người dùng phù hợp"
          description="Hãy thử thay đổi tiêu chí tìm kiếm hoặc bộ lọc."
        />
      ) : (
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/40 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                  <th className="py-4 px-6">Người dùng</th>
                  <th className="py-4 px-6">Vai trò</th>
                  <th className="py-4 px-6">Ngày tham gia</th>
                  <th className="py-4 px-6">Trạng thái</th>
                  <th className="py-4 px-6 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-xs">
                {users.map((u: any) => (
                  <tr key={u.id} className="hover:bg-gray-50/60 dark:hover:bg-gray-800/40 transition-colors">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-gray-900 dark:text-white">
                          {u.full_name || u.profile_name || u.company_name || u.email}
                        </p>
                        {u.role === 'employer' && Boolean(u.company_is_premium) && (
                          <PremiumBadge plan={u.company_premium_plan || 'vip'} size="sm" />
                        )}
                      </div>
                      <p className="text-[11px] text-gray-500 mt-0.5">{u.email}</p>
                    </td>

                    <td className="py-4 px-6">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                          u.role === 'admin'
                            ? 'bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400'
                            : u.role === 'employer'
                            ? 'bg-primary-50 text-primary-700 dark:bg-primary-950/40 dark:text-primary-400'
                            : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                        }`}
                      >
                        {roleLabels[u.role] || u.role}
                      </span>
                    </td>

                    <td className="py-4 px-6 text-gray-500 whitespace-nowrap">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(u.created_at).toLocaleDateString('vi-VN')}
                      </span>
                    </td>

                    <td className="py-4 px-6 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${
                          u.status === 'active'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400'
                            : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
                        }`}
                      >
                        {u.status === 'active' ? 'Hoạt động' : 'Đã khóa'}
                      </span>
                    </td>

                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        {u.role === 'candidate' && (
                          <button
                            type="button"
                            onClick={() => setAuditUser(u)}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:text-indigo-300 dark:hover:bg-indigo-900/50 transition-colors"
                            title="AI phân tích và kiểm duyệt hồ sơ / CV ứng viên"
                          >
                            <FileSearch className="w-3.5 h-3.5" />
                            <span>AI Kiểm duyệt CV</span>
                          </button>
                        )}
                        {u.role === 'employer' && (
                          <button
                            onClick={() => handleTogglePremium(u)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                              u.company_is_premium
                                ? 'bg-amber-100 text-amber-900 hover:bg-amber-200 dark:bg-amber-950/60 dark:text-amber-300'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300'
                            }`}
                            title={u.company_is_premium ? 'Hủy trạng thái VIP' : 'Kích hoạt VIP Enterprise'}
                          >
                            <Crown className={`w-3.5 h-3.5 ${u.company_is_premium ? 'fill-current text-amber-600 dark:text-amber-400' : 'text-gray-400'}`} />
                            <span>{u.company_is_premium ? 'VIP ON' : 'Cấp VIP'}</span>
                          </button>
                        )}
                        {u.role !== 'admin' && (
                          <button
                            onClick={() => setTargetUser(u)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                              u.status === 'active'
                                ? 'bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-900/60'
                                : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/60'
                            }`}
                          >
                            {u.status === 'active' ? (
                              <>
                                <Lock className="w-3.5 h-3.5" />
                                <span>Khóa</span>
                              </>
                            ) : (
                              <>
                                <Unlock className="w-3.5 h-3.5" />
                                <span>Mở khóa</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pt-4">
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={(p) => setPage(p)}
          />
        </div>
      )}

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!targetUser}
        onClose={() => setTargetUser(null)}
        onConfirm={handleToggleStatus}
        title={targetUser?.status === 'active' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
        message={`Bạn có chắc chắn muốn ${
          targetUser?.status === 'active' ? 'khóa' : 'mở khóa'
        } tài khoản "${targetUser?.email}"?`}
        confirmText={targetUser?.status === 'active' ? 'Khóa ngay' : 'Mở khóa'}
        variant={targetUser?.status === 'active' ? 'danger' : 'primary'}
      />

      {/* Admin AI Candidate Profile & CV Audit Modal */}
      <AdminCandidateAuditModal
        user={auditUser}
        onClose={() => setAuditUser(null)}
      />
    </div>
  );
};

export default AdminUsersPage;

