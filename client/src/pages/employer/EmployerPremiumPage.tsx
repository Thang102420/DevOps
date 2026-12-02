import React, { useEffect, useState, useCallback } from 'react';
import {
  Crown,
  Check,
  Zap,
  TrendingUp,
  Download,
  CheckCircle2,
  Calendar,
  QrCode,
  Copy,
  Clock,
  RefreshCw,
  CreditCard,
  Smartphone,
  Building,
  Receipt,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import useAuthStore from '@/store/authStore';
import { companyService } from '@/services/companyService';
import { paymentService } from '@/services/paymentService';
import { PaymentMethod, PaymentStatus, PremiumPayment } from '@/types';
import PremiumBadge from '@/components/common/PremiumBadge';
import Modal from '@/components/common/Modal';
import toast from 'react-hot-toast';

const PAYMENT_METHODS: Array<{
  id: PaymentMethod;
  name: string;
  subtitle: string;
  badge: string;
  icon: React.FC<{ className?: string }>;
}> = [
  {
    id: 'vietqr',
    name: 'VietQR PGBank (Chuyển khoản 24/7)',
    subtitle: 'Quét bằng mọi app ngân hàng về TK PGBank (tự điền số tiền & nội dung)',
    badge: 'Phổ biến',
    icon: Building,
  },
  {
    id: 'momo_qr',
    name: 'Ví điện tử MoMo (VietQR)',
    subtitle: 'Quét mã bằng app MoMo hoặc app ngân hàng qua Napas 247',
    badge: 'Nhanh',
    icon: Smartphone,
  },
  {
    id: 'vnpay_qr',
    name: 'VNPAY-QR / Ngân hàng',
    subtitle: 'Quét mã QR liên ngân hàng Napas 247',
    badge: 'Tiện lợi',
    icon: CreditCard,
  },
];

function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN').format(amount) + 'đ';
}

function getStatusBadge(status: PaymentStatus) {
  switch (status) {
    case 'paid':
      return {
        label: 'Đã thanh toán',
        cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400',
      };
    case 'waiting_verification':
      return {
        label: 'Chờ Admin xác nhận',
        cls: 'bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400',
      };
    case 'pending':
      return {
        label: 'Chờ quét QR thanh toán',
        cls: 'bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400',
      };
    case 'rejected':
      return {
        label: 'Bị từ chối',
        cls: 'bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400',
      };
    case 'cancelled':
      return {
        label: 'Đã hủy',
        cls: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
      };
    case 'expired':
      return {
        label: 'Hết hạn',
        cls: 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400',
      };
  }
}

function getMethodLabel(method: PaymentMethod): string {
  if (method === 'momo_qr') return 'MoMo QR';
  if (method === 'vnpay_qr') return 'VNPAY-QR';
  return 'VietQR';
}

