/**
 * Audio director (ADR-033): watches the game, settings and finisher stores and plays sounds in step with
 * the presentation. Footsteps follow each piece's sampled walk distance, battle beats follow the finisher
 * timeline, ticks follow the clocks. Gameplay never waits for audio (CLAUDE.md rule 6).
 *
 * The AudioContext is created on the first user gesture (browser autoplay rules).
 */
import { sampleMove } from '@chess-realms/animation';
import type { Color } from '@chess-realms/chess-core';
import { finisherTime, useFinisher } from '@/game/combat/finisherStore';
import { useCamera } from '@/game/camera/cameraStore';
import { useGame } from '@/game/state/gameStore';
import { arrivalTime } from '@/game/state/pieces';
import { useSettings, type VolumeChannel } from '@/game/state/settingsStore';
import { footstepsBetween, panForSquare, stingerFor, tickCue } from './cues';
import { AudioEngine } from './synth';

let engine: AudioEngine | null = null;

/** Dev/E2E handle: the engine once unlocked (null before the first gesture or without Web Audio). */
export const audioEngine = () => engine;

export function startAudio(): () => void {
  if (typeof window === 'undefined') return () => {};
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return () => {};

  const applyVolumes = () => {
    if (!engine) return;
    const v = useSettings.getState().volumes;
    (['master', 'sfx', 'ambience', 'music'] as VolumeChannel[]).forEach((b) => engine!.setVolume(b, v[b]));
  };

  const unlock = () => {
    if (!engine) {
      engine = new AudioEngine(new Ctx());
      applyVolumes();
      engine.startAmbient();
    }
    if (engine.ctx.state === 'suspended' && !document.hidden) void engine.ctx.resume();
  };
  const gestures = ['pointerdown', 'keydown'] as const;
  gestures.forEach((g) => window.addEventListener(g, unlock, { passive: true }));

  const onVisibility = () => {
    if (!engine) return;
    if (document.hidden) void engine.ctx.suspend(); else void engine.ctx.resume();
  };
  document.addEventListener('visibilitychange', onVisibility);

  const unsubSettings = useSettings.subscribe((s, prev) => { if (s.volumes !== prev.volumes) applyVolumes(); });

  // ── per-frame cues ──────────────────────────────────────────────────────────
  type Walk = { motionAt: number; dist: number; steps: number; started: boolean; landed: boolean };
  const walks = new Map<string, Walk>();
  let battle: { startedAt: number; windup: boolean; impact: boolean } | null = null;
  const lastClock: Partial<Record<Color, number>> = {};
  let lastOver: unknown = null;
  let lastRev = useGame.getState().rev;
  let lastCount = useGame.getState().pieces.length;
  let raf = 0;

  const frame = () => {
    raf = requestAnimationFrame(frame);
    const e = engine;
    const s = useGame.getState();
    const fromBlack = useCamera.getState().fromBlack;
    const now = performance.now();

    // Moves: footsteps from the sampled walk distance; knights leap and land.
    for (const p of s.pieces) {
      if (!p.motion || p.motionAt === undefined) continue;
      const ms = now - p.motionAt;
      let w = walks.get(p.id);
      if (!w || w.motionAt !== p.motionAt) {
        if (ms > p.motion.t.arrive) continue; // already finished (restored or skipped): stay silent
        w = { motionAt: p.motionAt, dist: 0, steps: 0, started: false, landed: false };
        walks.set(p.id, w);
      }
      if (ms > p.motion.t.total + 100) { walks.delete(p.id); continue; }
      const smp = sampleMove(p.motion, ms);
      const pan = panForSquare(p.square, fromBlack);
      if (!w.started && ms >= p.motion.t.travel) {
        w.started = true;
        e?.awaken(pan);
        if (p.motion.apex > 0) e?.leap(pan);
      }
      if (p.motion.apex > 0 && !w.landed && smp.distance >= p.motion.length * 0.92) { w.landed = true; e?.land(pan); }
      // A skip fast-forwards the walk: play at most one step per frame so it never machine-guns.
      const n = Math.min(1, footstepsBetween(p.type, w.dist, smp.distance));
      if (n > 0 && ms <= p.motion.t.arrive) e?.footstep(p.type, pan, w.steps++);
      w.dist = smp.distance;
    }
    for (const [id] of walks) if (!s.pieces.some((p) => p.id === id)) walks.delete(id);

    // Moves without a walk (2D board / no WebGL) and captures without a battle (battles off).
    if (s.rev !== lastRev) {
      const fresh = s.pieces.some((p) => p.motion && p.motionAt !== undefined && now - p.motionAt < 100);
      const dying = s.pieces.some((p) => p.dying);
      if (s.pieces.length < lastCount && !dying) e?.crumble();
      else if (!fresh && s.game.history.length > 0 && s.viewPly === null) e?.place();
      lastRev = s.rev;
    }
    lastCount = s.pieces.length;

    // Battles: tension → whoosh → impact → crumble, on the finisher timeline.
    const a = useFinisher.getState().active;
    if (a && (!battle || battle.startedAt !== a.startedAt)) {
      battle = { startedAt: a.startedAt, windup: false, impact: false };
      e?.battleStart();
      e?.setDucked(true);
    }
    if (a && battle) {
      const tl = finisherTime(a, now);
      const sp = a.plan.spec;
      if (!battle.windup && tl >= sp.approachEnd) { battle.windup = true; e?.windup((sp.windupEnd - sp.approachEnd) / 1000); }
      if (!battle.impact && tl >= sp.impact) { battle.impact = true; e?.impact(sp.style); e?.crumble(sp.victimDeath === 'launch'); }
    }
    if (!a && battle) { battle = null; e?.setDucked(false); }

    // Clocks: tick for the side whose clock is running.
    if (s.clocks && !s.over && s.game.history.length > 0) {
      const c = s.game.turn;
      const cue = tickCue(lastClock[c], s.clocks[c]);
      if (cue) e?.tick(cue.tock, cue.urgent);
      lastClock.w = s.clocks.w; lastClock.b = s.clocks.b;
    } else { delete lastClock.w; delete lastClock.b; }

    // Game over: one stinger once the result is shown and the final move has arrived.
    const ready = s.over && s.showOver && now >= arrivalTime(s.pieces);
    if (ready && s.over !== lastOver && s.game.history.length > 0) e?.stinger(stingerFor(s.over!, s.ai?.color ?? null));
    if (ready || !s.over) lastOver = s.over;
  };
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    unsubSettings();
    gestures.forEach((g) => window.removeEventListener(g, unlock));
    document.removeEventListener('visibilitychange', onVisibility);
    engine?.stopAmbient();
    void engine?.ctx.close();
    engine = null;
  };
}
