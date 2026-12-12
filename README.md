# FilmShelf Desktop

**Theme:** FilmShelf is a movie collector catalog. You can browse 13 films across five genres, filter, search and sort them, open a detail page for each film, and manage a global basket (up to 5 copies per film).

This project wraps the original *Collector Application* (React + TypeScript + Vite + react-router) in **Electron**. It ships as a standalone desktop app, adds four native features, and applies Electron's security recommendations. The theme, styles and poster images (loaded from TMDB's CDN) are the same as in the web version.

| | |
|---|---|
| **Executable compiled for** | macOS (Apple Silicon, arm64): `release/FilmShelf-1.0.0-arm64.dmg` |
| **Electron** | 45 · electron-builder 26 |
| **Theory answers** | [THEORY.md](THEORY.md) |

## Implemented native features

| | Feature | What the user sees |
|---|---|---|
| **A** | **File-system persistence** | The basket is saved to `basket.json` in `app.getPath("userData")` after every change, and restored when the app starts. On macOS the file is at `~/Library/Application Support/FilmShelf/basket.json`. Data is validated both when it comes from the renderer and when it is read from disk. |
| **B** | **Dynamic window title** | The native title shows the current page and the basket state, e.g. `Inception — FilmShelf (3 units in basket)`. The main process blocks `page-title-updated`, so the title set over IPC always wins over `<title>`/`document.title`. |
| **C** | **Native OS notifications** | Adding a film to the basket shows a system notification such as *"Inception added to your basket – 2 of 5 copies · 3 units in total"*. Clicking it brings the window to the front. |
| **D** | **Native menu + reverse IPC** | **File → Catalog** (`⌘/Ctrl+1`), **File → My Basket** (`⌘/Ctrl+2`) and **File → Empty Basket…** (`⌘/Ctrl+⇧+⌫`, with a native confirmation dialog) send events from main to React. React then navigates or empties the basket. The menu also includes role-based items (Edit, View, Window, Close/Quit) and a Help link that opens in the default browser. |

## Scripts

```bash
npm install          # once

npm run dev          # Vite dev server + Electron window with hot reload
npm run dev:vite     # only the Vite dev server (opens in a browser; native features are disabled)
npm run build        # type-check (tsc -b) and build the React app into dist/
npm start            # build, then run the production version in Electron (loads dist/index.html)
npm run dist:dir     # build an unpacked app in release/ (release/mac-arm64/FilmShelf.app) for local testing
npm run dist         # build the installer in release/ (FilmShelf-1.0.0-arm64.dmg on macOS)
npm run lint         # oxlint
```

The mode is set only by the `NODE_ENV` environment variable, through `cross-env` in the scripts. `development` loads `http://localhost:5173`; anything else (including the packaged app) loads `dist/index.html`.

> **Note:** electron-builder refuses to write to an output path that contains shell-special characters, such as the apostrophe in `Master's work`. Run `npm run dist` / `dist:dir` from a folder whose full path has no such characters, or pass another output folder: `npx electron-builder -c.directories.output=/tmp/filmshelf-release`.

### Opening the macOS build

The app is ad-hoc signed, not notarized (that needs a paid Apple Developer ID). The first time you open it, right-click **FilmShelf.app → Open**, or allow it under *System Settings → Privacy & Security*.

## Security summary

- `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, `webSecurity: true`, `webviewTag: false` and an absolute `preload` path, all set explicitly in `electron/main.cjs`.
- `preload.cjs` exposes six single-purpose functions through `contextBridge`. It never exposes `ipcRenderer` or a generic `send`/`invoke`.
- All renderer → main calls use `invoke`/`handle`. No synchronous IPC is used.
- Every handler checks `event.senderFrame.url`: it must be the dev server's origin in development, or exactly `dist/index.html` over `file://` in production. Every payload is validated strictly, with exact keys, types and ranges.
- `will-navigate` blocks any URL outside the app. `setWindowOpenHandler` denies every new window and opens only `https:` links in the system browser.
- In production builds only, a Vite plugin replaces the `<!--CSP-->` placeholder in `index.html` with a CSP that restricts `default-src`, `script-src`, `style-src`, `img-src` (allowing TMDB's two image hosts), `connect-src`, `object-src`, `frame-src`, `base-uri` and `form-action`.
- DevTools are disabled in production (`devTools: false`, and no *Toggle DevTools* menu item). Launching with `--remote-debugging-port`/`--remote-debugging-pipe` makes the production app exit.
- Single-instance lock: a second launch focuses the existing window. On Windows, `setAppUserModelId` is called.
- Electron fuses are set at package time: `runAsNode`, `NODE_OPTIONS` and `--inspect` are disabled, and the app loads only from the asar.

## Structure

```
filmshelf-desktop/
├── build/icon.png        1024×1024 app icon (electron-builder generates .icns/.ico from it)
├── electron/
│   ├── main.cjs          main process: lifecycle, window, security, IPC handlers
│   ├── preload.cjs       contextBridge API (window.electronAPI)
│   ├── store.cjs         basket.json read/write + schema validation
│   └── menu.cjs          native application menu (main → renderer events)
├── src/                  renderer (React + TypeScript, no Node APIs)
│   ├── components/       Layout, Header, NavBar, Footer, FilterBar, ItemCardList, ItemCard, CategoryBadge, QuantityControls
│   ├── pages/            CatalogPage, BasketPage, ItemDetailPage, NotFoundPage
│   ├── data/             items.ts
│   ├── utils/            basket, filters, format, storage (IPC persistence), desktop (IPC wrappers), useDocumentTitle
│   ├── electron.d.ts     types for window.electronAPI
│   ├── App.tsx           routes, global basket state, menu listener
│   └── main.tsx          HashRouter + root
├── index.html            contains the <!--CSP--> placeholder
├── vite.config.ts        base "./" + CSP plugin
└── package.json          scripts + electron-builder "build" block
```

**Changes from the web version:** `BrowserRouter` became `HashRouter`, because under `file://` there is no server to send every path back to `index.html`. Vite's `base` is `'./'`, so asset URLs work from the file system. `localStorage` was replaced by IPC persistence. The page title now flows through the `Layout` to the main process.
