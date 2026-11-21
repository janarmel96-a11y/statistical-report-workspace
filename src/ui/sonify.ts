// Created by Jan Armel Java Ajeno. Copyright (c) 2026. All rights reserved.
import { toneSteps } from '../core/timeline';

/**
 * Plays the shape of a trend as sound: each period is a note, low values low and high values high.
 * Made on this device with the Web Audio API. Returns a function that stops it.
 */
export function playTrend(values: (number | null)[], ms = 3600): () => void {
  const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx || values.length < 2) return () => undefined;
  const ctx = new Ctx();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.connect(gain);
  gain.connect(ctx.destination);
  const steps = toneSteps(values);
  const dt = ms / 1000 / steps.length;
  const t0 = ctx.currentTime + 0.05;
  gain.gain.setValueAtTime(0, t0);
  steps.forEach((f, i) => {
    const at = t0 + i * dt;
    if (f === null) { gain.gain.setTargetAtTime(0, at, 0.01); return; }
    osc.frequency.setTargetAtTime(f, at, 0.025);
    // A short swell on every note makes each period audible as its own step.
    gain.gain.setTargetAtTime(0.2, at, 0.01);
    gain.gain.setTargetAtTime(0.11, at + dt * 0.5, 0.04);
  });
  const end = t0 + steps.length * dt;
  gain.gain.setTargetAtTime(0, end, 0.05);
  osc.start(t0);
  osc.stop(end + 0.4);
  let closed = false;
  const close = () => { if (!closed) { closed = true; void ctx.close().catch(() => undefined); } };
  osc.onended = close;
  return () => { try { osc.stop(); } catch { /* already stopped */ } close(); };
}
