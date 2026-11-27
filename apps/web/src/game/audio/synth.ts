/**
 * Audio Manager (02-ARCHITECTURE §3, ADR-033): every sound is synthesised with the Web Audio API — no
 * sample files, so nothing to license and nothing for Git LFS. Placeholder-grade sound design; recorded
 * or commissioned audio can replace each voice later behind the same method names.
 *
 * Buses: sfx, ambience and music feed master; their levels come from Settings → Volume.
 * Presentation only (CLAUDE.md rule 6): nothing in gameplay waits for or reads from audio.
 */
import type { PieceType } from '@chess-realms/chess-core';

export type Bus = 'master' | 'sfx' | 'ambience' | 'music';
export type Stinger = 'victory' | 'defeat' | 'draw';

const rand = (a: number, b: number) => a + Math.random() * (b - a);

export class AudioEngine {
  readonly ctx: AudioContext;
  private bus: Record<Bus, GainNode>;
  private duck: GainNode;
  private noise: AudioBuffer;
  private brown: AudioBuffer;
  private ambient: { stop: () => void } | null = null;

  constructor(ctx: AudioContext) {
    this.ctx = ctx;
    const g = () => ctx.createGain();
    this.bus = { master: g(), sfx: g(), ambience: g(), music: g() };
    this.duck = g(); // lowers music and ambience while a battle plays
    this.bus.master.connect(ctx.destination);
    this.bus.sfx.connect(this.bus.master);
    this.duck.connect(this.bus.master);
    this.bus.ambience.connect(this.duck);
    this.bus.music.connect(this.duck);
    this.noise = this.makeNoise(false);
    this.brown = this.makeNoise(true);
  }

  // ── plumbing ────────────────────────────────────────────────────────────────

  private makeNoise(brown: boolean): AudioBuffer {
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return buf;
  }

  setVolume(bus: Bus, v: number) {
    this.bus[bus].gain.setTargetAtTime(Math.max(0, Math.min(1, v)) ** 1.5, this.ctx.currentTime, 0.05);
  }

  setDucked(on: boolean) {
    this.duck.gain.setTargetAtTime(on ? 0.45 : 1, this.ctx.currentTime, on ? 0.15 : 0.6);
  }

  /** Output node for one voice: gain → optional stereo pan → bus. */
  private out(bus: Bus, pan = 0): AudioNode {
    if (!pan || !this.ctx.createStereoPanner) return this.bus[bus];
    const p = this.ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    p.connect(this.bus[bus]);
    return p;
  }

