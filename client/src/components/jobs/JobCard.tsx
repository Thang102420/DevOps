import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Banknote, Clock, Building2, Briefcase } from 'lucide-react';
import { Job } from '@/types';

interface JobCardProps {
  job: Job;
}

export const formatSalary = (min?: number, max?: number): string => {
  if (!min && !max) return 'Thỏa thuận';
  if (min && !max) return `Từ ${(min / 1000000).toLocaleString('vi-VN')} triệu`;
  if (!min && max) return `Đến ${(max / 1000000).toLocaleString('vi-VN')} triệu`;
  return `${(min! / 1000000).toLocaleString('vi-VN')} - ${(max! / 1000000).toLocaleString('vi-VN')} triệu`;
};

const jobTypeLabels: Record<string, string> = {
  'full-time': 'Toàn thời gian',
  'part-time': 'Bán thời gian',
  'remote': 'Làm từ xa',
  'contract': 'Hợp đồng',
  'internship': 'Thực tập sinh',
};

const levelLabels: Record<string, string> = {
  intern: 'Intern',
  junior: 'Junior',
  middle: 'Middle',
  senior: 'Senior',
  lead: 'Tech Lead',
  manager: 'Manager',
};

const JobCard: React.FC<JobCardProps> = ({ job }) => {
  return (
    <Link
      to={`/jobs/${job.id}`}
      className="group block p-5 md:p-6 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-sm hover:shadow-xl hover:border-primary-300 dark:hover:border-primary-700/60 transition-all duration-300 hover:-translate-y-0.5"
    >
      <div className="flex items-start gap-4">
        {/* Company Logo */}
        <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-100 dark:border-gray-700 flex items-center justify-center overflow-hidden flex-shrink-0 group-hover:border-primary-300 transition-colors">
          {job.company?.logo ? (
            <img
              src={job.company.logo}
              alt={job.company.company_name}
              className="w-full h-full object-cover"
              onError={(e) => {
                // Fallback to building icon if image fails
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
          ) : (
            <Building2 className="w-6 h-6 text-gray-400 group-hover:text-primary-600 transition-colors" />
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold text-base sm:text-lg text-gray-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors line-clamp-1">
              {job.title}
            </h3>
            <span className="hidden sm:inline-flex items-center text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-lg flex-shrink-0">
              {formatSalary(job.salary_min, job.salary_max)}
            </span>
          </div>

          <p className="text-sm text-gray-600 dark:text-gray-400 font-medium mt-0.5 line-clamp-1">
            {job.company?.company_name || 'Công ty tuyển dụng'}
          </p>

          <div className="sm:hidden mt-2">
            <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">
              {formatSalary(job.salary_min, job.salary_max)}
            </span>
          </div>

          {/* Badges and metadata */}
          <div className="flex flex-wrap items-center gap-2 mt-3.5">
            <span className="inline-flex items-center gap-1 text-xs text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 px-2.5 py-1 rounded-lg">
              <MapPin className="w-3.5 h-3.5 text-gray-400" />
              {job.location || 'Toàn quốc'}
            </span>

            <span className="inline-flex items-center gap-1 text-xs text-primary-700 dark:text-primary-300 bg-primary-50 dark:bg-primary-950/40 px-2.5 py-1 rounded-lg font-medium">
              <Briefcase className="w-3.5 h-3.5" />
              {jobTypeLabels[job.job_type] || job.job_type}
            </span>

            {job.level && (
              <span className="inline-flex items-center text-xs text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/40 px-2.5 py-1 rounded-lg font-medium">
                {levelLabels[job.level] || job.level}
              </span>
            )}

            {job.deadline && (
              <span className="hidden md:inline-flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 ml-auto">
                <Clock className="w-3.5 h-3.5" />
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

