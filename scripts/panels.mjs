// Draws every section under the intro as a panel on the same night blue, so the README
// reads as one continuous picture. Each panel has a desktop and a phone version.
import { readFileSync } from "node:fs";
import { mountains, line, SHORE, NIGHT, TEXT, SOFT } from "./intro.mjs";
import { skyline } from "./skyline.mjs";
import { LOGOS } from "./logos.mjs";
import { summarise, month, dayMonth } from "./calendar.mjs";

const ORANGE = "#ffb765";
const RAISED = "#14244f"; // chips and quiet squares
const LEVELS = { NONE: RAISED, FIRST_QUARTILE: "#4d62a8", SECOND_QUARTILE: "#a878a8", THIRD_QUARTILE: "#ee8d80", FOURTH_QUARTILE: "#ffc46b" };

const SIZES = [
  { name: "", w: 1200, m: 72, h2: 46, h3: 40, body: 24, small: 21, gap: 46, wide: true },
  { name: "-mobile", w: 720, m: 48, h2: 58, h3: 54, body: 37, small: 33, gap: 58, wide: false },
];

// ---------------------------------------------------------------- content

const ABOUT =
  "I'm a **Computer Science Engineering student and software developer** based in Nagpur, India, focused on building full-stack **TypeScript/React** applications, **Python/FastAPI** backends, and **AI-enabled civic-tech tools**.";

const SECURITY = [
  ["One trigger, five actions", "SMS with location, a live map, audio and video evidence, an automatic call, and location texts for contacts without data."],
  ["Five ways to raise it", "Hold SOS, use the watch button or a shake, say “HELP HELP HELP” to the watch, knock three times through a pocket, or miss a Safe Journey check-in."],
  ["Offline Voice SOS", "Runs entirely on the watch with Vosk, tuned on 276 street-noise recordings with zero false triggers."],
  ["Tamper-resistant evidence", "Chained SHA-256 fingerprints with a 24-hour deletion lock."],
  ["Self-maintaining setup", "The phone installs the watch app over Wi-Fi once, after which both apps update themselves."],
];
const TOUR = [180, 7, 7, 160, 7, 7, 150, 7, 7, 70, 70, 90, 100, 100, 180]; // frame times, in 1/100 s

const GITHUB = "https://github.com/mohithadap-dotcom";
const PROJECTS = [
  {
    id: "rakshak-ai", name: "Rakshak AI", field: "Emergency response", photo: [960, 540], href: `${GITHUB}/Emergency-Triage-Hospital-Command-System`,
    title: "Emergency Triage & Hospital Command System",
    text: "A multi-portal command platform connecting state operations teams, hospitals, and ambulances through live incidents, GIS, capacity coordination, AI-assisted triage, and disaster workflows.",
    tools: "React 19, TypeScript, Express, Supabase, Gemini",
  },
  {
    id: "taskey", name: "Taskey-Harness", field: "Agentic AI", photo: [960, 600], href: `${GITHUB}/Taskey-Harness`,
    title: "Desktop AI Agent for Windows",
    text: "Describe a goal in plain language and Taskey plans it, then works through it on your desktop, in Chrome, or in Gmail. By default, risky actions wait for your approval. Built in a team with **AtharvaLakhe** and **Sanskar-Dwivedi**.",
    tools: "Python 3.12, React 19, TypeScript, Gemini, Playwright",
  },
  {
    id: "carbonledger", name: "CarbonLedger", field: "Climate tech", photo: [960, 510], href: `${GITHUB}/CarbonLedger`,
    title: "Carbon Credit Marketplace & MRV Platform",
    text: "A live registry for emissions monitoring, report verification, carbon-credit issuance, trading, and retirement, backed by a tamper-evident SHA-256 hash chain and real-time Server-Sent Events.",
    tools: "React 19, TypeScript, Node.js, SSE, Groq",
  },
  {
    id: "vehicle-detection", name: "Raspberry Pi Vehicle Detection", field: "Edge AI", photo: [960, 540], href: `${GITHUB}/Rasberi-pi-vehicles-detection`,
    title: "Real-time YOLOv8 Multi-Object Tracking",
    text: "A lightweight camera pipeline that tracks cars, motorcycles, buses, and trucks with Raspberry Pi CSI-camera support and an automatic USB-webcam fallback.",
    tools: "Python, YOLOv8, OpenCV, Picamera2, Raspberry Pi",
  },
  {
    id: "nagarnetra", name: "NagarNetra", field: "Civic tech", photo: [960, 600], href: `${GITHUB}/Nagar-Netra-New`,
    title: "AI-Powered Civic Road Accountability",
    text: "A pothole-reporting workflow that transforms road photos into severity assessments, evidence records, RTI-style complaints, live map entries, contractor accountability, and repair verification.",
    tools: "Next.js 15, FastAPI, YOLOv8, Gemini, Supabase",
  },
];

