/**
 * PLACEHOLDER characters (08-CHARACTER-SPEC §3): primitive statues with spec heights, footprint ≤ 0.8 m,
 * +Z forward, feet at the origin and named sockets. Each character is merged into one geometry per
 * material slot, so it costs 4 draw calls. Replaced by GLB models in Phase 2 (ADR-008); not final art.
 */
import {
  BoxGeometry, BufferGeometry, CapsuleGeometry, ConeGeometry, CylinderGeometry, Euler, Matrix4, Quaternion,
  SphereGeometry, TorusGeometry, Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { PieceType } from '@chess-realms/chess-core';
import type { FactionManifest } from '@chess-realms/factions';

export type Slot = 'stone' | 'deep' | 'trim' | 'glow';
export const SLOTS: Slot[] = ['stone', 'deep', 'trim', 'glow'];
export type SocketName = 'root' | 'hand_r' | 'hand_l' | 'head' | 'eyes';
type V3 = [number, number, number];

export interface PlaceholderModel {
  geometry: Partial<Record<Slot, BufferGeometry>>;
  sockets: Record<SocketName, V3>;
  height: number;
}

class Kit {
  private parts: Record<Slot, BufferGeometry[]> = { stone: [], deep: [], trim: [], glow: [] };
  sockets: Record<SocketName, V3> = { root: [0, 0, 0], hand_r: [0, 0, 0], hand_l: [0, 0, 0], head: [0, 0, 0], eyes: [0, 0, 0] };
  private m = new Matrix4();
  private q = new Quaternion();

  add(slot: Slot, g: BufferGeometry, pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0], scale: V3 = [1, 1, 1]) {
    this.q.setFromEuler(new Euler(...rot));
    g.applyMatrix4(this.m.compose(new Vector3(...pos), this.q, new Vector3(...scale)));
    this.parts[slot].push(g.index ? g.toNonIndexed() : g);
    return this;
  }

  /** Uniformly scale everything (and sockets) about the origin, so feet stay on the ground. */
  build(scale = 1, height: number): PlaceholderModel {
    const geometry: PlaceholderModel['geometry'] = {};
    for (const s of SLOTS) {
      if (!this.parts[s].length) continue;
      const g = mergeGeometries(this.parts[s], false)!;
      if (scale !== 1) g.scale(scale, scale, scale);
      g.computeBoundingSphere();
      geometry[s] = g;
    }
    const sockets = Object.fromEntries(
      Object.entries(this.sockets).map(([k, v]) => [k, v.map((n) => n * scale) as V3]),
    ) as Record<SocketName, V3>;
    return { geometry, sockets, height };
  }
}

// Primitive shorthands
const cyl = (rt: number, rb: number, h: number, seg = 16) => new CylinderGeometry(rt, rb, h, seg);
const sph = (r: number, w = 16, h = 12) => new SphereGeometry(r, w, h);
const box = (w: number, h: number, d: number) => new BoxGeometry(w, h, d);
const cone = (r: number, h: number, seg = 12) => new ConeGeometry(r, h, seg);
const cap = (r: number, len: number) => new CapsuleGeometry(r, len, 4, 10);
const tor = (R: number, r: number, arc = Math.PI * 2) => new TorusGeometry(R, r, 8, 24, arc);

interface Style { angular: boolean; seg: number; emblem: 'sun' | 'crescent' }
const styleOf = (f: FactionManifest): Style => ({ angular: f.emblem === 'crescent', seg: f.emblem === 'crescent' ? 6 : 16, emblem: f.emblem });

