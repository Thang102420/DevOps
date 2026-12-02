import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  MapPin,
  TrendingUp,
  Building2,
  Users,
  Award,
  ArrowRight,
  Code,
  Palette,
  Megaphone,
  DollarSign,
  Briefcase,
  Headphones,
  CheckCircle2,
  Sparkles
} from 'lucide-react';
import { Job, Category, Company } from '@/types';
import { jobService } from '@/services/jobService';
import { categoryService } from '@/services/categoryService';
import { companyService } from '@/services/companyService';
import JobCard from '@/components/jobs/JobCard';
import Spinner from '@/components/common/Spinner';
import useAuthStore from '@/store/authStore';

const categoryIconMap: Record<string, React.ReactNode> = {
  Code: <Code className="w-6 h-6 text-indigo-500" />,
  Palette: <Palette className="w-6 h-6 text-pink-500" />,
  Megaphone: <Megaphone className="w-6 h-6 text-amber-500" />,
  DollarSign: <DollarSign className="w-6 h-6 text-emerald-500" />,
  Users: <Users className="w-6 h-6 text-blue-500" />,
  TrendingUp: <TrendingUp className="w-6 h-6 text-violet-500" />,
  Briefcase: <Briefcase className="w-6 h-6 text-rose-500" />,
  Headphones: <Headphones className="w-6 h-6 text-cyan-500" />,
};

const popularKeywords = ['React', 'Node.js', 'UI/UX', 'Python', 'Marketing', 'Java', 'Frontend'];

