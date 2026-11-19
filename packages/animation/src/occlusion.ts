/**
 * Camera occlusion (02 §3, Phase 2): which standing characters block the camera's view of the action.
 * Characters are approximated as upright cylinders on the board; the view is a straight segment from the
 * camera to each focus point. Pure, so the renderer only decides how to fade the result.
 */
import type { Vec3 } from './board';

export interface Cylinder { x: number; z: number; radius: number; height: number }

/** Default footprint radius of a character (1 square = 1 m). */
export const OCCLUDER_RADIUS = 0.32;

/** True when the segment camera → focus passes through the cylinder. */
export function blocksView(cam: Vec3, focus: Vec3, c: Cylinder): boolean {
  const dx = focus[0] - cam[0], dz = focus[2] - cam[2];
  const fx = cam[0] - c.x, fz = cam[2] - c.z;
  const a = dx * dx + dz * dz;
  const cc = fx * fx + fz * fz - c.radius * c.radius;
  let t0: number, t1: number;
  if (a < 1e-9) {
    if (cc > 0) return false; // vertical view outside the footprint
    t0 = 0; t1 = 1;
  } else {
    const b = 2 * (fx * dx + fz * dz);
    const disc = b * b - 4 * a * cc;
    if (disc < 0) return false;
    const s = Math.sqrt(disc);
    t0 = Math.max(0, (-b - s) / (2 * a));
    t1 = Math.min(1, (-b + s) / (2 * a));
    if (t0 >= t1) return false;
  }
  // Heights where the segment is inside the footprint; blocked if that span overlaps the body.
  const y0 = cam[1] + (focus[1] - cam[1]) * t0;
  const y1 = cam[1] + (focus[1] - cam[1]) * t1;
  return Math.min(y0, y1) < c.height && Math.max(y0, y1) > 0;
}

/** True when the cylinder blocks the view of any focus point. */
export const occludes = (cam: Vec3, focuses: readonly Vec3[], c: Cylinder) => focuses.some((f) => blocksView(cam, f, c));
