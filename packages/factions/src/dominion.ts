import type { FactionManifest } from './types';

/** Sunforged Dominion — pale limestone, gilded bronze, gold-white runes (03 §2). */
export const dominion: FactionManifest = {
  id: 'dominion',
  name: 'Sunforged Dominion',
  shortName: 'Dominion',
  defaultColor: 'w',
  emblem: 'sun',
  palette: {
    stone: '#d8cfbd',
    stoneDeep: '#9a8f7c',
    trim: '#b08a4a',
    rune: '#ffd27a',
    runeCore: '#fff4d6',
    ui: '#e2b04a',
  },
  stone: { roughness: 0.82, metalness: 0, trimMetalness: 0.7 },
  modelTint: { color: '#e9dfca', strength: 0.85 },
  territory: { lightTile: '#d6ccb8', darkTile: '#8c806b', glyph: 'sun', fog: '#e8c9a0' },
  pieces: {
    k: { name: 'Sun King', height: 1.55, model: { kind: 'glb', url: '/assets/models/king.glb' }, variants: 1 },
    q: { name: 'Dawn Queen', height: 1.45, model: { kind: 'glb', url: '/assets/models/queen.glb' }, variants: 1 },
    n: { name: 'Gilded Lancer', height: 1.5, model: { kind: 'glb', url: '/assets/models/knight.glb' }, variants: 1 },
    b: { name: 'Solar Seer', height: 1.4, model: { kind: 'glb', url: '/assets/models/bishop.glb' }, variants: 1 },
    r: { name: 'Bastion Warden', height: 1.3, model: { kind: 'glb', url: '/assets/models/rook.glb' }, variants: 1 },
    p: { name: 'Sunguard', height: 1.05, model: { kind: 'glb', url: '/assets/models/pawn.glb' }, variants: 3 },
  },
  battles: [
    { attacker: 'n', defender: '*', duel: 'hoof-strike' },
  ],
};
