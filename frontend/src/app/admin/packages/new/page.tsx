'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useApp } from '@/context/AppContext';
import { PageHeader } from '@/components/ui/PageHeader';
import { PackageForm } from '@/components/PackageForm';

export default function AdminNewPackagePage() {
  const router = useRouter();
  const { user, loadingAuth } = useApp();

  useEffect(() => {
    if (loadingAuth) return;
    if (!user) router.replace('/login?next=/admin/packages/new');
    else if (!user.is_admin) router.replace('/profile');
  }, [user, loadingAuth, router]);

  if (loadingAuth || !user?.is_admin) return null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Create Travel Package"
        description="Add a new curated travel package with pricing, images, departure dates, and day-by-day itinerary."
        backHref="/admin/packages"
        backLabel="Back to Packages"
      />
      <PackageForm />
    </div>
  );
}
