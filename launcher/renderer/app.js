const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const PAGE_TITLES = { home: "Início", versions: "Versões", accounts: "Contas", settings: "Configurações" };

const state = {
  data: null,
  page: "home",
  logs: [],
  status: { text: "Pronto para iniciar.", kind: "ready" },
  toastTimer: null
};

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function toast(message, isError = false) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.toggle("error", isError);
  el.classList.add("show");
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => el.classList.remove("show"), 3600);
}

function currentVersion() {
  const d = state.data;
  if (!d) return null;
  return d.versions.find(v => v.id === d.settings.version) || d.versions[0] || null;
}

function currentAccount() {
  const d = state.data;
  if (!d) return null;
  return d.accounts.list.find(a => a.id === d.accounts.selected) || d.accounts.list[0] || null;
}

function setStatus(text, kind = "ready") {
  state.status = { text, kind };
  const dot = $("#launchDot");
  dot.className = `dot ${kind === "ready" ? "" : kind}`;
  $("#launchStatus").textContent = text;
  const sideDot = $("#sideDot");
  sideDot.className = `dot ${kind === "ready" ? "" : kind}`;
  $("#sideStatus").textContent = text;
}

function applySnapshot(data) {
  state.data = data;
  render();
}

function render() {
  const d = state.data;
  if (!d) return;
  const version = currentVersion();
  const account = currentAccount();

  $("#sideVersion").textContent = version ? version.minecraft : "—";
  $("#sideAccount").textContent = account ? account.name : "—";
  $("#sideRam").textContent = `${d.settings.memory.max} GB`;
  $("#heroName").textContent = account ? account.name : "jogador";
  $("#statMods").textContent = version ? version.mods : "0";
  $("#statRam").textContent = `${d.settings.memory.max}G`;

  $("#versionSelect").innerHTML = d.versions.map(v =>
    `<option value="${esc(v.id)}" ${v.id === d.settings.version ? "selected" : ""}>${esc(v.label)} · ${esc(v.minecraft)}</option>`
  ).join("") || `<option value="">Nenhuma versão</option>`;

  $("#accountSelect").innerHTML = d.accounts.list.map(a =>
    `<option value="${esc(a.id)}" ${a.id === d.accounts.selected ? "selected" : ""}>${esc(a.name)} · ${a.type === "microsoft" ? "Microsoft" : "offline"}</option>`
  ).join("") || `<option value="">Nenhuma conta</option>`;

  const running = d.running;
  const busy = d.busy;
  $("#launchBtn").classList.toggle("hidden", running);
  $("#stopBtn").classList.toggle("hidden", !running);
  $("#launchBtn").disabled = busy;
  $("#repairBtn").disabled = busy || running;
  $("#msLogin").disabled = busy || running;
  $("#launchBtn").textContent = busy ? "Preparando..." : "Iniciar CuteClient";

  if (running) setStatus("Jogo em execução.", "running");
  else if (busy) setStatus("Preparando arquivos...", "busy");
  else setStatus(state.status.text, state.status.kind);

  renderVersions();
  renderAccounts();
  renderSettings();
}

function renderVersions() {
  const d = state.data;
  if (!d) return;
  const list = $("#versionsList");
  if (!d.versions.length) {
    list.innerHTML = `<div class="empty-note"><b>Nenhuma versão encontrada.</b><span>Rode o setup em <code>client/26.3</code>.</span></div>`;
    return;
  }
  list.innerHTML = d.versions.map(v => `
    <article class="version-card ${v.id === d.settings.version ? "active" : ""}">
      <div>
        <div class="version-title">
          <h3>${esc(v.label)}</h3>
          <span class="version-badge">${v.hasGameJar ? "instalada" : "precisa baixar"}</span>
        </div>
        <div class="version-meta">
          <span>Minecraft <b>${esc(v.minecraft)}</b></span>
          <span>Mods <b>${v.mods}</b></span>
          <span>Core <b>${v.hasCore ? "sim" : "não"}</b></span>
          <span>Jars <b>${v.installedMods}</b></span>
        </div>
      </div>
      <div class="version-actions">
        <button class="ghost small" data-action="open-version" data-id="${esc(v.id)}">Abrir pasta</button>
        <button class="${v.id === d.settings.version ? "secondary" : "primary"} small" data-action="select-version" data-id="${esc(v.id)}" ${v.id === d.settings.version ? "disabled" : ""}>
          ${v.id === d.settings.version ? "Selecionada" : "Selecionar"}
        </button>
      </div>
    </article>
  `).join("");
}

