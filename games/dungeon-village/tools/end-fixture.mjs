// P3' run-end state fixtures (port-side): rank roll once, combat pays once, ending boundaries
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
out.push(["met", s.rank === r0 + 1 && s.eventsHeld === 2 ? "OK" : `FAIL rank=${s.rank} held=${s.eventsHeld}`]);
s = apply(s, { type: "checkRank" });
out.push(["no-double", s.rank === r0 + 1 ? "OK" : `FAIL rank=${s.rank}`]);
// combat entry / single payout / return (port-derived layer)
s = initialState();
s.screen = "town"; s.questScreen = "quest"; s.villagePoints = 26;
s = apply(s, { type: "questConfirm" });
out.push(["combat-entry", s.combatResult && s.villagePoints === 6 ? "OK" : `FAIL ${JSON.stringify(s.combatResult)} ${s.villagePoints}`]);
const m0 = s.money;
s = apply(s, { type: "resolveCombat" });
out.push(["combat-pay", s.money === m0 + 300 && s.combatResult === null ? "OK" : `FAIL ${s.money}`]);
s = apply(s, { type: "resolveCombat" });
out.push(["combat-no-double", s.money === m0 + 300 ? "OK" : `FAIL ${s.money}`]);
s = apply(s, { type: "questCancel" });
out.push(["combat-return", s.questScreen === null ? "OK" : `FAIL ${s.questScreen}`]);
// ending boundaries: below / exactly-at / above
s = initialState(); s.y = 1; s = apply(s, { type: "checkEnding" });
const e1 = s.endingState;
s.y = 2; s = apply(s, { type: "checkEnding" });
const e2 = s.endingState;
s.y = 4; s = apply(s, { type: "checkEnding" });
const e3 = s.endingState;
out.push(["ending-boundaries", (e1 === "none" && e2 === "near" && e3 === "ending") ? "OK" : `FAIL ${e1}/${e2}/${e3}`]);
const ms = met();
const back = parseSave(serializeSave(ms));
out.push(["reload", back.rank === ms.rank ? "OK" : `FAIL rank=${back.rank}`]);
for (const [k, v] of out) console.log(k, v);
process.exit(out.filter((r) => r[1] !== "OK").length ? 1 : 0);
