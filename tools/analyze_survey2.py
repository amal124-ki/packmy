#!/usr/bin/env python3
"""
PackMY Survey 2 analysis  (fuzzy guide, Steps 2-4)
=================================================
Reads the Google Sheet export of Survey 2 (Forms A, B, C), applies the data-quality
rules fixed in Step 2, runs the planned analysis, and writes new fuzzy parameters.

Usage (from the repo root):
    pip install pandas openpyxl scipy matplotlib
    python tools/analyze_survey2.py "PackMY Survey 2 - Responses.xlsx"
    python tools/analyze_survey2.py formA.csv formB.csv formC.csv          # or one CSV per tab

Outputs (in survey2_output/):
    survey2_report.md          every number used, ready to copy into Chapter 4
    survey2_mfs.png            membership functions with the survey points
    fuzzy_params_survey2.json  parameters for backend/ai/fuzzy.py
    clean/*.csv                the tidy tables (Step 3 data dictionary)

The script never edits or invents responses. With --apply it also copies the new
parameters to backend/ai/fuzzy_params.json (the old file is kept as .bak).
"""
import argparse
import warnings
import json
import math
import os
import re
import shutil
import sys
from itertools import combinations

import numpy as np
import pandas as pd
from scipy import stats
from scipy.optimize import least_squares

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PARAMS_PATH = os.path.join(ROOT, "backend", "ai", "fuzzy_params.json")

BAR_POINTS = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 1.0, 1.2, 1.5, 2.0, 2.5]
KM_POINTS = [1, 3, 5, 8, 10, 15, 20, 30, 40, 50]
LEVELS = [50, 150, 500]
B_CODE = {"Cheap": 1, "Moderate": 2, "Expensive": 3}
D_CODE = {"Near": 1, "Moderate": 2, "Far": 3}
MATCH_TYPE = {"C1": "category only", "C6": "category only", "C2": "category + 1 tag", "C7": "category + 1 tag",
              "C3": "1 tag only", "C8": "1 tag only", "C4": "2 tags", "C9": "2 tags",
              "C5": "no match", "C10": "no match"}
E_COMBO = {"E1": ("high", "cheap", "near"), "E2": ("high", "expensive", "near"), "E3": ("high", "cheap", "far"),
           "E4": ("high", "moderate", "moderate"), "E5": ("medium", "moderate", "moderate"),
           "E6": ("medium", "cheap", "near"), "E7": ("low", "cheap", "near"), "E8": ("low", "expensive", "far"),
           "E9": ("high", "expensive", "far")}
LEVEL_OF = {"interest": {"low": 0, "medium": 1, "high": 2}, "budget": {"expensive": 0, "moderate": 1, "cheap": 2},
            "distance": {"far": 0, "moderate": 1, "near": 2}}
OUT_NAMES = ["very_low", "low", "medium", "high", "very_high"]
ANCHORS_SURVEY1 = [(("low", "cheap", "near"), 2, "Survey 1 Q8"), (("high", "cheap", "far"), 3, "Survey 1 Q9")]


# ------------------------------------------------------------------ loading
def load(files):
    frames = []
    for f in files:
        if f.lower().endswith((".xlsx", ".xls")):
            for name, df in pd.read_excel(f, sheet_name=None).items():
                if len(df):
                    df["_source"] = f"{os.path.basename(f)}:{name}"
                    frames.append(df)
        else:
            df = pd.read_csv(f)
            df["_source"] = os.path.basename(f)
            frames.append(df)
    if not frames:
        sys.exit("No responses found in the given files.")
    return frames


def money(text):
    return float(re.sub(r"[^\d.]", "", text))


