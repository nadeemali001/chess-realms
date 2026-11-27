'use client';

/**
 * Rank weapons (owner request, ADR-029): during a battle the attacker draws its weapon (it materialises
 * with a flash of its team's rune light), winds up, strikes and puts it away. Built from primitives
 * (placeholder art until weapon models exist, 10-ASSET-INVENTORY). Pose comes from the pure
 * `weaponPose` timeline; the weapon is a child of the attacker so it follows the body's lunge.
 */
import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Color, MeshStandardMaterial, type Group } from 'three';
import type { PieceType } from '@chess-realms/chess-core';
import { weaponPose, WEAPON_FOR, type WeaponKind } from '@chess-realms/animation';
import { finisherTime, useFinisher } from './finisherStore';

/** Grip height as a fraction of the piece's height (riders hold higher). */
const HAND_Y: Record<PieceType, number> = { p: 0.5, k: 0.5, q: 0.5, r: 0.5, b: 0.68, n: 0.66 };
/** The models face +z; their right hand is on −x. */
const HAND_X = -0.3;

const TEAM = {
  sun: { metal: '#d9a93c', blade: '#efe9dc', grip: '#5a2a1c' },
  crescent: { metal: '#c3cbd8', blade: '#dfe6f2', grip: '#1f2740' },
} as const;

export function Weapon({ type, emblem, height, rune }: { type: PieceType; emblem: 'sun' | 'crescent'; height: number; rune: string }) {
  const kind = WEAPON_FOR[type];
  const root = useRef<Group>(null);
  const pivot = useRef<Group>(null);
  const mats = useMemo(() => {
    const glow = new Color(rune);
    const make = (color: string, metal: number, rough: number) =>
      new MeshStandardMaterial({ color, metalness: metal, roughness: rough, emissive: glow, emissiveIntensity: 0 });
    const t = TEAM[emblem];
    return { metal: make(t.metal, 0.85, 0.3), blade: make(t.blade, 0.9, 0.2), grip: make(t.grip, 0.1, 0.8), orb: make(rune, 0, 0.3) };
  }, [emblem, rune]);

  useFrame(() => {
    const a = useFinisher.getState().active;
    const r = root.current, p = pivot.current;
    if (!a || !r || !p) return;
    const w = weaponPose(a.plan.spec, finisherTime(a), kind);
    r.visible = w.show > 0.01;
    if (!r.visible) return;
    r.scale.setScalar(0.3 + 0.7 * w.show);
    p.rotation.x = w.angle;
    p.position.z = w.thrust;
    // Materialises in a burst of rune light, then settles to a faint glint; the staff orb keeps glowing.
    const flash = (1 - w.show) * 3;
    for (const m of [mats.metal, mats.blade, mats.grip]) m.emissiveIntensity = flash;
    mats.orb.emissiveIntensity = 1.5 + flash;
  });

  return (
    <group ref={root} position={[HAND_X, height * HAND_Y[type], 0.05]} visible={false}>
      <group ref={pivot}>
        <WeaponMesh kind={kind} mats={mats} />
      </group>
    </group>
  );
}

type Mats = Record<'metal' | 'blade' | 'grip' | 'orb', MeshStandardMaterial>;
/** Cylinders and cones are built along +y; this turns them to point along +z (the weapon's length). */
const ALONG_Z: [number, number, number] = [Math.PI / 2, 0, 0];

function WeaponMesh({ kind, mats }: { kind: WeaponKind; mats: Mats }) {
  switch (kind) {
    case 'spear':
      return (
        <group>
          <mesh position={[0, 0, 0.25]} rotation={ALONG_Z} material={mats.grip}><cylinderGeometry args={[0.018, 0.018, 1.1, 8]} /></mesh>
          <mesh position={[0, 0, 0.89]} rotation={ALONG_Z} material={mats.blade}><coneGeometry args={[0.045, 0.2, 4]} /></mesh>
          <mesh position={[0, 0, 0.77]} rotation={ALONG_Z} material={mats.metal}><cylinderGeometry args={[0.03, 0.03, 0.05, 8]} /></mesh>
        </group>
      );
    case 'lance':
      return (
        <group>
          <mesh position={[0, 0, 0.7]} rotation={ALONG_Z} material={mats.blade}><coneGeometry args={[0.055, 1.3, 10]} /></mesh>
          <mesh position={[0, 0, 0.08]} rotation={ALONG_Z} material={mats.metal}><coneGeometry args={[0.13, 0.22, 14, 1, true]} /></mesh>
          <mesh position={[0, 0, -0.1]} rotation={ALONG_Z} material={mats.grip}><cylinderGeometry args={[0.025, 0.025, 0.25, 8]} /></mesh>
        </group>
      );
    case 'hammer':
      return (
        <group>
          <mesh position={[0, 0, 0.28]} rotation={ALONG_Z} material={mats.grip}><cylinderGeometry args={[0.022, 0.022, 0.72, 8]} /></mesh>
          <mesh position={[0, 0, 0.64]} material={mats.metal}><boxGeometry args={[0.15, 0.3, 0.15]} /></mesh>
          <mesh position={[0, 0, 0.64]} material={mats.blade}><boxGeometry args={[0.17, 0.08, 0.17]} /></mesh>
        </group>
      );
    case 'staff':
      return (
        <group>
          <mesh position={[0, 0, 0.3]} rotation={ALONG_Z} material={mats.grip}><cylinderGeometry args={[0.02, 0.024, 1.1, 8]} /></mesh>
          <mesh position={[0, 0, 0.86]} rotation={ALONG_Z} material={mats.metal}><torusGeometry args={[0.08, 0.012, 6, 16]} /></mesh>
          <mesh position={[0, 0, 0.86]} material={mats.orb}><sphereGeometry args={[0.065, 16, 12]} /></mesh>
        </group>
      );
    case 'sword':
    case 'greatsword': {
      const k = kind === 'greatsword' ? 1.35 : 1;
      return (
        <group scale={k}>
          <mesh position={[0, 0, -0.05]} rotation={ALONG_Z} material={mats.grip}><cylinderGeometry args={[0.02, 0.02, 0.16, 8]} /></mesh>
          <mesh position={[0, 0, -0.14]} material={mats.metal}><sphereGeometry args={[0.03, 10, 8]} /></mesh>
          <mesh position={[0, 0, 0.04]} material={mats.metal}><boxGeometry args={[0.22, 0.035, 0.04]} /></mesh>
          <mesh position={[0, 0, 0.4]} material={mats.blade}><boxGeometry args={[0.07, 0.015, 0.66]} /></mesh>
          <mesh position={[0, 0, 0.76]} rotation={ALONG_Z} material={mats.blade}><coneGeometry args={[0.035, 0.08, 4]} /></mesh>
        </group>
      );
    }
  }
}

