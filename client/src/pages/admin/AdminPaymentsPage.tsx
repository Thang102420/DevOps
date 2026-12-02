import React, { useEffect, useState, useCallback } from 'react';
import {
  CreditCard,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  DollarSign,
  RefreshCw,
  Crown,
} from 'lucide-react';
import { paymentService } from '@/services/paymentService';
import { PaymentStatus, PaymentSummary, PremiumPayment } from '@/types';
import Spinner from '@/components/common/Spinner';
import EmptyState from '@/components/common/EmptyState';
import Modal from '@/components/common/Modal';
import toast from 'react-hot-toast';

function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN').format(amount) + 'đ';
}

const STATUS_BADGES: Record<PaymentStatus, { label: string; cls: string }> = {
  paid: {
    label: 'Đã thanh toán',
    cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400',
  },
  waiting_verification: {
    label: 'Chờ duyệt CK',
    cls: 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400',
  },
  pending: {
    label: 'Chờ quét QR',
    cls: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400',
  },
  rejected: {
    label: 'Từ chối',
    cls: 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400',
  },
  cancelled: {
    label: 'Đã hủy',
    cls: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
  },
  expired: {
    label: 'Hết hạn',
    cls: 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400',
  },
};

const AdminPaymentsPage: React.FC = () => {
  const [payments, setPayments] = useState<PremiumPayment[]>([]);
  const [summary, setSummary] = useState<PaymentSummary>({
    totalRevenue: 0,
    paidCount: 0,
    waitingCount: 0,
    pendingCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [actionModal, setActionModal] = useState<{
    type: 'approve' | 'reject';
    payment: PremiumPayment;
  } | null>(null);
  const [transactionRef, setTransactionRef] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchPayments = useCallback(async () => {
    try {
      setLoading(true);
      const res = await paymentService.getAllPaymentsAdmin({
        page: 1,
        limit: 100,
        status: statusFilter || undefined,
        search: search.trim() || undefined,
      });
      setPayments(res.data || []);
      if (res.summary) setSummary(res.summary);
    } catch (err: any) {
      toast.error(err?.message || 'Không thể tải danh sách thanh toán.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search]);

  useEffect(() => {
    void fetchPayments();
  }, [fetchPayments]);

  const openActionModal = (type: 'approve' | 'reject', payment: PremiumPayment) => {
    setActionModal({ type, payment });
    setTransactionRef(payment.transaction_ref || '');
    setAdminNote(
      type === 'approve'
        ? 'Đã xác nhận giao dịch chuyển khoản hợp lệ'
        : 'Chưa nhận được khoản thanh toán tương ứng'
    );
  };

  const handleSubmitAction = async () => {
    if (!actionModal) return;
    try {
      setSubmitting(true);
      if (actionModal.type === 'approve') {
        const res = await paymentService.approvePaymentAdmin(actionModal.payment.order_code, {
          transaction_ref: transactionRef,
          admin_note: adminNote,
        });
        toast.success(res.message);
      } else {
        const res = await paymentService.rejectPaymentAdmin(actionModal.payment.order_code, adminNote);
        toast.success(res.message);
      }
      setActionModal(null);
      void fetchPayments();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể xử lý đơn thanh toán.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white">
            Thanh toán & Đối soát Premium
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Kiểm tra giao dịch quét mã QR từ Nhà tuyển dụng và kích hoạt gói Pro / VIP.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchPayments()}
          className="px-4 py-2 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 hover:border-primary-400 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 text-gray-700 dark:text-gray-200 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Làm mới dữ liệu</span>
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500">Tổng doanh thu Premium</span>
            <DollarSign className="w-5 h-5 text-emerald-500" />
          </div>
          <p className="text-2xl font-extrabold text-gray-900 dark:text-white mt-2">
            {formatVnd(summary.totalRevenue)}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500">Chờ Admin đối soát</span>
            <Clock className="w-5 h-5 text-blue-500" />
          </div>
          <p className="text-2xl font-extrabold text-blue-600 dark:text-blue-400 mt-2">
            {summary.waitingCount}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500">Đơn đã thanh toán</span>
            <CheckCircle2 className="w-5 h-5 text-emerald-500" />
          </div>
          <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-2">
            {summary.paidCount}
          </p>
        </div>

        <div className="bg-white dark:bg-gray-900 p-5 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500">Đơn đang chờ quét QR</span>
            <CreditCard className="w-5 h-5 text-amber-500" />
          </div>
          <p className="text-2xl font-extrabold text-amber-600 dark:text-amber-400 mt-2">
            {summary.pendingCount}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-100 dark:border-gray-800 flex flex-col sm:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo mã đơn (JP-...), tên công ty, email, mã giao dịch..."
            className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="waiting_verification">Chờ duyệt chuyển khoản</option>
          <option value="paid">Đã thanh toán</option>
          <option value="pending">Chờ quét QR</option>
          <option value="rejected">Từ chối</option>
          <option value="cancelled">Đã hủy</option>
          <option value="expired">Hết hạn</option>
        </select>
      </div>

      {/* Payments Table */}
      <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 overflow-hidden shadow-sm">
        {loading ? (
          <div className="py-14 flex justify-center">
            <Spinner />
          </div>
        ) : payments.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title="Chưa có giao dịch thanh toán"
            description="Các đơn thanh toán QR nâng cấp gói Pro/VIP từ Nhà tuyển dụng sẽ hiển thị tại đây."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="bg-gray-50 dark:bg-gray-800/60 border-b border-gray-100 dark:border-gray-800 text-[11px] uppercase tracking-wider text-gray-500">
                  <th className="py-3.5 px-4">Mã đơn / Thời gian</th>
                  <th className="py-3.5 px-4">Doanh nghiệp</th>
                  <th className="py-3.5 px-4">Gói / Số tiền</th>
                  <th className="py-3.5 px-4">Nội dung CK / Mã GD</th>
                  <th className="py-3.5 px-4">Trạng thái</th>
                  <th className="py-3.5 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {payments.map((pay) => {
                  const badge = STATUS_BADGES[pay.status];
                  const canProcess = pay.status === 'waiting_verification' || pay.status === 'pending';
                  return (
                    <tr key={pay.id} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/30">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-gray-900 dark:text-white">{pay.order_code}</div>
                        <div className="text-[11px] text-gray-500 mt-0.5">
                          {new Date(pay.created_at).toLocaleString('vi-VN')}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-gray-900 dark:text-white">{pay.company_name || '—'}</div>
                        <div className="text-[11px] text-gray-500">{pay.employer_email || ''}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-gray-800 dark:text-gray-200">{pay.plan_name}</div>
                        <div className="font-bold text-amber-600 dark:text-amber-400">
                          {formatVnd(pay.amount)} ({pay.duration_months} tháng)
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-mono text-xs text-primary-600 dark:text-primary-400">
                          {pay.transfer_note}
                        </div>
                        <div className="text-[11px] text-gray-500 mt-0.5">
                          Ref: {pay.transaction_ref || 'Chưa nhập'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-semibold ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {canProcess ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openActionModal('approve', pay)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1"
                            >
                              <Crown className="w-3.5 h-3.5" />
                              <span>Duyệt VIP</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openActionModal('reject', pay)}
                              className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 dark:bg-red-950/30 dark:text-red-400 text-xs font-semibold inline-flex items-center gap-1"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Từ chối</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">{pay.admin_note || 'Hoàn tất'}</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Approve/Reject Modal */}
      {actionModal && (
        <Modal
          isOpen={!!actionModal}
          onClose={() => setActionModal(null)}
          title={
            actionModal.type === 'approve'
              ? `Xác nhận thanh toán đơn ${actionModal.payment.order_code}`
              : `Từ chối đơn ${actionModal.payment.order_code}`
          }
        >
          <div className="space-y-4">
            <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/70 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-gray-500">Doanh nghiệp:</span>
                <span className="font-semibold text-gray-900 dark:text-white">{actionModal.payment.company_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Gói đăng ký:</span>
                <span className="font-semibold text-gray-900 dark:text-white">
                  {actionModal.payment.plan_name} ({actionModal.payment.duration_months} tháng)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Số tiền:</span>
                <span className="font-bold text-amber-600 dark:text-amber-400">
                  {formatVnd(actionModal.payment.amount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Nội dung CK:</span>
                <span className="font-mono font-semibold text-primary-600">{actionModal.payment.transfer_note}</span>
              </div>
            </div>

            {actionModal.type === 'approve' && (
              <div>
                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                  Mã giao dịch ngân hàng (nếu có)
                </label>
                <input
                  type="text"
                  value={transactionRef}
                  onChange={(e) => setTransactionRef(e.target.value)}
                  placeholder="Nhập mã giao dịch đối soát..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Ghi chú của Quản trị viên
              </label>
              <textarea
                rows={2}
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActionModal(null)}
                className="px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800 rounded-xl"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSubmitAction()}
                className={`px-4 py-2 text-xs font-bold text-white rounded-xl ${
                  actionModal.type === 'approve'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                {submitting
                  ? 'Đang xử lý...'
                  : actionModal.type === 'approve'
                  ? 'Xác nhận đã nhận tiền & Kích hoạt VIP'
                  : 'Xác nhận từ chối'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default AdminPaymentsPage;
