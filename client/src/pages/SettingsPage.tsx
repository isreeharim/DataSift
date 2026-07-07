import { useState, type FormEvent } from 'react';
import { Monitor, Moon, Sun, User as UserIcon, Lock, SlidersHorizontal, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';
import type { User } from '@/types';
import { api, getErrorMessage } from '@/lib/api';
import { PageContainer, PageHeader } from '@/components/layout/PageHeader';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { cn } from '@/lib/utils';

export default function SettingsPage() {
  const { user, updateUser, logout } = useAuth();
  const { theme, setTheme } = useTheme();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [timeout, setTimeoutMs] = useState(user?.settings.apiTimeoutMs || 15000);
  const [language, setLanguage] = useState(user?.settings.language || 'en');
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function saveProfile(e: FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.patch<{ user: User }>('/auth/profile', {
        name,
        email,
        settings: { theme, language, apiTimeoutMs: Number(timeout) },
      });
      updateUser(data.user);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  }

  async function savePassword(e: FormEvent) {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters');
      return;
    }
    setSavingPassword(true);
    try {
      await api.patch('/auth/password', { currentPassword, newPassword });
      toast.success('Password changed');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingPassword(false);
    }
  }

  async function deleteAccount() {
    setDeleting(true);
    try {
      await api.delete('/auth/account');
      toast.success('Account deleted');
      logout();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setDeleting(false);
    }
  }

  const themes = [
    { value: 'light', label: 'Light', icon: Sun },
    { value: 'dark', label: 'Dark', icon: Moon },
    { value: 'system', label: 'System', icon: Monitor },
  ] as const;

  return (
    <PageContainer>
      <PageHeader title="Settings" subtitle="Manage your account and preferences." />

      {/* Appearance */}
      <Card>
        <CardHeader title="Appearance" subtitle="Choose how DataSift looks." />
        <CardBody>
          <div className="grid grid-cols-3 gap-3">
            {themes.map((t) => (
              <button
                key={t.value}
                onClick={() => setTheme(t.value)}
                className={cn(
                  'flex flex-col items-center gap-2 rounded-xl border p-4 transition',
                  theme === t.value
                    ? 'border-brand bg-brand/10 text-brand'
                    : 'border-border text-muted hover:bg-surface-2'
                )}
              >
                <t.icon className="h-5 w-5" />
                <span className="text-xs font-medium">{t.label}</span>
              </button>
            ))}
          </div>
        </CardBody>
      </Card>

      {/* Profile */}
      <Card>
        <CardHeader
          title={
            <span className="flex items-center gap-2">
              <UserIcon className="h-4 w-4" /> Profile
            </span>
          }
        />
        <CardBody>
          <form onSubmit={saveProfile} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} />
              <Input label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="flex justify-end">
              <Button type="submit" loading={savingProfile}>
                Save changes
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      {/* Preferences */}
      <Card>
        <CardHeader
          title={
            <span className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4" /> Preferences
            </span>
          }
          subtitle="Applied to outgoing API requests."
        />
        <CardBody>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="API timeout (ms)"
              type="number"
              min={1000}
              max={120000}
              value={timeout}
              onChange={(e) => setTimeoutMs(Number(e.target.value))}
            />
            <Select
              label="Language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              options={[
                { label: 'English', value: 'en' },
                { label: 'Español', value: 'es' },
                { label: 'Français', value: 'fr' },
                { label: 'Deutsch', value: 'de' },
              ]}
            />
          </div>
          <p className="mt-2 text-[11px] text-muted">
            Save via the Profile section above to persist these preferences.
          </p>
        </CardBody>
      </Card>

      {/* Password */}
      <Card>
        <CardHeader
          title={
            <span className="flex items-center gap-2">
              <Lock className="h-4 w-4" /> Change password
            </span>
          }
        />
        <CardBody>
          <form onSubmit={savePassword} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Current password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
              />
              <Input
                label="New password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
              />
            </div>
            <div className="flex justify-end">
              <Button type="submit" variant="secondary" loading={savingPassword}>
                Update password
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      {/* Danger zone */}
      <Card className="border-danger/40">
        <CardHeader
          title={
            <span className="flex items-center gap-2 text-danger">
              <AlertTriangle className="h-4 w-4" /> Danger zone
            </span>
          }
          subtitle="Permanently delete your account and all data."
        />
        <CardBody>
          <Button variant="danger" onClick={() => setDeleteOpen(true)}>
            Delete account
          </Button>
        </CardBody>
      </Card>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete account?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={deleteAccount} loading={deleting}>
              Yes, delete everything
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          This will permanently remove your account, templates, history, and exports. This action
          cannot be undone.
        </p>
      </Modal>
    </PageContainer>
  );
}