const ACHIEVEMENTS = [
  ["Hackathon Winner (2x)", "Two-time 3rd Place Hackathon Winner, demonstrating rapid prototyping and team collaboration under pressure."],
  ["AI-Assisted Product Prototyping", "Strong track record of shipping AI-enabled civic-tech and geospatial products in hackathon timeframes."],
  ["Ongoing B.Tech, CSE", "Pursuing Computer Science Engineering at YCCE, Nagpur. Expected graduation: 2029."],
];

const TOOLS = [
  ["Languages", ["TypeScript", "JavaScript", "Python", "C", "C++"]],
  ["Frontend", ["React", "Next.js", "Vite", "Tailwind"]],
  ["Backend & databases", ["FastAPI", "Node.js", "Express", "PostgreSQL", "Supabase"]],
  ["Cloud, DevOps & tooling", ["Docker", "Vercel", "Git", "GitHub", "GitHub Actions", "Postman", "VS Code", "Railway"]],
  ["IoT & embedded", ["Arduino", "Raspberry Pi"]],
];

// ---------------------------------------------------------------- setting text

const n1 = (v) => Number(v.toFixed(1));
const escape = (s) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;");

/** Roughly how wide text is. Errs wide, because the font depends on the visitor's device. */
function measure(text, size, weight = 400) {
  let em = 0;
  for (const c of text) em += /[iljtfr.,:;'|!()\- ]/.test(c) ? 0.31 : /[mwMW@%]/.test(c) ? 0.87 : /[A-Z0-9&+]/.test(c) ? 0.65 : 0.55;
  return em * size * (weight > 500 ? 1.05 : 1);
}

/** Breaks text into lines. **Double stars** mark strong words. */
function wrap(text, width, size, weight) {
  const lines = [[]];
  let used = 0;
  let strong = false;
  for (const raw of text.split(" ")) {
    const opens = raw.includes("**") && !strong;
    const word = raw.replaceAll("**", "");
    if (opens) strong = true;
    const wide = measure(word, size, strong ? 700 : weight);
    if (used && used + wide > width) {
      lines.push([]);
      used = 0;
    }
    lines.at(-1).push([word, strong]);
    used += wide + size * 0.27;
    if ((opens ? raw.replace("**", "") : raw).includes("**")) strong = false;
  }
  return lines;
}

/** A column that text and pictures are added to from the top down. */
function column(x, y, width) {
  const out = [];
  return {
    get y() { return y; },
    get svg() { return out.join("\n"); },
    space(v) { y += v; return this; },
    add(svg, height = 0) { out.push(svg); y += height; return this; },
    text(text, { size, weight = 400, fill = SOFT, lead = 1.45 }) {
      for (const words of wrap(text, width, size, weight)) {
        const runs = [];
        for (const [word, strong] of words) {
          if (runs.length && runs.at(-1)[1] === strong) runs.at(-1)[0] += ` ${word}`;
          else runs.push([word, strong]);
        }
        const body = runs.map(([t, strong], i) => {
          const s = escape(t) + (i < runs.length - 1 ? " " : "");
          return strong ? `<tspan font-weight="600" fill="${TEXT}">${s}</tspan>` : s;
        }).join("");
        out.push(`<text x="${n1(x)}" y="${n1(y + size * (lead / 2 + 0.36))}" font-size="${size}" font-weight="${weight}" fill="${fill}">${body}</text>`);
        y += size * lead;
      }
      return this;
    },
  };
}

const heading = (col, text, { h2 }) => col.text(text, { size: h2, weight: 700, fill: TEXT, lead: 1.2 });

/** The rect runs past the edges so that no hairline shows where two panels meet. */
const page = ({ w }, h, title, body, { css = "", defs = "", fill = SHORE } = {}) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${Math.round(h)}" width="${w}" height="${Math.round(h)}" role="img" aria-labelledby="title">
<title id="title">${escape(title)}</title>
<style>
text{font-family:"Avenir Next","Segoe UI Variable Display","Segoe UI",Inter,Roboto,"Helvetica Neue",sans-serif}
${css}
@media (prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
${defs && `<defs>${defs}</defs>`}
<rect x="-9" y="-9" width="${w + 18}" height="${Math.round(h) + 18}" fill="${fill}"/>
${body}
</svg>
`;

const photo = (name) => `data:image/jpeg;base64,${readFileSync(`assets/photos/${name}.jpg`).toString("base64")}`;
const picture = (name, x, y, w, h, r = 14) => ({
  defs: `<clipPath id="${name}"><rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" rx="${r}"/></clipPath>`,
  svg: `<image href="${photo(name)}" x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${name})"/>`,
});

