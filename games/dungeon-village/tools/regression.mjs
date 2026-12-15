#!/usr/bin/env node
// Single regression runner v2: verify -> fixtures -> provenance, with strict parsers,
// per-fixture check-name/count validation, and injection modes for self-proof.
//   node regression.mjs                       normal run
//   node regression.mjs --fail-stages a,b,c   simulated stage failures (propagation proof)
//   node regression.mjs --inject-fixture n:m  fixture stdout tamper: empty|missing|dup
//   node regression.mjs --tamper              mutate one digit of the verify output
import { spawnSync } from "node:child_process";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname);
const root = path.resolve(here, "..", "..", "..");
const EXPECT = { slot: 8, rank: 5, trade: 7, end: 9, version: 5, "roster-name": 10, "sound-flag": 6, gift: 6 };
const argv = process.argv.slice(2);
const failStages = new Set((argv.find((a) => a.startsWith("--fail-stages=")) || "").slice("--fail-stages=".length).split(",").filter(Boolean));
const injIdx = argv.findIndex((a) => a === "--inject-fixture");
const inject = injIdx >= 0 ? argv[injIdx + 1] || "" : "";
const tamper = argv.includes("--tamper");

const stages = [];
function record(label, ok, status, detail) {
  stages.push({ label, ok, status, detail });
  console.log(`${ok ? "ok  " : "FAIL"} ${label} (exit ${status})${detail ? " — " + detail : ""}`);
}
function spawn(label, cmd, args, cwd, check) {
  if (failStages.has(label)) { record(label, false, 1, "injected failure"); return; }
  const r = spawnSync(cmd, args, { cwd, encoding: "utf8" });
  let out = (r.stdout || "") + (r.stderr || "");
  if (label.startsWith("fixture:") && inject.startsWith(label.slice(8) + ":")) {
    const mode = inject.split(":")[1];
    if (mode === "empty") out = "";
    if (mode === "missing") out = out.split("\n").slice(1).join("\n");   // drop the first check line
    if (mode === "dup") out = out + "\n" + (out.split("\n")[0] || "");
  }
  if (tamper && label === "verify") out = out.replace("33/33", "33/34");
  const res = check(out);
  record(label, r.status === 0 && res.ok, r.status, res.detail);
}
spawn("verify", "node", ["bin/rea-games.mjs", "verify", "dungeon-village", "--port", "web"], root, (o) => {
  const a = /33\/33 cases identical/.test(o);
  const b = /70 inputs/.test(o);
  const c = /103 recorded states/.test(o);
  return { ok: a && b && c, detail: a && b && c ? "" : `verify numbers ${a}/${b}/${c}` };
});
for (const [name, count] of Object.entries(EXPECT)) {
  spawn(`fixture:${name}`, "node", [path.join(here, `${name}-fixture.mjs`)], here, (o) => {
    const lines = o.split("\n").filter((l) => /^\S+(?:-\S+)* (OK|FAIL)/.test(l));
    const names = lines.map((l) => l.split(" ")[0]);
    const uniq = new Set(names).size === names.length;
    const fails = lines.filter((l) => / FAIL/.test(l)).length;
    const ok = lines.length === count && uniq && fails === 0;
    return { ok, detail: ok ? "" : `checks ${lines.length}/${count} unique=${uniq} fails=${fails}` };
  });
}
spawn("provenance", "python3", [path.join(here, "provenance-audit.py")], here, (o) => {
  const t = /'recorded': 25/.test(o) && /'recorded\+derived-tail': 2/.test(o) && /'derived': 4/.test(o) && /'gate': 2/.test(o) && /sum 33 of 33/.test(o);
  return { ok: t, detail: t ? "" : "tally buckets disagree" };
});
const failed = stages.filter((s) => !s.ok);
console.log(failed.length ? `regression: ${failed.length} failing stage(s): ${failed.map((s) => s.label).join(", ")}` : "regression: all stages green");
process.exit(failed.length ? 1 : 0);
