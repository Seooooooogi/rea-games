// P1-2 per-condition rank gate fixtures: each condition alone blocks the roll
import { initialState, apply, rankStatus } from "../ports/web/logic.mjs";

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
  const after = apply(s, { type: "rankUp" });
  out.push([name, !rankStatus(s).rankUpAvailable && after.rank === r0 ? "OK" : `FAIL rank=${after.rank}`]);
}
// positive control: all conditions hold -> roll
const before = met();
const ok = apply(before, { type: "rankUp" });
const second = { ...ok, popularity: 800, facilityCount: 10, housingCount: 4, questCount: 12,
  monthlyIncome: 0, eventsHeld: 0, bakeryBuilt: false, rankCeremony: false };
const valid = rankStatus(before).rankUpAvailable && ok.rank === r0 + 1 && ok.rankCeremony &&
  ok.titleGrantedAt && ok.placementChangeAllowed && ok.galleryAvailable && ok.eventsHeld === 2 &&
  ok.money === before.money && ok.villagePoints === before.villagePoints &&
  !rankStatus(ok).rankUpAvailable && rankStatus(second).rankUpAvailable &&
  rankStatus(second).rows.every(({ key, target }) => !rankStatus({ ...second, [key]: target - 1 }).rankUpAvailable);
out.push(["positive", valid ? "OK" : `FAIL rank=${ok.rank}`]);
for (const [k, v] of out) console.log(k, v);
process.exit(out.filter((r) => r[1] !== "OK").length ? 1 : 0);
