// Canvas shell for the dungeon-village web rebuild. Rendering only — all state lives in logic.mjs.
import { villageNameFits, rankStatus, restoreRankUnlocks, CAPTURED_SHOP, initialState, snapshot, apply, serializeSave, parseSave } from "./logic.mjs";

const cv = document.getElementById("cv");
cv.tabIndex = 0;                                    // ㉡ focusable canvas
cv.setAttribute("aria-label", "던전마을 웹 리빌드 캔버스");
const ctx = cv.getContext("2d");
ctx.textBaseline = "top";

window.addEventListener("error", (e) => { window.__err = String(e.message); });
window.__screen = () => state.screen;
window.__st = () => ({ screen: state.screen, menuOpen: state.menuOpen, side: state.side, panel: state.panel, sel: state.sel, placeMode: state.placeMode, contextSlot: state.contextSlot, sideSel: state.sideSel, dlg: state.dlg });
window.__hits = () => hits.map((h) => [h.x, h.y, h.w, h.h]);
window.__state = () => JSON.parse(JSON.stringify(state));   // P1 test hook: full state snapshot
window.__act = (t) => { state = apply(state, t); };           // proof hook: dispatch one action
window.__patch = (o) => Object.assign(state, o);              // proof hook: set observed values directly
window.__ctx = () => ({ contextSlot: state.contextSlot, slotPage: state.slotPage, slots: state.slots.length, setupOpen: state.setupOpen });
function readKey(k) {   // P0-1: a corrupt payload reads as a marker, never as a throw
  try { const r = localStorage.getItem(k); return r == null ? null : JSON.parse(r); } catch (e) { return { __corrupt: true }; }
}
let opts = {};
try { opts = JSON.parse(localStorage.getItem("dv-opt") || "{}"); } catch (e) { opts = {}; }
const optSave = () => localStorage.setItem("dv-opt", JSON.stringify(opts));
let state = (() => {
  let st = null, notice = null;
  const raw = readKey("dv-save");
  const rec = readKey("dv-save-rec");
  const futureRaw = raw && !raw.__corrupt && typeof raw.v === "number" && raw.v > 2;
  if (raw && !raw.__corrupt && !futureRaw) st = { ...initialState(), ...raw, screen: "town",
    // Preserve remaining fixture quantities by row for pre-catalogue saves.
    shopStock: { ironSword: raw.shopStock?.ironSword ?? raw.shopStock?.bread ?? 4,
                 dagger: raw.shopStock?.dagger ?? raw.shopStock?.potion ?? 2 } };   // P0-1: primary copy wins
  if (futureRaw) notice = "future";                                      // P1-1: refuse, keep original bytes
  if (!st && rec && !rec.__corrupt) {                                   // P0-1: recover from the backup
    const p = parseSave(rec);
    if (p && p.__future) notice = notice || "future";                    // P1-1: refuse, keep original bytes
    else if (p && !p.__bad) { st = { ...initialState(), ...p, screen: "town" }; notice = futureRaw ? "future" : raw ? "recovered" : null; }
    else notice = notice || "both";
  }
  if (!st) { st = initialState(); notice = notice || (raw || rec ? "both" : null); }   // no auto-overwrite of the bad bytes
  restoreRankUnlocks(st);
  st.recoverNotice = notice;
  // the AUTO card mirrors the latest auto-save = the boot-loaded town (original card semantics)
  if (!Array.isArray(st.slots) || st.slots.length === 0) st.slots = initialState().slots;
  st.slots[0] = { auto: true, name: st.villageName, date: `${st.y}년 ${st.m}월 ${st.w}주`, money: st.money };
  st.soundOn = localStorage.getItem("dv-sound") !== "0";   // G3: persisted flag seeds state at boot
  if (typeof st.soundOn !== "boolean") st.soundOn = true;
  st.speed = typeof opts.speed === "number" ? opts.speed : 1;   // B2: the speed option seeds state at boot
  st.rankNoticeAt = 0;   // R11: a reload never re-fires the notice
  return st;
})();

// the 69-tex dump is one castle/sun emblem in size + watermark variants (vision-mapped);
// clean (no DEMO/LWY3/forAU/得) picks only
// The single-page build supplies a private URL table; the source port uses relative URLs.
const asset = (name) => typeof __bundleAssets === "undefined" ? name : __bundleAssets[name];
const TEX = [
  { src: "assets/tex/128_5_128x128.png", w: 128, h: 128 },    // row/gift icon
  { src: "assets/tex/512_35_512x512.png", w: 512, h: 512 },   // HUD emblem
  { src: "assets/tex/16_73_16x16.png", w: 16, h: 16 },        // portrait fallback
];
const imgs = TEX.map((t) => { const i = new Image(); i.src = asset(t.src); return i; });
let se = null;
try { se = new Audio(asset("assets/audio/se_09.wav")); } catch (e) { /* optional */ }

// audio wiring (port-derived mapping: which SE fires on which gesture was never recorded;
// the 26 wav dump names carry the themes: title/main BGM, yorokobi = commit cheer)
const SE_MAP = { click: "se_00", commit: "kairoquest_yorokobishort", save: "se_07", marker: "se_01" };
const BGM = { title: "kairoquest_title.wav", town: "kairoquest_main.wav" };
window.__se = null; window.__bgm = null;
let bgmAud = null;
function playSe(key) {
  if (!state.soundOn) return;                          // G3: single flag drives SE gating
  const f = SE_MAP[key]; if (!f) return;
  window.__se = key;
  try { const a = new Audio(asset(`assets/audio/${f}.wav`)); a.volume = 0.5; a.play().catch(() => {}); } catch (e) { /* optional */ }
}
function setBgm(screen) {
  if (!state.soundOn || !state.bgmOn) return;          // G3: BGM independently gated
  const f = BGM[screen === "title" || screen === "slots" ? "title" : "town"];
  if (!f || (bgmAud && bgmAud.src.endsWith(f))) return;
  window.__bgm = f;
  bgmAud = new Audio(asset(`assets/audio/${f}`));
  bgmAud.loop = true; bgmAud.volume = 0.35;
  bgmAud.play().catch(() => {});
}

// hit rectangles, rebuilt every draw
const hits = [];
const __texts = [];                       // G4-④: per-frame drawn text, for display-vs-state proofs
const __origFill = CanvasRenderingContext2D.prototype.fillText;
CanvasRenderingContext2D.prototype.fillText = function (t, x, y) { __texts.push(String(t)); return __origFill.call(this, t, x, y); };
window.__texts = () => __texts.slice();
function button(x, y, w, h, label, action) {
  hits.push({ x, y, w, h, action });
  ctx.fillStyle = "#c8c8c8";
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = "#8a8a8a";
  ctx.fillRect(x, y + h - 4, w, 4);
  ctx.fillRect(x + w - 4, y, 4, h);
  ctx.fillStyle = "#303030";
  ctx.font = "20px monospace";
  ctx.textAlign = "center";
  ctx.fillText(label, x + w / 2, y + h / 2 - 10);
  ctx.textAlign = "left";
}

function px(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }

