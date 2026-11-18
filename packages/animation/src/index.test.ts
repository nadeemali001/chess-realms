import { describe, expect, it } from 'vitest';
import { attackerPose, cameraShot, planFinisher, shardAt, squareToWorld, timelineTime, victimPose, HOOF_STRIKE } from './index';

const knightPlan = (mode: 'full' | 'short' = 'full') =>
  planFinisher({ attacker: 'n', attackerColor: 'w', victimType: 'p', victimColor: 'b', from: 'b1', to: 'c3', victimSquare: 'c3', mode });

describe('planFinisher', () => {
  it('knight gallops the long leg first, then turns toward the victim', () => {
    const p = knightPlan();
    expect(p.spec.id).toBe('knight_hoof_strike');
    expect(p.path[0]).toEqual(squareToWorld('b1'));
    expect(p.path[1]).toEqual([-2.5, 0, 1.5]); // b3 corner
    expect(p.dir[0]).toBeCloseTo(1);
    expect(p.stop[0]).toBeCloseTo(-1.5 - 0.62);
  });

  it('non-knights use the generic strike', () => {
    const p = planFinisher({ attacker: 'p', attackerColor: 'w', victimType: 'p', victimColor: 'b', from: 'e4', to: 'd5', victimSquare: 'd5', mode: 'full' });
    expect(p.spec.style).toBe('strike');
    expect(p.path).toHaveLength(2);
  });

  it('en passant ends on `to`, not on the victim square', () => {
    const p = planFinisher({ attacker: 'p', attackerColor: 'w', victimType: 'p', victimColor: 'b', from: 'e5', to: 'd6', victimSquare: 'd5', mode: 'full' });
    expect(attackerPose(p, p.spec.total).pos).toEqual(squareToWorld('d6'));
  });
});

describe('timeline', () => {
  it('starts on the start square and ends on the destination', () => {
    const p = knightPlan();
    expect(attackerPose(p, 0).pos).toEqual(squareToWorld('b1'));
    expect(attackerPose(p, p.spec.total).pos).toEqual(squareToWorld('c3'));
  });

  it('slow-mo stretches impact and stays monotonic', () => {
    const p = knightPlan();
    let prev = -1;
    for (let r = 0; r < 6000; r += 25) { const t = timelineTime(p, r); expect(t).toBeGreaterThanOrEqual(prev); prev = t; }
    expect(timelineTime(p, 1000)).toBe(1000);
    // Real time to reach the end is longer than the timeline length because of slow-mo.
    expect(timelineTime(p, HOOF_STRIKE.total)).toBeLessThan(HOOF_STRIKE.total);
  });

  it('short mode runs faster without slow-mo', () => {
    const p = knightPlan('short');
    expect(timelineTime(p, 1000)).toBe(2200);
  });

  it('knight rears (head up) before impact and the victim is gone after', () => {
    const p = knightPlan();
    expect(attackerPose(p, HOOF_STRIKE.windupEnd).pitch).toBeLessThan(-0.7);
    expect(victimPose(p, HOOF_STRIKE.impact - 1).visible).toBe(true);
    expect(victimPose(p, HOOF_STRIKE.deathEnd).visible).toBe(false);
  });

  it('camera is fully cinematic mid-finisher and back to board view at the end', () => {
    const p = knightPlan();
    expect(cameraShot(p, 1500, p.stop).weight).toBe(1);
    expect(cameraShot(p, HOOF_STRIKE.total, p.end).weight).toBe(0);
    expect(cameraShot(p, HOOF_STRIKE.impact + 10, p.stop).shake).toBeGreaterThan(0);
  });

  it('shards are deterministic and never sink below the board', () => {
    const p = knightPlan();
    expect(shardAt(p, 3, HOOF_STRIKE.impact - 1)).toBeNull();
    const a = shardAt(p, 3, HOOF_STRIKE.impact + 400)!;
    expect(shardAt(p, 3, HOOF_STRIKE.impact + 400)).toEqual(a);
    for (let t = 0; t < 1600; t += 50) {
      const s = shardAt(p, 5, HOOF_STRIKE.impact + t);
      if (s) expect(s.pos[1]).toBeGreaterThan(0);
    }
  });
});
