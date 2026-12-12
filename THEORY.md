# FilmShelf Desktop: Theoretical Questionnaire

## Overall architecture

```mermaid
flowchart LR
  subgraph R["Renderer (sandboxed, no Node)"]
    UI["React app<br/>src/"]
    API["window.electronAPI<br/>(typed in electron.d.ts)"]
  end
  subgraph P["Preload (isolated world)"]
    PB["preload.cjs<br/>contextBridge"]
  end
  subgraph M["Main process (Node + Electron)"]
    H["ipcMain.handle(...)<br/>origin check + validation"]
    S["store.cjs<br/>fs → userData/basket.json"]
    W["BrowserWindow.setTitle"]
    N["Notification"]
    MN["menu.cjs<br/>Menu.buildFromTemplate"]
  end
  UI --> API --> PB -- "ipcRenderer.invoke" --> H
  H --> S
  H --> W
  H --> N
  MN -- "webContents.send('menu:action')" --> PB -- "callback" --> UI
```

The app uses five IPC channels for renderer → main calls and one channel for main → renderer events:

| Channel | Direction | Payload | Returns |
|---|---|---|---|
| `app:get-info` | renderer → main (invoke) | – | `{ name, version, platform }` |
| `basket:load` | renderer → main (invoke) | – | `Record<id, quantity>` |
| `basket:save` | renderer → main (invoke) | `Record<id, quantity>` | `boolean` |
| `window:set-title` | renderer → main (invoke) | `{ pageTitle: string, totalUnits: number }` | `boolean` |
| `notification:item-added` | renderer → main (invoke) | `{ itemName: string, quantity: number, totalUnits: number }` | `boolean` |
| `menu:action` | main → renderer (send) | `{ type: 'navigate', path: '/' \| '/basket' }` or `{ type: 'clear-basket' }` | – |

Every `invoke` channel is registered through `handleTrusted()` in `main.cjs`. Before the handler runs, it checks that:

1. `event.sender` is the main window's `webContents`.
2. `event.senderFrame.url` belongs to the app. In development that means origin `http://localhost:5173`. In production it must be a `file:` URL whose path, normalised, is exactly `dist/index.html` (inside `app.asar` when packaged).

If either check fails, the call throws and the renderer's promise is rejected.

---

## Q1: Architecture and implementation of the native features

### Feature A: Data persistence in the file system

**Utility for the user.** The basket remains the same after closing the app, restarting the computer and updating the app. The data lives in a real file in the user's profile, not in Chromium's storage, so it is not lost when the browser cache is cleared or the origin changes. That matters because the app moves from `http://localhost:5173` in dev to `file://` in production, and `localStorage` is partitioned per origin.

**APIs used.**

- Electron: `app.getPath('userData')`, `ipcMain.handle`, `contextBridge.exposeInMainWorld`, `ipcRenderer.invoke`.
- Node: `fs.readFileSync`, `fs.writeFileSync`, `fs.renameSync`, `fs.mkdirSync`, `path.join`, `path.dirname`.

**Code in each process and why it lives there.**

| Process | Code | Why there |
|---|---|---|
| Renderer | `App.tsx`: a `useEffect` on mount calls `loadBasket()`. A second `useEffect` on `[basket, isBasketLoaded]` calls `saveBasket()`. `utils/storage.ts` wraps the API and filters the result against the catalog's real IDs. | The renderer owns the UI state (React), but it has no file-system access (sandbox, no Node). It can only *ask*. |
| Preload | `loadBasket: () => ipcRenderer.invoke('basket:load')` and `saveBasket: (basket) => ipcRenderer.invoke('basket:save', basket)` | The only place where `ipcRenderer` exists. It turns IPC into two narrow functions. |
| Main | `store.cjs` (`readBasket`, `writeBasket`, `validateBasketStrict`, `sanitizeBasketFromDisk`), plus the handlers in `main.cjs` | Only the main process has Node's `fs` and knows `userData`. It is the trusted side that decides what gets written to disk. |

**IPC flow, step by step.**

