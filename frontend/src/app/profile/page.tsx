'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Briefcase,
  Calendar,
  Camera,
  CreditCard,
  KeyRound,
  MapPin,
  Settings,
  User as UserIcon,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { AuthUser, useApp } from '@/context/AppContext';
import { formatRM, type BookingRecord, type PaymentRecord } from '@/lib/types';
import { Badge } from '@/components/ui/Badge';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { EmptyState } from '@/components/ui/EmptyState';

type ProfileTab = 'bookings' | 'payments' | 'personal' | 'security';
type BookingFilter = 'upcoming' | 'pending' | 'all' | 'cancelled';

export default function ProfilePage() {
  const router = useRouter();
  const { user, loadingAuth, setUser, flash } = useApp();

  const [activeTab, setActiveTab] = useState<ProfileTab>('bookings');
  const [bookingFilter, setBookingFilter] = useState<BookingFilter>('upcoming');

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [interestsList, setInterestsList] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Personal profile form
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [homeState, setHomeState] = useState('');
  const [travelStyle, setTravelStyle] = useState('moderate');
  const [pace, setPace] = useState('normal');
  const [defaultBudget, setDefaultBudget] = useState(1200);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([]);
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Password form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [pwError, setPwError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    const [profRes, bookRes] = await Promise.all([
      apiFetch<{ user: AuthUser; interests: string[] }>('/api/profile'),
      apiFetch<{ bookings: BookingRecord[]; payments: PaymentRecord[] }>('/api/bookings'),
    ]);

    if (profRes.ok) {
      const u = profRes.data.user;
      setUser(u);
      setName(u.name || '');
      setPhone(u.phone || '');
      setHomeState(u.profile?.home_state || '');
      setTravelStyle(u.profile?.travel_style || 'moderate');
      setPace(u.profile?.pace || 'normal');
      setDefaultBudget(u.profile?.default_budget || 1200);
      setSelectedInterests(u.profile?.interests || []);
      setInterestsList(profRes.data.interests || []);
    }
    if (bookRes.ok) {
      setBookings(bookRes.data.bookings || []);
      setPayments(bookRes.data.payments || []);
    }
    setLoading(false);
  }, [setUser]);

  useEffect(() => {
    if (loadingAuth) return;
    if (!user) {
      router.replace('/login?next=/profile');
      return;
    }
    loadData();
  }, [user?.id, loadingAuth, router, loadData]);

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/profile/avatar', {
      method: 'POST',
      credentials: 'include',
      body: fd,
    });
    const data = await res.json().catch(() => ({}));
    setUploadingAvatar(false);
    if (!res.ok) {
      flash(data.error || 'Could not upload profile photo.', 'error');
      return;
    }
    if (user) {
      setUser({ ...user, avatar_url: data.avatar_url });
    }
    flash('Profile photo updated.', 'success');
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    const res = await apiFetch<{ user: AuthUser; message?: string }>('/api/profile', {
      method: 'POST',
      body: JSON.stringify({
        name,
        phone,
        home_state: homeState,
        travel_style: travelStyle,
        pace,
        default_budget: defaultBudget,
        interests: selectedInterests,
      }),
    });
    setSavingProfile(false);
    if (!res.ok) {
      flash(res.error || 'Could not save profile.', 'error');
      return;
    }
    setUser(res.data.user);
    flash('Profile details saved.', 'success');
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwError('');
    if (newPassword.length < 6) {
      setPwError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError('New passwords do not match.');
      return;
    }
    setSavingPassword(true);
    const res = await apiFetch<{ message?: string }>('/api/profile/password', {
      method: 'POST',
      body: JSON.stringify({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      }),
    });
    setSavingPassword(false);
    if (!res.ok) {
      setPwError(res.error || 'Could not update password.');
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    flash(res.data.message || 'Password updated.', 'success');
  }

  if (loadingAuth || !user) {
    return <div className="h-80 surface animate-pulse" />;
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const filteredBookings = bookings.filter((b) => {
    if (bookingFilter === 'upcoming') {
      return b.status === 'confirmed' && b.travel_date >= todayIso;
    }
    if (bookingFilter === 'pending') return b.status === 'pending_payment';
    if (bookingFilter === 'cancelled') return b.status === 'cancelled';
    return true;
  });

  const upcomingCount = bookings.filter(
    (b) => b.status === 'confirmed' && b.travel_date >= todayIso
  ).length;
  const pendingCount = bookings.filter((b) => b.status === 'pending_payment').length;
  const cancelledCount = bookings.filter((b) => b.status === 'cancelled').length;

  return (
    <div className="space-y-6 pb-14">
      {/* Top Profile Banner */}
      <div className="surface p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="relative">
            {user.avatar_url ? (
              <img
                src={user.avatar_url}
                alt={user.name}
                className="h-16 w-16 rounded-full object-cover border border-zinc-200 dark:border-zinc-700"
              />
            ) : (
              <div className="h-16 w-16 rounded-full bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 flex items-center justify-center text-xl font-bold border border-brand-200 dark:border-brand-800">
                {user.name.slice(0, 1).toUpperCase()}
              </div>
            )}
            <label
              title="Upload profile picture"
              className="absolute -bottom-1 -right-1 h-7 w-7 rounded-full bg-zinc-900 text-white hover:bg-brand-600 flex items-center justify-center cursor-pointer shadow-sm transition-colors"
            >
              <Camera className="h-3.5 w-3.5" />
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleAvatarChange}
                disabled={uploadingAvatar}
                className="hidden"
              />
            </label>
          </div>

          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-zinc-950 dark:text-zinc-50">
              {user.name}
            </h1>
            <p className="text-sm text-zinc-500">{user.email}</p>
            <p className="text-xs text-zinc-400 mt-0.5">Member since {user.created_at}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/packages" className="btn-accent btn-sm">
            Book New Package
          </Link>
          <Link href="/dashboard" className="btn-secondary btn-sm">
            AI Trip Planner
          </Link>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-zinc-200 dark:border-zinc-800">
        {[
          { id: 'bookings', label: `My Bookings (${bookings.length})`, icon: Briefcase },
          { id: 'payments', label: `Payment History (${payments.length})`, icon: CreditCard },
          { id: 'personal', label: 'Personal Information', icon: UserIcon },
          { id: 'security', label: 'Password & Security', icon: KeyRound },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as ProfileTab)}
              className={`inline-flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap ${
                active
                  ? 'border-brand-600 text-brand-700 dark:text-brand-400'
                  : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: BOOKINGS */}
      {activeTab === 'bookings' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'upcoming', label: `Upcoming Trips (${upcomingCount})` },
              { id: 'pending', label: `Pending Payment (${pendingCount})` },
              { id: 'all', label: `All History (${bookings.length})` },
              { id: 'cancelled', label: `Cancelled (${cancelledCount})` },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setBookingFilter(f.id as BookingFilter)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  bookingFilter === f.id
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950'
                    : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="h-48 surface animate-pulse" />
          ) : filteredBookings.length === 0 ? (
            <EmptyState
              icon={Briefcase}
              title="No bookings in this view"
              description="Explore our curated Malaysian travel packages and reserve your next getaway."
              action={
                <Link href="/packages" className="btn-accent btn-sm">
                  Explore Packages
                </Link>
              }
            />
          ) : (
            <div className="space-y-4">
              {filteredBookings.map((b) => (
                <div
                  key={b.id}
                  className="surface p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-4">
                    <img
                      src={b.package_image || '/img/bg.jpg'}
                      alt={b.package_title}
                      className="h-20 w-24 rounded-lg object-cover shrink-0"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="font-mono text-xs font-bold text-zinc-500">
                          {b.reference}
                        </span>
                        <Badge
                          variant={
                            b.status === 'confirmed' || b.status === 'completed'
                              ? 'success'
                              : b.status === 'cancelled'
                              ? 'danger'
                              : 'warning'
                          }
                          dot
                        >
                          {b.status.replace('_', ' ')}
                        </Badge>
                      </div>
                      <Link
                        href={`/bookings/${b.reference}`}
                        className="text-base font-bold text-zinc-950 dark:text-zinc-50 hover:text-brand-600"
                      >
                        {b.package_title}
                      </Link>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-500 mt-1.5">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" />
                          {b.package_destination}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {b.travel_date_display}
                        </span>
                        <span>
                          {b.travellers} traveller{b.travellers > 1 ? 's' : ''}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:flex-col md:items-end gap-2 pt-3 md:pt-0 border-t md:border-t-0 border-zinc-100 dark:border-zinc-800">
                    <p className="text-lg font-bold text-zinc-950 dark:text-zinc-50">
                      {formatRM(b.total_amount)}
                    </p>
                    <Link href={`/bookings/${b.reference}`} className="btn-secondary btn-sm">
                      View Receipt & Details
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: PAYMENT HISTORY */}
      {activeTab === 'payments' && (
        <div className="surface overflow-hidden">
          {payments.length === 0 ? (
            <div className="p-10 text-center text-sm text-zinc-500">
              No payment transactions recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr>
                    <th className="th">Transaction Ref</th>
                    <th className="th">Booking</th>
                    <th className="th">Method</th>
                    <th className="th">Mode</th>
                    <th className="th">Amount</th>
                    <th className="th">Status</th>
                    <th className="th">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td className="td font-mono text-xs">{p.transaction_ref}</td>
                      <td className="td">
                        <Link
                          href={`/bookings/${p.booking_reference}`}
                          className="font-semibold text-brand-600 dark:text-brand-400 hover:underline"
                        >
                          {p.booking_reference}
                        </Link>
                        <p className="text-xs text-zinc-500 truncate max-w-[200px]">
                          {p.package_title}
                        </p>
                      </td>
                      <td className="td uppercase text-xs">{p.payment_method}</td>
                      <td className="td">
                        <Badge variant={p.payment_mode === 'live' ? 'success' : 'warning'}>
                          {p.payment_mode}
                        </Badge>
                      </td>
                      <td className="td font-semibold">{formatRM(p.amount)}</td>
                      <td className="td">
                        <Badge
                          variant={
                            p.status === 'succeeded'
                              ? 'success'
                              : p.status === 'failed'
                              ? 'danger'
                              : 'warning'
                          }
                        >
                          {p.status}
                        </Badge>
                      </td>
                      <td className="td text-xs text-zinc-500">{p.paid_at || p.created_at}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: PERSONAL INFORMATION & TRAVEL SETTINGS */}
      {activeTab === 'personal' && (
        <form onSubmit={handleSaveProfile} className="surface p-6 max-w-2xl space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800">
            <Settings className="h-4 w-4 text-brand-600" />
            <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
              Personal Information & Account Settings
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label">Full Name</label>
              <input
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label">Email Address</label>
              <input className="input" value={user.email} disabled />
            </div>
            <div>
              <label className="label">Phone Number</label>
              <input
                className="input"
                type="tel"
                placeholder="+60 12-345 6789"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Home State</label>
              <input
                className="input"
                placeholder="e.g. Selangor, Melaka, Penang"
                value={homeState}
                onChange={(e) => setHomeState(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <div>
              <label className="label">Preferred Travel Style</label>
              <select
                className="input"
                value={travelStyle}
                onChange={(e) => setTravelStyle(e.target.value)}
              >
                <option value="budget">Budget</option>
                <option value="moderate">Moderate</option>
                <option value="luxury">Luxury</option>
              </select>
            </div>
            <div>
              <label className="label">Itinerary Pace</label>
              <select className="input" value={pace} onChange={(e) => setPace(e.target.value)}>
                <option value="relaxed">Relaxed</option>
                <option value="normal">Balanced</option>
                <option value="packed">Packed</option>
              </select>
            </div>
            <div>
              <label className="label">Default Budget (RM)</label>
              <input
                type="number"
                className="input"
                value={defaultBudget}
                onChange={(e) => setDefaultBudget(Number(e.target.value))}
              />
            </div>
          </div>

          {interestsList.length > 0 && (
            <div>
              <label className="label">Travel Interests</label>
              <div className="flex flex-wrap gap-2">
                {interestsList.map((int) => {
                  const active = selectedInterests.includes(int);
                  return (
                    <button
                      key={int}
                      type="button"
                      onClick={() =>
                        setSelectedInterests((prev) =>
                          prev.includes(int) ? prev.filter((i) => i !== int) : [...prev, int]
                        )
                      }
                      className={`px-3 py-1.5 rounded-full text-xs font-medium capitalize transition-colors ${
                        active
                          ? 'bg-brand-600 text-white'
                          : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300'
                      }`}
                    >
                      {int}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <button type="submit" disabled={savingProfile} className="btn-accent">
            {savingProfile ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      )}

      {/* TAB 4: PASSWORD & SECURITY */}
      {activeTab === 'security' && (
        <form onSubmit={handleChangePassword} className="surface p-6 max-w-lg space-y-4">
          <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
            Change Password
          </h2>
          {pwError && <AlertBanner variant="error" message={pwError} onDismiss={() => setPwError('')} />}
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
          <button type="submit" disabled={savingPassword} className="btn-accent">
            {savingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      )}
    </div>
  );
}
