import React from 'react';

type SpinnerSize = 'sm' | 'md' | 'lg';

interface SpinnerProps {
  size?: SpinnerSize;
}

const sizeClasses: Record<SpinnerSize, string> = {
  sm: 'w-5 h-5 border-2',
  md: 'w-8 h-8 border-[3px]',
  lg: 'w-12 h-12 border-4',
};

const Spinner: React.FC<SpinnerProps> = ({ size = 'md' }) => {
  return (
    <div className="flex items-center justify-center">
      <div
        className={`
          ${sizeClasses[size]} rounded-full
          border-gray-200 dark:border-gray-700
          border-t-primary-600 dark:border-t-primary-500
          animate-spin
        `}
      />
    </div>
  );
};

export default Spinner;
