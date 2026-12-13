// Renders the watercolor brand art (mountain ranges) to transparent WebP files.
// The art is authored as SVG with watercolor filters, then rasterized once so
// visitors' phones never have to compute expensive SVG filters.
//
// Usage: node scripts/art/render-art.mjs   (requires Playwright + Python Pillow)
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const OUT = path.resolve("public/art");
mkdirSync(OUT, { recursive: true });

// Seeded random so the art is identical on every render.
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Build a craggy ridgeline: key points (valleys and peaks) refined by
 * midpoint displacement so slopes read as rock rather than geometry.
 */
function ridge({ width, base, peaks, seed, rough = 0.32 }) {
  const r = rng(seed);
  const sorted = [...peaks].sort((a, b) => a.x - b.x);
  const key = [[-40, base + 20]];
  sorted.forEach((p, i) => {
    const next = sorted[i + 1];
    key.push([p.x, base - p.h]);
    if (next) {
      // valley between two peaks, as deep as the slopes allow
      const vx = (p.x * next.h + next.x * p.h) / (p.h + next.h);
      const vh = Math.max(Math.min(p.h - p.r * (vx - p.x), next.h - next.l * (next.x - vx)), 0);
      key.push([vx, base - vh * (0.85 + r() * 0.2)]);
    }
  });
  key.push([width + 40, base + 20]);
  let pts = key;
  for (let pass = 0; pass < 7; pass++) {
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      const len = Math.hypot(x1 - x0, y1 - y0);
      if (len > 6) {
        const mx = (x0 + x1) / 2 + (r() - 0.5) * len * 0.12;
        const my = (y0 + y1) / 2 + (r() - 0.5) * len * rough;
        out.push([mx, my]);
      }
      out.push(pts[i]);
    }
    pts = out;
  }
  return pts;
}

const toPath = (pts, width, bottom) =>
  `M-40 ${bottom + 120} ` + pts.map(([x, y]) => `L${x.toFixed(1)} ${y.toFixed(1)}`).join(" ") + ` L${width + 40} ${bottom + 120} Z`;

/** A jagged line from a to b (midpoint displacement), for gullies. */
function jagLine(a, b, r, amt = 0.18, passes = 5) {
  let pts = [a, b];
  for (let p = 0; p < passes; p++) {
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      const len = Math.hypot(x1 - x0, y1 - y0);
      out.push([(x0 + x1) / 2 + (r() - 0.5) * len * amt, (y0 + y1) / 2 + (r() - 0.5) * len * amt * 0.4]);
      out.push(pts[i]);
    }
    pts = out;
  }
  return pts;
}

/**
 * Shadow faces: from each apex, a gully runs down and slightly right; the
 * area to its right (clipped to the range) is the shaded face, as in the
 * board's art. Secondary gullies add rock structure.
 */
function facets(peaks, base, seed, width) {
  const r = rng(seed);
  return peaks.map((p) => {
    const apex = [p.x, base - p.h + 1];
    const foot = [p.x + p.h * (0.18 + r() * 0.12), base + 40];
    const gully = jagLine(apex, foot, r, 0.22);
    const far = [p.x + p.h * 2.2, base + 40];
    return `M${gully.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L")} L${far[0]} ${far[1]} L${far[0]} ${apex[1] - 40} L${apex[0]} ${apex[1] - 40} Z`;
  }).join(" ");
}

/**
 * Snow on the lit (left) faces: a few thin, tapering couloirs fanning down
 * from each summit, like the white streaks in the board's mountains.
 */
