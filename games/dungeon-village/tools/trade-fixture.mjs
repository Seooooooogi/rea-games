// P2 trade-inventory integrity fixtures (port-side; test prices kept separate from original data)
import { initialState, apply, serializeSave, parseSave } from "../ports/web/logic.mjs";

function base(money) {
  const s = initialState();
  s.money = money;
  s.screen = "town";
  s.menuOpen = true;
  s.sel = 0;
  s.facilities[0].price = 600;          // fixture price, not original data
  s.facilities[0].built = false;
  return s;
}
const results = [];
let s = base(300);
s = apply(s, { type: "confirmBuild" });
results.push(["insufficient", s.money === 300 && s.facilities[0].built === false ? "OK" : `FAIL money=${s.money} built=${s.facilities[0].built}`]);
s = base(600);
s = apply(s, { type: "confirmBuild" });
results.push(["exact", s.money === 0 && s.facilities[0].built === true ? "OK" : `FAIL money=${s.money} built=${s.facilities[0].built}`]);
const before = s.money;
s = apply(s, { type: "confirmBuild" });
results.push(["repeat", s.money === before && s.facilities[0].built === true ? "OK" : `FAIL money ${before} -> ${s.money}`]);
s = base(600);
s = apply(s, { type: "confirmBuild" });
const ser = serializeSave(s);
const back = parseSave(ser);
results.push(["roundtrip", back.money === 0 && back.popularity === s.popularity && back.villageName === s.villageName ? "OK" : `FAIL ${back.money} ${back.popularity} ${back.villageName}`]);
for (const [k, v] of results) console.log(k, v);
