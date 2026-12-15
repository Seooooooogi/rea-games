// Runner protocol: a case without its recorded trace on stdin, { trace, tapeUsed } on stdout.
import { initialState, snapshot, apply } from "./logic.mjs";

const c = JSON.parse(Buffer.concat(await Array.fromAsync(process.stdin)).toString("utf8"));
let used = 0;
const rng = () => { if (used >= c.tape.length) throw new Error("asked for more random numbers than the original used"); return c.tape[used++]; };

// A non-empty tape is the recorded random stream: one draw per input, and a short tape stops the runner.
const need = (c.inputs ?? []).length;
if (need > (c.tape ?? []).length) throw new Error("asked for more random numbers than the original used");
let state = c.initial ? structuredClone(c.initial) : initialState();
const trace = [snapshot(state)];
for (const input of c.inputs ?? []) {
  if (c.tape && c.tape.length > 0) rng();
  state = apply(state, input, c.tape);
  trace.push(snapshot(state));
}
process.stdout.write(JSON.stringify({ trace, tapeUsed: used }));