function highlights(peaks, base, seed) {
  const r = rng(seed);
  const out = [];
  peaks.forEach((p) => {
    const ax = p.x, ay = base - p.h;
    const n = p.h > 200 ? 4 : 3;
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      const start = [ax - 2 - t * p.h * 0.1, ay + 3 + t * p.h * 0.08];
      const len = p.h * (0.55 - t * 0.25) * (0.8 + r() * 0.4);
      const ang = 1.1 + t * 0.45 + (r() - 0.5) * 0.12; // radians below horizontal, leaning left
      const end = [start[0] - Math.cos(ang) * len, start[1] + Math.sin(ang) * len];
      const w = 3 + p.h * 0.022 * (1 - t * 0.4);
      const a = jagLine(start, end, r, 0.25, 4);
      const b = jagLine([end[0] + 1, end[1] - 2], [start[0] + w, start[1] + w * 0.6], r, 0.25, 4);
      out.push(`M${[...a, ...b].map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L")} Z`);
    }
  });
  return out.join(" ");
}

const defs = (id, opts = {}) => `
  <filter id="wc-${id}" x="-5%" y="-10%" width="110%" height="140%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="${opts.edge ?? 0.018}" numOctaves="3" seed="${opts.seed ?? 3}" result="warp"/>
    <feDisplacementMap in="SourceGraphic" in2="warp" scale="${opts.warp ?? 10}" xChannelSelector="R" yChannelSelector="G" result="shape"/>
    <feGaussianBlur in="shape" stdDeviation="${opts.soft ?? 0.9}" result="soft"/>
    <!-- pooled pigment at the edges -->
    <feMorphology in="soft" operator="erode" radius="2.2" result="inner"/>
    <feComposite in="soft" in2="inner" operator="out" result="edge"/>
    <feColorMatrix in="edge" type="matrix" values="1 0 0 0 -0.08  0 1 0 0 -0.08  0 0 1 0 -0.05  0 0 0 0.55 0" result="edgeDark"/>
    <!-- granulation -->
    <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="${(opts.seed ?? 3) + 7}" result="grain"/>
    <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.35 1.08" result="grainA"/>
    <feComposite in="soft" in2="grainA" operator="in" result="grained"/>
    <!-- broad pigment blooms -->
    <feTurbulence type="fractalNoise" baseFrequency="0.008 0.011" numOctaves="2" seed="${(opts.seed ?? 3) + 13}" result="bloom"/>
    <feColorMatrix in="bloom" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.55 1.18" result="bloomA"/>
    <feComposite in="grained" in2="bloomA" operator="in" result="bloomed"/>
    <feMerge><feMergeNode in="bloomed"/><feMergeNode in="edgeDark"/></feMerge>
  </filter>`;

const fade = (id, top, bottom, stops) => `
  <linearGradient id="${id}" x1="0" y1="${top}" x2="0" y2="${bottom}" gradientUnits="userSpaceOnUse">
    ${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join("")}
  </linearGradient>`;

/** A full mountain range scene. */
function range({ width, height, base, layers, seed, fadeSides = 0 }) {
  let body = "", d = "";
  if (fadeSides) {
    d += `<linearGradient id="hx" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="${fadeSides}" stop-color="#fff"/><stop offset="${1 - fadeSides}" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <mask id="mx" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}"><rect width="${width}" height="${height}" fill="url(#hx)"/></mask>`;
  }
  layers.forEach((L, i) => {
    const b = L.base ?? base;
    const pts = ridge({ width, base: b, peaks: L.peaks, seed: seed + i * 11, rough: L.rough ?? 0.3 });
    const top = b - Math.max(...L.peaks.map((p) => p.h));
    const shape = toPath(pts, width, height);
    d += defs(`${i}`, { seed: seed + i, warp: L.warp ?? 6, soft: L.soft ?? 0.7 });
    d += fade(`f${i}`, top, b + (L.tail ?? 40), L.stops);
    d += fade(`s${i}`, top, b, [[0, "#1C4570", L.shadowA ?? 0.6], [0.5, "#2D5C8A", (L.shadowA ?? 0.6) * 0.55], [1, "#4F7FAD", 0]]);
    d += fade(`h${i}`, top, b, [[0, "#FFFFFF", 0.92], [0.45, "#F4F7FA", 0.55], [0.85, "#E4ECF3", 0]]);
    d += `<clipPath id="c${i}"><path d="${shape}"/></clipPath>`;
    body += `<g filter="url(#wc-${i})">
      <path d="${shape}" fill="url(#f${i})"/>
      ${L.facets ? `<g clip-path="url(#c${i})"><path d="${facets(L.peaks, b, seed + i, width)}" fill="url(#s${i})"/>
      <path d="${highlights(L.peaks, b, seed + i * 5)}" fill="url(#h${i})"/></g>` : ""}
    </g>`;
  });
  if (fadeSides) body = `<g mask="url(#mx)">${body}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs>${d}</defs>${body}</svg>`;
}

