
import { serializeSave, parseSave, initialState } from "./ports/web/logic.mjs";
const s = initialState();
s.villageName = "모험 마을"; s.money = 6060; s.popularity = 80; s.villagePoints = 26; s.eventsHeld = 0; s.rank = 1;
const recs = serializeSave(s);
const hex = recs.map(r => "2cd2be" + r.type.toString(16).padStart(2, "0") + r.payload.map(b => b.toString(16).padStart(2, "0")).join("")).join(" ");
const back = parseSave(recs);
console.log("records:", recs.length, "hex:", hex);
console.log("round-trip:", JSON.stringify(back));
console.log("identity:", back.money === s.money && back.popularity === s.popularity && back.villageName === s.villageName && back.y === s.y && back.m === s.m && back.w === s.w && back.rank === s.rank && back.villagePoints === s.villagePoints);
