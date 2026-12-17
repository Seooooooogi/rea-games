# Dungeon Village — R47b · standalone web bundle · 2026-12-16 KST

R52 — ★2 gameplay notes only: construction prices, restaurant permission (120pt), build (1,000 G), rank check and summer events. No bundle or tag change.

Repository releases: `v1.0.0` → `v1.1.0` → `v1.2.0` → `v1.2.1`. Game baseline: `dv-rebuild-1.0` (`1a80c20`); evidence through R41 (`5586e86`), imported at `341e939`. R43–45 observations are in RE_NOTES; R46 is port-only. No new tag. Publish to `priv/main` and `fork/dv-rebuild`, not fork/main.

Edit [RE_NOTES.md](RE_NOTES.md) here first. `/home/rokey/rea-target/dungeon-village/RE_NOTES.md` is a mirror. See [GAME.md](GAME.md) for behavior and [CODEC.md](CODEC.md) for the five codec pseudocode files. Kairosoft, Steam 1859360: proprietary analysis copy, not MIT, no redistribution. See [LICENSE.note](../../originals/dungeon-village/LICENSE.note) and [NOTICE](../../NOTICE). No original files changed.

## Gates (repository root)

- `node bin/rea-games.mjs verify dungeon-village --port web`: 33/33 cases, 70 inputs, 103 states. Full snapshot regression, not 33 original matches. Original certification still requires a legible indexed t0 and every post-input frame; compare visible fields only. R47b changes one synthetic expected value, not the snapshot schema.
- `node games/dungeon-village/tools/regression.mjs`: 10 stages green — verify → slot 8, rank 5, trade 7, end 9, version 5, roster-name 10, sound-flag 6, gift 6 (8 fixtures, 56 checks) → provenance. Parser buckets recorded/mixed/derived/gate: 25/2/4/2. The stricter inventory below uses 24/2/5/2: GAME.md describes `save-load-rec` as port-derived despite its parser classification.
- `npm test`: 616 tests, 608 passed, 8 skipped, 0 failed. `node scripts/bundle.mjs --check`: all pages current. Tests check embedded binary/text assets and the exact favicon bytes. R47b updates rank and end fixtures.

## Browser smoke test

R46 replaces the R42 staging workaround. Copy only `docs/play/dungeon-village.html` (39,786,817 bytes) into an empty directory and run `python3 -m http.server 8096 --bind 127.0.0.1 --directory "$stage"` there with `$stage` set to that directory. All 168 embedded asset files decoded byte-for-byte; the favicon is inline too.

Chrome passed on the source port over HTTP, the HTML alone over HTTP, and the same file via `file://` with networking disabled. Each bundle run requested only the document outside data URLs. Corpus: 937 filtered lines. No console, page, draw or HTTP errors.

Pointer path: title → slots → manual card → 이어하기 → town. After loading, `window.__apply({type:"openQuest"})` then click 전환. `__texts()` showed `철검 — 680 G`, `단검 — 400 G`, then 뒤로, with no 재고 text. This is not proof of pointer-only shop access.

## Round ledger

R26 and R29 are placed by commit sequence between named rounds; their commits do not state round numbers.

