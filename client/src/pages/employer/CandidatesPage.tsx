import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Users,
  Search,
  FileText,
  Download,
  Calendar,
  PlusCircle,
  Mail,
  Phone,
  Sparkles,
  ArrowUpDown,
  Loader2,
} from 'lucide-react';
import { Application, Job, ApplicationStatus, EmployerPrecheckItem } from '@/types';
import { jobService } from '@/services/jobService';
import { applicationService } from '@/services/applicationService';
import { aiService } from '@/services/aiService';
import StatusBadge from '@/components/common/StatusBadge';
import Spinner from '@/components/common/Spinner';
import EmptyState from '@/components/common/EmptyState';
import Modal from '@/components/common/Modal';
import Pagination from '@/components/common/Pagination';
import CandidateCVModal from '@/components/candidates/CandidateCVModal';
import useAuthStore from '@/store/authStore';
import toast from 'react-hot-toast';

const statusOptions: { value: ApplicationStatus; label: string }[] = [
  { value: 'received', label: 'Đã nhận hồ sơ' },
  { value: 'reviewing', label: 'Đang xem xét' },
  { value: 'interview', label: 'Mời phỏng vấn' },
  { value: 'accepted', label: 'Trúng tuyển' },
  { value: 'rejected', label: 'Từ chối' },
];

function parseCandidateSkills(raw: string | string[] | undefined): string[] {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
}

function getCandidateName(app: Application): string {
  return app.candidate_name || app.candidate?.profile?.full_name || 'Ứng viên';
}

function getCandidateEmail(app: Application): string {
  return app.candidate_email || app.candidate?.email || '';
}

function getCandidatePhone(app: Application): string {
  return app.candidate_phone || app.candidate?.profile?.phone || '';
}

