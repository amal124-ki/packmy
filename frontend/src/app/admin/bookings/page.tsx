'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import { formatRM, type BookingRecord } from '@/lib/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { Badge } from '@/components/ui/Badge';

export default function AdminBookingsPage() {
  const router = useRouter();
  const { user, loadingAuth, flash } = useApp();

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const loadBookings = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (statusFilter) params.set('status', statusFilter);
    const res = await apiFetch<{ bookings: BookingRecord[] }>(
      `/api/admin/bookings?${params.toString()}`
    );
    if (res.ok) setBookings(res.data.bookings || []);
    setLoading(false);
  }, [q, statusFilter]);

  useEffect(() => {
    if (loadingAuth) return;
    if (!user) {
      router.replace('/login?next=/admin/bookings');
      return;
    }
    if (!user.is_admin) {
      router.replace('/profile');
      return;
    }
    loadBookings();
  }, [user, loadingAuth, router, loadBookings]);

  async function updateStatus(bookingId: number, status: string) {
    const res = await apiFetch<{ booking: BookingRecord; message?: string }>(
      `/api/admin/bookings/${bookingId}/status`,
      {
        method: 'POST',
        body: JSON.stringify({ status }),
      }
    );
    if (!res.ok) {
      flash(res.error || 'Could not update booking status.', 'error');
      return;
    }
    setBookings((prev) => prev.map((b) => (b.id === bookingId ? res.data.booking : b)));
    flash(res.data.message || 'Status updated.', 'success');
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bookings & Payments"
        description="Monitor customer reservations, verify payment statuses, and manage trip statuses."
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            className="input pl-9"
            placeholder="Search reference, customer name, email, package..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <select
          className="input sm:w-48"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="pending_payment">Pending Payment</option>
          <option value="confirmed">Confirmed</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      <div className="surface overflow-hidden">
        {loading ? (
          <div className="p-8 text-sm text-zinc-500">Loading bookings...</div>
        ) : bookings.length === 0 ? (
          <div className="p-10 text-center text-sm text-zinc-500">
            No bookings found for the selected filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="th">Reference</th>
                  <th className="th">Customer</th>
                  <th className="th">Package & Date</th>
                  <th className="th">Amount</th>
                  <th className="th">Payment</th>
                  <th className="th">Booking Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="td">
                      <p className="font-mono text-xs font-bold text-zinc-900 dark:text-zinc-100">
                        {b.reference}
                      </p>
                      <p className="text-[11px] text-zinc-400">{b.created_at}</p>
                    </td>
                    <td className="td">
                      <p className="font-medium text-zinc-900 dark:text-zinc-100">
                        {b.customer_name}
                      </p>
                      <p className="text-xs text-zinc-500">{b.customer_email}</p>
                    </td>
                    <td className="td">
                      <p className="font-medium text-zinc-900 dark:text-zinc-100 max-w-[220px] truncate">
                        {b.package_title}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {b.travel_date_display} · {b.travellers} pax
                      </p>
                    </td>
                    <td className="td font-semibold">{formatRM(b.total_amount)}</td>
                    <td className="td">
                      <div className="flex flex-col gap-1 items-start">
                        <Badge
                          variant={
                            b.payment_status === 'succeeded'
                              ? 'success'
                              : b.payment_status === 'failed'
                              ? 'danger'
                              : 'warning'
                          }
                        >
                          {b.payment_status}
                        </Badge>
                        <span className="text-[10px] uppercase text-zinc-400">
                          {b.payment_mode}
                        </span>
                      </div>
                    </td>
                    <td className="td">
                      <select
                        value={b.status}
                        onChange={(e) => updateStatus(b.id, e.target.value)}
                        className="input !w-auto text-xs py-1.5"
                      >
                        <option value="pending_payment">Pending Payment</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
