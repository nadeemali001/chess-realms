'use client';

/**
 * Board Manager: the stone battlefield (04-ART-AUDIO §2).
 * Bevelled instanced tiles in two territories (ranks 1–4 = White's faction, 5–8 = Black's), a rune seam
 * on the centre line, a stepped dais with a rune channel and engraved glowing coordinates, and projected
 * highlight decals. Clicks are resolved on an invisible pick plane, so tile meshes stay non-interactive.
 */
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  CanvasTexture, Color, DoubleSide, Object3D, SRGBColorSpace, type InstancedMesh, type Mesh,
  type Group, type MeshBasicMaterial,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Square } from '@chess-realms/chess-core';
import type { FactionManifest } from '@chess-realms/factions';
import { worldToSquare } from '@/game/state/pieces';
import { toXZ } from './coords';
import { stoneMaps, varyUvPerInstance } from './stoneTexture';

const FILES = 'abcdefgh';
const TILE = 0.95;
const TILE_H = 0.12;
/** Tile tops sit at y ≈ 0 (± ≤ 1 cm jitter); decals float just above. */
const DECAL_Y = 0.016;
/** Rim frame top (slightly above the tiles). */
const RIM_TOP = 0.03;
const RIM_IN = 4.04, RIM_OUT = 4.65;

export interface BoardHighlights {
  selected: Square | null;
  moves: Square[];
  captures: Square[];
  lastMove: { from: Square; to: Square } | null;
  checkSq: Square | null;
  /** Refused click: flashes a soft "denied" cross on that square (03 §4). */
  denied?: { square: Square; seq: number } | null;
}

export interface BoardProps extends BoardHighlights {
  /** Faction on ranks 1–4 (White's) and 5–8 (Black's). */
  south: FactionManifest;
  north: FactionManifest;
  labelsFlipped: boolean;
  colorBlind: boolean;
  onSquare: (s: Square) => void;
}

/** Decal palette: default and colour-blind-safe (Okabe–Ito); the CB set also changes shapes. */
const HL = {
  normal: { select: '#f2c35a', move: '#f2d58a', capture: '#ff3b2a', last: '#e8c873', check: '#ff2a1a', hover: '#fff1c7' },
  cb: { select: '#f0e442', move: '#56b4e9', capture: '#e69f00', last: '#cc79a7', check: '#d55e00', hover: '#ffffff' },
} as const;

