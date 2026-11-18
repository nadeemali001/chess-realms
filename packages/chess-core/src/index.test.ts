import { describe, expect, it } from 'vitest';
import { Chess } from 'chess.js';
import { ChessGame, START_FEN, type GameEvent } from './index';

const types = (e: GameEvent[] | null) => e?.map((x) => x.type);

describe('perft (move generation sanity)', () => {
  it('start position depth 3 = 8902', () => expect(new Chess().perft(3)).toBe(8902));
  it.each([
    ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 3, 2812],
    ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 3, 9467],
    ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 2, 1486],
  ])('%s depth %i = %i', (fen, depth, nodes) => expect(new Chess(fen).perft(depth)).toBe(nodes));
  it('kiwipete depth 2 = 2039', () =>
    expect(new Chess('r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1').perft(2)).toBe(2039));
});

describe('ChessGame events', () => {
  it('quiet move emits only moved', () => {
    const g = new ChessGame();
    expect(types(g.move('e4'))).toEqual(['moved']);
    expect(g.turn).toBe('b');
  });

  it('illegal move returns null and leaves state unchanged', () => {
    const g = new ChessGame();
    const fen = g.fen;
    expect(g.move({ from: 'e2', to: 'e5' })).toBeNull();
    expect(g.fen).toBe(fen);
  });

  it('capture names attacker and victim', () => {
    const g = new ChessGame();
    ['e4', 'd5'].forEach((m) => g.move(m));
    const ev = g.move('exd5')!;
    expect(ev[0]).toEqual({
      type: 'captured',
      attacker: { type: 'p', color: 'w', square: 'e4' },
      victim: { type: 'p', color: 'b', square: 'd5' },
      enPassant: false,
    });
  });

  it('knight capture (the Hoof Strike case)', () => {
    const g = new ChessGame('4k3/8/8/8/8/2p5/8/1N2K3 w - - 0 1');
    const ev = g.move({ from: 'b1', to: 'c3' })!;
    expect(ev[0]).toMatchObject({ type: 'captured', attacker: { type: 'n' }, victim: { type: 'p', square: 'c3' } });
  });

  it('en passant victim square is behind the destination', () => {
    const g = new ChessGame('4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1');
    const ev = g.move('exd6')!;
    expect(ev[0]).toMatchObject({ type: 'captured', enPassant: true, victim: { square: 'd5' } });
  });

  it('castling emits king and rook paths', () => {
    const g = new ChessGame('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    expect(g.move('O-O-O')).toEqual([
      { type: 'castled', color: 'w', side: 'queen', king: { from: 'e1', to: 'c1' }, rook: { from: 'a1', to: 'd1' } },
    ]);
  });

  it('capture-promotion emits captured, moved, promoted', () => {
    const g = new ChessGame('1r2k3/P7/8/8/8/8/8/4K3 w - - 0 1');
    expect(types(g.move({ from: 'a7', to: 'b8', promotion: 'q' }))).toEqual(['captured', 'moved', 'promoted', 'check']);
  });

  it('check reports the checked king square', () => {
    const g = new ChessGame('4k3/8/8/8/8/8/8/R3K3 w - - 0 1');
    expect(g.move('Ra8')).toContainEqual({ type: 'check', color: 'b', kingSquare: 'e8' });
  });

  it("fool's mate ends 0-1 by checkmate", () => {
    const g = new ChessGame();
    ['f3', 'e5', 'g4'].forEach((m) => g.move(m));
    const ev = g.move('Qh4#')!;
    expect(ev.at(-1)).toEqual({ type: 'gameOver', result: '0-1', reason: 'checkmate' });
    expect(g.isGameOver).toBe(true);
  });

  it('stalemate is a draw', () => {
    const g = new ChessGame('7k/8/5K2/6Q1/8/8/8/8 w - - 0 1');
    expect(g.move('Qg6')!.at(-1)).toEqual({ type: 'gameOver', result: '1/2-1/2', reason: 'stalemate' });
  });

  it('insufficient material is a draw', () => {
    const g = new ChessGame('4k3/8/8/8/8/8/3p4/4K3 w - - 0 1');
    expect(g.move('Kxd2')!.at(-1)).toMatchObject({ reason: 'insufficient-material' });
  });
});