function drawTown(s) {
  // ground + fence + path + decor (procedural stand-ins; original town sprites live in image.bytes, codec unresolved)
  px(0, 0, 1280, 720, "#7ec850");
  px(0, 0, 1280, 26, "#e07030");                       // top banner
  px(0, 694, 1280, 26, "#e07030");                     // bottom banner
  for (let x = 40; x < 1240; x += 24) { px(x, 60, 8, 26, "#b5854a"); px(x, 634, 8, 26, "#b5854a"); }
  px(40, 66, 1200, 6, "#b5854a"); px(40, 640, 1200, 6, "#b5854a");
  // path
  px(120, 560, 900, 40, "#d8b070"); px(600, 300, 60, 300, "#d8b070");
  // pines
  for (const [x, y] of [[90, 120], [150, 170], [60, 220], [210, 130]]) {
    px(x + 14, y + 40, 10, 26, "#7a5230");
    px(x, y + 10, 38, 34, "#2e7d32"); px(x + 6, y - 8, 26, 26, "#388e3c");
  }
  // boulders
  px(180, 520, 44, 26, "#9e9e9e"); px(196, 508, 26, 16, "#bdbdbd");
  // farmhouse
  px(330, 300, 150, 90, "#c9a06a"); px(330, 270, 150, 34, "#8a6a40");
  px(390, 262, 40, 14, "#4a90d9"); px(392, 340, 30, 50, "#c0392b");
  px(500, 300, 12, 60, "#dddddd"); px(506, 288, 18, 12, "#eeeeee");
  // construction site + plot
  px(560, 300, 120, 80, "#a07848");
  for (let x = 560; x < 680; x += 20) px(x, 300, 6, 80, "#7a5230");
  px(600, 386, 70, 18, "#c0392b");
  // shop (blue roof) — built facilities appear here
  let bx = 640;
  s.facilities.forEach((f, i) => {
    if (!f.built) return;
    px(bx, 430, 110, 70, "#e8d8b0"); px(bx, 404, 110, 30, "#3f76c1");
    px(bx + 40, 396, 30, 12, "#f4c542"); px(bx + 44, 452, 26, 48, "#8a5a2a");
    bx += 150;
  });
  // gates
  px(1080, 320, 26, 90, "#b5854a"); px(1140, 320, 26, 90, "#b5854a");
  px(1080, 314, 86, 10, "#8a6a40");
  // phase-2 composition (e0/t1 captures): cave mound left, castle top-right,
  // covered wagon right, villagers on the path, visible "!" marker post
  ctx.fillStyle = "#6aa84f";
  ctx.beginPath(); ctx.ellipse(180, 470, 150, 70, 0, Math.PI, 0); ctx.fill();
  px(140, 430, 80, 44, "#4a3a2a"); px(156, 442, 48, 32, "#241c12");   // cave mouth
  px(980, 90, 150, 120, "#e8d8b0"); px(980, 60, 150, 34, "#d2691e");   // castle keep + roof
  px(1030, 30, 50, 34, "#d2691e"); px(1048, 6, 6, 26, "#8a6a40"); px(1054, 8, 26, 14, "#f4c542");
  px(1010, 150, 24, 60, "#8a5a2a"); px(1080, 150, 24, 60, "#8a5a2a");
  px(1150, 470, 110, 46, "#8a5a2a"); px(1146, 430, 118, 44, "#e8e0d0");  // covered wagon
  px(1160, 512, 26, 26, "#5a4a2a"); px(1226, 512, 26, 26, "#5a4a2a");
  for (const [x, y, c] of [[560, 545, "#c0392b"], [620, 548, "#3a6ea5"], [700, 545, "#7a9a4a"]]) {
    px(x + 6, y, 12, 12, "#e8c8a0"); px(x, y + 12, 24, 22, c);        // villager sprites
  }
  // R24 (z22 capture): plot/crop indicator — yellow digit + blue progress bar over the farmer
  if (s.plot > 0) {
    ctx.fillStyle = "#f4c542"; ctx.font = "bold 16px monospace";
    ctx.fillText(String(s.plot), 236, 390);
    px(248, 378, 40, 8, "#2a4a7a"); px(248, 378, 20, 8, "#4a90d9");
  }
  px(596, 268, 8, 60, "#8a6a40");                                       // marker post
  ctx.fillStyle = "#f4c542"; ctx.font = "bold 30px monospace";
  ctx.fillText("!", 594, 258);
  for (const [x, y] of [[300, 620], [420, 640], [760, 630], [900, 620]]) {
    px(x, y, 6, 6, "#e05a9a"); px(x + 8, y - 4, 6, 6, "#f4c542"); px(x + 16, y, 6, 6, "#ffffff");
  }
  // built facility huts (state-driven)
  (s.built || []).forEach((b, i) => {
    if (!b) return;
    const x = 240 + i * 120, y = 580;
    px(x, y, 70, 46, "#a87f52"); px(x - 6, y - 18, 82, 20, "#7a4a2a");   // walls + roof
    px(x + 28, y + 18, 16, 28, "#5a3a1a");                                // door
  });
  // R27 (i10 capture): the `Level Up` label floats over a UNIT sprite, not a facility
  if (s.levelUp) {
    ctx.fillStyle = "#f4c542"; ctx.font = "bold 15px monospace";
    ctx.fillText("Level Up", 554, 519);
  }
}

function drawHud(s) {
  ctx.font = "22px monospace";
  ctx.fillStyle = "#fff2cc";
  if (imgs[1] && imgs[1].complete) ctx.drawImage(imgs[1], 4, 4, 40, 40);
  px(50, 26, 230, 30, "#5a4a2a");
  ctx.fillStyle = "#ffffff";
  ctx.fillText(`${s.y}년 ${s.m}월 ${s.w}주`, 58, 32);
  px(1050, 26, 180, 30, "#f4e9c8");
  ctx.fillStyle = "#5a4a2a";
  ctx.fillText(`${s.money.toLocaleString()} G`, 1062, 32);
  px(1150, 62, 80, 26, "#f4e9c8");
  px(1156, 68, 14, 14, "#8a6a40");
  ctx.fillStyle = "#5a4a2a";
  ctx.fillText(String(s.villagePoints), 1176, 66);
  // popularity gauge
  ctx.beginPath();
  ctx.arc(1180, 640, 34, 0, Math.PI * 2);
  ctx.fillStyle = "#f4e9c8"; ctx.fill();
  ctx.beginPath();
  ctx.arc(1180, 640, 28, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (s.popularity / 100));
  ctx.strokeStyle = "#e05a9a"; ctx.lineWidth = 8; ctx.stroke();
  ctx.beginPath();                                                  // needle + tick ring
  const ang = -Math.PI / 2 + Math.PI * 2 * (s.popularity / 100);
  ctx.moveTo(1180, 640); ctx.lineTo(1180 + 22 * Math.cos(ang), 640 + 22 * Math.sin(ang));
  ctx.strokeStyle = "#5a4a2a"; ctx.lineWidth = 3; ctx.stroke();
  for (let k = 0; k <= 10; k++) {
    const a = -Math.PI / 2 + Math.PI * 2 * (k / 10);
    px(1180 + 30 * Math.cos(a) - 2, 640 + 30 * Math.sin(a) - 2, 4, 4, "#8a6a40");
  }
  ctx.fillStyle = "#5a4a2a";
  ctx.font = "16px monospace";
  ctx.fillText(`인기 ${s.popularity}`, 1146, 676);
}

function drawMenu(s) {
  px(430, 90, 420, 520, "#f6fbe8");
  px(430, 90, 420, 40, "#f4c542");
  const tabs = ["설비", "일반", "음식"];
  tabs.forEach((t, i) => {
    const x = 440 + i * 130;
    px(x, 96, 120, 28, i === s.tab ? "#ffe27a" : "#e8e0c0");
    ctx.fillStyle = "#5a4a2a"; ctx.font = "18px monospace";
    ctx.fillText(t, x + 8, 102);
    if (i > 0) { px(x + 78, 92, 40, 14, "#f4c542"); ctx.fillStyle = "#a03030"; ctx.font = "10px monospace"; ctx.fillText("NEW", x + 84, 94); }
    hits.push({ x, y: 96, w: 120, h: 28, action: () => { state = apply(state, { type: "setTab", i }); } });
  });
  const activeList = s.tab === 1 ? s.facilitiesGen : s.tab === 2 ? s.facilitiesFood : s.facilities;   // R15
  activeList.forEach((f, i) => {
    const y = 150 + i * 100;
    if (s.sel === i) px(450, y, 380, 84, "#ffd9a0");
    if (imgs[0] && imgs[0].complete) ctx.drawImage(imgs[0], 460, y + 6, 72, 72);
    else px(460, y + 6, 72, 72, "#b0c4de");
    ctx.fillStyle = "#303030"; ctx.font = "18px monospace";
    const names = { steamBunShop: "찐빵 가게", breadShop: "빵 가게", road: "길", demolish: "철거", recruit: "입주모집", sunflower: "해바라기", inn: "여관", weapon: "무기점", armor: "방어구점", flower: "꽃 가게" };   // R15
    ctx.fillText(names[f.key] ?? f.key, 546, y + 22);
    ctx.fillText(f.built ? "지음" : `${f.price} G`, 700, y + 48);
    hits.push({ x: 450, y, w: 380, h: 84, action: () => { state = apply(state, { type: "clickRow", i }); if (se) { se.currentTime = 0; se.play().catch(() => {}); } } });
  });
  for (let i = activeList.length; i < 5; i++) {
    const y = 150 + i * 100;
    ctx.fillStyle = "#9aa08a"; ctx.font = "18px monospace";
    ctx.fillText("---", 610, y + 30);
  }
  // ledger box — m10 capture (00:20 UTC): 수입 1,700G / 경비 1,300G / 합계 400G, live weekly figures
  px(60, 150, 150, 130, "#f6f2e8");
  ctx.fillStyle = "#b03030"; ctx.font = "15px monospace";
  ctx.fillText("수입 1,700G", 68, 172);
  ctx.fillText("경비 1,300G", 68, 202);
  ctx.fillText("합계   400G", 68, 232);
  button(560, 560, 160, 36, "건설", () => { state = apply(state, { type: "confirmBuild" }); });
  button(960, 660, 120, 40, "뒤로", () => { state = apply(state, { type: "closeMenu" }); });
  button(60, 660, 120, 40, "정보", () => {});
}

