#!/usr/bin/env python3
"""Per-type save parser prototype (CODEC ㉒).

Framing: 8-byte records = [magic 3][type 1][payload 4].
Keys: per-type constant payload key recovered from the zero-plain mode assumption.
Checks: (a) re-encode identity against the raw bytes, (b) semantic field hits for
known HUD values (money/popularity/points/date-ish small ints) in the decoded payloads.
"""
import collections, sys

def parse(raw):
    nrec = len(raw) // 8
    recs = [raw[r * 8:r * 8 + 8] for r in range(nrec)]
    types = collections.Counter(rec[3] for rec in recs)
    keys = {}
    for ty, cnt in types.items():
        sub = [rec for rec in recs if rec[3] == ty]
        key = []
        for o in (4, 5, 6, 7):
            top, n = collections.Counter(rec[o] for rec in sub).most_common(1)[0]
            key.append(top if n / cnt >= 0.5 else 0)
        keys[ty] = bytes(key)
    dec = bytearray()
    for rec in recs:
        k = keys[rec[3]]
        dec += rec[:4] + bytes(rec[i] ^ k[i - 4] for i in (4, 5, 6, 7))
    re = bytearray()
    for rec in recs:
        k = keys[rec[3]]
        d = rec[:4] + bytes(rec[i] ^ k[i - 4] for i in (4, 5, 6, 7))
        re += d[:4] + bytes(d[i] ^ k[i - 4] for i in (4, 5, 6, 7))
    return recs, types, keys, bytes(dec), bytes(re)

WANT = {6060: "money", 70: "pop-pre", 80: "pop-post", 26: "points-pre", 6: "points-post",
        1420: "income?", 1620: "expedition-gain", 2420: "monthly", 5000: "rank-income",
        300: "rank-pop", 2: "rank-events", 400: "shop-price", 600: "bakery-price",
        10: "road-price", 200: "sunflower", 100: "recruit", 20: "clean-cost", 1: "week", 6: None}

def field_hits(dec):
    hits = collections.Counter()
    for i in range(0, len(dec) - 1, 2):
        v = int.from_bytes(dec[i:i + 2], "little")
        if v in WANT and WANT[v]:
            hits[(WANT[v], v)] += 1
    for i in range(0, len(dec) - 3, 4):
        v = int.from_bytes(dec[i:i + 4], "little")
        if v in WANT and WANT[v]:
            hits[(str(WANT[v]) + ":u32", v)] += 1
    return hits

if __name__ == "__main__":
    path = sys.argv[1] if len(sys.argv) > 1 else "/home/rokey/rea-target/textbin/save24k_0001.bin"
    raw = open(path, "rb").read()
    recs, types, keys, dec, re = parse(raw)
    print(f"{path}: {len(recs)} records, {len(types)} types")
    for ty, cnt in types.most_common(6):
        print(f"  type {ty:3d} x{cnt:5d} key {keys[ty].hex(' ')}")
    print("re-encode identity:", "OK" if re == raw else "MISMATCH")
    hits = field_hits(dec)
    print("field hits:", hits.most_common(10) or "none")
    print("dec head:", dec[:64].hex(" "))