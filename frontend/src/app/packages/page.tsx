'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Filter,
  Scale,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { formatRMWhole, type PackageCardItem } from '@/lib/types';
import { PackageCard } from '@/components/PackageCard';
import { EmptyState } from '@/components/ui/EmptyState';

interface PackagesResponse {
  packages: PackageCardItem[];
  total: number;
  destinations: string[];
  categories: string[];
}

function PackagesCatalog() {
  const searchParams = useSearchParams();
  const [packages, setPackages] = useState<PackageCardItem[]>([]);
  const [destinations, setDestinations] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [destination, setDestination] = useState(searchParams.get('destination') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [days, setDays] = useState(searchParams.get('days') || '');
  const [maxPrice, setMaxPrice] = useState(searchParams.get('max_price') || '');
  const [promoOnly, setPromoOnly] = useState(searchParams.get('promo_only') === '1');
  const [sort, setSort] = useState(searchParams.get('sort') || 'featured');
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 6;

  // Side-by-side comparison state (up to 3 packages)
  const [compareList, setCompareList] = useState<PackageCardItem[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);

  const fetchPackages = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q.trim()) params.set('q', q.trim());
    if (destination) params.set('destination', destination);
    if (category) params.set('category', category);
    if (days) params.set('days', days);
    if (maxPrice) params.set('max_price', maxPrice);
    if (promoOnly) params.set('promo_only', '1');
    if (sort) params.set('sort', sort);

    const res = await apiFetch<PackagesResponse>(`/api/packages?${params.toString()}`);
    if (res.ok) {
      setPackages(res.data.packages);
      setDestinations(res.data.destinations);
      setCategories(res.data.categories);
    }
    setLoading(false);
  }, [q, destination, category, days, maxPrice, promoOnly, sort]);

  useEffect(() => {
    setPage(1);
    fetchPackages();
  }, [fetchPackages]);

  function resetFilters() {
    setQ('');
    setDestination('');
    setCategory('');
    setDays('');
    setMaxPrice('');
    setPromoOnly(false);
    setSort('featured');
  }

  function toggleCompare(pkg: PackageCardItem) {
    setCompareList((prev) => {
      if (prev.some((p) => p.id === pkg.id)) {
        return prev.filter((p) => p.id !== pkg.id);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), pkg];
      }
      return [...prev, pkg];
    });
  }

  const hasActiveFilters = Boolean(q || destination || category || days || maxPrice || promoOnly);
  const totalPages = Math.max(1, Math.ceil(packages.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageStart = packages.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const pageEnd = Math.min(packages.length, safePage * PAGE_SIZE);
  const pagedPackages = packages.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  function goToPage(next: number) {
    const clamped = Math.max(1, Math.min(totalPages, next));
    setPage(clamped);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  return (
    <div className="w-full pb-20">
      {/* Top Search & Context Banner */}
      <div className="border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                Guest-First Package Discovery
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50 mt-1">
                Explore Malaysian Travel Packages
              </h1>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                Browse, compare prices, and inspect complete itineraries freely without an account.
              </p>
            </div>

            <div className="flex items-center gap-2 w-full md:w-auto">
              <div className="relative flex-1 md:w-72">
                <Search className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search destination, tour, activity..."
                  className="input pl-9"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowFiltersMobile((v) => !v)}
                className="lg:hidden btn-secondary"
              >
                <Filter className="h-4 w-4" />
                Filters
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Sidebar Filters */}
          <aside
            className={`lg:col-span-3 space-y-5 ${
              showFiltersMobile ? 'block' : 'hidden lg:block'
            }`}
          >
            <div className="surface p-5 space-y-5 sticky top-20">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50 flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-brand-600" />
                  Filter Packages
                </h2>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="text-xs font-medium text-brand-600 dark:text-brand-400 hover:underline"
                  >
                    Reset all
                  </button>
                )}
              </div>

              <div>
                <label className="label">Destination</label>
                <select
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  className="input"
                >
                  <option value="">All Destinations</option>
                  {destinations.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label">Travel Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="input"
                >
                  <option value="">All Categories</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label">Duration</label>
                <select
                  value={days}
                  onChange={(e) => setDays(e.target.value)}
                  className="input"
                >
                  <option value="">Any Duration</option>
                  <option value="2">2 Days</option>
                  <option value="3">3 Days</option>
                  <option value="4">4 Days</option>
                  <option value="5">5+ Days</option>
                </select>
              </div>

              <div>
                <label className="label">Max Price per Person (RM)</label>
                <select
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="input"
                >
                  <option value="">Any Budget</option>
                  <option value="500">Up to RM 500</option>
                  <option value="900">Up to RM 900</option>
                  <option value="1500">Up to RM 1,500</option>
                  <option value="2000">Up to RM 2,000</option>
                </select>
              </div>

              <label className="flex items-center gap-2.5 text-sm text-zinc-700 dark:text-zinc-300 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={promoOnly}
                  onChange={(e) => setPromoOnly(e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-300 accent-brand-600"
                />
                <span>Special promotional deals only</span>
              </label>
            </div>
          </aside>

          {/* Results Column */}
          <div className="lg:col-span-9 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Showing{' '}
                <span className="font-semibold text-zinc-950 dark:text-zinc-50">
                  {packages.length === 0 ? 0 : `${pageStart}–${pageEnd}`}
                </span>{' '}
                of{' '}
                <span className="font-semibold text-zinc-950 dark:text-zinc-50">
                  {packages.length}
                </span>{' '}
                {packages.length === 1 ? 'package' : 'packages'}
                {destination ? ` in ${destination}` : ''}
              </p>

              <div className="flex items-center gap-2">
                <label className="text-xs font-medium text-zinc-500">Sort by:</label>
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="input !w-auto text-xs py-1.5"
                >
                  <option value="featured">Recommended</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="duration_asc">Shortest Duration</option>
                  <option value="rating">Highest Rated</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-80 rounded-xl bg-zinc-200/70 dark:bg-zinc-800/70 animate-pulse"
                  />
                ))}
              </div>
            ) : packages.length === 0 ? (
              <EmptyState
                icon={Compass}
                title="No matching travel packages"
                description="Try adjusting your destination, duration, or budget filters to discover available Malaysian trips."
                action={
                  <button type="button" onClick={resetFilters} className="btn-accent btn-sm">
                    Clear Filters
                  </button>
                }
              />
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {pagedPackages.map((pkg) => (
                    <PackageCard
                      key={pkg.id}
                      pkg={pkg}
                      comparing={compareList.some((c) => c.id === pkg.id)}
                      onToggleCompare={toggleCompare}
                    />
                  ))}
                </div>

                {totalPages > 1 && (
                  <nav
                    aria-label="Packages pagination"
                    className="mt-8 pt-6 border-t border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-4"
                  >
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Page{' '}
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {safePage}
                      </span>{' '}
                      of{' '}
                      <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                        {totalPages}
                      </span>{' '}
                      ({packages.length} total packages)
                    </p>

                    <div className="flex items-center gap-1.5 flex-wrap justify-center">
                      <button
                        type="button"
                        disabled={safePage <= 1}
                        onClick={() => goToPage(safePage - 1)}
                        className="btn-secondary btn-sm"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                        Previous
                      </button>

                      {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => goToPage(num)}
                          aria-current={num === safePage ? 'page' : undefined}
                          className={`min-w-[34px] h-[34px] px-2.5 rounded-md text-xs font-semibold transition-colors ${
                            num === safePage
                              ? 'bg-brand-600 text-white shadow-sm'
                              : 'bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800'
                          }`}
                        >
                          {num}
                        </button>
                      ))}

                      <button
                        type="button"
                        disabled={safePage >= totalPages}
                        onClick={() => goToPage(safePage + 1)}
                        className="btn-secondary btn-sm"
                      >
                        Next
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </nav>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Floating Package Comparison Bar */}
      {compareList.length > 0 && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[1100] w-[calc(100%-2rem)] max-w-3xl rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-950 text-white shadow-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-400">
              <Scale className="h-4 w-4" />
              Compare ({compareList.length}/3)
            </span>
            <div className="flex items-center gap-2 flex-wrap">
              {compareList.map((p) => (
                <span
                  key={p.id}
                  className="inline-flex items-center gap-1.5 rounded-md bg-zinc-800 px-2.5 py-1 text-xs"
                >
                  <span className="max-w-[130px] truncate">{p.title}</span>
                  <button
                    type="button"
                    onClick={() => toggleCompare(p)}
                    aria-label={`Remove ${p.title}`}
                    className="text-zinc-400 hover:text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCompareList([])}
              className="text-xs text-zinc-400 hover:text-white px-2 py-1"
            >
              Clear
            </button>
            <button
              type="button"
              disabled={compareList.length < 2}
              onClick={() => setCompareModalOpen(true)}
              className="btn-accent btn-sm"
            >
              Compare Prices
            </button>
          </div>
        </div>
      )}

      {/* Side-by-side Package Comparison Modal */}
      {compareModalOpen && (
        <div
          className="fixed inset-0 z-[2000] bg-zinc-950/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setCompareModalOpen(false)}
        >
          <div
            className="w-full max-w-5xl max-h-[85vh] overflow-y-auto rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 px-6 py-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-zinc-950 dark:text-zinc-50">
                Side-by-Side Package Comparison
              </h2>
              <button
                type="button"
                onClick={() => setCompareModalOpen(false)}
                className="btn-ghost !p-1.5"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr>
                    <th className="text-left py-3 px-3 text-xs font-semibold uppercase text-zinc-400 w-36">
                      Feature
                    </th>
                    {compareList.map((p) => (
                      <th key={p.id} className="text-left py-3 px-4 align-top min-w-[220px]">
                        <img
                          src={p.hero_image}
                          alt={p.title}
                          className="h-28 w-full object-cover rounded-lg mb-2.5"
                        />
                        <p className="font-semibold text-zinc-950 dark:text-zinc-50">{p.title}</p>
                        <p className="text-xs text-zinc-500 mt-0.5">{p.destination}</p>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  <tr>
                    <td className="py-3 px-3 font-medium text-zinc-500">Price / Person</td>
                    {compareList.map((p) => (
                      <td key={p.id} className="py-3 px-4">
                        <span className="text-base font-bold text-zinc-950 dark:text-zinc-50">
                          {formatRMWhole(p.effective_price)}
                        </span>
                        {p.promo_price && p.promo_price < p.price_per_person && (
                          <span className="ml-2 text-xs text-zinc-400 line-through">
                            {formatRMWhole(p.price_per_person)}
                          </span>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-3 font-medium text-zinc-500">Duration</td>
                    {compareList.map((p) => (
                      <td key={p.id} className="py-3 px-4">
                        {p.duration_days} Days / {p.duration_nights} Nights
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-3 font-medium text-zinc-500">Category</td>
                    {compareList.map((p) => (
                      <td key={p.id} className="py-3 px-4">
                        {p.category}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-3 font-medium text-zinc-500">Rating</td>
                    {compareList.map((p) => (
                      <td key={p.id} className="py-3 px-4">
                        {p.avg_rating ? (
                          <span className="inline-flex items-center gap-1 font-medium">
                            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                            {p.avg_rating.toFixed(1)} ({p.review_count})
                          </span>
                        ) : (
                          <span className="text-zinc-400">No reviews yet</span>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 px-3 font-medium text-zinc-500 align-top">Highlights</td>
                    {compareList.map((p) => (
                      <td key={p.id} className="py-3 px-4 align-top">
                        <ul className="space-y-1 text-xs text-zinc-600 dark:text-zinc-400 list-disc pl-4">
                          {p.highlights.map((h) => (
                            <li key={h}>{h}</li>
                          ))}
                        </ul>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-4 px-3" />
                    {compareList.map((p) => (
                      <td key={p.id} className="py-4 px-4">
                        <Link
                          href={`/packages/${p.slug}`}
                          onClick={() => setCompareModalOpen(false)}
                          className="btn-accent btn-sm w-full"
                        >
                          View Details & Book
                        </Link>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PackagesPage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-4 py-12 text-sm text-zinc-500">Loading packages...</div>}>
      <PackagesCatalog />
    </Suspense>
  );
}
