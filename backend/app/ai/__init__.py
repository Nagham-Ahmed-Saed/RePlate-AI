"""AI modules plugged into POST /api/analysis/run.

Each module is one file in this folder exposing   run(context) -> dict | None
and is registered below. The backend calls them in PIPELINE order, so a later module
can read the output of an earlier one from `context.results["<key>"]`.

See backend/AI_HANDOFF.md for the full guide. Short version:
  1. Open your file (supervised.py / clustering.py / search.py / csp.py).
  2. Replace the `raise NotImplementedError` with your algorithm and return the dict
     described in the docstring (that is exactly what the frontend visualization reads).
  3. Run `python -m unittest discover tests` and click "Run AI Analysis" in the UI.
Nothing else needs to change: errors in one module never break the others.
"""
from . import clustering, csp, search, supervised, traditional_vs_ai

# (response key in `data`, module). Order = execution order.
PIPELINE = [
    ("supervised", supervised),
    ("clustering", clustering),
    ("search", search),
    ("csp", csp),
    ("traditionalVsAI", traditional_vs_ai),
]
