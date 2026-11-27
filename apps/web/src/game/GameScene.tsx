'use client';

/**
 * Game scene: composes the Board Manager, Character Manager, Camera Controller and combat FX,
 * driven by the game store (chess-core events). Owns pointer input (click and drag-to-move).
 */
import { Canvas, type ThreeEvent } from '@react-three/fiber';
import { OrbitControls, Stats } from '@react-three/drei';
import { useEffect, useMemo, useRef, useState, type ComponentRef, type RefObject } from 'react';
import type { Square } from '@chess-realms/chess-core';
import { useFinisher } from '@/game/combat/finisherStore';
import { useBlackAtBottom, useGame } from '@/game/state/gameStore';
import { piecesFromFen, worldToSquare, type LivePiece } from '@/game/state/pieces';
import { Board } from '@/game/board/BoardManager';
import { useSettings } from '@/game/state/settingsStore';
import { FACTIONS } from '@chess-realms/factions';
import { Characters, type Drag } from '@/game/characters/CharacterManager';
import { CameraController } from '@/game/camera/CameraController';
import { useCamera } from '@/game/camera/cameraStore';
import { CameraPresets } from '@/ui/CameraPresets';
import { CameraRig, FinisherDirector, ImpactFX } from '@/game/combat/FinisherFX';
import { FinisherOverlay } from '@/ui/FinisherOverlay';
import { Hall } from '@/game/environment/Hall';
import { TurnLight } from '@/game/environment/TurnLight';

export function GameScene({ attract = false }: { attract?: boolean }) {
  const pieces = useGame((s) => s.pieces);
  const selected = useGame((s) => s.selected);
  const viewPly = useGame((s) => s.viewPly);
  const denied = useGame((s) => s.denied);
  const rev = useGame((s) => s.rev);
  const game = useGame((s) => s.game);
  const bottomBlack = useBlackAtBottom();
  const graphics = useSettings((s) => s.graphics);
  const playing = useFinisher((s) => s.active !== null);
  const fromBlack = useCamera((s) => s.fromBlack);

  const dragRef = useRef<Drag | null>(null);
  const [dragging, setDragging] = useState(false);
  const controlsRef = useRef<ComponentRef<typeof OrbitControls>>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const showStats = useMemo(() => typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('stats'), []);

  const shown = useMemo(() => (viewPly === null ? pieces : piecesFromFen(game.fenAt(viewPly))), [pieces, viewPly, game, rev]);
  const { moves, captures } = useMemo(() => {
    const legal = selected ? game.legalMoves(selected) : [];
    const uniq = (xs: Square[]) => [...new Set(xs)];
    return { moves: uniq(legal.filter((m) => !m.capture).map((m) => m.to)), captures: uniq(legal.filter((m) => m.capture).map((m) => m.to)) };
  }, [game, selected, rev]);
  const mapping = useSettings((s) => s.factionMapping);
  const colorBlind = useSettings((s) => s.colorBlind);
  const south = FACTIONS[mapping.w];
  const north = FACTIONS[mapping.b];
  const selectedPiece = useMemo(() => {
    const p = selected ? shown.find((q) => q.square === selected && !q.dying) : undefined;
    return p ? { type: p.type, emblem: (p.color === 'w' ? south : north).emblem } : null;
  }, [selected, shown, south, north]);
  const lastMove = useMemo(() => {
    if (viewPly === null) return game.lastMove();
    const m = game.moves()[viewPly - 1];
    return m ? { from: m.from, to: m.to } : null;
  }, [game, viewPly, rev]);
  const checkSq = viewPly === null ? game.checkSquare() : null;
  const over = useGame((s) => s.over);
  /** The half of the side to move is lit brighter (owner request); none in the menu, in review or after the game. */
  const turn = !attract && viewPly === null && !over ? game.turn : null;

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
    if (!d.moved || !sq || sq === d.from) return;
    const g = useGame.getState();
    if (!g.attempt(d.from, sq)) g.deny(sq);
    else if (!useFinisher.getState().active) useGame.getState().skipMotion(); // carried by hand: no replayed walk
  }

  const clickSquare = (sq: Square) => useGame.getState().clickSquare(sq);

  return (
    <div className="lc-stage" ref={stageRef}>
      <Canvas
        key={graphics === 'low' ? 'noshadow' : 'shadow'}
        shadows={graphics === 'low' ? false : 'percentage'}
        dpr={graphics === 'low' ? 1 : graphics === 'medium' ? [1, 1.5] : [1, 2]}
        camera={{ position: [0, 9, 9], fov: 42 }}
      >
        <color attach="background" args={['#0f0d14']} />
        <fog attach="fog" args={['#0f0d14', 26, 62]} />
        {/* Same light on both halves (owner request): high overhead key (shadows fall short), soft fill. */}
        {/* Even ambient light over the whole hall so neither army sits in shadow (owner request). */}
        <ambientLight intensity={0.85} color="#fff6ea" />
        <hemisphereLight args={['#f6efe4', '#5a5046', 1.7]} />
        <directionalLight position={[3, 12, 1]} intensity={2.1} color="#ffe6c4" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004}
          shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={7} shadow-camera-bottom={-7} />
        <directionalLight position={[-6, 9, 0]} intensity={0.6} color="#fff4e6" />
        {/* Low front fills from both ends so faces and fronts of both armies read clearly (ADR-028). */}
        <directionalLight position={[0, 5, 10]} intensity={0.8} color="#fff6ea" />
        <directionalLight position={[0, 5, -10]} intensity={0.8} color="#fff6ea" />
        <TurnLight turn={turn} />
        <Hall lights={graphics !== 'low'} />
        <Board south={south} north={north} selected={selected} selectedPiece={selectedPiece} moves={moves} captures={captures} lastMove={lastMove} checkSq={checkSq}
          labelsFlipped={fromBlack} colorBlind={colorBlind} onSquare={clickSquare} denied={denied} />
        <Characters pieces={shown} selected={selected} dragRef={dragRef} onPointerDown={startDrag} onClick={clickSquare} checkSq={checkSq} />
        {dragging && (
          <mesh position={[0, 0.05, 0]} rotation-x={-Math.PI / 2} onPointerMove={dragMove} onPointerUp={endDrag}>
            <planeGeometry args={[40, 40]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        )}
        <FinisherDirector />
        <CameraRig />
        <ImpactFX />
        <CameraController blackBottom={bottomBlack} controlsRef={controlsRef} enabled={!playing && !attract} attract={attract} />
        {/* Performance meter: hidden for players; add ?stats to the URL to show it (owner request). */}
        {!attract && showStats && <Stats className="lc-stats" parent={stageRef as RefObject<HTMLElement>} />}
      </Canvas>
      {!attract && <FinisherOverlay />}
      {!attract && <CameraPresets />}
      {!attract && <div className="lc-placeholder-tag" title="Characters and textures are temporary placeholders, not final art">Placeholder art</div>}
    </div>
  );
}
