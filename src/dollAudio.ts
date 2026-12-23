import type { DollSpec, DollVoiceEvent, ToneNote } from './types';

const STORAGE_SFX_ENABLED = 'lucky-claw-sound';
const STORAGE_SFX_VOLUME = 'lucky-claw-sfx-vol-v1';

interface SynthStep {
  freqStart: number;
  freqEnd: number;
  delay: number;
  dur: number;
  type: OscillatorType;
  gain: number;
  vibratoHz?: number;
  vibratoDepth?: number;
}

class DollAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private volume = 0.72;
  private activeVoices = 0;
  private readonly maxConcurrentVoices = 3;
  private lastDollPlayedAt = new Map<string, number>();
  private lastGlobalVoiceAt = 0;

  constructor() {
    try {
      const savedOn = localStorage.getItem(STORAGE_SFX_ENABLED);
      if (savedOn === 'off') this.enabled = false;
      else if (savedOn === 'on') this.enabled = true;
      const savedVol = Number(localStorage.getItem(STORAGE_SFX_VOLUME));
      if (Number.isFinite(savedVol) && savedVol >= 0 && savedVol <= 1) {
        this.volume = savedVol;
      }
    } catch {
      // Ignore storage access errors
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public getVolume(): number {
    return this.volume;
  }

  public setEnabled(on: boolean): void {
    this.enabled = Boolean(on);
    try {
      localStorage.setItem(STORAGE_SFX_ENABLED, this.enabled ? 'on' : 'off');
    } catch {
      // Ignore storage errors
    }
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    try {
      localStorage.setItem(STORAGE_SFX_VOLUME, String(this.volume));
    } catch {
      // Ignore storage errors
    }
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || this.volume <= 0.001) return null;
    try {
      const Ctor =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      if (!this.ctx) {
        this.ctx = new Ctor();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public playToneSequence(notes: ToneNote[], force = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (!force && this.activeVoices >= this.maxConcurrentVoices + 2) return;

    const now = ctx.currentTime;
    const masterScale = this.volume;
    notes.forEach(([freq, delaySec, durSec, type = 'sine', gainVal = 0.06]) => {
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = now + delaySec;
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t);
        const peak = Math.max(0.0005, gainVal * masterScale);
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(peak, t + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.04, durSec));
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + durSec + 0.03);
      } catch {
        // Ignore transient oscillator errors
      }
    });
  }

  /**
   * Plays a character-specific procedural voice for any of the 35 dolls
   * with anti-overlap protection and smooth per-character synthesis.
   */
  public playDollVoice(
    doll: DollSpec,
    event: DollVoiceEvent = 'greet',
    options: { bypassCooldown?: boolean } = {}
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const nowMs = performance.now();
    const minCooldown = event === 'win' || event === 'grab' || options.bypassCooldown ? 90 : 280;
    const lastForDoll = this.lastDollPlayedAt.get(doll.id) || 0;
    if (!options.bypassCooldown && nowMs - lastForDoll < minCooldown) return;
    if (!options.bypassCooldown && nowMs - this.lastGlobalVoiceAt < 110) return;
    if (this.activeVoices >= this.maxConcurrentVoices) return;

    this.lastDollPlayedAt.set(doll.id, nowMs);
    this.lastGlobalVoiceAt = nowMs;

    const steps = this.composeVoiceSteps(doll, event);
    const totalDur = steps.reduce((mx, s) => Math.max(mx, s.delay + s.dur), 0.25);

    this.activeVoices += 1;
    window.setTimeout(() => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    }, Math.round(totalDur * 1000) + 40);

    const t0 = ctx.currentTime;
    const vol = this.volume;

    steps.forEach((step) => {
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = t0 + step.delay;
        const end = start + step.dur;

        osc.type = step.type;
        osc.frequency.setValueAtTime(Math.max(70, step.freqStart), start);
        osc.frequency.exponentialRampToValueAtTime(Math.max(70, step.freqEnd), end);

        if (step.vibratoHz && step.vibratoDepth) {
          const lfo = ctx.createOscillator();
          const lfoGain = ctx.createGain();
          lfo.frequency.setValueAtTime(step.vibratoHz, start);
          lfoGain.gain.setValueAtTime(step.vibratoDepth, start);
          lfo.connect(lfoGain);
          lfoGain.connect(osc.frequency);
          lfo.start(start);
          lfo.stop(end + 0.02);
        }

        const peak = Math.max(0.0005, step.gain * vol);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(peak, start + Math.min(0.024, step.dur * 0.25));
        gain.gain.exponentialRampToValueAtTime(0.0001, end);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(end + 0.03);
      } catch {
        // Ignore audio node errors
      }
    });
  }

  private composeVoiceSteps(doll: DollSpec, event: DollVoiceEvent): SynthStep[] {
    const f = doll.voice.basePitch;
    const timbre = doll.voice.timbre;

    // Event mood modifiers
    if (event === 'miss') {
      return [
        { freqStart: f * 1.05, freqEnd: f * 0.66, delay: 0, dur: 0.16, type: 'triangle', gain: 0.065 },
        { freqStart: f * 0.72, freqEnd: f * 0.5, delay: 0.14, dur: 0.22, type: 'sine', gain: 0.06 },
      ];
    }

    if (event === 'surprise') {
      return [
        { freqStart: f * 0.85, freqEnd: f * 1.65, delay: 0, dur: 0.12, type: 'sine', gain: 0.075 },
        { freqStart: f * 1.4, freqEnd: f * 1.85, delay: 0.11, dur: 0.1, type: 'triangle', gain: 0.06 },
      ];
    }

    if (event === 'shy') {
      return [
        { freqStart: f * 1.12, freqEnd: f * 0.94, delay: 0, dur: 0.12, type: 'sine', gain: 0.055, vibratoHz: 11, vibratoDepth: 14 },
        { freqStart: f * 1.24, freqEnd: f * 1.08, delay: 0.13, dur: 0.14, type: 'sine', gain: 0.055, vibratoHz: 12, vibratoDepth: 16 },
      ];
    }

    if (event === 'grab') {
      return [
        { freqStart: f * 0.95, freqEnd: f * 1.5, delay: 0, dur: 0.09, type: 'triangle', gain: 0.07 },
        { freqStart: f * 1.15, freqEnd: f * 1.62, delay: 0.09, dur: 0.1, type: 'sine', gain: 0.07, vibratoHz: 18, vibratoDepth: 24 },
        { freqStart: f * 1.25, freqEnd: f * 1.48, delay: 0.19, dur: 0.11, type: 'sine', gain: 0.06 },
      ];
    }

    if (event === 'laugh') {
      return [
        { freqStart: f * 1.05, freqEnd: f * 1.28, delay: 0, dur: 0.07, type: 'sine', gain: 0.065 },
        { freqStart: f * 1.18, freqEnd: f * 1.42, delay: 0.08, dur: 0.07, type: 'sine', gain: 0.065 },
        { freqStart: f * 1.32, freqEnd: f * 1.58, delay: 0.16, dur: 0.09, type: 'triangle', gain: 0.065 },
      ];
    }

    if (event === 'win') {
      const base = this.composeTimbreSignature(timbre, f);
      return [
        ...base,
        { freqStart: f * 1.25, freqEnd: f * 1.5, delay: 0.18, dur: 0.12, type: 'triangle', gain: 0.07 },
        { freqStart: f * 1.5, freqEnd: f * 2.0, delay: 0.28, dur: 0.22, type: 'sine', gain: 0.075, vibratoHz: 9, vibratoDepth: 18 },
      ];
    }

    // 'greet' or 'happy' -> authentic species voice signature
    const sig = this.composeTimbreSignature(timbre, f);
    if (event === 'happy') {
      return [
        ...sig,
        { freqStart: f * 1.35, freqEnd: f * 1.7, delay: 0.16, dur: 0.13, type: 'sine', gain: 0.065 },
      ];
    }
    return sig;
  }

  private composeTimbreSignature(timbre: DollSpec['voice']['timbre'], f: number): SynthStep[] {
    switch (timbre) {
      case 'bunny': // Boing! Yay!
        return [
          { freqStart: f * 0.55, freqEnd: f * 1.45, delay: 0, dur: 0.13, type: 'sine', gain: 0.075 },
          { freqStart: f * 1.15, freqEnd: f * 1.52, delay: 0.13, dur: 0.11, type: 'triangle', gain: 0.06 },
        ];
      case 'cat': // Meow! Purr!
        return [
          { freqStart: f * 0.88, freqEnd: f * 1.34, delay: 0, dur: 0.11, type: 'triangle', gain: 0.065 },
          { freqStart: f * 1.32, freqEnd: f * 0.92, delay: 0.11, dur: 0.16, type: 'sine', gain: 0.068, vibratoHz: 14, vibratoDepth: 18 },
        ];
      case 'bear': // Hmm! Haha!
        return [
          { freqStart: f * 0.9, freqEnd: f * 1.08, delay: 0, dur: 0.12, type: 'triangle', gain: 0.075 },
          { freqStart: f * 1.02, freqEnd: f * 1.24, delay: 0.12, dur: 0.12, type: 'sine', gain: 0.07 },
        ];
      case 'puppy': // Arf! Woof!
        return [
          { freqStart: f * 0.82, freqEnd: f * 1.36, delay: 0, dur: 0.08, type: 'triangle', gain: 0.075 },
          { freqStart: f * 0.95, freqEnd: f * 1.52, delay: 0.1, dur: 0.09, type: 'triangle', gain: 0.072 },
        ];
      case 'fox': // Yip! Chime!
        return [
          { freqStart: f * 0.9, freqEnd: f * 1.6, delay: 0, dur: 0.09, type: 'sine', gain: 0.07 },
          { freqStart: f * 1.55, freqEnd: f * 1.2, delay: 0.09, dur: 0.11, type: 'triangle', gain: 0.06 },
        ];
      case 'dragon': // Roar! Wow!
        return [
          { freqStart: f * 1.15, freqEnd: f * 0.62, delay: 0, dur: 0.18, type: 'sawtooth', gain: 0.052, vibratoHz: 28, vibratoDepth: 26 },
          { freqStart: f * 0.85, freqEnd: f * 1.35, delay: 0.16, dur: 0.13, type: 'triangle', gain: 0.065 },
        ];
      case 'unicorn': // Magical Sparkle!
      case 'angel':
      case 'fairy':
      case 'cosmic':
        return [
          { freqStart: f, freqEnd: f * 1.02, delay: 0, dur: 0.1, type: 'sine', gain: 0.062 },
          { freqStart: f * 1.25, freqEnd: f * 1.28, delay: 0.06, dur: 0.11, type: 'triangle', gain: 0.06 },
          { freqStart: f * 1.5, freqEnd: f * 1.54, delay: 0.12, dur: 0.14, type: 'sine', gain: 0.065 },
          { freqStart: f * 2.0, freqEnd: f * 2.04, delay: 0.18, dur: 0.18, type: 'sine', gain: 0.055 },
        ];
      case 'phoenix':
      case 'griffin':
        return [
          { freqStart: f * 0.9, freqEnd: f * 1.58, delay: 0, dur: 0.14, type: 'triangle', gain: 0.07, vibratoHz: 18, vibratoDepth: 24 },
          { freqStart: f * 1.48, freqEnd: f * 1.22, delay: 0.14, dur: 0.14, type: 'sine', gain: 0.065 },
        ];
      case 'wizard':
        return [
          { freqStart: f * 0.9, freqEnd: f * 1.4, delay: 0, dur: 0.11, type: 'sine', gain: 0.065 },
          { freqStart: f * 1.35, freqEnd: f * 1.85, delay: 0.08, dur: 0.16, type: 'triangle', gain: 0.06, vibratoHz: 16, vibratoDepth: 22 },
        ];
      case 'mermaid':
        return [
          { freqStart: f * 0.8, freqEnd: f * 1.35, delay: 0, dur: 0.07, type: 'sine', gain: 0.06 },
          { freqStart: f * 1.05, freqEnd: f * 1.55, delay: 0.08, dur: 0.14, type: 'sine', gain: 0.068, vibratoHz: 9, vibratoDepth: 16 },
        ];
      case 'monster':
        return [
          { freqStart: f * 0.72, freqEnd: f * 1.48, delay: 0, dur: 0.09, type: 'square', gain: 0.036 },
          { freqStart: f * 1.35, freqEnd: f * 0.85, delay: 0.09, dur: 0.1, type: 'triangle', gain: 0.065 },
          { freqStart: f * 1.1, freqEnd: f * 1.65, delay: 0.17, dur: 0.08, type: 'sine', gain: 0.06 },
        ];
      case 'tiger':
        return [
          { freqStart: f * 1.08, freqEnd: f * 0.75, delay: 0, dur: 0.13, type: 'sawtooth', gain: 0.045, vibratoHz: 24, vibratoDepth: 20 },
          { freqStart: f * 1.1, freqEnd: f * 1.42, delay: 0.12, dur: 0.1, type: 'triangle', gain: 0.065 },
        ];
      case 'penguin':
        return [
          { freqStart: f * 0.96, freqEnd: f * 1.32, delay: 0, dur: 0.08, type: 'triangle', gain: 0.07 },
          { freqStart: f * 1.02, freqEnd: f * 1.44, delay: 0.1, dur: 0.09, type: 'triangle', gain: 0.07 },
        ];
      case 'elephant':
        return [
          { freqStart: f * 0.78, freqEnd: f * 1.72, delay: 0, dur: 0.2, type: 'sawtooth', gain: 0.048, vibratoHz: 14, vibratoDepth: 18 },
          { freqStart: f * 1.55, freqEnd: f * 1.3, delay: 0.18, dur: 0.1, type: 'triangle', gain: 0.06 },
        ];
      case 'ghost':
        return [
          { freqStart: f * 1.25, freqEnd: f * 0.82, delay: 0, dur: 0.24, type: 'sine', gain: 0.065, vibratoHz: 11, vibratoDepth: 28 },
          { freqStart: f * 1.15, freqEnd: f * 1.4, delay: 0.18, dur: 0.1, type: 'sine', gain: 0.055 },
        ];
      case 'whale':
        return [
          { freqStart: f * 0.85, freqEnd: f * 1.45, delay: 0, dur: 0.26, type: 'sine', gain: 0.075, vibratoHz: 6, vibratoDepth: 12 },
          { freqStart: f * 1.42, freqEnd: f * 1.02, delay: 0.2, dur: 0.22, type: 'sine', gain: 0.065 },
        ];
      case 'koala':
      case 'sweet':
      default:
        return [
          { freqStart: f * 0.95, freqEnd: f * 1.26, delay: 0, dur: 0.1, type: 'sine', gain: 0.068 },
          { freqStart: f * 1.22, freqEnd: f * 1.52, delay: 0.1, dur: 0.12, type: 'triangle', gain: 0.064 },
        ];
    }
  }
}

export const dollAudio = new DollAudioEngine();