- R14 — Hero-name edit modal with separate commit and cancel.
- R15 — General tab: inn, weapon and armor shops 1,000 G; florist 500 G.
- R16 — Ledger: 1,700 income, 1,300 expenses, 400 net.
- R17 — Month rollover shows 모두의 모험통신.
- R18 — Field combat: HP bars and +50 G, not a separate battle screen.
- R19 — Placement rotation and invalid marker.
- R20 — Diamond cursor and valid/invalid prompts.
- R21 — Pending placement confirmation before map commit.
- R22 — Association title dialogue on the mound.
- R23 — Rank capture confirmed the existing panel.
- R24 — Plot indicator; slot context still unresolved then.
- R25 — Plot digit advances on week roll.
- R26 — ReadTranslate color tokens and WriteTranslate serialization (`2421451`, `5af517f`).
- R27 — Level Up label re-anchored to the unit; third placement wording recorded.
- R28 — Food tab: 찐빵 400 G, 빵 600 G.
- R29 — Stream Read requires full length or EOF exception (`b6079a6`).
- R30 — Weapon prices 680/400 G; simulated stock and funded sold-out guard.
- R31 — House icon identifies village points, unchanged in isolated builds.
- R32 — Occupied manual card opens context on one click; AUTO enters directly.
- R33 — Repeated diagonal drags return to town; wheel zooms.
- R34 — Idle observations around one road reject fixed week payouts.
- R35 — Hangul clipboard succeeded where direct keys produced placeholders.
- R36 — Corrected version stream dispatch; one manual save observation.
- R37 — Pit map, cleaning counter 0/2 → 1/2 and shop type count, not stock.
- R38 — Pit recruitment cost 1,400 G; victory EXP 10 and popularity +20, no damage formula.
- R39–41 — See RE_NOTES for rank, manual reload and idle evidence.
- R42 — Source and staged bundle probe; bare bundle missing assets.
- R43–45 — Pit and army settlements, rank conditions, Hangul reload through 30 UTF-8 bytes.
- R46 — Hide shop quantities per R30/R37; retain simulated stock and purchase guards. Embed local assets for offline play.
- R47b — First title: keep event total, unlock placement/gallery, show provisional ceremony summary and ★2 targets. Browser smoke via __set and clicks; synthetic rank-up expectation corrected, snapshot keys and 0x32 unchanged.

## Post-R36 queue (original headings; status through R41)

1. 발전 town 동선 — 퀘스트 맵·상점 재고·이벤트 카운터 소스(주 Roll 반복 캡처 체인).
   R37 found the map; quantity and exact counter timing remain open.
2. 전투 공식 — HP 바 전투 재진입(몬스터 클릭이 대화 큐로만 재무장한 상태의 우회).
   R38 observed combat, not same-unit damage, defeat or general rewards.
3. 엔딩 조건 — 랭크 업 최대 별 도달 체인.
   R39 tracked 15 transitions without promotion; maximum rank and ending unseen.
4. IME 실증 — 붙여넣기 경로의 디스크 저장 왕복(savefile 내 이름 바이트).
   R40 confirmed the name after reload and unmasking in 0000/0002, not a byte limit or complete codec.
5. income 조건 — R34 표의 발생 조건(주 Roll 외 Δ 출처).
   R41 separated monster and facility receipts from expenses; individual rates unresolved.
6. 포트측 마감 — 릴리스 문서/서빙, RE_NOTES git 편입, 스킬 갱신.
   Bookkeeping pass; see the two browser limitations above.

## Archived verification audit, 2026-12-15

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
| `rank-up` | port-derived | town/rank | checkRank → rank (eventsHeld retained) | 0/2 |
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

- R51e — Original session only: ★2 awarded and panel reopened after reward (pre/stars/post/gift/persist.png in ~/rea-target/r51e-rank/). No port, snapshot or case changes; existing gates do not cover this promotion.
- R51f-port — Port implements the captured ★2 promotion layer: ★3 condition rows (1,500 / 35,000 G / 15 / 레스토랑), target-driven monthly row text, ceremony flow with verbatim ★2 dialogue (ceremonyStar), weight-training/magic-pot unlocks at rank≥3, moveIn action with the recorded fee ladder [1000,1500,1500], mid-expedition cancel −10 popularity, and __act/__patch proof hooks. Quest-clear +1/+20 left logic-unchanged (q1 recorded state disagrees; noted only). Browser proof: 랭크업하기! → rank 3, ceremony, unlocks, ★3 panel rows exact, 0 console errors. Gates: 33/33 (70 inputs, 103 states), regression 10/10, repo 608 pass/8 skip/0 fail, bundle up to date.