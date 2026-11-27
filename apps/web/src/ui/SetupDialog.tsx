'use client';

/** Play Game → setup: mode (hot-seat or vs AI + level), your faction (bottom of the screen), time control. */
import { useState } from 'react';
import { other } from '@chess-realms/chess-core';
import { FACTIONS, FACTION_IDS, type FactionId } from '@chess-realms/factions';
import { AI_LEVELS } from '@/game/ai/levels';
import { TIME_CONTROLS, useGame } from '@/game/state/gameStore';
import { colorOfFaction, useSettings } from '@/game/state/settingsStore';
import { useCamera } from '@/game/camera/cameraStore';
import { Crest } from './Crest';
import { Dialog } from './Dialog';
import { useUi } from './uiStore';

export function SetupDialog() {
  const close = useUi((s) => s.close);
  const go = useUi((s) => s.go);
  const mapping = useSettings((s) => s.factionMapping);
  const [faction, setFaction] = useState<FactionId>(useSettings.getState().homeFaction);
  const [tc, setTc] = useState(useGame.getState().tc.id);
  // Vs AI is the default (ADR-033); a hot-seat game in progress keeps hot-seat for its rematch.
  const [vsAi, setVsAi] = useState(() => { const g = useGame.getState(); return g.ai !== null || g.game.history.length === 0; });
  const [level, setLevel] = useState(useGame.getState().ai?.level ?? 3);

  const start = () => {
    useSettings.getState().set('homeFaction', faction);
    const bottom = colorOfFaction(faction, mapping);
    useGame.getState().newGame(TIME_CONTROLS.find((t) => t.id === tc), undefined, undefined, bottom, vsAi ? { level, color: other(bottom) } : null);
    useCamera.getState().setPreset(bottom === 'b' ? 'black' : 'white');
    go('play');
  };

  return (
    <Dialog title="New battle" onCancel={close} wide>
      <fieldset className="lc-field">
        <legend>Mode</legend>
        <label><input type="radio" name="mode" checked={!vsAi} onChange={() => setVsAi(false)} /> Hot-seat (two players, one screen)</label>
        <label><input type="radio" name="mode" checked={vsAi} onChange={() => setVsAi(true)} /> Vs AI (you command your army, the AI the other)</label>
        {vsAi && (
          <label>
            AI level
            <select aria-label="AI level" value={level} onChange={(e) => setLevel(Number(e.target.value))}>
              {AI_LEVELS.map((l) => <option key={l.level} value={l.level}>{l.level} · {l.label}</option>)}
            </select>
          </label>
        )}
      </fieldset>
      <fieldset className="lc-field">
        <legend>Your army (shown at the bottom)</legend>
        <div className="lc-faction-pick">
          {FACTION_IDS.map((id) => {
            const f = FACTIONS[id];
            const color = colorOfFaction(id, mapping);
            return (
              <label key={id} className={`lc-faction-opt${faction === id ? ' on' : ''}`}>
                <input type="radio" name="faction" checked={faction === id} onChange={() => setFaction(id)} />
                <Crest faction={f} size={28} />
                <span><b>{f.name}</b><small>Plays {color === 'w' ? 'White · moves first' : 'Black'}</small></span>
              </label>
            );
          })}
        </div>
      </fieldset>
      <fieldset className="lc-field lc-tc">
        <legend>Time control</legend>
        {TIME_CONTROLS.map((t) => (
          <label key={t.id}>
            <input type="radio" name="tc" checked={tc === t.id} onChange={() => setTc(t.id)} /> {t.label}
          </label>
        ))}
      </fieldset>
      <div className="lc-row">
        <button type="button" className="primary" onClick={start}>Begin battle</button>
        <button type="button" onClick={close}>Back</button>
      </div>
    </Dialog>
  );
}
