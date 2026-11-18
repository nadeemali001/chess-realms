/**
 * Local game state shared by the 3D board, the 2D board, the side panel and dialogs.
 * chess-core stays authoritative; this store adds clocks, selection, dialogs and view settings.
 */
import { create } from 'zustand';
import { ChessGame, REASON_TEXT, type Color, type GameEvent, type GameOver, type PromotionPiece, type Square } from '@living-chess/chess-core';
import { planFinisher } from '@living-chess/animation';
import { useFinisher } from './finisherStore';
import { applyEvents, piecesFromBoard, type LivePiece } from './pieces';

export interface TimeControl { id: string; label: string; initialMs: number | null; incMs: number }

export const TIME_CONTROLS: TimeControl[] = [
  { id: 'casual', label: 'No clock', initialMs: null, incMs: 0 },
  { id: '1+0', label: 'Bullet 1+0', initialMs: 60_000, incMs: 0 },
  { id: '3+2', label: 'Blitz 3+2', initialMs: 180_000, incMs: 2_000 },
  { id: '5+0', label: 'Blitz 5+0', initialMs: 300_000, incMs: 0 },
  { id: '10+0', label: 'Rapid 10+0', initialMs: 600_000, incMs: 0 },
  { id: '15+10', label: 'Rapid 15+10', initialMs: 900_000, incMs: 10_000 },
];

/** Start position with a black pawn dropped on c3, so Nb1xc3 shows the Hoof Strike. */
export const KNIGHT_DEMO_FEN = 'rnbqkbnr/pp1ppppp/8/8/8/2p5/PP1PPPPP/RNBQKBNR w KQkq - 0 1';

export type BoardView = '3d' | '2d';

export interface GameStore {
  game: ChessGame;
  /** Bumped on every game change so components re-read derived data from `game`. */
  rev: number;
  pieces: LivePiece[];
  selected: Square | null;
  pendingPromotion: { from: Square; to: Square } | null;
  drawOfferBy: Color | null;
  over: GameOver | null;
  /** The game-over dialog waits for the final finisher to end. */
  showOver: boolean;
  tc: TimeControl;
  clocks: Record<Color, number> | null;
  /** Ply being reviewed from the move list; null = live position. */
  viewPly: number | null;
  flipped: boolean;
  autoRotate: boolean;
  view: BoardView;
  webgl: boolean;
  setupOpen: boolean;
  note: string | null;

  newGame: (tc?: TimeControl, fen?: string, note?: string) => void;
  clickSquare: (sq: Square) => void;
  select: (sq: Square) => void;
  attempt: (from: Square, to: Square) => boolean;
  promote: (piece: PromotionPiece | null) => void;
  undo: () => void;
  resign: () => void;
  offerDraw: () => void;
  answerDraw: (accept: boolean) => void;
  tick: (now: number) => void;
  setViewPly: (ply: number | null) => void;
  toggleFlip: () => void;
  setAutoRotate: (on: boolean) => void;
  setView: (v: BoardView) => void;
  setWebgl: (ok: boolean) => void;
  setSetupOpen: (open: boolean) => void;
  dismissOver: () => void;
}

function freshGame(fen?: string) {
  const g = new ChessGame(fen);
  g.setHeaders({ Event: 'Living Chess local game', Site: 'Living Chess', Date: new Date().toISOString().slice(0, 10).replaceAll('-', '.'), White: 'White', Black: 'Black' });
  return g;
}

const finisherBusy = () => useFinisher.getState().active !== null;
let lastTick = 0;

