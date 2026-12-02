import api from './api';

const employerService = {
  getDashboard: async (params?: { period?: string; year?: string; month?: string }): Promise<any> => {
    const response = await api.get('/companies/employer/dashboard', { params });
    return response.data;
  },
};

export { employerService };
export default employerService;
