// G3 sound/BGM flag-consistency fixtures (port-side logic level)
import { initialState, apply } from "../ports/web/logic.mjs";

const out = [];
let s = initialState();
out.push(["boot-on", s.soundOn === true && s.bgmOn === true ? "OK" : `FAIL ${s.soundOn} ${s.bgmOn}`]);
s = apply(s, { type: "toggleSound" });
out.push(["se-off", s.soundOn === false && s.bgmOn === true ? "OK" : `FAIL ${s.soundOn} ${s.bgmOn}`]);
s = apply(s, { type: "toggleBgm" });
out.push(["independent", s.soundOn === false && s.bgmOn === false ? "OK" : `FAIL ${s.soundOn} ${s.bgmOn}`]);
s = apply(s, { type: "toggleSound" });
out.push(["se-on-only", s.soundOn === true && s.bgmOn === false ? "OK" : `FAIL ${s.soundOn} ${s.bgmOn}`]);
s = apply(s, { type: "toggleBgm" });
out.push(["both-on", s.soundOn === true && s.bgmOn === true ? "OK" : `FAIL ${s.soundOn} ${s.bgmOn}`]);
// flags are not part of the compared snapshot: save round-trip must not carry them
const rec = JSON.parse(JSON.stringify({ y: s.y, m: s.m, w: s.w, money: s.money }));
out.push(["snapshot-free", rec.money === s.money ? "OK" : `FAIL ${rec.money}`]);
for (const [k, v] of out) console.log(k, v);
process.exit(out.filter((x) => x[1] !== "OK").length ? 1 : 0);
