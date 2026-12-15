// Records the ORIGINAL (originals/dungeon-village) into cases/*.json. Run it unmodified; wrap the browser, not the game.
// A case is { game, name, tape, inputs, trace }:
//   tape   every random number the original used, in order (the port reads them back)
//   inputs what the player (and the clock) did, one entry per step
//   trace  the state after each step, plus the initial state first; read it from the live game
//
// The original here is the Windows/IL2CPP build running under Xvfb on jetson4 (noVNC :6081).
// v0 recorder: drives it over ssh with xdotool, snapshots the window with `import`, and
// stores the captures next to the case. The trace fields (date / money / popularity /
// houses / highlighted row) are read off those captures by the agent's vision pass and
// written into the case file as `trace` — traces come only from running the original.
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { stageCases } from "../../lib/stage.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));

const SH = (cmd) => execFileSync("ssh", ["jetson4", cmd], { encoding: "utf8" });

export async function record({ dir = here } = {}) {
  return stageCases(path.join(dir, "cases"), async (write) => {
    const cap = (name) => SH(`export DISPLAY=:97; cd ~/work/dv-rebuild; import -window 0xc00001 recordings/${name}.png`);
    const click = (x, y) => SH(`export DISPLAY=:97; xdotool mousemove ${x} ${y} click 1; sleep 2`);

    // case menu-idle: click the first priced row, go back, idle twice
    SH(`mkdir -p ~/work/dv-rebuild/recordings`);
    cap("menu-idle-t0");
    click(830, 200);          // row 1 찐빵 가게 400 G -> highlight only
    cap("menu-idle-t1");
    click(1180, 675);         // 뒤로 -> town view
    cap("menu-idle-t2");
    SH(`sleep 12`); cap("menu-idle-t3");
    SH(`sleep 12`); cap("menu-idle-t4");
    const captures = ["menu-idle-t0", "menu-idle-t1", "menu-idle-t2", "menu-idle-t3", "menu-idle-t4"];
    void captures;
    write(
      "menu-idle.json",
      JSON.stringify({
        game: "dungeon-village",
        name: "menu-idle",
        tape: [],
        inputs: [
          { type: "clickRow", i: 0 },
          { type: "closeMenu" },
          { type: "idle" },
          { type: "idle" },
        ],
        trace: null, // filled from the vision pass over the captures above
      }, null, 2)
    );
  });
}