"""
PackMY ALNS Performance Evaluation Runner
=========================================
Executes 30 independent seeded runs of Adaptive Large Neighborhood Search (ALNS)
across all 5 Malaysian tourism regions, saves raw & aggregated CSVs, and generates
ALNS-only performance and convergence graphs.

Usage:
    python backend/experiments/run_alns_evaluation.py
"""
import csv
import math
import os
import sys
from collections import defaultdict
from types import SimpleNamespace

import numpy as np
from scipy import stats

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from ai import fuzzy
from ai.alns import ALNS, DEFAULT_PARAMS, PACE_SETTINGS
from ai.pipeline import TRANSPORT_RATE_PER_KM
from seed import ATTRACTIONS, HOTELS

RESULTS_DIR = os.path.join(os.path.dirname(__file__), "results")
CHARTS_DIR = os.path.join(RESULTS_DIR, "charts")

NUM_RUNS = 30
SEEDS = list(range(1, NUM_RUNS + 1))
ITERATIONS = int(DEFAULT_PARAMS["iterations"])  # 400 iterations

TEST_CASES = [
    ("Kuala Lumpur", 3, 1800, 2, ["culture", "food", "nature"], "normal"),
    ("Penang", 3, 1500, 2, ["food", "history", "nature"], "normal"),
    ("Melaka", 2, 1000, 2, ["history", "culture", "food"], "normal"),
    ("Langkawi", 3, 2200, 2, ["beach", "nature", "adventure"], "normal"),
    ("Kota Kinabalu", 3, 2000, 2, ["nature", "beach", "culture"], "normal"),
]


def _make_asset(name, cat, tags, lat, lon, cost, mins, op, cl, rating, desc, region):
    obj = SimpleNamespace(
        name=name,
        category=cat,
        tags=tags,
        region=region,
        latitude=lat,
        longitude=lon,
        est_cost=cost,
        visit_minutes=mins,
        open_time=op,
        close_time=cl,
        rating=rating,
        description=desc,
    )
    obj.tag_list = lambda: {w.strip().lower() for w in ([cat] + tags.split(",")) if w.strip()}
    return obj


def prepare_scenarios():
    scenarios = []
    for region, days, budget, travellers, interests, pace in TEST_CASES:
        attractions = [_make_asset(*row, region) for row in ATTRACTIONS[region]]
        hotel = HOTELS[region][1]
        base = (hotel[1], hotel[2])
        budget_left = budget - hotel[3] * (days - 1) - 75 * travellers * days
        max_stops = PACE_SETTINGS[pace][2]
        allowance = budget_left / travellers / max(days * 3, 1)

        ranked = fuzzy.rank_attractions(
            attractions,
            interests,
            allowance,
            *base,
            top_n=min(30, days * max_stops * 2 + 6),
            min_keep=days * 2,
        )
        scenarios.append({
            "region": region,
            "days": days,
            "budget": budget,
            "budget_left": budget_left,
            "travellers": travellers,
            "interests": interests,
            "pace": pace,
            "hotel_name": hotel[0],
            "base": base,
            "ranked": ranked,
        })
    return scenarios


def ci95(arr):
    a = np.asarray(arr, dtype=float)
    mean = float(np.mean(a))
    if len(a) < 2:
        return mean, mean
    se = float(stats.sem(a))
    h = float(se * stats.t.ppf(0.975, len(a) - 1))
    return mean - h, mean + h


