const fs = require("node:fs");
const path = require("node:path");

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
  } catch {
    return fallback;
  }
}

function jarCount(dir) {
  try {
    return fs.readdirSync(dir).filter(f => f.endsWith(".jar")).length;
  } catch {
    return 0;
  }
}

function listVersions(repoRoot) {
  const clientRoot = path.join(repoRoot, "client");
  const versions = [];
  let entries = [];
  try {
    entries = fs.readdirSync(clientRoot, { withFileTypes: true });
  } catch {
    return versions;
  }

  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name === "core" || entry.name === "patcher") continue;
    const dir = path.join(clientRoot, entry.name);
    const stackPath = path.join(dir, "stack.json");
    const launcherPath = path.join(dir, "launch.cjs");
    if (!fs.existsSync(stackPath) || !fs.existsSync(launcherPath)) continue;
    const stack = readJson(stackPath, {});
    const modsDir = path.join(dir, "mods");
    const mods = jarCount(modsDir);
    const hasCore = (() => {
      try {
        return fs.readdirSync(modsDir).some(f => /^cuteclient-core-.*\.jar$/i.test(f));
      } catch {
        return false;
      }
    })();
    versions.push({
      id: entry.name,
      label: `CuteClient ${stack.minecraft || entry.name}`,
      minecraft: stack.minecraft || entry.name,
      stackName: stack.name || `performance-${entry.name}`,
      mods: Array.isArray(stack.mods) ? stack.mods.length : mods,
      installedMods: mods,
      hasCore,
      hasGameJar: fs.existsSync(path.join(dir, "game", "versions", "26.3", "26.3.jar")),
      path: dir
    });
  }
  return versions.sort((a, b) => b.id.localeCompare(a.id, undefined, { numeric: true }));
}

module.exports = { listVersions };
