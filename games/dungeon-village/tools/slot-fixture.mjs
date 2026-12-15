// P0-1/P0-2/P1-1 slot persistence + per-slot restore + overwrite branch fixtures (port-side)
import { initialState, apply } from "../ports/web/logic.mjs";

const out = [];
// manual save lands on its own card; AUTO keeps the older auto-save
let s = initialState();
s.y = 2; s.m = 7; s.w = 3; s.money = 7777; s.villageName = "테스트마을";
const autoBefore = JSON.stringify(s.slots[0]);
s = apply(s, { type: "saveSlot" });
out.push(["manual-card", JSON.stringify(s.slots[1]) === JSON.stringify({ auto: false, name: "테스트마을", date: "2년 7월 3주", money: 7777 }) ? "OK" : `FAIL ${JSON.stringify(s.slots[1])}`]);
out.push(["auto-untouched", JSON.stringify(s.slots[0]) === autoBefore ? "OK" : `FAIL ${JSON.stringify(s.slots[0])}`]);
// per-slot continue restores that card's HUD
let t = initialState();
t.screen = "slots"; t.contextSlot = 1;
const slotsBefore = JSON.stringify(t.slots);
t = apply(t, { type: "clickContext", kind: "continue" });
out.push(["continue-boot-town", t.screen === "town" && t.money === 4000 && JSON.stringify(t.slots) === slotsBefore ? "OK" : `FAIL ${t.screen} ${t.money}`]);
// delete removes only the chosen card; the other survives
let d = initialState();
d.screen = "slots"; d.contextSlot = 1;
d = apply(d, { type: "clickContext", kind: "delete" });
out.push(["delete-one", d.slots.length === 1 && d.slots[0].auto === true ? "OK" : `FAIL ${d.slots.length}`]);
// occupied -> new warns first; cancel leaves everything; confirm opens setup
let w = initialState();
w.screen = "slots"; w.contextSlot = 1;
w = apply(w, { type: "clickContext", kind: "new" });
out.push(["warn-first", w.overWarn === true && w.setupOpen === false ? "OK" : `FAIL ${w.overWarn} ${w.setupOpen}`]);
w = apply(w, { type: "cancelOverwrite" });
out.push(["warn-cancel", w.overWarn === false && w.setupOpen === false && w.slots.length === 2 ? "OK" : `FAIL ${w.overWarn} ${w.setupOpen} ${w.slots.length}`]);
w = apply(w, { type: "clickContext", kind: "new" });
w = apply(w, { type: "confirmOverwrite" });
out.push(["warn-confirm", w.overWarn === false && w.setupOpen === true ? "OK" : `FAIL ${w.overWarn} ${w.setupOpen}`]);
// empty slot -> straight to setup (no warning)
let e = initialState();
e.slots.splice(1, 1);
e.screen = "slots"; e.contextSlot = 0;   // card 0 = the remaining manual-less entry? use deleted index semantics
e.slots = [{ auto: true, name: "모험 마을", date: "1년 5월 4주", money: 5760 }, { auto: false, name: "", date: null, money: 0 }];
e.contextSlot = 1;
e = apply(e, { type: "clickContext", kind: "new" });
out.push(["empty-no-warn", e.overWarn === false && e.setupOpen === true ? "OK" : `FAIL ${e.overWarn} ${e.setupOpen}`]);
for (const [k, v] of out) console.log(k, v);
process.exit(out.filter((r) => r[1] !== "OK").length ? 1 : 0);
