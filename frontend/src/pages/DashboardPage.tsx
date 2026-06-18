import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  Chart as ChartJS,
  ArcElement,
  CategoryScale,
  LinearScale,
  BarElement,
  LineElement,
  PointElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Doughnut, Bar, Line } from 'react-chartjs-2';
import {
  Users,
  CheckSquare,
  Clock,
  AlertTriangle,
  Package,
  TrendingUp,
  Activity,
  Sparkles,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useDashboardRefresh } from '../hooks/useNotifications';
import { StatCard, Card, Skeleton, SectionTitle } from '../components/ui/Card';
import { PageHeader } from '../components/ui/PageHeader';
import { formatCurrency } from '../utils/formatters';
import { chartColors, doughnutOptions, lineOptions, barOptions } from '../utils/chartTheme';
import type { DashboardData } from '../types';
import { formatDistanceToNow } from 'date-fns';

ChartJS.register(ArcElement, CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend, Filler);

const actionColors: Record<string, string> = {
  login: 'bg-blue-500',
  create: 'bg-emerald-500',
  update: 'bg-amber-500',
  delete: 'bg-rose-500',
  register: 'bg-violet-500',
};

export const DashboardPage = () => {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboard = useCallback(async () => {
    try {
      const { data: res } = await api.get('/dashboard');
      setData(res.data);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  useDashboardRefresh(fetchDashboard);

  if (loading) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-36" />
          ))}
        </div>
        <div className="grid gap-5 lg:grid-cols-3">
          <Skeleton className="h-80 lg:col-span-1" />
          <Skeleton className="h-80 lg:col-span-2" />
        </div>
      </div>
    );
  }

  if (!data) return null;

  const taskChartData = {
    labels: data.charts.taskTrend.map((t) => t._id.replace(/_/g, ' ')),
    datasets: [
      {
        data: data.charts.taskTrend.map((t) => t.count),
        backgroundColor: [chartColors.amber, chartColors.blue, chartColors.emerald, chartColors.red],
        borderWidth: 0,
        hoverOffset: 8,
      },
    ],
  };

  const weeklyData = {
    labels: data.charts.weeklyTasks.map((w) => w._id.slice(5)),
    datasets: [
      {
        label: 'Tasks Created',
        data: data.charts.weeklyTasks.map((w) => w.created),
        borderColor: chartColors.primary,
        backgroundColor: 'rgba(99, 102, 241, 0.12)',
        fill: true,
        tension: 0.4,
        pointBackgroundColor: chartColors.primary,
        pointBorderColor: '#fff',
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
      },
    ],
  };

  const inventoryBar = {
    labels: ['Total Items', 'Low Stock'],
    datasets: [
      {
        data: [data.inventory.totalItems, data.inventory.lowStockItems],
        backgroundColor: [chartColors.violet, chartColors.red],
        borderRadius: 10,
        borderSkipped: false,
      },
    ],
  };

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="space-y-8">
      <PageHeader
        badge="Overview"
        title={`${greeting}, ${user?.name?.split(' ')[0] || 'there'} 👋`}
        subtitle="Here's what's happening across your business today"
      />

      {/* Stats grid */}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {data.users.total > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0 }}>
            <StatCard title="Total Users" value={data.users.total} icon={<Users size={22} />} color="blue" />
          </motion.div>
        )}
        {[
          { title: 'Total Tasks', value: data.tasks.total, icon: <CheckSquare size={22} />, color: 'primary' as const },
          { title: 'Completed', value: data.tasks.completed, icon: <TrendingUp size={22} />, color: 'green' as const },
          { title: 'Pending', value: data.tasks.pending, icon: <Clock size={22} />, color: 'amber' as const },
          { title: 'Overdue', value: data.tasks.overdue, icon: <AlertTriangle size={22} />, color: 'red' as const },
          { title: 'Inventory Items', value: data.inventory.totalItems, icon: <Package size={22} />, color: 'blue' as const },
          { title: 'Low Stock', value: data.inventory.lowStockItems, icon: <AlertTriangle size={22} />, color: 'red' as const },
          { title: 'Inventory Value', value: formatCurrency(data.inventory.totalValue), icon: <Sparkles size={22} />, color: 'green' as const },
        ].map((stat, i) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: (i + 1) * 0.05 }}
          >
            <StatCard {...stat} />
          </motion.div>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid gap-5 lg:grid-cols-3">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Card className="h-full">
            <SectionTitle title="Task Status" subtitle="Distribution by status" />
            <div className="mx-auto h-52 w-52">
              <Doughnut data={taskChartData} options={doughnutOptions} />
            </div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="lg:col-span-2"
        >
          <Card className="h-full">
            <SectionTitle title="Weekly Activity" subtitle="Tasks created this week" />
            <div className="h-52">
              <Line data={weeklyData} options={lineOptions} />
            </div>
          </Card>
        </motion.div>
      </div>

      {/* Bottom row */}
      <div className="grid gap-5 lg:grid-cols-2">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <Card>
            <SectionTitle title="Inventory Overview" subtitle="Stock levels at a glance" />
            <div className="h-48">
              <Bar data={inventoryBar} options={barOptions} />
            </div>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
          <Card>
            <SectionTitle icon={<Activity size={18} />} title="Recent Activity" subtitle="Latest team actions" />
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {data.recentActivities.map((a, i) => (
                <motion.div
                  key={a._id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 + i * 0.04 }}
                  className="flex items-start gap-3 rounded-xl border border-slate-100/80 p-3 transition-colors hover:bg-violet-50/30 dark:border-white/4 dark:hover:bg-violet-500/5"
                >
                  <div className="relative shrink-0">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/15 to-indigo-500/15 text-xs font-bold text-violet-600 dark:text-violet-400">
                      {a.user?.name?.charAt(0) || 'S'}
                    </div>
                    <span
                      className={`absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-white dark:ring-slate-900 ${actionColors[a.action] || 'bg-slate-400'}`}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-slate-900 dark:text-white">
                      <span className="font-semibold">{a.user?.name || 'System'}</span>
                      <span className="text-slate-500"> {a.action} </span>
                      <span className="font-medium text-violet-600 dark:text-violet-400">{a.entity}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {formatDistanceToNow(new Date(a.createdAt), { addSuffix: true })}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </Card>
        </motion.div>
      </div>
    </div>
  );
};
