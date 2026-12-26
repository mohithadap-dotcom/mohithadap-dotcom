// Draws the profile intro: first light over a mountain lake. The mountains are my
// contribution year (one ridge per weekday, a peak for each busy day). The sun is orange
// because Nagpur is the Orange City; it rises and becomes the O in my name.
//
//   GITHUB_TOKEN=... GITHUB_USER=name node scripts/intro.mjs
//   node scripts/intro.mjs calendar.json     (offline, from a saved calendar)
import { mkdirSync, writeFileSync } from "node:fs";
import { loadCalendar } from "./calendar.mjs";

const TAGLINE = ["Builds software for safer roads,", "faster hospitals and women's safety."];
const PROJECTS = ["Security4Her", "Taskey-Harness", "Rakshak AI", "CarbonLedger", "NagarNetra"];

const NIGHT = "#070d2b";
const SHORE = "#0a1637";
const TEXT = "#fff4e2";
const SOFT = "#a9b6df";
const SKY = [[0, "#0f2257"], [0.34, "#2f4c8e"], [0.6, "#7d6fa6"], [0.78, "#e0818a"], [0.9, "#ffab6b"], [1, "#ffd896"]];
const RIDGES = ["#eda08e", "#c67f90", "#92688f", "#635787", "#3d4a7c", "#24386a", "#142752"]; // far to near
const MIST = "#ffc9a3";

// Seconds
const PULSE = 0.2; // a line of light traces the year
const RISE = 1.2; // the sun starts up
const DAWN = 2.6; // how long that takes
const LIT = RISE + DAWN - 0.75; // its light reaches the name

const LAYOUTS = {
  desktop: {
    w: 1200, h: 930, margin: 72, scale: 1,
    name: 62, water: 640, shore: 752,
    tagline: { y: 822, size: 31, lines: 1 },
    projects: { y: 866, size: 24, perRow: 5 },
    note: { y: 903, size: 19.5, lines: 1 },
  },
  mobile: {
    w: 720, h: 1000, margin: 48, scale: 0.8,
    name: 58, water: 470, shore: 568,
    tagline: { y: 662, size: 34, lines: 2 },
    projects: { y: 772, size: 27, perRow: 2 },
    note: { y: 912, size: 23, lines: 2 },
  },
};

// ---------------------------------------------------------------- lettering
// Heavy capitals on a 100-unit height: [width, path]. The O is left out for the sun.

const GLYPHS = {
  M: [124, "M0 100V0H34L62 46L90 0H124V100H92V50L70 86H54L32 50V100Z"],
  O: [104, ""],
  H: [100, "M0 0H34V34H66V0H100V100H66V66H34V100H0Z"],
  I: [34, "M0 0H34V100H0Z"],
  T: [96, "M0 0H96V32H65V100H31V32H0Z"],
  A: [116, "M0 100L41 0H75L116 100H80L74 84H42L36 100ZM58 30L68 58H48Z"],
  D: [104, "M0 0H54A50 50 0 0 1 54 100H0ZM34 31H52A19 19 0 0 1 52 69H34Z"],
  P: [94, "M0 0H58A36 36 0 0 1 58 72H34V100H0ZM34 27H56A9 9 0 0 1 56 45H34Z"],
};
const GAP = 12;
const KERN = { HA: -6, AD: -6, DA: -9, AP: -6 };

const n1 = (v) => Number(v.toFixed(1));

/** One word stretched over `width`. Returns its height, outlines, and where its O belongs. */
function lettering(word, x, y, width) {
  let pen = 0;
  const parts = [...word].map((c, i) => {
    const start = pen;
    pen += GLYPHS[c][0] + GAP + (KERN[c + word[i + 1]] ?? 0);
    return [c, start];
  });
  const size = width / (pen - GAP);
  const o = parts.find(([c]) => c === "O");
  return {
    height: size * 100,
    sun: o && { x: x + (o[1] + 52) * size, y: y + 50 * size, r: 52 * size },
    svg:
      `<g transform="translate(${n1(x)} ${n1(y)}) scale(${size.toFixed(4)})">` +
      parts.map(([c, at]) => GLYPHS[c][1] && `<path transform="translate(${at})" d="${GLYPHS[c][1]}"/>`).join("") +
      `</g>`,
  };
}

// ---------------------------------------------------------------- the mountains

