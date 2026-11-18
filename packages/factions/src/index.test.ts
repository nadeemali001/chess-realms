import { describe, expect, it } from 'vitest';
import type { PieceType } from '@chess-realms/chess-core';
import { DEFAULT_MAPPING, FACTION_IDS, FACTIONS, SWAPPED_MAPPING, factionFor, lightness, pawnVariant, pieceEntry } from './index';

const TYPES: PieceType[] = ['k', 'q', 'r', 'b', 'n', 'p'];
const HEX = /^#[0-9a-f]{6}$/i;

describe('faction manifests', () => {
  it('has both launch factions', () => {
    expect(FACTION_IDS.sort()).toEqual(['covenant', 'dominion']);
  });

  it.each(FACTION_IDS)('%s has an entry for every piece type', (id) => {
    const f = FACTIONS[id];
    for (const t of TYPES) {
      const e = f.pieces[t];
      expect(e, t).toBeDefined();
      expect(e.name.length).toBeGreaterThan(0);
      expect(e.height).toBeGreaterThan(0.9);
      expect(e.model.kind).toMatch(/placeholder|glb/);
    }
    expect(f.pieces.p.variants).toBe(3);
  });

  it.each(FACTION_IDS)('%s colours are valid hex', (id) => {
    const f = FACTIONS[id];
    for (const c of [...Object.values(f.palette), f.territory.lightTile, f.territory.darkTile, f.territory.fog]) expect(c).toMatch(HEX);
  });

  it('keeps the height hierarchy King > Queen > Knight > Bishop > Rook > Pawn', () => {
    for (const id of FACTION_IDS) {
      const h = (t: PieceType) => FACTIONS[id].pieces[t].height;
      expect(h('k')).toBeGreaterThan(h('q'));
      expect(h('q')).toBeGreaterThan(h('b'));
      expect(h('b')).toBeGreaterThan(h('r'));
      expect(h('r')).toBeGreaterThan(h('p'));
    }
  });

  it('keeps light/dark tiles ≥ 25 L* apart in each territory (04 §2)', () => {
    for (const id of FACTION_IDS) {
      const t = FACTIONS[id].territory;
      expect(lightness(t.lightTile) - lightness(t.darkTile)).toBeGreaterThanOrEqual(25);
    }
  });

  it('reads the factions apart by stone value, not hue alone (08 §1)', () => {
    expect(lightness(FACTIONS.dominion.palette.stone) - lightness(FACTIONS.covenant.palette.stone)).toBeGreaterThan(40);
  });
});

describe('mapping', () => {
  it('defaults to Dominion = White (OQ-12)', () => {
    expect(factionFor('w').id).toBe('dominion');
    expect(factionFor('b').id).toBe('covenant');
    expect(FACTIONS[DEFAULT_MAPPING.w].defaultColor).toBe('w');
  });

  it('can be swapped', () => {
    expect(factionFor('w', SWAPPED_MAPPING).id).toBe('covenant');
    expect(pieceEntry('b', 'k', SWAPPED_MAPPING).name).toBe(FACTIONS.dominion.pieces.k.name);
  });

  it('assigns pawn variants symmetrically by file', () => {
    const v = [0, 1, 2, 3, 4, 5, 6, 7].map((f) => pawnVariant(f));
    expect(v).toEqual([...v].reverse());
    expect(new Set(v).size).toBe(3);
  });

  it('computes L* for black, white and mid grey', () => {
    expect(lightness('#000000')).toBeCloseTo(0, 1);
    expect(lightness('#ffffff')).toBeCloseTo(100, 1);
    expect(lightness('#777777')).toBeCloseTo(50, 0);
  });
});
