import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.resolve(__dirname, "../catalog/public/img");
fs.mkdirSync(outDir, { recursive: true });

const palettes = [
  ["#1d3557", "#457b9d", "#a8dadc"],
  ["#2a9d8f", "#264653", "#e9c46a"],
  ["#e76f51", "#f4a261", "#264653"],
  ["#6d597a", "#b56576", "#eaac8b"],
  ["#3d405b", "#81b29a", "#f2cc8f"],
  ["#0b132b", "#1c2541", "#5bc0be"],
];

for (let n = 1; n <= 24; n += 1) {
  const [c1, c2, c3] = palettes[(n - 1) % palettes.length];
  const rotation = (n * 17) % 360;
  const r = 26 + ((n * 13) % 38);
  const cx = 70 + ((n * 37) % 180);
  const cy = 60 + ((n * 23) % 80);
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="200" viewBox="0 0 320 200" role="img" aria-label="Synthetic cover ' +
      n +
      '">',
    "  <defs>",
    `    <linearGradient id="g${n}" x1="0" y1="0" x2="1" y2="1">`,
    `      <stop offset="0" stop-color="${c1}"/>`,
    `      <stop offset="1" stop-color="${c2}"/>`,
    "    </linearGradient>",
    "  </defs>",
    `  <rect width="320" height="200" fill="url(#g${n})"/>`,
    `  <g transform="rotate(${rotation} 160 100)">`,
    `    <circle cx="${cx}" cy="${cy}" r="${r}" fill="${c3}" fill-opacity="0.72"/>`,
    `    <rect x="${30 + ((n * 11) % 90)}" y="${110 + ((n * 7) % 40)}" width="120" height="16" rx="8" fill="${c3}" fill-opacity="0.5"/>`,
    "  </g>",
    `  <path d="M0 170 L80 ${130 + (n % 5) * 7} L160 165 L240 ${120 + (n % 7) * 6} L320 160 L320 200 L0 200 Z" fill="${c1}" fill-opacity="0.55"/>`,
    "</svg>",
    "",
  ].join("\n");
  fs.writeFileSync(path.join(outDir, `cover-${String(n).padStart(2, "0")}.svg`), svg, "utf8");
}
console.log(`wrote 24 synthetic SVG covers to ${outDir}`);
