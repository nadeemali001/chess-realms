'use client';

/**
 * The ancient hall around the battlefield (04 §2, owner request): a flagstone floor under the dais, ashlar
 * walls with pilasters, and wall torches that flicker. Walls stand beyond the camera's orbit (max ≈ 23 m out
 * horizontally, presets.ts LIMITS), so the camera never clips through them. Procedural textures (ADR-015).
 */
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { BoxGeometry, type Mesh, type PointLight } from 'three';
import { stoneMaps } from '@/game/board/stoneTexture';

export const FLOOR_Y = -0.47; // bottom of the board dais
const HALF = 24; // half the hall's width
const WALL_H = 13;
const PILASTER_EVERY = 8;

function tiled(kind: 'flagstone' | 'ashlar', rx: number, ry: number) {
  const m = stoneMaps(kind);
  const rep = <T extends { clone: () => T; repeat: { set: (x: number, y: number) => void }; needsUpdate: boolean }>(t: T) => {
    const c = t.clone(); c.repeat.set(rx, ry); c.needsUpdate = true; return c;
  };
  return { map: rep(m.map), bumpMap: rep(m.bumpMap), roughnessMap: rep(m.roughnessMap) };
}

/** Wall i (0..3) faces the centre: its yaw and position. */
const WALLS = [0, 1, 2, 3].map((i) => {
  const yaw = (i * Math.PI) / 2;
  return { yaw, x: -Math.sin(yaw) * HALF, z: -Math.cos(yaw) * HALF };
});

export function Hall({ lights = true }: { lights?: boolean }) {
  const floor = useMemo(() => tiled('flagstone', HALF / 2, HALF / 2), []);
  const wall = useMemo(() => tiled('ashlar', (HALF * 2) / 3, WALL_H / 3), []);
  const pillar = useMemo(() => tiled('ashlar', 1, WALL_H / 3), []);
  const pilasterGeo = useMemo(() => new BoxGeometry(1.3, WALL_H, 0.7), []);
  const capGeo = useMemo(() => new BoxGeometry(1.7, 0.45, 1.0), []);
  // Pilaster positions along a wall (local x), skipping the corners.
  const along = useMemo(() => {
    const xs: number[] = [];
    for (let x = -HALF + PILASTER_EVERY; x < HALF - 0.1; x += PILASTER_EVERY) xs.push(x);
    return xs;
  }, []);

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, FLOOR_Y, 0]} receiveShadow>
        <planeGeometry args={[HALF * 2, HALF * 2]} />
        <meshStandardMaterial color="#71675b" {...floor} bumpScale={2} roughness={0.95} />
      </mesh>
      {WALLS.map((w, i) => (
        <group key={i} position={[w.x, FLOOR_Y, w.z]} rotation-y={w.yaw}>
          <mesh position={[0, WALL_H / 2, 0]} receiveShadow>
            <planeGeometry args={[HALF * 2, WALL_H]} />
            <meshStandardMaterial color="#7a6d5f" {...wall} bumpScale={3} roughness={0.95} />
          </mesh>
          {along.map((x) => (
            <group key={x} position={[x, 0, 0.35]}>
              <mesh geometry={pilasterGeo} position={[0, WALL_H / 2, 0]}>
                <meshStandardMaterial color="#857868" {...pillar} bumpScale={3} roughness={0.9} />
              </mesh>
              <mesh geometry={capGeo} position={[0, 0.22, 0.05]}><meshStandardMaterial color="#5e5449" roughness={0.95} /></mesh>
              <mesh geometry={capGeo} position={[0, 7.2, 0.05]}><meshStandardMaterial color="#5e5449" roughness={0.95} /></mesh>
            </group>
          ))}
          {/* Torches between pilasters; only the two nearest each wall centre cast light (perf budget, 02 §5). */}
          {along.slice(0, -1).map((x, k) => (
            <Torch key={x} x={x + PILASTER_EVERY / 2} lit={lights && Math.abs(x + PILASTER_EVERY / 2) < PILASTER_EVERY} seed={i * 7 + k} />
          ))}
        </group>
      ))}
    </group>
  );
}

function Torch({ x, lit, seed }: { x: number; lit: boolean; seed: number }) {
  const flame = useRef<Mesh>(null);
  const light = useRef<PointLight>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 7 + seed * 1.7;
    const f = 0.85 + Math.sin(t) * 0.07 + Math.sin(t * 2.3 + 1) * 0.05 + Math.sin(t * 5.1) * 0.03;
    if (flame.current) flame.current.scale.set(1, f * 1.1, 1);
    if (light.current) light.current.intensity = 26 * f;
  });
  return (
    <group position={[x, 3.6, 0.45]}>
      <mesh position={[0, -0.35, 0]}>
        <cylinderGeometry args={[0.05, 0.07, 0.7, 8]} />
        <meshStandardMaterial color="#2a2018" roughness={0.8} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.2, 0.1, 0.18, 12]} />
        <meshStandardMaterial color="#3a2c1e" roughness={0.6} metalness={0.6} />
      </mesh>
      <mesh ref={flame} position={[0, 0.3, 0]}>
        <coneGeometry args={[0.15, 0.5, 10]} />
        <meshBasicMaterial color="#ffb050" toneMapped={false} />
      </mesh>
      {lit && <pointLight ref={light} position={[0, 0.45, 0.4]} color="#ff9a48" distance={16} decay={1.6} />}
    </group>
  );
}
