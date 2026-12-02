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
  full_name?: string;
  phone?: string;
  avatar?: string;
  company_id?: string;
  company_name?: string;
  company_is_premium?: number;
  company_premium_plan?: string;
  company_premium_until?: string | null;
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
  education?: string;
  major?: string;
  expected_salary?: number;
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
  is_premium?: number;
  premium_plan?: string;
  premium_until?: string | null;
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
  views_count?: number;
  skills?: string | string[];
  created_at: string;
  updated_at: string;
  company?: Company;
  company_name?: string;
  company_logo?: string;
  company_location?: string;
  company_description?: string;
  company_size?: string;
  company_website?: string;
  company_industry?: string;
  company_is_premium?: number;
  company_premium_plan?: string;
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
  candidate_bio?: string;
  candidate_experience?: string | { company: string; position: string; from: string; to: string; description: string }[];
  candidate_location?: string;
  job_title?: string;
  job_location?: string;
  job_type?: JobType;
  salary_min?: number;
  salary_max?: number;
  company_id?: string;
  company_name?: string;
  company_logo?: string;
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
  totalUsers?: number;
  totalJobs: number;
  approvedJobs?: number;
  pendingJobs?: number;
  expiredJobs?: number;
  totalApplications: number;
  totalCandidates: number;
  totalEmployers: number;
  totalCompanies?: number;
  totalResumes?: number;
  totalSavedJobs?: number;
  totalNotifications?: number;
  totalVisits?: number;
  newUsersThisMonth?: number;
  newUsersLastMonth?: number;
  userGrowthRate?: number;
  newJobsThisMonth?: number;
  newJobsLastMonth?: number;
  jobGrowthRate?: number;
  newApplicationsThisMonth?: number;
  newApplicationsLastMonth?: number;
  applicationGrowthRate?: number;
  activitySeries?: { month: string; users: number; jobs: number; applications: number; views: number }[];
  recentApplications?: Application[];
  jobsByStatus?: { status: string; count: number }[];
}

