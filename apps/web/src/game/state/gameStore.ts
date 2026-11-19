/**
 * Local game state shared by the 3D board, the 2D board, the side panel and dialogs.
 * chess-core stays authoritative; this store adds clocks, selection, dialogs and view settings.
 */
import { create } from 'zustand';
import { ChessGame, REASON_TEXT, type Color, type GameEvent, type GameOver, type PromotionPiece, type Square } from '@chess-realms/chess-core';
import { planFinisher } from '@chess-realms/animation';
import { useFinisher } from '@/game/combat/finisherStore';
import { colorOfFaction, factionOf, useSettings } from './settingsStore';
import { clearSave, writeSave, type SaveData } from './save';
import { applyEvents, arrivalTime, finishMotions, piecesFromBoard, type LivePiece } from './pieces';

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

/** Vs AI opponent (ADR-021): which colour the AI plays and at which level (1–8). */
export interface AiSetup { level: number; color: Color }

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
  /** Black sits at the bottom of the screen (before auto-turn). */
  flipped: boolean;
  webgl: boolean;
  note: string | null;
  /** Last refused click (illegal target / enemy piece): presentation shows a soft "denied" cue (03 §4). */
  denied: { square: Square; seq: number } | null;
  /** Vs AI opponent; null = hot-seat. */
  ai: AiSetup | null;
  /** The AI is choosing a move (set by the AI player). */
  thinking: boolean;

  /**
   * `bottom` defaults to the colour of the player's home faction (Select Faction).
   * `ai`: the opponent for the new game; undefined keeps the current one (Restart / Rematch), null = hot-seat.
   */
  newGame: (tc?: TimeControl, fen?: string, note?: string, bottom?: Color, ai?: AiSetup | null) => void;
  clickSquare: (sq: Square) => void;
  select: (sq: Square) => void;
  deny: (sq: Square) => void;
  /** Skip running movement performances (Space). */
  skipMotion: () => void;
  attempt: (from: Square, to: Square) => boolean;
  /** The AI's move (vs AI only). Returns false if the position can't take it right now. */
  engineMove: (from: Square, to: Square, promotion?: PromotionPiece) => boolean;
  setThinking: (on: boolean) => void;
  promote: (piece: PromotionPiece | null) => void;
  undo: () => void;
  resign: () => void;
  offerDraw: () => void;
  answerDraw: (accept: boolean) => void;
  tick: (now: number) => void;
  /** Clocks paused (menu / pause screen): drop the elapsed time so it isn't charged later. */
  holdClock: (now: number) => void;
  setViewPly: (ply: number | null) => void;
  toggleFlip: () => void;
  setWebgl: (ok: boolean) => void;
  /** Rebuild a saved game. Returns false if the save is unusable. */
  restore: (data: SaveData) => boolean;
  /** Snapshot for autosave. */
  snapshot: () => SaveData;
  dismissOver: () => void;
}

function freshGame(fen?: string) {
  const g = new ChessGame(fen);
  g.setHeaders({ Event: 'Chess Realms local game', Site: 'Chess Realms', Date: new Date().toISOString().slice(0, 10).replaceAll('-', '.'), White: 'White', Black: 'Black' });
  return g;
}

const finisherBusy = () => useFinisher.getState().active !== null;
/** A piece is still travelling to its square (03 §4: input waits for the performance or a skip). */
export const motionBusy = () => performance.now() < arrivalTime(useGame.getState().pieces);
let lastTick = 0;

