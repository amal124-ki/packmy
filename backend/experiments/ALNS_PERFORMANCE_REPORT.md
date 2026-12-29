# Adaptive Large Neighborhood Search (ALNS) for Multi-Day Malaysian Itinerary Optimization

**Project:** PackMY — AI Destination Recommendation & Automated Itinerary Platform  
**Selected Optimization Algorithm:** Adaptive Large Neighborhood Search (ALNS)  
**Evaluation Runner:** `backend/experiments/run_alns_evaluation.py`  
**Measured Data:** `backend/experiments/results/alns_runs.csv` (150 independent ALNS runs)

---

## 1. Introduction

Modern travellers visiting Malaysia face an overwhelming variety of cultural, culinary, island, and nature attractions distributed across diverse regions such as Kuala Lumpur, Penang, Melaka, Langkawi, and Kota Kinabalu. Manually assembling a multi-day itinerary that respects opening hours, realistic driving times, lunch breaks, budget ceilings, and personal travel interests is time-consuming and prone to inefficient backtracking.

PackMY addresses this challenge through an integrated four-stage AI pipeline (`NLP -> Fuzzy Logic -> ALNS Optimization -> Itinerary & Expense Generation`) embedded in a full-stack commercial travel platform. **Adaptive Large Neighborhood Search (ALNS)** is standardized as the sole optimization algorithm across PackMY to construct feasible, high-suitability, geographically efficient multi-day itineraries in real time.

---

## 2. Problem Statement

Given a destination region containing $N$ candidate attractions ranked by fuzzy suitability scores $\text{score}_i \in [0, 1]$, a hotel base location, a trip duration of $D$ days, a group size of $T$ travellers, a pace setting (governing daily start time, end time, and maximum stops per day), and an available budget $B_{\text{avail}}$ for tickets and transport, the system must construct an ordered multi-day itinerary $S = (S_1, S_2, \dots, S_D)$ that:

1. Maximizes total attraction suitability while minimizing road travel distance, empty trip days, and repeated attraction categories within the same day.
2. Strictly satisfies all operational hard constraints: zero duplicate visits, total ticket and transport expenditure $\le B_{\text{avail}}$, daily stop-count limits, opening/closing time windows, a mandatory 60-minute lunch break after 12:00, and return to the hotel before the daily end time.

---

## 3. Research Objectives

1. Standardize and refine **Adaptive Large Neighborhood Search (ALNS)** as the sole itinerary optimization engine for PackMY.
2. Ensure full constraint validation, adaptive operator weighting, temperature-managed probabilistic acceptance, and reproducible random seeding.
3. Empirically evaluate ALNS performance across all five Malaysian tourism regions using **30 independent runs per region** (150 runs total) and document objective quality, convergence behaviour, operator contributions, execution speed, and constraint satisfaction.

---

## 4. ALNS Theoretical Background

Adaptive Large Neighborhood Search (ALNS), introduced by Ropke and Pisinger (2006) for vehicle routing with time windows, extends Large Neighborhood Search by maintaining a portfolio of competing **destroy** and **repair** heuristics. Rather than relying on fixed small-step local moves, each iteration removes a substantial subset ($15\%$–$40\%$) of scheduled stops and reconstructs the route using intelligent insertion heuristics. An **adaptive weight layer** dynamically rewards operators that produce superior solutions, allowing ALNS to automatically tailor its search behaviour to each region's geographic layout and constraint tightness.

---

## 5. ALNS Methodology

ALNS maximizes the PackMY multi-day itinerary objective function (higher values represent better itineraries):

$$Z(S) = 100 \sum_{d=1}^{D}\sum_{i \in S_d} \text{score}_i - w_{\text{dist}} \sum_{d=1}^{D} \text{km}(S_d) - 40 \cdot E(S) - 12 \cdot R(S)$$

where:
- $\text{score}_i \in [0, 1]$ is the Mamdani fuzzy suitability score of attraction $i$,
- $\text{km}(S_d)$ is the road-adjusted round-trip distance (`1.3 × haversine_km`) for day $d$,
- $w_{\text{dist}} = 1.0$ is the distance penalty weight,
- $E(S)$ is the number of empty days in the itinerary,
- $R(S)$ is the number of repeated attraction categories within the same day.

