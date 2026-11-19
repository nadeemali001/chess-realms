import { describe, expect, it } from 'vitest';
import { blocksView, occludes, type Cylinder } from './index';

const piece = (x: number, z: number, height = 1.2): Cylinder => ({ x, z, radius: 0.32, height });

describe('blocksView', () => {
  const cam: [number, number, number] = [0, 2, 4];
  const focus: [number, number, number] = [0, 0.8, 0];

  it('a piece standing between camera and focus blocks it', () => {
    expect(blocksView(cam, focus, piece(0, 1.5))).toBe(true);
  });

  it('a piece off to the side does not', () => {
    expect(blocksView(cam, focus, piece(1, 2))).toBe(false);
  });

  it('a piece behind the focus does not', () => {
    expect(blocksView(cam, focus, piece(0, -1))).toBe(false);
  });

  it('a short piece the view passes over does not', () => {
    // Near the camera the segment is ~1.7 m high; a pawn-height cylinder there is cleared.
    expect(blocksView(cam, focus, piece(0, 3.5, 1.05))).toBe(false);
    expect(blocksView(cam, focus, piece(0, 3.5, 1.9))).toBe(true);
  });

  it('a straight-down view only hits a piece under the camera', () => {
    expect(blocksView([0, 5, 0], [0, 0.8, 0], piece(0, 0))).toBe(true);
    expect(blocksView([0, 5, 0], [0, 0.8, 0], piece(1, 0))).toBe(false);
  });

  it('occludes checks every focus point', () => {
    const c = piece(1, 2, 1.5);
    expect(occludes(cam, [focus], c)).toBe(false);
    expect(occludes(cam, [focus, [2, 0.8, 0]], c)).toBe(true);
  });
});
