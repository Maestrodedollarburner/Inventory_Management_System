import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, Filter } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useDashboardRefresh } from '../hooks/useNotifications';
import { Button } from '../components/ui/Button';
import { Input, Select, Textarea } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Badge, Card, EmptyState, Skeleton } from '../components/ui/Card';
import { PageHeader } from '../components/ui/PageHeader';
import { FilterBar } from '../components/ui/FilterBar';
import { statusBadge, priorityBadge, formatStatus, formatDate } from '../utils/formatters';
import type { Task, User } from '../types';

export const TasksPage = () => {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [team, setTeam] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [filters, setFilters] = useState({ search: '', status: '', priority: '', sort: '-createdAt' });
  const [form, setForm] = useState({
    title: '',
    description: '',
    priority: 'medium',
    status: 'pending',
    deadline: '',
    assignedTo: '',
    project: 'General',
  });

  const fetchTasks = useCallback(async () => {
    try {
      const { data } = await api.get('/tasks', { params: filters });
      setTasks(data.data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load tasks'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchTasks();
    api.get('/users/team').then(({ data }) => setTeam(data.data)).catch(() => {});
  }, [fetchTasks]);

  useDashboardRefresh(fetchTasks);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/tasks', form);
      toast.success('Task created');
      setShowModal(false);
      setForm({ title: '', description: '', priority: 'medium', status: 'pending', deadline: '', assignedTo: '', project: 'General' });
      fetchTasks();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || 'Failed to create task');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${id}`);
      toast.success('Task deleted');
      fetchTasks();
    } catch {
      toast.error('Failed to delete');
    }
  };

  const canCreate = user?.role !== 'staff';

  return (
    <div className="space-y-8">
      <PageHeader
        badge="Tasks"
        title="Task Management"
        subtitle="Create, assign, and track team tasks"
        action={
          canCreate ? (
            <Button onClick={() => setShowModal(true)}>
              <Plus size={18} /> New Task
            </Button>
          ) : undefined
        }
      />

      <Card>
        <FilterBar
          search={filters.search}
          onSearchChange={(v) => setFilters({ ...filters, search: v })}
          searchPlaceholder="Search tasks..."
        >
          <Select
            options={[
              { value: '', label: 'All Status' },
              { value: 'pending', label: 'Pending' },
              { value: 'in_progress', label: 'In Progress' },
              { value: 'completed', label: 'Completed' },
              { value: 'overdue', label: 'Overdue' },
            ]}
            value={filters.status}
            onChange={(e) => setFilters({ ...filters, status: e.target.value })}
          />
          <Select
            options={[
              { value: '', label: 'All Priority' },
              { value: 'low', label: 'Low' },
              { value: 'medium', label: 'Medium' },
              { value: 'high', label: 'High' },
              { value: 'urgent', label: 'Urgent' },
            ]}
            value={filters.priority}
            onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
          />
        </FilterBar>

        <div className="mt-6">
        {loading ? (
          <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
        ) : tasks.length === 0 ? (
          <EmptyState icon={<Filter size={28} />} title="No tasks found" description="Create a new task to get started" />
        ) : (
          <div className="overflow-x-auto">
            <table className="data-table w-full text-sm">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Assignee</th>
                  <th>Deadline</th>
                  <th>Progress</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task, i) => (
                  <motion.tr
                    key={task._id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: i * 0.03 }}
                  >
                    <td>
                      <Link to={`/tasks/${task._id}`} className="font-semibold text-violet-600 hover:text-violet-500 dark:text-violet-400">
                        {task.title}
                      </Link>
                      <p className="text-xs text-slate-500">{task.project}</p>
                    </td>
                    <td><Badge variant={statusBadge(task.status)}>{formatStatus(task.status)}</Badge></td>
                    <td><Badge variant={priorityBadge(task.priority)}>{task.priority}</Badge></td>
                    <td>
                      {task.assignedTo ? (
                        <div className="flex items-center gap-2">
                          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-500/10 text-xs font-bold text-violet-600">
                            {task.assignedTo.name.charAt(0)}
                          </div>
                          <span className="text-slate-700 dark:text-slate-300">{task.assignedTo.name}</span>
                        </div>
                      ) : '-'}
                    </td>
                    <td className="text-slate-600 dark:text-slate-400">{formatDate(task.deadline)}</td>
                    <td>
                      <div className="flex items-center gap-2.5">
                        <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                          <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 transition-all" style={{ width: `${task.progress}%` }} />
                        </div>
                        <span className="text-xs font-medium text-slate-500">{task.progress}%</span>
                      </div>
                    </td>
                    <td>
                      <div className="flex gap-3">
                        <Link to={`/tasks/${task._id}`} className="text-xs font-semibold text-violet-600 hover:text-violet-500">View</Link>
                        {canCreate && (
                          <button onClick={() => handleDelete(task._id)} className="text-xs font-semibold text-rose-500 hover:text-rose-400">Delete</button>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        </div>
      </Card>

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Create Task" size="lg">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <Textarea label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Priority" options={[
              { value: 'low', label: 'Low' }, { value: 'medium', label: 'Medium' },
              { value: 'high', label: 'High' }, { value: 'urgent', label: 'Urgent' },
            ]} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} />
            <Input label="Deadline" type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
            <Select label="Assign To" options={[
              { value: '', label: 'Unassigned' },
              ...team.map((u) => ({ value: u._id, label: u.name })),
            ]} value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })} />
            <Input label="Project" value={form.project} onChange={(e) => setForm({ ...form, project: e.target.value })} />
          </div>
          <div className="flex justify-end gap-3">
            <Button variant="secondary" type="button" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button type="submit">Create Task</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