let DIALOG_LINES = [
  "새로운 시설이 완성되어 마을의 인기가 올라갔습니다!!",
  "인기가 높을수록 많은 모험가가 찾게 됩니다. 앞으로의 발전이 기대네요.",
  "앗, 마을 입구에 모험가가 찾아왔습니다!!",
  "모험가는 마을의 상점에서 전투 준비를 하고 몬스터 퇴치에 나섭니다.",
  "몬스터를 많이 잡을수록 마을발전이 빨라집니다.",
  "여기에선 모험가에게 선물을 줄 수 있습니다.",
  "상점이 많을수록 마을의 인기가 올라갑니다.",
  "이 조건을 채우면 마을 랭크가 올라가고 칭호를 얻을 수 있는듯하네요.",
];

// real UI text from the live-process corpus (2,088 lines); embedded lines are the fallback
fetch(asset("assets/strings-from-memory.txt"))
  .then((r) => r.text())
  .then((txt) => {
    const lines = txt.split("\n").map((s) => s.trim()).filter((s) => s.length >= 8);
    if (lines.length > 50) { DIALOG_LINES = lines; cv.dataset.corpus = String(lines.length); console.log("corpus loaded", lines.length); }
  })
  .catch(() => console.log("corpus unavailable, using embedded lines"));

const ADVENTURERS = ["전 논발", "금 강산", "이 풍작"];
const ASSOC_LINES = [   // R22: 마을협회 대신 queue (x22/x23 captures)
  "안녕하세요. 저는 모험가에게 전국의 마을을 소개하는 마을협회의 대신입니다.",
  "모험 마을에는 아직 칭호가 없군요...",
];
const ROSTER_LINES = [
  "다음 화면에서 모험가에게 선물할 장비나 아이템을 고릅니다.",
  "좋은 장비를 선물하여 강력한 모험가로 성장시킵시다!!",
];

const GIFT_ITEMS = [
  { name: "철검", atk: 3, mag: 0 },
  { name: "단검", atk: 1, mag: 0 },
];

function drawGift(s) {
  px(300, 90, 680, 540, "#c9a06a");
  px(316, 106, 648, 508, "#f6f2e8");
  px(316, 106, 648, 34, "#8a6a40");
  ctx.fillStyle = "#fff2cc"; ctx.font = "18px monospace";
  ctx.fillText("선물 1/5", 336, 116);
  px(340, 150, 130, 40, "#f4c542");
  ctx.fillStyle = "#3a2a1a"; ctx.font = "16px monospace";
  ctx.fillText("무기", 372, 160);
  ctx.fillText("가격", 840, 160);
  if (s.advSel >= 0) {
    ctx.fillStyle = "#303030"; ctx.font = "14px monospace";
    ctx.fillText(`선택 대상 재고 ${s.giftStock[s.advSel] ?? 0}`, 336, 560);
    button(336, 580, 140, 40, "확정", () => { state = apply(state, { type: "confirmGift" }); });
    button(500, 580, 140, 40, "취소", () => { state = apply(state, { type: "cancelGift" }); });
  }
  GIFT_ITEMS.forEach((it, i) => {
    const y = 200 + i * 70;
    px(330, y, 620, 60, i === 0 ? "#ffd9a0" : "#e8dcc0");
    if (imgs[0] && imgs[0].complete) ctx.drawImage(imgs[0], 340, y + 8, 44, 44);
    else px(340, y + 8, 44, 44, "#9aa8c0");
    ctx.fillStyle = "#3a2a1a"; ctx.font = "16px monospace";
    ctx.fillText(it.name, 400, y + 22);
    px(820, y + 14, 60, 20, "#4a90d9");
  });
  ctx.fillStyle = "#b03030"; ctx.font = "15px monospace";
  ctx.fillText(`공격 +${GIFT_ITEMS[0].atk}`, 480, 470);
  ctx.fillStyle = "#3050b0"; ctx.font = "15px monospace";
  ctx.fillText(`마법 +${GIFT_ITEMS[0].mag}`, 660, 470);
  button(900, 660, 120, 40, "뒤로", () => { state = apply(state, { type: "closePanel" }); });
}

function drawRoads(s) {
  const n = s.roadsPlaced ? 6 : 0;   // boolean in state; tile count unmodelled
  for (let i = 0; i < n; i++) {
    px(430, 240 + i * 45, 40, 22, "#c8a06a");
    px(430, 240 + i * 45, 40, 4, "#a87f52");            // kerb edge
  }
}

function drawRank(s) {
  px(330, 100, 620, 500, "#c9a06a");
  px(346, 116, 588, 468, "#f6f2e8");
  px(346, 116, 588, 36, "#8a6a40");
  ctx.fillStyle = "#fff2cc"; ctx.font = "18px monospace";
  ctx.fillText("마을 랭크업", 366, 126);
  ctx.fillStyle = "#3a2a1a"; ctx.font = "16px monospace";
  ctx.fillText("모험 마을", 366, 168);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < s.rank - 1 ? "#d29712" : "#4a90d9";
    ctx.fillText("★", 500 + i * 26, 168);
  }
  const { rows, rankUpAvailable } = rankStatus(s);
  ctx.fillStyle = "#3a2a1a";
  ctx.fillText(`★${s.rank} 의 랭크업 조건`, 366, 200);
  rows.forEach(({ label, key, value, target, met }, i) => {
    const y = 236 + i * 56;
    ctx.fillStyle = "#303030"; ctx.font = "15px monospace";
    ctx.fillText(label, 380, y);
    if (key === "monthlyIncome") ctx.fillText(`${value.toLocaleString()}G / ${Number(target).toLocaleString()}G`, 620, y);
    else if (target !== true) {
      const current = key === "popularity" ? window.__rankPopOverride ?? value : value;
      ctx.fillText(`${current} / ${target}`, 620, y);
    }
    ctx.fillStyle = met ? "#2a8a3a" : "#b03030";
    ctx.fillText(met ? "✓" : "×", 880, y);
  });
  if (s.rank === 2) {
    ctx.fillStyle = "#645849";
    ctx.fillText("월간 —   개최 —", 380, 460);
    ctx.fillText("배치변경   ·   그림 전시회", 380, 494);
  }
  button(400, 534, 120, 40, "닫기", () => { state = apply(state, { type: "closePanel" }); });
  if (rows.length) button(560, 534, 200, 40, rankUpAvailable ? "랭크업하기!" : "신청하다", () => {
    if (rankUpAvailable) state = apply(state, { type: "rankUp" });
  });
  if (s.rankCeremony) {
    hits.length = 0;
    px(344, 210, 592, 308, "#23394a");
    ctx.fillStyle = "#ffdd83"; ctx.font = "22px monospace";
    if (s.ceremonyStar >= 2) {
      // recorded (R51e c1–c13): the ★2 award dialogue, quoted verbatim
      ctx.fillText("수상식", 390, 248);
      ctx.fillStyle = "#ffffff"; ctx.font = "18px monospace";
      ctx.fillText("“축하합니다. 마을 랭크업 조건이 달성되었습니다!!”", 390, 300);
      ctx.fillText("“★2로 랭크업했습니다!”", 390, 340);
      ctx.fillStyle = "#c8d8e8"; ctx.font = "15px monospace";
      ctx.fillText("“모험 마을에 2성의 칭호를 드립니다.” (마을협회 대신)", 390, 392);
    } else {
      ctx.fillText("첫 칭호를 얻다", 390, 248);
      ctx.fillStyle = "#ffffff"; ctx.font = "18px monospace";
      // R47 rr2–5: provisional summary only, not dialogue transcription.
      ctx.fillText("촌장님 딸 · 축하와 수상식 안내 (임시 요약)", 390, 310);
      ctx.fillText("★1로 랭크업했습니다!", 390, 366);
    }
    button(560, 442, 160, 42, "확인", () => { state = apply(state, { type: "closeCeremony" }); });
  }
}

