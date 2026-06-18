import Notification from '../models/Notification.js';

let ioInstance = null;

export const setIO = (io) => {
  ioInstance = io;
};

export const getIO = () => ioInstance;

export const createNotification = async ({
  recipient,
  type,
  title,
  message,
  link = '',
  metadata = {},
}) => {
  const notification = await Notification.create({
    recipient,
    type,
    title,
    message,
    link,
    metadata,
  });

  const populated = await notification.populate('recipient', 'name email');

  if (ioInstance) {
    ioInstance.to(String(recipient)).emit('notification', populated);
    ioInstance.to(String(recipient)).emit('notification_count', await getUnreadCount(recipient));
  }

  return populated;
};

export const createBulkNotifications = async (notifications) => {
  const created = await Notification.insertMany(notifications);

  if (ioInstance) {
    for (const n of created) {
      ioInstance.to(String(n.recipient)).emit('notification', n);
      ioInstance.to(String(n.recipient)).emit('notification_count', await getUnreadCount(n.recipient));
    }
  }

  return created;
};

export const getUnreadCount = async (userId) =>
  Notification.countDocuments({ recipient: userId, isRead: false });

export const emitDashboardUpdate = () => {
  if (ioInstance) {
    ioInstance.emit('dashboard_update');
  }
};
