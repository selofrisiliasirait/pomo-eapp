"use strict";

const { contextBridge, ipcRenderer } = require("electron");

// Synchronous writes make clicking Close immediately after an edit safe.
// The renderer receives only these two operations, with no Node or filesystem access.
contextBridge.exposeInMainWorld("pomoDesktop", {
  loadState: () => ipcRenderer.sendSync("pomo:load"),
  saveState: (state) => ipcRenderer.sendSync("pomo:save", state),
});
