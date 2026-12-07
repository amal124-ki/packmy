'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Chart from 'chart.js/auto';
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  DollarSign,
  Package,
  Plus,
  Users,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import { formatRM, type BookingRecord } from '@/lib/types';
import { Badge } from '@/components/ui/Badge';
import { PageHeader } from '@/components/ui/PageHeader';

interface AdminOverviewData {
  kpis: {
    total_revenue: number;
    total_bookings: number;
    confirmed_bookings: number;
    pending_bookings: number;
    cancelled_bookings: number;
    total_users: number;
    active_users: number;
    total_packages: number;
    published_packages: number;
    pending_payments: number;
    successful_payments: number;
    failed_payments: number;
  };
  charts: {
    months: string[];
    revenue: number[];
    bookings: number[];
    status_breakdown: {
      confirmed: number;
      pending_payment: number;
      cancelled: number;
    };
  };
  popular_packages: {
    id: number;
    slug: string;
    title: string;
    destination: string;
    effective_price: number;
    is_published: boolean;
    bookings_count: number;
    revenue: number;
  }[];
  recent_bookings: BookingRecord[];
  recent_users: {
    id: number;
    name: string;
    email: string;
    role: string;
    is_active_account: boolean;
    created_at: string;
  }[];
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user, loadingAuth } = useApp();
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  const revenueCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const statusCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (loadingAuth) return;
    if (!user) {
      router.replace('/login?next=/admin');
      return;
    }
    if (!user.is_admin) {
      router.replace('/profile');
      return;
    }
    apiFetch<AdminOverviewData>('/api/admin/overview').then((res) => {
      if (res.ok) setData(res.data);
      setLoading(false);
    });
  }, [user, loadingAuth, router]);

  useEffect(() => {
    if (!data) return;
    const charts: Chart[] = [];

    if (revenueCanvasRef.current) {
      charts.push(
        new Chart(revenueCanvasRef.current, {
          type: 'bar',
          data: {
            labels: data.charts.months,
            datasets: [
              {
                label: 'Revenue (MYR)',
                data: data.charts.revenue,
                backgroundColor: '#0d9488',
                borderRadius: 6,
                yAxisID: 'y',
              },
              {
                label: 'Bookings',
                data: data.charts.bookings,
                type: 'line',
                borderColor: '#f59e0b',
                backgroundColor: '#f59e0b',
                tension: 0.3,
                yAxisID: 'y1',
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom' } },
            scales: {
              y: { beginAtZero: true, title: { display: true, text: 'MYR' } },
              y1: {
                beginAtZero: true,
                position: 'right',
                grid: { drawOnChartArea: false },
                ticks: { stepSize: 1 },
              },
            },
          },
        })
      );
    }

    if (statusCanvasRef.current) {
      const sb = data.charts.status_breakdown;
      charts.push(
        new Chart(statusCanvasRef.current, {
          type: 'doughnut',
          data: {
            labels: ['Confirmed / Completed', 'Pending Payment', 'Cancelled'],
            datasets: [
              {
                data: [sb.confirmed, sb.pending_payment, sb.cancelled],
                backgroundColor: ['#10b981', '#f59e0b', '#ef4444'],
                borderWidth: 0,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom' } },
          },
        })
      );
    }

    return () => charts.forEach((c) => c.destroy());
  }, [data]);

  if (loadingAuth || loading || !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 surface animate-pulse" />
          ))}
        </div>
        <div className="h-80 surface animate-pulse" />
      </div>
    );
  }

  const k = data.kpis;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Business Overview"
        description="Live revenue, bookings, packages, and customer metrics sourced directly from the database."
        actions={
          <>
            <Link href="/admin/packages/new" className="btn-accent btn-sm">
              <Plus className="h-4 w-4" />
              Create Package
            </Link>
            <Link href="/admin/bookings" className="btn-secondary btn-sm">
              Manage Bookings
            </Link>
            <Link href="/admin/users" className="btn-secondary btn-sm">
              Manage Users
            </Link>
          </>
        }
      />

      {/* Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface p-5">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Total Revenue</span>
            <DollarSign className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-bold text-zinc-950 dark:text-zinc-50 mt-2">
            {formatRM(k.total_revenue)}
          </p>
          <p className="text-xs text-zinc-500 mt-1">
            {k.successful_payments} successful payment{k.successful_payments === 1 ? '' : 's'}
          </p>
        </div>

        <div className="surface p-5">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Total Bookings</span>
            <CalendarCheck className="h-4 w-4 text-brand-600" />
          </div>
          <p className="text-2xl font-bold text-zinc-950 dark:text-zinc-50 mt-2">
            {k.total_bookings}
          </p>
          <p className="text-xs text-zinc-500 mt-1">
            {k.confirmed_bookings} confirmed · {k.cancelled_bookings} cancelled
          </p>
        </div>

        <div className="surface p-5">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Registered Travellers</span>
            <Users className="h-4 w-4 text-sky-600" />
          </div>
          <p className="text-2xl font-bold text-zinc-950 dark:text-zinc-50 mt-2">
            {k.total_users}
          </p>
          <p className="text-xs text-zinc-500 mt-1">{k.active_users} active accounts</p>
        </div>

        <div className="surface p-5">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Available Packages</span>
            <Package className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="text-2xl font-bold text-zinc-950 dark:text-zinc-50 mt-2">
            {k.published_packages}{' '}
            <span className="text-sm font-normal text-zinc-400">/ {k.total_packages}</span>
          </p>
          <p className="text-xs text-zinc-500 mt-1">Published on storefront</p>
        </div>
      </div>

      {/* Payment Status Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="surface p-4 flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-zinc-500">Successful Payments</p>
            <p className="text-lg font-bold text-zinc-950 dark:text-zinc-50">
              {k.successful_payments}
            </p>
          </div>
        </div>
        <div className="surface p-4 flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-zinc-500">Pending Payments</p>
            <p className="text-lg font-bold text-zinc-950 dark:text-zinc-50">
              {k.pending_payments}
            </p>
          </div>
        </div>
        <div className="surface p-4 flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-red-50 dark:bg-red-950/60 text-red-600 flex items-center justify-center">
            <XCircle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs text-zinc-500">Cancelled Bookings</p>
            <p className="text-lg font-bold text-zinc-950 dark:text-zinc-50">
              {k.cancelled_bookings}
            </p>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 surface p-5">
          <h2 className="text-sm font-bold text-zinc-950 dark:text-zinc-50 mb-4">
            Revenue & Bookings (Last 6 Months)
          </h2>
          <div className="h-64">
            <canvas ref={revenueCanvasRef} />
          </div>
        </div>

        <div className="lg:col-span-4 surface p-5">
          <h2 className="text-sm font-bold text-zinc-950 dark:text-zinc-50 mb-4">
            Booking Status Distribution
          </h2>
          <div className="h-64">
            <canvas ref={statusCanvasRef} />
          </div>
        </div>
      </div>

      {/* Popular Packages + Recent Users */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 surface overflow-hidden">
          <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
            <h2 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
              Popular Travel Packages
            </h2>
            <Link
              href="/admin/packages"
              className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline"
            >
              Manage all
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="th">Package</th>
                  <th className="th">Price</th>
                  <th className="th">Bookings</th>
                  <th className="th">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {data.popular_packages.map((p) => (
                  <tr key={p.id}>
                    <td className="td">
                      <Link
                        href={`/admin/packages/${p.id}/edit`}
                        className="font-semibold text-zinc-900 dark:text-zinc-100 hover:text-brand-600"
                      >
                        {p.title}
                      </Link>
                      <p className="text-xs text-zinc-500">{p.destination}</p>
                    </td>
                    <td className="td text-xs">{formatRM(p.effective_price)}</td>
                    <td className="td font-semibold">{p.bookings_count}</td>
                    <td className="td font-semibold text-emerald-700 dark:text-emerald-400">
                      {formatRM(p.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 surface overflow-hidden">
          <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
            <h2 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
              Recent User Registrations
            </h2>
            <Link
              href="/admin/users"
              className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline"
            >
              View users
            </Link>
          </div>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {data.recent_users.map((u) => (
              <div key={u.id} className="px-5 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                    {u.name}
                  </p>
                  <p className="text-xs text-zinc-500 truncate">{u.email}</p>
                </div>
                <div className="text-right shrink-0">
                  <Badge variant={u.role === 'admin' ? 'brand' : 'neutral'}>{u.role}</Badge>
                  <p className="text-[11px] text-zinc-400 mt-0.5">{u.created_at}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Bookings */}
      <div className="surface overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
          <h2 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">Recent Bookings</h2>
          <Link
            href="/admin/bookings"
            className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline"
          >
            View all bookings
          </Link>
        </div>
        {data.recent_bookings.length === 0 ? (
          <p className="p-6 text-sm text-zinc-500">No bookings recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="th">Reference</th>
                  <th className="th">Customer</th>
                  <th className="th">Package</th>
                  <th className="th">Travel Date</th>
                  <th className="th">Total</th>
                  <th className="th">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {data.recent_bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="td font-mono text-xs font-semibold">{b.reference}</td>
                    <td className="td">
                      <p className="font-medium text-zinc-900 dark:text-zinc-100">
                        {b.customer_name}
                      </p>
                      <p className="text-xs text-zinc-500">{b.customer_email}</p>
                    </td>
                    <td className="td max-w-[200px] truncate">{b.package_title}</td>
                    <td className="td text-xs">{b.travel_date_display}</td>
                    <td className="td font-semibold">{formatRM(b.total_amount)}</td>
                    <td className="td">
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
