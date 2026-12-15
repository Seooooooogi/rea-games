
import fs from "node:fs";
import { parseSave } from "./ports/web/logic.mjs";
const c = JSON.parse(fs.readFileSync("./cases/save-load-rec.json", "utf8"));
console.log(JSON.stringify(parseSave(c.inputs[0].recs)));
