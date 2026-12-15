# Dungeon Village — verification audit, 2026-12-15

`node bin/rea-games.mjs verify dungeon-village --port web`: 33/33 regression fixtures, 70 inputs, 103 snapshots. This checks full model snapshots against stored expectations, not original equivalence. No game code, fixture or asset changed. Prior mutation/browser results were not rerun.

Strict original equivalence: 0/33 complete cases independently certified, not 33 failures. Only original frames linked to t0 and every input, with matching visible HUD values, qualify. Never compare a hidden field, simulated clock or off-screen value. Legacy provenance partitions: 24 historical candidates, 2 mixed (holdEvent and roster wrap are port-derived), 2 gate assertions, 5 port-derived. The old 28 included mixed and gates. Treat every unrecorded gesture as port-derived. No new model-generated traces. The independent original observations below are not added to verify.

## Original evidence (private, not distributed)

`/home/rokey/rea-target/dungeon-village/qa97/` and jetson4 `~/work/dv-rebuild/qa97/`: SHA256SUMS, qa.sh, measure.py, TSVs, raw PNGs, .xy inputs and .log samples. labels.png is a single confirmation sheet, never a coordinate source. Dates below are UTC on 2026-12-15.

P0: Xvfb :97, 1280×720 root. Move the 1280×720 client from (+4,+30) to (0,0) before measuring. Both launches passed on STRONGMEM=0 (a-0-8179, b-0-21723); the bounded 0/1/0 retry rejects ≤256 colors or ≤50,000 bytes. No live blank encountered. Title (640,502) → cards at x=640; white bands y=246–352 and 382–488. Use root coordinates, not a scaled grid.

P2: AUTO (640,299) went directly to town (context-before → context → settled; filename “context” is not a menu). Blue manual card (640,435) opened the three rows (manual-before → manual). Changed band x=682–962, midpoint 822. PPM: count R>130, R−G>22, G−B>24 across x=690..954; ≥93 pixels defines a wood band. White uses min(R,G,B)>225. These are visual boundaries, not claims about exact hitbox edges.

| Row | manual y / floor center | Action and outcome |
|---|---|---|
| 이어하기 | 422–499 / 460 | (822,460) first-before → first → firstLate: town 1년 6월 1주, 6,060 G, matching the manual card in context-before. |
| 처음부터 | 503–578 / 540 | (822,540) second-before → second: overwrite warning, 아니오 selected. No overwrite approved. |
| 삭제하기 | 584–659 / 621 | Label only; not clicked. |

Order: second first, Escape, back (1170,655), then first. Highlight moved; first-before bands became 422–497 / 503–580 / 584–659 (centers 459/541/621). The first click was 1 px from the remeasured center; second was centered. Prior y=485/565 both fall within their respective bands on this frame. A warning rather than immediate setup is a real transition, not a coordinate miss. Changed pixels (weighted absolute RGB difference >25): second 210,168; firstLate 734,365.

## P3 — separate store observations

SHA-256 plus nanosecond mtime on both four-file profiles. Only the active profile changed. Neither stop interval showed a delta. Boot A 09:33:31.791 and B 09:36:16.444: 0000 content changed. AUTO load 09:34:12.523: 0000 mtime only, 0003 content changed. Manual load 09:37:39.584: 0000 mtime only. Do not count these as idle writes.

No injected input for 91.505 s, 19 samples about 5 s apart. town-10 → town-11 (09:35:18.686–09:35:23.699): both 0000 and 0003 changed hash and mtime at 09:35:22.690266612. No other sampled idle delta. 0001/0002 unchanged. HUD frames:

| Frame | UTC | Year / month / week | G |
|---|---|---|---:|
| town-0 | 09:34:27 | 1/8/4 | 8,530 |
| town-6 | 09:34:58 | 1/8/4 | 7,250 |
| town-12 | 09:35:28 | 1/9/1 | 7,250 |
| town-18 | 09:35:59 | 1/9/1 | 7,870 |

AUTO card changed from 1/8/3, 8,430 G (context-before) to 1/8/4, 7,250 G (manual). Consistent with an unattended save, but the intervening reboot and sample spacing preclude inferring a specific trigger, timer, or exact saved frame. A week change alone is not evidence of a write.

## Trace inventory

Explicit initial screen checked against trace[0]; overlays are fixture metadata. Each step lists changed regression keys (= unchanged). Linked counts require an unambiguous original run/index mapping including t0. No case supplies that mapping. The 32 remote recordings include rec0–4 (1276×690; recorder names menu-idle-t0…t4) and reused series names. Historical prose and filenames alone do not establish an input log. A missing link is unknown, not a mismatch. Cases are unchanged regression fixtures, not an original trace export.

