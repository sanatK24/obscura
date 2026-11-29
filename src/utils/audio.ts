import { emit, world } from '../animations/world';
import { onTick, PRIORITY } from '../animations/engine';
import { damp } from './math';

/**
 * A quiet instrument, never autoplayed.
 *
 * Voiced for the speakers people actually have: a laptop or a phone cannot
 * reproduce much below ~150 Hz, so the drone lives between 110 Hz and 1.3 kHz
 * — a just-intonation chord (A2 E3 A3 E4 A4) with a faint glass partial above
 * and a band of filtered air. Everything passes through a compressor so it is
 * present but never loud. The typography listens through an analyser; with the
 * sound off it listens to a synthetic signal, so the chapter still breathes.
 */
const RATIOS = [1, 1.5, 2, 3, 4];
const BASE = 110;
const LEVEL = 0.5;

class Drone {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private bus: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private oscs: OscillatorNode[] = [];
  private sources: AudioScheduledSourceNode[] = [];
  private analyser: AnalyserNode | null = null;
  private data: Uint8Array | null = null;
  private sentPitch = -1;
  private sentCutoff = -1;
  private starting = false;

  get on() {
    return world.audio.on;
  }

  get state() {
    return this.ctx?.state ?? 'none';
  }

  /** must be called from a user gesture (click / key) */
  async start() {
    if (this.starting) return;
    this.starting = true;
    try {
      if (!this.ctx) this.build();
      const ctx = this.ctx!;
      // iOS/Safari: play one silent sample inside the gesture to unlock output
      const unlock = ctx.createBufferSource();
      unlock.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      unlock.connect(ctx.destination);
      unlock.start(0);
      if (ctx.state !== 'running') await ctx.resume();
      const now = ctx.currentTime;
      this.master!.gain.cancelScheduledValues(now);
      this.master!.gain.setValueAtTime(this.master!.gain.value, now);
      this.master!.gain.linearRampToValueAtTime(LEVEL, now + 1.2);
      world.audio.on = ctx.state === 'running';
    } catch {
      world.audio.on = false;
    } finally {
      this.starting = false;
      emit('audio');
    }
  }

  stop() {
    if (!this.ctx || !this.master) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(0, now + 0.4);
    world.audio.on = false;
    emit('audio');
  }

  toggle() {
    return this.on ? this.stop() : this.start();
  }

  /** page hidden: silence the device without changing the visitor's choice */
  suspend() {
    if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
  }

  /** page visible again: if the visitor had sound on, it comes back */
  resume() {
    if (this.ctx && this.on && this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  }

  /** a short glassy tick for typographic interactions */
  blip(freq = 880) {
    if (!this.ctx || !this.on || !this.bus) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(freq * 0.5, t + 0.14);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g).connect(this.bus);
    o.start(t);
    o.stop(t + 0.25);
  }

