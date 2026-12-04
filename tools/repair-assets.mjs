// Verify and repair the official Minecraft asset store without touching game code.
// Usage: node tools/repair-assets.mjs [clientDir]
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, renameSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";

const repo = join(dirname(fileURLToPath(import.meta.url)), "..");
const client = process.argv[2] ? join(process.argv[2]) : join(repo, "client", "26.3");
const game = join(client, "game");
const assets = join(game, "assets");
const indexes = join(assets, "indexes");
const objects = join(assets, "objects");
const versionJson = join(game, "versions", "26.3", "26.3.json");

function sha1(file) {
  return createHash("sha1").update(readFileSync(file)).digest("hex");
}

function readJson(file) {
  return JSON.parse(readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
}

function curl(url, dest) {
  const args = ["-sS", "-L", "--retry", "5", "--retry-all-errors", "--max-time", "90", "-o", dest, url];
  const result = spawnSync("curl.exe", args, { stdio: "inherit", windowsHide: true });
  if (result.status !== 0) throw new Error(`curl failed for ${url}`);
}

function downloadIndex(meta) {
  const candidates = [join(indexes, `${meta.id}.json`), join(indexes, "fabric-loader-0.20.1-26.3.json")];
  for (const candidate of candidates) {
    if (existsSync(candidate) && statSync(candidate).size === meta.size) return candidate;
  }
  mkdirSync(indexes, { recursive: true });
  const dest = join(indexes, `${meta.id}.json`);
  console.log(`[assets] Baixando índice ${meta.id}...`);
  curl(meta.url, dest);
  if (statSync(dest).size !== meta.size) throw new Error("Asset index size mismatch");
  return dest;
}

if (!existsSync(versionJson)) throw new Error(`Missing version json: ${versionJson}`);
const version = readJson(versionJson);
if (!version.assetIndex) throw new Error("26.3.json has no assetIndex");
const indexFile = downloadIndex(version.assetIndex);
const index = readJson(indexFile);
const entries = Object.entries(index.objects || {});
console.log(`[assets] ${entries.length} objetos no índice ${version.assetIndex.id}`);

let present = 0;
let repaired = 0;
let failed = 0;

for (const [name, meta] of entries) {
  const hash = meta.hash;
  const dest = join(objects, hash.slice(0, 2), hash);
  if (existsSync(dest) && statSync(dest).size === meta.size) {
    present++;
    continue;
  }
  mkdirSync(dirname(dest), { recursive: true });
  const tmp = `${dest}.part`;
  try {
    curl(`https://resources.download.minecraft.net/${hash.slice(0, 2)}/${hash}`, tmp);
    const size = statSync(tmp).size;
    const actual = sha1(tmp);
    if (size !== meta.size || actual !== hash) throw new Error(`hash/size mismatch for ${name}`);
    rmSync(dest, { force: true });
    renameSync(tmp, dest);
    repaired++;
  } catch (err) {
    failed++;
    rmSync(tmp, { force: true });
    console.error(`[assets] Falhou ${name}: ${err.message}`);
  }
}

console.log(`[assets] presentes=${present} reparados=${repaired} falhas=${failed}`);
if (failed > 0) process.exitCode = 1;
