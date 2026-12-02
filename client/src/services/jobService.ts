import api from './api';
import { Job, PaginatedResponse, JobFilters } from '@/types';

const jobService = {
  getJobs: async (filters?: JobFilters): Promise<PaginatedResponse<Job>> => {
    const response = await api.get<PaginatedResponse<Job>>('/jobs', { params: filters });
    return response.data;
  },

  getFeaturedJobs: async (): Promise<{ data: Job[] }> => {
    const response = await api.get<{ data: Job[] }>('/jobs/featured');
    return response.data;
  },

  getJob: async (id: string): Promise<{ job: Job; data?: Job }> => {
    const response = await api.get<{ job: Job; data?: Job }>(`/jobs/${id}`);
    return response.data;
  },

  createJob: async (data: Partial<Job>): Promise<Job> => {
    const response = await api.post<Job>('/jobs', data);
    return response.data;
  },

  updateJob: async (id: string, data: Partial<Job>): Promise<Job> => {
    const response = await api.put<Job>(`/jobs/${id}`, data);
    return response.data;
  },

  deleteJob: async (id: string): Promise<void> => {
    await api.delete(`/jobs/${id}`);
  },

  updateJobStatus: async (id: string, status: string): Promise<Job> => {
    const response = await api.patch<Job>(`/jobs/${id}/status`, { status });
    return response.data;
  },

  getMyJobs: async (params?: { page?: number; limit?: number; status?: string; search?: string }): Promise<PaginatedResponse<Job> & { statusCounts?: Record<string, number> }> => {
    const response = await api.get<PaginatedResponse<Job> & { statusCounts?: Record<string, number> }>('/jobs/employer/my-jobs', { params });
    return response.data;
  },
};

export { jobService };
export default jobService;
