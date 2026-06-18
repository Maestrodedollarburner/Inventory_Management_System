import User from '../models/User.js';
import Task from '../models/Task.js';
import InventoryItem from '../models/InventoryItem.js';
import ActivityLog from '../models/ActivityLog.js';
import Notification from '../models/Notification.js';
import { getTaskStats, getTaskFilterForRole, updateOverdueTasks } from '../services/taskService.js';
import { getUnreadCount } from '../services/notificationService.js';

export const getDashboard = async (req, res) => {
  try {
    await updateOverdueTasks();

    const taskFilter = await getTaskFilterForRole(req.user);
    const taskStats = await getTaskStats(taskFilter);

    const [totalUsers, inventoryStats, recentActivities, notifications, unreadCount] =
      await Promise.all([
        req.user.role === 'admin' ? User.countDocuments({ isActive: true }) : Promise.resolve(0),
        getInventorySummary(),
        ActivityLog.find()
          .populate('user', 'name email avatar')
          .sort('-createdAt')
          .limit(10),
        Notification.find({ recipient: req.user._id })
          .sort('-createdAt')
          .limit(5),
        getUnreadCount(req.user._id),
      ]);

    const taskTrend = await Task.aggregate([
      { $match: taskFilter },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    const weeklyTasks = await Task.aggregate([
      {
        $match: {
          ...taskFilter,
          createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          created: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const inventoryTrend = await InventoryItem.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: null,
          totalQuantity: { $sum: '$quantity' },
          avgQuantity: { $avg: '$quantity' },
        },
      },
    ]);

    res.json({
      data: {
        users: { total: totalUsers },
        tasks: taskStats,
        inventory: inventoryStats,
        recentActivities,
        notifications,
        unreadCount,
        charts: {
          taskTrend,
          weeklyTasks,
          inventoryTrend: inventoryTrend[0] || { totalQuantity: 0 },
        },
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getInventorySummary = async () => {
  const totalItems = await InventoryItem.countDocuments({ isActive: true });
  const lowStockItems = await InventoryItem.countDocuments({
    isActive: true,
    $expr: { $lte: ['$quantity', '$lowStockThreshold'] },
  });
  const totalValue = await InventoryItem.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: null, value: { $sum: { $multiply: ['$quantity', '$unitPrice'] } } } },
  ]);

  return {
    totalItems,
    lowStockItems,
    totalValue: totalValue[0]?.value || 0,
  };
};
