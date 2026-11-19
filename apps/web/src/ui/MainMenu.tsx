'use client';

/** Main menu over the slowly circling, dormant battlefield (03-GAME-DESIGN §7). */
import { useEffect, useRef, useState } from 'react';
import { FACTIONS } from '@chess-realms/factions';
import { KNIGHT_DEMO_FEN, TIME_CONTROLS, useGame } from '@/game/state/gameStore';
import { readSave, type SaveData } from '@/game/state/save';
import { useSettings } from '@/game/state/settingsStore';
import { Crest } from './Crest';
import { useUi } from './uiStore';

export function MainMenu() {
  const open = useUi((s) => s.open);
  const go = useUi((s) => s.go);
  const home = useSettings((s) => FACTIONS[s.homeFaction]);
  const [save, setSave] = useState<SaveData | null | undefined>(undefined);
  const desktop = typeof window !== 'undefined' && !!window.chessRealms;
  const overlay = useUi((s) => s.overlay);
  const playRef = useRef<HTMLButtonElement>(null);
  // Keyboard-first: focus Play Game whenever the menu is showing without an overlay.
  useEffect(() => { if (!overlay) playRef.current?.focus(); }, [overlay]);

  useEffect(() => { void readSave().then(setSave); }, []);

  const resume = () => {
    if (save && useGame.getState().restore(save)) go('play');
    else setSave(null);
  };

  return (
    <div className="lc-menu" role="region" aria-label="Main menu">
      <div className="lc-menu-card">
        <h1 className="lc-title">Chess Realms</h1>
        <p className="lc-subtitle">Two ancient realms. One stone battlefield.</p>
        <nav className="lc-menu-list" aria-label="Main menu">
          <button ref={playRef} type="button" className="primary" onClick={() => open('setup')}>Play Game</button>
          <button type="button" onClick={resume} disabled={!save} title={save ? `Saved ${new Date(save.savedAt).toLocaleString()}` : 'No unfinished game'}>
            Continue
          </button>
          <button type="button" onClick={() => open('faction')}>
            Select Faction <span className="lc-menu-hint"><Crest faction={home} size={18} /> {home.shortName}</span>
          </button>
          <button type="button" onClick={() => open('settings')}>Settings</button>
          <button type="button" onClick={() => open('credits')}>Credits</button>
          {desktop && <button type="button" onClick={() => window.chessRealms?.quit()}>Quit</button>}
        </nav>
        <button
          type="button"
          className="lc-link"
          onClick={() => { useGame.getState().newGame(TIME_CONTROLS[0], KNIGHT_DEMO_FEN, 'Battle demo: take the c3 pawn with the b1 knight', 'w', null); go('play'); }}
        >
          Battle demo (Hoof Strike)
        </button>
      </div>
    </div>
  );
}
