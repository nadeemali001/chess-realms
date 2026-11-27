import type { Color, PieceType } from '@chess-realms/chess-core';

export type FactionId = 'dominion' | 'covenant';

/** Where a character's model comes from. Placeholders are built procedurally by the Character Manager (08 §3). */
export type ModelSource =
  | { kind: 'placeholder' }
  | {
      kind: 'glb';
      url: string;
      /** Extra scale after normalising to `height` (rarely needed). */
      scale?: number;
      /** Our clip names (09 §3: dormant, awaken, idle, walk, run, gallop, jump, attack, defend, death, victory, returnToStone) → names in the file, when they differ. */
      clips?: Partial<Record<ClipName, string>>;
    };

export type ClipName =
  | 'dormant' | 'awaken' | 'idle' | 'walk' | 'run' | 'gallop' | 'jump'
  | 'attack' | 'defend' | 'death' | 'victory' | 'returnToStone';

export interface PieceEntry {
  /** In-world name of this faction's piece, e.g. "Sun King". */
  name: string;
  /** Height at rest in metres (1 square = 1 m), 08-CHARACTER-SPEC §2. */
  height: number;
  model: ModelSource;
  /** Number of visual variants (pawns: 3, assigned by file). */
  variants: number;
}

/** One battle-table row: which duel plays for attacker × defender. Stub until Phase 3 (combat). */
export interface BattleEntry {
  attacker: PieceType;
  defender: PieceType | '*';
  duel: string;
}

export interface FactionManifest {
  id: FactionId;
  name: string;
  /** Short form for HUD text: "Dominion to move". */
  shortName: string;
  /** Chess colour this faction plays by default (OQ-12: Dominion = White). */
  defaultColor: Color;
  emblem: 'sun' | 'crescent';
  palette: {
    /** Main stone body colour (sRGB hex). */
    stone: string;
    /** Darker stone for recesses, bases, trim shadows. */
    stoneDeep: string;
    /** Metal inlay / trim. */
    trim: string;
    /** Rune emission (the only saturated colour, 04 §1). */
    rune: string;
    /** Hot core of the rune glow (embers, sparks). */
    runeCore: string;
    /** UI accent for crests, cards and banners. */
    ui: string;
  };
  /** PBR values for the shared stone material. */
  stone: { roughness: number; metalness: number; trimMetalness: number };
  /**
   * Team colours for the shared GLB models (ADR-023, ADR-028): the models' own painted colours are kept and
   * only shifted per team. `clothHue` (0..1) moves the blue cloth to this hue (null keeps it blue) and `clothSaturation` scales its saturation;
   * `metalSaturation` scales the gold trim's saturation (1 = gold, ~0.1 = silver); `brightness` scales value. `marble`: stone colour for the marble statue style (ADR-031).
   */
  modelColors: { clothHue: number | null; clothSaturation: number; metalSaturation: number; brightness: number; marble: string };
  /** Board territory (ranks 1–4 or 5–8, whichever this faction's home side is). */
  territory: { lightTile: string; darkTile: string; glyph: 'sun' | 'moon'; fog: string };
  pieces: Record<PieceType, PieceEntry>;
  battles: BattleEntry[];
}
