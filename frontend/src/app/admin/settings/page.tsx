'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Chart from 'chart.js/auto';
import { Activity, CheckCircle2, Clock, Cpu, RotateCcw, TrendingUp } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { apiFetch } from '@/lib/api';
import { AlertBanner } from '@/components/ui/AlertBanner';
import { Badge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { PageHeader } from '@/components/ui/PageHeader';
import { PageSkeleton } from '@/components/ui/Skeleton';

const FIELDS = [
  [
    'iterations',
    'Iterations',
    '1',
    'Number of ALNS destroy-and-repair rounds per itinerary run (10 to 3000). Higher values improve solution quality at higher runtime.',
  ],
  [
    'destroy_min',
    'Destroy minimum fraction',
    '0.01',
    'Minimum share of scheduled stops removed per ALNS iteration (e.g. 0.15 = 15%).',
  ],
  [
    'destroy_max',
    'Destroy maximum fraction',
    '0.01',
    'Maximum share of scheduled stops removed per ALNS iteration.',
  ],
  [
    'start_temperature_pct',
    'Initial acceptance temperature factor',
    '0.01',
    'Temperature-based acceptance threshold at iteration 0 (0.05 accepts a 5% worse candidate with 50% probability).',
  ],
  [
    'cooling_rate',
    'Temperature cooling rate',
    '0.001',
    'Per-iteration geometric temperature multiplier (0.990 to 0.999) controlling acceptance tightening.',
  ],
  [
    'reaction_factor',
    'Adaptive reaction factor',
    '0.01',
    'Adaptive weight update rate for ALNS destroy and repair operators (0 to 1).',
  ],
  [
    'distance_weight',
    'Distance penalty weight',
    '0.1',
    'Penalty applied per kilometre of road travel relative to fuzzy suitability scores.',
  ],
] as const;

type ParamKey = (typeof FIELDS)[number][0];

interface AlnsDashboardPayload {
  stats: {
    itineraries: number;
    avg_runtime: number;
    avg_improve: number;
    avg_cost: number;
  };
  latest_hist: number[];
  latest_weights: Record<string, number>;
  recent_metrics: {
    id: number;
    iterations: number;
    candidates: number;
    runtime_ms: number;
    initial_objective: number;
    best_objective: number;
    improvement_pct: number;
  }[];
}

export default function AdminSettingsPage() {
  const { user, loadingAuth, flash, clearFlashes } = useApp();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [alnsStats, setAlnsStats] = useState<AlnsDashboardPayload | null>(null);

  const convCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const weightsCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [values, setValues] = useState<Record<ParamKey, string>>({
    iterations: '400',
    destroy_min: '0.15',
    destroy_max: '0.4',
    start_temperature_pct: '0.05',
    cooling_rate: '0.995',
    reaction_factor: '0.2',
    distance_weight: '1',
  });

  useEffect(() => {
    if (loadingAuth) return;
    if (!user) {
      router.replace('/login?next=/admin/settings');
      return;
    }
    if (!user.is_admin) {
      router.replace('/profile');
      return;
    }
    Promise.all([
      apiFetch<{ params: Record<string, number> }>('/api/admin/settings'),
      apiFetch<AlnsDashboardPayload>('/api/admin/dashboard'),
    ]).then(([settingsRes, dashRes]) => {
      if (settingsRes.status === 401) {
        router.replace('/login?next=/admin/settings');
        return;
      }
      if (settingsRes.status === 403) {
        router.replace('/profile');
        return;
      }
      if (settingsRes.ok && settingsRes.data.params) {
        const p = settingsRes.data.params;
        setValues({
          iterations: String(p.iterations ?? 400),
          destroy_min: String(p.destroy_min ?? 0.15),
          destroy_max: String(p.destroy_max ?? 0.4),
          start_temperature_pct: String(p.start_temperature_pct ?? 0.05),
          cooling_rate: String(p.cooling_rate ?? 0.995),
          reaction_factor: String(p.reaction_factor ?? 0.2),
          distance_weight: String(p.distance_weight ?? 1.0),
        });
      }
      if (dashRes.ok) {
        setAlnsStats(dashRes.data);
      }
      setLoading(false);
    });
  }, [loadingAuth, user, router]);

  useEffect(() => {
    if (!alnsStats) return;
    const charts: Chart[] = [];

    if (convCanvasRef.current && alnsStats.latest_hist.length > 1) {
      charts.push(
        new Chart(convCanvasRef.current, {
          type: 'line',
          data: {
            labels: alnsStats.latest_hist.map((_, i) => (i === 0 ? '0' : String(i * 10))),
            datasets: [
              {
                label: 'ALNS Best Objective',
                data: alnsStats.latest_hist,
                borderColor: '#0d9488',
                backgroundColor: 'rgba(13, 148, 136, 0.12)',
                fill: true,
                tension: 0.25,
                pointRadius: 2,
              },
            ],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: {
              x: { title: { display: true, text: 'Iteration' } },
              y: { title: { display: true, text: 'Objective Value' } },
            },
          },
        })
      );
    }

    const weightEntries = Object.entries(alnsStats.latest_weights || {});
    if (weightsCanvasRef.current && weightEntries.length > 0) {
      charts.push(
        new Chart(weightsCanvasRef.current, {
          type: 'bar',
          data: {
            labels: weightEntries.map(([k]) => k.replace(/_/g, ' ')),
            datasets: [
              {
                label: 'Adaptive Weight',
                data: weightEntries.map(([, v]) => v),
                backgroundColor: '#0d9488',
                borderRadius: 5,
              },
            ],
          },
          options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
          },
        })
      );
    }

    return () => charts.forEach((c) => c.destroy());
  }, [alnsStats]);

  async function save(reset = false) {
    clearFlashes();
    setError('');
    setSaving(true);
    const res = await apiFetch<{ params: Record<string, number>; message?: string }>(
      '/api/admin/settings',
      {
        method: 'POST',
        body: JSON.stringify(reset ? { reset: true } : values),
      }
    );
    setSaving(false);
    setConfirmReset(false);

    if (!res.ok) {
      setError(res.error || 'Invalid parameter value.');
      return;
    }

    if (res.data.params) {
      const p = res.data.params;
      setValues({
        iterations: String(p.iterations ?? 400),
        destroy_min: String(p.destroy_min ?? 0.15),
        destroy_max: String(p.destroy_max ?? 0.4),
        start_temperature_pct: String(p.start_temperature_pct ?? 0.05),
        cooling_rate: String(p.cooling_rate ?? 0.995),
        reaction_factor: String(p.reaction_factor ?? 0.2),
        distance_weight: String(p.distance_weight ?? 1.0),
      });
    }
    flash(
      res.data.message || 'ALNS parameters saved. New itinerary requests will use these values.',
      'success'
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    await save(false);
  }

  if (loadingAuth || loading) {
    return <PageSkeleton />;
  }

  const latestRun = alnsStats?.recent_metrics?.[0] || null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="ALNS Optimisation Engine & Parameters"
        description="PackMY uses Adaptive Large Neighborhood Search (ALNS) as its sole itinerary optimization engine."
        actions={
          <button
            type="button"
            disabled={saving}
            onClick={() => setConfirmReset(true)}
            className="btn-secondary"
          >
            <RotateCcw className="h-4 w-4" />
            Reset Defaults
          </button>
        }
      />

      {/* Selected Algorithm Status Banner */}
      <div className="surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-lg bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center shrink-0">
            <Cpu className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
                Selected Optimization Algorithm: Adaptive Large Neighborhood Search (ALNS)
              </h2>
              <Badge variant="success" dot>
                Active
              </Badge>
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              4 Destroy Operators · 3 Repair Operators · Intra-Day 2-Opt Polish · Adaptive Roulette-Wheel Selection
            </p>
          </div>
        </div>
        <div className="text-xs text-zinc-500 shrink-0">
          Configured budget: <strong className="text-zinc-900 dark:text-zinc-100">{values.iterations} iterations</strong>
        </div>
      </div>

      {/* Live ALNS Telemetry KPIs */}
      {alnsStats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="surface p-4">
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>Optimised Itineraries</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-bold text-zinc-950 dark:text-zinc-50 mt-1.5">
              {alnsStats.stats.itineraries}
            </p>
            <p className="text-xs text-zinc-500 mt-0.5">Completed ALNS runs</p>
          </div>
          <div className="surface p-4">
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>Latest Best Objective</span>
              <Activity className="h-4 w-4 text-brand-600" />
            </div>
            <p className="text-2xl font-bold text-zinc-950 dark:text-zinc-50 mt-1.5">
              {latestRun ? latestRun.best_objective.toFixed(2) : '—'}
            </p>
            <p className="text-xs text-zinc-500 mt-0.5">
              {latestRun ? `${latestRun.iterations} iterations` : 'No runs recorded yet'}
            </p>
          </div>
          <div className="surface p-4">
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>Avg Objective Gain</span>
              <TrendingUp className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-bold text-zinc-950 dark:text-zinc-50 mt-1.5">
              +{alnsStats.stats.avg_improve.toFixed(1)}%
            </p>
            <p className="text-xs text-zinc-500 mt-0.5">Above initial construction</p>
          </div>
          <div className="surface p-4">
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>Avg Execution Time</span>
              <Clock className="h-4 w-4 text-sky-600" />
            </div>
            <p className="text-2xl font-bold text-zinc-950 dark:text-zinc-50 mt-1.5">
              {alnsStats.stats.avg_runtime.toFixed(1)} ms
            </p>
            <p className="text-xs text-zinc-500 mt-0.5">Per ALNS itinerary</p>
          </div>
        </div>
      )}

      {/* ALNS Convergence & Operator Weight Charts (when runs exist in DB) */}
      {alnsStats && alnsStats.latest_hist.length > 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 surface p-5">
            <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50 mb-3">
              Latest ALNS Convergence Curve
            </h3>
            <div className="h-56">
              <canvas ref={convCanvasRef} />
            </div>
          </div>
          <div className="lg:col-span-5 surface p-5">
            <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50 mb-3">
              Latest Adaptive Operator Weights
            </h3>
            <div className="h-56">
              <canvas ref={weightsCanvasRef} />
            </div>
          </div>
        </div>
      )}

      {error && <AlertBanner variant="error" message={error} onDismiss={() => setError('')} />}

      {/* Hyperparameter Form */}
      <form onSubmit={handleSubmit} className="surface overflow-hidden max-w-4xl">
        <div className="px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
          <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
            ALNS Hyperparameter Configuration
          </h3>
        </div>
        <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80">
          {FIELDS.map(([key, label, step, help]) => (
            <div key={key} className="p-5 grid sm:grid-cols-12 gap-3 sm:gap-6 items-start">
              <div className="sm:col-span-7">
                <label className="text-sm font-medium text-zinc-900 dark:text-zinc-100" htmlFor={key}>
                  {label}
                </label>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 leading-relaxed">
                  {help}
                </p>
              </div>
              <div className="sm:col-span-5">
                <input
                  className="input tabular-nums"
                  type="number"
                  step={step}
                  id={key}
                  name={key}
                  value={values[key]}
                  onChange={(e) => setValues((prev) => ({ ...prev, [key]: e.target.value }))}
                  required
                />
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60 px-5 py-3.5">
          <button disabled={saving} className="btn-accent">
            {saving ? 'Saving...' : 'Save ALNS Parameters'}
          </button>
        </div>
      </form>

      <ConfirmDialog
        open={confirmReset}
        title="Reset ALNS parameters"
        description="Restore all ALNS solver parameters to their default values? This will take effect for future itinerary generations."
        confirmLabel="Reset to defaults"
        variant="primary"
        loading={saving}
        onConfirm={() => save(true)}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
}
