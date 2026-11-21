// Created by Jan Armel Java Ajeno. Copyright (c) 2026. All rights reserved.
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Pause, Play, RotateCcw } from 'lucide-react';
import type { EChartsCoreOption } from 'echarts/core';
import { Engine } from '../core/engine';
import { formatNumber } from '../core/format';
import { pickPlan } from '../core/insights';
import { activeField, queryCategories, visualConstraints, type Visual } from '../core/report';
import { buildRace, racePart, type RaceFrame } from '../core/timeline';
import type { Constraint, ValueRef } from '../core/types';
import { vizTheme, type VizTheme } from './chartOptions';
import { Modal } from './common';
import { EChart } from './EChart';

/** What a time playback shows: groups racing as they build up, or a trend line growing period by period. */
export type TimeSpec =
  | { mode: 'race'; title: string; frames: RaceFrame[]; names: string[]; fmt: (x: number) => string; value: string; dim: string }
  | { mode: 'grow'; title: string; labels: string[]; values: (number | null)[]; fmt: (x: number) => string; value: string };

const compact = (en: Engine, v: ValueRef) => (x: number) => formatNumber(x, { ...en.valueFormat(v), compact: true });

/** A race for a chart of groups when the data has dates, or a growing line for a chart over time. */
export function timeSpec(en: Engine, v: Visual, pageCs: Constraint[]): TimeSpec | null {
  const value = v.values[0];
  const field = activeField(v);
  if (!value || !field) return null;
  const cs = visualConstraints(v, pageCs);
  const col = en.column(field.col);
  if (col?.type === 'date' && field.part) {
    const r = queryCategories(en, field, [value], cs);
    if (r.categories.length < 3 || !r.series[0]) return null;
    return { mode: 'grow', title: v.title, labels: r.categories.map((c) => c.label), values: r.series[0].data, fmt: compact(en, value), value: en.valueLabel(value) };
  }
  const date = pickPlan(en).date;
  if (!date || col?.type === 'date' || col?.type === 'number') return null;
  return raceSpec(en, field.col, value, date, cs, v.title);
}

export function raceSpec(en: Engine, dim: string, value: ValueRef, date: string, cs: Constraint[], title?: string): TimeSpec | null {
  const frames = buildRace(en, dim, value, date, cs, { part: racePart(en, date, cs), groups: 10 });
  if (frames.length < 3) return null;
  const last = frames[frames.length - 1].bars;
  const names = [...last].sort((a, b) => b.value - a.value).map((b) => b.name);
  return { mode: 'race', title: title ?? `${en.valueLabel(value)} by ${dim} over time`, frames, names, fmt: compact(en, value), value: en.valueLabel(value), dim };
}

export const specLength = (s: TimeSpec) => (s.mode === 'race' ? s.frames.length : s.labels.length);
export const specLabel = (s: TimeSpec, i: number) => (s.mode === 'race' ? s.frames[i]?.label : s.labels[i]) ?? '';

