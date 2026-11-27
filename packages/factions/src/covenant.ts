import type { FactionManifest } from './types';

/** Umbral Covenant — dark basalt and obsidian, blackened iron, violet runes with ember cores (03 §2). */
export const covenant: FactionManifest = {
  id: 'covenant',
  name: 'Umbral Covenant',
  shortName: 'Covenant',
  defaultColor: 'b',
  emblem: 'crescent',
  palette: {
    stone: '#4a4552',
    stoneDeep: '#26232c',
    trim: '#4a4550',
    rune: '#a77bff',
    runeCore: '#ff8a3d',
    ui: '#a58bff',
  },
  stone: { roughness: 0.6, metalness: 0, trimMetalness: 0.55 },
  modelColors: { clothHue: null, clothSaturation: 1.7, metalSaturation: 0.12, brightness: 0.82, marble: '#3b3742' },
  territory: { lightTile: '#9b94a3', darkTile: '#56505e', glyph: 'moon', fog: '#5b6a8f' },
  pieces: {
    k: { name: 'Eclipse King', height: 1.8, model: { kind: 'glb', url: '/assets/models/king.glb' }, variants: 1 },
    // Shared AI-generated models (ADR-022/023): decimated to budget, static (no rig or clips yet).
    q: { name: 'Night Queen', height: 1.62, model: { kind: 'glb', url: '/assets/models/queen.glb' }, variants: 1 },
    n: { name: 'Gloom Rider', height: 1.42, model: { kind: 'glb', url: '/assets/models/knight.glb' }, variants: 1 },
    b: { name: 'Veil Oracle', height: 1.32, model: { kind: 'glb', url: '/assets/models/bishop.glb' }, variants: 1 },
    r: { name: 'Obsidian Bulwark', height: 1.1, model: { kind: 'glb', url: '/assets/models/rook.glb' }, variants: 1 },
    p: { name: 'Shadeguard', height: 0.95, model: { kind: 'glb', url: '/assets/models/pawn.glb' }, variants: 3 },
  },
  battles: [
    { attacker: 'n', defender: '*', duel: 'hoof-strike' },
  ],
};
