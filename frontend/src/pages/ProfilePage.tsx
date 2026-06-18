import { useState } from 'react';
import { Shield, KeyRound } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, Badge, SectionTitle } from '../components/ui/Card';
import { PageHeader } from '../components/ui/PageHeader';
import { roleLabel } from '../utils/formatters';

export const ProfilePage = () => {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({ name: user?.name || '', department: user?.department || '' });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [loading, setLoading] = useState(false);

  const handleProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.put('/auth/profile', form);
      updateUser(data.data);
      toast.success('Profile updated');
    } catch {
      toast.error('Update failed');
    } finally {
      setLoading(false);
    }
  };

  const handlePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.put('/auth/change-password', passwords);
      toast.success('Password changed');
      setPasswords({ currentPassword: '', newPassword: '' });
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg || 'Failed');
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader badge="Account" title="Profile Settings" subtitle="Manage your personal information and security" />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <div className="mb-6 flex items-center gap-5 rounded-xl bg-gradient-to-r from-violet-500/10 to-indigo-500/10 p-5 ring-1 ring-violet-500/10">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 text-2xl font-bold text-white shadow-lg shadow-violet-500/25">
              {user?.name?.charAt(0)}
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">{user?.name}</h2>
              <p className="text-sm text-slate-500">{user?.email}</p>
              <Badge variant="info" >{roleLabel(user?.role || '')}</Badge>
            </div>
          </div>

          <SectionTitle icon={<Shield size={16} />} title="Personal Info" />
          <form onSubmit={handleProfile} className="space-y-4">
            <Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <Input label="Department" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
            <Button type="submit" loading={loading}>Save Changes</Button>
          </form>
        </Card>

        <Card>
          <SectionTitle icon={<KeyRound size={16} />} title="Security" subtitle="Update your password" />
          <form onSubmit={handlePassword} className="space-y-4">
            <Input label="Current Password" type="password" value={passwords.currentPassword} onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })} required />
            <Input label="New Password" type="password" value={passwords.newPassword} onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })} required />
            <Button type="submit" variant="outline">Change Password</Button>
          </form>
        </Card>
      </div>
    </div>
  );
};
