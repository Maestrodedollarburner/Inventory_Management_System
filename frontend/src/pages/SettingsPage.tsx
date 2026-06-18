import { useState, useEffect } from 'react';
import { Settings as SettingsIcon } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, SectionTitle } from '../components/ui/Card';
import { PageHeader } from '../components/ui/PageHeader';
import type { AppSettings } from '../types';

export const SettingsPage = () => {
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/settings').then(({ data }) => setSettings(data.data));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setLoading(true);
    try {
      await api.put('/settings', settings);
      toast.success('Settings saved');
    } catch {
      toast.error('Failed to save');
    } finally {
      setLoading(false);
    }
  };

  if (!settings) return <div className="py-20 text-center text-slate-500">Loading settings...</div>;

  return (
    <div className="space-y-8">
      <PageHeader badge="Configuration" title="System Settings" subtitle="Configure application preferences and alerts" />

      <Card className="max-w-2xl">
        <SectionTitle icon={<SettingsIcon size={18} />} title="General Settings" />
        <form onSubmit={handleSave} className="space-y-5">
          <Input label="Company Name" value={settings.companyName} onChange={(e) => setSettings({ ...settings, companyName: e.target.value })} />
          <Input label="Company Email" type="email" value={settings.companyEmail} onChange={(e) => setSettings({ ...settings, companyEmail: e.target.value })} />
          <Input label="Timezone" value={settings.timezone} onChange={(e) => setSettings({ ...settings, timezone: e.target.value })} />
          <Input label="Default Low Stock Threshold" type="number" value={settings.defaultLowStockThreshold} onChange={(e) => setSettings({ ...settings, defaultLowStockThreshold: Number(e.target.value) })} />

          <div className="space-y-3 rounded-xl border border-slate-200/60 p-4 dark:border-white/6">
            <label className="flex cursor-pointer items-center gap-3">
              <input type="checkbox" checked={settings.lowStockAlertEnabled} onChange={(e) => setSettings({ ...settings, lowStockAlertEnabled: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-violet-600 focus:ring-violet-500" />
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">Low stock alerts</p>
                <p className="text-xs text-slate-500">Notify when inventory falls below threshold</p>
              </div>
            </label>
            <label className="flex cursor-pointer items-center gap-3">
              <input type="checkbox" checked={settings.emailNotificationsEnabled} onChange={(e) => setSettings({ ...settings, emailNotificationsEnabled: e.target.checked })} className="h-4 w-4 rounded border-slate-300 text-violet-600 focus:ring-violet-500" />
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">Email notifications</p>
                <p className="text-xs text-slate-500">Send email alerts for important events</p>
              </div>
            </label>
          </div>

          <Button type="submit" loading={loading}>Save Settings</Button>
        </form>
      </Card>
    </div>
  );
};
