/**
 * Rigid-body gaits (owner request, ADR-029). The AI-generated models are static meshes
 * (ADR-022), so a walk is sold with the whole body: an alternating side-to-side roll per step, a forward
 * lean, a small hop and a squash on each footfall, each piece type with its own character.
 * Pure functions; presentation only (CLAUDE.md rule 6).
 */
import type { PieceType } from '@chess-realms/chess-core';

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