// ---------------------------------------------------------------- panels

function about(s) {
  const col = column(s.m, s.gap, s.w - s.m * 2);
  heading(col, "About me", s).space(14).text(ABOUT, { size: s.body * 1.16, lead: 1.5 });
  return page(s, col.y + s.gap, "About me", col.svg);
}

function security(s) {
  const width = s.w - s.m * 2;
  const col = column(s.m, s.gap, width);
  heading(col, "Latest: Security4Her", s)
    .space(12)
    .text("A women's safety system for Android and Wear OS.", { size: s.body * 1.16, weight: 600, fill: TEXT })
    .text("One press, one knock, or three words, and help is on its way. Built with team **OBSIDIAN**.", { size: s.body })
    .space(26);
  const hero = picture("security4her", s.m, col.y, width, width * 0.525);
  col.add(hero.svg, width * 0.525).space(s.wide ? 48 : 44);

  // The app tour is a strip of frames that steps sideways behind a phone-shaped window
  const tour = { w: s.wide ? 290 : 330, x: s.wide ? s.m : (s.w - 330) / 2, y: col.y };
  tour.h = (tour.w * 707) / 340;
  const total = TOUR.reduce((a, b) => a + b);
  let at = 0;
  const steps = TOUR.map((time, i) => {
    const from = n1((at / total) * 1000) / 10;
    at += time;
    return `${from.toFixed(2)}%{transform:translateX(${n1(-i * tour.w)}px)}`;
  }).join("");
  const strip = `<g clip-path="url(#phone)"><image class="tour" href="${photo("security4her-tour")}" x="${tour.x}" y="${n1(tour.y)}" width="${tour.w * TOUR.length}" height="${n1(tour.h)}" preserveAspectRatio="none"/></g>`;

  const points = s.wide ? column(s.m + tour.w + 58, tour.y, width - tour.w - 58) : column(s.m, tour.y + tour.h + 40, width);
  for (const [title, text] of SECURITY) points.text(title, { size: s.body * 1.06, weight: 600, fill: TEXT }).text(text, { size: s.small, lead: 1.42 }).space(s.wide ? 13 : 20);
  points.space(6).text("Install from security4her.vercel.app", { size: s.body * 1.06, weight: 600, fill: ORANGE }).text("Kotlin, Wear OS, version 1.0.0", { size: s.small });
  const bottom = Math.max(points.y, s.wide ? tour.y + tour.h : 0);
  return page(s, bottom + s.gap, "Latest: Security4Her, a women's safety system for Android and Wear OS", `${col.svg}\n${strip}\n${points.svg}`, {
    css: `.tour{animation:tour ${total / 100}s step-end infinite}\n@keyframes tour{${steps}}`,
    defs: `${hero.defs}<clipPath id="phone"><rect x="${tour.x}" y="${n1(tour.y)}" width="${tour.w}" height="${n1(tour.h)}" rx="26"/></clipPath>`,
  });
}

function featured(s) {
  const col = column(s.m, s.gap, s.w - s.m * 2);
  heading(col, "Featured projects", s).space(12).text("My strongest recent work across AI and computer vision, full-stack systems, and real-world impact.", { size: s.wide ? s.small : s.body });
  return page(s, col.y + (s.wide ? 14 : 20), "Featured projects", col.svg);
}

