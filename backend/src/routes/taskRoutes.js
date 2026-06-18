import { Router } from 'express';
import { body } from 'express-validator';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { upload } from '../middleware/upload.js';
import * as taskController from '../controllers/taskController.js';

const router = Router();

router.use(authenticate);

router.get('/analytics', taskController.getTaskAnalytics);
router.get('/', taskController.getTasks);
router.get('/:id', taskController.getTask);
router.post(
  '/',
  [
    body('title').trim().notEmpty(),
    body('priority').optional().isIn(['low', 'medium', 'high', 'urgent']),
    body('status').optional().isIn(['pending', 'in_progress', 'completed', 'overdue']),
  ],
  validate,
  taskController.createTask
);
router.put('/:id', taskController.updateTask);
router.delete('/:id', taskController.deleteTask);
router.post(
  '/:id/comments',
  [body('content').trim().notEmpty()],
  validate,
  taskController.addComment
);
router.post('/:id/attachments', upload.single('file'), taskController.uploadAttachment);

export default router;
