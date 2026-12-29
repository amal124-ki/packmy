"""Checks the fuzzy module against the hand calculations in the PackMY fuzzy guide (Steps 5-8).
Run from backend/:  python -m pytest tests/test_fuzzy.py -q   (or: python tests/test_fuzzy.py)"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from ai import fuzzy  # noqa: E402

PROVISIONAL = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "ai", "fuzzy_params_survey1.json")


class Asset:  # minimal stand-in for TravelAsset
    def __init__(self, cost, category="nature", tags="nature,outdoor", lat=0.0, lon=0.0, region="Kuala Lumpur"):
        self.est_cost, self.category, self.tags = cost, category, tags
        self.latitude, self.longitude, self.region, self.rating = lat, lon, region, 4.0

    def tag_list(self):
        return {w.strip().lower() for w in [self.category] + self.tags.split(",") if w.strip()}


def _load_provisional():
    p = fuzzy.load_params(PROVISIONAL)
    assert p["version"] == "provisional-survey1", "these expected values are for the Survey 1 parameters"


def test_rule_table():
    _load_provisional()
    rules = {(r["interest"], r["budget"], r["distance"]): r["output"] for r in fuzzy.rule_table()}
    assert len(rules) == 27
    assert rules[("low", "cheap", "near")] == "medium"      # Survey 1 Q8
    assert rules[("high", "cheap", "far")] == "high"        # Survey 1 Q9
    assert rules[("high", "cheap", "near")] == "very_high"
    assert rules[("low", "expensive", "far")] == "very_low"


def test_inputs_worked_example():
    _load_provisional()
    a = Asset(30)
    assert fuzzy.budget_affordability_ratio(30, 50) == 0.6
    assert fuzzy.budget_affordability_ratio(30, 500) == 0.06
    assert fuzzy.budget_affordability_ratio(0, 50) == 0.0
    assert fuzzy.budget_affordability_ratio(150, 50) == 2.0
    assert abs(fuzzy.interest_match(a, ["Nature"]) - 0.7) < 1e-9


def test_fuzzification_case1():
    _load_provisional()
    mu = fuzzy.memberships({"budget": 0.6, "interest": 0.7, "distance": 5})
    assert abs(mu["budget"]["cheap"] - 0.087) < 0.001
    assert abs(mu["budget"]["moderate"] - 0.913) < 0.001
    assert abs(mu["interest"]["high"] - 0.8) < 1e-6
    assert abs(mu["distance"]["near"] - 0.7) < 1e-6


def test_scores_worked_example():
    _load_provisional()
    s1 = fuzzy.suitability({"budget": 0.6, "interest": 0.7, "distance": 5})
    s2 = fuzzy.suitability({"budget": 0.06, "interest": 0.7, "distance": 5})
    assert abs(s1 - 0.688) < 0.002, s1
    assert abs(s2 - 0.726) < 0.002, s2
    assert s2 > s1


def test_strongest_rule():
    _load_provisional()
    r1 = fuzzy.strongest_rule({"budget": 0.6, "interest": 0.7, "distance": 5})
    r2 = fuzzy.strongest_rule({"budget": 0.06, "interest": 0.7, "distance": 5})
    assert r1["rule"] == "R22" and abs(r1["strength"] - 0.7) < 1e-3
    assert r2["rule"] == "R19" and abs(r2["strength"] - 0.7) < 1e-3


def test_near_monotone():
    """Mamdani + centroid is not strictly monotone where neighbouring sets overlap; the guide documents
    reversals up to about 0.02. A larger reversal means the membership functions have a gap."""
    _load_provisional()
    grid_b = [round(x * 0.1, 1) for x in range(21)]
    grid_d = [0, 2, 5, 8, 11, 15, 20, 30, 40, 50, 60]
    for i in (0.2, 0.45, 0.7, 1.0):
        for d in (2, 5, 20, 40):
            s = [fuzzy.suitability({"budget": b, "interest": i, "distance": d}) for b in grid_b]
            assert all(y <= x + 0.02 for x, y in zip(s, s[1:])), (i, d, s)
        for b in (0.1, 0.6, 1.2, 2.0):
            s = [fuzzy.suitability({"budget": b, "interest": i, "distance": d}) for d in grid_d]
            assert all(y <= x + 0.02 for x, y in zip(s, s[1:])), (i, b, s)


if __name__ == "__main__":
    for name, fn in list(globals().items()):
        if name.startswith("test_"):
            fn()
            print("ok  ", name)