export const useGame = create<GameStore>((set, get) => {
  const initial = freshGame();

  function canAct() {
    const s = get();
    return !s.over && s.viewPly === null && !s.pendingPromotion && !finisherBusy();
  }

  function commit(from: Square, to: Square, promotion?: PromotionPiece): boolean {
    const s = get();
    const g = s.game;
    const mover = g.turn;
    const events = g.move({ from, to, ...(promotion ? { promotion } : {}) });
    if (!events) return false;
    lastTick = performance.now();

    const clocks = s.clocks ? { ...s.clocks, [mover]: s.clocks[mover] + s.tc.incMs } : null;
    const capture = events.find((e): e is Extract<GameEvent, { type: 'captured' }> => e.type === 'captured');
    const mode = useFinisher.getState().mode;
    const withFinisher = !!capture && mode !== 'off' && s.view === '3d';
    const pieces = applyEvents(s.pieces, events, withFinisher);
    const over = events.find((e): e is GameOver => e.type === 'gameOver') ?? null;

    set({ pieces, selected: null, pendingPromotion: null, drawOfferBy: null, clocks, over, showOver: !!over && !withFinisher, rev: s.rev + 1, note: null });

    if (capture && withFinisher) {
      const attacker = pieces.find((p) => !p.dying && p.square === to)!;
      const victim = pieces.find((p) => p.dying)!;
      useFinisher.getState().start({
        plan: planFinisher({
          attacker: capture.attacker.type, attackerColor: capture.attacker.color,
          victimType: capture.victim.type, victimColor: capture.victim.color,
          from: capture.attacker.square, to, victimSquare: capture.victim.square, mode,
        }),
        attackerId: attacker.id,
        victimId: victim.id,
        onEnd: () => set((st) => ({
          pieces: st.pieces.filter((p) => !p.dying).map((p) => (p.id === attacker.id ? { ...p, from: p.square, movedAt: 0 } : p)),
          showOver: st.over !== null,
        })),
      });
    }
    return true;
  }

  function endWith(events: GameEvent[] | null) {
    const over = events?.find((e): e is GameOver => e.type === 'gameOver');
    if (!over) return;
    useFinisher.getState().finish();
    set((s) => ({ over, showOver: true, selected: null, pendingPromotion: null, drawOfferBy: null, rev: s.rev + 1 }));
  }

  return {
    game: initial,
    rev: 0,
    pieces: piecesFromBoard(initial.board()),
    selected: null,
    pendingPromotion: null,
    drawOfferBy: null,
    over: null,
    showOver: false,
    tc: TIME_CONTROLS[0]!,
    clocks: null,
    viewPly: null,
    flipped: false,
    autoRotate: false,
    view: '3d',
    webgl: true,
    setupOpen: false,
    note: null,

    newGame: (tc, fen, note) => {
      useFinisher.getState().finish();
      const g = freshGame(fen);
      const t = tc ?? get().tc;
      lastTick = performance.now();
      set((s) => ({
        game: g, pieces: piecesFromBoard(g.board()), selected: null, pendingPromotion: null, drawOfferBy: null,
        over: null, showOver: false, tc: t, clocks: t.initialMs ? { w: t.initialMs, b: t.initialMs } : null,
        viewPly: null, setupOpen: false, note: note ?? null, rev: s.rev + 1,
      }));
    },

    clickSquare: (sq) => {
      if (!canAct()) return;
      const s = get();
      if (s.selected && s.selected !== sq && s.game.legalMoves(s.selected).some((m) => m.to === sq)) {
        get().attempt(s.selected, sq);
        return;
      }
      const own = s.pieces.some((p) => !p.dying && p.square === sq && p.color === s.game.turn);
      set({ selected: own ? sq : null });
    },

    select: (sq) => {
      if (!canAct()) return;
      const s = get();
      if (s.pieces.some((p) => !p.dying && p.square === sq && p.color === s.game.turn)) set({ selected: sq });
    },

    attempt: (from, to) => {
      if (!canAct()) return false;
      const legal = get().game.legalMoves(from).filter((m) => m.to === to);
      if (!legal.length) return false;
      if (legal.some((m) => m.promotion)) {
        set({ pendingPromotion: { from, to }, selected: null });
        return true;
      }
      return commit(from, to);
    },

    promote: (piece) => {
      const p = get().pendingPromotion;
      if (!p) return;
      if (!piece) { set({ pendingPromotion: null }); return; }
      set({ pendingPromotion: null });
      commit(p.from, p.to, piece);
    },

    undo: () => {
      useFinisher.getState().finish();
      const s = get();
      if (!s.game.undo()) return;
      lastTick = performance.now();
      set({
        pieces: piecesFromBoard(s.game.board()), over: s.game.result, showOver: false, selected: null,
        pendingPromotion: null, drawOfferBy: null, viewPly: null, rev: s.rev + 1,
      });
    },

    resign: () => { const s = get(); if (!s.over) endWith(s.game.resign(s.game.turn)); },
    offerDraw: () => { const s = get(); if (!s.over) set({ drawOfferBy: s.game.turn }); },
    answerDraw: (accept) => {
      if (accept) endWith(get().game.agreeDraw());
      set({ drawOfferBy: null });
    },

    tick: (now) => {
      const s = get();
      const dt = now - lastTick;
      lastTick = now;
      // Clocks start with White's first move and pause during finishers (local play only; ADR-004).
      if (!s.clocks || s.over || s.game.history.length === 0 || finisherBusy()) return;
      const c = s.game.turn;
      const left = s.clocks[c] - dt;
      if (left > 0) { set({ clocks: { ...s.clocks, [c]: left } }); return; }
      set({ clocks: { ...s.clocks, [c]: 0 } });
      endWith(s.game.flag(c));
    },

    setViewPly: (ply) => {
      const total = get().game.history.length;
      set({ viewPly: ply === null || ply >= total ? null : Math.max(0, ply), selected: null });
    },
    toggleFlip: () => set((s) => ({ flipped: !s.flipped })),
    setAutoRotate: (on) => set({ autoRotate: on }),
    setView: (v) => set((s) => ({ view: v === '3d' && !s.webgl ? '2d' : v, selected: null })),
    setWebgl: (ok) => set((s) => ({ webgl: ok, view: ok ? s.view : '2d' })),
    setSetupOpen: (open) => set({ setupOpen: open }),
    dismissOver: () => set({ showOver: false }),
  };
});

/** Which side faces the viewer: true when Black is at the bottom. */
export const blackAtBottom = (s: Pick<GameStore, 'flipped' | 'autoRotate' | 'game'>) =>
  s.flipped !== (s.autoRotate && s.game.turn === 'b');

export function resultText(over: GameOver): string {
  const who = over.result === '1-0' ? 'White wins' : over.result === '0-1' ? 'Black wins' : 'Draw';
  return `${who} · ${REASON_TEXT[over.reason]}`;
}

export function statusText(s: GameStore): string {
  if (s.over) return resultText(s.over);
  if (s.viewPly !== null) {
    const at = s.viewPly === 0 ? 'the start position' : `move ${Math.ceil(s.viewPly / 2)}${s.viewPly % 2 ? '' : '…'}`;
    return `Reviewing ${at} · click the last move to return`;
  }
  if (s.note) return s.note;
  const side = s.game.turn === 'w' ? 'White' : 'Black';
  return `${side} to move${s.game.inCheck ? ' · check!' : ''}`;
}
