import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Briefcase, FileText, Send, Save, Sparkles, Loader2, Plus } from 'lucide-react';
import { Category, Company, JobType, JobLevel } from '@/types';
import { jobService } from '@/services/jobService';
import { categoryService } from '@/services/categoryService';
import { companyService } from '@/services/companyService';
import { aiService } from '@/services/aiService';
import useAuthStore from '@/store/authStore';
import Spinner from '@/components/common/Spinner';
import toast from 'react-hot-toast';

const PRESET_LOCATIONS = ['Hà Nội', 'TP. Hồ Chí Minh', 'Đà Nẵng', 'Cần Thơ', 'Remote'];

const PostJobPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id?: string }>();
  const isEditMode = Boolean(id);
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'admin';

  const [categories, setCategories] = useState<Category[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [companyId, setCompanyId] = useState('');
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(isEditMode);

  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [jobType, setJobType] = useState<JobType>('full-time');
  const [level, setLevel] = useState<JobLevel>('junior');
  const [location, setLocation] = useState('Hà Nội');
  const [salaryMin, setSalaryMin] = useState<number | ''>('');
  const [salaryMax, setSalaryMax] = useState<number | ''>('');
  const [deadline, setDeadline] = useState('');
  const [description, setDescription] = useState('');
  const [requirements, setRequirements] = useState('');
  const [aiKeywords, setAiKeywords] = useState('');
  const [aiLoadingMode, setAiLoadingMode] = useState<string | null>(null);
  const [suggestedSkills, setSuggestedSkills] = useState<string[]>([]);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const catRes: any = await categoryService.getCategories();
        const cats = catRes.data || catRes || [];
        setCategories(cats);

        let loadedCompanies: Company[] = [];
        if (isAdmin) {
          const compRes = await companyService.getCompanies({ limit: 100 });
          loadedCompanies = compRes.data || [];
          setCompanies(loadedCompanies);
        }

        if (id) {
          setInitialLoading(true);
          const jobRes = await jobService.getJob(id);
          const job = jobRes.job || jobRes.data;
          if (job) {
            setTitle(job.title || '');
            setCategoryId(job.category_id || (cats[0]?.id ?? ''));
            setCompanyId(job.company_id || (loadedCompanies[0]?.id ?? ''));
            setJobType(job.job_type || 'full-time');
            setLevel(job.level || 'junior');
            setLocation(job.location || 'Hà Nội');
            setSalaryMin(job.salary_min || '');
            setSalaryMax(job.salary_max || '');
            setDeadline(job.deadline ? String(job.deadline).slice(0, 10) : '');
            setDescription(job.description || '');
            setRequirements(job.requirements || '');
          }
        } else {
          if (cats.length > 0) setCategoryId(cats[0].id);
          if (loadedCompanies.length > 0) setCompanyId(loadedCompanies[0].id);
        }
      } catch (err: any) {
        if (id) {
          toast.error('Không tải được thông tin tin tuyển dụng.');
          navigate('/employer/jobs');
        }
      } finally {
        setInitialLoading(false);
      }
    };

    loadData();
  }, [id, isAdmin, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim() || !description.trim()) {
      toast.error('Vui lòng nhập đầy đủ tiêu đề và mô tả công việc.');
      return;
    }

    const payload: any = {
      title: title.trim(),
      category_id: categoryId,
      job_type: jobType,
      level,
      location,
      salary_min: salaryMin ? Number(salaryMin) : 0,
      salary_max: salaryMax ? Number(salaryMax) : 0,
      deadline: deadline || undefined,
      description,
      requirements,
    };

    if (isAdmin && companyId) {
      payload.company_id = companyId;
    }

    try {
      setLoading(true);
      if (isEditMode && id) {
        await jobService.updateJob(id, payload);
        toast.success('Cập nhật tin tuyển dụng thành công!');
      } else {
        await jobService.createJob(payload);
        toast.success(
          isAdmin
            ? 'Đăng tin tuyển dụng thành công! Tin đã được xuất bản ngay.'
            : 'Đăng tin tuyển dụng thành công! Tin đang chờ Admin xét duyệt.'
        );
      }
      navigate('/employer/jobs');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Có lỗi xảy ra khi lưu tin.');
    } finally {
      setLoading(false);
    }
  };

  const handleAIAssist = async (mode: 'generate' | 'rewrite' | 'skills') => {
    if (!title.trim() && !description.trim()) {
      toast.error('Vui lòng nhập tiêu đề công việc trước khi dùng Trợ lý AI.');
      return;
    }
    setAiError(null);
    const catName = categories.find((c) => c.id === categoryId)?.name || '';
    try {
      setAiLoadingMode(mode);
      const res = await aiService.employerJobAssistant({
        mode,
        title: title.trim(),
        category: catName,
        level,
        location,
        jobType,
        description,
        requirements,
        keywords: aiKeywords.trim(),
      });
      if (mode !== 'skills') {
        if (res.description) setDescription(res.description);
        if (res.requirements) setRequirements(res.requirements);
      }
      if (res.suggestedSkills && res.suggestedSkills.length > 0) {
        setSuggestedSkills(res.suggestedSkills);
      }
      toast.success(
        mode === 'generate'
          ? 'AI đã tạo xong mô tả và yêu cầu công việc!'
          : mode === 'rewrite'
          ? 'AI đã viết lại nội dung tuyển dụng chuyên nghiệp hơn!'
          : 'AI đã gợi ý các kỹ năng cốt lõi cho vị trí này!'
      );
    } catch (err: any) {
      setAiError(err.message || 'Không thể kết nối AI Assistant.');
      toast.error(err.message || 'Không thể kết nối AI Assistant.');
    } finally {
      setAiLoadingMode(null);
    }
  };

  const handleAppendSkill = (skill: string) => {
    if (requirements.toLowerCase().includes(skill.toLowerCase())) return;
    setRequirements((prev) =>
      prev.trim() ? `${prev.trim()}\n- Thành thạo ${skill}` : `- Thành thạo ${skill}`
    );
  };

  if (initialLoading) {
    return (
      <div className="flex justify-center py-20">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white">
          {isEditMode ? 'Chỉnh sửa tin tuyển dụng' : 'Tạo tin tuyển dụng mới'}
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          {isEditMode
            ? 'Cập nhật thông tin vị trí tuyển dụng để phù hợp hơn với nhu cầu doanh nghiệp.'
            : 'Điền thông tin chi tiết về vị trí cần tuyển để tiếp cận đúng các ứng viên tiềm năng nhất.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Main Details Card */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
          <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-primary-600" />
            <span>Thông tin vị trí tuyển dụng</span>
          </h2>

          {isAdmin && companies.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                Công ty tuyển dụng (Quyền Admin) *
              </label>
              <select
                value={companyId}
                onChange={(e) => setCompanyId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
              >
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.company_name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
              Tiêu đề công việc *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Senior React Developer / UI-UX Designer"
              className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                Ngành nghề / Lĩnh vực *
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                Địa điểm làm việc *
              </label>
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
              >
                {location && !PRESET_LOCATIONS.includes(location) && (
                  <option value={location}>{location}</option>
                )}
                <option value="Hà Nội">Hà Nội</option>
                <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
                <option value="Đà Nẵng">Đà Nẵng</option>
                <option value="Cần Thơ">Cần Thơ</option>
                <option value="Remote">Làm việc từ xa (Remote)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                Hình thức làm việc
              </label>
              <select
                value={jobType}
                onChange={(e) => setJobType(e.target.value as JobType)}
                className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
              >
                <option value="full-time">Toàn thời gian (Full-time)</option>
                <option value="part-time">Bán thời gian (Part-time)</option>
                <option value="remote">Làm việc từ xa (Remote)</option>
                <option value="contract">Hợp đồng dự án</option>
                <option value="internship">Thực tập sinh</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                Cấp bậc yêu cầu
              </label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value as JobLevel)}
                className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
              >
                <option value="intern">Intern / Sinh viên</option>
                <option value="junior">Junior (1-2 năm)</option>
                <option value="middle">Middle (2-4 năm)</option>
                <option value="senior">Senior (4+ năm)</option>
                <option value="lead">Lead / Tech Lead</option>
                <option value="manager">Manager / Quản lý</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                Mức lương tối thiểu (VNĐ)
              </label>
              <input
                type="number"
                placeholder="15000000"
                value={salaryMin}
                onChange={(e) => setSalaryMin(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                Mức lương tối đa (VNĐ)
              </label>
              <input
                type="number"
                placeholder="30000000"
                value={salaryMax}
                onChange={(e) => setSalaryMax(e.target.value === '' ? '' : Number(e.target.value))}
                className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
                Hạn nộp hồ sơ
              </label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
              />
            </div>
          </div>
        </div>

        {/* Content Card */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary-600" />
              <span>Mô tả và Yêu cầu chi tiết</span>
            </h2>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Hỗ trợ soạn thảo bằng AI</span>
            </span>
          </div>

          {/* AI Assistant Toolbar */}
          <div className="p-4 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200/70 dark:border-indigo-800/50 space-y-3">
            <div className="flex flex-col md:flex-row gap-2">
              <input
                id="ai-jd-keywords"
                type="text"
                value={aiKeywords}
                onChange={(e) => setAiKeywords(e.target.value)}
                placeholder="Gợi ý thêm cho AI (VD: React, Docker, team 10 người, thưởng tháng 13...)"
                className="flex-1 px-3 py-2 text-xs bg-white dark:bg-gray-900 border border-indigo-200 dark:border-indigo-800 rounded-xl outline-none text-gray-800 dark:text-gray-200"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={Boolean(aiLoadingMode)}
                  onClick={() => handleAIAssist('generate')}
                  className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  {aiLoadingMode === 'generate' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>Tạo mô tả AI</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(aiLoadingMode)}
                  onClick={() => handleAIAssist('rewrite')}
                  className="px-3 py-2 rounded-xl bg-white dark:bg-gray-900 border border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  {aiLoadingMode === 'rewrite' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>Viết lại chuyên nghiệp</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(aiLoadingMode)}
                  onClick={() => handleAIAssist('skills')}
                  className="px-3 py-2 rounded-xl bg-white dark:bg-gray-900 border border-indigo-300 dark:border-indigo-700 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  {aiLoadingMode === 'skills' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>Gợi ý kỹ năng</span>
                </button>
              </div>
            </div>

            {aiError && (
              <p className="text-xs text-red-600 dark:text-red-400">{aiError}</p>
            )}

            {suggestedSkills.length > 0 && (
              <div className="pt-1 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                  Kỹ năng AI gợi ý (bấm để thêm vào yêu cầu):
                </span>
                {suggestedSkills.map((skill) => (
                  <button
                    key={skill}
                    type="button"
                    onClick={() => handleAppendSkill(skill)}
                    className="px-2.5 py-1 rounded-lg bg-white dark:bg-gray-900 border border-indigo-200 dark:border-indigo-700 text-[11px] font-medium text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{skill}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
              Mô tả công việc (Job Description) *
            </label>
            <textarea
              required
              rows={6}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Chi tiết trách nhiệm, công việc hàng ngày, quyền lợi được hưởng..."
              className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider mb-1.5">
              Yêu cầu ứng viên (Requirements)
            </label>
            <textarea
              rows={5}
              value={requirements}
              onChange={(e) => setRequirements(e.target.value)}
              placeholder="Kỹ năng, kinh nghiệm chuyên môn, bằng cấp hoặc chứng chỉ cần thiết..."
              className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={() => navigate('/employer/jobs')}
            className="px-6 py-3 rounded-xl border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-8 py-3 bg-primary-600 hover:bg-primary-700 text-white font-semibold text-xs rounded-xl shadow-lg shadow-primary-500/25 flex items-center gap-2 transition-all"
          >
            {loading ? <Spinner size="sm" /> : isEditMode ? <Save className="w-4 h-4" /> : <Send className="w-4 h-4" />}
            <span>{isEditMode ? 'Lưu thay đổi' : 'Đăng tin tuyển dụng'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};

export default PostJobPage;