```mermaid
sequenceDiagram
  participant R as React (App.tsx)
  participant P as preload.cjs
  participant M as main.cjs / store.cjs
  participant D as userData/basket.json
  Note over R: on mount (useEffect [])
  R->>P: electronAPI.loadBasket()
  P->>M: invoke('basket:load')
  M->>M: isTrustedSender(event)
  M->>D: readFileSync
  D-->>M: raw text (or ENOENT)
  M->>M: JSON.parse → check version === 1 → sanitizeBasketFromDisk
  M-->>P: { "1": 2, "4": 1 }
  P-->>R: Promise resolves
  R->>R: filter by catalog IDs → setBasket → isBasketLoaded = true
  Note over R: on every basket change (useEffect [basket])
  R->>P: electronAPI.saveBasket({ 1: 3, 4: 1 })
  P->>M: invoke('basket:save', basket)
  M->>M: isTrustedSender + validateBasketStrict
  M->>D: write basket.json.tmp → rename to basket.json
  M-->>R: true / false
```

1. **`basket:load`**, renderer → main. No payload. Returns a plain object `{ [id: string]: number }`, or `{}`.
2. **`basket:save`**, renderer → main. Payload `Record<number, number>` (JSON keys travel as strings). Returns `true` if the file was written, `false` if the data was rejected or the write failed.

The file on disk has a versioned schema:

```json
{ "version": 1, "updatedAt": "2026-12-09T10:09:01.515Z", "basket": { "1": 3, "4": 1 } }
```

**Validation and defensive measures.**

- **Data from the renderer (strict):** must be a plain object (not an array, not `null`, prototype `Object.prototype`) with at most 500 entries. Every key must match `/^[1-9]\d{0,6}$/` (≤ 1 000 000). Every value must be an integer from 1 to 5. If any entry is invalid, the whole payload is rejected. Nothing partial is written.
- **Data from disk (lenient but safe):**
  - Missing file (`ENOENT`): empty basket, no warning.
  - Other read errors (e.g. permissions): warning, empty basket.
  - Corrupted JSON: warning, empty basket.
  - Wrong `version` or shape: warning, empty basket.
  - Valid file with a few bad entries: only the bad entries are dropped. One hand-edited value does not wipe the rest. This was tested with `{"1":3,"abc":2,"4":77,"25":2}`, which loads as `{1:3, 25:2}`.
- **Second check in the renderer:** `storage.ts` keeps only IDs that exist in `data/items.ts`, so a film that was removed from the catalog cannot reappear.
- **Atomic write:** the file is written to `basket.json.tmp` and then renamed, so a crash mid-write cannot leave a truncated file.
- **No overwrite at start-up:** saving is enabled only after `isBasketLoaded` is `true`. Otherwise React's first render (`{}`) would overwrite the stored basket.
- **Single-instance lock:** `requestSingleInstanceLock()` prevents two processes from writing the same JSON file concurrently.
- The path is always built with `path.join(app.getPath('userData'), 'basket.json')`. The renderer never supplies a path, so path traversal is impossible.

**Why a browser cannot do this.** A web page cannot choose where data is stored or write arbitrary files. It only has origin-scoped storage (`localStorage`, IndexedDB), which the browser may evict, the user may clear, and which is tied to one origin. The File System Access API exists only in Chromium-based browsers (not Firefox or Safari), requires a user gesture and a picker every session, and it cannot silently write to a fixed location in the user's profile.

---

### Feature B: Dynamic native window title

**Utility for the user.** The OS title bar, the macOS Window menu, the Windows taskbar and Alt-Tab / Mission Control show where the user is and how much is in the basket, e.g. `My basket — FilmShelf (5 units in basket)`, without switching to the window.

**APIs used.**

- `BrowserWindow.fromWebContents(event.sender)` and `win.setTitle()`.
- The window's `page-title-updated` event with `event.preventDefault()`.
- `ipcMain.handle`, `ipcRenderer.invoke`.

**Code in each process.**

| Process | Code | Why there |
|---|---|---|
| Renderer | Each page calls `useDocumentTitle('Catalog')`. That hook passes the title to `Layout` through react-router's outlet context. `Layout` has both `pageTitle` and `totalUnits`. Its `useEffect` calls `setWindowTitle({ pageTitle, totalUnits })` whenever either changes. | The information (current page + global basket state) only exists in React. |
| Preload | `setWindowTitle: (titleInfo) => ipcRenderer.invoke('window:set-title', titleInfo)` | A narrow bridge. |
| Main | Validates the payload, builds the final string, and calls `BrowserWindow.fromWebContents(event.sender).setTitle(...)`. Also cancels `page-title-updated`. | Only the main process can change the native window chrome. Using `fromWebContents(event.sender)` targets the window that actually sent the request, with no reliance on a global `mainWindow` variable. |