function emblem(k: Kit, st: Style, pos: V3, size: number) {
  if (st.emblem === 'sun') {
    k.add('trim', cyl(size, size, 0.02, 16), pos, [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      k.add('trim', cone(size * 0.25, size * 0.7, 4), [pos[0] + Math.cos(a) * size * 1.3, pos[1] + Math.sin(a) * size * 1.3, pos[2]], [0, 0, a - Math.PI / 2]);
    }
  } else {
    k.add('trim', tor(size, size * 0.28, Math.PI * 1.3), pos, [0, 0, Math.PI * 0.85]);
  }
}

/** Shared humanoid body at a 1.5 m reference (head top ≈ 1.3 m). Options trim it per type. */
function humanoid(k: Kit, st: Style, o: { bulk?: number; legs?: boolean; arms?: 'down' | 'forward'; helm?: 'open' | 'closed' | 'none' } = {}) {
  const b = o.bulk ?? 1;
  if (o.legs !== false) {
    k.add('stone', cap(0.065 * b, 0.48), [0.09 * b, 0.31, 0]);
    k.add('stone', cap(0.065 * b, 0.48), [-0.09 * b, 0.31, 0]);
    k.add('trim', box(0.1 * b, 0.05, 0.16), [0.09 * b, 0.025, 0.03]);
    k.add('trim', box(0.1 * b, 0.05, 0.16), [-0.09 * b, 0.025, 0.03]);
  }
  k.add('trim', cyl(0.17 * b, 0.16 * b, 0.09, st.seg), [0, 0.66, 0]);
  k.add('stone', cyl(0.21 * b, 0.16 * b, 0.38, st.seg), [0, 0.88, 0]);
  emblem(k, st, [0, 0.93, 0.2 * b], 0.045);
  // Pauldrons: rounded (Dominion) or spiked (Covenant).
  for (const x of [0.23 * b, -0.23 * b]) {
    if (st.angular) {
      k.add('trim', box(0.14, 0.07, 0.15), [x, 1.05, 0]);
      k.add('trim', cone(0.035, 0.12, 4), [x, 1.13, 0], [0, 0, x > 0 ? -0.3 : 0.3]);
    } else k.add('trim', sph(0.085, 12, 8), [x, 1.04, 0], [0, 0, 0], [1, 0.7, 1]);
  }
  const fwd = o.arms === 'forward';
  k.add('stone', cap(0.05, 0.3), [0.25 * b, 0.86, fwd ? 0.06 : 0], [fwd ? -0.5 : 0, 0, 0.08]);
  k.add('stone', cap(0.05, 0.3), [-0.25 * b, 0.86, fwd ? 0.06 : 0], [fwd ? -0.5 : 0, 0, -0.08]);
  k.add('stone', cyl(0.055, 0.065, 0.08), [0, 1.1, 0]);
  // Head and helm
  const helm = o.helm ?? (st.angular ? 'closed' : 'open');
  if (helm === 'closed') {
    k.add('stone', box(0.17, 0.2, 0.19), [0, 1.2, 0]);
    k.add('trim', box(0.18, 0.02, 0.02), [0, 1.21, 0.1]);
    k.add('trim', cone(0.02, 0.08, 4), [0, 1.33, 0]);
  } else if (helm === 'open') {
    k.add('stone', sph(0.1), [0, 1.2, 0]);
    k.add('trim', sph(0.108, 16, 8), [0, 1.23, -0.005], [0, 0, 0], [1, 0.75, 1]);
  } else k.add('stone', sph(0.1), [0, 1.2, 0]);
  k.add('glow', box(0.035, 0.012, 0.012), [0.035, 1.21, 0.098]);
  k.add('glow', box(0.035, 0.012, 0.012), [-0.035, 1.21, 0.098]);
  // Facing +Z: the character's right hand is on -X.
  k.sockets.hand_r = [-0.27 * b, 0.68, 0.06];
  k.sockets.hand_l = [0.27 * b, 0.68, 0.06];
  k.sockets.head = [0, 1.3, 0];
  k.sockets.eyes = [0, 1.21, 0.1];
}

function shield(k: Kit, st: Style, kind: 'kite' | 'round' | 'tower', pos: V3, size = 1) {
  const rot: V3 = [Math.PI / 2, 0, 0];
  if (kind === 'tower') k.add('stone', box(0.26 * size, 0.5 * size, 0.04), pos);
  else if (kind === 'round') k.add('stone', cyl(0.16 * size, 0.16 * size, 0.035, 20), pos, rot);
  else k.add('stone', cyl(0.15 * size, 0.15 * size, 0.035, 20), pos, rot, [1, 1, 1.45]);
  k.add('trim', cyl(0.035 * size, 0.035 * size, 0.05, 10), [pos[0], pos[1], pos[2] + 0.02], rot);
  if (st.emblem === 'crescent' && kind === 'tower') k.add('trim', box(0.03, 0.4 * size, 0.05), [pos[0], pos[1], pos[2] + 0.01]);
}

function plinth(k: Kit, r = 0.34) {
  k.add('deep', cyl(r, r + 0.02, 0.05, 28), [0, 0.025, 0]);
}

// ---------- per piece type ----------

function king(k: Kit, st: Style) {
  plinth(k);
  humanoid(k, st, { bulk: 1.12, helm: 'none' });
  // Crown: sun-rayed (Dominion) or jagged iron (Covenant).
  k.add('trim', cyl(0.105, 0.1, 0.06, st.seg), [0, 1.3, 0]);
  for (let i = 0; i < (st.angular ? 7 : 10); i++) {
    const a = (i / (st.angular ? 7 : 10)) * Math.PI * 2;
    const h = st.angular ? 0.1 + (i % 3) * 0.05 : 0.13;
    k.add('trim', cone(st.angular ? 0.03 : 0.02, h, 4), [Math.cos(a) * 0.09, 1.33 + h / 2, Math.sin(a) * 0.09], [0, 0, Math.cos(a) * -0.15]);
  }
  k.add('glow', sph(0.025, 8, 6), [0, 1.33, 0.1]);
  // Cape, beard, sword (raised, commanding) and shield.
  k.add('stone', box(0.46, 0.92, 0.035), [0, 0.6, -0.2], [0.12, 0, 0]);
  k.add('stone', cone(0.07, 0.2, 8), [0, 1.06, 0.08], [Math.PI, 0, 0]);
  k.add('trim', box(0.05, 0.7, 0.015), [-0.32, 0.98, 0.1]);
  k.add('trim', box(0.2, 0.03, 0.04), [-0.32, 0.62, 0.1]);
  k.add('stone', cyl(0.02, 0.02, 0.12), [-0.32, 0.55, 0.1]);
  shield(k, st, st.angular ? 'tower' : 'kite', [0.33, 0.72, 0.08], 1.05);
}

function queen(k: Kit, st: Style) {
  plinth(k);
  humanoid(k, st, { legs: false, helm: 'none' });
  // Flowing armoured skirt panels instead of legs.
  k.add('stone', cyl(0.16, 0.3, 0.62, st.angular ? 8 : 20), [0, 0.33, 0]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    k.add('trim', box(0.02, 0.5, 0.06), [Math.cos(a) * 0.24, 0.3, Math.sin(a) * 0.24], [0, -a, Math.cos(a) * 0.25]);
  }
  // Hair and slim crown.
  k.add('stone', cyl(0.1, 0.07, 0.25, 12), [0, 1.13, -0.05]);
  k.add('trim', tor(0.095, 0.014), [0, 1.29, 0], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
    k.add('trim', cone(0.016, 0.08, 4), [Math.cos(a) * 0.095, 1.33, Math.sin(a) * 0.095]);
  }
  // Rune-glaive: shaft + glowing blade.
  k.add('stone', cyl(0.018, 0.018, 1.25), [-0.3, 0.78, 0.08]);
  k.add('glow', box(0.06, 0.26, 0.012), [-0.3, 1.5, 0.08]);
  k.add('trim', box(0.12, 0.03, 0.03), [-0.3, 1.38, 0.08]);
}

function bishop(k: Kit, st: Style) {
  plinth(k);
  // Robes to the ground, mitre-like hood, glowing eyes in the hood's shadow.
  k.add('stone', cyl(0.15, 0.3, 1.0, st.angular ? 8 : 20), [0, 0.5, 0]);
  k.add('trim', cyl(0.155, 0.155, 0.05, st.angular ? 8 : 20), [0, 0.72, 0]);
  k.add('stone', cone(0.15, 0.42, st.angular ? 6 : 16), [0, 1.18, -0.01]);
  k.add('stone', sph(0.13, 14, 10), [0, 1.03, -0.02], [0, 0, 0], [1, 0.75, 1]);
  k.add('deep', sph(0.08, 12, 8), [0, 1.06, 0.07]);
  k.add('glow', box(0.03, 0.012, 0.012), [0.03, 1.07, 0.15]);
  k.add('glow', box(0.03, 0.012, 0.012), [-0.03, 1.07, 0.15]);
  k.add('stone', cap(0.05, 0.25), [0.2, 0.78, 0.08], [-0.6, 0, 0.3]);
  k.add('stone', cap(0.05, 0.25), [-0.22, 0.8, 0.08], [-0.4, 0, -0.2]);
  // Staff with rune crystal: sun disc or crescent.
  k.add('stone', cyl(0.018, 0.018, 1.3), [-0.3, 0.68, 0.12]);
  if (st.emblem === 'sun') k.add('trim', tor(0.07, 0.012), [-0.3, 1.38, 0.12]);
  else k.add('trim', tor(0.07, 0.016, Math.PI * 1.3), [-0.3, 1.38, 0.12], [0, 0, Math.PI * 0.85]);
  k.add('glow', sph(0.035, 10, 8), [-0.3, 1.38, 0.12]);
  k.sockets = { root: [0, 0, 0], hand_r: [-0.3, 0.68, 0.12], hand_l: [0.25, 0.7, 0.12], head: [0, 1.4, 0], eyes: [0, 1.07, 0.15] };
}

function rook(k: Kit, st: Style) {
  plinth(k, 0.37);
  // Fortress guardian: thick legs, tower torso with crenellations, buttress arms, maul.
  k.add('stone', cap(0.09, 0.24), [0.12, 0.24, 0]);
  k.add('stone', cap(0.09, 0.24), [-0.12, 0.24, 0]);
  const seg = st.angular ? 6 : 10;
  k.add('stone', cyl(0.25, 0.23, 0.62, seg), [0, 0.74, 0]);
  k.add('trim', cyl(0.26, 0.26, 0.05, seg), [0, 0.5, 0]);
  k.add('stone', cyl(0.28, 0.25, 0.08, seg), [0, 1.08, 0]);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    k.add('stone', box(0.09, 0.12, 0.08), [Math.cos(a) * 0.24, 1.18, Math.sin(a) * 0.24], [0, -a, 0]);
  }
  k.add('stone', sph(0.13, 12, 8), [0, 1.17, 0], [0, 0, 0], [1, 1, 1]);
  k.add('glow', box(0.16, 0.02, 0.01), [0, 0.93, 0.245]);
  emblem(k, st, [0, 0.72, 0.245], 0.05);
  k.add('stone', box(0.11, 0.46, 0.14), [0.33, 0.74, 0], [0, 0, 0.12]);
  k.add('stone', box(0.11, 0.46, 0.14), [-0.33, 0.74, 0.04], [-0.2, 0, -0.12]);
  k.add('stone', cyl(0.022, 0.022, 0.62), [-0.33, 0.38, 0.17]);
  k.add('trim', box(0.17, 0.14, 0.14), [-0.33, 0.1, 0.17]);
  k.sockets = { root: [0, 0, 0], hand_r: [-0.33, 0.5, 0.17], hand_l: [0.33, 0.5, 0], head: [0, 1.3, 0], eyes: [0, 0.93, 0.25] };
}

