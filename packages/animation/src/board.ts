import type { Square } from '@chess-realms/chess-core';

export type Vec3 = [number, number, number];

const FILES = 'abcdefgh';
/** Centre of a square in world space (1 square = 1 m, a1 at −x/+z, White on the +z side). */
export function squareToWorld(s: Square): Vec3 {
  return [FILES.indexOf(s[0]!) - 3.5, 0, 4.5 - Number(s[1])];
}

/** Yaw (rotation about +Y) that turns a +Z-facing character toward direction (dx, dz). */
export const yawToward = (dx: number, dz: number) => Math.atan2(dx, dz);
/** Rest yaw: characters face the enemy side. White stands on +z and faces −z. */
export const restYaw = (color: 'w' | 'b') => (color === 'w' ? Math.PI : 0);
