import { Router } from 'express';
import { companyController } from '../controllers/companyController';
import { authenticate, authorize } from '../middlewares/auth';
import { uploadLogo } from '../middlewares/upload';

const router = Router();

router.get('/', companyController.getCompanies);
router.get('/employer/dashboard', authenticate, authorize('employer'), companyController.getEmployerDashboard);
router.get('/premium/status', authenticate, authorize('employer'), companyController.getPremiumStatus);
router.post('/premium/upgrade', authenticate, authorize('employer'), companyController.upgradePremium);
router.get('/:id', companyController.getCompanyById);
router.put('/', authenticate, authorize('employer'), companyController.updateCompany);
router.post('/upload-logo', authenticate, authorize('employer'), uploadLogo.single('logo'), companyController.uploadLogo);

export default router;

