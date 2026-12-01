import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Building2, MapPin, Globe, Users, Briefcase, ArrowLeft, ExternalLink } from 'lucide-react';
import { Company, Job } from '@/types';
import { companyService } from '@/services/companyService';
import { jobService } from '@/services/jobService';
import JobCard from '@/components/jobs/JobCard';
import Spinner from '@/components/common/Spinner';
import PremiumBadge from '@/components/common/PremiumBadge';

const CompanyDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [company, setCompany] = useState<Company | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    const fetchData = async () => {
      try {
        setLoading(true);
        const [compRes, jobsRes] = await Promise.all([
          companyService.getCompany(id),
          jobService.getJobs({ company_id: id, limit: 100 })
        ]);
        setCompany(compRes.company || compRes.data || null);
        setJobs(jobsRes.data || []);
      } catch (err) {
        console.error('Failed to load company detail', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!company) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">Không tìm thấy công ty</h2>
        <Link to="/companies" className="mt-4 inline-flex items-center gap-2 text-primary-600 font-semibold">
          <ArrowLeft className="w-4 h-4" /> Quay lại danh sách công ty
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12">
      <Link
        to="/companies"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-primary-600 mb-6 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Danh sách công ty</span>
      </Link>

      {/* Header Profile Card */}
      <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-6 sm:p-8 shadow-sm mb-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
          <div className="w-24 h-24 rounded-2xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 overflow-hidden flex items-center justify-center flex-shrink-0 shadow-sm">
            {company.logo ? (
              <img src={company.logo} alt={company.company_name} className="w-full h-full object-cover" />
            ) : (
              <Building2 className="w-12 h-12 text-gray-400" />
            )}
          </div>

          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 dark:text-white">
                {company.company_name}
              </h1>
              {Boolean(company.is_premium) && (
                <PremiumBadge plan={company.premium_plan || 'vip'} size="md" />
              )}
            </div>
            <p className="text-sm font-medium text-primary-600 dark:text-primary-400 mt-1">
              {company.industry || 'Công nghệ thông tin & Viễn thông'}
            </p>

            <div className="flex flex-wrap items-center gap-4 mt-4 text-xs text-gray-600 dark:text-gray-400">
              <span className="flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-gray-400" />
                {company.location || 'Việt Nam'}
              </span>
              {company.size && (
                <span className="flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-gray-400" />
                  {company.size}
                </span>
              )}
              {company.website && (
                <a
                  href={company.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-primary-600 hover:underline font-medium"
                >
                  <Globe className="w-4 h-4 text-primary-600" />
                  Website doanh nghiệp <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Description & Jobs Tabs/Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* About Company */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-6 shadow-sm">
            <h2 className="text-base font-bold text-gray-900 dark:text-white mb-3">
              Giới thiệu doanh nghiệp
            </h2>
            <div className="text-xs sm:text-sm leading-relaxed text-gray-700 dark:text-gray-300 whitespace-pre-line">
              {company.description || 'Chưa cập nhật thông tin giới thiệu chi tiết.'}
            </div>
          </div>
        </div>

        {/* Jobs List */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-primary-600" />
              <span>Vị trí đang tuyển ({jobs.length})</span>
            </h2>
          </div>

          {jobs.length === 0 ? (
            <div className="p-8 text-center bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 text-gray-500 text-sm">
              Hiện tại công ty chưa có tin tuyển dụng nào đang mở.
            </div>
          ) : (
            <div className="space-y-3.5">
              {jobs.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CompanyDetailPage;