export function Board(props: BoardProps) {
  const { south, north, labelsFlipped, colorBlind, onSquare } = props;
  const [hover, setHover] = useState<Square | null>(null);
  const pal = colorBlind ? HL.cb : HL.normal;

  const pick = (e: ThreeEvent<PointerEvent | MouseEvent>) => worldToSquare(e.point.x, e.point.z);

  return (
    <group>
      <Dais south={south} north={north} />
      <Territory faction={south} ranks={[1, 2, 3, 4]} kind="limestone" />
      <Territory faction={north} ranks={[5, 6, 7, 8]} kind="basalt" />
      <RuneSeam south={south} north={north} />
      <Coordinates flipped={labelsFlipped} />
      <Decals {...props} hover={hover} pal={pal} colorBlind={colorBlind} />
      {/* Pick plane: one raycast target for the whole grid. */}
      <mesh
        position={[0, 0.02, 0]}
        rotation-x={-Math.PI / 2}
        onClick={(e) => { const sq = pick(e); if (sq) { e.stopPropagation(); onSquare(sq); } }}
        onPointerMove={(e) => setHover(pick(e))}
        onPointerOut={() => setHover(null)}
      >
        <planeGeometry args={[8, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

// ---------- tiles ----------

function Territory({ faction, ranks, kind }: { faction: FactionManifest; ranks: number[]; kind: 'limestone' | 'basalt' }) {
  const ref = useRef<InstancedMesh>(null);
  const geo = useMemo(() => new RoundedBoxGeometry(TILE, TILE_H, TILE, 2, 0.03), []);
  const maps = useMemo(() => stoneMaps(kind), [kind]);
  const count = ranks.length * 8;

  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new Object3D();
    const light = new Color(faction.territory.lightTile), dark = new Color(faction.territory.darkTile);
    const c = new Color();
    let i = 0;
    for (const r of ranks) {
      for (let f = 0; f < 8; f++) {
        const sq = `${FILES[f]}${r}` as Square;
        const [x, z] = toXZ(sq);
        // Deterministic per-square jitter: ≤ 1 cm height, ≤ 1° twist (hand-laid stone).
        const j = Math.sin(f * 12.9898 + r * 78.233) * 43758.5453;
        const rnd = j - Math.floor(j);
        o.position.set(x, -TILE_H / 2 + (rnd - 0.5) * 0.01, z);
        o.rotation.set(0, (rnd - 0.5) * 0.035, 0);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
        const isLight = (f + r) % 2 === 1;
        c.copy(isLight ? light : dark).multiplyScalar(0.94 + rnd * 0.1);
        m.setColorAt(i, c);
        i++;
      }
    }
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [faction, ranks]);

  return (
    <instancedMesh ref={ref} args={[geo, undefined, count]} receiveShadow castShadow>
      <meshStandardMaterial
        map={maps.map}
        bumpMap={maps.bumpMap}
        bumpScale={kind === 'limestone' ? 2.2 : 3}
        roughnessMap={maps.roughnessMap}
        roughness={faction.stone.roughness + 0.1}
        onBeforeCompile={varyUvPerInstance}
        customProgramCacheKey={() => 'cr-tile'}
      />
    </instancedMesh>
  );
}

// ---------- dais, rim and rune channel ----------

function RimFrame() {
  const maps = useMemo(() => stoneMaps('basalt'), []);
  const w = RIM_OUT - RIM_IN, mid = (RIM_IN + RIM_OUT) / 2, h = 0.2;
  const long = useMemo(() => new RoundedBoxGeometry(RIM_OUT * 2, h, w, 2, 0.04), [w]);
  const short = useMemo(() => new RoundedBoxGeometry(w, h, RIM_IN * 2, 2, 0.04), [w]);
  const mat = <meshStandardMaterial color="#4a4350" map={maps.map} bumpMap={maps.bumpMap} bumpScale={2} roughness={0.85} />;
  const y = RIM_TOP - h / 2;
  return (
    <group>
      <mesh geometry={long} position={[0, y, mid]} receiveShadow castShadow>{mat}</mesh>
      <mesh geometry={long} position={[0, y, -mid]} receiveShadow castShadow>{mat}</mesh>
      <mesh geometry={short} position={[mid, y, 0]} receiveShadow castShadow>{mat}</mesh>
      <mesh geometry={short} position={[-mid, y, 0]} receiveShadow castShadow>{mat}</mesh>
    </group>
  );
}

function Dais({ south, north }: { south: FactionManifest; north: FactionManifest }) {
  const rimMaps = useMemo(() => stoneMaps('basalt'), []);
  const step = useMemo(() => new RoundedBoxGeometry(10.4, 0.3, 10.4, 2, 0.08), []);
  const channel = useRef<MeshBasicMaterial>(null);
  const channelTex = useMemo(() => gradientTexture(south.palette.rune, north.palette.rune), [south, north]);
  useFrame(({ clock }) => {
    if (channel.current) channel.current.opacity = 0.45 + Math.sin(clock.elapsedTime * 1.2) * 0.15;
  });
  return (
    <group>
      {/* Grout bed under the tiles */}
      <mesh position={[0, -0.13, 0]} receiveShadow>
        <boxGeometry args={[8.1, 0.1, 8.1]} />
        <meshStandardMaterial color="#141118" roughness={1} />
      </mesh>
      {/* Raised rim frame around the grid (coordinates are engraved here) */}
      <RimFrame />
      {/* Lower dais step */}
      <mesh position={[0, -0.32, 0]} receiveShadow geometry={step}>
        <meshStandardMaterial color="#2c2731" map={rimMaps.map} bumpMap={rimMaps.bumpMap} bumpScale={2.5} roughness={0.9} />
      </mesh>
      {/* Rune channel carved around the rim */}
      <mesh position={[0, RIM_TOP + 0.002, 0]} rotation-x={-Math.PI / 2}>
        {/* 4-segment ring = square; radius = half-side × √2 */}
        <ringGeometry args={[4.52 * Math.SQRT2, 4.57 * Math.SQRT2, 4, 1, Math.PI / 4]} />
        <meshBasicMaterial ref={channel} map={channelTex} transparent opacity={0.5} toneMapped={false} depthWrite={false} />
      </mesh>
      <Glyph kind={south.territory.glyph} color={south.palette.rune} z={4.38} />
      <Glyph kind={north.territory.glyph} color={north.palette.rune} z={-4.38} />
    </group>
  );
}

/** Vertical gradient (south colour at the bottom of the texture, north at the top). */
function gradientTexture(southHex: string, northHex: string) {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 256, 0, 0);
  g.addColorStop(0, southHex); g.addColorStop(0.42, southHex);
  g.addColorStop(0.58, northHex); g.addColorStop(1, northHex);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 256);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/** Carved sun or moon glyph on the rim, centred on the territory's edge. */
function Glyph({ kind, color, z }: { kind: 'sun' | 'moon'; color: string; z: number }) {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.strokeStyle = ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 5;
    if (kind === 'sun') {
      ctx.beginPath(); ctx.arc(64, 64, 20, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(64 + Math.cos(a) * 28, 64 + Math.sin(a) * 28); ctx.lineTo(64 + Math.cos(a) * (i % 2 ? 40 : 50), 64 + Math.sin(a) * (i % 2 ? 40 : 50)); ctx.stroke();
      }
    } else {
      ctx.beginPath(); ctx.arc(64, 64, 34, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath(); ctx.arc(80, 54, 30, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      for (const [x, y] of [[98, 92], [106, 30], [30, 104]] as const) { ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill(); }
    }
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    return t;
  }, [kind]);
  return (
    <mesh position={[0, RIM_TOP + 0.003, z]} rotation={[-Math.PI / 2, 0, z < 0 ? Math.PI : 0]}>
      <planeGeometry args={[0.48, 0.48]} />
      <meshBasicMaterial map={tex} color={color} transparent opacity={0.55} toneMapped={false} depthWrite={false} />
    </mesh>
  );
}

// ---------- rune seam ----------

/** Cracked rune seam along the centre line, blending both factions' rune colours; pulses slowly. */
function RuneSeam({ south, north }: { south: FactionManifest; north: FactionManifest }) {
  const mat = useRef<MeshBasicMaterial>(null);
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 32;
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 0, 32);
    g.addColorStop(0, north.palette.rune); g.addColorStop(1, south.palette.rune);
    ctx.strokeStyle = g;
    ctx.lineCap = 'round';
    // Jagged crack: random walk around the centre, with a few short branches.
    let y = 16;
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, y);
    for (let x = 0; x <= 1024; x += 8) {
      const n = Math.sin(x * 0.05) * 3 + Math.sin(x * 0.13 + 1.7) * 2 + Math.sin(x * 0.31) * 1.2;
      y = 16 + n;
      ctx.lineTo(x, y);
      if (x % 96 === 40) {
        ctx.moveTo(x, y); ctx.lineTo(x + 10, y + (x % 192 ? 9 : -9)); ctx.moveTo(x, y);
      }
    }
    ctx.stroke();
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    return t;
  }, [south, north]);
  useFrame(({ clock }) => {
    if (mat.current) mat.current.opacity = 0.65 + Math.sin(clock.elapsedTime * 0.9) * 0.25;
  });
  return (
    <mesh position={[0, 0.004, 0]} rotation-x={-Math.PI / 2}>
      <planeGeometry args={[8, 0.25]} />
      <meshBasicMaterial ref={mat} map={tex} transparent toneMapped={false} depthWrite={false} blending={2} />
    </mesh>
  );
}

