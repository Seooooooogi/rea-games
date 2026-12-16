// G2 roster/name boundary fixtures (R49 village; hero remains port-derived)
import { initialState, apply, serializeSave, parseSave } from "../ports/web/logic.mjs";

const out = [];
// Village: empty, whitespace, exact Hangul limit, rejection without prefix commit.
let s = initialState();
s = apply(s, { type: "setName", v: "" });
out.push(["empty", s.villageName === "" ? "OK" : `FAIL ${JSON.stringify(s.villageName)}`]);
s = apply(s, { type: "setName", v: "   " });
out.push(["whitespace", s.villageName === "   " ? "OK" : `FAIL ${JSON.stringify(s.villageName)}`]);
const limit = "가나다라마바사아자차카타파하";
s = apply(s, { type: "setName", v: limit });
const saved = parseSave(serializeSave(s)).villageName;
const rejected = [limit + "거", limit + "A", "나".repeat(40)].every(v =>
  apply(s, { type: "setName", v }).villageName === limit);
out.push(["village-limit", saved === limit && rejected ? "OK" : `FAIL saved=${saved} rejected=${rejected}`]);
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
