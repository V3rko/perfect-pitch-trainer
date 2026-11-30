import { frequency, sampleName, type Pitch } from './notes';
import type { Instrument } from './levels';
import type { Question } from './engine';

const RELEASE = 0.08;          // seconds of fade at the end of a note
const CUT = 0.03;              // fade when a note is interrupted
const DISTRACTOR_LEN = 0.18;
const DISTRACTOR_GAP = 0.8;

interface Voice { gain: GainNode; src: AudioScheduledSourceNode }

export class Player {
  private ctx: AudioContext | null = null;
  private buffers = new Map<string, Promise<AudioBuffer>>();
  private voices = new Set<Voice>();
  private seq = 0; // bumps on every play/stop; stale async loads are dropped

  constructor(private baseUrl: string) {}

  /** Create/resume lazily: mobile browsers only allow audio after a user gesture. */
  private context(): AudioContext {
    if (!this.ctx) this.ctx = new AudioContext();
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  private load(inst: Exclude<Instrument, 'sine'>, p: Pitch): Promise<AudioBuffer> {
    const url = `${this.baseUrl}samples/${inst}/${sampleName(p)}.mp3`;
    let pr = this.buffers.get(url);
    if (!pr) {
      const ctx = this.context();
      pr = fetch(url)
        .then((r) => { if (!r.ok) throw new Error(`${r.status} ${url}`); return r.arrayBuffer(); })
        .then((b) => ctx.decodeAudioData(b));
      pr.catch(() => this.buffers.delete(url)); // allow a retry later
      this.buffers.set(url, pr);
    }
    return pr;
  }

  preload(inst: Instrument, pitches: Pitch[]): void {
    if (inst === 'sine') return;
    for (const p of pitches) this.load(inst, p).catch(() => {});
  }

  stop(): void {
    this.seq++;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (const v of this.voices) {
      const g = v.gain.gain;
      g.cancelScheduledValues(t);
      g.setValueAtTime(g.value, t);
      g.linearRampToValueAtTime(0, t + CUT);
      try { v.src.stop(t + CUT + 0.01); } catch { /* already stopped */ }
    }
    this.voices.clear();
  }

  private schedule(p: Pitch, inst: Instrument, at: number, len: number, vol: number, buf?: AudioBuffer): void {
    const ctx = this.ctx!;
    const gain = ctx.createGain();
    const level = inst === 'sine' ? vol * 0.5 : vol;
    let src: AudioScheduledSourceNode;
    if (inst === 'sine') {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = frequency(p);
      src = osc;
    } else {
      const b = ctx.createBufferSource();
      b.buffer = buf!;
      src = b;
    }
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + 0.01);
    gain.gain.setValueAtTime(level, at + Math.max(0.02, len - RELEASE));
    gain.gain.linearRampToValueAtTime(0, at + len);
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(at);
    src.stop(at + len + 0.02);
    const v = { gain, src };
    this.voices.add(v);
    src.onended = () => this.voices.delete(v);
  }

  /**
   * Plays a list of note groups one after another (notes in a group sound together).
   * Resolves with the delay in seconds until the LAST group starts, or null if cancelled.
   */
  private async playGroups(groups: { pitches: Pitch[]; len: number; gapAfter?: number }[], inst: Instrument, vol: number): Promise<number | null> {
    const ctx = this.context();
    this.stop();
    const id = this.seq;
    const all = groups.flatMap((g) => g.pitches);
    const bufs = inst === 'sine' ? [] : await Promise.all(all.map((p) => this.load(inst, p)));
    if (id !== this.seq) return null; // something newer was requested meanwhile
    let t = ctx.currentTime + 0.03;
    const t0 = t;
    let i = 0;
    let lastStart = t;
    for (const g of groups) {
      lastStart = t;
      for (const p of g.pitches) this.schedule(p, inst, t, g.len, vol, bufs[i++]);
      t += g.len + (g.gapAfter ?? 0);
    }
    return lastStart - t0;
  }

  playPitch(p: Pitch, inst: Instrument, len: number, vol: number): Promise<number | null> {
    return this.playGroups([{ pitches: [p], len }], inst, vol);
  }

  /** Distractor melody (if any) then the target (with its chord partner if any). */
  playQuestion(q: Question, len: number, vol: number, withDistractor = true): Promise<number | null> {
    const groups: { pitches: Pitch[]; len: number; gapAfter?: number }[] = [];
    if (withDistractor && q.distractor) {
      q.distractor.forEach((p, i) => groups.push({
        pitches: [p], len: DISTRACTOR_LEN, gapAfter: i === q.distractor!.length - 1 ? DISTRACTOR_GAP : 0.02,
      }));
    }
    groups.push({ pitches: q.chordUpper ? [q.target, q.chordUpper] : [q.target], len });
    return this.playGroups(groups, q.instrument, vol);
  }
}
