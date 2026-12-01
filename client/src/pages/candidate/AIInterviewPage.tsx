import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  Play,
  Send,
  CheckCircle2,
  AlertCircle,
  Lightbulb,
  History,
  Loader2,
  MessageSquare,
} from 'lucide-react';
import { AIConfigStatus, AIInterviewSession, Job } from '@/types';
import { aiService } from '@/services/aiService';
import { jobService } from '@/services/jobService';
import { categoryService } from '@/services/categoryService';
import AIConfigAlert from '@/components/ai/AIConfigAlert';
import toast from 'react-hot-toast';

const LEVELS = [
  { value: 'intern', label: 'Intern / Thực tập sinh' },
  { value: 'junior', label: 'Junior (1 - 2 năm)' },
  { value: 'middle', label: 'Middle (2 - 4 năm)' },
  { value: 'senior', label: 'Senior (4+ năm)' },
  { value: 'lead', label: 'Tech Lead / Trưởng nhóm' },
];

const AIInterviewPage: React.FC = () => {
  const [status, setStatus] = useState<AIConfigStatus | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [sessions, setSessions] = useState<AIInterviewSession[]>([]);

  const [selectedJobId, setSelectedJobId] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [industry, setIndustry] = useState('Công nghệ thông tin');
  const [level, setLevel] = useState('junior');

  const [activeSession, setActiveSession] = useState<AIInterviewSession | null>(null);
  const [currentQIndex, setCurrentQIndex] = useState(1);
  const [answerText, setAnswerText] = useState('');

  const [starting, setStarting] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    aiService.getStatus().then(setStatus).catch(() => {});
    jobService
      .getJobs({ limit: 40 })
      .then((res) => setJobs(res.data || []))
      .catch(() => {});
    categoryService
      .getCategories()
      .then((res: any) => setCategories((res.data || []).map((c: any) => c.name)))
      .catch(() => {});
    aiService
      .listInterviewSessions()
      .then((res) => {
        const list = res.data || [];
        setSessions(list);
        if (list.length > 0) setActiveSession(list[0]);
      })
      .catch(() => {});
  }, []);

  const handleJobPick = (jobId: string) => {
    setSelectedJobId(jobId);
    const matched = jobs.find((j) => j.id === jobId);
    if (matched) {
      setRoleTitle(matched.title);
      if (matched.category_name) setIndustry(matched.category_name);
      if (matched.level) setLevel(matched.level);
    }
  };

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!roleTitle.trim() && !selectedJobId) {
      toast.error('Vui lòng nhập vị trí công việc hoặc chọn tin tuyển dụng.');
      return;
    }

    try {
      setStarting(true);
      const res = await aiService.startInterview({
        roleTitle: roleTitle.trim(),
        industry,
        level,
        jobId: selectedJobId || null,
      });
      setActiveSession(res.session);
      setSessions((prev) => [res.session, ...prev]);
      setCurrentQIndex(1);
      setAnswerText('');
      toast.success('AI đã chuẩn bị bộ câu hỏi phỏng vấn thực tế cho bạn!');
    } catch (err: any) {
      setError(err.message || 'Không thể khởi tạo buổi luyện phỏng vấn.');
      toast.error(err.message || 'Không thể khởi tạo buổi luyện phỏng vấn.');
    } finally {
      setStarting(false);
    }
  };

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession) return;
    if (!answerText.trim()) {
      toast.error('Vui lòng nhập câu trả lời của bạn.');
      return;
    }

    setError(null);
    try {
      setEvaluating(true);
      const res = await aiService.evaluateInterviewAnswer(activeSession.id, {
        questionIndex: currentQIndex,
        answer: answerText.trim(),
      });
      setActiveSession((prev) => (prev ? { ...prev, answers: res.answers } : prev));
      setSessions((prev) =>
        prev.map((s) => (s.id === activeSession.id ? { ...s, answers: res.answers } : s))
      );
      toast.success('AI đã chấm điểm và góp ý câu trả lời của bạn!');
    } catch (err: any) {
      setError(err.message || 'Không thể đánh giá câu trả lời lúc này.');
      toast.error(err.message || 'Không thể đánh giá câu trả lời lúc này.');
    } finally {
      setEvaluating(false);
    }
  };

  const currentQuestion = activeSession?.questions.find((q) => q.index === currentQIndex);
  const currentEvaluation = activeSession?.answers.find((a) => a.questionIndex === currentQIndex);

  useEffect(() => {
    if (currentEvaluation) {
      setAnswerText(currentEvaluation.answer);
    } else {
      setAnswerText('');
    }
  }, [activeSession?.id, currentQIndex]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 space-y-8">
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-bold mb-2">
          <MessageSquare className="w-3.5 h-3.5" />
          <span>AI Interview Simulator</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
          AI Hỗ trợ luyện phỏng vấn
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
          Thực hành trả lời câu hỏi phỏng vấn sát với thực tế và nhận nhận xét chi tiết về nội dung, diễn đạt và kiến thức cần bổ sung.
        </p>
      </div>

      <AIConfigAlert status={status} error={error} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Setup & Session History */}
        <div className="lg:col-span-4 space-y-6">
          <form
            onSubmit={handleStart}
            className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm space-y-4"
          >
            <h2 className="text-base font-bold text-gray-900 dark:text-white">
              Tạo buổi phỏng vấn mới
            </h2>

            <div>
              <label htmlFor="int-job" className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">
                Lấy mẫu theo việc làm trên Timviec (Tùy chọn)
              </label>
              <select
                id="int-job"
                value={selectedJobId}
                onChange={(e) => handleJobPick(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl outline-none text-gray-900 dark:text-white"
              >
                <option value="">-- Nhập vị trí tự do --</option>
                {jobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    {j.title} ({j.company_name})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="int-role" className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">
                Vị trí ứng tuyển *
              </label>
              <input
                id="int-role"
                type="text"
                required
                value={roleTitle}
                onChange={(e) => setRoleTitle(e.target.value)}
                placeholder="VD: Senior Frontend React Developer"
                className="w-full px-3.5 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl outline-none text-gray-900 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="int-industry" className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">
                Ngành nghề
              </label>
              <select
                id="int-industry"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl outline-none text-gray-900 dark:text-white"
              >
                {(categories.length > 0 ? categories : ['Công nghệ thông tin', 'Marketing / Truyền thông', 'Thiết kế / UI-UX']).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="int-level" className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">
                Mức độ phỏng vấn
              </label>
              <select
                id="int-level"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl outline-none text-gray-900 dark:text-white"
              >
                {LEVELS.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={starting}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-primary-600 to-indigo-600 hover:from-primary-700 hover:to-indigo-700 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-primary-500/20 disabled:opacity-60"
            >
              {starting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
              <span>{starting ? 'AI đang tạo câu hỏi...' : 'Bắt đầu phỏng vấn'}</span>
            </button>
          </form>

          {sessions.length > 0 && (
            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-5 shadow-sm space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                <History className="w-4 h-4" />
                <span>Buổi luyện tập trước ({sessions.length})</span>
              </h3>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {sessions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setActiveSession(s);
                      setCurrentQIndex(1);
                    }}
                    className={`w-full text-left p-3 rounded-xl border text-xs transition-colors ${
                      activeSession?.id === s.id
                        ? 'bg-primary-50 dark:bg-primary-950/40 border-primary-300 dark:border-primary-700'
                        : 'bg-gray-50 dark:bg-gray-800/50 border-gray-100 dark:border-gray-800 hover:border-primary-200'
                    }`}
                  >
                    <p className="font-bold text-gray-900 dark:text-white truncate">{s.role_title}</p>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      {s.level.toUpperCase()} • Đã trả lời {s.answers?.length || 0}/{s.questions?.length || 0} câu
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Active Practice Area */}
        <div className="lg:col-span-8 space-y-6">
          {!activeSession ? (
            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-12 text-center space-y-3">
              <Sparkles className="w-12 h-12 text-indigo-400 mx-auto" />
              <h3 className="text-base font-bold text-gray-800 dark:text-gray-200">
                Chọn vị trí và bắt đầu luyện phỏng vấn
              </h3>
              <p className="text-xs text-gray-500 max-w-md mx-auto">
                AI sẽ sinh bộ câu hỏi thực tế theo đúng ngành nghề và cấp bậc bạn chọn, sau đó góp ý từng câu trả lời.
              </p>
            </div>
          ) : (
            <>
              {/* Question Stepper */}
              <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <h2 className="font-bold text-base text-gray-900 dark:text-white">
                      {activeSession.role_title}
                    </h2>
                    <p className="text-xs text-gray-500">
                      {activeSession.industry} • Cấp bậc: {activeSession.level.toUpperCase()}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  {activeSession.questions.map((q) => {
                    const answered = activeSession.answers.some((a) => a.questionIndex === q.index);
                    return (
                      <button
                        key={q.index}
                        type="button"
                        onClick={() => setCurrentQIndex(q.index)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-colors ${
                          currentQIndex === q.index
                            ? 'bg-primary-600 text-white border-primary-600'
                            : answered
                            ? 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
                            : 'bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700'
                        }`}
                      >
                        {answered && <CheckCircle2 className="w-3.5 h-3.5" />}
                        <span>Câu {q.index}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Current Question & Answer Form */}
              {currentQuestion && (
                <form
                  onSubmit={handleEvaluate}
                  className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm space-y-5"
                >
                  <div className="space-y-2">
                    <span className="inline-block px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold">
                      Trọng tâm: {currentQuestion.focus}
                    </span>
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white leading-snug">
                      Câu {currentQuestion.index}: {currentQuestion.question}
                    </h3>
                    {currentQuestion.tip && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 flex items-start gap-1.5 bg-gray-50 dark:bg-gray-800/60 p-3 rounded-xl">
                        <Lightbulb className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                        <span>Gợi ý định hướng: {currentQuestion.tip}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="int-answer" className="block text-xs font-semibold text-gray-600 dark:text-gray-400 mb-1.5">
                      Câu trả lời của bạn
                    </label>
                    <textarea
                      id="int-answer"
                      rows={5}
                      value={answerText}
                      onChange={(e) => setAnswerText(e.target.value)}
                      placeholder="Trình bày câu trả lời của bạn (theo cấu trúc STAR, ví dụ thực tế nếu có)..."
                      className="w-full px-4 py-3 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
                    />
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={evaluating}
                      className="px-6 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-md disabled:opacity-60"
                    >
                      {evaluating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                      <span>{evaluating ? 'AI đang chấm điểm...' : 'Gửi câu trả lời & Nhận góp ý'}</span>
                    </button>
                  </div>
                </form>
              )}

              {/* AI Evaluation Feedback */}
              {currentEvaluation && (
                <div className="bg-white dark:bg-gray-900 border border-indigo-200 dark:border-indigo-800/60 rounded-2xl p-6 shadow-sm space-y-5">
                  <div className="flex items-center justify-between border-b border-gray-100 dark:border-gray-800 pb-4">
                    <h3 className="font-bold text-base text-gray-900 dark:text-white flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-indigo-600" />
                      <span>Nhận xét chi tiết từ AI</span>
                    </h3>
                    <div className="px-3.5 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-black text-sm">
                      Điểm: {currentEvaluation.score} / 100
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 space-y-1">
                      <p className="font-bold text-gray-900 dark:text-white">Mức độ phù hợp</p>
                      <p className="text-gray-600 dark:text-gray-300 leading-relaxed">{currentEvaluation.relevance}</p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 space-y-1">
                      <p className="font-bold text-gray-900 dark:text-white">Cách trình bày</p>
                      <p className="text-gray-600 dark:text-gray-300 leading-relaxed">{currentEvaluation.presentation}</p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 space-y-1">
                      <p className="font-bold text-gray-900 dark:text-white">Khả năng diễn đạt</p>
                      <p className="text-gray-600 dark:text-gray-300 leading-relaxed">{currentEvaluation.phrasing}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="p-4 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200/50 dark:border-amber-800/40 space-y-1.5">
                      <p className="font-bold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                        <AlertCircle className="w-4 h-4" />
                        <span>Nội dung còn thiếu</span>
                      </p>
                      {(currentEvaluation.missingContent || []).map((m, i) => (
                        <p key={i} className="text-gray-700 dark:text-gray-300">• {m}</p>
                      ))}
                    </div>

                    <div className="p-4 rounded-xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200/50 dark:border-purple-800/40 space-y-1.5">
                      <p className="font-bold text-purple-700 dark:text-purple-400 flex items-center gap-1.5">
                        <Lightbulb className="w-4 h-4" />
                        <span>Kiến thức cần bổ sung</span>
                      </p>
                      {(currentEvaluation.knowledgeGaps || []).map((k, i) => (
                        <p key={i} className="text-gray-700 dark:text-gray-300">• {k}</p>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-800/40 space-y-1.5">
                    <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      Gợi ý câu trả lời nâng cao:
                    </p>
                    <p className="text-xs sm:text-sm text-gray-800 dark:text-gray-200 whitespace-pre-line leading-relaxed">
                      {currentEvaluation.improvedAnswer}
                    </p>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default AIInterviewPage;