function renderAccounts() {
  const d = state.data;
  if (!d) return;
  const list = $("#accountsList");
  list.innerHTML = d.accounts.list.map(a => `
    <article class="account-card ${a.id === d.accounts.selected ? "active" : ""}">
      <div class="account-info">
        <div class="avatar">${esc(a.name.slice(0, 1))}</div>
        <div>
          <div class="account-name">${esc(a.name)}</div>
          <div class="account-type">${a.type === "microsoft" ? "Microsoft · online" : "Offline · LAN"}</div>
        </div>
      </div>
      <div class="account-actions-cell">
        ${a.id === d.accounts.selected ? `<span class="account-badge">ativa</span>` : `<button class="ghost small" data-action="select-account" data-id="${esc(a.id)}">Usar</button>`}
        <button class="danger small" data-action="remove-account" data-id="${esc(a.id)}">Remover</button>
      </div>
    </article>
  `).join("");
}

let settingsLoaded = false;
function renderSettings() {
  const d = state.data;
  if (!d) return;
  const s = d.settings;
  const active = document.activeElement;
  const editing = active && active.closest && active.closest("#page-settings");
  if (editing) return;
  $("#ramMin").value = s.memory.min;
  $("#ramMax").value = s.memory.max;
  $("#ramMinLabel").textContent = `${s.memory.min} GB`;
  $("#ramMaxLabel").textContent = `${s.memory.max} GB`;
  $("#winWidth").value = s.window.width;
  $("#winHeight").value = s.window.height;
  $("#fullscreen").checked = Boolean(s.window.fullscreen);
  $("#hud").checked = s.core.hud !== false;
  $("#dynamicFps").checked = s.core.dynamicFps !== false;
  $("#particles").value = s.core.particles ?? 4096;
  $("#unfocusedFps").value = s.core.unfocusedFps ?? 15;
  $("#jvmPreset").value = s.jvmPreset || "balanced";
  settingsLoaded = true;
}

function updateRamLabels() {
  const min = Number($("#ramMin").value);
  const max = Number($("#ramMax").value);
  $("#ramMinLabel").textContent = `${min} GB`;
  $("#ramMaxLabel").textContent = `${max} GB`;
  if (min > max) $("#ramMax").value = min;
}

function showConsole(show = true) {
  $("#console").classList.toggle("hidden", !show);
}

function appendLog(entry) {
  state.logs.push(entry);
  if (state.logs.length > 1400) state.logs.shift();
  const body = $("#consoleBody");
  const span = document.createElement("span");
  span.className = entry.stream === "stderr" ? "log-error" : entry.stream === "system" ? "log-system" : "";
  span.textContent = `${entry.line}\n`;
  body.appendChild(span);
  while (body.childNodes.length > 1400) body.removeChild(body.firstChild);
  body.scrollTop = body.scrollHeight;
}

function switchPage(page) {
  state.page = page;
  $$(".nav-btn").forEach(btn => btn.classList.toggle("active", btn.dataset.page === page));
  $$(".page").forEach(section => section.classList.toggle("active", section.id === `page-${page}`));
  $("#pageTitle").textContent = PAGE_TITLES[page] || "CuteClient";
  if (page === "settings") renderSettings();
}

async function refresh() {
  applySnapshot(await window.cute.getState());
}

async function launch() {
  showConsole(true);
  setStatus("Preparando arquivos...", "busy");
  $("#launchBtn").disabled = true;
  $("#launchBtn").textContent = "Preparando...";
  const result = await window.cute.launch();
  if (!result.ok) {
    setStatus(result.error || "Não foi possível iniciar.", "error");
    toast(result.error || "Não foi possível iniciar.", true);
  } else {
    toast("Minecraft iniciando...");
  }
  await refresh();
}

async function stop() {
  await window.cute.stop();
  toast("Encerrando o jogo...");
  await refresh();
}

async function repair() {
  showConsole(true);
  setStatus("Verificando arquivos...", "busy");
  toast("Verificando assets e mods...");
  const result = await window.cute.repair();
  if (result.ok) {
    toast("Arquivos verificados.");
    setStatus("Pronto para iniciar.", "ready");
  } else {
    toast(result.error || "Falha ao verificar.", true);
  }
  await refresh();
}

