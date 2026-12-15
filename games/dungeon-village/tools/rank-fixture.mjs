// P1-2 per-condition rank gate fixtures: each condition alone blocks the roll
import { initialState, apply } from "../ports/web/logic.mjs";

function met() {
  const s = initialState();
  s.popularity = 300; s.monthlyIncome = 5000; s.eventsHeld = 2; s.bakeryBuilt = true;
  return s;
}
const r0 = initialState().rank;
const out = [];
const breaks = [
  ["pop-299", (s) => { s.popularity = 299; }],
  ["income-4999", (s) => { s.monthlyIncome = 4999; }],
  ["events-1", (s) => { s.eventsHeld = 1; }],
  ["no-bakery", (s) => { s.bakeryBuilt = false; }],
];
for (const [name, mut] of breaks) {
  const s = met();
  mut(s);
  const after = apply(s, { type: "checkRank" });
  out.push([name, after.rank === r0 ? "OK" : `FAIL rank=${after.rank}`]);
}
// positive control: all conditions hold -> roll
const ok = apply(met(), { type: "checkRank" });
out.push(["positive", ok.rank === r0 + 1 ? "OK" : `FAIL rank=${ok.rank}`]);
for (const [k, v] of out) console.log(k, v);
process.exit(out.filter((r) => r[1] !== "OK").length ? 1 : 0);
