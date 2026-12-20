// Looping Background Music (BGM) Controller for Lucky Claw 3D

const STORAGE_BGM_ENABLED = 'lucky-claw-bgm-enabled';
const STORAGE_BGM_VOLUME = 'lucky-claw-bgm-volume';
const DEFAULT_VOLUME = 0.38;

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

export function createBgmPlayer({
  src = '/assets/aistudio/7__1__2a44ba6e.mp3',
  onChange = () => {},
  onError = () => {},
} = {}) {
  let enabled = true;
  let volume = DEFAULT_VOLUME;

  try {
    const savedEnabled = localStorage.getItem(STORAGE_BGM_ENABLED);
    if (savedEnabled === 'off') enabled = false;
    const savedVol = Number.parseFloat(localStorage.getItem(STORAGE_BGM_VOLUME));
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
  let fadeRaf = null;
  let gestureListenersAttached = false;

  function persist() {
    try {
      localStorage.setItem(STORAGE_BGM_ENABLED, enabled ? 'on' : 'off');
      localStorage.setItem(STORAGE_BGM_VOLUME, volume.toFixed(2));
    } catch {
      // Ignore storage quota errors
    }
  }

  function getState() {
    return {
      playing,
      enabled,
      awaitingGesture,
      volume,
    };
  }

  function emit() {
    onChange(getState());
  }

  function cancelFade() {
    if (fadeRaf !== null) {
      cancelAnimationFrame(fadeRaf);
      fadeRaf = null;
    }
  }

  function fadeVolumeTo(target, durationMs, onDone) {
    cancelFade();
    const startVol = audio.volume;
    const clampedTarget = clamp(target, 0, 1);
    if (durationMs <= 0 || document.hidden) {
      audio.volume = clampedTarget;
      if (onDone) onDone();
      return;
    }
    const startTime = performance.now();
    const tick = (now) => {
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

  function detachGestureListeners() {
    if (!gestureListenersAttached) return;
    gestureListenersAttached = false;
    window.removeEventListener('pointerdown', handleFirstGesture, true);
    window.removeEventListener('keydown', handleFirstGesture, true);
  }

  function attachGestureListeners() {
    if (gestureListenersAttached) return;
    gestureListenersAttached = true;
    window.addEventListener('pointerdown', handleFirstGesture, true);
    window.addEventListener('keydown', handleFirstGesture, true);
  }

  function handleFirstGesture(event) {
    if (!enabled || playing) {
      detachGestureListeners();
      return;
    }
    // Let the BGM controls handle their own direct click without double-triggering
    if (event.target && typeof event.target.closest === 'function') {
      if (event.target.closest('[data-bgm-control]')) {
        return;
      }
    }
    detachGestureListeners();
    startPlayback({ silentFail: true });
  }

  async function startPlayback({ silentFail = false } = {}) {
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
    } catch (err) {
      playing = false;
      audio.volume = volume;
      if (err && err.name === 'NotAllowedError') {
        awaitingGesture = enabled;
        if (enabled) attachGestureListeners();
      } else if (!silentFail) {
        onError('ไม่สามารถเล่นไฟล์เพลงได้ในขณะนี้');
      }
      emit();
      return false;
    }
  }

  function pausePlayback() {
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

  async function play() {
    enabled = true;
    persist();
    return startPlayback({ silentFail: false });
  }

  async function toggle() {
    if (playing) {
      pausePlayback();
      return false;
    }
    return play();
  }

  function setVolume(nextVol) {
    volume = clamp(Number(nextVol), 0, 1);
    cancelFade();
    audio.volume = volume;
    persist();
    emit();
  }

  // Fallback loop safety if a browser ever fires ended despite audio.loop = true
  audio.addEventListener('ended', () => {
    if (enabled) {
      audio.currentTime = 0;
      audio.play().catch(() => {});
    }
  });

  audio.addEventListener('pause', () => {
    if (playing && !fadeRaf) {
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

  function init() {
    emit();
    if (enabled) {
      startPlayback({ silentFail: true });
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
