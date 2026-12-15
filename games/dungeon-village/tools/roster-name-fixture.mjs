// G2 roster/name boundary fixtures (port-side; name contract = 24 UTF-8 bytes, byte-cut)
import { initialState, apply } from "../ports/web/logic.mjs";

const out = [];
// name limits: empty, whitespace, byte-cut at 24, Hangul paste cut at whole glyphs
let s = initialState();
s = apply(s, { type: "setName", v: "" });
out.push(["empty", s.villageName === "" ? "OK" : `FAIL ${JSON.stringify(s.villageName)}`]);
s = apply(s, { type: "setName", v: "   " });
out.push(["whitespace", s.villageName === "   " ? "OK" : `FAIL ${JSON.stringify(s.villageName)}`]);
s = apply(s, { type: "setName", v: "테스트마을테스트마을테스트마을" });   // 15 glyphs / 45 bytes
const bytes = new TextEncoder().encode(s.villageName).length;
const glyphs = Array.from(s.villageName).length;
out.push(["bytelimit", bytes === 24 && glyphs === 8 ? "OK" : `FAIL bytes=${bytes} glyphs=${glyphs}`]);
s = apply(s, { type: "setName", v: "ab" });
out.push(["short", s.villageName === "ab" ? "OK" : `FAIL ${JSON.stringify(s.villageName)}`]);
// roster: paging wraps, picks stay in range, out-of-range picks are no-ops
let r = initialState();
r.panel = "roster";
r = apply(r, { type: "rosterPage", dir: -1 });
out.push(["page-wrap-back", r.rosterPage === 3 ? "OK" : `FAIL ${r.rosterPage}`]);
r = apply(r, { type: "rosterPage", dir: 1 });
out.push(["page-wrap-fwd", r.rosterPage === 1 ? "OK" : `FAIL ${r.rosterPage}`]);
r = apply(r, { type: "pickAdventurer", i: 3 });
out.push(["pick-oob-high", r.advSel === -1 && r.panel === "roster" ? "OK" : `FAIL ${r.advSel} ${r.panel}`]);
r = apply(r, { type: "pickAdventurer", i: -1 });
out.push(["pick-oob-low", r.advSel === -1 ? "OK" : `FAIL ${r.advSel}`]);
r = apply(r, { type: "pickAdventurer", i: 2 });
out.push(["pick-last", r.advSel === 2 && r.panel === null ? "OK" : `FAIL ${r.advSel} ${r.panel}`]);
// cancel path: closing without a pick changes nothing
let c = initialState();
c.panel = "roster";
const before = JSON.stringify([c.advSel, c.rosterPage, c.dlg]);
c = apply(c, { type: "closePanel" });
out.push(["cancel-clean", JSON.stringify([c.advSel, c.rosterPage]) === JSON.stringify([-1, 1]) && c.dlg === 0 ? "OK" : `FAIL ${JSON.stringify([c.advSel, c.rosterPage, c.dlg])} before=${before}`]);
for (const [k, v] of out) console.log(k, v);
process.exit(out.filter((x) => x[1] !== "OK").length ? 1 : 0);
