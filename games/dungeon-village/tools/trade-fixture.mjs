// P2' trade-inventory integrity fixtures (port-side; fixture prices/stock separate from original data)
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
// quest/shop layer (port-derived): consecutive buys, stock exhaustion, cancel restore
s = base(1000);
s.questScreen = "shop"; s.questSel = 0;
s = apply(s, { type: "buyItem" });
const stockAfter1 = s.shopStock.bread, moneyAfter1 = s.money;
s = apply(s, { type: "buyItem" });
results.push(["consecutive", s.shopStock.bread === stockAfter1 - 1 && s.money === moneyAfter1 - 100 ? "OK" : `FAIL stock=${s.shopStock.bread} money=${s.money}`]);
s.shopStock.bread = 0;
const m0 = s.money;
s = apply(s, { type: "buyItem" });
results.push(["stock-exhausted", s.money === m0 && s.shopStock.bread === 0 ? "OK" : `FAIL money=${s.money} stock=${s.shopStock.bread}`]);
s = apply(s, { type: "questCancel" });
results.push(["cancel-restore", s.questScreen === null && s.money === m0 ? "OK" : `FAIL ${s.questScreen} ${s.money}`]);
s = base(600);
s = apply(s, { type: "confirmBuild" });
const ser = serializeSave(s);
const back = parseSave(ser);
results.push(["roundtrip", back.money === 0 && back.popularity === s.popularity && back.villageName === s.villageName ? "OK" : `FAIL ${back.money} ${back.popularity} ${back.villageName}`]);
for (const [k, v] of results) console.log(k, v);
process.exit(results.filter((r) => r[1] !== "OK").length ? 1 : 0);
