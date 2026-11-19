'use client';

/** Flat fallback board (low-end devices, no WebGL, accessibility). Same store as the 3D board; no finishers. */
import { useMemo } from 'react';
import type { Square } from '@chess-realms/chess-core';
import { sideName, useBlackAtBottom, useGame } from '@/game/state/gameStore';
import { piecesFromFen } from '@/game/state/pieces';
import { GLYPH } from './GamePanel';

const FILES = 'abcdefgh';
const NAME = { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' } as const;

export function Board2D() {
  const s = useGame();
  const flipped = useBlackAtBottom();
  const shown = useMemo(() => (s.viewPly === null ? s.pieces : piecesFromFen(s.game.fenAt(s.viewPly))), [s.pieces, s.viewPly, s.game, s.rev]);
  const targets = useMemo(() => (s.selected ? s.game.legalMoves(s.selected).map((m) => m.to) : []), [s.game, s.selected, s.rev]);
  const last = s.viewPly === null ? s.game.lastMove() : null;
  const check = s.viewPly === null ? s.game.checkSquare() : null;

  const ranks = flipped ? [1, 2, 3, 4, 5, 6, 7, 8] : [8, 7, 6, 5, 4, 3, 2, 1];
  const files = flipped ? [...FILES].reverse() : [...FILES];

  return (
    <div className="lc-stage lc-2d-wrap">
      <div className="lc-2d" role="grid" aria-label="Chess board">
        {ranks.map((r, ri) => files.map((f, fi) => {
          const sq = `${f}${r}` as Square;
          const p = shown.find((x) => x.square === sq && !x.dying);
          const light = (FILES.indexOf(f) + r) % 2 === 1;
          const cls = ['sq', light ? 'l' : 'd', sq === s.selected && 'sel', last && (last.from === sq || last.to === sq) && 'last', sq === check && 'check', targets.includes(sq) && (p ? 'cap' : 'tgt'), s.denied?.square === sq && `deny${s.denied.seq % 2}`]
            .filter(Boolean).join(' ');
          return (
            <button key={sq} type="button" className={cls} onClick={() => s.clickSquare(sq)}
              aria-label={`${sq}${p ? `, ${sideName(p.color)} ${NAME[p.type]}` : ''}`}>
              {fi === 0 && <span className="rank">{r}</span>}
              {ri === 7 && <span className="file">{f}</span>}
              {p && <span className={`glyph ${p.color}`}>{GLYPH[p.type]}&#xFE0E;</span>}
            </button>
          );
        }))}
      </div>
    </div>
  );
}
