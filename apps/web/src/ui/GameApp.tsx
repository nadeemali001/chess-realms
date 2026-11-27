'use client';

/**
 * App shell: one persistent stage (3D battlefield or 2D board) with screens layered over it.
 * Menu = the dormant board slowly circling behind the main menu; Play = HUD, history drawer, dialogs.
 * Screens are app state, not routes (ADR-014), so the WebGL scene is never torn down.
 */
import { useEffect, useState } from 'react';
import { motionBusy, startAutosave, useGame } from '@/game/state/gameStore';
import { useSettings } from '@/game/state/settingsStore';
import { useFinisher } from '@/game/combat/finisherStore';
import { useCamera } from '@/game/camera/cameraStore';
import { GameScene } from '@/game/GameScene';
import { Board2D } from './Board2D';
import { Credits } from './Credits';
import { FactionSelect } from './FactionSelect';
import { GameDialogs } from './GameDialogs';
import { HistoryDrawer, useClockTicker } from './GamePanel';
import { Hud } from './Hud';
import { MainMenu } from './MainMenu';
import { PauseMenu } from './PauseMenu';
import { SettingsPanel } from './SettingsPanel';
import { SetupDialog } from './SetupDialog';
import { useUi } from './uiStore';
import { fadedPieces } from '@/game/characters/CharacterManager';
import { startAiPlayer } from '@/game/ai/aiPlayer';
import { audioEngine, startAudio } from '@/game/audio/audioDirector';

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') ?? c.getContext('webgl'));
  } catch {
    return false;
  }
}

export function GameApp() {
  // Render only on the client: settings and saves live in browser storage, WebGL needs a real canvas.
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    useGame.getState().setWebgl(hasWebGL());
    if (process.env.NODE_ENV !== 'production') {
      Object.assign(window, { __chessRealms: useGame, __chessRealmsSettings: useSettings, __chessRealmsUi: useUi, __chessRealmsCamera: useCamera, __chessRealmsFaded: fadedPieces, __chessRealmsAudio: audioEngine });
    }
    setMounted(true);
  }, []);
  if (!mounted) return <main className="lc-app lc-loading" aria-busy="true"><p>Chess Realms</p></main>;
  return <Shell />;
}

const clockRunning = () => {
  const ui = useUi.getState();
  return ui.screen === 'play' && ui.overlay === null;
};

function Shell() {
  const screen = useUi((s) => s.screen);
  const overlay = useUi((s) => s.overlay);
  const historyOpen = useUi((s) => s.historyOpen);
  const webgl = useGame((s) => s.webgl);
  const board2d = useSettings((s) => s.board2d);
  const use3d = webgl && !board2d;
  const playing = screen === 'play';

  useClockTicker(clockRunning);
  useEffect(() => (playing ? startAutosave() : undefined), [playing]);
  useEffect(() => (playing ? startAiPlayer() : undefined), [playing]);
  useEffect(() => startAudio(), []);

  // Esc opens/closes the pause menu during play (a running battle takes Esc as Skip first).
  useEffect(() => {
    if (!playing) return;
    const onKey = (e: KeyboardEvent) => {
      // Space skips a running move performance (battles handle their own Skip).
      if (e.key === ' ' && !useFinisher.getState().active && motionBusy() && useUi.getState().overlay === null) {
        e.preventDefault();
        useGame.getState().skipMotion();
        return;
      }
      if (e.key !== 'Escape' || e.defaultPrevented || useFinisher.getState().active) return;
      const g = useGame.getState();
      if (g.pendingPromotion || g.drawOfferBy || (g.over && g.showOver)) return;
      const ui = useUi.getState();
      if (ui.overlay === null) ui.open('pause');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [playing]);

  return (
    <main className={`lc-app ${playing ? 'is-playing' : 'is-menu'}${historyOpen && playing ? ' with-drawer' : ''}`}>
      <div className="lc-body">
        <div className="lc-stagewrap">
          {use3d ? <GameScene attract={!playing} /> : <Board2D />}
          {playing && <Hud />}
        </div>
        {playing && historyOpen && <HistoryDrawer />}
      </div>
      {!playing && <MainMenu />}
      {playing && <GameDialogs />}
      {overlay === 'setup' && <SetupDialog />}
      {overlay === 'pause' && <PauseMenu />}
      {overlay === 'settings' && <SettingsPanel />}
      {overlay === 'faction' && <FactionSelect />}
      {overlay === 'credits' && <Credits />}
    </main>
  );
}
