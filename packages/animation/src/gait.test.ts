import { describe, expect, it } from 'vitest';
import { gaitPose, GAITS } from './index';

describe('gaitPose', () => {
  it('is at rest at the start and end of a walk (no pop when the move begins or lands)', () => {
    for (const t of ['p', 'n', 'r', 'b', 'q', 'k'] as const) {
      expect(gaitPose(t, 0, 2)).toEqual({ lift: 0, pitch: 0, roll: 0, twist: 0, scaleY: 1 });
      expect(gaitPose(t, 2, 2)).toEqual({ lift: 0, pitch: 0, roll: 0, twist: 0, scaleY: 1 });
      expect(Math.abs(gaitPose(t, 1.99, 2).roll)).toBeLessThan(0.01);
    }
  });

  it('sways to alternate sides on successive steps and leans forward mid-walk', () => {
    const { stride } = GAITS.p;
    const a = gaitPose('p', stride * 2.5, 4), b = gaitPose('p', stride * 3.5, 4);
    expect(Math.sign(a.roll)).toBe(-Math.sign(b.roll));
    expect(a.pitch).toBeGreaterThan(0);
    expect(a.lift).toBeGreaterThan(0);
  });

  it('squashes on the footfall, not mid-step', () => {
    const { stride } = GAITS.r;
    expect(gaitPose('r', stride * 3, 4).scaleY).toBeLessThan(gaitPose('r', stride * 3.5, 4).scaleY);
  });
});