function project(s, p, i) {
  const width = s.w - s.m * 2;
  const pw = s.wide ? 500 : width;
  const ph = (pw * p.photo[1]) / p.photo[0];
  const pad = s.wide ? 34 : 30;
  const words = (x, y) =>
    column(x, y, s.wide ? width - pw - 56 : width)
      .text(`0${i + 1}   ${p.field}`, { size: s.small, fill: SOFT })
      .text(p.name, { size: p.name.length > 20 && s.wide ? s.h3 * 0.82 : s.h3, weight: 700, fill: ORANGE, lead: 1.24 })
      .text(p.title, { size: s.body, weight: 600, fill: TEXT })
      .space(6)
      .text(p.text, { size: s.small, lead: 1.46 })
      .space(8)
      .text(p.tools, { size: s.small * 0.92, fill: TEXT })
      .space(6)
      .text("View on GitHub", { size: s.small, weight: 600, fill: ORANGE });
  const right = i % 2 === 1; // pictures alternate sides
  const tx = s.wide && !right ? s.m + pw + 56 : s.m;
  let col = words(tx, 0);
  const h = s.wide ? Math.max(ph, col.y) + pad * 2 : ph + col.y + 24 + pad * 2;
  col = words(tx, s.wide ? (h - col.y) / 2 : pad + ph + 24);
  const pic = picture(p.id, s.wide && right ? s.w - s.m - pw : s.m, s.wide ? (h - ph) / 2 : pad, pw, ph);
  return page(s, h, `${p.name}: ${p.title}`, `${pic.svg}\n${col.svg}`, { defs: pic.defs });
}

function browse(s) {
  const h = s.wide ? 120 : 130;
  const w = s.wide ? 360 : 500;
  const bh = s.wide ? 60 : 70;
  return page(s, h, "Browse all repositories",
    `<rect x="${(s.w - w) / 2}" y="14" width="${w}" height="${bh}" rx="${bh / 2}" fill="none" stroke="${ORANGE}" stroke-width="2"/>
<text x="${s.w / 2}" y="${14 + bh / 2 + s.body * 0.35}" font-size="${s.body}" font-weight="600" fill="${ORANGE}" text-anchor="middle">Browse all repositories</text>`);
}

function achievements(s) {
  const head = heading(column(s.m, s.gap, s.w - s.m * 2), "Achievements", s).space(20);
  const gap = 48;
  const each = s.wide ? (s.w - s.m * 2 - gap * 2) / 3 : s.w - s.m * 2;
  let y = head.y;
  let bottom = y;
  const parts = ACHIEVEMENTS.map(([title, text], i) => {
    const col = column(s.m + (s.wide ? i * (each + gap) : 0), y, each)
      .text(title, { size: s.body * 1.04, weight: 600, fill: ORANGE, lead: 1.3 }).space(6).text(text, { size: s.small });
    if (!s.wide) y = col.y + 26;
    bottom = Math.max(bottom, col.y);
    return col.svg;
  });
  return page(s, bottom + s.gap, "Achievements", [head.svg, ...parts].join("\n"));
}

function stats(s, { calendar, followers, repositories }) {
  const { weeks, totalContributions } = calendar;
  const { longest, current } = summarise(weeks);
  const width = s.w - s.m * 2;
  const head = heading(column(s.m, s.gap, width), "GitHub stats", s).space(16);
  const span = ({ length, from, to }) => (length > 1 ? `${dayMonth(from)} to ${dayMonth(to)}` : length ? dayMonth(from) : "");
  const figures = [
    [totalContributions, "contributions", "in the past year"],
    [current.length, current.length === 1 ? "day, current streak" : "days, current streak", span(current)],
    [longest.length, longest.length === 1 ? "day, longest streak" : "days, longest streak", span(longest)],
    [repositories, "public repositories", ""],
    [followers, "followers", ""],
  ];
  const cols = s.wide ? 5 : 2;
  const cell = width / cols;
  const big = s.wide ? 58 : 66;
  const row = big * 1.1 + s.small * 2.9 + 20;
  const numbers = figures.map(([value, label, note], i) => {
    const x = s.m + (i % cols) * cell;
    const y = head.y + Math.floor(i / cols) * row + big;
    return `<text x="${n1(x)}" y="${n1(y)}" font-size="${big}" font-weight="700" fill="${ORANGE}">${value.toLocaleString("en-US")}</text>` +
      `<text x="${n1(x)}" y="${n1(y + s.small * 1.5)}" font-size="${s.small * 0.95}" fill="${TEXT}">${label}</text>` +
      `<text x="${n1(x)}" y="${n1(y + s.small * 2.75)}" font-size="${s.small * 0.88}" fill="${SOFT}">${note}</text>`;
  }).join("\n");

  // The calendar, in two halves on a phone
  let y = head.y + Math.ceil(figures.length / cols) * row + (s.wide ? 26 : 34);
  const per = s.wide ? weeks.length : Math.ceil(weeks.length / 2);
  const pitch = width / per;
  let squares = "";
  for (let start = 0; start < weeks.length; start += per) {
    let shown = "";
    weeks.slice(start, start + per).forEach((week, k) => {
      const name = month(week.contributionDays[0].date, "short");
      if (name !== shown && (k > 0 || week.contributionDays[0].date.slice(8) < "15") && k < per - 1) {
        squares += `<text x="${n1(s.m + k * pitch)}" y="${n1(y - 10)}" font-size="${n1(s.small * 0.82)}" fill="${SOFT}">${name}</text>`;
      }
      shown = name;
      for (const day of week.contributionDays) {
        squares += `<rect x="${n1(s.m + k * pitch)}" y="${n1(y + day.weekday * pitch)}" width="${n1(pitch * 0.8)}" height="${n1(pitch * 0.8)}" rx="${n1(pitch * 0.2)}" fill="${LEVELS[day.contributionLevel]}"/>`;
      }
    });
    y += pitch * 7 + 44;
  }
  return page(s, y - 44 + s.gap, `GitHub stats: ${totalContributions} contributions in the past year`, `${head.svg}\n${numbers}\n${squares}`);
}

