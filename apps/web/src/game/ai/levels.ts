/**
 * Vs AI (ADR-005, ADR-021): eight levels on top of Stockfish's Skill Level, with search limits and, at the
 * lowest levels, injected mistakes so beginners can win. Pure: UCI strings in and out, no worker here.
 */
import type { PromotionPiece, Square } from '@chess-realms/chess-core';

export interface AiLevel {
  level: number;
  label: string;
  /** Stockfish "Skill Level" 0–20. */
  skill: number;
  /** Search limits; the engine stops at whichever comes first. */
  depth: number;
  movetime: number;
  /** Chance (0–1) of playing a random legal move instead of the engine's choice. */
  mistake: number;
}

export const AI_LEVELS: readonly AiLevel[] = [
  { level: 1, label: 'Novice', skill: 0, depth: 1, movetime: 50, mistake: 0.35 },
  { level: 2, label: 'Apprentice', skill: 2, depth: 2, movetime: 100, mistake: 0.2 },
  { level: 3, label: 'Squire', skill: 4, depth: 3, movetime: 150, mistake: 0.1 },
  { level: 4, label: 'Knight-errant', skill: 7, depth: 5, movetime: 250, mistake: 0.04 },
  { level: 5, label: 'Captain', skill: 10, depth: 8, movetime: 400, mistake: 0 },
  { level: 6, label: 'Champion', skill: 14, depth: 12, movetime: 700, mistake: 0 },
  { level: 7, label: 'Warlord', skill: 17, depth: 16, movetime: 1000, mistake: 0 },
  { level: 8, label: 'Sovereign', skill: 20, depth: 22, movetime: 1600, mistake: 0 },
];

export const aiLevel = (n: number): AiLevel => AI_LEVELS[Math.min(AI_LEVELS.length, Math.max(1, Math.round(n))) - 1]!;

/** The AI never answers instantly: statues need a moment to "decide" (presentation only). */
export const MIN_THINK_MS = 600;

export interface UciMove { from: Square; to: Square; promotion?: PromotionPiece }

export const toUci = (m: UciMove) => `${m.from}${m.to}${m.promotion ?? ''}`;

/** Full position with move history, so the engine sees repetitions and the fifty-move count. */
export const positionCommand = (startFen: string, moves: readonly UciMove[]) =>
  `position fen ${startFen}${moves.length ? ` moves ${moves.map(toUci).join(' ')}` : ''}`;

export const optionCommands = (l: AiLevel) => [`setoption name Skill Level value ${l.skill}`];

export const goCommand = (l: AiLevel) => `go depth ${l.depth} movetime ${l.movetime}`;

/** Parses "bestmove e7e8q ponder …"; null for "bestmove (none)" or anything else. */
export function parseBestMove(line: string): UciMove | null {
  const m = /^bestmove ([a-h][1-8])([a-h][1-8])([qrbn])?\b/.exec(line.trim());
  if (!m) return null;
  return { from: m[1] as Square, to: m[2] as Square, ...(m[3] ? { promotion: m[3] as PromotionPiece } : {}) };
}

/**
 * The move to play: the engine's choice, unless the level injects a mistake (or the engine gave nothing
 * usable, e.g. it failed to load), in which case a random legal move.
 */
export function chooseMove(best: UciMove | null, legal: readonly UciMove[], l: AiLevel, rand: () => number): UciMove | null {
  if (!legal.length) return null;
  const valid = best && legal.find((m) => m.from === best.from && m.to === best.to && (m.promotion ?? 'q') === (best.promotion ?? 'q'));
  if (valid && rand() >= l.mistake) return valid;
  return legal[Math.floor(rand() * legal.length) % legal.length]!;
}
