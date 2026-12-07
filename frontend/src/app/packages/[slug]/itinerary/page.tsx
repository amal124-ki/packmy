'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Bus,
  Clock,
  MapPin,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { formatRMWhole, type PackageDetailItem } from '@/lib/types';
import { AlertBanner } from '@/components/ui/AlertBanner';

export default function PackageItineraryPage() {
  const params = useParams();
  const slug = String(params.slug || '');
  const [pkg, setPkg] = useState<PackageDetailItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch<{ package: PackageDetailItem }>(`/api/packages/${encodeURIComponent(slug)}`).then(
      (res) => {
        if (res.ok) {
          setPkg(res.data.package);
        } else {
          setError(res.error || 'Itinerary not found.');
        }
        setLoading(false);
      }
    );
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 space-y-4">
        <div className="h-32 rounded-xl bg-zinc-200/70 dark:bg-zinc-800/70 animate-pulse" />
        <div className="h-64 rounded-xl bg-zinc-200/70 dark:bg-zinc-800/70 animate-pulse" />
      </div>
    );
  }

  if (error || !pkg) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <AlertBanner variant="error" message={error || 'Itinerary not found.'} />
        <Link href="/packages" className="btn-secondary mt-4">
          <ArrowLeft className="h-4 w-4" />
          Back to Packages
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full pb-20">
      {/* Header Banner */}
      <div className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
          <Link
            href={`/packages/${pkg.slug}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 mb-3"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Package Details
          </Link>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-brand-600 dark:text-brand-400 font-semibold mb-1.5">
                <MapPin className="h-3.5 w-3.5" />
                <span>{pkg.destination}</span>
                <span>·</span>
                <span>
                  {pkg.duration_days} Days / {pkg.duration_nights} Nights
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
                {pkg.title} — Full Itinerary
              </h1>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                Complete day-by-day schedule including timings, meals, transport, and optional experiences.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="text-right">
                <p className="text-[11px] uppercase tracking-wider text-zinc-400">From</p>
                <p className="text-xl font-bold text-zinc-950 dark:text-zinc-50">
                  {formatRMWhole(pkg.effective_price)}
                </p>
              </div>
              <Link href={`/packages/${pkg.slug}`} className="btn-accent">
                Select Dates & Book
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Quick Day Jump Pills */}
          {pkg.itinerary_days.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pt-5 mt-5 border-t border-zinc-100 dark:border-zinc-800">
              {pkg.itinerary_days.map((day) => (
                <a
                  key={day.day_number}
                  href={`#day-${day.day_number}`}
                  className="px-3 py-1.5 rounded-full text-xs font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 hover:bg-brand-50 hover:text-brand-700 dark:hover:bg-brand-950/60 dark:hover:text-brand-300 shrink-0 transition-colors"
                >
                  Day {day.day_number}: {day.title.split(' ')[0]}...
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Day-by-Day Timeline */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-10 space-y-10">
        {pkg.itinerary_days.map((day) => (
          <section
            key={day.day_number}
            id={`day-${day.day_number}`}
            className="surface overflow-hidden scroll-mt-24"
          >
            <div className="grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-4 relative min-h-[200px] bg-zinc-100 dark:bg-zinc-800">
                <img
                  src={day.image_url || pkg.hero_image}
                  alt={`Day ${day.day_number} - ${day.title}`}
                  className="h-full w-full object-cover"
                />
                <div className="absolute top-3 left-3">
                  <span className="inline-flex items-center rounded-lg bg-zinc-950/85 text-white px-3 py-1 text-xs font-bold">
                    Day {day.day_number}
                  </span>
                </div>
              </div>

              <div className="md:col-span-8 p-6">
                <h2 className="text-xl font-bold text-zinc-950 dark:text-zinc-50">
                  Day {day.day_number} — {day.title}
                </h2>
                {day.summary && (
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1.5 leading-relaxed">
                    {day.summary}
                  </p>
                )}

                <div className="flex flex-wrap gap-3 mt-4 pb-4 border-b border-zinc-100 dark:border-zinc-800 text-xs">
                  {day.meals && (
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-zinc-100 dark:bg-zinc-800 px-2.5 py-1 text-zinc-700 dark:text-zinc-300">
                      <Utensils className="h-3.5 w-3.5 text-brand-600" />
                      <strong>Meals:</strong> {day.meals}
                    </span>
                  )}
                  {day.transport && (
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-zinc-100 dark:bg-zinc-800 px-2.5 py-1 text-zinc-700 dark:text-zinc-300">
                      <Bus className="h-3.5 w-3.5 text-brand-600" />
                      <strong>Transport:</strong> {day.transport}
                    </span>
                  )}
                </div>

                {/* Timed Activities */}
                <div className="mt-5 space-y-4 relative before:absolute before:left-[19px] before:top-2 before:bottom-2 before:w-px before:bg-zinc-200 dark:before:bg-zinc-800">
                  {day.activities.map((act, idx) => (
                    <div key={idx} className="relative pl-11">
                      <div className="absolute left-2.5 top-1 h-3 w-3 rounded-full bg-brand-600 ring-4 ring-white dark:ring-zinc-900" />
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-brand-700 dark:text-brand-400">
                          {act.time}
                        </span>
                        <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                          {act.title}
                        </h3>
                        {act.duration && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-zinc-500 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded">
                            <Clock className="h-3 w-3" />
                            {act.duration}
                          </span>
                        )}
                      </div>
                      {act.description && (
                        <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed">
                          {act.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                {/* Optional Activities */}
                {day.optional_activities && day.optional_activities.length > 0 && (
                  <div className="mt-6 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                    <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5 mb-2.5">
                      <Sparkles className="h-3.5 w-3.5 text-brand-600" />
                      Optional Add-On Experiences
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {day.optional_activities.map((opt) => (
                        <div
                          key={opt.title}
                          className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/40 p-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                              {opt.title}
                            </span>
                            <span className="font-bold text-brand-700 dark:text-brand-400 shrink-0">
                              +{formatRMWhole(opt.price)}
                            </span>
                          </div>
                          <p className="text-zinc-500 mt-1">{opt.description}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>
        ))}

        {/* Bottom CTA */}
        <div className="rounded-2xl bg-zinc-950 text-white p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold">Ready to reserve {pkg.title}?</h2>
            <p className="text-xs text-zinc-400 mt-1">
              Select your preferred travel date, traveller count, and optional experiences on the package page.
            </p>
          </div>
          <Link href={`/packages/${pkg.slug}`} className="btn-accent shrink-0">
            Proceed to Date Selection
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
