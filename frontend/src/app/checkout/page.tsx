'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  CheckCircle2,
  CreditCard,
  Lock,
  MapPin,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Users,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { AuthUser, useApp } from '@/context/AppContext';
import {
  formatRM,
  type BookingRecord,
  type CheckoutQuote,
  type PaymentConfig,
} from '@/lib/types';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { EmptyState } from '@/components/ui/EmptyState';

export default function CheckoutPage() {
  const router = useRouter();
  const {
    user,
    loadingAuth,
    setUser,
    pendingBooking,
    setPendingBooking,
    clearPendingBooking,
    flash,
  } = useApp();

  // Inline auth gate state for guests
  const [authTab, setAuthTab] = useState<'register' | 'login'>('register');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authConfirm, setAuthConfirm] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Server quote & payment config
  const [quote, setQuote] = useState<CheckoutQuote | null>(null);
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig | null>(null);
  const [promoInput, setPromoInput] = useState(pendingBooking?.promo_code || '');
  const [quoteError, setQuoteError] = useState('');

  // Customer checkout form
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('fpx');
  const [simulateOutcome, setSimulateOutcome] = useState<'approve' | 'decline'>('approve');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [createdBookingRef, setCreatedBookingRef] = useState<string | null>(null);

  // Pre-fill customer details when user logs in or pending draft updates
  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || pendingBooking?.customer_name || user.name || '');
      setCustomerEmail((prev) => prev || pendingBooking?.customer_email || user.email || '');
      setCustomerPhone((prev) => prev || pendingBooking?.customer_phone || user.phone || '');
    }
    if (pendingBooking?.special_requests) {
      setSpecialRequests(pendingBooking.special_requests);
    }
    if (pendingBooking?.promo_code) {
      setPromoInput(pendingBooking.promo_code);
    }
  }, [user, pendingBooking]);

  // Fetch authoritative server quote
  useEffect(() => {
    if (!pendingBooking) return;
    setQuoteError('');
    apiFetch<{ quote: CheckoutQuote; payment_config: PaymentConfig }>('/api/checkout/quote', {
      method: 'POST',
      body: JSON.stringify({
        package_id: pendingBooking.package_id,
        package_date_id: pendingBooking.package_date_id,
        travellers: pendingBooking.travellers,
        optional_addons: pendingBooking.optional_addons,
        promo_code: pendingBooking.promo_code,
      }),
    }).then((res) => {
      if (res.ok) {
        setQuote(res.data.quote);
        setPaymentConfig(res.data.payment_config);
      } else {
        setQuoteError(res.error || 'Could not verify booking quote.');
      }
    });
  }, [pendingBooking]);

  async function handleInlineAuth(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    setAuthSubmitting(true);

    if (authTab === 'register') {
      if (authPassword.length < 6) {
        setAuthError('Password must be at least 6 characters.');
        setAuthSubmitting(false);
        return;
      }
      if (authPassword !== authConfirm) {
        setAuthError('Passwords do not match.');
        setAuthSubmitting(false);
        return;
      }
      const res = await apiFetch<{ user: AuthUser }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: authName,
          email: authEmail,
          phone: authPhone,
          password: authPassword,
          confirm: authConfirm,
        }),
      });
      setAuthSubmitting(false);
      if (!res.ok) {
        setAuthError(res.error || 'Registration failed.');
        return;
      }
      setUser(res.data.user);
      flash('Account created. You can now review your details and complete payment.', 'success');
    } else {
      const res = await apiFetch<{ user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: authEmail, password: authPassword, remember: true }),
      });
      setAuthSubmitting(false);
      if (!res.ok) {
        setAuthError(res.error || 'Invalid email or password.');
        return;
      }
      setUser(res.data.user);
      flash('Signed in successfully. Your selected package is ready for payment.', 'success');
    }
  }

  function applyPromoCode() {
    if (!pendingBooking) return;
    setPendingBooking({
      ...pendingBooking,
      promo_code: promoInput.trim().toUpperCase(),
    });
  }

  async function handleCompleteBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!pendingBooking || !user) return;
    if (!acceptedTerms) {
      setCheckoutError('Please agree to the booking terms and cancellation policy before paying.');
      return;
    }

    setCheckoutError('');
    setSubmitting(true);

    // Step 1: Create or retrieve idempotent booking
    let bookingRef = createdBookingRef;
    if (!bookingRef) {
      const bookRes = await apiFetch<{ booking: BookingRecord }>('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          package_id: pendingBooking.package_id,
          package_date_id: pendingBooking.package_date_id,
          travel_date: pendingBooking.travel_date,
          travellers: pendingBooking.travellers,
          optional_addons: pendingBooking.optional_addons,
          promo_code: pendingBooking.promo_code,
          customer_name: customerName,
          customer_email: customerEmail,
          customer_phone: customerPhone,
          special_requests: specialRequests,
          idempotency_key: pendingBooking.idempotency_key,
        }),
      });

      if (!bookRes.ok) {
        setSubmitting(false);
        setCheckoutError(bookRes.error || 'Could not create booking.');
        return;
      }
      bookingRef = bookRes.data.booking.reference;
      setCreatedBookingRef(bookingRef);
    }

    // Step 2: Process payment with idempotency protection
    const payRes = await apiFetch<{ booking: BookingRecord; message?: string }>(
      `/api/bookings/${encodeURIComponent(bookingRef)}/pay`,
      {
        method: 'POST',
        body: JSON.stringify({
          payment_method: paymentMethod,
          simulate_outcome: simulateOutcome,
          idempotency_key: `pay-${bookingRef}-${paymentMethod}-${simulateOutcome}-${Date.now()}`,
        }),
      }
    );

    setSubmitting(false);

    if (!payRes.ok) {
      setCheckoutError(
        payRes.error ||
          'Payment could not be completed. Your reservation is saved as pending payment.'
      );
      return;
    }

    clearPendingBooking();
    flash(payRes.data.message || 'Booking confirmed!', 'success');
    router.push(`/bookings/${encodeURIComponent(bookingRef)}`);
  }

  if (!pendingBooking) {
    return (
      <div className="max-w-2xl mx-auto py-12">
        <EmptyState
          icon={ShoppingBag}
          title="No package selected for checkout"
          description="Browse our Malaysian travel packages, select your travel date and travellers, and click Book Now to start checkout."
          action={
            <Link href="/packages" className="btn-accent">
              Explore Travel Packages
            </Link>
          }
        />
      </div>
    );
  }

  const currentStep = !user ? 1 : 2;
  const formattedDate = new Date(pendingBooking.travel_date + 'T00:00:00').toLocaleDateString(
    'en-MY',
    { day: 'numeric', month: 'long', year: 'numeric' }
  );

  return (
    <div className="space-y-6 pb-16">
      {/* Header & Booking Progress */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <Link
            href={`/packages/${pendingBooking.package_slug}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Modify Package Selection
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Secure Booking Checkout
          </h1>
        </div>

        {/* 3-Step Indicator */}
        <ol className="flex items-center gap-2 text-xs font-semibold">
          <li
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full ${
              currentStep === 1
                ? 'bg-brand-600 text-white'
                : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
            }`}
          >
            {currentStep > 1 ? <CheckCircle2 className="h-3.5 w-3.5" /> : <span>1.</span>}
            Account
          </li>
          <span className="text-zinc-300 dark:text-zinc-700">→</span>
          <li
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full ${
              currentStep === 2
                ? 'bg-brand-600 text-white'
                : 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
            }`}
          >
            <span>2.</span>
            Details & Payment
          </li>
          <span className="text-zinc-300 dark:text-zinc-700">→</span>
          <li className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400">
            <span>3.</span>
            Confirmation
          </li>
        </ol>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: Auth Gate (if guest) OR Traveller & Payment Form (if signed in) */}
        <div className="lg:col-span-7 space-y-6">
          {loadingAuth ? (
            <div className="surface p-8 h-64 animate-pulse" />
          ) : !user ? (
            <div className="surface p-6 sm:p-8 space-y-6">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 dark:text-brand-400 bg-brand-50 dark:bg-brand-950/60 px-2.5 py-1 rounded-md mb-3">
                  <Lock className="h-3.5 w-3.5" />
                  Account Required to Complete Booking
                </span>
                <h2 className="text-xl font-bold text-zinc-950 dark:text-zinc-50">
                  Create an account or sign in to continue
                </h2>
                <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                  Your selected package, departure date, travellers, and pricing summary on the right
                  are safely preserved.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-zinc-100 dark:bg-zinc-800">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('register');
                    setAuthError('');
                  }}
                  className={`py-2 text-sm font-semibold rounded-md transition-colors ${
                    authTab === 'register'
                      ? 'bg-white dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 shadow-sm'
                      : 'text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  Create Account
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('login');
                    setAuthError('');
                  }}
                  className={`py-2 text-sm font-semibold rounded-md transition-colors ${
                    authTab === 'login'
                      ? 'bg-white dark:bg-zinc-900 text-zinc-950 dark:text-zinc-50 shadow-sm'
                      : 'text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  Sign In
                </button>
              </div>

              {authError && (
                <AlertBanner variant="error" message={authError} onDismiss={() => setAuthError('')} />
              )}

              <form onSubmit={handleInlineAuth} className="space-y-4">
                {authTab === 'register' && (
                  <>
                    <div>
                      <label className="label">Full Name</label>
                      <input
                        className="input"
                        required
                        placeholder="e.g. Nurul Aina"
                        value={authName}
                        onChange={(e) => setAuthName(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="label">Phone Number</label>
                      <input
                        className="input"
                        type="tel"
                        placeholder="+60 12-345 6789"
                        value={authPhone}
                        onChange={(e) => setAuthPhone(e.target.value)}
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="label">Email Address</label>
                  <input
                    className="input"
                    type="email"
                    required
                    placeholder="name@example.com"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                  />
                </div>

                <div>
                  <label className="label">Password</label>
                  <input
                    className="input"
                    type="password"
                    required
                    minLength={6}
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                  />
                </div>

                {authTab === 'register' && (
                  <div>
                    <label className="label">Confirm Password</label>
                    <input
                      className="input"
                      type="password"
                      required
                      minLength={6}
                      value={authConfirm}
                      onChange={(e) => setAuthConfirm(e.target.value)}
                    />
                  </div>
                )}

                <button type="submit" disabled={authSubmitting} className="btn-accent w-full py-2.5">
                  {authSubmitting
                    ? 'Please wait...'
                    : authTab === 'register'
                    ? 'Create Account & Continue to Payment'
                    : 'Sign In & Continue to Payment'}
                </button>
              </form>
            </div>
          ) : (
            <form onSubmit={handleCompleteBooking} className="space-y-6">
              {checkoutError && (
                <AlertBanner
                  variant="error"
                  message={checkoutError}
                  onDismiss={() => setCheckoutError('')}
                />
              )}

              {createdBookingRef && (
                <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-4 text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-3">
                  <span>
                    Reservation <strong>{createdBookingRef}</strong> is created and awaiting payment.
                    You can retry payment below without creating a duplicate booking.
                  </span>
                  <Link
                    href={`/bookings/${createdBookingRef}`}
                    className="font-semibold underline shrink-0"
                  >
                    View Booking
                  </Link>
                </div>
              )}

              {/* Lead Traveller Details */}
              <div className="surface p-6 space-y-4">
                <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
                  1. Lead Traveller Information
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="label">Full Name</label>
                    <input
                      className="input"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="label">Email Address (for confirmation receipt)</label>
                    <input
                      className="input"
                      type="email"
                      required
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="label">Mobile Phone Number</label>
                  <input
                    className="input"
                    type="tel"
                    required
                    placeholder="+60 12-345 6789"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Special Requests (Optional)</label>
                  <textarea
                    className="input min-h-[76px]"
                    placeholder="Dietary preferences, halal/vegetarian requests, flight arrival time, or room bedding preference..."
                    value={specialRequests}
                    onChange={(e) => setSpecialRequests(e.target.value)}
                  />
                </div>
              </div>

              {/* Payment Method & Explicit Test vs Live Mode */}
              <div className="surface p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
                    <CreditCard className="h-4 w-4 text-brand-600" />
                    2. Payment Method
                  </h2>
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-semibold ${
                      paymentConfig?.mode === 'live'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                    }`}
                  >
                    {paymentConfig?.mode === 'live' ? 'LIVE GATEWAY' : 'TEST / SANDBOX MODE'}
                  </span>
                </div>

                {paymentConfig?.mode !== 'live' && (
                  <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30 p-4 text-xs text-amber-900 dark:text-amber-200 space-y-2">
                    <div className="flex items-start gap-2">
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                      <div>
                        <p className="font-semibold">
                          Sandbox Test Payment Environment ({paymentConfig?.provider || 'packmy_sandbox'})
                        </p>
                        <p className="mt-0.5 leading-relaxed">
                          No real bank card or FPX account will be charged. Transactions created here
                          are explicitly labelled as <strong>TEST</strong> records in your receipt and
                          admin ledger.
                        </p>
                      </div>
                    </div>
                    <div className="pt-1 flex flex-wrap items-center gap-3">
                      <span className="font-semibold">Sandbox Outcome:</span>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name="simOutcome"
                          checked={simulateOutcome === 'approve'}
                          onChange={() => setSimulateOutcome('approve')}
                          className="accent-brand-600"
                        />
                        Approve Test Payment
                      </label>
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="radio"
                          name="simOutcome"
                          checked={simulateOutcome === 'decline'}
                          onChange={() => setSimulateOutcome('decline')}
                          className="accent-brand-600"
                        />
                        Simulate Declined Payment
                      </label>
                    </div>
                  </div>
                )}

                <div className="space-y-2.5">
                  {(paymentConfig?.methods || [
                    { id: 'fpx', label: 'FPX Online Banking', description: 'Instant Malaysian bank transfer' },
                    { id: 'card', label: 'Credit / Debit Card', description: 'Visa & Mastercard' },
                    { id: 'ewallet', label: 'Malaysian E-Wallet', description: 'Touch n Go, GrabPay, Boost' },
                  ]).map((m) => (
                    <label
                      key={m.id}
                      className={`flex items-start gap-3 rounded-xl border p-4 cursor-pointer transition-colors ${
                        paymentMethod === m.id
                          ? 'border-brand-600 bg-brand-50/40 dark:bg-brand-950/30'
                          : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={m.id}
                        checked={paymentMethod === m.id}
                        onChange={() => setPaymentMethod(m.id)}
                        className="mt-1 h-4 w-4 accent-brand-600"
                      />
                      <div>
                        <p className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                          {m.label}
                        </p>
                        <p className="text-xs text-zinc-500 mt-0.5">{m.description}</p>
                      </div>
                    </label>
                  ))}
                </div>

                {/* Terms & Conditions */}
                <label className="flex items-start gap-2.5 text-xs text-zinc-600 dark:text-zinc-400 pt-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-zinc-300 accent-brand-600"
                  />
                  <span>
                    I confirm that the traveller details are accurate and I agree to PackMY&apos;s
                    booking terms, service tax disclosure, and cancellation policy.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submitting || !quote}
                  className="btn-accent w-full py-3 text-sm font-semibold"
                >
                  <ShieldCheck className="h-4 w-4" />
                  {submitting
                    ? 'Processing Payment...'
                    : `Pay ${quote ? formatRM(quote.total_amount) : ''} & Confirm Booking`}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* RIGHT COLUMN: Sticky Preserved Booking & Price Breakdown */}
        <aside className="lg:col-span-5">
          <div className="surface p-6 sticky top-20 space-y-5">
            <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
              Booking Summary
            </h2>

            <div className="flex gap-3.5 pb-4 border-b border-zinc-100 dark:border-zinc-800">
              <img
                src={pendingBooking.package_image || '/img/bg.jpg'}
                alt={pendingBooking.package_title}
                className="h-20 w-24 rounded-lg object-cover shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-brand-600 dark:text-brand-400 flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {pendingBooking.package_destination}
                </p>
                <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50 line-clamp-2 mt-0.5">
                  {pendingBooking.package_title}
                </h3>
                <p className="text-xs text-zinc-500 mt-1">
                  {pendingBooking.duration_days} Days / {pendingBooking.duration_nights} Nights
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-zinc-500 flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5" />
                  Departure Date
                </span>
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {formattedDate}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-zinc-500 flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5" />
                  Travellers
                </span>
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                  {pendingBooking.travellers} {pendingBooking.travellers === 1 ? 'Person' : 'People'}
                </span>
              </div>
            </div>

            {/* Promo code input */}
            <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800">
              <label className="label flex items-center gap-1.5">
                <Tag className="h-3.5 w-3.5 text-brand-600" />
                Promotional Code
              </label>
              <div className="flex gap-2">
                <input
                  className="input uppercase font-mono text-xs"
                  placeholder="WELCOME10"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                />
                <button type="button" onClick={applyPromoCode} className="btn-secondary btn-sm">
                  Apply
                </button>
              </div>
              {quote?.promo_message && (
                <p
                  className={`mt-1.5 text-xs ${
                    quote.promo_valid
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {quote.promo_message}
                </p>
              )}
            </div>

            {quoteError && <AlertBanner variant="error" message={quoteError} />}

            {/* Authoritative Server Breakdown */}
            {quote && (
              <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-4 space-y-2 text-xs">
                <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                  <span>
                    Package ({formatRM(quote.unit_price)} × {quote.travellers})
                  </span>
                  <span className="font-medium text-zinc-900 dark:text-zinc-100">
                    {formatRM(quote.subtotal)}
                  </span>
                </div>

                {quote.addons.length > 0 && (
                  <div className="space-y-1 pt-1">
                    {quote.addons.map((a) => (
                      <div key={a.title} className="flex justify-between text-zinc-600 dark:text-zinc-400">
                        <span className="truncate pr-2">
                          Add-on: {a.title} (×{quote.travellers})
                        </span>
                        <span className="font-medium text-zinc-900 dark:text-zinc-100 shrink-0">
                          {formatRM(a.price * quote.travellers)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {quote.discount_amount > 0 && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                    <span>Discount ({quote.promo_code})</span>
                    <span className="font-medium">-{formatRM(quote.discount_amount)}</span>
                  </div>
                )}

                <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                  <span>Service Tax ({Math.round(quote.tax_rate * 100)}%)</span>
                  <span className="font-medium text-zinc-900 dark:text-zinc-100">
                    {formatRM(quote.tax_amount)}
                  </span>
                </div>

                <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex justify-between items-baseline">
                  <span className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
                    Final Payable Amount
                  </span>
                  <span className="text-xl font-bold text-brand-700 dark:text-brand-400">
                    {formatRM(quote.total_amount)}
                  </span>
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 text-[11px] text-zinc-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>Prices are calculated and verified on the server with duplicate-payment protection.</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
