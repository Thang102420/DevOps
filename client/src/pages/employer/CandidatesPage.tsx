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
} from 'lucide-react';
import { Application, Job, ApplicationStatus } from '@/types';
import { jobService } from '@/services/jobService';
import { applicationService } from '@/services/applicationService';
import StatusBadge from '@/components/common/StatusBadge';
import Spinner from '@/components/common/Spinner';
import EmptyState from '@/components/common/EmptyState';
import Modal from '@/components/common/Modal';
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
  const [searchParams] = useSearchParams();
  const preselectedJobId = searchParams.get('jobId') || '';

  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedJobId, setSelectedJobId] = useState(preselectedJobId);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);

  // Load jobs first
  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const res = await jobService.getMyJobs({ limit: 100 });
        const list = res.data || [];
        setJobs(list);
        if (preselectedJobId) {
          setSelectedJobId(preselectedJobId);
        } else if (list.length > 0) {
          setSelectedJobId(list[0].id);
        } else {
          setLoading(false);
        }
      } catch (err) {
        console.error('Failed to load jobs', err);
        setLoading(false);
      }
    };
    fetchJobs();
  }, [preselectedJobId]);

  // Load applications for selected job
  const fetchApplications = async () => {
    if (!selectedJobId) {
      setApplications([]);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const res = await applicationService.getJobApplications(selectedJobId, { limit: 50 });
      setApplications(res.data || []);
    } catch (err) {
      console.error('Failed to load applications', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, [selectedJobId]);

  const handleStatusChange = async (appId: string, newStatus: ApplicationStatus) => {
    try {
      await applicationService.updateApplicationStatus(appId, newStatus);
      toast.success('Đã cập nhật trạng thái hồ sơ ứng viên.');
      fetchApplications();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Không thể cập nhật trạng thái.');
    }
  };

  const selectedJob = jobs.find((j) => j.id === selectedJobId);

  const filteredApps = applications.filter((app) => {
    const matchStatus = !statusFilter || app.status === statusFilter;
    const keyword = search.trim().toLowerCase();
    if (!keyword) return matchStatus;

    const name = getCandidateName(app).toLowerCase();
    const email = getCandidateEmail(app).toLowerCase();
    const skills = parseCandidateSkills(app.candidate_skills || app.candidate?.profile?.skills)
      .join(' ')
      .toLowerCase();
    return matchStatus && (name.includes(keyword) || email.includes(keyword) || skills.includes(keyword));
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-900 dark:text-white">
            Quản lý hồ sơ ứng viên
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Xem xét, tải CV và cập nhật trạng thái tuyển dụng cho từng ứng viên nộp hồ sơ.
          </p>
        </div>

        <Link
          to="/employer/post-job"
          className="px-4 py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-semibold text-xs rounded-xl shadow-md inline-flex items-center gap-2 self-start sm:self-auto"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Đăng tin tuyển dụng</span>
        </Link>
      </div>

      {/* Pipeline Summary Pills */}
      {jobs.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setStatusFilter('')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
              statusFilter === ''
                ? 'bg-primary-600 text-white border-primary-600'
                : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-800 hover:border-primary-400'
            }`}
          >
            Tất cả ({applications.length})
          </button>
          {statusOptions.map((opt) => {
            const count = applications.filter((a) => a.status === opt.value).length;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                  statusFilter === opt.value
                    ? 'bg-primary-600 text-white border-primary-600'
                    : 'bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-800 hover:border-primary-400'
                }`}
              >
                {opt.label} ({count})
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
            onChange={(e) => setSelectedJobId(e.target.value)}
            disabled={jobs.length === 0}
            className="w-full px-3 py-2 text-xs bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
          >
            {jobs.length === 0 ? (
              <option value="">Chưa có tin tuyển dụng nào</option>
            ) : (
              jobs.map((job) => (
                <option key={job.id} value={job.id}>
                  {job.company_name ? `${job.title} (${job.company_name})` : job.title}
                </option>
              ))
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
              onChange={(e) => setSearch(e.target.value)}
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
            onChange={(e) => setStatusFilter(e.target.value)}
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
      ) : filteredApps.length === 0 ? (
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
                {filteredApps.map((app) => {
                  const skills = parseCandidateSkills(app.candidate_skills || app.candidate?.profile?.skills);
                  const email = getCandidateEmail(app);
                  const phone = getCandidatePhone(app);
                  return (
                    <tr key={app.id} className="hover:bg-gray-50/60 dark:hover:bg-gray-800/40 transition-colors">
                      <td className="py-4 px-6">
                        <p className="font-bold text-gray-900 dark:text-white">{getCandidateName(app)}</p>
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
                            className="px-2.5 py-1.5 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 text-xs font-semibold flex items-center gap-1 hover:bg-gray-200 dark:hover:bg-gray-700"
                            title="Xem chi tiết hồ sơ"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>Chi tiết</span>
                          </button>

                          {app.cv_file ? (
                            <a
                              href={app.cv_file}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-3 py-1.5 rounded-lg bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold flex items-center gap-1 shadow-sm"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Xem CV</span>
                            </a>
                          ) : (
                            <span className="text-gray-400 text-[11px]">Không có CV</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Candidate Application Detail Modal */}
      {selectedApp && (
        <Modal
          isOpen={!!selectedApp}
          onClose={() => setSelectedApp(null)}
          title={`Hồ sơ ứng viên: ${getCandidateName(selectedApp)}`}
          size="md"
        >
          <div className="space-y-4">
            <div className="text-xs text-gray-500 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl space-y-1.5">
              <div>
                Ứng tuyển vị trí:{' '}
                <span className="font-semibold text-gray-900 dark:text-white">
                  {selectedJob?.title || selectedApp.job?.title || 'Vị trí tuyển dụng'}
                </span>
              </div>
              {getCandidateEmail(selectedApp) && (
                <div className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5" />
                  <span>{getCandidateEmail(selectedApp)}</span>
                </div>
              )}
              {getCandidatePhone(selectedApp) && (
                <div className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5" />
                  <span>{getCandidatePhone(selectedApp)}</span>
                </div>
              )}
            </div>

            {parseCandidateSkills(selectedApp.candidate_skills || selectedApp.candidate?.profile?.skills).length > 0 && (
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Kỹ năng</p>
                <div className="flex flex-wrap gap-1.5">
                  {parseCandidateSkills(selectedApp.candidate_skills || selectedApp.candidate?.profile?.skills).map(
                    (skill) => (
                      <span
                        key={skill}
                        className="px-2.5 py-1 rounded-lg bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-xs font-medium"
                      >
                        {skill}
                      </span>
                    )
                  )}
                </div>
              </div>
            )}

            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Thư giới thiệu</p>
              <div className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-line leading-relaxed p-3 bg-gray-50 dark:bg-gray-800/60 rounded-xl">
                {selectedApp.cover_letter || 'Ứng viên không để lại thư giới thiệu.'}
              </div>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default CandidatesPage;

