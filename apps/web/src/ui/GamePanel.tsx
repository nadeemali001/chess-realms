'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { longNotation, type PieceType } from '@chess-realms/chess-core';
import { statusText, useGame } from '@/game/state/gameStore';

export const GLYPH: Record<PieceType, string> = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };

export function formatClock(ms: number): string {
  const total = Math.max(0, ms);
  if (total < 10_000) return (total / 1000).toFixed(1);
  const s = Math.ceil(total / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

/** Right drawer: move history with review controls, plus PGN/FEN export. */
export function HistoryDrawer() {
  const s = useGame();
  const [copied, setCopied] = useState<string | null>(null);
  const flash = (what: string, ok: boolean) => { setCopied(ok ? `${what} copied` : `Couldn't copy ${what}`); setTimeout(() => setCopied(null), 1600); };

  return (
    <aside className="lc-panel stone-panel" aria-label="Move history">
      <h2 className="lc-panel-title">Battle record</h2>
      <p className="lc-status">{statusText(s)}</p>
      <MoveList />
      <div className="lc-actions">
        <button type="button" onClick={async () => flash('PGN', await copyText(s.game.pgn()))}>Copy PGN</button>
        <button type="button" onClick={async () => flash('FEN', await copyText(s.viewPly === null ? s.game.fen : s.game.fenAt(s.viewPly)))}>Copy FEN</button>
      </div>
      {copied && <p className="lc-toast" role="status">{copied}</p>}
    </aside>
  );
}

/** Drives the clocks (10 Hz). They only run while playing with no menu open (pause stops time). */
export function useClockTicker(running: () => boolean) {
  useEffect(() => {
    const id = setInterval(() => {
      const g = useGame.getState();
      if (running()) g.tick(performance.now());
      else g.holdClock(performance.now());
    }, 100);
    return () => clearInterval(id);
  }, [running]);
}

function MoveList() {
  const game = useGame((s) => s.game);
  const rev = useGame((s) => s.rev);
  const viewPly = useGame((s) => s.viewPly);
  const setViewPly = useGame((s) => s.setViewPly);
  const moves = useMemo(() => game.moves(), [game, rev]);
  const current = viewPly ?? moves.length;
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    if (viewPly === null) listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [moves.length, viewPly]);

  const rows: { n: number; w?: (typeof moves)[number]; b?: (typeof moves)[number] }[] = [];
  for (const m of moves) {
    const n = Math.ceil(m.ply / 2);
    if (m.color === 'w' || !rows.length || rows[rows.length - 1]!.n !== n) rows.push({ n });
    rows[rows.length - 1]![m.color] = m;
  }

  return (
    <div className="lc-moves">
      <ol ref={listRef} aria-label="Moves">
        {rows.length === 0 && <li className="empty">No moves yet</li>}
        {rows.map((r) => (
          <li key={r.n}>
            <span className="n">{r.n}.</span>
            {(['w', 'b'] as const).map((c) => {
              const m = r[c];
              return m
                ? <button key={c} type="button" aria-current={m.ply === current} onClick={() => setViewPly(m.ply)} title={m.san}>{longNotation(m)}</button>
                : <span key={c} />;
            })}
          </li>
        ))}
      </ol>
      <div className="nav" role="group" aria-label="Review moves">
        <button type="button" aria-label="Start position" onClick={() => setViewPly(0)} disabled={current === 0}>⏮</button>
        <button type="button" aria-label="Previous move" onClick={() => setViewPly(current - 1)} disabled={current === 0}>◀</button>
        <button type="button" aria-label="Next move" onClick={() => setViewPly(current + 1)} disabled={viewPly === null}>▶</button>
        <button type="button" aria-label="Live position" onClick={() => setViewPly(null)} disabled={viewPly === null}>⏭</button>
      </div>
    </div>
  );
}
