// P3 run-end state fixtures (port-side): rank roll fires once, reload keeps it
import { initialState, apply, serializeSave, parseSave } from "../ports/web/logic.mjs";

function met() {
  const s = initialState();
  s.popularity = 300; s.monthlyIncome = 5000; s.eventsHeld = 2; s.bakeryBuilt = true;
  return s;
}
const out = [];
const r0 = initialState().rank;                 // ★1 baseline
let s = initialState();
s = apply(s, { type: "checkRank" });
out.push(["unmet", s.rank === r0 ? "OK" : `FAIL rank=${s.rank}`]);
s = met();
s = apply(s, { type: "checkRank" });
out.push(["met", s.rank === r0 + 1 && s.eventsHeld === 0 ? "OK" : `FAIL rank=${s.rank} held=${s.eventsHeld}`]);
s = apply(s, { type: "checkRank" });
out.push(["no-double", s.rank === r0 + 1 ? "OK" : `FAIL rank=${s.rank}`]);
const back = parseSave(serializeSave(s));
out.push(["reload", back.rank === r0 + 1 ? "OK" : `FAIL rank=${back.rank}`]);
for (const [k, v] of out) console.log(k, v);
