import api from './api';
import {
  AIConfigStatus,
  AIJobRecommendationResponse,
  AICVAnalysisRecord,
  AIConversation,
  AIChatMessage,
  AIInterviewSession,
  AIInterviewEvaluation,
  AICandidateEvaluation,
  AdminAIHistoryRecord,
  AdminAlertsReport,
  AdminAnalyticsInsightResult,
  AdminCandidateAuditResult,
  AdminJobModerationResult,
  AdminJobPrecheckItem,
  EmployerPrecheckItem,
  EmployerJobOptimizationResult,
} from '@/types';

const aiService = {
  getStatus: async (): Promise<AIConfigStatus> => {
    const response = await api.get<AIConfigStatus>('/ai/status');
    return response.data;
  },

  // Feature 1: Smart Job Recommendations
  generateJobRecommendations: async (payload: {
    desiredRole?: string;
    industry?: string;
    salaryMin?: number;
    location?: string;
    consentConfirmed: boolean;
  }): Promise<AIJobRecommendationResponse> => {
    const response = await api.post<AIJobRecommendationResponse>('/ai/job-recommendations', payload);
    return response.data;
  },

  getLatestJobRecommendations: async (): Promise<{ record: AIJobRecommendationResponse | null }> => {
    const response = await api.get<{ record: AIJobRecommendationResponse | null }>(
      '/ai/job-recommendations/latest'
    );
    return response.data;
  },

  // Feature 2: AI CV Analyzer
  analyzeCV: async (formData: FormData): Promise<AICVAnalysisRecord> => {
    const response = await api.post<AICVAnalysisRecord>('/ai/cv/analyze', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },

  getCVAnalyses: async (): Promise<{ data: AICVAnalysisRecord[] }> => {
    const response = await api.get<{ data: AICVAnalysisRecord[] }>('/ai/cv/analyses');
    return response.data;
  },

  // Feature 3: AI Chatbot
  listConversations: async (): Promise<{ data: AIConversation[] }> => {
    const response = await api.get<{ data: AIConversation[] }>('/ai/chat/conversations');
    return response.data;
  },

  getConversationMessages: async (
    conversationId: string
  ): Promise<{ conversation: AIConversation; messages: AIChatMessage[] }> => {
    const response = await api.get<{ conversation: AIConversation; messages: AIChatMessage[] }>(
      `/ai/chat/conversations/${conversationId}`
    );
    return response.data;
  },

  deleteConversation: async (conversationId: string): Promise<void> => {
    await api.delete(`/ai/chat/conversations/${conversationId}`);
  },

  sendChatMessage: async (payload: {
    conversationId?: string;
    message: string;
  }): Promise<{
    conversation: AIConversation;
    userMessage: AIChatMessage;
    assistantMessage: AIChatMessage;
  }> => {
    const response = await api.post('/ai/chat', payload);
    return response.data;
  },

  // Feature 4: AI Mock Interview
  listInterviewSessions: async (): Promise<{ data: AIInterviewSession[] }> => {
    const response = await api.get<{ data: AIInterviewSession[] }>('/ai/interview/sessions');
    return response.data;
  },

  startInterview: async (payload: {
    roleTitle: string;
    industry?: string;
    level?: string;
    jobId?: string | null;
  }): Promise<{ session: AIInterviewSession }> => {
    const response = await api.post<{ session: AIInterviewSession }>('/ai/interview/start', payload);
    return response.data;
  },

  evaluateInterviewAnswer: async (
    sessionId: string,
    payload: { questionIndex: number; answer: string }
  ): Promise<{ evaluation: AIInterviewEvaluation; answers: AIInterviewEvaluation[] }> => {
    const response = await api.post<{
      evaluation: AIInterviewEvaluation;
      answers: AIInterviewEvaluation[];
    }>(`/ai/interview/${sessionId}/evaluate`, payload);
    return response.data;
  },

  // Feature 5: Employer AI Assistant
  employerJobAssistant: async (payload: {
    mode: 'generate' | 'rewrite' | 'skills';
    title: string;
    category?: string;
    level?: string;
    location?: string;
    jobType?: string;
    description?: string;
    requirements?: string;
    keywords?: string;
  }): Promise<{ description: string; requirements: string; suggestedSkills: string[] }> => {
    const response = await api.post('/ai/employer/job-assistant', payload);
    return response.data;
  },

  evaluateCandidate: async (
    applicationId: string
  ): Promise<{ application_id: string; evaluation: AICandidateEvaluation; updated_at: string }> => {
    const response = await api.post('/ai/employer/evaluate-candidate', { applicationId });
    return response.data;
  },

  getCandidateEvaluation: async (
    applicationId: string
  ): Promise<{ application_id?: string; evaluation: AICandidateEvaluation | null; updated_at?: string }> => {
    const response = await api.get(`/ai/employer/evaluations/${applicationId}`);
    return response.data;
  },

  employerPrecheckApplications: async (
    applicationIds: string[]
  ): Promise<{ precheckMap: Record<string, EmployerPrecheckItem> }> => {
    const response = await api.post('/ai/employer/applications/precheck', { applicationIds });
    return response.data;
  },

  employerBatchEvaluate: async (
    applicationIds: string[],
    force: boolean = false
  ): Promise<{
    evaluatedCount: number;
    skippedCount: number;
    results: Array<{ application_id: string; evaluation: AICandidateEvaluation; updated_at: string }>;
    aiWarning?: string | null;
  }> => {
    const response = await api.post('/ai/employer/applications/batch-evaluate', { applicationIds, force });
    return response.data;
  },

  employerDraftOutreach: async (payload: {
    applicationId: string;
    tone: 'interview_invite' | 'polite_reject' | 'follow_up';
    customNote?: string;
  }): Promise<{
    subject: string;
    body: string;
    aiMode: 'llm' | 'fallback_rules';
    aiWarning?: string | null;
  }> => {
    const response = await api.post('/ai/employer/draft-outreach', payload);
    return response.data;
  },

  employerJobInsights: async (
    companyId?: string
  ): Promise<{ insights: EmployerJobOptimizationResult }> => {
    const response = await api.post('/ai/employer/job-insights', companyId ? { companyId } : {});
    return response.data;
  },

  // Admin AI Operations Suite
  adminPrecheckJobs: async (
    jobIds: string[]
  ): Promise<{ precheckMap: Record<string, AdminJobPrecheckItem> }> => {
    const response = await api.post('/ai/admin/moderate-jobs/precheck', { jobIds });
    return response.data;
  },

  adminModerateJob: async (
    jobId: string
  ): Promise<{ analysis: AdminJobModerationResult; record: AdminAIHistoryRecord<AdminJobModerationResult> }> => {
    const response = await api.post(`/ai/admin/moderate-job/${jobId}`);
    return response.data;
  },

  adminGetJobModerationHistory: async (
    jobId: string
  ): Promise<{ data: AdminAIHistoryRecord<AdminJobModerationResult>[] }> => {
    const response = await api.get(`/ai/admin/moderate-job/${jobId}/history`);
    return response.data;
  },

  adminAuditCandidate: async (
    userId: string
  ): Promise<{ audit: AdminCandidateAuditResult; record: AdminAIHistoryRecord<AdminCandidateAuditResult> }> => {
    const response = await api.post(`/ai/admin/audit-candidate/${userId}`);
    return response.data;
  },

  adminGetCandidateAuditHistory: async (
    userId: string
  ): Promise<{ data: AdminAIHistoryRecord<AdminCandidateAuditResult>[] }> => {
    const response = await api.get(`/ai/admin/audit-candidate/${userId}/history`);
    return response.data;
  },

  adminGetAlerts: async (): Promise<{ report: AdminAlertsReport }> => {
    const response = await api.get('/ai/admin/alerts');
    return response.data;
  },

  adminRefreshAlerts: async (): Promise<{ report: AdminAlertsReport }> => {
    const response = await api.post('/ai/admin/alerts/refresh');
    return response.data;
  },

  adminGetAlertsHistory: async (): Promise<{ data: AdminAIHistoryRecord<AdminAlertsReport>[] }> => {
    const response = await api.get('/ai/admin/alerts/history');
    return response.data;
  },

  adminGenerateAnalyticsInsights: async (payload: {
    period?: string;
    year?: string;
    month?: string;
  }): Promise<{ report: AdminAnalyticsInsightResult; record: AdminAIHistoryRecord<AdminAnalyticsInsightResult> }> => {
    const response = await api.post('/ai/admin/analytics-insights', payload);
    return response.data;
  },

  adminGetAnalyticsHistory: async (): Promise<{ data: AdminAIHistoryRecord<AdminAnalyticsInsightResult>[] }> => {
    const response = await api.get('/ai/admin/analytics-insights/history');
    return response.data;
  },

  adminUpdateAnalysisOutcome: async (analysisId: string, outcomeStatus: string): Promise<void> => {
    await api.patch(`/ai/admin/analyses/${analysisId}/outcome`, { outcomeStatus });
  },
};

export { aiService };
export default aiService;
