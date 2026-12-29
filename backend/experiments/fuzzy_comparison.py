"""
Fuzzy scoring vs simpler scoring methods, all feeding the same ALNS optimiser.
Methods: rating only, crisp weighted sum, crisp rules (same 27 rules, hard cut-offs), PackMY fuzzy (Mamdani).
Run from backend/:  python experiments/fuzzy_comparison.py
"""
import itertools, json, os, statistics, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from types import SimpleNamespace
from ai import fuzzy
from ai.alns import ALNS, PACE_SETTINGS
from ai.pipeline import TRANSPORT_RATE_PER_KM
from seed import ATTRACTIONS, HOTELS

fuzzy.load_params(os.path.join(os.path.dirname(fuzzy.__file__), "fuzzy_params_survey1.json"))

def make_asset(name, cat, tags, lat, lon, cost, mins, op, cl, rating, desc, region):
    o = SimpleNamespace(name=name, category=cat, tags=tags, region=region, latitude=lat, longitude=lon,
                        est_cost=cost, visit_minutes=mins, open_time=op, close_time=cl, rating=rating, description=desc)
    o.tag_list = lambda: {w.strip().lower() for w in ([cat] + tags.split(",")) if w.strip()}
    return o

# crisp cut-offs = cross-over points of the PackMY membership functions
def crisp_level(x, cuts):  # returns 0,1,2 with 2 = best
    return 0 if x < cuts[0] else (1 if x < cuts[1] else 2)
RULES = {(r["interest"], r["budget"], r["distance"]): ["very_low", "low", "medium", "high", "very_high"].index(r["output"])
         for r in fuzzy.rule_table()}
I_SETS, B_SETS, D_SETS = ["low", "medium", "high"], ["expensive", "moderate", "cheap"], ["far", "moderate", "near"]

def score(method, a, inp):
    if method == "Rating only":
        return a.rating / 5
    if method == "Crisp weighted sum":
        return 0.5 * inp["interest"] + 0.25 * (1 - inp["budget"] / 2) + 0.25 * (1 - inp["distance"] / 60)
    if method == "Crisp rules":
        i = crisp_level(inp["interest"], (0.375, 0.625))
        b = 2 - crisp_level(inp["budget"], (0.41, 1.315))   # lower BAR is better
        d = 2 - crisp_level(inp["distance"], (6.8, 31.8))
        return RULES[(I_SETS[i], B_SETS[b], D_SETS[d])] / 4
    return fuzzy.suitability(inp)

METHODS = ["Rating only", "Crisp weighted sum", "Crisp rules", "PackMY fuzzy"]
PROFILES = {
    "Kuala Lumpur": [["culture", "food"], ["nature", "family"]],
    "Penang": [["history", "food"], ["nature", "beach"]],
    "Melaka": [["history", "culture"], ["food", "shopping"]],
    "Langkawi": [["beach", "nature"], ["culture", "shopping"]],
    "Kota Kinabalu": [["nature", "beach"], ["culture", "food"]],
}
ALLOWANCE_LEVELS = [20, 50, 150]   # RM per person per stop (budget level of the trip)
TRIPS = [(1, "normal"), (2, "relaxed")]
SEEDS = [1, 2, 3]
TRAVELLERS = 2

rows = []
for region, rows_ in ATTRACTIONS.items():
    assets = [make_asset(*r, region) for r in rows_]
    hotel = HOTELS[region][1]
    base = (hotel[1], hotel[2])
    for interests, allow, (days, pace), seed in itertools.product(PROFILES[region], ALLOWANCE_LEVELS, TRIPS, SEEDS):
        stops = PACE_SETTINGS[pace][2]
        budget_left = allow * TRAVELLERS * days * stops
        inputs = {a.name: fuzzy.compute_inputs(a, interests, allow, *base) for a in assets}
        for m in METHODS:
            scored = [{"asset": a, "score": score(m, a, inputs[a.name])} for a in assets
                      if a.est_cost * TRAVELLERS <= budget_left]
            scored.sort(key=lambda r: (r["score"], r["asset"].rating), reverse=True)
            distinct = len({round(r["score"], 4) for r in scored}) / max(len(scored), 1)
            ranked = scored[:min(25, days * stops * 2 + 6)]
            res = ALNS(ranked, base, days, pace, budget_left, TRAVELLERS, TRANSPORT_RATE_PER_KM,
                       params={"iterations": 400, "seed": seed}).run()
            best = res["solution"]
            chosen = [ranked[i]["asset"] for d in best for i in d]
            ints = set(interests)
            match = [bool(a.tag_list() & ints) for a in chosen]
            bars = [inputs[a.name]["budget"] for a in chosen]
            rows.append({"region": region, "interests": "+".join(interests), "allowance": allow, "days": days,
                         "seed": seed, "method": m, "stops": len(chosen),
                         "match_pct": 100 * sum(match) / len(chosen) if chosen else 0,
                         "over_allow_pct": 100 * sum(b > 1 for b in bars) / len(chosen) if chosen else 0,
                         "mean_dist_km": statistics.mean(inputs[a.name]["distance"] for a in chosen) if chosen else 0,
                         "distinct_scores": distinct, "km_per_day": res["total_km"] / days,
                         "spend_pct": 100 * res["ticket_cost"] / budget_left})
json.dump(rows, open(os.path.join(os.path.dirname(__file__), "fuzzy_comparison_rows.json"), "w"))
print("rows", len(rows))
