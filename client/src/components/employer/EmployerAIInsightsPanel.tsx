import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  TrendingUp,
  AlertTriangle,
  ArrowRight,
  Loader2,
  ShieldAlert,
  RefreshCw,
} from 'lucide-react';
import { EmployerJobOptimizationResult } from '@/types';
import { aiService } from '@/services/aiService';
import toast from 'react-hot-toast';

export const EmployerAIInsightsPanel: React.FC = () => {
  const [insights, setInsights] = useState<EmployerJobOptimizationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await aiService.employerJobInsights();
      setInsights(res.insights);
      toast.success('AI đã hoàn tất phân tích hiệu quả tuyển dụng!');
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Không thể chạy phân tích AI lúc này.';
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-base text-gray-900 dark:text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-600" />
            <span>AI Tư vấn Tối ưu Tin Tuyển Dụng & Phễu Hồ sơ</span>
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Phát hiện tin có nhiều lượt xem nhưng ít hồ sơ ứng tuyển, đề xuất chỉnh JD và ưu tiên xử lý phễu ứng viên.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleAnalyze}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm self-start sm:self-auto"
        >
          {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : insights ? <RefreshCw className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
          <span>{loading ? 'Đang phân tích...' : insights ? 'Phân tích lại' : 'AI Phân tích tin đăng'}</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!insights && !loading && !error && (
        <div className="p-4 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-dashed border-indigo-200 dark:border-indigo-800 text-xs text-gray-600 dark:text-gray-300">
          Nhấn <strong>"AI Phân tích tin đăng"</strong> để nhận đánh giá tỷ lệ chuyển đổi lượt xem thành hồ sơ và đề xuất tối ưu từng vị trí tuyển dụng của công ty bạn.
        </div>
      )}

      {insights && (
        <div className="space-y-4 text-xs">
          {insights.aiWarning && (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{insights.aiWarning}</span>
            </div>
          )}

          <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/25 border border-indigo-200/70 dark:border-indigo-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="font-semibold text-gray-800 dark:text-gray-200 leading-relaxed">{insights.headline}</p>
            <div className="flex items-center gap-3 flex-shrink-0">
              <span className="px-3 py-1 rounded-xl bg-white dark:bg-gray-900 border border-indigo-200 dark:border-indigo-800 font-bold text-indigo-600 dark:text-indigo-400">
                Chuyển đổi: {insights.metricsSummary.conversionRatePct}%
              </span>
              <span className="px-3 py-1 rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 font-bold">
                {insights.metricsSummary.pendingApplications} CV chờ xử lý
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 space-y-2.5">
              <p className="font-bold text-gray-700 dark:text-gray-300 uppercase text-[11px] tracking-wider">
                Tin tuyển dụng cần chú ý tối ưu ({insights.underperformingJobs.length})
              </p>
              {insights.underperformingJobs.length === 0 ? (
                <p className="text-gray-400">Chưa có tin đăng nào cần tối ưu.</p>
              ) : (
                insights.underperformingJobs.map((j) => (
                  <div
                    key={j.jobId}
                    className="p-3.5 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-bold text-gray-900 dark:text-white">{j.title}</p>
                      <Link
                        to={`/employer/jobs/${j.jobId}/edit`}
                        className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 flex-shrink-0"
                      >
                        <span>Sửa với AI</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                    <p className="text-[11px] text-amber-700 dark:text-amber-400 font-medium">
                      • Vấn đề: {j.issue} ({j.views} lượt xem • {j.applications} hồ sơ)
                    </p>
                    <p className="text-[11px] text-gray-600 dark:text-gray-300">
                      • Gợi ý AI: {j.suggestion}
                    </p>
                  </div>
                ))
              )}
            </div>

            <div className="lg:col-span-5 space-y-2.5">
              <p className="font-bold text-gray-700 dark:text-gray-300 uppercase text-[11px] tracking-wider flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
                <span>Khuyến nghị xử lý phễu ứng viên</span>
              </p>
              <div className="p-4 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-900/40 space-y-2">
                {insights.pipelineRecommendations.map((rec, idx) => (
                  <p key={idx} className="text-gray-700 dark:text-gray-200 leading-relaxed">
                    • {rec}
                  </p>
                ))}
                <Link
                  to="/employer/candidates"
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline pt-1"
                >
                  <span>Chuyển sang AI Xếp hạng ứng viên</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default EmployerAIInsightsPanel;
