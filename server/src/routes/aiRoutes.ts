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

export default router;