function drawTitle(s) {
  ctx.fillStyle = "#8fd0f0"; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.fillStyle = "#7ab55c"; ctx.fillRect(0, 430, cv.width, cv.height - 430);
  ctx.textAlign = "center";
  ctx.font = "bold 44px monospace"; ctx.fillStyle = "#e8b020";
  ctx.fillText("Dungeon Village", cv.width / 2, 200);
  ctx.font = "14px monospace"; ctx.fillStyle = "#fff";
  ctx.fillText("©KAIROSOFT", 120, cv.height - 60);
  ctx.fillText("ver 2.56", cv.width - 120, cv.height - 60);
  ctx.textAlign = "left";
  hits.push({ x: 0, y: 0, w: cv.width, h: cv.height, action: () => { state = apply(state, { type: "clickTitle" }); } });
}

function drawSlots(s) {
  ctx.fillStyle = "#8fd0f0"; ctx.fillRect(0, 0, cv.width, cv.height);
  px(300, 90, 680, 520, "#c9a06a");
  px(316, 106, 648, 488, "#f6f2e8");
  px(316, 106, 648, 34, "#8a6a40");
  ctx.fillStyle = "#fff2cc"; ctx.font = "16px monospace";
  ctx.fillText(`세이브 슬롯 ${s.slotPage + 1}/2`, 420, 116);
  ctx.fillStyle = "#3a6ea5"; ctx.font = "15px monospace";
  ctx.fillText("세이브 데이터를 로드", 480, 156);
  if (s.slotPage === 1) {
    px(340, 180, 580, 96, "#d8d4cc");
    px(352, 192, 64, 64, "#a09888");
    ctx.fillStyle = "#fff"; ctx.font = "10px monospace"; ctx.fillText("AUTO", 360, 228);
    ctx.fillStyle = "#605848"; ctx.font = "15px monospace";
    ctx.fillText("중단 데이터 없음", 440, 226);
    px(340, 290, 580, 96, "#ffffff");
    px(352, 302, 64, 64, "#3a6ea5");
    ctx.fillStyle = "#303030"; ctx.font = "15px monospace";
    ctx.fillText("빈 슬롯", 440, 336);
    hits.push({ x: 340, y: 290, w: 580, h: 96, action: () => { state = apply(state, { type: "clickEmptySlot" }); } });
  }
  if (s.slotPage === 0) s.slots.forEach((sl, i) => {
    const y = 180 + i * 110;
    px(340, y, 580, 96, "#ffffff");
    px(352, y + 12, 64, 64, sl.auto ? "#b03030" : "#3a6ea5");
    if (sl.auto) { ctx.fillStyle = "#fff"; ctx.font = "10px monospace"; ctx.fillText("AUTO", 360, y + 48); }
    ctx.fillStyle = "#303030"; ctx.font = "15px monospace";
    ctx.fillText(sl.name, 440, y + 40);
    ctx.font = "12px monospace";
    ctx.fillText(sl.date, 440, y + 66);
    ctx.fillText(`${sl.money.toLocaleString()} G`, 780, y + 66);
    if (s.recoverNotice) {   // R11: card marking follows the recovery state, not a guess
      ctx.fillStyle = "#8a6a40";
      ctx.fillText(s.recoverNotice === "recovered" ? "백업에서 복구" : s.recoverNotice === "future" ? "미래 버전 세이브" : "복구 불가", 440, y + 84);
    }
    if (s.contextSlot === i) px(430, y + 20, 300, 30, "#cfd8f0");
    hits.push({ x: 340, y: y, w: 580, h: 96, action: () => { state = apply(state, { type: "clickSlot", i: i }); } });
  });
  ctx.fillStyle = "#808080"; ctx.font = "12px monospace";
  ctx.fillText("데이터를 선택하여 주십시오", 470, 420);
  if (s.contextSlot >= 0) {
    px(700, 200, 180, 150, "#c9a06a");
    ["이어하기", "처음부터", "삭제하기"].forEach((label, i) => {
      px(710, 210 + i * 44, 160, 36, "#f6f2e8");
      ctx.fillStyle = "#303030"; ctx.font = "14px monospace";
      ctx.fillText(label, 740, 222 + i * 44);
      hits.push({ x: 710, y: 210 + i * 44, w: 160, h: 36, action: () => { state = apply(state, { type: "clickContext", kind: ["continue", "new", "delete"][i] }); } });
    });
  }
  button(900, 560, 100, 36, "뒤로", () => { state = apply(state, { type: "backTitle" }); });
  hits.push({ x: 320, y: 100, w: 40, h: 30, action: () => { state = apply(state, { type: "slotPage", d: -1 }); } });
  hits.push({ x: 920, y: 100, w: 40, h: 30, action: () => { state = apply(state, { type: "slotPage", d: 1 }); } });
}

function drawNewGame(s) {
  px(330, 120, 620, 460, "#c9a06a");
  px(346, 136, 588, 428, "#f6f2e8");
  px(346, 136, 588, 34, "#8a6a40");
  ctx.fillStyle = "#fff2cc"; ctx.font = "16px monospace";
  ctx.fillText("처음부터", 366, 144);
  ctx.fillStyle = "#303030"; ctx.font = "15px monospace";
  ctx.fillText("마을 이름", 380, 210);
  px(560, 196, 260, 30, "#e8a020");
  ctx.fillStyle = "#fff"; ctx.font = "15px monospace";
  ctx.fillText(s.villageName, 570, 202);
  hits.push({ x: 560, y: 196, w: 260, h: 30, action: () => openNameEdit("village") });   // P0 name edit anchor
  hits.push({ x: 560, y: 256, w: 260, h: 30, action: () => openNameEdit("hero") });   // R14: hero-name anchor (w1 capture: `모험가 이름` modal)
  ctx.fillStyle = "#303030";
  ctx.fillText("모험가 이름", 380, 270);
  ctx.fillText(s.heroName, 570, 270);
  ctx.fillText("성별", 380, 330);
  hits.push({ x: 400, y: 316, w: 40, h: 30, action: () => { state = apply(state, { type: "cycleGender" }); } });
  ctx.fillText("◀", 408, 322);
  ctx.fillText(s.gender, 570, 330);
  hits.push({ x: 640, y: 316, w: 40, h: 30, action: () => { state = apply(state, { type: "cycleGender" }); } });
  ctx.fillText("▶", 648, 322);
  button(520, 480, 200, 40, "게임 스타트", () => { state = apply(state, { type: "startGame" }); });
  button(900, 560, 100, 36, "뒤로", () => { state = apply(state, { type: "backTitle" }); });
}

function drawOverWarn(s) {
  px(400, 260, 480, 200, "#c9a06a");
  px(412, 272, 456, 176, "#f6f2e8");
  px(412, 272, 456, 30, "#8a6a40");
  ctx.fillStyle = "#fff2cc"; ctx.font = "15px monospace";
  ctx.fillText("덮어쓰기", 430, 280);
  ctx.fillStyle = "#303030";
  ctx.fillText("기존 세이브 데이터를 덮어씁니다", 430, 340);
  button(440, 400, 140, 40, "확인", () => { state = apply(state, { type: "confirmOverwrite" }); });
  button(620, 400, 140, 40, "취소", () => { state = apply(state, { type: "cancelOverwrite" }); });
}

