import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { getSocket } from '../services/socket';
import type { Notification } from '../types';

export const useNotifications = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications', { params: { limit: 20 } });
      setNotifications(data.data);
      setUnreadCount(data.meta.unreadCount);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    const socket = getSocket();
    if (!socket) return;

    const onNotification = (n: Notification) => {
      setNotifications((prev) => [n, ...prev].slice(0, 20));
    };
    const onCount = (count: number) => setUnreadCount(count);

    socket.on('notification', onNotification);
    socket.on('notification_count', onCount);

    return () => {
      socket.off('notification', onNotification);
      socket.off('notification_count', onCount);
    };
  }, [fetchNotifications]);

  const markAsRead = async (id: string) => {
    const { data } = await api.put(`/notifications/${id}/read`);
    setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    setUnreadCount(data.unreadCount);
  };

  const markAllAsRead = async () => {
    await api.put('/notifications/read-all');
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
  };

  return { notifications, unreadCount, loading, markAsRead, markAllAsRead, refetch: fetchNotifications };
};

export const useDashboardRefresh = (callback: () => void) => {
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    socket.on('dashboard_update', callback);
    return () => {
      socket.off('dashboard_update', callback);
    };
  }, [callback]);
};
