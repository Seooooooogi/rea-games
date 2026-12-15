#!/usr/bin/env python3
"""Failure-type provenance gate: exclusive buckets, notes, Coverage mentions, tally sum.
Exit nonzero on: missing tail note, missing Coverage line, or a bucket tally whose
exclusive sum does not equal the case count."""
import json, glob, os, re, sys

base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAME_MD = os.environ.get("DV_GAME_MD", os.path.join(base, "GAME.md"))
CASES = os.environ.get("DV_CASES_DIR", os.path.join(base, "cases"))
game_md = open(GAME_MD).read()
cases = sorted(glob.glob(os.path.join(CASES, "*.json")))
derived_tail = {"event-flow", "roster-flow"}     # recorded chains carrying a port-derived tail

buckets = {"recorded": [], "recorded+derived-tail": [], "derived": [], "gate": []}
problems = []
for c in cases:
    name = os.path.basename(c)[:-5]
    note = json.load(open(c)).get("note") or ""
    if "gate assertion" in note:
        buckets["gate"].append(name)
    elif name in derived_tail:      # recorded chains keep their tail bucket even when the note mentions provenance
        buckets["recorded+derived-tail"].append(name)
    elif "port-derived" in note:
        buckets["derived"].append(name)
    else:
        buckets["recorded"].append(name)
# every non-clean bucket (and the recorded tails) needs a note and a Coverage line
for name in buckets["derived"] + buckets["gate"] + list(derived_tail):
    note = json.load(open(os.path.join(CASES, name + ".json"))).get("note") or ""
    if name in derived_tail and not note:
        problems.append(f"{name}: recorded chain without tail note")
    if not re.search(re.escape(name), game_md):
        problems.append(f"{name}: missing Coverage line in GAME.md")
total = len(cases)
s = sum(len(v) for v in buckets.values())
if s != total:
    problems.append(f"tally sum {s} != cases {total}")
print("tally:", {k: len(v) for k, v in buckets.items()}, "sum", s, "of", total)
print("derived:", buckets["derived"])
print("gate:", buckets["gate"])
print("recorded+derived-tail:", buckets["recorded+derived-tail"])
for p in problems:
    print("PROBLEM:", p)
sys.exit(1 if problems else 0)
