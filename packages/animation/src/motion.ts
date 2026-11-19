/**
 * Movement plans (09-ANIMATION-SPEC §1, §2, §5): pure and deterministic, sampled by time.
 * A plan covers awaken → travel along the real chess path → turn to face the enemy → return to stone.
 * Game state is already final when a plan starts (ADR-004); skipping = sampling at `plan.total`.
 */
import type { Color, PieceType, Square } from '@chess-realms/chess-core';
import { restYaw, squareToWorld, yawToward, type Vec3 } from './board';

export type Gait = 'walk' | 'run' | 'gallop';
export type MotionState = 'awakening' | Gait | 'jump' | 'arrive' | 'returnToStone' | 'dormant';

/** Nominal cruise speeds in m/s at 1× (§5). */
export const SPEED: Record<PieceType, number> = { p: 1.4, k: 1.0, r: 0.9, b: 1.6, q: 2.6, n: 3.2 };

export const TIMING = {
  /** Remaining awaken before travel (selection usually started it already). */
  awaken: 300,
  /** Turn back to the rest yaw after arrival. */
  arrive: 300,
  /** Settle and seal the cracks (§3 clip 12). */
  returnToStone: 500,
  /** Longest travel at 1×; faster pieces speed up to fit (§5). */
  maxTravel: 2200,
  /** Facing blend at a knight's corner. */
  cornerTurn: 150,
  /** Ease-in distance (m) and ease-out distance (m, "decelerate over the final 0.4 m"). */
  accelDist: 0.2,
  decelDist: 0.4,
} as const;

export interface MoveInput {
  type: PieceType;
  color: Color;
  from: Square;
  to: Square;
  /** Squares occupied before the move (knights jump higher when their L crosses a piece). */
  occupied?: ReadonlySet<Square>;
  /** Move-speed setting, 0.75×–2×. */
  speed?: number;
  /** Castling: the king walks, never runs; the rook is "assisting". */
  castling?: boolean;
}

export interface MovePlan {
  type: PieceType;
  color: Color;
  /** Path corners in world space (2 points, or 3 for a knight's L). */
  path: Vec3[];
  length: number;
  gait: Gait;
  /** Jump apex in metres (knights only; 0 otherwise). */
  apex: number;
  /** Phase boundaries in ms from the start of the plan. */
  t: { travel: number; arrive: number; settle: number; total: number };
  /** Travel profile: accel/cruise/decel distances and peak speed (m/ms). */
  profile: { da: number; dd: number; v: number };
  restYaw: number;
}

const FILES = 'abcdefgh';
const sq = (f: number, r: number) => `${FILES[f]}${r}` as Square;
const fileOf = (s: Square) => FILES.indexOf(s[0]!);
const rankOf = (s: Square) => Number(s[1]);

/** The squares a knight's L passes over (excluding start and destination): long leg first. */
export function knightCrossed(from: Square, to: Square): Square[] {
  const f0 = fileOf(from), r0 = rankOf(from), df = fileOf(to) - f0, dr = rankOf(to) - r0;
  const out: Square[] = [];
  if (Math.abs(df) === 2) {
    out.push(sq(f0 + Math.sign(df), r0), sq(f0 + df, r0));
  } else {
    out.push(sq(f0, r0 + Math.sign(dr)), sq(f0, r0 + dr));
  }
  return out;
}

function chooseGait(i: MoveInput, squares: number): Gait {
  if (i.type === 'n') return 'gallop';
  if (i.type === 'k' || i.castling) return 'walk'; // the King never runs
  if (i.type === 'q') return squares >= 3 ? 'run' : 'walk';
  if (i.type === 'p') return squares >= 2 ? 'run' : 'walk'; // the 2-square opening is a short charge
  return squares >= 4 ? 'run' : 'walk';
}

export function planMove(i: MoveInput): MovePlan {
  const a = squareToWorld(i.from), b = squareToWorld(i.to);
  let path: Vec3[] = [a, b];
  let apex = 0;
  if (i.type === 'n') {
    const [, corner] = knightCrossed(i.from, i.to);
    path = [a, squareToWorld(corner!), b];
    const blocked = knightCrossed(i.from, i.to).some((s) => i.occupied?.has(s));
    apex = blocked ? 1.2 : 0.6;
  }
  let length = 0;
  for (let k = 1; k < path.length; k++) length += Math.hypot(path[k]![0] - path[k - 1]![0], path[k]![2] - path[k - 1]![2]);
  const squares = Math.max(Math.abs(fileOf(i.to) - fileOf(i.from)), Math.abs(rankOf(i.to) - rankOf(i.from)));
  const gait = chooseGait(i, squares);

  // Trapezoid speed profile: ease in over da, cruise, ease out over dd. Time = (2da + dc + 2dd) / v.
  const da = Math.min(TIMING.accelDist, length * 0.3);
  const dd = Math.min(TIMING.decelDist, length * 0.4);
  const dc = length - da - dd;
  const speedMul = i.speed ?? 1;
  const nominal = SPEED[i.type] * (gait === 'run' ? 1.4 : 1) / 1000; // m/ms
  let travel = (2 * da + dc + 2 * dd) / nominal;
  travel = Math.min(travel, TIMING.maxTravel) / speedMul;
  const v = (2 * da + dc + 2 * dd) / travel;

  const awaken = TIMING.awaken / speedMul;
  const arrive = awaken + travel;
  const settle = arrive + TIMING.arrive / speedMul;
  const total = settle + TIMING.returnToStone / speedMul;
  return { type: i.type, color: i.color, path, length, gait, apex, t: { travel: awaken, arrive, settle, total }, profile: { da, dd, v }, restYaw: restYaw(i.color) };
}

