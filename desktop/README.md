# Desktop apps (Windows and Mac)

The desktop apps are the same game as the browser version: `index.html` and `music/`, opened in an [Electron](https://www.electronjs.org/) window. Nothing in the game is copied or forked, so every change to `index.html` ships in the next desktop release.

## Files

- `package.json` (repo root): the app's name, version and the `electron-builder` settings (installers, icon, GitHub Releases).
- `desktop/main.js`: opens the window, serves the game from `app://game/` and runs the updater.
- `desktop/preload.js`: gives the page `window.desktopApp` (version, Check for updates, Download, Restart and update). Settings shows an **App updates** panel only when it exists, so the browser version doesn't change.
- `desktop/build/icon.png`: the app icon (1024 px). electron-builder makes the Windows `.ico` and Mac `.icns` from it.
- `.github/workflows/desktop.yml`: builds both apps.

## Run it on your computer

```
npm install
npm start
```

`npm run dist:win` or `npm run dist:mac` builds an installer into `dist/` (a Mac build needs a Mac).

## Publish a new version

1. Merge the changes to `main`.
2. On GitHub, open **Actions › Desktop apps › Run workflow**. Leave the version empty to go up one patch number (1.0.0 → 1.0.1), or type one, like `1.1.0`.
3. The workflow makes a draft release, builds the Windows installer and the Mac apps (Apple silicon and Intel), uploads them, then publishes the release.

Players then press **Settings › App updates › Check for updates**. Every pull request that touches the game also builds both apps and attaches them to the workflow run, so a build can be tried before it's released.

## What players see

- **Windows:** `Cyber-Zombie-Attack-Setup-<version>.exe`. Until the app is signed, Windows SmartScreen says "Windows protected your PC": click **More info › Run anyway**. Updates download and install from Settings (Restart and update).
- **Mac:** `Cyber-Zombie-Attack-<version>-arm64.dmg` (Apple silicon) or `-x64.dmg` (Intel). Until the app is signed and notarized, macOS blocks the first launch: open **System Settings › Privacy & Security** and click **Open Anyway**. The build signs the app ad hoc (no certificate) so that this works; version 1.0.0 was built with no signature at all, and macOS called it damaged. If macOS still says an app "is damaged", run `xattr -cr "/Applications/Cyber Zombie Attack.app"` in Terminal once. Apple only lets an app replace itself when it's signed, so until then the Update button finds the new version and opens the download page; drag the new app into Applications over the old one.
- **Progress:** the app keeps its own saved progress, separate from any browser. To move progress over, use **Settings › Save file › Download save file** in the browser and **Load save file** in the app. Updating the app keeps progress.
- Fonts come from Google Fonts, so with no internet the app falls back to system fonts. Everything else works offline.

## Signing (later)

The workflow signs automatically once these repository secrets exist (**Settings › Secrets and variables › Actions**):

| Secret | What it is |
|---|---|
| `MAC_CERT_P12` | A **Developer ID Application** certificate exported as .p12, base64 encoded. Needs the Apple Developer Program ($99 a year). |
| `MAC_CERT_PASSWORD` | The .p12's password. |
| `APPLE_ID` | The Apple ID of the developer account, for notarization. |
| `APPLE_APP_SPECIFIC_PASSWORD` | An app-specific password from account.apple.com. |
| `APPLE_TEAM_ID` | The 10-character team ID from developer.apple.com. |
| `WIN_CERT_PFX` | A Windows code signing certificate as .pfx, base64 encoded (optional; removes the SmartScreen warning over time). |
| `WIN_CERT_PASSWORD` | The .pfx's password. |

With the Mac secrets set, the workflow notarizes the Mac app and marks it signed, and the Update button then installs updates in place on Macs too. Windows certificates sold today often live on a hardware token or in a cloud service (Azure Trusted Signing is the cheapest); those need a small change to the workflow instead of `WIN_CERT_PFX`.

## iPhone and iPad (planned)

The plan is [Capacitor](https://capacitorjs.com/), which wraps the same `index.html` and `music/` in a native iOS app for iPhone and iPad (and an Android app, which also covers the Surface Duo). It needs a Mac with Xcode and the Apple Developer Program. App Store apps update through the App Store, so the App updates panel stays hidden there (it only shows when `window.desktopApp` exists).
