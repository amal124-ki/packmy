'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Award,
  CalendarCheck,
  Check,
  ChevronDown,
  Compass,
  Copy,
  CreditCard,
  Headphones,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { formatRMWhole, type StorefrontData } from '@/lib/types';
import { PackageCard } from '@/components/PackageCard';

const FAQS = [
  {
    q: 'Do I need an account to browse packages and view itineraries?',
    a: 'No. You can explore all Malaysian travel packages, compare prices, review full day-by-day itineraries, check inclusions and available dates, and calculate your total booking cost as a guest. Registration is only required when you proceed to checkout and payment.',
  },
  {
    q: 'Will my selected package and travel date be saved when I sign up at checkout?',
    a: 'Yes. PackMY automatically preserves your selected package, departure date, traveller count, optional activities, and promo code while you create an account or sign in, then brings you straight back to your checkout summary.',
  },
  {
    q: 'Are taxes and additional charges clearly shown before payment?',
    a: 'Yes. Every booking quote calculates the package subtotal, optional activities, any applicable promotional discount, and the 6% Malaysian service tax on the server before you confirm payment.',
  },
  {
    q: 'What payment methods are supported?',
    a: 'PackMY supports FPX Online Banking, major Credit & Debit Cards (Visa, Mastercard), and Malaysian E-Wallets. The checkout clearly indicates whether the platform is operating in Sandbox Test Mode or Live Payment Mode.',
  },
  {
    q: 'Can I cancel a booking or check my payment receipts later?',
    a: 'Yes. Once signed in, your Profile dashboard displays all upcoming trips, pending payments, completed bookings, cancelled reservations, and full payment transaction history.',
  },
];

