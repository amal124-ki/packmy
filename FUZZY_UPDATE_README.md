# PackMY fuzzy module update (Steps 3–9 of the fuzzy guide)

## Files in this package

| File | What changed |
| --- | --- |
| `backend/ai/fuzzy.py` | 27 explicit rules from one formula; all parameters read from `fuzzy_params.json`; BAR helper; `memberships()` and `strongest_rule()` to explain a score; supports Survey 2 results (budget sets per level, city/island distance sets) |
| `backend/ai/fuzzy_params.json` | **New.** Parameters the app uses. Now: provisional, from Survey 1 (n=40) |
| `backend/ai/fuzzy_params_survey1.json` | **New.** Fixed copy of the Survey 1 parameters, used by the tests and as the baseline for comparison |
| `backend/ai/pipeline.py` | Allowance divides by stops per day of the chosen pace (was always 3); attractions the group can never afford are removed before fuzzy scoring |
| `backend/benchmark_alns.py` | Same allowance fix |
| `backend/tests/test_fuzzy.py` | **New.** Checks the worked example from the guide (0.688 and 0.726), the rule table and monotonicity |
| `tools/analyze_survey2.py` | **New.** Analyses the Survey 2 Google Sheet export and writes new parameters |

## Install (copy over the repo, then test)

```
cd packmy
# copy the files from this zip into the same folders (overwrite)
.\venv\Scripts\activate
cd backend
python tests\test_fuzzy.py          # all lines should say ok
python app.py                       # run the app as usual
```

No database change is needed. Commit these files only (never `.env`).

## When Survey 2 responses arrive

1. Google Sheet with the responses: File > Download > Microsoft Excel (.xlsx).
2. From the repo root:
   ```
   pip install pandas openpyxl matplotlib
   python tools\analyze_survey2.py "PackMY Survey 2 - Responses (Forms A, B, C).xlsx"
   ```
3. Read `survey2_output\survey2_report.md`. If fewer than 30 valid responses, the report says **preliminary**: present it that way.
4. To use the new parameters in the app: run again with `--apply` (the old file is kept as `fuzzy_params.json.bak`), then restart `python app.py`.
5. `python tests\test_fuzzy.py` always tests the Survey 1 baseline file, so it still passes after `--apply`.