function knight(k: Kit, st: Style) {
  plinth(k, 0.36);
  // Warhorse proxy (faces +Z). Readability first (04 §1): a big, raised neck and head with a trim-coloured
  // mane, so the horse reads from behind the rider as well as from the front.
  k.add('stone', cap(0.14, 0.34), [0, 0.6, -0.05], [Math.PI / 2, 0, 0]);
  for (const [x, z] of [[0.085, 0.15], [-0.085, 0.15], [0.085, -0.24], [-0.085, -0.24]] as const) {
    k.add('stone', cyl(0.032, 0.038, 0.52), [x, 0.29, z]);
    k.add('deep', cyl(0.042, 0.047, 0.05), [x, 0.03, z]);
  }
  // Proud, upright neck: the head and ears stand above the rider's helm, the knight's signature silhouette.
  k.add('stone', cyl(0.06, 0.1, 0.62), [0, 0.95, 0.15], [0.25, 0, 0]);
  k.add('trim', box(0.035, 0.58, 0.07), [0, 1.0, 0.09], [0.25, 0, 0]); // mane
  k.add('stone', box(0.11, 0.14, 0.3), [0, 1.3, 0.27], [1.0, 0, 0]);
  k.add('stone', cone(0.03, 0.1, 4), [0.045, 1.43, 0.19]);
  k.add('stone', cone(0.03, 0.1, 4), [-0.045, 1.43, 0.19]);
  k.add('glow', box(0.012, 0.014, 0.02), [0.058, 1.34, 0.28]);
  k.add('glow', box(0.012, 0.014, 0.02), [-0.058, 1.34, 0.28]);
  k.add('trim', cyl(0.03, 0.05, 0.36), [0, 0.52, -0.4], [0.5, 0, 0]); // tail
  k.add('trim', box(0.32, 0.12, 0.42), [0, 0.68, -0.08]); // saddle cloth / barding
  // Rider, seated further back and slimmer, so the neck and head stay visible.
  k.add('stone', cap(0.045, 0.2), [0.15, 0.6, -0.1], [0.4, 0, 0]);
  k.add('stone', cap(0.045, 0.2), [-0.15, 0.6, -0.1], [0.4, 0, 0]);
  k.add('stone', cyl(0.11, 0.095, 0.26, st.seg), [0, 0.86, -0.17]);
  emblem(k, st, [0, 0.89, -0.06], 0.03);
  k.add('stone', cyl(0.042, 0.042, 0.05), [0, 1.01, -0.17]);
  if (st.angular) {
    k.add('stone', box(0.13, 0.15, 0.15), [0, 1.1, -0.17]);
    k.add('trim', box(0.14, 0.016, 0.02), [0, 1.11, -0.09]);
  } else {
    k.add('stone', sph(0.078), [0, 1.1, -0.17]);
    k.add('trim', sph(0.085, 16, 8), [0, 1.12, -0.175], [0, 0, 0], [1, 0.75, 1]);
  }
  k.add('trim', box(0.022, 0.12, 0.08), [0, 1.22, -0.19]); // small crest
  // Lance held upright beside the horse's neck, and a small shield.
  k.add('stone', cyl(0.015, 0.01, 0.95), [-0.16, 0.95, -0.08], [0.2, 0, 0]);
  k.add('trim', cone(0.026, 0.11, 6), [-0.16, 1.46, 0.03], [0.2, 0, 0]);
  shield(k, st, 'round', [0.16, 0.84, -0.14], 0.68);
  k.sockets = { root: [0, 0, 0], hand_r: [-0.16, 0.82, -0.1], hand_l: [0.16, 0.84, -0.14], head: [0, 1.2, -0.17], eyes: [0, 1.34, 0.28] };
}

