import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import * as dashboardController from '../controllers/dashboardController.js';

const router = Router();

router.use(authenticate);
router.get('/', dashboardController.getDashboard);

export default router;
