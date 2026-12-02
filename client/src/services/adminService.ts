import api from './api';
import { DashboardStats, AdminAnalytics, User, Job, PaginatedResponse } from '@/types';

const adminService = {
  getDashboard: async (): Promise<{ stats: DashboardStats }> => {
    const response = await api.get<{ stats: DashboardStats }>('/admin/dashboard');
    return response.data;
  },

  getUsers: async (params?: { page?: number; limit?: number; role?: string; status?: string; search?: string; keyword?: string }): Promise<PaginatedResponse<User>> => {
    const response = await api.get<PaginatedResponse<User>>('/admin/users', { params });
    return response.data;
  },

  updateUserStatus: async (id: string, status: string): Promise<User> => {
    const response = await api.patch<User>(`/admin/users/${id}/status`, { status });
    return response.data;
  },

  toggleCompanyPremium: async (userId: string, is_premium: boolean, plan: string = 'vip'): Promise<{ message: string; company: any }> => {
    const response = await api.patch<{ message: string; company: any }>(`/admin/users/${userId}/toggle-premium`, { is_premium, plan });
    return response.data;
  },

  getPendingJobs: async (params?: { page?: number; limit?: number; search?: string }): Promise<PaginatedResponse<Job>> => {
    const response = await api.get<PaginatedResponse<Job>>('/admin/pending-jobs', { params });
    return response.data;
  },

  approveJob: async (id: string): Promise<Job> => {
    const response = await api.patch<Job>(`/admin/jobs/${id}/approve`);
    return response.data;
  },

  rejectJob: async (id: string): Promise<Job> => {
    const response = await api.patch<Job>(`/admin/jobs/${id}/reject`);
    return response.data;
  },

  getAnalytics: async (params?: { period?: string; year?: string; month?: string }): Promise<{ analytics: AdminAnalytics }> => {
    const response = await api.get<{ analytics: AdminAnalytics }>('/admin/analytics', { params });
    return response.data;
  },
};

export { adminService };
export default adminService;
