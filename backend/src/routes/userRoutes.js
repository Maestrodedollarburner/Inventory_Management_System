import { Router } from 'express';
import { body } from 'express-validator';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import * as userController from '../controllers/userController.js';

const router = Router();

router.use(authenticate);

router.get('/team', userController.getTeamMembers);
router.get('/', authorize('admin', 'manager'), userController.getUsers);
router.get('/:id', authorize('admin', 'manager'), userController.getUser);
router.post(
  '/',
  authorize('admin'),
  [
    body('name').notEmpty(),
    body('email').isEmail(),
    body('password').isLength({ min: 6 }),
    body('role').optional().isIn(['admin', 'manager', 'staff']),
  ],
  validate,
  userController.createUser
);
router.put('/:id', authorize('admin', 'manager'), userController.updateUser);
router.delete('/:id', authorize('admin'), userController.deleteUser);

export default router;
