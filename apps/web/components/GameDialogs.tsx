'use client';

import { useState } from 'react';
import { other, type PromotionPiece } from '@living-chess/chess-core';
import { resultText, TIME_CONTROLS, useGame } from '@/lib/gameStore';
import { copyText, GLYPH } from './GamePanel';

const PROMOS: { t: PromotionPiece; name: string }[] = [
  { t: 'q', name: 'Queen' }, { t: 'r', name: 'Rook' }, { t: 'b', name: 'Bishop' }, { t: 'n', name: 'Knight' },
];

export function GameDialogs() {
  const s = useGame();
  return (
    <>
      {s.pendingPromotion && (
        <Dialog title="Promote your pawn" onCancel={() => s.promote(null)}>
          <div className="lc-promo">
            {PROMOS.map((p) => (
              <button key={p.t} type="button" onClick={() => s.promote(p.t)} autoFocus={p.t === 'q'}>
                <span className={`glyph ${s.game.turn}`}>{GLYPH[p.t]}&#xFE0E;</span>{p.name}
              </button>
            ))}
          </div>
        </Dialog>
      )}

      {s.drawOfferBy && (
        <Dialog title={`${s.drawOfferBy === 'w' ? 'White' : 'Black'} offers a draw`} onCancel={() => s.answerDraw(false)}>
          <p>{other(s.drawOfferBy) === 'w' ? 'White' : 'Black'}, do you accept?</p>
          <div className="lc-row">
            <button type="button" className="primary" onClick={() => s.answerDraw(true)}>Accept draw</button>
            <button type="button" onClick={() => s.answerDraw(false)}>Decline</button>
          </div>
        </Dialog>
      )}

      {s.over && s.showOver && (
        <Dialog title={resultText(s.over)} onCancel={s.dismissOver}>
          <p className="muted">{s.game.history.length} half-moves played.</p>
          <div className="lc-row">
            <button type="button" className="primary" onClick={() => s.newGame(s.tc)}>Rematch</button>
            <button type="button" onClick={() => s.setSetupOpen(true)}>New game</button>
            <button type="button" onClick={() => copyText(s.game.pgn())}>Copy PGN</button>
            <button type="button" onClick={s.dismissOver}>Look at the board</button>
          </div>
        </Dialog>
      )}

      {s.setupOpen && <NewGameDialog />}
    </>
  );
}

function NewGameDialog() {
  const tc = useGame((s) => s.tc);
  const newGame = useGame((s) => s.newGame);
  const close = useGame((s) => s.setSetupOpen);
  const [pick, setPick] = useState(tc.id);
  return (
    <Dialog title="New local game" onCancel={() => close(false)}>
      <fieldset className="lc-tc">
        <legend>Time control</legend>
        {TIME_CONTROLS.map((t) => (
          <label key={t.id}>
            <input type="radio" name="tc" id={`tc-${t.id}`} value={t.id} checked={pick === t.id} onChange={() => setPick(t.id)} />
            {t.label}
          </label>
        ))}
      </fieldset>
      <div className="lc-row">
        <button type="button" className="primary" onClick={() => newGame(TIME_CONTROLS.find((t) => t.id === pick))}>Start game</button>
        <button type="button" onClick={() => close(false)}>Cancel</button>
      </div>
    </Dialog>
  );
}

function Dialog({ title, children, onCancel }: { title: string; children: React.ReactNode; onCancel: () => void }) {
  return (
    <div className="lc-modal" role="dialog" aria-modal="true" aria-label={title} onKeyDown={(e) => { if (e.key === 'Escape') onCancel(); }}>
      <div className="lc-modal-card">
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}
