import { ChessGame, type Color, type GameEvent, type PieceType, type Square } from '@chess-realms/chess-core';
import { planMove, type MovePlan } from '@chess-realms/animation';

/**
 * Presentation model of a piece. The rules have already moved it to `square`; `motion` (if any) is the
 * performance of getting there (09-ANIMATION-SPEC), sampled from `motionAt`. `dying` victims stay on the
 * board until their battle ends.
 */
export type LivePiece = {
  id: string; type: PieceType; color: Color; square: Square; dying?: boolean;
  /** Square the piece stood on when created; picks its visual variant (pawn file). */
  home: Square;
  motion?: MovePlan;
  motionAt?: number;
  /** A promoting pawn keeps looking like a pawn until it arrives (the rune pillar covers the swap). */
  promotedFrom?: PieceType;
};

let generation = 0;

export function piecesFromBoard(board: ReturnType<ChessGame['board']>): LivePiece[] {
  const g = ++generation;
  return board.flat().flatMap((p) =>
    p ? [{ id: `${g}-${p.color}${p.type}${p.square}`, type: p.type, color: p.color, square: p.square, home: p.square }] : [],
  );
}

export const piecesFromFen = (fen: string) => piecesFromBoard(new ChessGame(fen).board());

export interface ApplyOptions {
  /** Keep the captured piece (marked dying) for its battle. */
  keepVictim: boolean;
  /** Plan movement performances (3D only). */
  animate?: boolean;
  /** Move-speed setting. */
  speed?: number;
  now?: number;
}

/** Apply chess-core events to the presentation model. */
export function applyEvents(pieces: LivePiece[], events: GameEvent[], opts: ApplyOptions): LivePiece[] {
  let next = [...pieces];
  const now = opts.now ?? performance.now();
  const occupied = new Set(pieces.filter((p) => !p.dying).map((p) => p.square));
  const moveTo = (from: Square, to: Square, castling = false) => {
    next = next.map((p) => {
      if (p.dying || p.square !== from) return p;
      const motion = opts.animate ? planMove({ type: p.type, color: p.color, from, to, occupied, speed: opts.speed, castling }) : undefined;
      return { ...p, square: to, motion, motionAt: motion ? now : undefined };
    });
  };
  for (const e of events) {
    if (e.type === 'captured') {
      next = opts.keepVictim
        ? next.map((p) => (p.square === e.victim.square ? { ...p, dying: true } : p))
        : next.filter((p) => p.square !== e.victim.square);
    } else if (e.type === 'moved') moveTo(e.piece.square, e.to);
    else if (e.type === 'castled') { moveTo(e.king.from, e.king.to, true); moveTo(e.rook.from, e.rook.to, true); }
    else if (e.type === 'promoted') {
      next = next.map((p) => (!p.dying && p.square === e.square ? { ...p, type: e.to, promotedFrom: p.motion ? p.type : undefined } : p));
    }
  }
  return next;
}

/** Time at which every running performance has arrived (input waits for this, 03 §4). */
export function arrivalTime(pieces: LivePiece[]): number {
  let t = 0;
  for (const p of pieces) if (p.motion && p.motionAt !== undefined) t = Math.max(t, p.motionAt + p.motion.t.arrive);
  return t;
}

/** Fast-forward every performance to its end state (Skip). */
export const finishMotions = (pieces: LivePiece[], now = performance.now()): LivePiece[] =>
  pieces.map((p) => (p.motion ? { ...p, motionAt: now - p.motion.t.total - 1 } : p));

const FILES = 'abcdefgh';
/** Board square under a world-space point on the board plane, or null if off the board. */
export function worldToSquare(x: number, z: number): Square | null {
  const f = Math.floor(x + 4);
  const r = Math.floor(5 - z);
  return f >= 0 && f <= 7 && r >= 1 && r <= 8 ? (`${FILES[f]}${r}` as Square) : null;
}
