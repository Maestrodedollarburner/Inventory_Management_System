import Notification from '../models/Notification.js';
import { getUnreadCount } from '../services/notificationService.js';

export const getNotifications = async (req, res) => {
  try {
    const { page = 1, limit = 20, unreadOnly } = req.query;
    const filter = { recipient: req.user._id };
    if (unreadOnly === 'true') filter.isRead = false;

    const skip = (Number(page) - 1) * Number(limit);
    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(filter).sort('-createdAt').skip(skip).limit(Number(limit)),
      Notification.countDocuments(filter),
      getUnreadCount(req.user._id),
    ]);

    res.json({
      data: notifications,
      meta: { total, page: Number(page), limit: Number(limit), unreadCount },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const markAsRead = async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id },
      { isRead: true },
      { new: true }
    );

    if (!notification) return res.status(404).json({ message: 'Notification not found' });

    const unreadCount = await getUnreadCount(req.user._id);
    res.json({ data: notification, unreadCount });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const markAllAsRead = async (req, res) => {
  try {
    await Notification.updateMany({ recipient: req.user._id, isRead: false }, { isRead: true });
    res.json({ message: 'All notifications marked as read', unreadCount: 0 });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteNotification = async (req, res) => {
  try {
    await Notification.findOneAndDelete({ _id: req.params.id, recipient: req.user._id });
    const unreadCount = await getUnreadCount(req.user._id);
    res.json({ message: 'Notification deleted', unreadCount });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
