'use client';

/** Pause menu (Esc or the Pause button): Resume, Restart, Undo, Offer draw, Resign, Settings, Main menu. */
import { useGame } from '@/game/state/gameStore';
import { Dialog } from './Dialog';
import { useUi } from './uiStore';

export function PauseMenu() {
  const close = useUi((s) => s.close);
  const open = useUi((s) => s.open);
  const go = useUi((s) => s.go);
  const g = useGame();
  const live = !g.over && g.viewPly === null;
  const act = (f: () => void) => () => { f(); close(); };
  return (
    <Dialog title="Paused" onCancel={close} className="lc-pause">
      <nav className="lc-menu-list" aria-label="Pause menu">
        <button type="button" className="primary" data-autofocus onClick={close}>Resume</button>
        <button type="button" onClick={act(() => g.newGame(g.tc, undefined, undefined, g.flipped ? 'b' : 'w'))}>Restart</button>
        <button type="button" onClick={act(g.undo)} disabled={g.game.history.length === 0 && !g.over}>Undo move</button>
        <button type="button" onClick={act(g.offerDraw)} disabled={!live || g.game.history.length === 0}>Offer draw</button>
        <button type="button" className="danger" onClick={act(g.resign)} disabled={!live}>Resign</button>
        <button type="button" onClick={() => open('settings')}>Settings</button>
        <button type="button" onClick={() => go('menu')}>Main menu</button>
      </nav>
      <p className="muted lc-small">Your game is saved after every move. Continue from the main menu.</p>
    </Dialog>
  );
}
