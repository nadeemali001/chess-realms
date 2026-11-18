'use client';

/** Select Faction: the army you command (bottom of the screen) and the colour mapping (OQ-12). */
import { FACTIONS, FACTION_IDS } from '@chess-realms/factions';
import { colorOfFaction, factionsSwapped, useSettings } from '@/game/state/settingsStore';
import { Crest } from './Crest';
import { Dialog } from './Dialog';
import { useUi } from './uiStore';

const BLURB = {
  dominion: 'Pale limestone and gilded bronze. Sun-gold runes, rounded plate, open helms.',
  covenant: 'Dark basalt and blackened iron. Violet runes with ember cores, spiked plate, closed visors.',
} as const;

export function FactionSelect() {
  const close = useUi((s) => s.close);
  const home = useSettings((s) => s.homeFaction);
  const mapping = useSettings((s) => s.factionMapping);
  const set = useSettings((s) => s.set);
  const swap = useSettings((s) => s.setFactionsSwapped);
  return (
    <Dialog title="Select faction" onCancel={close} wide>
      <div className="lc-faction-pick big">
        {FACTION_IDS.map((id) => {
          const f = FACTIONS[id];
          return (
            <label key={id} className={`lc-faction-opt${home === id ? ' on' : ''}`}>
              <input type="radio" name="home" checked={home === id} onChange={() => set('homeFaction', id)} />
              <Crest faction={f} size={44} />
              <span>
                <b>{f.name}</b>
                <small>{BLURB[id]}</small>
                <small>Plays {colorOfFaction(id, mapping) === 'w' ? 'White (moves first)' : 'Black'}</small>
              </span>
            </label>
          );
        })}
      </div>
      <label className="lc-check">
        <input type="checkbox" checked={factionsSwapped(mapping)} onChange={(e) => swap(e.target.checked)} />
        Swap colours: {FACTIONS.covenant.shortName} plays White
      </label>
      <div className="lc-row">
        <button type="button" className="primary" onClick={close}>Done</button>
      </div>
    </Dialog>
  );
}
