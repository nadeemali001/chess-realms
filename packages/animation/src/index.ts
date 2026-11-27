/**
 * @chess-realms/animation — pure, renderer-agnostic finisher timelines (ADR-004).
 *
 * Every function here is a deterministic function of timeline time `tl` (ms), so
 * slow-motion, playback speed and skipping all fall out of one mapping:
 * real elapsed ms → timelineTime() → sample poses / camera / particles.
 * The renderer (R3F in apps/web) only applies the numbers.
 */
import type { Color, PieceType, Square } from '@chess-realms/chess-core';

import { squareToWorld, type Vec3 } from './board';

export * from './board';
export * from './motion';
export * from './occlusion';
export * from './gait';
export type FinisherMode = 'full' | 'short' | 'off';

// ---------- specs ----------
export interface FinisherSpec {
  id: string;
  attackerLabel: string;
  title: string;
  style: 'hoof' | 'strike';
  victimDeath: 'launch' | 'shatter';
  /** Phase boundaries in timeline ms. */
  approachEnd: number;
  windupEnd: number;
  impact: number;
  deathEnd: number;
  trotStart: number;
  trotEnd: number;
  total: number;
}

export const HOOF_STRIKE: FinisherSpec = {
  id: 'knight_hoof_strike', attackerLabel: 'Knight', title: 'Hoof Strike', style: 'hoof', victimDeath: 'launch',
  approachEnd: 1000, windupEnd: 1420, impact: 1580, deathEnd: 2500, trotStart: 2250, trotEnd: 2700, total: 3200,
};

const strike = (id: string, attackerLabel: string, title: string): FinisherSpec => ({
  id, attackerLabel, title, style: 'strike', victimDeath: 'shatter',
  approachEnd: 550, windupEnd: 720, impact: 820, deathEnd: 1400, trotStart: 1250, trotEnd: 1550, total: 2000,
});

/** Placeholder finishers for non-knight attackers until Phase 2 gives each its own. */
const GENERIC: Record<Exclude<PieceType, 'n'>, FinisherSpec> = {
  p: strike('pawn_spear_thrust', 'Pawn', 'Spear Thrust'),
  b: strike('bishop_staff_strike', 'Bishop', 'Staff Strike'),
  r: strike('rook_stone_fist', 'Rook', 'Stone Fist'),
  q: strike('queen_blade_dash', 'Queen', 'Blade Dash'),
  k: strike('king_royal_blow', 'King', 'Royal Blow'),
};

export function pickFinisher(attacker: PieceType): FinisherSpec {
  return attacker === 'n' ? HOOF_STRIKE : GENERIC[attacker];
}

// ---------- plan ----------
export interface FinisherPlan {
  spec: FinisherSpec;
  attackerColor: Color;
  victimType: PieceType;
  victimColor: Color;
  /** Approach polyline: start → (corner) → stop point next to the victim. */
  path: Vec3[];
  stop: Vec3;
  victim: Vec3;
  /** Attacker's final square (differs from victim for en passant). */
  end: Vec3;
  /** Unit horizontal direction from stop point toward victim. */
  dir: Vec3;
  speed: number;
  slowmo: boolean;
}

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
const len = (a: Vec3) => Math.hypot(a[0], a[1], a[2]);
const norm = (a: Vec3): Vec3 => { const l = len(a) || 1; return scale(a, 1 / l); };
export const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeIn = (t: number) => t * t * t;
export const yawOf = (d: Vec3) => Math.atan2(d[0], d[2]);

const STOP_GAP = 0.62;

export function planFinisher(args: {
  attacker: PieceType; attackerColor: Color; victimType: PieceType; victimColor: Color;
  from: Square; to: Square; victimSquare: Square; mode: Exclude<FinisherMode, 'off'>;
}): FinisherPlan {
  const spec = pickFinisher(args.attacker);
  const a = squareToWorld(args.from);
  const v = squareToWorld(args.victimSquare);
  let path: Vec3[];
  let dir: Vec3;
  if (spec.style === 'hoof') {
    // Knight: gallop the long leg first, turn at the corner, rear up facing the victim.
    const d = sub(v, a);
    const corner: Vec3 = Math.abs(d[0]) === 2 ? [a[0] + d[0], 0, a[2]] : [a[0], 0, a[2] + d[2]];
    dir = norm(sub(v, corner));
    path = [a, corner, sub(v, scale(dir, STOP_GAP))];
  } else {
    dir = norm(sub(v, a));
    path = [a, sub(v, scale(dir, STOP_GAP))];
  }
  return {
    spec, attackerColor: args.attackerColor, victimType: args.victimType, victimColor: args.victimColor,
    path, stop: path[path.length - 1]!, victim: v, end: squareToWorld(args.to), dir,
    speed: args.mode === 'short' ? 2.2 : 1, slowmo: args.mode === 'full',
  };
}

