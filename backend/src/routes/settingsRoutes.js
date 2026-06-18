import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import * as settingsController from '../controllers/settingsController.js';

const router = Router();

router.use(authenticate);
router.get('/', settingsController.getSettings);
router.put('/', authorize('admin'), settingsController.updateSettings);

export default router;
