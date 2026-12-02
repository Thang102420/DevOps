import api from './api';

const savedJobService = {
  getSavedJobs: async (params?: { page?: number; limit?: number }): Promise<any> => {
    const response = await api.get('/saved-jobs', { params });
    return response.data;
  },

  getSavedIds: async (): Promise<{ data: string[] }> => {
    const response = await api.get<{ data: string[] }>('/saved-jobs/ids');
    return response.data;
  },

  saveJob: async (jobId: string): Promise<{ saved: boolean; jobId: string }> => {
    const response = await api.post(`/saved-jobs/${jobId}`);
    return response.data;
  },

  unsaveJob: async (jobId: string): Promise<{ saved: boolean; jobId: string }> => {
    const response = await api.delete(`/saved-jobs/${jobId}`);
    return response.data;
  },
};

export { savedJobService };
export default savedJobService;