function city(s, { calendar }) {
  const col = heading(column(s.m, s.gap, s.w - s.m * 2), "Contribution skyline", s).space(20);
  const drawing = skyline(calendar, s.wide ? 1 : 1.6);
  const scale = (s.w - s.m * 2) / drawing.width;
  return page(s, col.y + drawing.height * scale + s.gap * 0.6, `Contribution skyline. ${drawing.title}`,
    `${col.svg}\n<g transform="translate(${s.m} ${n1(col.y)}) scale(${scale.toFixed(4)})">${drawing.svg}</g>`, { css: drawing.css });
}

function tools(s) {
  const col = heading(column(s.m, s.gap, s.w - s.m * 2), "Languages & tools", s).space(26);
  let { y } = col;
  const size = s.wide ? 22 : 27;
  const ch = size * 2.15;
  const logo = size * 1.3;
  const left = s.wide ? s.m + 300 : s.m;
  let out = "";
  for (const [group, items] of TOOLS) {
    out += `<text x="${s.m}" y="${n1(y + (s.wide ? ch / 2 + size * 0.35 : size))}" font-size="${size}" fill="${SOFT}">${escape(group)}</text>`;
    if (!s.wide) y += size * 1.7;
    let x = left;
    for (const name of items) {
      const width = measure(name, size, 600) + logo + size * 1.7;
      if (x + width > s.w - s.m) {
        x = left;
        y += ch + 12;
      }
      out += `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(width)}" height="${n1(ch)}" rx="${n1(ch / 2)}" fill="${RAISED}"/>` +
        `<svg x="${n1(x + size * 0.7)}" y="${n1(y + (ch - logo) / 2)}" width="${n1(logo)}" height="${n1(logo)}" viewBox="0 0 128 128" fill="${TEXT}">${LOGOS[name]}</svg>` +
        `<text x="${n1(x + logo + size * 1.1)}" y="${n1(y + ch / 2 + size * 0.35)}" font-size="${size}" font-weight="600" fill="${TEXT}">${name}</text>`;
      x += width + 12;
    }
    y += ch + (s.wide ? 22 : 32);
  }
  return page(s, y + s.gap * 0.5, "Languages and tools", `${col.svg}\n${out}`);
}

