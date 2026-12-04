const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const repoRoot = path.join(__dirname, "..", "..");
const defaultDataDir = path.join(__dirname, "..", "data");

const defaultSettings = {
  version: "26.3",
  memory: { min: 3, max: 6 },
  window: { width: 1280, height: 720, fullscreen: false },
  core: { hud: true, particles: 4096, dynamicFps: true, unfocusedFps: 15 },
  jvmPreset: "balanced"
};

function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
  } catch {
    return fallback;
  }
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2), { encoding: "utf8", mode: 0o600 });
  fs.renameSync(tmp, file);
}

function merge(base, extra) {
  const out = { ...base };
  for (const [key, value] of Object.entries(extra || {})) {
    if (value && typeof value === "object" && !Array.isArray(value) && base[key] && typeof base[key] === "object") {
      out[key] = merge(base[key], value);
    } else if (value !== undefined) {
      out[key] = value;
    }
  }
  return out;
}

function offlineUuid(name) {
  const bytes = crypto.createHash("md5").update(`OfflinePlayer:${name}`, "utf8").digest();
  bytes[6] = (bytes[6] & 0x0f) | 0x30;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

class Store {
  constructor(dataDir) {
    this.dataDir = dataDir || defaultDataDir;
    this.settingsPath = path.join(this.dataDir, "settings.json");
    this.accountsPath = path.join(this.dataDir, "accounts.json");
    fs.mkdirSync(this.dataDir, { recursive: true });
    this.settings = merge(defaultSettings, readJson(this.settingsPath, {}));
    const saved = readJson(this.accountsPath, null);
    this.accounts = saved && Array.isArray(saved.list) ? saved : {
      selected: "offline:CuteDev",
      list: [{ id: "offline:CuteDev", type: "offline", name: "CuteDev", uuid: offlineUuid("CuteDev") }]
    };
    if (!this.accounts.list.some(a => a.id === this.accounts.selected)) {
      this.accounts.selected = this.accounts.list[0]?.id || null;
    }
  }

  snapshot() {
    return {
      settings: this.settings,
      accounts: this.accounts,
      repoRoot
    };
  }

  saveSettings(patch) {
    this.settings = merge(this.settings, patch);
    writeJson(this.settingsPath, this.settings);
    return this.settings;
  }

  selectVersion(version) {
    this.settings.version = String(version);
    writeJson(this.settingsPath, this.settings);
    return this.snapshot();
  }

  selectAccount(id) {
    if (this.accounts.list.some(a => a.id === id)) {
      this.accounts.selected = id;
      writeJson(this.accountsPath, this.accounts);
    }
    return this.snapshot();
  }

  addOffline(name) {
    const clean = String(name || "").trim();
    if (!/^[A-Za-z0-9_]{3,16}$/.test(clean)) {
      throw new Error("Nick inválido: use 3–16 caracteres (letras, números ou _).");
    }
    const id = `offline:${clean.toLowerCase()}`;
    const existing = this.accounts.list.find(a => a.id === id);
    if (!existing) {
      this.accounts.list.push({ id, type: "offline", name: clean, uuid: offlineUuid(clean) });
    }
    this.accounts.selected = id;
    writeJson(this.accountsPath, this.accounts);
    return this.snapshot();
  }

  addMicrosoft(profile) {
    const id = `ms:${profile.uuid}`;
    const existing = this.accounts.list.find(a => a.id === id);
    const account = { id, type: "microsoft", name: profile.name, uuid: profile.uuid };
    if (existing) Object.assign(existing, account);
    else this.accounts.list.push(account);
    this.accounts.selected = id;
    writeJson(this.accountsPath, this.accounts);
    return this.snapshot();
  }

  removeAccount(id) {
    this.accounts.list = this.accounts.list.filter(a => a.id !== id);
    if (!this.accounts.list.length) {
      this.accounts.list.push({ id: "offline:CuteDev", type: "offline", name: "CuteDev", uuid: offlineUuid("CuteDev") });
    }
    if (this.accounts.selected === id) this.accounts.selected = this.accounts.list[0].id;
    writeJson(this.accountsPath, this.accounts);
    return this.snapshot();
  }

  selectedAccount() {
    return this.accounts.list.find(a => a.id === this.accounts.selected) || this.accounts.list[0];
  }
}

module.exports = { Store, offlineUuid, repoRoot, defaultDataDir };
