import { create } from 'zustand';
import type { CameraPreset } from './presets';

interface CameraStore {
  preset: CameraPreset;
  /** Bumped on every request so pressing the same preset again re-frames the view. */
  seq: number;
  /** True while the camera looks from Black's side (drives coordinate-label orientation). */
  fromBlack: boolean;
  setPreset: (p: CameraPreset) => void;
  /** User orbited: switch to Free without moving the camera. */
  markFree: () => void;
  setFromBlack: (b: boolean) => void;
}

export const useCamera = create<CameraStore>((set) => ({
  preset: 'white',
  seq: 0,
  fromBlack: false,
  setPreset: (preset) => set((s) => ({ preset, seq: s.seq + 1 })),
  markFree: () => set((s) => (s.preset === 'free' ? s : { preset: 'free' })),
  setFromBlack: (fromBlack) => set((s) => (s.fromBlack === fromBlack ? s : { fromBlack })),
}));
