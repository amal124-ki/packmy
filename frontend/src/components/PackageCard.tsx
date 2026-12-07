'use client';

import React from 'react';
import Link from 'next/link';
import { Calendar, Check, Clock, MapPin, Scale, Star } from 'lucide-react';
import { formatRMWhole, type PackageCardItem } from '@/lib/types';

export function PackageCard({
  pkg,
  comparing = false,
  onToggleCompare,
}: {
  pkg: PackageCardItem;
  comparing?: boolean;
  onToggleCompare?: (pkg: PackageCardItem) => void;
}) {
  const hasPromo = pkg.promo_price !== null && pkg.promo_price < pkg.price_per_person;

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-card hover:shadow-md hover:border-zinc-300 dark:hover:border-zinc-700 transition-all duration-200">
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-zinc-100 dark:bg-zinc-800">
        <Link href={`/packages/${pkg.slug}`} className="block h-full w-full">
          <img
            src={pkg.hero_image || '/img/bg.jpg'}
            alt={pkg.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>

        {/* Top badges */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-md bg-zinc-950/75 backdrop-blur-sm px-2.5 py-1 text-xs font-medium text-white">
            <MapPin className="h-3 w-3 text-brand-400" />
            {pkg.destination}
          </span>
          {hasPromo && pkg.discount_pct > 0 && (
            <span className="inline-flex items-center rounded-md bg-rose-600 px-2 py-1 text-xs font-semibold text-white">
              Save {pkg.discount_pct}%
            </span>
          )}
        </div>

        {/* Duration pill */}
        <div className="absolute bottom-3 left-3">
          <span className="inline-flex items-center gap-1 rounded-md bg-white/95 dark:bg-zinc-900/95 px-2.5 py-1 text-xs font-medium text-zinc-800 dark:text-zinc-200 shadow-sm">
            <Clock className="h-3 w-3 text-brand-600 dark:text-brand-400" />
            {pkg.duration_days}D / {pkg.duration_nights}N
          </span>
        </div>

        {/* Optional compare button */}
        {onToggleCompare && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              onToggleCompare(pkg);
            }}
            className={`absolute top-3 right-3 inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium backdrop-blur-sm transition-colors ${
              comparing
                ? 'bg-brand-600 text-white'
                : 'bg-white/90 text-zinc-700 hover:bg-white dark:bg-zinc-900/90 dark:text-zinc-200'
            }`}
            title={comparing ? 'Remove from comparison' : 'Compare package'}
          >
            {comparing ? <Check className="h-3 w-3" /> : <Scale className="h-3 w-3" />}
            <span>{comparing ? 'Comparing' : 'Compare'}</span>
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400 mb-1.5">
          <span className="font-medium text-brand-700 dark:text-brand-400">{pkg.category}</span>
          {pkg.avg_rating !== null ? (
            <span className="inline-flex items-center gap-1 font-medium text-zinc-800 dark:text-zinc-200">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {pkg.avg_rating.toFixed(1)}
              <span className="text-zinc-400 font-normal">({pkg.review_count})</span>
            </span>
          ) : (
            <span className="text-zinc-400">New listing</span>
          )}
        </div>

        <Link href={`/packages/${pkg.slug}`} className="group/title">
          <h3 className="text-base font-semibold text-zinc-950 dark:text-zinc-50 leading-snug line-clamp-2 group-hover/title:text-brand-600 dark:group-hover/title:text-brand-400 transition-colors">
            {pkg.title}
          </h3>
        </Link>

        {pkg.subtitle && (
          <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
            {pkg.subtitle}
          </p>
        )}

        {pkg.next_available_date && (
          <div className="mt-3 flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            <Calendar className="h-3.5 w-3.5 text-zinc-400" />
            <span>
              Next departure:{' '}
              <span className="font-medium text-zinc-700 dark:text-zinc-300">
                {new Date(pkg.next_available_date + 'T00:00:00').toLocaleDateString('en-MY', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </span>
            </span>
          </div>
        )}

        <div className="mt-auto pt-4 mt-4 border-t border-zinc-100 dark:border-zinc-800 flex items-end justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-zinc-400">From per person</p>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold text-zinc-950 dark:text-zinc-50">
                {formatRMWhole(pkg.effective_price)}
              </span>
              {hasPromo && (
                <span className="text-xs text-zinc-400 line-through">
                  {formatRMWhole(pkg.price_per_person)}
                </span>
              )}
            </div>
          </div>

          <Link href={`/packages/${pkg.slug}`} className="btn-accent btn-sm">
            View Details
          </Link>
        </div>
      </div>
    </article>
  );
}
