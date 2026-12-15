# dungeon-village: behavior spec

**Fact** Kairosoft Dungeon Village (Steam app 1859360) is a proprietary Windows game. The local analysis checkout contains a snapshot under `originals/dungeon-village`. The Jetson checkout lacks this folder. The observed installation on jetson4 is `~/kairosoft63/DungeonVillage`. On 2026-12-15 the executable and GameAssembly.dll matched the local snapshot by SHA-256. Other files were not compared. See `~/work/dv-rebuild/RE_NOTES.md` on jetson4 for the audit history.

## What was recorded

Original sessions used Jetson Xvfb :97, xdotool and ImageMagick. The legacy case directory mixes recorded observations with model assertions. RELEASE.md is the case-by-case evidence ledger. The menu-idle recorder captures screenshots only. It reports an incomplete recording and leaves the suite untouched because it has no verified trace.

## State that is compared

Original comparison is limited to legible, on-screen values: year/month/week, G, 마을 포인트 and popularity when displayed. No hidden or occluded value is carried across frames. Visible labels identify the active layer; internal flags, queues and off-screen slots are not HUD evidence. Legacy verify compares entire snapshots, including those internals.

## Constants

- Facility prices: 찐빵 가게 **400 G**, 빵 가게 **600 G** (row prices in the 설비 tab, rec0/rec1).
- Recorded save state: money **4,000 G**, popularity **50**, village points **10**, date **1년 4월 1주** (every capture rec0…rec4).
- Week = 4 weeks per month, 12 months per year — **assumed**, not yet observed (no capture showed a roll-over).
- Menu tabs: 설비 / 일반 / 음식 with NEW badges on the last two (rec0).
- HUD: date top-left, money top-right, village points below money, popularity gauge bottom-right, buttons 세이브 (bottom-left) / 메뉴 (bottom-right) in town view, 정보 / 뒤로 in menu view.

## Randomness (the tape order)

The original draws random numbers (JRandom / Xorshift128 in the IL2CPP dump) for adventurer and dungeon outcomes, but no recorded case triggers them yet: `tape` is empty in `menu-idle`. When expedition cases are recorded, one stream (gameplay draws) goes on the tape and a separate stream (decorative: cloud/particle draws) stays off it, per the repo convention.

## Order of operations in one step

One step = one recorded input, applied in this order:

1. `openMenu` / `closeMenu`: toggles the facility window; closing clears the selection.
2. `setTab i`: switches the tab, clears the selection.
3. `clickRow i`: highlights row i (selection only — recorded: money and date unchanged after the click, rec1).
4. `confirmBuild`: if the selected facility is unbuilt and affordable, `money -= price`, `built = true`.
5. `advanceWeek`: `w += 1`, rolling `w > 4 → m + 1`, `m > 12 → y + 1`.
6. `idle` / `save`: no state change (recorded: 24 s of idle and save presses change nothing visible).

Then the trace snapshot is pushed.

## Quirks

