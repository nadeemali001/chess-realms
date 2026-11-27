/**
 * chess-core — authoritative game state for Chess Realms (ADR-004).
 *
 * Rules come from chess.js. Every applied move returns a list of GameEvents
 * that the presentation layer turns into animations and finishers. Endings that
 * are not moves (resignation, agreed draw, timeout) are also reported as events.
 * Nothing here knows about rendering or timing.
 */
import { Chess, type Move, type Square } from 'chess.js';

export type Color = 'w' | 'b';
export type PieceType = 'p' | 'n' | 'b' | 'r' | 'q' | 'k';
export type PromotionPiece = Exclude<PieceType, 'p' | 'k'>;
export type { Square };

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export const other = (c: Color): Color => (c === 'w' ? 'b' : 'w');

export interface PieceRef {
  type: PieceType;
  color: Color;
  square: Square;
}

export type GameResult = '1-0' | '0-1' | '1/2-1/2';

export type GameOverReason =
  | 'checkmate'
  | 'stalemate'
  | 'insufficient-material'
  | 'threefold-repetition'
  | 'fifty-move-rule'
  | 'resignation'
  | 'draw-agreement'
  | 'timeout'
  /** Flag fell, but the opponent cannot possibly mate: draw. */
  | 'timeout-vs-insufficient-material';

export type GameOver = { type: 'gameOver'; result: GameResult; reason: GameOverReason };

export type GameEvent =
  | { type: 'moved'; piece: PieceRef; to: Square; san: string }
  /** `victim.square` is where the victim stood (differs from `to` for en passant). */
  | { type: 'captured'; attacker: PieceRef; victim: PieceRef; enPassant: boolean }
  | { type: 'castled'; color: Color; side: 'king' | 'queen'; king: { from: Square; to: Square }; rook: { from: Square; to: Square } }
  | { type: 'promoted'; color: Color; square: Square; to: PieceType }
  /** `color` is the side whose king is in check. */
  | { type: 'check'; color: Color; kingSquare: Square }
  | GameOver;

export type MoveInput = string | { from: Square; to: Square; promotion?: PromotionPiece };

export interface PlayedMove {
  ply: number;
  color: Color;
  san: string;
  /** The moving piece (before any promotion). */
  piece: PieceType;
  from: Square;
  to: Square;
  captured?: PieceType;
  promotion?: PromotionPiece;
  /** FEN after this move. */
  fen: string;
}

const CASTLE_ROOKS = {
  w: { king: { from: 'h1', to: 'f1' }, queen: { from: 'a1', to: 'd1' } },
  b: { king: { from: 'h8', to: 'f8' }, queen: { from: 'a8', to: 'd8' } },
} as const satisfies Record<Color, Record<'king' | 'queen', { from: Square; to: Square }>>;

const PIECE_VALUE: Record<PieceType, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/**
 * Long notation for the move list (owner request, ADR-030): both squares, as marked on the board.
 * `e2-e4`, `Ng8-f6`, `g7xh6`, `Qd1xd5`, `e7-e8=Q`; castling as the king's move (`Ke1-g1`); `+`/`#` kept.
 */