// ---------- time ----------
const SLOW_LEAD = 40;   // slow-mo starts this many tl-ms before impact
const SLOW_LEN = 320;   // tl-ms covered in slow-mo
const SLOW_RATE = 0.3;

/** Map real elapsed ms to timeline ms (applies speed and the impact slow-mo window). */
export function timelineTime(plan: FinisherPlan, elapsedMs: number): number {
  const r = elapsedMs * plan.speed;
  if (!plan.slowmo) return r;
  const a = plan.spec.impact - SLOW_LEAD;
  const realSlow = SLOW_LEN / SLOW_RATE;
  if (r < a) return r;
  if (r < a + realSlow) return a + (r - a) * SLOW_RATE;
  return a + SLOW_LEN + (r - a - realSlow);
}

export const isSlowmo = (plan: FinisherPlan, tl: number) =>
  plan.slowmo && tl >= plan.spec.impact - SLOW_LEAD && tl < plan.spec.impact - SLOW_LEAD + SLOW_LEN;

// ---------- poses ----------
export interface Pose { pos: Vec3; yaw: number; pitch: number; scale: number; visible: boolean }

function samplePolyline(path: Vec3[], u: number): { pos: Vec3; yaw: number } {
  const segs = path.slice(1).map((p, i) => ({ a: path[i]!, b: p, l: len(sub(p, path[i]!)) }));
  const total = segs.reduce((s, x) => s + x.l, 0);
  let d = clamp01(u) * total;
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i]!;
    if (d <= s.l || i === segs.length - 1) {
      const t = s.l ? d / s.l : 1;
      let yaw = yawOf(sub(s.b, s.a));
      // Smooth the turn at a corner over the last 0.25 world units of a segment.
      const next = segs[i + 1];
      if (next && s.l - d < 0.25) yaw = lerpAngle(yaw, yawOf(sub(next.b, next.a)), 1 - (s.l - d) / 0.25);
      return { pos: lerp3(s.a, s.b, clamp01(t)), yaw };
    }
    d -= s.l;
  }
  return { pos: path[path.length - 1]!, yaw: 0 };
}

function lerpAngle(a: number, b: number, t: number) {
  let d = b - a;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return a + d * t;
}

export function attackerPose(plan: FinisherPlan, tl: number): Pose {
  const s = plan.spec, dir = plan.dir, face = yawOf(dir);
  const hoof = s.style === 'hoof';
  const rearPitch = hoof ? -0.8 : -0.35;
  const strikePitch = hoof ? 0.3 : 0.4;
  const back = hoof ? 0.12 : 0.15;
  const lunge = hoof ? 0.2 : 0.3;
  const at = (offset: number) => add(plan.stop, scale(dir, offset));

  if (tl < s.approachEnd) {
    const u = tl / s.approachEnd;
    const { pos, yaw } = samplePolyline(plan.path, hoof ? u : easeInOut(u));
    if (hoof) {
      // Gallop: four bounding strides with a rocking body.
      return { pos: [pos[0], Math.abs(Math.sin(u * Math.PI * 4)) * 0.32, pos[2]], yaw, pitch: Math.sin(u * Math.PI * 8) * 0.12, scale: 1, visible: true };
    }
    return { pos, yaw, pitch: Math.sin(Math.PI * u) * 0.1, scale: 1, visible: true };
  }
  if (tl < s.windupEnd) {
    const p = easeOut((tl - s.approachEnd) / (s.windupEnd - s.approachEnd));
    const pos = at(-back * p);
    return { pos: [pos[0], (hoof ? 0.14 : 0) * p, pos[2]], yaw: face, pitch: rearPitch * p, scale: 1, visible: true };
  }
  if (tl < s.impact) {
    const p = easeIn((tl - s.windupEnd) / (s.impact - s.windupEnd));
    const pos = at(-back + (back + lunge) * p);
    return { pos: [pos[0], (hoof ? 0.14 : 0) * (1 - p), pos[2]], yaw: face, pitch: rearPitch + (strikePitch - rearPitch) * p, scale: 1, visible: true };
  }
  if (tl < s.trotStart) {
    const p = easeInOut((tl - s.impact) / (s.trotStart - s.impact));
    return { pos: at(lunge * (1 - p)), yaw: face, pitch: strikePitch * (1 - p), scale: 1, visible: true };
  }
  if (tl < s.trotEnd) {
    const p = easeInOut((tl - s.trotStart) / (s.trotEnd - s.trotStart));
    const pos = lerp3(plan.stop, plan.end, p);
    const d = sub(plan.end, plan.stop);
    return { pos: [pos[0], Math.sin(Math.PI * p) * 0.25, pos[2]], yaw: len(d) > 1e-6 ? yawOf(d) : face, pitch: 0, scale: 1, visible: true };
  }
  const d = sub(plan.end, plan.stop);
  return { pos: plan.end, yaw: len(d) > 1e-6 ? yawOf(d) : face, pitch: 0, scale: 1, visible: true };
}