**IPC flow.**

```mermaid
sequenceDiagram
  participant Pg as Page (useDocumentTitle)
  participant L as Layout
  participant P as preload
  participant M as main
  Pg->>L: setPageTitle('Inception')
  L->>P: setWindowTitle({ pageTitle: 'Inception', totalUnits: 3 })
  P->>M: invoke('window:set-title', {...})
  M->>M: origin check, exact keys, string / integer 0–100000, strip control chars, max 80 chars
  M->>M: BrowserWindow.fromWebContents(event.sender).setTitle("Inception — FilmShelf (3 units in basket)")
  M-->>L: true
```

- Channel `window:set-title`, renderer → main.
- Data: `{ pageTitle: string, totalUnits: number }`.
- Returns `true` if the title was applied, `false` if the payload was invalid or the window no longer exists.

**Conflict with `<title>`: which one wins, and why.** In Electron, whenever the document's `<title>` changes (from `index.html` or `document.title = ...`), the window fires `page-title-updated`, and by default Electron copies that title into the native title bar. This would overwrite our IPC title on every navigation. **I chose to give priority to the native title set over IPC.** In `main.cjs` I intercept `page-title-updated` and call `event.preventDefault()`. My reasons:

1. **One source of truth.** The final string is composed in the main process from validated data. Setting `document.title` has no effect on the OS chrome. Through `setWindowTitle` the page only controls the page-name part (control characters stripped, max 80 chars), and main always appends ` — FilmShelf (…)`, so a page (or injected script) cannot set a fully arbitrary title, for example one that imitates a system dialog.
2. **Richer content.** The native title combines information the document title alone does not have in a consistent format: the page plus the global basket state.
3. **No flicker or races.** Without the interception, navigation would show `<title>` for a moment and then the IPC title.

`document.title` is still set by `Layout`, so the same code produces sensible tab titles when the renderer runs in a plain browser (`npm run dev:vite`). In Electron, that change is silently ignored.

**Validation.** Exact key set, correct types, `totalUnits` an integer from 0 to 100 000, control characters stripped, length capped at 80, an empty string replaced with the app name, and a check that the window exists and is not destroyed.

**Why a browser cannot do this.** A web page can only set `document.title`, which the browser shows inside its own tab strip, usually truncated and prefixed or suffixed by the browser. It cannot change the OS window title, the Dock/taskbar entry or the Window menu.

---

### Feature C: Native OS notifications

**Utility for the user.** Immediate feedback that appears in the OS Notification Center / Action Center even when the window is in the background, e.g. *"Inception added to your basket – 2 of 5 copies · 3 units in your basket in total."* Clicking the notification brings the app window back to the front.

**APIs used.**

- `Notification.isSupported()`, `new Notification({ title, body, silent })`, `notification.on('click')` and `notification.show()` (main-process `Notification`).
- `BrowserWindow.fromWebContents`, `win.restore()`, `win.show()`, `win.focus()`.
- `app.setAppUserModelId()` on Windows. Without it, Windows does not attribute toast notifications to the app.

**Code in each process.**

| Process | Code | Why there |
|---|---|---|
| Renderer | `handleAdd` in `App.tsx`: when a unit is actually added (film exists, below the limit), it calls `notifyItemAdded({ itemName, quantity, totalUnits })` with data from the React state. | The user action and the data (film name, new quantities) are in the UI. |
| Preload | `notifyItemAdded: (n) => ipcRenderer.invoke('notification:item-added', n)` | A narrow bridge. |
| Main | Validates, checks `Notification.isSupported()`, builds title and body, creates and shows the `Notification`, and attaches a click handler that focuses the sending window. | The main-process `Notification` is the one wired to the OS notification service. It uses the app's identity, and it works independently of the page's permission model. The main process also decides the final text, so the renderer cannot send arbitrary notification content. |

**IPC flow.**

1. The user clicks **+** on a film.
2. The renderer calls `electronAPI.notifyItemAdded({ itemName: 'Inception', quantity: 2, totalUnits: 3 })`.
3. Preload calls `invoke('notification:item-added', payload)`.
4. Main: origin check, then exact keys `itemName`/`quantity`/`totalUnits`. `itemName` must be a non-empty string (control characters removed, ≤ 120 chars). `quantity` must be an integer from 1 to 5. `totalUnits` must be an integer from 0 to 100 000.
5. Main checks `Notification.isSupported()`. If it is false, it returns `false` and nothing else happens.
6. Main creates `new Notification({ title: 'Inception added to your basket', body: '2 of 5 copies · 3 units in your basket in total.' })` and calls `.show()`.
7. The promise resolves to `true` if the notification was shown, or `false` if the payload was invalid or notifications are unsupported. If the sender fails the origin check, main throws and the promise is rejected.

