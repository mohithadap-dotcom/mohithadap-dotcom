// Draws the contribution calendar as an animated 3D skyline, in the colours of the intro's dawn.
import { TEXT, SOFT } from "./intro.mjs";

const LEVELS = ["NONE", "FIRST_QUARTILE", "SECOND_QUARTILE", "THIRD_QUARTILE", "FOURTH_QUARTILE"];

// Each level is [front, top, side]
const COLOURS = [
  ["#14244f", "#1a2d60", "#101d42"],
  ["#4d62a8", "#6d83c9", "#3b4d8a"],
  ["#a878a8", "#c79bc4", "#875d8b"],
  ["#ee8d80", "#ffb0a0", "#c86d66"],
  ["#ffc46b", "#ffe1ab", "#e39a3f"],
];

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

/** The drawing without its frame. `textScale` keeps words readable where the drawing is small. */
export function skyline({ totalContributions, weeks }, textScale = 1) {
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
  const colours = COLOURS
    .map(([f, t, s], i) => `.l${i} .f{fill:${f}}.l${i} .t{fill:${t}}.l${i} .s{fill:${s}}`)
    .join("\n");

  const leader = best.count
    ? `<g class="late">
<path d="M${lineX} 14V${lineY}" stroke="${TEXT}" stroke-width="1.5"/>
<circle cx="${lineX}" cy="${lineY}" r="3" fill="${TEXT}"/>
<text x="${labelX}" y="${round(14 + 26 * textScale)}" text-anchor="${anchor}" font-size="${round(34 * textScale)}" font-weight="700" fill="${TEXT}">${plural(best.count)}</text>
<text x="${labelX}" y="${round(14 + 54 * textScale)}" text-anchor="${anchor}" font-size="${round(19 * textScale)}" fill="${SOFT}">${formatDate(best.date)}, best day</text>
</g>`
    : "";

  return {
    width: WIDTH,
    height: 400 + 24 * textScale,
    title: `${plural(totalContributions)} in the last year. Best day: ${plural(best.count)} on ${formatDate(best.date)}.`,
    css: `${colours}
.b{transform-box:fill-box;transform-origin:50% 100%;animation:rise .8s cubic-bezier(.2,.9,.3,1.12) backwards}
.late{animation:show .6s ease-out 2.2s backwards}
@keyframes rise{from{transform:scaleY(0)}}
@keyframes show{from{opacity:0}}`,
    svg: `${buildings}
${leader}
<text x="${LEFT}" y="${round(396 + 20 * textScale)}" font-size="${round(19 * textScale)}" fill="${SOFT}">${plural(totalContributions)} in the last year</text>`,
  };
}
