'use client';

/** Bottom-right camera preset buttons (03-GAME-DESIGN §7). Keys 1–4 and R do the same. */
import { useCamera } from '@/game/camera/cameraStore';
import { PRESETS, PRESET_LABEL } from '@/game/camera/presets';

export function CameraPresets() {
  const preset = useCamera((s) => s.preset);
  const setPreset = useCamera((s) => s.setPreset);
  return (
    <div className="lc-cam" role="group" aria-label="Camera view">
      {PRESETS.map((p, i) => (
        <button key={p} type="button" aria-pressed={preset === p} title={`${PRESET_LABEL[p]} view (${i + 1})`} onClick={() => setPreset(p)}>
          {PRESET_LABEL[p]}
        </button>
      ))}
    </div>
  );
}