export interface AdminAnalytics {
  period?: string;
  unifiedTimeline?: { label: string; candidates: number; employers: number; users: number; jobs: number; applications: number; views: number }[];
  candidatesTimeline?: { label: string; count: number }[];
  employersTimeline?: { label: string; count: number }[];
  jobsTimeline?: { label: string; count: number }[];
  applicationsTimeline?: { label: string; count: number; views: number }[];
  monthlyJobs: { month: string; count: number }[];
  monthlyApplications: { month: string; count: number }[];
  monthlyUsers: { month: string; count: number }[];
  jobsByCategory: { category?: string; name?: string; count: number; applications_count?: number }[];
  applicationsByStatus: { status: string; count: number }[];
  topAppliedJobs?: { id: string; title: string; company_name: string; status: string; views_count: number; applications_count: number }[];
  topRecruitingCompanies?: { id: string; company_name: string; industry: string; is_premium: number; jobs_count: number; applications_count: number; views_count: number }[];
  summaryTotals?: { candidates: number; employers: number; jobs: number; applications: number; views: number };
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
  company_id?: string;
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

export interface AIConfigStatus {
  configured: boolean;
  provider: 'gemini' | 'openai';
  model: string;
}

export interface AIJobRecommendationItem {
  jobId: string;
  matchScore: number;
  explanation: string;
  missingSkills: string[];
  job: {
    id: string;
    title: string;
    company_id: string;
    company_name: string;
    company_logo?: string;
    category_name?: string;
    location: string;
    job_type: JobType;
    level: JobLevel;
    salary_min: number;
    salary_max: number;
    deadline?: string;
  };
}

export interface AIJobRecommendationResponse {
  id: string;
  created_at: string;
  preferences: {
    desiredRole?: string;
    industry?: string;
    salaryMin?: number;
    location?: string;
  };
  recommendations: AIJobRecommendationItem[];
  profileSuggestions: string[];
}

export interface AICVAnalysisDetail {
  summary: string;
  completenessScore: number;
  extractedSkills: string[];
  extractedExperience: string[];
  strengths: string[];
  weaknesses: string[];
  improvementSuggestions: string[];
  jobComparison?: {
    matchScore: number;
    matchedRequirements: string[];
    missingRequirements: string[];
    tailoringTips: string[];
  } | null;
}

export interface AICVAnalysisRecord {
  id: string;
  job_id?: string | null;
  job_title?: string | null;
  company_name?: string | null;
  source_file_name: string;
  analysis: AICVAnalysisDetail;
  created_at: string;
}

export interface AIConversation {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface AIChatJobRef {
  id: string;
  title: string;
  company_id?: string;
  company_name?: string;
  company_logo?: string;
  location?: string;
  salary_min?: number;
  salary_max?: number;
  job_type?: JobType;
}

export interface AIChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  recommendedJobs?: AIChatJobRef[];
  suggestedRoutes?: { label: string; path: string }[];
  adminSnapshot?: Record<string, number>;
  created_at: string;
}

export interface AIInterviewQuestion {
  index: number;
  question: string;
  focus: string;
  tip: string;
}

export interface AIInterviewEvaluation {
  questionIndex: number;
  question: string;
  answer: string;
  score: number;
  relevance: string;
  missingContent: string[];
  presentation: string;
  phrasing: string;
  knowledgeGaps: string[];
  improvedAnswer: string;
  evaluatedAt?: string;
}

export interface AIInterviewSession {
  id: string;
  job_id?: string | null;
  role_title: string;
  industry: string;
  level: string;
  questions: AIInterviewQuestion[];
  answers: AIInterviewEvaluation[];
  created_at: string;
  updated_at?: string;
}

export interface AICandidateEvaluation {
  matchScore: number;
  fitTier: string;
  cvSummary: string;
  strengths: string[];
  gaps: string[];
  interviewFocus: string[];
  disclaimer: string;
}

export type PaymentMethod = 'vietqr' | 'momo_qr' | 'vnpay_qr';
export type PaymentStatus = 'pending' | 'waiting_verification' | 'paid' | 'rejected' | 'cancelled' | 'expired';

export interface PremiumPayment {
  id: string;
  order_code: string;
  company_id: string;
  user_id: string;
  plan_id: 'pro' | 'vip';
  plan_name: string;
  duration_months: number;
  amount: number;
  payment_method: PaymentMethod;
  status: PaymentStatus;
  transfer_note: string;
  qr_payload?: string;
  qr_data_url?: string;
  bank_code: string;
  account_number: string;
  account_name: string;
  transaction_ref: string;
  admin_note: string;
  paid_at: string | null;
  verified_by: string | null;
  expires_at: string;
  created_at: string;
  updated_at: string;
  company_name?: string;
  employer_email?: string;
}

export interface PaymentSummary {
  totalRevenue: number;
  paidCount: number;
  waitingCount: number;
  pendingCount: number;
}

export interface AdminAIHistoryRecord<T = any> {
  id: string;
  analysis_type: 'job_moderation' | 'candidate_audit' | 'alerts_briefing' | 'analytics_report';
  target_type?: string | null;
  target_id?: string | null;
  target_label?: string | null;
  performed_by: string;
  performed_by_email?: string;
  ai_mode: 'llm' | 'fallback_rules';
  provider?: string | null;
  model?: string | null;
  score?: number | null;
  recommendation?: string | null;
  summary?: string | null;
  result: T;
  outcome_status?: string | null;
  created_at: string;
}

export interface AdminJobPrecheckItem {
  riskLevel: 'low' | 'medium' | 'high';
  completenessScore: number;
  trustScore: number;
  duplicateCount: number;
  flagCount: number;
  topReason: string;
  recommendedDecision: 'approve' | 'reject' | 'review';
}

export interface AdminJobModerationResult {
  jobId: string;
  completenessScore: number;
  trustScore: number;
  riskLevel: 'low' | 'medium' | 'high';
  recommendedDecision: 'approve' | 'reject' | 'review';
  summary: string;
  reasons: string[];
  fraudSignals: string[];
  policyViolations: string[];
  duplicateAssessment: string;
  improvementSuggestions: string[];
  duplicates: Array<{
    id: string;
    title: string;
    company_name: string;
    status: string;
    similarityScore: number;
    sameCompany: boolean;
    created_at: string;
  }>;
  riskFlags: Array<{
    code: string;
    severity: 'high' | 'medium' | 'low';
    label: string;
    detail: string;
  }>;
  companyStats: {
    company_name: string;
    total_jobs: number;
    approved_jobs: number;
    rejected_jobs: number;
    pending_jobs: number;
    is_premium: boolean;
  };
  aiMode: 'llm' | 'fallback_rules';
  aiWarning?: string | null;
  disclaimer: string;
}

export interface AdminCandidateAuditResult {
  userId: string;
  candidateLabel: string;
  completenessScore: number;
  anomalyRiskLevel: 'low' | 'medium' | 'high';
  recommendation: 'valid' | 'needs_supplement' | 'manual_verify';
  summary: string;
  extractedSkills: string[];
  extractedExperience: string[];
  extractedEducation: string[];
  missingInfo: string[];
  anomalyFlags: string[];
  duplicateSignals: {
    sharedPhoneAccounts: number;
    applicationsLast24h: number;
    totalApplications: number;
    rejectedApplications: number;
    rejectionRatePct: number;
    storedResumesCount: number;
  };
  adminReviewNotes: string[];
  ethicsNotice: string;
  aiMode: 'llm' | 'fallback_rules';
  aiWarning?: string | null;
}

export interface AdminAlertItem {
  id: string;
  category: 'pending_overdue' | 'anomalous_job' | 'employer_violations' | 'activity_anomaly' | 'payment_queue';
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  reason: string;
  count: number;
  evidence: string[];
  actionLabel: string;
  actionPath: string;
}

export interface AdminAlertsReport {
  generatedAt: string;
  totalAlerts: number;
  criticalCount: number;
  highCount: number;
  alerts: AdminAlertItem[];
  executiveSummary: string;
  prioritizedTasks: Array<{
    priority: number;
    task: string;
    reason: string;
    targetPath: string;
  }>;
  aiMode: 'llm' | 'fallback_rules';
  aiWarning?: string | null;
}

export interface AdminAnalyticsInsightResult {
  periodLabel: string;
  comparisonLabel: string;
  headline: string;
  recruitmentTrends: string[];
  jobQualityAnalysis: {
    summary: string;
    totalJobs: number;
    approvedRatePct: number;
    rejectedRatePct: number;
    salaryTransparencyPct: number;
    detailedDescriptionPct: number;
    expiredJobsCount: number;
  };
  applicationInsights: {
    summary: string;
    totalApplications: number;
    cvCoveragePct: number;
    interviewOrAcceptedRatePct: number;
  };
  periodComparison: {
    currentLabel: string;
    previousLabel: string;
    metrics: Array<{
      metric: string;
      current: number;
      previous: number;
      changePct: number;
    }>;
    commentary: string;
  };
  recommendations: string[];
  riskWatches: string[];
  aiMode: 'llm' | 'fallback_rules';
  aiWarning?: string | null;
}

export interface EmployerPrecheckItem {
  applicationId: string;
  quickMatchScore: number;
  matchedSkills: string[];
  aiEvaluation: AICandidateEvaluation | null;
  evaluatedAt: string | null;
}

export interface EmployerJobOptimizationResult {
  companyName: string;
  headline: string;
  metricsSummary: {
    totalJobs: number;
    approvedJobs: number;
    pendingJobs: number;
    expiredJobs: number;
    totalViews: number;
    totalApplications: number;
    pendingApplications: number;
    conversionRatePct: number;
  };
  underperformingJobs: Array<{
    jobId: string;
    title: string;
    views: number;
    applications: number;
    conversionPct: number;
    issue: string;
    suggestion: string;
  }>;
  pipelineRecommendations: string[];
  aiMode: 'llm' | 'fallback_rules';
  aiWarning?: string | null;
}