  private build() {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    this.ctx = ctx;

    // bus → compressor → analyser → master → speakers
    this.bus = ctx.createGain();
    this.bus.gain.value = 1;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20;
    comp.knee.value = 12;
    comp.ratio.value = 4;
    comp.attack.value = 0.01;
    comp.release.value = 0.3;
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 512;
    this.analyser.smoothingTimeConstant = 0.8;
    this.data = new Uint8Array(this.analyser.frequencyBinCount);
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.bus.connect(comp).connect(this.analyser).connect(this.master).connect(ctx.destination);

    // the chord, through a resonant low-pass that opens in the SOUND chapter
    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 1600;
    this.filter.Q.value = 2.5;
    this.filter.connect(this.bus);

    RATIOS.forEach((r, i) => {
      const o = ctx.createOscillator();
      o.type = i === 0 || i === 3 ? 'triangle' : 'sine';
      o.frequency.value = BASE * r;
      o.detune.value = (i - 2) * 3;
      const g = ctx.createGain();
      const amp = 0.34 / Math.pow(i + 1, 0.7);
      g.gain.value = amp;
      // slow, independent breathing per partial
      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = 0.06 + i * 0.045;
      lg.gain.value = amp * 0.45;
      lfo.connect(lg).connect(g.gain);
      lfo.start();
      o.connect(g).connect(this.filter!);
      o.start();
      this.oscs.push(o);
      this.sources.push(o, lfo);
    });

    // glass: a high, faint partial that shimmers
    const glass = ctx.createOscillator();
    glass.type = 'sine';
    glass.frequency.value = BASE * 12;
    const gg = ctx.createGain();
    gg.gain.value = 0.025;
    const trem = ctx.createOscillator();
    const tg = ctx.createGain();
    trem.frequency.value = 0.23;
    tg.gain.value = 0.02;
    trem.connect(tg).connect(gg.gain);
    glass.connect(gg).connect(this.bus);
    glass.start();
    trem.start();
    this.sources.push(glass, trem);

    // air: band-limited noise, straight to the bus (not through the low-pass)
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) ch[i] = Math.random() * 2 - 1;
    const n = ctx.createBufferSource();
    n.buffer = buf;
    n.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 900;
    bp.Q.value = 0.7;
    const ng = ctx.createGain();
    ng.gain.value = 0.045;
    n.connect(bp).connect(ng).connect(this.bus);
    n.start();
    this.sources.push(n);
  }

  /** called every frame: pitch follows the visitor, bands feed the type */
  update(dt: number, t: number) {
    const a = world.audio;
    if (this.ctx && this.analyser && this.data && a.on) {
      // schedule automation only when the target moves: one event per change
      const now = this.ctx.currentTime;
      if (Math.abs(a.pitch - this.sentPitch) > 0.002) {
        this.sentPitch = a.pitch;
        const pitch = 0.75 + a.pitch * 0.9;
        this.oscs.forEach((o, i) => {
          o.frequency.cancelScheduledValues(now);
          o.frequency.setTargetAtTime(BASE * RATIOS[i] * pitch, now, 0.12);
        });
      }
      const cutoff = (world.chapter === 'sound' ? 3200 : 1600) + a.pitch * 1400;
      if (Math.abs(cutoff - this.sentCutoff) > 5) {
        this.sentCutoff = cutoff;
        this.filter!.frequency.cancelScheduledValues(now);
        this.filter!.frequency.setTargetAtTime(cutoff, now, 0.4);
      }
      this.analyser.getByteFrequencyData(this.data);
      const bins = this.data.length;
      let total = 0;
      for (let b = 0; b < 8; b++) {
        // logarithmic band split
        const lo = Math.floor(Math.pow(bins, b / 8));
        const hi = Math.max(lo + 1, Math.floor(Math.pow(bins, (b + 1) / 8)));
        let s = 0;
        for (let k = lo; k < hi && k < bins; k++) s += this.data[k];
        const v = s / ((hi - lo) * 255);
        a.bands[b] += (Math.min(1, v * 1.4) - a.bands[b]) * damp(14, dt);
        total += a.bands[b];
      }
      a.level = total / 8;
    } else {
      // the silent signal: slow, deterministic, still a shape
      let total = 0;
      for (let b = 0; b < 8; b++) {
        const v = 0.18 + 0.16 * Math.sin(t * 0.0011 * (1 + b * 0.37) + b * 1.3) * Math.sin(t * 0.0004 + b);
        a.bands[b] += (Math.max(0, v) - a.bands[b]) * damp(4, dt);
        total += a.bands[b];
      }
      a.level = total / 8;
    }
  }

  dispose() {
    this.sources.forEach((s) => {
      try {
        s.stop();
      } catch {
        /* already stopped */
      }
    });
    this.ctx?.close();
    this.ctx = null;
    this.oscs = [];
    this.sources = [];
    this.sentPitch = -1;
    this.sentCutoff = -1;
    world.audio.on = false;
  }
}

export const drone = new Drone();

export function initAudio() {
  const off = onTick((dt, t) => drone.update(dt, t), PRIORITY.modes + 1);
  const onHidden = () => {
    if (document.hidden) drone.suspend();
    else drone.resume();
  };
  document.addEventListener('visibilitychange', onHidden);
  return () => {
    off();
    document.removeEventListener('visibilitychange', onHidden);
    drone.dispose();
  };
}
