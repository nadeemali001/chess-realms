'use client';

/** In-game dialogs: promotion picker, draw offer, result screen. */
import { other, type PromotionPiece } from '@chess-realms/chess-core';
import { resultText, sideName, useGame } from '@/game/state/gameStore';
import { Dialog } from './Dialog';
import { copyText, GLYPH } from './GamePanel';
import { useUi } from './uiStore';

const PROMOS: { t: PromotionPiece; name: string }[] = [
  { t: 'q', name: 'Queen' }, { t: 'r', name: 'Rook' }, { t: 'b', name: 'Bishop' }, { t: 'n', name: 'Knight' },
];

export function GameDialogs() {
  const s = useGame();
  const open = useUi((u) => u.open);
  const go = useUi((u) => u.go);
  return (
    <>
      {s.pendingPromotion && (
        <Dialog title="Promote your pawn" onCancel={() => s.promote(null)}>
          <div className="lc-promo">
            {PROMOS.map((p) => (
              <button key={p.t} type="button" onClick={() => s.promote(p.t)} data-autofocus={p.t === 'q' || undefined}>
                <span className={`glyph ${s.game.turn}`}>{GLYPH[p.t]}&#xFE0E;</span>{p.name}
              </button>
            ))}
          </div>
        </Dialog>
      )}

      {s.drawOfferBy && (
        <Dialog title={`${sideName(s.drawOfferBy)} offers a draw`} onCancel={() => s.answerDraw(false)}>
          <p>{sideName(other(s.drawOfferBy))}, do you accept?</p>
          <div className="lc-row">
            <button type="button" className="primary" onClick={() => s.answerDraw(true)}>Accept draw</button>
            <button type="button" onClick={() => s.answerDraw(false)}>Decline</button>
          </div>
        </Dialog>
      )}

      {s.over && s.showOver && (
        <Dialog title={resultText(s.over)} onCancel={s.dismissOver} className="lc-result">
          <p className="muted">{Math.ceil(s.game.history.length / 2)} moves played.</p>
          <div className="lc-row">
            <button type="button" className="primary" onClick={() => s.newGame(s.tc, undefined, undefined, s.flipped ? 'b' : 'w')}>Rematch</button>
            <button type="button" onClick={() => { s.dismissOver(); open('setup'); }}>New battle</button>
            <button type="button" onClick={() => copyText(s.game.pgn())}>Copy PGN</button>
            <button type="button" onClick={s.dismissOver}>Look at the board</button>
            <button type="button" onClick={() => { s.dismissOver(); go('menu'); }}>Main menu</button>
          </div>
        </Dialog>
      )}
    </>
  );
}
