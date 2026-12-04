const path = require("node:path");
const fs = require("node:fs");
const { app, BrowserWindow, ipcMain, shell, Menu } = require("electron");
const { Store } = require("./backend/state.cjs");
const { listVersions } = require("./backend/versions.cjs");
const engine = require("./backend/engine.cjs");

function resolveRepoRoot() {
  // No app empacotado (.exe portátil) o motor fica na mesma pasta do executável.
  const candidates = [
    process.env.CUTECLIENT_ROOT,
    process.env.PORTABLE_EXECUTABLE_DIR,
    app.isPackaged ? path.dirname(process.execPath) : path.join(__dirname, ".."),
    path.join(__dirname, ".."),
    process.cwd()
  ].filter(Boolean);
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, "client"))) return dir;
  }
  return candidates[2] || process.cwd();
}

const repoRoot = resolveRepoRoot();
const dataDir = app.isPackaged ? path.join(app.getPath("userData"), "data") : path.join(__dirname, "data");
const store = new Store(dataDir);
let win = null;
let gameProcess = null;
let busy = false;

const defaultJvm = [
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
  "-Dfml.ignorePatchDiscrepancies=true"
];

function jvmFor(settings) {
  const args = [...defaultJvm];
  if (settings.jvmPreset === "performance") {
    args.push("-XX:MaxGCPauseMillis=35", "-XX:G1NewSizePercent=30", "-XX:G1MaxNewSizePercent=45");
  }
  if (settings.jvmPreset === "low") {
    return ["-XX:+UseG1GC", "-XX:MaxGCPauseMillis=70", "-XX:+DisableExplicitGC", "-Dfile.encoding=UTF-8"];
  }
  return args;
}

function send(channel, payload) {
  if (win && !win.isDestroyed()) win.webContents.send(channel, payload);
}

function log(stream, line) {
  send("launcher:log", { stream, line });
}

function clientDirFor(versionId) {
  return path.join(repoRoot, "client", versionId || "26.3");
}

function authModule(versionId) {
  return require(path.join(clientDirFor(versionId), "auth.cjs"));
}

