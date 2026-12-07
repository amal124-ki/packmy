'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BedDouble,
  Bus,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Info,
  MapPin,
  ShieldCheck,
  Star,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import {
  formatRM,
  formatRMWhole,
  type CheckoutQuote,
  type OptionalActivity,
  type PackageCardItem,
  type PackageDetailItem,
} from '@/lib/types';
import { PackageCard } from '@/components/PackageCard';
import { AlertBanner } from '@/components/ui/AlertBanner';

interface PackageDetailResponse {
  package: PackageDetailItem;
  related_packages: PackageCardItem[];
  can_review: boolean;
}

export default function PackageDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const slug = String(params.slug || '');
  const { setPendingBooking } = useApp();

  const [pkg, setPkg] = useState<PackageDetailItem | null>(null);
  const [related, setRelated] = useState<PackageCardItem[]>([]);
  const [canReview, setCanReview] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeImage, setActiveImage] = useState('');

  // Booking selection state
  const [selectedDateId, setSelectedDateId] = useState<number | null>(null);
  const [travellers, setTravellers] = useState(2);
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [quote, setQuote] = useState<CheckoutQuote | null>(null);
  const [quoteError, setQuoteError] = useState('');
  const [quoting, setQuoting] = useState(false);

  // Review form state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState('');

  const loadPackage = useCallback(async () => {
    setLoading(true);
    const res = await apiFetch<PackageDetailResponse>(`/api/packages/${encodeURIComponent(slug)}`);
    if (!res.ok) {
      setError(res.error || 'Travel package not found.');
      setLoading(false);
      return;
    }
    const p = res.data.package;
    setPkg(p);
    setRelated(res.data.related_packages || []);
    setCanReview(Boolean(res.data.can_review));
    setActiveImage(p.gallery[0] || p.hero_image);
    const firstAvailable = p.dates.find((d) => d.remaining_slots > 0);
    if (firstAvailable) {
      setSelectedDateId(firstAvailable.id);
    }
    setLoading(false);
  }, [slug]);

  useEffect(() => {
    if (slug) loadPackage();
  }, [slug, loadPackage]);

  const allOptionalActivities = useMemo(() => {
    if (!pkg) return [] as OptionalActivity[];
    const items: OptionalActivity[] = [];
    for (const day of pkg.itinerary_days || []) {
      for (const opt of day.optional_activities || []) {
        if (!items.some((i) => i.title === opt.title)) {
          items.push(opt);
        }
      }
    }
    return items;
  }, [pkg]);

  // Fetch authoritative server-side quote whenever options change
  useEffect(() => {
    if (!pkg) return;
    let cancelled = false;
    setQuoting(true);
    setQuoteError('');
    apiFetch<{ quote: CheckoutQuote }>('/api/checkout/quote', {
      method: 'POST',
      body: JSON.stringify({
        package_id: pkg.id,
        package_date_id: selectedDateId,
        travellers,
        optional_addons: selectedAddons,
        promo_code: appliedPromo,
      }),
    }).then((res) => {
      if (cancelled) return;
      setQuoting(false);
      if (res.ok) {
        setQuote(res.data.quote);
      } else {
        setQuoteError(res.error || 'Could not calculate price.');
      }
    });
    return () => {
      cancelled = true;
    };
  }, [pkg, selectedDateId, travellers, selectedAddons, appliedPromo]);

  function toggleAddon(title: string) {
    setSelectedAddons((prev) =>
      prev.includes(title) ? prev.filter((t) => t !== title) : [...prev, title]
    );
  }

  function handleBookNow() {
    if (!pkg) return;
    const chosenDate = pkg.dates.find((d) => d.id === selectedDateId);
    if (!chosenDate) {
      setQuoteError('Please select an available departure date to continue.');
      return;
    }
    const chosenAddons = allOptionalActivities
      .filter((a) => selectedAddons.includes(a.title))
      .map((a) => ({ title: a.title, price: a.price }));

    const idemKey = `bk-${pkg.id}-${chosenDate.id}-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}`;

    setPendingBooking({
      package_id: pkg.id,
      package_slug: pkg.slug,
      package_title: pkg.title,
      package_destination: pkg.destination,
      package_image: pkg.hero_image,
      duration_days: pkg.duration_days,
      duration_nights: pkg.duration_nights,
      package_date_id: chosenDate.id,
      travel_date: chosenDate.start_date,
      travellers,
      optional_addons: chosenAddons,
      promo_code: appliedPromo,
      idempotency_key: idemKey,
    });

    router.push('/checkout');
  }

  async function handleSubmitReview(e: React.FormEvent) {
    e.preventDefault();
    if (!pkg) return;
    setReviewSubmitting(true);
    setReviewFeedback('');
    const res = await apiFetch<{ message?: string }>(`/api/packages/${pkg.id}/reviews`, {
      method: 'POST',
      body: JSON.stringify({
        rating: reviewRating,
        title: reviewTitle,
        comment: reviewComment,
      }),
    });
    setReviewSubmitting(false);
    if (!res.ok) {
      setReviewFeedback(res.error || 'Unable to submit review.');
      return;
    }
    setReviewTitle('');
    setReviewComment('');
    loadPackage();
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="h-96 rounded-2xl bg-zinc-200/70 dark:bg-zinc-800/70 animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 h-64 rounded-xl bg-zinc-200/70 dark:bg-zinc-800/70 animate-pulse" />
          <div className="lg:col-span-4 h-64 rounded-xl bg-zinc-200/70 dark:bg-zinc-800/70 animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !pkg) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <AlertBanner variant="error" message={error || 'Package not found.'} />
        <Link href="/packages" className="btn-secondary mt-4">
          <ArrowLeft className="h-4 w-4" />
          Back to All Packages
        </Link>
      </div>
    );
  }

  const hasPromo = pkg.promo_price !== null && pkg.promo_price < pkg.price_per_person;
  const selectedDateObj = pkg.dates.find((d) => d.id === selectedDateId);
  const maxTravellers = selectedDateObj ? Math.min(selectedDateObj.remaining_slots, pkg.capacity) : pkg.capacity;

  return (
    <div className="w-full pb-16">
      {/* Top Breadcrumb */}
      <div className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4 text-xs text-zinc-500">
          <div className="flex items-center gap-2 truncate">
            <Link href="/" className="hover:text-zinc-900 dark:hover:text-zinc-100">
              Home
            </Link>
            <span>/</span>
            <Link href="/packages" className="hover:text-zinc-900 dark:hover:text-zinc-100">
              Packages
            </Link>
            <span>/</span>
            <span className="text-zinc-900 dark:text-zinc-100 font-medium truncate">
              {pkg.title}
            </span>
          </div>
          <Link
            href={`/packages/${pkg.slug}/itinerary`}
            className="text-brand-600 dark:text-brand-400 font-semibold hover:underline shrink-0"
          >
            View Full Itinerary
          </Link>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
        {/* Title Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-brand-50 dark:bg-brand-950/60 text-brand-700 dark:text-brand-300 px-2.5 py-0.5 text-xs font-semibold">
                <MapPin className="h-3 w-3" />
                {pkg.destination}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 px-2.5 py-0.5 text-xs font-medium">
                <Clock className="h-3 w-3" />
                {pkg.duration_days} Days / {pkg.duration_nights} Nights
              </span>
              <span className="text-xs font-medium text-zinc-500">{pkg.category}</span>
              {hasPromo && pkg.discount_pct > 0 && (
                <span className="rounded-md bg-rose-600 text-white px-2 py-0.5 text-xs font-semibold">
                  Save {pkg.discount_pct}%
                </span>
              )}
            </div>
            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
              {pkg.title}
            </h1>
            {pkg.subtitle && (
              <p className="mt-1.5 text-sm sm:text-base text-zinc-600 dark:text-zinc-400 max-w-3xl">
                {pkg.subtitle}
              </p>
            )}
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {pkg.avg_rating !== null ? (
              <div className="flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                <span className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
                  {pkg.avg_rating.toFixed(1)}
                </span>
                <span className="text-xs text-zinc-500">
                  ({pkg.review_count} {pkg.review_count === 1 ? 'review' : 'reviews'})
                </span>
              </div>
            ) : (
              <span className="text-xs text-zinc-500">No reviews yet</span>
            )}
          </div>
        </div>

        {/* Hero Gallery */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-8">
          <div className="lg:col-span-9 relative aspect-[16/9] rounded-2xl overflow-hidden bg-zinc-200 dark:bg-zinc-800">
            <img
              src={activeImage || pkg.hero_image}
              alt={pkg.title}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="lg:col-span-3 flex lg:flex-col gap-3 overflow-x-auto lg:overflow-visible">
            {(pkg.gallery || [pkg.hero_image]).map((imgUrl, idx) => (
              <button
                key={`${imgUrl}-${idx}`}
                type="button"
                onClick={() => setActiveImage(imgUrl)}
                className={`relative aspect-[16/10] w-36 lg:w-full shrink-0 rounded-xl overflow-hidden border-2 transition-all ${
                  activeImage === imgUrl
                    ? 'border-brand-600 ring-2 ring-brand-500/20'
                    : 'border-transparent opacity-80 hover:opacity-100'
                }`}
              >
                <img src={imgUrl} alt={`${pkg.title} photo ${idx + 1}`} className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        </div>

        {/* Two-Column Detail + Sticky Booking Calculator */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: Complete Package Details */}
          <div className="lg:col-span-8 space-y-8">
            {/* Overview */}
            <section className="surface p-6">
              <h2 className="text-lg font-bold text-zinc-950 dark:text-zinc-50 mb-3">
                Package Overview
              </h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
                {pkg.description}
              </p>

              {pkg.highlights.length > 0 && (
                <div className="mt-6 pt-5 border-t border-zinc-100 dark:border-zinc-800">
                  <h3 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 mb-3">
                    Package Highlights
                  </h3>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {pkg.highlights.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2 text-sm text-zinc-700 dark:text-zinc-300"
                      >
                        <CheckCircle2 className="h-4 w-4 text-brand-600 dark:text-brand-400 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>

            {/* Day-by-Day Itinerary Summary + Dedicated Page Link */}
            <section className="surface p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
                <div>
                  <h2 className="text-lg font-bold text-zinc-950 dark:text-zinc-50">
                    Day-by-Day Itinerary
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    {pkg.duration_days} days planned with timings, meals, and transport details.
                  </p>
                </div>
                <Link
                  href={`/packages/${pkg.slug}/itinerary`}
                  className="btn-secondary btn-sm"
                >
                  Open Detailed Itinerary
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <div className="space-y-4">
                {(pkg.itinerary_days || []).map((day) => (
                  <div
                    key={day.day_number}
                    className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 bg-zinc-50/50 dark:bg-zinc-950/40"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                      <span className="inline-flex items-center rounded-md bg-brand-600 text-white px-2 py-0.5 text-xs font-semibold">
                        Day {day.day_number}
                      </span>
                      {day.meals && (
                        <span className="text-xs text-zinc-500">Meals: {day.meals}</span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
                      {day.title}
                    </h3>
                    {day.summary && (
                      <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed">
                        {day.summary}
                      </p>
                    )}
                    {day.activities.length > 0 && (
                      <ul className="mt-3 space-y-1.5">
                        {day.activities.map((act, idx) => (
                          <li
                            key={`${day.day_number}-${idx}`}
                            className="flex items-start gap-2.5 text-xs text-zinc-700 dark:text-zinc-300"
                          >
                            <span className="font-mono font-semibold text-brand-700 dark:text-brand-400 shrink-0 w-11">
                              {act.time}
                            </span>
                            <span>
                              <strong className="font-medium text-zinc-900 dark:text-zinc-100">
                                {act.title}
                              </strong>
                              {act.duration ? ` (${act.duration})` : ''}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* Inclusions & Exclusions */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="surface p-6">
                <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50 mb-4 flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-600" />
                  What Is Included
                </h2>
                <ul className="space-y-2.5">
                  {pkg.inclusions.map((inc) => (
                    <li
                      key={inc}
                      className="flex items-start gap-2 text-sm text-zinc-700 dark:text-zinc-300"
                    >
                      <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{inc}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="surface p-6">
                <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50 mb-4 flex items-center gap-2">
                  <X className="h-4 w-4 text-rose-600" />
                  What Is Excluded
                </h2>
                <ul className="space-y-2.5">
                  {pkg.exclusions.map((exc) => (
                    <li
                      key={exc}
                      className="flex items-start gap-2 text-sm text-zinc-600 dark:text-zinc-400"
                    >
                      <X className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                      <span>{exc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {/* Accommodation, Transport & Important Info */}
            <section className="surface p-6 space-y-5">
              {pkg.accommodation_details && (
                <div className="flex items-start gap-3">
                  <BedDouble className="h-5 w-5 text-brand-600 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
                      Accommodation Details
                    </h3>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed">
                      {pkg.accommodation_details}
                    </p>
                  </div>
                </div>
              )}

              {pkg.transportation_details && (
                <div className="flex items-start gap-3 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                  <Bus className="h-5 w-5 text-brand-600 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
                      Transportation Information
                    </h3>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed">
                      {pkg.transportation_details}
                    </p>
                  </div>
                </div>
              )}

              {pkg.important_info && (
                <div className="flex items-start gap-3 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                  <Info className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
                      Important Travel Information
                    </h3>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed">
                      {pkg.important_info}
                    </p>
                  </div>
                </div>
              )}
            </section>

            {/* Customer Reviews */}
            <section className="surface p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-zinc-950 dark:text-zinc-50">
                  Customer Reviews ({pkg.review_count})
                </h2>
                {pkg.avg_rating !== null && (
                  <span className="inline-flex items-center gap-1 text-sm font-bold">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    {pkg.avg_rating.toFixed(1)} / 5.0
                  </span>
                )}
              </div>

              {canReview && (
                <form
                  onSubmit={handleSubmitReview}
                  className="rounded-xl border border-brand-200 dark:border-brand-900/60 bg-brand-50/40 dark:bg-brand-950/20 p-4 space-y-3"
                >
                  <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    Share Your Verified Review
                  </h3>
                  {reviewFeedback && (
                    <AlertBanner variant="error" message={reviewFeedback} />
                  )}
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                      Rating:
                    </span>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setReviewRating(n)}
                        className="p-0.5"
                      >
                        <Star
                          className={`h-5 w-5 ${
                            n <= reviewRating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-zinc-300 dark:text-zinc-700'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <input
                    className="input"
                    placeholder="Review headline (optional)"
                    value={reviewTitle}
                    onChange={(e) => setReviewTitle(e.target.value)}
                  />
                  <textarea
                    className="input min-h-[80px]"
                    placeholder="Describe your experience with the itinerary, guide, and accommodation..."
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    required
                    minLength={10}
                  />
                  <button
                    type="submit"
                    disabled={reviewSubmitting}
                    className="btn-accent btn-sm"
                  >
                    {reviewSubmitting ? 'Submitting...' : 'Submit Verified Review'}
                  </button>
                </form>
              )}

              {pkg.reviews.length === 0 ? (
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  No verified customer reviews yet for this package.
                </p>
              ) : (
                <div className="space-y-4">
                  {pkg.reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="pb-4 border-b border-zinc-100 dark:border-zinc-800 last:border-b-0 last:pb-0"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                            {rev.user_name}
                          </span>
                          {rev.verified_booking && (
                            <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded">
                              Verified Customer
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-zinc-400">{rev.created_at}</span>
                      </div>
                      <div className="flex items-center gap-0.5 my-1.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`h-3.5 w-3.5 ${
                              s <= rev.rating
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-zinc-300 dark:text-zinc-700'
                            }`}
                          />
                        ))}
                      </div>
                      {rev.title && (
                        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                          {rev.title}
                        </p>
                      )}
                      <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                        {rev.comment}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* RIGHT: Sticky Booking & Server-Side Price Calculator */}
          <aside className="lg:col-span-4">
            <div className="surface p-6 sticky top-20 space-y-5">
              <div className="pb-4 border-b border-zinc-200 dark:border-zinc-800">
                <p className="text-xs uppercase tracking-wider text-zinc-400 font-semibold">
                  Price per traveller
                </p>
                <div className="flex items-baseline gap-2.5 mt-1">
                  <span className="text-3xl font-bold text-zinc-950 dark:text-zinc-50">
                    {formatRMWhole(pkg.effective_price)}
                  </span>
                  {hasPromo && (
                    <span className="text-sm text-zinc-400 line-through">
                      {formatRMWhole(pkg.price_per_person)}
                    </span>
                  )}
                </div>
                <p className="text-xs text-zinc-500 mt-1">
                  {pkg.duration_days} Days / {pkg.duration_nights} Nights · Max {pkg.capacity} travellers
                </p>
              </div>

              {quoteError && (
                <div className="rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 px-3 py-2 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{quoteError}</span>
                </div>
              )}

              {/* Departure Date Selector */}
              <div>
                <label className="label flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-brand-600" />
                  Select Travel Date
                </label>
                {pkg.dates.length === 0 ? (
                  <p className="text-xs text-amber-700 dark:text-amber-400">
                    No upcoming departure dates scheduled.
                  </p>
                ) : (
                  <select
                    className="input"
                    value={selectedDateId ?? ''}
                    onChange={(e) => setSelectedDateId(Number(e.target.value))}
                  >
                    {pkg.dates.map((d) => {
                      const label = new Date(d.start_date + 'T00:00:00').toLocaleDateString('en-MY', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      });
                      return (
                        <option key={d.id} value={d.id} disabled={d.remaining_slots <= 0}>
                          {label} ({d.remaining_slots > 0 ? `${d.remaining_slots} seats left` : 'Sold out'})
                        </option>
                      );
                    })}
                  </select>
                )}
              </div>

              {/* Travellers Selector */}
              <div>
                <label className="label flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-brand-600" />
                  Number of Travellers
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setTravellers((t) => Math.max(1, t - 1))}
                    className="btn-secondary btn-sm w-9"
                  >
                    -
                  </button>
                  <span className="flex-1 text-center text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                    {travellers} {travellers === 1 ? 'Traveller' : 'Travellers'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setTravellers((t) => Math.min(maxTravellers || 20, t + 1))}
                    className="btn-secondary btn-sm w-9"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Optional Activities */}
              {allOptionalActivities.length > 0 && (
                <div>
                  <label className="label">Optional Add-On Experiences</label>
                  <div className="space-y-2">
                    {allOptionalActivities.map((opt) => {
                      const checked = selectedAddons.includes(opt.title);
                      return (
                        <label
                          key={opt.title}
                          className={`flex items-start gap-2.5 rounded-lg border p-2.5 cursor-pointer transition-colors ${
                            checked
                              ? 'border-brand-600 bg-brand-50/40 dark:bg-brand-950/30'
                              : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-800/40'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleAddon(opt.title)}
                            className="mt-0.5 h-4 w-4 rounded border-zinc-300 accent-brand-600"
                          />
                          <div className="flex-1 min-w-0 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                                {opt.title}
                              </span>
                              <span className="font-semibold text-brand-700 dark:text-brand-400 shrink-0">
                                +{formatRMWhole(opt.price)}/pax
                              </span>
                            </div>
                            <p className="text-zinc-500 mt-0.5">{opt.description}</p>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Promo Code */}
              <div>
                <label className="label flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5 text-brand-600" />
                  Promo Code (Optional)
                </label>
                <div className="flex gap-2">
                  <input
                    className="input uppercase font-mono text-xs"
                    placeholder="e.g. WELCOME10"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setAppliedPromo(promoInput.trim().toUpperCase())}
                    className="btn-secondary btn-sm"
                  >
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

              {/* Server-Calculated Price Summary */}
              {quote && (
                <div className="rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-4 space-y-2 text-xs">
                  <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                    <span>
                      {formatRM(quote.unit_price)} × {quote.travellers} traveller
                      {quote.travellers > 1 ? 's' : ''}
                    </span>
                    <span className="font-medium text-zinc-900 dark:text-zinc-100">
                      {formatRM(quote.subtotal)}
                    </span>
                  </div>

                  {quote.addons_total > 0 && (
                    <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                      <span>Optional add-ons</span>
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">
                        {formatRM(quote.addons_total)}
                      </span>
                    </div>
                  )}

                  {quote.discount_amount > 0 && (
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                      <span>Promo ({quote.promo_code})</span>
                      <span className="font-medium">-{formatRM(quote.discount_amount)}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-zinc-600 dark:text-zinc-400">
                    <span>Service Tax ({Math.round(quote.tax_rate * 100)}%)</span>
                    <span className="font-medium text-zinc-900 dark:text-zinc-100">
                      {formatRM(quote.tax_amount)}
                    </span>
                  </div>

                  <div className="pt-2.5 border-t border-zinc-200 dark:border-zinc-800 flex justify-between items-baseline">
                    <span className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
                      Total Payable
                    </span>
                    <span className="text-lg font-bold text-brand-700 dark:text-brand-400">
                      {quoting ? 'Calculating...' : formatRM(quote.total_amount)}
                    </span>
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={!selectedDateId || quoting || pkg.dates.length === 0}
                onClick={handleBookNow}
                className="btn-accent w-full py-3 text-sm font-semibold"
              >
                Book Now
                <ArrowRight className="h-4 w-4" />
              </button>

              <p className="text-[11px] text-center text-zinc-500 flex items-center justify-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-brand-600" />
                Your selection is preserved if you register at checkout.
              </p>
            </div>
          </aside>
        </div>

        {/* Related Packages */}
        {related.length > 0 && (
          <section className="mt-14 pt-10 border-t border-zinc-200 dark:border-zinc-800">
            <h2 className="text-2xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 mb-6">
              Related Travel Packages
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {related.map((item) => (
                <PackageCard key={item.id} pkg={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
