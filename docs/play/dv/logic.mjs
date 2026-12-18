// Pure logic core for the dungeon-village web port. No DOM, no clock, injected rng.
// Written from GAME.md (recorded behaviour), not from the original's source.
// CAPTURED R49: 14 Hangul syllables commit; 15 or 14 + A refuse. Not a global byte cap.
export const CAPTURED_VILLAGE_HANGUL = 14;
export function villageNameFits(v) {
  const n = (v.match(/[가-힣]/gu) || []).length;
  if (n >= CAPTURED_VILLAGE_HANGUL) return v.length === CAPTURED_VILLAGE_HANGUL;
  // Other scripts and mixed names: port-derived fallback, not measured parity.
  return n === v.length || new TextEncoder().encode(v).length <= 24;
}

// CAPTURED: jetson4 dv3012 / dv3015, 무기점 상품 1/2. No quantity column.
export const CAPTURED_SHOP = [
  { key: "ironSword", name: "철검", price: 680 },
  { key: "dagger", name: "단검", price: 400 },
];

export function initialState() {
  return {
    y: 1, m: 4, w: 1,          // date readout on the original: 1년 4월 1주
    money: 4000,               // 4,000 G in every recorded capture
    popularity: 50,            // 인기 50 gauge
    villagePoints: 10,         // CAPTURED: fresh town 마을 포인트 (ka4 identifies HUD; k10–k16: 35 throughout).
    menuOpen: true,            // recording starts with the facility menu open
    panel: "facilities",       // "facilities" | "roster" | None
    rosterPage: 1,             // 모험가 리스트 1/3 paging
    dlgSpeaker: "촌장님 딸",    // speaker of the active dialog queue
    msgBox: false,             // transient message box (save confirm etc.), not a dialogue queue
    newsMsg: false,            // R17: newsletter popup on month roll — OUT of the snapshot (recorded set)
    screen: "title",           // boot flow: title -> save slots -> town (x0/y1/y2)
    slotPage: 0,               // 세이브 슬롯 1/2 paging
    contextSlot: -1,           // slot card clicked -> 이어하기/처음부터/삭제하기 menu
    setupOpen: false,          // empty-slot click opens the 처음부터 new-game form (z2)
    eventMenuOpen: false,      // 관리 with no dialog pending opens the 이벤트 개최 submenu (f3)
    eventConfirm: false,       // list row clicked -> 개최한다/개최하지 않는다 confirm box (h2)
    eventPhase: "idle",        // run = progress bar (k1), result = +10 popularity (k3)
    weather: "clear",          // port-derived visual state (season tint / rain overlay)
    villageName: "모험 마을",
    heroName: "한 모험",
    gender: "남",
    slots: [
      { auto: true, name: "모험 마을", date: "1년 5월 4주", money: 5760 },
      { auto: false, name: "모험 마을", date: "1년 4월 4주", money: 5580 },
    ],
    rank: 1,                   // next goal, not earned stars (R47)
    facilityCount: 7, housingCount: 0, questCount: 5, // visitorrank sample, not a simulated history
    placementChangeAllowed: false, galleryAvailable: false,
    titleGrantedAt: null, rankCeremony: false,
    monthlyIncome: 2420,       // 월간 수입 readout in the rank panel (q4)
    eventsHeld: 0,             // 이벤트 개최 횟수 readout (q4)
    bakeryBuilt: false,        // "빵 가게(을)를 건설" condition (q4)
    restaurantBuilt: false,    // "레스토랑(을)를 건설" ★3 condition (R51e); the row itself is capture-pending
    weightTrainingUnlocked: false, magicPotUnlocked: false, // ★2 award unlocks (R51e)
    ceremonyStar: 0,           // star just earned by the open ceremony modal (renderer hint, not in snapshot)
    expeditionPending: false,      // an expedition launched earlier resolves on the next click
    questScreen: null,             // port-derived layer: "quest" | "shop" | null (mound -> quest map -> 전환 shop)
    questSel: -1,
    shopStock: { ironSword: 4, dagger: 2 },   // fixture stock, separate from original data
    combatResult: null,            // port-derived: {outcome, loot} until resolved
    endingState: "none",           // port-derived boundary: none | near | ending
    overWarn: false,               // P1-1: occupied-card overwrite warning before setup
    recoverNotice: null,           // boot recovery: "recovered" | "future" | "both" | null
    saveFail: false,               // last save hit a storage error; last good copy kept
    soundOn: true,                 // G3: single source of truth for SE/BGM playback gating
    bgmOn: true,                   // G3: BGM independently toggleable
    giftStock: { 0: 2, 1: 1, 2: 0 },   // port-derived gift stock per roster row; row 2 sold out
    rankNoticeAt: 0,                   // R11: timestamp of the last rank roll (transient notice)
    resultDelta: 0,                    // B3: the popularity delta the result modal reports, from state
    placeMode: false,
    placeRot: 0,               // R19: placement orientation (회전 button, s10 capture)          // road placement mode (b15–b19)
    placePending: false,       // R21: confirm question raised (`어디에 지었습니까`)
    assocLine: 0,              // R22: 마을협회 대신 queue index (0 = idle)
    levelUp: false,            // R27: `Level Up` world label over a built facility (h23 capture; trigger unobserved → dormant)
    plot: 4,                   // R24: plot/crop indicator digit over the farmer (z22 capture)
    roadsPlaced: false,        // committed road tiles on the map (d1)
    advSel: -1,                // selected adventurer row
    tab: 0,                    // 0 설비, 1 일반, 2 음식
    sel: -1,                   // highlighted row index (-1 none)
    dlg: 0,                    // dialog-queue position: 0 none, 1..n message index
    dlgMax: 2,                 // recorded queue length of the event chain (g0..b3)
    side: false,               // side menu (건설/모험/관리/정보/시스템) open?
    subMenu: null,             // popped-out submenu button id ("gift" = 선물하기)
    sideSel: -1,               // highlighted side-menu row (-1 none)
    facilities: [
      { key: "road", price: 10, built: false },        // 길 10 G (b11, week-4 state) — capture-confirmed d1
      { key: "demolish", price: 0, built: false },     // 철거 0 G (b11)
      { key: "recruit", price: 100, built: false },    // 입주모집 100 G (b11) — built for 100 G on the f-chain
      { key: "sunflower", price: 200, built: false },  // 해바라기 200 G (b11)
    ],
    facilitiesGen: [                                   // R15: 일반 tab, capture-confirmed h10/h11
      { key: "inn", price: 1000, built: false },       // 여관 1,000 G
      { key: "weapon", price: 1000, built: false },    // 무기점 1,000 G
      { key: "armor", price: 1000, built: false },     // 방어구점 1,000 G (NEW) — tutorial build target
      { key: "flower", price: 500, built: false },     // 꽃 가게 500 G (NEW)
    ],
    facilitiesFood: [                                // R28: 음식 tab, capture-confirmed j21
      { key: "steamBunShop", price: 400, built: false },   // 찐빵 가게 400 G (selected row)
      { key: "breadShop", price: 600, built: false },      // 빵/뽕 가게 600 G (NEW badge)
    ],
  };
}

