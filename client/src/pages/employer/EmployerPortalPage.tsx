import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  FilePlus2,
  ClipboardList,
  UserCheck,
  Building2,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Eye,
  Edit,
  Users,
  FileText,
  Download,
  Clock,
  ShieldAlert,
  Briefcase,
  DollarSign,
  MapPin,
} from 'lucide-react';
import useAuthStore from '@/store/authStore';
import Spinner from '@/components/common/Spinner';
import toast from 'react-hot-toast';

export type EmployerFeatureType = 'post-job' | 'manage-jobs' | 'candidates';

interface EmployerPortalPageProps {
  feature: EmployerFeatureType;
}

const FEATURE_META: Record<
  EmployerFeatureType,
  {
    badge: string;
    title: string;
    subtitle: string;
    highlights: { title: string; desc: string }[];
    steps: { step: string; title: string; desc: string }[];
  }
> = {
  'post-job': {
    badge: 'Đăng tin tuyển dụng',
    title: 'Đăng tin tuyển dụng nhanh chóng, tiếp cận đúng ứng viên tiềm năng',
    subtitle:
      'Tạo tin tuyển dụng chuyên nghiệp theo từng ngành nghề, cấp bậc và khoảng lương minh bạch để thu hút hàng nghìn hồ sơ chất lượng.',
    highlights: [
      {
        title: 'Biểu mẫu chuẩn hóa & trực quan',
        desc: 'Hỗ trợ đầy đủ thông tin: ngành nghề, địa điểm, hình thức làm việc, cấp bậc, mức lương và hạn nộp hồ sơ.',
      },
      {
        title: 'Phân loại chính xác theo lĩnh vực',
        desc: 'Tin đăng hiển thị ngay trong kết quả tìm kiếm và bộ lọc đa chiều của ứng viên sau khi kiểm duyệt.',
      },
      {
        title: 'Tích hợp nhận CV trực tuyến',
        desc: 'Ứng viên có thể ứng tuyển trực tiếp kèm CV PDF/DOCX và thư giới thiệu chỉ với 1 cú nhấp chuột.',
      },
    ],
    steps: [
      {
        step: '01',
        title: 'Đăng nhập / Đăng ký doanh nghiệp',
        desc: 'Khởi tạo hồ sơ công ty với tài khoản Nhà tuyển dụng hoàn toàn miễn phí.',
      },
      {
        step: '02',
        title: 'Soạn nội dung tin tuyển dụng',
        desc: 'Nhập tiêu đề, mô tả trách nhiệm, yêu cầu kỹ năng, mức lương và hạn nộp.',
      },
      {
        step: '03',
        title: 'Xuất bản & Tiếp nhận hồ sơ',
        desc: 'Sau khi Admin phê duyệt, tin sẽ xuất hiện công khai để ứng viên nộp CV.',
      },
    ],
  },
  'manage-jobs': {
    badge: 'Quản lý tin đăng',
    title: 'Theo dõi và quản lý toàn bộ tin tuyển dụng tại một nơi duy nhất',
    subtitle:
      'Kiểm soát trạng thái từng vị trí đang tuyển, cập nhật nội dung tức thì, ẩn/hiện tin linh hoạt theo tiến độ tuyển dụng thực tế.',
    highlights: [
      {
        title: 'Theo dõi trạng thái minh bạch',
        desc: 'Phân loại rõ ràng các tin Đang tuyển (Approved), Chờ duyệt (Pending), Đã ẩn (Hidden) và Từ chối (Rejected).',
      },
      {
        title: 'Chỉnh sửa & cập nhật tức thì',
        desc: 'Dễ dàng cập nhật mức lương, mô tả yêu cầu hoặc gia hạn thời gian nhận hồ sơ bất kỳ lúc nào.',
      },
      {
        title: 'Liên kết thẳng tới danh sách ứng viên',
        desc: 'Mỗi tin đăng đi kèm nút truy cập nhanh vào toàn bộ hồ sơ ứng viên đã nộp cho vị trí đó.',
      },
    ],
    steps: [
      {
        step: '01',
        title: 'Tìm kiếm & lọc theo trạng thái',
        desc: 'Lọc nhanh theo tiêu đề hoặc trạng thái tin đăng để rà soát chiến dịch tuyển dụng.',
      },
      {
        step: '02',
        title: 'Bật / Tắt hiển thị chủ động',
        desc: 'Tạm ẩn tin khi đã đủ ứng viên hoặc mở lại bất kỳ lúc nào mà không cần đăng mới.',
      },
      {
        step: '03',
        title: 'Chỉnh sửa hoặc dọn dẹp tin cũ',
        desc: 'Cập nhật thông tin vị trí hoặc xóa các tin hết hạn nhanh chóng, an toàn.',
      },
    ],
  },
  candidates: {
    badge: 'Quản lý ứng viên',
    title: 'Sàng lọc hồ sơ ứng viên & điều phối quy trình phỏng vấn thông minh',
    subtitle:
      'Xem CV PDF/DOCX trực tiếp, đọc thư giới thiệu và cập nhật tiến trình tuyển dụng cho từng ứng viên qua 5 trạng thái chuẩn ATS.',
    highlights: [
      {
        title: 'Lọc hồ sơ theo từng vị trí tuyển',
        desc: 'Chuyển đổi linh hoạt giữa các tin tuyển dụng để xem danh sách ứng viên tương ứng.',
      },
      {
        title: 'Quy trình tuyển dụng 5 giai đoạn',
        desc: 'Cập nhật trạng thái: Đã nhận hồ sơ → Đang xem xét → Mời phỏng vấn → Trúng tuyển / Từ chối.',
      },
      {
        title: 'Xem CV & thư giới thiệu tức thì',
        desc: 'Tải về hoặc xem trực tiếp file CV, kỹ năng nổi bật và thư ứng tuyển ngay trên giao diện quản lý.',
      },
    ],
    steps: [
      {
        step: '01',
        title: 'Chọn tin tuyển dụng cần rà soát',
        desc: 'Xem tổng hợp tất cả hồ sơ ứng tuyển mới nhất theo vị trí đang mở.',
      },
      {
        step: '02',
        title: 'Đánh giá CV & thông tin ứng viên',
        desc: 'Kiểm tra kỹ năng, email, số điện thoại, thư giới thiệu và file CV đính kèm.',
      },
      {
        step: '03',
        title: 'Cập nhật kết quả vòng tuyển dụng',
        desc: 'Đồng bộ trạng thái giúp ứng viên theo dõi tiến độ minh bạch trên hệ thống.',
      },
    ],
  },
};

