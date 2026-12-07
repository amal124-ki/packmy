'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Briefcase,
  Compass,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Shield,
  ShoppingBag,
  Sparkles,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { apiFetch } from '@/lib/api';
import { AlertBanner } from '@/components/ui/AlertBanner';

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    user,
    setUser,
    flashes,
    flash,
    dismissFlash,
    clearFlashes,
    theme,
    toggleTheme,
    pendingBooking,
  } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const isFullWidth = pathname === '/' || pathname.startsWith('/packages');

  const navLinkClass = (active: boolean) =>
    `px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
      active
        ? 'bg-brand-50 text-brand-700 dark:bg-brand-950/60 dark:text-brand-300'
        : 'text-zinc-600 hover:text-zinc-950 hover:bg-zinc-100/80 dark:text-zinc-400 dark:hover:text-zinc-100 dark:hover:bg-zinc-800/60'
    }`;

  async function handleLogout() {
    clearFlashes();
    await apiFetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    flash('You have signed out.', 'info');
    router.push('/');
  }

  return (
    <div className="min-h-screen flex flex-col bg-zinc-50 dark:bg-zinc-950">
      <header className="sticky top-0 z-[1000] h-16 border-b border-zinc-200 dark:border-zinc-800 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-md">
        <nav className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-7">
            <Link href="/" className="flex items-center gap-2.5 shrink-0">
              <img
                src="/img/logo-full.png"
                alt="PackMY"
                className="h-9 w-9 object-contain rounded-lg"
              />
              <div className="leading-tight">
                <span className="block text-base font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                  PackMY
                </span>
                <span className="hidden sm:block text-[10px] font-medium uppercase tracking-wider text-zinc-400">
                  Malaysia Travel
                </span>
              </div>
            </Link>

            {/* Primary Guest-First Desktop Navigation */}
            <div className="hidden md:flex items-center gap-1">
              <Link
                href="/packages"
                className={navLinkClass(pathname === '/packages' || pathname.startsWith('/packages/'))}
              >
                Explore Packages
              </Link>
              <Link
                href="/#destinations"
                className={navLinkClass(false)}
              >
                Destinations
              </Link>
              <Link
                href="/packages?promo_only=1"
                className={navLinkClass(false)}
              >
                Special Offers
              </Link>
              {user && !user.is_admin && (
                <>
                  <Link
                    href="/profile"
                    className={navLinkClass(pathname === '/profile' || pathname.startsWith('/bookings/'))}
                  >
                    My Bookings
                  </Link>
                  <Link
                    href="/dashboard"
                    className={navLinkClass(pathname === '/dashboard' || pathname.startsWith('/trip/'))}
                  >
                    AI Trip Planner
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Right desktop actions */}
          <div className="hidden md:flex items-center gap-2">
            {pendingBooking && pathname !== '/checkout' && (
              <Link
                href="/checkout"
                className="inline-flex items-center gap-1.5 rounded-md bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 px-2.5 py-1.5 text-xs font-medium text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Resume Checkout
              </Link>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="btn-ghost !p-2"
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {user ? (
              <>
                {user.is_admin ? (
                  <Link href="/admin" className="btn-accent btn-sm">
                    <Shield className="h-3.5 w-3.5" />
                    Admin Console
                  </Link>
                ) : (
                  <Link href="/profile" className="btn-secondary btn-sm">
                    {user.avatar_url ? (
                      <img
                        src={user.avatar_url}
                        alt={user.name}
                        className="h-4 w-4 rounded-full object-cover"
                      />
                    ) : (
                      <UserIcon className="h-3.5 w-3.5" />
                    )}
                    <span className="max-w-[120px] truncate">{user.name}</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn-ghost btn-sm text-zinc-500"
                  title="Sign out"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="btn-ghost btn-sm">
                  Sign in
                </Link>
                <Link href="/register" className="btn-accent btn-sm">
                  Create Account
                </Link>
              </>
            )}
          </div>

          {/* Mobile controls */}
          <div className="flex md:hidden items-center gap-1">
            {pendingBooking && pathname !== '/checkout' && (
              <Link
                href="/checkout"
                className="inline-flex items-center gap-1 rounded-md bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-2 py-1 text-xs font-medium text-amber-800 dark:text-amber-200"
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Checkout
              </Link>
            )}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="btn-ghost !p-2"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Toggle navigation menu"
              className="btn-ghost !p-2"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </nav>

        {/* Mobile menu panel */}
        {menuOpen && (
          <div className="md:hidden border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 px-4 py-4 space-y-1.5 shadow-xl">
            <Link
              href="/packages"
              onClick={() => setMenuOpen(false)}
              className={`flex items-center gap-2 ${navLinkClass(pathname.startsWith('/packages'))}`}
            >
              <Compass className="h-4 w-4" />
              Explore Packages
            </Link>
            <Link
              href="/#destinations"
              onClick={() => setMenuOpen(false)}
              className={`flex items-center gap-2 ${navLinkClass(false)}`}
            >
              <MapPin className="h-4 w-4" />
              Destinations
            </Link>
            <Link
              href="/packages?promo_only=1"
              onClick={() => setMenuOpen(false)}
              className={`flex items-center gap-2 ${navLinkClass(false)}`}
            >
              <Sparkles className="h-4 w-4" />
              Special Offers
            </Link>

            <div className="border-t border-zinc-100 dark:border-zinc-800 my-2 pt-2">
              {user ? (
                <>
                  <div className="px-3 py-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                    Signed in as <span className="font-medium text-zinc-900 dark:text-zinc-100">{user.email}</span>
                  </div>
                  {user.is_admin ? (
                    <Link
                      href="/admin"
                      onClick={() => setMenuOpen(false)}
                      className="btn-accent w-full mt-2"
                    >
                      <Shield className="h-4 w-4" />
                      Admin Console
                    </Link>
                  ) : (
                    <>
                      <Link
                        href="/profile"
                        onClick={() => setMenuOpen(false)}
                        className={`flex items-center gap-2 ${navLinkClass(pathname === '/profile')}`}
                      >
                        <Briefcase className="h-4 w-4" />
                        My Bookings & Profile
                      </Link>
                      <Link
                        href="/dashboard"
                        onClick={() => setMenuOpen(false)}
                        className={`flex items-center gap-2 ${navLinkClass(pathname === '/dashboard')}`}
                      >
                        <Compass className="h-4 w-4" />
                        AI Trip Planner
                      </Link>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      handleLogout();
                    }}
                    className="w-full mt-1 flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </>
              ) : (
                <div className="flex flex-col gap-2 pt-1">
                  <Link
                    href="/login"
                    onClick={() => setMenuOpen(false)}
                    className="btn-secondary w-full"
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMenuOpen(false)}
                    className="btn-accent w-full"
                  >
                    Create Account
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Flash alerts */}
      {flashes.length > 0 && (
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 pt-4 space-y-2">
          {flashes.map((f) => (
            <AlertBanner
              key={f.id}
              variant={f.category}
              message={f.message}
              onDismiss={() => dismissFlash(f.id)}
            />
          ))}
        </div>
      )}

      <main
        className={
          isFullWidth
            ? 'flex-1 w-full'
            : 'flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-8'
        }
      >
        {children}
      </main>

      {/* Commercial Multi-Column Footer */}
      <footer className="border-t border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="space-y-3">
              <Link href="/" className="flex items-center gap-2.5">
                <img
                  src="/img/logo-full.png"
                  alt="PackMY"
                  className="h-8 w-8 object-contain rounded-md"
                />
                <span className="text-base font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                  PackMY
                </span>
              </Link>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                Curated Malaysian travel packages, verified local itineraries, transparent pricing in MYR,
                and instant booking confirmation across Peninsular Malaysia and Borneo.
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-100 mb-3">
                Popular Destinations
              </h3>
              <ul className="space-y-2 text-xs text-zinc-500 dark:text-zinc-400">
                {['Penang', 'Langkawi', 'Kuala Lumpur', 'Kota Kinabalu', 'Melaka'].map((dest) => (
                  <li key={dest}>
                    <Link
                      href={`/packages?destination=${encodeURIComponent(dest)}`}
                      className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                    >
                      {dest} Packages
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-100 mb-3">
                Explore & Plan
              </h3>
              <ul className="space-y-2 text-xs text-zinc-500 dark:text-zinc-400">
                <li>
                  <Link href="/packages" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
                    All Travel Packages
                  </Link>
                </li>
                <li>
                  <Link href="/packages?promo_only=1" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
                    Special Promotions
                  </Link>
                </li>
                <li>
                  <Link href="/#faq" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
                    Frequently Asked Questions
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
                    Custom AI Trip Planner
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-100 mb-3">
                Account & Booking
              </h3>
              <ul className="space-y-2 text-xs text-zinc-500 dark:text-zinc-400">
                <li>
                  <Link href="/profile" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
                    My Bookings & Receipts
                  </Link>
                </li>
                <li>
                  <Link href="/checkout" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
                    Checkout
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
                    Sign In
                  </Link>
                </li>
                <li>
                  <Link href="/register" className="hover:text-brand-600 dark:hover:text-brand-400 transition-colors">
                    Create Account
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500 dark:text-zinc-400">
            <span>© {new Date().getFullYear()} PackMY Travel Sdn. Bhd. All rights reserved.</span>
            <span>All prices displayed in Malaysian Ringgit (MYR) · Transparent Taxes & Policies</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
