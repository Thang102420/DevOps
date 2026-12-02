import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  AlertTriangle,
  ShieldAlert,
  ArrowRight,
  RefreshCw,
  History,
  ListChecks,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { AdminAIHistoryRecord, AdminAlertsReport } from '@/types';
import { aiService } from '@/services/aiService';
import toast from 'react-hot-toast';

const SEVERITY_STYLE: Record<string, string> = {
  critical: 'bg-red-100 text-red-800 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800',
  high: 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800',
  medium: 'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  low: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800',
};

const SEVERITY_LABEL: Record<string, string> = {
  critical: 'Khẩn cấp',
  high: 'Mức cao',
  medium: 'Cần lưu ý',
  low: 'Thông tin',
};

export const AdminAIAlertsPanel: React.FC = () => {
  const [report, setReport] = useState<AdminAlertsReport | null>(null);
  const [history, setHistory] = useState<AdminAIHistoryRecord<AdminAlertsReport>[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAlerts = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await aiService.adminGetAlerts();
      setReport(res.report);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Không thể tải cảnh báo vận hành AI.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, []);

  const handleRefreshAI = async () => {
    try {
      setRefreshing(true);
      setError(null);
      const res = await aiService.adminRefreshAlerts();
      setReport(res.report);
      toast.success('Đã cập nhật cảnh báo thực tế & đề xuất ưu tiên mới nhất!');
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Không thể làm mới phân tích AI.';
      setError(msg);
      toast.error(msg);
    } finally {
      setRefreshing(false);
    }
  };

  const handleToggleHistory = async () => {
    const next = !showHistory;
    setShowHistory(next);
    if (next && history.length === 0) {
      try {
        const res = await aiService.adminGetAlertsHistory();
        setHistory(res.data || []);
      } catch {
        // ignore
      }
    }
  };

  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            <span>AI Cảnh báo Vận hành & Đề xuất Ưu tiên</span>
            {report && report.totalAlerts > 0 && (
              <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300">
                {report.totalAlerts} cảnh báo
              </span>
            )}
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Phát hiện tin bất thường, doanh nghiệp nhiều tin vi phạm, tin chờ duyệt quá hạn và việc QTV cần ưu tiên xử lý.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleToggleHistory}
            className="px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5"
          >
            <History className="w-3.5 h-3.5" />
            <span>Lịch sử</span>
          </button>
          <button
            type="button"
            disabled={refreshing || loading}
            onClick={handleRefreshAI}
            className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
          >
            {refreshing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            <span>{refreshing ? 'Đang phân tích...' : 'Phân tích AI lại'}</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-10 flex items-center justify-center gap-2 text-xs text-gray-500">
          <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
          <span>Đang quét dữ liệu cảnh báo từ SQL Server...</span>
        </div>
      ) : error ? (
        <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      ) : showHistory ? (
        <div className="space-y-2 text-xs">
          {history.length === 0 ? (
            <p className="text-gray-400 py-4 text-center">Chưa có lịch sử cảnh báo nào được lưu.</p>
          ) : (
            history.map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900 dark:text-white">
                    {new Date(item.created_at).toLocaleString('vi-VN')} • {item.target_label}
                  </p>
                  <p className="text-[11px] text-gray-500 mt-0.5 line-clamp-1">{item.summary}</p>
                </div>
                <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 font-semibold flex-shrink-0">
                  {item.ai_mode === 'llm' ? 'LLM Live' : 'SQL Rules'}
                </span>
              </div>
            ))
          )}
        </div>
      ) : report ? (
        <div className="space-y-4">
          {report.aiWarning && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{report.aiWarning}</span>
            </div>
          )}

          {/* Executive Summary */}
          <div className="p-4 rounded-xl bg-indigo-50/60 dark:bg-indigo-950/25 border border-indigo-200/70 dark:border-indigo-900/40 text-xs text-gray-800 dark:text-gray-200 leading-relaxed">
            {report.executiveSummary}
          </div>

          {report.alerts.length === 0 ? (
            <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/20 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2 font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              <span>Không phát hiện cảnh báo tồn đọng hoặc bất thường đáng ngại nào.</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Detailed Evidence Alerts */}
              <div className="lg:col-span-7 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                  Cảnh báo cụ thể phát hiện từ SQL Server
                </p>
                {report.alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="p-4 rounded-xl bg-gray-50/80 dark:bg-gray-800/50 border border-gray-200/80 dark:border-gray-700 space-y-2 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase ${
                            SEVERITY_STYLE[alert.severity] || SEVERITY_STYLE.medium
                          }`}
                        >
                          {SEVERITY_LABEL[alert.severity] || alert.severity}
                        </span>
                        <h3 className="font-bold text-gray-900 dark:text-white">{alert.title}</h3>
                      </div>
                      <Link
                        to={alert.actionPath}
                        className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 flex-shrink-0"
                      >
                        <span>{alert.actionLabel}</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                    <p className="text-gray-600 dark:text-gray-300 leading-relaxed">{alert.reason}</p>
                    {alert.evidence.length > 0 && (
                      <div className="pt-1 space-y-0.5 text-[11px] text-gray-500 dark:text-gray-400">
                        {alert.evidence.slice(0, 3).map((ev, idx) => (
                          <p key={idx} className="truncate">• {ev}</p>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Prioritized Tasks */}
              <div className="lg:col-span-5 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                  <ListChecks className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Đề xuất công việc QTV ưu tiên xử lý</span>
                </p>
                <div className="space-y-2.5">
                  {report.prioritizedTasks.map((t) => (
                    <Link
                      key={`${t.priority}-${t.task}`}
                      to={t.targetPath || '/admin/dashboard'}
                      className="block p-3.5 rounded-xl bg-white dark:bg-gray-800/70 border border-gray-200 dark:border-gray-700 hover:border-indigo-400 transition-colors text-xs"
                    >
                      <div className="flex items-start gap-2.5">
                        <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[11px] font-black flex items-center justify-center flex-shrink-0 mt-0.5">
                          {t.priority}
                        </span>
                        <div className="min-w-0">
                          <p className="font-bold text-gray-900 dark:text-white">{t.task}</p>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 leading-relaxed">
                            {t.reason}
                          </p>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
};

export default AdminAIAlertsPanel;
