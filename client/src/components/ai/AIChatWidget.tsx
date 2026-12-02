import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bot,
  Send,
  X,
  Plus,
  History,
  Trash2,
  Sparkles,
  MapPin,
  Briefcase,
  ExternalLink,
  Loader2,
  Lock,
  AlertTriangle,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { AIConfigStatus, AIConversation, AIChatMessage, AdminAlertsReport } from '@/types';
import { aiService } from '@/services/aiService';
import { formatSalary } from '@/components/jobs/JobCard';
import useAuthStore from '@/store/authStore';

const QUICK_PROMPTS = [
  'Tìm việc làm React hoặc TypeScript đang tuyển',
  'Gợi ý kỹ năng cần học để làm Backend Developer',
  'Hướng dẫn viết CV IT nổi bật cho ứng viên',
  'Các câu hỏi phỏng vấn phổ biến và cách trả lời',
];

const ADMIN_QUICK_PROMPTS = [
  'Thống kê tổng quan người dùng, công ty, tin tuyển dụng và hồ sơ hiện tại',
  'Có những cảnh báo tin bất thường, chờ duyệt lâu hoặc NTD vi phạm nào?',
  'Top ngành nghề và doanh nghiệp tuyển dụng nổi bật nhất trên hệ thống',
  'Đề xuất công việc Quản trị viên cần ưu tiên xử lý hôm nay',
];

const EMPLOYER_QUICK_PROMPTS = [
  'Thống kê tin tuyển dụng, lượt xem và hồ sơ ứng tuyển của công ty tôi',
  'Những hồ sơ ứng viên nào đang chờ xử lý và kỹ năng nổi bật của họ?',
  'Gợi ý cải thiện tin tuyển dụng có nhiều lượt xem nhưng ít hồ sơ nộp',
  'Gợi ý bộ câu hỏi phỏng vấn thực tế cho vị trí đang tuyển nhiều nhất',
];