def parse_frame(df):
    """One tab -> list of respondent dicts."""
    cols = list(df.columns)
    consent = next((c for c in cols if "agree to take part" in str(c)), None)
    b_cols, c_cols, d_cols, e_cols, a_cols = {}, {}, {}, {}, {}
    for c in cols:
        s = str(c)
        m = re.match(r"^B(\d)\. Budget: RM(\d+) .*\[(.*)\]\s*$", s)
        if m:
            b_cols[c] = (int(m.group(1)), int(m.group(2)), m.group(3))
            continue
        m = re.match(r"^C\d+-C\d+\..*\[(C\d+)\..*\]\s*$", s)
        if m:
            c_cols[c] = m.group(1)
            continue
        m = re.match(r"^D(\d)\. .*(CITY|ISLAND).*\[(\d+) km\]\s*$", s)
        if m:
            d_cols[c] = ("city" if m.group(2) == "CITY" else "island", int(m.group(3)))
            continue
        m = re.match(r"^E1-E9\..*\[(E\d)\..*\]\s*$", s)
        if m:
            e_cols[c] = m.group(1)
            continue
        m = re.match(r"^(A\d)\. ", s)
        if m:
            a_cols[c] = m.group(1)
    if not b_cols:
        return []
    order = [lvl for _, lvl in sorted({(pos, lvl) for pos, lvl, _ in b_cols.values()})]
    form = {"50,150,500": "A", "150,500,50": "B", "500,50,150": "C"}.get(",".join(map(str, order)), "?")
    people = []
    for _, row in df.iterrows():
        p = {"source": row["_source"], "form": form, "consent": str(row.get(consent, "")).startswith("Yes"),
             "A": {k: row[c] for c, k in a_cols.items()}, "B": {}, "attention": {}, "C": {}, "D": {}, "E": {}}
        for c, (pos, lvl, label) in b_cols.items():
            v = row[c]
            if label.startswith("Attention"):
                p["attention"][lvl] = v
            elif isinstance(v, str) and v in B_CODE:
                p["B"][(lvl, round(money(label) / lvl, 2))] = B_CODE[v]
        for c, code in c_cols.items():
            if isinstance(row[c], str) and row[c][:1].isdigit():
                p["C"][code] = (int(row[c][0]) - 1) / 4
        for c, key in d_cols.items():
            if isinstance(row[c], str) and row[c] in D_CODE:
                p["D"][key] = D_CODE[row[c]]
        for c, code in e_cols.items():
            if isinstance(row[c], str) and row[c][:1].isdigit():
                p["E"][code] = int(row[c][0]) - 1
        people.append(p)
    return people


# ------------------------------------------------------------------ cleaning (Step 2 / Step 3 rules)
def reversals(codes):
    return sum(1 for a, b in zip(codes, codes[1:]) if b < a)


def clean(people):
    log, valid = [], []
    for n, p in enumerate(people, start=1):
        p["id"] = f"R{n:03d}"
        if not p["consent"]:
            log.append((p["id"], "all", "no consent"))
            continue
        if len(p["B"]) < 3 * len(BAR_POINTS):
            log.append((p["id"], "all", "Part B unfinished"))
            continue
        if any(p["attention"].get(l) != "Expensive" for l in LEVELS):
            log.append((p["id"], "all", "failed attention check"))
            continue
        if len(set(p["B"].values())) == 1 and (not p["D"] or len(set(p["D"].values())) == 1):
            log.append((p["id"], "all", "same answer everywhere"))
            continue
        p["valid_levels"] = []
        for lvl in LEVELS:
            codes = [p["B"][(lvl, x)] for x in BAR_POINTS]
            r = reversals(codes)
            p.setdefault("rev", {})[lvl] = r
            if r > 2:
                log.append((p["id"], f"B RM{lvl}", f"{r} reversals"))
            else:
                p["valid_levels"].append(lvl)
        if not p["valid_levels"]:
            continue
        valid.append(p)
    return valid, log


def thresholds(p, lvl):
    codes = [p["B"][(lvl, x)] for x in BAR_POINTS]
    t = next((x for x, c in zip(BAR_POINTS, codes) if c >= 2), 3.0)
    u = next((x for x, c in zip(BAR_POINTS, codes) if c == 3), 3.0)
    return t, u


# ------------------------------------------------------------------ fitting
def trap(x, a, b, c, d):
    x = np.asarray(x, float)
    y = np.zeros_like(x)
    y = np.where((x >= b) & (x <= c), 1.0, y)
    if b > a:
        y = np.where((x > a) & (x < b), (x - a) / (b - a), y)
    if d > c:
        y = np.where((x > c) & (x < d), (d - x) / (d - c), y)
    return y


def ruspini_sets(p, lo, hi, names):
    p1, p2, p3, p4 = np.sort(np.clip(p, lo, hi))
    return {names[0]: [lo, lo, p1, p2], names[1]: [p1, p2, p3, p4], names[2]: [p3, p4, hi, hi]}


