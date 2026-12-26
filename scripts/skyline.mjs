// Draws the contribution calendar as an animated 3D skyline (light and dark SVG).
//
//   GITHUB_TOKEN=... GITHUB_USER=name node scripts/skyline.mjs
//   node scripts/skyline.mjs calendar.json     (offline, from a saved calendar)
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const LEVELS = ["NONE", "FIRST_QUARTILE", "SECOND_QUARTILE", "THIRD_QUARTILE", "FOURTH_QUARTILE"];

// Each level is [front, top, side]
const THEMES = {
  light: {
    text: "#1f2328",
    muted: "#59636e",
    levels: [
      ["#ebedf0", "#f3f4f6", "#dcdfe3"],
      ["#9be9a8", "#bdf2c6", "#7dcf8b"],
      ["#40c463", "#70d68a", "#32a550"],
      ["#30a14e", "#52b56c", "#24833d"],
      ["#216e39", "#2f8a4b", "#18562b"],
    ],
  },
  dark: {
    text: "#f0f6fc",
    muted: "#9198a1",
    levels: [
      ["#1b2129", "#232a33", "#151a21"],
      ["#0e4429", "#17603b", "#0a331f"],
      ["#006d32", "#0a8a43", "#005226"],
      ["#26a641", "#46bd5f", "#1c8232"],
      ["#39d353", "#6be480", "#2aa840"],
    ],
  },
};

const WIDTH = 1000;
const GROUND = 384; // baseline of the front row
const LEFT = 16;
const STEP = 17; // between weeks
const FACE = 12.5; // width of a front face
const DEPTH = [6, 4]; // how far the side face goes right and up
const ROW = [8.5, 9]; // how far each row further back shifts right and up
const MAX_HEIGHT = 230;

const round = (n) => Number(n.toFixed(1));
const plural = (n) => `${n.toLocaleString("en-US")} contribution${n === 1 ? "" : "s"}`;
const formatDate = (date) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

async function fetchCalendar() {
  const { GITHUB_TOKEN, GITHUB_USER } = process.env;
  if (!GITHUB_TOKEN || !GITHUB_USER) throw new Error("Set GITHUB_TOKEN and GITHUB_USER");
  const query = `query($login: String!) {
    user(login: $login) {
      contributionsCollection {
        contributionCalendar {
          totalContributions
          weeks { contributionDays { date weekday contributionCount contributionLevel } }
        }
      }
    }
  }`;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${GITHUB_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { login: GITHUB_USER } }),
  });
  const body = await res.json();
  const calendar = body.data?.user?.contributionsCollection?.contributionCalendar;
  if (!res.ok || !calendar) {
    throw new Error(`GitHub API ${res.status}: ${JSON.stringify(body.errors ?? body.message)}`);
  }
  return calendar;
}

function draw({ totalContributions, weeks }, theme) {
  const days = weeks.flatMap((week, col) =>
    week.contributionDays.map((day) => ({
      date: day.date,
      count: day.contributionCount,
      level: LEVELS.indexOf(day.contributionLevel),
      col,
      back: 6 - day.weekday, // Saturday is the front row
    })),
  );
  const best = days.reduce((a, b) => (b.count > a.count ? b : a));

  const place = (day) => ({
    x: LEFT + day.col * STEP + day.back * ROW[0],
    y: GROUND - day.back * ROW[1],
    // Square root, so one huge day does not flatten the rest of the year
    height: day.count ? 6 + (MAX_HEIGHT - 6) * Math.sqrt(day.count / best.count) : 1.5,
  });

  // Back rows first, so nearer buildings cover the ones behind
  const buildings = [...days]
    .sort((a, b) => b.back - a.back || a.col - b.col)
    .map((day) => {
      const { x, y, height } = place(day);
      const [dx, dy] = DEPTH;
      const h = round(height);
      const top = round(y - height);
      const right = round(x + FACE);
      const delay = round(day.col * 0.018 + (6 - day.back) * 0.09);
      return (
        `<g class="b l${day.level}" style="animation-delay:${delay}s">` +
        `<path class="f" d="M${round(x)} ${round(y)}v-${h}h${FACE}v${h}z"/>` +
        `<path class="t" d="M${round(x)} ${top}l${dx}-${dy}h${FACE}l-${dx} ${dy}z"/>` +
        `<path class="s" d="M${right} ${round(y)}v-${h}l${dx}-${dy}v${h}z"/></g>`
      );
    })
    .join("\n");

  const peak = place(best);
  const lineX = round(peak.x + FACE / 2 + DEPTH[0] / 2);
  const lineY = round(peak.y - peak.height - DEPTH[1] / 2);
  const flip = lineX > WIDTH * 0.6; // keep the label inside the picture
  const labelX = lineX + (flip ? -12 : 12);
  const anchor = flip ? "end" : "start";
  const colours = theme.levels
    .map(([f, t, s], i) => `.l${i} .f{fill:${f}}.l${i} .t{fill:${t}}.l${i} .s{fill:${s}}`)
    .join("\n");

  const leader = best.count
    ? `<g class="late">
<path d="M${lineX} 14V${lineY}" stroke="${theme.text}" stroke-width="1.5"/>
<circle cx="${lineX}" cy="${lineY}" r="3" fill="${theme.text}"/>
<text class="big" x="${labelX}" y="44" text-anchor="${anchor}">${plural(best.count)}</text>
<text class="small" x="${labelX}" y="70" text-anchor="${anchor}">${formatDate(best.date)}, best day</text>
</g>`
    : "";

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} 430" width="${WIDTH}" height="430" role="img" aria-labelledby="title">
<title id="title">${plural(totalContributions)} in the last year. Best day: ${plural(best.count)} on ${formatDate(best.date)}.</title>
<style>
${colours}
.b{transform-box:fill-box;transform-origin:50% 100%;animation:rise .8s cubic-bezier(.2,.9,.3,1.12) backwards}
.late{animation:show .6s ease-out 2.2s backwards}
.big{font:40px Georgia,"Times New Roman",serif;letter-spacing:-1px;fill:${theme.text}}
.small{font:17px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;fill:${theme.muted}}
@keyframes rise{from{transform:scaleY(0)}}
@keyframes show{from{opacity:0}}
@media (prefers-reduced-motion:reduce){.b,.late{animation:none}}
</style>
${buildings}
${leader}
<text class="small" x="${LEFT}" y="416">${plural(totalContributions)} in the last year</text>
</svg>
`;
}

const file = process.argv[2];
const calendar = file ? JSON.parse(readFileSync(file, "utf8")) : await fetchCalendar();
mkdirSync("assets", { recursive: true });
for (const [name, theme] of Object.entries(THEMES)) {
  writeFileSync(`assets/skyline-${name}.svg`, draw(calendar, theme));
}
console.log(`Drew ${plural(calendar.totalContributions)}`);