const rankGoals = {
  1: [["마을 인기", "popularity", 300], ["월간 수입", "monthlyIncome", 5000],
      ["이벤트 개최 횟수", "eventsHeld", 2], ["빵 가게(을)를 건설", "bakeryBuilt", true]],
  2: [["마을 인기", "popularity", 800], ["시설", "facilityCount", 10],
      ["주거", "housingCount", 4], ["퀘스트", "questCount", 12]],
  // recorded (R51e post.png/persist.png): 마을 인기 808/1,500 × · 월간 수입 7,340/35,000 G × · 이벤트 개최 횟수 15/15 ○ · 레스토랑(을)를 건설 ×
  3: [["마을 인기", "popularity", 1500], ["월간 수입", "monthlyIncome", 35000],
      ["이벤트 개최 횟수", "eventsHeld", 15], ["레스토랑(을)를 건설", "restaurantBuilt", true]],
};

// recorded (R51c/R51d): first move-in 1,000 G, the second AND the fourth 1,500 G —
// escalation is not a fixed constant; unknown steps repeat the last recorded value.
export const MOVE_IN_FEES = [1000, 1500, 1500];

export function rankStatus(s) {
  const rows = (rankGoals[s.rank] ?? []).map(([label, key, target]) => {
    const value = s[key];
    return { label, key, value, target, met: target === true ? value === true : value >= target };
  });
  return { rows, rankUpAvailable: rows.length > 0 && rows.every(row => row.met) };
}

