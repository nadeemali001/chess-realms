/**
 * Player settings (03-GAME-DESIGN §7), persisted per browser (localStorage) and, in the desktop build,
 * in the same storage of the app's own origin. Volumes are stored now and used once audio lands (Phase 4).
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Color } from '@chess-realms/chess-core';
import type { FinisherMode } from '@chess-realms/animation';
import { DEFAULT_MAPPING, SWAPPED_MAPPING, factionFor, type FactionId, type FactionManifest, type FactionMapping } from '@chess-realms/factions';

export type GraphicsPreset = 'low' | 'medium' | 'high';
export type VolumeChannel = 'master' | 'music' | 'sfx' | 'ambience';
export const MOVE_SPEEDS = [0.75, 1, 1.25, 1.5, 2] as const;

export interface Settings {
  /** Which faction plays each chess colour (OQ-12: Dominion = White unless swapped). */
  factionMapping: FactionMapping;
  /** Army the player prefers at the bottom of the screen in hot-seat (Select Faction). */
  homeFaction: FactionId;
  /** Battle length: Full / Short / Off (09 §6). */
  battleLength: FinisherMode;
  /** Movement speed multiplier, 0.75×–2×. */
  moveSpeed: number;
  /** Turn the camera to the side to move after each move (hot-seat). */
  autoTurn: boolean;
  /** Accessibility: play on the flat 2D board instead of the 3D battlefield. */
  board2d: boolean;
  /** Colour-blind-safe highlight palette plus shape differences (04 §2). */
  colorBlind: boolean;
  /** Piece look (ADR-031): carved marble statues with metal trim, or the models' painted colours. */
  pieceStyle: 'marble' | 'painted';
  graphics: GraphicsPreset;
  volumes: Record<VolumeChannel, number>;
}

export const DEFAULT_SETTINGS: Settings = {
  factionMapping: DEFAULT_MAPPING,
  homeFaction: 'dominion',
  battleLength: 'full',
  moveSpeed: 1,
  autoTurn: false,
  board2d: false,
  colorBlind: false,
  pieceStyle: 'marble',
  graphics: 'high',
  volumes: { master: 0.8, music: 0.6, sfx: 0.8, ambience: 0.5 },
};

export interface SettingsStore extends Settings {
  set: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  setVolume: (ch: VolumeChannel, v: number) => void;
  setFactionsSwapped: (swapped: boolean) => void;
  setColorBlind: (on: boolean) => void;
  reset: () => void;
}

/** Storage that tolerates private windows / blocked site data (reads come back empty). */
const safeStorage = createJSONStorage(() => {
  try {
    const ls = window.localStorage;
    const k = '__cr_probe';
    ls.setItem(k, '1');
    ls.removeItem(k);
    return ls;
  } catch {
    const mem = new Map<string, string>();
    return { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, v), removeItem: (k) => void mem.delete(k) };
  }
});

export const useSettings = create<SettingsStore>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      set: (key, value) => set({ [key]: value } as Partial<Settings>),
      setVolume: (ch, v) => set((s) => ({ volumes: { ...s.volumes, [ch]: Math.max(0, Math.min(1, v)) } })),
      setFactionsSwapped: (swapped) => set({ factionMapping: swapped ? SWAPPED_MAPPING : DEFAULT_MAPPING }),
      setColorBlind: (colorBlind) => set({ colorBlind }),
      reset: () => set({ ...DEFAULT_SETTINGS }),
    }),
    {
      name: 'chess-realms:settings',
      version: 2,
      storage: safeStorage,
      // Unknown or older shapes fall back to defaults field by field.
      migrate: (persisted) => ({ ...DEFAULT_SETTINGS, ...(persisted as Partial<Settings>) }),
      partialize: ({ set: _s, setVolume: _v, setFactionsSwapped: _f, setColorBlind: _c, reset: _r, ...rest }) => rest,
    },
  ),
);

export const factionsSwapped = (m: FactionMapping) => m.w !== DEFAULT_MAPPING.w;

/** Faction manifest for a chess colour under the current mapping. */
export const useFaction = (color: Color): FactionManifest => useSettings((s) => factionFor(color, s.factionMapping));
export const factionOf = (color: Color): FactionManifest => factionFor(color, useSettings.getState().factionMapping);
/** Chess colour the given faction plays under the current mapping. */
export const colorOfFaction = (id: FactionId, m: FactionMapping = useSettings.getState().factionMapping): Color => (m.w === id ? 'w' : 'b');
