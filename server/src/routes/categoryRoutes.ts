import { Router } from 'express';
import { categoryController } from '../controllers/categoryController';
import { authenticate, authorize } from '../middlewares/auth';

const router = Router();

router.get('/', categoryController.getCategories);
router.post('/', authenticate, authorize('admin'), categoryController.createCategory);
router.put('/:id', authenticate, authorize('admin'), categoryController.updateCategory);
router.delete('/:id', authenticate, authorize('admin'), categoryController.deleteCategory);

export default router;

