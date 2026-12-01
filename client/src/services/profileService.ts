import api from './api';
import { Profile } from '@/types';

const profileService = {
  getProfile: async (): Promise<Profile> => {
    const response = await api.get<Profile>('/profile');
    return response.data;
  },

  updateProfile: async (data: Partial<Profile>): Promise<{ message: string; profile: Profile }> => {
    const response = await api.put<{ message: string; profile: Profile }>('/profile', data);
    return response.data;
  },

  uploadCV: async (fileOrFormData: File | FormData): Promise<{ url: string; cv_url: string }> => {
    let formData: FormData;
    if (fileOrFormData instanceof FormData) {
      formData = fileOrFormData;
    } else {
      formData = new FormData();
      formData.append('cv', fileOrFormData);
    }
    const response = await api.post<{ url: string; cv_url: string }>('/profile/upload-cv', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  uploadAvatar: async (fileOrFormData: File | FormData): Promise<{ url: string; avatar: string }> => {
    let formData: FormData;
    if (fileOrFormData instanceof FormData) {
      formData = fileOrFormData;
    } else {
      formData = new FormData();
      formData.append('avatar', fileOrFormData);
    }
    const response = await api.post<{ url: string; avatar: string }>('/profile/upload-avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },
};

export { profileService };
export default profileService;
