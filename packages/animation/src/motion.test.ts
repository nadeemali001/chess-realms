import { describe, expect, it } from 'vitest';
import type { Square } from '@chess-realms/chess-core';
import { TIMING, knightCrossed, planMove, sampleMove, squareToWorld } from './index';

const near = (a: number[], b: number[], eps = 1e-6) => a.every((v, i) => Math.abs(v - b[i]!) < eps);

describe('planMove', () => {
  it('pawn single step walks; double step jogs', () => {
    expect(planMove({ type: 'p', color: 'w', from: 'e2', to: 'e3' }).gait).toBe('walk');
    expect(planMove({ type: 'p', color: 'w', from: 'e2', to: 'e4' }).gait).toBe('run');
  });

  it('the king never runs, even castling two squares', () => {
    expect(planMove({ type: 'k', color: 'w', from: 'e1', to: 'g1', castling: true }).gait).toBe('walk');
  });

  it('queen glide-runs from 3 squares; rook only from 4', () => {
    expect(planMove({ type: 'q', color: 'w', from: 'd1', to: 'd4' }).gait).toBe('run');
    expect(planMove({ type: 'r', color: 'w', from: 'a1', to: 'a3' }).gait).toBe('walk');
    expect(planMove({ type: 'r', color: 'w', from: 'a1', to: 'a5' }).gait).toBe('run');
  });

  it('knights follow their L, long leg first, and gallop', () => {
    const p = planMove({ type: 'n', color: 'w', from: 'g1', to: 'f3' });
    expect(p.gait).toBe('gallop');
    expect(p.path).toHaveLength(3);
    expect(near(p.path[1]!, squareToWorld('g3'))).toBe(true);
    expect(p.length).toBeCloseTo(3);
    expect(knightCrossed('b1', 'd2')).toEqual(['c1', 'd1']);
  });

  it('knights jump high over pieces and lower when the L is clear', () => {
    const blocked = planMove({ type: 'n', color: 'w', from: 'g1', to: 'f3', occupied: new Set<Square>(['g2']) });
    const clear = planMove({ type: 'n', color: 'w', from: 'g1', to: 'f3', occupied: new Set<Square>() });
    expect(blocked.apex).toBe(1.2);
    expect(clear.apex).toBe(0.6);
  });

  it('caps long moves at 2.2 s at 1×, and scales with move speed', () => {
    const rook = planMove({ type: 'r', color: 'w', from: 'a1', to: 'a8' });
    expect(rook.t.arrive - rook.t.travel).toBeCloseTo(TIMING.maxTravel);
    const fast = planMove({ type: 'r', color: 'w', from: 'a1', to: 'a8', speed: 2 });
    expect(fast.t.total).toBeCloseTo(rook.t.total / 2);
  });
});

describe('sampleMove', () => {
  const plan = planMove({ type: 'b', color: 'w', from: 'c1', to: 'f4' });

  it('starts on the from square and ends on the to square facing the enemy, dormant', () => {
    expect(near(sampleMove(plan, 0).pos, squareToWorld('c1'))).toBe(true);
    const end = sampleMove(plan, plan.t.total + 1);
    expect(near(end.pos, squareToWorld('f4'))).toBe(true);
    expect(end.yaw).toBeCloseTo(Math.PI);
    expect(end.state).toBe('dormant');
    expect(end.awaken).toBe(0);
    expect(end.done).toBe(true);
  });

  it('progresses monotonically along the path and faces the direction of travel', () => {
    let last = -1;
    for (let ms = plan.t.travel; ms < plan.t.arrive; ms += 25) {
      const s = sampleMove(plan, ms);
      expect(s.distance).toBeGreaterThanOrEqual(last - 1e-9);
      last = s.distance;
      expect(s.yaw).toBeCloseTo(Math.atan2(1, -1)); // toward +x, −z (up-right for White)
      expect(s.awaken).toBe(1);
    }
    expect(sampleMove(plan, plan.t.arrive - 0.01).distance).toBeCloseTo(plan.length, 3);
  });

  it('decelerates over the last 0.4 m', () => {
    const v = (ms: number) => sampleMove(plan, ms + 5).distance - sampleMove(plan, ms).distance;
    const mid = (plan.t.travel + plan.t.arrive) / 2;
    expect(v(plan.t.arrive - 30)).toBeLessThan(v(mid) * 0.3);
  });

  it('knights leave the ground and land', () => {
    const k = planMove({ type: 'n', color: 'b', from: 'b8', to: 'c6', occupied: new Set<Square>(['b7']) });
    const mid = sampleMove(k, (k.t.travel + k.t.arrive) / 2);
    expect(mid.state).toBe('jump');
    expect(mid.pos[1]).toBeGreaterThan(0.8);
    expect(sampleMove(k, k.t.arrive + 1).pos[1]).toBe(0);
  });

  it('awakens, stays awake while travelling, then returns to stone', () => {
    expect(sampleMove(plan, 0).state).toBe('awakening');
    expect(sampleMove(plan, plan.t.settle + 10).state).toBe('returnToStone');
    expect(sampleMove(plan, plan.t.settle + 10).awaken).toBeLessThan(1);
  });
});