describe('non-move endings', () => {
  it('resignation gives the win to the opponent and blocks further moves', () => {
    const g = new ChessGame();
    g.move('e4');
    expect(g.resign('b')).toEqual([{ type: 'gameOver', result: '1-0', reason: 'resignation' }]);
    expect(g.isGameOver).toBe(true);
    expect(g.move('e5')).toBeNull();
    expect(g.legalMoves()).toEqual([]);
    expect(g.pgn()).toContain('1-0');
  });

  it('agreed draw', () => {
    const g = new ChessGame();
    expect(g.agreeDraw()![0]).toMatchObject({ result: '1/2-1/2', reason: 'draw-agreement' });
  });

  it('timeout loses when the opponent can mate', () => {
    const g = new ChessGame();
    expect(g.flag('w')![0]).toMatchObject({ result: '0-1', reason: 'timeout' });
  });

  it('timeout is a draw when the opponent has only king and knight', () => {
    const g = new ChessGame('4k3/8/8/8/8/8/3n4/R3K3 w - - 0 1');
    expect(g.flag('w')![0]).toMatchObject({ result: '1/2-1/2', reason: 'timeout-vs-insufficient-material' });
  });

  it('undo clears a resignation without taking back a move, then undoes moves', () => {
    const g = new ChessGame();
    g.move('e4');
    g.resign('b');
    expect(g.undo()).toBe(true);
    expect(g.isGameOver).toBe(false);
    expect(g.history).toEqual(['e4']);
    expect(g.undo()).toBe(true);
    expect(g.history).toEqual([]);
  });

  it('checkmate is recorded as the result', () => {
    const g = new ChessGame();
    ['f3', 'e5', 'g4', 'Qh4#'].forEach((m) => g.move(m));
    expect(g.result).toMatchObject({ reason: 'checkmate', result: '0-1' });
  });
});

describe('history helpers', () => {
  it('moves, fenAt, lastMove, checkSquare', () => {
    const g = new ChessGame();
    ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6', 'Qxf7#'].forEach((m) => g.move(m));
    const ms = g.moves();
    expect(ms).toHaveLength(7);
    expect(ms[6]).toMatchObject({ ply: 7, color: 'w', san: 'Qxf7#', captured: 'p' });
    expect(g.fenAt(0)).toBe(START_FEN);
    expect(g.fenAt(7)).toBe(g.fen);
    expect(g.lastMove()).toEqual({ from: 'h5', to: 'f7' });
    expect(g.checkSquare()).toBe('e8');
    expect(g.lostPieces()).toEqual({ w: [], b: ['p'] });
    expect(g.materialBalance()).toBe(1);
  });

  it('fromPgn round-trips', () => {
    const g = new ChessGame();
    ['d4', 'd5', 'c4'].forEach((m) => g.move(m));
    expect(ChessGame.fromPgn(g.pgn()).fen).toBe(g.fen);
  });
});

describe('fromPgn (save/continue)', () => {
  it('round-trips moves, FEN and headers', () => {
    const g = new ChessGame();
    g.setHeaders({ Event: 'Test' });
    for (const m of ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5']) g.move(m);
    const r = ChessGame.fromPgn(g.pgn());
    expect(r.fen).toBe(g.fen);
    expect(r.history).toEqual(g.history);
    expect(r.pgn()).toContain('[Event "Test"]');
    expect(r.isGameOver).toBe(false);
  });

  it('keeps a custom start position', () => {
    const fen = 'rnbqkbnr/pp1ppppp/8/8/8/2p5/PP1PPPPP/RNBQKBNR w KQkq - 0 1';
    const g = new ChessGame(fen);
    g.move('Nxc3');
    const r = ChessGame.fromPgn(g.pgn());
    expect(r.startFen).toBe(fen);
    expect(r.fen).toBe(g.fen);
    expect(r.fenAt(0)).toBe(fen);
  });

  it('restores a checkmate ending', () => {
    const g = new ChessGame();
    for (const m of ['f3', 'e5', 'g4', 'Qh4#']) g.move(m);
    const r = ChessGame.fromPgn(g.pgn());
    expect(r.result?.reason).toBe('checkmate');
    expect(r.result?.result).toBe('0-1');
  });

  it('rejects an invalid PGN', () => {
    expect(() => ChessGame.fromPgn('1. e4 e5 2. Ke3 Ke6 3. Qh7')).toThrow();
  });
});
