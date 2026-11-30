import type { PitchClass } from '../notes';
import type { Engine } from '../engine';
import type { Player } from '../audio';
import type { Settings } from '../storage';
import type { Instrument } from '../levels';

export type Tab = 'learn' | 'practice' | 'explore' | 'progress' | 'settings';

export interface PracticeConfig {
  notes: PitchClass[];
  instruments: Instrument[];
  octaves: number[];
}

/** Shared state and services handed to every view. */
export interface App {
  settings: Settings;
  engine: Engine;
  player: Player;
  practice: PracticeConfig;
  tab: Tab;
  render(): void;
  persist(): void;
  go(tab: Tab): void;
  name(pc: PitchClass): string;
}
