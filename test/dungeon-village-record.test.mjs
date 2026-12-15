import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

test("a capture without a trace cannot replace the Dungeon Village case set", t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dv-guard-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const root = fileURLToPath(new URL("../", import.meta.url));
  const game = "games/dungeon-village";
  for (const folder of ["lib", "bin", game]) {
    fs.cpSync(path.join(root, folder), path.join(dir, folder), {
      recursive: true,
      filter: file => !["assets", "ports"].includes(path.basename(file)),
    });
  }
  const cases = path.join(dir, game, "cases");
  const snapshot = () => fs.readdirSync(cases).sort().map(file => [file, fs.readFileSync(path.join(cases, file))]);
  const before = snapshot();
  assert.ok(before.length > 1);
  const stub = "import child from 'node:child_process'; import { syncBuiltinESMExports } from 'node:module'; child.execFileSync = () => ''; syncBuiltinESMExports();";
  const preload = "data:text/javascript," + encodeURIComponent(stub);
  const result = spawnSync(process.execPath, ["--import", preload, "bin/rea-games.mjs", "record", "dungeon-village"], {
    cwd: dir, env: { PATH: dir }, encoding: "utf8",
  });
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /no verified trace/);
  assert.deepEqual(snapshot(), before);
});
