'use client';

import { useEffect } from 'react';
import { KNIGHT_DEMO_FEN, TIME_CONTROLS, useGame } from '@/lib/gameStore';
import { BoardScene } from './BoardScene';
import { Board2D } from './Board2D';
import { GameDialogs } from './GameDialogs';
import { GamePanel } from './GamePanel';

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') ?? c.getContext('webgl'));
  } catch {
    return false;
  }
}

export function GameApp() {
  const view = useGame((s) => s.view);
  const webgl = useGame((s) => s.webgl);
  const setView = useGame((s) => s.setView);

  useEffect(() => {
    useGame.getState().setWebgl(hasWebGL());
    // Dev-only handle for debugging and browser tests.
    if (process.env.NODE_ENV !== 'production') (window as unknown as { __livingChess: typeof useGame }).__livingChess = useGame;
  }, []);

  return (
    <main className="lc-app">
      <header className="lc-header">
        <h1>Living Chess</h1>
        <div className="lc-header-actions">
          <button type="button" onClick={() => useGame.getState().setSetupOpen(true)}>New game</button>
          <button type="button" onClick={() => useGame.getState().newGame(TIME_CONTROLS[0], KNIGHT_DEMO_FEN, 'Demo: take the c3 pawn with the b1 knight')}>Hoof Strike demo</button>
          <div className="lc-seg" role="group" aria-label="Board view">
            <button type="button" aria-pressed={view === '3d'} onClick={() => setView('3d')} disabled={!webgl} title={webgl ? undefined : '3D needs WebGL, which this browser does not provide'}>3D</button>
            <button type="button" aria-pressed={view === '2d'} onClick={() => setView('2d')}>2D</button>
          </div>
        </div>
      </header>
      <div className="lc-body">
        {view === '3d' ? <BoardScene /> : <Board2D />}
        <GamePanel />
      </div>
      <GameDialogs />
    </main>
  );
}