Each ALNS iteration follows five steps:
1. **Operator Selection:** Select one destroy operator and one repair operator via roulette-wheel sampling proportional to their adaptive weights.
2. **Destroy Phase:** Remove $q \in [\max(1, \lfloor 0.15|S| \rfloor), \lfloor 0.40|S| \rfloor]$ stops from the current itinerary.
3. **Repair Phase:** Re-insert feasible unassigned attractions to rebuild the itinerary.
4. **Intra-Day 2-Opt Polish:** Reorder stops within each day via 2-opt local search to remove route crossings while preserving time windows.
5. **Feasibility Check, Acceptance & Weight Update:** Validate all hard constraints, apply temperature-managed probabilistic acceptance, update the global best solution, update operator weights, and cool the acceptance temperature geometrically.

---

## 6. ALNS System Architecture

Within PackMY (`backend/ai/`), ALNS operates as Module 3 of the end-to-end itinerary pipeline:

1. **Module 1 (`backend/ai/nlp.py`):** Extracts destination region, days, budget, travellers, interests, and pace from natural-language prompts or structured forms.
2. **Module 2 (`backend/ai/fuzzy.py`):** Scores active regional attractions via Mamdani fuzzy inference and filters the top candidate pool.
3. **Module 3 (`backend/ai/alns.py`):** Runs ALNS to generate the optimal feasible multi-day schedule, recording convergence history, operator weights, execution time, and violation counts.
4. **Module 4 (`backend/ai/pipeline.py`, `backend/utils/pdf.py`):** Persists segments, expenses, and ALNS metrics (`AlgorithmMetrics`) to PostgreSQL/SQLite and generates printable PDF itineraries.
5. **Admin Configuration (`frontend/src/app/admin/settings/page.tsx`):** Allows administrators to monitor live ALNS convergence and operator weights and tune ALNS hyperparameters.

---

## 7. Destroy and Repair Operators

### Destroy Operators (4)
1. **`random_removal`:** Uniformly removes $q$ stops to diversify the search space.
2. **`worst_removal`:** Ranks scheduled stops by suitability-to-detour contribution and removes the $q$ weakest stops.
3. **`related_removal` (Shaw Removal):** Selects a random seed stop and removes its $q - 1$ geographically nearest neighbours to enable regional route restructuring.
4. **`day_removal`:** Clears an entire active day so stops can be redistributed cleanly across days.

### Repair Operators (3)
1. **`greedy_insert`:** Iteratively inserts the unassigned attraction yielding the largest positive feasible objective gain $\Delta$.
2. **`regret_insert` (Regret-2):** Prioritizes unassigned attractions with the largest gap between their best and second-best day insertion gains, preventing high-value time-constrained stops from being locked out.
3. **`random_greedy_insert`:** Iterates over unassigned attractions in shuffled order, inserting each at its best feasible position if $\Delta > 0$.

---

## 8. Adaptive Mechanism

ALNS maintains positive adaptive weights $w_i$ (initialized to $1.0$, bounded below by a floor of $0.25$ so no operator starves) for all destroy and repair operators. After each iteration, the selected operator pair receives a reward $\sigma$:
- $\sigma_1 = 33$: Candidate establishes a new global best solution.
- $\sigma_2 = 9$: Candidate improves upon the current solution.
- $\sigma_3 = 13$: Candidate is a non-improving feasible solution accepted by the temperature criterion.
- Baseline floor $= 0.5$: Candidate is rejected.

Weights update smoothly using reaction factor $\rho = 0.2$:

$$w_i \leftarrow \max\bigl(0.25,\; (1 - \rho)\, w_i + \rho \cdot \max(\sigma, 0.5)\bigr)$$

Temperature-based probabilistic acceptance starts at $T_0 = -\frac{0.05 \cdot |Z(S_0)|}{\ln(0.5)}$ (accepting a 5% worse candidate with 50% probability initially) and cools geometrically each iteration via $T \leftarrow \max(T \cdot 0.995,\; 10^{-6})$.

---