- Clicking a priced row does **not** build it: the original only highlights (rec1 shows money 4,000 G and the row highlighted, no confirmation dialog). Build presumably needs a second gesture not yet recorded; kept as `confirmBuild` as a separate input.
- Time does not pass while idle: rec2→rec4 (≈28 s real time) keeps `1년 4월 1주`. The clock is action-driven, not wall-clock.
- Clicking the 대화창 **advances the message queue** (g0 "새로운 시설이 완성되어…" → g1 "인기가 높을수록…" on one click); it does not close early. Queue depth capped by content, recorded as `dlg`.
- Events move the clock between captures with **zero input**: between rec4 and g0 (~13 min idle) the week rolled 1→2, a construction completed ("시설이 완성" dialog) and popularity rose 50→70 (+20). A following 6-min idle (g1→g2, identical md5) changed nothing, so the tick period is minutes-scale and irregular — **not modelled**; `advanceWeek` stays a manual input.
- The facility list shows fixed empty rows (`---`) beyond the two real facilities in the recorded save.
- The 메뉴 button opens the **side menu** (건설 NEW / 모험 / 관리 / 정보 / 시스템), not the facility panel; clicking a side row pops a submenu button (건설 → 선물하기 only, f1) or highlights the row (모험, f2); clicking the map closes the side menu (m2); the 설비/일반/음식 tab panel with prices is a deeper screen (rec0 era) reached through a side row not yet traced end-to-end.
- The dialog queue **closes on the click past the last message** (c0 msg4 → d1 closed); further clicks on the empty map do nothing (d2–d4).
- Side-menu rows **act and close** the menu when no submenu is open (모험 click → overworld expedition view, g2–g3); with a submenu open the click only closes the submenu and selects (f2). 건설 pops the 선물하기 submenu button (f1).
- One elapsed window rolled **week 2→3 and paid 1,400 G** (f3→g2); a later window rolled **week 3→4 and paid 80 G** (g-era→h1). Income is therefore **not constant** — the `income` field is pinned per case from its own observation, and the tick itself is the `elapsed` input.
- The 설비/일반/음식 tab panel with prices (rec0–rec2) is only observed as the **launch state**; its entry path through the side menu is untraced (정보→tip dialog, 시스템→map marker, 건설→선물하기 dialog all lead elsewhere, h1–h3).
- Real UI/dialog text now comes from the process-memory string corpus (`assets/strings-from-memory.txt`, 2,088 unique Korean lines pulled from the live game heap via /proc/pid/mem), not from the still-encrypted `.bytes` tables.

## Not modelled, and why that is safe

Expedition and roster fixtures cover selected transitions only. Dungeon combat, inventory simulation, weather rules and shop stock remain outside the measured scope.
- The Kairo container codec is unresolved at the payload level (CODEC.md): stream-level facts are cross-build confirmed (bitPoint starts at 4, `Compressor.Node` offsets, marker loop), the save is a per-type record store with constant per-type payload keys (text types plain, numeric types XORed), and `language.bin` is already plain/UTF-16-shaped — but the full facility/monster/item tables and `image.bytes` sprites stay unmodelled; the port uses the recorded prices and the extracted Unity UI icons instead.
- Sound: 26 clips extracted and wired in the port (SE on click/commit, BGM title↔main by screen — the switch observed live); which SE fires on which gesture was never recorded, so the mapping is port behaviour and audio cannot change a state trace.

The earlier 90 s town hold included a week change without a file delta. This does not establish an AUTO schedule. See RELEASE.md for the separate boot, load and idle controls.

Quest/recruit chain (㉬, captured): the map click at the cave mound enters a **quest map** (banner `숲지 탐험`, action panel with level `1`, `비용 1300G` struck through, orange `공략한다`, corners `전환`/`뒤로`, prompt `퀘스트를 선택하여 주십시오`); confirming opens the **recruit modal** (`모험가 모집!`, `비용 1,300 G`, button `모험가를 모집한다`); confirming charges 1,300 G (7,410 → 6,110) and lands on a **result panel** (`합계 N 명`, Lv badge, generated name — 이풍작 / 전 논발 across rolls, speech bubble `자!`) over the town. The result modal owns advance clicks (same lock pattern as the post-event overlay): re-probes cycle results instead of clearing, so the quest map's `전환` (shop/market switch — the ㄱ lead) and the top-right options globe (㉚ lead) stay unreachable until a relaunch clears the modal. Dungeon interior/combat: not observed yet (recruit pool effects unknown).

Quest-map / options re-probes (ㄱ′/′, n=1 each): after a relaunch-resume the cave-mound click no longer reaches the quest map (town layout shifted post-resume — coordinates are screen-state dependent, never carried across sessions), and the title screen's gear/keyboard/globe corner buttons open NO panel under click (two attempts each, hand-cursor hover confirms the pixels) — they are web-link/decoration buttons, so the BGM/SE/speed/language rows stay unobserved; the in-game options route remains open. Result-modal clear route (ㄳ) unmeasured: the modal offers no visible confirm in captures, so the clear gesture needs a grid-measured probe before the next chain.

