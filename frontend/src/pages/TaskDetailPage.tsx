import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Send, Paperclip, MessageSquare, FileText } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Input, Select, Textarea } from '../components/ui/Input';
import { Badge, Card, SectionTitle, Skeleton } from '../components/ui/Card';
import { statusBadge, priorityBadge, formatStatus, formatDate } from '../utils/formatters';
import type { Task, TaskComment } from '../types';
import { formatDistanceToNow } from 'date-fns';

const DetailRow = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div className="flex items-center justify-between rounded-lg px-3 py-2.5 transition-colors hover:bg-slate-50/80 dark:hover:bg-white/3">
    <span className="text-sm text-slate-500">{label}</span>
    <span className="text-sm font-semibold text-slate-900 dark:text-white">{value}</span>
  </div>
);

export const TaskDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [task, setTask] = useState<Task | null>(null);
  const [comments, setComments] = useState<TaskComment[]>([]);
  const [comment, setComment] = useState('');
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Partial<Task>>({});

  const fetchTask = async () => {
    try {
      const { data } = await api.get(`/tasks/${id}`);
      setTask(data.data.task);
      setComments(data.data.comments);
      setForm(data.data.task);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Task not found'));
      navigate('/tasks');
    }
  };

  useEffect(() => { fetchTask(); }, [id]);

  const handleUpdate = async () => {
    try {
      const { data } = await api.put(`/tasks/${id}`, form);
      setTask(data.data);
      setEditing(false);
      toast.success('Task updated');
    } catch {
      toast.error('Update failed');
    }
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    try {
      const { data } = await api.post(`/tasks/${id}/comments`, { content: comment });
      setComments([data.data, ...comments]);
      setComment('');
    } catch {
      toast.error('Failed to add comment');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append('file', file);
    try {
      await api.post(`/tasks/${id}/attachments`, formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('File uploaded');
      fetchTask();
    } catch {
      toast.error('Upload failed');
    }
  };

  if (!task) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-12 w-96" />
        <div className="grid gap-5 lg:grid-cols-3">
          <Skeleton className="h-64 lg:col-span-2" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  const canEdit = user?.role !== 'staff' || task.assignedTo?._id === user?._id;

  return (
    <div className="space-y-8">
      <Link to="/tasks" className="inline-flex items-center gap-2 rounded-lg px-2 py-1 text-sm font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-violet-600 dark:hover:bg-white/5">
        <ArrowLeft size={16} /> Back to Tasks
      </Link>

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">{task.title}</h1>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge variant={statusBadge(task.status)}>{formatStatus(task.status)}</Badge>
              <Badge variant={priorityBadge(task.priority)}>{task.priority}</Badge>
              <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-400">{task.project}</span>
            </div>
          </div>
          {canEdit && (
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setEditing(!editing)}>{editing ? 'Cancel' : 'Edit'}</Button>
              {editing && <Button onClick={handleUpdate}>Save Changes</Button>}
            </div>
          )}
        </div>

        {/* Progress bar */}
        <div className="mt-6">
          <div className="mb-2 flex justify-between text-sm">
            <span className="font-medium text-slate-600 dark:text-slate-400">Progress</span>
            <span className="font-bold text-violet-600">{task.progress}%</span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${task.progress}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-500"
            />
          </div>
        </div>
      </motion.div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <Card>
            <SectionTitle icon={<FileText size={16} />} title="Description" />
            {editing ? (
              <Textarea value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={4} />
            ) : (
              <p className="leading-relaxed text-slate-600 dark:text-slate-300">{task.description || 'No description provided.'}</p>
            )}
          </Card>

          <Card>
            <SectionTitle icon={<MessageSquare size={16} />} title={`Comments (${comments.length})`} />
            <form onSubmit={handleComment} className="mb-5 flex gap-2">
              <input
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Write a comment..."
                className="input-field flex-1"
              />
              <Button type="submit"><Send size={16} /></Button>
            </form>
            <div className="space-y-3">
              {comments.map((c) => (
                <div key={c._id} className="rounded-xl border border-slate-200/60 p-4 dark:border-white/6">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-500/10 text-xs font-bold text-violet-600">
                      {c.author.name.charAt(0)}
                    </div>
                    <span className="text-sm font-semibold">{c.author.name}</span>
                    <span className="text-xs text-slate-400">{formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}</span>
                  </div>
                  <p className="mt-2 pl-9 text-sm text-slate-600 dark:text-slate-300">{c.content}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <div className="mb-4 flex items-center justify-between">
              <SectionTitle icon={<Paperclip size={16} />} title="Attachments" />
              <label className="cursor-pointer">
                <input type="file" className="hidden" onChange={handleFileUpload} />
                <span className="flex items-center gap-1.5 rounded-lg bg-violet-500/10 px-3 py-1.5 text-xs font-semibold text-violet-600 transition-colors hover:bg-violet-500/15">
                  <Paperclip size={14} /> Upload file
                </span>
              </label>
            </div>
            {task.attachments?.length ? (
              <div className="space-y-2">
                {task.attachments.map((a) => (
                  <a key={a._id} href={a.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 rounded-lg border border-slate-200/60 px-4 py-2.5 text-sm font-medium text-violet-600 transition-colors hover:bg-violet-50/50 dark:border-white/6 dark:hover:bg-violet-500/5">
                    <Paperclip size={14} /> {a.originalName}
                  </a>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">No attachments yet</p>
            )}
          </Card>
        </div>

        <Card className="h-fit">
          <SectionTitle title="Task Details" />
          <div className="space-y-1">
            {editing ? (
              <div className="space-y-4">
                <Select label="Status" options={[
                  { value: 'pending', label: 'Pending' }, { value: 'in_progress', label: 'In Progress' },
                  { value: 'completed', label: 'Completed' }, { value: 'overdue', label: 'Overdue' },
                ]} value={form.status || ''} onChange={(e) => setForm({ ...form, status: e.target.value as Task['status'] })} />
                <Input label="Progress (%)" type="number" min={0} max={100} value={form.progress ?? 0} onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })} />
                <Input label="Deadline" type="date" value={form.deadline?.split('T')[0] || ''} onChange={(e) => setForm({ ...form, deadline: e.target.value })} />
              </div>
            ) : (
              <>
                <DetailRow label="Assignee" value={task.assignedTo?.name || '-'} />
                <DetailRow label="Assigned By" value={task.assignedBy?.name || '-'} />
                <DetailRow label="Deadline" value={formatDate(task.deadline)} />
                <DetailRow label="Created" value={formatDate(task.createdAt)} />
              </>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
};
