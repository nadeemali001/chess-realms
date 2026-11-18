/** Pure camera-preset maths (no three.js scene access), so it can be unit-tested. */
export type CameraPreset = 'white' | 'black' | 'top' | 'free';
export const PRESETS: CameraPreset[] = ['white', 'black', 'top', 'free'];
export const PRESET_LABEL: Record<CameraPreset, string> = { white: 'White', black: 'Black', top: 'Top', free: 'Free' };

/** Spherical pose around the board centre: radius, polar angle from +Y (phi), azimuth from +Z (theta). */
export interface Pose { radius: number; phi: number; theta: number }

export const LIMITS = { minDistance: 7, maxDistance: 24, minPolar: 0.001, maxPolar: 1.25 } as const;
const FOV_DEG = 42;
/** Side views sit 45° above the board; Top is straight down (tiny offset keeps orbit math stable). */
const SIDE_PHI = Math.PI / 4;
const TOP_PHI = 0.001;

/** Distance that keeps the whole dais (≈ 10.4 m) in view for the given viewport aspect (fit-to-viewport). */
export function fitRadius(preset: CameraPreset, aspect: number): number {
  if (preset === 'top') {
    const half = 5.6;
    const t = Math.tan((FOV_DEG / 2) * (Math.PI / 180));
    return Math.min(LIMITS.maxDistance, Math.max(half / t, half / (t * aspect)));
  }
  return Math.min(LIMITS.maxDistance, 12.7 * Math.max(1, 1.3 / aspect));
}

/** Target pose for a preset; `blackBottom` decides which side Top is oriented from. */
export function presetPose(preset: Exclude<CameraPreset, 'free'>, aspect: number, blackBottom: boolean): Pose {
  const radius = fitRadius(preset, aspect);
  if (preset === 'top') return { radius, phi: TOP_PHI, theta: blackBottom ? Math.PI : 0 };
  return { radius, phi: SIDE_PHI, theta: preset === 'black' ? Math.PI : 0 };
}

/** Shortest signed angular difference b − a in (−π, π]. */
export function angleDelta(a: number, b: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d <= -Math.PI) d += Math.PI * 2;
  return d;
}

export const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/** Pose between `from` and `to` at progress t (0..1), turning the short way round. */
export function lerpPose(from: Pose, to: Pose, t: number): Pose {
  const e = easeInOut(Math.max(0, Math.min(1, t)));
  return {
    radius: from.radius + (to.radius - from.radius) * e,
    phi: from.phi + (to.phi - from.phi) * e,
    theta: from.theta + angleDelta(from.theta, to.theta) * e,
  };
}

/** Which side the viewer is on, from the camera azimuth: labels and Top orientation follow it. */
export const viewFromBlack = (theta: number) => Math.cos(theta) < 0;

export const TRANSITION_MS = 800;
