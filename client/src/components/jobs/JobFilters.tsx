import React from 'react';
import { Search, MapPin, Briefcase, Filter, X, RotateCcw } from 'lucide-react';
import { Category, JobFilters as JobFiltersType, JobType, JobLevel } from '@/types';

interface JobFiltersProps {
  filters: JobFiltersType;
  categories: Category[];
  onChange: (filters: JobFiltersType) => void;
  onReset: () => void;
}

const locations = [
  'Tất cả địa điểm',
  'Hà Nội',
  'TP. Hồ Chí Minh',
  'Đà Nẵng',
  'Remote'
];

const jobTypes: { value: JobType | ''; label: string }[] = [
  { value: '', label: 'Tất cả hình thức' },
  { value: 'full-time', label: 'Toàn thời gian (Full-time)' },
  { value: 'part-time', label: 'Bán thời gian (Part-time)' },
  { value: 'remote', label: 'Làm việc từ xa (Remote)' },
  { value: 'contract', label: 'Hợp đồng dự án' },
  { value: 'internship', label: 'Thực tập sinh' },
];

const levels: { value: JobLevel | ''; label: string }[] = [
  { value: '', label: 'Tất cả cấp bậc' },
  { value: 'intern', label: 'Intern / Sinh viên' },
  { value: 'junior', label: 'Junior (1-2 năm)' },
  { value: 'middle', label: 'Middle (2-4 năm)' },
  { value: 'senior', label: 'Senior (4+ năm)' },
  { value: 'lead', label: 'Team Lead / Tech Lead' },
  { value: 'manager', label: 'Quản lý / Trưởng phòng' },
];

const JobFilters: React.FC<JobFiltersProps> = ({
  filters,
  categories,
  onChange,
  onReset,
}) => {
  const handleChange = (key: keyof JobFiltersType, value: any) => {
    onChange({
      ...filters,
      [key]: value === 'Tất cả địa điểm' || value === '' ? undefined : value,
      page: 1, // Reset to page 1 on filter change
    });
  };

  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-5 shadow-sm space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-gray-800">
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-primary-600" />
          <h3 className="font-semibold text-gray-900 dark:text-white text-base">Bộ lọc tìm kiếm</h3>
        </div>
        <button
          onClick={onReset}
          className="text-xs text-gray-500 hover:text-primary-600 dark:text-gray-400 dark:hover:text-primary-400 flex items-center gap-1 font-medium transition-colors"
        >
          <RotateCcw className="w-3 h-3" />
          Đặt lại
        </button>
      </div>

      {/* Keyword search */}
      <div>
        <label htmlFor="filter-keyword" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wider">
          Từ khóa công việc
        </label>
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            id="filter-keyword"
            name="keyword"
            type="text"
            placeholder="Chức danh, kỹ năng..."
            value={filters.keyword || ''}
            onChange={(e) => handleChange('keyword', e.target.value)}
            className="w-full pl-10 pr-3.5 py-2 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none transition-all text-gray-900 dark:text-white"
          />
        </div>
      </div>

      {/* Category */}
      <div>
        <label htmlFor="filter-category" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wider">
          Ngành nghề
        </label>
        <select
          id="filter-category"
          name="category_id"
          value={filters.category_id || ''}
          onChange={(e) => handleChange('category_id', e.target.value)}
          className="w-full px-3 py-2 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none transition-all text-gray-900 dark:text-white"
        >
          <option value="">Tất cả ngành nghề</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name} ({cat.job_count})
            </option>
          ))}
        </select>
      </div>

      {/* Location */}
      <div>
        <label htmlFor="filter-location" className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wider">
          Địa điểm làm việc
        </label>
        <select
          id="filter-location"
          name="location"
          value={filters.location || ''}
          onChange={(e) => handleChange('location', e.target.value)}
          className="w-full px-3 py-2 text-sm bg-gray-50 dark:bg-gray-800/80 border border-gray-200 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none transition-all text-gray-900 dark:text-white"
        >
          {locations.map((loc) => (
            <option key={loc} value={loc === 'Tất cả địa điểm' ? '' : loc}>
              {loc}
            </option>
          ))}
        </select>
      </div>

      {/* Job Type */}
      <div>
        <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wider">
          Hình thức làm việc
        </label>
        <div className="space-y-1.5">
          {jobTypes.map((type) => (
            <label
              key={type.value}
              className="flex items-center gap-2.5 text-xs text-gray-700 dark:text-gray-300 cursor-pointer hover:text-primary-600 transition-colors py-1"
            >
              <input
                type="radio"
                name="job_type"
                checked={(filters.job_type || '') === type.value}
                onChange={() => handleChange('job_type', type.value)}
                className="w-4 h-4 text-primary-600 focus:ring-primary-500 rounded border-gray-300 dark:border-gray-600"
              />
              <span>{type.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Experience Level */}
      <div>
        <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5 uppercase tracking-wider">
          Cấp bậc
        </label>
        <div className="space-y-1.5">
          {levels.map((lvl) => (
            <label
              key={lvl.value}
              className="flex items-center gap-2.5 text-xs text-gray-700 dark:text-gray-300 cursor-pointer hover:text-primary-600 transition-colors py-1"
            >
              <input
                type="radio"
                name="level"
                checked={(filters.level || '') === lvl.value}
                onChange={() => handleChange('level', lvl.value)}
                className="w-4 h-4 text-primary-600 focus:ring-primary-500 rounded border-gray-300 dark:border-gray-600"
              />
              <span>{lvl.label}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
};

export default JobFilters;

