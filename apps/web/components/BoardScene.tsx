'use client';

/**
 * 3D board with procedural placeholder pieces, driven by the game store (chess-core events).
 * Real AI-generated models replace PieceMesh in Phase 2 (ADR-008).
 */
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { OrbitControls, Stats } from '@react-three/drei';
import { useEffect, useMemo, useRef, useState, type ComponentRef, type RefObject } from 'react';
import { CanvasTexture, SRGBColorSpace, Spherical, Vector3, type Group } from 'three';
import type { PieceType, Square } from '@living-chess/chess-core';
import { attackerPose, squareToWorld, victimPose } from '@living-chess/animation';
import { finisherTime, useFinisher } from '@/lib/finisherStore';
import { blackAtBottom, useGame } from '@/lib/gameStore';
import { piecesFromFen, worldToSquare, type LivePiece } from '@/lib/pieces';
import { CameraRig, FinisherDirector, ImpactFX, TEAM_COLOR } from './FinisherFX';
import { FinisherOverlay } from './FinisherOverlay';

const FILES = 'abcdefgh';
const MOVE_MS = 450;
const toXZ = (s: Square): [number, number] => { const [x, , z] = squareToWorld(s); return [x, z]; };

type Drag = { id: string; from: Square; point: Vector3; moved: boolean };

export function BoardScene() {
  const pieces = useGame((s) => s.pieces);
  const selected = useGame((s) => s.selected);
  const viewPly = useGame((s) => s.viewPly);
  const rev = useGame((s) => s.rev);
  const game = useGame((s) => s.game);
  const bottomBlack = useGame(blackAtBottom);
  const playing = useFinisher((s) => s.active !== null);

  const dragRef = useRef<Drag | null>(null);
  const [dragging, setDragging] = useState(false);
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const shown = useMemo(() => (viewPly === null ? pieces : piecesFromFen(game.fenAt(viewPly))), [pieces, viewPly, game, rev]);
  const targets = useMemo(() => (selected ? game.legalMoves(selected).map((m) => m.to) : []), [game, selected, rev]);
  const lastMove = useMemo(() => {
    if (viewPly === null) return game.lastMove();
    const m = game.moves()[viewPly - 1];
    return m ? { from: m.from, to: m.to } : null;
  }, [game, viewPly, rev]);
  const checkSq = viewPly === null ? game.checkSquare() : null;

  // A drag released outside the canvas is cancelled.
  useEffect(() => {
    const cancel = () => {
      if (!dragRef.current) return;
      dragRef.current = null;
      setDragging(false);
      if (controlsRef.current) controlsRef.current.enabled = true;
    };
    window.addEventListener('pointerup', cancel);
    return () => window.removeEventListener('pointerup', cancel);
  }, []);

  function startDrag(p: LivePiece, e: ThreeEvent<PointerEvent>) {
    const s = useGame.getState();
    if (p.dying || p.color !== s.game.turn || s.over || s.viewPly !== null || useFinisher.getState().active) return;
    e.stopPropagation();
    s.select(p.square);
    dragRef.current = { id: p.id, from: p.square, point: e.point.clone(), moved: false };
    if (controlsRef.current) controlsRef.current.enabled = false;
    setDragging(true);
  }

  function dragMove(e: ThreeEvent<PointerEvent>) {
    const d = dragRef.current;
    if (!d) return;
    d.point.copy(e.point);
    if (worldToSquare(e.point.x, e.point.z) !== d.from) d.moved = true;
  }

  function endDrag(e: ThreeEvent<PointerEvent>) {
    const d = dragRef.current;
    if (!d) return;
    e.stopPropagation();
    dragRef.current = null;
    setDragging(false);
    if (controlsRef.current) controlsRef.current.enabled = true;
    const sq = worldToSquare(e.point.x, e.point.z);
    if (d.moved && sq && sq !== d.from) useGame.getState().attempt(d.from, sq);
  }

  const clickSquare = (sq: Square) => useGame.getState().clickSquare(sq);

  return (
    <div className="lc-stage" ref={stageRef}>
      <Canvas shadows="percentage" camera={{ position: [0, 9, 9], fov: 42 }}>
        <color attach="background" args={['#15121b']} />
        <ambientLight intensity={0.45} />
        <directionalLight position={[5, 10, 4]} intensity={1.6} castShadow shadow-mapSize={[2048, 2048]} />
        <pointLight position={[-6, 4, -6]} intensity={30} color="#a58bff" />
        <Board selected={selected} targets={targets} lastMove={lastMove} checkSq={checkSq} labelsFlipped={bottomBlack} onSquare={clickSquare} />
        {shown.map((p) => (
          <PieceMesh
            key={p.id}
            piece={p}
            selected={p.square === selected && !p.dying}
            dragRef={dragRef}
            onPointerDown={(e) => startDrag(p, e)}
            onClick={() => clickSquare(p.square)}
          />
        ))}
        {dragging && (
          <mesh position={[0, 0.05, 0]} rotation-x={-Math.PI / 2} onPointerMove={dragMove} onPointerUp={endDrag}>
            <planeGeometry args={[40, 40]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        )}
        <FinisherDirector />
        <CameraRig />
        <CameraTurn blackBottom={bottomBlack} />
        <ImpactFX />
        {!playing && <OrbitControls ref={controlsRef} enablePan={false} minDistance={7} maxDistance={26} maxPolarAngle={1.25} />}
        <FitCamera />
        <Stats className="lc-stats" parent={stageRef as RefObject<HTMLElement>} />
      </Canvas>
      <FinisherOverlay />
    </div>
  );
}

/** Keeps the whole board in view when the stage is narrow (side panel, phones): only the distance changes. */
function FitCamera() {
  const camera = useThree((s) => s.camera);
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height));
  useEffect(() => {
    camera.position.setLength(12.7 * Math.max(1, 1.3 / aspect));
    camera.lookAt(0, 0, 0);
  }, [aspect, camera]);
  return null;
}

