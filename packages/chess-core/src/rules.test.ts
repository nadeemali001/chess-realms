/** Rules coverage required by 03-GAME-DESIGN §8 (Phase 1 step 8). */
import { describe, expect, it } from 'vitest';
import { ChessGame, type PromotionPiece, type Square, longNotation } from './index';

const targets = (fen: string, sq: Square) => new ChessGame(fen).legalMoves(sq).map((m) => m.to).sort();
const count = (fen: string, sq: Square) => targets(fen, sq).length;

/** Kings parked on h6 / f8: off every line the tested squares (d4 centre, a4 edge, a1 corner) use. */
const withPiece = (piece: string, sq: Square) => {
  const board: string[][] = Array.from({ length: 8 }, () => Array(8).fill(''));
  const put = (p: string, s: string) => { board[8 - Number(s[1])]![s.charCodeAt(0) - 97] = p; };
  put('K', 'h6'); put('k', 'f8'); put(piece, sq);
  const rows = board.map((r) => r.map((c) => c || '1').join('').replace(/1+/g, (m) => String(m.length)));
  return `${rows.join('/')} w - - 0 1`;
};

describe('piece movement on an open board', () => {
  const cases: [string, string, Record<'d4' | 'a4' | 'a1', number>][] = [
    ['knight', 'N', { d4: 8, a4: 4, a1: 2 }],
    ['bishop', 'B', { d4: 13, a4: 7, a1: 7 }],
    ['rook', 'R', { d4: 14, a4: 14, a1: 14 }],
    ['queen', 'Q', { d4: 27, a4: 21, a1: 21 }],
  ];
  for (const [name, letter, expected] of cases) {
    it.each(['d4', 'a4', 'a1'] as const)(`${name} from %s`, (sq) => {
      expect(count(withPiece(letter, sq), sq)).toBe(expected[sq]);
    });
  }

  it.each([
    ['d4', '7k/8/8/8/3K4/8/8/8 w - - 0 1', 8],
    ['a4', '7k/8/8/8/K7/8/8/8 w - - 0 1', 5],
    ['a1', '7k/8/8/8/8/8/8/K7 w - - 0 1', 3],
  ] as const)('king from %s', (sq, fen, n) => {
    expect(count(fen, sq)).toBe(n);
  });

  it('knight jumps over pieces in the start position', () => {
    expect(targets(new ChessGame().fen, 'b1')).toEqual(['a3', 'c3']);
  });
});

describe('pawns', () => {
  it('moves one or two squares from the start rank', () => {
    expect(targets(new ChessGame().fen, 'e2')).toEqual(['e3', 'e4']);
  });
  it('is blocked by a piece directly in front', () => {
    expect(count('4k3/8/8/8/8/4n3/4P3/4K3 w - - 0 1', 'e2')).toBe(0);
  });
  it('cannot jump the first square on its double step', () => {
    expect(targets('4k3/8/8/8/4n3/8/4P3/4K3 w - - 0 1', 'e2')).toEqual(['e3']);
  });
  it('captures diagonally only', () => {
    expect(targets('4k3/8/2p1p3/3P4/8/8/8/4K3 w - - 0 1', 'd5')).toEqual(['c6', 'd6', 'e6']);
  });
});

describe('blocked sliding paths', () => {
  it('rook stops before its own piece and on an enemy piece', () => {
    expect(targets('4k3/8/p7/8/8/P7/8/R3K3 w - - 0 1', 'a1')).toEqual(['a2', 'b1', 'c1', 'd1']);
  });
  it('bishop boxed in by its own pawns has no moves', () => {
    expect(count(new ChessGame().fen, 'c1')).toBe(0);
  });
});

