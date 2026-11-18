'use client';

/** In-canvas finisher systems: timeline director, cinematic camera, impact particles and light. */
import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Object3D, Vector3, type InstancedMesh, type Mesh, type MeshBasicMaterial, type MeshStandardMaterial, type PointLight } from 'three';
import { attackerPose, cameraShot, dustAt, shardAt } from '@chess-realms/animation';
import { finisherTime, useFinisher } from '@/game/combat/finisherStore';
import { factionOf } from '@/game/state/settingsStore';


export function FinisherDirector() {
  const impactedFor = useRef<number | null>(null);
  useFrame(() => {
    const { active, finish, markImpact } = useFinisher.getState();
    if (!active) return;
    const tl = finisherTime(active);
    if (impactedFor.current !== active.startedAt && tl >= active.plan.spec.impact) {
      impactedFor.current = active.startedAt;
      markImpact();
    }
    if (tl >= active.plan.spec.total) finish();
  });
  return null;
}

export function CameraRig() {
  const camera = useThree((s) => s.camera);
  const saved = useRef<{ key: number; pos: Vector3 } | null>(null);
  const tmp = useMemo(() => ({ shot: new Vector3(), target: new Vector3() }), []);

  useFrame(() => {
    const a = useFinisher.getState().active;
    if (!a) {
      if (saved.current) {
        camera.position.copy(saved.current.pos);
        camera.lookAt(0, 0, 0);
        saved.current = null;
      }
      return;
    }
    if (saved.current?.key !== a.startedAt) saved.current = { key: a.startedAt, pos: camera.position.clone() };
    const tl = finisherTime(a);
    const shot = cameraShot(a.plan, tl, attackerPose(a.plan, tl).pos);
    camera.position.lerpVectors(saved.current.pos, tmp.shot.set(...shot.pos), shot.weight);
    if (shot.shake) camera.position.add(new Vector3((Math.random() - 0.5) * shot.shake, (Math.random() - 0.5) * shot.shake, (Math.random() - 0.5) * shot.shake));
    camera.lookAt(tmp.target.set(...shot.target).multiplyScalar(shot.weight));
  });
  return null;
}

const SHARDS = 36;

export function ImpactFX() {
  const shards = useRef<InstancedMesh>(null);
  const dust = useRef<Mesh>(null);
  const light = useRef<PointLight>(null);
  const dummy = useMemo(() => new Object3D(), []);

  useFrame(() => {
    const m = shards.current, d = dust.current, l = light.current;
    if (!m || !d || !l) return;
    const a = useFinisher.getState().active;
    if (!a) { m.visible = false; d.visible = false; l.intensity = 0; return; }
    const tl = finisherTime(a);
    const { plan } = a;

    (m.material as MeshStandardMaterial).color.set(factionOf(plan.victimColor).palette.stone);
    for (let i = 0; i < SHARDS; i++) {
      const s = shardAt(plan, i, tl);
      if (s) {
        dummy.position.set(...s.pos);
        dummy.rotation.set(...s.rot);
        dummy.scale.setScalar(s.size);
      } else dummy.scale.setScalar(0);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
    m.visible = true;

    const p = dustAt(plan, tl);
    d.visible = p !== null;
    if (p !== null) {
      d.position.set(plan.victim[0], 0.05, plan.victim[2]);
      d.scale.setScalar(0.4 + p * 1.8);
      (d.material as MeshBasicMaterial).opacity = 0.65 * (1 - p);
    }

    const since = tl - plan.spec.impact;
    l.position.set(plan.victim[0], 0.8, plan.victim[2]);
    l.intensity = since >= 0 && since < 300 ? 45 * (1 - since / 300) : 0;
  });

  return (
    <>
      <instancedMesh ref={shards} args={[undefined, undefined, SHARDS]} castShadow visible={false}>
        <tetrahedronGeometry args={[1, 0]} />
        <meshStandardMaterial roughness={0.6} emissive="#3b2a7a" emissiveIntensity={0.3} />
      </instancedMesh>
      <mesh ref={dust} rotation-x={-Math.PI / 2} visible={false}>
        <ringGeometry args={[0.3, 0.55, 40]} />
        <meshBasicMaterial color="#e6d5b2" transparent opacity={0.6} depthWrite={false} />
      </mesh>
      <pointLight ref={light} color="#ff9a3d" intensity={0} distance={5} />
    </>
  );
}