export function restoreRankUnlocks(s) {
  s.placementChangeAllowed = s.galleryAvailable = s.rank >= 2;
  // recorded (R51e): the ★2 award adds 웨이트 트레이닝 and enables 마법 단지 introduction
  s.weightTrainingUnlocked = s.magicPotUnlocked = s.rank >= 3;
  s.rankCeremony = false;
}

export function snapshot(s) {
  return {
    placeMode: s.placeMode,
    dlgSpeaker: s.dlgSpeaker,
    msgBox: s.msgBox,
    screen: s.screen,
    slots: (s.slots ?? []).map((x) => ({ auto: x.auto, name: x.name, date: x.date, money: x.money })),
    slotPage: s.slotPage,
    contextSlot: s.contextSlot,
    eventMenuOpen: s.eventMenuOpen,
    eventConfirm: s.eventConfirm,
    eventPhase: s.eventPhase,
    setupOpen: s.setupOpen,
    villageName: s.villageName,
    heroName: s.heroName,
    gender: s.gender,
    rank: s.rank,
    monthlyIncome: s.monthlyIncome,
    eventsHeld: s.eventsHeld,
    bakeryBuilt: s.bakeryBuilt,
    expeditionPending: s.expeditionPending,
    roadsPlaced: s.roadsPlaced,
    panel: s.panel,
    rosterPage: s.rosterPage,
    advSel: s.advSel,
    y: s.y, m: s.m, w: s.w,
    money: s.money,
    popularity: s.popularity,
    villagePoints: s.villagePoints,
    menuOpen: s.menuOpen,
    tab: s.tab,
    sel: s.sel,
    dlg: s.dlg ?? 0,
    side: s.side ?? false,
    subMenu: s.subMenu ?? null,
    sideSel: s.sideSel ?? -1,
    built: (s.facilities ?? []).map((f) => f.built),   // R15: builtGen stays OUT of the snapshot — trace contract is the recorded HUD field set
  };
}

// One step = one recorded input. Returns the new state.
// `tape` is the shared random stream (unused by these inputs; kept for ports).
// Port-only v2 tags, not disk framing. CAPTURED: see CODEC body audit.
export function serializeSave(s) {
  const rec = (type, b4) => ({ type, payload: b4 });
  const u16 = (v) => [v & 255, (v >> 8) & 255, 0, 0];
  const u32 = (v) => [v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >> 24) & 255];
  const nameB = Array.from(new TextEncoder().encode(s.villageName || ""));
  const recs = [
    rec(0x33, [s.y, s.m, s.w, 0]),                 // date row
    rec(0x36, u16(s.money)),                       // money row
    rec(0x22, u16(s.popularity)),                  // popularity row
    rec(0x30, [s.villagePoints & 255, s.eventsHeld & 255, 0, 0]),  // points/events row
    rec(0x32, u16(s.rank)),                        // rank row
    rec(0x2B, nameB.slice(0, 4)),                  // UTF-8 chunks (4 bytes each)
    rec(0x2B, nameB.slice(4, 8)),
    rec(0x2B, nameB.slice(8, 12)),
    rec(0x2B, nameB.slice(12, 16)),
  ];
  // CAPTURED: R40/R45 town +0x444 BE length, +0x448 UTF-8 (up to 30 B seen)
  // then 08 inside that length. Keep v2’s first four chunks; preserve overflow.
  for (let i = 16; i < nameB.length; i += 4) recs.push(rec(0x2B, nameB.slice(i, i + 4)));
  return { v: 2, recs };   // P1-1: version stamp so future builds can refuse cleanly
}

