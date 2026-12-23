/**
 * Shared typing ("tk tk tk") sound, produced locally with the Web Audio API.
 * No audio file is shipped; one AudioContext is reused for the whole site and
 * a single localStorage flag keeps the visitor's mute choice consistent.
 *
 * Browsers only allow audio after a real user gesture, so typing animations
 * should wait for `onAudioUnlock` (or a short fallback) before they start.
 */
let ctx: AudioContext | null = null;
let unlocked = false;
let enabled = true;
let hydrated = false;
let unlockListeners: Array<() => void> = [];

const STORAGE_KEY = "up_typing_sound";

export function hydrateTypeSound() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "0") enabled = false;
    if (stored === "1") enabled = true;
  } catch {
    // storage unavailable — keep the default
  }

  const unlock = () => {
    try {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!ctx && Ctor) ctx = new Ctor();
      void ctx?.resume();
      unlocked = true;
    } catch {
      unlocked = false;
    }
    const listeners = unlockListeners;
    unlockListeners = [];
    listeners.forEach((cb) => cb());
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
  };

  window.addEventListener("pointerdown", unlock);
  window.addEventListener("keydown", unlock);
}

/** Fired as soon as audio is allowed (immediately if it already is). */
export function onAudioUnlock(cb: () => void): () => void {
  if (unlocked) {
    cb();
    return () => {};
  }
  unlockListeners.push(cb);
  return () => {
    unlockListeners = unlockListeners.filter((listener) => listener !== cb);
  };
}

export function isTypeSoundUnlocked() {
  return unlocked;
}

export function playTypeClick() {
  if (!enabled || !ctx || !unlocked || ctx.state !== "running") return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "square";
  osc.frequency.setValueAtTime(1180 + Math.random() * 220, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.028, now + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.035);
}

export function isTypeSoundEnabled() {
  return enabled;
}

export function setTypeSoundEnabled(next: boolean) {
  enabled = next;
  try {
    localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
  } catch {
    // storage unavailable
  }
}
