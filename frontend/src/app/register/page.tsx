'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ShoppingBag } from 'lucide-react';
import { AuthUser, useApp } from '@/context/AppContext';
import { apiFetch } from '@/lib/api';
import { AlertBanner } from '@/components/ui/AlertBanner';

function RegisterForm() {
  const { user, loadingAuth, setUser, flash, clearFlashes, pendingBooking } = useApp();
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get('next');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loadingAuth && user) {
      if (nextUrl && nextUrl.startsWith('/')) {
        router.replace(nextUrl);
      } else {
        router.replace(user.is_admin ? '/admin' : '/profile');
      }
    }
  }, [user, loadingAuth, router, nextUrl]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    clearFlashes();
    setError('');

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    const res = await apiFetch<{ user: AuthUser; message?: string }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, phone, password, confirm }),
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || 'Unable to create account. Please try again.');
      return;
    }

    setUser(res.data.user);
    if (nextUrl && nextUrl.startsWith('/')) {
      flash('Account created. Returning to your booking checkout.', 'success');
      router.push(nextUrl);
    } else if (pendingBooking) {
      flash('Account created. Continuing to your pending booking checkout.', 'success');
      router.push('/checkout');
    } else {
      flash('Account created successfully.', 'success');
      router.push('/profile');
    }
  }

  return (
    <div className="max-w-md mx-auto pt-6 sm:pt-12">
      {pendingBooking && (
        <div className="mb-4 rounded-xl border border-brand-200 dark:border-brand-900 bg-brand-50/70 dark:bg-brand-950/40 p-4 flex items-start gap-3">
          <ShoppingBag className="h-5 w-5 text-brand-600 dark:text-brand-400 shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-semibold text-zinc-900 dark:text-zinc-100">
              Your selected booking is preserved
            </p>
            <p className="text-zinc-600 dark:text-zinc-400 mt-0.5">
              Create your account to proceed straight to payment for{' '}
              <strong>{pendingBooking.package_title}</strong>.
            </p>
          </div>
        </div>
      )}

      <div className="surface p-6 sm:p-8">
        <div className="mb-6">
          <img
            src="/img/logo-full.png"
            alt="PackMY"
            className="h-10 w-10 object-contain rounded-md mb-4"
          />
          <h1 className="text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Create your PackMY account
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Register to complete bookings, manage trips, and track receipts.
          </p>
        </div>

        {error && (
          <div className="mb-4">
            <AlertBanner variant="error" message={error} onDismiss={() => setError('')} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label" htmlFor="name">
              Full name
            </label>
            <input
              className="input"
              id="name"
              name="name"
              autoComplete="name"
              placeholder="Aiman Hakim"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
            />
          </div>

          <div>
            <label className="label" htmlFor="email">
              Email address
            </label>
            <input
              className="input"
              type="email"
              id="email"
              name="email"
              autoComplete="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="label" htmlFor="phone">
              Phone number (optional)
            </label>
            <input
              className="input"
              type="tel"
              id="phone"
              name="phone"
              autoComplete="tel"
              placeholder="+60 12-345 6789"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <div>
            <label className="label" htmlFor="password">
              Password
            </label>
            <input
              className="input"
              type="password"
              id="password"
              name="password"
              autoComplete="new-password"
              minLength={6}
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="label" htmlFor="confirm">
              Confirm password
            </label>
            <input
              className="input"
              type="password"
              id="confirm"
              name="confirm"
              autoComplete="new-password"
              minLength={6}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
            />
          </div>

          <button disabled={submitting} className="btn-accent w-full">
            {submitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>
      </div>

      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-5 text-center">
        Already have an account?{' '}
        <Link
          className="font-semibold text-zinc-900 dark:text-zinc-100 underline underline-offset-4 hover:text-brand-600 dark:hover:text-brand-400"
          href={nextUrl ? `/login?next=${encodeURIComponent(nextUrl)}` : '/login'}
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <RegisterForm />
    </Suspense>
  );
}
