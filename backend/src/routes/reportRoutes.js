import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import * as reportController from '../controllers/reportController.js';

const router = Router();

router.use(authenticate);

router.get('/tasks', reportController.getTaskReport);
router.get('/inventory', authorize('admin', 'manager'), reportController.getInventoryReport);
router.get('/activity', authorize('admin', 'manager'), reportController.getUserActivityReport);
router.get('/productivity', reportController.getProductivityReport);
router.get('/activity-logs', authorize('admin', 'manager'), reportController.getActivityLogs);
router.get('/export/pdf/:type', reportController.exportPDF);
router.get('/export/excel/:type', reportController.exportExcel);

export default router;
