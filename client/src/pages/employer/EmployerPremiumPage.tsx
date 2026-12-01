import React, { useState } from 'react';
import {
  Crown,
  Sparkles,
  Check,
  Zap,
  TrendingUp,
  ShieldCheck,
  Award,
  Download,
  Headphones,
  CheckCircle2,
  Calendar,
  AlertCircle
} from 'lucide-react';
import useAuthStore from '@/store/authStore';
import { companyService } from '@/services/companyService';
import PremiumBadge from '@/components/common/PremiumBadge';
import Modal from '@/components/common/Modal';
import toast from 'react-hot-toast';

export const EmployerPremiumPage: React.FC = () => {
  const { company, updateCompany } = useAuthStore();
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [selectedPlanModal, setSelectedPlanModal] = useState<{
    id: string;
    name: string;
    price: string;
    durationMonths: number;
  } | null>(null);

  const isCurrentVip = Boolean(company?.is_premium);
  const currentPlan = company?.premium_plan || 'free';

  const plans = [
    {
      id: 'free',
      name: 'Gói Cơ Bản',
      tagline: 'Dành cho doanh nghiệp mới bắt đầu',
      price: '0đ',
      period: '/ mãi mãi',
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
      id: 'pro',
      name: 'Gói Chuyên Nghiệp (Pro)',
      tagline: 'Tăng tốc độ tuyển dụng cho công ty SME',
      price: '499.000đ',
      period: '/ tháng',
      badge: 'PRO',
      badgeColor: 'bg-blue-600',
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
      buttonText: isCurrentVip && currentPlan === 'pro' ? 'Đang sử dụng (Gia hạn)' : 'Nâng cấp Gói Pro',
    },
    {
      id: 'vip',
      name: 'Doanh Nghiệp VIP (VIP Enterprise)',
      tagline: 'Giải pháp tuyển dụng tối thượng cho tập đoàn hàng đầu',
      price: '1.299.000đ',
      period: '/ 3 tháng',
      popular: true,
      badge: 'KHUYÊN DÙNG',
      badgeColor: 'bg-gradient-to-r from-amber-500 to-yellow-400 text-gray-950 font-black',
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
      buttonText: isCurrentVip && currentPlan === 'vip' ? 'Gia hạn gói VIP (3 tháng)' : 'Kích hoạt VIP ngay',
    },
  ];

  const handleOpenUpgrade = (plan: any) => {
    if (plan.id === 'free') return;
    setSelectedPlanModal({
      id: plan.id,
      name: plan.name,
      price: plan.price,
      durationMonths: plan.durationMonths || 1,
    });
  };

  const handleConfirmUpgrade = async () => {
    if (!selectedPlanModal) return;
    try {
      setLoadingPlan(selectedPlanModal.id);
      const res = await companyService.upgradePremium({
        plan: selectedPlanModal.id,
        duration_months: selectedPlanModal.durationMonths,
      });

      if (res.company) {
        updateCompany(res.company);
      }
      toast.success(`🎉 Chúc mừng bạn đã nâng cấp thành công ${selectedPlanModal.name}!`);
      setSelectedPlanModal(null);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Không thể nâng cấp gói lúc này.');
    } finally {
      setLoadingPlan(null);
    }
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
            Tự động duyệt bài đăng ngay lập tức, ưu tiên hiển thị Top 1 trên bảng tìm kiếm và tiếp cận hàng ngàn hồ sơ ứng viên tài năng chất lượng cao.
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
              className="px-4 py-2 bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-600 hover:to-yellow-500 text-gray-950 font-bold text-xs rounded-xl shadow-md transition-all"
            >
              Nâng cấp VIP ngay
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
            Mở khóa toàn bộ tính năng và gia tăng hiệu suất tuyển chọn ứng viên gấp 5 lần.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {plans.map((p) => {
            const isHighlight = p.popular;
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
                    {isHighlight && <Crown className="w-4 h-4 fill-current" />}
                    <span>{p.buttonText}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Feature comparison highlights */}
      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-8 shadow-sm">
        <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-6 text-center">
          Tại sao hơn 2,000+ doanh nghiệp lựa chọn Gói VIP?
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

      {/* Confirmation Modal */}
      {selectedPlanModal && (
        <Modal
          isOpen={!!selectedPlanModal}
          onClose={() => setSelectedPlanModal(null)}
          title={`Xác nhận kích hoạt ${selectedPlanModal.name}`}
        >
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 flex items-start gap-3">
              <Crown className="w-5 h-5 fill-current text-amber-500 flex-shrink-0 mt-0.5" />
              <div className="text-xs">
                <p className="font-bold">Kích hoạt đặc quyền VIP lập tức:</p>
                <p className="mt-1">
                  Doanh nghiệp của bạn sẽ được kích hoạt huy hiệu VIP, tự động xuất bản tin đăng tức thì và ưu tiên vị trí hàng đầu.
                </p>
              </div>
            </div>

            <div className="bg-gray-50 dark:bg-gray-800/60 p-4 rounded-xl space-y-2 text-xs">
              <div className="flex justify-between text-gray-600 dark:text-gray-300">
                <span>Gói dịch vụ:</span>
                <span className="font-semibold text-gray-900 dark:text-white">{selectedPlanModal.name}</span>
              </div>
              <div className="flex justify-between text-gray-600 dark:text-gray-300">
                <span>Thời hạn kích hoạt:</span>
                <span className="font-semibold text-gray-900 dark:text-white">{selectedPlanModal.durationMonths} tháng</span>
              </div>
              <div className="flex justify-between text-gray-600 dark:text-gray-300 pt-2 border-t border-gray-200 dark:border-gray-700">
                <span>Chi phí:</span>
                <span className="font-bold text-base text-amber-600 dark:text-amber-400">{selectedPlanModal.price}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSelectedPlanModal(null)}
                className="px-4 py-2 text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-xl transition-colors"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleConfirmUpgrade}
                disabled={loadingPlan === selectedPlanModal.id}
                className="px-5 py-2.5 text-xs font-bold text-gray-950 bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-600 hover:to-yellow-500 rounded-xl shadow-md transition-all flex items-center gap-1.5"
              >
                {loadingPlan === selectedPlanModal.id ? (
                  <span>Đang xử lý...</span>
                ) : (
                  <>
                    <Crown className="w-4 h-4 fill-current" />
                    <span>Xác nhận Kích hoạt ngay</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default EmployerPremiumPage;
