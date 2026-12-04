const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("cute", {
  getState: () => ipcRenderer.invoke("state:get"),
  selectVersion: id => ipcRenderer.invoke("version:select", id),
  selectAccount: id => ipcRenderer.invoke("account:select", id),
  addOffline: name => ipcRenderer.invoke("account:addOffline", name),
  loginMicrosoft: () => ipcRenderer.invoke("account:loginMicrosoft"),
  removeAccount: id => ipcRenderer.invoke("account:remove", id),
  saveSettings: patch => ipcRenderer.invoke("settings:save", patch),
  launch: () => ipcRenderer.invoke("launch:start"),
  stop: () => ipcRenderer.invoke("launch:stop"),
  repair: () => ipcRenderer.invoke("system:repair"),
  openFolder: kind => ipcRenderer.invoke("system:openFolder", kind),
  openExternal: url => ipcRenderer.invoke("system:openExternal", url),
  minimize: () => ipcRenderer.invoke("window:minimize"),
  maximize: () => ipcRenderer.invoke("window:maximize"),
  close: () => ipcRenderer.invoke("window:close"),
  onLog: callback => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on("launcher:log", handler);
    return () => ipcRenderer.removeListener("launcher:log", handler);
  },
  onState: callback => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on("launcher:state", handler);
    return () => ipcRenderer.removeListener("launcher:state", handler);
  },
  onExit: callback => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on("launcher:exit", handler);
    return () => ipcRenderer.removeListener("launcher:exit", handler);
  },
  onMaximized: callback => {
    const handler = (_event, payload) => callback(payload);
    ipcRenderer.on("window:maximized", handler);
    return () => ipcRenderer.removeListener("window:maximized", handler);
  }
});