async function addOffline(event) {
  event.preventDefault();
  const input = $("#offlineName");
  try {
    applySnapshot(await window.cute.addOffline(input.value));
    input.value = "";
    toast("Conta offline adicionada.");
  } catch (err) {
    toast(err.message || "Nick inválido.", true);
  }
}

async function loginMicrosoft() {
  showConsole(true);
  setStatus("Abrindo login Microsoft...", "busy");
  toast("Abrindo o navegador para login Microsoft...");
  try {
    applySnapshot(await window.cute.loginMicrosoft());
    toast("Conta Microsoft conectada.");
    setStatus("Pronto para iniciar.", "ready");
  } catch (err) {
    toast(err.message || "Login Microsoft falhou.", true);
    setStatus("Login Microsoft falhou.", "error");
  }
}

async function saveSettings() {
  const min = Number($("#ramMin").value);
  const max = Math.max(min, Number($("#ramMax").value));
  const patch = {
    memory: { min, max },
    window: {
      width: Number($("#winWidth").value),
      height: Number($("#winHeight").value),
      fullscreen: $("#fullscreen").checked
    },
    core: {
      hud: $("#hud").checked,
      dynamicFps: $("#dynamicFps").checked,
      particles: Number($("#particles").value),
      unfocusedFps: Number($("#unfocusedFps").value)
    },
    jvmPreset: $("#jvmPreset").value
  };
  applySnapshot(await window.cute.saveSettings(patch));
  toast("Configurações salvas.");
}

function bind() {
  $$(".nav-btn").forEach(btn => btn.addEventListener("click", () => switchPage(btn.dataset.page)));

  $("#winMin").addEventListener("click", () => window.cute.minimize());
  $("#winMax").addEventListener("click", () => window.cute.maximize());
  $("#winClose").addEventListener("click", () => window.cute.close());

  $("#versionSelect").addEventListener("change", async event => {
    applySnapshot(await window.cute.selectVersion(event.target.value));
  });
  $("#accountSelect").addEventListener("change", async event => {
    applySnapshot(await window.cute.selectAccount(event.target.value));
  });

  $("#launchBtn").addEventListener("click", launch);
  $("#stopBtn").addEventListener("click", stop);
  $("#repairBtn").addEventListener("click", repair);
  $("#offlineForm").addEventListener("submit", addOffline);
  $("#msLogin").addEventListener("click", loginMicrosoft);
  $("#saveSettings").addEventListener("click", saveSettings);
  $("#openGameFolder").addEventListener("click", () => window.cute.openFolder("game"));
  $("#openModsFolder").addEventListener("click", () => window.cute.openFolder("mods"));
  $("#openRepo").addEventListener("click", () => window.cute.openExternal("https://github.com/Ornokamiz/CuteClient"));

  $("#consoleToggle").addEventListener("click", () => showConsole($("#console").classList.contains("hidden")));
  $("#hideConsole").addEventListener("click", () => showConsole(false));
  $("#clearConsole").addEventListener("click", () => { state.logs = []; $("#consoleBody").textContent = ""; });

  $("#ramMin").addEventListener("input", updateRamLabels);
  $("#ramMax").addEventListener("input", updateRamLabels);

  document.addEventListener("click", async event => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const id = button.dataset.id;
    if (button.dataset.action === "select-version") {
      applySnapshot(await window.cute.selectVersion(id));
    } else if (button.dataset.action === "select-account") {
      applySnapshot(await window.cute.selectAccount(id));
    } else if (button.dataset.action === "remove-account") {
      applySnapshot(await window.cute.removeAccount(id));
    } else if (button.dataset.action === "open-version") {
      await window.cute.openFolder("version");
    }
  });

  window.cute.onLog(appendLog);
  window.cute.onState(snapshot => applySnapshot(snapshot));
  window.cute.onExit(() => {
    setStatus("Jogo encerrado.", "ready");
    toast("Jogo encerrado.");
  });
  window.cute.onMaximized(maximized => {
    $("#winMax").textContent = maximized ? "❐" : "□";
  });
}

async function init() {
  bind();
  try {
    await refresh();
    setStatus("Pronto para iniciar.", "ready");
  } catch (err) {
    setStatus("Falha ao carregar o launcher.", "error");
    toast(err.message || "Falha ao carregar.", true);
  }
}

init();
