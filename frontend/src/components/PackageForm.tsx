'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, Upload } from 'lucide-react';
import { apiFetch } from '@/lib/api';
import { useApp } from '@/context/AppContext';
import type {
  ItineraryActivity,
  OptionalActivity,
  PackageDateItem,
  PackageDetailItem,
  PackageItineraryDay,
} from '@/lib/types';
import { AlertBanner } from '@/components/ui/AlertBanner';

interface EditableDate {
  id?: number;
  start_date: string;
  end_date: string;
  available_slots: number;
  price_override: string;
  is_active: boolean;
}

const CATEGORIES = [
  'Cultural & Heritage',
  'Island & Beach',
  'City & Culinary',
  'Nature & Adventure',
  'Family Getaway',
];

const DEFAULT_DESTINATIONS = [
  'Penang',
  'Langkawi',
  'Kuala Lumpur',
  'Kota Kinabalu',
  'Melaka',
  'Cameron Highlands',
  'Johor Bahru',
  'Kuching',
];

function linesToArray(text: string): string[] {
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
}

export function PackageForm({ initial }: { initial?: PackageDetailItem }) {
  const router = useRouter();
  const { flash } = useApp();
  const isEdit = Boolean(initial);

  const [title, setTitle] = useState(initial?.title || '');
  const [subtitle, setSubtitle] = useState(initial?.subtitle || '');
  const [destination, setDestination] = useState(initial?.destination || 'Penang');
  const [category, setCategory] = useState(initial?.category || CATEGORIES[0]);
  const [durationDays, setDurationDays] = useState(initial?.duration_days || 3);
  const [durationNights, setDurationNights] = useState(initial?.duration_nights ?? 2);
  const [price, setPrice] = useState(initial?.price_per_person ? String(initial.price_per_person) : '890');
  const [promoPrice, setPromoPrice] = useState(initial?.promo_price ? String(initial.promo_price) : '');
  const [capacity, setCapacity] = useState(initial?.capacity || 20);
  const [heroImage, setHeroImage] = useState(initial?.hero_image || '/img/region/penang.jpg');
  const [description, setDescription] = useState(initial?.description || '');
  const [highlightsText, setHighlightsText] = useState((initial?.highlights || []).join('\n'));
  const [inclusionsText, setInclusionsText] = useState((initial?.inclusions || []).join('\n'));
  const [exclusionsText, setExclusionsText] = useState((initial?.exclusions || []).join('\n'));
  const [accommodationDetails, setAccommodationDetails] = useState(
    initial?.accommodation_details || ''
  );
  const [transportationDetails, setTransportationDetails] = useState(
    initial?.transportation_details || ''
  );
  const [importantInfo, setImportantInfo] = useState(initial?.important_info || '');
  const [isPublished, setIsPublished] = useState(initial?.is_published ?? true);
  const [isFeatured, setIsFeatured] = useState(initial?.is_featured ?? false);
  const [isRecommended, setIsRecommended] = useState(initial?.is_recommended ?? false);

  const [dates, setDates] = useState<EditableDate[]>(
    (initial?.dates || []).map((d: PackageDateItem) => ({
      id: d.id,
      start_date: d.start_date,
      end_date: d.end_date,
      available_slots: d.available_slots,
      price_override: d.price_override ? String(d.price_override) : '',
      is_active: d.is_active,
    }))
  );

  const [itineraryDays, setItineraryDays] = useState<PackageItineraryDay[]>(
    initial?.itinerary_days?.length
      ? initial.itinerary_days
      : [
          {
            day_number: 1,
            title: 'Arrival & Orientation',
            summary: '',
            image_url: heroImage,
            meals: 'Welcome Lunch',
            transport: 'Private Airport Transfer',
            activities: [
              {
                time: '14:00',
                title: 'Hotel Check-in',
                description: 'Transfer to hotel and settle in.',
                duration: '1 hr',
              },
            ],
            optional_activities: [],
          },
        ]
  );

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      credentials: 'include',
      body: fd,
    });
    const data = await res.json().catch(() => ({}));
    setUploading(false);
    if (!res.ok) {
      setError(data.error || 'Image upload failed.');
      return;
    }
    setHeroImage(data.url);
    flash('Package image uploaded.', 'success');
  }

  function addDateRow() {
    const nextStart = new Date();
    nextStart.setDate(nextStart.getDate() + 14 + dates.length * 7);
    const nextEnd = new Date(nextStart);
    nextEnd.setDate(nextStart.getDate() + Math.max(0, durationDays - 1));
    setDates((prev) => [
      ...prev,
      {
        start_date: nextStart.toISOString().slice(0, 10),
        end_date: nextEnd.toISOString().slice(0, 10),
        available_slots: capacity,
        price_override: '',
        is_active: true,
      },
    ]);
  }

  function updateDateRow(idx: number, patch: Partial<EditableDate>) {
    setDates((prev) => prev.map((row, i) => (i === idx ? { ...row, ...patch } : row)));
  }

  function removeDateRow(idx: number) {
    setDates((prev) => prev.filter((_, i) => i !== idx));
  }

  function addItineraryDay() {
    setItineraryDays((prev) => [
      ...prev,
      {
        day_number: prev.length + 1,
        title: `Day ${prev.length + 1} Exploration`,
        summary: '',
        image_url: heroImage,
        meals: 'Hotel Breakfast',
        transport: 'Private Vehicle',
        activities: [{ time: '09:00', title: '', description: '', duration: '2 hrs' }],
        optional_activities: [],
      },
    ]);
  }

  function updateDay(idx: number, patch: Partial<PackageItineraryDay>) {
    setItineraryDays((prev) => prev.map((d, i) => (i === idx ? { ...d, ...patch } : d)));
  }

  function addActivity(dayIdx: number) {
    setItineraryDays((prev) =>
      prev.map((d, i) =>
        i === dayIdx
          ? {
              ...d,
              activities: [
                ...d.activities,
                { time: '10:00', title: '', description: '', duration: '1 hr 30 mins' },
              ],
            }
          : d
      )
    );
  }

  function updateActivity(dayIdx: number, actIdx: number, patch: Partial<ItineraryActivity>) {
    setItineraryDays((prev) =>
      prev.map((d, i) =>
        i === dayIdx
          ? {
              ...d,
              activities: d.activities.map((a, j) => (j === actIdx ? { ...a, ...patch } : a)),
            }
          : d
      )
    );
  }

  function removeActivity(dayIdx: number, actIdx: number) {
    setItineraryDays((prev) =>
      prev.map((d, i) =>
        i === dayIdx
          ? { ...d, activities: d.activities.filter((_, j) => j !== actIdx) }
          : d
      )
    );
  }

  function addOptionalActivity(dayIdx: number) {
    setItineraryDays((prev) =>
      prev.map((d, i) =>
        i === dayIdx
          ? {
              ...d,
              optional_activities: [
                ...(d.optional_activities || []),
                { title: '', description: '', price: 80 },
              ],
            }
          : d
      )
    );
  }

  function updateOptionalActivity(dayIdx: number, optIdx: number, patch: Partial<OptionalActivity>) {
    setItineraryDays((prev) =>
      prev.map((d, i) =>
        i === dayIdx
          ? {
              ...d,
              optional_activities: (d.optional_activities || []).map((o, j) =>
                j === optIdx ? { ...o, ...patch } : o
              ),
            }
          : d
      )
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);

    const payload = {
      title,
      subtitle,
      destination,
      category,
      duration_days: Number(durationDays),
      duration_nights: Number(durationNights),
      price_per_person: Number(price),
      promo_price: promoPrice.trim() ? Number(promoPrice) : null,
      capacity: Number(capacity),
      hero_image: heroImage,
      gallery: [heroImage],
      description,
      highlights: linesToArray(highlightsText),
      inclusions: linesToArray(inclusionsText),
      exclusions: linesToArray(exclusionsText),
      accommodation_details: accommodationDetails,
      transportation_details: transportationDetails,
      important_info: importantInfo,
      is_published: isPublished,
      is_featured: isFeatured,
      is_recommended: isRecommended,
      dates: dates.map((d) => ({
        id: d.id,
        start_date: d.start_date,
        end_date: d.end_date,
        available_slots: Number(d.available_slots),
        price_override: d.price_override.trim() ? Number(d.price_override) : null,
        is_active: d.is_active,
      })),
      itinerary_days: itineraryDays.map((day, idx) => ({
        day_number: idx + 1,
        title: day.title,
        summary: day.summary,
        image_url: day.image_url || heroImage,
        meals: day.meals,
        transport: day.transport,
        activities: day.activities.filter((a) => a.title.trim()),
        optional_activities: (day.optional_activities || []).filter((o) => o.title.trim()),
      })),
    };

    const url = isEdit ? `/api/admin/packages/${initial!.id}` : '/api/admin/packages';
    const res = await apiFetch<{ message?: string }>(url, {
      method: isEdit ? 'PUT' : 'POST',
      body: JSON.stringify(payload),
    });
    setSaving(false);

    if (!res.ok) {
      setError(res.error || 'Could not save package.');
      return;
    }
    flash(res.data.message || 'Package saved.', 'success');
    router.push('/admin/packages');
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-12">
      {error && <AlertBanner variant="error" message={error} onDismiss={() => setError('')} />}

      {/* Core Info & Pricing */}
      <div className="surface p-6 space-y-5">
        <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
          Basic Information & Pricing
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="label">Package Title</label>
            <input
              className="input"
              required
              placeholder="e.g. Penang Heritage & Street Food Discovery"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="md:col-span-2">
            <label className="label">Short Subtitle</label>
            <input
              className="input"
              placeholder="Concise summary displayed on package cards"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
            />
          </div>

          <div>
            <label className="label">Destination</label>
            <input
              list="dest-options"
              className="input"
              required
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
            />
            <datalist id="dest-options">
              {DEFAULT_DESTINATIONS.map((d) => (
                <option key={d} value={d} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="label">Category</label>
            <select
              className="input"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="label">Days</label>
              <input
                type="number"
                min={1}
                className="input"
                required
                value={durationDays}
                onChange={(e) => setDurationDays(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="label">Nights</label>
              <input
                type="number"
                min={0}
                className="input"
                required
                value={durationNights}
                onChange={(e) => setDurationNights(Number(e.target.value))}
              />
            </div>
            <div>
              <label className="label">Capacity</label>
              <input
                type="number"
                min={1}
                className="input"
                required
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Regular Price (RM / person)</label>
              <input
                type="number"
                min={1}
                step="0.01"
                className="input"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </div>
            <div>
              <label className="label">Promotional Price (Optional)</label>
              <input
                type="number"
                min={1}
                step="0.01"
                className="input"
                placeholder="Leave blank if none"
                value={promoPrice}
                onChange={(e) => setPromoPrice(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Hero Image Upload */}
        <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          <div className="md:col-span-4">
            <img
              src={heroImage || '/img/bg.jpg'}
              alt="Package preview"
              className="h-32 w-full object-cover rounded-lg border border-zinc-200 dark:border-zinc-800"
            />
          </div>
          <div className="md:col-span-8 space-y-2.5">
            <label className="label">Package Hero Image</label>
            <div className="flex flex-wrap gap-2">
              <input
                className="input flex-1 min-w-[200px]"
                value={heroImage}
                onChange={(e) => setHeroImage(e.target.value)}
                placeholder="/img/region/penang.jpg"
              />
              <label className="btn-secondary cursor-pointer">
                <Upload className="h-4 w-4" />
                {uploading ? 'Uploading...' : 'Upload Photo'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleImageUpload}
                  disabled={uploading}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        </div>

        {/* Visibility Flags */}
        <div className="flex flex-wrap gap-6 pt-2 border-t border-zinc-100 dark:border-zinc-800 text-sm">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="h-4 w-4 accent-brand-600"
            />
            Published (visible to guests)
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
              className="h-4 w-4 accent-brand-600"
            />
            Featured on Homepage
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isRecommended}
              onChange={(e) => setIsRecommended(e.target.checked)}
              className="h-4 w-4 accent-brand-600"
            />
            Recommended Package
          </label>
        </div>
      </div>

      {/* Descriptions, Inclusions, Exclusions */}
      <div className="surface p-6 space-y-4">
        <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
          Description, Inclusions & Travel Details
        </h2>
        <div>
          <label className="label">Full Package Description</label>
          <textarea
            className="input min-h-[100px]"
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="label">Highlights (one per line)</label>
            <textarea
              className="input min-h-[120px] text-xs"
              value={highlightsText}
              onChange={(e) => setHighlightsText(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Inclusions (one per line)</label>
            <textarea
              className="input min-h-[120px] text-xs"
              value={inclusionsText}
              onChange={(e) => setInclusionsText(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Exclusions (one per line)</label>
            <textarea
              className="input min-h-[120px] text-xs"
              value={exclusionsText}
              onChange={(e) => setExclusionsText(e.target.value)}
            />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="label">Accommodation Details</label>
            <textarea
              className="input min-h-[80px] text-xs"
              value={accommodationDetails}
              onChange={(e) => setAccommodationDetails(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Transportation Information</label>
            <textarea
              className="input min-h-[80px] text-xs"
              value={transportationDetails}
              onChange={(e) => setTransportationDetails(e.target.value)}
            />
          </div>
          <div>
            <label className="label">Important Travel Info</label>
            <textarea
              className="input min-h-[80px] text-xs"
              value={importantInfo}
              onChange={(e) => setImportantInfo(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Available Departure Dates */}
      <div className="surface p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
              Available Departure Dates & Capacity
            </h2>
            <p className="text-xs text-zinc-500">
              Configure scheduled departure windows and seat allocations.
            </p>
          </div>
          <button type="button" onClick={addDateRow} className="btn-secondary btn-sm">
            <Plus className="h-3.5 w-3.5" />
            Add Date
          </button>
        </div>

        {dates.length === 0 ? (
          <p className="text-xs text-zinc-500">No departure dates added yet.</p>
        ) : (
          <div className="space-y-2.5">
            {dates.map((d, idx) => (
              <div
                key={idx}
                className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-end rounded-lg border border-zinc-200 dark:border-zinc-800 p-3"
              >
                <div className="sm:col-span-3">
                  <label className="label">Start Date</label>
                  <input
                    type="date"
                    className="input text-xs"
                    value={d.start_date}
                    onChange={(e) => updateDateRow(idx, { start_date: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="label">End Date</label>
                  <input
                    type="date"
                    className="input text-xs"
                    value={d.end_date}
                    onChange={(e) => updateDateRow(idx, { end_date: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label">Seats</label>
                  <input
                    type="number"
                    min={1}
                    className="input text-xs"
                    value={d.available_slots}
                    onChange={(e) =>
                      updateDateRow(idx, { available_slots: Number(e.target.value) })
                    }
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="label">Price Override (RM)</label>
                  <input
                    type="number"
                    className="input text-xs"
                    placeholder="Default"
                    value={d.price_override}
                    onChange={(e) => updateDateRow(idx, { price_override: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeDateRow(idx)}
                    className="btn-danger btn-sm !p-2"
                    title="Remove date"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Day-by-Day Itinerary Builder */}
      <div className="surface p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
              Day-by-Day Itinerary Builder
            </h2>
            <p className="text-xs text-zinc-500">
              Manage daily schedules, meals, transport, and optional add-on activities.
            </p>
          </div>
          <button type="button" onClick={addItineraryDay} className="btn-secondary btn-sm">
            <Plus className="h-3.5 w-3.5" />
            Add Day
          </button>
        </div>

        <div className="space-y-4">
          {itineraryDays.map((day, dayIdx) => (
            <div
              key={dayIdx}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-4 bg-zinc-50/50 dark:bg-zinc-950/30"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-brand-700 dark:text-brand-400">
                  Day {dayIdx + 1}
                </span>
                {itineraryDays.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setItineraryDays((prev) => prev.filter((_, i) => i !== dayIdx))
                    }
                    className="text-xs text-red-600 hover:underline"
                  >
                    Remove Day
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="label">Day Title</label>
                  <input
                    className="input text-xs"
                    value={day.title}
                    onChange={(e) => updateDay(dayIdx, { title: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Meals Included</label>
                  <input
                    className="input text-xs"
                    placeholder="e.g. Breakfast & Lunch"
                    value={day.meals}
                    onChange={(e) => updateDay(dayIdx, { meals: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">Transportation</label>
                  <input
                    className="input text-xs"
                    placeholder="e.g. Private MPV"
                    value={day.transport}
                    onChange={(e) => updateDay(dayIdx, { transport: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="label">Day Summary</label>
                <input
                  className="input text-xs"
                  value={day.summary}
                  onChange={(e) => updateDay(dayIdx, { summary: e.target.value })}
                />
              </div>

              {/* Activities */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Scheduled Activities
                  </span>
                  <button
                    type="button"
                    onClick={() => addActivity(dayIdx)}
                    className="text-xs font-semibold text-brand-600 hover:underline"
                  >
                    + Add Activity
                  </button>
                </div>
                {day.activities.map((act, actIdx) => (
                  <div key={actIdx} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <input
                      className="input text-xs sm:col-span-2"
                      placeholder="09:00"
                      value={act.time}
                      onChange={(e) => updateActivity(dayIdx, actIdx, { time: e.target.value })}
                    />
                    <input
                      className="input text-xs sm:col-span-3"
                      placeholder="Activity title"
                      value={act.title}
                      onChange={(e) => updateActivity(dayIdx, actIdx, { title: e.target.value })}
                    />
                    <input
                      className="input text-xs sm:col-span-4"
                      placeholder="Description"
                      value={act.description}
                      onChange={(e) =>
                        updateActivity(dayIdx, actIdx, { description: e.target.value })
                      }
                    />
                    <input
                      className="input text-xs sm:col-span-2"
                      placeholder="2 hrs"
                      value={act.duration}
                      onChange={(e) => updateActivity(dayIdx, actIdx, { duration: e.target.value })}
                    />
                    <button
                      type="button"
                      onClick={() => removeActivity(dayIdx, actIdx)}
                      className="btn-danger btn-sm !p-2 sm:col-span-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Optional Activities */}
              <div className="space-y-2 pt-2 border-t border-zinc-200/70 dark:border-zinc-800">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                    Optional Add-On Activities
                  </span>
                  <button
                    type="button"
                    onClick={() => addOptionalActivity(dayIdx)}
                    className="text-xs font-semibold text-brand-600 hover:underline"
                  >
                    + Add Optional Add-On
                  </button>
                </div>
                {(day.optional_activities || []).map((opt, optIdx) => (
                  <div key={optIdx} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                    <input
                      className="input text-xs sm:col-span-4"
                      placeholder="Optional activity title"
                      value={opt.title}
                      onChange={(e) =>
                        updateOptionalActivity(dayIdx, optIdx, { title: e.target.value })
                      }
                    />
                    <input
                      className="input text-xs sm:col-span-5"
                      placeholder="Description"
                      value={opt.description}
                      onChange={(e) =>
                        updateOptionalActivity(dayIdx, optIdx, { description: e.target.value })
                      }
                    />
                    <input
                      type="number"
                      className="input text-xs sm:col-span-2"
                      placeholder="RM"
                      value={opt.price}
                      onChange={(e) =>
                        updateOptionalActivity(dayIdx, optIdx, { price: Number(e.target.value) })
                      }
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateDay(dayIdx, {
                          optional_activities: (day.optional_activities || []).filter(
                            (_, j) => j !== optIdx
                          ),
                        })
                      }
                      className="btn-danger btn-sm !p-2 sm:col-span-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={() => router.push('/admin/packages')}
          className="btn-secondary"
        >
          Cancel
        </button>
        <button type="submit" disabled={saving} className="btn-accent">
          {saving ? 'Saving Package...' : isEdit ? 'Save Package Changes' : 'Create Package'}
        </button>
      </div>
    </form>
  );
}