export const useGame = create<GameStore>((set, get) => {
  const initial = freshGame();

  /** The board is idle: no result, no review, no promotion choice, no performance running. */
  function idle() {
    const s = get();
    return !s.over && s.viewPly === null && !s.pendingPromotion && !finisherBusy() && !motionBusy();
  }
  /** A human may move: the board is idle and it isn't the AI's turn. */
  function canAct() {
    const s = get();
    return idle() && !(s.ai && s.game.turn === s.ai.color);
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
    const mode = useSettings.getState().battleLength;
    const withFinisher = !!capture && mode !== 'off' && uses3d(s.webgl);
    const animate = uses3d(s.webgl);
    const pieces = applyEvents(s.pieces, events, { keepVictim: withFinisher, animate, speed: useSettings.getState().moveSpeed });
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
          pieces: st.pieces.filter((p) => !p.dying).map((p) => (p.id === attacker.id ? { ...p, motion: undefined, motionAt: undefined, promotedFrom: undefined } : p)),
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
    webgl: true,
    note: null,
    denied: null,
    ai: null,
    thinking: false,

    newGame: (tc, fen, note, bottom, ai) => {
      useFinisher.getState().finish();
      const g = freshGame(fen);
      const t = tc ?? get().tc;
      lastTick = performance.now();
      set((s) => ({
        game: g, pieces: piecesFromBoard(g.board()), selected: null, pendingPromotion: null, drawOfferBy: null,
        over: null, showOver: false, tc: t, clocks: t.initialMs ? { w: t.initialMs, b: t.initialMs } : null,
        viewPly: null, note: note ?? null, rev: s.rev + 1, thinking: false,
        ai: ai === undefined ? s.ai : ai,
        flipped: (bottom ?? colorOfFaction(useSettings.getState().homeFaction)) === 'b',
      }));
    },

    clickSquare: (sq) => {
      if (!canAct()) return;
      const s = get();
      if (s.selected && s.selected !== sq && s.game.legalMoves(s.selected).some((m) => m.to === sq)) {
        get().attempt(s.selected, sq);
        return;
      }
      const occupant = s.pieces.find((p) => !p.dying && p.square === sq);
      const own = occupant?.color === s.game.turn;
      if (own) { set({ selected: sq }); return; }
      // An illegal target keeps the selection; clicking an enemy piece with nothing selected is refused too.
      if ((s.selected && s.selected !== sq) || occupant) { get().deny(sq); return; }
      set({ selected: null });
    },

    skipMotion: () => set((s) => ({ pieces: finishMotions(s.pieces) })),

    deny: (sq) => set((s) => ({ denied: { square: sq, seq: (s.denied?.seq ?? 0) + 1 } })),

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

    engineMove: (from, to, promotion) => {
      const s = get();
      if (!s.ai || s.game.turn !== s.ai.color || !idle()) return false;
      return commit(from, to, promotion);
    },

    setThinking: (on) => { if (get().thinking !== on) set({ thinking: on }); },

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
      // Vs AI: take back the AI's reply too, so it's the player's move again.
      if (s.ai && s.game.turn === s.ai.color && s.game.history.length > 0) s.game.undo();
      lastTick = performance.now();
      set({
        pieces: piecesFromBoard(s.game.board()), over: s.game.result, showOver: false, selected: null,
        pendingPromotion: null, drawOfferBy: null, viewPly: null, rev: s.rev + 1,
      });
    },

    resign: () => { const s = get(); if (!s.over) endWith(s.game.resign(s.game.turn)); },
    offerDraw: () => {
      const s = get();
      if (s.over) return;
      // The AI plays on: it declines every offer (it could weigh its evaluation later).
      if (s.ai) { set({ note: `${sideName(s.ai.color)} declines the draw` }); return; }
      set({ drawOfferBy: s.game.turn });
    },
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

    holdClock: (now) => { lastTick = now; },

    setViewPly: (ply) => {
      const total = get().game.history.length;
      set({ viewPly: ply === null || ply >= total ? null : Math.max(0, ply), selected: null });
    },
    toggleFlip: () => set((s) => ({ flipped: !s.flipped })),
    setWebgl: (ok) => set({ webgl: ok }),

    restore: (data) => {
      let g: ChessGame;
      try { g = ChessGame.fromPgn(data.pgn); } catch { return false; }
      useFinisher.getState().finish();
      useSettings.getState().set('factionMapping', data.factionMapping);
      const tc = TIME_CONTROLS.find((t) => t.id === data.timeControl) ?? TIME_CONTROLS[0]!;
      lastTick = performance.now();
      set((s) => ({
        game: g, pieces: piecesFromBoard(g.board()), selected: null, pendingPromotion: null, drawOfferBy: null,
        over: g.result, showOver: !!g.result, tc, clocks: tc.initialMs ? (data.clocks ?? { w: tc.initialMs, b: tc.initialMs }) : null,
        viewPly: null, note: null, flipped: data.flipped, rev: s.rev + 1, ai: data.ai ?? null, thinking: false,
      }));
      return true;
    },

    snapshot: () => {
      const s = get();
      return {
        version: 1, pgn: s.game.pgn(), timeControl: s.tc.id, clocks: s.clocks,
        factionMapping: useSettings.getState().factionMapping, flipped: s.flipped, savedAt: new Date().toISOString(),
        ...(s.ai ? { ai: s.ai } : {}),
      };
    },
    dismissOver: () => set({ showOver: false }),
  };
});

/** The 3D battlefield is used unless the player chose the 2D board or WebGL is missing. */
export const uses3d = (webgl: boolean) => webgl && !useSettings.getState().board2d;

/** Which side faces the viewer: true when Black is at the bottom (auto-turn follows the side to move). */
export const blackAtBottom = (s: Pick<GameStore, 'flipped' | 'game' | 'ai'>, autoTurn = useSettings.getState().autoTurn) =>
  s.ai ? s.flipped : s.flipped !== (autoTurn && s.game.turn === 'b'); // vs AI: the player's army stays at the bottom

/** Reactive version of blackAtBottom (re-renders on game and settings changes). */
export function useBlackAtBottom(): boolean {
  const autoTurn = useSettings((st) => st.autoTurn);
  return useGame((s) => blackAtBottom(s, autoTurn));
}

export const sideName = (c: Color) => factionOf(c).shortName;

export function resultText(over: GameOver): string {
  const who = over.result === '1-0' ? `${sideName('w')} wins` : over.result === '0-1' ? `${sideName('b')} wins` : 'Draw';
  return `${who} · ${REASON_TEXT[over.reason]}`;
}

export function statusText(s: GameStore): string {
  if (s.over) return resultText(s.over);
  if (s.viewPly !== null) {
    const at = s.viewPly === 0 ? 'the start position' : `move ${Math.ceil(s.viewPly / 2)}${s.viewPly % 2 ? '' : '…'}`;
    return `Reviewing ${at} · click the last move to return`;
  }
  if (s.note) return s.note;
  const check = s.game.inCheck ? ' · check!' : '';
  if (s.ai) return s.game.turn === s.ai.color ? `${sideName(s.ai.color)} is thinking…${check}` : `Your move${check}`;
  return `${sideName(s.game.turn)} to move${check}`;
}

/**
 * Autosave: after every change to the game (moves, undo, new game) and at most once a second while a
 * clock runs. A finished game clears the save, so Continue always resumes an unfinished game.
 * Runs only while the play screen is open, so the idle menu board never overwrites a save.
 */
export function startAutosave(): () => void {
  let lastRev = useGame.getState().rev;
  let lastClockSave = 0;
  const save = () => {
    const s = useGame.getState();
    if (s.over) void clearSave();
    else void writeSave(s.snapshot());
  };
  save();
  const unsub = useGame.subscribe((s) => {
    if (s.rev !== lastRev) { lastRev = s.rev; save(); return; }
    const now = performance.now();
    if (s.clocks && !s.over && now - lastClockSave > 1000) { lastClockSave = now; save(); }
  });
  return unsub;
}
