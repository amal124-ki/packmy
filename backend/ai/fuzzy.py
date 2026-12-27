"""
MODULE 2 - Fuzzy Logic Destination Suitability Evaluation and Ranking
=====================================================================
Mamdani fuzzy inference (MIN implication, MAX aggregation, centroid
defuzzification) with scikit-fuzzy.

Inputs (crisp values are calculated in compute_inputs()):
    budget    - Budget Affordability Ratio (BAR) = ticket price per person /
                per-stop attraction allowance per person, capped at 2
                -> cheap, moderate, expensive
    interest  - match between the attraction and the user's interests (0..1)
                -> low, medium, high
    distance  - straight-line km from the hotel (or region centre), capped at 60
                -> near, moderate, far
Output:
    suitability (0..1) -> very low, low, medium, high, very high

All membership-function parameters, the rule weights and the interest weights
are read from fuzzy_params.json, so the survey results can be updated without
changing this code (see tools/analyze_survey2.py).

The 27 rules (3 x 3 x 3) are generated from one formula:
    level  i, b, d in {0, 1, 2}   (2 = best: high interest, cheap, near)
    k = round_half_down( 4 * (wI*i + wB*b + wD*d) / (2 * (wI + wB + wD)) )
    k = 0..4 -> very low .. very high
With the provisional weights (0.5, 0.25, 0.25) this is k = round(i + (b + d) / 2),
which reproduces Survey 1 Q8 and Q9.
"""
import json
import math
import os

import numpy as np
import skfuzzy as fuzz
from skfuzzy import control as ctrl

PARAMS_PATH = os.path.join(os.path.dirname(__file__), "fuzzy_params.json")

INTEREST_SETS = ["low", "medium", "high"]          # level 0, 1, 2
BUDGET_SETS = ["expensive", "moderate", "cheap"]    # level 0, 1, 2
DISTANCE_SETS = ["far", "moderate", "near"]         # level 0, 1, 2
OUTPUT_SETS = ["very_low", "low", "medium", "high", "very_high"]

# Food stops (hawker centres, night markets) are paid from the meal budget, which is
# already deducted before the attraction allowance is calculated, so their price is not
# counted again as an entry ticket.
MEAL_CATEGORIES = {"food"}

_PARAMS = None
_SIMS = {}  # cache: (budget params, distance params) -> simulation


# ------------------------------------------------------------------ parameters
def load_params(path=None):
    """Read fuzzy_params.json (cached)."""
    global _PARAMS
    if path is not None or _PARAMS is None:
        with open(path or PARAMS_PATH) as f:
            _PARAMS = json.load(f)
        _SIMS.clear()
    return _PARAMS


def rule_output_level(i, b, d, weights):
    """Output level 0..4 for one rule (ties .5 are rounded down)."""
    wi, wb, wd = weights["interest"], weights["budget"], weights["distance"]
    x = 4 * (wi * i + wb * b + wd * d) / (2 * (wi + wb + wd))
    return max(0, min(4, math.ceil(x - 0.5 - 1e-9)))


def rule_table(params=None):
    """The 27 rules as a list of dicts (used by the system and for reports)."""
    p = params or load_params()
    rows = []
    n = 0
    for i in range(3):
        for b in (2, 1, 0):
            for d in (2, 1, 0):
                n += 1
                rows.append({"rule": f"R{n}", "interest": INTEREST_SETS[i], "budget": BUDGET_SETS[b],
                             "distance": DISTANCE_SETS[d],
                             "output": OUTPUT_SETS[rule_output_level(i, b, d, p["rule_weights"])]})
    return rows


def _interp_budget(params, allowance):
    """Budget sets for this allowance.
    Option A (one set for every budget): params['budget'].
    Option B (sets differ by budget level): interpolate each parameter on log(allowance)
    between the two nearest surveyed levels; outside the range, use the nearest level."""
    by_level = params.get("budget_by_level")
    if not by_level:
        return params["budget"]
    levels = sorted((float(k), v) for k, v in by_level.items())
    if allowance <= levels[0][0]:
        return levels[0][1]
    if allowance >= levels[-1][0]:
        return levels[-1][1]
    for (l0, s0), (l1, s1) in zip(levels, levels[1:]):
        if l0 <= allowance <= l1:
            t = (math.log(allowance) - math.log(l0)) / (math.log(l1) - math.log(l0))
            return {name: [round(a + t * (b_ - a), 3) for a, b_ in zip(s0[name], s1[name])] for name in s0}
    return params["budget"]


