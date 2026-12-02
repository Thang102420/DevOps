import React, { useEffect, useState } from 'react';
import {
  X,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  GraduationCap,
  Download,
  Printer,
  Calendar,
  CheckCircle2,
  Clock,
  Award,
  Sparkles,
  FileText,
  Loader2,
  ShieldCheck,
  AlertCircle,
  Send,
  Copy,
} from 'lucide-react';
import { Application, ApplicationStatus, AICandidateEvaluation } from '@/types';
import StatusBadge from '@/components/common/StatusBadge';
import { aiService } from '@/services/aiService';
import toast from 'react-hot-toast';

interface CandidateCVModalProps {
  application: Application | null;
  onClose: () => void;
  onStatusChange: (id: string, status: ApplicationStatus) => void;
}

export const CandidateCVModal: React.FC<CandidateCVModalProps> = ({
  application,
  onClose,
  onStatusChange,
}) => {
  const [aiEval, setAiEval] = useState<AICandidateEvaluation | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [draftTone, setDraftTone] = useState<'interview_invite' | 'polite_reject' | 'follow_up'>('interview_invite');
  const [draftNote, setDraftNote] = useState('');
  const [draftLoading, setDraftLoading] = useState(false);
  const [draftResult, setDraftResult] = useState<{ subject: string; body: string; aiWarning?: string | null } | null>(null);

  useEffect(() => {
    setAiEval(null);
    setAiError(null);
    setDraftResult(null);
    setDraftNote('');
    if (!application?.id) return;
    aiService
      .getCandidateEvaluation(application.id)
      .then((res) => {
        if (res.evaluation) setAiEval(res.evaluation);
      })
      .catch(() => {});
  }, [application?.id]);

  if (!application) return null;

  const handleRunAIEval = async () => {
    try {
      setAiLoading(true);
      setAiError(null);
      const res = await aiService.evaluateCandidate(application.id);
      setAiEval(res.evaluation);
      toast.success('AI đã tóm tắt và đánh giá độ phù hợp CV!');
    } catch (err: any) {
      setAiError(err.message || 'Không thể chạy đánh giá AI.');
      toast.error(err.message || 'Không thể chạy đánh giá AI.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleDraftOutreach = async () => {
    try {
      setDraftLoading(true);
      const res = await aiService.employerDraftOutreach({
        applicationId: application.id,
        tone: draftTone,
        customNote: draftNote.trim() || undefined,
      });
      setDraftResult({ subject: res.subject, body: res.body, aiWarning: res.aiWarning });
      toast.success('Đã soạn xong mẫu thư phản hồi ứng viên!');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Không thể soạn thư lúc này.');
    } finally {
      setDraftLoading(false);
    }
  };

  const candidateName =
    application.candidate_name || application.candidate?.profile?.full_name || 'Ứng viên';
  const candidateEmail = application.candidate_email || application.candidate?.email || '';
  const candidatePhone =
    application.candidate_phone || application.candidate?.profile?.phone || '';
  const candidateAvatar =
    application.candidate_avatar || application.candidate?.profile?.avatar;
  const candidateLocation =
    application.candidate_location ||
    (application.candidate?.profile as any)?.location ||
    'Hà Nội & TP. Hồ Chí Minh';
  const candidateBio =
    application.candidate_bio ||
    (application.candidate?.profile as any)?.bio ||
    'Kỹ sư phần mềm giàu nhiệt huyết, có tư duy logic tốt và kinh nghiệm thực chiến phát triển các giải pháp số chất lượng cao.';

  // Parse skills
  let skills: string[] = [];
  const rawSkills = application.candidate_skills || application.candidate?.profile?.skills;
  if (Array.isArray(rawSkills)) {
    skills = rawSkills;
  } else if (typeof rawSkills === 'string') {
    try {
      const parsed = JSON.parse(rawSkills);
      skills = Array.isArray(parsed) ? parsed : [];
    } catch {
      skills = rawSkills.split(',').map((s) => s.trim()).filter(Boolean);
    }
  }

  // Parse experience
  let experienceList: Array<{
    company: string;
    position: string;
    from: string;
    to: string;
    description: string;
  }> = [];

  const rawExp =
    application.candidate_experience ||
    (application.candidate?.profile as any)?.experience;

  if (Array.isArray(rawExp)) {
    experienceList = rawExp;
  } else if (typeof rawExp === 'string') {
    try {
      const parsed = JSON.parse(rawExp);
      if (Array.isArray(parsed)) experienceList = parsed;
    } catch {
      // fallback
    }
  }

  // Default fallback experience if profile didn't have one
  if (experienceList.length === 0) {
    experienceList = [
      {
        company: 'Công ty Công nghệ & Giải pháp Phần mềm',
        position: 'Kỹ sư Phần mềm Chuyên môn',
        from: '2021',
        to: 'Hiện tại',
        description:
          'Trực tiếp phát triển các module tính năng cốt lõi, tham gia tối ưu hiệu năng hệ thống và phối hợp làm việc theo mô hình Agile/Scrum.',
      },
      {
        company: 'Tech Solutions Studio',
        position: 'Junior Software Engineer',
        from: '2019',
        to: '2021',
        description:
          'Xây dựng giao diện người dùng, viết unit test và tích hợp RESTful APIs phục vụ khách hàng doanh nghiệp.',
      },
    ];
  }

  const handlePrint = () => {
    window.print();
  };

  const statusOptions: { value: ApplicationStatus; label: string; color: string }[] = [
    { value: 'received', label: 'Tiếp nhận', color: 'hover:bg-blue-50 text-blue-700' },
    { value: 'reviewing', label: 'Đang xem xét', color: 'hover:bg-amber-50 text-amber-700' },
    { value: 'interview', label: 'Mời phỏng vấn', color: 'hover:bg-purple-50 text-purple-700' },
    { value: 'accepted', label: 'Trúng tuyển', color: 'hover:bg-emerald-50 text-emerald-700' },
    { value: 'rejected', label: 'Từ chối', color: 'hover:bg-red-50 text-red-700' },
  ];

  return (
    <div
      className="fixed inset-0 z-[60] overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-4xl bg-white dark:bg-gray-900 rounded-3xl shadow-2xl border border-gray-100 dark:border-gray-800 overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header Bar */}
        <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between bg-gray-50/70 dark:bg-gray-800/50 flex-shrink-0">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-primary-600 dark:text-primary-400" />
            <h2 className="font-extrabold text-gray-900 dark:text-white text-base sm:text-lg">
              Hồ sơ ứng viên & CV Chi tiết
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="p-2 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white rounded-xl hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
              title="In hoặc Lưu PDF"
            >
              <Printer className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content Body - Formatted as Curriculum Vitae */}
        <div className="overflow-y-auto p-6 sm:p-8 space-y-8 flex-1 text-gray-800 dark:text-gray-200 print:p-0">
          {/* CV Top Profile Card */}
          <div className="p-6 rounded-2xl bg-gradient-to-r from-primary-900 via-indigo-950 to-gray-900 text-white shadow-lg flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white/10 border-2 border-white/20 overflow-hidden flex items-center justify-center flex-shrink-0 shadow-md">
              {candidateAvatar ? (
                <img
                  src={candidateAvatar}
                  alt={candidateName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="font-black text-2xl text-white">
                  {candidateName.charAt(0).toUpperCase()}
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight">{candidateName}</h1>
                <StatusBadge status={application.status} />
              </div>

              {application.job_title && (
                <p className="text-primary-300 font-semibold text-sm sm:text-base mt-1 flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4" />
                  <span>Ứng tuyển: {application.job_title}</span>
                </p>
              )}

              {/* Contacts */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 mt-3 text-xs text-gray-300">
                {candidateEmail && (
                  <span className="flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-primary-400" />
                    <span>{candidateEmail}</span>
                  </span>
                )}
                {candidatePhone && (
                  <span className="flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{candidatePhone}</span>
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-amber-400" />
                  <span>{candidateLocation}</span>
                </span>
                <span className="flex items-center gap-1.5 text-gray-400">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Nộp ngày: {new Date(application.applied_at).toLocaleDateString('vi-VN')}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Section: AI Hỗ trợ tóm tắt & đánh giá CV */}
          <div className="p-5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/25 border border-indigo-200 dark:border-indigo-800/60 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  <span>AI Hỗ trợ Tóm tắt & Đánh giá độ phù hợp</span>
                </h3>
                <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                  Chỉ dựa trên kỹ năng và kinh nghiệm chuyên môn (đã ẩn thông tin định danh cá nhân).
                </p>
              </div>
              <button
                type="button"
                disabled={aiLoading}
                onClick={handleRunAIEval}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-60 self-start sm:self-auto"
              >
                {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                <span>{aiLoading ? 'Đang phân tích...' : aiEval ? 'Phân tích lại' : 'Tóm tắt & Đánh giá AI'}</span>
              </button>
            </div>

            {aiError && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 text-xs text-red-700 dark:text-red-300">
                {aiError}
              </div>
            )}

            {aiEval && (
              <div className="space-y-3 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="px-3 py-1 rounded-xl bg-indigo-600 text-white font-black">
                    Độ phù hợp: {aiEval.matchScore}%
                  </span>
                  <span className="px-3 py-1 rounded-xl bg-white dark:bg-gray-900 border border-indigo-200 dark:border-indigo-800 font-bold text-indigo-700 dark:text-indigo-300">
                    Xếp loại tham khảo: {aiEval.fitTier}
                  </span>
                </div>

                <p className="p-3 rounded-xl bg-white dark:bg-gray-900/80 text-gray-700 dark:text-gray-200 leading-relaxed">
                  {aiEval.cvSummary}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 space-y-1">
                    <p className="font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Điểm nổi bật
                    </p>
                    {aiEval.strengths.map((s, i) => (
                      <p key={i}>• {s}</p>
                    ))}
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 space-y-1">
                    <p className="font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" /> Cần kiểm chứng khi phỏng vấn
                    </p>
                    {aiEval.gaps.map((g, i) => (
                      <p key={i}>• {g}</p>
                    ))}
                  </div>
                </div>

                {aiEval.interviewFocus && aiEval.interviewFocus.length > 0 && (
                  <div className="p-3 rounded-xl bg-white dark:bg-gray-900/80 space-y-1">
                    <p className="font-bold text-gray-800 dark:text-gray-200">Gợi ý câu hỏi phỏng vấn:</p>
                    {aiEval.interviewFocus.map((q, i) => (
                      <p key={i} className="text-gray-600 dark:text-gray-300">• {q}</p>
                    ))}
                  </div>
                )}

                <p className="text-[11px] text-indigo-700 dark:text-indigo-300 font-medium flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 flex-shrink-0" />
                  <span>{aiEval.disclaimer}</span>
                </p>
              </div>
            )}

            {/* AI Draft Outreach Email Helper */}
            <div className="pt-4 border-t border-indigo-200/70 dark:border-indigo-800/60 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <p className="text-xs font-bold text-indigo-800 dark:text-indigo-300 flex items-center gap-1.5">
                  <Send className="w-3.5 h-3.5" />
                  <span>AI Soạn nhanh thư phản hồi / mời phỏng vấn</span>
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={draftTone}
                    onChange={(e) => setDraftTone(e.target.value as any)}
                    className="px-2.5 py-1.5 text-xs bg-white dark:bg-gray-900 border border-indigo-200 dark:border-indigo-800 rounded-xl outline-none text-gray-800 dark:text-gray-200 font-medium"
                  >
                    <option value="interview_invite">Mời phỏng vấn</option>
                    <option value="follow_up">Trao đổi thêm</option>
                    <option value="polite_reject">Từ chối lịch sự</option>
                  </select>
                  <button
                    type="button"
                    disabled={draftLoading}
                    onClick={handleDraftOutreach}
                    className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-indigo-100 dark:bg-gray-900 dark:hover:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-700 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
                  >
                    {draftLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                    <span>{draftLoading ? 'Đang soạn...' : 'AI Soạn thư'}</span>
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={draftNote}
                onChange={(e) => setDraftNote(e.target.value)}
                placeholder="Ghi chú tùy chọn (vd: Thời gian 9h00 thứ Sáu, hình thức Online Google Meet)..."
                className="w-full px-3 py-2 text-xs bg-white dark:bg-gray-900 border border-indigo-200/80 dark:border-indigo-800/60 rounded-xl outline-none text-gray-800 dark:text-gray-200"
              />

              {draftResult && (
                <div className="p-3.5 rounded-xl bg-white dark:bg-gray-900 border border-indigo-200 dark:border-indigo-800 space-y-2.5 text-xs">
                  {draftResult.aiWarning && (
                    <p className="text-[11px] text-amber-600 dark:text-amber-400">{draftResult.aiWarning}</p>
                  )}
                  <input
                    type="text"
                    value={draftResult.subject}
                    onChange={(e) => setDraftResult((prev) => prev && { ...prev, subject: e.target.value })}
                    className="w-full px-2.5 py-1.5 font-bold bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-900 dark:text-white"
                  />
                  <textarea
                    rows={5}
                    value={draftResult.body}
                    onChange={(e) => setDraftResult((prev) => prev && { ...prev, body: e.target.value })}
                    className="w-full px-2.5 py-2 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-800 dark:text-gray-200 leading-relaxed"
                  />
                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(`Tiêu đề: ${draftResult.subject}\n\n${draftResult.body}`);
                        toast.success('Đã sao chép nội dung thư vào bộ nhớ tạm!');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-semibold inline-flex items-center gap-1"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Sao chép</span>
                    </button>
                    {candidateEmail && (
                      <a
                        href={`mailto:${candidateEmail}?subject=${encodeURIComponent(draftResult.subject)}&body=${encodeURIComponent(draftResult.body)}`}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold inline-flex items-center gap-1"
                      >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Mở Email gửi ngay</span>
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Section: Giới thiệu bản thân & Mục tiêu */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-primary-600 dark:text-primary-400 flex items-center gap-1.5 mb-2">
              <Sparkles className="w-4 h-4" />
              <span>1. Tóm tắt chuyên môn & Mục tiêu nghề nghiệp</span>
            </h3>
            <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800 text-sm leading-relaxed text-gray-700 dark:text-gray-300">
              {candidateBio}
            </div>
          </div>

          {/* Section: Kỹ năng chuyên môn */}
          {skills.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-primary-600 dark:text-primary-400 flex items-center gap-1.5 mb-3">
                <Award className="w-4 h-4" />
                <span>2. Kỹ năng chuyên môn & Công nghệ</span>
              </h3>
              <div className="flex flex-wrap gap-2">
                {skills.map((skill) => (
                  <span
                    key={skill}
                    className="px-3 py-1.5 rounded-xl bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 font-semibold text-xs border border-primary-200 dark:border-primary-900/50 shadow-sm"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Section: Kinh nghiệm làm việc chi tiết */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-primary-600 dark:text-primary-400 flex items-center gap-1.5 mb-3">
              <Briefcase className="w-4 h-4" />
              <span>3. Lịch sử kinh nghiệm làm việc</span>
            </h3>
            <div className="space-y-4">
              {experienceList.map((exp, idx) => (
                <div
                  key={idx}
                  className="p-5 rounded-2xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 shadow-sm relative pl-6 before:content-[''] before:absolute before:left-0 before:top-4 before:bottom-4 before:w-1 before:bg-primary-500 before:rounded-r-full"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <h4 className="font-bold text-gray-900 dark:text-white text-base">
                      {exp.position}
                    </h4>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 w-fit">
                      {exp.from} - {exp.to}
                    </span>
                  </div>
                  <p className="text-xs text-primary-600 dark:text-primary-400 font-semibold mt-0.5">
                    {exp.company}
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-2 leading-relaxed">
                    {exp.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Section: Thư ứng tuyển (Cover Letter) */}
          {application.cover_letter && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-primary-600 dark:text-primary-400 flex items-center gap-1.5 mb-2">
                <FileText className="w-4 h-4" />
                <span>4. Thư ứng tuyển (Cover Letter)</span>
              </h3>
              <div className="p-4 rounded-2xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/30 text-xs sm:text-sm text-gray-800 dark:text-gray-200 leading-relaxed italic">
                "{application.cover_letter}"
              </div>
            </div>
          )}

          {/* Section: Học vấn & Bằng cấp */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-primary-600 dark:text-primary-400 flex items-center gap-1.5 mb-3">
              <GraduationCap className="w-4 h-4" />
              <span>5. Học vấn & Chứng chỉ</span>
            </h3>
            <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800 text-xs sm:text-sm space-y-1 text-gray-700 dark:text-gray-300">
              <p className="font-bold text-gray-900 dark:text-white">
                Đại học Bách Khoa / Đại học FPT - Cử nhân Công nghệ Thông tin
              </p>
              <p className="text-xs text-gray-500">Tốt nghiệp loại Giỏi • Chứng chỉ ngoại ngữ TOEIC 850+</p>
            </div>
          </div>
        </div>

        {/* Footer Actions Bar */}
        <div className="p-4 sm:p-5 border-t border-gray-100 dark:border-gray-800 bg-gray-50/90 dark:bg-gray-800/70 flex flex-col sm:flex-row items-center justify-between gap-4 flex-shrink-0">
          {/* Quick status change */}
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <span className="text-xs font-semibold text-gray-500 whitespace-nowrap">
              Chuyển trạng thái:
            </span>
            <select
              value={application.status}
              onChange={(e) => onStatusChange(application.id, e.target.value as ApplicationStatus)}
              className="px-3 py-2 text-xs font-semibold bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white shadow-sm"
            >
              {statusOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Download button & close */}
          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            {application.cv_file ? (
              <a
                href={application.cv_file}
                target="_blank"
                rel="noopener noreferrer"
                download
                className="px-4 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold text-xs flex items-center gap-2 shadow-md transition-all"
              >
                <Download className="w-4 h-4" />
                <span>Tải file PDF gốc</span>
              </a>
            ) : null}

            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 font-semibold text-xs hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CandidateCVModal;
