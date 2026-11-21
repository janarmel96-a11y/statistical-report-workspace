import { describe, expect, it } from 'vitest';
import { AVATARS, avatarById, liveMouth, nameOf, syllables, videoMouth, voiceEnvelope, voiceOf } from '../src/video/avatars';

describe('presenters', () => {
  it('offers eight 3D and eight 2D characters with unique names and valid colors', () => {
    expect(AVATARS.filter((a) => a.style === '3d')).toHaveLength(8);
    expect(AVATARS.filter((a) => a.style === '2d')).toHaveLength(8);
    expect(new Set(AVATARS.map((a) => a.id)).size).toBe(AVATARS.length);
    expect(new Set(AVATARS.map((a) => a.name)).size).toBe(AVATARS.length);
    for (const a of AVATARS) {
      for (const c of [a.look.skin, a.look.shade, a.look.hair, a.look.outfit, ...a.look.bg]) expect(c).toMatch(/^#[0-9a-f]{6}$/i);
      expect(a.voice.pitch).toBeGreaterThanOrEqual(0.8);
      expect(a.voice.pitch).toBeLessThanOrEqual(1.2);
    }
  });

  it('falls back to the first character for an unknown id, and names photo presenters', () => {
    expect(avatarById('nobody').id).toBe(AVATARS[0].id);
    expect(nameOf({ kind: 'photo', image: 'data:image/png;base64,AA', name: 'Your photo' })).toBe('Your photo');
    expect(voiceOf({ kind: 'photo', image: '', name: '' }).pitch).toBe(1);
    expect(voiceOf({ kind: 'character', id: 'samuel' }).label).toBe('Steady, low pitch');
  });
});

describe('mouth movement', () => {
  it('keeps the talking rhythm between closed and open', () => {
    for (let t = 0; t < 5; t += 0.037) { const m = syllables(t); expect(m).toBeGreaterThanOrEqual(0); expect(m).toBeLessThanOrEqual(1); }
  });

  it('follows a recorded voice: quiet is closed, loud is open', () => {
    const rate = 3000;
    const samples = new Float32Array(rate * 2);
    // One second of silence, then one second of a loud tone.
    for (let i = rate; i < samples.length; i++) samples[i] = Math.sin(i / 3) * 0.8;
    const env = voiceEnvelope(samples, rate, 30);
    expect(env.length).toBe(60);
    expect(videoMouth(0.5, true, env)).toBe(0);
    expect(videoMouth(1.5, false, env)).toBeGreaterThan(0.9);
  });

  it('rests the mouth when no one speaks', () => {
    expect(videoMouth(1, false)).toBe(0);
    expect(liveMouth(1000, { speaking: false, lastWord: 900, words: true })).toBe(0);
  });

  it('opens on each spoken word and closes soon after', () => {
    const fresh = liveMouth(1000, { speaking: true, lastWord: 990, words: true });
    const later = liveMouth(1000, { speaking: true, lastWord: 650, words: true });
    expect(fresh).toBeGreaterThan(0.6);
    expect(later).toBeLessThan(fresh);
    expect(liveMouth(1000, { speaking: true, lastWord: 100, words: true })).toBe(0.05);
  });
});