**Defensive measures.** Payloads with extra or missing keys are rejected. Lengths are capped and control characters stripped. Unsupported platforms and configurations degrade gracefully. The renderer wrapper catches rejected promises, so a failed notification never breaks the add-to-basket action. The click handler checks `isDestroyed()` before touching the window.

**Why a browser cannot do this (with the same capabilities).** The Web Notifications API exists, but it needs an explicit permission prompt per origin, which users often deny. It needs a secure origin and the user's permission. The browser shows the notification under *its* name and icon, not the app's. Without a service worker and a push setup, it stops working when the tab is closed. In Electron, notifications carry the app's own identity, need no web permission prompt, and can control the native window when clicked.

---

### Feature D: Native menus and reverse IPC

**Utility for the user.** A real application menu with standard shortcuts: Catalog `⌘/Ctrl+1`, My Basket `⌘/Ctrl+2`, Empty Basket `⌘/Ctrl+⇧+⌫` with a native confirmation dialog, plus the usual Edit (copy/paste/undo), View (zoom, full screen, reload), Window and Close/Quit items. On macOS the app menu (About, Hide, Quit…) is included.

**APIs used.**

- `Menu.buildFromTemplate`, `Menu.setApplicationMenu`.
- Predefined `role`s: `appMenu`, `editMenu`, `windowMenu`, `reload`, `forceReload`, `zoomIn`, `zoomOut`, `resetZoom`, `togglefullscreen`, `close`/`quit`, `help`. `toggleDevTools` appears only in development.
- `dialog.showMessageBox`, `webContents.send`, `shell.openExternal`.
- In the preload: `ipcRenderer.on` and `ipcRenderer.removeListener`.

**Code in each process.**

| Process | Code | Why there |
|---|---|---|
| Main | `menu.cjs` builds the template. Custom items call `browserWindow.webContents.send('menu:action', action)` for the window that received the click (passed by Electron to `click(menuItem, browserWindow)`). "Empty Basket…" first shows a native `dialog.showMessageBox`. | Menus are OS chrome. Only the main process can create them, and the click happens outside any web page. |
| Preload | `onMenuAction(callback)` registers `ipcRenderer.on('menu:action', listener)` and **returns a cleanup function** that calls `removeListener`. The listener forwards only the `action` object, never the `IpcRendererEvent`, because `event.sender` *is* `ipcRenderer`. | It subscribes without ever handing `ipcRenderer` to the page. |
| Renderer | In `App.tsx`, a `useEffect` returns `subscribeToMenuActions(...)`. Its return value (the cleanup) becomes the effect's cleanup, so React unsubscribes on unmount and re-subscribes when `navigate` changes. With StrictMode's double mount there are never duplicate listeners. The handler runs real UI actions: `navigate('/')`, `navigate('/basket')`, or `setBasket({})`. | Navigation and state live in React. |

**IPC flow (main → renderer).**

```mermaid
sequenceDiagram
  participant U as User
  participant MN as Native menu (main)
  participant P as preload
  participant R as React (App.tsx)
  U->>MN: File → Empty Basket… (⌘⇧⌫)
  MN->>MN: dialog.showMessageBox → "Empty basket"
  MN->>P: webContents.send('menu:action', { type: 'clear-basket' })
  P->>R: callback({ type: 'clear-basket' })
  R->>R: isMenuAction() guard → setBasket({})
  R->>R: effect → saveBasket({}) → basket.json updated, title updated
```

- Channel `menu:action`, main → renderer, sent with `webContents.send`.
- Data: `{ type: 'navigate', path: '/' | '/basket' }` or `{ type: 'clear-basket' }`.
- No return value: it is a fire-and-forget event.

**Defensive measures.** The renderer validates incoming actions at runtime with an `isMenuAction` type guard. Only known `type`s and whitelisted paths are accepted. `onMenuAction` ignores non-function callbacks. The menu checks `browserWindow` exists and is not destroyed before sending. The destructive action asks for confirmation. *Toggle DevTools* is left out of the production menu.

