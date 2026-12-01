export type UserRole = 'candidate' | 'employer' | 'admin';
export type UserStatus = 'active' | 'blocked';
export type JobType = 'full-time' | 'part-time' | 'remote' | 'contract' | 'internship';
export type JobLevel = 'intern' | 'junior' | 'middle' | 'senior' | 'lead' | 'manager';
export type JobStatus = 'pending' | 'approved' | 'rejected' | 'hidden' | 'expired';
export type ApplicationStatus = 'received' | 'reviewing' | 'interview' | 'accepted' | 'rejected';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  created_at: string;
}

export interface Profile {
  id: string;
  user_id: string;
  full_name: string;
  phone: string;
  avatar: string;
  cv_url: string;
  bio: string;
  skills: string[];
  experience: { company: string; position: string; from: string; to: string; description: string }[];
  location: string;
}

export interface Company {
  id: string;
  user_id: string;
  company_name: string;
  logo: string;
  website: string;
  description: string;
  location: string;
  size: string;
  industry: string;
  created_at: string;
  job_count?: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon: string;
  job_count: number;
}

export interface Job {
  id: string;
  company_id: string;
  category_id: string;
  title: string;
  description: string;
  requirements: string;
  salary_min: number;
  salary_max: number;
  location: string;
  job_type: JobType;
  level: JobLevel;
  status: JobStatus;
  deadline: string;
  created_at: string;
  updated_at: string;
  company?: Company;
  company_name?: string;
  company_logo?: string;
  category?: Category;
  category_name?: string;
  application_count?: number;
}

export interface Application {
  id: string;
  job_id: string;
  candidate_id: string;
  cv_file: string;
  cover_letter: string;
  status: ApplicationStatus;
  applied_at: string;
  job?: Job;
  candidate?: User & { profile?: Profile };
  candidate_name?: string;
  candidate_email?: string;
  candidate_phone?: string;
  candidate_avatar?: string;
  candidate_skills?: string | string[];
  job_title?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface DashboardStats {
  totalJobs: number;
  totalApplications: number;
  totalCandidates: number;
  totalEmployers: number;
  recentApplications: Application[];
  jobsByStatus: { status: string; count: number }[];
}

export interface AdminAnalytics {
  monthlyJobs: { month: string; count: number }[];
  monthlyApplications: { month: string; count: number }[];
  monthlyUsers: { month: string; count: number }[];
  jobsByCategory: { category: string; count: number }[];
  applicationsByStatus: { status: string; count: number }[];
  topCompanies: { company: string; jobs: number; applications: number }[];
}

export interface AuthResponse {
  token: string;
  user: User & { profile?: Profile | null; company?: Company | null };
  profile?: Profile | null;
  company?: Company | null;
}

export interface JobFilters {
  keyword?: string;
  location?: string;
  category_id?: string;
  job_type?: JobType;
  level?: JobLevel;
  salary_min?: number;
  salary_max?: number;
  sort?: string;
  page?: number;
  limit?: number;
}

export interface RegisterData {
  email: string;
  password: string;
  role: UserRole;
  full_name?: string;
  company_name?: string;
}
