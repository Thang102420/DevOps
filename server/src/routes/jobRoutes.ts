import { Router } from 'express';
import { jobController } from '../controllers/jobController';
import { authenticate, authorize } from '../middlewares/auth';

const router = Router();

router.get('/', jobController.getJobs);
router.get('/featured', jobController.getFeaturedJobs);
router.get('/employer/my-jobs', authenticate, authorize('employer', 'admin'), jobController.getMyJobs);
router.get('/my-jobs', authenticate, authorize('employer', 'admin'), jobController.getMyJobs);
router.get('/:id', jobController.getJobById);
router.post('/', authenticate, authorize('employer'), jobController.createJob);
router.put('/:id', authenticate, authorize('employer', 'admin'), jobController.updateJob);
router.delete('/:id', authenticate, authorize('employer', 'admin'), jobController.deleteJob);
router.patch('/:id/status', authenticate, authorize('employer', 'admin'), jobController.changeJobStatus);

export default router;