**Why a browser cannot do this.** A web page cannot add entries to the OS menu bar, cannot add application menu shortcuts such as `⌘1` (the browser keeps them for its own tabs), and cannot show truly native modal dialogs. The best it can do is an HTML imitation of a menu inside the page.

---

## Q2: The four fundamental security defences

Electron combines Chromium (which renders possibly untrusted web content) with Node.js (which has full access to the OS). Any XSS, compromised dependency, or malicious remote content in the renderer is only as dangerous as the capabilities that renderer can reach. The four defences below limit those capabilities layer by layer.

### `nodeIntegration: false`

**How it works.** When `true`, Electron injects Node into the page: `require`, `process`, `module` and `Buffer` exist as globals in the renderer. With `false` (the default since Electron 5), the page's JavaScript gets only standard web APIs. In FilmShelf, `typeof require`, `typeof process` and `typeof module` all evaluate to `"undefined"` in the window.

**Attack vector prevented: XSS → Remote Code Execution.** With Node integration, one injected `<img onerror>` or a malicious npm package in the bundle can run `require('child_process').exec('…')`, read `~/.ssh`, install malware, and so on. An ordinary web bug becomes full control of the user's machine.

### `contextIsolation: true`

**How it works.** (Default since Electron 12.) The preload script and Electron's internal code run in a separate JavaScript *world* (a separate V8 context) from the page. The two worlds share the DOM but **not** their JavaScript globals or prototypes. `window`, `Array.prototype`, `Function.prototype.call`, `JSON` and so on are distinct objects in each world.

**Attack vector prevented: prototype pollution and hijacking of privileged code.** Without isolation, the page could overwrite `Array.prototype.push`, `JSON.parse` or `Function.prototype.call`, and the privileged preload code (which has `ipcRenderer`, and with `sandbox:false` even Node) would then execute attacker-controlled functions. Page scripts could also simply read variables the preload defines, for example grab its `ipcRenderer` reference. Isolation guarantees the preload's objects cannot be reached or tampered with from the page.

### `sandbox: true`

**How it works.** (Default since Electron 20.) The renderer process runs inside Chromium's OS-level sandbox, with seccomp/Seatbelt/AppContainer restrictions on system calls, file access, process creation and so on. The preload script is also restricted: it gets a small polyfilled `require` that can only load a few Electron modules (`contextBridge`, `ipcRenderer`, `webFrame`…) plus `events`, `timers` and `url`. **No `fs`, no `child_process`, no arbitrary modules.** Anything privileged has to be requested from the main process.

**Attack vector prevented: escaping the renderer after compromise.** If an attacker achieves code execution in the renderer, for example through a V8/Blink memory-corruption bug, the OS sandbox stops that native code from touching the file system or spawning processes. A second, separate sandbox-escape exploit would be needed. It also limits the damage of a bug in our own preload code.

### `contextBridge`

**How it works.** `contextBridge.exposeInMainWorld('electronAPI', api)` is the only safe channel across the isolated worlds. It **deep-copies** plain data and wraps functions in proxies, so the page receives copies whose prototypes belong to the page's world. Calling a proxy runs the original function in the preload world with copied arguments. The page never holds a reference to any preload object, so it cannot walk from `electronAPI.saveBasket` to `ipcRenderer`, `require`, or Electron internals.

**Attack vector prevented: privilege leakage across the isolation boundary.** It lets us expose a deliberately small, capability-specific API (least privilege). Even fully compromised page code can only do what those six functions allow, and the main process validates every call anyway.

### Why exposing all of `ipcRenderer`, or a generic `send(channel, data)` / `invoke(channel, data)`, is a serious vulnerability

The security model above only works if the bridge exposes **capabilities**, not **a transport**.

