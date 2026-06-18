import User from '../models/User.js';
import { hashPassword, paginate, paginationMeta, buildSearchFilter } from '../utils/helpers.js';
import { logActivity } from '../middleware/activityLogger.js';
import { createNotification, emitDashboardUpdate } from '../services/notificationService.js';

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  avatar: user.avatar,
  department: user.department,
  isActive: user.isActive,
  isEmailVerified: user.isEmailVerified,
  manager: user.manager,
  lastLogin: user.lastLogin,
  createdAt: user.createdAt,
});

export const getUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10, search, role, sort = '-createdAt' } = req.query;
    const filter = { ...buildSearchFilter(search, ['name', 'email', 'department']) };
    if (role) filter.role = role;

    // Managers only see their team members (+ themselves)
    if (req.user.role === 'manager') {
      const team = await User.find({ manager: req.user._id }).select('_id');
      filter._id = { $in: [req.user._id, ...team.map((t) => t._id)] };
    }

    const query = User.find(filter).populate('manager', 'name email');
    const total = await User.countDocuments(filter);
    const users = await paginate(query, { page, limit, sort });

    res.json({ data: users.map(sanitizeUser), meta: paginationMeta(total, page, limit) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).populate('manager', 'name email');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json({ data: sanitizeUser(user) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createUser = async (req, res) => {
  try {
    const { name, email, password, role, department, manager } = req.body;

    const exists = await User.findOne({ email });
    if (exists) return res.status(400).json({ message: 'Email already exists' });

    const user = await User.create({
      name,
      email,
      password: await hashPassword(password),
      role: role || 'staff',
      department,
      manager,
      isEmailVerified: true,
    });

    await logActivity({ user: req.user, action: 'create', entity: 'User', entityId: user._id, req });
    emitDashboardUpdate();

    res.status(201).json({ data: sanitizeUser(user) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateUser = async (req, res) => {
  try {
    const { name, email, role, department, manager, isActive } = req.body;

    if (req.user.role === 'manager') {
      const team = await User.find({ manager: req.user._id }).select('_id');
      const allowedIds = [String(req.user._id), ...team.map((t) => String(t._id))];
      if (!allowedIds.includes(String(req.params.id))) {
        return res.status(403).json({ message: 'Cannot modify users outside your team' });
      }
      if (role === 'admin') {
        return res.status(403).json({ message: 'Managers cannot assign admin role' });
      }
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { name, email, role, department, manager, isActive },
      { new: true, runValidators: true }
    );

    if (!user) return res.status(404).json({ message: 'User not found' });

    await logActivity({ user: req.user, action: 'update', entity: 'User', entityId: user._id, req });
    emitDashboardUpdate();

    res.json({ data: sanitizeUser(user) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteUser = async (req, res) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ message: 'Cannot delete your own account' });
    }

    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found' });

    await logActivity({ user: req.user, action: 'delete', entity: 'User', entityId: user._id, req });
    emitDashboardUpdate();

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getTeamMembers = async (req, res) => {
  try {
    const filter =
      req.user.role === 'admin'
        ? {}
        : req.user.role === 'manager'
          ? { manager: req.user._id }
          : { _id: req.user._id };

    const users = await User.find(filter).select('name email role department avatar');
    res.json({ data: users });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
