'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { other, type Color, type PieceType } from '@living-chess/chess-core';
import { blackAtBottom, statusText, useGame } from '@/lib/gameStore';

export const GLYPH: Record<PieceType, string> = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
const ORDER: PieceType[] = ['q', 'r', 'b', 'n', 'p'];

export function formatClock(ms: number): string {
  const total = Math.max(0, ms);
  if (total < 10_000) return (total / 1000).toFixed(1);
  const s = Math.ceil(total / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export async function copyText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { return false; }
}

export function GamePanel() {
  const s = useGame();
  useEffect(() => {
    const id = setInterval(() => useGame.getState().tick(performance.now()), 100);
    return () => clearInterval(id);
  }, []);

  const lost = useMemo(() => s.game.lostPieces(), [s.game, s.rev]);
  const balance = useMemo(() => s.game.materialBalance(), [s.game, s.rev]);
  const bottom: Color = blackAtBottom(s) ? 'b' : 'w';
  const [copied, setCopied] = useState<string | null>(null);
  const flash = (what: string, ok: boolean) => { setCopied(ok ? `${what} copied` : `Couldn't copy ${what}`); setTimeout(() => setCopied(null), 1600); };
  const live = !s.over && s.viewPly === null;

  return (
    <aside className="lc-panel" aria-label="Game panel">
      <PlayerRow color={other(bottom)} captured={lost[bottom]} balance={balance} />
      <p className="lc-status" role="status">{statusText(s)}</p>
      <MoveList />
      <PlayerRow color={bottom} captured={lost[other(bottom)]} balance={balance} />

      <div className="lc-actions">
        <button type="button" onClick={s.undo} disabled={s.game.history.length === 0 && !s.over}>Undo</button>
        <button type="button" onClick={s.offerDraw} disabled={!live || s.game.history.length === 0}>Offer draw</button>
        <button type="button" onClick={s.resign} disabled={!live} className="danger">Resign</button>
        <button type="button" onClick={s.toggleFlip}>Flip board</button>
        <button type="button" onClick={async () => flash('PGN', await copyText(s.game.pgn()))}>Copy PGN</button>
        <button type="button" onClick={async () => flash('FEN', await copyText(s.viewPly === null ? s.game.fen : s.game.fenAt(s.viewPly)))}>Copy FEN</button>
      </div>
      <label className="lc-check">
        <input id="auto-rotate" type="checkbox" checked={s.autoRotate} onChange={(e) => s.setAutoRotate(e.target.checked)} />
        Turn the board to the side to move
      </label>
      {copied && <p className="lc-toast" role="status">{copied}</p>}
    </aside>
  );
}

function PlayerRow({ color, captured, balance }: { color: Color; captured: PieceType[]; balance: number }) {
  const clocks = useGame((s) => s.clocks);
  const turn = useGame((s) => s.game.turn);
  const over = useGame((s) => s.over);
  const sorted = [...captured].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  const lead = color === 'w' ? balance : -balance;
  const active = !over && turn === color;
  const ms = clocks?.[color];
  return (
    <div className={`lc-player${active ? ' active' : ''}`}>
      <div className="who">
        <span className={`dot ${color}`} aria-hidden />
        <b>{color === 'w' ? 'White' : 'Black'}</b>
        <span className="captured" aria-label={`Captured: ${sorted.length} pieces`}>
          {sorted.map((t, i) => <span key={i} className={`glyph ${other(color)}`}>{GLYPH[t]}&#xFE0E;</span>)}
          {lead > 0 && <span className="lead">+{lead}</span>}
        </span>
      </div>
      {ms !== undefined && <span className={`lc-clock${active ? ' running' : ''}${ms < 20_000 ? ' low' : ''}`}>{formatClock(ms)}</span>}
    </div>
  );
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
                ? <button key={c} type="button" aria-current={m.ply === current} onClick={() => setViewPly(m.ply)}>{m.san}</button>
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
