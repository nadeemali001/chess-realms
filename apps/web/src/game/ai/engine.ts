/**
 * Stockfish in a Web Worker (ADR-005, ADR-021): the lite single-threaded WASM build, served from
 * /engine (copied there by scripts/copy-engine.mjs). Needs no cross-origin isolation, so it works on any
 * static host and in the Electron app:// shell. Searches run one at a time; a failed engine resolves
 * searches with null and the caller falls back to a legal move, so a game can never hang on the AI.
 */
import { goCommand, optionCommands, parseBestMove, type AiLevel, type UciMove } from './levels';

const ENGINE_URL = '/engine/stockfish-19-lite-single.js';
const READY_TIMEOUT_MS = 15_000;

export class Engine {
  private worker: Worker | null = null;
  private listeners = new Set<(line: string) => void>();
  private ready: Promise<boolean> | null = null;
  private chain: Promise<unknown> = Promise.resolve();
  private searching = false;

  private start(): Promise<boolean> {
    if (this.ready) return this.ready;
    this.ready = new Promise<boolean>((resolve) => {
      let w: Worker;
      try { w = new Worker(ENGINE_URL); } catch (e) { console.warn('[ai] engine worker failed to start', e); resolve(false); return; }
      this.worker = w;
      const timer = setTimeout(() => { console.warn('[ai] engine did not answer uci'); resolve(false); }, READY_TIMEOUT_MS);
      w.onmessage = (ev: MessageEvent) => { const line = String(ev.data); for (const l of this.listeners) l(line); };
      w.onerror = (e) => { console.warn('[ai] engine error', e.message); clearTimeout(timer); resolve(false); };
      this.waitFor((l) => l === 'readyok').then(() => { clearTimeout(timer); resolve(true); });
      this.send('uci');
      this.send('isready');
    });
    return this.ready;
  }

  private send(cmd: string) { this.worker?.postMessage(cmd); }

  private waitFor(match: (line: string) => boolean, timeoutMs?: number): Promise<string | null> {
    return new Promise((resolve) => {
      const timer = timeoutMs ? setTimeout(() => { this.listeners.delete(on); resolve(null); }, timeoutMs) : undefined;
      const on = (line: string) => { if (!match(line)) return; clearTimeout(timer); this.listeners.delete(on); resolve(line); };
      this.listeners.add(on);
    });
  }

  /** Engine's best move for a position command; null if the engine is unavailable or gave none. */
  search(position: string, level: AiLevel): Promise<UciMove | null> {
    const run = this.chain.then(async () => {
      if (!(await this.start())) return null;
      for (const c of optionCommands(level)) this.send(c);
      this.send(position);
      this.searching = true;
      const answer = this.waitFor((l) => l.startsWith('bestmove'), level.movetime + 10_000);
      this.send(goCommand(level));
      const line = await answer;
      this.searching = false;
      return line ? parseBestMove(line) : null;
    });
    this.chain = run.catch(() => null);
    return run;
  }

  /** Ends the running search early (its result still arrives; callers discard stale answers). */
  stop() { if (this.searching) this.send('stop'); }

  /** Start loading now so the first AI move doesn't wait for the download. */
  warmUp() { void this.start(); }
}

let shared: Engine | null = null;
export const engine = () => (shared ??= new Engine());
