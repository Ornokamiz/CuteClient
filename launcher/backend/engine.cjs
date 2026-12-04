const fs = require("node:fs");
const path = require("node:path");
const { spawn, spawnSync } = require("node:child_process");
const readline = require("node:readline");

function findNode() {
  const env = process.env.CUTECLIENT_NODE;
  if (env && fs.existsSync(env)) return env;
  try {
    const found = spawnSync("where.exe", ["node"], { encoding: "utf8", windowsHide: true });
    const first = (found.stdout || "").split(/\r?\n/).map(s => s.trim()).find(Boolean);
    if (first && fs.existsSync(first)) return first;
  } catch {
    // fall through
  }
  // Fallback: usa o próprio Electron como Node (ELECTRON_RUN_AS_NODE), então o
  // .exe portátil não exige Node.js instalado no sistema.
  return process.execPath;
}

function runNode(args, cwd, onLog, { detached = false, env = {} } = {}) {
  const child = spawn(findNode(), args, {
    cwd,
    detached,
    windowsHide: true,
    env: { ...process.env, ELECTRON_RUN_AS_NODE: "1", ...env }
  });
  const emit = (stream, line) => {
    if (onLog) onLog({ stream, line });
  };
  for (const [name, stream] of [["stdout", child.stdout], ["stderr", child.stderr]]) {
    if (!stream) continue;
    readline.createInterface({ input: stream }).on("line", line => emit(name, line));
  }
  return child;
}

function waitFor(child) {
  return new Promise((resolve, reject) => {
    child.once("error", reject);
    child.once("exit", (code, signal) => resolve({ code, signal }));
  });
}

async function runNodeChecked(args, cwd, onLog, label) {
  if (onLog) onLog({ stream: "system", line: `[CuteClient] ${label}` });
  const child = runNode(args, cwd, onLog);
  const { code } = await waitFor(child);
  if (code !== 0) throw new Error(`${label} falhou (código ${code}).`);
}

function countJars(dir) {
  try {
    return fs.readdirSync(dir).filter(f => f.endsWith(".jar")).length;
  } catch {
    return 0;
  }
}

async function prepareVersion(repoRoot, version, onLog) {
  const clientDir = version.path;
  const modsDir = path.join(clientDir, "mods");
  if (countJars(modsDir) < 10) {
    await runNodeChecked(
      [path.join(repoRoot, "tools", "fetch-mods.mjs"), version.minecraft, clientDir, version.stackName],
      repoRoot,
      onLog,
      "Baixando o stack de mods"
    );
  }

  const hasCore = (() => {
    try {
      return fs.readdirSync(modsDir).some(f => /^cuteclient-core-.*\.jar$/i.test(f));
    } catch {
      return false;
    }
  })();
  if (!hasCore) {
    await runNodeChecked([path.join(repoRoot, "tools", "build-core.mjs")], repoRoot, onLog, "Compilando o core");
  }

  await runNodeChecked([path.join(clientDir, "setup.mjs")], clientDir, onLog, "Aplicando configurações");
}

function writeLaunchConfig(dataDir, config) {
  fs.mkdirSync(dataDir, { recursive: true });
  const file = path.join(dataDir, "launch.json");
  fs.writeFileSync(file, JSON.stringify(config, null, 2), { encoding: "utf8", mode: 0o600 });
  return file;
}

function launchVersion(repoRoot, version, config, onLog, dataDir) {
  const configFile = writeLaunchConfig(dataDir || path.join(__dirname, "..", "data"), config);
  if (onLog) onLog({ stream: "system", line: "[CuteClient] Iniciando Minecraft 26.3..." });
  return runNode(
    [path.join(version.path, "launch.cjs"), "--config", configFile],
    version.path,
    onLog
  );
}

function repairAssets(repoRoot, version, onLog) {
  return runNodeChecked(
    [path.join(repoRoot, "tools", "repair-assets.mjs"), version.path],
    repoRoot,
    onLog,
    "Verificando assets oficiais"
  );
}

function killGame(child) {
  if (!child || child.killed) return;
  try {
    if (process.platform === "win32") {
      spawnSync("taskkill.exe", ["/pid", String(child.pid), "/T", "/F"], { windowsHide: true });
    } else {
      child.kill("SIGTERM");
    }
  } catch {
    try { child.kill(); } catch { /* ignore */ }
  }
}

module.exports = {
  findNode,
  prepareVersion,
  launchVersion,
  repairAssets,
  killGame,
  runNodeChecked
};