| Case | Prior class | t0 / overlays | Inputs → changed keys | Linked frames |
|---|---|---|---|---:|
| `adventure-tick` | historical | town/side | clickSide → m,w,money,villagePoints,dlg,side,dlgSpeaker,expeditionPending | 0/2 |
| `boot-flow` | historical | title | clickTitle → screen; clickSlot → contextSlot | 0/3 |
| `build-poor` | port-derived | town/facilities/menuOpen | clickRow → sel; confirmBuild → = | 0/3 |
| `build-shop` | port-derived | town/facilities/menuOpen | clickRow → sel; confirmBuild → money,built | 0/3 |
| `dialog-chain` | historical | town/dlg | clickDialog → dlg; clickDialog → =; clickDialog → =; clickDialog → = | 0/5 |
| `event-flow` | mixed | town/side | clickSide → sideSel; clickEventOpen → dlg; clickDialog → dlg,side,sideSel,eventMenuOpen; clickEventList → eventConfirm; holdEvent → villagePoints,eventMenuOpen,eventConfirm,eventPhase; clickDialog → popularity,eventPhase; clickDialog → eventPhase | 0/8 |
| `events-dialog` | historical | town/dlg | clickDialog → dlg; idle → =; idle → = | 0/4 |
| `expedition-launch` | historical | town/roster | pickAdventurer → dlg,panel,advSel; clickDialog → dlg,panel; clickDialog → panel,expeditionPending | 0/4 |
| `marker-rank` | historical | town | clickMarker → panel | 0/2 |
| `menu-idle` | historical | town/facilities/menuOpen | clickRow → sel; closeMenu → menuOpen,sel,panel; idle → =; idle → = | 0/5 |
| `msg-close` | historical | town/msgBox | closeMsg → msgBox | 0/2 |
| `newgame-setup` | historical | slots | clickEmptySlot → setupOpen; startGame → screen,setupOpen | 0/3 |
| `place-commit` | historical | town | exitPlace → m,w,villagePoints,placeMode,roadsPlaced | 0/2 |
| `place-guard` | historical | town | enterPlace → = | 0/2 |
| `place-guard2` | historical | town/facilities/menuOpen | enterPlace → = | 0/2 |
| `place-mode` | historical | town/facilities/menuOpen | enterPlace → menuOpen,placeMode | 0/2 |
| `rank-held` | gate | town/rank | checkRank → = | 0/2 |
| `rank-panel` | historical | town/side/dlg | clickSide → side,panel | 0/2 |
| `rank-up` | port-derived | town/rank | checkRank → rank,eventsHeld | 0/2 |
| `resume-boot` | port-derived | title | clickTitle → screen; clickSlot → contextSlot; clickContext → screen,contextSlot | 0/4 |
| `roster-flow` | mixed | town | openRoster → panel; rosterPage → rosterPage; rosterPage → rosterPage; rosterPage → rosterPage; pickAdventurer → dlg,panel,advSel; clickDialog → dlg,panel | 0/7 |
| `save-load-rec` | port-derived | town | loadRec → m,w,money,popularity,villagePoints | 0/2 |
| `save-load` | historical | town | save → =; save → = | 0/3 |
| `save-slot` | historical | town | saveSlot → msgBox,slots | 0/2 |
| `setup-guard` | gate | slots | clickEmptySlot → = | 0/2 |
| `side-action` | historical | town/side | clickSide → side | 0/2 |
| `side-build` | historical | town/side | clickSide → subMenu; clickSide → subMenu,sideSel | 0/3 |
| `side-gift` | historical | town/msgBox | openMenu → side,msgBox; clickSide → subMenu; clickSub → dlg,side,subMenu,panel | 0/4 |
| `side-info` | historical | town | openMenu → side; clickSide → dlg,side | 0/3 |
| `side-menu` | historical | town | openMenu → side; clickMap → side; openMenu → side | 0/4 |
| `side-system` | historical | town | openMenu → side; clickSide → side | 0/3 |
| `slot-delete` | historical | slots | clickTitle → =; clickSlot → contextSlot; clickContext → contextSlot,slots | 0/4 |
| `week-tick` | historical | town | elapsed → w,money | 0/2 |

Regression keys: advSel, bakeryBuilt, built, contextSlot, dlg, dlgSpeaker, eventConfirm, eventMenuOpen, eventPhase, eventsHeld, expeditionPending, gender, heroName, m, menuOpen, money, monthlyIncome, msgBox, panel, placeMode, popularity, rank, roadsPlaced, rosterPage, screen, sel, setupOpen, side, sideSel, slotPage, slots, subMenu, tab, villageName, villagePoints, w, y.
