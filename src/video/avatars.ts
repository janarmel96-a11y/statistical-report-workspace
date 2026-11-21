// Created by Jan Armel Java Ajeno. Copyright (c) 2026. All rights reserved.

/**
 * Presenters for videos and Present mode. Every character is drawn on the device in code, in a 3D cartoon
 * or a 2D cartoon style, so no pictures are downloaded. A person can also use their own photo.
 */

export type AvatarStyle = '3d' | '2d';
export type HairStyle = 'short' | 'buzz' | 'curly' | 'long' | 'bob' | 'bun' | 'wavy' | 'braids' | 'swept';
export type Outfit = 'blazer' | 'tshirt' | 'sweater' | 'shirt';
export type Extra = 'glasses' | 'beard' | 'earrings';

export interface AvatarLook {
  skin: string;
  shade: string;
  hair: string;
  hairStyle: HairStyle;
  outfit: string;
  outfitStyle: Outfit;
  extras: Extra[];
  bg: [string, string];
}

export interface Avatar {
  id: string;
  name: string;
  style: AvatarStyle;
  /** How the voice is tuned for this presenter: pitch and speed relative to the device voice. */
  voice: { label: string; pitch: number; rate: number };
  look: AvatarLook;
}

const a = (id: string, name: string, style: AvatarStyle, label: string, pitch: number, rate: number, look: AvatarLook): Avatar => ({ id, name, style, voice: { label, pitch, rate }, look });

export const AVATARS: Avatar[] = [
  a('maya', 'Maya', '3d', 'Warm, higher pitch', 1.15, 1, { skin: '#c98e6b', shade: '#a26a4c', hair: '#2a1a12', hairStyle: 'long', outfit: '#5d7fb3', outfitStyle: 'sweater', extras: ['earrings'], bg: ['#eef2f7', '#cdd8e6'] }),
  a('leo', 'Leo', '3d', 'Friendly, medium pitch', 1, 1.02, { skin: '#8d5a3b', shade: '#6b4129', hair: '#1a110c', hairStyle: 'curly', outfit: '#34495e', outfitStyle: 'tshirt', extras: [], bg: ['#f3ece2', '#dccab2'] }),
  a('aisha', 'Aisha', '3d', 'Bright, higher pitch', 1.2, 1.03, { skin: '#6b412a', shade: '#4f2f1e', hair: '#120c09', hairStyle: 'braids', outfit: '#c0612d', outfitStyle: 'blazer', extras: ['earrings'], bg: ['#f6ebe4', '#e2c9b8'] }),
  a('daniel', 'Daniel', '3d', 'Calm, lower pitch', 0.85, 0.97, { skin: '#e2b48f', shade: '#c08d6c', hair: '#5a3b24', hairStyle: 'swept', outfit: '#33415c', outfitStyle: 'blazer', extras: ['glasses'], bg: ['#e9edf2', '#c7d0db'] }),
  a('rosa', 'Rosa', '3d', 'Gentle, medium pitch', 1.02, 0.95, { skin: '#d9a27c', shade: '#b47e5d', hair: '#8c8a88', hairStyle: 'bob', outfit: '#7b4f8a', outfitStyle: 'sweater', extras: ['glasses'], bg: ['#f1edf5', '#d8cfe2'] }),
  a('kenji', 'Kenji', '3d', 'Clear, medium pitch', 0.95, 1, { skin: '#e8c19d', shade: '#c79e7a', hair: '#141414', hairStyle: 'short', outfit: '#1f6e5c', outfitStyle: 'shirt', extras: [], bg: ['#e8f2ee', '#c4dcd2'] }),
  a('nora', 'Nora', '3d', 'Bright, medium pitch', 1.08, 1.02, { skin: '#f1cdb0', shade: '#d3a888', hair: '#b5651d', hairStyle: 'bun', outfit: '#a23b56', outfitStyle: 'blazer', extras: [], bg: ['#f7ecef', '#e6ccd4'] }),
  a('samuel', 'Samuel', '3d', 'Steady, low pitch', 0.8, 0.94, { skin: '#5b3826', shade: '#43281a', hair: '#d4d2cf', hairStyle: 'buzz', outfit: '#283548', outfitStyle: 'sweater', extras: ['beard'], bg: ['#ebeae6', '#cfcbc2'] }),
  a('bea', 'Bea', '2d', 'Soft, higher pitch', 1.18, 0.98, { skin: '#f0c7a5', shade: '#d9a985', hair: '#3b2416', hairStyle: 'long', outfit: '#e07a5f', outfitStyle: 'tshirt', extras: [], bg: ['#fbe9dc', '#f3d2bd'] }),
  a('marco', 'Marco', '2d', 'Informative, low pitch', 0.85, 0.97, { skin: '#c68b62', shade: '#a66f4a', hair: '#1d1410', hairStyle: 'short', outfit: '#3d5a80', outfitStyle: 'shirt', extras: ['beard'], bg: ['#e4edf6', '#c6d7ea'] }),
  a('lina', 'Lina', '2d', 'Bright, higher pitch', 1.2, 1.02, { skin: '#8a5536', shade: '#6d4027', hair: '#0f0a08', hairStyle: 'curly', outfit: '#81b29a', outfitStyle: 'sweater', extras: ['earrings'], bg: ['#e8f4ec', '#cbe5d4'] }),
  a('paolo', 'Paolo', '2d', 'Relaxed, medium pitch', 1, 0.98, { skin: '#e3b08a', shade: '#c48f69', hair: '#6b4a2f', hairStyle: 'wavy', outfit: '#6d597a', outfitStyle: 'tshirt', extras: [], bg: ['#f0eaf4', '#d9cde2'] }),
  a('ines', 'Ines', '2d', 'Clear, medium pitch', 1.05, 1, { skin: '#d49a73', shade: '#b47a55', hair: '#2b1b13', hairStyle: 'bob', outfit: '#355070', outfitStyle: 'blazer', extras: ['glasses'], bg: ['#e6edf4', '#c9d5e3'] }),
  a('tomas', 'Tomas', '2d', 'Calm, lower pitch', 0.82, 0.95, { skin: '#f2d0b4', shade: '#d6b090', hair: '#c9c7c4', hairStyle: 'swept', outfit: '#4a4e69', outfitStyle: 'blazer', extras: ['glasses'], bg: ['#eceef3', '#d0d4e0'] }),
  a('grace', 'Grace', '2d', 'Confident, medium pitch', 1.02, 1.01, { skin: '#6e4430', shade: '#553222', hair: '#1a1210', hairStyle: 'bun', outfit: '#bc4749', outfitStyle: 'blazer', extras: ['earrings'], bg: ['#f7e7e6', '#ebc9c7'] }),
  a('andres', 'Andres', '2d', 'Warm, low pitch', 0.88, 0.96, { skin: '#b77b55', shade: '#99613e', hair: '#3a3a3a', hairStyle: 'short', outfit: '#2a9d8f', outfitStyle: 'sweater', extras: ['beard'], bg: ['#e3f3f1', '#c2e2dd'] }),
];