/** The day ends where it began: the same mountains, at night. */
function night(s, { calendar: { weeks } }) {
  const scale = s.wide ? 1 : 0.8;
  const h = s.wide ? 470 : 430;
  const moon = { x: s.w * 0.79, y: h * (s.wide ? 0.38 : 0.47), r: 44 * scale };
  const { best } = summarise(weeks);
  const range = mountains({ w: s.w, water: h, scale }, weeks, best, moon);
  const shades = ["#2b4384", "#253a76", "#1f3168", "#19295a", "#13204b", "#0d173b", NIGHT];
  let seed = 19;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const spots = Array.from({ length: 80 }, () => [rnd() * s.w, 60 + rnd() * (h - 200)])
    .filter(([x, y]) => Math.hypot(x - moon.x, y - moon.y) > moon.r * 1.5 && (x > s.m + s.h2 * 9 || y > s.gap + s.h2 * 1.5));
  const stars = spots.map(([x, y]) =>
    `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(0.7 + rnd() ** 3 * 1.7)}" opacity="${n1(0.3 + rnd() * 0.6)}"${rnd() > 0.7 ? ` class="twinkle" style="animation-delay:-${n1(rnd() * 5)}s"` : ""}/>`).join("");
  const col = heading(column(s.m, s.gap, s.w - s.m * 2), "Connect with me", s);
  return page(s, h, "Connect with me",
    `<rect y="40" width="${s.w}" height="${h - 31}" fill="url(#dusk)"/>
<g fill="#fff">${stars}</g>
<circle cx="${n1(moon.x)}" cy="${n1(moon.y)}" r="${n1(moon.r * 3.6)}" fill="url(#shine)"/><path d="M${n1(moon.x + moon.r * 0.5)} ${n1(moon.y - moon.r * 0.87)}A${moon.r} ${moon.r} 0 1 0 ${n1(moon.x + moon.r * 0.87)} ${n1(moon.y + moon.r * 0.5)}A${n1(moon.r * 0.86)} ${n1(moon.r * 0.86)} 0 0 1 ${n1(moon.x + moon.r * 0.5)} ${n1(moon.y - moon.r * 0.87)}Z" fill="${TEXT}"/>
${range.map(({ ridge }, i) => `<path d="M-9 ${n1(ridge[0][1])}L${line(ridge)}L${s.w + 9} ${n1(ridge.at(-1)[1])}V${h + 9}H-9Z" fill="${shades[i]}"/>`).join("\n")}
${col.svg}`,
    {
      css: `.twinkle{animation:twinkle 3s ease-in-out infinite alternate}\n@keyframes twinkle{to{opacity:.15}}`,
      defs: `<linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SHORE}"/><stop offset="1" stop-color="#2c4488"/></linearGradient><radialGradient id="shine"><stop offset="0" stop-color="${TEXT}" stop-opacity=".22"/><stop offset="1" stop-color="${TEXT}" stop-opacity="0"/></radialGradient>`,
    });
}

/** An envelope on a tile the same shape as the LinkedIn logo. */
const ENVELOPE = `<rect x="3" y="3" width="122" height="122" rx="9" fill="${ORANGE}"/><path d="M30 38H98A6 6 0 0 1 104 44V84A6 6 0 0 1 98 90H30A6 6 0 0 1 24 84V44A6 6 0 0 1 30 38ZM26 42L64 70L102 42" fill="none" stroke="${NIGHT}" stroke-width="8" stroke-linejoin="round"/>`;

/** Half-width links under the night scene; the outer corners close the whole picture. */
function link(s, text, icon, side) {
  const w = s.w / 2;
  const h = s.wide ? 130 : 140;
  const r = s.wide ? 22 : 18;
  const shape = side === "left" ? `M-9 -9H${w + 9}V${h}H${r}A${r} ${r} 0 0 1 0 ${h - r}V-9Z` : `M-9 -9H${w}V${h - r}A${r} ${r} 0 0 1 ${w - r} ${h}H-9Z`;
  const size = s.wide ? 34 : 40;
  const tile = size * 1.2;
  const x = side === "left" ? s.m : 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${text}"><path d="${shape}" fill="${NIGHT}"/><svg x="${x}" y="${n1(h / 2 - size * 0.15 - tile / 2)}" width="${n1(tile)}" height="${n1(tile)}" viewBox="0 0 128 128">${icon}</svg><text x="${n1(x + tile + size * 0.45)}" y="${h / 2 + size * 0.2}" font-size="${size}" font-weight="600" fill="${ORANGE}" font-family="Avenir Next,Segoe UI Variable Display,Segoe UI,Inter,Roboto,Helvetica Neue,sans-serif">${text}</text></svg>
`;
}

/** Every panel as [file name, svg]. */
export function drawPanels(profile) {
  return SIZES.flatMap((s) =>
    Object.entries({
      about: about(s),
      security4her: security(s),
      featured: featured(s),
      ...Object.fromEntries(PROJECTS.map((p, i) => [p.id, project(s, p, i)])),
      browse: browse(s),
      achievements: achievements(s),
      stats: stats(s, profile),
      skyline: city(s, profile),
      tools: tools(s),
      connect: night(s, profile),
      linkedin: link(s, "LinkedIn", LOGOS.LinkedIn, "left"),
      email: link(s, "Email", ENVELOPE, "right"),
    }).map(([name, svg]) => [`${name}${s.name}.svg`, svg]),
  );
}
