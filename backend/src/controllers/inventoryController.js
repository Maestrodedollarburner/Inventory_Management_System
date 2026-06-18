import InventoryItem from '../models/InventoryItem.js';
import Category from '../models/Category.js';
import Supplier from '../models/Supplier.js';
import StockMovement from '../models/StockMovement.js';
import User from '../models/User.js';
import { paginate, paginationMeta, buildSearchFilter } from '../utils/helpers.js';
import { logActivity } from '../middleware/activityLogger.js';
import { createNotification, createBulkNotifications, emitDashboardUpdate } from '../services/notificationService.js';

export const getItems = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, category, supplier, lowStock, sort = '-createdAt' } = req.query;
    const filter = { isActive: true, ...buildSearchFilter(search, ['name', 'sku', 'barcode']) };

    if (category) filter.category = category;
    if (supplier) filter.supplier = supplier;
    if (lowStock === 'true') {
      filter.$expr = { $lte: ['$quantity', '$lowStockThreshold'] };
    }

    const query = InventoryItem.find(filter)
      .populate('category', 'name color')
      .populate('supplier', 'name email phone');
    const total = await InventoryItem.countDocuments(filter);
    const items = await paginate(query, { page, limit, sort });

    res.json({ data: items, meta: paginationMeta(total, page, limit) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getItem = async (req, res) => {
  try {
    const item = await InventoryItem.findById(req.params.id)
      .populate('category', 'name color')
      .populate('supplier', 'name email phone address');

    if (!item) return res.status(404).json({ message: 'Item not found' });

    const movements = await StockMovement.find({ item: item._id })
      .populate('performedBy', 'name email')
      .sort('-createdAt')
      .limit(20);

    res.json({ data: { item, movements } });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createItem = async (req, res) => {
  try {
    if (req.user.role === 'staff') {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }

    const data = { ...req.body };
    if (req.file) data.image = `/uploads/${req.file.filename}`;

    const item = await InventoryItem.create(data);

    await StockMovement.create({
      item: item._id,
      type: 'in',
      quantity: item.quantity,
      previousQuantity: 0,
      newQuantity: item.quantity,
      reason: 'Initial stock',
      performedBy: req.user._id,
    });

    const populated = await InventoryItem.findById(item._id)
      .populate('category', 'name color')
      .populate('supplier', 'name');

    await logActivity({ user: req.user, action: 'create', entity: 'InventoryItem', entityId: item._id, req });
    emitDashboardUpdate();

    res.status(201).json({ data: populated });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'SKU already exists' });
    }
    res.status(500).json({ message: error.message });
  }
};

export const updateItem = async (req, res) => {
  try {
    if (req.user.role === 'staff') {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }

    const data = { ...req.body };
    if (req.file) data.image = `/uploads/${req.file.filename}`;

    const item = await InventoryItem.findByIdAndUpdate(req.params.id, data, {
      new: true,
      runValidators: true,
    })
      .populate('category', 'name color')
      .populate('supplier', 'name');

    if (!item) return res.status(404).json({ message: 'Item not found' });

    if (item.quantity <= item.lowStockThreshold) {
      await notifyLowStock(item, req.user._id);
    }

    await logActivity({ user: req.user, action: 'update', entity: 'InventoryItem', entityId: item._id, req });
    emitDashboardUpdate();

    res.json({ data: item });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteItem = async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'manager') {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }

    const item = await InventoryItem.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );

    if (!item) return res.status(404).json({ message: 'Item not found' });

    await logActivity({ user: req.user, action: 'delete', entity: 'InventoryItem', entityId: item._id, req });
    emitDashboardUpdate();

    res.json({ message: 'Item deactivated successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const recordMovement = async (req, res) => {
  try {
    if (req.user.role === 'staff') {
      return res.status(403).json({ message: 'Insufficient permissions' });
    }

    const { type, quantity, reason, reference } = req.body;
    const item = await InventoryItem.findById(req.params.id);

    if (!item) return res.status(404).json({ message: 'Item not found' });

    const qty = Number(quantity);
    const previousQuantity = item.quantity;
    let newQuantity = previousQuantity;

    if (type === 'in') newQuantity = previousQuantity + qty;
    else if (type === 'out') newQuantity = Math.max(0, previousQuantity - qty);
    else if (type === 'adjustment') newQuantity = qty;

    if (newQuantity < 0) {
      return res.status(400).json({ message: 'Insufficient stock' });
    }

    item.quantity = newQuantity;
    if (type === 'in') item.lastRestocked = new Date();
    await item.save();

    const movement = await StockMovement.create({
      item: item._id,
      type,
      quantity: qty,
      previousQuantity,
      newQuantity,
      reason,
      reference,
      performedBy: req.user._id,
    });

    const populatedMovement = await StockMovement.findById(movement._id).populate(
      'performedBy',
      'name email'
    );

    if (newQuantity <= item.lowStockThreshold) {
      await notifyLowStock(item, req.user._id);
    }

    const admins = await User.find({ role: { $in: ['admin', 'manager'] }, isActive: true });
    await createBulkNotifications(
      admins.map((u) => ({
        recipient: u._id,
        type: 'inventory_update',
        title: 'Inventory Updated',
        message: `${item.name} stock changed to ${newQuantity} ${item.unit}`,
        link: `/inventory/${item._id}`,
        metadata: { itemId: item._id },
      }))
    );

    await logActivity({
      user: req.user,
      action: 'stock_movement',
      entity: 'InventoryItem',
      entityId: item._id,
      details: { type, quantity: qty },
      req,
    });
    emitDashboardUpdate();

    res.status(201).json({
      data: { movement: populatedMovement, item },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const notifyLowStock = async (item, excludeUserId) => {
  const admins = await User.find({
    role: { $in: ['admin', 'manager'] },
    isActive: true,
    _id: { $ne: excludeUserId },
  });

  await createBulkNotifications(
    admins.map((u) => ({
      recipient: u._id,
      type: 'low_stock',
      title: 'Low Stock Alert',
      message: `${item.name} (${item.sku}) is low: ${item.quantity} remaining`,
      link: `/inventory/${item._id}`,
      metadata: { itemId: item._id },
    }))
  );
};

export const getCategories = async (req, res) => {
  try {
    const categories = await Category.find({ isActive: true }).sort('name');
    res.json({ data: categories });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createCategory = async (req, res) => {
  try {
    const category = await Category.create(req.body);
    res.status(201).json({ data: category });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateCategory = async (req, res) => {
  try {
    const category = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!category) return res.status(404).json({ message: 'Category not found' });
    res.json({ data: category });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteCategory = async (req, res) => {
  try {
    await Category.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ message: 'Category deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getSuppliers = async (req, res) => {
  try {
    const { search } = req.query;
    const filter = { isActive: true, ...buildSearchFilter(search, ['name', 'email', 'contactPerson']) };
    const suppliers = await Supplier.find(filter).sort('name');
    res.json({ data: suppliers });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.create(req.body);
    res.status(201).json({ data: supplier });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateSupplier = async (req, res) => {
  try {
    const supplier = await Supplier.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!supplier) return res.status(404).json({ message: 'Supplier not found' });
    res.json({ data: supplier });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteSupplier = async (req, res) => {
  try {
    await Supplier.findByIdAndUpdate(req.params.id, { isActive: false });
    res.json({ message: 'Supplier deleted' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getMovements = async (req, res) => {
  try {
    const { page = 1, limit = 20, item } = req.query;
    const filter = item ? { item } : {};
    const query = StockMovement.find(filter)
      .populate('item', 'name sku')
      .populate('performedBy', 'name email');
    const total = await StockMovement.countDocuments(filter);
    const movements = await paginate(query, { page, limit, sort: '-createdAt' });
    res.json({ data: movements, meta: paginationMeta(total, page, limit) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getInventoryStats = async (req, res) => {
  try {
    const totalItems = await InventoryItem.countDocuments({ isActive: true });
    const lowStockItems = await InventoryItem.countDocuments({
      isActive: true,
      $expr: { $lte: ['$quantity', '$lowStockThreshold'] },
    });
    const totalValue = await InventoryItem.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: null, value: { $sum: { $multiply: ['$quantity', '$unitPrice'] } } } },
    ]);

    const byCategory = await InventoryItem.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$category', total: { $sum: '$quantity' } } },
      { $lookup: { from: 'categories', localField: '_id', foreignField: '_id', as: 'cat' } },
      { $unwind: { path: '$cat', preserveNullAndEmptyArrays: true } },
      { $project: { name: { $ifNull: ['$cat.name', 'Uncategorized'] }, total: 1 } },
    ]);

    res.json({
      data: {
        totalItems,
        lowStockItems,
        totalValue: totalValue[0]?.value || 0,
        byCategory,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
