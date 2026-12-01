import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Banknote,
  Clock,
  Briefcase,
  Building2,
  Calendar,
  Send,
  CheckCircle,
  FileText,
  Upload,
  ArrowLeft,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';
import { Job } from '@/types';
import { jobService } from '@/services/jobService';
import { applicationService } from '@/services/applicationService';
import useAuthStore from '@/store/authStore';
import { formatSalary } from '@/components/jobs/JobCard';
import Modal from '@/components/common/Modal';
import Spinner from '@/components/common/Spinner';
import toast from 'react-hot-toast';

const JobDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile, isAuthenticated } = useAuthStore();

  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);

  // Apply Modal state
  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [useProfileCV, setUseProfileCV] = useState(true);
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [coverLetter, setCoverLetter] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [applied, setApplied] = useState(false);

  useEffect(() => {
    if (!id) return;
    const fetchJob = async () => {
      try {
        setLoading(true);
        const res = await jobService.getJob(id);
        setJob(res.job || res.data || null);
      } catch (err: any) {
        toast.error('Không tìm thấy thông tin công việc.');
      } finally {
        setLoading(false);
      }
    };
    fetchJob();
  }, [id]);

  const handleOpenApplyModal = () => {
    if (!isAuthenticated) {
      toast('Vui lòng đăng nhập để ứng tuyển', { icon: '🔒' });
      navigate('/login');
      return;
    }
    if (user?.role !== 'candidate') {
      toast.error('Chỉ tài khoản Ứng viên mới có thể nộp đơn ứng tuyển.');
      return;
    }
    setApplyModalOpen(true);
  };

  const handleApplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!job) return;

    if (!useProfileCV && !cvFile) {
      toast.error('Vui lòng đính kèm file CV của bạn.');
      return;
    }

    try {
      setSubmitting(true);
      const formData = new FormData();
      formData.append('job_id', job.id);
      formData.append('cover_letter', coverLetter);

      if (!useProfileCV && cvFile) {
        formData.append('cv_file', cvFile);
      }

      await applicationService.applyForJob(formData);
      toast.success('Nộp đơn ứng tuyển thành công! Nhà tuyển dụng sẽ sớm liên hệ.');
      setApplied(true);
      setApplyModalOpen(false);
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Có lỗi xảy ra khi nộp hồ sơ.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Công việc không tồn tại hoặc đã bị gỡ</h2>
        <Link to="/jobs" className="mt-4 inline-flex items-center gap-2 text-primary-600 font-semibold">
          <ArrowLeft className="w-4 h-4" /> Quay lại danh sách việc làm
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      {/* Back button */}
      <Link
        to="/jobs"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-primary-600 mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Quay lại tìm kiếm</span>
      </Link>

      {/* Hero Header Card */}
      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 sm:p-8 shadow-sm mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-5">
            <div className="w-20 h-20 rounded-2xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 overflow-hidden flex items-center justify-center flex-shrink-0">
              {job.company?.logo ? (
                <img src={job.company.logo} alt={job.company.company_name} className="w-full h-full object-cover" />
              ) : (
                <Building2 className="w-10 h-10 text-gray-400" />
              )}
            </div>

            <div>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-gray-900 dark:text-white">
                {job.title}
              </h1>

              <div className="flex flex-wrap items-center gap-3 mt-2">
                <Link
                  to={`/companies/${job.company?.id}`}
                  className="font-semibold text-primary-600 hover:text-primary-700 dark:text-primary-400 text-sm flex items-center gap-1"
                >
                  {job.company?.company_name}
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
                <span className="text-gray-300 dark:text-gray-700">•</span>
                <span className="text-xs text-gray-500 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {job.location || 'Toàn quốc'}
                </span>
                <span className="text-gray-300 dark:text-gray-700">•</span>
                <span className="text-xs text-gray-500 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  Hạn nộp: {job.deadline ? new Date(job.deadline).toLocaleDateString('vi-VN') : 'Không giới hạn'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 mt-4">
                <span className="px-3 py-1 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 font-bold text-xs rounded-lg">
                  {formatSalary(job.salary_min, job.salary_max)}
                </span>
                <span className="px-3 py-1 bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 font-medium text-xs rounded-lg">
                  {job.job_type.toUpperCase()}
                </span>
                <span className="px-3 py-1 bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 font-medium text-xs rounded-lg capitalize">
                  {job.level}
                </span>
              </div>
            </div>
          </div>

          {/* Action Button */}
          <div className="flex-shrink-0">
            {applied ? (
              <button
                disabled
                className="w-full md:w-auto px-8 py-3.5 rounded-xl bg-emerald-600 text-white font-semibold flex items-center justify-center gap-2 cursor-not-allowed"
              >
                <CheckCircle className="w-5 h-5" />
                <span>Đã nộp đơn</span>
              </button>
            ) : (
              <button
                onClick={handleOpenApplyModal}
                className="w-full md:w-auto px-8 py-3.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white font-semibold flex items-center justify-center gap-2 shadow-lg shadow-primary-500/25 transition-all"
              >
                <Send className="w-4 h-4" />
                <span>Ứng tuyển ngay</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Grid: Details & Company Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Job Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Job Description Card */}
          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 sm:p-8 shadow-sm">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary-600" />
              <span>Mô tả công việc</span>
            </h2>
            <div className="text-sm leading-relaxed text-gray-700 dark:text-gray-300 whitespace-pre-line">
              {job.description}
            </div>
          </div>

          {/* Requirements Card */}
          {job.requirements && (
            <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 sm:p-8 shadow-sm">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-primary-600" />
                <span>Yêu cầu ứng viên</span>
              </h2>
              <div className="text-sm leading-relaxed text-gray-700 dark:text-gray-300 whitespace-pre-line">
                {job.requirements}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Company Info */}
        <div className="space-y-6">
          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
            <h3 className="font-bold text-gray-900 dark:text-white text-base mb-4">
              Về công ty
            </h3>

            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 overflow-hidden flex items-center justify-center flex-shrink-0">
                  {job.company?.logo ? (
                    <img src={job.company.logo} alt={job.company.company_name} className="w-full h-full object-cover" />
                  ) : (
                    <Building2 className="w-6 h-6 text-gray-400" />
                  )}
                </div>
                <div>
                  <h4 className="font-semibold text-sm text-gray-900 dark:text-white">
                    {job.company?.company_name}
                  </h4>
                  <p className="text-xs text-gray-500">{job.company?.industry || 'Công nghệ thông tin'}</p>
                </div>
              </div>

              <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed line-clamp-4">
                {job.company?.description || 'Chưa cập nhật giới thiệu công ty.'}
              </p>

              <div className="pt-3 border-t border-gray-100 dark:border-gray-800 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-500">Quy mô:</span>
                  <span className="font-medium text-gray-800 dark:text-gray-200">{job.company?.size || 'Đang cập nhật'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Địa chỉ:</span>
                  <span className="font-medium text-gray-800 dark:text-gray-200">{job.company?.location || 'Toàn quốc'}</span>
                </div>
                {job.company?.website && (
                  <div className="flex justify-between">
                    <span className="text-gray-500">Website:</span>
                    <a
                      href={job.company.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary-600 hover:underline flex items-center gap-1 font-medium"
                    >
                      Truy cập <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>

              <Link
                to={`/companies/${job.company?.id}`}
                className="w-full mt-4 py-2.5 px-4 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <span>Xem trang công ty</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Apply Modal */}
      <Modal
        isOpen={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        title={`Ứng tuyển vị trí: ${job.title}`}
        size="lg"
      >
        <form onSubmit={handleApplySubmit} className="space-y-5">
          {/* Candidate Profile summary */}
          <div className="p-4 bg-gray-50 dark:bg-gray-800/60 rounded-xl border border-gray-200/60 dark:border-gray-700">
            <p className="text-xs text-gray-500">Họ và tên ứng viên:</p>
            <p className="text-sm font-semibold text-gray-900 dark:text-white">{profile?.full_name || user?.email}</p>
            <p className="text-xs text-gray-500 mt-1">Email: {user?.email}</p>
          </div>

          {/* CV Selection */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2 uppercase tracking-wider">
              Chọn hồ sơ CV ứng tuyển
            </label>

            {profile?.cv_url && (
              <label className="flex items-center gap-3 p-3 border border-gray-200 dark:border-gray-700 rounded-xl cursor-pointer hover:bg-primary-50/30 dark:hover:bg-primary-950/20 mb-3">
                <input
                  type="radio"
                  name="cv_choice"
                  checked={useProfileCV}
                  onChange={() => setUseProfileCV(true)}
                  className="w-4 h-4 text-primary-600 focus:ring-primary-500"
                />
                <div className="flex items-center gap-2 flex-1">
                  <FileText className="w-4 h-4 text-primary-600" />
                  <span className="text-xs font-medium text-gray-800 dark:text-gray-200">
                    Sử dụng CV hiện có trong hồ sơ cá nhân
                  </span>
                </div>
              </label>
            )}

            <label className="flex items-center gap-3 p-3 border border-gray-200 dark:border-gray-700 rounded-xl cursor-pointer hover:bg-primary-50/30 dark:hover:bg-primary-950/20">
              <input
                type="radio"
                name="cv_choice"
                checked={!useProfileCV || !profile?.cv_url}
                onChange={() => setUseProfileCV(false)}
                className="w-4 h-4 text-primary-600 focus:ring-primary-500"
              />
              <div className="flex items-center gap-2 flex-1">
                <Upload className="w-4 h-4 text-primary-600" />
                <span className="text-xs font-medium text-gray-800 dark:text-gray-200">
                  Tải lên file CV mới (PDF, DOCX)
                </span>
              </div>
            </label>

            {(!useProfileCV || !profile?.cv_url) && (
              <div className="mt-3">
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={(e) => setCvFile(e.target.files ? e.target.files[0] : null)}
                  className="w-full text-xs text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-primary-50 file:text-primary-700 hover:file:bg-primary-100"
                />
              </div>
            )}
          </div>

          {/* Cover Letter */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wider">
              Thư giới thiệu (Cover Letter)
            </label>
            <textarea
              rows={4}
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder="Giới thiệu ngắn gọn kinh nghiệm và lý do bạn phù hợp với vị trí này..."
              className="w-full px-3.5 py-2.5 text-xs bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-gray-900 dark:text-white"
            />
          </div>

          {/* Buttons */}
          <div className="flex justify-end gap-3 pt-3 border-t border-gray-100 dark:border-gray-800">
            <button
              type="button"
              onClick={() => setApplyModalOpen(false)}
              className="px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold shadow-md flex items-center gap-2"
            >
              {submitting ? <Spinner size="sm" /> : <Send className="w-3.5 h-3.5" />}
              <span>Gửi hồ sơ</span>
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default JobDetailPage;

