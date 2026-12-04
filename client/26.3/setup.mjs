// Prepare the CuteClient game directory: mods, resource pack and tuned options.
import { existsSync, mkdirSync, readdirSync, copyFileSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const game = join(here, "game");
const modsSrc = join(here, "mods");
const modsDst = join(game, "mods");
const packSrc = join(here, "resourcepacks", "CuteClient");
const packDst = join(game, "resourcepacks", "CuteClient");

for (const d of [game, modsDst, packDst]) mkdirSync(d, { recursive: true });

let copied = 0;
if (existsSync(modsSrc)) {
  for (const f of readdirSync(modsSrc)) {
    if (!f.endsWith(".jar")) continue;
    const src = join(modsSrc, f);
    const dst = join(modsDst, f);
    const stale = !existsSync(dst)
      || statSync(src).size !== statSync(dst).size
      || statSync(src).mtimeMs > statSync(dst).mtimeMs;
    if (stale) { copyFileSync(src, dst); copied++; }
  }
}
if (existsSync(packSrc)) {
  const walk = (src, dst) => {
    for (const entry of readdirSync(src, { withFileTypes: true })) {
      const s = join(src, entry.name), d = join(dst, entry.name);
      if (entry.isDirectory()) { mkdirSync(d, { recursive: true }); walk(s, d); }
      else { mkdirSync(dirname(d), { recursive: true }); copyFileSync(s, d); }
    }
  };
  walk(packSrc, packDst);
}

const optionsPath = join(game, "options.txt");
const wanted = {
  renderDistance: "8",
  simulationDistance: "6",
  graphicsMode: "0",
  ao: "false",
  particles: "2",
  entityShadows: "false",
  maxFps: "144",
  enableVsync: "false",
  guiScale: "2",
  inactivityFpsLimit: "minimized",
  pauseOnLostFocus: "false",
  resourcePacks: '["vanilla","file/CuteClient"]',
  incompatibleResourcePacks: "[]"
};

let lines = [];
if (existsSync(optionsPath)) lines = readFileSync(optionsPath, "utf8").split(/\r?\n/);
const seen = new Set();
lines = lines.map(line => {
  const key = line.split(":")[0];
  if (key in wanted) { seen.add(key); return `${key}:${wanted[key]}`; }
  return line;
}).filter(l => l.length > 0);
for (const [k, v] of Object.entries(wanted)) if (!seen.has(k)) lines.push(`${k}:${v}`);
writeFileSync(optionsPath, lines.join("\n") + "\n", "utf8");

console.log(`CuteClient setup: ${copied} mods copiados, resource pack e options.txt prontos.`);
console.log(`Game dir: ${game}`);
