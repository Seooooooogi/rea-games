#!/usr/bin/env node
// Single regression runner: verify -> fixtures -> provenance. Nonzero exit on any stage.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname);
const root = path.resolve(here, "..", "..", "..");
const stages = [];
function run(label, cmd, args, cwd, parse) {
  const r = spawnSync(cmd, args, { cwd, encoding: "utf8" });
  const out = (r.stdout || "") + (r.stderr || "");
  const ok = r.status === 0 && (parse ? parse(out) : true);
  stages.push({ label, ok, status: r.status });
  if (!ok) console.log(`FAIL ${label} (exit ${r.status})`);
  return ok;
}
const v = run("verify", "node", ["bin/rea-games.mjs", "verify", "dungeon-village", "--port", "web"], root,
  (o) => /33\/33 cases identical/.test(o) && /70 inputs/.test(o) && /103 recorded states/.test(o));
for (const f of ["slot", "rank", "trade", "end", "version", "roster-name", "sound-flag"]) {
  run(`fixture:${f}`, "node", [path.join(here, `${f}-fixture.mjs`)], here, null);
}
run("provenance", "python3", [path.join(here, "provenance-audit.py")], here, (o) => /sum 33 of 33/.test(o));
const failed = stages.filter((s) => !s.ok);
for (const s of stages) console.log(`${s.ok ? "ok  " : "FAIL"} ${s.label} (exit ${s.status})`);
console.log(failed.length ? `regression: ${failed.length} failing stage(s)` : "regression: all stages green");
process.exit(failed.length ? 1 : 0);
