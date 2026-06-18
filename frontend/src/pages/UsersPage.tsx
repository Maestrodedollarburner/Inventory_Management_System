import { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import { Badge, Card } from '../components/ui/Card';
import { PageHeader } from '../components/ui/PageHeader';
import { roleLabel, formatDate } from '../utils/formatters';
import type { User } from '../types';

const roleBadge = (role: string) => {
  if (role === 'admin') return 'danger' as const;
  if (role === 'manager') return 'info' as const;
  return 'default' as const;
};

export const UsersPage = () => {
  const { user: currentUser } = useAuth();
  const isAdmin = currentUser?.role === 'admin';
  const [users, setUsers] = useState<User[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'staff', department: '' });

  const fetchUsers = () => {
    api.get('/users').then(({ data }) => setUsers(data.data)).catch((err) => toast.error(getErrorMessage(err, 'Failed to load users')));
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/users', form);
      toast.success('User created');
      setShowModal(false);
      fetchUsers();
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || 'Failed');
    }
  };

  const toggleActive = async (user: User) => {
    try {
      await api.put(`/users/${user._id}`, { isActive: !user.isActive });
      toast.success('User updated');
      fetchUsers();
    } catch {
      toast.error('Update failed');
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        badge="Team"
        title="User Management"
        subtitle="Manage team members, roles, and permissions"
        action={
          isAdmin ? (
            <Button onClick={() => setShowModal(true)}><Plus size={18} /> Add User</Button>
          ) : undefined
        }
      />

      <Card>
        <div className="overflow-x-auto">
          <table className="data-table w-full text-sm">
            <thead>
              <tr>
                <th>Member</th>
                <th>Email</th>
                <th>Role</th>
                <th>Department</th>
                <th>Status</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 text-sm font-bold text-white">
                        {u.name.charAt(0)}
                      </div>
                      <span className="font-semibold text-slate-900 dark:text-white">{u.name}</span>
                    </div>
                  </td>
                  <td className="text-slate-600 dark:text-slate-400">{u.email}</td>
                  <td><Badge variant={roleBadge(u.role)}>{roleLabel(u.role)}</Badge></td>
                  <td className="text-slate-600 dark:text-slate-400">{u.department || '-'}</td>
                  <td><Badge variant={u.isActive ? 'success' : 'danger'}>{u.isActive ? 'Active' : 'Inactive'}</Badge></td>
                  <td className="text-slate-500">{formatDate(u.createdAt)}</td>
                  <td>
                    <button onClick={() => toggleActive(u)} className="text-xs font-semibold text-violet-600 hover:text-violet-500">
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Add User">
        <form onSubmit={handleCreate} className="space-y-4">
          <Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <Input label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <Input label="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          <Select label="Role" options={[
            { value: 'staff', label: 'Staff' }, { value: 'manager', label: 'Manager' }, { value: 'admin', label: 'Admin' },
          ]} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} />
          <Input label="Department" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
          <Button type="submit" className="w-full">Create User</Button>
        </form>
      </Modal>
    </div>
  );
};