export function parseSave(recs) {
  // P1-1: legacy bare-array saves convert deterministically; newer versions refuse;
  // malformed payloads degrade to zero fields instead of throwing.
  if (recs && !Array.isArray(recs) && typeof recs.v === "number" && recs.v > 2) return { __future: true };
  const list = Array.isArray(recs) ? recs : (recs && Array.isArray(recs.recs) ? recs.recs : null);
  if (!list) return { __bad: true };
  const out = { y: 0, m: 0, w: 0, money: 0, popularity: 0, villagePoints: 0, eventsHeld: 0, rank: 0, villageName: "" };
  let name = [];
  for (const r of list) {
    if (!r || typeof r.type !== "number") continue;
    const p = Array.isArray(r.payload) ? r.payload.map((n) => (typeof n === "number" ? n | 0 : 0)) : [];
    if (r.type === 0x33) { out.y = p[0]; out.m = p[1]; out.w = p[2]; }
    else if (r.type === 0x36) { out.money = p[0] | (p[1] << 8); }
    else if (r.type === 0x22) { out.popularity = p[0] | (p[1] << 8); }
    else if (r.type === 0x30) { out.villagePoints = p[0]; out.eventsHeld = p[1]; }
    else if (r.type === 0x32) { out.rank = p[0] | (p[1] << 8); }
    else if (r.type === 0x2B) { name = name.concat(p); }
  }
  out.villageName = new TextDecoder().decode(new Uint8Array(name)).replace(/\0+$/, "");
  return out;
}

