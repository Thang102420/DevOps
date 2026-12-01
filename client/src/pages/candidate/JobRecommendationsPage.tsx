import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Compass,
  MapPin,
  Briefcase,
  Building2,
  CheckCircle2,
  AlertCircle,
  Lightbulb,
  ArrowRight,
  FileSearch,
  Loader2,
} from 'lucide-react';
import { AIConfigStatus, AIJobRecommendationResponse } from '@/types';
import { aiService } from '@/services/aiService';
import { categoryService } from '@/services/categoryService';
import useAuthStore from '@/store/authStore';
import { formatSalary, jobTypeLabels, levelLabels } from '@/components/jobs/JobCard';
import AIConfigAlert from '@/components/ai/AIConfigAlert';
import toast from 'react-hot-toast';

const JobRecommendationsPage: React.FC = () => {
  const { profile } = useAuthStore();
  const [status, setStatus] = useState<AIConfigStatus | null>(null);
  const [categories, setCategories] = useState<string[]>([]);

  const [desiredRole, setDesiredRole] = useState('');
  const [industry, setIndustry] = useState('');
  const [salaryMin, setSalaryMin] = useState('');
  const [location, setLocation] = useState(profile?.location || '');
  const [consentConfirmed, setConsentConfirmed] = useState(false);

  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AIJobRecommendationResponse | null>(null);

  useEffect(() => {
    Promise.all([
      aiService.getStatus().then(setStatus).catch(() => {}),
      categoryService
        .getCategories()
        .then((res: any) => setCategories((res.data || []).map((c: any) => c.name)))
        .catch(() => {}),
      aiService
        .getLatestJobRecommendations()
        .then((res) => {
          if (res.record) {
            setResult(res.record);
            if (res.record.preferences) {
              setDesiredRole(res.record.preferences.desiredRole || '');
              setIndustry(res.record.preferences.industry || '');
              setLocation(res.record.preferences.location || profile?.location || '');
              if (res.record.preferences.salaryMin) {
                setSalaryMin(String(res.record.preferences.salaryMin));
              }
            }
          }
        })
        .catch(() => {}),
    ]).finally(() => setInitialLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!consentConfirmed) {
      toast.error('Vui lòng tick xác nhận đồng ý gửi thông tin hồ sơ tới AI.');
      return;
    }

    try {
      setLoading(true);
      const data = await aiService.generateJobRecommendations({
        desiredRole: desiredRole.trim(),
        industry: industry.trim(),
        salaryMin: salaryMin ? Number(salaryMin) : undefined,
        location: location.trim(),
        consentConfirmed: true,
      });
      setResult(data);
      toast.success('AI đã hoàn tất phân tích & đề xuất công việc phù hợp!');
    } catch (err: any) {
      setError(err.message || 'Không thể tạo gợi ý việc làm.');
      toast.error(err.message || 'Không thể tạo gợi ý việc làm.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Smart Job Matching</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
            AI Gợi ý việc làm thông minh
          </h1>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
            AI phân tích CV, kỹ năng, kinh nghiệm và kỳ vọng cá nhân để đối chiếu với các vị trí thực tế đang tuyển trên Timviec.
          </p>
        </div>

        <Link
          to="/profile"
          className="px-4 py-2.5 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 hover:border-primary-400 text-xs font-semibold text-gray-700 dark:text-gray-200 inline-flex items-center gap-2 self-start"
        >
          <span>Cập nhật hồ sơ & CV</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <AIConfigAlert status={status} error={error} />

      {/* Preferences Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm space-y-5"
      >
        <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Compass className="w-5 h-5 text-primary-600" />
          <span>Thiết lập mục tiêu nghề nghiệp</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="rec-role" className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">
              Vị trí mong muốn
            </label>
            <input
              id="rec-role"
              type="text"
              value={desiredRole}
              onChange={(e) => setDesiredRole(e.target.value)}
              placeholder="VD: React Developer, Backend..."
              className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
            />
          </div>

          <div>
            <label htmlFor="rec-industry" className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">
              Ngành nghề quan tâm
            </label>
            <select
              id="rec-industry"
              value={industry}
              onChange={(e) => setIndustry(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
            >
              <option value="">Tất cả ngành nghề</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="rec-salary" className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">
              Mức lương mong muốn (VNĐ)
            </label>
            <input
              id="rec-salary"
              type="number"
              min={0}
              step={1000000}
              value={salaryMin}
              onChange={(e) => setSalaryMin(e.target.value)}
              placeholder="VD: 20000000"
              className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
            />
          </div>

          <div>
            <label htmlFor="rec-location" className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">
              Địa điểm làm việc
            </label>
            <select
              id="rec-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
            >
              <option value="">Toàn quốc</option>
              <option value="Hà Nội">Hà Nội</option>
              <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
              <option value="Đà Nẵng">Đà Nẵng</option>
              <option value="Remote">Remote</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-gray-100 dark:border-gray-800">
          <label className="flex items-start gap-2.5 text-xs text-gray-600 dark:text-gray-400 cursor-pointer">
            <input
              type="checkbox"
              checked={consentConfirmed}
              onChange={(e) => setConsentConfirmed(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded text-primary-600 focus:ring-primary-500"
            />
            <span>
              Tôi đồng ý gửi kỹ năng, kinh nghiệm và tóm tắt CV (đã ẩn email/SĐT) tới dịch vụ AI bên ngoài để đề xuất việc làm.
            </span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-primary-600 to-indigo-600 hover:from-primary-700 hover:to-indigo-700 text-white font-bold text-xs sm:text-sm shadow-lg shadow-primary-500/25 flex items-center justify-center gap-2 disabled:opacity-60 flex-shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            <span>{loading ? 'AI đang phân tích...' : 'Phân tích & Gợi ý việc làm'}</span>
          </button>
        </div>
      </form>

      {/* Results Section */}
      {initialLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-7 h-7 animate-spin text-primary-600" />
        </div>
      ) : result ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Recommended Jobs Column */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                Việc làm phù hợp nhất ({result.recommendations.length})
              </h2>
              <span className="text-xs text-gray-500">
                Cập nhật: {new Date(result.created_at).toLocaleString('vi-VN')}
              </span>
            </div>

            {result.recommendations.length === 0 ? (
              <div className="p-8 text-center bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 text-sm text-gray-500">
                Chưa tìm thấy vị trí thật phù hợp trong hệ thống. Hãy thử mở rộng tiêu chí tìm kiếm.
              </div>
            ) : (
              result.recommendations.map((item) => (
                <div
                  key={item.jobId}
                  className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="w-14 h-14 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 overflow-hidden flex items-center justify-center flex-shrink-0">
                        {item.job.company_logo ? (
                          <img src={item.job.company_logo} alt={item.job.company_name} className="w-full h-full object-cover" />
                        ) : (
                          <Building2 className="w-6 h-6 text-gray-400" />
                        )}
                      </div>
                      <div>
                        <Link
                          to={`/jobs/${item.job.id}`}
                          className="font-bold text-base sm:text-lg text-gray-900 dark:text-white hover:text-primary-600 transition-colors"
                        >
                          {item.job.title}
                        </Link>
                        <p className="text-sm text-gray-600 dark:text-gray-400 font-medium">
                          {item.job.company_name}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 mt-2 text-xs">
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-semibold">
                            {formatSalary(item.job.salary_min, item.job.salary_max)}
                          </span>
                          <span className="px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3" /> {item.job.location || 'Toàn quốc'}
                          </span>
                          <span className="px-2.5 py-1 rounded-lg bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 inline-flex items-center gap-1">
                            <Briefcase className="w-3 h-3" /> {jobTypeLabels[item.job.job_type] || item.job.job_type}
                          </span>
                          {item.job.level && (
                            <span className="px-2.5 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300">
                              {levelLabels[item.job.level] || item.job.level}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Match Score Badge */}
                    <div className="flex sm:flex-col items-center sm:items-end gap-2 flex-shrink-0">
                      <div className="px-3.5 py-2 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-center">
                        <div className="text-xl font-black text-indigo-600 dark:text-indigo-400">
                          {item.matchScore}%
                        </div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-500">
                          Độ phù hợp
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Explanation */}
                  <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 text-xs sm:text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                    <p className="font-semibold text-gray-900 dark:text-white mb-1 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                      <span>Lý do AI đề xuất công việc này:</span>
                    </p>
                    <p>{item.explanation}</p>
                  </div>

                  {/* Missing Skills & Actions */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5" />
                        Cần bổ sung:
                      </span>
                      {item.missingSkills.length === 0 ? (
                        <span className="text-xs text-emerald-600 font-medium">Bạn đã đáp ứng hầu hết kỹ năng!</span>
                      ) : (
                        item.missingSkills.map((s) => (
                          <span
                            key={s}
                            className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-[11px] font-medium border border-amber-200/60 dark:border-amber-800/50"
                          >
                            {s}
                          </span>
                        ))
                      )}
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Link
                        to={`/ai/cv-analyzer?jobId=${item.job.id}`}
                        className="px-3 py-1.5 rounded-xl border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-semibold hover:bg-indigo-50 dark:hover:bg-indigo-950/30 inline-flex items-center gap-1"
                      >
                        <FileSearch className="w-3.5 h-3.5" />
                        <span>So khớp CV</span>
                      </Link>
                      <Link
                        to={`/jobs/${item.job.id}`}
                        className="px-3.5 py-1.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold inline-flex items-center gap-1"
                      >
                        <span>Xem & Ứng tuyển</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Profile Improvement Tips Sidebar */}
          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-gray-900 dark:text-white flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-amber-500" />
              <span>Gợi ý nâng cấp hồ sơ</span>
            </h3>
            <ul className="space-y-3 text-xs sm:text-sm text-gray-700 dark:text-gray-300">
              {result.profileSuggestions.map((tip, idx) => (
                <li key={idx} className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50/50 dark:bg-amber-950/20">
                  <span className="w-5 h-5 rounded-full bg-amber-500 text-white text-[11px] font-bold flex items-center justify-center flex-shrink-0">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed">{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default JobRecommendationsPage;
