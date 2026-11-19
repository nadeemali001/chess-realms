'use client';

/**
 * GLB character bodies (Phase 2): load a faction manifest model, normalise it to spec (height, feet at the
 * origin, centred on its square), give its materials the living-stone awaken behaviour, and play clips by
 * motion state with cross-fades. Missing or broken files fall back to the placeholder (10 §7 step 6).
 */
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Component, Suspense, useEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react';
import { AnimationMixer, Box3, LoopOnce, LoopRepeat, MeshStandardMaterial, Vector3, type AnimationAction, type Mesh, type Object3D } from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { MotionState } from '@chess-realms/animation';
import type { ClipName, ModelSource } from '@chess-realms/factions';
import { fitToHeight } from './fit';
import { patchLivingStone, type AwakenUniforms } from './stoneMaterial';

export interface LiveState { state: MotionState | 'idle'; awaken: number }

/** Clip to play for a motion state, with fallbacks (a model may not ship every clip). */
const CLIP_FOR: Record<LiveState['state'], ClipName[]> = {
  dormant: ['dormant'],
  awakening: ['awaken', 'idle'],
  idle: ['idle', 'dormant'],
  walk: ['walk', 'idle'],
  run: ['run', 'walk', 'idle'],
  gallop: ['gallop', 'run', 'walk'],
  jump: ['jump', 'gallop', 'run'],
  arrive: ['idle'],
  returnToStone: ['returnToStone', 'idle'],
};
const ONE_SHOT = new Set<ClipName>(['awaken', 'jump', 'attack', 'defend', 'death', 'victory', 'returnToStone']);
const FADE = 0.2;

function GlbBody({ source, height, uniforms, live }: {
  source: Extract<ModelSource, { kind: 'glb' }>; height: number; uniforms: AwakenUniforms; live: RefObject<LiveState>;
}) {
  // Draco off: the decoder would be fetched from a CDN; the asset pipeline ships Meshopt instead (bundled).
  const gltf = useGLTF(source.url, false, true);
  const { scene, fit, materials } = useMemo(() => {
    const scene = cloneSkinned(gltf.scene) as Object3D;
    const materials: MeshStandardMaterial[] = [];
    scene.traverse((o) => {
      const m = o as Mesh;
      if (!m.isMesh) return;
      m.castShadow = m.receiveShadow = true;
      const patch = (mat: unknown) => {
        if (!(mat instanceof MeshStandardMaterial)) return mat;
        const c = patchLivingStone(mat.clone(), uniforms, true, true);
        materials.push(c);
        return c;
      };
      m.material = Array.isArray(m.material) ? m.material.map(patch) as typeof m.material : patch(m.material) as typeof m.material;
    });
    return { scene, materials, fit: fitToHeight(new Box3().setFromObject(scene), height, source.scale) };
  }, [gltf, height, source.scale, uniforms]);
  useEffect(() => () => { for (const m of materials) m.dispose(); }, [materials]);

  const mixer = useMemo(() => new AnimationMixer(scene), [scene]);
  const actions = useMemo(() => {
    const byName = new Map(gltf.animations.map((c) => [c.name, c]));
    const out = new Map<ClipName, AnimationAction>();
    for (const name of Object.keys(CLIP_FOR).flatMap((k) => CLIP_FOR[k as LiveState['state']])) {
      const clip = byName.get(source.clips?.[name] ?? name);
      if (clip && !out.has(name)) {
        const a = mixer.clipAction(clip);
        if (ONE_SHOT.has(name)) { a.setLoop(LoopOnce, 1); a.clampWhenFinished = true; } else a.setLoop(LoopRepeat, Infinity);
        out.set(name, a);
      }
    }
    return out;
  }, [gltf, mixer, source.clips]);
  useEffect(() => () => { mixer.stopAllAction(); }, [mixer]);

  const current = useRef<ClipName | null>(null);
  useFrame((_, dt) => {
    const l = live.current;
    if (!l) return;
    const want = CLIP_FOR[l.state].find((n) => actions.has(n)) ?? null;
    if (want !== current.current) {
      const prev = current.current ? actions.get(current.current) : undefined;
      const next = want ? actions.get(want) : undefined;
      if (next) { next.reset().play(); if (prev) next.crossFadeFrom(prev, FADE, false); }
      else prev?.fadeOut(FADE);
      current.current = want;
    }
    // Perf budget (02 §5): dormant statues are frozen poses; only awake characters tick their mixer.
    if (l.awaken > 0.01 || l.state !== 'dormant') mixer.update(dt);
  });

  return (
    <group position={fit.offset} scale={fit.scale}>
      <primitive object={scene} />
    </group>
  );
}

class ModelBoundary extends Component<{ url: string; fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(err: unknown) { console.warn(`[characters] ${this.props.url} failed to load; using the placeholder.`, err); }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

/** A manifest GLB with the placeholder shown while loading and if loading fails. */
export function ModelOrPlaceholder({ source, height, uniforms, live, placeholder }: {
  source: ModelSource; height: number; uniforms: AwakenUniforms; live: RefObject<LiveState>; placeholder: ReactNode;
}) {
  if (source.kind !== 'glb') return <>{placeholder}</>;
  return (
    <ModelBoundary url={source.url} fallback={placeholder}>
      <Suspense fallback={placeholder}>
        <GlbBody source={source} height={height} uniforms={uniforms} live={live} />
      </Suspense>
    </ModelBoundary>
  );
}

/**
 * Dev-only override for testing models before they are registered in a manifest:
 * `?glb=p:/assets/dev/test-statue.glb,n:/assets/x.glb` applies to both factions.
 */
export function devModelOverride(type: string): ModelSource | null {
  if (process.env.NODE_ENV === 'production' || typeof window === 'undefined') return null;
  const spec = new URLSearchParams(window.location.search).get('glb');
  const hit = spec?.split(',').map((p) => p.split(':')).find(([t]) => t === type);
  return hit?.[1] ? { kind: 'glb', url: hit.slice(1).join(':') } : null;
}
