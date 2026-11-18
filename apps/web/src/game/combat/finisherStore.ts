import { create } from 'zustand';
import { timelineTime, type FinisherPlan } from '@chess-realms/animation';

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
  start: (f: Omit<ActiveFinisher, 'startedAt'>) => void;
  /** Ends (or skips) the running finisher. Game state is already final (ADR-004). */
  finish: () => void;
  markImpact: () => void;
}

export const useFinisher = create<FinisherState>((set, get) => ({
  active: null,
  impactSeq: 0,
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
