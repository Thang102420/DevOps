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
};

export { aiService };
export default aiService;
