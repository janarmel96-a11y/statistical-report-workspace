// Created by Jan Armel Java Ajeno. Copyright (c) 2026. All rights reserved.

/** Rehearsal timing and logo colors for presentations. Free of browser APIs so it can be tested. */

/** Seconds a presenter needs to say a passage, at a natural 2.4 words per second, never less than 4 seconds. */
export const speakSeconds = (text: string, wordsPerSecond = 2.4) => Math.max(4, Math.round(text.split(/\s+/).filter(Boolean).length / wordsPerSecond));

export const clock = (ms: number) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

export interface RehearsalRow { title: string; spentMs: number; plannedMs: number }

/** How a rehearsal went: total time, the expected length from the notes, and which slides ran long. */
export function rehearsal(titles: string[], notes: string[], spentMs: number[]) {
  const rows: RehearsalRow[] = titles.map((title, i) => ({ title, spentMs: spentMs[i] ?? 0, plannedMs: speakSeconds(notes[i] ?? '') * 1000 }));
  const spent = rows.reduce((s, r) => s + r.spentMs, 0);
  const planned = rows.reduce((s, r) => s + r.plannedMs, 0);
  const visited = rows.filter((r) => r.spentMs > 0);
  const longest = visited.length ? visited.reduce((a, b) => (b.spentMs > a.spentMs ? b : a)) : null;
  const long = visited.filter((r) => r.spentMs > r.plannedMs * 1.6 && r.spentMs - r.plannedMs > 20000).map((r) => r.title);
  return { rows, spent, planned, longest, long };
}

/** One line about a finished rehearsal, or null when too little of the deck was shown to judge. */
export function rehearsalNote(titles: string[], notes: string[], spentMs: number[]): string | null {
  const r = rehearsal(titles, notes, spentMs);
  if (r.rows.filter((x) => x.spentMs > 0).length < 2 || r.spent < 15000) return null;
  return `Your talk ran ${clock(r.spent)} (about ${clock(r.planned)} expected).${r.longest ? ` Longest slide: ${r.longest.title}, ${clock(r.longest.spentMs)}.` : ''}${r.long.length ? ` Consider shortening ${r.long.slice(0, 2).join(' and ')}.` : ''}`;
}

const hex = (r: number, g: number, b: number) => `#${[r, g, b].map((c) => Math.round(Math.max(0, Math.min(255, c))).toString(16).padStart(2, '0')).join('')}`;

/**
 * The main colors of a logo, from its pixels (RGBA, as a canvas gives them), most used first.
 * Transparent, near-white, near-black, and grey pixels are ignored, and similar colors count as one.
 */
export function logoColors(rgba: ArrayLike<number>, max = 5): string[] {
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>();
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    const [r, g, b, a] = [rgba[i], rgba[i + 1], rgba[i + 2], rgba[i + 3]];
    if (a < 128) continue;
    const hi = Math.max(r, g, b);
    const lo = Math.min(r, g, b);
    if (hi > 240 && lo > 225) continue;
    if (hi < 28) continue;
    if (hi - lo < 34) continue;
    const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    const x = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
    x.n++; x.r += r; x.g += g; x.b += b;
    buckets.set(key, x);
  }
  const ranked = [...buckets.values()].sort((a, b) => b.n - a.n).map((x) => [x.r / x.n, x.g / x.n, x.b / x.n]);
  const picked: number[][] = [];
  for (const c of ranked) {
    if (picked.every((p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) > 70)) picked.push(c);
    if (picked.length >= max) break;
  }
  return picked.map(([r, g, b]) => hex(r, g, b));
}
