import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { fitToHeight } from './fit';

describe('fitToHeight (GLB normalisation)', () => {
  it('scales to the spec height, puts the feet on y = 0 and centres x/z', () => {
    // The dev fixture: 3 m tall, centred on its middle, slightly off-centre in x.
    const box = { min: new Vector3(-0.4, -1.5, -0.35), max: new Vector3(0.6, 1.5, 0.75) };
    const { scale, offset } = fitToHeight(box, 1.05);
    expect(scale).toBeCloseTo(0.35);
    expect(box.min.y * scale + offset[1]).toBeCloseTo(0);
    expect(box.max.y * scale + offset[1]).toBeCloseTo(1.05);
    expect(((box.min.x + box.max.x) / 2) * scale + offset[0]).toBeCloseTo(0);
    expect(((box.min.z + box.max.z) / 2) * scale + offset[2]).toBeCloseTo(0);
  });

  it('applies an extra manifest scale on top', () => {
    const box = { min: new Vector3(0, 0, 0), max: new Vector3(1, 2, 1) };
    expect(fitToHeight(box, 1.5, 1.1).scale).toBeCloseTo(0.825);
  });

  it('shrinks long bodies to fit the square', () => {
    // A camel 0.96 tall and 0.8 long: height alone would make it 1.17 m long.
    const box = { min: new Vector3(-0.19, -0.48, -0.4), max: new Vector3(0.19, 0.48, 0.4) };
    const { scale } = fitToHeight(box, 1.4);
    expect(scale).toBeCloseTo(0.9 / 0.8);
    expect(0.8 * scale).toBeCloseTo(0.9);
  });
});
