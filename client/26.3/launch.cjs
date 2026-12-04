// CuteClient launcher for Fabric 26.3.
// Offline/pirated: node launch.cjs --offline Steve
// Microsoft:       node launch.cjs --microsoft
const path = require("node:path");
const fs = require("node:fs");
const { Client } = require("minecraft-launcher-core");
const { offlineAuth, microsoftAuth } = require("./auth.cjs");

const here = __dirname;
const gameDir = path.join(here, "game");

function loadConfig(argv) {
  const index = argv.indexOf("--config");
  if (index === -1 || !argv[index + 1]) return null;
  const raw = fs.readFileSync(argv[index + 1], "utf8").replace(/^\uFEFF/, "");
  return JSON.parse(raw);
}

function findJava() {
  const env = process.env.CUTECLIENT_JAVA;
  if (env && fs.existsSync(env)) return env;
  const jdkRoot = path.join(here, "..", "..", "cache", "jdk");
  if (fs.existsSync(jdkRoot)) {
    const dirs = fs.readdirSync(jdkRoot).filter(d => fs.existsSync(path.join(jdkRoot, d, "bin", "java.exe")));
    if (dirs.length) return path.join(jdkRoot, dirs.sort().reverse()[0], "bin", "java.exe");
  }
  return "java";
}

function parseArgs(argv) {
  const options = { mode: "offline", username: process.env.CUTECLIENT_USER || "CuteDev" };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--microsoft" || arg === "--ms") options.mode = "microsoft";
    else if (arg === "--offline") {
      options.mode = "offline";
      if (argv[i + 1] && !argv[i + 1].startsWith("--")) options.username = argv[++i];
    } else if (arg === "--username" || arg === "--user") {
      if (argv[i + 1]) options.username = argv[++i];
    } else if (arg === "--help" || arg === "-h") {
      options.help = true;
    }
  }
  return options;
}

const jvmArgs = [
  "-XX:+UseG1GC",
  "-XX:+ParallelRefProcEnabled",
  "-XX:MaxGCPauseMillis=50",
  "-XX:+UnlockExperimentalVMOptions",
  "-XX:+DisableExplicitGC",
  "-XX:G1NewSizePercent=25",
  "-XX:G1MaxNewSizePercent=40",
  "-XX:G1HeapRegionSize=8M",
  "-XX:G1ReservePercent=15",
  "-XX:+UseStringDeduplication",
  "-XX:+PerfDisableSharedMem",
  "-XX:AutoBoxCacheMax=20000",
  "-Dfile.encoding=UTF-8",
  "-Dfml.ignoreInvalidMinecraftCertificates=true",
  "-Dfml.ignorePatchDiscrepancies=true",
  "-Dcuteclient.hud=true"
];

async function main() {
  const config = loadConfig(process.argv.slice(2));
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log("CuteClient 26.3");
    console.log("  node launch.cjs --offline <nick>   conta offline");
    console.log("  node launch.cjs --microsoft        conta Microsoft (navegador)");
    console.log("  node launch.cjs --config <file>    configuração vinda do launcher");
    return;
  }

  if (config) {
    options.mode = config.mode || options.mode;
    options.username = config.username || options.username;
  }

  const authorization = config && config.authorization
    ? config.authorization
    : options.mode === "microsoft"
      ? await microsoftAuth()
      : offlineAuth(options.username);
  console.log(`[CuteClient] Modo: ${options.mode} | Jogador: ${authorization.name}`);

  const core = (config && config.core) || {};
  const coreArgs = [
    `-Dcuteclient.hud=${core.hud !== false}`,
    `-Dcuteclient.particles=${Number(core.particles ?? 4096)}`,
    `-Dcuteclient.dynamicFps=${core.dynamicFps !== false}`,
    `-Dcuteclient.unfocusedFps=${Number(core.unfocusedFps ?? 15)}`
  ];

  const launcher = new Client();
  const opts = {
    root: (config && config.gameDir) || gameDir,
    version: {
      number: "26.3",
      type: "release",
      custom: "fabric-loader-0.20.1-26.3"
    },
    memory: {
      max: (config && config.memory && config.memory.max) || process.env.CUTECLIENT_MAX_RAM || "6G",
      min: (config && config.memory && config.memory.min) || process.env.CUTECLIENT_MIN_RAM || "3G"
    },
    javaPath: (config && config.javaPath) || findJava(),
    authorization,
    window: (config && config.window) || { width: 1280, height: 720, fullscreen: false },
    customArgs: (config && config.jvmArgs) || jvmArgs,
    timeout: 60000,
    overrides: { gameDirectory: (config && config.gameDir) || gameDir }
  };
  opts.customArgs = [...opts.customArgs, ...coreArgs];

  if (process.env.CUTECLIENT_DRY_RUN === "1") {
    console.log("[dry-run]", JSON.stringify({
      ...opts,
      authorization: { name: opts.authorization.name, uuid: opts.authorization.uuid, type: opts.authorization.type }
    }, null, 2));
    return;
  }

  launcher.on("debug", (e) => console.log("[debug]", e));
  launcher.on("data", (e) => process.stdout.write(e));
  launcher.on("progress", (p) => {
    if (p && p.total) console.log(`[progress] ${p.task || ""} ${p.type || ""} ${p.current}/${p.total}`);
  });
  launcher.on("download", (name) => console.log("[download]", name));
  launcher.on("close", (code) => {
    console.log("[close]", code);
    process.exit(code || 0);
  });

  try {
    await launcher.launch(opts);
  } catch (err) {
    console.error("[launch-error]", err);
    process.exit(1);
  }
}

main();
