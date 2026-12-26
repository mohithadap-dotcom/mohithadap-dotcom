// Draws every picture in the README. A workflow runs this once a day.
//
//   GITHUB_TOKEN=... GITHUB_USER=name node scripts/draw.mjs
//   node scripts/draw.mjs profile.json     (offline, from a saved profile)
import { mkdirSync, writeFileSync } from "node:fs";
import { loadProfile } from "./calendar.mjs";
import { drawIntro } from "./intro.mjs";
import { drawPanels } from "./panels.mjs";

const profile = await loadProfile(process.argv[2]);
const pictures = [...drawIntro(profile.calendar), ...drawPanels(profile)];
mkdirSync("assets/readme", { recursive: true });
for (const [name, svg] of pictures) writeFileSync(`assets/readme/${name}`, svg);
console.log(`Drew ${pictures.length} pictures from ${profile.calendar.totalContributions} contributions`);