New-game branch: on the occupied manual card, 처음부터 opened an overwrite warning, not setup. The separately captured empty-slot setup screen has these fields — fields `마을 이름` (orange highlight; clicking it opens a **name-entry modal** with a text input pre-filled 모험 마을 plus 뒤로/결정 buttons), `모험가 이름` (한 모험), `성별` (남 with ◁▷ arrows and a hero sprite), and the `게임 스타트` confirm. The name-entry modal is the keyboard-input anchor for the name-encoding open item (xdotool typing route next).

Context measurements: see RELEASE.md. Earlier grid estimates mixed screens and are not hit targets.



A prior developed-town probe reached a treasure dialogue at the mound rather than the quest map. The shop route remains open.

Provenance: RELEASE.md separates regression, historical attribution and strict HUD evidence. “Recorded” below refers to legacy reports, not an independently certified case.

Name-input retry (ㄸ′, 2026-12-15): the empty-slot route is blocked at the slot-screen **page control** — the `세이브 슬롯 1/2` header click does not flip pages, so page 2 (empty slot → setup → name modal) stayed unreachable and the typed `테스트마을` landed on a town screen with no input field (x2/x3 captures: town 6월 1주 / 6,060 G / 26 / 70 + tutorial dialog, no name change anywhere). Page-2 control candidates left unprobed: side arrows at the dialog edges or the `1/2` text itself. Side fact: the AUTO card now reads `1년 8월 4주 / 7,250 G` — a second boundary write after the 09:35 UTC idle write, reinforcing that AUTO advances at session boundaries.

Page-2 and name-input retry (ㄷ″/ㄸ′, 2026-12-15): the slot screen's page control is the **header-bar arrows** (◄ ► flanking `세이브 슬롯 1/2`) — clicking (950,210) advances to page 2 and the empty-slot card click opens the `처음부터` setup (village/adventurer name rows, gender arrows, 게임 스타트). The name-entry modal opens from the village-name row; typing reaches the field only after `xdotool windowfocus <wine wid>` (X focus was root: "XGetInputFocus returned the focused window of 1"), but Hangul keysyms render as `???` glyphs appended to the pre-selected text (`모험 마을???`), and the commit path works (결정 persists the field into the setup screen). Clipboard route negative: xclip installed on jetson4, `ctrl+a`+`ctrl+v` left the field unchanged. So the name-encoding open item now has a concrete sub-problem: X→wine Hangul input (IME simulation or wine-side clipboard), while focus and commit mechanics are solved.
Live vtable/REA retry on the Windows PE (ㄴ″, parked): `GameAssembly.dll` (image base 0x10000000) opens in REA, but `analyze_function` reports no procedure at both raw-RVA and imagebase+RVA forms (0x853450 / 0x10E7247C / 0xE3C560) and `goto_address` is not declared by the ghidra provider — the PE target needs the local headless Ghidra route (or name-based lookup) before another live attempt.

Final-artifact framing + third retry pass (2026-12-15): the deliverable stays the web-native port — every capture below is original-side evidence for port layers, not port content. (ㄹ⁗) Hangul input: three routes tried — `xdotool type` (keysyms), X clipboard paste (xclip installed, ctrl+a/ctrl+v no effect), decimal keysyms (`xdotool key 53580 …` accepted but no glyphs) — all stop at the glyph level while focus (`windowfocus`) and commit (결정 → setup field) are solved; the committed `모험 마을???` then appears interpolated inside the new-game dialogue (`오늘부터 모험 마을???(을)를 돌게 된 촌장님 딸입니다`), which pins the name-encoding open item to a real stored-string path and gives the port a DOM-input counterpart (port typing is native, so the port side needs no IME). (ㅂ″) Side-menu rows measured on the new-game town: 건설 (137,151) / 모험 (137,230) / 관리 (137,310) / 정보 (137,389) / 시스템 (137,468) with ©KAIROSOFT·사이트·뒤로 footer; 시스템/정보 clicks landed on setup+name-modal frames instead of an options panel — the in-game options route stays unprobed, and the new-game town (1년 4월 1주 / 5,000 G / 10 / 인기 50) has no quest object, so the recruit result modal (ㄳ/ㅁ″) remains unreachable in every currently loadable stage.

