import api from './api';

const notificationService = {
  getNotifications: async (params?: { page?: number; limit?: number; unreadOnly?: boolean }): Promise<any> => {
    const response = await api.get('/notifications', { params });
    return response.data;
  },

  markRead: async (id: string): Promise<void> => {
    await api.patch(`/notifications/${id}/read`);
  },

  markAllRead: async (): Promise<void> => {
    await api.patch('/notifications/read-all');
  },
};

export { notificationService };
export default notificationService;
