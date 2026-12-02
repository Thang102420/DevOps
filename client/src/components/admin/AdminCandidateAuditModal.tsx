import React, { useEffect, useState } from 'react';
import {
  FileSearch,
  Sparkles,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Award,
  Briefcase,
  GraduationCap,
  History,
  Loader2,
  RefreshCw,
  X,
  CheckCircle2,
} from 'lucide-react';
import {
  AdminAIHistoryRecord,
  AdminCandidateAuditResult,
  User,
} from '@/types';
import { aiService } from '@/services/aiService';
import toast from 'react-hot-toast';

interface AdminCandidateAuditModalProps {
  user: User | null;
  onClose: () => void;
}

const RECOMMENDATION_META: Record<
  'valid' | 'needs_supplement' | 'manual_verify',
  { label: string; className: string }
> = {
  valid: {
    label: 'Hồ sơ hợp lệ',
    className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
  },
  needs_supplement: {
    label: 'Khuyến nghị bổ sung hồ sơ',
    className: 'bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800',
  },
  manual_verify: {
    label: 'Cần QTV xác minh thêm',
    className: 'bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-300 border-red-200 dark:border-red-800',
  },
};

export const AdminCandidateAuditModal: React.FC<AdminCandidateAuditModalProps> = ({
  user,
  onClose,
}) => {
  const [audit, setAudit] = useState<AdminCandidateAuditResult | null>(null);
  const [history, setHistory] = useState<AdminAIHistoryRecord<AdminCandidateAuditResult>[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);

  const runAudit = async (userId: string) => {
    try {
      setLoading(true);
      setError(null);
      const res = await aiService.adminAuditCandidate(userId);
      setAudit(res.audit);
      setHistory((prev) => [res.record, ...prev.filter((h) => h.id !== res.record.id)]);
      toast.success('Đã hoàn tất báo cáo kiểm duyệt CV & hồ sơ ứng viên!');
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Không thể kiểm duyệt hồ sơ ứng viên.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!user?.id) return;
    setAudit(null);
    setHistory([]);
    setError(null);
    setShowHistory(false);

    let active = true;
    (async () => {
      try {
        setLoading(true);
        const histRes = await aiService.adminGetCandidateAuditHistory(user.id);
        if (!active) return;
        const rows = histRes.data || [];
        setHistory(rows);
        if (rows.length > 0 && rows[0].result) {
          setAudit(rows[0].result);
        } else {
          const fresh = await aiService.adminAuditCandidate(user.id);
          if (!active) return;
          setAudit(fresh.audit);
          setHistory([fresh.record]);
        }
      } catch (err: any) {
        if (!active) return;
        setError(err?.response?.data?.message || err?.message || 'Không thể tải kiểm duyệt hồ sơ AI.');
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [user?.id]);

  if (!user) return null;

  const recMeta = audit ? RECOMMENDATION_META[audit.recommendation] : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-6">
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-800 flex items-start justify-between gap-4 bg-gradient-to-r from-indigo-50/70 via-white to-emerald-50/40 dark:from-indigo-950/30 dark:via-gray-900 dark:to-gray-900">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-bold text-indigo-600 dark:text-indigo-400">
              <FileSearch className="w-4 h-4" />
              <span>AI KIỂM DUYỆT HỒ SƠ & CV ỨNG VIÊN</span>
            </div>
            <h2 className="text-lg font-extrabold text-gray-900 dark:text-white mt-1">
              {user.full_name || user.email}
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              {user.email} • Trạng thái tài khoản: {user.status === 'active' ? 'Hoạt động' : 'Đã khóa'}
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
              onClick={() => runAudit(user.id)}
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
          {loading && !audit && (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-gray-500">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
              <p className="font-medium">Đang trích xuất kỹ năng, kinh nghiệm, học vấn & rà soát bất thường từ SQL Server...</p>
            </div>
          )}

          {error && (
            <div className="p-4 rounded-2xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-300 flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {audit && showHistory && (
            <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/60 border border-gray-200 dark:border-gray-700 space-y-2.5">
              <p className="font-bold text-gray-800 dark:text-gray-200">Lịch sử kiểm duyệt hồ sơ:</p>
              {history.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  onClick={() => {
                    setAudit(h.result);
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
                  <span className="px-2.5 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 font-bold flex-shrink-0">
                    Hoàn thiện: {h.score ?? '-'}%
                  </span>
                </button>
              ))}
            </div>
          )}

          {audit && !showHistory && (
            <>
              {audit.aiWarning && (
                <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Chế độ trích xuất SQL Server trực tiếp (Dịch vụ LLM chưa phản hồi)</p>
                    <p className="text-[11px] mt-0.5">{audit.aiWarning}</p>
                  </div>
                </div>
              )}

              {/* Overview row */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
                  <p className="text-gray-500 font-medium">Độ đầy đủ hồ sơ & CV</p>
                  <p className="text-2xl font-black text-gray-900 dark:text-white mt-1">{audit.completenessScore}/100</p>
                  <div className="w-full h-2 rounded-full bg-gray-200 dark:bg-gray-700 mt-2 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        audit.completenessScore >= 75 ? 'bg-emerald-500' : audit.completenessScore >= 50 ? 'bg-amber-500' : 'bg-red-500'
                      }`}
                      style={{ width: `${audit.completenessScore}%` }}
                    />
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800">
                  <p className="text-gray-500 font-medium">Mức độ bất thường</p>
                  <p className="text-lg font-extrabold text-gray-900 dark:text-white mt-1 uppercase">
                    {audit.anomalyRiskLevel === 'high' ? 'Cao' : audit.anomalyRiskLevel === 'medium' ? 'Trung bình' : 'Thấp'}
                  </p>
                  <p className="text-[11px] text-gray-500 mt-1">
                    {audit.duplicateSignals.storedResumesCount} CV lưu trữ • {audit.duplicateSignals.totalApplications} đơn đã nộp
                  </p>
                </div>

                {recMeta && (
                  <div className={`p-4 rounded-2xl border flex flex-col justify-center ${recMeta.className}`}>
                    <p className="text-[11px] uppercase font-bold opacity-75">Đề xuất tham khảo cho QTV</p>
                    <p className="text-sm font-extrabold mt-0.5">{recMeta.label}</p>
                  </div>
                )}
              </div>

              {/* Summary */}
              <div className="p-4 rounded-2xl bg-white dark:bg-gray-800/40 border border-gray-200 dark:border-gray-800">
                <p className="font-bold text-gray-900 dark:text-white mb-1 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-indigo-500" />
                  <span>Báo cáo tổng hợp AI</span>
                </p>
                <p className="text-gray-700 dark:text-gray-300 leading-relaxed">{audit.summary}</p>
              </div>

              {/* SQL Telemetry Signals */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800">
                  <p className="text-[11px] text-gray-500">SĐT trùng tài khoản</p>
                  <p className={`text-base font-extrabold mt-0.5 ${audit.duplicateSignals.sharedPhoneAccounts > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                    {audit.duplicateSignals.sharedPhoneAccounts}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800">
                  <p className="text-[11px] text-gray-500">Nộp đơn 24h qua</p>
                  <p className="text-base font-extrabold text-gray-900 dark:text-white mt-0.5">
                    {audit.duplicateSignals.applicationsLast24h}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800">
                  <p className="text-[11px] text-gray-500">Tỷ lệ bị từ chối</p>
                  <p className="text-base font-extrabold text-gray-900 dark:text-white mt-0.5">
                    {audit.duplicateSignals.rejectionRatePct}%
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800">
                  <p className="text-[11px] text-gray-500">Bản CV lưu hệ thống</p>
                  <p className="text-base font-extrabold text-gray-900 dark:text-white mt-0.5">
                    {audit.duplicateSignals.storedResumesCount}
                  </p>
                </div>
              </div>

              {/* Extracted Skills, Experience & Education */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800 space-y-2">
                  <h4 className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-primary-600" />
                    <span>Kỹ năng trích xuất ({audit.extractedSkills.length})</span>
                  </h4>
                  {audit.extractedSkills.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {audit.extractedSkills.map((skill, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 rounded-lg bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 font-medium text-gray-700 dark:text-gray-300"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-400">Chưa tìm thấy kỹ năng chuyên môn trong hồ sơ/CV.</p>
                  )}
                </div>

                <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800 space-y-2">
                  <h4 className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                    <GraduationCap className="w-4 h-4 text-indigo-600" />
                    <span>Học vấn & Chuyên ngành</span>
                  </h4>
                  {audit.extractedEducation.length > 0 ? (
                    audit.extractedEducation.map((edu, i) => (
                      <p key={i} className="text-gray-700 dark:text-gray-300">• {edu}</p>
                    ))
                  ) : (
                    <p className="text-gray-400">Chưa có thông tin học vấn.</p>
                  )}

                  <h4 className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5 pt-2">
                    <Briefcase className="w-4 h-4 text-emerald-600" />
                    <span>Kinh nghiệm làm việc ({audit.extractedExperience.length})</span>
                  </h4>
                  {audit.extractedExperience.length > 0 ? (
                    audit.extractedExperience.map((exp, i) => (
                      <p key={i} className="text-gray-700 dark:text-gray-300">• {exp}</p>
                    ))
                  ) : (
                    <p className="text-gray-400">Chưa ghi nhận kinh nghiệm chi tiết.</p>
                  )}
                </div>
              </div>

              {/* Missing Info & Anomaly Flags */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200/70 dark:border-amber-900/40 space-y-1.5">
                  <h4 className="font-bold text-amber-800 dark:text-amber-300">Thông tin còn thiếu</h4>
                  {audit.missingInfo.length > 0 ? (
                    audit.missingInfo.map((m, i) => <p key={i}>• {m}</p>)
                  ) : (
                    <p className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Đã điền đủ các mục hồ sơ cơ bản.
                    </p>
                  )}
                </div>

                <div className="p-4 rounded-2xl bg-red-50/60 dark:bg-red-950/20 border border-red-200/70 dark:border-red-900/40 space-y-1.5">
                  <h4 className="font-bold text-red-700 dark:text-red-400">Dấu hiệu trùng lặp / bất thường</h4>
                  {audit.anomalyFlags.length > 0 ? (
                    audit.anomalyFlags.map((a, i) => <p key={i}>• {a}</p>)
                  ) : (
                    <p className="text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Không phát hiện bất thường vận hành.
                    </p>
                  )}
                </div>
              </div>

              {audit.adminReviewNotes.length > 0 && (
                <div className="p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/20 border border-indigo-200/70 dark:border-indigo-900/40 space-y-1">
                  <p className="font-bold text-indigo-800 dark:text-indigo-300">Ghi chú kiểm tra dành cho QTV:</p>
                  {audit.adminReviewNotes.map((n, i) => (
                    <p key={i} className="text-gray-700 dark:text-gray-300">• {n}</p>
                  ))}
                </div>
              )}

              <p className="text-[11px] text-indigo-700 dark:text-indigo-300 font-medium flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 flex-shrink-0" />
                <span>{audit.ethicsNotice}</span>
              </p>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-gray-100 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-gray-200 hover:bg-gray-300 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-200 text-xs font-bold"
          >
            Đóng báo cáo
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminCandidateAuditModal;