// ---------- highlight decals ----------

type Pal = (typeof HL)[keyof typeof HL];

function Decals(props: BoardProps & { hover: Square | null; pal: Pal; colorBlind: boolean }) {
  const { selected, moves, captures, lastMove, checkSq, hover, pal, colorBlind } = props;
  const at = (sq: Square, y = DECAL_Y): [number, number, number] => { const [x, z] = toXZ(sq); return [x, y, z]; };
  return (
    <group>
      {lastMove && [lastMove.from, lastMove.to].map((sq, i) => (
        <mesh key={`lm${sq}`} position={at(sq, DECAL_Y - 0.002)} rotation-x={-Math.PI / 2}>
          <planeGeometry args={[0.9, 0.9]} />
          <meshBasicMaterial color={pal.last} transparent opacity={i === 0 ? 0.1 : 0.2} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
      {lastMove && <RuneTrail from={lastMove.from} to={lastMove.to} color={pal.last} />}
      {props.denied && <DeniedFlash key={props.denied.seq} square={props.denied.square} />}
      {hover && hover !== selected && (
        <mesh position={at(hover)} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.38, 0.42, 40]} />
          <meshBasicMaterial color={pal.hover} transparent opacity={0.28} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
      {selected && (
        <mesh position={at(selected)} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.36, 0.45, 48]} />
          <meshBasicMaterial color={pal.select} transparent opacity={0.95} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
      {moves.map((sq) => (
        <mesh key={`m${sq}`} position={at(sq)} rotation-x={-Math.PI / 2}>
          {colorBlind ? <ringGeometry args={[0.1, 0.16, 4]} /> : <circleGeometry args={[0.13, 24]} />}
          <meshBasicMaterial color={pal.move} transparent opacity={0.85} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
      {captures.map((sq) => (
        <group key={`c${sq}`} position={at(sq)} rotation-x={-Math.PI / 2}>
          <mesh>
            <ringGeometry args={[0.38, 0.46, colorBlind ? 4 : 40, 1, colorBlind ? Math.PI / 4 : 0]} />
            <meshBasicMaterial color={pal.capture} transparent opacity={0.9} depthWrite={false} toneMapped={false} side={DoubleSide} />
          </mesh>
          {colorBlind && <Cross color={pal.capture} />}
        </group>
      ))}
      {checkSq && <CheckPulse position={at(checkSq, DECAL_Y + 0.001)} color={pal.check} diamond={colorBlind} />}
    </group>
  );
}

/** Small X in the colour-blind capture marker so it differs from a move by shape, not only colour. */
function Cross({ color }: { color: string }) {
  return (
    <>
      {[Math.PI / 4, -Math.PI / 4].map((r) => (
        <mesh key={r} rotation-z={r}>
          <planeGeometry args={[0.36, 0.05]} />
          <meshBasicMaterial color={color} transparent opacity={0.9} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

function CheckPulse({ position, color, diamond }: { position: [number, number, number]; color: string; diamond: boolean }) {
  const ref = useRef<Mesh>(null);
  useFrame(({ clock }) => {
    const m = ref.current;
    if (!m) return;
    const t = (Math.sin(clock.elapsedTime * 5) + 1) / 2;
    m.scale.setScalar(0.85 + t * 0.2);
    (m.material as MeshBasicMaterial).opacity = 0.45 + t * 0.45;
  });
  return (
    <mesh ref={ref} position={position} rotation-x={-Math.PI / 2}>
      {diamond ? <ringGeometry args={[0.3, 0.46, 4]} /> : <circleGeometry args={[0.46, 40]} />}
      <meshBasicMaterial color={color} transparent opacity={0.7} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/** Path segments (x/z) the last move travelled: knights go along their L, everything else straight. */
export function trailSegments(from: Square, to: Square): [[number, number], [number, number]][] {
  const a = toXZ(from), b = toXZ(to);
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const knight = (Math.abs(dx) === 1 && Math.abs(dz) === 2) || (Math.abs(dx) === 2 && Math.abs(dz) === 1);
  if (!knight) return [[a, b]];
  // Long leg first, then the short one.
  const corner: [number, number] = Math.abs(dx) === 2 ? [b[0], a[1]] : [a[0], b[1]];
  return [[a, corner], [corner, b]];
}

/** Faint glowing rune trail along the last move's path, brightening toward the destination. */
function RuneTrail({ from, to, color }: { from: Square; to: Square; color: string }) {
  const segs = useMemo(() => trailSegments(from, to), [from, to]);
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 8;
    const ctx = c.getContext('2d')!;
    const g = ctx.createLinearGradient(0, 0, 128, 0);
    g.addColorStop(0, '#ffffff00'); g.addColorStop(1, '#ffffffff');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 8);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    return t;
  }, []);
  const total = segs.reduce((n, [p, q]) => n + Math.hypot(q[0] - p[0], q[1] - p[1]), 0);
  let done = 0;
  return (
    <group>
      {segs.map(([p, q], i) => {
        const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
        done += len;
        const end = done / total;
        const angle = Math.atan2(-(q[1] - p[1]), q[0] - p[0]);
        return (
          <mesh key={i} position={[(p[0] + q[0]) / 2, DECAL_Y - 0.001, (p[1] + q[1]) / 2]} rotation={[-Math.PI / 2, 0, angle]}>
            <planeGeometry args={[len, 0.07]} />
            <meshBasicMaterial color={color} alphaMap={tex} transparent opacity={0.35 + 0.4 * end} depthWrite={false} toneMapped={false}
/>
          </mesh>
        );
      })}
    </group>
  );
}

/** Soft red cross that shakes and fades over ~0.45 s on a refused square. */
function DeniedFlash({ square }: { square: Square }) {
  const ref = useRef<Group>(null);
  const t0 = useRef(performance.now());
  const [x, z] = toXZ(square);
  useFrame(() => {
    const m = ref.current;
    if (!m) return;
    const t = (performance.now() - t0.current) / 450;
    m.visible = t < 1;
    m.position.x = x + Math.sin(t * 40) * 0.04 * (1 - t);
    for (const c of m.children) ((c as Mesh).material as MeshBasicMaterial).opacity = 0.8 * (1 - t);
  });
  return (
    <group ref={ref} position={[x, DECAL_Y + 0.002, z]} rotation-x={-Math.PI / 2}>
      {[Math.PI / 4, -Math.PI / 4].map((r) => (
        <mesh key={r} rotation-z={r}>
          <planeGeometry args={[0.5, 0.07]} />
          <meshBasicMaterial color="#ff4a3a" transparent opacity={0.8} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

// ---------- engraved coordinates ----------

const labelCache = new Map<string, CanvasTexture>();
/** Text texture drawn once on a canvas (no font download needed). */
function labelTexture(text: string) {
  const hit = labelCache.get(text);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.font = '600 84px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = '#ffcf7a';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#f3dcae';
  ctx.fillText(text, 64, 70);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 8;
  labelCache.set(text, tex);
  return tex;
}

function Label({ text, x, z, flipped }: { text: string; x: number; z: number; flipped: boolean }) {
  return (
    <mesh position={[x, RIM_TOP + 0.004, z]} rotation={[-Math.PI / 2, 0, flipped ? Math.PI : 0]}>
      <planeGeometry args={[0.34, 0.34]} />
      <meshBasicMaterial map={labelTexture(text)} transparent opacity={0.8} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/** a–h along the near and far rim, 1–8 along both sides; readable from whichever side is at the bottom. */
function Coordinates({ flipped }: { flipped: boolean }) {
  const edge = 4.3;
  return (
    <group>
      {[...FILES].map((f, i) => (
        <group key={f}>
          <Label text={f} x={i - 3.5} z={edge} flipped={flipped} />
          <Label text={f} x={i - 3.5} z={-edge} flipped={flipped} />
        </group>
      ))}
      {Array.from({ length: 8 }, (_, i) => i + 1).map((r) => (
        <group key={r}>
          <Label text={String(r)} x={-edge} z={4.5 - r} flipped={flipped} />
          <Label text={String(r)} x={edge} z={4.5 - r} flipped={flipped} />
        </group>
      ))}
    </group>
  );
}

