import PDFDocument from 'pdfkit';
import ExcelJS from 'exceljs';
import Task from '../models/Task.js';
import User from '../models/User.js';
import InventoryItem from '../models/InventoryItem.js';
import ActivityLog from '../models/ActivityLog.js';
import StockMovement from '../models/StockMovement.js';
import { getTaskFilterForRole, getTaskStats } from '../services/taskService.js';

export const getTaskReport = async (req, res) => {
  try {
    const filter = await getTaskFilterForRole(req.user);
    const stats = await getTaskStats(filter);
    const tasks = await Task.find(filter)
      .populate('assignedTo', 'name email')
      .populate('assignedBy', 'name email')
      .sort('-createdAt')
      .limit(500);

    res.json({ data: { stats, tasks } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getInventoryReport = async (req, res) => {
  try {
    const items = await InventoryItem.find({ isActive: true })
      .populate('category', 'name')
      .populate('supplier', 'name')
      .sort('name');

    const lowStock = items.filter((i) => i.quantity <= i.lowStockThreshold);
    const totalValue = items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);

    res.json({
      data: {
        summary: { totalItems: items.length, lowStockCount: lowStock.length, totalValue },
        items,
        lowStock,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getUserActivityReport = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    const filter = {};
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const activities = await ActivityLog.find(filter)
      .populate('user', 'name email role')
      .sort('-createdAt')
      .limit(500);

    const byAction = await ActivityLog.aggregate([
      { $match: filter },
      { $group: { _id: '$action', count: { $sum: 1 } } },
    ]);

    res.json({ data: { activities, byAction } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getProductivityReport = async (req, res) => {
  try {
    const filter = await getTaskFilterForRole(req.user);

    const completedByUser = await Task.aggregate([
      { $match: { ...filter, status: 'completed' } },
      { $group: { _id: '$assignedTo', completed: { $sum: 1 } } },
      { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
      { $unwind: '$user' },
      { $project: { name: '$user.name', completed: 1 } },
      { $sort: { completed: -1 } },
    ]);

    const avgCompletion = await Task.aggregate([
      { $match: { ...filter, status: 'completed', completedAt: { $exists: true } } },
      {
        $project: {
          duration: { $subtract: ['$completedAt', '$createdAt'] },
        },
      },
      { $group: { _id: null, avgDuration: { $avg: '$duration' } } },
    ]);

    res.json({
      data: {
        completedByUser,
        avgCompletionDays: avgCompletion[0]
          ? Math.round(avgCompletion[0].avgDuration / (1000 * 60 * 60 * 24))
          : 0,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const exportPDF = async (req, res) => {
  try {
    const { type } = req.params;
    const doc = new PDFDocument({ margin: 50 });
    const filename = `${type}-report-${Date.now()}.pdf`;

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    doc.pipe(res);

    doc.fontSize(20).text('TaskInventory Report', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Report Type: ${type}`, { align: 'center' });
    doc.text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
    doc.moveDown(2);

    if (type === 'tasks') {
      const filter = await getTaskFilterForRole(req.user);
      const tasks = await Task.find(filter).populate('assignedTo', 'name').limit(100);
      doc.fontSize(14).text('Task Performance Report');
      doc.moveDown();
      tasks.forEach((t, i) => {
        doc.fontSize(10).text(
          `${i + 1}. ${t.title} | Status: ${t.status} | Priority: ${t.priority} | Assignee: ${t.assignedTo?.name || 'Unassigned'}`
        );
      });
    } else if (type === 'inventory') {
      const items = await InventoryItem.find({ isActive: true }).limit(100);
      doc.fontSize(14).text('Inventory Status Report');
      doc.moveDown();
      items.forEach((item, i) => {
        doc.fontSize(10).text(
          `${i + 1}. ${item.name} (${item.sku}) | Qty: ${item.quantity} | Threshold: ${item.lowStockThreshold}`
        );
      });
    } else if (type === 'activity') {
      const activities = await ActivityLog.find().populate('user', 'name').limit(100).sort('-createdAt');
      doc.fontSize(14).text('User Activity Report');
      doc.moveDown();
      activities.forEach((a, i) => {
        doc.fontSize(10).text(
          `${i + 1}. ${a.user?.name || 'System'} - ${a.action} on ${a.entity} at ${a.createdAt.toLocaleString()}`
        );
      });
    } else if (type === 'productivity') {
      const filter = await getTaskFilterForRole(req.user);
      const stats = await getTaskStats(filter);
      doc.fontSize(14).text('Productivity Report');
      doc.moveDown();
      Object.entries(stats).forEach(([key, val]) => {
        doc.fontSize(10).text(`${key}: ${val}`);
      });
    } else {
      doc.text('Unknown report type');
    }

    doc.end();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const exportExcel = async (req, res) => {
  try {
    const { type } = req.params;
    const workbook = new ExcelJS.Workbook();
    const sheet = workbook.addWorksheet(`${type} Report`);

    if (type === 'tasks') {
      sheet.columns = [
        { header: 'Title', key: 'title', width: 30 },
        { header: 'Status', key: 'status', width: 15 },
        { header: 'Priority', key: 'priority', width: 12 },
        { header: 'Progress', key: 'progress', width: 10 },
        { header: 'Deadline', key: 'deadline', width: 15 },
        { header: 'Assignee', key: 'assignee', width: 20 },
      ];
      const filter = await getTaskFilterForRole(req.user);
      const tasks = await Task.find(filter).populate('assignedTo', 'name');
      tasks.forEach((t) =>
        sheet.addRow({
          title: t.title,
          status: t.status,
          priority: t.priority,
          progress: t.progress,
          deadline: t.deadline ? t.deadline.toISOString().split('T')[0] : '',
          assignee: t.assignedTo?.name || '',
        })
      );
    } else if (type === 'inventory') {
      sheet.columns = [
        { header: 'Name', key: 'name', width: 25 },
        { header: 'SKU', key: 'sku', width: 15 },
        { header: 'Quantity', key: 'quantity', width: 12 },
        { header: 'Threshold', key: 'threshold', width: 12 },
        { header: 'Unit Price', key: 'unitPrice', width: 12 },
        { header: 'Value', key: 'value', width: 12 },
      ];
      const items = await InventoryItem.find({ isActive: true });
      items.forEach((i) =>
        sheet.addRow({
          name: i.name,
          sku: i.sku,
          quantity: i.quantity,
          threshold: i.lowStockThreshold,
          unitPrice: i.unitPrice,
          value: i.quantity * i.unitPrice,
        })
      );
    } else if (type === 'activity') {
      sheet.columns = [
        { header: 'User', key: 'user', width: 20 },
        { header: 'Action', key: 'action', width: 15 },
        { header: 'Entity', key: 'entity', width: 15 },
        { header: 'Date', key: 'date', width: 20 },
      ];
      const activities = await ActivityLog.find().populate('user', 'name').sort('-createdAt').limit(500);
      activities.forEach((a) =>
        sheet.addRow({
          user: a.user?.name || 'System',
          action: a.action,
          entity: a.entity,
          date: a.createdAt.toISOString(),
        })
      );
    } else if (type === 'productivity') {
      sheet.columns = [
        { header: 'User', key: 'user', width: 25 },
        { header: 'Completed Tasks', key: 'completed', width: 18 },
      ];
      const filter = await getTaskFilterForRole(req.user);
      const data = await Task.aggregate([
        { $match: { ...filter, status: 'completed' } },
        { $group: { _id: '$assignedTo', completed: { $sum: 1 } } },
        { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
        { $unwind: '$user' },
      ]);
      data.forEach((d) => sheet.addRow({ user: d.user.name, completed: d.completed }));
    }

    sheet.getRow(1).font = { bold: true };

    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', `attachment; filename="${type}-report.xlsx"`);
    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getActivityLogs = async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const skip = (Number(page) - 1) * Number(limit);
    const [logs, total] = await Promise.all([
      ActivityLog.find()
        .populate('user', 'name email avatar role')
        .sort('-createdAt')
        .skip(skip)
        .limit(Number(limit)),
      ActivityLog.countDocuments(),
    ]);

    res.json({
      data: logs,
      meta: { total, page: Number(page), limit: Number(limit) },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
