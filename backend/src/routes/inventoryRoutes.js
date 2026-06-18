import { Router } from 'express';
import { body } from 'express-validator';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { upload } from '../middleware/upload.js';
import * as inventoryController from '../controllers/inventoryController.js';

const router = Router();

router.use(authenticate);

router.get('/stats', inventoryController.getInventoryStats);
router.get('/movements', inventoryController.getMovements);

router.get('/categories', inventoryController.getCategories);
router.post('/categories', authorize('admin', 'manager'), [body('name').notEmpty()], validate, inventoryController.createCategory);
router.put('/categories/:id', authorize('admin', 'manager'), inventoryController.updateCategory);
router.delete('/categories/:id', authorize('admin', 'manager'), inventoryController.deleteCategory);

router.get('/suppliers', inventoryController.getSuppliers);
router.post('/suppliers', authorize('admin', 'manager'), [body('name').notEmpty()], validate, inventoryController.createSupplier);
router.put('/suppliers/:id', authorize('admin', 'manager'), inventoryController.updateSupplier);
router.delete('/suppliers/:id', authorize('admin', 'manager'), inventoryController.deleteSupplier);

router.get('/', inventoryController.getItems);
router.get('/:id', inventoryController.getItem);
router.post('/', authorize('admin', 'manager'), upload.single('image'), inventoryController.createItem);
router.put('/:id', authorize('admin', 'manager'), upload.single('image'), inventoryController.updateItem);
router.delete('/:id', authorize('admin', 'manager'), inventoryController.deleteItem);
router.post(
  '/:id/movements',
  authorize('admin', 'manager'),
  [
    body('type').isIn(['in', 'out', 'adjustment']),
    body('quantity').isNumeric(),
  ],
  validate,
  inventoryController.recordMovement
);

export default router;
