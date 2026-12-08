// Cyber Zombie Attack desktop app (Windows and Mac).
// The game itself is index.html plus music/, exactly as in the browser. This file opens it in a window,
// serves it from the app:// scheme (so audio and saved progress behave like a website) and checks the
// project's GitHub Releases for new versions when the player presses Check for updates in Settings.
"use strict";
const { app, BrowserWindow, ipcMain, protocol, net, shell, Menu } = require("electron");
const path = require("path");
const { pathToFileURL } = require("url");

// The game is served as app://game/index.html. A standard, secure scheme gives the page a real origin,
// so localStorage persists, fetch() works for the sound clips and the music can go through Web Audio.
protocol.registerSchemesAsPrivileged([
  { scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } }
]);

const ROOT = path.join(__dirname, "..");
const RELEASES = "https://github.com/Vis6473/Comptia-Study-game/releases/latest";
// Squirrel.Mac only installs updates into a signed, notarized app. Until the Mac build is signed,
// Mac players get a link to the download page instead of an in-place install. The release workflow
// turns this on by itself once signing secrets are added (see desktop/README.md).
// The release workflow sets "macSigned" in the packaged package.json when it signs the Mac build.
const MAC_SIGNED = (() => {
  try {
    return require("../package.json").macSigned === true;
  } catch (e) {
    return false;
  }
})();

let win = null;
let updater = null;
let updateState = { state: "idle" };

function getUpdater() {
  if (updater) return updater;
  try {
    updater = require("electron-updater").autoUpdater;
  } catch (e) {
    return null;
  }
  updater.autoDownload = false;
  updater.autoInstallOnAppQuit = true;
  updater.on("checking-for-update", () => send({ state: "checking" }));
  updater.on("update-available", (i) => send({ state: "available", version: i.version, notes: notes(i), canInstall: canInstall() }));
  updater.on("update-not-available", (i) => send({ state: "current", version: i.version }));
  updater.on("download-progress", (p) => send({ state: "downloading", percent: Math.round(p.percent || 0), version: updateState.version }));
  updater.on("update-downloaded", (i) => send({ state: "ready", version: i.version }));
  updater.on("error", (e) => send({ state: "error", message: friendly(e, updateState.state === "downloading" ? "download" : "") }));
  return updater;
}

const canInstall = () => process.platform !== "darwin" || MAC_SIGNED;
const notes = (i) => {
  const n = i && i.releaseNotes;
  if (!n) return "";
  const t = Array.isArray(n) ? n.map((x) => x.note || "").join("\n") : String(n);
  return t.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 400);
};
function friendly(e, during) {
  const m = String((e && e.message) || e || "");
  if (during === "download") return "The download didn't finish. Try again, or get it from the download page.";
  if (/ENOTFOUND|ETIMEDOUT|ECONNREFUSED|ERR_INTERNET|net::/i.test(m)) return "Couldn't reach GitHub. Check your internet connection and try again.";
  if (/404|No published versions|Unable to find latest version|latest\.yml|latest-mac\.yml/i.test(m)) return "No desktop release is published on GitHub yet.";
  return "The update check failed: " + m.split("\n")[0].slice(0, 160);
}
function send(s) {
  updateState = Object.assign({}, s);
  if (win && !win.isDestroyed()) win.webContents.send("cza:update", updateState);
}

ipcMain.handle("cza:info", () => ({
  version: app.getVersion(),
  platform: process.platform,
  packaged: app.isPackaged,
  canInstall: canInstall(),
  state: updateState
}));
ipcMain.handle("cza:check", async () => {
  if (!app.isPackaged) {
    send({ state: "error", message: "Updates work in the installed app, not in a development run." });
    return updateState;
  }
  const u = getUpdater();
  if (!u) {
    send({ state: "error", message: "The updater isn't available in this build." });
    return updateState;
  }
  // Give up after 30 seconds so the button never stays on Checking.
  const timer = setTimeout(() => {
    if (updateState.state === "checking") send({ state: "error", message: "GitHub didn't answer. Check your internet connection and try again." });
  }, 30000);
  try {
    await u.checkForUpdates();
  } catch (e) {
    send({ state: "error", message: friendly(e) });
  } finally {
    clearTimeout(timer);
  }
  return updateState;
});
ipcMain.handle("cza:download", async () => {
  if (!canInstall()) {
    shell.openExternal(RELEASES);
    return updateState;
  }
  const u = getUpdater();
  if (!u) return updateState;
  send({ state: "downloading", percent: 0, version: updateState.version });
  try {
    await u.downloadUpdate();
  } catch (e) {
    send({ state: "error", message: friendly(e, "download") });
  }
  return updateState;
});
ipcMain.handle("cza:install", () => {
  const u = getUpdater();
  if (u && updateState.state === "ready") setImmediate(() => u.quitAndInstall(false, true));
  return true;
});
ipcMain.handle("cza:releases", () => shell.openExternal(RELEASES));

// Serve files from the app folder, never from outside it.
function serve(req) {
  const u = new URL(req.url);
  let rel = decodeURIComponent(u.pathname).replace(/^\/+/, "") || "index.html";
  const file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT + path.sep)) return new Response("Not found", { status: 404 });
  return net.fetch(pathToFileURL(file).toString(), { headers: req.headers });
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 360,
    minHeight: 480,
    backgroundColor: "#070b12",
    title: "Cyber Zombie Attack",
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
      spellcheck: false
    }
  });
  win.once("ready-to-show", () => win.show());
  // Study links (YouTube, Professor Messer, Microsoft Learn...) open in the player's own browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (e, url) => {
    if (url.startsWith("app://game/")) return;
    e.preventDefault();
    if (/^https?:/i.test(url)) shell.openExternal(url);
  });
  // F11 toggles full screen like a browser; Ctrl/Cmd+Shift+I opens the developer tools for debugging.
  win.webContents.on("before-input-event", (e, input) => {
    if (input.type !== "keyDown") return;
    if (input.key === "F11") {
      win.setFullScreen(!win.isFullScreen());
      e.preventDefault();
    } else if (input.key.toLowerCase() === "i" && input.shift && (input.control || input.meta)) {
      win.webContents.toggleDevTools();
      e.preventDefault();
    }
  });
  win.loadURL("app://game/index.html");
  win.on("closed", () => (win = null));
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
  app.whenReady().then(() => {
    protocol.handle("app", serve);
    if (process.platform === "darwin") {
      // Keep the standard Mac menu (copy and paste, quit, full screen) without the developer entries.
      Menu.setApplicationMenu(Menu.buildFromTemplate([{ role: "appMenu" }, { role: "editMenu" }, { role: "viewMenu" }, { role: "windowMenu" }]));
    } else {
      Menu.setApplicationMenu(null);
    }
    createWindow();
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
