import { Router } from 'express';
import { profileController } from '../controllers/profileController';
import { authenticate, authorize } from '../middlewares/auth';
import { uploadCV, uploadAvatar } from '../middlewares/upload';

const router = Router();

router.get('/', authenticate, profileController.getProfile);
router.put('/', authenticate, profileController.updateProfile);
router.post('/upload-cv', authenticate, authorize('candidate'), uploadCV.single('cv'), profileController.uploadCV);
router.post('/upload-avatar', authenticate, uploadAvatar.single('avatar'), profileController.uploadAvatar);

export default router;