  /** Decaying sine with a pitch drop: thumps, knocks, hooves. */
  private tone(dest: AudioNode, at: number, f0: number, f1: number, dur: number, peak: number, type: OscillatorType = 'sine', attack = 0.003) {
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, at);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + dur);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(peak, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g).connect(dest);
    o.start(at);
    o.stop(at + dur + 0.05);
  }

  /** Filtered noise burst: grit, scrapes, crumbs of stone. */
  private hiss(dest: AudioNode, at: number, filter: BiquadFilterType, freq: number, q: number, dur: number, peak: number, attack = 0.002, sweepTo?: number) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = filter;
    f.frequency.setValueAtTime(freq, at);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, at + dur);
    f.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(peak, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(f).connect(g).connect(dest);
    src.start(at, rand(0, 1.5));
    src.stop(at + dur + 0.05);
  }

  private get now() { return this.ctx.currentTime + 0.005; }

  // ── pieces ──────────────────────────────────────────────────────────────────

  /** One footfall in the piece's own voice (gaits from ADR-029). */
  footstep(type: PieceType, pan = 0, step = 0) {
    const d = this.out('sfx', pan), t = this.now, v = rand(0.85, 1.15);
    switch (type) {
      case 'p': // brisk march: light stone tap
        this.tone(d, t, 170 * v, 90, 0.07, 0.28);
        this.hiss(d, t, 'bandpass', 1900 * v, 1.2, 0.035, 0.16);
        break;
      case 'k': // stately: weighty step with an armour clink
        this.tone(d, t, 105 * v, 50, 0.16, 0.5);
        this.hiss(d, t, 'lowpass', 900, 0.7, 0.07, 0.2);
        this.tone(d, t + 0.02, 2600 * v, 2500, 0.05, 0.03);
        break;
      case 'q': // swift glide-run: soft steps, a shimmer every other step
        this.tone(d, t, 210 * v, 120, 0.05, 0.16);
        this.hiss(d, t, 'bandpass', 2600 * v, 1.5, 0.03, 0.1);
        if (step % 2 === 0) { this.tone(d, t + 0.01, 1568, 1560, 0.35, 0.025); this.tone(d, t + 0.03, 2349, 2340, 0.3, 0.018); }
        break;
      case 'r': // heavy stomp: deep boom and a rumble of grit
        this.tone(d, t, 62 * v, 32, 0.3, 0.85);
        this.hiss(d, t, 'lowpass', 420, 0.8, 0.22, 0.38, 0.004);
        this.hiss(d, t + 0.01, 'highpass', 3200, 0.7, 0.05, 0.07);
        break;
      case 'b': // camel's rolling pace: padded, soft
        this.tone(d, t, 120 * v, 70, 0.1, 0.3);
        this.hiss(d, t, 'lowpass', 650, 0.7, 0.09, 0.22, 0.006);
        break;
      case 'n': // hoof clop
        this.clop(d, t, v);
        break;
    }
  }

  private clop(d: AudioNode, t: number, v = 1) {
    this.tone(d, t, 420 * v, 260, 0.06, 0.32, 'triangle');
    this.hiss(d, t, 'bandpass', 1300 * v, 4, 0.03, 0.2);
  }

  /** Knight take-off: a short gallop and a rush of air. */
  leap(pan = 0) {
    const d = this.out('sfx', pan), t = this.now;
    [0, 0.07, 0.15].forEach((o, i) => this.clop(d, t + o, 1 - i * 0.06));
    this.hiss(d, t + 0.15, 'bandpass', 500, 1.2, 0.45, 0.22, 0.12, 2400);
  }

  /** Knight landing: heavy thud and a scatter of grit. */
  land(pan = 0) {
    const d = this.out('sfx', pan), t = this.now;
    this.tone(d, t, 95, 40, 0.28, 0.75);
    this.hiss(d, t, 'lowpass', 700, 0.8, 0.18, 0.3);
    this.clop(d, t + 0.09, 0.95);
    this.clop(d, t + 0.16, 0.9);
  }

  /** A statue cracking awake as it sets off. */
  awaken(pan = 0) {
    const d = this.out('sfx', pan), t = this.now;
    for (let i = 0; i < 6; i++) this.hiss(d, t + rand(0, 0.18), 'bandpass', rand(2500, 6000), 3, rand(0.01, 0.025), rand(0.03, 0.07));
    this.hiss(d, t, 'lowpass', 300, 0.6, 0.25, 0.06, 0.05);
  }

  /** Piece placed with no walk (2D board or battles off). */
  place(pan = 0) {
    const d = this.out('sfx', pan), t = this.now;
    this.tone(d, t, 240, 120, 0.06, 0.25, 'triangle');
    this.hiss(d, t, 'bandpass', 2200, 1.5, 0.03, 0.1);
  }

  // ── battles ─────────────────────────────────────────────────────────────────

  /** Tension rising as the attacker closes in. */
  battleStart() {
    const d = this.out('sfx'), t = this.now;
    this.hiss(d, t, 'lowpass', 150, 1, 1.1, 0.25, 0.6, 900);
    this.tone(d, t, 55, 50, 1.2, 0.25, 'sine', 0.5);
  }

  /** Weapon or hooves raised: a whoosh. */
  windup(dur: number) {
    const d = this.out('sfx'), t = this.now;
    this.hiss(d, t, 'bandpass', 350, 1.4, Math.max(0.2, dur), 0.35, Math.max(0.05, dur * 0.7), 3200);
  }

  /** The blow lands. `hoof` = knight's Hoof Strike, otherwise a weapon strike with a metallic ring. */
  impact(style: 'hoof' | 'strike') {
    const d = this.out('sfx'), t = this.now;
    this.tone(d, t, 75, 30, 0.5, 1);
    this.hiss(d, t, 'lowpass', 1800, 0.7, 0.3, 0.55);
    if (style === 'strike') {
      [523, 1307, 2213, 3301].forEach((f, i) => this.tone(d, t, f, f * 0.995, 0.9 - i * 0.15, 0.09 / (i + 1)));
      this.hiss(d, t, 'highpass', 4000, 0.7, 0.08, 0.2);
    } else {
      this.clop(d, t, 0.8);
      this.tone(d, t + 0.02, 140, 60, 0.3, 0.5);
    }
  }

  /** The loser crumbles into stone fragments (ADR-003). */
  crumble(launch = false) {
    const d = this.out('sfx'), t = this.now;
    if (launch) this.hiss(d, t, 'bandpass', 900, 1, 0.5, 0.2, 0.05, 250);
    this.tone(d, t, 48, 30, 0.9, 0.45, 'sine', 0.02);
    this.hiss(d, t, 'lowpass', 500, 0.7, 0.8, 0.3, 0.02);
    for (let i = 0; i < 46; i++) {
      const at = t + 0.04 + Math.pow(Math.random(), 1.8) * 1.1;
      const late = (at - t) / 1.15;
      this.hiss(d, at, 'bandpass', rand(900, 5500), rand(2, 6), rand(0.008, 0.03), rand(0.05, 0.22) * (1 - late * 0.7));
      if (i % 5 === 0) this.tone(d, at, rand(300, 700), rand(150, 300), 0.05, 0.08 * (1 - late), 'triangle');
    }
  }

  // ── clock ───────────────────────────────────────────────────────────────────

  /** Clock tick/tock; `urgent` (last 10 s) is sharper and louder. */
  tick(tock: boolean, urgent: boolean) {
    const d = this.out('sfx'), t = this.now;
    const f = (tock ? 1500 : 1900) * (urgent ? 1.25 : 1);
    this.tone(d, t, f, f * 0.98, urgent ? 0.05 : 0.025, urgent ? 0.14 : 0.06, 'square');
    this.hiss(d, t, 'highpass', 5000, 0.7, 0.012, urgent ? 0.12 : 0.06);
  }

  // ── game over ───────────────────────────────────────────────────────────────

  private chord(at: number, notes: number[], dur: number, peak: number, cutoff: number) {
    const d = this.out('music');
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = cutoff;
    f.connect(d);
    for (const n of notes) {
      for (const det of [-6, 6]) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sawtooth';
        o.frequency.value = n;
        o.detune.value = det;
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(peak, at + 0.06);
        g.gain.setValueAtTime(peak, at + dur * 0.6);
        g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        o.connect(g).connect(f);
        o.start(at);
        o.stop(at + dur + 0.05);
      }
    }
  }

  stinger(kind: Stinger) {
    const t = this.now + 0.05;
    const drum = (at: number, p = 0.7) => this.tone(this.out('music'), at, 90, 45, 0.6, p);
    if (kind === 'victory') { // rising brass fanfare in C major
      this.chord(t, [261.6], 0.2, 0.05, 2400);
      this.chord(t + 0.18, [329.6], 0.2, 0.05, 2400);
      this.chord(t + 0.36, [392], 0.22, 0.05, 2600);
      drum(t + 0.58);
      this.chord(t + 0.58, [261.6, 329.6, 392, 523.3], 2.2, 0.04, 3200);
      drum(t + 0.9, 0.4);
    } else if (kind === 'defeat') { // slow fall into D minor
      this.chord(t, [440, 349.2], 0.7, 0.04, 1300);
      this.chord(t + 0.65, [392, 311.1], 0.7, 0.04, 1100);
      drum(t + 1.3, 0.6);
      this.chord(t + 1.3, [146.8, 220, 293.7, 349.2], 2.6, 0.04, 900);
    } else { // open fifths, unresolved
      this.chord(t, [196, 293.7], 1.2, 0.04, 1600);
      this.chord(t + 0.9, [220, 329.6], 1.8, 0.035, 1500);
    }
  }

  // ── ambience ────────────────────────────────────────────────────────────────

  /** Stone hall: drifting air, torch crackle, and a low drone on the music bus. Idempotent. */
  startAmbient() {
    if (this.ambient) return;
    const ctx = this.ctx, t = ctx.currentTime;
    const nodes: AudioScheduledSourceNode[] = [];

    // Air moving through the hall: brown noise, slowly breathing low-pass.
    const air = ctx.createBufferSource();
    air.buffer = this.brown;
    air.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 380;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoAmt = ctx.createGain();
    lfoAmt.gain.value = 160;
    lfo.connect(lfoAmt).connect(lp.frequency);
    const airG = ctx.createGain();
    airG.gain.setValueAtTime(0.0001, t);
    airG.gain.exponentialRampToValueAtTime(0.35, t + 3);
    air.connect(lp).connect(airG).connect(this.bus.ambience);
    nodes.push(air, lfo);

    // Drone: low open fifth with a slow swell.
    const droneG = ctx.createGain();
    droneG.gain.setValueAtTime(0.0001, t);
    droneG.gain.exponentialRampToValueAtTime(0.05, t + 4);
    const swell = ctx.createOscillator();
    swell.frequency.value = 0.05;
    const swellAmt = ctx.createGain();
    swellAmt.gain.value = 0.02;
    swell.connect(swellAmt).connect(droneG.gain);
    const dlp = ctx.createBiquadFilter();
    dlp.type = 'lowpass';
    dlp.frequency.value = 500;
    dlp.connect(droneG).connect(this.bus.music);
    for (const [f, type] of [[55, 'sawtooth'], [82.4, 'sawtooth'], [110.3, 'triangle']] as const) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f;
      o.connect(dlp);
      nodes.push(o);
    }
    nodes.push(swell);
    nodes.forEach((n) => n.start());

    // Torch crackle: random pops, scheduled a little ahead.
    const crackle = window.setInterval(() => {
      const d = this.out('ambience', rand(-0.7, 0.7));
      const base = this.ctx.currentTime;
      for (let i = 0; i < 3; i++) if (Math.random() < 0.45) this.hiss(d, base + rand(0, 0.2), 'bandpass', rand(1500, 4500), 2.5, rand(0.005, 0.02), rand(0.02, 0.09));
      if (Math.random() < 0.06) this.hiss(d, base, 'lowpass', 600, 0.7, 0.35, 0.06, 0.1); // a flare
    }, 200);

    this.ambient = {
      stop: () => {
        window.clearInterval(crackle);
        const now = ctx.currentTime;
        airG.gain.setTargetAtTime(0.0001, now, 0.3);
        droneG.gain.cancelScheduledValues(now);
        droneG.gain.setTargetAtTime(0.0001, now, 0.3);
        nodes.forEach((n) => n.stop(now + 1.5));
      },
    };
  }

  stopAmbient() { this.ambient?.stop(); this.ambient = null; }
}
