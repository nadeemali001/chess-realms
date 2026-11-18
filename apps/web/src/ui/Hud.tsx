'use client';

/**
 * In-game HUD (03-GAME-DESIGN §7): Pause (top-left), turn banner and check/checkmate notices (top-centre),
 * player cards (left edge: opponent above, you below), history drawer toggle (top-right).
 */
import { useEffect, useMemo, useState } from 'react';
import { other, type Color, type PieceType } from '@chess-realms/chess-core';
import { resultText, sideName, useBlackAtBottom, useGame } from '@/game/state/gameStore';
import { useFaction } from '@/game/state/settingsStore';
import { useFinisher } from '@/game/combat/finisherStore';
import { Crest } from './Crest';
import { formatClock, GLYPH } from './GamePanel';
import { useUi } from './uiStore';

const ORDER: PieceType[] = ['q', 'r', 'b', 'n', 'p'];

export function Hud() {
  const open = useUi((s) => s.open);
  const historyOpen = useUi((s) => s.historyOpen);
  const toggleHistory = useUi((s) => s.toggleHistory);
  const bottomBlack = useBlackAtBottom();
  const bottom: Color = bottomBlack ? 'b' : 'w';
  const rev = useGame((s) => s.rev);
  const game = useGame((s) => s.game);
  const lost = useMemo(() => game.lostPieces(), [game, rev]);
  const balance = useMemo(() => game.materialBalance(), [game, rev]);

  return (
    <div className="lc-hud">
      <button type="button" className="lc-hud-btn lc-pause-btn" onClick={() => open('pause')} aria-label="Pause (Esc)" title="Pause (Esc)">
        <span aria-hidden>❚❚</span> Pause
      </button>
      <button type="button" className="lc-hud-btn lc-history-btn" aria-expanded={historyOpen} onClick={toggleHistory}>
        {historyOpen ? 'Hide moves' : 'Moves'}
      </button>
      <TurnBanner />
      <PlayerCard color={other(bottom)} captured={lost[bottom]} balance={balance} pos="top" />
      <PlayerCard color={bottom} captured={lost[other(bottom)]} balance={balance} pos="bottom" />
    </div>
  );
}

function TurnBanner() {
  const s = useGame();
  const turnFaction = useFaction(s.game.turn);
  const battling = useFinisher((f) => f.active !== null);
  const [notice, setNotice] = useState<{ text: string; key: number } | null>(null);

  // Transient notices: "Check!" after a checking move; result banner when the game ends.
  useEffect(() => {
    if (s.over) { setNotice({ text: s.over.reason === 'checkmate' ? 'Checkmate' : resultText(s.over).split(' · ')[1] ?? 'Game over', key: s.rev }); return; }
    if (s.game.inCheck && s.viewPly === null) {
      setNotice({ text: 'Check!', key: s.rev });
      const id = setTimeout(() => setNotice(null), 1800);
      return () => clearTimeout(id);
    }
    setNotice(null);
  }, [s.rev, s.over, s.game, s.viewPly]);

  let text: string;
  if (s.over) text = resultText(s.over);
  else if (s.viewPly !== null) text = 'Reviewing the battle';
  else if (s.note) text = s.note;
  else text = `${sideName(s.game.turn)} to move`;

  return (
    <div className="lc-turn" role="status" aria-live="polite" style={{ ['--accent' as string]: turnFaction.palette.ui }} data-hidden={battling || undefined}>
      <div className="lc-turn-banner">
        {!s.over && s.viewPly === null && <Crest faction={turnFaction} size={20} />}
        <span>{text}</span>
      </div>
      {notice && <div key={notice.key} className={`lc-notice${s.over ? ' final' : ''}`}>{notice.text}</div>}
    </div>
  );
}

function PlayerCard({ color, captured, balance, pos }: { color: Color; captured: PieceType[]; balance: number; pos: 'top' | 'bottom' }) {
  const faction = useFaction(color);
  const enemy = useFaction(other(color));
  const clocks = useGame((s) => s.clocks);
  const turn = useGame((s) => s.game.turn);
  const over = useGame((s) => s.over);
  const sorted = [...captured].sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  const lead = color === 'w' ? balance : -balance;
  const active = !over && turn === color;
  const ms = clocks?.[color];
  return (
    <section className={`lc-card stone-panel ${pos}${active ? ' active' : ''}`} style={{ ['--accent' as string]: faction.palette.ui }} aria-label={`${faction.name}${active ? ', to move' : ''}`}>
      <div className="lc-card-head">
        <Crest faction={faction} size={26} />
        <div className="lc-card-name">
          <b>{faction.shortName}</b>
          <small>{color === 'w' ? 'White' : 'Black'}</small>
        </div>
        {ms !== undefined && <span className={`lc-clock${active ? ' running' : ''}${ms < 20_000 ? ' low' : ''}`}>{formatClock(ms)}</span>}
      </div>
      <div className="lc-card-captured" aria-label={`Captured ${sorted.length} ${enemy.shortName} pieces`}>
        {sorted.length === 0 ? <span className="muted">No captures</span> : sorted.map((t, i) => (
          <span key={i} className="lc-stone-icon" style={{ color: enemy.palette.stone }}>{GLYPH[t]}&#xFE0E;</span>
        ))}
        {lead > 0 && <span className="lead">+{lead}</span>}
      </div>
    </section>
  );
}