export const EmployerPremiumPage: React.FC = () => {
  const { company, updateCompany } = useAuthStore();
  const [selectedPlan, setSelectedPlan] = useState<{
    id: 'pro' | 'vip';
    name: string;
    price: string;
    amount: number;
    durationMonths: number;
  } | null>(null);
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('vietqr');
  const [activeOrder, setActiveOrder] = useState<PremiumPayment | null>(null);
  const [creatingQR, setCreatingQR] = useState(false);
  const [confirmingTransfer, setConfirmingTransfer] = useState(false);
  const [cancellingOrder, setCancellingOrder] = useState(false);
  const [transactionRef, setTransactionRef] = useState('');
  const [payments, setPayments] = useState<PremiumPayment[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [countdownText, setCountdownText] = useState('');

  const isCurrentVip = Boolean(company?.is_premium);
  const currentPlan = company?.premium_plan || 'free';

  const loadData = useCallback(async () => {
    try {
      setLoadingHistory(true);
      const [statusRes, payRes] = await Promise.all([
        companyService.getPremiumStatus(),
        paymentService.getMyPayments(),
      ]);
      if (statusRes.company) {
        updateCompany(statusRes.company);
      }
      setPayments(payRes.data || []);
    } catch (err) {
      console.error('Failed to load premium payment data:', err);
    } finally {
      setLoadingHistory(false);
    }
  }, [updateCompany]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Countdown timer for active QR order
  useEffect(() => {
    if (!activeOrder || activeOrder.status !== 'pending') {
      setCountdownText('');
      return;
    }

    const updateTimer = () => {
      const rawExp = String(activeOrder.expires_at);
      const expDate = new Date(rawExp.includes('Z') || rawExp.includes('+') ? rawExp : rawExp.replace(' ', 'T') + 'Z');
      const diffMs = expDate.getTime() - Date.now();
      if (diffMs <= 0) {
        setCountdownText('Đã hết hạn');
        return;
      }
      const totalSec = Math.floor(diffMs / 1000);
      const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
      const secs = String(totalSec % 60).padStart(2, '0');
      setCountdownText(`${mins}:${secs}`);
    };

    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [activeOrder]);

  const plans = [
    {
      id: 'free' as const,
      name: 'Gói Cơ Bản',
      tagline: 'Dành cho doanh nghiệp mới bắt đầu',
      price: '0đ',
      amount: 0,
      period: '/ mãi mãi',
      durationMonths: 0,
      features: [
        'Đăng tối đa 3 tin tuyển dụng cùng lúc',
        'Kiểm duyệt tin thủ công (24 - 48 giờ)',
        'Xem tối đa 10 CV ứng viên mỗi tháng',
        'Hỗ trợ qua email thông thường',
      ],
      notIncluded: [
        'Tự động duyệt tin tức thì',
        'Huy hiệu VIP Vương Miện Vàng',
        'Ưu tiên hiển thị Top 1 trang chủ',
        'Tải CV ứng viên không giới hạn',
      ],
      current: !isCurrentVip,
      buttonText: !isCurrentVip ? 'Đang sử dụng' : 'Gói miễn phí mặc định',
      disabled: true,
    },
    {
      id: 'pro' as const,
      name: 'Gói Chuyên Nghiệp (Pro)',
      tagline: 'Tăng tốc độ tuyển dụng cho công ty SME',
      price: '499.000đ',
      amount: 499000,
      period: '/ tháng',
      badge: 'PRO',
      durationMonths: 1,
      features: [
        'Đăng tối đa 15 tin tuyển dụng cùng lúc',
        'Ưu tiên duyệt tin trong vòng 2 giờ',
        'Huy hiệu PRO RECRUITER chuyên nghiệp',
        'Xem và tải 50 CV ứng viên mỗi tháng',
        'Hiển thị nổi bật trên thanh tìm kiếm',
        'Hỗ trợ kỹ thuật ưu tiên qua chat',
      ],
      notIncluded: [
        'Tự động duyệt bài tức thì 100%',
        'Huy hiệu VIP Doanh nghiệp Cao cấp',
      ],
      current: isCurrentVip && currentPlan === 'pro',
      buttonText: isCurrentVip && currentPlan === 'pro' ? 'Gia hạn Gói Pro (QR)' : 'Thanh toán nâng cấp Pro',
    },
    {
      id: 'vip' as const,
      name: 'Doanh Nghiệp VIP (VIP Enterprise)',
      tagline: 'Giải pháp tuyển dụng tối thượng cho tập đoàn hàng đầu',
      price: '1.299.000đ',
      amount: 1299000,
      period: '/ 3 tháng',
      popular: true,
      badge: 'KHUYÊN DÙNG',
      durationMonths: 3,
      features: [
        'Đăng tin tuyển dụng KHÔNG GIỚI HẠN',
        'TỰ ĐỘNG DUYỆT BÀI NGAY LẬP TỨC (Không cần chờ đợi)',
        'Huy hiệu VƯƠNG MIỆN VÀNG VIP RECRUITER độc quyền',
        'Ghim TOP 1 nổi bật trên danh sách việc làm & trang chủ',
        'Tải CV & Xem số điện thoại ứng viên KHÔNG GIỚI HẠN',
        'Khung viền mạ vàng sang trọng trên toàn bộ tin đăng',
        'Chuyên viên tư vấn nhân sự chuyên nghiệp hỗ trợ riêng 24/7',
      ],
      notIncluded: [],
      current: isCurrentVip && currentPlan === 'vip',
      buttonText: isCurrentVip && currentPlan === 'vip' ? 'Gia hạn VIP 3 tháng (QR)' : 'Thanh toán kích hoạt VIP',
    },
  ];

  const handleOpenUpgrade = (plan: typeof plans[number]) => {
    if (plan.id === 'free') return;
    setSelectedPlan({
      id: plan.id,
      name: plan.name,
      price: plan.price,
      amount: plan.amount,
      durationMonths: plan.durationMonths,
    });
    setActiveOrder(null);
    setTransactionRef('');
  };

  const handleGenerateQR = async () => {
    if (!selectedPlan) return;
    try {
      setCreatingQR(true);
      const res = await paymentService.createPremiumPayment({
        plan: selectedPlan.id,
        payment_method: selectedMethod,
      });
      setActiveOrder(res.payment);
      toast.success(`Đã tạo mã QR cho đơn ${res.payment.order_code}`);
      void loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể tạo mã QR thanh toán.');
    } finally {
      setCreatingQR(false);
    }
  };

  const handleResumeOrder = async (orderCode: string) => {
    try {
      setCreatingQR(true);
      const res = await paymentService.getPaymentOrder(orderCode);
      setActiveOrder(res.payment);
      setSelectedMethod(res.payment.payment_method);
      setTransactionRef(res.payment.transaction_ref || '');
      setSelectedPlan({
        id: res.payment.plan_id,
        name: res.payment.plan_name,
        price: formatVnd(res.payment.amount),
        amount: res.payment.amount,
        durationMonths: res.payment.duration_months,
      });
    } catch (err: any) {
      toast.error(err?.message || 'Không thể tải thông tin mã QR.');
    } finally {
      setCreatingQR(false);
    }
  };

  const handleConfirmTransfer = async () => {
    if (!activeOrder) return;
    try {
      setConfirmingTransfer(true);
      const res = await paymentService.confirmTransfer(activeOrder.order_code, transactionRef);
      setActiveOrder((prev) => (prev ? { ...res.payment, qr_data_url: prev.qr_data_url } : res.payment));
      if (res.company) {
        updateCompany(res.company);
      }
      toast.success(res.message);
      void loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể xác nhận chuyển khoản.');
    } finally {
      setConfirmingTransfer(false);
    }
  };

  const handleCancelOrder = async () => {
    if (!activeOrder) return;
    try {
      setCancellingOrder(true);
      await paymentService.cancelPayment(activeOrder.order_code);
      toast.success(`Đã hủy đơn ${activeOrder.order_code}`);
      setSelectedPlan(null);
      setActiveOrder(null);
      void loadData();
    } catch (err: any) {
      toast.error(err?.message || 'Không thể hủy đơn thanh toán.');
    } finally {
      setCancellingOrder(false);
    }
  };

  const copyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`Đã sao chép ${label}`);
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-gray-900 via-indigo-950 to-purple-950 text-white p-8 sm:p-12 border border-gray-800 shadow-xl">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-80 h-80 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-400/20 text-amber-300 text-xs font-bold uppercase tracking-wider mb-4 border border-amber-400/30">
            <Crown className="w-3.5 h-3.5 fill-current text-amber-400" />
            <span>Đặc quyền Nhà Tuyển Dụng VIP</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Nâng tầm thương hiệu tuyển dụng với{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-200">
              Gói Premium VIP
            </span>
          </h1>
          <p className="mt-4 text-base sm:text-lg text-gray-300">
            Thanh toán nhanh chóng bằng mã QR VietQR / MoMo / VNPAY-QR để tự động duyệt bài, ghim Top 1 tìm kiếm và tiếp cận không giới hạn hồ sơ ứng viên.
          </p>
        </div>
      </div>

      {/* Current Subscription Status */}
      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
              isCurrentVip
                ? 'bg-gradient-to-tr from-amber-500 to-yellow-400 text-gray-950 shadow-md shadow-amber-500/20'
                : 'bg-gray-100 dark:bg-gray-800 text-gray-500'
            }`}>
              <Crown className="w-6 h-6 fill-current" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-gray-900 dark:text-white text-lg">
                  {company?.company_name || 'Công ty của bạn'}
                </h3>
                {isCurrentVip ? (
                  <PremiumBadge plan={currentPlan} size="sm" />
                ) : (
                  <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-semibold">
                    Gói Miễn phí
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-2">
                <span>Trạng thái:</span>
                <span className={`font-semibold ${isCurrentVip ? 'text-amber-600 dark:text-amber-400' : 'text-gray-600 dark:text-gray-300'}`}>
                  {isCurrentVip ? 'Tài khoản VIP Đang hoạt động' : 'Tài khoản Cơ bản'}
                </span>
                {company?.premium_until && (
                  <>
                    <span>•</span>
                    <span className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
                      <Calendar className="w-3.5 h-3.5" />
                      Hạn dùng: {new Date(company.premium_until).toLocaleDateString('vi-VN')}
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          {isCurrentVip ? (
            <div className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-semibold text-xs border border-emerald-200 dark:border-emerald-800">
              <CheckCircle2 className="w-4 h-4" />
              <span>Đang hưởng 100% đặc quyền VIP</span>
            </div>
          ) : (
            <button
              onClick={() => handleOpenUpgrade(plans[2])}
              className="px-4 py-2 bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-600 hover:to-yellow-500 text-gray-950 font-bold text-xs rounded-xl shadow-md transition-all inline-flex items-center gap-1.5"
            >
              <QrCode className="w-4 h-4" />
              <span>Thanh toán nâng cấp VIP</span>
            </button>
          )}
        </div>
      </div>

      {/* Pricing Cards */}
      <div>
        <div className="text-center max-w-2xl mx-auto mb-8">
          <h2 className="text-2xl font-extrabold text-gray-900 dark:text-white">
            Chọn gói tuyển dụng phù hợp với doanh nghiệp
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
            Hỗ trợ thanh toán quét mã QR nhanh chóng qua VietQR, Ví MoMo và VNPAY-QR.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {plans.map((p) => {
            const isHighlight = Boolean(p.popular);
            return (
              <div
                key={p.id}
                className={`relative rounded-3xl p-6 sm:p-8 flex flex-col justify-between transition-all duration-300 ${
                  isHighlight
                    ? 'bg-white dark:bg-gray-900 border-2 border-amber-400 dark:border-amber-500 shadow-xl shadow-amber-500/10 ring-2 ring-amber-400/20'
                    : 'bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 shadow-sm hover:border-gray-200 dark:hover:border-gray-700'
                }`}
              >
                {p.popular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                    <span className="px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-gradient-to-r from-amber-500 to-yellow-400 text-gray-950 shadow-md">
                      {p.badge}
                    </span>
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-lg text-gray-900 dark:text-white">{p.name}</h3>
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 min-h-[32px]">{p.tagline}</p>

                  <div className="mt-5 pb-5 border-b border-gray-100 dark:border-gray-800 flex items-baseline gap-1">
                    <span className="text-3xl sm:text-4xl font-extrabold text-gray-900 dark:text-white tracking-tight">
                      {p.price}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">{p.period}</span>
                  </div>

                  {/* Features List */}
                  <div className="mt-6 space-y-3 text-xs sm:text-sm">
                    <p className="font-semibold text-gray-800 dark:text-gray-200 uppercase text-[11px] tracking-wider">
                      Quyền lợi bao gồm:
                    </p>
                    {p.features.map((feat, idx) => (
                      <div key={idx} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                        <span className="text-gray-700 dark:text-gray-300 font-medium">{feat}</span>
                      </div>
                    ))}

                    {p.notIncluded.length > 0 && (
                      <div className="pt-2 space-y-2 opacity-50">
                        {p.notIncluded.map((feat, idx) => (
                          <div key={idx} className="flex items-start gap-2.5">
                            <span className="w-4 h-4 text-gray-400 flex items-center justify-center flex-shrink-0 mt-0.5">✕</span>
                            <span className="text-gray-500 line-through">{feat}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Action button */}
                <div className="mt-8 pt-6 border-t border-gray-100 dark:border-gray-800">
                  <button
                    onClick={() => handleOpenUpgrade(p)}
                    disabled={p.disabled}
                    className={`w-full py-3 px-4 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all duration-200 ${
                      p.disabled
                        ? 'bg-gray-100 dark:bg-gray-800 text-gray-400 cursor-not-allowed'
                        : isHighlight
                        ? 'bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 hover:from-amber-600 hover:to-yellow-500 text-gray-950 shadow-lg shadow-amber-500/25'
                        : 'bg-primary-600 hover:bg-primary-700 text-white shadow-md'
                    }`}
                  >
                    {!p.disabled && <QrCode className="w-4 h-4" />}
                    <span>{p.buttonText}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Payment History Table */}
      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 flex items-center justify-center">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                Lịch sử thanh toán & Hóa đơn Premium
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Theo dõi trạng thái các giao dịch quét mã QR và thời gian kích hoạt gói.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loadingHistory}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingHistory ? 'animate-spin' : ''}`} />
            <span>Làm mới trạng thái</span>
          </button>
        </div>

        {loadingHistory ? (
          <div className="text-center py-8 text-xs text-gray-500">Đang tải lịch sử giao dịch...</div>
        ) : payments.length === 0 ? (
          <div className="text-center py-8 text-xs text-gray-500 dark:text-gray-400 bg-gray-50 dark:bg-gray-800/40 rounded-2xl">
            Chưa có giao dịch thanh toán Premium nào. Chọn một gói ở trên để tạo mã QR thanh toán.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800 text-[11px] uppercase tracking-wider text-gray-500">
                  <th className="py-3 pr-4">Mã đơn</th>
                  <th className="py-3 pr-4">Gói dịch vụ</th>
                  <th className="py-3 pr-4">Phương thức</th>
                  <th className="py-3 pr-4">Số tiền</th>
                  <th className="py-3 pr-4">Trạng thái</th>
                  <th className="py-3 pr-4">Ngày tạo</th>
                  <th className="py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {payments.map((pay) => {
                  const st = getStatusBadge(pay.status);
                  return (
                    <tr key={pay.id} className="hover:bg-gray-50/70 dark:hover:bg-gray-800/40">
                      <td className="py-3.5 pr-4 font-bold text-gray-900 dark:text-white">{pay.order_code}</td>
                      <td className="py-3.5 pr-4">
                        <div className="font-medium text-gray-800 dark:text-gray-200">{pay.plan_name}</div>
                        <div className="text-[11px] text-gray-500">{pay.duration_months} tháng</div>
                      </td>
                      <td className="py-3.5 pr-4 text-gray-600 dark:text-gray-300">{getMethodLabel(pay.payment_method)}</td>
                      <td className="py-3.5 pr-4 font-bold text-amber-600 dark:text-amber-400">{formatVnd(pay.amount)}</td>
                      <td className="py-3.5 pr-4">
                        <span className={`inline-flex px-2.5 py-1 rounded-full text-[11px] font-semibold ${st.cls}`}>
                          {st.label}
                        </span>
                        {pay.admin_note && (
                          <div className="text-[11px] text-gray-500 mt-1 max-w-[200px] truncate" title={pay.admin_note}>
                            {pay.admin_note}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-gray-500">
                        {new Date(pay.created_at).toLocaleString('vi-VN')}
                      </td>
                      <td className="py-3.5 text-right">
                        {pay.status === 'pending' || pay.status === 'waiting_verification' ? (
                          <button
                            type="button"
                            onClick={() => void handleResumeOrder(pay.order_code)}
                            className="px-3 py-1.5 bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 hover:bg-primary-100 rounded-lg text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            <span>{pay.status === 'pending' ? 'Mở mã QR' : 'Xem đơn'}</span>
                          </button>
                        ) : (
                          <span className="text-xs text-gray-400">
                            {pay.transaction_ref || '—'}
                          </span>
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

      {/* Feature comparison highlights */}
      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-8 shadow-sm">
        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6 text-center">
          Tại sao hàng trăm doanh nghiệp tin tưởng lựa chọn Gói VIP?
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-5 rounded-2xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/30">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-3">
              <Zap className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-gray-900 dark:text-white text-base">Tự động duyệt tin tức thì</h4>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
              Bỏ qua bước chờ duyệt thủ công. Mọi tin đăng tuyển dụng được hệ thống xuất bản trực tiếp ngay sau khi tạo.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-primary-50/50 dark:bg-primary-950/20 border border-primary-100 dark:border-primary-900/30">
            <div className="w-10 h-10 rounded-xl bg-primary-500/10 text-primary-600 dark:text-primary-400 flex items-center justify-center mb-3">
              <TrendingUp className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-gray-900 dark:text-white text-base">Ghim Top 1 & Tăng lượt xem 300%</h4>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
              Tin tuyển dụng của công ty VIP luôn xuất hiện đầu tiên trên trang chủ và danh sách tìm kiếm việc làm.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-100 dark:border-purple-900/30">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center mb-3">
              <Download className="w-5 h-5" />
            </div>
            <h4 className="font-bold text-gray-900 dark:text-white text-base">Không giới hạn ứng viên</h4>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
              Tải hồ sơ đính kèm và xem thông tin liên hệ của tất cả ứng viên mà không gặp bất kỳ giới hạn số lượng nào.
            </p>
          </div>
        </div>
      </div>

      {/* QR Payment Modal */}
      {selectedPlan && (
        <Modal
          isOpen={!!selectedPlan}
          onClose={() => {
            setSelectedPlan(null);
            setActiveOrder(null);
          }}
          title={activeOrder ? `Thanh toán QR — Đơn ${activeOrder.order_code}` : `Thanh toán ${selectedPlan.name}`}
        >
          {!activeOrder ? (
            <div className="space-y-4">
              <div className="bg-gray-50 dark:bg-gray-800/60 p-4 rounded-xl space-y-2 text-xs">
                <div className="flex justify-between text-gray-600 dark:text-gray-300">
                  <span>Gói dịch vụ:</span>
                  <span className="font-semibold text-gray-900 dark:text-white">{selectedPlan.name}</span>
                </div>
                <div className="flex justify-between text-gray-600 dark:text-gray-300">
                  <span>Thời hạn kích hoạt:</span>
                  <span className="font-semibold text-gray-900 dark:text-white">{selectedPlan.durationMonths} tháng</span>
                </div>
                <div className="flex justify-between text-gray-600 dark:text-gray-300 pt-2 border-t border-gray-200 dark:border-gray-700">
                  <span>Tổng thanh toán:</span>
                  <span className="font-bold text-base text-amber-600 dark:text-amber-400">{selectedPlan.price}</span>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Chọn phương thức quét mã QR
                </p>
                {PAYMENT_METHODS.map((m) => {
                  const Icon = m.icon;
                  const active = selectedMethod === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMethod(m.id)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start gap-3 ${
                        active
                          ? 'border-primary-500 bg-primary-50/70 dark:bg-primary-950/30 ring-2 ring-primary-500/20'
                          : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'
                      }`}
                    >
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        active ? 'bg-primary-600 text-white' : 'bg-gray-100 dark:bg-gray-800 text-gray-500'
                      }`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-gray-900 dark:text-white">{m.name}</span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 font-semibold">
                            {m.badge}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">{m.subtitle}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedPlan(null)}
                  className="px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  onClick={() => void handleGenerateQR()}
                  disabled={creatingQR}
                  className="px-5 py-2.5 text-xs font-bold text-gray-950 bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-600 hover:to-yellow-500 rounded-xl shadow-md transition-all flex items-center gap-1.5"
                >
                  <QrCode className="w-4 h-4" />
                  <span>{creatingQR ? 'Đang tạo mã QR...' : 'Tạo mã QR thanh toán'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {activeOrder.status === 'paid' && (
                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <p className="font-bold">Thanh toán đã được xác nhận!</p>
                    <p className="mt-0.5">Gói {activeOrder.plan_name} đã được kích hoạt cho doanh nghiệp của bạn.</p>
                  </div>
                </div>
              )}

              {activeOrder.status === 'waiting_verification' && (
                <div className="p-3.5 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-300 flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <p className="font-bold">Đã gửi thông báo chuyển khoản (Chờ Admin duyệt)</p>
                    <p className="mt-0.5">
                      Hệ thống đã ghi nhận đơn <strong>{activeOrder.order_code}</strong>. Quản trị viên sẽ đối soát giao dịch và kích hoạt quyền lợi VIP cho doanh nghiệp của bạn.
                    </p>
                  </div>
                </div>
              )}

              {/* QR Display Box */}
              {activeOrder.qr_data_url && (activeOrder.status === 'pending' || activeOrder.status === 'waiting_verification') && (
                <div className="flex flex-col items-center bg-gradient-to-b from-gray-50 to-white dark:from-gray-800/70 dark:to-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl p-3">
                  <div className="flex items-center justify-between w-full mb-1.5 text-xs">
                    <span className="font-bold text-primary-600 dark:text-primary-400">
                      {getMethodLabel(activeOrder.payment_method)}
                    </span>
                    {countdownText && (
                      <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Hiệu lực: {countdownText}</span>
                      </span>
                    )}
                  </div>

                  <div className="bg-white p-2 rounded-xl shadow-sm border border-gray-200">
                    <img
                      src={activeOrder.qr_data_url}
                      alt={`QR thanh toán ${activeOrder.order_code}`}
                      className="w-44 h-44 object-contain"
                    />
                  </div>

                  <div className="mt-2 flex items-center gap-3">
                    <a
                      href={activeOrder.qr_data_url}
                      download={`QR-${activeOrder.order_code}.png`}
                      className="text-[11px] font-semibold text-primary-600 hover:underline inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Tải ảnh QR</span>
                    </a>
                    <span className="text-gray-300">•</span>
                    <span className="text-[11px] text-gray-500">Mở App Ngân hàng / Ví và chọn Quét QR</span>
                  </div>
                </div>
              )}

              {/* Bank Transfer Details */}
              <div className="bg-gray-50 dark:bg-gray-800/60 p-3.5 rounded-xl space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-gray-500 dark:text-gray-400">Ngân hàng / Ví:</span>
                  <span className="font-semibold text-gray-900 dark:text-white text-right">{activeOrder.bank_code}</span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-gray-500 dark:text-gray-400">Số tài khoản:</span>
                  <button
                    type="button"
                    onClick={() => copyText(activeOrder.account_number, 'số tài khoản')}
                    className="font-bold text-gray-900 dark:text-white inline-flex items-center gap-1.5 hover:text-primary-600"
                  >
                    <span>{activeOrder.account_number}</span>
                    <Copy className="w-3.5 h-3.5 text-primary-500" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-gray-500 dark:text-gray-400">Chủ tài khoản:</span>
                  <span className="font-semibold text-gray-900 dark:text-white text-right">{activeOrder.account_name}</span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-gray-500 dark:text-gray-400">Số tiền cần chuyển:</span>
                  <button
                    type="button"
                    onClick={() => copyText(String(activeOrder.amount), 'số tiền')}
                    className="font-extrabold text-sm text-amber-600 dark:text-amber-400 inline-flex items-center gap-1.5"
                  >
                    <span>{formatVnd(activeOrder.amount)}</span>
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-200 dark:border-gray-700">
                  <span className="text-gray-500 dark:text-gray-400">Nội dung chuyển khoản:</span>
                  <button
                    type="button"
                    onClick={() => copyText(activeOrder.transfer_note, 'nội dung chuyển khoản')}
                    className="font-bold text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/50 px-2.5 py-1 rounded-lg inline-flex items-center gap-1.5"
                  >
                    <span>{activeOrder.transfer_note}</span>
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {activeOrder.status === 'pending' && (
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    Mã giao dịch ngân hàng / ví (tùy chọn)
                  </label>
                  <input
                    type="text"
                    value={transactionRef}
                    onChange={(e) => setTransactionRef(e.target.value)}
                    placeholder="VD: FT26336123456 hoặc mã tham chiếu chuyển khoản"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                {activeOrder.status === 'pending' ? (
                  <button
                    type="button"
                    onClick={() => void handleCancelOrder()}
                    disabled={cancellingOrder}
                    className="px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl transition-colors inline-flex items-center gap-1"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>{cancellingOrder ? 'Đang hủy...' : 'Hủy giao dịch'}</span>
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPlan(null);
                      setActiveOrder(null);
                    }}
                    className="px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors"
                  >
                    Đóng
                  </button>

                  {activeOrder.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => void handleConfirmTransfer()}
                      disabled={confirmingTransfer}
                      className="px-5 py-2.5 text-xs font-bold text-gray-950 bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-600 hover:to-yellow-500 rounded-xl shadow-md transition-all flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{confirmingTransfer ? 'Đang xác nhận...' : 'Tôi đã chuyển khoản'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
};

export default EmployerPremiumPage;
