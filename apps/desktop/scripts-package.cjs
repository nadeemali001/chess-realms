/**
 * Package the macOS app using Electron's documented "manual distribution" layout (no electron-builder:
 * pnpm 12 blocks its git-hosted subdependency; @electron/packager's unzip step dies under Node 26).
 * Copies the prebuilt Electron.app, adds Resources/app (main + preload) and Resources/web (static export),
 * renames the bundle, ad-hoc signs it, and builds an unsigned dmg. Real signing/notarisation: Phase 5.
 */
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = __dirname;
const NAME = 'Chess Realms';
const web = path.join(root, '..', 'web', 'out');
const out = path.join(root, 'release');
const run = (cmd, args) => execFileSync(cmd, args, { stdio: 'inherit' });

if (!fs.existsSync(path.join(web, 'index.html'))) throw new Error('Run the web export first (pnpm web:export).');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const electronApp = path.join(path.dirname(require.resolve('electron/package.json')), 'dist', 'Electron.app');

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const app = path.join(out, `${NAME}.app`);
run('ditto', [electronApp, app]); // ditto keeps symlinks, permissions and framework structure

const res = path.join(app, 'Contents', 'Resources');
fs.rmSync(path.join(res, 'default_app.asar'), { force: true });
const appDir = path.join(res, 'app');
fs.mkdirSync(appDir, { recursive: true });
fs.cpSync(path.join(root, 'src'), path.join(appDir, 'src'), { recursive: true });
fs.writeFileSync(path.join(appDir, 'package.json'), JSON.stringify({ name: 'chess-realms', productName: NAME, version: pkg.version, main: pkg.main }, null, 2));
fs.cpSync(web, path.join(res, 'web'), { recursive: true });

const plist = path.join(app, 'Contents', 'Info.plist');
for (const [k, v] of [['CFBundleName', NAME], ['CFBundleDisplayName', NAME], ['CFBundleIdentifier', 'com.chessrealms.app'],
  ['CFBundleShortVersionString', pkg.version], ['CFBundleVersion', pkg.version], ['LSApplicationCategoryType', 'public.app-category.board-games']]) {
  run('plutil', ['-replace', k, '-string', v, plist]);
}
// Modifying the bundle invalidates Electron's signature; Apple Silicon needs at least an ad-hoc one.
run('codesign', ['--force', '--deep', '--sign', '-', app]);

const dmg = path.join(out, `Chess-Realms-${pkg.version}-${process.arch}.dmg`);
run('hdiutil', ['create', '-volname', NAME, '-srcfolder', app, '-ov', '-format', 'UDZO', dmg]);
console.log(`\nApp: ${app}\nDMG: ${dmg}`);