def fit_ruspini(points, memb, lo, hi, names, starts):
    """Least-squares fit of three sets that add to 1 (shoulder, trapezoid, shoulder)."""
    x = np.array(points, float)

    def res(p):
        s = ruspini_sets(p, lo, hi, names)
        return np.concatenate([trap(x, *s[n]) - memb[n] for n in names])

    best = min((least_squares(res, s0, bounds=(lo, hi)) for s0 in starts), key=lambda r: r.cost)
    sets = {n: [round(float(v), 2) for v in abcd] for n, abcd in ruspini_sets(best.x, lo, hi, names).items()}
    quality = {}
    for n in names:
        pred = trap(x, *sets[n])
        y = memb[n]
        ss, st = ((y - pred) ** 2).sum(), ((y - y.mean()) ** 2).sum()
        quality[n] = {"r2": round(1 - ss / st, 3) if st > 0 else None, "rmse": round(float(np.sqrt(((y - pred) ** 2).mean())), 3)}
    return sets, quality


# ------------------------------------------------------------------ rules
def rule_level(i, b, d, w):
    x = 4 * (w["interest"] * i + w["budget"] * b + w["distance"] * d) / (2 * sum(w.values()))
    return max(0, min(4, math.ceil(x - 0.5 - 1e-9)))


def refit_weights(anchors, current):
    best = None
    steps = [round(0.05 * k, 2) for k in range(1, 19)]
    for wi in steps:
        for wb in steps:
            wd = round(1 - wi - wb, 2)
            if wd < 0.05:
                continue
            w = {"interest": wi, "budget": wb, "distance": wd}
            err = sum((rule_level(LEVEL_OF["interest"][c[0]], LEVEL_OF["budget"][c[1]], LEVEL_OF["distance"][c[2]], w) - k) ** 2
                      for c, k, _ in anchors)
            dist = sum((w[k] - current[k]) ** 2 for k in w)
            if best is None or (err, dist) < best[0]:
                best = ((err, dist), w)
    return best[1], best[0][0]


def p_fmt(p):
    return "n/a" if p is None or (isinstance(p, float) and math.isnan(p)) else (f"{p:.3f}" if p >= 0.001 else "<0.001")


