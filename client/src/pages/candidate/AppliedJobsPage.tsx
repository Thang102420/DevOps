import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Building2, Calendar, FileText, ExternalLink, ArrowRight } from 'lucide-react';
import { Application } from '@/types';
import { applicationService } from '@/services/applicationService';
import StatusBadge from '@/components/common/StatusBadge';
import Spinner from '@/components/common/Spinner';
import EmptyState from '@/components/common/EmptyState';
import Modal from '@/components/common/Modal';

const AppliedJobsPage: React.FC = () => {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);

  useEffect(() => {
    const fetchApplications = async () => {
      try {
        setLoading(true);
        const res = await applicationService.getMyApplications({ limit: 50 });
        setApplications(res.data || []);
      } catch (err) {
        console.error('Failed to load applications', err);
      } finally {
        setLoading(false);
      }
    };
    fetchApplications();
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
          Việc làm đã ứng tuyển
        </h1>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
          Theo dõi tiến độ và trạng thái các hồ sơ bạn đã nộp cho các nhà tuyển dụng
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <Spinner size="lg" />
        </div>
      ) : applications.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="Bạn chưa ứng tuyển công việc nào"
          description="Hãy khám phá hàng nghìn cơ hội việc làm hấp dẫn và nộp CV ngay hôm nay!"
          action={
            <Link
              to="/jobs"
              className="mt-4 px-6 py-2.5 bg-primary-600 text-white rounded-xl text-xs font-semibold hover:bg-primary-700 transition-colors inline-flex items-center gap-2"
            >
              <span>Tìm việc làm ngay</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          }
        />
      ) : (
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-100 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-800/40 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                  <th className="py-4 px-6">Vị trí & Công ty</th>
                  <th className="py-4 px-6">Ngày nộp</th>
                  <th className="py-4 px-6">Trạng thái hồ sơ</th>
                  <th className="py-4 px-6 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-sm">
                {applications.map((app) => {
                  const jobTitle = app.job?.title || app.job_title || 'Vị trí tuyển dụng';
                  const companyName = app.job?.company?.company_name || app.company_name || 'Công ty tuyển dụng';
                  const companyLogo = app.job?.company?.logo || app.company_logo;
                  const companyId = app.job?.company?.id || app.company_id;

                  return (
                  <tr key={app.id} className="hover:bg-gray-50/60 dark:hover:bg-gray-800/40 transition-colors">
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 flex items-center justify-center overflow-hidden flex-shrink-0">
                          {companyLogo ? (
                            <img src={companyLogo} alt={companyName} className="w-full h-full object-cover" />
                          ) : (
                            <Building2 className="w-5 h-5 text-gray-400" />
                          )}
                        </div>
                        <div>
                          <Link
                            to={`/jobs/${app.job_id}`}
                            className="font-bold text-gray-900 dark:text-white hover:text-primary-600 dark:hover:text-primary-400 line-clamp-1 transition-colors"
                          >
                            {jobTitle}
                          </Link>
                          {companyId ? (
                            <Link
                              to={`/companies/${companyId}`}
                              className="block text-xs text-gray-500 hover:text-primary-600 line-clamp-1 mt-0.5 transition-colors"
                            >
                              {companyName}
                            </Link>
                          ) : (
                            <p className="text-xs text-gray-500 line-clamp-1 mt-0.5">
                              {companyName}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-6 text-xs text-gray-500 whitespace-nowrap">
                      <span className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        {new Date(app.applied_at).toLocaleDateString('vi-VN')}
                      </span>
                    </td>

                    <td className="py-4 px-6 whitespace-nowrap">
                      <StatusBadge status={app.status} />
                    </td>

                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        {app.cover_letter && (
                          <button
                            type="button"
                            onClick={() => setSelectedApp(app)}
                            className="p-1.5 text-gray-500 hover:text-primary-600 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                            title="Xem thư giới thiệu"
                          >
                            <FileText className="w-4 h-4" />
                          </button>
                        )}
                        <Link
                          to={`/jobs/${app.job_id}`}
                          className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                        >
                          <span>Xem tin</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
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

      {/* Cover Letter Modal */}
      {selectedApp && (
        <Modal
          isOpen={!!selectedApp}
          onClose={() => setSelectedApp(null)}
          title={`Thư giới thiệu: ${selectedApp.job?.title || selectedApp.job_title || 'Vị trí tuyển dụng'}`}
          size="md"
        >
          <div className="space-y-4">
            <div className="p-3 bg-gray-50 dark:bg-gray-800 rounded-xl text-xs text-gray-500">
              Công ty: <span className="font-semibold text-gray-800 dark:text-gray-200">{selectedApp.job?.company?.company_name || selectedApp.company_name || 'Công ty tuyển dụng'}</span>
            </div>
            <div className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-line leading-relaxed p-2">
              {selectedApp.cover_letter}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default AppliedJobsPage;

