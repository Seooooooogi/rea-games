// Runner protocol: a case without its recorded trace on stdin, { trace, tapeUsed } on stdout.
import { initialState, snapshot, apply } from "./logic.mjs";

const c = JSON.parse(Buffer.concat(await Array.fromAsync(process.stdin)).toString("utf8"));
let used = 0;
const rng = () => { if (used >= c.tape.length) throw new Error("asked for more random numbers than the original used"); return c.tape[used++]; };

let state = c.initial ? structuredClone(c.initial) : initialState();
const trace = [snapshot(state)];
for (const input of c.inputs ?? []) {
  state = apply(state, input, c.tape);
  trace.push(snapshot(state));
}
void rng;
process.stdout.write(JSON.stringify({ trace, tapeUsed: used }));