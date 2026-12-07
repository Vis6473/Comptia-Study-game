// Gives the game page a small, safe bridge to the desktop app's updater. The page checks for
// window.desktopApp and only shows the App updates panel in Settings when it exists, so the
// browser version is unchanged.
"use strict";
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("desktopApp", {
  info: () => ipcRenderer.invoke("cza:info"),
  check: () => ipcRenderer.invoke("cza:check"),
  download: () => ipcRenderer.invoke("cza:download"),
  install: () => ipcRenderer.invoke("cza:install"),
  openReleases: () => ipcRenderer.invoke("cza:releases"),
  onUpdate: (fn) => {
    const h = (_e, s) => fn(s);
    ipcRenderer.on("cza:update", h);
    return () => ipcRenderer.removeListener("cza:update", h);
  }
});
