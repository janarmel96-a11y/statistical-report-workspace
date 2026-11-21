// Created by Jan Armel Java Ajeno. Copyright (c) 2026. All rights reserved.
import { bucketLabel, Engine, groupConstraint } from './engine';
import type { Constraint, DatePart, FieldRef, ValueRef } from './types';

/**
 * Time playback for charts and slides: a bar race that builds up period by period, a line that grows,
 * and the callouts that point out the story on a trend (peak, low, biggest drop, biggest rise).
 */

export interface RaceFrame { key: number; label: string; bars: { name: string; value: number }[] }

/**
 * Values of each group at every period, from the first to the last. Additive values (sums, counts) build up
 * over time; averages and rates show each period on its own and keep the last known value when a group is quiet.
 */
export function buildRace(en: Engine, dim: string, value: ValueRef, date: string, cs: Constraint[], opts: { part?: DatePart; groups?: number } = {}): RaceFrame[] {
  const part = opts.part ?? 'month';
  const time: FieldRef = { col: date, part };
  const periods = [...en.groupRows(cs, time).keys()].filter((k): k is number => typeof k === 'number').sort((a, b) => a - b);
  if (periods.length < 2) return [];
  const totals = [...en.groupRows(cs, { col: dim }).keys()].filter((k) => k !== null)
    .map((g) => ({ g, v: en.evaluate(value, [...cs, groupConstraint({ col: dim }, g)]) ?? -Infinity }))
    .sort((a, b) => b.v - a.v)
    .slice(0, opts.groups ?? 12);
  if (totals.length < 2) return [];
  const additive = en.isAdditive(value);
  const running = new Map<string, number>(totals.map((t) => [String(t.g), 0]));
  return periods.map((p) => {
    for (const { g } of totals) {
      const v = en.evaluate(value, [...cs, groupConstraint(time, p), groupConstraint({ col: dim }, g)]);
      const name = String(g);
      if (additive) running.set(name, (running.get(name) ?? 0) + (v ?? 0));
      else if (v !== null) running.set(name, v);
    }
    return { key: p, label: bucketLabel(p, part), bars: [...running].map(([name, v]) => ({ name, value: Math.round(v * 100) / 100 })) };
  });
}

/** Picks how fine the playback steps are: months for a few years, quarters or years for long histories. */
export function racePart(en: Engine, date: string, cs: Constraint[]): DatePart {
  const months = en.groupRows(cs, { col: date, part: 'month' }).size;
  return months > 72 ? 'year' : months > 40 ? 'quarter' : 'month';
}

export type CalloutKind = 'peak' | 'low' | 'drop' | 'rise';
export interface Callout { index: number; kind: CalloutKind; label: string }

const signedPct = (x: number) => `${x >= 0 ? '+' : '−'}${Math.round(Math.abs(x) * 100)}%`;

/**
 * The few points a reader should notice on a trend. A drop or rise is shown only when it is large
 * (10% or more) and not already the peak or the low. The last point can be left out when its period is incomplete.
 */
export function chartCallouts(values: (number | null)[], labels: string[], fmt: (x: number) => string, opts: { skipLast?: boolean } = {}): Callout[] {
  const usable = opts.skipLast ? values.slice(0, -1) : values;
  const pts = usable.map((v, i) => ({ v, i })).filter((p): p is { v: number; i: number } => typeof p.v === 'number' && Number.isFinite(p.v));
  if (pts.length < 4) return [];
  const peak = pts.reduce((a, b) => (b.v > a.v ? b : a));
  const low = pts.reduce((a, b) => (b.v < a.v ? b : a));
  if (peak.v === low.v) return [];
  const out: Callout[] = [{ index: peak.i, kind: 'peak', label: `Peak ${fmt(peak.v)}` }, { index: low.i, kind: 'low', label: `Low ${fmt(low.v)}` }];
  let drop: { i: number; prev: number; ch: number } | null = null;
  let rise: { i: number; prev: number; ch: number } | null = null;
  for (let k = 1; k < pts.length; k++) {
    const [a, b] = [pts[k - 1], pts[k]];
    if (a.v <= 0) continue;
    const ch = (b.v - a.v) / a.v;
    if (!drop || ch < drop.ch) drop = { i: b.i, prev: a.i, ch };
    if (!rise || ch > rise.ch) rise = { i: b.i, prev: a.i, ch };
  }
  const taken = new Set([peak.i, low.i]);
  if (drop && drop.ch <= -0.1 && !taken.has(drop.i)) { out.push({ index: drop.i, kind: 'drop', label: `${signedPct(drop.ch)} vs ${labels[drop.prev]}` }); taken.add(drop.i); }
  if (rise && rise.ch >= 0.1 && !taken.has(rise.i)) out.push({ index: rise.i, kind: 'rise', label: `${signedPct(rise.ch)} vs ${labels[rise.prev]}` });
  return out;
}

/** Pitch for each point of a trend, so its shape can be heard: low values sound low, high values sound high. */
export function toneSteps(values: (number | null)[], low = 220, high = 880): (number | null)[] {
  const nums = values.filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
  if (!nums.length) return values.map(() => null);
  const [min, max] = [Math.min(...nums), Math.max(...nums)];
  // Equal steps in pitch, so a doubling of the value range sounds like an even climb.
  return values.map((v) => (typeof v === 'number' && Number.isFinite(v) ? low * (high / low) ** (max === min ? 0.5 : (v - min) / (max - min)) : null));
}
