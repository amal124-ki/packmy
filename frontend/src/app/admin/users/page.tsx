'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, Search, UserCheck, UserX, X } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import { formatRM, type BookingRecord, type PaymentRecord } from '@/lib/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

interface AdminUserRow {
  id: number;
  name: string;
  email: string;
  phone: string;
  avatar_url: string;
  role: string;
  is_admin: boolean;
  is_active_account: boolean;
  created_at: string;
  trip_count: number;
  booking_count: number;
}

interface AdminUserDetail {
  user: {
    id: number;
    name: string;
    email: string;
    phone: string;
    avatar_url: string;
    role: string;
    is_admin: boolean;
    is_active_account: boolean;
    created_at: string;
  };
  bookings: BookingRecord[];
  payments: PaymentRecord[];
}

export default function AdminUsersPage() {
  const router = useRouter();
  const { user, loadingAuth, flash } = useApp();

  const [rows, setRows] = useState<AdminUserRow[]>([]);
  const [currentUserId, setCurrentUserId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'traveller' | 'admin'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  const [toggleTarget, setToggleTarget] = useState<AdminUserRow | null>(null);
  const [toggling, setToggling] = useState(false);

  // User detail & edit modal
  const [detail, setDetail] = useState<AdminUserDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editRole, setEditRole] = useState('traveller');
  const [savingUser, setSavingUser] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    const res = await apiFetch<{ current_user_id: number; rows: AdminUserRow[] }>(
      '/api/admin/users'
    );
    if (res.ok) {
      setRows(res.data.rows || []);
      setCurrentUserId(res.data.current_user_id);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (loadingAuth) return;
    if (!user) {
      router.replace('/login?next=/admin/users');
      return;
    }
    if (!user.is_admin) {
      router.replace('/profile');
      return;
    }
    loadUsers();
  }, [user, loadingAuth, router, loadUsers]);

  async function openUserDetail(userId: number) {
    setLoadingDetail(true);
    const res = await apiFetch<AdminUserDetail>(`/api/admin/users/${userId}`);
    setLoadingDetail(false);
    if (!res.ok) {
      flash(res.error || 'Could not load user details.', 'error');
      return;
    }
    setDetail(res.data);
    setEditName(res.data.user.name);
    setEditPhone(res.data.user.phone || '');
    setEditRole(res.data.user.role);
  }

  async function handleSaveUser(e: React.FormEvent) {
    e.preventDefault();
    if (!detail) return;
    setSavingUser(true);
    const res = await apiFetch<AdminUserDetail & { message?: string }>(
      `/api/admin/users/${detail.user.id}`,
      {
        method: 'PUT',
        body: JSON.stringify({ name: editName, phone: editPhone, role: editRole }),
      }
    );
    setSavingUser(false);
    if (!res.ok) {
      flash(res.error || 'Could not update user.', 'error');
      return;
    }
    setDetail(res.data);
    flash(res.data.message || 'User updated.', 'success');
    loadUsers();
  }

  async function confirmToggle() {
    if (!toggleTarget) return;
    setToggling(true);
    const res = await apiFetch<{ is_active_account: boolean; message?: string }>(
      `/api/admin/users/${toggleTarget.id}/toggle`,
      { method: 'POST' }
    );
    setToggling(false);
    setToggleTarget(null);
    if (!res.ok) {
      flash(res.error || 'Could not update user status.', 'error');
      return;
    }
    flash(res.data.message || 'Account status updated.', 'success');
    loadUsers();
  }

  const filtered = rows.filter((r) => {
    if (roleFilter !== 'all' && r.role !== roleFilter) return false;
    if (statusFilter === 'active' && !r.is_active_account) return false;
    if (statusFilter === 'inactive' && r.is_active_account) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      if (!`${r.name} ${r.email} ${r.phone}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Management"
        description="Search registered users, inspect booking and payment history, edit permitted details, and manage account access."
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            className="input pl-9"
            placeholder="Search by name, email, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input sm:w-40"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as 'all' | 'traveller' | 'admin')}
        >
          <option value="all">All Roles</option>
          <option value="traveller">Travellers</option>
          <option value="admin">Admins</option>
        </select>
        <select
          className="input sm:w-40"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Deactivated</option>
        </select>
      </div>

      <div className="surface overflow-hidden">
        {loading ? (
          <div className="p-8 text-sm text-zinc-500">Loading users...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="th">User</th>
                  <th className="th">Role</th>
                  <th className="th">Registered</th>
                  <th className="th">Bookings</th>
                  <th className="th">Status</th>
                  <th className="th text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {filtered.map((u) => (
                  <tr key={u.id}>
                    <td className="td">
                      <p className="font-semibold text-zinc-950 dark:text-zinc-50">{u.name}</p>
                      <p className="text-xs text-zinc-500">
                        {u.email}
                        {u.phone ? ` · ${u.phone}` : ''}
                      </p>
                    </td>
                    <td className="td">
                      <Badge variant={u.is_admin ? 'brand' : 'neutral'}>{u.role}</Badge>
                    </td>
                    <td className="td text-xs text-zinc-500">{u.created_at}</td>
                    <td className="td font-semibold">{u.booking_count}</td>
                    <td className="td">
                      <Badge variant={u.is_active_account ? 'success' : 'danger'} dot>
                        {u.is_active_account ? 'Active' : 'Deactivated'}
                      </Badge>
                    </td>
                    <td className="td">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openUserDetail(u.id)}
                          className="btn-secondary btn-sm"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Details
                        </button>
                        {u.id !== currentUserId && (
                          <button
                            type="button"
                            onClick={() => setToggleTarget(u)}
                            className={u.is_active_account ? 'btn-danger btn-sm' : 'btn-secondary btn-sm'}
                          >
                            {u.is_active_account ? (
                              <>
                                <UserX className="h-3.5 w-3.5" />
                                Deactivate
                              </>
                            ) : (
                              <>
                                <UserCheck className="h-3.5 w-3.5" />
                                Activate
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* User Detail, Edit, Booking History & Payment History Modal */}
      {(detail || loadingDetail) && (
        <div
          className="fixed inset-0 z-[2000] bg-zinc-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setDetail(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 px-6 py-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
                {detail ? `User Profile — ${detail.user.name}` : 'Loading user...'}
              </h2>
              <button type="button" onClick={() => setDetail(null)} className="btn-ghost !p-1.5">
                <X className="h-5 w-5" />
              </button>
            </div>

            {detail && (
              <div className="p-6 space-y-6">
                <form onSubmit={handleSaveUser} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="label">Full Name</label>
                    <input
                      className="input text-xs"
                      required
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="label">Phone Number</label>
                    <input
                      className="input text-xs"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="label">Role</label>
                    <select
                      className="input text-xs"
                      value={editRole}
                      disabled={detail.user.id === currentUserId}
                      onChange={(e) => setEditRole(e.target.value)}
                    >
                      <option value="traveller">Traveller</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  <div className="sm:col-span-3 flex items-center justify-between text-xs text-zinc-500">
                    <span>
                      Email: <strong>{detail.user.email}</strong> · Joined {detail.user.created_at}
                    </span>
                    <button type="submit" disabled={savingUser} className="btn-accent btn-sm">
                      {savingUser ? 'Saving...' : 'Save Permitted Info'}
                    </button>
                  </div>
                </form>

                {/* Booking History */}
                <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800">
                  <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50 mb-3">
                    Booking History ({detail.bookings.length})
                  </h3>
                  {detail.bookings.length === 0 ? (
                    <p className="text-xs text-zinc-500">No bookings recorded.</p>
                  ) : (
                    <div className="space-y-2">
                      {detail.bookings.map((b) => (
                        <div
                          key={b.id}
                          className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3 flex items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                              {b.package_title}
                            </p>
                            <p className="text-zinc-500">
                              {b.reference} · {b.travel_date_display} · {b.travellers} pax
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold">{formatRM(b.total_amount)}</p>
                            <Badge variant={b.status === 'confirmed' ? 'success' : 'warning'}>
                              {b.status.replace('_', ' ')}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Payment History */}
                <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800">
                  <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50 mb-3">
                    Payment History ({detail.payments.length})
                  </h3>
                  {detail.payments.length === 0 ? (
                    <p className="text-xs text-zinc-500">No payments recorded.</p>
                  ) : (
                    <div className="space-y-2">
                      {detail.payments.map((p) => (
                        <div
                          key={p.id}
                          className="rounded-lg border border-zinc-200 dark:border-zinc-800 p-3 flex items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <p className="font-mono font-semibold">{p.transaction_ref}</p>
                            <p className="text-zinc-500">
                              {p.booking_reference} · {p.payment_method.toUpperCase()} ({p.payment_mode})
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold">{formatRM(p.amount)}</p>
                            <Badge variant={p.status === 'succeeded' ? 'success' : 'danger'}>
                              {p.status}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={`${toggleTarget?.is_active_account ? 'Deactivate' : 'Activate'} ${toggleTarget?.name}?`}
        description={
          toggleTarget?.is_active_account
            ? 'Deactivated users will not be able to sign in or make new bookings until reactivated.'
            : 'This user will immediately regain access to their account.'
        }
        confirmLabel={toggleTarget?.is_active_account ? 'Deactivate Account' : 'Activate Account'}
        variant={toggleTarget?.is_active_account ? 'danger' : 'primary'}
        loading={toggling}
        onConfirm={confirmToggle}
        onCancel={() => setToggleTarget(null)}
      />
    </div>
  );
}