function stamp(t: VizTheme, text: string) {
  return { type: 'text', right: 26, bottom: 34, z: 0, silent: true, style: { text, font: '800 46px system-ui, sans-serif', fill: t.dark ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.13)' } };
}

export function playbackOption(s: TimeSpec, i: number, t: VizTheme, stepMs: number): EChartsCoreOption {
  const axisLabel = { color: t.secondary, fontSize: 11 };
  if (s.mode === 'race') {
    const frame = s.frames[Math.min(i, s.frames.length - 1)];
    const byName = new Map(frame.bars.map((b) => [b.name, b.value]));
    return {
      animationDuration: 0, animationDurationUpdate: stepMs, animationEasing: 'linear', animationEasingUpdate: 'linear',
      grid: { left: 8, right: 64, top: 8, bottom: 8, containLabel: true },
      xAxis: { type: 'value', max: 'dataMax', axisLabel: { ...axisLabel, formatter: s.fmt }, splitLine: { lineStyle: { color: t.grid } } },
      yAxis: { type: 'category', data: s.names, inverse: true, max: Math.min(s.names.length, 10) - 1, axisLabel: { ...axisLabel, fontSize: 12, width: 120, overflow: 'truncate' }, axisLine: { lineStyle: { color: t.axis } }, axisTick: { show: false }, animationDuration: 300, animationDurationUpdate: 300 },
      series: [{
        type: 'bar', realtimeSort: true, barMaxWidth: 34,
        data: s.names.map((n, k) => ({ value: byName.get(n) ?? 0, itemStyle: { color: t.series[k % t.series.length], borderRadius: [0, 5, 5, 0] } })),
        label: { show: true, position: 'right', valueAnimation: true, color: t.ink, fontWeight: 600, formatter: (p: { value: number }) => s.fmt(p.value) },
      }],
      graphic: [stamp(t, frame.label)],
    };
  }
  const k = Math.min(i, s.labels.length - 1);
  const shown = s.values.map((v, j) => (j <= k ? v : null));
  const nums = s.values.filter((v): v is number => typeof v === 'number');
  const color = t.series[0];
  return {
    animationDuration: 0, animationDurationUpdate: stepMs, animationEasingUpdate: 'linear',
    grid: { left: 8, right: 24, top: 30, bottom: 8, containLabel: true },
    xAxis: { type: 'category', data: s.labels, boundaryGap: false, axisLabel: { ...axisLabel, hideOverlap: true }, axisLine: { lineStyle: { color: t.axis } }, axisTick: { show: false } },
    yAxis: { type: 'value', min: Math.min(0, ...nums), max: Math.max(...nums) * 1.08, axisLabel: { ...axisLabel, formatter: s.fmt }, splitLine: { lineStyle: { color: t.grid } } },
    series: [{
      type: 'line', data: shown, showSymbol: false, smooth: 0.2, lineStyle: { width: 3, color }, areaStyle: { color, opacity: 0.14 },
      markPoint: typeof shown[k] === 'number' ? { symbol: 'circle', symbolSize: 12, itemStyle: { color, borderColor: t.surface, borderWidth: 3 }, label: { show: true, position: 'top', distance: 10, formatter: s.fmt(shown[k] as number), color: t.ink, fontWeight: 700, fontSize: 13 }, data: [{ coord: [k, shown[k]] }] } : undefined,
    }],
    graphic: [stamp(t, s.labels[k])],
  };
}

/** Steps through the periods. Stops at the last one. */
export function usePlayback(count: number, stepMs: number, autoPlay: boolean) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(autoPlay);
  useEffect(() => {
    if (!playing) return;
    if (index >= count - 1) { setPlaying(false); return; }
    const t = setTimeout(() => setIndex((i) => i + 1), stepMs);
    return () => clearTimeout(t);
  }, [playing, index, count, stepMs]);
  return {
    index, playing,
    toggle: () => { if (index >= count - 1) { setIndex(0); setPlaying(true); } else setPlaying(!playing); },
    restart: () => { setIndex(0); setPlaying(true); },
    seek: (i: number) => { setPlaying(false); setIndex(Math.max(0, Math.min(count - 1, i))); },
  };
}

/** The playback chart. With `totalMs`, it plays once through in about that time. */
export function TimePlayback({ spec, dark, palette, totalMs = 9000, autoPlay = true, controls = true }: { spec: TimeSpec; dark: boolean; palette: 'standard' | 'bright'; totalMs?: number; autoPlay?: boolean; controls?: boolean }) {
  const n = specLength(spec);
  const [speed, setSpeed] = useState(1);
  const stepMs = Math.max(160, Math.round(totalMs / Math.max(1, n - 1) / speed));
  const p = usePlayback(n, stepMs, autoPlay);
  const theme = useMemo(() => vizTheme(dark, palette), [dark, palette]);
  const option = useMemo(() => playbackOption(spec, p.index, theme, stepMs), [spec, p.index, theme, stepMs]);
  return (
    <div className="playback">
      <div className="playback-chart"><EChart option={option} merge label={`${spec.title}, ${specLabel(spec, p.index)}`} patterns={false} /></div>
      {controls && (
        <div className="playback-bar">
          <button className="icon-btn" aria-label={p.playing ? 'Pause' : 'Play over time'} onClick={p.toggle}>{p.playing ? <Pause size={16} /> : <Play size={16} />}</button>
          <button className="icon-btn" aria-label="Play from the start" onClick={p.restart}><RotateCcw size={15} /></button>
          <input type="range" aria-label="Period" min={0} max={n - 1} value={p.index} onChange={(e) => p.seek(Number(e.target.value))} />
          <b className="playback-now" aria-live="polite">{specLabel(spec, p.index)}</b>
          <select aria-label="Speed" value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
            <option value={0.5}>Slow</option><option value={1}>Normal</option><option value={2}>Fast</option>
          </select>
        </div>
      )}
    </div>
  );
}

/** Drawn at page level, because report cards are moved with CSS transforms that would trap a fixed dialog inside the card. */
export function TimePlayerDialog({ spec, dark, palette, onClose }: { spec: TimeSpec; dark: boolean; palette: 'standard' | 'bright'; onClose: () => void }) {
  return createPortal(
    <Modal wide title={spec.mode === 'race' ? `${spec.value} by ${spec.dim}, over time` : `${spec.value} over time`} onClose={onClose}>
      <TimePlayback spec={spec} dark={dark} palette={palette} totalMs={Math.min(14000, 450 * specLength(spec))} />
      <p className="hint">{spec.mode === 'race' ? 'Totals build up period by period, and the bars reorder as the leaders change.' : 'The line draws one period at a time. Drag the slider to stop at any period.'}</p>
    </Modal>,
    document.body,
  );
}
