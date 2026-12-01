import api from './api';
import { Category } from '@/types';

const categoryService = {
  getCategories: async (): Promise<{ data: Category[] }> => {
    const response = await api.get<{ data: Category[] }>('/categories');
    return response.data;
  },

  createCategory: async (data: { name: string; slug: string; icon: string }): Promise<Category> => {
    const response = await api.post<Category>('/categories', data);
    return response.data;
  },

  updateCategory: async (id: string, data: Partial<Category>): Promise<Category> => {
    const response = await api.put<Category>(`/categories/${id}`, data);
    return response.data;
  },

  deleteCategory: async (id: string): Promise<void> => {
    await api.delete(`/categories/${id}`);
  },
};

export { categoryService };
export default categoryService;
