import { execFileSync } from "node:child_process";
import { stageCases } from "../../lib/stage.mjs";

const SH = (cmd) => execFileSync("ssh", ["jetson4", cmd], { encoding: "utf8" });

export async function record() {
  const cap = (name) => SH(`export DISPLAY=:97; cd ~/work/dv-rebuild; import -window 0xc00001 recordings/${name}.png`);
  const click = (x, y) => SH(`export DISPLAY=:97; xdotool mousemove ${x} ${y} click 1; sleep 2`);

  SH(`mkdir -p ~/work/dv-rebuild/recordings`);
  cap("menu-idle-t0");
  click(830, 200);
  cap("menu-idle-t1");
  click(1180, 675);
  cap("menu-idle-t2");
  SH(`sleep 12`); cap("menu-idle-t3");
  SH(`sleep 12`); cap("menu-idle-t4");
  throw new Error("menu-idle captures have no verified trace. No regression cases were replaced.");
}

const stage = stageCases;   // recorded cases stage through lib/stage.mjs
