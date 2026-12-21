import type { BgmController, BgmState } from './types';

const STORAGE_BGM_ENABLED = 'lucky-claw-bgm-enabled';
const STORAGE_BGM_VOLUME = 'lucky-claw-bgm-volume';
const DEFAULT_VOLUME = 0.38;

interface BgmPlayerOptions {
  src?: string;
  onChange?: (state: BgmState) => void;
  onError?: (msg: string) => void;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function createBgmPlayer({
  src = '/assets/aistudio/7__1__2a44ba6e.mp3',
  onChange = () => {},
  onError = () => {},
}: BgmPlayerOptions = {}): BgmController {
  let enabled = true;
  let volume = DEFAULT_VOLUME;

  try {
    const savedEnabled = localStorage.getItem(STORAGE_BGM_ENABLED);
    if (savedEnabled === 'off') enabled = false;
    const rawVol = localStorage.getItem(STORAGE_BGM_VOLUME);
    const savedVol = rawVol !== null ? Number.parseFloat(rawVol) : Number.NaN;
    if (Number.isFinite(savedVol)) {
      volume = clamp(savedVol, 0, 1);
    }
  } catch {
    // Ignore storage access errors
  }

  const audio = new Audio(src);
  audio.loop = true;
  audio.preload = 'metadata';
  audio.volume = volume;

  let playing = false;
  let awaitingGesture = false;
  let fadeRaf: number | null = null;
  let gestureListenersAttached = false;

  function persist(): void {
    try {
      localStorage.setItem(STORAGE_BGM_ENABLED, enabled ? 'on' : 'off');
      localStorage.setItem(STORAGE_BGM_VOLUME, volume.toFixed(2));
    } catch {
      // Ignore storage quota errors
    }
  }

  function getState(): BgmState {
    return {
      playing,
      enabled,
      awaitingGesture,
      volume,
    };
  }

  function emit(): void {
    onChange(getState());
  }

  function cancelFade(): void {
    if (fadeRaf !== null) {
      cancelAnimationFrame(fadeRaf);
      fadeRaf = null;
    }
  }

  function fadeVolumeTo(target: number, durationMs: number, onDone?: () => void): void {
    cancelFade();
    const startVol = audio.volume;
    const clampedTarget = clamp(target, 0, 1);
    if (durationMs <= 0 || document.hidden) {
      audio.volume = clampedTarget;
      if (onDone) onDone();
      return;
    }
    const startTime = performance.now();
    const tick = (now: number): void => {
      const progress = clamp((now - startTime) / durationMs, 0, 1);
      audio.volume = clamp(startVol + (clampedTarget - startVol) * progress, 0, 1);
      if (progress < 1) {
        fadeRaf = requestAnimationFrame(tick);
      } else {
        fadeRaf = null;
        if (onDone) onDone();
      }
    };
    fadeRaf = requestAnimationFrame(tick);
  }

  function detachGestureListeners(): void {
    if (!gestureListenersAttached) return;
    gestureListenersAttached = false;
    window.removeEventListener('pointerdown', handleFirstGesture, true);
    window.removeEventListener('keydown', handleFirstGesture, true);
  }

  function attachGestureListeners(): void {
    if (gestureListenersAttached) return;
    gestureListenersAttached = true;
    window.addEventListener('pointerdown', handleFirstGesture, true);
    window.addEventListener('keydown', handleFirstGesture, true);
  }

  function handleFirstGesture(event: Event): void {
    if (!enabled || playing) {
      detachGestureListeners();
      return;
    }
    const target = event.target;
    if (target instanceof Element && target.closest('[data-bgm-control]')) {
      return;
    }
    detachGestureListeners();
    void startPlayback({ silentFail: true });
  }

  async function startPlayback({ silentFail = false }: { silentFail?: boolean } = {}): Promise<boolean> {
    cancelFade();
    if (volume <= 0) {
      volume = DEFAULT_VOLUME;
      persist();
    }
    audio.loop = true;
    audio.volume = 0.01;
    try {
      await audio.play();
      playing = true;
      awaitingGesture = false;
      detachGestureListeners();
      fadeVolumeTo(volume, 420);
      emit();
      return true;
    } catch (err: unknown) {
      playing = false;
      audio.volume = volume;
      if (err instanceof Error && err.name === 'NotAllowedError') {
        awaitingGesture = enabled;
        if (enabled) attachGestureListeners();
      } else if (!silentFail) {
        onError('ไม่สามารถเล่นไฟล์เพลงได้ในขณะนี้');
      }
      emit();
      return false;
    }
  }

  function pausePlayback(): void {
    enabled = false;
    awaitingGesture = false;
    detachGestureListeners();
    persist();
    if (!playing) {
      emit();
      return;
    }
    playing = false;
    emit();
    fadeVolumeTo(0, 200, () => {
      if (!playing) {
        audio.pause();
        audio.volume = volume;
      }
    });
  }

  async function play(): Promise<boolean> {
    enabled = true;
    persist();
    return startPlayback({ silentFail: false });
  }

  async function toggle(): Promise<boolean> {
    if (playing) {
      pausePlayback();
      return false;
    }
    return play();
  }

  function setVolume(nextVol: number): void {
    volume = clamp(Number(nextVol), 0, 1);
    cancelFade();
    audio.volume = volume;
    persist();
    emit();
  }

  audio.addEventListener('ended', () => {
    if (enabled) {
      audio.currentTime = 0;
      audio.play().catch(() => {});
    }
  });

  audio.addEventListener('pause', () => {
    if (playing && fadeRaf === null) {
      playing = false;
      emit();
    }
  });

  audio.addEventListener('play', () => {
    if (!playing) {
      playing = true;
      awaitingGesture = false;
      emit();
    }
  });

  function init(): void {
    emit();
    if (enabled) {
      void startPlayback({ silentFail: true });
    }
  }

  return {
    init,
    play,
    pause: pausePlayback,
    toggle,
    setVolume,
    getState,
  };
}
