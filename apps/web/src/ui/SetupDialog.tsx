'use client';

/** Play Game → setup: mode, your faction (bottom of the screen in hot-seat), time control. */
import { useState } from 'react';
import { FACTIONS, FACTION_IDS, type FactionId } from '@chess-realms/factions';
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

  const start = () => {
    useSettings.getState().set('homeFaction', faction);
    const bottom = colorOfFaction(faction, mapping);
    useGame.getState().newGame(TIME_CONTROLS.find((t) => t.id === tc), undefined, undefined, bottom);
    useCamera.getState().setPreset(bottom === 'b' ? 'black' : 'white');
    go('play');
  };

  return (
    <Dialog title="New battle" onCancel={close} wide>
      <fieldset className="lc-field">
        <legend>Mode</legend>
        <label><input type="radio" name="mode" defaultChecked /> Hot-seat (two players, one screen)</label>
        <label className="muted"><input type="radio" name="mode" disabled /> Vs AI · coming in a later phase</label>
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
