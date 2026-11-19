/**
 * Chess Realms desktop shell (ADR-012). Loads the web app's static export over a private app:// scheme,
 * exposes a tiny save API (app-data JSON file) and Quit through the preload bridge.
 * Dev: CR_DEV_URL=http://localhost:3000 loads the Next dev server instead.
 */
const { app, BrowserWindow, ipcMain, net, protocol, shell } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const DEV_URL = process.env.CR_DEV_URL;
// Packaged: Resources/web. From the repo: apps/web/out. (Checked on disk: the bundle keeps Electron's
// executable name, so app.isPackaged can't be relied on.)
const BUNDLED_WEB = path.join(process.resourcesPath, 'web');
const WEB_ROOT = require('node:fs').existsSync(path.join(BUNDLED_WEB, 'index.html')) ? BUNDLED_WEB : path.join(__dirname, '..', '..', 'web', 'out');
const SAVE_FILE = () => path.join(app.getPath('userData'), 'save.json');

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
]);

function serveExport() {
  protocol.handle('app', async (req) => {
    const { pathname } = new URL(req.url);
    let rel = decodeURIComponent(pathname).replace(/^\/+/, '') || 'index.html';
    let file = path.normalize(path.join(WEB_ROOT, rel));
    if (!file.startsWith(WEB_ROOT)) return new Response('Forbidden', { status: 403 });
    try {
      const st = await fs.stat(file);
      if (st.isDirectory()) file = path.join(file, 'index.html');
    } catch {
      // Unknown route: fall back to the app shell (single-page app).
      if (!path.extname(rel)) file = path.join(WEB_ROOT, 'index.html');
    }
    try {
      const res = await net.fetch(pathToFileURL(file).toString());
      // Stockfish (ADR-021) streams its .wasm, which needs the exact MIME type; don't rely on file:// sniffing.
      if (file.endsWith('.wasm')) return new Response(res.body, { status: res.status, headers: { 'Content-Type': 'application/wasm' } });
      return res;
    } catch {
      return new Response('Not found', { status: 404 });
    }
  });
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 600,
    backgroundColor: '#0f0d14',
    title: 'Chess Realms',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });
  win.once('ready-to-show', () => win.show());
  // External links open in the system browser; the app never navigates away from itself.
  win.webContents.setWindowOpenHandler(({ url }) => { void shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith('app://') && !(DEV_URL && url.startsWith(DEV_URL))) e.preventDefault();
  });
  void win.loadURL(DEV_URL ?? 'app://bundle/index.html');
  return win;
}

ipcMain.handle('save:read', async () => {
  try { return await fs.readFile(SAVE_FILE(), 'utf8'); } catch { return null; }
});
ipcMain.handle('save:write', async (_e, json) => {
  if (typeof json !== 'string' || json.length > 2_000_000) return;
  const tmp = `${SAVE_FILE()}.tmp`;
  await fs.mkdir(path.dirname(SAVE_FILE()), { recursive: true });
  await fs.writeFile(tmp, json, 'utf8');
  await fs.rename(tmp, SAVE_FILE()); // atomic replace: a crash never leaves a half-written save
});
ipcMain.handle('save:clear', async () => { await fs.rm(SAVE_FILE(), { force: true }); });
ipcMain.on('app:quit', () => app.quit());

app.whenReady().then(() => {
  serveExport();
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => app.quit());
