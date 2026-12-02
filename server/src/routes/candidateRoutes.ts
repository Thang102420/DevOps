import { Router } from 'express';
import { candidateController } from '../controllers/candidateController';
import { authenticate, authorize } from '../middlewares/auth';

const router = Router();

router.get('/dashboard', authenticate, authorize('candidate'), candidateController.getDashboard);

export default router;
