import { create } from 'zustand';
import { User, Profile, Company, RegisterData } from '@/types';
import authService from '@/services/authService';

interface AuthState {
  user: User | null;
  profile: Profile | null;
  company: Company | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  loadUser: () => Promise<void>;
  updateProfile: (profile: Profile) => void;
  updateCompany: (company: Company) => void;
}

const useAuthStore = create<AuthState>((set) => ({
  user: null,
  profile: null,
  company: null,
  token: localStorage.getItem('token'),
  isAuthenticated: !!localStorage.getItem('token'),
  isLoading: false,

  login: async (email: string, password: string) => {
    set({ isLoading: true });
    try {
      const data = await authService.login(email, password);
      localStorage.setItem('token', data.token);
      set({
        user: data.user,
        profile: data.profile ?? data.user?.profile ?? null,
        company: data.company ?? data.user?.company ?? null,
        token: data.token,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  register: async (data: RegisterData) => {
    set({ isLoading: true });
    try {
      const res = await authService.register(data);
      localStorage.setItem('token', res.token);
      set({
        user: res.user,
        profile: res.profile ?? res.user?.profile ?? null,
        company: res.company ?? res.user?.company ?? null,
        token: res.token,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  logout: () => {
    localStorage.removeItem('token');
    set({
      user: null,
      profile: null,
      company: null,
      token: null,
      isAuthenticated: false,
    });
  },

  loadUser: async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      set({ isAuthenticated: false, isLoading: false });
      return;
    }
    set({ isLoading: true });
    try {
      const data = await authService.getMe();
      set({
        user: data.user,
        profile: data.profile ?? data.user?.profile ?? null,
        company: data.company ?? data.user?.company ?? null,
        token,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch {
      localStorage.removeItem('token');
      set({
        user: null,
        profile: null,
        company: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
      });
    }
  },

  updateProfile: (profile: Profile) => {
    set({ profile });
  },

  updateCompany: (company: Company) => {
    set({ company });
  },
}));

export default useAuthStore;
