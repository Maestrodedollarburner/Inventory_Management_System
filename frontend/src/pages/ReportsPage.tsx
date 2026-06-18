import { useState, useEffect } from 'react';
import { FileText, Download, BarChart3, Package, TrendingUp, Activity } from 'lucide-react';
import api, { downloadFile } from '../services/api';
import { Button } from '../components/ui/Button';
import { Card, SectionTitle } from '../components/ui/Card';
import { PageHeader } from '../components/ui/PageHeader';
import { formatCurrency } from '../utils/formatters';

const StatBox = ({ label, value, color }: { label: string; value: string | number; color?: string }) => (
  <div className="rounded-xl border border-slate-200/60 bg-slate-50/50 p-4 dark:border-white/6 dark:bg-white/3">
    <span className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</span>
    <p className={`mt-1 text-2xl font-bold tracking-tight ${color || 'text-slate-900 dark:text-white'}`}>{value}</p>
  </div>
);

export const ReportsPage = () => {
  const [taskReport, setTaskReport] = useState<{ stats: Record<string, number>; tasks: unknown[] } | null>(null);
  const [inventoryReport, setInventoryReport] = useState<{ summary: Record<string, number>; lowStock: unknown[] } | null>(null);
  const [productivity, setProductivity] = useState<{ completedByUser: { name: string; completed: number }[]; avgCompletionDays: number } | null>(null);

  useEffect(() => {
    api.get('/reports/tasks').then(({ data }) => setTaskReport(data.data));
    api.get('/reports/inventory').then(({ data }) => setInventoryReport(data.data)).catch(() => {});
    api.get('/reports/productivity').then(({ data }) => setProductivity(data.data));
  }, []);

  const exportReport = (type: string, format: 'pdf' | 'excel') => {
    downloadFile(`/api/reports/export/${format}/${type}`, `${type}-report.${format === 'pdf' ? 'pdf' : 'xlsx'}`);
  };

  return (
    <div className="space-y-8">
      <PageHeader
        badge="Analytics"
        title="Reports & Analytics"
        subtitle="Generate insights and export business reports"
      />

      <div className="grid gap-5 md:grid-cols-2">
        <Card hover>
          <SectionTitle icon={<BarChart3 size={18} />} title="Task Performance" subtitle="Completion metrics" />
          {taskReport && (
            <div className="mb-5 grid grid-cols-2 gap-3">
              <StatBox label="Total" value={taskReport.stats.total} />
              <StatBox label="Completed" value={taskReport.stats.completed} color="text-emerald-600" />
              <StatBox label="Pending" value={taskReport.stats.pending} color="text-amber-600" />
              <StatBox label="Overdue" value={taskReport.stats.overdue} color="text-rose-600" />
            </div>
          )}
          <div className="flex gap-2 border-t border-slate-200/60 pt-4 dark:border-white/6">
            <Button size="sm" variant="outline" onClick={() => exportReport('tasks', 'pdf')}><FileText size={14} /> PDF</Button>
            <Button size="sm" variant="outline" onClick={() => exportReport('tasks', 'excel')}><Download size={14} /> Excel</Button>
          </div>
        </Card>

        <Card hover>
          <SectionTitle icon={<Package size={18} />} title="Inventory Status" subtitle="Stock overview" />
          {inventoryReport && (
            <div className="mb-5 grid grid-cols-2 gap-3">
              <StatBox label="Total Items" value={inventoryReport.summary.totalItems} />
              <StatBox label="Low Stock" value={inventoryReport.summary.lowStockCount} color="text-rose-600" />
              <div className="col-span-2">
                <StatBox label="Total Value" value={formatCurrency(inventoryReport.summary.totalValue as number)} color="text-violet-600" />
              </div>
            </div>
          )}
          <div className="flex gap-2 border-t border-slate-200/60 pt-4 dark:border-white/6">
            <Button size="sm" variant="outline" onClick={() => exportReport('inventory', 'pdf')}><FileText size={14} /> PDF</Button>
            <Button size="sm" variant="outline" onClick={() => exportReport('inventory', 'excel')}><Download size={14} /> Excel</Button>
          </div>
        </Card>

        <Card hover>
          <SectionTitle icon={<TrendingUp size={18} />} title="Productivity Trends" subtitle="Team performance" />
          {productivity && (
            <>
              <div className="mb-4 rounded-xl bg-violet-500/5 px-4 py-3 ring-1 ring-violet-500/10">
                <span className="text-xs text-slate-500">Average completion time</span>
                <p className="text-lg font-bold text-violet-600 dark:text-violet-400">{productivity.avgCompletionDays} days</p>
              </div>
              <div className="mb-5 space-y-2">
                {productivity.completedByUser.map((u, i) => (
                  <div key={i} className="flex items-center justify-between rounded-xl border border-slate-200/60 px-4 py-2.5 dark:border-white/6">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-500/10 text-xs font-bold text-violet-600">
                        {u.name.charAt(0)}
                      </div>
                      <span className="text-sm font-medium">{u.name}</span>
                    </div>
                    <span className="font-bold text-violet-600 dark:text-violet-400">{u.completed} tasks</span>
                  </div>
                ))}
              </div>
            </>
          )}
          <div className="flex gap-2 border-t border-slate-200/60 pt-4 dark:border-white/6">
            <Button size="sm" variant="outline" onClick={() => exportReport('productivity', 'pdf')}><FileText size={14} /> PDF</Button>
            <Button size="sm" variant="outline" onClick={() => exportReport('productivity', 'excel')}><Download size={14} /> Excel</Button>
          </div>
        </Card>

        <Card hover>
          <SectionTitle icon={<Activity size={18} />} title="User Activity" subtitle="Audit trail exports" />
          <p className="mb-5 text-sm text-slate-500">Export detailed activity logs and audit trails for compliance and review.</p>
          <div className="flex gap-2 border-t border-slate-200/60 pt-4 dark:border-white/6">
            <Button size="sm" variant="outline" onClick={() => exportReport('activity', 'pdf')}><FileText size={14} /> PDF</Button>
            <Button size="sm" variant="outline" onClick={() => exportReport('activity', 'excel')}><Download size={14} /> Excel</Button>
          </div>
        </Card>
      </div>
    </div>
  );
};
