/** Which screen and overlay are showing. Kept apart from game state: menus never touch the rules. */
import { create } from 'zustand';

export type Screen = 'menu' | 'play';
export type Overlay = 'setup' | 'pause' | 'settings' | 'faction' | 'credits' | null;

interface UiStore {
  screen: Screen;
  overlay: Overlay;
  /** Overlay to return to when the current one closes (Settings opened from Pause returns to Pause). */
  back: Overlay;
  historyOpen: boolean;
  go: (screen: Screen) => void;
  open: (o: Exclude<Overlay, null>) => void;
  close: () => void;
  toggleHistory: () => void;
}

export const useUi = create<UiStore>((set) => ({
  screen: 'menu',
  overlay: null,
  back: null,
  historyOpen: true,
  go: (screen) => set({ screen, overlay: null, back: null }),
  open: (o) => set((s) => ({ overlay: o, back: s.overlay && s.overlay !== o ? s.overlay : null })),
  close: () => set((s) => ({ overlay: s.back, back: null })),
  toggleHistory: () => set((s) => ({ historyOpen: !s.historyOpen })),
}));
