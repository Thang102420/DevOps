import api from './api';

const candidateService = {
  getDashboard: async (): Promise<any> => {
    const response = await api.get('/candidate/dashboard');
    return response.data;
  },
};

export { candidateService };
export default candidateService;