const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuthStore();
  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('');
  const [featuredJobs, setFeaturedJobs] = useState<Job[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [totalJobsCount, setTotalJobsCount] = useState(0);
  const [totalCompaniesCount, setTotalCompaniesCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [featuredRes, jobsSummaryRes, catsRes, compsRes] = await Promise.all([
          jobService.getFeaturedJobs(),
          jobService.getJobs({ page: 1, limit: 1 }),
          categoryService.getCategories(),
          companyService.getCompanies({ limit: 6 })
        ]);
        setFeaturedJobs(featuredRes.data || []);
        setTotalJobsCount(jobsSummaryRes.pagination?.total || (featuredRes.data?.length || 0));
        setCategories(catsRes.data || []);
        setCompanies(compsRes.data || []);
        setTotalCompaniesCount(compsRes.pagination?.total || (compsRes.data?.length || 0));
      } catch (err) {
        console.error('Failed to load homepage data', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword) params.append('keyword', keyword);
    if (location) params.append('location', location);
    navigate(`/jobs?${params.toString()}`);
  };

  return (
    <div className="space-y-16 md:space-y-24 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 md:pt-20 pb-16 md:pb-24 bg-gradient-to-b from-primary-50/60 via-white to-gray-50 dark:from-gray-900/60 dark:via-gray-950 dark:to-gray-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-100/80 text-primary-700 dark:bg-primary-950/60 dark:text-primary-300 text-xs sm:text-sm font-semibold mb-6 border border-primary-200/50 dark:border-primary-800/40">
            <Sparkles className="w-4 h-4" />
            <span>Nền tảng tuyển dụng việc làm chất lượng cao số 1</span>
          </div>

          {/* Heading */}
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-gray-900 dark:text-white max-w-4xl mx-auto leading-tight">
            Khám phá cơ hội nghề nghiệp{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-indigo-500">
              bứt phá tương lai
            </span>
          </h1>

          <p className="mt-4 sm:mt-6 text-base sm:text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            Khám phá hàng loạt cơ hội việc làm hấp dẫn từ các doanh nghiệp công nghệ và đối tác tuyển dụng uy tín hàng đầu.
          </p>

          {/* Search Box */}
          <div className="mt-8 sm:mt-10 max-w-4xl mx-auto bg-white dark:bg-gray-900 p-3 sm:p-4 rounded-2xl shadow-xl border border-gray-200/80 dark:border-gray-800">
            <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-3">
              <div className="flex-1 relative flex items-center">
                <Search className="w-5 h-5 absolute left-4 text-gray-400" />
                <input
                  id="home-search-keyword"
                  name="keyword"
                  aria-label="Tìm kiếm vị trí công việc, kỹ năng hoặc công ty"
                  type="text"
                  placeholder="Vị trí công việc, kỹ năng hoặc công ty..."
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-gray-50 dark:bg-gray-800/60 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white border-0"
                />
              </div>

              <div className="md:w-64 relative flex items-center">
                <MapPin className="w-5 h-5 absolute left-4 text-gray-400" />
                <select
                  id="home-search-location"
                  name="location"
                  aria-label="Chọn địa điểm làm việc"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-gray-50 dark:bg-gray-800/60 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white border-0"
                >
                  <option value="">Tất cả địa điểm</option>
                  <option value="Hà Nội">Hà Nội</option>
                  <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
                  <option value="Đà Nẵng">Đà Nẵng</option>
                  <option value="Remote">Làm từ xa (Remote)</option>
                </select>
              </div>

              <button
                type="submit"
                className="bg-primary-600 hover:bg-primary-700 text-white font-medium py-3 px-8 rounded-xl transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2"
              >
                <Search className="w-4 h-4" />
                <span>Tìm kiếm</span>
              </button>
            </form>

            {/* Popular tags */}
            <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-800 flex flex-wrap items-center gap-2 text-xs text-left">
              <span className="text-gray-500 dark:text-gray-400 font-medium">Xu hướng:</span>
              {popularKeywords.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    setKeyword(tag);
                    navigate(`/jobs?keyword=${encodeURIComponent(tag)}`);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 hover:bg-primary-50 hover:text-primary-600 dark:hover:bg-primary-950/40 transition-colors"
                >
                  {tag}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="mt-12 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-4xl mx-auto">
            <div className="p-4 rounded-xl bg-white/70 dark:bg-gray-900/60 backdrop-blur border border-gray-100 dark:border-gray-800 text-center">
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {totalJobsCount > 0 ? `${totalJobsCount}+` : '...'}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Việc làm đang mở</div>
            </div>
            <div className="p-4 rounded-xl bg-white/70 dark:bg-gray-900/60 backdrop-blur border border-gray-100 dark:border-gray-800 text-center">
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {totalCompaniesCount > 0 ? `${totalCompaniesCount}+` : '...'}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Doanh nghiệp tuyển</div>
            </div>
            <div className="p-4 rounded-xl bg-white/70 dark:bg-gray-900/60 backdrop-blur border border-gray-100 dark:border-gray-800 text-center">
              <div className="text-2xl font-bold text-gray-900 dark:text-white">
                {categories.length > 0 ? categories.length : 8}
              </div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Ngành nghề đa dạng</div>
            </div>
            <div className="p-4 rounded-xl bg-white/70 dark:bg-gray-900/60 backdrop-blur border border-gray-100 dark:border-gray-800 text-center">
              <div className="text-2xl font-bold text-primary-600 dark:text-primary-400">100%</div>
              <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Miễn phí ứng tuyển</div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
              Khám phá theo ngành nghề
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Tìm công việc phù hợp với chuyên môn và định hướng của bạn
            </p>
          </div>
          <Link
            to="/jobs"
            className="mt-3 sm:mt-0 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400"
          >
            Xem tất cả ngành nghề <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {categories.slice(0, 12).map((cat) => (
            <Link
              key={cat.id}
              to={`/jobs?category_id=${cat.id}`}
              className="p-5 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl hover:border-primary-400 dark:hover:border-primary-600 hover:shadow-lg transition-all group"
            >
              <div className="w-12 h-12 rounded-xl bg-gray-50 dark:bg-gray-800 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                {categoryIconMap[cat.icon] || <Briefcase className="w-6 h-6 text-primary-600" />}
              </div>
              <h3 className="font-semibold text-sm sm:text-base text-gray-900 dark:text-white group-hover:text-primary-600 transition-colors">
                {cat.name}
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                {cat.job_count} việc làm đang tuyển
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Jobs Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-lg mb-2">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Đã xác thực & Ưu tiên hàng đầu</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
              Việc làm nổi bật hôm nay
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Những cơ hội hấp dẫn từ các công ty uy tín có chế độ đãi ngộ hàng đầu
            </p>
          </div>
          <Link
            to="/jobs"
            className="mt-3 sm:mt-0 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400"
          >
            Xem tất cả việc làm <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Spinner size="lg" />
          </div>
        ) : featuredJobs.length === 0 ? (
          <div className="text-center py-12 text-gray-500">Chưa có việc làm nổi bật nào.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {featuredJobs.map((job) => (
              <JobCard key={job.id} job={job} />
            ))}
          </div>
        )}
      </section>

      {/* Top Companies Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">
              Nhà tuyển dụng hàng đầu
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Gia nhập môi trường làm việc chuyên nghiệp, phát triển sự nghiệp vững chắc
            </p>
          </div>
          <Link
            to="/companies"
            className="mt-3 sm:mt-0 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400"
          >
            Xem tất cả công ty <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {companies.map((comp) => (
            <Link
              key={comp.id}
              to={`/companies/${comp.id}`}
              className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 hover:shadow-xl hover:border-primary-300 dark:hover:border-primary-700 transition-all flex flex-col justify-between group"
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
                    <h3 className="font-bold text-base text-gray-900 dark:text-white group-hover:text-primary-600 transition-colors">
                      {comp.company_name}
                    </h3>
                    <span className="text-xs text-primary-600 dark:text-primary-400 font-medium">
                      {comp.industry || 'Công nghệ'}
                    </span>
                  </div>
                </div>

                <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-2 mb-4 leading-relaxed">
                  {comp.description || 'Doanh nghiệp uy tín phát triển bền vững.'}
                </p>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-gray-100 dark:border-gray-800 text-xs text-gray-500">
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {comp.location || 'Việt Nam'}
                </span>
                <span className="font-semibold text-primary-600 dark:text-primary-400">
                  {comp.job_count || 0} vị trí tuyển
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Role-Aware Bottom CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-primary-600 to-indigo-700 rounded-3xl p-8 sm:p-12 text-white shadow-2xl relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-8">
          {isAuthenticated && user?.role === 'candidate' ? (
            <>
              <div className="max-w-xl z-10">
                <span className="inline-block px-3 py-1 bg-white/20 backdrop-blur rounded-full text-xs font-semibold uppercase tracking-wider mb-3">
                  Dành cho Ứng Viên
                </span>
                <h2 className="text-2xl sm:text-4xl font-extrabold leading-tight">
                  Nâng cấp hồ sơ CV để chinh phục công việc mơ ước
                </h2>
                <p className="mt-3 text-white/80 text-sm sm:text-base leading-relaxed">
                  Cập nhật kỹ năng, kinh nghiệm làm việc và tải lên CV mới nhất để nhà tuyển dụng hàng đầu dễ dàng tìm thấy bạn.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 z-10 w-full md:w-auto">
                <Link
                  to="/profile"
                  className="bg-white text-primary-700 hover:bg-gray-100 font-semibold px-6 py-3.5 rounded-xl shadow-lg transition-all text-center text-sm"
                >
                  Hoàn thiện Hồ sơ & CV
                </Link>
                <Link
                  to="/applied-jobs"
                  className="bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold px-6 py-3.5 rounded-xl transition-all text-center text-sm"
                >
                  Xem việc đã ứng tuyển
                </Link>
              </div>
            </>
          ) : isAuthenticated && user?.role === 'admin' ? (
            <>
              <div className="max-w-xl z-10">
                <span className="inline-block px-3 py-1 bg-white/20 backdrop-blur rounded-full text-xs font-semibold uppercase tracking-wider mb-3">
                  Quản Trị Hệ Thống
                </span>
                <h2 className="text-2xl sm:text-4xl font-extrabold leading-tight">
                  Giám sát và kiểm duyệt toàn bộ sàn tuyển dụng
                </h2>
                <p className="mt-3 text-white/80 text-sm sm:text-base leading-relaxed">
                  Phê duyệt tin đăng mới, quản lý tài khoản doanh nghiệp VIP, ứng viên và theo dõi báo cáo tăng trưởng.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 z-10 w-full md:w-auto">
                <Link
                  to="/admin/dashboard"
                  className="bg-white text-primary-700 hover:bg-gray-100 font-semibold px-6 py-3.5 rounded-xl shadow-lg transition-all text-center text-sm"
                >
                  Vào Trang Quản Trị
                </Link>
                <Link
                  to="/admin/pending-jobs"
                  className="bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold px-6 py-3.5 rounded-xl transition-all text-center text-sm"
                >
                  Duyệt tin tuyển dụng
                </Link>
              </div>
            </>
          ) : (
            <>
              <div className="max-w-xl z-10">
                <span className="inline-block px-3 py-1 bg-white/20 backdrop-blur rounded-full text-xs font-semibold uppercase tracking-wider mb-3">
                  Dành cho Doanh Nghiệp
                </span>
                <h2 className="text-2xl sm:text-4xl font-extrabold leading-tight">
                  Tìm kiếm nhân tài xuất sắc cho doanh nghiệp của bạn
                </h2>
                <p className="mt-3 text-white/80 text-sm sm:text-base leading-relaxed">
                  Đăng tin tuyển dụng nhanh chóng, tiếp cận hơn 250,000+ hồ sơ ứng viên chất lượng cao với công cụ quản lý thông minh.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 z-10 w-full md:w-auto">
                <Link
                  to="/employer/post-job"
                  className="bg-white text-primary-700 hover:bg-gray-100 font-semibold px-6 py-3.5 rounded-xl shadow-lg transition-all text-center text-sm"
                >
                  Đăng tin tuyển dụng ngay
                </Link>
                {isAuthenticated && user?.role === 'employer' ? (
                  <Link
                    to="/employer/dashboard"
                    className="bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold px-6 py-3.5 rounded-xl transition-all text-center text-sm"
                  >
                    Vào Kênh Tuyển Dụng
                  </Link>
                ) : (
                  <Link
                    to="/employer/register"
                    className="bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold px-6 py-3.5 rounded-xl transition-all text-center text-sm"
                  >
                    Tạo tài khoản nhà tuyển dụng
                  </Link>
                )}
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
};

export default HomePage;

