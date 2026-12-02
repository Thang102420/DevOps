import api from './api';
import { Company, PaginatedResponse, PaymentMethod, PaymentSummary, PremiumPayment } from '@/types';

const paymentService = {
  createPremiumPayment: async (data: {
    plan: 'pro' | 'vip';
    payment_method: PaymentMethod;
  }): Promise<{ message: string; payment: PremiumPayment; auto_approve: boolean }> => {
    const response = await api.post<{ message: string; payment: PremiumPayment; auto_approve: boolean }>(
      '/payments/premium/create',
      data
    );
    return response.data;
  },

  getMyPayments: async (): Promise<{ data: PremiumPayment[]; auto_approve: boolean }> => {
    const response = await api.get<{ data: PremiumPayment[]; auto_approve: boolean }>('/payments/premium/my');
    return response.data;
  },

  getPaymentOrder: async (orderCode: string): Promise<{ payment: PremiumPayment }> => {
    const response = await api.get<{ payment: PremiumPayment }>(`/payments/premium/orders/${orderCode}`);
    return response.data;
  },

  confirmTransfer: async (
    orderCode: string,
    transaction_ref?: string
  ): Promise<{ message: string; payment: PremiumPayment; company?: Company; activated: boolean }> => {
    const response = await api.post<{
      message: string;
      payment: PremiumPayment;
      company?: Company;
      activated: boolean;
    }>(`/payments/premium/orders/${orderCode}/confirm-transfer`, { transaction_ref });
    return response.data;
  },

  cancelPayment: async (orderCode: string): Promise<{ message: string; payment: PremiumPayment }> => {
    const response = await api.post<{ message: string; payment: PremiumPayment }>(
      `/payments/premium/orders/${orderCode}/cancel`
    );
    return response.data;
  },

  getAllPaymentsAdmin: async (params?: {
    page?: number;
    limit?: number;
    status?: string;
    search?: string;
  }): Promise<PaginatedResponse<PremiumPayment> & { summary: PaymentSummary }> => {
    const response = await api.get<PaginatedResponse<PremiumPayment> & { summary: PaymentSummary }>(
      '/payments/admin/orders',
      { params }
    );
    return response.data;
  },

  approvePaymentAdmin: async (
    orderCode: string,
    data?: { transaction_ref?: string; admin_note?: string }
  ): Promise<{ message: string; payment: PremiumPayment; company?: Company; activated: boolean }> => {
    const response = await api.patch<{
      message: string;
      payment: PremiumPayment;
      company?: Company;
      activated: boolean;
    }>(`/payments/admin/orders/${orderCode}/approve`, data || {});
    return response.data;
  },

  rejectPaymentAdmin: async (
    orderCode: string,
    admin_note?: string
  ): Promise<{ message: string; payment: PremiumPayment }> => {
    const response = await api.patch<{ message: string; payment: PremiumPayment }>(
      `/payments/admin/orders/${orderCode}/reject`,
      { admin_note }
    );
    return response.data;
  },
};

export { paymentService };
export default paymentService;
