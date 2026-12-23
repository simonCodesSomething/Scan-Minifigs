import { useEffect, useRef, useState } from "react";

const STORAGE_KEY = "scan-minifigs.web.scanSound";

// Original, subtle toy-brick snap confirmation. Generate a small PCM WAV locally so
// playback uses an HTML media element rather than the Web Audio API.
export function makeScanTone(silent = false): string {
  const sampleRate = 16000;
  const duration = silent ? 0.05 : 0.165;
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
    // Two damped plastic-like impacts: the pieces meet, then lock in place.
    // Deterministic noise gives the clicks texture without an audio asset.
    let seed = 123456789;
    let previousNoise = 0;
    const impact = (t: number, frequency: number, strength: number, noise: number) => {
      if (t < 0) return 0;
      const attack = Math.min(1, t / 0.0015);
      const shell = 0.12 * Math.exp(-t / 0.018) * Math.sin(2 * Math.PI * frequency * t);
      const snap = 0.055 * Math.exp(-t / 0.006) * Math.sin(2 * Math.PI * 2280 * t);
      const texture = 0.075 * Math.exp(-t / 0.0035) * noise;
      return strength * attack * (shell + snap + texture);
    };

    for (let i = 0; i < frames; i++) {
      const t = i / sampleRate;
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const noise = seed / 4294967296 * 2 - 1;
      const texture = (noise - previousNoise) * 0.5;
      previousNoise = noise;
      const first = impact(t, 920, 0.72, texture);
      const second = impact(t - 0.044, 1320, 1, texture);

      // A tiny warm resonant tail suggests a completed connection.
      const tailTime = Math.max(0, t - 0.044);
      const tail = 0.045 * Math.min(1, tailTime / 0.008)
        * Math.exp(-tailTime / 0.026) * Math.sin(2 * Math.PI * 660 * tailTime);
      const fade = Math.min(1, (duration - t) / 0.009);
      const sample = (first + second + tail) * fade;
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
