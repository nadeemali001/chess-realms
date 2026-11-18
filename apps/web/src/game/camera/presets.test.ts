import { describe, expect, it } from 'vitest';
import { LIMITS, angleDelta, fitRadius, lerpPose, presetPose, viewFromBlack } from './presets';

describe('camera presets', () => {
  it('White and Black views face each other at the same height', () => {
    const w = presetPose('white', 16 / 9, false), b = presetPose('black', 16 / 9, false);
    expect(w.phi).toBeCloseTo(b.phi);
    expect(Math.abs(angleDelta(w.theta, b.theta))).toBeCloseTo(Math.PI);
  });

  it('Top looks straight down, oriented to the bottom side', () => {
    expect(presetPose('top', 1.5, false).phi).toBeLessThan(0.01);
    expect(viewFromBlack(presetPose('top', 1.5, true).theta)).toBe(true);
  });

  it('fits narrower viewports by moving back, within the zoom limit', () => {
    expect(fitRadius('white', 0.6)).toBeGreaterThan(fitRadius('white', 1.8));
    expect(fitRadius('white', 0.2)).toBeLessThanOrEqual(LIMITS.maxDistance);
    expect(fitRadius('white', 1.8)).toBeGreaterThanOrEqual(LIMITS.minDistance);
  });

  it('transitions turn the short way round and land exactly', () => {
    const from = { radius: 10, phi: 0.8, theta: 3.0 }, to = { radius: 12, phi: 0.8, theta: -3.0 };
    const mid = lerpPose(from, to, 0.5);
    expect(mid.theta).toBeGreaterThan(3.0); // via π, not back through 0
    const end = lerpPose(from, to, 1);
    expect(end.radius).toBe(12);
    expect(angleDelta(end.theta, to.theta)).toBeCloseTo(0);
  });
});
