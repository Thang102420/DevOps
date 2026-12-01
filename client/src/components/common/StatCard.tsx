import React from 'react';
import { Link } from 'react-router-dom';
import { LucideIcon, TrendingUp, TrendingDown, ArrowUpRight } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  change?: number;
  changeType?: 'increase' | 'decrease';
  color: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'blue' | 'emerald' | 'amber' | 'indigo';
  to?: string;
  onClick?: () => void;
  subtitle?: string;
}

const colorClasses: Record<string, { bg: string; icon: string }> = {
  primary: {
    bg: 'bg-primary-100 dark:bg-primary-900/30',
    icon: 'text-primary-600 dark:text-primary-400',
  },
  indigo: {
    bg: 'bg-primary-100 dark:bg-primary-900/30',
    icon: 'text-primary-600 dark:text-primary-400',
  },
  success: {
    bg: 'bg-emerald-100 dark:bg-emerald-900/30',
    icon: 'text-emerald-600 dark:text-emerald-400',
  },
  emerald: {
    bg: 'bg-emerald-100 dark:bg-emerald-900/30',
    icon: 'text-emerald-600 dark:text-emerald-400',
  },
  warning: {
    bg: 'bg-amber-100 dark:bg-amber-900/30',
    icon: 'text-amber-600 dark:text-amber-400',
  },
  amber: {
    bg: 'bg-amber-100 dark:bg-amber-900/30',
    icon: 'text-amber-600 dark:text-amber-400',
  },
  danger: {
    bg: 'bg-red-100 dark:bg-red-900/30',
    icon: 'text-red-600 dark:text-red-400',
  },
  info: {
    bg: 'bg-sky-100 dark:bg-sky-900/30',
    icon: 'text-sky-600 dark:text-sky-400',
  },
  blue: {
    bg: 'bg-blue-100 dark:bg-blue-900/30',
    icon: 'text-blue-600 dark:text-blue-400',
  },
};

const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  icon: Icon,
  change,
  changeType,
  color,
  to,
  onClick,
  subtitle,
}) => {
  const colors = colorClasses[color] || colorClasses.primary;
  const isClickable = Boolean(to || onClick);

  const baseClasses = `
    group block bg-white dark:bg-gray-900 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-800 p-5
    transition-all duration-200 text-left
    ${
      isClickable
        ? 'cursor-pointer hover:shadow-lg hover:-translate-y-1 hover:border-primary-300 dark:hover:border-primary-700'
        : 'hover:shadow-md'
    }
  `;

  const cardContent = (
    <div className="flex items-start justify-between">
      <div className="flex-1 min-w-0 pr-2">
        <div className="flex items-center gap-1.5">
          <p className="text-sm font-medium text-gray-500 dark:text-gray-400 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
            {title}
          </p>
          {isClickable && (
            <ArrowUpRight className="w-3.5 h-3.5 text-gray-400 opacity-0 -translate-x-1 translate-y-1 group-hover:opacity-100 group-hover:translate-x-0 group-hover:translate-y-0 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-all duration-200 flex-shrink-0" />
          )}
        </div>
        <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
          {typeof value === 'number' ? value.toLocaleString('vi-VN') : value}
        </p>
        {subtitle && (
          <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-1">{subtitle}</p>
        )}
        {change !== undefined && changeType && (
          <div className="flex items-center gap-1 mt-2">
            {changeType === 'increase' ? (
              <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <TrendingDown className="w-3.5 h-3.5 text-red-500" />
            )}
            <span
              className={`text-xs font-medium ${
                changeType === 'increase'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-red-600 dark:text-red-400'
              }`}
            >
              {change}%
            </span>
            <span className="text-xs text-gray-400 dark:text-gray-500">so với tháng trước</span>
          </div>
        )}
      </div>
      <div
        className={`w-11 h-11 rounded-xl ${colors.bg} flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform duration-200 shadow-sm`}
      >
        <Icon className={`w-5 h-5 ${colors.icon}`} />
      </div>
    </div>
  );

  if (to) {
    return (
      <Link to={to} className={baseClasses} title={`Xem chi tiết: ${title}`}>
        {cardContent}
      </Link>
    );
  }

  if (onClick) {
    return (
      <div
        onClick={onClick}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick();
          }
        }}
        role="button"
        tabIndex={0}
        className={baseClasses}
        title={`Xem chi tiết: ${title}`}
      >
        {cardContent}
      </div>
    );
  }

  return <div className={baseClasses}>{cardContent}</div>;
};

export default StatCard;
