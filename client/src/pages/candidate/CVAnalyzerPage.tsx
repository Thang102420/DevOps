import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  FileSearch,
  Upload,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Lightbulb,
  Target,
  Award,
  Briefcase,
  History,
  Loader2,
  FileText,
} from 'lucide-react';
import { AIConfigStatus, AICVAnalysisRecord, Job } from '@/types';
import { aiService } from '@/services/aiService';
import { jobService } from '@/services/jobService';
import useAuthStore from '@/store/authStore';
import AIConfigAlert from '@/components/ai/AIConfigAlert';
import toast from 'react-hot-toast';

const CVAnalyzerPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const preselectedJobId = searchParams.get('jobId') || '';
  const { profile } = useAuthStore();

  const [status, setStatus] = useState<AIConfigStatus | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [history, setHistory] = useState<AICVAnalysisRecord[]>([]);

  const [useProfileCV, setUseProfileCV] = useState<boolean>(Boolean(profile?.cv_url));
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [targetJobId, setTargetJobId] = useState(preselectedJobId);
  const [consentConfirmed, setConsentConfirmed] = useState(false);

  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeRecord, setActiveRecord] = useState<AICVAnalysisRecord | null>(null);

  useEffect(() => {
    setUseProfileCV(Boolean(profile?.cv_url));
  }, [profile?.cv_url]);

  useEffect(() => {
    aiService.getStatus().then(setStatus).catch(() => {});
    jobService
      .getJobs({ limit: 50 })
      .then((res) => setJobs(res.data || []))
      .catch(() => {});
    aiService
      .getCVAnalyses()
      .then((res) => {
        const list = res.data || [];
        setHistory(list);
        if (list.length > 0 && !activeRecord) {
          setActiveRecord(list[0]);
        }
      })
      .catch(() => {});
  }, []);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!consentConfirmed) {
      toast.error('Vui lòng xác nhận đồng ý gửi nội dung CV tới dịch vụ AI.');
      return;
    }

    if (!useProfileCV && !cvFile) {
      toast.error('Vui lòng chọn file CV (PDF, DOCX, JPG, PNG tối đa 10MB).');
      return;
    }

    if (useProfileCV && !profile?.cv_url) {
      toast.error('Hồ sơ của bạn chưa có CV đính kèm. Vui lòng tải lên file mới.');
      return;
    }

    const formData = new FormData();
    formData.append('consentConfirmed', 'true');
    formData.append('useProfileCV', String(useProfileCV));
    if (targetJobId) formData.append('targetJobId', targetJobId);
    if (!useProfileCV && cvFile) {
      formData.append('cv_file', cvFile);
    }

    try {
      setAnalyzing(true);
      const record = await aiService.analyzeCV(formData);
      setActiveRecord(record);
      setHistory((prev) => [record, ...prev]);
      toast.success('AI đã phân tích CV thành công (CV gốc vẫn được giữ nguyên)!');
    } catch (err: any) {
      setError(err.message || 'Không thể phân tích CV lúc này.');
      toast.error(err.message || 'Không thể phân tích CV lúc này.');
    } finally {
      setAnalyzing(false);
    }
  };

  const analysis = activeRecord?.analysis;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 space-y-8">
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-bold mb-2">
          <FileSearch className="w-3.5 h-3.5" />
          <span>AI CV Analyzer & JD Matching</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
          AI Phân tích & Đánh giá CV
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
          Trích xuất kỹ năng, chấm điểm mức độ hoàn thiện và đối chiếu CV với mô tả công việc thực tế. CV gốc của bạn không bao giờ bị ghi đè.
        </p>
      </div>

      <AIConfigAlert status={status} error={error} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Upload & Configuration + History */}
        <div className="lg:col-span-4 space-y-6">
          <form
            onSubmit={handleAnalyze}
            className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm space-y-5"
          >
            <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Upload className="w-4 h-4 text-primary-600" />
              <span>Nguồn CV phân tích</span>
            </h2>

            <div className="space-y-2.5 text-xs">
              {profile?.cv_url && (
                <label className="flex items-center gap-2.5 p-3 rounded-xl border border-gray-200 dark:border-gray-700 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/60">
                  <input
                    type="radio"
                    name="cv_source"
                    checked={useProfileCV}
                    onChange={() => setUseProfileCV(true)}
                  />
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">Dùng CV hiện có trong hồ sơ</p>
                    <p className="text-[11px] text-gray-500">Chỉ đọc để phân tích, không thay đổi file gốc</p>
                  </div>
                </label>
              )}

              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-gray-200 dark:border-gray-700 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/60">
                <input
                  type="radio"
                  name="cv_source"
                  checked={!useProfileCV}
                  onChange={() => setUseProfileCV(false)}
                />
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white">Tải lên file CV để phân tích</p>
                  <p className="text-[11px] text-gray-500">PDF, DOC, DOCX, PNG, JPG (tối đa 10MB)</p>
                </div>
              </label>

              {!useProfileCV && (
                <div className="pt-1">
                  <input
                    id="ai-cv-file"
                    type="file"
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                    onChange={(e) => setCvFile(e.target.files?.[0] || null)}
                    className="block w-full text-xs text-gray-600 dark:text-gray-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
                  />
                </div>
              )}
            </div>

            <div>
              <label htmlFor="ai-target-job" className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">
                So sánh với tin tuyển dụng (Tùy chọn)
              </label>
              <select
                id="ai-target-job"
                value={targetJobId}
                onChange={(e) => setTargetJobId(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
              >
                <option value="">-- Chỉ phân tích CV tổng quát --</option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title} ({j.company_name})
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-start gap-2 text-[11px] text-gray-600 dark:text-gray-400 cursor-pointer p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-800/40">
              <input
                type="checkbox"
                checked={consentConfirmed}
                onChange={(e) => setConsentConfirmed(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded text-primary-600"
              />
              <span>
                Tôi xác nhận cho phép gửi nội dung CV (email & số điện thoại sẽ được hệ thống ẩn tự động) tới dịch vụ AI bên ngoài để phân tích.
              </span>
            </label>

            <button
              type="submit"
              disabled={analyzing}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-primary-600 to-indigo-600 hover:from-primary-700 hover:to-indigo-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-primary-500/20 disabled:opacity-60"
            >
              {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              <span>{analyzing ? 'AI đang đọc & phân tích CV...' : 'Bắt đầu phân tích CV'}</span>
            </button>
          </form>

          {/* Past Analyses */}
          {history.length > 0 && (
            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-5 shadow-sm space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                <History className="w-4 h-4" />
                <span>Lịch sử phân tích gần đây</span>
              </h3>
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {history.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveRecord(item)}
                    className={`w-full text-left p-3 rounded-xl border text-xs transition-colors ${
                      activeRecord?.id === item.id
                        ? 'bg-primary-50 dark:bg-primary-950/40 border-primary-300 dark:border-primary-700'
                        : 'bg-gray-50 dark:bg-gray-800/50 border-gray-100 dark:border-gray-800 hover:border-primary-200'
                    }`}
                  >
                    <p className="font-bold text-gray-900 dark:text-white truncate">{item.source_file_name || 'CV Hồ sơ'}</p>
                    {item.job_title && (
                      <p className="text-[11px] text-indigo-600 dark:text-indigo-400 truncate">
                        So khớp: {item.job_title}
                      </p>
                    )}
                    <div className="flex items-center justify-between text-[10px] text-gray-400 mt-1">
                      <span>Điểm CV: {item.analysis?.completenessScore ?? 0}/100</span>
                      <span>{new Date(item.created_at).toLocaleDateString('vi-VN')}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Analysis Results */}
        <div className="lg:col-span-8 space-y-6">
          {!analysis ? (
            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-12 text-center space-y-3">
              <FileText className="w-12 h-12 text-gray-300 mx-auto" />
              <h3 className="text-base font-bold text-gray-800 dark:text-gray-200">
                Chưa có kết quả phân tích CV
              </h3>
              <p className="text-xs text-gray-500 max-w-md mx-auto">
                Hãy tải lên CV hoặc sử dụng CV trong hồ sơ cá nhân ở cột bên trái để AI trích xuất kỹ năng, chấm điểm và gợi ý chỉnh sửa chi tiết.
              </p>
            </div>
          ) : (
            <>
              {/* Score Overview */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-5 shadow-sm">
                  <p className="text-xs font-semibold text-gray-500 uppercase">Mức độ đầy đủ CV</p>
                  <div className="flex items-end gap-2 mt-2">
                    <span className="text-3xl font-black text-primary-600 dark:text-primary-400">
                      {analysis.completenessScore}
                    </span>
                    <span className="text-sm text-gray-400 mb-1">/ 100 điểm</span>
                  </div>
                  <div className="w-full h-2.5 bg-gray-100 dark:bg-gray-800 rounded-full mt-3 overflow-hidden">
                    <div
                      className="h-full bg-primary-600 rounded-full"
                      style={{ width: `${Math.min(100, Math.max(0, analysis.completenessScore))}%` }}
                    />
                  </div>
                </div>

                {analysis.jobComparison && (
                  <div className="bg-white dark:bg-gray-900 border border-indigo-200 dark:border-indigo-800/60 rounded-2xl p-5 shadow-sm">
                    <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase flex items-center gap-1">
                      <Target className="w-3.5 h-3.5" />
                      <span>Độ phù hợp với JD mục tiêu</span>
                    </p>
                    <div className="flex items-end gap-2 mt-2">
                      <span className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
                        {analysis.jobComparison.matchScore}%
                      </span>
                      <span className="text-xs text-gray-500 mb-1 truncate">{activeRecord?.job_title}</span>
                    </div>
                    <div className="w-full h-2.5 bg-gray-100 dark:bg-gray-800 rounded-full mt-3 overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{ width: `${Math.min(100, Math.max(0, analysis.jobComparison.matchScore))}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Summary + Extracted Skills & Experience */}
              <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm space-y-5">
                <div>
                  <h3 className="font-bold text-sm text-gray-900 dark:text-white mb-2">Tóm tắt hồ sơ nhận diện</h3>
                  <p className="text-xs sm:text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                    {analysis.summary}
                  </p>
                </div>

                <div>
                  <h4 className="font-bold text-xs uppercase tracking-wider text-gray-500 flex items-center gap-1.5 mb-2.5">
                    <Award className="w-4 h-4 text-primary-600" />
                    <span>Kỹ năng AI nhận diện từ CV ({analysis.extractedSkills?.length || 0})</span>
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {(analysis.extractedSkills || []).map((skill) => (
                      <span
                        key={skill}
                        className="px-3 py-1 rounded-xl bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 text-xs font-semibold border border-primary-200/50 dark:border-primary-800/50"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                {analysis.extractedExperience && analysis.extractedExperience.length > 0 && (
                  <div>
                    <h4 className="font-bold text-xs uppercase tracking-wider text-gray-500 flex items-center gap-1.5 mb-2.5">
                      <Briefcase className="w-4 h-4 text-indigo-600" />
                      <span>Kinh nghiệm & Dự án trích xuất</span>
                    </h4>
                    <ul className="space-y-2 text-xs sm:text-sm text-gray-700 dark:text-gray-300">
                      {analysis.extractedExperience.map((exp, i) => (
                        <li key={i} className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800/60">
                          {exp}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Strengths vs Weaknesses */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm space-y-3">
                  <h3 className="font-bold text-sm text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Điểm mạnh nổi bật</span>
                  </h3>
                  <ul className="space-y-2 text-xs sm:text-sm text-gray-700 dark:text-gray-300">
                    {(analysis.strengths || []).map((s, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-2 flex-shrink-0" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm space-y-3">
                  <h3 className="font-bold text-sm text-amber-600 dark:text-amber-400 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Điểm cần cải thiện</span>
                  </h3>
                  <ul className="space-y-2 text-xs sm:text-sm text-gray-700 dark:text-gray-300">
                    {(analysis.weaknesses || []).map((w, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-2 flex-shrink-0" />
                        <span>{w}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Suggestions & Job Comparison */}
              <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm space-y-4">
                <h3 className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-amber-500" />
                  <span>Đề xuất chỉnh sửa nâng cao chất lượng CV</span>
                </h3>
                <ul className="space-y-2 text-xs sm:text-sm text-gray-700 dark:text-gray-300">
                  {(analysis.improvementSuggestions || []).map((tip, i) => (
                    <li key={i} className="p-3 rounded-xl bg-amber-50/40 dark:bg-amber-950/20">
                      {tip}
                    </li>
                  ))}
                </ul>

                {analysis.jobComparison && (
                  <div className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-3">
                    <h4 className="font-bold text-sm text-indigo-700 dark:text-indigo-400">
                      Chi tiết đối chiếu với yêu cầu công việc
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="p-4 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 space-y-1.5">
                        <p className="font-bold text-emerald-700 dark:text-emerald-400">Yêu cầu đã đáp ứng:</p>
                        {(analysis.jobComparison.matchedRequirements || []).map((m, i) => (
                          <p key={i}>• {m}</p>
                        ))}
                      </div>
                      <div className="p-4 rounded-xl bg-red-50/60 dark:bg-red-950/20 space-y-1.5">
                        <p className="font-bold text-red-700 dark:text-red-400">Yêu cầu còn thiếu / mờ nhạt:</p>
                        {(analysis.jobComparison.missingRequirements || []).map((m, i) => (
                          <p key={i}>• {m}</p>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default CVAnalyzerPage;
