import Task from '../models/Task.js';
import User from '../models/User.js';

export const updateOverdueTasks = async () => {
  const now = new Date();
  const result = await Task.updateMany(
    {
      status: { $in: ['pending', 'in_progress'] },
      deadline: { $lt: now },
    },
    { $set: { status: 'overdue' } }
  );
  return result.modifiedCount;
};

export const getTaskStats = async (filter = {}) => {
  const [total, pending, inProgress, completed, overdue] = await Promise.all([
    Task.countDocuments(filter),
    Task.countDocuments({ ...filter, status: 'pending' }),
    Task.countDocuments({ ...filter, status: 'in_progress' }),
    Task.countDocuments({ ...filter, status: 'completed' }),
    Task.countDocuments({ ...filter, status: 'overdue' }),
  ]);

  return { total, pending, inProgress, completed, overdue };
};

export const getManagerTeamIds = async (managerId) => {
  const team = await User.find({ manager: managerId }).select('_id');
  return [String(managerId), ...team.map((t) => String(t._id))];
};

/** Check if user can view/edit a specific task */
export const canAccessTask = async (user, task) => {
  if (user.role === 'admin') return true;

  if (user.role === 'manager') {
    const teamIds = await getManagerTeamIds(user._id);
    const assigneeId = task.assignedTo?._id
      ? String(task.assignedTo._id)
      : String(task.assignedTo || '');
    return (
      String(task.assignedBy) === String(user._id) ||
      teamIds.includes(assigneeId)
    );
  }

  const assigneeId = task.assignedTo?._id
    ? String(task.assignedTo._id)
    : String(task.assignedTo || '');
  return assigneeId === String(user._id);
};

export const getTaskFilterForRole = async (user) => {
  if (user.role === 'admin') return {};
  if (user.role === 'manager') {
    const team = await User.find({ manager: user._id }).select('_id');
    const ids = [user._id, ...team.map((t) => t._id)];
    return {
      $or: [{ assignedTo: { $in: ids } }, { assignedBy: user._id }],
    };
  }
  return { assignedTo: user._id };
};
