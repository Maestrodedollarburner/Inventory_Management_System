import { Link } from 'react-router-dom';
import { Bell, CheckCheck, CheckCircle2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useNotifications } from '../hooks/useNotifications';
import { Button } from '../components/ui/Button';
import { Card, EmptyState } from '../components/ui/Card';
import { PageHeader } from '../components/ui/PageHeader';
import { formatDistanceToNow } from 'date-fns';

export const NotificationsPage = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();

  return (
    <div className="space-y-8">
      <PageHeader
        badge="Inbox"
        title="Notifications"
        subtitle={`${unreadCount} unread message${unreadCount !== 1 ? 's' : ''}`}
        action={
          unreadCount > 0 ? (
            <Button variant="outline" onClick={markAllAsRead}><CheckCheck size={16} /> Mark all read</Button>
          ) : undefined
        }
      />

      <Card padding={false}>
        {notifications.length === 0 ? (
          <EmptyState icon={<Bell size={28} />} title="No notifications" description="You're all caught up!" />
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-white/6">
            {notifications.map((n, i) => (
              <motion.div
                key={n._id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className={`flex items-start justify-between gap-4 p-5 transition-colors ${!n.isRead ? 'bg-violet-50/40 dark:bg-violet-500/5' : 'hover:bg-slate-50/50 dark:hover:bg-white/2'}`}
              >
                <div className="flex gap-4">
                  <div className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${!n.isRead ? 'bg-violet-500/15 text-violet-600' : 'bg-slate-100 text-slate-400 dark:bg-slate-800'}`}>
                    <Bell size={18} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-slate-900 dark:text-white">{n.title}</p>
                      {!n.isRead && <span className="h-2 w-2 rounded-full bg-violet-500" />}
                    </div>
                    <p className="mt-1 text-sm text-slate-500">{n.message}</p>
                    <p className="mt-2 text-xs text-slate-400">{formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}</p>
                    {n.link && (
                      <Link to={n.link} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-violet-600 hover:text-violet-500">
                        View details →
                      </Link>
                    )}
                  </div>
                </div>
                {!n.isRead && (
                  <button
                    onClick={() => markAsRead(n._id)}
                    className="flex shrink-0 items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-violet-600 transition-colors hover:bg-violet-500/10"
                  >
                    <CheckCircle2 size={14} /> Mark read
                  </button>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
