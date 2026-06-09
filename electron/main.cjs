/* Electron main process — owns the window and the on-disk database.
   The renderer talks to the database over IPC via preload.cjs. */

const { app, BrowserWindow, ipcMain, shell, Menu, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const db = require('./fileDB.cjs');

const isDev = !!process.env.ELECTRON_START_URL;

/* Dev runs use a separate userData dir so a running packaged build never
   collides with `npm run electron:dev` over the single-instance lock
   (otherwise the dev instance can't get the lock and quits instantly). */
if (isDev) {
  app.setPath('userData', path.join(app.getPath('userData'), '..', 'piano-recording-studio-dev'));
}

/* ── Local database IPC (synchronous; see preload.cjs) ──────── */
ipcMain.on('localdb:get',    (e, p)   => { e.returnValue = db.get(p); });
ipcMain.on('localdb:set',    (e, msg) => { e.returnValue = db.set(msg.path, msg.data); });
ipcMain.on('localdb:delete', (e, p)   => { e.returnValue = db.del(p); });
ipcMain.on('localdb:list',   (e)      => { e.returnValue = db.listAll(); });
ipcMain.on('localdb:dir',    (e)      => { e.returnValue = db.dir(); });
ipcMain.handle('localdb:reveal', () => shell.openPath(db.dir()));

let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1320,
    height: 880,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#08071a',
    title: 'Piano & Recording Studio',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => { mainWindow = null; });

  // Open external links in the user's real browser, never inside the app.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) { shell.openExternal(url); }
    return { action: 'deny' };
  });

  // In dev we point at the Vite server; in production we load the build.
  if (isDev) {
    mainWindow.loadURL(process.env.ELECTRON_START_URL);
    mainWindow.webContents.openDevTools({ mode: 'detach' });
  } else {
    mainWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

/* ── Application menu ─────────────────────────────────────────── */
function buildMenu() {
  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac ? [{ role: 'appMenu' }] : []),
    {
      label: 'File',
      submenu: [
        {
          label: 'Reveal Database in Finder',
          click: () => shell.openPath(db.dir()),
        },
        {
          label: 'Export Database…',
          click: () => exportDatabase(),
        },
        { type: 'separator' },
        isMac ? { role: 'close' } : { role: 'quit' },
      ],
    },
    { role: 'editMenu' },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    { role: 'windowMenu' },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

/* Write every stored document into a single portable JSON backup file. */
async function exportDatabase() {
  const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
    title: 'Export Database',
    defaultPath: `piano-studio-backup-${new Date().toISOString().slice(0, 10)}.json`,
    filters: [{ name: 'JSON', extensions: ['json'] }],
  });
  if (canceled || !filePath) return;
  const dump = {};
  for (const docPath of db.listAll()) {
    const raw = db.get(docPath);
    if (raw != null) { try { dump[docPath] = JSON.parse(raw); } catch { dump[docPath] = raw; } }
  }
  fs.writeFileSync(filePath, JSON.stringify({ exportedAt: new Date().toISOString(), documents: dump }, null, 2));
  dialog.showMessageBox(mainWindow, { type: 'info', message: 'Database exported.', detail: filePath });
}

/* ── Single-instance lock: a second launch focuses the first window ─ */
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    db.init(path.join(app.getPath('userData'), 'database'));
    buildMenu();
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
