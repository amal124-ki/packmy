'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Camera, KeyRound, ShieldCheck } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { AuthUser, useApp } from '@/context/AppContext';
import { PageHeader } from '@/components/ui/PageHeader';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Badge } from '@/components/ui/Badge';

export default function AdminProfilePage() {
  const router = useRouter();
  const { user, loadingAuth, setUser, flash } = useApp();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwError, setPwError] = useState('');
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    if (loadingAuth) return;
    if (!user) {
      router.replace('/login?next=/admin/profile');
      return;
    }
    if (!user.is_admin) {
      router.replace('/profile');
      return;
    }
    setName(user.name || '');
    setPhone(user.phone || '');
  }, [user, loadingAuth, router]);

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/profile/avatar', {
      method: 'POST',
      credentials: 'include',
      body: fd,
    });
    const data = await res.json().catch(() => ({}));
    setUploading(false);
    if (!res.ok) {
      flash(data.error || 'Could not upload avatar.', 'error');
      return;
    }
    if (user) setUser({ ...user, avatar_url: data.avatar_url });
    flash('Admin profile picture updated.', 'success');
  }

  async function handleSaveInfo(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await apiFetch<{ user: AuthUser }>('/api/profile', {
      method: 'POST',
      body: JSON.stringify({ name, phone }),
    });
    setSaving(false);
    if (!res.ok) {
      flash(res.error || 'Could not update profile.', 'error');
      return;
    }
    setUser(res.data.user);
    flash('Administrator profile updated.', 'success');
  }

  async function handleSavePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwError('');
    if (newPassword.length < 6) {
      setPwError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('Passwords do not match.');
      return;
    }
    setSavingPw(true);
    const res = await apiFetch('/api/profile/password', {
      method: 'POST',
      body: JSON.stringify({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      }),
    });
    setSavingPw(false);
    if (!res.ok) {
      setPwError(res.error || 'Could not update password.');
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    flash('Administrator password updated.', 'success');
  }

  if (loadingAuth || !user) return <div className="h-64 surface animate-pulse" />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Profile & Security"
        description="Manage administrator identity, profile picture, password, and account security settings."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleSaveInfo} className="lg:col-span-7 surface p-6 space-y-5">
          <div className="flex items-center gap-4 pb-4 border-b border-zinc-100 dark:border-zinc-800">
            <div className="relative">
              {user.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user.name}
                  className="h-16 w-16 rounded-full object-cover border border-zinc-200 dark:border-zinc-700"
                />
              ) : (
                <div className="h-16 w-16 rounded-full bg-brand-600/15 text-brand-700 dark:text-brand-400 flex items-center justify-center text-xl font-bold">
                  {user.name.slice(0, 1).toUpperCase()}
                </div>
              )}
              <label className="absolute -bottom-1 -right-1 h-7 w-7 rounded-full bg-zinc-900 text-white hover:bg-brand-600 flex items-center justify-center cursor-pointer">
                <Camera className="h-3.5 w-3.5" />
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleAvatarUpload}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">{user.name}</h2>
                <Badge variant="brand">Administrator</Badge>
              </div>
              <p className="text-xs text-zinc-500 mt-0.5">{user.email}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Admin Name</label>
              <input
                className="input"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Email Address</label>
              <input className="input" value={user.email} disabled />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Contact Phone</label>
              <input
                className="input"
                type="tel"
                placeholder="+60 12-345 6789"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>

          <button type="submit" disabled={saving} className="btn-accent">
            {saving ? 'Saving...' : 'Save Admin Profile'}
          </button>
        </form>

        <div className="lg:col-span-5 space-y-6">
          <form onSubmit={handleSavePassword} className="surface p-6 space-y-4">
            <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-brand-600" />
              Password Management
            </h2>
            {pwError && (
              <AlertBanner variant="error" message={pwError} onDismiss={() => setPwError('')} />
            )}
            <div>
              <label className="label">Current Password</label>
              <input
                type="password"
                className="input"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>
            <div>
              <label className="label">New Password</label>
              <input
                type="password"
                className="input"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Confirm New Password</label>
              <input
                type="password"
                className="input"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
            <button type="submit" disabled={savingPw} className="btn-primary w-full">
              {savingPw ? 'Updating...' : 'Update Password'}
            </button>
          </form>

          <div className="surface p-5 space-y-2 text-xs text-zinc-600 dark:text-zinc-400">
            <p className="font-semibold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              Security & Access Controls
            </p>
            <p>
              All admin routes are protected by server-side role verification. Passwords are
              cryptographically hashed and never exposed in API responses.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
