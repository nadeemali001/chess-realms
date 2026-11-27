/**
 * Rigid-body gaits and weapon swings (owner request, ADR-029). The AI-generated models are static meshes
 * (ADR-022), so a walk is sold with the whole body: an alternating side-to-side roll per step, a forward
 * lean, a small hop and a squash on each footfall, each piece type with its own character.
 * Weapons are separate props held at the hand and driven by the finisher timeline. Pure functions;
 * presentation only (CLAUDE.md rule 6).
 */
import type { PieceType } from '@chess-realms/chess-core';
import type { FinisherSpec } from './index';

export interface GaitProfile {
  /** Metres per step. */
  stride: number;
  /** Hop height per step (m). */
  lift: number;
  /** Side-to-side roll per step (rad). */
  roll: number;
  /** Forward lean while travelling (rad). */
  lean: number;
  /** Fore-aft rocking twice per step (rad), the gallop's see-saw. */
  rock: number;
  /** Body twist with each step (rad). */
  twist: number;
  /** Vertical squash on each footfall (fraction). */
  squash: number;
}

export const GAITS: Record<PieceType, GaitProfile> = {
  p: { stride: 0.3, lift: 0.04, roll: 0.09, lean: 0.08, rock: 0, twist: 0.06, squash: 0.03 }, // brisk march
  k: { stride: 0.36, lift: 0.025, roll: 0.07, lean: 0.04, rock: 0, twist: 0.04, squash: 0.02 }, // stately
  q: { stride: 0.5, lift: 0.035, roll: 0.06, lean: 0.1, rock: 0, twist: 0.05, squash: 0.02 }, // swift glide-run
  r: { stride: 0.4, lift: 0.02, roll: 0.13, lean: 0.03, rock: 0, twist: 0.03, squash: 0.06 }, // heavy stomp
  b: { stride: 0.55, lift: 0.03, roll: 0.11, lean: 0.02, rock: 0.04, twist: 0.02, squash: 0.02 }, // camel's rolling pace
  n: { stride: 0.9, lift: 0.1, roll: 0.02, lean: 0.06, rock: 0.14, twist: 0, squash: 0.04 }, // gallop
};

export interface GaitPose { lift: number; pitch: number; roll: number; twist: number; scaleY: number }

const REST: GaitPose = { lift: 0, pitch: 0, roll: 0, twist: 0, scaleY: 1 };
/** Distance (m) over which the lean and sway ease in at the start and out at the end of a move. */
const RAMP = 0.3;

/** Body pose for a piece `distance` metres into a `length`-metre walk. */
export function gaitPose(type: PieceType, distance: number, length: number): GaitPose {
  if (length <= 0 || distance <= 0 || distance >= length) return REST;
  const g = GAITS[type];
  const ramp = Math.min(1, distance / RAMP, (length - distance) / RAMP);
  const phase = (distance / g.stride) * Math.PI; // one step per π: sin changes sign every step (left/right)
  const s = Math.sin(phase), up = Math.abs(s);
  return {
    lift: up * g.lift * ramp,
    pitch: (g.lean + g.rock * Math.sin(2 * phase)) * ramp,
    roll: s * g.roll * ramp,
    twist: s * g.twist * ramp,
    scaleY: 1 - g.squash * (1 - up) ** 2 * ramp,
  };
}

// ---------- weapons ----------

export type WeaponKind = 'spear' | 'hammer' | 'staff' | 'lance' | 'sword' | 'greatsword';
/** Each rank draws its own weapon. */
export const WEAPON_FOR: Record<PieceType, WeaponKind> = { p: 'spear', r: 'hammer', b: 'staff', n: 'lance', q: 'sword', k: 'greatsword' };
/** Spears and lances thrust; the rest swing overhead. */
export const isThrust = (w: WeaponKind) => w === 'spear' || w === 'lance';

/**
 * Weapon pose in the attacker's local frame. `angle`: rotation about the attacker's side axis
 * (0 = pointing straight ahead, −π/2 = straight up, + = down/forward). `thrust`: forward offset (m).
 * `show`: 0 sheathed → 1 drawn (drives scale and the draw flash).
 */
export interface WeaponPose { show: number; angle: number; thrust: number }

const CARRY = -1.1, RAISED = -2.4, STRUCK = 0.55;
const DRAW_MS = 300, SHEATH_MS = 220;
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeIn = (t: number) => t ** 3;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export function weaponPose(spec: FinisherSpec, tl: number, kind: WeaponKind): WeaponPose {
  const thrust = isThrust(kind);
  const drawStart = spec.approachEnd - DRAW_MS;
  if (tl < drawStart || tl >= spec.trotStart) return { show: 0, angle: CARRY, thrust: 0 };
  const show = Math.min(easeOut(clamp01((tl - drawStart) / DRAW_MS)), clamp01((spec.trotStart - tl) / SHEATH_MS));
  if (tl < spec.approachEnd) return { show, angle: CARRY, thrust: 0 };
  if (tl < spec.windupEnd) {
    const p = easeOut((tl - spec.approachEnd) / (spec.windupEnd - spec.approachEnd));
    return thrust ? { show, angle: CARRY + (-0.1 - CARRY) * p, thrust: -0.25 * p } : { show, angle: CARRY + (RAISED - CARRY) * p, thrust: 0 };
  }
  if (tl < spec.impact) {
    const p = easeIn((tl - spec.windupEnd) / (spec.impact - spec.windupEnd));
    return thrust ? { show, angle: -0.1 + 0.25 * p, thrust: -0.25 + 0.7 * p } : { show, angle: RAISED + (STRUCK - RAISED) * p, thrust: 0 };
  }
  // Follow-through, then back to the carry pose before it's put away.
  const p = easeInOut(clamp01((tl - spec.impact) / Math.max(1, spec.trotStart - SHEATH_MS - spec.impact)));
  return thrust ? { show, angle: 0.15 + (CARRY - 0.15) * p, thrust: 0.45 * (1 - p) } : { show, angle: STRUCK + (CARRY - STRUCK) * p, thrust: 0 };
}
