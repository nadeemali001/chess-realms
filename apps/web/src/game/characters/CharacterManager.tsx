'use client';

/**
 * Character Manager: one character per live piece, built from the faction manifest.
 * Today every entry is a PLACEHOLDER character (placeholders.ts); Phase 2 adds GLB models (ADR-008).
 */
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type RefObject } from 'react';
import type { Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import type { PieceType, Square } from '@chess-realms/chess-core';
import { pawnVariant } from '@chess-realms/factions';
import { attackerPose, gaitPose, occludes, OCCLUDER_RADIUS, restYaw, sampleMove, victimPose, type MotionState, type Vec3 } from '@chess-realms/animation';
import { finisherTime, useFinisher } from '@/game/combat/finisherStore';
import type { LivePiece } from '@/game/state/pieces';
import { toXZ } from '@/game/board/coords';
import { useGame } from '@/game/state/gameStore';
import { useFaction } from '@/game/state/settingsStore';
import { placeholderModel, SLOTS, type SocketName } from './placeholders';
import { characterMaterials, setGroupOpacity } from './stoneMaterial';
import { devModelOverride, ModelOrPlaceholder, type LiveState } from './GlbBody';
import { Weapon } from '@/game/combat/Weapon';

const FILES = 'abcdefgh';
/** Idle life at rest: breath (scale-y amplitude) and look-around (yaw, rad). */
const BREATH = 0.012, LOOK = 0.06;
/** Height a selected piece hovers at, clear of its symbol badge. */
const SELECT_H = 0.42;

/** Bishops float a few centimetres while awake (08 §2). */
const FLOAT = 0.05;
/** Occlusion fade: chest height the battle camera must see, faded opacity, fade time (s). */
const FOCUS_Y = 0.8, OCCLUDED_OPACITY = 0.2, FADE_S = 0.2;
/** Hover pick-up (owner request): how high a movable piece rises, how far it leans, how fast (per s). */
const PICK_H = 0.28, PICK_TILT = 0.07, PICK_RATE = 6;
/** Glowing cracks/runes while a piece is awake (09 §4). Off at the owner's request; flip to bring it back. */
const AWAKEN_GLOW = false;

/** Ids of characters currently faded for occlusion (dev handle `__chessRealmsFaded`, used by E2E). */
export const fadedPieces = new Set<string>();

export type Drag = { id: string; from: Square; point: Vector3; moved: boolean };

export function Characters(props: {
  pieces: LivePiece[]; selected: Square | null; dragRef: RefObject<Drag | null>;
  onPointerDown: (p: LivePiece, e: ThreeEvent<PointerEvent>) => void; onClick: (sq: Square) => void;
  /** Square of the king in check (it looks around warily, 08 §2). */
  checkSq?: Square | null;
}) {
  const { pieces, selected, dragRef, onPointerDown, onClick, checkSq } = props;
  return (
    <>
      {pieces.map((p) => (
        <PieceMesh
          key={p.id}
          piece={p}
          selected={p.square === selected && !p.dying}
          inCheck={p.type === 'k' && p.square === checkSq}
          dragRef={dragRef}
          onPointerDown={(e) => onPointerDown(p, e)}
          onClick={() => onClick(p.square)}
        />
      ))}
    </>
  );
}

function PieceMesh(props: {
  piece: LivePiece; selected: boolean; dragRef: RefObject<Drag | null>; inCheck?: boolean;
  onPointerDown: (e: ThreeEvent<PointerEvent>) => void; onClick: () => void;
}) {
  const { piece, selected, dragRef, inCheck, onPointerDown, onClick } = props;
  const ref = useRef<Group>(null);
  const rest = restYaw(piece.color);
  const faction = useFaction(piece.color);
  const attacking = useFinisher((st) => st.active?.attackerId === piece.id);
  const phase = useMemo(() => [...piece.id].reduce((a, ch) => a + ch.charCodeAt(0) * 1.37, 0), [piece.id]);
  const variant = pawnVariant(FILES.indexOf(piece.home[0]!), faction.pieces.p.variants);
  // A promoting pawn is shown as a pawn until it arrives; the swap happens under the rune pillar.
  const model = useMemo(() => placeholderModel(faction, piece.type, piece.type === 'p' ? variant : 0), [faction, piece.type, variant]);
  const before = useMemo(() => (piece.promotedFrom ? placeholderModel(faction, piece.promotedFrom, variant) : null), [faction, piece.promotedFrom, variant]);
  const mats = useMemo(() => characterMaterials(faction), [faction]);
  useEffect(() => () => { for (const m of Object.values(mats.bySlot)) m.dispose(); }, [mats]);
  const awaken = useRef(0);
  const modelGroups = useRef<{ before: Group | null; after: Group | null }>({ before: null, after: null });
  const pillar = useRef<Mesh>(null);
  const live = useRef<LiveState>({ state: 'dormant', awaken: 0 });
  const opacity = useRef(1);
  const hovered = useRef(false);
  const pick = useRef(0); // 0 resting … 1 fully picked up
  useEffect(() => () => { fadedPieces.delete(piece.id); }, [piece.id]);
  const source = useMemo(() => devModelOverride(piece.type) ?? faction.pieces[piece.type].model, [faction, piece.type]);

  useFrame(({ clock, camera }, dt) => {
    const g = ref.current;
    if (!g) return;
    g.rotation.order = 'YXZ';
    const now = performance.now();

    // Battle poses (Phase 0 finisher timelines) take over both participants while a battle plays.
    const a = useFinisher.getState().active;
    const inFinisher = !!a && (piece.id === a.attackerId || piece.id === a.victimId);
    const dragging = dragRef.current?.id === piece.id;

    let state: MotionState = 'dormant';
    let planAwaken = 0;
    let x: number, y = 0, z: number, yaw = rest;
    let pitch = 0, roll = 0, scaleY = 1;
    const sample = piece.motion && piece.motionAt !== undefined ? sampleMove(piece.motion, now - piece.motionAt) : null;
    if (sample) {
      [x, y, z] = sample.pos;
      yaw = sample.yaw;
      state = sample.state;
      planAwaken = sample.awaken;
      // Rigid-body gait (ADR-029): sway, lean, hop and footfall squash, driven by distance so it never slides.
      if (state === 'walk' || state === 'run' || state === 'gallop') {
        const gp = gaitPose(piece.type, sample.distance, piece.motion!.length);
        y += gp.lift; pitch = gp.pitch; roll = gp.roll; yaw += gp.twist; scaleY = gp.scaleY;
      }
    } else {
      [x, z] = toXZ(piece.square);
    }

    // Material: plan awaken while performing, battles fully awake, selection flickers (09 §4).
    let target = inFinisher || dragging ? 1 : planAwaken;
    const resting = !sample || sample.done;
    if (inCheck && resting) {
      target = Math.max(target, 0.45); // stirs awake under threat
      yaw = rest + Math.sin(clock.elapsedTime * 1.3) * 0.45 * Math.min(1, awaken.current * 2); // looks around
    }
    if (selected && !dragging) target = 0.55 + 0.25 * Math.sin(clock.elapsedTime * 9) * Math.sin(clock.elapsedTime * 3.7);
    const rate = target > awaken.current ? 1 / 0.6 : 1 / 0.5;
    const step = sample && !sample.done ? 1 : rate * dt * (selected ? 4 : 1); // performances set awaken exactly
    awaken.current += Math.sign(target - awaken.current) * Math.min(Math.abs(target - awaken.current), step);
    // Owner request: no glowing energy on the piece being played. Awaken still drives clips and state.
    mats.setAwaken(AWAKEN_GLOW ? awaken.current : 0);
    live.current.state = sample && !sample.done ? state : awaken.current > 0.3 ? 'idle' : 'dormant';
    live.current.awaken = awaken.current;

    // Promotion swap: pawn until arrival, then the new piece rises out of a rune pillar.
    const arrived = !sample || now - piece.motionAt! >= piece.motion!.t.arrive;
    const want = before && !arrived ? 'before' : 'after';
    const mg = modelGroups.current;
    if (mg.before) mg.before.visible = want === 'before';
    if (mg.after) mg.after.visible = want === 'after';
    const pl = pillar.current;
    if (pl) {
      const since = before && sample ? now - (piece.motionAt! + piece.motion!.t.arrive) : -1;
      pl.visible = since > -150 && since < 700;
      if (pl.visible) {
        const u = Math.max(0, since + 150) / 850;
        pl.scale.set(1 - u * 0.4, 0.4 + u * 1.2, 1 - u * 0.4);
        (pl.material as MeshBasicMaterial).opacity = 0.75 * Math.sin(Math.PI * u);
      }
    }

    // Occlusion: bystanders between the battle camera and the fight fade out of the way (02 §3).
    let fadeTo = 1;
    if (a && !inFinisher && !piece.dying) {
      const at = attackerPose(a.plan, finisherTime(a)).pos;
      const cam = camera.position;
      const focus: Vec3[] = [[at[0], FOCUS_Y, at[2]], [a.plan.victim[0], FOCUS_Y, a.plan.victim[2]]];
      if (occludes([cam.x, cam.y, cam.z], focus, { x, z, radius: OCCLUDER_RADIUS, height: faction.pieces[piece.type].height })) fadeTo = OCCLUDED_OPACITY;
    }
    if (opacity.current !== fadeTo) {
      const o = opacity.current;
      opacity.current = o + Math.sign(fadeTo - o) * Math.min(Math.abs(fadeTo - o), dt / FADE_S);
      for (const grp of [mg.before, mg.after]) if (grp) setGroupOpacity(grp, opacity.current);
      if (opacity.current < 1) fadedPieces.add(piece.id); else fadedPieces.delete(piece.id);
    }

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
    const d = dragRef.current;
    if (d && d.id === piece.id) {
      g.position.set(d.point.x, 0.3, d.point.z);
      g.rotation.set(0, rest, 0);
      return;
    }
    // A selected piece stays picked up so its symbol badge shows underneath (ADR-028).
    const lift = selected ? SELECT_H + Math.sin(clock.elapsedTime * 3) * 0.03 : 0;
    const float = piece.type === 'b' ? FLOAT * awaken.current : 0;
    // Hovering a piece you may move picks it up off its square; it settles back when the pointer leaves.
    const wantPick = hovered.current && resting && canPick(piece) ? 1 : 0;
    pick.current += Math.sign(wantPick - pick.current) * Math.min(Math.abs(wantPick - pick.current), dt * PICK_RATE);
    const p = pick.current * pick.current * (3 - 2 * pick.current); // smoothstep
    const sway = p * Math.sin(clock.elapsedTime * 2.2) * 0.02;
    g.position.set(x, y + Math.max(lift, p * PICK_H) + float, z);
    g.rotation.set(pitch - p * PICK_TILT, yaw + sway, roll);
    g.scale.set(1, scaleY, 1);
    // Alive at rest (ADR-028): a slow breath and a faint look-around, each piece on its own phase.
    if (resting) {
      const t = clock.elapsedTime + phase;
      g.scale.set(1, 1 + Math.sin(t * 1.7) * BREATH, 1);
      g.rotation.y += Math.sin(t * 0.37) * LOOK;
    }
  });

  const renderModel = (m: typeof model) =>
    SLOTS.map((slot) => {
      const geo = m.geometry[slot];
      return geo ? <mesh key={slot} geometry={geo} material={mats.bySlot[slot]} castShadow={slot !== 'glow'} receiveShadow={slot !== 'glow'} /> : null;
    });

  return (
    <group
      ref={ref}
      rotation-order="YXZ"
      name={`character:${piece.id}`}
      onPointerDown={onPointerDown}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      onPointerOver={(e) => { e.stopPropagation(); hovered.current = true; if (canPick(piece)) document.body.style.cursor = 'grab'; }}
      onPointerOut={() => { hovered.current = false; document.body.style.cursor = ''; }}
    >
      <group ref={(g) => { modelGroups.current.after = g; }}>
        <ModelOrPlaceholder source={source} height={faction.pieces[piece.type].height} uniforms={mats.uniforms} live={live} placeholder={renderModel(model)} />
      </group>
      {before && <group ref={(g) => { modelGroups.current.before = g; }} visible={false}>{renderModel(before)}</group>}
      {attacking && <Weapon type={piece.type} emblem={faction.emblem} height={faction.pieces[piece.type].height} rune={faction.palette.rune} />}
      {before && (
        <mesh ref={pillar} position={[0, 0.8, 0]} visible={false}>
          <cylinderGeometry args={[0.32, 0.4, 1.6, 24, 1, true]} />
          <meshBasicMaterial color={faction.palette.rune} transparent opacity={0} depthWrite={false} toneMapped={false} side={2} />
        </mesh>
      )}
      {(Object.keys(model.sockets) as SocketName[]).map((n) => <object3D key={n} name={n} position={model.sockets[n]} />)}
    </group>
  );
}

/** A piece the player may pick up now: their colour, their turn (not the AI's), live position, game running. */
function canPick(piece: LivePiece) {
  const s = useGame.getState();
  if (piece.dying || s.over || s.viewPly !== null || s.game.turn !== piece.color) return false;
  return !(s.ai && s.ai.color === piece.color);
}