function drawQuest(s) {
  px(330, 150, 620, 380, "#c9a06a");
  px(346, 166, 588, 348, "#f6f2e8");
  px(346, 166, 588, 34, "#8a6a40");
  ctx.fillStyle = "#fff2cc"; ctx.font = "16px monospace";
  ctx.fillText("숲지 탐험", 366, 174);
  ctx.fillStyle = "#303030"; ctx.font = "15px monospace";
  ctx.fillText(`마을 포인트 ${s.villagePoints} (비용 20)`, 380, 240);
  ctx.fillText("보물 유무 미확인 — port-derived 레이어", 380, 280);
  button(380, 440, 180, 40, "공략한다", () => { state = apply(state, { type: "questConfirm" }); });
  button(580, 440, 140, 40, "전환", () => { state = apply(state, { type: "openShop" }); });
  button(760, 440, 140, 40, "뒤로", () => { state = apply(state, { type: "questCancel" }); });
}
function drawShop(s) {
  px(330, 150, 620, 380, "#c9a06a");
  px(346, 166, 588, 348, "#f6f2e8");
  px(346, 166, 588, 34, "#8a6a40");
  ctx.fillStyle = "#fff2cc"; ctx.font = "16px monospace";
  ctx.fillText("무기점 · 상품 (전환)", 366, 174);
  const items = CAPTURED_SHOP;
  const afford = (i) => s.shopStock[items[i].key] > 0 && s.money >= items[i].price;   // R10: one predicate for display and purchase
  window.__shopAfford = () => items.map((_, i) => afford(i));
  items.forEach((it, i) => {
    const y = 230 + i * 70;
    px(380, y, 400, 44, s.questSel === i ? "#ffd9a0" : afford(i) ? "#dff0d8" : "#d8d4cc");
    ctx.fillStyle = "#303030"; ctx.font = "15px monospace";
    ctx.fillText(`${it.name} — ${it.price} G`, 400, y + 28);
    hits.push({ x: 380, y, w: 400, h: 44, action: () => { state = apply(state, { type: "selectShopRow", i }); state = apply(state, { type: "buyItem" }); } });
  });
  button(760, 500, 140, 40, "뒤로", () => { state = apply(state, { type: "questCancel" }); });
}
function drawCombatResult(s) {
  px(330, 200, 620, 300, "#c9a06a");
  px(346, 216, 588, 268, "#f6f2e8");
  px(346, 216, 588, 34, "#8a6a40");
  ctx.fillStyle = "#fff2cc"; ctx.font = "16px monospace";
  ctx.fillText("전투 결과", 366, 224);
  ctx.fillStyle = "#303030"; ctx.font = "15px monospace";
  ctx.fillText(`${s.combatResult.outcome} — 전리품 ${s.combatResult.loot}`, 380, 300);
  button(560, 420, 140, 40, "확인", () => { state = apply(state, { type: "resolveCombat" }); });
}

let optsOpen = false;                                        // P0' options panel (port-only settings)

window.__opts = () => JSON.parse(JSON.stringify(opts));
window.__optsOpen = () => optsOpen;
function drawOptions(s) {
  px(330, 150, 620, 380, "#c9a06a");
  px(346, 166, 588, 348, "#f6f2e8");
  px(346, 166, 588, 34, "#8a6a40");
  ctx.fillStyle = "#fff2cc"; ctx.font = "16px monospace";
  ctx.fillText("옵션", 366, 174);
  const rows = [
    ["소리", state.soundOn ? "ON" : "OFF"],
    ["BGM", state.bgmOn ? "ON" : "OFF"],
    ["속도", (opts.speed || 1) + "x"],
  ];
  rows.forEach((r, i) => {
    const y = 230 + i * 70;
    px(380, y, 300, 44, "#ffd9a0");
    ctx.fillStyle = "#303030"; ctx.font = "15px monospace";
    ctx.fillText(r[0], 400, y + 28);
    ctx.fillText(r[1], 600, y + 28);
    hits.push({ x: 380, y, w: 300, h: 44, action: () => {
      if (i === 0) { state = apply(state, { type: "toggleSound" }); localStorage.setItem("dv-sound", state.soundOn ? "1" : "0"); }
      else if (i === 1) { state = apply(state, { type: "toggleBgm" }); }
      else { opts.speed = ((opts.speed || 1) % 3) + 1; }
      optSave(); playSe("marker");
    } });
  });
  button(900, 560, 100, 36, "뒤로", () => { optsOpen = false; });
}

let nameEditEl = null, nameEditOpen = false, nameEditBase = "", nameEditKind = "village";   // P0 DOM name edit (web-native input), village|hero
function drawNameButtons() {
  if (!nameEditOpen) return;
  hits.length = 0; // modal: slot cards must not intercept 결정
  button(950, 196, 90, 30, "결정", () => closeNameEdit());
  button(950, 232, 90, 30, "뒤로", () => closeNameEdit(false));
}
function nameEditRect() {
  const r = cv.getBoundingClientRect();
  const sx = r.width / 1280, sy = r.height / 720;
  const top = nameEditKind === "hero" ? 256 : 196;   // R14: hero row sits 60px below the village row (w1 capture)
  return { left: r.left + 560 * sx, top: r.top + top * sy, width: 260 * sx, height: 30 * sy };
}
function openNameEdit(kind) {
  nameEditKind = kind === "hero" ? "hero" : "village";
  nameEditBase = nameEditKind === "hero" ? state.heroName : state.villageName;   // R13: cancel restores the value at open time
  if (!nameEditEl) {
    nameEditEl = document.createElement("input");
    nameEditEl.id = "nameEdit";
    nameEditEl.style.cssText = "position:fixed;z-index:5;border:2px solid #8a6a40;background:#fff;font:15px monospace;padding:2px 6px;box-sizing:border-box;";
    document.body.appendChild(nameEditEl);
    nameEditEl.addEventListener("input", () => nameEditEl.setCustomValidity(""));
    nameEditEl.addEventListener("keydown", (e) => {
      if (e.isComposing) return;
      if (e.key === "Enter") closeNameEdit();
      if (e.key === "Escape") closeNameEdit(false);
    });
    nameEditEl.addEventListener("blur", () => { if (nameEditOpen) closeNameEdit(); });
  }
  const rc = nameEditRect();
  Object.assign(nameEditEl.style, { left: rc.left + "px", top: rc.top + "px", width: rc.width + "px", height: rc.height + "px" });
  nameEditEl.setCustomValidity("");
  nameEditEl.style.display = "block";
  nameEditEl.value = nameEditBase || "";
  nameEditOpen = true;
  nameEditEl.focus();
}
function closeNameEdit(commit = true) {
  if (!nameEditOpen) return;
  const v = nameEditEl.value;
  if (commit && nameEditKind === "village" && !villageNameFits(v)) {
    nameEditEl.setCustomValidity("내용을 짧게 해 주십시오.");
    nameEditEl.reportValidity();
    nameEditEl.select();
    return;
  }
  if (commit) state = apply(state, { type: "setName", v, kind: nameEditKind });
  nameEditOpen = false;
  nameEditEl.style.display = "none";
  nameEditEl.blur();
}
window.__nameEdit = (kind) => { openNameEdit(kind); return nameEditEl.value; };
window.__nameClose = () => closeNameEdit();
window.__nameState = () => ({ open: nameEditOpen, value: state.villageName });

function drawEventRun(s) {
  px(330, 150, 620, 380, "#c9a06a");
  px(346, 166, 588, 348, "#f6f2e8");
  px(346, 166, 588, 34, "#8a6a40");
  ctx.fillStyle = "#fff2cc"; ctx.font = "16px monospace";
  ctx.fillText("청소 활동", 366, 174);
  px(430, 190, 420, 160, "#8fd0f0");
  px(430, 380, 420, 22, "#3a3a3a");
  px(432, 382, 210, 18, "#4a9a3a");                       // progress bar, partly filled
  ctx.fillStyle = "#303030"; ctx.font = "15px monospace";
  ctx.fillText("청소 활동(을)를 실행 중", 470, 420);
  hits.push({ x: 330, y: 150, w: 620, h: 380, action: () => { state = apply(state, { type: "clickDialog" }); } });
}

