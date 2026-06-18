import Task from '../models/Task.js';
import TaskComment from '../models/TaskComment.js';
import User from '../models/User.js';
import { paginate, paginationMeta } from '../utils/helpers.js';
import { logActivity } from '../middleware/activityLogger.js';
import {
  createNotification,
  createBulkNotifications,
  emitDashboardUpdate,
} from '../services/notificationService.js';
import {
  updateOverdueTasks,
  getTaskStats,
  canAccessTask,
  getTaskFilterForRole,
} from '../services/taskService.js';

export const getTasks = async (req, res) => {
  try {
    await updateOverdueTasks();

    const {
      page = 1,
      limit = 10,
      search,
      status,
      priority,
      assignedTo,
      sort = '-createdAt',
    } = req.query;

    const roleFilter = await getTaskFilterForRole(req.user);
    const filter = { ...roleFilter };

    if (search) {
      filter.$and = filter.$and || [];
      filter.$and.push({
        $or: [
          { title: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } },
          { project: { $regex: search, $options: 'i' } },
        ],
      });
    }
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (assignedTo) filter.assignedTo = assignedTo;

    const query = Task.find(filter)
      .populate('assignedTo', 'name email avatar role')
      .populate('assignedBy', 'name email avatar');
    const total = await Task.countDocuments(filter);
    const tasks = await paginate(query, { page, limit, sort });

    res.json({ data: tasks, meta: paginationMeta(total, page, limit) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id)
      .populate('assignedTo', 'name email avatar role')
      .populate('assignedBy', 'name email avatar')
      .populate('attachments.uploadedBy', 'name');

    if (!task) return res.status(404).json({ message: 'Task not found' });
    if (!(await canAccessTask(req.user, task))) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const comments = await TaskComment.find({ task: task._id })
      .populate('author', 'name email avatar')
      .sort('-createdAt');

    res.json({ data: { task, comments } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createTask = async (req, res) => {
  try {
    if (req.user.role === 'staff') {
      return res.status(403).json({ message: 'Staff cannot create tasks' });
    }

    const task = await Task.create({
      ...req.body,
      assignedBy: req.user._id,
    });

    const populated = await Task.findById(task._id)
      .populate('assignedTo', 'name email avatar role')
      .populate('assignedBy', 'name email avatar');

    if (task.assignedTo) {
      await createNotification({
        recipient: task.assignedTo,
        type: 'task_assigned',
        title: 'New Task Assigned',
        message: `You have been assigned: "${task.title}"`,
        link: `/tasks/${task._id}`,
        metadata: { taskId: task._id },
      });
    }

    await logActivity({
      user: req.user,
      action: 'create',
      entity: 'Task',
      entityId: task._id,
      req,
    });
    emitDashboardUpdate();

    res.status(201).json({ data: populated });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    if (!(await canAccessTask(req.user, task))) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const prevStatus = task.status;
    const prevAssignee = task.assignedTo ? String(task.assignedTo) : null;

    Object.assign(task, req.body);

    if (req.body.status === 'completed' && prevStatus !== 'completed') {
      task.completedAt = new Date();
      task.progress = 100;
    }

    await task.save();

    const populated = await Task.findById(task._id)
      .populate('assignedTo', 'name email avatar role')
      .populate('assignedBy', 'name email avatar');

    if (req.body.assignedTo && String(req.body.assignedTo) !== prevAssignee) {
      await createNotification({
        recipient: req.body.assignedTo,
        type: 'task_assigned',
        title: 'Task Reassigned',
        message: `You have been assigned: "${task.title}"`,
        link: `/tasks/${task._id}`,
      });
    }

    if (req.body.status === 'completed' && prevStatus !== 'completed' && task.assignedBy) {
      await createNotification({
        recipient: task.assignedBy,
        type: 'task_completed',
        title: 'Task Completed',
        message: `"${task.title}" has been completed`,
        link: `/tasks/${task._id}`,
      });
    }

    await logActivity({
      user: req.user,
      action: 'update',
      entity: 'Task',
      entityId: task._id,
      req,
    });
    emitDashboardUpdate();

    res.json({ data: populated });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteTask = async (req, res) => {
  try {
    if (req.user.role === 'staff') {
      return res.status(403).json({ message: 'Staff cannot delete tasks' });
    }

    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    if (!(await canAccessTask(req.user, task))) {
      return res.status(403).json({ message: 'Access denied' });
    }

    await TaskComment.deleteMany({ task: task._id });
    await task.deleteOne();

    await logActivity({
      user: req.user,
      action: 'delete',
      entity: 'Task',
      entityId: task._id,
      req,
    });
    emitDashboardUpdate();

    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const addComment = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    if (!(await canAccessTask(req.user, task))) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const comment = await TaskComment.create({
      task: task._id,
      author: req.user._id,
      content: req.body.content,
    });

    const populated = await comment.populate('author', 'name email avatar');
    res.status(201).json({ data: populated });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const uploadAttachment = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    if (!(await canAccessTask(req.user, task))) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });

    task.attachments.push({
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      url: `/uploads/${req.file.filename}`,
      uploadedBy: req.user._id,
    });

    await task.save();
    res.status(201).json({ data: task.attachments[task.attachments.length - 1] });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getTaskAnalytics = async (req, res) => {
  try {
    const roleFilter = await getTaskFilterForRole(req.user);
    const stats = await getTaskStats(roleFilter);

    const byPriority = await Task.aggregate([
      { $match: roleFilter },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]);

    const byStatus = await Task.aggregate([
      { $match: roleFilter },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);

    const completionTrend = await Task.aggregate([
      { $match: { ...roleFilter, status: 'completed', completedAt: { $exists: true } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 30 },
    ]);

    res.json({ data: { stats, byPriority, byStatus, completionTrend } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const checkOverdueTasks = async () => {
  const count = await updateOverdueTasks();
  if (count > 0) {
    const overdueTasks = await Task.find({ status: 'overdue' }).populate('assignedTo');
    for (const task of overdueTasks) {
      if (task.assignedTo) {
        await createNotification({
          recipient: task.assignedTo._id,
          type: 'task_overdue',
          title: 'Task Overdue',
          message: `"${task.title}" is overdue`,
          link: `/tasks/${task._id}`,
        });
      }
    }
    emitDashboardUpdate();
  }
};