def run_evaluation():
    os.makedirs(RESULTS_DIR, exist_ok=True)
    os.makedirs(CHARTS_DIR, exist_ok=True)

    scenarios = prepare_scenarios()
    raw_rows = []
    conv_all = []
    conv_by_region = defaultdict(list)
    op_weights_accum = defaultdict(list)
    op_wins_accum = defaultdict(int)

    print(
        f"\nRunning ALNS Performance Evaluation: {NUM_RUNS} independent runs x {len(scenarios)} regions "
        f"= {NUM_RUNS * len(scenarios)} runs ({ITERATIONS} iterations each)...\n"
    )

    for sc in scenarios:
        region = sc["region"]
        print(
            f"  Region: {region:<14} | Days: {sc['days']} | Candidates: {len(sc['ranked']):>2} | "
            f"Budget Left: RM {sc['budget_left']:.0f}"
        )
        for seed in SEEDS:
            solver = ALNS(
                sc["ranked"],
                sc["base"],
                sc["days"],
                sc["pace"],
                sc["budget_left"],
                sc["travellers"],
                TRANSPORT_RATE_PER_KM,
                params={"iterations": ITERATIONS, "seed": seed},
            )
            res = solver.run(record_every=1)
            raw_rows.append({
                "region": region,
                "days": sc["days"],
                "candidates": len(sc["ranked"]),
                "seed": seed,
                "initial_objective": round(res["initial_objective"], 4),
                "best_objective": round(res["objective"], 4),
                "improvement_pct": round(res["improvement_pct"], 4),
                "runtime_ms": round(res["runtime_ms"], 4),
                "iterations": res["iterations"],
                "best_iteration": res["best_iteration"],
                "total_km": round(res["total_km"], 3),
                "total_cost": round(res["total_cost"], 2),
                "stops": res["stops"],
                "feasible": int(res["feasible"]),
                "constraint_violations": res["constraint_violations"],
            })
            hist = res["history"]
            while len(hist) <= ITERATIONS:
                hist.append(hist[-1])
            conv_all.append(hist[: ITERATIONS + 1])
            conv_by_region[region].append(hist[: ITERATIONS + 1])
            for k, v in res["operator_weights"].items():
                op_weights_accum[k].append(v)
            for k, v in res["operator_wins"].items():
                op_wins_accum[k] += v

    # 1. Raw runs CSV
    raw_csv = os.path.join(RESULTS_DIR, "alns_runs.csv")
    with open(raw_csv, "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(raw_rows[0].keys()))
        writer.writeheader()
        writer.writerows(raw_rows)

    # 2. Convergence CSV
    conv_arr = np.asarray(conv_all, dtype=float)
    conv_csv = os.path.join(RESULTS_DIR, "alns_convergence.csv")
    with open(conv_csv, "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["iteration", "mean_objective", "std_objective", "min_objective", "max_objective"])
        for it in range(ITERATIONS + 1):
            col = conv_arr[:, it]
            writer.writerow([
                it,
                round(float(np.mean(col)), 4),
                round(float(np.std(col, ddof=1)), 4),
                round(float(np.min(col)), 4),
                round(float(np.max(col)), 4),
            ])

    def summarize(rows):
        objs = [r["best_objective"] for r in rows]
        inits = [r["initial_objective"] for r in rows]
        imps = [r["improvement_pct"] for r in rows]
        times = [r["runtime_ms"] for r in rows]
        b_it = [r["best_iteration"] for r in rows]
        kms = [r["total_km"] for r in rows]
        viols = [r["constraint_violations"] for r in rows]
        feas = [r["feasible"] for r in rows]
        lo, hi = ci95(objs)
        return {
            "runs": len(rows),
            "initial_objective": round(float(np.mean(inits)), 4),
            "best": round(float(np.max(objs)), 4),
            "worst": round(float(np.min(objs)), 4),
            "mean": round(float(np.mean(objs)), 4),
            "median": round(float(np.median(objs)), 4),
            "std": round(float(np.std(objs, ddof=1)), 4),
            "ci95_low": round(lo, 4),
            "ci95_high": round(hi, 4),
            "mean_improvement_pct": round(float(np.mean(imps)), 4),
            "mean_runtime_ms": round(float(np.mean(times)), 4),
            "std_runtime_ms": round(float(np.std(times, ddof=1)), 4),
            "mean_best_iteration": round(float(np.mean(b_it)), 2),
            "median_best_iteration": round(float(np.median(b_it)), 2),
            "mean_km": round(float(np.mean(kms)), 2),
            "feasibility_pct": round(float(np.mean(feas) * 100.0), 2),
            "total_violations": int(np.sum(viols)),
        }

    overall = summarize(raw_rows)
    with open(os.path.join(RESULTS_DIR, "alns_summary_overall.csv"), "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=list(overall.keys()))
        writer.writeheader()
        writer.writerow(overall)

    region_summaries = {}
    with open(os.path.join(RESULTS_DIR, "alns_summary_by_region.csv"), "w", newline="", encoding="utf-8") as f:
        fieldnames = ["region"] + list(overall.keys())
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for sc in scenarios:
            reg = sc["region"]
            s = summarize([r for r in raw_rows if r["region"] == reg])
            region_summaries[reg] = s
            writer.writerow({"region": reg, **s})

    op_stats = {
        k: {
            "mean_weight": round(float(np.mean(v)), 3),
            "total_global_best_wins": int(op_wins_accum[k]),
        }
        for k, v in op_weights_accum.items()
    }
    with open(os.path.join(RESULTS_DIR, "alns_operators.csv"), "w", newline="", encoding="utf-8") as f:
        writer = csv.writer(f)
        writer.writerow(["operator", "mean_final_weight", "total_global_best_wins"])
        for k, v in op_stats.items():
            writer.writerow([k, v["mean_weight"], v["total_global_best_wins"]])

    generate_charts(scenarios, raw_rows, region_summaries, conv_arr, conv_by_region, op_stats)

    print("\n=== ALNS OVERALL SUMMARY (N = 150 runs: 5 regions x 30 seeds) ===")
    print(
        f"Best: {overall['best']:.2f} | Worst: {overall['worst']:.2f} | "
        f"Mean: {overall['mean']:.2f} | Median: {overall['median']:.2f} | "
        f"Avg Time: {overall['mean_runtime_ms']:.2f} ms | "
        f"Mean Iter-to-Best: {overall['mean_best_iteration']:.1f} | "
        f"Feasible: {overall['feasibility_pct']:.1f}% (Violations: {overall['total_violations']})"
    )
    print("\n=== ALNS PER-REGION SUMMARY (30 independent runs each) ===")
    print(
        f"{'Region':<15} | {'Init':>7} | {'Best':>7} | {'Mean':>7} | {'Worst':>7} | "
        f"{'SD':>6} | {'Impr %':>7} | {'Time ms':>8} | {'Iter2Best':>9}"
    )
    print("-" * 92)
    for sc in scenarios:
        reg = sc["region"]
        s = region_summaries[reg]
        print(
            f"{reg:<15} | {s['initial_objective']:>7.2f} | {s['best']:>7.2f} | {s['mean']:>7.2f} | "
            f"{s['worst']:>7.2f} | {s['std']:>6.2f} | {s['mean_improvement_pct']:>6.2f}% | "
            f"{s['mean_runtime_ms']:>8.2f} | {s['mean_best_iteration']:>9.1f}"
        )
    print(f"\nSaved ALNS CSVs and charts to: {RESULTS_DIR}")


def generate_charts(scenarios, raw_rows, region_summaries, conv_arr, conv_by_region, op_stats):
    import matplotlib
    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    plt.rcParams.update({
        "font.family": "DejaVu Sans",
        "font.size": 10,
        "axes.titlesize": 12,
        "axes.titleweight": "bold",
        "axes.labelsize": 10,
        "axes.grid": True,
        "grid.alpha": 0.25,
        "figure.dpi": 160,
    })

    regions = [sc["region"] for sc in scenarios]
    x = np.arange(len(regions))
    teal = "#0d9488"
    dark = "#18181b"

    # Chart 1: ALNS Regional Objective Performance (Initial vs ALNS Mean with 95% CI & Best)
    fig, ax = plt.subplots(figsize=(10, 5.2))
    w = 0.34
    inits = [region_summaries[r]["initial_objective"] for r in regions]
    means = [region_summaries[r]["mean"] for r in regions]
    errs = [region_summaries[r]["ci95_high"] - region_summaries[r]["mean"] for r in regions]
    b1 = ax.bar(x - w / 2, inits, w, label="Initial Construction", color="#94a3b8", edgecolor="white")
    b2 = ax.bar(x + w / 2, means, w, yerr=errs, capsize=3, label="ALNS Mean (30 Runs, ±95% CI)", color=teal, edgecolor="white")
    for b in b1:
        ax.text(b.get_x() + b.get_width() / 2, b.get_height() + 8, f"{b.get_height():.1f}", ha="center", va="bottom", fontsize=8)
    for b, err in zip(b2, errs):
        ax.text(b.get_x() + b.get_width() / 2, b.get_height() + err + 8, f"{b.get_height():.1f}", ha="center", va="bottom", fontsize=8, fontweight="bold")
    ax.set_title("ALNS Objective Value Across Malaysian Regions (30 Independent Runs, Higher is Better)")
    ax.set_ylabel("Objective Value")
    ax.set_xticks(x)
    ax.set_xticklabels(regions)
    ax.legend()
    ax.set_ylim(0, max(means) * 1.16)
    fig.tight_layout()
    fig.savefig(os.path.join(CHARTS_DIR, "alns_region_performance.png"))
    plt.close(fig)

    # Chart 2: ALNS Convergence Curves per Region
    fig, ax = plt.subplots(figsize=(10, 5.2))
    steps = np.arange(ITERATIONS + 1)
    palette = ["#0d9488", "#2563eb", "#7c3aed", "#d97706", "#e11d48"]
    for reg, col in zip(regions, palette):
        arr = np.asarray(conv_by_region[reg], dtype=float)
        mean_c = np.mean(arr, axis=0)
        se_c = np.std(arr, axis=0, ddof=1) / math.sqrt(arr.shape[0])
        ax.plot(steps, mean_c, label=f"{reg} (final mean = {mean_c[-1]:.1f})", color=col, linewidth=2.0)
        ax.fill_between(steps, mean_c - 1.96 * se_c, mean_c + 1.96 * se_c, color=col, alpha=0.12)
    ax.set_title("ALNS Convergence Curves Across 400 Iterations (30 Runs per Region, ±95% CI)")
    ax.set_xlabel("ALNS Iteration")
    ax.set_ylabel("Best-So-Far Objective Value")
    ax.legend(loc="lower right", fontsize=8.5)
    fig.tight_layout()
    fig.savefig(os.path.join(CHARTS_DIR, "alns_convergence_curve.png"))
    plt.close(fig)

    # Chart 3: ALNS Adaptive Operator Weights & Global-Best Contributions
    fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(11.5, 4.8))
    ops = list(op_stats.keys())
    labels = [o.replace("_", " ").title() for o in ops]
    weights = [op_stats[o]["mean_weight"] for o in ops]
    wins = [op_stats[o]["total_global_best_wins"] for o in ops]
    y = np.arange(len(ops))
    ax1.barh(y, weights, color=teal, edgecolor="white")
    ax1.set_yticks(y)
    ax1.set_yticklabels(labels)
    ax1.invert_yaxis()
    ax1.set_xlabel("Mean Final Adaptive Weight")
    ax1.set_title("ALNS Adaptive Operator Weights (150 Runs)")
    for idx, val in enumerate(weights):
        ax1.text(val + 0.05, idx, f"{val:.2f}", va="center", fontsize=8.5)

    ax2.barh(y, wins, color=dark, edgecolor="white")
    ax2.set_yticks(y)
    ax2.set_yticklabels(labels)
    ax2.invert_yaxis()
    ax2.set_xlabel("Global-Best Improvements Found")
    ax2.set_title("Total Global-Best Contributions (150 Runs)")
    for idx, val in enumerate(wins):
        ax2.text(val + 2, idx, str(val), va="center", fontsize=8.5)
    fig.tight_layout()
    fig.savefig(os.path.join(CHARTS_DIR, "alns_operator_weights.png"))
    plt.close(fig)

    # Chart 4: ALNS Execution Time Distribution by Region
    fig, ax = plt.subplots(figsize=(10, 4.8))
    rt_data = [[r["runtime_ms"] for r in raw_rows if r["region"] == reg] for reg in regions]
    bp = ax.boxplot(rt_data, tick_labels=regions, patch_artist=True, widths=0.5)
    for patch in bp["boxes"]:
        patch.set_facecolor(teal)
        patch.set_alpha(0.65)
    for med in bp["medians"]:
        med.set_color(dark)
        med.set_linewidth(1.8)
    ax.set_title("ALNS Execution Time Distribution Across 30 Runs per Region (400 Iterations)")
    ax.set_ylabel("Execution Time (milliseconds)")
    fig.tight_layout()
    fig.savefig(os.path.join(CHARTS_DIR, "alns_runtime_distribution.png"))
    plt.close(fig)


if __name__ == "__main__":
    run_evaluation()