1. **It turns the main process's whole IPC surface into the page's API.** With `invoke(channel, data)`, XSS code can call *every* `ipcMain.handle` channel that exists, now or later. That includes channels meant for internal use, and channels added by libraries (auto-updaters, store libraries, debugging helpers). One XSS then reaches everything the most powerful handler can do: write files, open URLs, read user data. Each new handler silently widens the attack surface of a bridge that was "reviewed" once.
2. **The main process can no longer reason about intent.** With `saveBasket(basket)`, the payload and purpose are fixed, so the handler validates one shape. With a generic tunnel, the channel name is attacker-controlled, so the main process cannot tell legitimate calls from forged ones.
3. **Exposing `ipcRenderer` itself leaks the event emitter.** The page can call `ipcRenderer.on(...)` on any channel and eavesdrop on messages meant for other components, or call `removeAllListeners` to break the app. It can call `sendSync` to freeze the UI and `postMessage` to transfer ports. Callbacks receive `IpcRendererEvent` objects whose `sender` is the `ipcRenderer` again. Historically, `ipcRenderer` objects passed through the bridge have also been a path to prototype tricks that undo context isolation.
4. **It nullifies the other defences.** `nodeIntegration:false`, `contextIsolation` and `sandbox` all exist to stop the renderer from reaching privileged code. A generic IPC wrapper re-opens exactly that door, except that the privileged code now runs in the main process, which is **not** sandboxed and has full Node.

That is why FilmShelf's preload exposes only `getAppInfo`, `loadBasket`, `saveBasket`, `setWindowTitle`, `notifyItemAdded` and `onMenuAction`, with fixed channel names hard-coded in the preload. The subscription strips the event object, and every handler in main still verifies the sender's origin and validates the payload (defence in depth).

---

## Q3: Loading in development vs. production (`loadURL` vs `loadFile`)

| | `win.loadURL(url)` | `win.loadFile(filePath)` |
|---|---|---|
| **Input** | Any URL: `http(s)://`, `file://`, `data:`, custom protocols | A path on the local file system (relative to the app root, or absolute) |
| **What it does** | Navigates the `webContents` to that URL through Chromium's network stack. For `http://`, a server must answer the request. | A convenience wrapper: it converts the path to a correct `file://` URL (handling encoding and platform separators, plus optional `query`/`hash`) and calls `loadURL` |
| **Origin of the page** | That of the URL, e.g. `http://localhost:5173` (a real origin) | `file://` (an opaque origin: `self.origin` and the `Origin` header are `"null"`) |
| **Needs a server?** | Yes, for `http(s)` | No: files are read directly from disk, or from inside `app.asar` (Electron patches `fs` to read asar archives transparently) |
| **Routing** | The server can answer every path (SPA history fallback) | There is no server, so a path like `/basket` points to a file that does not exist. You need `HashRouter` (`index.html#/basket`) or a custom protocol |
| **Asset URLs** | Absolute `/assets/...` work | Must be relative (`./assets/...`), hence Vite's `base: './'`. Otherwise `/assets` resolves to the root of the file system |

### When each one is used in FilmShelf

**Development (`npm run dev`, `NODE_ENV=development`).** `concurrently` starts the Vite dev server. `wait-on` waits until `localhost:5173` accepts connections, and then Electron starts. `main.cjs` calls **`loadURL('http://localhost:5173')`**. A server is needed here because Vite transforms TypeScript/JSX on demand, serves ES modules unbundled, and pushes **Hot Module Replacement** updates over a WebSocket, so edits to `src/` show up instantly in the Electron window without rebuilding. That is also why the CSP is *not* injected in dev: Vite's HMR client uses inline scripts and a WebSocket connection that a strict CSP would block. In this mode the IPC origin check accepts only the `http://localhost:5173` origin, and `will-navigate` allows only that origin.

**Production (`npm start` and the packaged app).** `npm run build` (`tsc -b && vite build`) produces a static, bundled, minified `dist/` with the CSP `<meta>` injected by the Vite plugin. `main.cjs` calls **`loadFile(path.join(__dirname, '../dist/index.html'))`**. A packaged desktop app must work offline and without Node.js or a dev server on the user's machine, so loading files that ship inside the app bundle is the natural choice. `__dirname` makes the path independent of the current working directory. In the installed app it resolves to `…/FilmShelf.app/Contents/Resources/app.asar/electron`, so the page loads from `app.asar/dist/index.html`. In this mode the IPC origin check and `will-navigate` accept only that exact `file://` path.

**How the mode is chosen.** The mode comes only from the environment, never from editing code. `cross-env NODE_ENV=development` in the `dev` script and `NODE_ENV=production` in `start` work on every OS. `main.cjs` computes `isDev = process.env.NODE_ENV === 'development' && !app.isPackaged`. The extra `!app.isPackaged` guarantees that an installed build can never be pushed into dev mode, which would load whatever program is listening on `localhost:5173` and enable DevTools, just by setting an environment variable.