/** Distance travelled after `ms` of travel under the trapezoid profile. */
function distanceAt(plan: MovePlan, ms: number): number {
  const { da, dd, v } = plan.profile;
  const L = plan.length;
  const ta = (2 * da) / v, tc = (L - da - dd) / v, td = (2 * dd) / v;
  if (ms <= 0) return 0;
  if (ms < ta) return (v / (2 * ta)) * ms * ms; // accelerate 0 → v
  if (ms < ta + tc) return da + v * (ms - ta);
  const u = Math.min(ms - ta - tc, td);
  return da + (L - da - dd) + v * u - (v / (2 * td)) * u * u; // decelerate v → 0
}

function pointAt(plan: MovePlan, d: number): { pos: Vec3; seg: number; segStart: number } {
  let acc = 0;
  for (let k = 1; k < plan.path.length; k++) {
    const p = plan.path[k - 1]!, q = plan.path[k]!;
    const len = Math.hypot(q[0] - p[0], q[2] - p[2]);
    if (d <= acc + len || k === plan.path.length - 1) {
      const u = len ? Math.min(1, Math.max(0, (d - acc) / len)) : 1;
      return { pos: [p[0] + (q[0] - p[0]) * u, 0, p[2] + (q[2] - p[2]) * u], seg: k - 1, segStart: acc };
    }
    acc += len;
  }
  return { pos: plan.path[plan.path.length - 1]!, seg: plan.path.length - 2, segStart: 0 };
}

const segYaw = (plan: MovePlan, k: number) => {
  const p = plan.path[k]!, q = plan.path[k + 1]!;
  return yawToward(q[0] - p[0], q[2] - p[2]);
};

/** Shortest-way interpolation between two angles. */
export function lerpAngle(a: number, b: number, t: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

export interface MoveSample {
  pos: Vec3;
  yaw: number;
  state: MotionState;
  /** Stone ↔ awake blend for the material (09 §4). */
  awaken: number;
  /** Cumulative distance, for driving gait cycles (bob, clip phase) without foot sliding. */
  distance: number;
  done: boolean;
}

export function sampleMove(plan: MovePlan, ms: number): MoveSample {
  const { t } = plan;
  const start = plan.path[0]!, end = plan.path[plan.path.length - 1]!;
  const firstYaw = segYaw(plan, 0);
  if (ms < t.travel) {
    const u = Math.max(0, ms) / t.travel;
    return { pos: start, yaw: lerpAngle(plan.restYaw, firstYaw, u), state: 'awakening', awaken: 0.55 + 0.45 * u, distance: 0, done: false };
  }
  if (ms < t.arrive) {
    const d = distanceAt(plan, ms - t.travel);
    const { pos, seg, segStart } = pointAt(plan, d);
    let yaw = segYaw(plan, seg);
    // Knights turn at the corner over ~0.15 s worth of distance.
    if (seg > 0) {
      const blend = Math.min(1, (d - segStart) / Math.max(0.05, plan.profile.v * TIMING.cornerTurn));
      yaw = lerpAngle(segYaw(plan, seg - 1), yaw, blend);
    }
    const s = d / plan.length;
    const y = plan.apex ? plan.apex * Math.sin(Math.PI * s) : 0;
    const airborne = plan.apex > 0 && s > 0.08 && s < 0.92;
    return { pos: [pos[0], y, pos[2]], yaw, state: airborne ? 'jump' : plan.gait, awaken: 1, distance: d, done: false };
  }
  const lastYaw = segYaw(plan, plan.path.length - 2);
  if (ms < t.settle) {
    const u = (ms - t.arrive) / (t.settle - t.arrive);
    return { pos: end, yaw: lerpAngle(lastYaw, plan.restYaw, u * u * (3 - 2 * u)), state: 'arrive', awaken: 1, distance: plan.length, done: false };
  }
  if (ms < t.total) {
    const u = (ms - t.settle) / (t.total - t.settle);
    return { pos: end, yaw: plan.restYaw, state: 'returnToStone', awaken: 1 - u, distance: plan.length, done: false };
  }
  return { pos: end, yaw: plan.restYaw, state: 'dormant', awaken: 0, distance: plan.length, done: true };
}
