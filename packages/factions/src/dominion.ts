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
  modelColors: { clothHue: 0.985, clothSaturation: 1.25, metalSaturation: 1.1, brightness: 1.05, marble: '#efe9de' },
  territory: { lightTile: '#d6ccb8', darkTile: '#8c806b', glyph: 'sun', fog: '#e8c9a0' },
  pieces: {
    k: { name: 'Sun King', height: 1.8, model: { kind: 'glb', url: '/assets/models/king.glb' }, variants: 1 },
    q: { name: 'Dawn Queen', height: 1.62, model: { kind: 'glb', url: '/assets/models/queen.glb' }, variants: 1 },
    n: { name: 'Gilded Lancer', height: 1.42, model: { kind: 'glb', url: '/assets/models/knight.glb' }, variants: 1 },
    b: { name: 'Solar Seer', height: 1.32, model: { kind: 'glb', url: '/assets/models/bishop.glb' }, variants: 1 },
    r: { name: 'Bastion Warden', height: 1.1, model: { kind: 'glb', url: '/assets/models/rook.glb' }, variants: 1 },
    p: { name: 'Sunguard', height: 0.95, model: { kind: 'glb', url: '/assets/models/pawn.glb' }, variants: 3 },
  },
  battles: [
    { attacker: 'n', defender: '*', duel: 'hoof-strike' },
  ],
};
