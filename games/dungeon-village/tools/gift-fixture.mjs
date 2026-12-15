// R10 gift/placement boundary fixtures (port-side)
import { initialState, apply } from "../ports/web/logic.mjs";

const out = [];
// gift: cancel leaves nothing, consecutive confirm consumes once, stock 0 blocks, target change leaves no residue
let s = initialState();
s.panel = "gift"; s.advSel = 0;
s = apply(s, { type: "cancelGift" });
out.push(["cancel-clean", s.panel === null && s.advSel === -1 && s.giftStock[0] === 2 && !s.expeditionPending ? "OK" : `FAIL ${JSON.stringify([s.panel, s.advSel, s.giftStock[0], s.expeditionPending])}`]);
s = initialState();
s.panel = "gift"; s.advSel = 0;
s = apply(s, { type: "confirmGift" });
const after1 = JSON.stringify([s.giftStock[0], s.expeditionPending, s.advSel, s.panel]);
s = apply(s, { type: "clickDialog" });        // resolves the pending send-out
s = apply(s, { type: "confirmGift" });       // panel gone: no second consume
out.push(["single-consume", JSON.stringify([s.giftStock[0], s.expeditionPending, s.advSel, s.panel]) === JSON.stringify([1, false, -1, null]) && after1 === JSON.stringify([1, true, -1, null]) ? "OK" : `FAIL ${after1} -> ${JSON.stringify([s.giftStock[0], s.expeditionPending, s.advSel, s.panel])}`]);
s = initialState();
s.panel = "gift"; s.advSel = 2;                 // row 2 starts sold out
s = apply(s, { type: "confirmGift" });
out.push(["stock-zero", s.giftStock[2] === 0 && !s.expeditionPending && s.panel === "gift" ? "OK" : `FAIL ${JSON.stringify([s.giftStock[2], s.expeditionPending, s.panel])}`]);
s = initialState();
s.panel = "roster"; s.advSel = 0; s = apply(s, { type: "pickAdventurer", i: 1 });
out.push(["target-change", s.advSel === 1 ? "OK" : `FAIL ${s.advSel}`]);   // retarget inside the roster leaves no old pick
// placement commit rolls the week exactly once; cancel changes nothing
let p = initialState();
p.menuOpen = true; p.sel = 0;
p = apply(p, { type: "enterPlace" });
p = apply(p, { type: "exitPlace" });
const wk = [p.y, p.m, p.w];
p = apply(p, { type: "exitPlace" });
out.push(["week-once", JSON.stringify([p.y, p.m, p.w]) === JSON.stringify(wk) && p.placeMode === false ? "OK" : `FAIL ${JSON.stringify(wk)} -> ${JSON.stringify([p.y, p.m, p.w])}`]);
let c = initialState();
c.menuOpen = true; c.sel = 0;
c = apply(c, { type: "enterPlace" });
const before = JSON.stringify([c.y, c.m, c.w, c.money, c.villagePoints]);
c = apply(c, { type: "closePanel" });
out.push(["place-cancel", JSON.stringify([c.y, c.m, c.w, c.money, c.villagePoints]) === before && c.placeMode === false && c.sel === -1 ? "OK" : `FAIL ${before} -> ${JSON.stringify([c.y, c.m, c.w, c.money, c.villagePoints, c.sel])}`]);
for (const [k, v] of out) console.log(k, v);
process.exit(out.filter((x) => x[1] !== "OK").length ? 1 : 0);
