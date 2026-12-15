#!/usr/bin/env python3
"""P3 provenance cross-check: every port-derived case carries a note and a Coverage line."""
import json, glob, os, re, sys

base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
game_md = open(os.path.join(base, "GAME.md")).read()
rows = []
for c in sorted(glob.glob(os.path.join(base, "cases", "*.json"))):
    j = json.load(open(c))
    name = os.path.basename(c)[:-5]
    note = (j.get("note") or "")
    derived = "port-derived" in note or "gate assertion" in note
    covered = re.search(re.escape(name), game_md) is not None
    rows.append((name, derived, covered, note[:60]))
bad = [r for r in rows if r[1] and not r[2]]
missing_note = [r for r in rows if not r[1] and "port-derived" in game_md and r[0] in ("build-shop", "build-poor")]
print(f"cases={len(rows)} derived/gate={sum(1 for r in rows if r[1])} uncovered-derived={len(bad)}")
for r in bad: print("MISSING COVERAGE:", r[0], r[3])
for r in rows:
    if r[1]: print("derived:", r[0], "|", r[3])