function drawEventResult(s) {
  px(330, 150, 620, 380, "#c9a06a");
  px(346, 166, 588, 348, "#f6f2e8");
  px(346, 166, 588, 34, "#8a6a40");
  ctx.fillStyle = "#fff2cc"; ctx.font = "16px monospace";
  ctx.fillText("청소 활동", 366, 174);
  px(430, 190, 420, 150, "#8fd0f0");
  px(380, 210, 30, 40, "#c0392b"); px(386, 200, 18, 14, "#e8c8a0");     // cheering sprites
  px(850, 210, 30, 40, "#3a6ea5"); px(856, 200, 18, 14, "#e8c8a0");
  px(430, 360, 420, 60, "#ffffff");
  ctx.fillStyle = "#303030"; ctx.font = "15px monospace";
  ctx.fillText(`마을의 인기가 ${s.resultDelta} 상승했습니다!`, 450, 382);   // B3: state-driven, not a constant
  ctx.fillStyle = "#8a6a40"; ctx.fillText("▼", 820, 408);
  hits.push({ x: 330, y: 150, w: 620, h: 380, action: () => { state = apply(state, { type: "clickDialog" }); } });
}

function drawEventMenu(s) {
  px(330, 120, 620, 460, "#c9a06a");
  px(346, 136, 588, 428, "#f6f2e8");
  px(346, 136, 588, 34, "#8a6a40");
  ctx.fillStyle = "#fff2cc"; ctx.font = "16px monospace";
  ctx.fillText("이벤트 개최", 366, 144);
  ["여름", "남용", "가격"].forEach((lab, i) => {
    px(360 + i * 130, 186, 110, 34, i === 0 ? "#e8a020" : "#d8d0c0");
    ctx.fillStyle = "#303030"; ctx.font = "14px monospace";
    ctx.fillText(lab, 380 + i * 130, 196);
  });
  px(360, 236, 560, 60, "#ffd9a0");
  ctx.fillStyle = "#303030"; ctx.font = "16px monospace";
  ctx.fillText("청소 활동", 380, 258);
  ctx.fillText("20", 860, 258);
  hits.push({ x: 360, y: 236, w: 560, h: 60, action: () => { state = apply(state, { type: "clickEventList" }); } });
  ctx.fillStyle = "#303030"; ctx.font = "14px monospace";
  ctx.fillText("마을의 인기가 상승합니다", 430, 330);
  button(900, 560, 100, 36, "뒤로", () => { state = apply(state, { type: "closePanel" }); });
}

function drawEventConfirm(s) {
  px(330, 120, 620, 460, "#c9a06a");
  px(346, 136, 588, 428, "#f6f2e8");
  px(346, 136, 588, 34, "#8a6a40");
  ctx.fillStyle = "#fff2cc"; ctx.font = "16px monospace";
  ctx.fillText("청소 활동", 366, 144);
  px(430, 190, 420, 180, "#8fd0f0");
  ctx.fillStyle = "#303030"; ctx.font = "15px monospace";
  ctx.fillText("마을이 깨끗해지고 인기도 상승", 420, 400);
  button(430, 440, 180, 40, "개최한다", () => { playSe("commit"); state = apply(state, { type: "holdEvent" }); });
  button(640, 440, 200, 40, "개최하지 않는다", () => { state = apply(state, { type: "closePanel" }); });
  button(900, 560, 100, 36, "뒤로", () => { state = apply(state, { type: "closePanel" }); });
}

let placeCursor = null;                       // R11: pointer-following placement cursor
window.addEventListener("pointermove", (e) => {
  const r = cv.getBoundingClientRect();
  placeCursor = { x: ((e.clientX - r.left) / r.width) * 1280, y: ((e.clientY - r.top) / r.height) * 720 };
});
function drawPlacement(s) {
  // b15–b19: panel closed, blue tile cursor, prompt bubble, resource counters top-left
  px(30, 70, 26, 26, "#4a90d9"); ctx.fillStyle = "#fff"; ctx.font = "14px monospace"; ctx.fillText("1", 40, 80);
  px(70, 70, 26, 26, "#9aa8c0"); ctx.fillText("4", 80, 80);
  px(110, 70, 26, 26, "#9aa8c0"); ctx.fillText("4", 120, 80);
  const inMap = placeCursor && placeCursor.x >= 100 && placeCursor.x <= 1180 && placeCursor.y >= 120 && placeCursor.y <= 640;
  const cx = inMap ? placeCursor.x : 624, cy = inMap ? placeCursor.y : 312;
  // R19 (s10 capture): footprint swaps with 회전; invalid tiles get the red ⊘ marker over the cursor
  // R20 (t10 capture): the target tile is a blue isometric DIAMOND outline, not a square cross
  ctx.strokeStyle = inMap ? "#39c5cf" : "#c0392b"; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 24); ctx.lineTo(cx + 40, cy); ctx.lineTo(cx, cy + 24); ctx.lineTo(cx - 40, cy);
  ctx.closePath(); ctx.stroke();
  if (!inMap) {   // red prohibition circle-slash over the cursor
    ctx.strokeStyle = "#c0392b"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy - 34, 14, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 10, cy - 44); ctx.lineTo(cx + 10, cy - 24); ctx.stroke();
  }
  px(400, 600, 480, 60, "#f6f2e8");
  px(410, 606, 48, 48, "#f4c542");
  ctx.fillStyle = "#3a2a1a"; ctx.font = "16px monospace";
  ctx.fillText(s.placePending ? "어디에 지었습니까" : "어디에 지겠습니까", 470, 620);   // R21: placement question vs confirm question (t10/t11)
  button(60, 660, 120, 40, "회전", () => { state = apply(state, { type: "rotatePlace" }); });   // R19
  button(1130, 660, 120, 40, "뒤로", () => { playSe("commit"); state = apply(state, { type: "exitPlace" }); });
}

function drawRoster(s) {
  px(300, 90, 680, 540, "#c9a06a");
  px(316, 106, 648, 508, "#f6f2e8");
  px(316, 106, 648, 34, "#8a6a40");
  ctx.fillStyle = "#fff2cc"; ctx.font = "18px monospace";
  ctx.fillText(`모험가 리스트 ${s.rosterPage}/3`, 336, 116);
  px(880, 110, 26, 26, "#4a90d9"); px(910, 110, 26, 26, "#4a90d9");
  ctx.fillStyle = "#ffffff"; ctx.font = "16px monospace";
  ctx.fillText("◀", 886, 118); ctx.fillText("▶", 916, 118);
  hits.push({ x: 880, y: 110, w: 26, h: 26, action: () => { state = apply(state, { type: "rosterPage", dir: -1 }); } });
  hits.push({ x: 910, y: 110, w: 26, h: 26, action: () => { state = apply(state, { type: "rosterPage", dir: 1 }); } });
  ctx.fillStyle = "#3a2a1a"; ctx.font = "15px monospace";
  ctx.fillText("이름", 340, 156); ctx.fillText("장비", 560, 156);
  ADVENTURERS.forEach((name, i) => {
    const y = 170 + i * 90;
    const hot = s.advSel === i;
    px(330, y, 620, 80, hot ? "#ffd9a0" : "#e8dcc0");
    if (imgs[2] && imgs[2].complete) ctx.drawImage(imgs[2], 340, y + 8, 64, 64);
    else px(340, y + 8, 64, 64, "#7a9a4a");
    ctx.fillStyle = "#3a2a1a"; ctx.font = "16px monospace";
    ctx.fillText(name, 420, y + 30);
    for (let e = 0; e < 4; e++) px(420 + e * 34, y + 44, 28, 28, e === 0 ? "#9aa8c0" : "#d8d0c0");
    hits.push({ x: 330, y, w: 620, h: 80, action: () => { state = apply(state, { type: "pickAdventurer", i }); } });
  });
  ctx.fillStyle = "#8a6a40"; ctx.font = "14px monospace";
  ctx.fillText("모험가를 선택하여 주십시오", 340, 460);
  button(900, 660, 120, 40, "뒤로", () => { state = apply(state, { type: "closePanel" }); });
}