describe('castling', () => {
  const kingTargets = (fen: string) => targets(fen, 'e1');
  it('is legal both ways with a clear, safe path', () => {
    expect(kingTargets('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1')).toEqual(expect.arrayContaining(['c1', 'g1']));
  });
  it('is not allowed through an attacked square', () => {
    const t = kingTargets('4kr2/8/8/8/8/8/8/R3K2R w KQ - 0 1'); // f1 attacked
    expect(t).not.toContain('g1');
    expect(t).toContain('c1');
  });
  it('is not allowed out of check', () => {
    const t = kingTargets('4r1k1/8/8/8/8/8/8/R3K2R w KQ - 0 1');
    expect(t).not.toContain('g1');
    expect(t).not.toContain('c1');
  });
  it('is not allowed into check', () => {
    expect(kingTargets('k5r1/8/8/8/8/8/8/R3K2R w KQ - 0 1')).not.toContain('g1');
  });
  it('queenside is allowed when only b1 (not on the king path) is attacked', () => {
    expect(kingTargets('kr6/8/8/8/8/8/8/R3K2R w KQ - 0 1')).toContain('c1');
  });
  it('is lost after the king moves', () => {
    const g = new ChessGame('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    for (const m of ['Kf1', 'Kf8', 'Ke1', 'Ke8']) g.move(m);
    expect(g.legalMoves('e1').map((m) => m.to)).not.toContain('g1');
  });
});

describe('en passant', () => {
  it('is available immediately after the double step', () => {
    const g = new ChessGame();
    for (const m of ['e4', 'a6', 'e5', 'd5']) g.move(m);
    expect(g.legalMoves('e5').map((m) => m.to)).toContain('d6');
  });
  it('expires if not taken at once', () => {
    const g = new ChessGame();
    for (const m of ['e4', 'a6', 'e5', 'd5', 'h3', 'h6']) g.move(m);
    expect(g.legalMoves('e5').map((m) => m.to)).not.toContain('d6');
  });
});

describe('promotion', () => {
  it.each(['q', 'r', 'b', 'n'] as PromotionPiece[])('to %s', (p) => {
    const g = new ChessGame('k7/4P3/8/8/8/8/8/K7 w - - 0 1');
    const ev = g.move({ from: 'e7', to: 'e8', promotion: p });
    expect(ev?.find((e) => e.type === 'promoted')).toMatchObject({ to: p, square: 'e8' });
    expect(g.fen.split('/')[0]).toBe(`k3${p.toUpperCase()}3`);
  });
  it('offers all four pieces for each promoting move', () => {
    const promos = new ChessGame('k7/4P3/8/8/8/8/8/K7 w - - 0 1').legalMoves('e7').map((m) => m.promotion).sort();
    expect(promos).toEqual(['b', 'n', 'q', 'r']);
  });
});

describe('draw rules', () => {
  it('threefold repetition', () => {
    const g = new ChessGame();
    let last;
    for (const m of ['Nf3', 'Nf6', 'Ng1', 'Ng8', 'Nf3', 'Nf6', 'Ng1', 'Ng8']) last = g.move(m);
    expect(last?.at(-1)).toMatchObject({ type: 'gameOver', result: '1/2-1/2', reason: 'threefold-repetition' });
  });
  it('fifty-move rule', () => {
    const g = new ChessGame('k7/8/8/8/8/8/8/K6R w - - 99 80');
    const ev = g.move('Rh2');
    expect(ev?.at(-1)).toMatchObject({ type: 'gameOver', reason: 'fifty-move-rule' });
  });
});

describe('longNotation (ADR-030)', () => {
  const long = (moves: string[], fen?: string) => {
    const g = new ChessGame(fen);
    for (const m of moves) g.move(m);
    return g.moves().map(longNotation);
  };
  it('names both squares for pawns and pieces, with x for captures', () => {
    expect(long(['d4', 'Nf6', 'd5', 'Nxd5', 'Qxd5', 'd6', 'Qxf7+', 'Kd7', 'Qe8+', 'Kxe8', 'Bh6', 'gxh6'])).toEqual(
      ['d2-d4', 'Ng8-f6', 'd4-d5', 'Nf6xd5', 'Qd1xd5', 'd7-d6', 'Qd5xf7+', 'Ke8-d7', 'Qf7-e8+', 'Kd7xe8', 'Bc1-h6', 'g7xh6']);
  });
  it('castling reads as the king move; promotion and mate are marked', () => {
    expect(long(['O-O'], 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1')).toEqual(['Ke1-g1']);
    expect(long(['a8=Q+'], '4k3/P7/8/8/8/8/8/4K3 w - - 0 1')).toEqual(['a7-a8=Q+']);
    expect(long(['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6', 'Qxf7#']).at(-1)).toBe('Qh5xf7#');
  });
});
