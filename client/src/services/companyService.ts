import api from './api';
import { Company, PaginatedResponse } from '@/types';

const companyService = {
  getCompanies: async (params?: { page?: number; limit?: number; search?: string; keyword?: string; tier?: string }): Promise<PaginatedResponse<Company> & { vipCount?: number }> => {
    const response = await api.get<PaginatedResponse<Company> & { vipCount?: number }>('/companies', { params });
    return response.data;
  },

  getCompany: async (id: string): Promise<{ company: Company; data?: Company }> => {
    const response = await api.get<{ company: Company; data?: Company }>(`/companies/${id}`);
    return response.data;
  },

  updateCompany: async (data: Partial<Company>): Promise<Company> => {
    const response = await api.put<Company>('/companies', data);
    return response.data;
  },

  uploadLogo: async (file: File): Promise<{ url: string }> => {
    const formData = new FormData();
    formData.append('logo', file);
    const response = await api.post<{ url: string }>('/companies/upload-logo', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  upgradePremium: async (data: { plan: string; duration_months: number }): Promise<{ message: string; company: Company }> => {
    const response = await api.post<{ message: string; company: Company }>('/companies/premium/upgrade', data);
    return response.data;
  },

  getPremiumStatus: async (): Promise<{ is_premium: boolean; premium_plan: string; premium_until: string | null; company: Company }> => {
    const response = await api.get<{ is_premium: boolean; premium_plan: string; premium_until: string | null; company: Company }>('/companies/premium/status');
    return response.data;
  },
};

export { companyService };
export default companyService;
