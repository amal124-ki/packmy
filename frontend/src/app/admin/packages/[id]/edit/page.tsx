'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import type { PackageDetailItem } from '@/lib/types';
import { PageHeader } from '@/components/ui/PageHeader';
import { PackageForm } from '@/components/PackageForm';
import { AlertBanner } from '@/components/ui/AlertBanner';

export default function AdminEditPackagePage() {
  const params = useParams();
  const router = useRouter();
  const { user, loadingAuth } = useApp();
  const id = String(params.id || '');

  const [pkg, setPkg] = useState<PackageDetailItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (loadingAuth) return;
    if (!user) {
      router.replace(`/login?next=/admin/packages/${id}/edit`);
      return;
    }
    if (!user.is_admin) {
      router.replace('/profile');
      return;
    }
    apiFetch<{ package: PackageDetailItem }>(`/api/admin/packages/${id}`).then((res) => {
      if (res.ok) setPkg(res.data.package);
      else setError(res.error || 'Package not found.');
      setLoading(false);
    });
  }, [user, loadingAuth, router, id]);

  if (loadingAuth || loading) return <div className="h-80 surface animate-pulse" />;
  if (error || !pkg) return <AlertBanner variant="error" message={error || 'Package not found.'} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Edit: ${pkg.title}`}
        description="Update pricing, promotional rates, departure slots, inclusions, and itinerary."
        backHref="/admin/packages"
        backLabel="Back to Packages"
      />
      <PackageForm initial={pkg} />
    </div>
  );
}