export default function HomePage() {
  const router = useRouter();
  const [data, setData] = useState<StorefrontData | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [destination, setDestination] = useState('');
  const [duration, setDuration] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<StorefrontData>('/api/storefront').then((res) => {
      if (res.ok) setData(res.data);
      setLoading(false);
    });
  }, []);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (destination) params.set('destination', destination);
    if (duration) params.set('days', duration);
    const qs = params.toString();
    router.push(qs ? `/packages?${qs}` : '/packages');
  }

  function copyPromo(code: string) {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  }

  return (
    <div className="w-full">
      {/* HERO BANNER WITH AGODA-INSPIRED SEARCH */}
      <section className="relative overflow-hidden bg-zinc-950">
        <div className="absolute inset-0">
          <img
            src="/img/bg.jpg"
            alt="Malaysian travel destination"
            className="h-full w-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-zinc-950/70 via-zinc-950/55 to-zinc-950/90" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-16 pb-20 sm:pt-24 sm:pb-28">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 backdrop-blur-md border border-white/15 px-3.5 py-1 text-xs font-medium text-brand-200 mb-5">
              <Compass className="h-3.5 w-3.5 text-brand-400" />
              Curated Travel Packages Across Malaysia
            </span>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12]">
              Discover Malaysia with transparent, ready-to-book travel packages.
            </h1>
            <p className="mt-4 text-base sm:text-lg text-zinc-200 max-w-2xl leading-relaxed">
              Explore heritage cities, tropical islands, and Borneo rainforests. Compare prices,
              review day-by-day itineraries, and plan your trip freely—no account needed to browse.
            </p>
          </div>

          {/* Search Widget */}
          <form
            onSubmit={handleSearch}
            className="mt-8 sm:mt-10 rounded-2xl bg-white dark:bg-zinc-900 p-3 sm:p-4 shadow-2xl border border-zinc-200/80 dark:border-zinc-800"
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-5">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1 px-1">
                  Search Packages or Experiences
                </label>
                <div className="relative">
                  <Search className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Street food, snorkeling, UNESCO heritage..."
                    className="input pl-9"
                  />
                </div>
              </div>

              <div className="md:col-span-3">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1 px-1">
                  Destination
                </label>
                <select
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  className="input"
                >
                  <option value="">All Destinations</option>
                  {(data?.destinations || []).map((d) => (
                    <option key={d.name} value={d.name}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1 px-1">
                  Duration
                </label>
                <select
                  value={duration}
                  onChange={(e) => setDuration(e.target.value)}
                  className="input"
                >
                  <option value="">Any Length</option>
                  <option value="2">2 Days</option>
                  <option value="3">3 Days</option>
                  <option value="4">4 Days</option>
                  <option value="5">5+ Days</option>
                </select>
              </div>

              <div className="md:col-span-2 flex items-end">
                <button type="submit" className="btn-accent w-full h-[38px] font-semibold">
                  Explore Packages
                </button>
              </div>
            </div>
          </form>

          {/* Trust indicators */}
          <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs text-zinc-200">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-brand-400 shrink-0" />
              <span>Browse freely without login</span>
            </div>
            <div className="flex items-center gap-2">
              <CalendarCheck className="h-4 w-4 text-brand-400 shrink-0" />
              <span>Real-time departure availability</span>
            </div>
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-brand-400 shrink-0" />
              <span>Clear MYR pricing & taxes</span>
            </div>
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-brand-400 shrink-0" />
              <span>Verified Malaysian itineraries</span>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED PACKAGES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
              Handpicked Stays & Tours
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 mt-1">
              Featured Travel Packages
            </h2>
          </div>
          <Link
            href="/packages"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 dark:text-brand-400 hover:text-brand-700"
          >
            View all {data?.stats.total_packages || ''} packages
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-80 rounded-xl bg-zinc-200/70 dark:bg-zinc-800/70 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {(data?.featured_packages || []).map((pkg) => (
              <PackageCard key={pkg.id} pkg={pkg} />
            ))}
          </div>
        )}
      </section>

      {/* POPULAR & TRENDING DESTINATIONS */}
      <section id="destinations" className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
              Trending Across Malaysia
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 mt-1">
              Popular Destinations
            </h2>
          </div>
          <Link
            href="/packages"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 dark:text-brand-400 hover:text-brand-700"
          >
            Discover destinations
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {(data?.destinations || []).map((dest) => (
            <Link
              key={dest.name}
              href={`/packages?destination=${encodeURIComponent(dest.name)}`}
              className="group relative aspect-[4/5] rounded-xl overflow-hidden bg-zinc-900 shadow-card"
            >
              <img
                src={dest.image}
                alt={dest.name}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 opacity-90"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/90 via-zinc-950/25 to-transparent" />
              <div className="absolute bottom-0 inset-x-0 p-4 text-white">
                <div className="flex items-center gap-1 text-xs text-brand-300 font-medium mb-1">
                  <MapPin className="h-3 w-3" />
                  <span>
                    {dest.package_count} {dest.package_count === 1 ? 'package' : 'packages'}
                  </span>
                </div>
                <h3 className="text-lg font-bold leading-tight">{dest.name}</h3>
                <p className="text-xs text-zinc-300 mt-1">
                  From <span className="font-semibold text-white">{formatRMWhole(dest.min_price)}</span>
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* GENUINE ACTIVE PROMOTIONS */}
      {data && (data.active_promos.length > 0 || data.promo_packages.length > 0) && (
        <section className="bg-zinc-900 dark:bg-zinc-900/60 text-white py-14 my-4">
          <div className="max-w-7xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-400">
                  Verified Seasonal Offers
                </p>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mt-1">
                  Active Promotions & Savings
                </h2>
              </div>
              <Link
                href="/packages?promo_only=1"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-300 hover:text-brand-200"
              >
                Browse discounted packages
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {data.active_promos.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.active_promos.map((promo) => (
                  <div
                    key={promo.code}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl bg-zinc-800/80 border border-zinc-700/80 p-5"
                  >
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-300">
                        <Tag className="h-3.5 w-3.5" />
                        PROMO CODE
                      </div>
                      <h3 className="text-base font-semibold text-white">{promo.description}</h3>
                      <p className="text-xs text-zinc-400">
                        Minimum spend: {formatRMWhole(promo.min_spend)}
                        {promo.valid_until ? ` · Valid until ${promo.valid_until}` : ''}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyPromo(promo.code)}
                      className="inline-flex items-center justify-center gap-2 rounded-lg bg-brand-600 hover:bg-brand-500 px-4 py-2.5 text-sm font-mono font-bold text-white shrink-0 transition-colors"
                    >
                      {copiedCode === promo.code ? (
                        <>
                          <Check className="h-4 w-4" />
                          Copied
                        </>
                      ) : (
                        <>
                          <span>{promo.code}</span>
                          <Copy className="h-3.5 w-3.5 opacity-80" />
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* RECOMMENDED PACKAGES */}
      {data && data.recommended_packages.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                Traveller Favourites
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 mt-1">
                Recommended Packages
              </h2>
            </div>
            <Link
              href="/packages"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600 dark:text-brand-400 hover:text-brand-700"
            >
              Compare all packages
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {data.recommended_packages.slice(0, 3).map((pkg) => (
              <PackageCard key={pkg.id} pkg={pkg} />
            ))}
          </div>
        </section>
      )}

      {/* WHY BOOK WITH US */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-10">
          <div className="max-w-2xl mb-8">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
              The PackMY Standard
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 mt-1">
              Why Book With PackMY
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: Compass,
                title: 'Guest-First Exploration',
                desc: 'Compare packages, inspect complete day-by-day itineraries, and calculate exact trip totals before ever creating an account.',
              },
              {
                icon: ShieldCheck,
                title: 'Server-Verified Pricing',
                desc: 'All package rates, promotional discounts, optional activities, and taxes are transparently calculated and validated at checkout.',
              },
              {
                icon: Sparkles,
                title: 'Local Malaysian Expertise',
                desc: 'Every itinerary is crafted around real opening hours, realistic travel times, and licensed Malaysian guides and transfers.',
              },
              {
                icon: Headphones,
                title: 'Managed Bookings & Receipts',
                desc: 'Track upcoming trips, download receipts, and manage cancellations seamlessly from your personal booking dashboard.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="space-y-2.5">
                  <div className="h-10 w-10 rounded-lg bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold text-zinc-950 dark:text-zinc-50">
                    {item.title}
                  </h3>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* VERIFIED CUSTOMER REVIEWS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="mb-7">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
            Verified Feedback
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 mt-1">
            Customer Reviews
          </h2>
        </div>

        {data && data.recent_reviews.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {data.recent_reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`h-4 w-4 ${
                            s <= rev.rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-zinc-300 dark:text-zinc-700'
                          }`}
                        />
                      ))}
                    </div>
                    {rev.verified_booking && (
                      <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                        Verified Booking
                      </span>
                    )}
                  </div>
                  {rev.title && (
                    <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
                      {rev.title}
                    </h3>
                  )}
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {rev.comment}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs text-zinc-500">
                  <span className="font-medium text-zinc-800 dark:text-zinc-200">
                    {rev.user_name}
                  </span>
                  <Link
                    href={`/packages/${rev.package_slug}`}
                    className="text-brand-600 dark:text-brand-400 hover:underline truncate max-w-[160px]"
                  >
                    {rev.package_title}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-8 text-center">
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              Only verified travellers who have booked a package can leave reviews.
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              Book your first Malaysian getaway and share your genuine experience directly on the package page.
            </p>
            <Link href="/packages" className="btn-accent btn-sm mt-4">
              Explore Travel Packages
            </Link>
          </div>
        )}
      </section>

      {/* FAQ SECTION */}
      <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <div className="text-center mb-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
            Help Centre
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 mt-1">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left"
                >
                  <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                    {item.q}
                  </span>
                  <ChevronDown
                    className={`h-4 w-4 text-zinc-400 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed border-t border-zinc-100 dark:border-zinc-800 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
