import type { Vector3 } from 'three';

/** Longest horizontal size a character may have, so long bodies (horse, camel, elephant) stay on their square. */
export const MAX_FOOTPRINT = 0.9;

/**
 * Pure: fit a model of bounding box `box` to `height` metres, feet on y = 0, centred on x/z.
 * If that would make it longer or wider than `maxFootprint`, it is scaled down to fit instead.
 */
export function fitToHeight(box: { min: Vector3; max: Vector3 }, height: number, extra = 1, maxFootprint = MAX_FOOTPRINT) {
  const sizeY = Math.max(1e-6, box.max.y - box.min.y);
  const sizeXZ = Math.max(1e-6, box.max.x - box.min.x, box.max.z - box.min.z);
  const s = Math.min(height / sizeY, maxFootprint / sizeXZ) * extra;
  return {
    scale: s,
    offset: [-((box.min.x + box.max.x) / 2) * s, -box.min.y * s, -((box.min.z + box.max.z) / 2) * s] as [number, number, number],
  };
}
