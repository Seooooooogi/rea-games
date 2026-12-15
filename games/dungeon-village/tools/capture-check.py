#!/usr/bin/env python3
"""P2 capture-reliability gate: exclude blank/stalled/cropped frames from evidence."""
import struct, sys, subprocess

def frame_info(path):
    out = subprocess.run(["identify", "-format", "%w %h %z", path], capture_output=True, text=True).stdout.split()
    w, h, colors = int(out[0]), int(out[1]), int(out[2])
    raw = subprocess.run(["convert", path, "-depth", "8", "ppm:-"], capture_output=True).stdout
    hdr = raw.split(b"\n", 3)
    data = hdr[3] if raw[:2] == b"P6" else raw
    px = len(data) // 3
    step = max(1, px // 5000) * 3
    uniq = len({data[i:i+3] for i in range(0, len(data) - 2, step)})
    return w, h, colors, uniq

def check(path):
    w, h, colors, uniq = frame_info(path)
    bad = []
    if (w, h) != (1280, 720): bad.append(f"size {w}x{h}")
    if colors <= 4: bad.append(f"blank/stalled ({colors} colors)")
    if uniq < 40: bad.append(f"flat ({uniq} unique in sample)")
    return ("OK" if not bad else "EXCLUDE: " + ", ".join(bad)), (w, h, colors, uniq)

for p in sys.argv[1:]:
    verdict, info = check(p)
    print(f"{p}: {verdict} {info}")
