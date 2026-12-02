import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Banknote, Clock, Building2, Briefcase, Crown, Eye } from 'lucide-react';
import { Job } from '@/types';
import PremiumBadge from '@/components/common/PremiumBadge';

interface JobCardProps {
  job: Job;
}

export const formatSalary = (min?: number, max?: number): string => {
  if (!min && !max) return 'Thỏa thuận';
  if (min && !max) return `Từ ${(min / 1000000).toLocaleString('vi-VN')} triệu`;
  if (!min && max) return `Đến ${(max / 1000000).toLocaleString('vi-VN')} triệu`;
  return `${(min! / 1000000).toLocaleString('vi-VN')} - ${(max! / 1000000).toLocaleString('vi-VN')} triệu`;
};

export const jobTypeLabels: Record<string, string> = {
  'full-time': 'Toàn thời gian',
  'part-time': 'Bán thời gian',
  'remote': 'Làm từ xa',
  'contract': 'Hợp đồng',
  'internship': 'Thực tập sinh',
};

export const levelLabels: Record<string, string> = {
  intern: 'Intern',
  junior: 'Junior',
  middle: 'Middle',
  senior: 'Senior',
  lead: 'Tech Lead',
  manager: 'Manager',
};

const JobCard: React.FC<JobCardProps> = ({ job }) => {
  const [logoError, setLogoError] = React.useState(false);
  const isPremium = Boolean(job.company?.is_premium || job.company_is_premium);
  const plan = job.company?.premium_plan || job.company_premium_plan || 'vip';
  const companyName = job.company?.company_name || job.company_name || 'Công ty tuyển dụng';
  const companyLogo = job.company?.logo || job.company_logo;

  return (
    <Link
      to={`/jobs/${job.id}`}
      className={`group relative block p-5 md:p-6 bg-white dark:bg-gray-900 rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-0.5 ${
        isPremium
          ? 'border-2 border-amber-300 dark:border-amber-700/60 hover:border-amber-400 bg-gradient-to-br from-amber-500/[0.04] via-transparent to-transparent'
          : 'border border-gray-100 dark:border-gray-800 hover:border-primary-300 dark:hover:border-primary-700/60'
      }`}
    >
      {isPremium && (
        <div className="absolute -top-3 right-5 flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-yellow-400 text-gray-950 text-[11px] font-black uppercase tracking-wider shadow-sm">
          <Crown className="w-3 h-3 fill-current" />
          <span>Tin tuyển dụng VIP</span>
        </div>
      )}
      <div className="flex items-start gap-4">
        {/* Company Logo */}
        <div className={`w-13 h-13 sm:w-14 sm:h-14 rounded-xl flex items-center justify-center overflow-hidden flex-shrink-0 transition-colors ${
          isPremium
            ? 'bg-amber-50 dark:bg-amber-950/30 border-2 border-amber-300 dark:border-amber-700/70'
            : 'bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 group-hover:border-primary-300'
        }`}>
          {companyLogo && !logoError ? (
            <img
              src={companyLogo}
              alt={companyName}
              className="w-full h-full object-cover"
              onError={() => setLogoError(true)}
            />
          ) : (
            <Building2 className={`w-6 h-6 transition-colors ${isPremium ? 'text-amber-600 dark:text-amber-400' : 'text-gray-400 group-hover:text-primary-600'}`} />
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold text-base sm:text-lg text-gray-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors line-clamp-1">
              {job.title}
            </h3>
            <span className="hidden sm:inline-flex items-center text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-lg flex-shrink-0 whitespace-nowrap">
              {formatSalary(job.salary_min, job.salary_max)}
            </span>
          </div>

          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
            <p className="text-sm text-gray-600 dark:text-gray-400 font-medium line-clamp-1">
              {companyName}
            </p>
            {isPremium && <PremiumBadge plan={plan} size="sm" />}
          </div>

          <div className="sm:hidden mt-2">
            <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
              {formatSalary(job.salary_min, job.salary_max)}
            </span>
          </div>

          {/* Badges and metadata */}
          <div className="flex flex-wrap items-center gap-2 mt-3.5">
            <span className="inline-flex items-center gap-1 text-xs text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 px-2.5 py-1 rounded-lg whitespace-nowrap">
              <MapPin className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
              {job.location || 'Toàn quốc'}
            </span>

            <span className="inline-flex items-center gap-1 text-xs text-primary-700 dark:text-primary-300 bg-primary-50 dark:bg-primary-950/40 px-2.5 py-1 rounded-lg font-medium whitespace-nowrap">
              <Briefcase className="w-3.5 h-3.5 flex-shrink-0" />
              {jobTypeLabels[job.job_type] || job.job_type}
            </span>

            {job.level && (
              <span className="inline-flex items-center text-xs text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/40 px-2.5 py-1 rounded-lg font-medium whitespace-nowrap">
                {levelLabels[job.level] || job.level}
              </span>
            )}

            {typeof job.views_count === 'number' && (
              <span className="inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                <Eye className="w-3.5 h-3.5 flex-shrink-0" />
                {job.views_count.toLocaleString('vi-VN')}
              </span>
            )}

            {job.deadline && (
              <span className="hidden md:inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 ml-auto whitespace-nowrap">
                <Clock className="w-3.5 h-3.5 flex-shrink-0" />
                Hạn nộp: {new Date(job.deadline).toLocaleDateString('vi-VN')}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
};

export default JobCard;

