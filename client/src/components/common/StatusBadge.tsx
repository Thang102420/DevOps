import React from 'react';
import { ApplicationStatus, JobStatus } from '@/types';
import Badge from './Badge';

interface StatusBadgeProps {
  status: ApplicationStatus | JobStatus;
}

const statusConfig: Record<string, { label: string; variant: 'primary' | 'success' | 'warning' | 'danger' | 'info' }> = {
  // Application statuses
  received: { label: 'Đã nhận', variant: 'info' },
  reviewing: { label: 'Đang xem xét', variant: 'warning' },
  interview: { label: 'Phỏng vấn', variant: 'primary' },
  accepted: { label: 'Đã chấp nhận', variant: 'success' },
  rejected: { label: 'Đã từ chối', variant: 'danger' },

  // Job statuses
  pending: { label: 'Chờ duyệt', variant: 'warning' },
  approved: { label: 'Đã duyệt', variant: 'success' },
  hidden: { label: 'Đã ẩn', variant: 'info' },
  expired: { label: 'Hết hạn', variant: 'danger' },
};

const StatusBadge: React.FC<StatusBadgeProps> = ({ status }) => {
  const config = statusConfig[status] || { label: status, variant: 'info' as const };

  return <Badge variant={config.variant}>{config.label}</Badge>;
};

export default StatusBadge;
