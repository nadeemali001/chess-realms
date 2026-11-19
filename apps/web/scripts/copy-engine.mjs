/**
 * Copies the Stockfish lite single-threaded engine (ADR-021) from node_modules into public/engine so the
 * static export and the Electron app:// shell serve it next to the app. GPL-3.0: the licence goes with it.
 */
import { copyFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const pkg = dirname(require.resolve('stockfish/package.json'));
const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'engine');
mkdirSync(out, { recursive: true });
for (const f of ['stockfish-19-lite-single.js', 'stockfish-19-lite-single.wasm']) copyFileSync(join(pkg, 'bin', f), join(out, f));
copyFileSync(join(pkg, 'Copying.txt'), join(out, 'COPYING.txt'));
console.log(`[engine] Stockfish copied to ${out}`);
