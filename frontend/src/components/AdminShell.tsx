'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ArrowUpRight,
  CalendarCheck,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Package,
  SlidersHorizontal,
  Sun,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { apiFetch } from '@/lib/api';
import { AlertBanner } from '@/components/ui/AlertBanner';

const NAV_SECTIONS = [
  {
    label: 'Dashboard',
    items: [{ href: '/admin', label: 'Business Overview', icon: LayoutDashboard, exact: true }],
  },
  {
    label: 'Commerce',
    items: [
      { href: '/admin/packages', label: 'Travel Packages', icon: Package, exact: false },
      { href: '/admin/bookings', label: 'Bookings & Payments', icon: CalendarCheck, exact: false },
      { href: '/admin/users', label: 'Users', icon: Users, exact: false },
    ],
  },
  {
    label: 'Directory & AI',
    items: [
      { href: '/admin/assets', label: 'Travel Assets', icon: MapPin, exact: false },
      { href: '/admin/settings', label: 'ALNS Parameters', icon: SlidersHorizontal, exact: false },
    ],
  },
  {
    label: 'Account',
    items: [{ href: '/admin/profile', label: 'Admin Profile', icon: UserCog, exact: false }],
  },
];

function getBreadcrumb(pathname: string) {
  if (pathname === '/admin') return 'Business Overview';
  if (pathname === '/admin/packages/new') return 'Travel Packages / Create Package';
  if (pathname.startsWith('/admin/packages/') && pathname.endsWith('/edit')) {
    return 'Travel Packages / Edit Package';
  }
  if (pathname.startsWith('/admin/packages')) return 'Travel Packages';
  if (pathname.startsWith('/admin/bookings')) return 'Bookings & Payments';
  if (pathname === '/admin/assets/new') return 'Travel Assets / New Asset';
  if (pathname.startsWith('/admin/assets/') && pathname.endsWith('/edit')) {
    return 'Travel Assets / Edit Asset';
  }
  if (pathname.startsWith('/admin/assets')) return 'Travel Assets';
  if (pathname.startsWith('/admin/users')) return 'Users';
  if (pathname.startsWith('/admin/settings')) return 'ALNS Parameters';
  if (pathname.startsWith('/admin/profile')) return 'Admin Profile';
  return 'Admin';
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { user, setUser, flashes, flash, dismissFlash, clearFlashes, theme, toggleTheme } =
    useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    clearFlashes();
    await apiFetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    flash('You have signed out.', 'info');
    router.push('/');
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-zinc-950 text-zinc-100 border-r border-zinc-800">
      <div className="h-16 px-4 flex items-center justify-between border-b border-zinc-800">
        <Link href="/admin" className="flex items-center gap-2.5">
          <img
            src="/img/logo-full.png"
            alt="PackMY"
            className="h-8 w-8 object-contain rounded-md bg-white p-0.5"
          />
          <div className="leading-tight">
            <span className="block text-sm font-bold tracking-tight text-white">PackMY</span>
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-brand-400">
              Admin Workspace
            </span>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close sidebar"
          className="lg:hidden rounded-md p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        {NAV_SECTIONS.map((section) => (
          <div key={section.label}>
            <p className="px-2.5 mb-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              {section.label}
            </p>
            <div className="space-y-1">
              {section.items.map((item) => {
                const Icon = item.icon;
                const active = item.exact
                  ? pathname === item.href
                  : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-brand-600 text-white shadow-sm'
                        : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 ${active ? 'text-white' : 'text-zinc-500'}`}
                    />
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-zinc-800 p-3 space-y-2">
        <Link
          href="/"
          className="flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-zinc-400 hover:bg-zinc-900 hover:text-white transition-colors"
        >
          <span>View Customer Storefront</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>

        {user && (
          <div className="flex items-center justify-between gap-2 rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              {user.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user.name}
                  className="h-7 w-7 rounded-full object-cover shrink-0"
                />
              ) : (
                <div className="h-7 w-7 rounded-full bg-brand-600/20 text-brand-400 flex items-center justify-center text-xs font-semibold shrink-0">
                  {user.name.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-medium text-zinc-100 truncate">{user.name}</p>
                <p className="text-[11px] text-zinc-400 truncate">{user.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="rounded p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-zinc-50 dark:bg-zinc-950">
      <aside className="hidden lg:block w-64 shrink-0 fixed inset-y-0 left-0 z-30">
        {sidebarContent}
      </aside>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-zinc-950/60 backdrop-blur-[1px]"
          onClick={() => setSidebarOpen(false)}
        >
          <div className="w-64 h-full" onClick={(e) => e.stopPropagation()}>
            {sidebarContent}
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        <header className="sticky top-0 z-20 h-16 border-b border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden btn-ghost !p-1.5"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-zinc-400 dark:text-zinc-500 hidden sm:inline">Admin</span>
              <span className="text-zinc-300 dark:text-zinc-700 hidden sm:inline">/</span>
              <span className="font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                {getBreadcrumb(pathname)}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/admin/packages/new" className="btn-accent btn-sm hidden sm:inline-flex">
              New Package
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="btn-ghost !p-2"
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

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

        <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
