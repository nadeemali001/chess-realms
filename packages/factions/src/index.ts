/**
 * Faction manifests (data only): palettes, stone values, territory, piece → model entries, battle table.
 * Chess colour ↔ faction mapping is a setting (OQ-12); the default is Dominion = White.
 */
import type { Color, PieceType } from '@chess-realms/chess-core';
import { covenant } from './covenant';
import { dominion } from './dominion';
import type { FactionId, FactionManifest, PieceEntry } from './types';

export * from './types';
export { covenant, dominion };

export const FACTIONS: Record<FactionId, FactionManifest> = { dominion, covenant };
export const FACTION_IDS = Object.keys(FACTIONS) as FactionId[];

/** Which faction plays each chess colour. */
export type FactionMapping = Record<Color, FactionId>;
export const DEFAULT_MAPPING: FactionMapping = { w: 'dominion', b: 'covenant' };
export const SWAPPED_MAPPING: FactionMapping = { w: 'covenant', b: 'dominion' };

export const factionFor = (color: Color, mapping: FactionMapping = DEFAULT_MAPPING): FactionManifest => FACTIONS[mapping[color]];
export const pieceEntry = (color: Color, type: PieceType, mapping: FactionMapping = DEFAULT_MAPPING): PieceEntry =>
  factionFor(color, mapping).pieces[type];

/** Pawn variant (0..variants-1) by file, mirrored so both armies look varied but symmetric (08 §2). */
export function pawnVariant(file: number, variants = 3): number {
  const mirrored = file < 4 ? file : 7 - file;
  return mirrored % variants;
}

/** CIE L* (0–100) of an sRGB hex colour; used to keep light/dark tiles readable (04 §2: ≥ 25 L*). */
export function lightness(hex: string): number {
  const n = parseInt(hex.replace('#', ''), 16);
  const lin = (c: number) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const y = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
  return y > 216 / 24389 ? 116 * Math.cbrt(y) - 16 : (24389 / 27) * y;
}
