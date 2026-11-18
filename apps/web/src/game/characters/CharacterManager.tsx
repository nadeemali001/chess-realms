'use client';

/**
 * Character Manager: one character per live piece, built from the faction manifest.
 * Today every entry is a PLACEHOLDER character (placeholders.ts); Phase 2 adds GLB models (ADR-008).
 */
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import type { Group, Vector3 } from 'three';
import type { Square } from '@chess-realms/chess-core';
import { pawnVariant } from '@chess-realms/factions';
import { attackerPose, victimPose } from '@chess-realms/animation';
import { finisherTime, useFinisher } from '@/game/combat/finisherStore';
import type { LivePiece } from '@/game/state/pieces';
import { toXZ } from '@/game/board/coords';
import { useFaction, useSettings } from '@/game/state/settingsStore';
import { placeholderModel, SLOTS, type SocketName } from './placeholders';
import { characterMaterials } from './stoneMaterial';

const MOVE_MS = 450;
const FILES = 'abcdefgh';

export type Drag = { id: string; from: Square; point: Vector3; moved: boolean };

export function Characters(props: {
  pieces: LivePiece[]; selected: Square | null; dragRef: RefObject<Drag | null>;
  onPointerDown: (p: LivePiece, e: ThreeEvent<PointerEvent>) => void; onClick: (sq: Square) => void;
}) {
  const { pieces, selected, dragRef, onPointerDown, onClick } = props;
  return (
    <>
      {pieces.map((p) => (
        <PieceMesh
          key={p.id}
          piece={p}
          selected={p.square === selected && !p.dying}
          dragRef={dragRef}
          onPointerDown={(e) => onPointerDown(p, e)}
          onClick={() => onClick(p.square)}
        />
      ))}
    </>
  );
}

function PieceMesh(props: {
  piece: LivePiece; selected: boolean; dragRef: RefObject<Drag | null>;
  onPointerDown: (e: ThreeEvent<PointerEvent>) => void; onClick: () => void;
}) {
  const { piece, selected, dragRef, onPointerDown, onClick } = props;
  const ref = useRef<Group>(null);
  // Characters face the enemy: local +Z is forward (08 §1). White starts on the +Z side.
  const restYaw = piece.color === 'w' ? Math.PI : 0;
  const faction = useFaction(piece.color);
  const variant = piece.type === 'p' ? pawnVariant(FILES.indexOf(piece.home[0]!), faction.pieces.p.variants) : 0;
  const model = useMemo(() => placeholderModel(faction, piece.type, variant), [faction, piece.type, variant]);
  const mats = useMemo(() => characterMaterials(faction), [faction]);
  useEffect(() => () => { for (const m of Object.values(mats.bySlot)) m.dispose(); }, [mats]);
  const awaken = useRef(0);

  useFrame(({ clock }, dt) => {
    const g = ref.current;
    if (!g) return;
    g.rotation.order = 'YXZ';
    const now = performance.now();
    const moveMs = MOVE_MS / useSettings.getState().moveSpeed;

    // Awakening (09 §4): 0→1 over 0.6 s, back to stone over 0.5 s. Selected statues flicker.
    const a = useFinisher.getState().active;
    const inFinisher = !!a && (piece.id === a.attackerId || piece.id === a.victimId);
    const moving = now - piece.movedAt < moveMs + 150;
    const dragging = dragRef.current?.id === piece.id;
    let target = inFinisher || moving || dragging ? 1 : 0;
    if (selected && !dragging) target = 0.55 + 0.25 * Math.sin(clock.elapsedTime * 9) * Math.sin(clock.elapsedTime * 3.7);
    const rate = target > awaken.current ? 1 / 0.6 : 1 / 0.5;
    awaken.current += Math.sign(target - awaken.current) * Math.min(Math.abs(target - awaken.current), rate * dt * (selected ? 4 : 1));
    mats.setAwaken(awaken.current);

    if (inFinisher && a) {
      const tl = finisherTime(a);
      const pose = piece.id === a.attackerId ? attackerPose(a.plan, tl) : victimPose(a.plan, tl);
      g.visible = pose.visible;
      g.position.set(...pose.pos);
      g.rotation.set(pose.pitch, pose.yaw, 0);
      g.scale.setScalar(pose.scale);
      return;
    }

    g.visible = !piece.dying;
    g.scale.setScalar(1);
    g.rotation.set(0, restYaw, 0);

    const d = dragRef.current;
    if (d && d.id === piece.id) {
      g.position.set(d.point.x, 0.3, d.point.z);
      return;
    }

    const t = Math.min(1, (now - piece.movedAt) / moveMs);
    const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
    const [fx, fz] = toXZ(piece.from);
    const [tx, tz] = toXZ(piece.square);
    g.position.x = fx + (tx - fx) * e;
    g.position.z = fz + (tz - fz) * e;
    const hop = piece.type === 'n' ? Math.sin(Math.PI * t) * 1.1 : 0;
    const lift = selected ? 0.06 + Math.sin(clock.elapsedTime * 4) * 0.02 : 0;
    g.position.y = hop + lift;
  });

  return (
    <group ref={ref} name={`character:${piece.id}`} onPointerDown={onPointerDown} onClick={(e) => { e.stopPropagation(); onClick(); }}>
      {SLOTS.map((slot) => {
        const geo = model.geometry[slot];
        return geo ? <mesh key={slot} geometry={geo} material={mats.bySlot[slot]} castShadow={slot !== 'glow'} receiveShadow={slot !== 'glow'} /> : null;
      })}
      {(Object.keys(model.sockets) as SocketName[]).map((n) => <object3D key={n} name={n} position={model.sockets[n]} />)}
    </group>
  );
}