export function victimPose(plan: FinisherPlan, tl: number): Pose {
  const s = plan.spec, v = plan.victim, faceAttacker = yawOf(scale(plan.dir, -1));
  if (tl < s.impact) {
    // Tremble once the attacker is closing in.
    const tremble = tl > 200 ? Math.sin(tl * 0.09) * 0.025 : 0;
    return { pos: [v[0] + tremble, 0, v[2]], yaw: faceAttacker, pitch: 0, scale: 1, visible: true };
  }
  const dt = (tl - s.impact) / 1000;
  if (s.victimDeath === 'launch') {
    // Kicked off the board: ballistic arc with a tumble, shrinking away (no gore, ADR-003).
    const h = scale(plan.dir, 3.4 * dt);
    const y = 4.4 * dt - 4.9 * dt * dt;
    const k = dt < 0.45 ? 1 : Math.max(0, 1 - (dt - 0.45) / 0.4);
    return { pos: [v[0] + h[0], Math.max(-0.5, y), v[2] + h[2]], yaw: faceAttacker, pitch: -dt * 9, scale: k, visible: tl < s.deathEnd && k > 0 };
  }
  // Struck: staggers back from the blow, then crumbles (ADR-029; shards come from the FX).
  const st = Math.min(1, dt / 0.14);
  const push = scale(plan.dir, 0.12 * easeOut(st));
  const k = Math.max(0, 1 - Math.max(0, dt - 0.14) / 0.16);
  return { pos: [v[0] + push[0], 0, v[2] + push[2]], yaw: faceAttacker, pitch: -0.35 * easeOut(st), scale: k, visible: k > 0 };
}

// ---------- camera ----------
export interface CameraShot { pos: Vec3; target: Vec3; weight: number; shake: number }

export function cameraShot(plan: FinisherPlan, tl: number, attackerPos: Vec3): CameraShot {
  const s = plan.spec;
  const blend = 450;
  const weight = tl < blend ? easeInOut(clamp01(tl / blend))
    : tl > s.total - blend ? easeInOut(clamp01((s.total - tl) / blend)) : 1;
  const mid = lerp3(plan.stop, plan.victim, 0.5);
  // Low side angle, on the viewer's side of the attack line.
  let side: Vec3 = [plan.dir[2], 0, -plan.dir[0]];
  if (side[2] < 0 || (side[2] === 0 && side[0] < 0)) side = scale(side, -1);
  // High enough to clear pieces standing between the camera and the fight.
  const pos = add(add(mid, scale(side, 3.3)), [0, 2.3, 0]);
  const focus = lerp3(attackerPos, plan.victim, 0.55);
  const target: Vec3 = [focus[0], 0.5, focus[2]];
  const since = tl - s.impact;
  const shake = since >= 0 && since < 450 ? 0.09 * (1 - since / 450) * (s.style === 'hoof' ? 1.3 : 1) : 0;
  return { pos: add(pos, scale(plan.dir, -0.6)), target, weight, shake };
}

// ---------- particles ----------
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface Shard { pos: Vec3; rot: Vec3; size: number }

/** Deterministic stone shard `i` at timeline time `tl`, or null if not spawned / gone. */
export function shardAt(plan: FinisherPlan, i: number, tl: number): Shard | null {
  const t = (tl - plan.spec.impact) / 1000;
  if (t < 0 || t > 1.6) return null;
  const r = rng(i * 7919 + 17);
  const ang = r() * Math.PI * 2;
  const sp = 1.2 + r() * 2.6;
  const vx = Math.cos(ang) * sp + plan.dir[0] * 1.6;
  const vz = Math.sin(ang) * sp + plan.dir[2] * 1.6;
  const vy = 1.8 + r() * 3.2;
  const size = 0.05 + r() * 0.07;
  const g = 9.8, y0 = 0.45, floor = size / 2;
  // Time when it hits the board; after that it rests.
  const tLand = (vy + Math.sqrt(vy * vy + 2 * g * (y0 - floor))) / g;
  const tt = Math.min(t, tLand);
  const fade = t < 1.0 ? 1 : Math.max(0, 1 - (t - 1.0) / 0.6);
  const spin = r() * 14 + 4;
  return {
    pos: [plan.victim[0] + vx * tt, Math.max(floor, y0 + vy * tt - 0.5 * g * tt * tt), plan.victim[2] + vz * tt],
    rot: [tt * spin, tt * spin * 0.7, tt * spin * 0.4],
    size: size * fade,
  };
}

/** Dust ring progress at impact: 0..1 while visible, null otherwise. */
export function dustAt(plan: FinisherPlan, tl: number): number | null {
  const t = (tl - plan.spec.impact) / 700;
  return t >= 0 && t <= 1 ? t : null;
}
