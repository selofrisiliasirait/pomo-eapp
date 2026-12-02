"use strict";

const { app, BrowserWindow, dialog, ipcMain, net, protocol, session } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { StudyStorage } = require("./storage.cjs");

const APP_URL = "pomo://app/index.html";
const WEB_FILES = new Set(["index.html", "styles.css", "learning.css", "backend.js", "learning-core.js", "data-store.js", "app.js", "learning.js"]);
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'none'; object-src 'none'; base-uri 'none'; frame-src 'none'";
const smokeTest = process.env.POMO_SMOKE_TEST === "1";
let mainWindow;
let storage;

app.setName("Pomo");
app.setPath("userData", path.resolve(process.env.POMO_DATA_DIR || path.join(app.getPath("appData"), "Pomo")));
app.commandLine.appendSwitch("disable-background-networking");
protocol.registerSchemesAsPrivileged([{ scheme: "pomo", privileges: { standard: true, secure: true, supportFetchAPI: true } }]);

function fail(error) {
  console.error(error);
  if (smokeTest) {
    if (process.env.POMO_SMOKE_REPORT) fs.writeFileSync(process.env.POMO_SMOKE_REPORT, JSON.stringify({ ok: false, error: error.stack || String(error) }));
  } else {
    dialog.showErrorBox("Pomo tidak dapat dibuka", `${error.message}\n\nData belajar disimpan di:\n${app.getPath("userData")}\n\nData yang sudah ada tetap dipertahankan.`);
  }
  app.exit(1);
}

function registerStorage() {
  function trusted(event) {
    return event.sender === mainWindow?.webContents && event.senderFrame === event.sender.mainFrame && event.senderFrame.url.split("#")[0] === APP_URL;
  }
  ipcMain.on("pomo:load", (event) => {
    try {
      if (!trusted(event)) throw new Error("Permintaan penyimpanan ditolak.");
      event.returnValue = { ok: true, data: storage.load(), info: { engine: "sqlite", name: "Pomo", path: storage.filename } };
    } catch (error) { event.returnValue = { ok: false, error: error.message }; }
  });
  ipcMain.on("pomo:save", (event, state) => {
    try {
      if (!trusted(event)) throw new Error("Permintaan penyimpanan ditolak.");
      storage.save(state);
      event.returnValue = { ok: true };
    } catch (error) { event.returnValue = { ok: false, error: error.message }; }
  });
}

async function openWindow() {
  const runtimeErrors = [];
  mainWindow = new BrowserWindow({
    title: "Pomo — Ruang untuk fokus",
    width: 1360, height: 900, minWidth: 820, minHeight: 620,
    backgroundColor: "#f5f2ec", show: false, autoHideMenuBar: true,
    icon: path.join(__dirname, "assets", "icon.ico"),
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      nodeIntegration: false, contextIsolation: true, sandbox: true,
      backgroundThrottling: false,
    },
  });
  mainWindow.setMenu(null);
  if (smokeTest) {
    mainWindow.webContents.on("preload-error", (_event, _file, error) => runtimeErrors.push(String(error)));
    mainWindow.webContents.on("console-message", (event) => { if (event.level === "error" || event.level === 3) runtimeErrors.push(event.message); });
    mainWindow.webContents.on("render-process-gone", (_event, details) => runtimeErrors.push(JSON.stringify(details)));
  }
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (url.split("#")[0] !== APP_URL) event.preventDefault();
  });
  mainWindow.webContents.on("will-attach-webview", (event) => event.preventDefault());
  mainWindow.once("ready-to-show", () => { if (!smokeTest) mainWindow.show(); });
  await mainWindow.loadURL(APP_URL);
  if (smokeTest) {
    const { runSmokeTest } = require("./smoke-test.cjs");
    await runSmokeTest(mainWindow, storage, runtimeErrors);
    app.quit();
  }
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (!mainWindow) return;
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show(); mainWindow.focus();
  });
  app.whenReady().then(async () => {
    storage = new StudyStorage(app.getPath("userData"));
    protocol.handle("pomo", (request) => {
      const url = new URL(request.url);
      const filename = url.pathname.slice(1);
      if (url.hostname !== "app" || !WEB_FILES.has(filename)) return new Response("Not found", { status: 404 });
      return net.fetch(pathToFileURL(path.join(__dirname, "..", "web", filename)).href).then((response) => {
        const headers = new Headers(response.headers);
        headers.set("Content-Security-Policy", CSP);
        return new Response(response.body, { status: response.status, headers });
      });
    });
    session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
    session.defaultSession.setPermissionCheckHandler(() => false);
    if (smokeTest) session.defaultSession.enableNetworkEmulation({ offline: true });
    session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
      callback({ cancel: /^https?:|^wss?:/i.test(details.url) });
    });
    registerStorage();
    await openWindow();
  }).catch(fail);
  app.on("window-all-closed", () => app.quit());
  app.on("will-quit", () => { storage?.close(); storage = null; });
}
