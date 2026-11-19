'use client';

/**
 * Turn light (owner request, ADR-024 amended): the half of the board belonging to the side to move is lit
 * a little brighter. Same light colour for both armies; pieces themselves are not highlighted.
 * One soft spotlight per half, cross-fading over 0.5 s. No shadows (the key light casts them).
 */
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { Object3D, type SpotLight } from 'three';
import type { Color } from '@chess-realms/chess-core';

const ON = 70; // candela: a gentle lift; the even ambient + key light stay the main source
const HEIGHT = 7;

/** `turn`: colour to move (White's half is +z); null = both halves at rest. */
export function TurnLight({ turn }: { turn: Color | null }) {
  return (
    <>
      <HalfLight z={2.2} on={turn === 'w'} />
      <HalfLight z={-2.2} on={turn === 'b'} />
    </>
  );
}

function HalfLight({ z, on }: { z: number; on: boolean }) {
  const light = useRef<SpotLight>(null);
  const target = useMemo(() => new Object3D(), []);
  useEffect(() => {
    target.position.set(0, 0, z);
    if (light.current) light.current.target = target;
  }, [target, z]);
  useFrame((_, dt) => {
    const l = light.current;
    if (!l) return;
    const want = on ? ON : 0;
    l.intensity += Math.sign(want - l.intensity) * Math.min(Math.abs(want - l.intensity), dt * ON * 2);
  });
  return (
    <>
      <primitive object={target} />
      <spotLight ref={light} position={[0, HEIGHT, z]} angle={0.62} penumbra={0.7} decay={2} distance={0} color="#fff0d8" intensity={0} />
    </>
  );
}
