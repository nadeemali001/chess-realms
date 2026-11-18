import { create } from 'zustand';
import { timelineTime, type FinisherMode, type FinisherPlan } from '@living-chess/animation';

export interface ActiveFinisher {
  plan: FinisherPlan;
  attackerId: string;
  victimId: string;
  startedAt: number;
  onEnd: () => void;
}

interface FinisherState {
  active: ActiveFinisher | null;
  /** Increments on each impact; the overlay keys its flash on it. */
  impactSeq: number;
  mode: FinisherMode;
  setMode: (m: FinisherMode) => void;
  start: (f: Omit<ActiveFinisher, 'startedAt'>) => void;
  /** Ends (or skips) the running finisher. Game state is already final (ADR-004). */
  finish: () => void;
  markImpact: () => void;
}

export const useFinisher = create<FinisherState>((set, get) => ({
  active: null,
  impactSeq: 0,
  mode: 'full',
  setMode: (mode) => set({ mode }),
  start: (f) => set({ active: { ...f, startedAt: performance.now() } }),
  finish: () => {
    const a = get().active;
    if (!a) return;
    set({ active: null });
    a.onEnd();
  },
  markImpact: () => set((s) => ({ impactSeq: s.impactSeq + 1 })),
}));

export const finisherTime = (a: ActiveFinisher, now = performance.now()) => timelineTime(a.plan, now - a.startedAt);
