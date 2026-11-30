import { frequency, type NoteName } from './notes';
import type { Instrument } from './storage';

const FADE = 0.03;          // seconds, to avoid clicks when cutting a voice
const SINE_LENGTH = 1.5;    // seconds

interface Voice { gain: GainNode; stop: (t: number) => void }

export class Player {
  private ctx: AudioContext | null = null;
  private buffers = new Map<string, Promise<AudioBuffer>>();
  private voice: Voice | null = null;
  private seq = 0; // increments per play(); stale async loads are dropped

  constructor(private baseUrl: string) {}

  /** Must be called from a user gesture on mobile (autoplay policy). */
  private context(): AudioContext {
    if (!this.ctx) this.ctx = new AudioContext();
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  private sampleUrl(inst: Exclude<Instrument, 'sine'>, note: NoteName): string {
    return `${this.baseUrl}samples/${inst}/${note}4.mp3`;
  }

  private load(inst: Exclude<Instrument, 'sine'>, note: NoteName): Promise<AudioBuffer> {
    const url = this.sampleUrl(inst, note);
    let p = this.buffers.get(url);
    if (!p) {
      const ctx = this.context();
      p = fetch(url)
        .then((r) => { if (!r.ok) throw new Error(`${r.status} ${url}`); return r.arrayBuffer(); })
        .then((b) => ctx.decodeAudioData(b));
      p.catch(() => this.buffers.delete(url)); // allow retry
      this.buffers.set(url, p);
    }
    return p;
  }

  /** Warm the cache for one instrument so the first quiz note plays instantly. */
  preload(inst: Instrument, notes: NoteName[]): void {
    if (inst === 'sine') return;
    for (const n of notes) this.load(inst, n).catch(() => {});
  }

  stop(): void {
    if (!this.voice || !this.ctx) return;
    const t = this.ctx.currentTime;
    const g = this.voice.gain.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0, t + FADE);
    this.voice.stop(t + FADE + 0.01);
    this.voice = null;
  }

  async play(note: NoteName, inst: Instrument, volume: number): Promise<void> {
    const ctx = this.context();
    const id = ++this.seq;
    this.stop();
    const t = ctx.currentTime;
    const gain = ctx.createGain();

    if (inst === 'sine') {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = frequency(note);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(volume * 0.5, t + 0.02);
      gain.gain.setValueAtTime(volume * 0.5, t + SINE_LENGTH - 0.3);
      gain.gain.linearRampToValueAtTime(0, t + SINE_LENGTH);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + SINE_LENGTH);
      this.voice = { gain, stop: (at) => osc.stop(at) };
      return;
    }

    const buffer = await this.load(inst, note);
    if (id !== this.seq) return; // a newer note was requested meanwhile
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(volume, now);
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    this.voice = { gain, stop: (at) => { try { src.stop(at); } catch { /* already stopped */ } } };
  }
}
