# Dungeon Village web rebuild — dv-rebuild-1.0

A web-native (canvas/DOM) rebuild of Kairosoft's Dungeon Village (Steam app 1859360, Windows IL2CPP build) as a `rea-games` game: recordings, a port, and a verification gate, with the original run kept only as an evidence collector on jetson4 (Xvfb :97, Hangover+FEX).

## What ships

- **Port**: `games/dungeon-village/ports/web/` — logic.mjs (state + inputs) and port.mjs (canvas shell), bundled to `docs/play/dungeon-village.html`. Layers: boot → title → save slots (card metadata, overwrite warning, recovery markings, per-slot context rows) → new-game setup (name edit via a DOM input, byte-cut 24-UTF-8 name contract) → town (side menu routing, event chain with phase machine, expeditions, rank gate, placement with pointer-following cursor, gift confirm/cancel with per-row stock, shop with a single affordance predicate, loading overlay with input lock, sound/BGM flags, options panel, save with failure-safe persistence and version-tagged record mirror) → quest/shop/combat/ending port-derived layer.
- **Recordings**: 33 cases / 70 inputs / 103 recorded states — 25 recorded-clean, 2 recorded with port-derived tails (event-flow, roster-flow), 4 port-derived, 2 gate assertions; exclusive tally enforced by a failure-type provenance audit.
- **Gate**: `tools/regression.mjs` = verify (33/33 identical) → eight fixtures (56 checks, exit-1 on any FAIL) → provenance audit. Injection proofs: empty/missing/dup fixture output, three-stage failure propagation, one-digit verify tamper, per-bucket provenance mismatch. Local suite 607/0; CI green on the private repo `Seooooooogi/rea-games-dv`.
- **Evidence**: `RELEASE.md` carries the verification audit and the original-frame ledger (qa97 captures, SHA256SUMS, idle-write observation at 09:35:22.690266612 UTC).

## Original equivalence, stated honestly

0/33 cases are certified original-equivalent: only original frames linked to t0 and every input with matching visible HUD values would qualify. Historic observations (slot cards, overwrite warning, idle writes, codec chain) are evidence, not trace matches. The codec payload body (slot 61 vtable dispatch) and the Windows-dump RVA axis remain open; offline key hunt is closed as runtime-derived.

## Open reads after rounds 7–11

- Original-side: quest-map capture, shop original prices/stock table, combat formula, ending conditions, Hangul IME input (`???` glyphs), AUTO-save trigger identity, slot 61 vtable body + dump axis correction.
- Port-side: cross-call `dv-opt` persistence unproven, side-menu re-entry navigation artifact, result-modal delta shown from state instead of a constant.
- Ledger: unverified hypotheses stay listed in RE_NOTES until an original capture or a port contract closes them.

## License

Original build proprietary (Steam EULA, no redistribution) — see `games/dungeon-village/NOTICE` and `LICENSE.note`. Port, recordings and tooling under the repository MIT licence.
