/**
 * Procedural, tileable stone textures drawn on a canvas (no downloads).
 * PLACEHOLDER for the CC0 PBR sets listed in 10-ASSET-INVENTORY.md; same API so they can be swapped.
 */
import { CanvasTexture, RepeatWrapping, SRGBColorSpace, NoColorSpace, type Texture } from 'three';

export type StoneKind = 'limestone' | 'basalt';

const SIZE = 256;

function hash(x: number, y: number, seed: number) {
  let h = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

/** Periodic value noise: lattice of `period` cells wraps, so the texture tiles seamlessly. */
function noise(u: number, v: number, period: number, seed: number) {
  const x = u * period, y = v * period;
  const xi = Math.floor(x), yi = Math.floor(y);
  const xf = x - xi, yf = y - yi;
  const sx = xf * xf * (3 - 2 * xf), sy = yf * yf * (3 - 2 * yf);
  const w = (n: number) => ((n % period) + period) % period;
  const a = hash(w(xi), w(yi), seed), b = hash(w(xi + 1), w(yi), seed);
  const c = hash(w(xi), w(yi + 1), seed), d = hash(w(xi + 1), w(yi + 1), seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function fbm(u: number, v: number, base: number, octaves: number, seed: number) {
  let sum = 0, amp = 0.5, norm = 0, p = base;
  for (let o = 0; o < octaves; o++) {
    sum += noise(u, v, p, seed + o * 17) * amp;
    norm += amp;
    amp *= 0.5;
    p *= 2;
  }
  return sum / norm;
}

/** Grey-scale height/albedo field in 0..1 for one stone kind. */
function field(kind: StoneKind, u: number, v: number): number {
  if (kind === 'limestone') {
    const mottle = fbm(u, v, 4, 5, 3);
    const warp = fbm(u, v, 3, 3, 9) * 6;
    const vein = Math.abs(Math.sin((u * 2 + v) * Math.PI * 2 + warp)); // integer frequencies keep it tileable
    const veinLine = vein < 0.06 ? (0.06 - vein) / 0.06 : 0;
    const speck = hash(Math.floor(u * SIZE), Math.floor(v * SIZE), 5) > 0.985 ? 0.12 : 0;
    return 0.72 + mottle * 0.26 - veinLine * 0.1 - speck;
  }
  const grain = fbm(u, v, 32, 3, 21);
  const broad = fbm(u, v, 4, 4, 33);
  const pit = fbm(u, v, 16, 2, 41) > 0.74 ? 0.1 : 0;
  const glint = hash(Math.floor(u * SIZE), Math.floor(v * SIZE), 7) > 0.992 ? 0.2 : 0;
  return 0.7 + broad * 0.2 + grain * 0.14 - pit + glint;
}

export interface StoneMaps { map: Texture; bumpMap: Texture; roughnessMap: Texture }

const cache = new Map<StoneKind, StoneMaps>();

export function stoneMaps(kind: StoneKind): StoneMaps {
  const hit = cache.get(kind);
  if (hit) return hit;
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = SIZE; return c; };
  const albedo = mk(), height = mk(), rough = mk();
  const a = albedo.getContext('2d')!.createImageData(SIZE, SIZE);
  const h = height.getContext('2d')!.createImageData(SIZE, SIZE);
  const r = rough.getContext('2d')!.createImageData(SIZE, SIZE);
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const f = Math.max(0, Math.min(1, field(kind, x / SIZE, y / SIZE)));
      const i = (y * SIZE + x) * 4;
      const av = Math.round(f * 255), hv = Math.round(f * 255), rv = Math.round((1 - f * 0.35) * 255);
      a.data.set([av, av, av, 255], i);
      h.data.set([hv, hv, hv, 255], i);
      r.data.set([rv, rv, rv, 255], i);
    }
  }
  albedo.getContext('2d')!.putImageData(a, 0, 0);
  height.getContext('2d')!.putImageData(h, 0, 0);
  rough.getContext('2d')!.putImageData(r, 0, 0);
  const tex = (c: HTMLCanvasElement, srgb: boolean) => {
    const t = new CanvasTexture(c);
    t.wrapS = t.wrapT = RepeatWrapping;
    t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const maps = { map: tex(albedo, true), bumpMap: tex(height, false), roughnessMap: tex(rough, false) };
  cache.set(kind, maps);
  return maps;
}

/**
 * Patch a material so each instance samples a different part of the tiling texture
 * (offset derived from the instance's world position), hiding repetition across tiles.
 */
export function varyUvPerInstance(shader: { vertexShader: string }) {
  shader.vertexShader = shader.vertexShader.replace(
    '#include <uv_vertex>',
    `#include <uv_vertex>
#ifdef USE_INSTANCING
  vec2 crOff = fract(vec2(instanceMatrix[3].x * 0.618 + instanceMatrix[3].z * 0.31, instanceMatrix[3].z * 0.577 + instanceMatrix[3].x * 0.17));
  #ifdef USE_MAP
    vMapUv = vMapUv * 0.6 + crOff;
  #endif
  #ifdef USE_BUMPMAP
    vBumpMapUv = vBumpMapUv * 0.6 + crOff;
  #endif
  #ifdef USE_ROUGHNESSMAP
    vRoughnessMapUv = vRoughnessMapUv * 0.6 + crOff;
  #endif
#endif`,
  );
}