# ------------------------------------------------------------------ main analysis
def main():
    warnings.filterwarnings("ignore", category=RuntimeWarning)
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("files", nargs="+")
    ap.add_argument("--out", default="survey2_output")
    ap.add_argument("--apply", action="store_true", help="copy the new parameters to backend/ai/fuzzy_params.json")
    args = ap.parse_args()

    people = [p for df in load(args.files) for p in parse_frame(df)]
    valid, log = clean(people)
    n_total, n_valid = len(people), len(valid)
    os.makedirs(os.path.join(args.out, "clean"), exist_ok=True)
    R = []  # report lines
    R.append("# PackMY Survey 2 analysis\n")
    R.append(f"Responses received: **{n_total}**. Valid after the Step 2 data-quality rules: **{n_valid}**.\n")
    forms = pd.Series([p["form"] for p in valid]).value_counts().to_dict()
    R.append("Valid responses by form: " + ", ".join(f"Form {k}: {v}" for k, v in sorted(forms.items())) + "\n")
    if n_valid < 30:
        R.append(f"> **Preliminary:** n = {n_valid} is below the minimum of 30 set in Step 2. Report these results as "
                 "preliminary and do not draw firm conclusions.\n")
    if n_valid < 5:
        open(os.path.join(args.out, "survey2_report.md"), "w").write("\n".join(R))
        sys.exit(f"Only {n_valid} valid responses - too few to fit membership functions. Collect more and run again.")

    pd.DataFrame(log, columns=["resp_id", "part", "rule"]).to_csv(os.path.join(args.out, "clean", "exclusions_log.csv"), index=False)
    R.append("## Exclusions\n")
    R.append("| Rule | Count |\n| --- | --- |")
    for rule, cnt in pd.Series([r[2] if "reversals" not in r[2] else "more than 2 reversals in a grid" for r in log]).value_counts().items():
        R.append(f"| {rule} | {cnt} |")
    if not log:
        R.append("| none | 0 |")
    R.append("")

    # ---- tidy tables
    rows_b = [{"resp_id": p["id"], "form": p["form"], "level_rm": l, "bar": x, "price_rm": round(x * l, 2),
               "code": p["B"][(l, x)]} for p in valid for l in p["valid_levels"] for x in BAR_POINTS]
    B = pd.DataFrame(rows_b)
    B["label"] = B["code"].map({1: "Cheap", 2: "Moderate", 3: "Expensive"})
    B.to_csv(os.path.join(args.out, "clean", "part_b_long.csv"), index=False)
    pd.DataFrame([{"resp_id": p["id"], "form": p["form"], **{k: v for k, v in p["A"].items()}} for p in valid]) \
        .to_csv(os.path.join(args.out, "clean", "respondents.csv"), index=False)

    # ---- 1. polling memberships per level
    R.append("## 1. Polling membership by budget level (Part B)\n")
    memb = {}
    R.append("| BAR | " + " | ".join(f"RM{l} cheap / moderate / expensive" for l in LEVELS) + " |")
    R.append("| --- | " + " | ".join("---" for _ in LEVELS) + " |")
    for l in LEVELS:
        sub = B[B.level_rm == l]
        memb[l] = {n: np.array([(sub[sub.bar == x].code == c).mean() for x in BAR_POINTS]) for n, c in
                   [("cheap", 1), ("moderate", 2), ("expensive", 3)]}
    for k, x in enumerate(BAR_POINTS):
        R.append(f"| {x} | " + " | ".join(f"{memb[l]['cheap'][k]:.2f} / {memb[l]['moderate'][k]:.2f} / {memb[l]['expensive'][k]:.2f}"
                                       for l in LEVELS) + " |")
    R.append("")

    # ---- 2. scale-invariance test
    T = pd.DataFrame([{"resp_id": p["id"], "level_rm": l, "t": thresholds(p, l)[0], "u": thresholds(p, l)[1],
                       "reversals": p["rev"][l]} for p in valid for l in p["valid_levels"]])
    T["censored_t"], T["censored_u"] = T.t >= 3.0, T.u >= 3.0
    T.to_csv(os.path.join(args.out, "clean", "thresholds.csv"), index=False)
    complete = T.groupby("resp_id").filter(lambda g: len(g) == 3)
    n_c = complete.resp_id.nunique()
    R.append("## 2. Scale-invariance test\n")
    R.append(f"Respondents with all three levels valid: **{n_c}**. Censored values (coded 3.0): "
             f"t {int(T.censored_t.sum())}, u {int(T.censored_u.sum())}.\n")
    R.append("| Threshold | Median RM50 | Median RM150 | Median RM500 | Friedman p | Largest median difference |")
    R.append("| --- | --- | --- | --- | --- | --- |")
    decision_ok = True
    pair_rows = []
    for th, name in [("t", "t (cheap ends)"), ("u", "u (expensive starts)")]:
        wide = complete.pivot(index="resp_id", columns="level_rm", values=th)
        med = {l: float(T[T.level_rm == l][th].median()) for l in LEVELS}
        diff = max(abs(med[a] - med[b]) for a, b in combinations(LEVELS, 2))
        try:
            fp = stats.friedmanchisquare(*[wide[l] for l in LEVELS]).pvalue if n_c >= 3 else float("nan")
        except ValueError:
            fp = float("nan")
        R.append(f"| {name} | {med[50]} | {med[150]} | {med[500]} | {p_fmt(fp)} | {diff:.2f} |")
        if (not math.isnan(fp) and fp < 0.05) or diff > 0.1 + 1e-9:
            decision_ok = False
        for a, b in combinations(LEVELS, 2):
            try:
                wp = stats.wilcoxon(wide[a], wide[b]).pvalue if n_c >= 3 else float("nan")
            except ValueError:
                wp = float("nan")
            pair_rows.append(f"| {th} | RM{a} vs RM{b} | {p_fmt(wp)} | {'yes' if (not math.isnan(wp) and wp < 0.05 / 3) else 'no'} |")
    R.append("\nPairwise Wilcoxon signed-rank (Bonferroni α = 0.017):\n")
    R.append("| Threshold | Pair | p | Significant |\n| --- | --- | --- | --- |")
    R += pair_rows
    option = "A" if decision_ok else "B"
    R.append(f"\n**Decision: Option {option}** — " + (
        "scale invariance is supported (no significant difference and every median difference ≤ 0.1 BAR); one set of budget "
        "membership functions on BAR, fitted to the pooled data." if option == "A" else
        "scale invariance is NOT supported (significant difference or a median difference > 0.1 BAR); budget membership "
        "functions are fitted per level and interpolated on log(allowance).") + "\n")
    if n_valid < 30:
        R.append("> With fewer than 30 respondents the tests have low power; treat this decision as preliminary.\n")

    # ---- 3. fit budget MFs (Ruspini, points up to BAR 2.0)
    pts = [x for x in BAR_POINTS if x <= 2.0]
    k_max = len(pts)
    starts = [[0.2, 0.6, 0.9, 1.6], [0.1, 0.4, 1.0, 2.0], [0.3, 0.8, 1.2, 1.9]]
    names = ["cheap", "moderate", "expensive"]
    R.append("## 3. Budget membership functions (Ruspini fit, BAR 0–2)\n")
    R.append("| Data | Set | (a, b, c, d) | R² | RMSE |\n| --- | --- | --- | --- | --- |")
    fitted_by_level = {}
    for l in LEVELS:
        m = {n: memb[l][n][:k_max] for n in names}
        fitted_by_level[l] = fit_ruspini(pts, m, 0.0, 2.0, names, starts)
    pooled = {n: np.mean([memb[l][n][:k_max] for l in LEVELS], axis=0) for n in names}
    pooled_fit = fit_ruspini(pts, pooled, 0.0, 2.0, names, starts)
    for label, (sets, q) in [("pooled", pooled_fit)] + [(f"RM{l}", fitted_by_level[l]) for l in LEVELS]:
        for n in names:
            R.append(f"| {label} | {n} | {tuple(sets[n])} | {q[n]['r2']} | {q[n]['rmse']} |")
    R.append("")

    # ---- 4. interest (Part C)
    C = pd.DataFrame([{"resp_id": p["id"], "scenario": k, "match_type": MATCH_TYPE[k],
                       "profile": "Nature/Beach" if int(k[1:]) <= 5 else "Culture/Food", "score": v}
                      for p in valid for k, v in p["C"].items()])
    R.append("## 4. Interest match (Part C)\n")
    interest_w = None
    if len(C):
        C.to_csv(os.path.join(args.out, "clean", "part_c.csv"), index=False)
        R.append("| Match type | Median (Nature/Beach) | Median (Culture/Food) | Median pooled | Mean pooled |\n| --- | --- | --- | --- | --- |")
        for mt in ["category only", "category + 1 tag", "1 tag only", "2 tags", "no match"]:
            s = C[C.match_type == mt]
            R.append(f"| {mt} | {s[s.profile == 'Nature/Beach'].score.median():.2f} | {s[s.profile == 'Culture/Food'].score.median():.2f} "
                     f"| {s.score.median():.2f} | {s.score.mean():.2f} |")
        wc = float(C[C.match_type == "category only"].score.median())
        wt = float(C[C.match_type == "1 tag only"].score.median())
        c2 = float(C[C.match_type == "category + 1 tag"].score.median())
        c4 = float(C[C.match_type == "2 tags"].score.median())
        nm = float(C[C.match_type == "no match"].score.median())
        interest_w = {"category": round(wc, 3), "tag": round(wt, 3)}
        if not (wc > nm and wt > nm):
            R.append(f"> **Check:** a match scores no higher than no match ({nm:.2f}). Interest weights NOT changed; "
                     "review Part C wording and responses.\n")
            interest_w = None
        R.append(f"\nCategory weight w_c = **{wc:.2f}**, tag weight w_t = **{wt:.2f}** (were 0.70 and 0.45).\n")
        R.append(f"Additivity check: category + 1 tag observed {c2:.2f} vs min(w_c + w_t, 1) = {min(wc + wt, 1):.2f}; "
                 f"2 tags observed {c4:.2f} vs min(2w_t, 1) = {min(2 * wt, 1):.2f}. "
                 "A difference of 0.25 or more means the additive formula should be replaced by a lookup table.\n")
    else:
        R.append("No Part C answers.\n")

    # ---- 5. distance (Part D)
    R.append("## 5. Distance (Part D)\n")
    distance_sets, distance_by_setting = None, None
    D = pd.DataFrame([{"resp_id": p["id"], "setting": s, "km": km, "code": c} for p in valid for (s, km), c in p["D"].items()])
    if len(D):
        D.to_csv(os.path.join(args.out, "clean", "part_d_long.csv"), index=False)
        dnames = ["near", "moderate", "far"]
        dstarts = [[2, 8, 20, 45], [3, 10, 15, 50], [1, 5, 25, 40]]
        fits, sw = {}, {}
        for s in ["city", "island"]:
            sub = D[D.setting == s]
            m = {n: np.array([(sub[sub.km == k].code == c).mean() for k in KM_POINTS]) for n, c in zip(dnames, [1, 2, 3])}
            fits[s] = fit_ruspini(KM_POINTS, m, 0.0, 60.0, dnames, dstarts)
            sw[s] = sub.groupby("resp_id").apply(lambda g: next((i for i, k in enumerate(KM_POINTS)
                                                                 if g[g.km == k].code.iloc[0] >= 2), len(KM_POINTS)))
        both = pd.concat(sw, axis=1).dropna()
        idx_diff = float((both["city"] - both["island"]).median()) if len(both) else 0.0
        try:
            dp = stats.wilcoxon(both["city"], both["island"]).pvalue if len(both) >= 3 else float("nan")
        except ValueError:
            dp = float("nan")
        split = abs(idx_diff) > 1
        R.append("| Setting | Set | (a, b, c, d) km | R² | RMSE |\n| --- | --- | --- | --- | --- |")
        for s in ["city", "island"]:
            for n in dnames:
                R.append(f"| {s} | {n} | {tuple(fits[s][0][n])} | {fits[s][1][n]['r2']} | {fits[s][1][n]['rmse']} |")
        R.append(f"\nNear→moderate switch, city vs island: median difference {idx_diff:.1f} grid steps, Wilcoxon p = {p_fmt(dp)}. "
                 + ("**More than one grid step: separate city and island distance sets.**" if split else
                    "**Not more than one grid step: one distance set (pooled).**") + "\n")
        if split:
            distance_by_setting = {s: fits[s][0] for s in fits}
        else:
            m = {n: np.array([(D[D.km == k].code == c).mean() for k in KM_POINTS]) for n, c in zip(dnames, [1, 2, 3])}
            distance_sets, dq = fit_ruspini(KM_POINTS, m, 0.0, 60.0, dnames, dstarts)
            R.append("Pooled distance sets used: " + "; ".join(f"{n} {tuple(distance_sets[n])} (R\u00b2 {dq[n]['r2']})"
                                                             for n in dnames) + "\n")
    else:
        R.append("No Part D answers; distance sets unchanged.\n")

    # ---- 6. rules (Part E)
    current = json.load(open(PARAMS_PATH))
    w_now = current["rule_weights"]
    R.append("## 6. Rule consequents (Part E)\n")
    rule_w = w_now
    E = pd.DataFrame([{"resp_id": p["id"], "combo": k, "rating_level": v} for p in valid for k, v in p["E"].items()])
    if len(E):
        E.to_csv(os.path.join(args.out, "clean", "part_e.csv"), index=False)
        anchors = list(ANCHORS_SURVEY1)
        R.append("| Combination | Survey median (0 = very low … 4 = very high) | Current rule output | Match |\n| --- | --- | --- | --- |")
        mismatch = False
        for code, combo in E_COMBO.items():
            med = E[E.combo == code].rating_level.median()
            if pd.isna(med):
                continue
            k = int(math.ceil(med - 0.5 - 1e-9))  # .5 rounded down, as in the rule table
            now = rule_level(LEVEL_OF["interest"][combo[0]], LEVEL_OF["budget"][combo[1]], LEVEL_OF["distance"][combo[2]], w_now)
            mismatch |= abs(k - now) >= 1
            anchors.append((combo, k, code))
            R.append(f"| {code} {', '.join(combo)} | {med:g} | {OUT_NAMES[now].replace('_', ' ')} | {'yes' if k == now else 'NO'} |")
        if mismatch:
            rule_w, err = refit_weights(anchors, w_now)
            R.append(f"\nAt least one mismatch: weights refitted on Q8, Q9 and E1–E9 → interest {rule_w['interest']}, "
                     f"budget {rule_w['budget']}, distance {rule_w['distance']} (squared error {err}). "
                     "Remaining mismatches go to the expert review (Step 6).\n")
        else:
            R.append("\nAll Part E medians match the current rule table; weights unchanged.\n")
    else:
        R.append("No Part E answers; rule weights unchanged.\n")

    # ---- new parameter file
    new = dict(current)
    new["version"] = f"survey2-n{n_valid}" + ("-preliminary" if n_valid < 30 else "")
    new["source"] = (f"Survey 2 (n={n_valid} valid of {n_total}). Budget: Option {option}, Ruspini least-squares fit to polling "
                     "memberships. Interest weights from Part C medians, distance from Part D, rule weights checked against Part E. "
                     "Generated by tools/analyze_survey2.py.")
    if option == "A":
        new["budget"], new["budget_by_level"] = pooled_fit[0], None
    else:
        new["budget"] = pooled_fit[0]
        new["budget_by_level"] = {str(l): fitted_by_level[l][0] for l in LEVELS}
    if interest_w:
        new["interest_weights"] = {**current["interest_weights"], **interest_w}
    if distance_by_setting:
        new["distance_by_setting"] = distance_by_setting
    elif distance_sets:
        new["distance"], new["distance_by_setting"] = distance_sets, None
    new["rule_weights"] = rule_w
    out_json = os.path.join(args.out, "fuzzy_params_survey2.json")
    json.dump(new, open(out_json, "w"), indent=2)

    # ---- figure
    try:
        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
        fig, ax = plt.subplots(1, 2, figsize=(12, 4.2), dpi=150)
        xs = np.linspace(0, 2, 401)
        colors = {"cheap": "#2a78d1", "moderate": "#e0882b", "expensive": "#c23b6b"}
        marks = {50: "o", 150: "s", 500: "^"}
        for n in names:
            ax[0].plot(xs, trap(xs, *pooled_fit[0][n]), color=colors[n], lw=2, label=f"{n} (pooled fit)")
            for l in LEVELS:
                ax[0].scatter(pts, memb[l][n][:k_max], color=colors[n], marker=marks[l], s=22, alpha=.8,
                              label=f"RM{l}" if n == "cheap" else None)
        ax[0].set_title(f"Budget (BAR): survey points by level, n={n_valid}", loc="left", fontsize=10)
        ax[0].set_xlabel("BAR"); ax[0].set_ylabel("membership"); ax[0].legend(frameon=False, fontsize=7); ax[0].grid(alpha=.25)
        if len(D):
            xd = np.linspace(0, 60, 601)
            dsets = distance_sets or (distance_by_setting or {}).get("city")
            for n, c in zip(["near", "moderate", "far"], ["#2a78d1", "#e0882b", "#c23b6b"]):
                ax[1].plot(xd, trap(xd, *dsets[n]), color=c, lw=2, label=n)
            ax[1].set_title("Distance" + (" (city)" if distance_by_setting else ""), loc="left", fontsize=10)
            ax[1].set_xlabel("km"); ax[1].legend(frameon=False, fontsize=8); ax[1].grid(alpha=.25)
        fig.tight_layout()
        fig.savefig(os.path.join(args.out, "survey2_mfs.png"))
    except Exception as e:  # the figure is optional
        R.append(f"(Figure not drawn: {e})")

    R.append("## 7. Parameters written\n")
    R.append(f"`{out_json}` (version `{new['version']}`).")
    open(os.path.join(args.out, "survey2_report.md"), "w").write("\n".join(R) + "\n")

    if args.apply:
        shutil.copy(PARAMS_PATH, PARAMS_PATH + ".bak")
        shutil.copy(out_json, PARAMS_PATH)
        print(f"Applied: {PARAMS_PATH} replaced (old file saved as fuzzy_params.json.bak)")
    print(f"Valid responses: {n_valid}/{n_total}. Option {option}. Report: {args.out}/survey2_report.md")


if __name__ == "__main__":
    main()