Port-side closure (P0/P1/P2, gpt-6.3-astra brief, 2026-12-15): the web-native port now closes name editing end to end — a DOM `<input>` overlay anchored to the village-name field (canvas rect scaling), commit into `state.villageName` via a `setName` case, save writing the committed name into both `dv-save` and the record mirror, reload re-displaying it through `__nameEdit()` (테스트마을 verified), and cancel-without-input keeping the old value. `saveSlot` now carries `state.villageName` instead of the hardcoded 모험 마을. The event result modal closes through the dialogue click (run → result → idle), popularity moves once (50→60) and stays put after closing, and normal side-menu operation resumes — no double reward. The sound flag persists through `dv-sound` across reloads. Test hooks added: `__state()` full snapshot, `__nameEdit/__nameClose/__nameState`. Synthetic-PointerEvent pitfall recorded: dispatching `pointerdown` without `isPrimary: true` makes the multi-touch guard swallow every click (the port guard reads `ev.isPrimary === false`).

## Coverage

`menu-idle` covers: menu open state, row selection (both highlight and no-deduction), menu close back to town view, and two idle holds (no visible tick during these holds). Read off the traces: 5 states, 4 inputs, all fields constant except `menuOpen`/`sel`.
`build-shop` is **port-derived, not yet recorded**: the trace asserts clickRow→confirmBuild deducts 400 G and flips `built[0]`; the original's build gesture (second click on the plot marker?) is still unrecorded — re-record before trusting it.
`events-dialog` (recorded, g0–g2 captures): post-event state (week 2, popularity 70 after a +20 completion event), one dialog-queue click advancing the message, then two 6-minute idle holds with unchanged state.
`dialog-chain` (recorded, c0–d4): four-message queue closed by one click, then three dead clicks.
`side-menu` (recorded, d2–m3): 메뉴 opens the side menu, map click closes it, 메뉴 reopens it.
`side-build` (recorded, m3–f2): 건설 pops the 선물하기 submenu, 모험 highlights with the submenu closed.
`side-action` (recorded, g1–g2): direct 모험 click closes the side menu and selects the row.
`week-tick` (recorded, f3→g2): one elapsed window → week 3 and +1,400 G.
`side-info` / `side-system` / `side-gift` (recorded, h1–h3): 정보 opens a tip dialog, 시스템 returns to the map marker, 건설→선물하기 opens the gift dialog with the side menu closed.
`save-load` (recorded, d-era): two save presses leave the compared state identical (the save is side-channel: localStorage in the port).
b-series (construction probe): side menu rows confirmed as 건설(NEW)/모험/관리/정보/시스템; **모험 pops the 선물하기 submenu** (f1 re-attributed from row 0 to row 1), **건설 opens the priced facility panel** — tabs 설비(active)/일반 NEW/음식 NEW with rows 길 10 G / 철거 0 G / 입주모집 100 G / 해바라기 200 G / ---, plus a clipped left stats box reading 1,580 G / 2,320 G / 740 G (clipped labels read as 수입/경비/총계). The launch-state panel instead listed 찐빵 가게 400 G / 빵 가게 600 G (NEW) — the 설비 list changes with game progress, so both sets are recorded and each case carries its own initial list. Row click = selection only (길 highlighted, panel stays open, no ghost tile). Map click while the panel is open = no-op (b13/b14: selection moved when the click landed inside the panel, nothing placed otherwise); the placement gesture is **not traced** — single clicks neither place nor close. Ambient events observed unrequested: EXP +6 over an adventurer with a green HP bar, and money 5,580 → 4,260 (−1,320) between b9 and b10 with no traced cause; both recorded as quirk rows, not modelled.
Second placement run (f1, after d1): the same select→drag→뒤로 chain produced a **different** post-state — money +130 G (4,260 → 4,390) with **no** week roll and **no** visitor gain, plus one more road tile. So exitPlace outcomes are non-deterministic across runs (week-roll variant captured by `place-commit`, income variant recorded here as quirk), and the 길 10 G price never debits in any observed run — the priced row is display-only or charged through an unobserved path.
Repeated exitPlace runs converge to a fixed point: the post-exit money sequence over six consecutive chains was 4,260 → 4,390 (+130, no roll) → 4,440 (+50, week rolled 5/1 → 5/2, visitors unchanged at 17) → 4,440 → 4,440 → 4,440 (+0, no roll). Income per placement decays and stops; nothing in the visible HUD explains the decrement, so the whole post-exit ledger is recorded as quirk sequence, not modelled.
q-series (tick sources): 모험 row = the expedition resolves on the next click of any kind — 3 week ticks (5/2 → 6/1), money +1,620 G (4,440 → 6,060), visitors +9 (17 → 26), speaker **마을협회 대신**, two dialogue lines; a 20 s idle before the click changed nothing (passive time stays dead). 관리 row = **마을 랭크업** panel: 모험 마을 ★, "★1 의 랭크업 조건" with 마을 인기 70/300 ×, 월간 수입 2,420G/5,000G ×, 이벤트 개최 횟수 0/2 ×, 빵 가게(을)를 건설 ×, 확인. Message boxes (save confirm) are a separate transient from the dialogue queue: a message box closes first and the side menu opens (side-gift), a pending dialogue queue opens the roster (t0→t1).
Expedition launch = picking an adventurer (pickAdventurer after the gift chain): the g-series overworld view with the character and progress bar is the in-progress state (`expeditionPending`), and the settlement (3 week ticks, +1,620 G, +9 visitors, 마을협회 대신 lines) fires on the next click of any kind (q1). The launch itself was never captured as a dedicated view; the in-progress view and the settlement are what was recorded.
Event result (k-series): the confirm buttons sit at grid (445,580)/(720,580) — earlier misses were ~150px high. 개최한다 launches: points are spent at launch (26 → 6, cost 20), the panel switches to a **progress bar with `청소 활동(을)를 실행 중`**; completion shows the **result box** (cheering chibi sprites, `…의 인기가 10 상승했습니다!`, continue arrow) and the +10 popularity lands (rank panel then reads 마을 인기 80/300, gauge shows a green +10). **이벤트 개최 횟수 stayed 0/2 after a completed run** — and stays 0/2 after a 45 s idle plus a week-tick click (k7), so a delayed increment is dead; a 가격-tab probe drifted into the rank panel instead (k8), so the increment source stays untraced (n=3 probes). Post-event live re-probes (q1–q3) loop straight back into the rank panel: 管理 keeps opening it, and the `인기 +10` gauge overlay persists through 12 advance clicks without clearing — the overlay is not part of the dialogue queue, and the event-row (and its 가격 tab) stays unreachable in the post-event state.
Event chain (f/g/h-series): 관리 with no dialog pending highlights the row and exposes the **이벤트 개최** row; that row first plays a tutorial dialog (촌장님 딸: events consume the top-right counter — **마을 포인트**, the 26 in earlier captures is points, not visitors); advancing opens the **이벤트 개최 panel**: tabs 여름/남용(locked)/가격, list row **청소 활동 — 20**, footer `마을의 인기가 상승합니다`; picking the row opens the **confirm box**: title, illustration, effect line `마을이 깨끗해지고 인기도 상승`, `개최한다`/`개최하지 않는다`, 뒤로. The confirm buttons were first missed by ~150px; with the corrected hit the chain is modelled (holdEvent is port-derived) in `event-flow`: launch spends 20 points, run → result (+10 popularity), and the hosted count stays unmoved. Two expedition cycles with nothing pending changed nothing (no weeks, no money) — pending only ever comes from the pick/gift departure chain.
Slot page 2 (z-series): the pager is real — page 2/2 lists `중단 데이터 없음` (gray AUTO row, no interrupt data) and `빈 슬롯` (empty slot); clicking the empty slot opens the **처음부터 new-game form**: 마을 이름 `모험 마을` (orange input), 모험가 이름 `한 모험`, 성별 `남` with ◀/▶ cycle arrows, `게임 스타트`, `뒤로`. The event-count increment source is still untraced (the rank panel only reads it).
Port save schema (㉛): `serializeSave/parseSave` in logic mirror the original record framing — 8 records `[2C D2 BE][type][4 payload]` with the observed type table (0x33 date, 0x36 money, 0x22 popularity, 0x30 points/events, 0x32 rank, 0x2B name in 4-byte utf-8 chunks); node round-trip on the town state returns **identity true** (name `모험 마을` intact), exposed as `window.__saveRec`.
Manual save (historical, n=1): `0000` and `0001` changed. Reloading blue card 2 returned 1년 6월 1주 / 5,760 G / 26 points / popularity 70. Card 1 (AUTO) was not the corresponding save. A card value alone does not date its write.
Loading frame (㉜): the original shows a `로딩 중` panel with a green progress bar and the party-sprite row between the slot click and the town (m1 capture); the port mirrors it with a 1.2 s overlay on any screen transition into town (`drawLoading`, port-derived) — proved over the town with the overlay and bar visible (port-loading.png).
Resume chain (㉝): `resume-boot.json` pins title → slot load screen → `clickContext kind=continue` → town (trace title/slots/slots/town), the port-derived stand-in for the original title → loading → town resume (m1/m2).
Sound toggle (㉠'): port-only `soundOn` flag gates `playSe`/`setBgm` before the audio hooks fire; the town bottom bar carries a 소리 ON/OFF button. Proved: OFF → `window.__se` stays `None` across a map click, ON → `click` — no logic/snapshot change, verify untouched.
Port UX 4 (㉚'): wheel zoom on the canvas — `wheel` scales `cv.style.transform` clamped to [1,3] in 0.25 steps, exposed as `window.__zoomHook()`; proved 1 → 1.5 (`scale(1.5)`) → back to 1 via dispatched WheelEvents. Touch pinch stays with the noVNC/Selkies layer.
Port UX 3 (㉡): canvas is focusable (`tabIndex = 0` + Korean `aria-label`) with a gold `:focus-visible` ring in CSS; `activeElement` resolves to the canvas on programmatic focus; with the document focused (`Page.bringToFront` + first keydown setting a `body.kb` modality marker) the computed outline is `3px rgb(244,197,66) solid` and the ring is visible in the capture (port-focus3.png) — proof closed.
Port UX 2 (㉝): keyboard bindings — Space/Enter advances the dialog queue, Escape closes panels, digits 1–5 open the side menu and select the matching row (proved: key 3 → side open + sideSel 2); `__st` exposes sideSel/dlg for the proofs.
Port UX (㉚): canvas carries `touch-action: none` / tap-highlight off; at a 640×360 device-metrics viewport (DPR 2) the scaled pointer mapping still lands every click (boot → town → side menu) and the five side rows stay legible — captured as `port-ux-640.png` / `port-ux-640-side.png`.
Port visuals (stage 4): season tint by month plus rain/snow overlays driven by a port-derived `weather` field (cycled on elapsed); winter capture confirms snow dots + rain streaks, summer confirms clear/warm (tint alpha raised to 0.22 after a too-subtle first pass).
Port visuals (stage 3): the town draws a vertical stub of kerbed road tiles when `roadsPlaced` (pixel-probe inconsistent, vision confirms the column), state-driven hut icons for built facilities, and a speaker portrait plus name tag inside the dialog box (16×16 tex).
Audio: the 26-wav dump carries BGM themes (kairoquest_title/main/happy/yorokobi) and se_00–09/z_se07/08. Observed live: entering the town from a resumed slot switches BGM title→main. The per-gesture SE mapping (click→se_00, marker→se_01, commit→cheer, save→se_07) is port behaviour, not recorded.
Historical slot layout: 세이브 슬롯 1/2, AUTO and manual cards. Do not assume both cards open the same layer.
`marker-rank` / `rank-panel` (v-series): clicking the villager / exclamation marker on the town map opens the same 마을 랭크업 panel as 관리 — the event/rank access point; the 5-pip star row next to 모험 마을 stays a display element (the original shows the pip row with the ★1 header; how many pips light per rank was not resolvable from one capture).
Rank progression (`rank-up` case) is **port-derived**: the rank-up roll (all four conditions holding advances ★ and resets the event count) was never captured in the original — only the panel constants (300 / 5,000G / 2 / bakery) were. State carries rank, monthlyIncome, eventsHeld, bakeryBuilt so the panel reads from state instead of literals.
`roster-flow` (t-series recorded: 모험가 리스트 1/3 with 이름/장비 rows 전 논발/금 강산/이 풍작, arrows, 뒤로; row pick closes the list into the gift dialog; the third arrow press wraps 3→1 — the wrap is port-derived, only pages 1/3 were seen).
`build-poor` is **port-derived**: with 300 G a selected 600 G row must not deduct on confirmBuild — the affordability guard is asserted here; the original's own poor-funds confirm was not captured.
`save-slot` checks the message/slot model, not a disk write or the identity of an AUTO writer.
`msg-close` (recorded): the message box closes on its 확인 button and the click that opened it does not re-fire.
`place-guard` / `place-guard2` (recorded): entering placement without a selected row is a no-op, and a second enterPlace while placing keeps the existing placement (guard asserts).
`place-mode` / `place-commit` (recorded): drag places road tiles and the count moves; 드래그+`뒤로` commits with a week-roll variant and +130 G (non-deterministic ledger recorded as quirk).
`setup-guard` is a gate assertion. `newgame-setup` exercises the empty-slot route; occupied-card confirmation was not accepted.
`slot-delete` (recorded): 삭제하기 on a slot empties the slot list (slot count 1 → 0) without touching the town state.
`resume-boot` (㉝, port-derived chain): title → slot load screen → 이어하기 → town; intermediate slot fields mirror the recorded slot screen.
`boot-flow` ends with a selected context slot; no continue, deletion or reboot input.
`expedition-launch` / `adventure-tick` (recorded, q-series): the gift-panel departure sets `expeditionPending`, the overworld view is the in-progress state, and the settlement (3 week ticks, +1,620 G, +9, 마을협회 대신) fires on the next click of any kind.
`event-flow` (mixed: holdEvent port-derived, f/g/h/k-series): side 관리 → 이벤트 개최 row → tutorial dialog → event panel → confirm → launch (−20 points) → run → result (+10 popularity); the hosted count stays 0/2.
`save-load-rec` (㉖, port-derived load path): `loadRec` hydrates the town from the record-store mirror (`parseSave`); a record-only boot (no JSON save) renders date `1년 5월 4주`, money `4,260 G`, popularity `70` — captured live.
`rank-held` is a gate assertion, not an observed rank roll.

## Not covered

- Tab switching inside the facility panel and the 일반/음식 tabs, defeat/win/restart, a saved state one step from any ending, odd frame times (no frame-driven trace yet), the event-count increment source (the rank panel only reads it), the original's own decode-side round-trip (the port mirror round-trips; the original's cipher body behind dispatch 0x1d4 → 0xf4 stays open), the meta name encoding inside the 64 B blob, and weather/season art in the original (port-only overlays).
