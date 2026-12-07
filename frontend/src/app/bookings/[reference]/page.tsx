'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  Printer,
  Users,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import { formatRM, type BookingRecord } from '@/lib/types';
import { Badge } from '@/components/ui/Badge';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

export default function BookingConfirmationPage() {
  const params = useParams();
  const router = useRouter();
  const reference = String(params.reference || '');
  const { user, loadingAuth, flash } = useApp();

  const [booking, setBooking] = useState<BookingRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paying, setPaying] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const loadBooking = useCallback(async () => {
    setLoading(true);
    const res = await apiFetch<{ booking: BookingRecord }>(
      `/api/bookings/${encodeURIComponent(reference)}`
    );
    if (res.ok) {
      setBooking(res.data.booking);
      setError('');
    } else {
      setError(res.error || 'Booking not found.');
    }
    setLoading(false);
  }, [reference]);

  useEffect(() => {
    if (loadingAuth) return;
    if (!user) {
      router.replace(`/login?next=${encodeURIComponent(`/bookings/${reference}`)}`);
      return;
    }
    loadBooking();
  }, [user, loadingAuth, router, reference, loadBooking]);

  async function handleRetryPayment() {
    if (!booking) return;
    setPaying(true);
    const res = await apiFetch<{ booking: BookingRecord; message?: string }>(
      `/api/bookings/${encodeURIComponent(booking.reference)}/pay`,
      {
        method: 'POST',
        body: JSON.stringify({
          payment_method: 'fpx',
          simulate_outcome: 'approve',
          idempotency_key: `retry-${booking.reference}-${Date.now()}`,
        }),
      }
    );
    setPaying(false);
    if (!res.ok) {
      flash(res.error || 'Payment failed.', 'error');
      return;
    }
    setBooking(res.data.booking);
    flash(res.data.message || 'Payment confirmed.', 'success');
  }

  async function handleCancelBooking() {
    if (!booking) return;
    setCancelling(true);
    const res = await apiFetch<{ booking: BookingRecord; message?: string }>(
      `/api/bookings/${encodeURIComponent(booking.reference)}/cancel`,
      {
        method: 'POST',
        body: JSON.stringify({ reason: 'Cancelled by customer' }),
      }
    );
    setCancelling(false);
    setCancelOpen(false);
    if (!res.ok) {
      flash(res.error || 'Could not cancel booking.', 'error');
      return;
    }
    setBooking(res.data.booking);
    flash(res.data.message || 'Booking cancelled.', 'info');
  }

  if (loading || loadingAuth) {
    return <div className="max-w-4xl mx-auto py-12 h-80 surface animate-pulse" />;
  }

  if (error || !booking) {
    return (
      <div className="max-w-2xl mx-auto py-12 space-y-4">
        <AlertBanner variant="error" message={error || 'Booking not found.'} />
        <Link href="/profile" className="btn-secondary">
          <ArrowLeft className="h-4 w-4" />
          Back to My Bookings
        </Link>
      </div>
    );
  }

  const statusVariant =
    booking.status === 'confirmed' || booking.status === 'completed'
      ? 'success'
      : booking.status === 'cancelled'
      ? 'danger'
      : 'warning';

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/profile"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to My Bookings
        </Link>

        <div className="flex items-center gap-2">
          <button type="button" onClick={() => window.print()} className="btn-secondary btn-sm">
            <Printer className="h-3.5 w-3.5" />
            Print Receipt
          </button>
          {booking.status === 'pending_payment' && (
            <button
              type="button"
              disabled={paying}
              onClick={handleRetryPayment}
              className="btn-accent btn-sm"
            >
              <CreditCard className="h-3.5 w-3.5" />
              {paying ? 'Processing...' : 'Complete Test Payment'}
            </button>
          )}
          {(booking.status === 'pending_payment' || booking.status === 'confirmed') && (
            <button
              type="button"
              onClick={() => setCancelOpen(true)}
              className="btn-danger btn-sm"
            >
              Cancel Booking
            </button>
          )}
        </div>
      </div>

      {/* Confirmation Banner */}
      <div className="surface p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-start gap-3.5">
            {booking.status === 'confirmed' || booking.status === 'completed' ? (
              <div className="h-11 w-11 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <CheckCircle2 className="h-6 w-6" />
              </div>
            ) : booking.status === 'cancelled' ? (
              <div className="h-11 w-11 rounded-full bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                <XCircle className="h-6 w-6" />
              </div>
            ) : (
              <div className="h-11 w-11 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Clock className="h-6 w-6" />
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-zinc-950 dark:text-zinc-50">
                  {booking.status === 'confirmed'
                    ? 'Booking Confirmed'
                    : booking.status === 'cancelled'
                    ? 'Booking Cancelled'
                    : booking.status === 'completed'
                    ? 'Trip Completed'
                    : 'Payment Pending'}
                </h1>
                <Badge variant={statusVariant} dot>
                  {booking.status.replace('_', ' ')}
                </Badge>
                <Badge variant={booking.payment_mode === 'live' ? 'success' : 'warning'}>
                  {booking.payment_mode === 'live' ? 'LIVE PAYMENT' : 'TEST PAYMENT'}
                </Badge>
              </div>
              <p className="text-sm text-zinc-500 mt-1">
                Booking Reference:{' '}
                <span className="font-mono font-bold text-zinc-900 dark:text-zinc-100">
                  {booking.reference}
                </span>
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <p className="text-xs text-zinc-500">Total Amount</p>
            <p className="text-2xl font-bold text-brand-700 dark:text-brand-400">
              {formatRM(booking.total_amount)}
            </p>
            <p className="text-[11px] text-zinc-400 mt-0.5">Booked on {booking.created_at}</p>
          </div>
        </div>

        {/* Package Summary */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-7 space-y-4">
            <div className="flex gap-4">
              <img
                src={booking.package_image || '/img/bg.jpg'}
                alt={booking.package_title}
                className="h-24 w-28 rounded-xl object-cover shrink-0"
              />
              <div>
                <p className="text-xs font-semibold text-brand-600 dark:text-brand-400 flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {booking.package_destination}
                </p>
                <Link
                  href={`/packages/${booking.package_slug}`}
                  className="text-base font-bold text-zinc-950 dark:text-zinc-50 hover:text-brand-600"
                >
                  {booking.package_title}
                </Link>
                <p className="text-xs text-zinc-500 mt-1">
                  {booking.duration_days} Days / {booking.duration_nights} Nights
                </p>
                <Link
                  href={`/packages/${booking.package_slug}/itinerary`}
                  className="inline-block mt-2 text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline print:hidden"
                >
                  View Day-by-Day Itinerary →
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-4 text-xs">
              <div>
                <p className="text-zinc-400 flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  Travel Date
                </p>
                <p className="font-semibold text-zinc-900 dark:text-zinc-100 mt-1">
                  {booking.travel_date_display}
                </p>
              </div>
              <div>
                <p className="text-zinc-400 flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" />
                  Travellers
                </p>
                <p className="font-semibold text-zinc-900 dark:text-zinc-100 mt-1">
                  {booking.travellers} {booking.travellers === 1 ? 'Person' : 'People'}
                </p>
              </div>
              <div>
                <p className="text-zinc-400">Lead Traveller</p>
                <p className="font-semibold text-zinc-900 dark:text-zinc-100 mt-1">
                  {booking.customer_name}
                </p>
              </div>
              <div>
                <p className="text-zinc-400">Contact</p>
                <p className="font-semibold text-zinc-900 dark:text-zinc-100 mt-1 truncate">
                  {booking.customer_email}
                </p>
                {booking.customer_phone && (
                  <p className="text-zinc-500">{booking.customer_phone}</p>
                )}
              </div>
            </div>

            {booking.special_requests && (
              <div className="text-xs">
                <p className="font-semibold text-zinc-700 dark:text-zinc-300">Special Requests</p>
                <p className="text-zinc-500 mt-1">{booking.special_requests}</p>
              </div>
            )}
          </div>

          {/* Price Breakdown */}
          <div className="md:col-span-5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-5 space-y-2.5 text-xs h-fit">
            <h2 className="text-sm font-bold text-zinc-950 dark:text-zinc-50 mb-2">
              Payment Summary
            </h2>
            <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
              <span>
                Package ({formatRM(booking.unit_price)} × {booking.travellers})
              </span>
              <span className="font-medium text-zinc-900 dark:text-zinc-100">
                {formatRM(booking.subtotal)}
              </span>
            </div>
            {booking.addons_total > 0 && (
              <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                <span>Optional Add-ons</span>
                <span className="font-medium text-zinc-900 dark:text-zinc-100">
                  {formatRM(booking.addons_total)}
                </span>
              </div>
            )}
            {booking.discount_amount > 0 && (
              <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                <span>Promo Discount ({booking.promo_code})</span>
                <span className="font-medium">-{formatRM(booking.discount_amount)}</span>
              </div>
            )}
            <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
              <span>Service Tax (6%)</span>
              <span className="font-medium text-zinc-900 dark:text-zinc-100">
                {formatRM(booking.tax_amount)}
              </span>
            </div>
            <div className="pt-2.5 border-t border-zinc-200 dark:border-zinc-800 flex justify-between text-sm font-bold text-zinc-950 dark:text-zinc-50">
              <span>Total</span>
              <span>{formatRM(booking.total_amount)}</span>
            </div>
          </div>
        </div>

        {/* Payment Transaction History */}
        <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800">
          <h2 className="text-sm font-bold text-zinc-950 dark:text-zinc-50 mb-3">
            Payment Transactions
          </h2>
          {booking.payments.length === 0 ? (
            <p className="text-xs text-zinc-500">No payment attempts recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr>
                    <th className="th">Transaction Ref</th>
                    <th className="th">Method</th>
                    <th className="th">Mode</th>
                    <th className="th">Amount</th>
                    <th className="th">Status</th>
                    <th className="th">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {booking.payments.map((p) => (
                    <tr key={p.id}>
                      <td className="td font-mono text-xs">{p.transaction_ref}</td>
                      <td className="td uppercase">{p.payment_method}</td>
                      <td className="td uppercase">{p.payment_mode}</td>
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
                      <td className="td text-zinc-500">{p.paid_at || p.created_at}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        title="Cancel this booking?"
        description="Your reserved seats will be released. If a test payment was made, it will be marked as refunded."
        confirmLabel="Yes, cancel booking"
        loading={cancelling}
        onConfirm={handleCancelBooking}
        onCancel={() => setCancelOpen(false)}
      />
    </div>
  );
}