const CandidatesPage: React.FC = () => {
  const { user } = useAuthStore();
  const isAdmin = user?.role === 'admin';
  const [searchParams] = useSearchParams();
  const preselectedJobId = searchParams.get('jobId') || '';

  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedJobId, setSelectedJobId] = useState(preselectedJobId);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 15;
  const [totalPages, setTotalPages] = useState(1);
  const [totalApps, setTotalApps] = useState(0);
  const [statusCounts, setStatusCounts] = useState<Record<string, number>>({
    all: 0,
    received: 0,
    reviewing: 0,
    interview: 0,
    accepted: 0,
    rejected: 0,
  });
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [precheckMap, setPrecheckMap] = useState<Record<string, EmployerPrecheckItem>>({});
  const [batchEvaluating, setBatchEvaluating] = useState(false);
  const [sortByAI, setSortByAI] = useState(false);

  // Load jobs first
  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const res = await jobService.getMyJobs({ page: 1, limit: 100 });
        const list = res.data || [];
        setJobs(list);
        if (preselectedJobId) {
          setSelectedJobId(preselectedJobId);
        } else {
          setSelectedJobId('all');
        }
      } catch (err) {
        console.error('Failed to load jobs', err);
        setLoading(false);
      }
    };
    fetchJobs();
  }, [preselectedJobId]);

  // Load applications for selected job or all with server-side pagination
  const fetchApplications = async (targetPage = page, jobKey = selectedJobId, status = statusFilter, keyword = search) => {
    try {
      setLoading(true);
      const res = await applicationService.getCompanyApplications({
        page: targetPage,
        limit: pageSize,
        jobId: jobKey && jobKey !== 'all' ? jobKey : undefined,
        status: status || undefined,
        search: keyword.trim() || undefined,
      });
      const appsList = res.data || [];
      setApplications(appsList);
      if (appsList.length > 0) {
        aiService
          .employerPrecheckApplications(appsList.map((a) => a.id))
          .then((pre) => setPrecheckMap(pre.precheckMap || {}))
          .catch(() => {});
      } else {
        setPrecheckMap({});
      }
      if (res.statusCounts) {
        setStatusCounts(res.statusCounts);
      }
      if (res.pagination) {
        setTotalPages(res.pagination.totalPages || 1);
        setTotalApps(res.pagination.total || 0);
      }
    } catch (err) {
      console.error('Failed to load applications', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchApplications(page, selectedJobId, statusFilter, search);
    }, search ? 300 : 0);
    return () => window.clearTimeout(timer);
  }, [page, selectedJobId, statusFilter, search]);

  const handleStatusChange = async (appId: string, newStatus: ApplicationStatus) => {
    try {
      await applicationService.updateApplicationStatus(appId, newStatus);
      toast.success('Đã cập nhật trạng thái hồ sơ ứng viên.');
      fetchApplications(page, selectedJobId, statusFilter, search);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Không thể cập nhật trạng thái.');
    }
  };

  const handleBatchEvaluate = async () => {
    const unevaluatedIds = applications
      .filter((a) => !precheckMap[a.id]?.aiEvaluation)
      .slice(0, 5)
      .map((a) => a.id);

    const targets = unevaluatedIds.length > 0 ? unevaluatedIds : applications.slice(0, 5).map((a) => a.id);
    if (targets.length === 0) return;

    try {
      setBatchEvaluating(true);
      const res = await aiService.employerBatchEvaluate(targets, unevaluatedIds.length === 0);
      if (res.results && res.results.length > 0) {
        setPrecheckMap((prev) => {
          const next = { ...prev };
          for (const item of res.results) {
            next[item.application_id] = {
              applicationId: item.application_id,
              quickMatchScore: item.evaluation.matchScore,
              matchedSkills: next[item.application_id]?.matchedSkills || [],
              aiEvaluation: item.evaluation,
              evaluatedAt: item.updated_at,
            };
          }
          return next;
        });
        setSortByAI(true);
        toast.success(`AI đã đánh giá và xếp hạng ${res.results.length} hồ sơ ứng viên!`);
      } else if (res.aiWarning) {
        toast.error(res.aiWarning);
      } else {
        toast('Các hồ sơ trên trang này đã có điểm AI.');
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Không thể đánh giá hàng loạt lúc này.');
    } finally {
      setBatchEvaluating(false);
    }
  };

  const displayedApplications = sortByAI
    ? [...applications].sort((a, b) => {
        const scoreA = precheckMap[a.id]?.aiEvaluation?.matchScore ?? precheckMap[a.id]?.quickMatchScore ?? 0;
        const scoreB = precheckMap[b.id]?.aiEvaluation?.matchScore ?? precheckMap[b.id]?.quickMatchScore ?? 0;
        return scoreB - scoreA;
      })
    : applications;

  const selectedJob = jobs.find((j) => j.id === selectedJobId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white">
            {isAdmin ? 'Quản lý hồ sơ ứng viên (Toàn sàn)' : 'Quản lý hồ sơ ứng viên'}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            {isAdmin
              ? 'Giám sát, xem CV chi tiết và hỗ trợ xử lý hồ sơ ứng viên trên toàn hệ thống.'
              : 'Xem xét, tải CV và cập nhật trạng thái tuyển dụng cho từng ứng viên nộp hồ sơ.'}
          </p>
        </div>

        {!isAdmin && (
          <Link
            to="/employer/post-job"
            className="px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-semibold text-xs rounded-xl shadow-md inline-flex items-center gap-2 self-start sm:self-auto"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Đăng tin tuyển dụng</span>
          </Link>
        )}
      </div>

      {/* Pipeline Summary Pills */}
      {jobs.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setStatusFilter('');
              setPage(1);
            }}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
              statusFilter === ''
                ? 'bg-primary-600 text-white border-primary-600'
                : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-800 hover:border-primary-400'
            }`}
          >
            Tất cả ({(statusCounts.all || 0).toLocaleString('vi-VN')})
          </button>
          {statusOptions.map((opt) => {
            const count = statusCounts[opt.value] || 0;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setStatusFilter(opt.value);
                  setPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                  statusFilter === opt.value
                    ? 'bg-primary-600 text-white border-primary-600'
                    : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-800 hover:border-primary-400'
                }`}
              >
                {opt.label} ({count.toLocaleString('vi-VN')})
              </button>
            );
          })}
        </div>
      )}

      {/* Filter and Job Switcher Bar */}
      <div className="bg-white dark:bg-gray-900 p-4 rounded-2xl border border-gray-100 dark:border-gray-800 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5">
          <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1">
            Chọn tin tuyển dụng
          </label>
          <select
            value={selectedJobId}
            onChange={(e) => {
              setSelectedJobId(e.target.value);
              setPage(1);
            }}
            disabled={jobs.length === 0}
            className="w-full px-3 py-2 text-xs bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white font-medium"
          >
            {jobs.length === 0 ? (
              <option value="">Chưa có tin tuyển dụng nào</option>
            ) : (
              <>
                <option value="all">🌟 Tất cả tin tuyển dụng (Toàn bộ ứng viên)</option>
                {jobs.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.company_name ? `${job.title} (${job.company_name})` : job.title}
                  </option>
                ))}
              </>
            )}
          </select>
        </div>

        <div className="md:col-span-4">
          <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1">
            Tìm ứng viên / kỹ năng
          </label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Tên, email hoặc kỹ năng..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-3 py-2 text-xs bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
            />
          </div>
        </div>

        <div className="md:col-span-3">
          <label className="block text-[11px] font-semibold text-gray-500 uppercase tracking-wider mb-1">
            Lọc trạng thái
          </label>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-full px-3 py-2 text-xs bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
          >
            <option value="">Tất cả trạng thái</option>
            {statusOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* AI Screening & Ranking Bar */}
      {applications.length > 0 && (
        <div className="bg-indigo-50/70 dark:bg-indigo-950/25 border border-indigo-200/70 dark:border-indigo-900/40 px-4 py-3 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-indigo-800 dark:text-indigo-200">
            <Sparkles className="w-4 h-4 text-indigo-600 flex-shrink-0" />
            <span>
              <strong>AI Sàng lọc & Xếp hạng ứng viên:</strong> Tự động đối chiếu kỹ năng và chấm điểm độ phù hợp tham khảo (NTD luôn giữ quyền quyết định).
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={() => setSortByAI((v) => !v)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors ${
                sortByAI
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white dark:bg-gray-900 text-gray-700 dark:text-gray-200 border-gray-200 dark:border-gray-700 hover:border-indigo-400'
              }`}
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              <span>{sortByAI ? 'Đang xếp theo AI Fit' : 'Xếp hạng theo AI Fit'}</span>
            </button>
            <button
              type="button"
              disabled={batchEvaluating}
              onClick={handleBatchEvaluate}
              className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
            >
              {batchEvaluating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>{batchEvaluating ? 'Đang chấm AI...' : 'AI Đánh giá nhanh (5 CV)'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Candidates List Table */}
      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner size="lg" />
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Bạn chưa có tin tuyển dụng nào"
          description="Hãy đăng tin tuyển dụng đầu tiên để bắt đầu tiếp nhận và quản lý hồ sơ ứng viên."
          action={
            <Link
              to="/employer/post-job"
              className="mt-4 px-6 py-2 bg-primary-600 text-white rounded-xl text-xs font-semibold hover:bg-primary-700 inline-block"
            >
              Đăng tin ngay
            </Link>
          }
        />
      ) : applications.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Chưa có ứng viên phù hợp cho vị trí này"
          description="Hồ sơ của các ứng viên ứng tuyển sẽ hiển thị tại đây ngay khi có người nộp."
        />
      ) : (
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/40 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                  <th className="py-4 px-6">Ứng viên</th>
                  <th className="py-4 px-6">Ngày ứng tuyển</th>
                  <th className="py-4 px-6">Trạng thái hiện tại</th>
                  <th className="py-4 px-6">Chuyển trạng thái</th>
                  <th className="py-4 px-6 text-right">Hồ sơ & CV</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-xs">
                {displayedApplications.map((app) => {
                  const skills = parseCandidateSkills(app.candidate_skills || app.candidate?.profile?.skills);
                  const email = getCandidateEmail(app);
                  const phone = getCandidatePhone(app);
                  const pre = precheckMap[app.id];
                  const aiScore = pre?.aiEvaluation?.matchScore;
                  const displayScore = aiScore ?? pre?.quickMatchScore;
                  return (
                    <tr key={app.id} className="hover:bg-gray-50/60 dark:hover:bg-gray-800/40 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold text-gray-900 dark:text-white">{getCandidateName(app)}</p>
                          {displayScore !== undefined && (
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                                aiScore !== undefined
                                  ? aiScore >= 75
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800'
                                    : aiScore >= 55
                                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800'
                                    : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800'
                                  : 'bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700'
                              }`}
                            >
                              <Sparkles className="w-2.5 h-2.5" />
                              <span>
                                {aiScore !== undefined
                                  ? `AI: ${aiScore}% • ${pre?.aiEvaluation?.fitTier || ''}`
                                  : `Khớp kỹ năng: ${displayScore}%`}
                              </span>
                            </span>
                          )}
                        </div>
                        {app.job_title && (
                          <span className="inline-block my-0.5 px-2 py-0.5 rounded-md bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 text-[10px] font-semibold">
                            Ứng tuyển: {app.job_title}
                          </span>
                        )}
                        {email && <p className="text-[11px] text-gray-500 mt-0.5">{email}</p>}
                        {phone && <p className="text-[11px] text-gray-500">SĐT: {phone}</p>}
                        {skills.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {skills.slice(0, 3).map((skill) => (
                              <span
                                key={skill}
                                className="px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-800 text-[10px] font-medium text-gray-600 dark:text-gray-300"
                              >
                                {skill}
                              </span>
                            ))}
                            {skills.length > 3 && (
                              <span className="text-[10px] text-gray-400">+{skills.length - 3}</span>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="py-4 px-6 text-gray-500 whitespace-nowrap">
                        <span className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5" />
                          {new Date(app.applied_at).toLocaleDateString('vi-VN')}
                        </span>
                      </td>

                      <td className="py-4 px-6 whitespace-nowrap">
                        <StatusBadge status={app.status} />
                      </td>

                      <td className="py-4 px-6 whitespace-nowrap">
                        <select
                          value={app.status}
                          onChange={(e) => handleStatusChange(app.id, e.target.value as ApplicationStatus)}
                          className="px-2.5 py-1 text-xs bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none text-gray-800 dark:text-gray-200"
                        >
                          {statusOptions.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => setSelectedApp(app)}
                            className="px-3.5 py-1.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all"
                            title="Mở toàn bộ hồ sơ CV của ứng viên"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>Xem CV chi tiết</span>
                          </button>

                          {app.cv_file && (
                            <a
                              href={app.cv_file}
                              target="_blank"
                              rel="noopener noreferrer"
                              download
                              className="p-1.5 rounded-xl text-gray-500 hover:text-primary-600 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                              title="Tải file PDF gốc"
                            >
                              <Download className="w-4 h-4" />
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="p-4 border-t border-gray-100 dark:border-gray-800 flex justify-between items-center text-xs">
              <span className="text-gray-500">
                Hiển thị {(page - 1) * pageSize + 1} - {Math.min(page * pageSize, totalApps)} trong {totalApps.toLocaleString('vi-VN')} hồ sơ
              </span>
              <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />
            </div>
          )}
        </div>
      )}

      {/* Candidate Full CV Modal */}
      <CandidateCVModal
        application={selectedApp}
        onClose={() => setSelectedApp(null)}
        onStatusChange={handleStatusChange}
      />
    </div>
  );
};

export default CandidatesPage;