def _distance_sets(params, region):
    by_setting = params.get("distance_by_setting")
    if not by_setting:
        return params["distance"]
    setting = (params.get("region_setting") or {}).get(region, "city")
    return by_setting.get(setting, params["distance"])


def _trap(universe, abcd):
    a, b, c, d = abcd
    return fuzz.trapmf(universe, [a, b, c, d])


# ------------------------------------------------------------------ fuzzy system
def _build_system(budget_sets, distance_sets, params):
    bmax = params.get("budget_universe_max", 2.0)
    dmax = params.get("distance_universe_max", 60.0)
    budget = ctrl.Antecedent(np.round(np.arange(0, bmax + 0.001, 0.01), 3), "budget")
    interest = ctrl.Antecedent(np.round(np.arange(0, 1.0001, 0.01), 3), "interest")
    distance = ctrl.Antecedent(np.round(np.arange(0, dmax + 0.01, 0.1), 2), "distance")
    suit = ctrl.Consequent(np.round(np.arange(0, 1.0001, 0.001), 4), "suitability",
                           defuzzify_method="centroid")

    for name, abcd in budget_sets.items():
        budget[name] = _trap(budget.universe, abcd)
    for name, abcd in params["interest"].items():
        interest[name] = _trap(interest.universe, abcd)
    for name, abcd in distance_sets.items():
        distance[name] = _trap(distance.universe, abcd)
    for name, abcd in params["output"].items():
        suit[name] = _trap(suit.universe, abcd)

    rules = [ctrl.Rule(interest[r["interest"]] & budget[r["budget"]] & distance[r["distance"]],
                       suit[r["output"]], label=r["rule"]) for r in rule_table(params)]
    return ctrl.ControlSystemSimulation(ctrl.ControlSystem(rules))


def _get_sim(allowance=None, region=None):
    params = load_params()
    bsets = _interp_budget(params, allowance or 0)
    dsets = _distance_sets(params, region)
    key = (json.dumps(bsets, sort_keys=True), json.dumps(dsets, sort_keys=True))
    if key not in _SIMS:
        _SIMS[key] = _build_system(bsets, dsets, params)
    return _SIMS[key]


# ------------------------------------------------------------------ crisp inputs
def haversine_km(lat1, lon1, lat2, lon2):
    """Straight-line distance between two GPS points in km."""
    r = 6371
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def interest_match(asset, interests):
    """0..1 - main category match plus extra tag matches (weights from fuzzy_params.json)."""
    w = load_params()["interest_weights"]
    interests = {x.strip().lower() for x in interests if x and x.strip()}
    if not interests:
        return w.get("no_interest_default", 0.5)
    category = (asset.category or "").lower()
    score = w["category"] if category in interests else 0.0
    tag_hits = len(asset.tag_list() & interests - {category})
    score += w["tag"] * tag_hits
    return min(score, 1.0)


def ticket_price(asset):
    """Entry price per person used for BAR and the trip budget (0 for food stops: see MEAL_CATEGORIES)."""
    if (asset.category or "").lower() in MEAL_CATEGORIES:
        return 0.0
    return float(asset.est_cost or 0)


def budget_affordability_ratio(price, allowance, cap=2.0):
    """BAR = ticket price / per-stop allowance (both per person). Free -> 0."""
    if price <= 0:
        return 0.0
    if allowance <= 0:
        return cap
    return float(min(price / allowance, cap))


def compute_inputs(asset, interests, allowance, base_lat, base_lon):
    params = load_params()
    return {
        "budget": budget_affordability_ratio(ticket_price(asset), allowance,
                                             params.get("budget_universe_max", 2.0)),
        "interest": float(interest_match(asset, interests)),
        "distance": float(min(haversine_km(base_lat, base_lon, asset.latitude, asset.longitude),
                              params.get("distance_universe_max", 60.0))),
    }