const EmployerPortalPage: React.FC<EmployerPortalPageProps> = ({ feature }) => {
  const location = useLocation();
  const { user, isAuthenticated, login } = useAuthStore();
  const [demoLoading, setDemoLoading] = useState(false);

  const meta = FEATURE_META[feature];

  const handleDemoLogin = async () => {
    try {
      setDemoLoading(true);
      await login('fpt@jobportal.com', '123456');
      toast.success('Đã chuyển sang tài khoản Nhà tuyển dụng Demo (FPT Software)!');
    } catch {
      toast.error('Không thể đăng nhập tài khoản demo.');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="bg-gray-50 dark:bg-gray-950 py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Top Employer Navigation Pills */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Link
            to="/employer/post-job"
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
              feature === 'post-job'
                ? 'bg-primary-600 text-white shadow-sm'
                : 'bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-300 hover:border-primary-400 hover:text-primary-600'
            }`}
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>Đăng tin tuyển dụng</span>
          </Link>

          <Link
            to="/employer/jobs"
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
              feature === 'manage-jobs'
                ? 'bg-primary-600 text-white shadow-sm'
                : 'bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-300 hover:border-primary-400 hover:text-primary-600'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>Quản lý tin đăng</span>
          </Link>

          <Link
            to="/employer/candidates"
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
              feature === 'candidates'
                ? 'bg-primary-600 text-white shadow-sm'
                : 'bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-300 hover:border-primary-400 hover:text-primary-600'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Quản lý ứng viên</span>
          </Link>

          <Link
            to="/employer/register"
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-300 hover:border-primary-400 hover:text-primary-600 transition-colors inline-flex items-center gap-1.5"
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Đăng ký nhà tuyển dụng</span>
          </Link>
        </div>

        {/* Non-employer Role Notice */}
        {isAuthenticated && user && user.role !== 'employer' && (
          <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
                  Bạn đang đăng nhập với vai trò {user.role === 'candidate' ? 'Ứng viên' : 'Quản trị viên'} ({user.email})
                </p>
                <p className="text-xs text-amber-700 dark:text-amber-300/90 mt-0.5">
                  Để sử dụng trực tiếp công cụ <strong>{meta.badge}</strong>, vui lòng đăng ký tài khoản Nhà tuyển dụng hoặc chuyển sang tài khoản doanh nghiệp.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDemoLogin}
              disabled={demoLoading}
              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition-colors flex-shrink-0 inline-flex items-center gap-1.5"
            >
              {demoLoading ? <Spinner size="sm" /> : <Building2 className="w-3.5 h-3.5" />}
              <span>Dùng thử tài khoản Nhà tuyển dụng</span>
            </button>
          </div>
        )}

        {/* Hero Banner */}
        <div className="bg-gradient-to-br from-primary-600 via-primary-700 to-indigo-800 rounded-3xl p-7 sm:p-10 text-white shadow-xl">
          <div className="max-w-3xl space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur text-xs font-semibold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Nhà tuyển dụng • {meta.badge}</span>
            </span>
            <h1 className="text-2xl sm:text-4xl font-extrabold leading-tight">{meta.title}</h1>
            <p className="text-sm sm:text-base text-primary-100 leading-relaxed">{meta.subtitle}</p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to="/employer/register"
                className="px-6 py-3 bg-white text-primary-700 hover:bg-gray-100 font-bold text-xs sm:text-sm rounded-xl shadow-lg inline-flex items-center gap-2 transition-all"
              >
                <Building2 className="w-4 h-4" />
                <span>Đăng ký nhà tuyển dụng</span>
              </Link>
              <Link
                to="/login"
                state={{ from: location }}
                className="px-6 py-3 bg-white/10 hover:bg-white/20 border border-white/25 text-white font-semibold text-xs sm:text-sm rounded-xl inline-flex items-center gap-2 transition-all"
              >
                <span>Đăng nhập Nhà tuyển dụng</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={handleDemoLogin}
                disabled={demoLoading}
                className="px-5 py-3 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-300/30 text-emerald-100 font-semibold text-xs sm:text-sm rounded-xl inline-flex items-center gap-2 transition-all"
              >
                {demoLoading ? <Spinner size="sm" /> : <Sparkles className="w-4 h-4" />}
                <span>Trải nghiệm ngay (Demo FPT)</span>
              </button>
            </div>
          </div>
        </div>

        {/* Interactive Feature Preview + Highlights */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Highlights & Steps */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm space-y-4">
              <h2 className="text-base font-bold text-gray-900 dark:text-white">
                Tính năng nổi bật của {meta.badge}
              </h2>
              <div className="space-y-4">
                {meta.highlights.map((item) => (
                  <div key={item.title} className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">{item.title}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm space-y-4">
              <h2 className="text-base font-bold text-gray-900 dark:text-white">Quy trình sử dụng</h2>
              <div className="space-y-4">
                {meta.steps.map((s) => (
                  <div key={s.step} className="flex items-start gap-3.5">
                    <span className="w-8 h-8 rounded-xl bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 font-extrabold text-xs flex items-center justify-center flex-shrink-0">
                      {s.step}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">{s.title}</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{s.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Visual Workspace Preview */}
          <div className="lg:col-span-7">
            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-sm space-y-5">
              <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-4">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-primary-600">
                    Xem trước giao diện làm việc
                  </span>
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mt-0.5">
                    {meta.badge}
                  </h3>
                </div>
                <span className="px-3 py-1 rounded-full bg-gray-100 dark:bg-gray-800 text-[11px] font-semibold text-gray-600 dark:text-gray-300">
                  Kênh Nhà tuyển dụng
                </span>
              </div>

              {feature === 'post-job' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="sm:col-span-2 p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/70 border border-gray-200/70 dark:border-gray-700">
                      <p className="text-[11px] font-semibold text-gray-400 uppercase">Tiêu đề công việc</p>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white mt-1">
                        Senior Frontend Developer (React / TypeScript)
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/70 border border-gray-200/70 dark:border-gray-700">
                      <p className="text-[11px] font-semibold text-gray-400 uppercase flex items-center gap-1">
                        <Briefcase className="w-3 h-3" /> Ngành nghề & Cấp bậc
                      </p>
                      <p className="text-xs font-semibold text-gray-800 dark:text-gray-200 mt-1">
                        Công nghệ thông tin • Senior (4+ năm)
                      </p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/70 border border-gray-200/70 dark:border-gray-700">
                      <p className="text-[11px] font-semibold text-gray-400 uppercase flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> Địa điểm & Hình thức
                      </p>
                      <p className="text-xs font-semibold text-gray-800 dark:text-gray-200 mt-1">
                        TP. Hồ Chí Minh • Toàn thời gian
                      </p>
                    </div>
                    <div className="sm:col-span-2 p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/70 border border-gray-200/70 dark:border-gray-700">
                      <p className="text-[11px] font-semibold text-gray-400 uppercase flex items-center gap-1">
                        <DollarSign className="w-3 h-3" /> Mức lương đề xuất
                      </p>
                      <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-1">
                        25.000.000 VNĐ – 45.000.000 VNĐ / tháng
                      </p>
                    </div>
                    <div className="sm:col-span-2 p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/70 border border-gray-200/70 dark:border-gray-700">
                      <p className="text-[11px] font-semibold text-gray-400 uppercase">Mô tả & Yêu cầu</p>
                      <p className="text-xs text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">
                        Xây dựng giao diện web ứng dụng quy mô lớn với React 18, TypeScript, Tailwind CSS và phối hợp chặt chẽ cùng đội ngũ Product...
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {feature === 'manage-jobs' && (
                <div className="space-y-3">
                  {[
                    {
                      title: 'Senior Frontend Developer (React/TS)',
                      meta: 'Toàn thời gian • Hà Nội',
                      status: 'Đang tuyển',
                      badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
                    },
                    {
                      title: 'Node.js Backend Engineer (Express)',
                      meta: 'Toàn thời gian • Đà Nẵng',
                      status: 'Đang tuyển',
                      badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
                    },
                    {
                      title: 'UI/UX Product Designer',
                      meta: 'Remote • TP. Hồ Chí Minh',
                      status: 'Chờ duyệt',
                      badgeClass: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
                    },
                  ].map((row) => (
                    <div
                      key={row.title}
                      className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200/60 dark:border-gray-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-bold text-gray-900 dark:text-white">{row.title}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{row.meta}</p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <span className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${row.badgeClass}`}>
                          {row.status}
                        </span>
                        <span className="p-1.5 rounded-lg bg-white dark:bg-gray-900 text-gray-500 border border-gray-200 dark:border-gray-700">
                          <Users className="w-3.5 h-3.5" />
                        </span>
                        <span className="p-1.5 rounded-lg bg-white dark:bg-gray-900 text-gray-500 border border-gray-200 dark:border-gray-700">
                          <Edit className="w-3.5 h-3.5" />
                        </span>
                        <span className="p-1.5 rounded-lg bg-white dark:bg-gray-900 text-gray-500 border border-gray-200 dark:border-gray-700">
                          <Eye className="w-3.5 h-3.5" />
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {feature === 'candidates' && (
                <div className="space-y-3">
                  {[
                    {
                      name: 'Nguyễn Văn An',
                      email: 'an.nguyen@email.com',
                      skills: ['React', 'TypeScript', 'Tailwind'],
                      stage: 'Mời phỏng vấn',
                      stageClass: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300',
                    },
                    {
                      name: 'Trần Thị Bình',
                      email: 'binh.tran@email.com',
                      skills: ['Figma', 'UI/UX', 'Design System'],
                      stage: 'Đang xem xét',
                      stageClass: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
                    },
                    {
                      name: 'Lê Hoàng Nam',
                      email: 'nam.le@email.com',
                      skills: ['Node.js', 'Express', 'SQL'],
                      stage: 'Đã nhận hồ sơ',
                      stageClass: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
                    },
                  ].map((cand) => (
                    <div
                      key={cand.email}
                      className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200/60 dark:border-gray-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="text-sm font-bold text-gray-900 dark:text-white">{cand.name}</p>
                        <p className="text-xs text-gray-500">{cand.email}</p>
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {cand.skills.map((skill) => (
                            <span
                              key={skill}
                              className="px-2 py-0.5 rounded-md bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-[10px] font-medium text-gray-600 dark:text-gray-300"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${cand.stageClass}`}>
                          {cand.stage}
                        </span>
                        <span className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-[11px] font-semibold text-gray-700 dark:text-gray-300 inline-flex items-center gap-1">
                          <FileText className="w-3 h-3" /> Thư
                        </span>
                        <span className="px-2.5 py-1.5 rounded-lg bg-primary-600 text-white text-[11px] font-semibold inline-flex items-center gap-1">
                          <Download className="w-3 h-3" /> CV
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-3 border-t border-gray-100 dark:border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-primary-600" />
                  <span>Đăng nhập tài khoản Nhà tuyển dụng để thao tác dữ liệu thực tế.</span>
                </p>
                <button
                  type="button"
                  onClick={handleDemoLogin}
                  disabled={demoLoading}
                  className="px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors self-start sm:self-auto"
                >
                  {demoLoading ? <Spinner size="sm" /> : <ArrowRight className="w-3.5 h-3.5" />}
                  <span>Mở trang thao tác ngay</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmployerPortalPage;
