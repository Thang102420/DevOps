import { Router } from 'express';
import { savedJobController } from '../controllers/savedJobController';
import { authenticate, authorize } from '../middlewares/auth';

const router = Router();

router.use(authenticate, authorize('candidate'));
router.get('/', savedJobController.list);
router.get('/ids', savedJobController.getIds);
router.post('/:jobId', savedJobController.save);
router.delete('/:jobId', savedJobController.unsave);

export default router;
