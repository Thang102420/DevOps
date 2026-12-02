import { Router } from 'express';
import { aiController } from '../controllers/aiController';
import { authenticate, authorize } from '../middlewares/auth';
import { aiRateLimit, uploadAICVMemory } from '../middlewares/aiRateLimit';

const router = Router();

// Public safe status check (returns configured: boolean, provider, model - never key)
router.get('/status', aiController.getStatus);

// Feature 1: Smart Job Recommendations (Candidate)
router.post(
  '/job-recommendations',
  authenticate,
  authorize('candidate'),
  aiRateLimit,
  aiController.getJobRecommendations
);
router.get(
  '/job-recommendations/latest',
  authenticate,
  authorize('candidate'),
  aiController.getLatestJobRecommendations
);

// Feature 2: AI CV Analyzer (Candidate - read-only against stored CV or in-memory upload)
router.post(
  '/cv/analyze',
  authenticate,
  authorize('candidate'),
  aiRateLimit,
  uploadAICVMemory.single('cv_file'),
  aiController.analyzeCV
);
router.get(
  '/cv/analyses',
  authenticate,
  authorize('candidate'),
  aiController.getCVAnalyses
);

// Feature 3: AI Career & Job Advisor Chatbot (Authenticated users, scoped by user_id)
router.get('/chat/conversations', authenticate, aiController.listConversations);
router.get('/chat/conversations/:id', authenticate, aiController.getConversationMessages);
router.delete('/chat/conversations/:id', authenticate, aiController.deleteConversation);
router.post('/chat', authenticate, aiRateLimit, aiController.chat);

// Feature 4: AI Interview Coach (Candidate)
router.get('/interview/sessions', authenticate, authorize('candidate'), aiController.listInterviewSessions);
router.post('/interview/start', authenticate, authorize('candidate'), aiRateLimit, aiController.startInterview);
router.post(
  '/interview/:sessionId/evaluate',
  authenticate,
  authorize('candidate'),
  aiRateLimit,
  aiController.evaluateInterviewAnswer
);

// Feature 5: AI Employer Assistant (Employer & Admin, verified ownership)
router.post(
  '/employer/job-assistant',
  authenticate,
  authorize('employer', 'admin'),
  aiRateLimit,
  aiController.employerJobAssistant
);
router.post(
  '/employer/evaluate-candidate',
  authenticate,
  authorize('employer', 'admin'),
  aiRateLimit,
  aiController.evaluateCandidate
);
router.get(
  '/employer/evaluations/:applicationId',
  authenticate,
  authorize('employer', 'admin'),
  aiController.getCandidateEvaluation
);
router.post(
  '/employer/applications/precheck',
  authenticate,
  authorize('employer', 'admin'),
  aiController.employerPrecheckApplications
);
router.post(
  '/employer/applications/batch-evaluate',
  authenticate,
  authorize('employer', 'admin'),
  aiRateLimit,
  aiController.employerBatchEvaluateApplications
);
router.post(
  '/employer/draft-outreach',
  authenticate,
  authorize('employer', 'admin'),
  aiRateLimit,
  aiController.employerDraftOutreach
);
router.post(
  '/employer/job-insights',
  authenticate,
  authorize('employer', 'admin'),
  aiRateLimit,
  aiController.employerJobInsights
);

// Admin AI Operations Suite (strictly admin role)
router.post('/admin/moderate-jobs/precheck', authenticate, authorize('admin'), aiController.adminPrecheckJobs);
router.post('/admin/moderate-job/:jobId', authenticate, authorize('admin'), aiRateLimit, aiController.adminModerateJob);
router.get('/admin/moderate-job/:jobId/history', authenticate, authorize('admin'), aiController.adminGetJobModerationHistory);
router.post('/admin/audit-candidate/:userId', authenticate, authorize('admin'), aiRateLimit, aiController.adminAuditCandidate);
router.get('/admin/audit-candidate/:userId/history', authenticate, authorize('admin'), aiController.adminGetCandidateAuditHistory);
router.get('/admin/alerts', authenticate, authorize('admin'), aiController.adminGetAlerts);
router.post('/admin/alerts/refresh', authenticate, authorize('admin'), aiRateLimit, (req, res) => {
  req.query.refresh = '1';
  return aiController.adminGetAlerts(req, res);
});
router.get('/admin/alerts/history', authenticate, authorize('admin'), aiController.adminGetAlertsHistory);
router.post('/admin/analytics-insights', authenticate, authorize('admin'), aiRateLimit, aiController.adminGenerateAnalyticsInsights);
router.get('/admin/analytics-insights/history', authenticate, authorize('admin'), aiController.adminGetAnalyticsHistory);
router.patch('/admin/analyses/:analysisId/outcome', authenticate, authorize('admin'), aiController.adminUpdateAnalysisOutcome);

export default router;
