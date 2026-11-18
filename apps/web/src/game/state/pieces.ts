import { ChessGame, type Color, type GameEvent, type PieceType, type Square } from '@chess-realms/chess-core';

/** Presentation model of a piece. `dying` victims stay on the board until their finisher ends. */
export type LivePiece = {
  id: string; type: PieceType; color: Color; square: Square; from: Square; movedAt: number; dying?: boolean;
  /** Square the piece stood on when created; picks its visual variant (pawn file). */
  home: Square;
};

let generation = 0;

export function piecesFromBoard(board: ReturnType<ChessGame['board']>): LivePiece[] {
  const g = ++generation;
  return board.flat().flatMap((p) =>
    p ? [{ id: `${g}-${p.color}${p.type}${p.square}`, type: p.type, color: p.color, square: p.square, from: p.square, movedAt: 0, home: p.square }] : [],
  );
}

export const piecesFromFen = (fen: string) => piecesFromBoard(new ChessGame(fen).board());

/** Apply chess-core events to the presentation model. */
export function applyEvents(pieces: LivePiece[], events: GameEvent[], keepVictim: boolean): LivePiece[] {
  let next = [...pieces];
  const now = performance.now();
  const moveTo = (from: Square, to: Square) => {
    next = next.map((p) => (!p.dying && p.square === from ? { ...p, from, square: to, movedAt: now } : p));
  };
  for (const e of events) {
    if (e.type === 'captured') {
      next = keepVictim
        ? next.map((p) => (p.square === e.victim.square ? { ...p, dying: true } : p))
        : next.filter((p) => p.square !== e.victim.square);
    } else if (e.type === 'moved') moveTo(e.piece.square, e.to);
    else if (e.type === 'castled') { moveTo(e.king.from, e.king.to); moveTo(e.rook.from, e.rook.to); }
    else if (e.type === 'promoted') next = next.map((p) => (!p.dying && p.square === e.square ? { ...p, type: e.to } : p));
  }
  return next;
}

const FILES = 'abcdefgh';
/** Board square under a world-space point on the board plane, or null if off the board. */
export function worldToSquare(x: number, z: number): Square | null {
  const f = Math.floor(x + 4);
  const r = Math.floor(5 - z);
  return f >= 0 && f <= 7 && r >= 1 && r <= 8 ? (`${FILES[f]}${r}` as Square) : null;
}
