import React from 'react';
import { Crown, Sparkles } from 'lucide-react';

interface PremiumBadgeProps {
  plan?: string;
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
}

export const PremiumBadge: React.FC<PremiumBadgeProps> = ({
  plan = 'vip',
  size = 'md',
  showText = true,
  className = '',
}) => {
  const isVip = plan.toLowerCase() === 'vip';
  const isPro = plan.toLowerCase() === 'pro';

  const sizeClasses = {
    sm: 'text-[10px] px-1.5 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
    lg: 'text-sm px-3.5 py-1.5 gap-2',
  };

  const iconSizes = {
    sm: 'w-3 h-3',
    md: 'w-3.5 h-3.5',
    lg: 'w-4 h-4',
  };

  const badgeTheme = isVip
    ? 'bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 text-gray-950 font-bold shadow-sm shadow-amber-500/20 ring-1 ring-amber-300/60'
    : isPro
    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold shadow-sm shadow-blue-500/20'
    : 'bg-emerald-500 text-white font-medium';

  const label = isVip ? 'VIP RECRUITER' : isPro ? 'PRO RECRUITER' : 'VERIFIED';

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap flex-shrink-0 rounded-full tracking-wider uppercase select-none transition-all duration-300 ${badgeTheme} ${sizeClasses[size]} ${className}`}
      title={isVip ? 'Nhà tuyển dụng VIP Enterprise' : 'Nhà tuyển dụng Chuyên nghiệp'}
    >
      {isVip ? (
        <Crown className={`${iconSizes[size]} fill-current text-amber-950 flex-shrink-0 animate-pulse`} />
      ) : (
        <Sparkles className={`${iconSizes[size]} fill-current text-white flex-shrink-0`} />
      )}
      {showText && <span>{label}</span>}
    </span>
  );
};

export default PremiumBadge;