/** Pawn variants (08 §2): A veteran, dented helm · B young soldier, round shield · C sergeant with crest. */
function pawn(k: Kit, st: Style, variant: number) {
  plinth(k, 0.3);
  humanoid(k, st, { helm: variant === 1 ? 'open' : st.angular ? 'closed' : 'open' });
  if (variant === 0) k.add('trim', sph(0.03, 8, 6), [0.06, 1.28, 0.03], [0, 0, 0], [1, 0.5, 1]); // dent / rivet
  if (variant === 2) k.add('trim', box(0.03, 0.12, 0.2), [0, 1.36, -0.02]); // crest plume
  k.add('stone', cyl(0.016, 0.016, 1.45), [-0.27, 0.78, 0.07]);
  k.add('trim', cone(0.03, 0.12, 6), [-0.27, 1.56, 0.07]);
  shield(k, st, variant === 1 ? 'round' : st.angular ? 'tower' : 'kite', [0.31, 0.7, 0.08], 0.9);
}

/** Reference top heights used to scale to the spec height (08 §2). */
const REF_TOP: Record<PieceType, number> = { k: 1.46, q: 1.37, n: 1.5, b: 1.4, r: 1.3, p: 1.31 };

const cache = new Map<string, PlaceholderModel>();

export function placeholderModel(faction: FactionManifest, type: PieceType, variant = 0): PlaceholderModel {
  const key = `${faction.id}:${type}:${variant}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const k = new Kit();
  const st = styleOf(faction);
  if (type === 'k') king(k, st);
  else if (type === 'q') queen(k, st);
  else if (type === 'b') bishop(k, st);
  else if (type === 'r') rook(k, st);
  else if (type === 'n') knight(k, st);
  else pawn(k, st, variant);
  const height = faction.pieces[type].height;
  const model = k.build(height / REF_TOP[type], height);
  cache.set(key, model);
  return model;
}