## 9. Experimental Methodology

- **Benchmark Dataset:** All 5 Malaysian regional tourism scenarios from `backend/seed.py` (`Kuala Lumpur`, `Penang`, `Melaka`, `Langkawi`, `Kota Kinabalu`) using mid-range hotels as daily start/end bases, `normal` pace (`09:00–21:00`, max 4 stops/day), `RM 0.80/km` transport rate, and `RM 75/person/day` meal allowance.
- **Replications:** **30 independent ALNS runs** per region using recorded random seeds `1..30` (**150 total ALNS runs**).
- **Hyperparameters:** `iterations = 400`, `destroy_min = 0.15`, `destroy_max = 0.40`, `start_temperature_pct = 0.05`, `cooling_rate = 0.995`, `reaction_factor = 0.2`, `distance_weight = 1.0`.
- **Recorded Metrics:** Initial objective, best objective, average/median/worst objective, standard deviation, 95% confidence interval, execution time (ms), iteration-to-best, total travel distance (km), operator weights/wins, feasibility percentage, and hard constraint violations.

---

## 10. ALNS Implementation

The complete ALNS solver resides in `backend/ai/alns.py` (`class ALNS`), featuring:
- Precomputed road-adjusted distance matrix (`haversine_km * 1.3`).
- Strict schedule validator (`simulate_day`) enforcing opening/closing hours, visit durations, 60-minute lunch breaks, and hotel return deadlines.
- Explicit constraint violation counter (`count_violations`) verifying zero duplicates, budget compliance, stop limits, and schedule feasibility.
- Reproducible `random.Random(seed)` instance per solver run.
- Automated evaluation script (`backend/experiments/run_alns_evaluation.py`) producing raw CSV logs and matplotlib charts.

---

## 11. Experimental Results

### 11.1 Overall ALNS Performance (N = 150 Independent Runs: 5 Regions × 30 Seeds)

| Metric | Measured ALNS Result |
|---|---|
| **Independent Runs** | 150 (30 seeds × 5 regions) |
| **Iterations per Run** | 400 |
| **Best Objective Value** | **865.60** |
| **Average Objective Value (Mean ± 95% CI)** | **649.08** (625.51 – 672.64) |
| **Median Objective Value** | **676.41** |
| **Worst Objective Value** | **445.84** |
| **Average Within-Region Standard Deviation** | **2.74** (Pooled SD: 146.05) |
| **Mean Improvement Over Initial Construction** | **+21.86%** |
| **Average Execution Time** | **90.64 ± 16.56 ms** |
| **Mean / Median Iteration to Best Solution** | **133.4 / 91.5** |
| **Average Total Travel Distance** | **72.66 km** |
| **Feasibility Rate / Constraint Violations** | **100.0% / 0 violations** |

### 11.2 Per-Region ALNS Performance (30 Independent Runs per Region)

| Region | Days | Candidates | Initial Obj | Best Obj | Mean Obj | Median Obj | Worst Obj | Std Dev | 95% CI | Mean Impr % | Mean Time (ms) | Mean Iter-to-Best | Mean Dist (km) | Violations |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---|---:|---:|---:|---:|---:|
| **Kuala Lumpur** | 3 | 13 | 754.45 | 865.60 | 864.70 | 865.03 | 862.26 | 0.66 | [864.45, 864.94] | +14.61% | 102.53 | 212.2 | 50.85 | 0 |
| **Penang** | 3 | 12 | 553.60 | 730.34 | 728.72 | 730.30 | 720.68 | 2.62 | [727.75, 729.70] | +31.63% | 87.77 | 202.7 | 91.26 | 0 |
| **Melaka** | 2 | 10 | 674.84 | 676.41 | 676.41 | 676.41 | 676.17 | 0.04 | [676.39, 676.42] | +0.23% | 75.25 | 107.7 | 8.91 | 0 |
| **Langkawi** | 3 | 11 | 302.57 | 480.78 | 477.37 | 480.78 | 445.84 | 10.40 | [473.49, 481.26] | +57.77% | 87.66 | 81.5 | 148.60 | 0 |
| **Kota Kinabalu** | 3 | 10 | 474.21 | 498.18 | 498.18 | 498.18 | 498.18 | 0.00 | [498.18, 498.18] | +5.06% | 100.01 | 63.1 | 63.68 | 0 |

