import { useEffect, useRef, useState } from "react";

const STORAGE_KEY = "scan-minifigs.web.scanSound";

// Original, soft rising confirmation chime. Generate a small PCM WAV locally so
// playback uses an HTML media element rather than the Web Audio API.
export function makeScanTone(silent = false): string {
  const sampleRate = 16000;
  const duration = silent ? 0.05 : 0.15;
  const frames = Math.round(sampleRate * duration);
  const bytes = new Uint8Array(44 + frames * 2);
  const view = new DataView(bytes.buffer);
  const ascii = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) bytes[offset + i] = value.charCodeAt(i);
  };
  ascii(0, "RIFF");
  view.setUint32(4, bytes.length - 8, true);
  ascii(8, "WAVE");
  ascii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  ascii(36, "data");
  view.setUint32(40, frames * 2, true);
  if (!silent) {
    for (let i = 0; i < frames; i++) {
      const t = i / sampleRate;
      const envelope = Math.min(1, t / 0.012) * Math.max(0, 1 - t / duration) ** 2;
      const phase = 2 * Math.PI * (650 * t + 1100 * t * t);
      const sample = 0.16 * envelope * (Math.sin(phase) + 0.12 * Math.sin(2 * phase));
      view.setInt16(44 + i * 2, Math.round(sample * 32767), true);
    }
  }
  return "data:audio/wav;base64," + btoa(String.fromCharCode(...bytes));
}

export function useScanSound() {
  const [enabled, setEnabled] = useState(false);
  const enabledRef = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const readyRef = useRef(false);
  const preparingRef = useRef(false);
  const generationRef = useRef(0);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) === "on";
      enabledRef.current = saved;
      setEnabled(saved);
    } catch {
      // Storage may be blocked in private browsing.
    }
    return () => {
      generationRef.current += 1;
      readyRef.current = false;
      preparingRef.current = false;
      audioRef.current?.pause();
      audioRef.current = null;
    };
  }, []);

  // Call synchronously from Enable Camera, Resume or the sound toggle.
  // Play a genuinely silent WAV to unlock the same media element for later
  // success tones without making a sound during camera setup.
  function prepare() {
    if (!enabledRef.current || readyRef.current || preparingRef.current || typeof Audio === "undefined") return;
    try {
      const audio = audioRef.current ?? new Audio();
      audioRef.current = audio;
      audio.preload = "auto";
      const generation = ++generationRef.current;
      preparingRef.current = true;
      audio.src = makeScanTone(true);
      void audio.play().then(() => {
        if (generation !== generationRef.current || !enabledRef.current) return;
        audio.pause();
        audio.src = makeScanTone();
        audio.load();
        readyRef.current = true;
      }).catch(() => {
        if (generation === generationRef.current) readyRef.current = false;
      }).finally(() => {
        if (generation === generationRef.current) preparingRef.current = false;
      });
    } catch {
      preparingRef.current = false;
      readyRef.current = false;
    }
  }

  function stop() {
    generationRef.current += 1;
    preparingRef.current = false;
    try {
      audioRef.current?.pause();
    } catch {
      // Audio must never interfere with scanning.
    }
  }

  function toggle() {
    const next = !enabledRef.current;
    enabledRef.current = next;
    setEnabled(next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? "on" : "off");
    } catch {
      // The preference still works for this session.
    }
    if (next) prepare();
    else {
      stop();
      readyRef.current = false;
    }
  }

  function playSuccess() {
    const audio = audioRef.current;
    if (!enabledRef.current || !readyRef.current || !audio) return;
    try {
      const generation = generationRef.current;
      audio.currentTime = 0;
      void audio.play().catch(() => {
        if (generation === generationRef.current) readyRef.current = false;
      });
    } catch {
      readyRef.current = false;
    }
  }

  return { enabled, toggle, prepare, playSuccess, stop };
}