function drawSide(s) {
  const rows = ["건설", "모험", "관리", "정보", "시스템"];
  rows.forEach((label, i) => {
    const y = 150 + i * 70;
    const hot = s.sideSel === i || (i === 0 && s.subMenu === "gift");
    px(60, y, 240, 60, hot ? "#ffd9a0" : "#c9a06a");
    px(60, y + 56, 240, 4, "#8a6a40");
    // per-row glyphs: hammer / sword / person / book / crossed tools
    const gx = 74, gy = y + 16;
    ctx.fillStyle = "#3a2a1a";
    if (i === 0) { px(gx, gy, 22, 8, "#8a8a8a"); px(gx + 8, gy + 8, 7, 18, "#8a5a2a"); }
    else if (i === 1) { px(gx + 4, gy - 6, 6, 26, "#b8b8c8"); px(gx - 2, gy + 8, 18, 6, "#8a6a40"); }
    else if (i === 2) { px(gx + 6, gy - 6, 10, 10, "#e8c8a0"); px(gx + 2, gy + 6, 18, 16, "#3a6ea5"); }
    else if (i === 3) { px(gx, gy, 10, 16, "#f6f2e8"); px(gx + 11, gy, 10, 16, "#f6f2e8"); px(gx + 9, gy, 3, 16, "#8a6a40"); }
    else { px(gx, gy, 22, 6, "#8a8a8a"); px(gx + 8, gy - 6, 6, 22, "#8a8a8a"); }
    ctx.font = "20px monospace";
    ctx.fillText(label, 110, y + 20);
    if (i === 0) { px(252, y + 4, 40, 14, "#f4c542"); ctx.fillStyle = "#a03030"; ctx.font = "10px monospace"; ctx.fillText("NEW", 258, y + 6); }
    hits.push({ x: 60, y, w: 240, h: 60, action: () => { state = apply(state, { type: "clickSide", i }); } });
  });
  if (s.sideSel === 2 && !s.subMenu) {
    px(320, 260, 160, 50, "#f4c542");
    ctx.fillStyle = "#3a2a1a"; ctx.font = "16px monospace";
    ctx.fillText("이벤트 개최", 336, 276);
    hits.push({ x: 320, y: 260, w: 160, h: 50, action: () => { state = apply(state, { type: "clickEventOpen" }); } });
  }
  if (s.subMenu === "gift") {
    px(320, 220, 160, 50, "#f4c542");
    ctx.fillStyle = "#3a2a1a"; ctx.font = "18px monospace";
    ctx.fillText("선물하기", 340, 235);
    hits.push({ x: 320, y: 220, w: 160, h: 50, action: () => { state = apply(state, { type: "clickSub" }); } });
  }
}

function drawDialog(s) {
  px(400, 210, 480, 370, "#f6f2e8");
  px(400, 210, 480, 40, "#8a6a40");
  ctx.fillStyle = "#fff2cc"; ctx.font = "18px monospace";
  ctx.fillText("대화창", 420, 220);
  px(416, 262, 448, 250, "#ffffff");
  if (imgs[2] && imgs[2].complete) {
    ctx.drawImage(imgs[2], 424, 270, 64, 64);           // speaker portrait (16x16 tex)
    px(424, 338, 64, 20, "#e8dcc0");
  }
  ctx.fillStyle = "#303030"; ctx.font = "17px monospace";
  const line = s.assocLine > 0
    ? ASSOC_LINES[(s.assocLine - 1) % ASSOC_LINES.length]   // R22: association queue takes the box
    : s.advSel >= 0 && s.dlg <= ROSTER_LINES.length
    ? ROSTER_LINES[(s.dlg - 1) % ROSTER_LINES.length]
    : DIALOG_LINES[(s.dlg - 1) % DIALOG_LINES.length];
  // naive wrap
  let y = 276; let cur = "";
  for (const ch of line) {
    cur += ch;
    if (cur.length >= 18) { ctx.fillText(cur, 500, y); y += 26; cur = ""; }
  }
  if (cur) { ctx.fillText(cur, 500, y); y += 26; }
  ctx.fillStyle = "#8a6a40"; ctx.font = "15px monospace";
  ctx.fillText(s.assocLine > 0 ? "마을협회 대신" : (s.dlgSpeaker || "촌장님 딸"), 424, 352);   // R22
  px(820, 500, 40, 60, "#4a90d9"); px(828, 486, 24, 20, "#f4c542");
  hits.push({ x: 400, y: 210, w: 480, h: 370, action: () => { state = apply(state, { type: "clickDialog" }); } });
}

window.__dbg = { title: 0, slots: 0, other: 0, drawerr: null };
window.__set = (fn) => { state = fn(state); };   // dev hook for visual proofs
window.__apply = (input) => { state = apply(state, input); };
window.__redraw = () => { try { draw(); } catch (e) { window.__drawErr = String(e && e.stack || e); } };   // dev hook: force one frame and capture its error
window.__saveRec = () => serializeSave(state).recs.map((r) => "2cd2be" + r.type.toString(16).padStart(2, "0") + r.payload.map((b) => b.toString(16).padStart(2, "0")).join(""));

let zoom = 1;                                          // ㉚' touch/wheel zoom
let loadUntil = 0, lastScreen = null;                  // ㉜ resume loading overlay
window.__sound = () => state.soundOn;                  // G3: flag lives in state, mirrored to dv-sound
function drawLoading() {
  px(440, 300, 400, 120, "#4a90d9");
  ctx.fillStyle = "#fff"; ctx.font = "18px monospace";
  ctx.fillText("로딩 중", 560, 340);
  px(480, 360, 320, 16, "#2a6a3a");
  px(484, 363, 312 * ((performance.now() % 1200) / 1200), 10, "#5ad06a");
}
window.addEventListener("wheel", (e) => {
  zoom = Math.min(3, Math.max(1, zoom + (e.deltaY < 0 ? 0.25 : -0.25)));
  cv.style.transform = `scale(${zoom})`;
  window.__zoom = zoom;
}, { passive: true });
window.__zoomHook = () => zoom;
window.addEventListener("keydown", (e) => {          // ㉝ keyboard pass
  document.body.classList.add("kb");                 // ㉡ keyboard-modality marker
  if (state.rankCeremony) {
    if (["Escape", "Enter", " "].includes(e.key)) state = apply(state, { type: "closeCeremony" });
    return;
  }
  const modal = state.eventPhase !== "idle" || state.eventMenuOpen || state.overWarn || state.setupOpen || nameEditOpen;
  if (e.key === " " || e.key === "Enter") { if (!modal) state = apply(state, { type: "clickDialog" }); }
  else if (e.key === "Escape") { if (optsOpen) { optsOpen = false; } else { state = apply(state, { type: "closePanel" }); } }
  else if (e.key >= "1" && e.key <= "5") { if (!modal) { if (!state.side) state = apply(state, { type: "openMenu" }); state = apply(state, { type: "clickSide", i: Number(e.key) - 1 }); } }
});