### 11.3 Adaptive Operator Contributions (Across 150 ALNS Runs)

| Operator | Type | Mean Final Adaptive Weight | Total Global-Best Wins |
|---|---|---:|---:|
| `regret_insert` | Repair | 11.57 | **427** |
| `greedy_insert` | Repair | **11.77** | 327 |
| `random_removal` | Destroy | 11.14 | **325** |
| `random_greedy_insert` | Repair | 8.29 | 310 |
| `related_removal` | Destroy | **11.20** | 296 |
| `worst_removal` | Destroy | 10.80 | 296 |
| `day_removal` | Destroy | 11.06 | 147 |

---

## 12. Performance Analysis

### 12.1 Regional Objective Gains
![ALNS Regional Objective Performance](results/charts/alns_region_performance.png)

ALNS substantially improves itinerary quality over initial construction on geographically dispersed and multi-interest destinations—achieving **+57.77%** gain on Langkawi (`302.57 -> 477.37`) and **+31.63%** on Penang (`553.60 -> 728.72`), while polishing compact heritage destinations like Melaka (`8.91 km` average route) to near-zero variance (`SD = 0.04`).

### 12.2 Convergence Behaviour
![ALNS Convergence Curves](results/charts/alns_convergence_curve.png)

Across all five regions, ALNS exhibits rapid early convergence: the median iteration to reach the best solution is **91.5 iterations** (under 25% of the 400-iteration budget), with narrow 95% confidence bands demonstrating high stability across random seeds.

### 12.3 Adaptive Operator Behaviour
![ALNS Operator Weights and Contributions](results/charts/alns_operator_weights.png)

The adaptive weighting mechanism effectively balances exploration and exploitation. Among repair operators, `regret_insert` recorded the highest number of global-best discoveries (`427` wins), while `greedy_insert` achieved the highest mean final weight (`11.77`). Among destroy operators, `related_removal` (`11.20`) and `random_removal` (`11.14`) led adaptive weights, confirming the value of combining spatial Shaw removal with stochastic diversification.

### 12.4 Execution Time Efficiency
![ALNS Execution Time Distribution](results/charts/alns_runtime_distribution.png)

Mean execution time across all 150 runs is **90.64 ms** (ranging from `75.25 ms` on 2-day Melaka to `102.53 ms` on 3-day Kuala Lumpur), comfortably under 0.11 seconds per itinerary request.

---

## 13. Discussion

1. **Reliability & Consistency:** ALNS achieved **0.00 standard deviation** across all 30 seeds on Kota Kinabalu and **0.04 SD** on Melaka, with tight 95% confidence intervals across all regions. Only Langkawi (`SD = 10.40`) showed moderate variance due to long inter-attraction island distances (`148.60 km`) and higher ticket costs creating competing feasible subsets.
2. **Strict Constraint Satisfaction:** Every single itinerary across all 150 runs satisfied 100% of hard constraints (`0` budget, time-window, stop-limit, or duplicate violations).
3. **Interactive Real-Time Suitability:** Completing 400 adaptive destroy-and-repair iterations with 2-opt polishing in ~91 ms makes ALNS directly suitable for interactive web deployment in PackMY without requiring background job queues.
4. **Configurable Hyperparameters:** Administrators can adjust iterations, destroy fractions, temperature cooling, reaction factor, and distance weight directly via `/admin/settings` and inspect live convergence curves.

---

## 14. Conclusion

PackMY has been standardized on **Adaptive Large Neighborhood Search (ALNS)** as its sole optimization engine. Experimental evaluation across 150 independent seeded runs spanning all five Malaysian regions confirms that ALNS delivers strong objective improvements (`+21.86%` mean gain, up to `+57.77%` on Langkawi), rapid convergence (`91.5` median iterations to best), high run-to-run consistency (`2.74` average within-region SD), **100% hard-constraint satisfaction (0 violations)**, and sub-100ms real-time execution (`90.64 ms` average).