function snapshot() {
  return {
    ...store.snapshot(),
    versions: listVersions(repoRoot),
    running: Boolean(gameProcess),
    busy,
    node: engine.findNode(),
    appVersion: app.getVersion()
  };
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 1080,
    minHeight: 700,
    frame: false,
    show: false,
    backgroundColor: "#0d0714",
    title: "CuteClient",
    icon: path.join(__dirname, "assets", "icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });
  win.loadFile(path.join(__dirname, "renderer", "index.html"));
  win.once("ready-to-show", () => {
    win.show();
    const shot = process.env.CUTECLIENT_SCREENSHOT;
    if (shot) {
      setTimeout(async () => {
        try {
          const page = process.env.CUTECLIENT_PAGE;
          if (page) {
            await win.webContents.executeJavaScript(`document.querySelector('.nav-btn[data-page="${page}"]')?.click()`);
            await new Promise(resolve => setTimeout(resolve, 450));
          }
          const image = await win.webContents.capturePage();
          fs.writeFileSync(shot, image.toPNG());
        } catch (err) {
          console.error("[CuteClient] screenshot failed:", err);
        }
        app.quit();
      }, 1800);
    }
  });
  win.on("maximize", () => send("window:maximized", true));
  win.on("unmaximize", () => send("window:maximized", false));
  win.on("closed", () => { win = null; });
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  app.setAppUserModelId("com.cuteclient.launcher");
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

ipcMain.handle("state:get", () => snapshot());

ipcMain.handle("version:select", (_event, id) => {
  store.selectVersion(id);
  return snapshot();
});

ipcMain.handle("account:select", (_event, id) => {
  store.selectAccount(id);
  return snapshot();
});

ipcMain.handle("account:addOffline", (_event, name) => {
  store.addOffline(name);
  return snapshot();
});

ipcMain.handle("account:loginMicrosoft", async () => {
  const versionId = store.settings.version || "26.3";
  log("system", "[CuteClient] Abrindo login Microsoft no navegador...");
  const profile = await authModule(versionId).microsoftAuth();
  store.addMicrosoft(profile);
  log("system", `[CuteClient] Conta Microsoft conectada: ${profile.name}`);
  return snapshot();
});

ipcMain.handle("account:remove", (_event, id) => {
  store.removeAccount(id);
  return snapshot();
});

ipcMain.handle("settings:save", (_event, patch) => {
  store.saveSettings(patch);
  return snapshot();
});

ipcMain.handle("launch:start", async () => {
  if (busy) return { ok: false, error: "Uma operação já está em andamento." };
  if (gameProcess) return { ok: false, error: "O jogo já está aberto." };

  const versions = listVersions(repoRoot);
  const version = versions.find(v => v.id === store.settings.version) || versions[0];
  if (!version) return { ok: false, error: "Nenhuma versão instalada. Rode o setup." };

  const account = store.selectedAccount();
  if (!account) return { ok: false, error: "Selecione uma conta." };

  busy = true;
  send("launcher:state", snapshot());
  try {
    log("system", `[CuteClient] Preparando ${version.label}...`);
    await engine.prepareVersion(repoRoot, version, ({ stream, line }) => log(stream, line));

    log("system", `[CuteClient] Autenticando ${account.name} (${account.type})...`);
    const authorization = account.type === "microsoft"
      ? await authModule(version.id).microsoftAuth()
      : authModule(version.id).offlineAuth(account.name);

    const settings = store.settings;
    const config = {
      mode: account.type === "microsoft" ? "microsoft" : "offline",
      username: account.name,
      authorization,
      gameDir: path.join(version.path, "game"),
      memory: {
        min: `${settings.memory.min}G`,
        max: `${settings.memory.max}G`
      },
      window: settings.window,
      core: settings.core,
      jvmArgs: jvmFor(settings)
    };

    gameProcess = engine.launchVersion(repoRoot, version, config, ({ stream, line }) => log(stream, line), dataDir);
    gameProcess.once("exit", (code, signal) => {
      log("system", `[CuteClient] Jogo encerrado (código ${code ?? signal ?? 0}).`);
      gameProcess = null;
      busy = false;
      send("launcher:exit", { code, signal });
      send("launcher:state", snapshot());
    });
    gameProcess.once("error", err => {
      log("stderr", `[CuteClient] Erro ao iniciar: ${err.message}`);
      gameProcess = null;
      busy = false;
      send("launcher:state", snapshot());
    });

    busy = false;
    send("launcher:state", snapshot());
    return { ok: true, version: version.id };
  } catch (err) {
    busy = false;
    gameProcess = null;
    log("stderr", `[CuteClient] ${err.message}`);
    send("launcher:state", snapshot());
    return { ok: false, error: err.message };
  }
});

ipcMain.handle("launch:stop", () => {
  if (gameProcess) {
    log("system", "[CuteClient] Encerrando o jogo...");
    engine.killGame(gameProcess);
  }
  return snapshot();
});

ipcMain.handle("system:repair", async () => {
  if (busy) return { ok: false, error: "Uma operação já está em andamento." };
  const versions = listVersions(repoRoot);
  const version = versions.find(v => v.id === store.settings.version) || versions[0];
  if (!version) return { ok: false, error: "Nenhuma versão instalada." };
  busy = true;
  send("launcher:state", snapshot());
  try {
    await engine.prepareVersion(repoRoot, version, ({ stream, line }) => log(stream, line));
    await engine.repairAssets(repoRoot, version, ({ stream, line }) => log(stream, line));
    return { ok: true };
  } catch (err) {
    log("stderr", `[CuteClient] ${err.message}`);
    return { ok: false, error: err.message };
  } finally {
    busy = false;
    send("launcher:state", snapshot());
  }
});

ipcMain.handle("system:openFolder", async (_event, kind) => {
  const versionId = store.settings.version || "26.3";
  const base = clientDirFor(versionId);
  const targets = {
    root: repoRoot,
    version: base,
    game: path.join(base, "game"),
    mods: path.join(base, "mods"),
    logs: path.join(base, "game", "logs"),
    data: dataDir
  };
  const target = targets[kind] || targets.game;
  fs.mkdirSync(target, { recursive: true });
  await shell.openPath(target);
  return target;
});

ipcMain.handle("system:openExternal", async (_event, url) => {
  if (typeof url === "string" && /^https?:\/\//i.test(url)) {
    await shell.openExternal(url);
    return true;
  }
  return false;
});

ipcMain.handle("window:minimize", () => win?.minimize());
ipcMain.handle("window:maximize", () => {
  if (!win) return false;
  if (win.isMaximized()) win.unmaximize();
  else win.maximize();
  return win.isMaximized();
});
ipcMain.handle("window:close", () => win?.close());
