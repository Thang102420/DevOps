import { Router } from 'express';
import { paymentController } from '../controllers/paymentController';
import { authenticate, authorize } from '../middlewares/auth';

const router = Router();

// Employer endpoints
router.post('/premium/create', authenticate, authorize('employer'), paymentController.createPremiumPayment);
router.get('/premium/my', authenticate, authorize('employer'), paymentController.getMyPayments);
router.get('/premium/orders/:orderCode', authenticate, authorize('employer', 'admin'), paymentController.getPaymentOrder);
router.post('/premium/orders/:orderCode/confirm-transfer', authenticate, authorize('employer'), paymentController.confirmTransfer);
router.post('/premium/orders/:orderCode/cancel', authenticate, authorize('employer'), paymentController.cancelPayment);

// Admin endpoints
router.get('/admin/orders', authenticate, authorize('admin'), paymentController.getAllPaymentsAdmin);
router.patch('/admin/orders/:orderCode/approve', authenticate, authorize('admin'), paymentController.approvePaymentAdmin);
router.patch('/admin/orders/:orderCode/reject', authenticate, authorize('admin'), paymentController.rejectPaymentAdmin);

export default router;