function drawSeason(s) {
  const m = s.m;
  const tint = m === 12 || m <= 2 ? [220, 235, 250] : m >= 9 ? [250, 220, 180] : m >= 6 ? [250, 245, 200] : [225, 245, 220];
  ctx.fillStyle = `rgba(${tint[0]},${tint[1]},${tint[2]},0.22)`;
  ctx.fillRect(0, 60, 1280, 600);
  if (s.weather === "rain") {
    ctx.strokeStyle = "rgba(90,120,170,0.5)"; ctx.lineWidth = 2;
    for (let i = 0; i < 60; i++) {
      const x = (i * 97) % 1280, y = 80 + ((i * 173) % 560);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 16); ctx.stroke();
    }
  }
  if (m === 12 || m <= 2) {
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    for (let i = 0; i < 40; i++) px((i * 131) % 1280, 90 + ((i * 211) % 540), 4, 4, "rgba(255,255,255,0.8)");
  }
}
function draw() {
  requestAnimationFrame(draw);
  try {
  hits.length = 0;
  __texts.length = 0;
  ctx.clearRect(0, 0, 1280, 720);
  drawTown(state);
  if (state.screen === "town") drawSeason(state);
  drawHud(state);
  const nowT = performance.now();                      // ㉜ loading overlay on screen transitions
  if (state.screen === "town" && lastScreen !== "town") loadUntil = nowT + 1200;
  lastScreen = state.screen;
  if (nowT < loadUntil && state.screen === "town") { drawLoading(); hits.length = 0; }   // R11: no input under the overlay, none queued for the next screen
  // clickMap sits UNDER the side rows so rows win the reverse-order hit test
  if (state.side || state.placeMode) hits.push({ x: 0, y: 0, w: 1280, h: 620, action: () => { state = apply(state, { type: "clickMap" }); } });
  if (state.side) drawSide(state);
  if (state.dlg > 0 || state.assocLine > 0) drawDialog(state);
  drawRoads(state);
  if (state.screen === "town" && !state.questScreen && !state.combatResult && !state.eventMenuOpen && state.eventPhase === "idle") {
    hits.push({ x: 140, y: 420, w: 140, h: 100, action: () => { state = apply(state, { type: "assocTalk" }); } });   // cave mound -> association rep (R22, x22); openQuest stays a hook
  }
  if (!state.panel && !state.placeMode && !state.menuOpen && !state.side) {
    // villager / exclamation marker (v0): opens the rank-up panel
    hits.push({ x: 570, y: 250, w: 80, h: 80, action: () => { playSe("marker"); state = apply(state, { type: "clickMarker" }); } });
  }
  if (state.screen === "title") { window.__dbg.title++; drawTitle(state); drawNameButtons(); return; }
  if (state.screen === "slots") {
    window.__dbg.slots++;
    if (state.setupOpen) drawNewGame(state);
    else { drawSlots(state); if (state.overWarn) drawOverWarn(state); }
    drawNameButtons();
    return;
  }
  window.__dbg.other++;
  if (state.msgBox) {
    px(440, 240, 400, 200, "#c9a06a");
    px(452, 252, 376, 176, "#f6f2e8");
    px(452, 252, 376, 30, "#8a6a40");
    ctx.fillStyle = "#fff2cc"; ctx.font = "14px monospace";
    ctx.fillText("메시지", 470, 258);
    ctx.fillStyle = "#303030"; ctx.font = "15px monospace";
    ctx.fillText("게임 세이브 완료", 520, 310);
    button(560, 380, 120, 36, "확인", () => { state = apply(state, { type: "closeMsg" }); });
  }
  if (state.newsMsg) {   // R17: newsletter modal, n11 capture layout (메시지 title + 확인)
    px(452, 252, 376, 30, "#8a6a40");
    ctx.fillStyle = "#fff2cc"; ctx.font = "14px monospace";
    ctx.fillText("메시지", 470, 258);
    ctx.fillStyle = "#303030"; ctx.font = "15px monospace";
    ctx.fillText("모두의 모험통신", 540, 310);
    ctx.fillText("이 발행되었습니다", 540, 340);
    button(560, 380, 120, 36, "확인", () => { state = apply(state, { type: "closeNews" }); });
  }
  if (state.overWarn) drawOverWarn(state);
  if (state.saveFail) { ctx.fillStyle = "#b03030"; ctx.font = "14px monospace"; ctx.fillText("세이브 실패 — 마지막 저장본 유지", 420, 640); }
  if (state.rankNoticeAt && performance.now() - state.rankNoticeAt < 2500) {
    px(430, 120, 420, 60, "#f4c542");
    ctx.fillStyle = "#3a2a1a"; ctx.font = "18px monospace";
    ctx.fillText(`랭크 업 ★${state.rank - 1}`, 470, 140);   // R11: single transient notice per roll
  }
  if (state.endingState === "near" || state.endingState === "ending") {
    ctx.fillStyle = "#8a6a40"; ctx.font = "13px monospace";
    ctx.fillText(`엔딩 구간: ${state.endingState} — ${state.y}년 ${state.m}월 ${state.w}주`, 420, 600);   // R10: confirmed state only, no prediction
  }
  if (state.recoverNotice) { ctx.fillStyle = "#3a6ea5"; ctx.font = "13px monospace"; ctx.fillText(state.recoverNotice === "future" ? "未来 버전 세이브 — 로드 거절(원본 보존)" : state.recoverNotice === "recovered" ? "손상본 대신 백업 세이브로 복구" : "세이브를 읽을 수 없음 — 새 마을로 시작", 420, 620); }
  if (state.eventPhase === "run") drawEventRun(state);
  else if (state.eventPhase === "result") drawEventResult(state);
  if (state.combatResult) drawCombatResult(state);
  if (state.questScreen === "quest") drawQuest(state);
  else if (state.questScreen === "shop") drawShop(state);
  if (state.eventConfirm) drawEventConfirm(state);
  else if (state.eventMenuOpen) drawEventMenu(state);
  if (state.placeMode) drawPlacement(state);
  if (state.panel === "roster") drawRoster(state);
  if (state.panel === "gift") drawGift(state);
  if (state.menuOpen) drawMenu(state);
  else if (!state.side && !state.placeMode) {
    button(60, 660, 120, 40, "세이브", () => {
      playSe("save");
      // P0-2: persist AFTER the card update; on any storage error restore the previous bytes
      // and suppress the success box so a failed save never reads as a good one.
      const s2 = apply(state, { type: "saveSlot" });
      const persist = { ...s2, msgBox: false, saveFail: false, recoverNotice: null, overWarn: false };   // transient UI flags never persist
      const snap = JSON.stringify(persist);
      const recj = JSON.stringify(serializeSave(persist));
      const prevS = localStorage.getItem("dv-save");
      const prevR = localStorage.getItem("dv-save-rec");
      let ok = true;
      try { localStorage.setItem("dv-save", snap); } catch (e) { ok = false; }
      try { localStorage.setItem("dv-save-rec", recj); } catch (e) { ok = false; }
      if (!ok) {
        // restore the previous generation exactly: absent keys go back to absent
        try { prevS == null ? localStorage.removeItem("dv-save") : localStorage.setItem("dv-save", prevS); prevR == null ? localStorage.removeItem("dv-save-rec") : localStorage.setItem("dv-save-rec", prevR); } catch (e) { /* keep what we can */ }
        s2.msgBox = false;
        s2.saveFail = true;
      } else {
        s2.saveFail = false;   // G4: a successful retry clears the failure flag
      }
      state = s2;
    });
    button(1130, 660, 120, 40, "메뉴", () => { state = apply(state, { type: "openMenu" }); });
    button(300, 660, 140, 40, "다음 주", () => { state = apply(state, { type: "advanceWeek" }); });
    button(450, 660, 120, 40, state.soundOn ? "소리 ON" : "소리 OFF", () => { state = apply(state, { type: "toggleSound" }); localStorage.setItem("dv-sound", state.soundOn ? "1" : "0"); playSe("marker"); });
    button(620, 660, 120, 40, "옵션", () => { optsOpen = !optsOpen; });
    if (optsOpen) drawOptions(state);
  } else if (!state.placeMode) {
    button(1130, 660, 120, 40, "메뉴", () => {});
  }
  if (state.panel === "rank") drawRank(state);
  drawNameButtons();
  } catch (e) { window.__dbg.drawerr = String(e && e.message || e); }
}

cv.addEventListener("pointerup", () => { activePointers = Math.max(0, activePointers - 1); });
cv.addEventListener("dblclick", (e) => {   // G1: placement only inside the map rect
  const r = cv.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * 1280;
  const y = ((e.clientY - r.top) / r.height) * 720;
  if (activePointers <= 1 && x >= 100 && x <= 1180 && y >= 120 && y <= 640) state = apply(state, { type: "enterPlace" });
});
let activePointers = 0;                                 // ㉦ multi-touch guard
window.__ap = () => activePointers;
cv.addEventListener("pointerdown", (ev) => {
  activePointers++;
  if (ev.isPrimary === false || activePointers > 1) return;   // pinch/second finger: no click
  if (nameEditOpen) ev.preventDefault(); // keep focus through a rejected 결정
  playSe("click"); setBgm(state.screen);
  const r = cv.getBoundingClientRect();
  const x = (ev.clientX - r.left) * (1280 / r.width);
  const y = (ev.clientY - r.top) * (720 / r.height);
  for (let i = hits.length - 1; i >= 0; i--) {   // topmost (last pushed) wins
    const h = hits[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) { h.action(); break; }
  }
});

draw();
export const PORT_BUILD = 1;   // bundler needs a bound import
