import api from './api';
import { Company, PaginatedResponse } from '@/types';

const companyService = {
  getCompanies: async (params?: { page?: number; limit?: number; search?: string; keyword?: string }): Promise<PaginatedResponse<Company>> => {
    const response = await api.get<PaginatedResponse<Company>>('/companies', { params });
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
};

export { companyService };
export default companyService;
