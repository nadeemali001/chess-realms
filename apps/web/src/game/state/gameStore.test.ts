/** Store tests (Phase 1 step 8): attempt / undo / restart / promotion / clocks / save round-trip. */
import { beforeEach, describe, expect, it } from 'vitest';
import { TIME_CONTROLS, blackAtBottom, useGame } from './gameStore';
import { useSettings } from './settingsStore';
import { useFinisher } from '@/game/combat/finisherStore';

const g = () => useGame.getState();
const tc = (id: string) => TIME_CONTROLS.find((t) => t.id === id)!;

beforeEach(() => {
  useSettings.getState().reset();
  useSettings.getState().set('battleLength', 'off'); // no finisher blocking input in unit tests
  g().setWebgl(false); // no 3D movement performances either (tests that need them turn it back on)
  g().newGame(TIME_CONTROLS[0], undefined, undefined, 'w', null);
});

describe('moves', () => {
  it('applies a legal move and updates pieces and history', () => {
    expect(g().attempt('e2', 'e4')).toBe(true);
    expect(g().game.history).toEqual(['e4']);
    expect(g().pieces.find((p) => p.square === 'e4')?.type).toBe('p');
    expect(g().pieces.some((p) => p.square === 'e2')).toBe(false);
  });

  it('rejects an illegal move and keeps state', () => {
    const rev = g().rev;
    expect(g().attempt('e2', 'e5')).toBe(false);
    expect(g().rev).toBe(rev);
    expect(g().game.history).toEqual([]);
  });

  it('rejects moving the side not to move', () => {
    expect(g().attempt('e7', 'e5')).toBe(false);
  });

  it('click-select then click-target moves; clicking an enemy piece does not select it', () => {
    g().clickSquare('e7');
    expect(g().selected).toBe(null);
    g().clickSquare('g1');
    expect(g().selected).toBe('g1');
    g().clickSquare('f3');
    expect(g().game.history).toEqual(['Nf3']);
    expect(g().selected).toBe(null);
  });

  it('refuses an illegal target with a denied cue and keeps the selection', () => {
    g().clickSquare('e2');
    g().clickSquare('e5');
    expect(g().denied?.square).toBe('e5');
    expect(g().selected).toBe('e2');
    const seq = g().denied!.seq;
    g().clickSquare('d8'); // enemy piece
    expect(g().denied).toEqual({ square: 'd8', seq: seq + 1 });
    expect(g().game.history).toEqual([]);
  });

  it('removes a captured piece immediately when battles are off', () => {
    for (const [f, t] of [['e2', 'e4'], ['d7', 'd5'], ['e4', 'd5']] as const) g().attempt(f, t);
    expect(g().pieces).toHaveLength(31);
    expect(g().pieces.some((p) => p.dying)).toBe(false);
  });

  it('keeps the victim on the board while a battle plays, then removes it', () => {
    useSettings.getState().set('battleLength', 'full');
    g().setWebgl(true);
    for (const [f, t] of [['e2', 'e4'], ['d7', 'd5'], ['e4', 'd5']] as const) { g().attempt(f, t); g().skipMotion(); }
    expect(useFinisher.getState().active).not.toBeNull();
    expect(g().pieces.filter((p) => p.dying)).toHaveLength(1);
    expect(g().attempt('d8', 'd5')).toBe(false); // input waits for the battle (presentation only)
    expect(g().game.turn).toBe('b'); // but the rules already moved on (ADR-004)
    useFinisher.getState().finish();
    expect(g().pieces).toHaveLength(31);
    expect(g().attempt('d8', 'd5')).toBe(true);
  });
});

