import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  ShieldAlert,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  CopyCheck,
  History,
  Loader2,
  Building2,
  X,
  RefreshCw,
} from 'lucide-react';
import {
  AdminAIHistoryRecord,
  AdminJobModerationResult,
  Job,
} from '@/types';
import { aiService } from '@/services/aiService';
import { formatSalary } from '@/components/jobs/JobCard';
import toast from 'react-hot-toast';

interface AdminJobModerationModalProps {
  job: Job | null;
  onClose: () => void;
  onApprove?: (jobId: string) => Promise<void> | void;
  onReject?: (jobId: string) => Promise<void> | void;
}

const DECISION_META: Record<
  'approve' | 'reject' | 'review',
  { label: string; badgeClass: string; desc: string }
> = {
  approve: {
    label: 'Đề xuất: Duyệt tin',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    desc: 'Tin đầy đủ thông tin, độ tin cậy tốt và chưa phát hiện dấu hiệu lừa đảo/trùng lặp.',
  },
  reject: {
    label: 'Đề xuất: Từ chối / Gỡ tin',
    badgeClass: 'bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300 border-red-200 dark:border-red-800',
    desc: 'Phát hiện dấu hiệu vi phạm hoặc rủi ro cao. QTV nên xem kỹ lý do trước khi từ chối.',
  },
  review: {
    label: 'Đề xuất: Kiểm tra thêm',
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    desc: 'Có một số điểm thiếu thông tin, tương đồng hoặc cần QTV xác minh thêm.',
  },
};