function random(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** Smooth one-dimensional noise from 0 to 1, with a new value every `size` pixels. */
function noise(seed, size) {
  const rnd = random(seed);
  const values = Array.from({ length: 400 }, rnd);
  return (x) => {
    const at = x / size + 1;
    const i = Math.floor(at);
    const t = at - i;
    return values[i] + (values[i + 1] - values[i]) * t * t * (3 - 2 * t);
  };
}

const STEP = 4;
const line = (points) => points.map(([x, y]) => `${n1(x)} ${n1(y)}`).join("L");

function mountains({ w, water, scale }, weeks, best, sun) {
  return RIDGES.map((_, i) => {
    const near = i / (RIDGES.length - 1);
    const peaks = weeks.flatMap((week, k) => {
      const day = week.contributionDays.find((d) => d.weekday === i);
      if (!day?.contributionCount) return [];
      const v = Math.sqrt(day.contributionCount / best.contributionCount);
      return [{ x: ((k + 0.5) / weeks.length) * w, v, reach: (56 + 105 * v) * scale }];
    });
    const rise = (128 - 34 * near) * scale;
    const base = water - (6 + (1 - near) * 62) * scale;
    const swell = noise(31 + i * 17, (150 - 40 * near) * scale);
    const crag = [noise(5 + i * 13, 26 * scale), noise(7 + i * 29, 9 * scale)];
    const form = (x) => peaks.reduce((top, p) => Math.max(top, p.v * Math.max(0, 1 - Math.abs(x - p.x) / p.reach) ** 1.12), 0);
    const ridge = [];
    const bare = [];
    for (let x = 0; x <= w; x += STEP) {
      const f = form(x);
      const rough = (crag[0](x) - 0.5) * (7 + 20 * f) + (crag[1](x) - 0.5) * (3 + 8 * f);
      bare.push(f);
      ridge.push([x, Math.min(water - 2, base - f * rise - (swell(x) * 30 + rough) * scale)]);
    }

    // The side of each summit that faces away from the sun is in shade
    let shade = "";
    for (let k = 1; k < bare.length - 1; k++) {
      if (bare[k] < 0.3 || bare[k] < bare[k - 1] || bare[k] <= bare[k + 1]) continue;
      const away = ridge[k][0] > sun.x ? 1 : -1;
      let end = k;
      while (bare[end + away] < bare[end] && bare[end] > 0.04) end += away;
      const side = [];
      for (let j = k; j !== end + away; j += away) side.push(ridge[j]);
      const [x, y] = ridge[k];
      const [ex, ey] = ridge[end];
      const foot = Math.min(water, ey + 26 * scale);
      const rnd = random(k * 97 + i + 3);
      const back = [0.85, 0.66, 0.5, 0.32, 0.16].map((t, j) => [
        x + (ex - x) * (0.22 * t + (j % 2 ? -0.05 : 0.07) * (0.6 + rnd())),
        y + (foot - y) * t,
      ]);
      if (side.length > 9) shade += `M${line([...side, [x + (ex - x) * 0.62, ey + (foot - ey) * 0.35], [x + (ex - x) * 0.34, foot], ...back])}Z`;
    }
    return { ridge, shade, near };
  });
}

// ---------------------------------------------------------------- lake and shore

function glitter({ water, shore, scale }, sun) {
  const rnd = random(23);
  let out = "";
  for (let y = water + 4; y < shore + 6; y += 4.6 * scale) {
    const far = (y - water) / (shore - water);
    const width = (34 + 150 * far * (0.35 + 0.65 * rnd())) * scale + 14;
    const x = sun.x + (rnd() - 0.5) * 46 * far * scale - width / 2;
    out += `<rect class="glint" x="${n1(x)}" y="${n1(y)}" width="${n1(width)}" height="${n1(1.6 + 1.8 * far)}" rx="1.5" style="animation-duration:${n1(1.4 + rnd() * 2)}s;animation-delay:-${n1(rnd() * 3)}s"/>`;
  }
  return out;
}

function ripples({ w, water, shore }) {
  const rnd = random(41);
  return Array.from({ length: 34 }, () => {
    const far = rnd();
    const length = 30 + 130 * far * rnd();
    const y = water + 5 + far * (shore - water);
    return `M${n1(rnd() * w - length / 2)} ${n1(y)}h${n1(length)}`;
  }).join("");
}

function pines({ w, h, shore, scale }) {
  const rnd = random(77);
  const bank = noise(3, 170 * scale);
  const ground = (x) => shore + (14 - 34 * Math.abs(x / w - 0.5) ** 1.5 + (bank(x) - 0.5) * 14) * scale;
  let trees = "";
  for (let x = -6; x < w + 10; x += (5 + rnd() * 15) * scale) {
    const edge = Math.abs(x / w - 0.5) * 2;
    if (rnd() > 0.12 + edge ** 2 * 1.1) continue;
    const tall = (12 + 62 * edge ** 3 * (0.45 + 0.55 * rnd()) + 9 * rnd()) * scale;
    const y = ground(x) + 5;
    let right = "";
    let left = "";
    for (let tier = 1; tier <= 4; tier++) {
      const out = tall * 0.055 * tier + 1;
      const down = y - tall + (tall * tier) / 4;
      right += `L${n1(x + out)} ${n1(down)}L${n1(x + out * 0.45)} ${n1(down - 1)}`;
      left = `L${n1(x - out * 0.45)} ${n1(down - 1)}L${n1(x - out)} ${n1(down)}`.split("L").reverse().filter(Boolean).map((p) => `L${p}`).join("") + left;
    }
    trees += `M${n1(x)} ${n1(y - tall)}${right}${left}Z`;
  }
  const edge = [];
  for (let x = 0; x <= w; x += 20) edge.push([x, ground(x)]);
  return `<path d="${trees}M${line(edge)}V${h}H0Z"/>`;
}

// ---------------------------------------------------------------- the picture

const stops = (list) => list.map(([at, color, opacity = 1]) => `<stop offset="${at}" stop-color="${color}"${opacity < 1 ? ` stop-opacity="${opacity}"` : ""}/>`).join("");

function draw(layout, { totalContributions, weeks }) {
  const { w, h, margin, scale, water, shore } = layout;
  const best = weeks.flatMap((week) => week.contributionDays).reduce((a, b) => (b.contributionCount > a.contributionCount ? b : a));
  const count = totalContributions.toLocaleString("en-US");

  const first = lettering("MOHIT", margin, layout.name, w - margin * 2);
  const second = lettering("HADAP", margin, layout.name + first.height + 18 * scale, w - margin * 2);
  const { sun } = first;
  const range = mountains(layout, weeks, best, sun);

  // The skyline of the whole range, for the opening line of light
  const pulse = range[0].ridge.map(([x], k) => [x, Math.min(...range.map(({ ridge }) => ridge[k][1]))]);

  const rnd = random(9);
  const stars = Array.from({ length: 90 }, () => {
    const y = rnd() ** 1.4 * (water - 130);
    return `<circle cx="${n1(rnd() * w)}" cy="${n1(y)}" r="${n1(0.6 + rnd() ** 3 * 1.6)}" opacity="${n1(0.3 + rnd() * 0.7)}"/>`;
  }).join("");

  const around = (id, r, list) => `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${n1(sun.x)}" cy="${n1(sun.y)}" r="${n1(r)}">${stops(list)}</radialGradient>`;
  const defs = [
    `<linearGradient id="sky" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${water}">${stops(SKY)}</linearGradient>`,
    `<linearGradient id="dark" x1="0" y1="0" x2="0" y2="1">${stops([[0, "#050920"], [1, "#16275f"]])}</linearGradient>`,
    `<linearGradient id="lake" x1="0" y1="0" x2="0" y2="1">${stops([[0, "#5a5f97", 0.5], [0.45, "#5b5790", 0.35], [1, "#122455", 0.95]])}</linearGradient>`,
    `<linearGradient id="orange" x1="0" y1="0" x2="0" y2="1">${stops([[0, "#ffc64f"], [0.5, "#ff9a34"], [1, "#ff6427"]])}</linearGradient>`,
    around("halo", sun.r * 3.4, [[0, "#ffb45e", 0.85], [0.3, "#ff9d58", 0.62], [0.55, "#ff8a62", 0.24], [1, "#ff8a62", 0]]),
    around("glow", w * 0.8, [[0, "#ff9c6b", 0.42], [1, "#ff9c6b", 0]]),
    around("lit", w * 1.3, [[0, "#fff"], [0.8, "#fff"], [1, "#000"]]),
    around("letters", w, [[0, "#ffce6e"], [0.13, "#ffe3a6"], [0.3, "#fff3dc"], [1, "#fff0e6"]]),
    `<radialGradient id="rim" gradientUnits="userSpaceOnUse" cx="${n1(sun.x)}" cy="${water - 120}" r="${n1(w * 0.72)}">${stops([[0, "#fff0c0", 0.95], [0.5, "#ffc48a", 0.55], [1, "#ffb08a", 0.12]])}</radialGradient>`,
    `<linearGradient id="haze" x1="0" y1="0" x2="0" y2="1">${stops([[0.3, "#ff9f86", 0], [1, "#ff9f86", 0.5]])}</linearGradient>`,
    `<radialGradient id="mist">${stops([[0, MIST, 0.5], [0.5, MIST, 0.2], [1, MIST, 0]])}</radialGradient>`,
    `<mask id="reveal"><circle class="lit" cx="${n1(sun.x)}" cy="${n1(sun.y)}" r="${n1(w * 1.3)}" fill="url(#lit)"/></mask>`,
    `<clipPath id="frame"><rect width="${w}" height="${h}" rx="${n1(22 * scale)}"/></clipPath>`,
    `<clipPath id="surface"><rect y="${water}" width="${w}" height="${h - water}"/></clipPath>`,
    ...range.map(({ ridge }, i) => {
      const top = Math.min(...ridge.map(([, y]) => y));
      return (
        `<path id="r${i}" d="M${line(ridge)}L${w} ${water}H0Z"/>` +
        `<linearGradient id="g${i}" gradientUnits="userSpaceOnUse" x1="0" y1="${n1(top)}" x2="0" y2="${water}">` +
        `<stop offset=".25" stop-color="${RIDGES[i]}"/><stop offset="1" stop-color="${RIDGES[Math.max(0, i - 2)]}"/></linearGradient>` +
        `<linearGradient id="s${i}" gradientUnits="userSpaceOnUse" x1="0" y1="${n1(top)}" x2="0" y2="${n1(water - 14 * scale)}">${stops([[0, RIDGES[Math.min(6, i + 2)], 0.62], [1, RIDGES[Math.min(6, i + 2)], 0]])}</linearGradient>`
      );
    }),
  ].join("\n");

  // Nearer ridges travel further as the camera settles, and wake up later
  const ridges = range
    .map(({ ridge, shade, near }, i) => {
      const mist =
        i < 6
          ? `<ellipse class="mist" cx="${n1(w * ((0.17 + i * 0.37) % 1))}" cy="${n1(water - (1 - near) * 46 * scale)}" rx="${n1(w * 0.36)}" ry="${n1(30 * scale)}" fill="url(#mist)" style="animation-duration:${16 + i * 3}s;animation-delay:-${i * 4}s"/>`
          : "";
      return (
        `<g class="ridge" style="--drop:${n1((14 + 60 * near) * scale)}px"><use href="#r${i}" fill="url(#g${i})"/>` +
        (shade && `<path d="${shade}" fill="url(#s${i})"/>`) +
        `<path d="M${line(ridge)}" fill="none" stroke="url(#rim)" stroke-width="${n1(1.1 + near * 0.7)}"/>` +
        `<use class="asleep" href="#r${i}" fill="${NIGHT}" style="animation-delay:${n1(RISE + 0.35 + near * 0.9)}s"/>${mist}</g>`
      );
    })
    .join("\n");

  const enter = (delay, body) => `<g class="in" style="animation-delay:${n1(LIT + delay)}s">${body}</g>`;
  const words = ({ y, size, lines }, [a, b], attributes) =>
    (lines === 1 ? [`${a} ${b}`] : [a, b]).map((text, i) => `<text x="${margin}" y="${n1(y + i * size * 1.32)}" font-size="${size}" ${attributes}>${text}</text>`).join("");
  const p = layout.projects;
  const projects = PROJECTS.map((project, i) => {
    const x = margin + (i % p.perRow) * ((w - margin * 2) / p.perRow);
    return `<text x="${n1(x)}" y="${n1(p.y + Math.floor(i / p.perRow) * p.size * 1.5)}" font-size="${p.size}" font-weight="600" fill="#ffb765">${project}</text>`;
  }).join("");
  const note = [`${count} contributions in the past year made this landscape.`, "Each ridge is a weekday, each peak a busy day."];

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-labelledby="title">
<title id="title">Mohit Hadap. ${TAGLINE.join(" ")} ${note[0]}</title>
<style>
text{font-family:"Avenir Next","Segoe UI Variable Display","Segoe UI",Inter,Roboto,"Helvetica Neue",sans-serif}
.night{opacity:0;animation:fade ${n1(DAWN * 0.95)}s ${RISE}s cubic-bezier(.4,0,.5,1) backwards}
.asleep{opacity:0;animation:fade 1.5s ease-in-out backwards}
.stars{opacity:0;animation:fade 1.5s ${n1(RISE + 0.5)}s ease-in backwards}
.sun{animation:rise ${DAWN}s ${RISE}s cubic-bezier(.33,.05,.15,1) backwards}
.light{mix-blend-mode:screen}
.red{opacity:0;animation:fade ${DAWN}s ${RISE}s ease-in backwards}
.halo{transform-origin:${n1(sun.x)}px ${n1(sun.y)}px;animation:breathe 7s ease-in-out infinite alternate}
.ridge{animation:settle ${n1(RISE + DAWN)}s cubic-bezier(.2,.6,.2,1) backwards}
.pulse{opacity:0;stroke-dasharray:.24 2;animation:pulse 1.9s ${PULSE}s cubic-bezier(.45,0,.4,1)}
.lit{transform-origin:${n1(sun.x)}px ${n1(sun.y)}px;animation:spread 1.9s ${n1(LIT)}s cubic-bezier(.4,0,.3,1) backwards}
.mist{animation:drift 18s ease-in-out infinite alternate}
.glint{fill:#ffd391;transform-box:fill-box;transform-origin:50% 50%;animation:glint 2s ease-in-out infinite alternate}
.lapping{animation:drift 9s ease-in-out infinite alternate}
.day{animation:in 1.6s ${n1(RISE + 0.9)}s ease-out backwards}
.in{animation:in .9s ease-out backwards}
@keyframes fade{from{opacity:1}to{opacity:0}}
@keyframes in{from{opacity:0}}
@keyframes rise{from{transform:translateY(${n1(water - sun.y + sun.r * 0.6)}px)}}
@keyframes settle{from{transform:translateY(var(--drop))}}
@keyframes spread{from{transform:scale(0)}}
@keyframes pulse{0%{opacity:0;stroke-dashoffset:.24}12%,80%{opacity:1}100%{opacity:0;stroke-dashoffset:-1}}
@keyframes breathe{from{transform:scale(1)}to{transform:scale(1.07)}}
@keyframes drift{from{transform:translateX(-26px)}to{transform:translateX(26px)}}
@keyframes glint{from{transform:scaleX(.35);opacity:.35}to{transform:scaleX(1);opacity:.95}}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<defs>
${defs}
</defs>
<g clip-path="url(#frame)">
<rect width="${w}" height="${water}" fill="url(#sky)"/>
<rect class="night" width="${w}" height="${water}" fill="url(#dark)"/>
<rect class="day light" width="${w}" height="${water}" fill="url(#glow)"/>
<g class="stars" fill="#fff">${stars}</g>
<g class="sun light"><circle class="halo" cx="${n1(sun.x)}" cy="${n1(sun.y)}" r="${n1(sun.r * 3.4)}" fill="url(#halo)"/></g>
<g class="sun"><circle cx="${n1(sun.x)}" cy="${n1(sun.y)}" r="${n1(sun.r)}" fill="url(#orange)"/><circle class="red" cx="${n1(sun.x)}" cy="${n1(sun.y)}" r="${n1(sun.r)}" fill="#ff4a2e"/></g>
<g mask="url(#reveal)"><g fill="url(#letters)" fill-rule="evenodd">${first.svg}${second.svg}</g><g fill="url(#haze)" fill-rule="evenodd">${second.svg}</g></g>
<g>
${ridges}
</g>
<path class="pulse" pathLength="1" d="M${line(pulse)}" fill="none" stroke="#ffd9a0" stroke-width="${n1(3 * scale)}" stroke-linecap="round"/>
<g clip-path="url(#surface)">
<rect y="${water}" width="${w}" height="${h - water}" fill="#f09a86"/>
<g transform="matrix(1 0 0 -.62 0 ${n1(water * 1.62)})" opacity=".85">${range.map((_, i) => `<use href="#r${i}" fill="url(#g${i})"/>`).join("")}</g>
<rect y="${water}" width="${w}" height="${shore - water + 20}" fill="url(#lake)"/>
<path class="lapping" d="${ripples(layout)}" stroke="#ffe0bd" stroke-width="1.2" stroke-linecap="round" opacity=".28"/>
<g class="day">${glitter(layout, sun)}</g>
<rect class="night" y="${water}" width="${w}" height="${h - water}" fill="#0b1437"/>
</g>
<g fill="${SHORE}">${pines(layout)}</g>
${enter(0.7, words(layout.tagline, TAGLINE, `font-weight="600" fill="${TEXT}"`))}
${enter(1, projects)}
${enter(1.3, words(layout.note, note, `fill="${SOFT}"`))}
</g>
</svg>
`;
}

const calendar = await loadCalendar(process.argv[2]);
mkdirSync("assets", { recursive: true });
writeFileSync("assets/intro.svg", draw(LAYOUTS.desktop, calendar));
writeFileSync("assets/intro-mobile.svg", draw(LAYOUTS.mobile, calendar));
console.log(`Drew intro from ${calendar.totalContributions} contributions`);