const AIChatWidget: React.FC = () => {
  const { isAuthenticated, user } = useAuthStore();
  const isAdmin = user?.role === 'admin';
  const isEmployer = user?.role === 'employer';
  const [open, setOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const [status, setStatus] = useState<AIConfigStatus | null>(null);
  const [conversations, setConversations] = useState<AIConversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | undefined>(undefined);
  const [messages, setMessages] = useState<AIChatMessage[]>([]);

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingConv, setLoadingConv] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [adminFallbackAlerts, setAdminFallbackAlerts] = useState<AdminAlertsReport | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    aiService.getStatus().then(setStatus).catch(() => {});
    if (isAuthenticated) {
      aiService
        .listConversations()
        .then((res) => setConversations(res.data || []))
        .catch(() => {});
    }
  }, [open, isAuthenticated]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleSelectConversation = async (convId: string) => {
    try {
      setLoadingConv(true);
      setError(null);
      const res = await aiService.getConversationMessages(convId);
      setActiveConvId(convId);
      setMessages(res.messages || []);
      setShowHistory(false);
    } catch (err: any) {
      setError(err.message || 'Không thể tải lịch sử hội thoại.');
    } finally {
      setLoadingConv(false);
    }
  };

  const handleNewChat = () => {
    setActiveConvId(undefined);
    setMessages([]);
    setError(null);
    setShowHistory(false);
  };

  const handleDeleteConversation = async (convId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await aiService.deleteConversation(convId);
      setConversations((prev) => prev.filter((c) => c.id !== convId));
      if (activeConvId === convId) {
        handleNewChat();
      }
    } catch {
      // ignore
    }
  };

  const handleSend = async (promptText?: string) => {
    const text = (promptText ?? input).trim();
    if (!text || sending) return;

    setError(null);
    setAdminFallbackAlerts(null);
    if (!promptText) setInput('');

    const tempUserMsg: AIChatMessage = {
      id: `temp-${Date.now()}`,
      role: 'user',
      content: text,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      setSending(true);
      const res = await aiService.sendChatMessage({
        conversationId: activeConvId,
        message: text,
      });
      setActiveConvId(res.conversation.id);
      setMessages((prev) => [
        ...prev.filter((m) => m.id !== tempUserMsg.id),
        res.userMessage,
        res.assistantMessage,
      ]);
      setConversations((prev) => {
        const filtered = prev.filter((c) => c.id !== res.conversation.id);
        return [res.conversation, ...filtered];
      });
    } catch (err: any) {
      setMessages((prev) => prev.filter((m) => m.id !== tempUserMsg.id));
      if (!promptText) setInput(text);
      setError(err?.response?.data?.message || err.message || 'Không thể nhận phản hồi từ AI lúc này.');
      if (isAdmin) {
        aiService.adminGetAlerts().then((r) => setAdminFallbackAlerts(r.report)).catch(() => {});
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {open && (
        <div className="mb-3 w-[calc(100vw-2rem)] sm:w-[420px] h-[560px] max-h-[80vh] bg-white dark:bg-gray-900 rounded-3xl shadow-2xl border border-gray-200/80 dark:border-gray-800 flex flex-col overflow-hidden animate-fade-in">
          {/* Header */}
          <div className={`px-4 py-3.5 text-white flex items-center justify-between flex-shrink-0 ${
            isAdmin
              ? 'bg-gradient-to-r from-red-600 via-indigo-700 to-indigo-600'
              : 'bg-gradient-to-r from-primary-600 to-indigo-600'
          }`}>
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                {isAdmin ? <ShieldCheck className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
              </div>
              <div>
                <h3 className="font-bold text-sm leading-tight flex items-center gap-1.5">
                  <span>
                    {isAdmin
                      ? 'Trợ lý AI Quản trị'
                      : isEmployer
                      ? 'Trợ lý AI Nhà Tuyển Dụng'
                      : 'Trợ lý AI Timviec'}
                  </span>
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                </h3>
                <p className="text-[11px] text-primary-100">
                  {status?.configured
                    ? `Hoạt động • ${status.model}`
                    : isAdmin
                    ? 'Truy vấn số liệu & cảnh báo thực tế'
                    : isEmployer
                    ? 'Tư vấn tin đăng & sàng lọc ứng viên'
                    : 'Tư vấn nghề nghiệp & việc làm'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              {isAuthenticated && (
                <>
                  <button
                    type="button"
                    onClick={() => setShowHistory(!showHistory)}
                    className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
                    title="Lịch sử hội thoại"
                  >
                    <History className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNewChat}
                    className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
                    title="Cuộc trò chuyện mới"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
                aria-label="Đóng chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Main Body */}
          {!isAuthenticated ? (
            <div className="flex-1 p-6 flex flex-col items-center justify-center text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400 flex items-center justify-center">
                <Lock className="w-7 h-7" />
              </div>
              <div>
                <h4 className="font-bold text-gray-900 dark:text-white text-base">
                  Đăng nhập để trò chuyện với AI
                </h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1.5 leading-relaxed">
                  Trợ lý AI sẽ tư vấn việc làm thực tế trên Timviec, góp ý CV và lưu lại lịch sử hội thoại riêng cho tài khoản của bạn.
                </p>
              </div>
              <Link
                to="/login"
                onClick={() => setOpen(false)}
                className="px-6 py-2.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl text-xs font-semibold shadow-md transition-colors"
              >
                Đăng nhập ngay
              </Link>
            </div>
          ) : showHistory ? (
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              <div className="flex items-center justify-between px-2 py-1">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                  Lịch sử tư vấn ({conversations.length})
                </span>
                <button
                  type="button"
                  onClick={() => setShowHistory(false)}
                  className="text-xs font-semibold text-primary-600 hover:underline"
                >
                  Quay lại chat
                </button>
              </div>

              {conversations.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-8">Chưa có lịch sử hội thoại nào.</p>
              ) : (
                conversations.map((conv) => (
                  <div
                    key={conv.id}
                    onClick={() => handleSelectConversation(conv.id)}
                    className={`p-3 rounded-xl border cursor-pointer flex items-center justify-between gap-2 transition-colors ${
                      activeConvId === conv.id
                        ? 'bg-primary-50 dark:bg-primary-950/40 border-primary-300 dark:border-primary-700'
                        : 'bg-gray-50 dark:bg-gray-800/50 border-gray-100 dark:border-gray-800 hover:border-primary-200'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-gray-800 dark:text-gray-200 truncate">
                        {conv.title}
                      </p>
                      <p className="text-[10px] text-gray-400 mt-0.5">
                        {new Date(conv.updated_at).toLocaleString('vi-VN')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => handleDeleteConversation(conv.id, e)}
                      className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg"
                      title="Xóa hội thoại"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          ) : (
            <>
              {/* Messages Container */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {status && !status.configured && (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-[11px] text-amber-800 dark:text-amber-300 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                    <span>
                      Chưa cấu hình <code className="font-mono font-semibold">AI_API_KEY</code> trên server. Chatbot sẽ hoạt động ngay sau khi thêm key.
                    </span>
                  </div>
                )}

                {loadingConv ? (
                  <div className="flex justify-center py-10">
                    <Loader2 className="w-6 h-6 animate-spin text-primary-600" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="space-y-4 py-2">
                    <div className="p-3.5 rounded-2xl bg-gray-100 dark:bg-gray-800 text-xs text-gray-700 dark:text-gray-300 leading-relaxed">
                      {isAdmin ? (
                        <>
                          Xin chào Quản trị viên <span className="font-semibold">{user?.email}</span>! Tôi có thể truy vấn trực tiếp số liệu hệ thống, tình hình tin tuyển dụng, hồ sơ ứng tuyển và cảnh báo vận hành từ SQL Server.
                        </>
                      ) : isEmployer ? (
                        <>
                          Xin chào Nhà tuyển dụng <span className="font-semibold">{user?.email}</span>! Tôi có thể thống kê hiệu quả tin đăng của công ty bạn, tóm tắt hồ sơ chờ duyệt và gợi ý tối ưu JD.
                        </>
                      ) : (
                        <>
                          Xin chào <span className="font-semibold">{user?.email}</span>! Tôi là trợ lý AI của Timviec. Bạn muốn tìm việc làm thực tế trên hệ thống, tư vấn CV hay chuẩn bị phỏng vấn?
                        </>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider px-1">
                        Gợi ý câu hỏi nhanh:
                      </p>
                      {(isAdmin ? ADMIN_QUICK_PROMPTS : isEmployer ? EMPLOYER_QUICK_PROMPTS : QUICK_PROMPTS).map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => handleSend(q)}
                          className="w-full text-left px-3 py-2 rounded-xl bg-primary-50/70 hover:bg-primary-100 dark:bg-primary-950/30 dark:hover:bg-primary-900/40 text-xs text-primary-700 dark:text-primary-300 font-medium transition-colors"
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[88%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed whitespace-pre-line ${
                          msg.role === 'user'
                            ? 'bg-primary-600 text-white rounded-br-sm'
                            : 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 rounded-bl-sm'
                        }`}
                      >
                        {msg.content}
                      </div>

                      {msg.role === 'assistant' && msg.suggestedRoutes && msg.suggestedRoutes.length > 0 && (
                        <div className="mt-2 w-[92%] flex flex-wrap gap-1.5">
                          {msg.suggestedRoutes.map((route) => (
                            <Link
                              key={`${route.path}-${route.label}`}
                              to={route.path}
                              onClick={() => setOpen(false)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-[11px] font-semibold transition-colors"
                            >
                              <span>{route.label}</span>
                              <ArrowRight className="w-3 h-3" />
                            </Link>
                          ))}
                        </div>
                      )}

                      {msg.role === 'assistant' && msg.recommendedJobs && msg.recommendedJobs.length > 0 && (
                        <div className="mt-2 w-[92%] space-y-2">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                            Việc làm thực tế liên quan trên Timviec:
                          </p>
                          {msg.recommendedJobs.map((job) => (
                            <Link
                              key={job.id}
                              to={`/jobs/${job.id}`}
                              onClick={() => setOpen(false)}
                              className="block p-2.5 rounded-xl bg-white dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 hover:border-primary-400 transition-colors group"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <p className="font-bold text-xs text-gray-900 dark:text-white group-hover:text-primary-600 line-clamp-1">
                                  {job.title}
                                </p>
                                <ExternalLink className="w-3 h-3 text-gray-400 flex-shrink-0 mt-0.5" />
                              </div>
                              <p className="text-[11px] text-gray-500 mt-0.5 flex items-center gap-1">
                                <Briefcase className="w-3 h-3" />
                                <span>{job.company_name || 'Doanh nghiệp'}</span>
                              </p>
                              <div className="flex items-center justify-between mt-1.5 text-[10px]">
                                <span className="text-gray-500 flex items-center gap-1">
                                  <MapPin className="w-3 h-3" />
                                  {job.location || 'Toàn quốc'}
                                </span>
                                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                  {formatSalary(job.salary_min, job.salary_max)}
                                </span>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  ))
                )}

                {sending && (
                  <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                    <Loader2 className="w-4 h-4 animate-spin text-primary-600" />
                    <span>AI đang phân tích dữ liệu việc làm thực tế...</span>
                  </div>
                )}

                {error && (
                  <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 text-[11px] text-red-700 dark:text-red-300 space-y-2">
                    <p className="font-semibold">{error}</p>
                    {isAdmin && adminFallbackAlerts && (
                      <div className="pt-2 border-t border-red-200/70 dark:border-red-800/70 text-gray-700 dark:text-gray-200 space-y-1">
                        <p className="font-bold text-[10px] uppercase text-gray-500">
                          Cảnh báo SQL Server trực tiếp ({adminFallbackAlerts.totalAlerts} mục):
                        </p>
                        {adminFallbackAlerts.alerts.slice(0, 3).map((al) => (
                          <Link
                            key={al.id}
                            to={al.actionPath}
                            onClick={() => setOpen(false)}
                            className="block p-1.5 rounded-lg bg-white/80 dark:bg-gray-900/80 border border-gray-200 dark:border-gray-700 hover:border-indigo-400"
                          >
                            <span className="font-semibold">{al.title}</span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Input Bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend();
                }}
                className="p-3 border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 flex items-center gap-2 flex-shrink-0"
              >
                <input
                  id="ai-chat-input"
                  name="message"
                  aria-label="Nhập câu hỏi tư vấn"
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  disabled={sending}
                  placeholder={
                    isAdmin
                      ? 'Hỏi số liệu, cảnh báo, xu hướng...'
                      : isEmployer
                      ? 'Hỏi hiệu quả tin đăng, CV, phỏng vấn...'
                      : 'Hỏi việc làm, CV, phỏng vấn...'
                  }
                  className="flex-1 px-3.5 py-2.5 text-xs bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  className="p-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 disabled:opacity-50 text-white transition-colors"
                  aria-label="Gửi tin nhắn"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </div>
      )}

      {/* Floating Launcher */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-primary-600 to-indigo-600 hover:from-primary-700 hover:to-indigo-700 text-white font-bold text-xs sm:text-sm shadow-xl shadow-primary-500/30 transition-all hover:scale-105"
      >
        <Sparkles className="w-4 h-4 text-amber-300" />
        <span>{open ? 'Thu gọn AI' : 'Trợ lý AI'}</span>
      </button>
    </div>
  );
};

export default AIChatWidget;