export const AdminJobModerationModal: React.FC<AdminJobModerationModalProps> = ({
  job,
  onClose,
  onApprove,
  onReject,
}) => {
  const [analysis, setAnalysis] = useState<AdminJobModerationResult | null>(null);
  const [history, setHistory] = useState<AdminAIHistoryRecord<AdminJobModerationResult>[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  const runAnalysis = async (targetJobId: string) => {
    try {
      setLoading(true);
      setError(null);
      const res = await aiService.adminModerateJob(targetJobId);
      setAnalysis(res.analysis);
      setHistory((prev) => [res.record, ...prev.filter((h) => h.id !== res.record.id)]);
      toast.success('Đã hoàn tất phân tích kiểm duyệt tin!');
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Không thể phân tích kiểm duyệt tin.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!job?.id) return;
    setAnalysis(null);
    setHistory([]);
    setError(null);
    setShowHistory(false);

    let active = true;
    (async () => {
      try {
        setLoading(true);
        const histRes = await aiService.adminGetJobModerationHistory(job.id);
        if (!active) return;
        const rows = histRes.data || [];
        setHistory(rows);
        if (rows.length > 0 && rows[0].result) {
          setAnalysis(rows[0].result);
          setLoading(false);
        } else {
          const fresh = await aiService.adminModerateJob(job.id);
          if (!active) return;
          setAnalysis(fresh.analysis);
          setHistory([fresh.record]);
        }
      } catch (err: any) {
        if (!active) return;
        setError(err?.response?.data?.message || err?.message || 'Không thể tải dữ liệu kiểm duyệt AI.');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [job?.id]);

  if (!job) return null;

  const decisionInfo = analysis ? DECISION_META[analysis.recommendedDecision] : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-6">
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex items-start justify-between gap-4 bg-gradient-to-r from-indigo-50/80 via-white to-amber-50/40 dark:from-indigo-950/30 dark:via-gray-900 dark:to-gray-900">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-bold text-indigo-600 dark:text-indigo-400">
              <Sparkles className="w-4 h-4" />
              <span>AI HỖ TRỢ KIỂM DUYỆT TIN TUYỂN DỤNG</span>
            </div>
            <h2 className="text-lg font-extrabold text-gray-900 dark:text-white mt-1 line-clamp-1">
              {job.title}
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              {(job as any).company_name || job.company?.company_name || 'Doanh nghiệp'} •{' '}
              {formatSalary(job.salary_min, job.salary_max)} • {job.location || 'Toàn quốc'}
            </p>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={() => setShowHistory((v) => !v)}
              className="px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5"
            >
              <History className="w-3.5 h-3.5" />
              <span>Lịch sử ({history.length})</span>
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => runAnalysis(job.id)}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
              <span>Phân tích lại</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800"
              aria-label="Đóng"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
          {loading && !analysis && (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-gray-500">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
              <p className="font-medium">AI đang quét nội dung, đối chiếu tin trùng và lịch sử nhà tuyển dụng...</p>
            </div>
          )}

          {error && (
            <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {analysis && showHistory && (
            <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 space-y-2.5">
              <p className="font-bold text-gray-800 dark:text-gray-200">Lịch sử phân tích kiểm duyệt tin này:</p>
              {history.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => {
                    setAnalysis(h.result);
                    setShowHistory(false);
                  }}
                  className="w-full text-left p-3 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 hover:border-indigo-400 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">
                      {new Date(h.created_at).toLocaleString('vi-VN')} • {h.ai_mode === 'llm' ? `AI (${h.model})` : 'SQL Rules Fallback'}
                    </p>
                    <p className="text-[11px] text-gray-500 mt-0.5 line-clamp-1">{h.summary}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 font-bold">
                      Tin cậy: {h.score ?? '-'}%
                    </span>
                    {h.outcome_status && (
                      <p className="text-[10px] text-gray-400 mt-1">Kết quả: {h.outcome_status}</p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}

          {analysis && !showHistory && (
            <>
              {analysis.aiWarning && (
                <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Chế độ sàng lọc SQL & Quy tắc tự động (Dịch vụ LLM chưa phản hồi)</p>
                    <p className="text-[11px] mt-0.5">{analysis.aiWarning}</p>
                  </div>
                </div>
              )}

              {/* Scores & Decision Card */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
                  <p className="text-gray-500 font-medium">Độ tin cậy & An toàn</p>
                  <p className="text-2xl font-black text-gray-900 dark:text-white mt-1">{analysis.trustScore}/100</p>
                  <div className="w-full h-2 rounded-full bg-gray-200 dark:bg-gray-700 mt-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        analysis.trustScore >= 75 ? 'bg-emerald-500' : analysis.trustScore >= 55 ? 'bg-amber-500' : 'bg-red-500'
                      }`}
                      style={{ width: `${analysis.trustScore}%` }}
                    />
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
                  <p className="text-gray-500 font-medium">Độ đầy đủ nội dung</p>
                  <p className="text-2xl font-black text-gray-900 dark:text-white mt-1">{analysis.completenessScore}/100</p>
                  <div className="w-full h-2 rounded-full bg-gray-200 dark:bg-gray-700 mt-2 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-indigo-500"
                      style={{ width: `${analysis.completenessScore}%` }}
                    />
                  </div>
                </div>

                {decisionInfo && (
                  <div className={`p-4 rounded-2xl border ${decisionInfo.badgeClass}`}>
                    <p className="font-extrabold text-sm">{decisionInfo.label}</p>
                    <p className="text-[11px] mt-1 opacity-90 leading-relaxed">{decisionInfo.desc}</p>
                  </div>
                )}
              </div>

              {/* AI Summary & Reasons */}
              <div className="p-4 rounded-2xl bg-white dark:bg-gray-800/40 border border-gray-200 dark:border-gray-800 space-y-2.5">
                <h3 className="font-bold text-gray-900 dark:text-white text-sm">Nhận định & Lý do kiểm duyệt</h3>
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed">{analysis.summary}</p>
                <div className="space-y-1 pt-1">
                  {analysis.reasons.map((r, i) => (
                    <p key={i} className="text-gray-600 dark:text-gray-300 flex items-start gap-2">
                      <span className="text-indigo-500 font-bold">•</span>
                      <span>{r}</span>
                    </p>
                  ))}
                </div>
              </div>

              {/* Fraud & Violation Signals */}
              {(analysis.fraudSignals.length > 0 || analysis.policyViolations.length > 0 || analysis.riskFlags.length > 0) && (
                <div className="p-4 rounded-2xl bg-red-50/70 dark:bg-red-950/20 border border-red-200 dark:border-red-900/40 space-y-2">
                  <h3 className="font-bold text-red-700 dark:text-red-400 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4" />
                    <span>Cảnh báo lừa đảo / Vi phạm quy chuẩn</span>
                  </h3>
                  {analysis.fraudSignals.map((s, i) => (
                    <p key={`fs-${i}`} className="text-red-700 dark:text-red-300">• {s}</p>
                  ))}
                  {analysis.policyViolations.map((v, i) => (
                    <p key={`pv-${i}`} className="text-amber-700 dark:text-amber-300">• {v}</p>
                  ))}
                  {analysis.riskFlags.map((flag, i) => (
                    <p key={`rf-${i}`} className="text-gray-700 dark:text-gray-300">
                      • <span className="font-semibold">{flag.label}:</span> {flag.detail}
                    </p>
                  ))}
                </div>
              )}

              {/* Duplicate Detection from SQL Server */}
              <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-800 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                    <CopyCheck className="w-4 h-4 text-primary-600" />
                    <span>Kiểm tra trùng lặp trong SQL Server ({analysis.duplicates.length} tin tương tự)</span>
                  </h3>
                  <span className="text-[11px] text-gray-500 flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5" />
                    Công ty: {analysis.companyStats.approved_jobs} duyệt / {analysis.companyStats.rejected_jobs} từ chối
                  </span>
                </div>
                <p className="text-gray-600 dark:text-gray-300">{analysis.duplicateAssessment}</p>

                {analysis.duplicates.length > 0 && (
                  <div className="space-y-2 pt-1">
                    {analysis.duplicates.map((dup) => (
                      <div
                        key={dup.id}
                        className="p-3 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="font-bold text-gray-900 dark:text-white truncate">{dup.title}</p>
                          <p className="text-[11px] text-gray-500">
                            {dup.company_name} • {dup.sameCompany ? 'Cùng công ty' : 'Khác công ty'} • Trạng thái: {dup.status}
                          </p>
                        </div>
                        <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 font-bold flex-shrink-0">
                          Giống {dup.similarityScore}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {analysis.improvementSuggestions.length > 0 && (
                <div className="p-4 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-200/70 dark:border-indigo-900/40 space-y-1">
                  <p className="font-bold text-indigo-800 dark:text-indigo-300">Gợi ý phản hồi cho Nhà tuyển dụng:</p>
                  {analysis.improvementSuggestions.map((s, i) => (
                    <p key={i} className="text-gray-700 dark:text-gray-300">• {s}</p>
                  ))}
                </div>
              )}

              <p className="text-[11px] text-gray-500 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-indigo-500 flex-shrink-0" />
                <span>{analysis.disclaimer}</span>
              </p>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900 flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] text-gray-500">
            Trạng thái hiện tại: <strong className="uppercase">{job.status}</strong>
          </span>
          <div className="flex items-center gap-2">
            {onReject && (
              <button
                type="button"
                onClick={async () => {
                  await onReject(job.id);
                  onClose();
                }}
                className="px-4 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-300 text-xs font-bold flex items-center gap-1.5"
              >
                <XCircle className="w-4 h-4" />
                <span>Từ chối tin</span>
              </button>
            )}
            {onApprove && (
              <button
                type="button"
                onClick={async () => {
                  await onApprove(job.id);
                  onClose();
                }}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-md"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Duyệt tin ngay</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 text-xs font-semibold hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              Đóng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminJobModerationModal;
