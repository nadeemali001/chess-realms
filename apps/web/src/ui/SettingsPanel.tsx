'use client';

/** Settings (03-GAME-DESIGN §7). Volumes are stored now and take effect when audio arrives. */
import type { FinisherMode } from '@chess-realms/animation';
import { useGame } from '@/game/state/gameStore';
import { MOVE_SPEEDS, useSettings, type GraphicsPreset, type VolumeChannel } from '@/game/state/settingsStore';
import { Dialog } from './Dialog';
import { useUi } from './uiStore';

const BATTLE: { id: FinisherMode; label: string }[] = [
  { id: 'full', label: 'Full' }, { id: 'short', label: 'Short' }, { id: 'off', label: 'Off' },
];
const PIECE_STYLES: { id: 'marble' | 'painted'; label: string }[] = [{ id: 'marble', label: 'Marble' }, { id: 'painted', label: 'Painted' }];
const GRAPHICS: { id: GraphicsPreset; label: string }[] = [
  { id: 'low', label: 'Low' }, { id: 'medium', label: 'Medium' }, { id: 'high', label: 'High' },
];
const VOLUMES: { id: VolumeChannel; label: string }[] = [
  { id: 'master', label: 'Master' }, { id: 'music', label: 'Music' }, { id: 'sfx', label: 'Effects' }, { id: 'ambience', label: 'Ambience' },
];

function Seg<T extends string | number>({ label, value, options, onChange }: {
  label: string; value: T; options: { id: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <div className="lc-setting">
      <span id={`lbl-${label}`}>{label}</span>
      <div className="lc-seg" role="radiogroup" aria-labelledby={`lbl-${label}`}>
        {options.map((o) => (
          <button key={String(o.id)} type="button" role="radio" aria-checked={value === o.id} aria-pressed={value === o.id} onClick={() => onChange(o.id)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Toggle({ label, checked, onChange, disabled, hint }: { label: string; checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; hint?: string }) {
  return (
    <label className="lc-setting lc-toggle" title={hint}>
      <span>{label}</span>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

export function SettingsPanel() {
  const close = useUi((s) => s.close);
  const st = useSettings();
  const webgl = useGame((s) => s.webgl);
  return (
    <Dialog title="Settings" onCancel={close} wide>
      <div className="lc-settings">
        <section>
          <h3>Gameplay</h3>
          <Seg label="Battle length" value={st.battleLength} options={BATTLE} onChange={(v) => st.set('battleLength', v)} />
          <Seg label="Move speed" value={st.moveSpeed} options={MOVE_SPEEDS.map((v) => ({ id: v, label: `${v}×` }))} onChange={(v) => st.set('moveSpeed', v)} />
          <Toggle label="Turn the camera to the side to move" checked={st.autoTurn} onChange={(v) => st.set('autoTurn', v)} />
        </section>
        <section>
          <h3>Display</h3>
          <Seg label="Graphics" value={st.graphics} options={GRAPHICS} onChange={(v) => st.set('graphics', v)} />
          <Seg label="Piece style" value={st.pieceStyle} options={PIECE_STYLES} onChange={(v) => st.set('pieceStyle', v)} />
          <Toggle label="Flat 2D board" checked={st.board2d || !webgl} disabled={!webgl} onChange={(v) => st.set('board2d', v)}
            hint={webgl ? undefined : '3D needs WebGL, which this browser does not provide'} />
          <Toggle label="Colour-blind-safe highlights" checked={st.colorBlind} onChange={(v) => st.set('colorBlind', v)} />
        </section>
        <section>
          <h3>Audio <small className="muted">(sound arrives in a later phase)</small></h3>
          {VOLUMES.map((v) => (
            <label key={v.id} className="lc-setting">
              <span>{v.label}</span>
              <input type="range" min={0} max={100} step={5} value={Math.round(st.volumes[v.id] * 100)}
                onChange={(e) => st.setVolume(v.id, Number(e.target.value) / 100)} aria-valuetext={`${Math.round(st.volumes[v.id] * 100)}%`} />
            </label>
          ))}
        </section>
      </div>
      <div className="lc-row">
        <button type="button" className="primary" onClick={close}>Done</button>
        <button type="button" onClick={st.reset}>Restore defaults</button>
      </div>
    </Dialog>
  );
}
