#!/usr/bin/env node
// Download a pinned Fabric performance stack from Modrinth for one Minecraft version.
// Usage: node fetch-mods.mjs <mc-version> <out-dir> [stack-name]
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const mc = process.argv[2] || "26.3";
const outDir = process.argv[3] || `client/${mc}`;
const stackName = process.argv[4] || `performance-${mc}`;
const modsDir = join(outDir, "mods");
mkdirSync(modsDir, { recursive: true });

const projects = [
  "fabric-api",
  "sodium",
  "lithium",
  "ferrite-core",
  "krypton",
  "immediatelyfast",
  "entityculling",
  "c2me-fabric",
  "vmp-fabric",
  "scalablelux",
  "badoptimizations",
  "moreculling",
  "cloth-config",
  "sodium-extra",
  "reeses-sodium-options",
  "modmenu",
];

const headers = { "User-Agent": "minecraft-optimized-client/0.1 (local research)" };
const stack = { name: stackName, minecraft: mc, generatedAt: new Date().toISOString(), mods: [], skipped: [] };

for (const slug of projects) {
  const url = `https://api.modrinth.com/v2/project/${slug}/version?loaders=%5B%22fabric%22%5D&game_versions=%5B%22${encodeURIComponent(mc)}%22%5D`;
  const res = await fetch(url, { headers });
  if (!res.ok) {
    stack.skipped.push({ project: slug, reason: `http ${res.status}` });
    console.log(`SKIP ${slug}: http ${res.status}`);
    continue;
  }
  const versions = await res.json();
  if (!Array.isArray(versions) || versions.length === 0) {
    stack.skipped.push({ project: slug, reason: "no fabric build for this version" });
    console.log(`SKIP ${slug}: no build`);
    continue;
  }
  const v = versions[0];
  const file = (v.files || []).find(f => f.primary) || v.files?.[0];
  if (!file) {
    stack.skipped.push({ project: slug, reason: "no file" });
    console.log(`SKIP ${slug}: no file`);
    continue;
  }
  const target = join(modsDir, file.filename);
  const buf = Buffer.from(await (await fetch(file.url, { headers })).arrayBuffer());
  writeFileSync(target, buf);
  stack.mods.push({
    project: slug,
    name: v.name,
    version: v.version_number,
    filename: file.filename,
    url: file.url,
    size: file.size,
    hashes: file.hashes,
    dependencies: v.dependencies || [],
  });
  console.log(`OK ${slug} ${v.version_number} -> ${file.filename} (${file.size} bytes)`);
}

writeFileSync(join(outDir, "stack.json"), JSON.stringify(stack, null, 2));
console.log(`\n${stack.mods.length} mods, ${stack.skipped.length} skipped -> ${join(outDir, "stack.json")}`);
