# Piano & Recording Studio

A small, standalone **desktop app** (Electron) with two screens, extracted
verbatim from the `ministry-hub` project:

- **Piano** — an on-screen, playable instrument (multiple voices, computer-
  keyboard mapping, scales/chords, recording).
- **Recording Studio** — a multitrack recorder/editor (layered tracks, clips,
  effects, tempo grid, mixdown).

It runs **fully offline**. There's no backend, no sign-in, and no Firebase
project to configure. All projects, songs, and recordings are saved to an
**on-disk local file database** (one JSON file per document) in the app's
user-data directory, scoped to a single local user.

## Run it (desktop)

```bash
npm install
npm run electron:dev
```

This starts Vite and opens the Electron desktop window. A microphone
permission prompt appears the first time you record.

To run a built (non-dev) desktop app:

```bash
npm run app
```

## Where data is stored

In Electron, documents live as individual JSON files under the OS user-data
directory (`app.getPath('userData')/database`) — on macOS,
`~/Library/Application Support/piano-recording-studio/database`. Writes are
atomic (temp file + rename) and survive across restarts; there's no size quota.

You can open this folder any time from the menu bar: **File → Reveal Database
in Finder**. To make a single-file portable backup of everything, use
**File → Export Database…**, which writes one JSON file containing every
document.

## Browser dev mode (optional)

```bash
npm run dev
```

Opens the renderer in a plain browser tab (default http://localhost:5174). In
this mode there's no Electron file database, so data falls back to the
browser's `localStorage`. Handy for quick UI iteration.

## Package a distributable

```bash
npm run dist
```

Builds the renderer and runs `electron-builder` to produce a `.dmg` (macOS),
`.nsis` installer (Windows), or `AppImage` (Linux) in `release/`. On Apple
Silicon this produces `release/Piano & Recording Studio-1.0.0-arm64.dmg` plus
the ready-to-run `release/mac-arm64/Piano & Recording Studio.app`.

### Install the built macOS app

1. Open the `.dmg` in `release/` and drag **Piano & Recording Studio** into
   **Applications**.
2. The build is **not code-signed** (no Apple Developer ID), so the first launch
   is blocked by Gatekeeper. **Right-click the app → Open → Open** to approve it
   once; after that it opens normally. (Alternatively, run
   `xattr -dr com.apple.quarantine "/Applications/Piano & Recording Studio.app"`.)

The packaged app uses the exact same on-disk database described above, so data
created in dev and in the installed app share one location.

## How it was assembled

The actual piano and recording-studio code is copied **unchanged** from
ministry-hub:

- `src/pages/studio/` — Studio (piano): `Studio.jsx`, `Studio.css`, `synth.js`
- `src/pages/multitrack/` — Recording Studio: `Multitrack.jsx`, `Multitrack.css`, `engine.js`
- `src/services/`, `src/lib/userStore.js`, `src/utils/stemsLibrary.js` — the data layer

Only the plumbing was swapped so it can stand alone with no backend:

- `src/fake/firestore.js` — a tiny stand-in for the Firebase Firestore SDK.
  It's aliased to `firebase/firestore` in `vite.config.js`, so the verbatim
  data-layer files talk to it unchanged. It writes to the Electron on-disk file
  database (`window.localDB`) when available, and falls back to `localStorage`
  in a plain browser tab.
- `electron/main.cjs`, `electron/preload.cjs`, `electron/fileDB.cjs` — the
  desktop shell: a `BrowserWindow`, a `contextBridge`-exposed `localDB` bridge,
  and the on-disk JSON-file-per-document database with atomic writes.
- `src/lib/firebase.js` — exports a local `db` handle and a fixed,
  always-signed-in local user.
- `src/lib/userStorage.js` — keeps audio inline as `data:` URLs instead of
  uploading to Firebase Storage.
- `src/context/AuthContext.jsx` — a no-op auth provider with one local user.
- `src/components/layout/NavRail.jsx` — a minimal two-link nav (the original
  rail wired up the whole ministry-hub app).
- `src/App.jsx` — uses `HashRouter` (and `base: './'` in `vite.config.js`) so
  routing works when Electron loads the built app from a `file://` URL.

### Not included

Multi-user collaboration and "share to chat" features depend on a live shared
backend, so they're inert in this standalone build (they degrade gracefully —
nothing crashes, there's just nobody to share with).
