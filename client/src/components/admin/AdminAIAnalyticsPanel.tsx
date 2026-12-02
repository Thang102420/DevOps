import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  TrendingUp,
  TrendingDown,
  FileCheck,
  Users,
  AlertTriangle,
  History,
  Loader2,
  ShieldAlert,
  ArrowUpRight,
} from 'lucide-react';
import { AdminAIHistoryRecord, AdminAnalyticsInsightResult } from '@/types';
import { aiService } from '@/services/aiService';
import toast from 'react-hot-toast';

interface AdminAIAnalyticsPanelProps {
  period: string;
  year: string;
  month: string;
}

export const AdminAIAnalyticsPanel: React.FC<AdminAIAnalyticsPanelProps> = ({
  period,
  year,
  month,
}) => {
  const [report, setReport] = useState<AdminAnalyticsInsightResult | null>(null);
  const [history, setHistory] = useState<AdminAIHistoryRecord<AdminAnalyticsInsightResult>[]>([]);
  const [generating, setGenerating] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    aiService
      .adminGetAnalyticsHistory()
      .then((res) => {
        const list = res.data || [];
        setHistory(list);
        if (list.length > 0 && list[0].result && !report) {
          setReport(list[0].result);
        }
      })
      .catch(() => {});
  }, []);

  const handleGenerate = async () => {
    try {
      setGenerating(true);
      setError(null);
      const res = await aiService.adminGenerateAnalyticsInsights({ period, year, month });
      setReport(res.report);
      setHistory((prev) => [res.record, ...prev.filter((h) => h.id !== res.record.id)]);
      setShowHistory(false);
      toast.success('Đã tạo báo cáo phân tích AI từ số liệu thực tế!');
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Không thể tạo báo cáo AI lúc này.';
      setError(msg);
      toast.error(msg);
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            <span>AI Báo cáo Xu hướng, Chất lượng Tin & So sánh Kỳ</span>
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Phân tích tự động dựa trên dữ liệu SQL Server thực tế theo bộ lọc đang chọn và đối chiếu với kỳ liền trước.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className="px-3 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-300 flex items-center gap-1.5"
          >
            <History className="w-3.5 h-3.5" />
            <span>Lịch sử ({history.length})</span>
          </button>
          <button
            type="button"
            disabled={generating}
            onClick={handleGenerate}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
          >
            {generating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>{generating ? 'Đang phân tích...' : report ? 'Phân tích lại kỳ này' : 'Chạy AI Phân tích kỳ này'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {showHistory && (
        <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 space-y-2 text-xs">
          <p className="font-bold text-gray-800 dark:text-gray-200">Các báo cáo AI đã tạo trước đó:</p>
          {history.length === 0 ? (
            <p className="text-gray-400">Chưa có báo cáo nào được lưu.</p>
          ) : (
            history.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setReport(item.result);
                  setShowHistory(false);
                }}
                className="w-full text-left p-3 rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 hover:border-indigo-400 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900 dark:text-white">
                    {item.target_label} • {new Date(item.created_at).toLocaleString('vi-VN')}
                  </p>
                  <p className="text-[11px] text-gray-500 mt-0.5 line-clamp-1">{item.summary}</p>
                </div>
                <span className="px-2 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 font-semibold flex-shrink-0">
                  {item.ai_mode === 'llm' ? 'LLM Live' : 'SQL Stats'}
                </span>
              </button>
            ))
          )}
        </div>
      )}

      {!report && !generating && !showHistory && (
        <div className="p-5 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-dashed border-indigo-200 dark:border-indigo-800 text-xs text-gray-600 dark:text-gray-300 text-center">
          Nhấn <strong>"Chạy AI Phân tích kỳ này"</strong> để AI tổng hợp xu hướng tuyển dụng, đánh giá chất lượng tin đăng, phân tích hồ sơ ứng tuyển và so sánh tăng trưởng giữa 2 kỳ.
        </div>
      )}

      {report && !showHistory && (
        <div className="space-y-5 text-xs">
          {report.aiWarning && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{report.aiWarning}</span>
            </div>
          )}

          {/* Headline */}
          <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/25 border border-indigo-200 dark:border-indigo-900/40">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <span className="text-[11px] font-bold uppercase text-indigo-600 dark:text-indigo-400">
                {report.comparisonLabel}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-white dark:bg-gray-900 border border-indigo-200 dark:border-indigo-800 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                {report.aiMode === 'llm' ? 'AI Phân tích chuyên sâu' : 'Thống kê SQL Server'}
              </span>
            </div>
            <p className="font-bold text-sm text-gray-900 dark:text-white leading-relaxed">{report.headline}</p>
          </div>

          {/* Period Comparison Metrics */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
              <h3 className="font-bold text-gray-800 dark:text-gray-200">
                So sánh dữ liệu: {report.periodComparison.currentLabel} vs {report.periodComparison.previousLabel}
              </h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
              {report.periodComparison.metrics.map((m) => {
                const up = m.changePct >= 0;
                return (
                  <div
                    key={m.metric}
                    className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/60 border border-gray-100 dark:border-gray-800"
                  >
                    <p className="text-[11px] text-gray-500">{m.metric}</p>
                    <p className="text-lg font-black text-gray-900 dark:text-white mt-0.5">
                      {m.current.toLocaleString('vi-VN')}
                    </p>
                    <div className="flex items-center justify-between mt-1 text-[11px]">
                      <span className="text-gray-400">Trước: {m.previous.toLocaleString('vi-VN')}</span>
                      <span
                        className={`font-bold flex items-center gap-0.5 ${
                          up ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
                        }`}
                      >
                        {up ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                        {up ? '+' : ''}
                        {m.changePct}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            <p className="text-gray-600 dark:text-gray-300 mt-2">{report.periodComparison.commentary}</p>
          </div>

          {/* Job Quality & Candidate Applications */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-gray-50/70 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 space-y-2.5">
              <h4 className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                <FileCheck className="w-4 h-4 text-indigo-600" />
                <span>Chất lượng tin tuyển dụng</span>
              </h4>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="p-2.5 rounded-lg bg-white dark:bg-gray-900">
                  <span className="text-gray-500">Tỷ lệ đã duyệt:</span>{' '}
                  <strong className="text-emerald-600">{report.jobQualityAnalysis.approvedRatePct}%</strong>
                </div>
                <div className="p-2.5 rounded-lg bg-white dark:bg-gray-900">
                  <span className="text-gray-500">Tỷ lệ bị từ chối:</span>{' '}
                  <strong className="text-red-600">{report.jobQualityAnalysis.rejectedRatePct}%</strong>
                </div>
                <div className="p-2.5 rounded-lg bg-white dark:bg-gray-900">
                  <span className="text-gray-500">Công khai lương:</span>{' '}
                  <strong>{report.jobQualityAnalysis.salaryTransparencyPct}%</strong>
                </div>
                <div className="p-2.5 rounded-lg bg-white dark:bg-gray-900">
                  <span className="text-gray-500">Mô tả đạt chuẩn:</span>{' '}
                  <strong>{report.jobQualityAnalysis.detailedDescriptionPct}%</strong>
                </div>
              </div>
              <p className="text-gray-600 dark:text-gray-300 leading-relaxed">{report.jobQualityAnalysis.summary}</p>
            </div>

            <div className="p-4 rounded-xl bg-gray-50/70 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 space-y-2.5">
              <h4 className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                <Users className="w-4 h-4 text-emerald-600" />
                <span>Phân tích hồ sơ & ứng tuyển</span>
              </h4>
              <div className="grid grid-cols-3 gap-2 text-[11px]">
                <div className="p-2.5 rounded-lg bg-white dark:bg-gray-900">
                  <span className="text-gray-500 block">Tổng đơn</span>
                  <strong>{report.applicationInsights.totalApplications.toLocaleString('vi-VN')}</strong>
                </div>
                <div className="p-2.5 rounded-lg bg-white dark:bg-gray-900">
                  <span className="text-gray-500 block">Có tệp CV</span>
                  <strong className="text-indigo-600">{report.applicationInsights.cvCoveragePct}%</strong>
                </div>
                <div className="p-2.5 rounded-lg bg-white dark:bg-gray-900">
                  <span className="text-gray-500 block">PV / Trúng tuyển</span>
                  <strong className="text-emerald-600">{report.applicationInsights.interviewOrAcceptedRatePct}%</strong>
                </div>
              </div>
              <p className="text-gray-600 dark:text-gray-300 leading-relaxed">{report.applicationInsights.summary}</p>
            </div>
          </div>

          {/* Trends & Recommendations */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-800/40 border border-gray-100 dark:border-gray-800 space-y-1.5">
              <h4 className="font-bold text-gray-900 dark:text-white">Xu hướng tuyển dụng nổi bật</h4>
              {report.recruitmentTrends.map((t, i) => (
                <p key={i} className="text-gray-600 dark:text-gray-300">• {t}</p>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-900/40 space-y-1.5">
              <h4 className="font-bold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
                <ArrowUpRight className="w-4 h-4" />
                <span>Đề xuất hành động quản trị</span>
              </h4>
              {report.recommendations.map((r, i) => (
                <p key={i} className="text-gray-700 dark:text-gray-200">• {r}</p>
              ))}
              {report.riskWatches.length > 0 && (
                <div className="pt-2 border-t border-emerald-200/60 dark:border-emerald-900/40 mt-2">
                  <p className="font-semibold text-amber-700 dark:text-amber-300">Điểm cần theo dõi:</p>
                  {report.riskWatches.map((w, i) => (
                    <p key={i} className="text-gray-600 dark:text-gray-300">• {w}</p>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminAIAnalyticsPanel;