/** Swings the camera to the other side of the board when the bottom side changes (flip / auto-rotate). */
function CameraTurn({ blackBottom }: { blackBottom: boolean }) {
  const camera = useThree((s) => s.camera);
  const anim = useRef<{ from: number; to: number; t0: number } | null>(null);
  const shownSide = useRef(blackBottom);
  const sph = useMemo(() => new Spherical(), []);

  useFrame(() => {
    if (useFinisher.getState().active) return; // the finisher camera owns the view
    if (shownSide.current !== blackBottom && !anim.current) {
      sph.setFromVector3(camera.position);
      anim.current = { from: sph.theta, to: sph.theta + Math.PI, t0: performance.now() };
      shownSide.current = blackBottom;
    }
    const a = anim.current;
    if (!a) return;
    const t = Math.min(1, (performance.now() - a.t0) / 800);
    const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
    sph.setFromVector3(camera.position);
    sph.theta = a.from + (a.to - a.from) * e;
    camera.position.setFromSpherical(sph);
    camera.lookAt(0, 0, 0);
    if (t >= 1) anim.current = null;
  });
  return null;
}

function Board(props: {
  selected: Square | null; targets: Square[]; lastMove: { from: Square; to: Square } | null;
  checkSq: Square | null; labelsFlipped: boolean; onSquare: (s: Square) => void;
}) {
  const { selected, targets, lastMove, checkSq, labelsFlipped, onSquare } = props;
  const squares = useMemo(() => {
    const out: { sq: Square; light: boolean }[] = [];
    for (let r = 1; r <= 8; r++) for (let f = 0; f < 8; f++) out.push({ sq: `${FILES[f]}${r}` as Square, light: (f + r) % 2 === 1 });
    return out;
  }, []);
  return (
    <group>
      <mesh position={[0, -0.16, 0]} receiveShadow>
        <boxGeometry args={[9, 0.3, 9]} />
        <meshStandardMaterial color="#2b2233" />
      </mesh>
      <Coordinates flipped={labelsFlipped} />
      {squares.map(({ sq, light }) => {
        const [x, z] = toXZ(sq);
        const isLast = lastMove && (lastMove.from === sq || lastMove.to === sq);
        const base = sq === selected ? '#e2b04a' : isLast ? (light ? '#d8c26a' : '#9a8240') : light ? '#cfb88f' : '#6c5745';
        return (
          <group key={sq} position={[x, 0, z]}>
            <mesh receiveShadow onClick={(e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); onSquare(sq); }}>
              <boxGeometry args={[1, 0.04, 1]} />
              <meshStandardMaterial color={base} emissive={sq === checkSq ? '#ff2a1a' : '#000000'} emissiveIntensity={sq === checkSq ? 0.9 : 0} />
            </mesh>
            {targets.includes(sq) && (
              <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.16, 24]} />
                <meshBasicMaterial color="#e2b04a" transparent opacity={0.85} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}

/** Text texture drawn once on a canvas (no font download needed). */
function useLabelTexture(text: string) {
  return useMemo(() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#d9c39a';
    ctx.font = '600 92px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 64, 70);
    const tex = new CanvasTexture(c);
    tex.colorSpace = SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }, [text]);
}

function Label({ text, x, z, flipped }: { text: string; x: number; z: number; flipped: boolean }) {
  const map = useLabelTexture(text);
  return (
    <mesh position={[x, 0.001, z]} rotation={[-Math.PI / 2, 0, flipped ? Math.PI : 0]}>
      <planeGeometry args={[0.34, 0.34]} />
      <meshBasicMaterial map={map} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/** a–h along the near and far edges, 1–8 along both sides; readable from whichever side is at the bottom. */
function Coordinates({ flipped }: { flipped: boolean }) {
  const edge = 4.25;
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

function PieceMesh(props: {
  piece: LivePiece; selected: boolean; dragRef: RefObject<Drag | null>;
  onPointerDown: (e: ThreeEvent<PointerEvent>) => void; onClick: () => void;
}) {
  const { piece, selected, dragRef, onPointerDown, onClick } = props;
  const ref = useRef<Group>(null);
  const white = piece.color === 'w';
  // Pieces face the enemy: local +z is "forward" (the knight's head).
  const restYaw = white ? Math.PI : 0;
  const mat = <meshStandardMaterial color={TEAM_COLOR[piece.color]} emissive={white ? '#5a3d0c' : '#3b2a7a'} emissiveIntensity={selected ? 0.9 : 0.25} roughness={0.55} />;

  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    g.rotation.order = 'YXZ';

    const a = useFinisher.getState().active;
    if (a && (piece.id === a.attackerId || piece.id === a.victimId)) {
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
      g.position.set(d.point.x, 0.45, d.point.z);
      return;
    }

    const t = Math.min(1, (performance.now() - piece.movedAt) / MOVE_MS);
    const e = t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
    const [fx, fz] = toXZ(piece.from);
    const [tx, tz] = toXZ(piece.square);
    g.position.x = fx + (tx - fx) * e;
    g.position.z = fz + (tz - fz) * e;
    const hop = piece.type === 'n' ? Math.sin(Math.PI * t) * 1.1 : 0;
    const idle = selected ? Math.sin(clock.elapsedTime * 6) * 0.05 + 0.1 : 0;
    g.position.y = hop + idle;
  });

  return (
    <group ref={ref} onPointerDown={onPointerDown} onClick={(e) => { e.stopPropagation(); onClick(); }}>
      <mesh position={[0, 0.08, 0]} castShadow>
        <cylinderGeometry args={[0.34, 0.38, 0.16, 24]} />
        {mat}
      </mesh>
      <Body type={piece.type} mat={mat} />
    </group>
  );
}

function Body({ type, mat }: { type: PieceType; mat: React.ReactElement }) {
  switch (type) {
    case 'p':
      return (<>
        <mesh position={[0, 0.38, 0]} castShadow><cylinderGeometry args={[0.13, 0.22, 0.45, 16]} />{mat}</mesh>
        <mesh position={[0, 0.7, 0]} castShadow><sphereGeometry args={[0.17, 20, 16]} />{mat}</mesh>
      </>);
    case 'r':
      return (<>
        <mesh position={[0, 0.5, 0]} castShadow><cylinderGeometry args={[0.24, 0.3, 0.7, 20]} />{mat}</mesh>
        <mesh position={[0, 0.92, 0]} castShadow><cylinderGeometry args={[0.32, 0.28, 0.18, 8]} />{mat}</mesh>
      </>);
    case 'n':
      return (<>
        <mesh position={[0, 0.45, 0]} castShadow><cylinderGeometry args={[0.18, 0.28, 0.55, 16]} />{mat}</mesh>
        <mesh position={[0, 0.85, 0.1]} rotation={[0.6, 0, 0]} castShadow><boxGeometry args={[0.22, 0.5, 0.3]} />{mat}</mesh>
        <mesh position={[0, 0.95, 0.32]} rotation={[1.2, 0, 0]} castShadow><boxGeometry args={[0.18, 0.32, 0.18]} />{mat}</mesh>
      </>);
    case 'b':
      return (<>
        <mesh position={[0, 0.55, 0]} castShadow><coneGeometry args={[0.26, 0.85, 20]} />{mat}</mesh>
        <mesh position={[0, 1.02, 0]} castShadow><sphereGeometry args={[0.11, 16, 12]} />{mat}</mesh>
      </>);
    case 'q':
      return (<>
        <mesh position={[0, 0.6, 0]} castShadow><cylinderGeometry args={[0.16, 0.3, 0.9, 20]} />{mat}</mesh>
        <mesh position={[0, 1.12, 0]} castShadow><torusGeometry args={[0.16, 0.05, 8, 16]} />{mat}</mesh>
        <mesh position={[0, 1.15, 0]} castShadow><sphereGeometry args={[0.1, 16, 12]} />{mat}</mesh>
      </>);
    case 'k':
      return (<>
        <mesh position={[0, 0.65, 0]} castShadow><cylinderGeometry args={[0.18, 0.32, 1.0, 20]} />{mat}</mesh>
        <mesh position={[0, 1.3, 0]} castShadow><boxGeometry args={[0.08, 0.34, 0.08]} />{mat}</mesh>
        <mesh position={[0, 1.34, 0]} castShadow><boxGeometry args={[0.24, 0.08, 0.08]} />{mat}</mesh>
      </>);
  }
}
