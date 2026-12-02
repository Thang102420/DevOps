import api from './api';
import { Application, PaginatedResponse } from '@/types';

const applicationService = {
  applyForJob: async (data: FormData | { job_id: string; cv_file?: File; cover_letter: string }): Promise<Application> => {
    let body: FormData;
    if (data instanceof FormData) {
      body = data;
    } else {
      body = new FormData();
      body.append('job_id', data.job_id);
      body.append('cover_letter', data.cover_letter);
      if (data.cv_file) {
        body.append('cv_file', data.cv_file);
      }
    }
    const response = await api.post<Application>('/applications', body, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  getMyApplications: async (params?: { page?: number; limit?: number; status?: string }): Promise<PaginatedResponse<Application>> => {
    const response = await api.get<PaginatedResponse<Application>>('/applications/my-applications', { params });
    return response.data;
  },

  getJobApplications: async (jobId: string, params?: { page?: number; limit?: number; status?: string; search?: string }): Promise<PaginatedResponse<Application>> => {
    const response = await api.get<PaginatedResponse<Application>>(`/applications/job/${jobId}`, { params });
    return response.data;
  },

  getCompanyApplications: async (params?: { page?: number; limit?: number; status?: string; search?: string; jobId?: string }): Promise<PaginatedResponse<Application> & { statusCounts?: Record<string, number> }> => {
    const response = await api.get<PaginatedResponse<Application> & { statusCounts?: Record<string, number> }>('/applications/company-all', { params });
    return response.data;
  },

  updateApplicationStatus: async (id: string, status: string): Promise<Application> => {
    const response = await api.patch<Application>(`/applications/${id}/status`, { status });
    return response.data;
  },

  downloadCV: async (id: string): Promise<Blob> => {
    const response = await api.get(`/applications/${id}/download-cv`, {
      responseType: 'blob',
    });
    return response.data;
  },
};

export { applicationService };
export default applicationService;
