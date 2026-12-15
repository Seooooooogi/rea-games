// P1-1 schema-version boundary fixtures
import { initialState, serializeSave, parseSave } from "../ports/web/logic.mjs";

const out = [];
let s = initialState();
s.y = 2; s.m = 7; s.w = 3; s.money = 7777; s.villageName = "테스트마을";
const ser = serializeSave(s);
const rt = parseSave(ser);
out.push(["roundtrip-v2", rt.y === 2 && rt.money === 7777 && rt.villageName === "테스트마을" ? "OK" : `FAIL ${JSON.stringify(rt)}`]);
// legacy bare array (pre-version) converts deterministically
const legacy = ser.recs;
const lg = parseSave(legacy);
out.push(["legacy-convert", lg.y === 2 && lg.money === 7777 ? "OK" : `FAIL ${JSON.stringify(lg)}`]);
// future version refuses without consuming the payload
const fut = parseSave({ v: 9, recs: ser.recs });
out.push(["future-refuse", fut && fut.__future === true ? "OK" : `FAIL ${JSON.stringify(fut)}`]);
// malformed payload degrades instead of throwing
const bad = parseSave({ v: 2, recs: [{ type: 0x36, payload: "nope" }, { type: "x", payload: [1] }, null] });
out.push(["malformed-safe", bad && bad.__bad !== true && bad.money === 0 ? "OK" : `FAIL ${JSON.stringify(bad)}`]);
// re-save / re-load identity after a refuse: original bytes untouched
const before = JSON.stringify({ v: 9, recs: ser.recs });
parseSave(JSON.parse(before));
out.push(["bytes-untouched", JSON.stringify({ v: 9, recs: ser.recs }) === before ? "OK" : "FAIL"]);
for (const [k, v] of out) console.log(k, v);
process.exit(out.filter((r) => r[1] !== "OK").length ? 1 : 0);
