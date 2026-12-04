// Authentication for CuteClient: offline/pirated accounts and Microsoft accounts.
// Microsoft login uses msmc (MIT) and caches the refresh token locally.
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const cachePath = path.join(__dirname, "auth-cache.json");

function offlineUuid(name) {
  const bytes = crypto.createHash("md5").update(`OfflinePlayer:${name}`, "utf8").digest();
  bytes[6] = (bytes[6] & 0x0f) | 0x30;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function offlineAuth(name) {
  const username = String(name || "CuteDev").trim().slice(0, 16) || "CuteDev";
  return {
    access_token: "0",
    client_token: "0",
    uuid: offlineUuid(username),
    name: username,
    user_properties: "{}",
    meta: { type: "msa", demo: false }
  };
}

function readCache() {
  try {
    return JSON.parse(fs.readFileSync(cachePath, "utf8"));
  } catch {
    return null;
  }
}

function writeCache(data) {
  try {
    fs.writeFileSync(cachePath, JSON.stringify(data, null, 2), { encoding: "utf8", mode: 0o600 });
  } catch (err) {
    console.warn("[CuteClient] Não foi possível salvar o cache de login:", err.message);
  }
}

async function microsoftAuth() {
  const { Auth } = require("msmc");
  const auth = new Auth("select_account");
  let xbox = null;

  const cached = readCache();
  if (cached && cached.msmc) {
    try {
      console.log("[CuteClient] Renovando sessão Microsoft salva...");
      xbox = await auth.refresh(cached.msmc);
    } catch {
      console.log("[CuteClient] Sessão expirada; será necessário entrar novamente.");
      xbox = null;
    }
  }

  if (!xbox) {
    console.log("[CuteClient] Abrindo o navegador para login Microsoft...");
    xbox = await auth.launch("raw");
  }

  writeCache({ msmc: xbox.save(), savedAt: new Date().toISOString() });
  const minecraft = await xbox.getMinecraft();
  const profile = minecraft.mclc();
  console.log(`[CuteClient] Conta Microsoft: ${profile.name}`);
  return profile;
}

module.exports = { offlineAuth, microsoftAuth, offlineUuid };
