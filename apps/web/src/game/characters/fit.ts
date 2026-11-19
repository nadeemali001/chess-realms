import type { Vector3 } from 'three';

/** Pure: fit a model of bounding box `box` to `height` metres, feet on y = 0, centred on x/z. */
export function fitToHeight(box: { min: Vector3; max: Vector3 }, height: number, extra = 1) {
  const sizeY = Math.max(1e-6, box.max.y - box.min.y);
  const s = (height / sizeY) * extra;
  return {
    scale: s,
    offset: [-((box.min.x + box.max.x) / 2) * s, -box.min.y * s, -((box.min.z + box.max.z) / 2) * s] as [number, number, number],
  };
}
