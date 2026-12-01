import { Router } from 'express';
import { applicationController } from '../controllers/applicationController';
import { authenticate, authorize } from '../middlewares/auth';
import { uploadApplicationCV } from '../middlewares/upload';

const router = Router();

router.post('/', authenticate, authorize('candidate'), uploadApplicationCV.single('cv_file'), applicationController.apply);
router.get('/my-applications', authenticate, authorize('candidate'), applicationController.getMyApplications);
router.get('/company-all', authenticate, authorize('employer', 'admin'), applicationController.getCompanyApplications);
router.get('/job/:jobId', authenticate, authorize('employer', 'admin'), applicationController.getApplicationsByJob);
router.patch('/:id/status', authenticate, authorize('employer', 'admin'), applicationController.updateApplicationStatus);
router.get('/:id/cv', authenticate, authorize('employer', 'admin'), applicationController.downloadCV);

export default router;