# ------------------------------------------------------------------ inference
def suitability(inputs, allowance=None, region=None, explain=False):
    """Mamdani inference + centroid defuzzification for one attraction.
    explain=True also returns the strongest rule, for showing the reason in the UI."""
    sim = _get_sim(allowance, region)
    for k in ("budget", "interest", "distance"):
        sim.input[k] = inputs[k]
    try:
        sim.compute()
        score = float(sim.output["suitability"])
    except (ValueError, KeyError):  # no rule fired - cannot happen with a complete rule base
        score = 0.0
    if not explain:
        return score
    return score, strongest_rule(inputs, allowance, region)


def memberships(inputs, allowance=None, region=None):
    """Fuzzified inputs: {input: {set: degree}} (Step 5)."""
    params = load_params()
    sets = {"budget": _interp_budget(params, allowance or 0), "interest": params["interest"],
            "distance": _distance_sets(params, region)}
    out = {}
    for var, x in inputs.items():
        out[var] = {name: float(fuzz.trapmf(np.array([float(x)]), abcd)[0]) for name, abcd in sets[var].items()}
    return out


def strongest_rule(inputs, allowance=None, region=None):
    """The rule with the highest firing strength (MIN of its three memberships)."""
    mu = memberships(inputs, allowance, region)
    best = None
    for r in rule_table():
        alpha = min(mu["interest"][r["interest"]], mu["budget"][r["budget"]], mu["distance"][r["distance"]])
        if best is None or alpha > best["strength"]:
            best = {**r, "strength": round(alpha, 3)}
    return best


_INTEREST_TEXT = {"high": "Strong match with your interests", "medium": "Partly matches your interests",
                  "low": "Not one of your chosen interests"}
_BUDGET_TEXT = {"cheap": "Cheap for your budget", "moderate": "Moderately priced for your budget",
                "expensive": "Pricey for your budget"}
_OUTPUT_TEXT = {"very_high": "very high", "high": "high", "medium": "medium", "low": "low", "very_low": "very low"}


def explain(asset, inputs, allowance=None, region=None):
    """Plain-language reason for a score, built from the strongest fired rule (shown in the UI)."""
    r = strongest_rule(inputs, allowance, region)
    km = inputs["distance"]
    if (asset.category or "").lower() in MEAL_CATEGORIES:
        price = "Food stop, paid from your meal budget"
    elif ticket_price(asset) == 0:
        price = "Free entry"
    else:
        price = f"{_BUDGET_TEXT[r['budget']]} ({inputs['budget'] * 100:.0f}% of your per-stop allowance)"
    dist = {"near": f"Near your hotel ({km:.1f} km)", "moderate": f"{km:.1f} km from your hotel",
            "far": f"Far from your hotel ({km:.1f} km)"}[r["distance"]]
    return {
        "rule": r["rule"],
        "strength": r["strength"],
        "interest": r["interest"], "budget": r["budget"], "distance": r["distance"],
        "output": _OUTPUT_TEXT[r["output"]],
        "text": f"{_INTEREST_TEXT[r['interest']]} \u00b7 {price} \u00b7 {dist}",
    }


def rank_attractions(assets, interests, allowance, base_lat, base_lon, top_n=25, min_score=0.2, min_keep=6):
    """Score every attraction, sort, and keep the best ones for the optimiser.
    Places scoring below min_score are filtered out (unless we would have fewer than min_keep)."""
    region = getattr(assets[0], "region", None) if assets else None
    ranked = []
    for a in assets:
        inp = compute_inputs(a, interests, allowance, base_lat, base_lon)
        score, rule = suitability(inp, allowance, region, explain=True)
        ranked.append({"asset": a, "score": round(score, 4), "inputs": inp, "reason": rule,
                       "ticket_pp": ticket_price(a)})
    ranked.sort(key=lambda r: (r["score"], r["asset"].rating), reverse=True)
    good = [r for r in ranked if r["score"] >= min_score]
    if len(good) < min_keep:
        good = ranked[:min_keep]
    return good[:top_n]
