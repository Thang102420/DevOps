import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  User,
  Mail,
  Lock,
  Globe,
  MapPin,
  Users,
  Briefcase,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  FilePlus2,
  ClipboardList,
  UserCheck,
} from 'lucide-react';
import useAuthStore from '@/store/authStore';
import { companyService } from '@/services/companyService';
import Spinner from '@/components/common/Spinner';
import toast from 'react-hot-toast';

const INDUSTRIES = [
  'Công nghệ thông tin',
  'Tài chính - Ngân hàng',
  'Marketing / Truyền thông',
  'Thương mại điện tử',
  'Viễn thông',
  'Sản xuất & Kỹ thuật',
  'Giáo dục & Đào tạo',
  'Bất động sản',
  'Khác',
];

const COMPANY_SIZES = [
  '10 - 50 nhân viên',
  '50 - 200 nhân viên',
  '200 - 1,000 nhân viên',
  '1,000 - 5,000 nhân viên',
  '10,000+ nhân viên',
];

const LOCATIONS = [
  'Hà Nội',
  'TP. Hồ Chí Minh',
  'Đà Nẵng',
  'Cần Thơ',
  'Hải Phòng',
  'Toàn quốc',
];

const EmployerRegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, company, isAuthenticated, register, login, updateCompany } = useAuthStore();

  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('Công nghệ thông tin');
  const [size, setSize] = useState('50 - 200 nhân viên');
  const [location, setLocation] = useState('TP. Hồ Chí Minh');
  const [website, setWebsite] = useState('');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!companyName.trim() || !fullName.trim() || !email.trim() || !password) {
      toast.error('Vui lòng điền đầy đủ các trường thông tin bắt buộc.');
      return;
    }

    if (password.length < 6) {
      toast.error('Mật khẩu phải có tối thiểu 6 ký tự.');
      return;
    }

    if (password !== confirmPassword) {
      toast.error('Mật khẩu xác nhận không khớp.');
      return;
    }

    try {
      setLoading(true);
      await register({
        email: email.trim(),
        password,
        role: 'employer',
        full_name: fullName.trim(),
        company_name: companyName.trim(),
      });

      try {
        const res: any = await companyService.updateCompany({
          industry,
          size,
          location,
          website: website.trim(),
        });
        if (res?.company) {
          updateCompany(res.company);
        }
      } catch {
        // Tài khoản đã được tạo; bỏ qua nếu bước cập nhật thông tin mở rộng gặp lỗi tạm thời
      }

      toast.success('Đăng ký tài khoản Nhà tuyển dụng thành công!');
      navigate('/employer/dashboard');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Đăng ký thất bại. Vui lòng kiểm tra lại thông tin.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoEmployer = async () => {
    try {
      setDemoLoading(true);
      await login('fpt@jobportal.com', '123456');
      toast.success('Đã đăng nhập tài khoản Demo FPT Software!');
      navigate('/employer/dashboard');
    } catch {
      toast.error('Không thể đăng nhập tài khoản demo.');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="bg-gray-50 dark:bg-gray-950 py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Quick Employer Nav Pills */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Link
            to="/employer/post-job"
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-300 hover:border-primary-400 hover:text-primary-600 transition-colors inline-flex items-center gap-1.5"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>Đăng tin tuyển dụng</span>
          </Link>
          <Link
            to="/employer/jobs"
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-300 hover:border-primary-400 hover:text-primary-600 transition-colors inline-flex items-center gap-1.5"
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>Quản lý tin đăng</span>
          </Link>
          <Link
            to="/employer/candidates"
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-gray-600 dark:text-gray-300 hover:border-primary-400 hover:text-primary-600 transition-colors inline-flex items-center gap-1.5"
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Quản lý ứng viên</span>
          </Link>
          <span className="px-4 py-2 rounded-xl text-xs font-semibold bg-primary-600 text-white shadow-sm inline-flex items-center gap-1.5">
            <Building2 className="w-3.5 h-3.5" />
            <span>Đăng ký nhà tuyển dụng</span>
          </span>
        </div>

        {/* Already Employer Banner */}
        {isAuthenticated && user?.role === 'employer' && (
          <div className="bg-primary-50 dark:bg-primary-950/40 border border-primary-200 dark:border-primary-800 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary-600 text-white flex items-center justify-center flex-shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-gray-900 dark:text-white">
                  Bạn đang đăng nhập với tài khoản Nhà tuyển dụng ({company?.company_name || user.email})
                </p>
                <p className="text-xs text-gray-600 dark:text-gray-400">
                  Bạn có thể truy cập ngay trang quản lý hoặc tạo thêm tài khoản doanh nghiệp mới bên dưới.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <Link
                to="/employer/dashboard"
                className="px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold transition-colors"
              >
                Vào kênh tuyển dụng
              </Link>
              <Link
                to="/employer/post-job"
                className="px-4 py-2 rounded-xl bg-white dark:bg-gray-900 border border-primary-300 dark:border-primary-700 text-primary-700 dark:text-primary-300 text-xs font-semibold hover:bg-primary-50 transition-colors"
              >
                Đăng tin ngay
              </Link>
            </div>
          </div>
        )}

        {/* Main 2-Column Content */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Benefits Column */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-gradient-to-br from-primary-600 to-indigo-700 rounded-3xl p-7 sm:p-8 text-white shadow-xl space-y-6">
              <div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Giải pháp tuyển dụng toàn diện</span>
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold mt-4 leading-tight">
                  Đăng ký tài khoản Nhà tuyển dụng
                </h1>
                <p className="text-sm text-primary-100 mt-2 leading-relaxed">
                  Khởi tạo trang doanh nghiệp chỉ trong 1 phút để bắt đầu đăng tin, tiếp nhận hồ sơ và tuyển dụng nhân sự chất lượng cao.
                </p>
              </div>

              <div className="space-y-4 pt-2">
                {[
                  {
                    title: 'Đăng tin tuyển dụng không giới hạn',
                    desc: 'Trình soạn thảo trực quan theo ngành nghề, cấp bậc và mức lương minh bạch.',
                  },
                  {
                    title: 'Quản lý tin đăng thông minh',
                    desc: 'Theo dõi trạng thái xét duyệt, chỉnh sửa hoặc bật/tắt hiển thị tin bất kỳ lúc nào.',
                  },
                  {
                    title: 'Quản lý ứng viên chuyên nghiệp',
                    desc: 'Xem CV, thư giới thiệu và cập nhật quy trình phỏng vấn qua 5 trạng thái rõ ràng.',
                  },
                  {
                    title: 'Xây dựng thương hiệu tuyển dụng',
                    desc: 'Hiển thị hồ sơ công ty nổi bật trong danh sách doanh nghiệp hàng đầu.',
                  },
                ].map((item) => (
                  <div key={item.title} className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-300 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-bold text-white">{item.title}</p>
                      <p className="text-xs text-primary-100/90 mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-3 pt-4 border-t border-white/15 text-center">
                <div>
                  <p className="text-xl font-extrabold">250K+</p>
                  <p className="text-[11px] text-primary-100">Hồ sơ ứng viên</p>
                </div>
                <div>
                  <p className="text-xl font-extrabold">1,200+</p>
                  <p className="text-[11px] text-primary-100">Doanh nghiệp</p>
                </div>
                <div>
                  <p className="text-xl font-extrabold">24h</p>
                  <p className="text-[11px] text-primary-100">Duyệt tin nhanh</p>
                </div>
              </div>
            </div>

            {/* Quick Login & Demo Card */}
            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm space-y-3">
              <p className="text-sm font-bold text-gray-900 dark:text-white">
                Đã có tài khoản Nhà tuyển dụng?
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Đăng nhập vào tài khoản doanh nghiệp của bạn hoặc trải nghiệm ngay với tài khoản mẫu FPT Software.
              </p>
              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <Link
                  to="/login"
                  className="flex-1 py-2.5 px-4 rounded-xl border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 text-center transition-colors"
                >
                  Đăng nhập ngay
                </Link>
                <button
                  type="button"
                  onClick={handleDemoEmployer}
                  disabled={demoLoading}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 hover:bg-primary-100 text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  {demoLoading ? <Spinner size="sm" /> : <Building2 className="w-3.5 h-3.5" />}
                  <span>Dùng thử Demo FPT</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Form Column */}
          <div className="lg:col-span-7">
            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-xl">
              <div className="mb-6 pb-4 border-b border-gray-100 dark:border-gray-800">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  Thông tin đăng ký doanh nghiệp
                </h2>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  Các trường đánh dấu (*) là bắt buộc. Bạn đang tìm việc?{' '}
                  <Link to="/register" className="text-primary-600 font-semibold hover:underline">
                    Đăng ký tài khoản Ứng viên
                  </Link>
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Company Info Section */}
                <div className="space-y-4">
                  <h3 className="text-xs font-bold text-primary-600 uppercase tracking-wider flex items-center gap-2">
                    <Building2 className="w-4 h-4" />
                    <span>1. Thông tin công ty</span>
                  </h3>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                      Tên công ty / Doanh nghiệp *
                    </label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        required
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="Ví dụ: Công ty Cổ phần Công nghệ ABC"
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                        Lĩnh vực hoạt động
                      </label>
                      <div className="relative">
                        <Briefcase className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                        <select
                          value={industry}
                          onChange={(e) => setIndustry(e.target.value)}
                          className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
                        >
                          {INDUSTRIES.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                        Quy mô nhân sự
                      </label>
                      <div className="relative">
                        <Users className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                        <select
                          value={size}
                          onChange={(e) => setSize(e.target.value)}
                          className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
                        >
                          {COMPANY_SIZES.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                        Trụ sở / Địa điểm chính
                      </label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                        <select
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                          className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
                        >
                          {LOCATIONS.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                        Website công ty (tùy chọn)
                      </label>
                      <div className="relative">
                        <Globe className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                          type="url"
                          value={website}
                          onChange={(e) => setWebsite(e.target.value)}
                          placeholder="https://company.vn"
                          className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Account Section */}
                <div className="space-y-4 pt-4 border-t border-gray-100 dark:border-gray-800">
                  <h3 className="text-xs font-bold text-primary-600 uppercase tracking-wider flex items-center gap-2">
                    <User className="w-4 h-4" />
                    <span>2. Thông tin tài khoản quản trị</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                        Họ và tên người liên hệ *
                      </label>
                      <div className="relative">
                        <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Nguyễn Văn A"
                          className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                        Email doanh nghiệp *
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="hr@company.vn"
                          className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                        Mật khẩu * (tối thiểu 6 ký tự)
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                          type="password"
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                        Xác nhận mật khẩu *
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                          type="password"
                          required
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-6 bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm rounded-xl shadow-lg shadow-primary-500/25 flex items-center justify-center gap-2 transition-all"
                >
                  {loading ? <Spinner size="sm" /> : <ArrowRight className="w-4 h-4" />}
                  <span>Hoàn tất đăng ký Nhà tuyển dụng</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EmployerRegisterPage;