export function apply(state, input, _tape = []) {
  const s = structuredClone(state);
  // an expedition launched earlier resolves on the next click of any kind (q1: the
  // week/income/visitor jump appeared with the click that followed the side-menu open)
  if (s.expeditionPending) {
    s.expeditionPending = false;
    // NOTE (R51c): a cleared quest reports 퀘스트 +1 and (mound) popularity +20 — NOT applied
    // here because the recorded q1 resolution state predates that capture and disagrees.
    // The counters stay tape-true; see RE_NOTES R51c for the recorded deltas.
    s.w += 3;
    if (s.w > 4) { s.w = 1; s.m += 1; if (s.m > 12) { s.m = 1; s.y += 1; } if (s.w > 4) { s.w = 1; s.m += 1; } }
    s.money += 1620;
    s.villagePoints += 9;
    s.dlg = 2;
    s.dlgSpeaker = "마을협회 대신";
    s.side = false;
  }
  switch (input.type) {
    case "openMenu":
      // recorded: a message box closes first and the side menu opens (side-gift);
      // a pending dialogue queue opens the roster instead (t0->t1); else side menu (m1/m3)
      if (s.msgBox) { s.msgBox = false; s.side = true; }
      else if (s.dlg) { s.panel = "roster"; s.menuOpen = false; s.dlg = 0; }
      else { s.side = true; }
      break;
    case "closePanel":
      s.rankCeremony = false;
      s.panel = null;
      s.menuOpen = false;
      s.placeMode = false;
      s.sel = -1;                    // G1: a cancelled placement leaves no residual highlight
      s.advSel = -1;                 // R10: a cancelled roster pick leaves no residual target
      if (s.eventPhase === "result") s.eventPhase = "idle";   // P1: ESC/back close leaves no locked modal
      break;
    case "enterPlace":
      // recorded (b14->b15): with a priced row selected, a drag/hold/double-click on the
      // map leaves the panel and enters placement mode (blue tile cursor + prompt line)
      if ((s.menuOpen || s.panel === "facilities") && s.sel >= 0) { s.placeMode = true; s.menuOpen = false; }
      break;
    case "placeCommit":   // R21: second in-map click confirms (t11/u-series frozen state = pending question)
      if (s.placeMode && s.placePending) {
        const list = s.tab === 1 ? s.facilitiesGen : s.tab === 2 ? s.facilitiesFood : s.facilities;
        const f = list[s.sel];
        if (f) { f.built = true; if (f.key === "breadShop") s.bakeryBuilt = true; }
        s.placeMode = false; s.placePending = false; s.sel = -1;
      } else if (s.placeMode) {
        s.placePending = true;   // first in-map click raises `어디에 지었습니까`
      }
      break;
    case "assocTalk":   // R22: mound click opens the association rep queue
      s.assocLine = 1;
      break;
    case "rotatePlace":
      s.placeRot = ((s.placeRot ?? 0) + 1) % 2;   // R19
      break;
    case "exitPlace":
      // recorded (c4->d1): leaving placement commits the laid tiles, rolls the week
      // (4주 -> 5월 1주) and adds 7 visitors (10 -> 17); money untouched
      if (s.placeMode) {
        s.placeMode = false;
        s.roadsPlaced = true;
        s.w += 1;
        if (s.w > 4) { s.w = 1; s.m += 1; if (s.m > 12) { s.m = 1; s.y += 1; } }
        s.endingState = s.y >= 3 ? "ending" : (s.y >= 2 ? "near" : "none");   // R10: placement commit rolls the week too
        s.villagePoints += 7;
      }
      break;
    case "openRank":
      // recorded (q4): 관리 opens the village rank-up panel (마을 랭크업)
      s.panel = "rank";
      s.side = false;
      break;
    case "clickMarker":
      // recorded (v0->v1): clicking the villager / exclamation marker in the town
      // opens the same rank-up panel (the event access point)
      if (s.panel !== "rank") { s.panel = "rank"; s.side = false; }
      break;
    case "clickSub":
      // recorded (b4/side-gift): the 선물하기 submenu hands over to the roster, prompt line up
      if (s.subMenu === "gift") { s.subMenu = null; s.panel = "roster"; s.dlg = 1; s.side = false; }
      break;
    case "checkRank": // legacy tape action
    case "rankUp":
      if (!s.rankCeremony && rankStatus(s).rankUpAvailable) {
        s.rank++;
        restoreRankUnlocks(s);
        if (s.rank === 2) s.titleGrantedAt ??= { y: s.y, m: s.m, w: s.w };   // R47: 첫 칭호 (recorded newsletter)
        // recorded (R51e): every award runs the 수상식 flow; the ★2 form bests the 2성의 칭호 dialogue
        s.ceremonyStar = s.rank - 1;
        s.rankCeremony = true;
        s.rankNoticeAt = performance.now();
      }
      break;
    case "closeCeremony":
      s.rankCeremony = false;
      break;
    case "closeNews":
      s.newsMsg = false;   // R17
      break;
    case "closeMsg":
      s.msgBox = false;
      break;
    case "openQuest":
      // port-derived (original: the cave mound entered the quest map in an earlier lineage)
      if (s.screen === "town") { s.questScreen = "quest"; s.side = false; }
      break;
    case "moveIn": {
      // recorded (R51c/R51d): a villager at 만족도 35 pays an 입주비 and joins the 주거 count.
      // The port does not simulate satisfaction, so the fee gate is the only precheck here.
      if (s.screen === "town" && s.money >= MOVE_IN_FEES[Math.min(s.housingCount, MOVE_IN_FEES.length - 1)]) {
        s.money -= MOVE_IN_FEES[Math.min(s.housingCount, MOVE_IN_FEES.length - 1)];
        s.housingCount += 1;
      }
      break;
    }
    case "questCancel":
      // recorded (R51c): cancelling an expedition while it is still running costs 인기 −10
      if (s.expeditionPending) { s.expeditionPending = false; s.popularity = Math.max(0, s.popularity - 10); }
      if (s.questScreen) { s.questScreen = null; s.questSel = -1; }
      break;
    case "openShop":
      // port-derived: the quest map's 전환 button opens the shop view
      if (s.questScreen === "quest") { s.questScreen = "shop"; }
      break;
    case "questConfirm": {
      // port-derived: the quest launch costs 20 points and drops a combat result
      if (s.questScreen === "quest" && s.villagePoints >= 20) {
        s.villagePoints -= 20;
        s.combatResult = { outcome: "win", loot: 3 };
      }
      break;
    }
    case "resolveCombat":
      // port-derived: loot pays once; a second resolve is a no-op
      if (s.combatResult) { s.money += s.combatResult.loot * 100; s.combatResult = null; }
      break;
    case "closeResult":
      s.combatResult = null;
      break;
    case "buyItem": {
      // Port-only transaction: the original catalogue did not show a purchase.
      const item = CAPTURED_SHOP[s.questSel];
      if (s.questScreen === "shop" && item && s.shopStock[item.key] > 0 && s.money >= item.price) {
        s.shopStock[item.key] -= 1; s.money -= item.price;
      }
      break;
    }
    case "selectShopRow":
      if (s.questScreen === "shop" && input.i >= 0 && input.i < CAPTURED_SHOP.length) s.questSel = input.i;
      break;
    case "checkEnding":
      // port-derived boundary rule: year>=2 near, year>=3 ending
      s.endingState = s.y >= 3 ? "ending" : (s.y >= 2 ? "near" : "none");
      break;
    case "toggleSound":
      // G3: one flag drives both the SE gate and the UI label; BGM stays independent
      s.soundOn = !s.soundOn;
      break;
    case "toggleBgm":
      s.bgmOn = !s.bgmOn;
      break;
    case "cancelGift":
      if (s.panel === "gift") { s.panel = null; s.advSel = -1; }   // R10: cancel leaves nothing behind
      break;
    case "confirmGift":
      // port-derived: the gift confirm consumes one unit of the chosen row's stock, once
      if (s.panel === "gift" && s.advSel >= 0 && (s.giftStock[s.advSel] ?? 0) > 0) {
        s.giftStock[s.advSel] -= 1;
        s.expeditionPending = true;
        s.advSel = -1;
        s.panel = null;
      }
      break;
    case "confirmOverwrite":
      // port-derived tail after the warning: confirm opens the new-game setup over the slot
      if (s.overWarn) { s.overWarn = false; s.setupOpen = true; }
      break;
    case "cancelOverwrite":
      if (s.overWarn) { s.overWarn = false; }
      break;
    case "setName":
      if (typeof input.v === "string") {
        if (input.kind === "hero") {
          // Hero was not measured: retain the port's byte cut.
          const cut = new TextEncoder().encode(input.v).slice(0, 24);
          s.heroName = new TextDecoder().decode(cut).replace(/\uFFFD+$/, "");
        } else if (villageNameFits(input.v)) s.villageName = input.v;
      }
      break;
    case "saveSlot":
      // recorded (x0/y1): the in-game save writes the AUTO slot metadata shown on the slot screen
      if (s.slots.length === 0) s.slots.push({ auto: true, name: s.villageName, date: "1년 1월 1주", money: s.money });
      // P0-1: the manual save lands on its OWN card; the AUTO card keeps the older auto-save.
      // Empty list: the created card IS the save card (recorded save-slot trace: auto:true at index 0).
      if (s.slots.length === 0) s.slots.push({ auto: true, name: s.villageName, date: "1년 1월 1주", money: s.money });
      const idx = s.slots.length >= 2 ? 1 : 0;
      s.slots[idx] = { auto: idx === 0, name: s.villageName, date: `${s.y}년 ${s.m}월 ${s.w}주`, money: s.money };
      s.msgBox = true;
      break;
    case "clickTitle":
      // recorded (y1): clicking the title opens the save-slot load screen
      if (s.screen === "title") s.screen = "slots";
      break;
    case "slotPage":
      // recorded (y1): 세이브 슬롯 1/2 header pages through slot sets
      if (s.screen === "slots") s.slotPage = (s.slotPage + (input.d || 1)) % 2;
      break;
    case "clickSlot":
      // recorded (y2): clicking a slot card opens the continue/new/delete menu
      if (s.screen === "slots" && input.i >= 0 && input.i < s.slots.length) s.contextSlot = input.i;
      break;
    case "clickContext":
      // recorded (y2): 이어하기 loads, 처음부터 starts fresh, 삭제하기 removes the slot
      if (s.contextSlot >= 0) {
        const kind = input.kind;
        if (kind === "delete") { s.slots.splice(s.contextSlot, 1); s.contextSlot = -1; }
        else if (kind === "continue") {
          // recorded (resume-boot): 이어하기 resumes the boot-loaded town; the cards are display metadata only
          // entering the town from boot leaves the panels closed (t1/v0 town view is clean)
          s.screen = "town"; s.contextSlot = -1;
          s.menuOpen = false; s.panel = null; s.side = false; s.subMenu = null;
        } else if (kind === "new") {
          // P1-1: an occupied card warns first (port-derived); the empty slot goes straight to setup
          const card = s.slots[s.contextSlot];
          if (card && card.date) { s.overWarn = true; }
          else { s.setupOpen = true; s.contextSlot = -1; }
        }
      }
      break;
    case "clickEventOpen":
      // recorded (f3->g2): the 이벤트 개최 row first plays the tutorial dialog
      if (s.sideSel === 2 && s.dlg === 0) { s.dlg = 1; s.dlgSpeaker = "촌장님 딸"; }
      break;
    case "clickEventList":
      // recorded (g4): picking the cleaning row opens the confirm box
      if (s.eventMenuOpen) { s.eventConfirm = true; }
      break;
    case "holdEvent":
      // port-derived tail: the confirm click was unresponsive in this session,
      // so the held-state delta (count +1, points -20) is asserted, not recorded
      if (s.eventConfirm) {
        s.eventConfirm = false; s.eventMenuOpen = false;
        // recorded (k1): points are spent at launch (26 -> 6); the hosted count did NOT
        // move (k6: 이벤트 개최 횟수 0/2 after the run), so eventsHeld stays untouched
        s.eventPhase = "run";
        s.villagePoints = Math.max(0, s.villagePoints - 20);
      }
      break;
    case "clickEmptySlot":
      // recorded (z2): the 빈 슬롯 row on slot page 2 opens the new-game form
      if (s.screen === "slots" && s.slotPage === 1) { s.setupOpen = true; s.contextSlot = -1; }
      break;
    case "startGame":
      // recorded (z2->): 게임 스타트 leaves the form and starts a fresh town
      if (s.setupOpen) {
        s.setupOpen = false; s.screen = "town";
        s.menuOpen = false; s.panel = null; s.side = false; s.subMenu = null;
      }
      break;
    case "cycleGender":
      if (s.setupOpen) s.gender = s.gender === "남" ? "여" : "남";
      break;
    case "backTitle":
      if (s.screen === "slots" || s.screen === "town") { s.screen = "title"; s.contextSlot = -1; }
      break;
    case "openRoster":
      // recorded (t1): the list view 모험가 리스트 1/3 with 이름/장비 columns
      s.panel = "roster";
      s.menuOpen = false;
      break;
    case "rosterPage":
      if (s.panel === "roster") s.rosterPage = ((s.rosterPage - 1 + input.dir) % 3 + 3) % 3 + 1;
      break;
    case "pickAdventurer":
      // recorded (t2): picking a row closes the list and opens the gift-selection dialog;
      // the chosen adventurer then departs (g-series overworld view = expedition in progress)
      if (s.panel === "roster" && input.i >= 0 && input.i < 3) {
        s.advSel = input.i;
        s.panel = null;
        s.dlg = (s.dlg || 0) + 1;
      }
      break;
    case "openBuild":
      s.menuOpen = true;
      s.panel = "facilities";
      break;
    case "clickMap":
      // recorded: clicking the map while the side menu is open closes it (m2)
      if (s.placeMode) {
        if (s.placePending) {
          const list = s.tab === 1 ? s.facilitiesGen : s.tab === 2 ? s.facilitiesFood : s.facilities;
          const f = list[s.sel];
          if (f) { f.built = true; if (f.key === "breadShop") s.bakeryBuilt = true; }
          s.placeMode = false; s.placePending = false; s.sel = -1;
        } else s.placePending = true;
        break;
      }
      s.side = false;
      s.subMenu = null;
      break;
    case "clickSide":
      if (s.side) {
        if (s.subMenu) { s.subMenu = null; s.sideSel = input.i; }  // row click with submenu open: submenu closes (f2)
        else if (input.i === 1) { s.subMenu = "gift"; s.sideSel = -1; s.panel = null; }   // 모험 pops 선물하기 (b3/side-build/side-gift)
        else if (input.i === 0) { s.menuOpen = true; s.panel = "facilities"; s.subMenu = null; }  // 건설 opens the priced facility panel (b10)
        else if (input.i === 2) {
          // recorded both ways: with a dialog pending 관리 opens the rank panel (q4),
          // without one it opens the 이벤트 개최 submenu (f3)
          if (s.dlg > 0) { s.side = false; s.panel = "rank"; }
          else { s.sideSel = 2; s.panel = null; }   // highlight 관리 + expose the 이벤트 개최 row (f3), no stale panel
        }
        else if (input.i === 4) { s.sideSel = -1; s.side = false; s.panel = null; }  // 시스템: closes, nothing else (side-system)
        else { s.sideSel = -1; s.side = false; s.panel = null; if (input.i === 3) s.dlg = 1; }  // direct row click acts, closes menu, clears highlight (g2/h1)
      }
      break;
    case "closeMenu":
      s.menuOpen = false;
      s.sel = -1;
      s.panel = null;
      break;
    case "setTab":
      if (s.menuOpen) { s.tab = input.i; s.sel = -1; }
      break;
    case "clickRow":
      // recorded: hovering/clicking a priced row only highlights it (rec1), money untouched
      const list = s.tab === 1 ? s.facilitiesGen : s.tab === 2 ? s.facilitiesFood : s.facilities;
      if (s.menuOpen && input.i >= 0 && input.i < list.length) s.sel = input.i;
      break;
    case "confirmBuild": {
      const list = s.tab === 1 ? s.facilitiesGen : s.tab === 2 ? s.facilitiesFood : s.facilities;
      const f = list[s.sel];
      if (f && !f.built && s.money >= f.price) { s.money -= f.price; f.built = true; }   // R15: build pays from the active tab
      break;
    }
    case "advanceWeek":
      s.w += 1;
      if (s.plot > 0) s.plot += 1;   // R25: the plot digit grows with the week roll (4→5 across captures)
      if (s.w > 4) {
        s.w = 1; s.m += 1; if (s.m > 12) { s.m = 1; s.y += 1; }
        s.newsMsg = true;   // R17: month roll publishes the newsletter (n11 capture: `모두의 모험통신 / 이 발행되었습니다`)
      }
      s.endingState = s.y >= 3 ? "ending" : (s.y >= 2 ? "near" : "none");   // R10: recompute on every week roll
      break;
    case "loadRec": {
      const o = parseSave(input.recs || []);
      s.y = o.y; s.m = o.m; s.w = o.w; s.money = o.money;
      s.popularity = o.popularity; s.villagePoints = o.villagePoints;
      s.eventsHeld = o.eventsHeld; s.rank = o.rank;
      restoreRankUnlocks(s);
      s.titleGrantedAt = null; // 0x32 carries no grant date
      if (o.villageName) s.villageName = o.villageName;
      break;
    }

    case "clickDialog":
      if (s.assocLine > 0) { s.assocLine = s.assocLine >= 3 ? 0 : s.assocLine + 1; break; }   // R22: association queue advances, 3 = close
      if (s.eventPhase === "run") { s.eventPhase = "result"; s.popularity += 10; s.resultDelta = 10; break; }   // recorded (k3)
      if (s.eventPhase === "result") { s.eventPhase = "idle"; break; }
      // recorded: a click on the 대화창 advances the message queue (g0 msg -> g1 msg), never closes it early
      if (s.dlg === 1 && s.advSel >= 0) { s.panel = "gift"; s.dlg = 0; }
      else if (s.sideSel === 2 && s.dlg === 1) { s.eventMenuOpen = true; s.side = false; s.dlg = 0; s.sideSel = -1; }
      else if (s.panel === "gift") { s.panel = null; s.expeditionPending = true; }  // recorded (g-series): leaving the gift panel sends the adventurer out
      else s.dlg = s.dlg === 0 ? 0 : (s.dlg + 1 > (s.dlgMax ?? 2) ? 0 : s.dlg + 1);
      break;
    case "elapsed":
      s.weather = s.weather === "clear" ? "rain" : "clear";
      // recorded: one elapsed window rolled week 2->3 and paid 1,400 G shop income (f3->g2)
      s.w += 1
      if (s.w > 4) { s.w = 1; s.m += 1; if (s.m > 12) { s.m = 1; s.y += 1; } }
      s.money += s.income ?? 1400
      break;
    case "clickSub":
      // recorded: clicking the popped-out 선물하기 button opens its dialog and closes the side menu (h3)
      if (s.subMenu) { s.subMenu = null; s.side = false; s.dlg = 1; }
      break;
    case "save":
    case "idle":
    default:
      break; // recorded idle captures show no state change
  }
  return s;
}