const blueStops = (a = 1) => [
  [0, "#3A6A9A", 1 * a],
  [0.28, "#628EB3", 0.95 * a],
  [0.66, "#A6BCD2", 0.55 * a],
  [1, "#C9D7E5", 0],
];

/**
 * A single loaded-brush stroke of powder-blue watercolor, as behind the
 * tagline and motto on the board: an even wash with pigment pooled along
 * its edges and a soft horizontal brush texture.
 */
function swash({ width, height, seed }) {
  const r = rng(seed);
  const cy = height / 2;
  const blob = (half, x0, x1, power, wobble) => {
    const top = [], bot = [];
    for (let i = 0; i <= 48; i++) {
      const t = i / 48, x = x0 + t * (x1 - x0);
      const env = Math.pow(Math.sin(Math.PI * t), power);
      const tilt = (t - 0.5) * -10; // slight upward drift, like a hand-drawn stroke
      top.push([x, cy + tilt - half * env * (1 - r() * wobble)]);
      bot.push([x, cy + tilt + half * env * (1 - r() * wobble)]);
    }
    const pts = [...top, ...bot.reverse()];
    return `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L")} Z`;
  };
  const body = blob(height * 0.3, width * 0.03, width * 0.97, 0.3, 0.05);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs>
    <linearGradient id="sw" x1="0" y1="0" x2="1" y2="0.3">
      <stop offset="0" stop-color="#9AB3CD"/><stop offset="0.5" stop-color="#B2C6DA"/><stop offset="1" stop-color="#A2B9D1"/>
    </linearGradient>
    <filter id="wash" x="-5%" y="-30%" width="110%" height="160%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.016" numOctaves="3" seed="${seed}" result="warp"/>
      <feDisplacementMap in="SourceGraphic" in2="warp" scale="16" xChannelSelector="R" yChannelSelector="G" result="shape"/>
      <feGaussianBlur in="shape" stdDeviation="0.8" result="soft"/>
      <!-- soft horizontal brush texture, never fully transparent -->
      <feTurbulence type="fractalNoise" baseFrequency="0.004 0.06" numOctaves="3" seed="${seed + 3}" result="streak"/>
      <feColorMatrix in="streak" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.9 1.25" result="streakA"/>
      <feComposite in="soft" in2="streakA" operator="in" result="textured"/>
      <!-- broad blooms -->
      <feTurbulence type="fractalNoise" baseFrequency="0.007 0.018" numOctaves="2" seed="${seed + 5}" result="bloom"/>
      <feColorMatrix in="bloom" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.5 1.12" result="bloomA"/>
      <feComposite in="textured" in2="bloomA" operator="in" result="bloomed"/>
      <!-- pigment pooled at the edge -->
      <feMorphology in="soft" operator="erode" radius="2.4" result="inner"/>
      <feComposite in="soft" in2="inner" operator="out" result="rim"/>
      <feColorMatrix in="rim" type="matrix" values="0.78 0 0 0 0  0 0.84 0 0 0  0 0 0.9 0 0  0 0 0 0.55 0" result="rimDark"/>
      <feMerge><feMergeNode in="bloomed"/><feMergeNode in="rimDark"/></feMerge>
    </filter>
  </defs>
  <path d="${body}" fill="url(#sw)" fill-opacity="0.72" filter="url(#wash)"/>
  </svg>`;
}

const scenes = {
  // Wide hero panorama: one commanding central peak (the board's composition)
  // flanked by receding ranges. Every layer fades out before the bottom edge.
  "mountains-panorama": range({
    width: 2400, height: 640, base: 540, seed: 41,
    layers: [
      { base: 480, warp: 10, soft: 1.3, tail: 110, rough: 0.25,
        stops: [[0, "#A6BCD2", 0.8], [0.55, "#A6BCD2", 0.4], [1, "#A6BCD2", 0]],
        peaks: [{ x: 230, h: 150, l: 0.55, r: 0.7 }, { x: 600, h: 215, l: 0.6, r: 0.5 }, { x: 930, h: 175, l: 0.5, r: 0.6 },
                { x: 1520, h: 205, l: 0.55, r: 0.6 }, { x: 1880, h: 235, l: 0.6, r: 0.5 }, { x: 2230, h: 165, l: 0.5, r: 0.6 }] },
      { base: 510, tail: 100, facets: true, shadowA: 0.55,
        stops: blueStops(0.8),
        peaks: [{ x: 420, h: 185, l: 0.75, r: 0.85 }, { x: 760, h: 245, l: 0.8, r: 0.75 }, { x: 1640, h: 255, l: 0.75, r: 0.8 }, { x: 2020, h: 195, l: 0.8, r: 0.9 }] },
      { base: 530, tail: 90, facets: true, shadowA: 0.9,
        stops: blueStops(1),
        peaks: [{ x: 1200, h: 420, l: 0.95, r: 0.85 }, { x: 1000, h: 280, l: 0.95, r: 1.05 }, { x: 1410, h: 300, l: 0.95, r: 1.0 }] },
    ],
  }),
  // Compact crest used above headings, invitations and the emblem.
  "mountains-crest": range({
    width: 1000, height: 270, base: 210, seed: 7, fadeSides: 0.16,
    layers: [
      { base: 196, warp: 6, soft: 1, tail: 55, rough: 0.25,
        stops: [[0, "#A6BCD2", 0.85], [0.6, "#A6BCD2", 0.35], [1, "#A6BCD2", 0]],
        peaks: [{ x: 160, h: 70, l: 0.6, r: 0.7 }, { x: 320, h: 105, l: 0.7, r: 0.6 }, { x: 690, h: 110, l: 0.6, r: 0.7 }, { x: 860, h: 72, l: 0.7, r: 0.6 }] },
      { base: 210, warp: 4, tail: 45, facets: true, shadowA: 0.9,
        stops: blueStops(1),
        peaks: [{ x: 500, h: 195, l: 1.05, r: 0.95 }, { x: 395, h: 125, l: 1.0, r: 1.1 }, { x: 615, h: 135, l: 1.0, r: 1.05 }, { x: 250, h: 75, l: 0.9, r: 1.0 }, { x: 765, h: 80, l: 1.0, r: 0.9 }] },
    ],
  }),
};

scenes["brush-swash"] = swash({ width: 1200, height: 300, seed: 17 });

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const [name, svg] of Object.entries(scenes)) {
  const w = Number(svg.match(/width="(\d+)"/)[1]);
  const h = Number(svg.match(/height="(\d+)"/)[1]);
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
  const png = path.join(OUT, `${name}.png`);
  await page.locator("svg").screenshot({ path: png, omitBackground: true });
  execFileSync("python3", ["-I", "-c",
    "import sys;from PIL import Image;im=Image.open(sys.argv[1]);im.save(sys.argv[2],'WEBP',quality=88,method=6);",
    png, png.replace(/\.png$/, ".webp")]);
  console.log("rendered", name, `${w}x${h}`);
}
await browser.close();