export function longNotation(m: Pick<PlayedMove, 'san' | 'piece' | 'from' | 'to' | 'captured' | 'promotion'>): string {
  const letter = m.piece === 'p' ? '' : m.piece.toUpperCase();
  const promo = m.promotion ? `=${m.promotion.toUpperCase()}` : '';
  const suffix = m.san.match(/[+#]$/)?.[0] ?? '';
  return `${letter}${m.from}${m.captured ? 'x' : '-'}${m.to}${promo}${suffix}`;
}

export class ChessGame {
  private chess: Chess;
  private ending: GameOver | null = null;
  readonly startFen: string;

  constructor(fen?: string) {
    this.chess = fen ? new Chess(fen) : new Chess();
    this.startFen = this.chess.fen();
  }

  /**
   * Rebuild a game from PGN (save/continue). Keeps a custom start position (FEN header) and
   * restores a positional ending (checkmate, stalemate, …) if the last move produced one.
   * Throws if the PGN is invalid.
   */
  static fromPgn(pgn: string): ChessGame {
    const tmp = new Chess();
    tmp.loadPgn(pgn);
    const headers = tmp.getHeaders();
    const g = new ChessGame(headers.FEN);
    for (const san of tmp.history()) g.chess.move(san);
    for (const [k, v] of Object.entries(headers)) if (k !== 'Result') g.chess.setHeader(k, v);
    const last = g.chess.history({ verbose: true }).at(-1);
    if (last) {
      const over = g.positionalEnding(last.color);
      if (over) g.end(over);
    }
    return g;
  }

  get fen(): string { return this.chess.fen(); }
  get turn(): Color { return this.chess.turn(); }
  get inCheck(): boolean { return this.chess.inCheck(); }
  /** Set once the game has ended by any means. */
  get result(): GameOver | null { return this.ending; }
  get isGameOver(): boolean { return this.ending !== null; }
  get history(): string[] { return this.chess.history(); }

  /** Verbose move list with the position after each move. */
  moves(): PlayedMove[] {
    return this.chess.history({ verbose: true }).map((m, i) => ({
      ply: i + 1, color: m.color, san: m.san, piece: m.piece, from: m.from, to: m.to, captured: m.captured,
      ...(m.promotion ? { promotion: m.promotion as PromotionPiece } : {}), fen: m.after,
    }));
  }

  /** FEN after `ply` half-moves (0 = start position). */
  fenAt(ply: number): string {
    if (ply <= 0) return this.startFen;
    const list = this.chess.history({ verbose: true });
    return list[Math.min(ply, list.length) - 1]?.after ?? this.startFen;
  }

  lastMove(): { from: Square; to: Square } | null {
    const list = this.chess.history({ verbose: true });
    const m = list[list.length - 1];
    return m ? { from: m.from, to: m.to } : null;
  }

  /** Square of the king currently in check, if any. */
  checkSquare(): Square | null {
    return this.chess.inCheck() ? this.kingSquare(this.chess.turn()) : null;
  }

  /** Pieces each side has lost, in capture order. */
  lostPieces(): Record<Color, PieceType[]> {
    const out: Record<Color, PieceType[]> = { w: [], b: [] };
    for (const m of this.chess.history({ verbose: true })) if (m.captured) out[other(m.color)].push(m.captured);
    return out;
  }

  /** Material balance in pawns, positive when White is ahead. */
  materialBalance(): number {
    let sum = 0;
    for (const row of this.chess.board()) for (const p of row) if (p) sum += (p.color === 'w' ? 1 : -1) * PIECE_VALUE[p.type];
    return sum;
  }

  pgn(): string { return this.chess.pgn(); }

  setHeaders(headers: Record<string, string>) {
    for (const [k, v] of Object.entries(headers)) this.chess.setHeader(k, v);
  }

  /** 8×8 board, rank 8 first, file a first. */
  board() { return this.chess.board(); }

  /** Legal moves, optionally only for the piece on `from`. Empty once the game is over. */
  legalMoves(from?: Square): { from: Square; to: Square; promotion?: PromotionPiece; san: string; capture: boolean }[] {
    if (this.ending) return [];
    const moves = from ? this.chess.moves({ square: from, verbose: true }) : this.chess.moves({ verbose: true });
    return moves.map((m) => ({ from: m.from, to: m.to, promotion: m.promotion as PromotionPiece | undefined, san: m.san, capture: !!m.captured }));
  }

  /** Apply a move. Returns its events, or `null` if the move is illegal or the game is over. */
  move(input: MoveInput): GameEvent[] | null {
    if (this.ending) return null;
    let m: Move;
    try {
      m = this.chess.move(input);
    } catch {
      return null;
    }
    return this.eventsFor(m);
  }

  /** Take back the last move. Also clears a resignation/draw/timeout ending. */
  undo(): boolean {
    if (this.ending && !['checkmate', 'stalemate', 'insufficient-material', 'threefold-repetition', 'fifty-move-rule'].includes(this.ending.reason)) {
      // A non-move ending is undone first, without taking back a move.
      this.end(null);
      return true;
    }
    const ok = this.chess.undo() !== null;
    if (ok) this.end(null);
    return ok;
  }

  resign(color: Color): GameEvent[] | null {
    if (this.ending) return null;
    return [this.end({ type: 'gameOver', result: color === 'w' ? '0-1' : '1-0', reason: 'resignation' })];
  }

  agreeDraw(): GameEvent[] | null {
    if (this.ending) return null;
    return [this.end({ type: 'gameOver', result: '1/2-1/2', reason: 'draw-agreement' })];
  }

  /** `color` ran out of time. Draw if the opponent has no mating material (FIDE 6.9, simplified). */
  flag(color: Color): GameEvent[] | null {
    if (this.ending) return null;
    if (!this.canMate(other(color))) return [this.end({ type: 'gameOver', result: '1/2-1/2', reason: 'timeout-vs-insufficient-material' })];
    return [this.end({ type: 'gameOver', result: color === 'w' ? '0-1' : '1-0', reason: 'timeout' })];
  }

  /** False only for a lone king, or king plus one knight or one bishop. */
  private canMate(color: Color): boolean {
    const mine = this.chess.board().flat().filter((p) => p && p.color === color && p.type !== 'k');
    if (mine.length === 0) return false;
    return !(mine.length === 1 && (mine[0]!.type === 'n' || mine[0]!.type === 'b'));
  }

  private end<T extends GameOver | null>(over: T): T {
    this.ending = over;
    this.chess.setHeader('Result', over ? over.result : '*');
    return over;
  }

  private eventsFor(m: Move): GameEvent[] {
    const events: GameEvent[] = [];
    const mover: PieceRef = { type: m.piece, color: m.color, square: m.from };
    const enemy = other(m.color);

    if (m.captured) {
      const enPassant = m.flags.includes('e');
      const victimSquare = enPassant ? (`${m.to[0]}${m.from[1]}` as Square) : m.to;
      events.push({ type: 'captured', attacker: mover, victim: { type: m.captured, color: enemy, square: victimSquare }, enPassant });
    }

    const castleSide = m.flags.includes('k') ? 'king' : m.flags.includes('q') ? 'queen' : null;
    if (castleSide) {
      events.push({ type: 'castled', color: m.color, side: castleSide, king: { from: m.from, to: m.to }, rook: CASTLE_ROOKS[m.color][castleSide] });
    } else {
      events.push({ type: 'moved', piece: mover, to: m.to, san: m.san });
    }

    if (m.promotion) events.push({ type: 'promoted', color: m.color, square: m.to, to: m.promotion });

    if (this.chess.inCheck()) events.push({ type: 'check', color: enemy, kingSquare: this.kingSquare(enemy) });

    const over = this.positionalEnding(m.color);
    if (over) events.push(this.end(over));
    return events;
  }

  private kingSquare(color: Color): Square {
    for (const row of this.chess.board()) for (const p of row) {
      if (p && p.type === 'k' && p.color === color) return p.square;
    }
    throw new Error(`No ${color} king on board`);
  }

  private positionalEnding(lastMover: Color): GameOver | null {
    const c = this.chess;
    if (c.isCheckmate()) return { type: 'gameOver', result: lastMover === 'w' ? '1-0' : '0-1', reason: 'checkmate' };
    const draw = (reason: GameOverReason): GameOver => ({ type: 'gameOver', result: '1/2-1/2', reason });
    if (c.isStalemate()) return draw('stalemate');
    if (c.isInsufficientMaterial()) return draw('insufficient-material');
    if (c.isThreefoldRepetition()) return draw('threefold-repetition');
    if (c.isDrawByFiftyMoves()) return draw('fifty-move-rule');
    return null;
  }
}

/** Human-readable reason, for UI. */
export const REASON_TEXT: Record<GameOverReason, string> = {
  checkmate: 'Checkmate',
  stalemate: 'Stalemate',
  'insufficient-material': 'Insufficient material',
  'threefold-repetition': 'Threefold repetition',
  'fifty-move-rule': '50-move rule',
  resignation: 'Resignation',
  'draw-agreement': 'Draw agreed',
  timeout: 'Time out',
  'timeout-vs-insufficient-material': 'Time out vs insufficient material',
};
