import React from 'react';
import { AlertTriangle, Sparkles, ShieldAlert } from 'lucide-react';
import { AIConfigStatus } from '@/types';

interface AIConfigAlertProps {
  status?: AIConfigStatus | null;
  error?: string | null;
}

const AIConfigAlert: React.FC<AIConfigAlertProps> = ({ status, error }) => {
  return (
    <div className="space-y-3">
      {status && !status.configured && (
        <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 flex-shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-amber-900 dark:text-amber-200 space-y-1">
            <p className="font-bold">Máy chủ chưa được cấu hình AI API Key</p>
            <p className="text-amber-800 dark:text-amber-300 leading-relaxed">
              Hệ thống đang thiết lập provider <code className="font-mono font-semibold">{status.provider}</code> (model{' '}
              <code className="font-mono font-semibold">{status.model}</code>) nhưng thiếu biến{' '}
              <code className="font-mono font-semibold">AI_API_KEY</code> trong <code className="font-mono">server/.env</code>.
              Các tính năng AI xử lý dữ liệu thực tế sẽ hoạt động ngay sau khi quản trị viên bổ sung API Key hợp lệ.
            </p>
          </div>
        </div>
      )}

      {status?.configured && (
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/50 text-[11px] font-semibold">
          <Sparkles className="w-3.5 h-3.5" />
          <span>AI Engine: {status.provider.toUpperCase()} ({status.model})</span>
        </div>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800/60 flex items-start gap-2.5 text-xs text-red-700 dark:text-red-300">
          <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};

export default AIConfigAlert;
