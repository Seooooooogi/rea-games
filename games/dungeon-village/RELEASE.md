# Dungeon Village web rebuild — release checklist

Status date: 2026-12-15 (KST). Verify: `node bin/rea-games.mjs verify dungeon-village --port web`
→ **32/32 cases identical, 67 inputs, 99 recorded states** (traces from the original only;
port-derived entries marked in GAME.md Coverage).

## Deliverables

| Artifact | Path | State |
|---|---|---|
| Recorded cases | `cases/*.json` (32) | all green under verify |
| State machine | `ports/web/logic.mjs` | pure `initialState/snapshot/apply` |
| Player shell | `ports/web/port.js`, `index.html` | canvas port, SE/BGM hooks, keyboard + a11y pass |
| Save mirror | `logic.mjs serializeSave/parseSave`, `window.__saveRec()` | round-trip identity, 8-byte record schema |
| Behaviour spec | `GAME.md` | mandatory section order intact (9 sections) |
| Codec notes | `CODEC.md` | ⑮/⑱/⑲/㉓/㉕/㉘/㉛/㉠ sections |
| Save parser | `tools/saveparse.py` | 8-byte record parse + re-encode identity, 3 stores |
| Original vendor dir | `originals/dungeon-village/` | unmodified + `LICENSE.note` + `NOTICE` |
| Jetson mirror | `jaeseok@…:~/work/rea-games/games/dungeon-village/` | rsynced after every change |

## Behaviour proven (recorded)

- Boot → title → slot page → context menu → town; slot cards: AUTO (card 1) vs manual save (card 2).
- Save write location: in-town save rewrites `0000` (meta) + `0001` (town); save↔load round-trip
  is HUD-identity (1년 6월 1주 / 5,760 G / 26 / 인기 70).
- Side menu 5 rows → gifts / expedition / rank / events / facilities panels; modal layering per screen.
- Event flow: launch −20 village points → progress bar → result +10 popularity; hosting counter stays 0/2 (n=1).
- Expedition resolution: 3-week roll, +1,620 G / +9 visitors class of jumps (deferred-effect model).
- Rank panel: 4 conditions with live progress; checkRank roll port-derived (unobserved in original).
- Week tick: idle hold rolls the week (income + association dialogue) with **no save writes** (n=1 idle watch).
- Keyboard: Space/Enter advance, Escape close, 1–5 side rows; focus ring proved headless.

## Codec / binary state

- Solved: record framing + per-type keys + re-encode identity (save stores); `Expand` bit tree
  (bitPoint 4, Node fields) cross-checked Windows↔ARM; `Encrypter`/`EncodeUtil`/`StreamUtil`/
  `XGameSaveManager`/`RecordStore` class map from the Android dump.
- Open: payload-level cipher behind the Translate delegates (0x17c/0x1d4 vtable slots on a
  runtime/internal stream object); `.bytes` container codecs (frozen); auto-save trigger.

## Not modelled (safe)

- Auto-save timing, slot page 2 content, seasons/weather/night palettes, name-entry encoding,
  event-type variety beyond the recorded cleaning event — each listed with a reason in GAME.md.

Captured after the first release pass: quest map → recruit modal → result panel chain (−1,300 G, 합계 N 명 + Lv + generated name); write attribution corrected (manual save + boot/load boundary); quest-map/options re-probes negative (n=1 each, coordinates screen-state dependent).
## Draft release body (tag `dv-rebuild-1.0`)

Dungeon Village (Steam 1859360, x86 IL2CPP) rebuilt as a verified web port.
33 recorded cases / 70 inputs / 103 recorded states, all identical under
`rea-games verify`. Highlights: save↔load round-trip identity (manual slot
card 2, `0000`+`0001` stores), save-writer attribution (manual save + boot/load
boundary; exit and week tick write nothing), resume/loading frame mirror,
event phase model, rank panel, side-menu 5 rows, keyboard + focus ring +
wheel-zoom + sound-toggle passes, record-store codec notes with per-type keys
and re-encode identity. Open: payload cipher behind the Translate delegates,
`.bytes` container codecs, auto-save as a timed trigger.

## Release gates

1. verify green (32/32) — **met**
2. break-it mutations fail on named trace paths (M5–M17) — **met**
3. GAME.md section order + Coverage lines for every case — **met** (32/32)
4. originals unmodified + license notes — **met**
5. jetson4 mirror synced — **met**
6. browser proof chain (screenshots + vision + state hooks) — **met** (port-*.png series)