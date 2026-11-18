'use client';

/**
 * Camera Controller (02-ARCHITECTURE §3): player orbit/zoom with limits, presets White / Black / Top / Free
 * with smooth 0.8 s transitions, fit-to-viewport, auto-turn to the side to move. Keys: 1–4 presets, R reset.
 * The finisher camera (CameraRig in combat/FinisherFX) takes over while a finisher plays.
 */
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type ComponentRef, type RefObject } from 'react';
import { Spherical } from 'three';
import { useFinisher } from '@/game/combat/finisherStore';
import { useCamera } from './cameraStore';
import { LIMITS, PRESETS, TRANSITION_MS, fitRadius, lerpPose, presetPose, viewFromBlack, type Pose } from './presets';

type Controls = ComponentRef<typeof OrbitControls>;

export function CameraController({ blackBottom, controlsRef, enabled, attract = false }: {
  blackBottom: boolean; controlsRef: RefObject<Controls | null>; enabled: boolean;
  /** Main-menu mode: slow orbit around the dormant board. */
  attract?: boolean;
}) {
  const camera = useThree((s) => s.camera);
  const aspect = useThree((s) => s.size.width / Math.max(1, s.size.height));
  const preset = useCamera((s) => s.preset);
  const seq = useCamera((s) => s.seq);
  const sph = useMemo(() => new Spherical(), []);
  const anim = useRef<{ from: Pose; to: Pose; t0: number } | null>(null);
  const first = useRef(true);

  const poseNow = (): Pose => { sph.setFromVector3(camera.position); return { radius: sph.radius, phi: sph.phi, theta: sph.theta }; };
  const apply = (p: Pose) => {
    sph.set(p.radius, p.phi, p.theta);
    camera.position.setFromSpherical(sph);
    camera.lookAt(0, 0, 0);
    controlsRef.current?.target.set(0, 0, 0);
  };

  // The side to move / flip decides White vs Black view (auto-turn); Top keeps Top but turns with it.
  const side = useRef(blackBottom);
  useEffect(() => {
    if (side.current === blackBottom) return;
    side.current = blackBottom;
    const p = useCamera.getState().preset;
    useCamera.getState().setPreset(p === 'top' ? 'top' : blackBottom ? 'black' : 'white');
  }, [blackBottom]);

  // Start a transition whenever a preset is requested or the viewport changes shape.
  useEffect(() => {
    if (preset === 'free') {
      // Free keeps the current angle but still re-fits the distance when the viewport changes.
      const now = poseNow();
      const fit = presetPose('white', aspect, false).radius;
      if (now.radius < fit * 0.6 || first.current) anim.current = { from: now, to: { ...now, radius: fit }, t0: performance.now() };
      return;
    }
    const to = presetPose(preset, aspect, side.current);
    if (first.current) { first.current = false; apply(to); return; }
    anim.current = { from: poseNow(), to, t0: performance.now() };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset, seq, aspect]);

  // Leaving the menu: glide back to the side to move.
  const wasAttract = useRef(attract);
  useEffect(() => {
    if (wasAttract.current && !attract) useCamera.getState().setPreset(side.current ? 'black' : 'white');
    wasAttract.current = attract;
  }, [attract]);

  useFrame((_, dt) => {
    if (useFinisher.getState().active) { anim.current = null; return; } // finisher camera owns the view
    if (attract) {
      anim.current = null;
      const p = poseNow();
      apply({ radius: fitRadius('white', aspect) * 1.05, phi: p.phi + (0.95 - p.phi) * Math.min(1, dt), theta: p.theta + dt * 0.06 });
      return;
    }
    const a = anim.current;
    if (a) {
      const t = (performance.now() - a.t0) / TRANSITION_MS;
      apply(lerpPose(a.from, a.to, t));
      if (t >= 1) anim.current = null;
    }
    useCamera.getState().setFromBlack(viewFromBlack(poseNow().theta));
  });

  // Keyboard: 1–4 presets, R resets to the side to move.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey || (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      if (document.querySelector('.lc-modal, .lc-menu')) return; // menus own the keyboard
      const i = ['1', '2', '3', '4'].indexOf(e.key);
      if (i >= 0) useCamera.getState().setPreset(PRESETS[i]!);
      else if (e.key === 'r' || e.key === 'R') useCamera.getState().setPreset(side.current ? 'black' : 'white');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!enabled) return null;
  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={false}
      minDistance={LIMITS.minDistance}
      maxDistance={LIMITS.maxDistance}
      minPolarAngle={LIMITS.minPolar}
      maxPolarAngle={LIMITS.maxPolar}
      enableDamping={false}
      onStart={() => { anim.current = null; useCamera.getState().markFree(); }}
    />
  );
}
