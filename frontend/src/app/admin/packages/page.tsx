'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import { formatRMWhole, type PackageCardItem } from '@/lib/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

export default function AdminPackagesPage() {
  const router = useRouter();
  const { user, loadingAuth, flash } = useApp();

  const [packages, setPackages] = useState<PackageCardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [deleteTarget, setDeleteTarget] = useState<PackageCardItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadPackages = useCallback(async () => {
    setLoading(true);
    const res = await apiFetch<{ packages: PackageCardItem[] }>('/api/admin/packages');
    if (res.ok) setPackages(res.data.packages || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    if (loadingAuth) return;
    if (!user) {
      router.replace('/login?next=/admin/packages');
      return;
    }
    if (!user.is_admin) {
      router.replace('/profile');
      return;
    }
    loadPackages();
  }, [user, loadingAuth, router, loadPackages]);

  async function togglePublish(pkg: PackageCardItem) {
    const res = await apiFetch<{ is_published: boolean; message?: string }>(
      `/api/admin/packages/${pkg.id}/toggle-publish`,
      { method: 'POST' }
    );
    if (!res.ok) {
      flash(res.error || 'Could not update package status.', 'error');
      return;
    }
    setPackages((prev) =>
      prev.map((p) => (p.id === pkg.id ? { ...p, is_published: res.data.is_published } : p))
    );
    flash(res.data.message || 'Status updated.', 'success');
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await apiFetch<{ message?: string; unpublished?: boolean }>(
      `/api/admin/packages/${deleteTarget.id}`,
      { method: 'DELETE' }
    );
    setDeleting(false);
    setDeleteTarget(null);
    if (!res.ok) {
      flash(res.error || 'Could not delete package.', 'error');
      return;
    }
    flash(res.data.message || 'Package deleted.', 'info');
    loadPackages();
  }

  const filtered = packages.filter((p) => {
    if (statusFilter === 'published' && !p.is_published) return false;
    if (statusFilter === 'draft' && p.is_published) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      if (!`${p.title} ${p.destination} ${p.category}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Travel Packages"
        description="Create, edit, publish, set promotional pricing, and manage itineraries and departure dates."
        actions={
          <Link href="/admin/packages/new" className="btn-accent btn-sm">
            <Plus className="h-4 w-4" />
            Create Package
          </Link>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            className="input pl-9"
            placeholder="Search by title, destination, category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          className="input sm:w-44"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'published' | 'draft')}
        >
          <option value="all">All Statuses</option>
          <option value="published">Published Only</option>
          <option value="draft">Unpublished / Draft</option>
        </select>
      </div>

      <div className="surface overflow-hidden">
        {loading ? (
          <div className="p-8 text-sm text-zinc-500">Loading packages...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="th">Package</th>
                  <th className="th">Duration</th>
                  <th className="th">Pricing</th>
                  <th className="th">Dates / Capacity</th>
                  <th className="th">Status</th>
                  <th className="th text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {filtered.map((p) => (
                  <tr key={p.id}>
                    <td className="td">
                      <div className="flex items-center gap-3">
                        <img
                          src={p.hero_image || '/img/bg.jpg'}
                          alt={p.title}
                          className="h-12 w-16 rounded-md object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="font-semibold text-zinc-950 dark:text-zinc-50 truncate max-w-[240px]">
                            {p.title}
                          </p>
                          <p className="text-xs text-zinc-500">
                            {p.destination} · {p.category}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="td text-xs">
                      {p.duration_days}D / {p.duration_nights}N
                    </td>
                    <td className="td">
                      <p className="font-semibold text-zinc-950 dark:text-zinc-50">
                        {formatRMWhole(p.effective_price)}
                      </p>
                      {p.promo_price && p.promo_price < p.price_per_person && (
                        <p className="text-xs text-zinc-400 line-through">
                          {formatRMWhole(p.price_per_person)}
                        </p>
                      )}
                    </td>
                    <td className="td text-xs text-zinc-500">
                      <p>{p.available_dates_count} upcoming date(s)</p>
                      <p>Max {p.capacity} / departure</p>
                    </td>
                    <td className="td">
                      <Badge variant={p.is_published ? 'success' : 'neutral'} dot>
                        {p.is_published ? 'Published' : 'Unpublished'}
                      </Badge>
                    </td>
                    <td className="td">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => togglePublish(p)}
                          title={p.is_published ? 'Unpublish' : 'Publish'}
                          className="btn-secondary btn-sm !p-2"
                        >
                          {p.is_published ? (
                            <EyeOff className="h-3.5 w-3.5" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <Link
                          href={`/admin/packages/${p.id}/edit`}
                          className="btn-secondary btn-sm"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          className="btn-danger btn-sm !p-2"
                          title="Delete package"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.title}"?`}
        description="If this package has existing customer bookings, it will be unpublished instead of permanently deleted to preserve booking history."
        confirmLabel="Confirm Delete"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