export const STYLE_NAMES: Record<AvatarStyle | 'photo', string> = { '3d': '3D Cartoon', '2d': '2D Cartoon', photo: 'Your photo' };

/** The presenter chosen for a video or for Present mode: one of the characters, or a photo. */
export type AvatarChoice = { kind: 'character'; id: string } | { kind: 'photo'; image: string; name: string };

export const DEFAULT_AVATAR: AvatarChoice = { kind: 'character', id: 'maya' };
export const PHOTO_VOICE = { label: 'Your device voice', pitch: 1, rate: 1 };

export const avatarById = (id: string) => AVATARS.find((x) => x.id === id) ?? AVATARS[0];
export const voiceOf = (c: AvatarChoice) => (c.kind === 'photo' ? PHOTO_VOICE : avatarById(c.id).voice);
export const nameOf = (c: AvatarChoice) => (c.kind === 'photo' ? c.name : avatarById(c.id).name);

/* ---------- Mouth movement ---------- */

/** A natural talking rhythm, about four to five syllables a second with small pauses, from 0 (closed) to 1 (open). */
export function syllables(t: number): number {
  const beat = Math.abs(Math.sin(t * 9.4));
  const phrase = 0.55 + 0.45 * Math.sin(t * 2.6 + 0.8) ** 2;
  return Math.min(1, 0.12 + 0.88 * beat * phrase);
}

/**
 * Loudness of a recorded voice, 30 times a second, from 0 to 1, so the mouth follows the real voice.
 * Scaled by a loud (95th percentile) moment rather than the loudest one, so one peak does not shrink the rest.
 */
export function voiceEnvelope(samples: ArrayLike<number>, sampleRate: number, fps = 30): Float32Array {
  const step = Math.max(1, Math.round(sampleRate / fps));
  const frames = Math.ceil(samples.length / step);
  const out = new Float32Array(frames);
  for (let f = 0; f < frames; f++) {
    let sum = 0;
    const end = Math.min(samples.length, (f + 1) * step);
    for (let i = f * step; i < end; i++) sum += samples[i] * samples[i];
    out[f] = Math.sqrt(sum / Math.max(1, end - f * step));
  }
  const sorted = Array.from(out).sort((x, y) => x - y);
  const loud = sorted[Math.floor(sorted.length * 0.95)] || 1;
  const quiet = sorted[Math.floor(sorted.length * 0.2)] ?? 0;
  for (let f = 0; f < frames; f++) out[f] = Math.max(0, Math.min(1, (out[f] - quiet * 1.2) / Math.max(1e-6, loud - quiet * 1.2)));
  return out;
}

/** How open the mouth is in a video at time t of a scene. */
export function videoMouth(t: number, speaking: boolean, envelope?: Float32Array): number {
  if (envelope?.length) return envelope[Math.min(envelope.length - 1, Math.max(0, Math.floor(t * 30)))];
  return speaking ? syllables(t) : 0;
}

/**
 * How open the mouth is while a device voice speaks in Present mode. Browsers report when each word starts:
 * the mouth opens on the word and closes over about a fifth of a second. Voices that do not report words use the talking rhythm.
 */
export function liveMouth(nowMs: number, activity: { speaking: boolean; lastWord: number; words: boolean }): number {
  if (!activity.speaking) return 0;
  if (!activity.words) return syllables(nowMs / 1000);
  const since = nowMs - activity.lastWord;
  if (since < 0 || since > 600) return 0.05;
  return Math.max(0.06, Math.exp(-since / 170)) * (0.7 + 0.3 * Math.abs(Math.sin(nowMs / 48)));
}