describe('movement performances (3D)', () => {
  it('plan travel for the moved piece and hold input until it arrives; Skip releases it', () => {
    g().setWebgl(true);
    g().attempt('g1', 'f3');
    const knight = g().pieces.find((p) => p.square === 'f3')!;
    expect(knight.motion?.path).toHaveLength(3);
    expect(knight.motion?.apex).toBe(1.2); // g2 pawn is in the way
    expect(g().attempt('e7', 'e5')).toBe(false);
    expect(g().game.turn).toBe('b'); // the rules already moved on
    g().skipMotion();
    expect(g().attempt('e7', 'e5')).toBe(true);
  });

  it('castling plans the king and rook together, both walking', () => {
    g().newGame(TIME_CONTROLS[0], 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    g().setWebgl(true);
    g().attempt('e1', 'g1');
    const king = g().pieces.find((p) => p.square === 'g1')!, rook = g().pieces.find((p) => p.square === 'f1')!;
    expect(king.motion?.gait).toBe('walk');
    expect(rook.motion).toBeDefined();
    expect(king.motionAt).toBe(rook.motionAt);
  });

  it('a promoting pawn keeps its pawn look until it arrives', () => {
    g().newGame(TIME_CONTROLS[0], 'k7/4P3/8/8/8/8/8/K7 w - - 0 1');
    g().setWebgl(true);
    g().attempt('e7', 'e8');
    g().promote('q');
    const p = g().pieces.find((x) => x.square === 'e8')!;
    expect(p.type).toBe('q');
    expect(p.promotedFrom).toBe('p');
  });

  it('the 2D board does not animate', () => {
    g().attempt('g1', 'f3');
    expect(g().pieces.find((p) => p.square === 'f3')!.motion).toBeUndefined();
  });
});

describe('promotion', () => {
  it('waits for a choice, then promotes', () => {
    g().newGame(TIME_CONTROLS[0], 'k7/4P3/8/8/8/8/8/K7 w - - 0 1');
    expect(g().attempt('e7', 'e8')).toBe(true);
    expect(g().pendingPromotion).toEqual({ from: 'e7', to: 'e8' });
    expect(g().game.history).toEqual([]);
    g().promote('n');
    expect(g().game.history).toEqual(['e8=N']);
    expect(g().pieces.find((p) => p.square === 'e8')?.type).toBe('n');
  });

  it('cancelling leaves the pawn in place', () => {
    g().newGame(TIME_CONTROLS[0], 'k7/4P3/8/8/8/8/8/K7 w - - 0 1');
    g().attempt('e7', 'e8');
    g().promote(null);
    expect(g().pendingPromotion).toBeNull();
    expect(g().game.history).toEqual([]);
  });
});

describe('undo / restart / endings', () => {
  it('undo takes back the last move and rebuilds pieces', () => {
    g().attempt('e2', 'e4');
    g().attempt('e7', 'e5');
    g().undo();
    expect(g().game.history).toEqual(['e4']);
    expect(g().pieces.some((p) => p.square === 'e7')).toBe(true);
  });

  it('restart resets the game, clocks and selection', () => {
    g().newGame(tc('5+0'));
    g().attempt('e2', 'e4');
    g().select('e7');
    g().newGame(tc('5+0'));
    expect(g().game.history).toEqual([]);
    expect(g().clocks).toEqual({ w: 300_000, b: 300_000 });
    expect(g().selected).toBeNull();
  });

  it('resign ends the game and blocks moves; undo reopens it', () => {
    g().resign();
    expect(g().over?.reason).toBe('resignation');
    expect(g().attempt('e2', 'e4')).toBe(false);
    g().undo();
    expect(g().over).toBeNull();
  });

  it('draw offer can be declined and accepted', () => {
    g().attempt('e2', 'e4');
    g().offerDraw();
    expect(g().drawOfferBy).toBe('b');
    g().answerDraw(false);
    expect(g().over).toBeNull();
    g().offerDraw();
    g().answerDraw(true);
    expect(g().over?.reason).toBe('draw-agreement');
  });
});

describe('clocks', () => {
  it('start after the first move, add increment, and flag at zero', () => {
    g().newGame(tc('3+2'));
    const t0 = performance.now();
    g().tick(t0 + 5000);
    expect(g().clocks!.w).toBe(180_000); // not started before the first move
    g().attempt('e2', 'e4');
    expect(g().clocks!.w).toBe(182_000);
    const t1 = performance.now();
    g().holdClock(t1);
    g().tick(t1 + 179_000); // Black to move: Black's clock runs
    expect(g().over).toBeNull();
    expect(g().clocks!.b).toBeCloseTo(1_000, -1);
    g().tick(t1 + 181_000);
    expect(g().over?.reason).toBe('timeout');
    expect(g().over?.result).toBe('1-0');
  });

  it('holdClock drops paused time', () => {
    g().newGame(tc('5+0'));
    g().attempt('e2', 'e4');
    const before = g().clocks!.b;
    g().holdClock(performance.now() + 60_000); // a minute in the pause menu
    g().tick(performance.now() + 60_000);
    expect(before - g().clocks!.b).toBeLessThan(50);
  });
});

describe('save / continue', () => {
  it('snapshot → restore reproduces FEN, history, clocks, mapping and orientation', () => {
    g().newGame(tc('10+0'), undefined, undefined, 'b');
    for (const [f, t] of [['d2', 'd4'], ['g8', 'f6'], ['c2', 'c4']] as const) g().attempt(f, t);
    const snap = g().snapshot();
    const fen = g().game.fen;
    const clocks = g().clocks;

    g().newGame(TIME_CONTROLS[0], undefined, undefined, 'w');
    useSettings.getState().setFactionsSwapped(true);
    expect(g().restore(JSON.parse(JSON.stringify(snap)))).toBe(true);

    expect(g().game.fen).toBe(fen);
    expect(g().game.history).toEqual(['d4', 'Nf6', 'c4']);
    expect(g().clocks).toEqual(clocks);
    expect(g().tc.id).toBe('10+0');
    expect(g().flipped).toBe(true);
    expect(useSettings.getState().factionMapping).toEqual({ w: 'dominion', b: 'covenant' });
    expect(g().pieces).toHaveLength(32);
  });

  it('restore refuses a corrupt save', () => {
    const snap = { ...g().snapshot(), pgn: '1. e4 e5 2. Ke3 Ke6 3. Qh7' };
    expect(g().restore(snap)).toBe(false);
  });
});

describe('orientation', () => {
  it('auto-turn puts the side to move at the bottom', () => {
    g().attempt('e2', 'e4');
    expect(blackAtBottom(g(), false)).toBe(false);
    expect(blackAtBottom(g(), true)).toBe(true);
  });
});

describe('vs AI', () => {
  beforeEach(() => g().newGame(TIME_CONTROLS[0], undefined, undefined, 'w', { level: 3, color: 'b' }));

  it('blocks human input on the AI turn and takes the engine move', () => {
    expect(g().attempt('e2', 'e4')).toBe(true);
    expect(g().attempt('e7', 'e5')).toBe(false); // the AI's pieces aren't the player's to move
    expect(g().engineMove('e7', 'e5')).toBe(true);
    expect(g().engineMove('d2', 'd4')).toBe(false); // not the AI's turn
    expect(g().game.history).toEqual(['e4', 'e5']);
  });

  it('undo takes back the AI reply too', () => {
    g().attempt('e2', 'e4');
    g().engineMove('e7', 'e5');
    g().undo();
    expect(g().game.history).toEqual([]);
    expect(g().game.turn).toBe('w');
  });

  it('keeps the opponent on Restart, drops it for hot-seat, and saves it', () => {
    g().newGame();
    expect(g().ai).toEqual({ level: 3, color: 'b' });
    expect(g().snapshot().ai).toEqual({ level: 3, color: 'b' });
    g().newGame(undefined, undefined, undefined, 'w', null);
    expect(g().ai).toBeNull();
    expect(g().snapshot().ai).toBeUndefined();
  });

  it('declines draw offers and keeps the player side at the bottom', () => {
    g().offerDraw();
    expect(g().drawOfferBy).toBeNull();
    expect(g().note).toMatch(/declines/);
    g().attempt('e2', 'e4');
    expect(blackAtBottom(g(), true)).toBe(false); // no auto-turn to the AI side
  });
});
