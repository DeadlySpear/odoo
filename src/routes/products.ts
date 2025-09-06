import { Router } from 'express';
import {
  createProduct,
  getProducts,
  getProduct,
  updateProduct,
  deleteProduct,
  getUserProducts,
  createProductValidation
} from '../controllers/productController';
import { authenticate, optionalAuth } from '../middleware/auth';
import { validateRequest } from '../middleware/validation';

const router = Router();

router.post('/', authenticate, createProductValidation, validateRequest, createProduct);
router.get('/', optionalAuth, getProducts);
router.get('/my-products', authenticate, getUserProducts);
router.get('/:id', optionalAuth, getProduct);
router.put('/:id', authenticate, updateProduct);
router.delete('/:id', authenticate, deleteProduct);

export default router;
