// Created by Jan Armel Java Ajeno. Copyright (c) 2026. All rights reserved.
import { useMemo } from 'react';
import { AlertTriangle, BrainCircuit, CheckCircle2, History, Info, Sparkles, TrendingDown, TrendingUp, Minus } from 'lucide-react';
import { analyzeReport, type AnalystBrief } from '../core/analyst';
import { formatNumber } from '../core/format';
import { pickPlan } from '../core/insights';
import { queryCategories } from '../core/report';
import { buildStory, type StoryKpi } from '../core/story';
import type { Constraint } from '../core/types';
import { useStore } from '../state/store';
import { forecastOption } from './analystChart';
import { sentence } from './narrator';
import { raceSpec, TimePlayback, type TimeSpec } from './TimePlayer';
import { CountUp } from './CountUp';
import { EChart } from './EChart';

/**
 * The story slides of Present mode: they open the presentation before the report pages and close it after them.
 * Every slide animates in, numbers count up, and the forecast chart draws itself.
 */

export type DeckSlide =
  | { kind: 'title'; title: string; subtitle: string; organization?: string }
  | { kind: 'summary'; brief: AnalystBrief }
  | { kind: 'kpis'; kpis: StoryKpi[] }
  | { kind: 'forecast'; brief: AnalystBrief }
  | { kind: 'time'; spec: TimeSpec }
  | { kind: 'insights'; brief: AnalystBrief }
  | { kind: 'actions'; brief: AnalystBrief; title: string };

export interface StoryDeck {
  intro: DeckSlide[];
  outro: DeckSlide[];
  /** What the voice says on each report page, by page id. */
  pages: Record<string, string>;
}

export function useStoryDeck(cs: Constraint[], active: boolean): StoryDeck {
  const en = useStore((s) => s.engine);
  const report = useStore((s) => s.report);
  const findings = useStore((s) => s.findings);
  const disabled = useStore((s) => s.disabled);
  return useMemo(() => {
    if (!active || !en || !report) return { intro: [], outro: [], pages: {} };
    const used = findings.filter((f) => !disabled.includes(f.id));
    const brief = analyzeReport(en, used, cs);
    const scenes = buildStory(en, report, used, cs, { detail: 'detailed', filterText: '' });
    const kpis = scenes.find((s) => s.kind === 'kpis')?.kpis ?? [];
    // One slide plays the data over time: groups racing as they build up, or the trend drawing itself.
    const plan = pickPlan(en);
    let time: TimeSpec | null = null;
    if (plan.metric && plan.date) {
      if (plan.dims[0] && en.isAdditive(plan.metric)) time = raceSpec(en, plan.dims[0], plan.metric, plan.date, cs);
      if (!time) {
        const r = queryCategories(en, { col: plan.date, part: 'month' }, [plan.metric], cs);
        const metric = plan.metric;
        if (r.categories.length >= 4 && r.series[0]) time = { mode: 'grow', title: `${en.valueLabel(metric)} over time`, labels: r.categories.map((c) => c.label), values: r.series[0].data, fmt: (x) => formatNumber(x, { ...en.valueFormat(metric), compact: true }), value: en.valueLabel(metric) };
      }
    }
    const intro: DeckSlide[] = [
      { kind: 'title', title: report.title, subtitle: brief.summary[0] ?? '', organization: report.design?.organization },
      { kind: 'summary', brief },
      ...(kpis.length ? [{ kind: 'kpis' as const, kpis: kpis.slice(0, 4) }] : []),
      ...(time ? [{ kind: 'time' as const, spec: time }] : []),
      ...(brief.forecast ? [{ kind: 'forecast' as const, brief }] : []),
      ...(brief.drivers.length || brief.risks.length ? [{ kind: 'insights' as const, brief }] : []),
    ];
    // Each report page is narrated from the plain-language story of its own charts.
    const pages = Object.fromEntries(report.pages.map((p) => {
      const ids = new Set(p.visuals.map((v) => v.id));
      const told = scenes.filter((x) => x.visualId && ids.has(x.visualId)).slice(0, 2).map((x) => x.narration);
      return [p.id, [sentence(p.name), ...told].join(' ')];
    }));
    return { intro, outro: [{ kind: 'actions', brief, title: report.title }], pages };
  }, [active, en, report, findings, disabled, cs]);
}

/** What the voice says on a story slide. */
export function slideNarration(slide: DeckSlide): string {
  switch (slide.kind) {
    case 'title': return [slide.title, slide.subtitle].map(sentence).join(' ');
    case 'summary': return [slide.brief.headline, ...slide.brief.summary.slice(1, 5)].map(sentence).join(' ');
    case 'kpis': return `Key figures. ${slide.kpis.map((k) => sentence(`${k.label}: ${k.value}${k.note ? `, ${k.note}` : ''}`)).join(' ')}`;
    case 'forecast': return sentence(slide.brief.forecast?.text ?? '');
    case 'time': return timeNarration(slide.spec);
    case 'insights': return [...slide.brief.drivers.slice(0, 3).map((d) => d.text), ...slide.brief.risks.slice(0, 2).map((r) => r.text)].map(sentence).join(' ');
    case 'actions': return `What to do next. ${slide.brief.actions.map(sentence).join(' ')}`;
  }
}

/** A short name for a story slide, for the presenter view. */
export function slideTitle(slide: DeckSlide): string {
  switch (slide.kind) {
    case 'title': return 'Title';
    case 'summary': return 'Summary';
    case 'kpis': return 'Key figures';
    case 'time': return 'Over time';
    case 'forecast': return 'Forecast';
    case 'insights': return 'What the analysis found';
    case 'actions': return 'Recommendations';
  }
}

function timeNarration(s: TimeSpec): string {
  if (s.mode === 'race') {
    const last = s.frames[s.frames.length - 1];
    const top = [...last.bars].sort((a, b) => b.value - a.value);
    return `Here is how ${s.value} built up by ${s.dim}, from ${s.frames[0].label} to ${last.label}. By the end, ${top[0].name} leads with ${s.fmt(top[0].value)}${top[1] ? `, ahead of ${top[1].name} with ${s.fmt(top[1].value)}` : ''}.`;
  }
  const pts = s.values.map((v, i) => ({ v, i })).filter((p): p is { v: number; i: number } => typeof p.v === 'number');
  const peak = pts.reduce((a, b) => (b.v > a.v ? b : a), pts[0]);
  return `Here is ${s.value} over time, from ${s.labels[0]} to ${s.labels[s.labels.length - 1]}.${peak ? ` The highest point was ${s.fmt(peak.v)} in ${s.labels[peak.i]}.` : ''}`;
}

const stagger = (i: number, base = 250) => ({ animationDelay: `${base + i * 160}ms` });

export function StorySlideView({ slide, index }: { slide: DeckSlide; index: number }) {
  const dark = document.documentElement.dataset.theme === 'dark';
  const motion = ['zoom', 'rise', 'slide'][index % 3];
  if (slide.kind === 'title') {
    return (
      <section className={`story-slide title ${motion}`} aria-label="Title slide">
        <div className="story-glow" aria-hidden="true" />
        {slide.organization && <small className="story-kicker" style={stagger(0, 100)}>{slide.organization}</small>}
        <span className="story-chip" style={stagger(0, 150)}><Sparkles size={15} /> Automatic presentation</span>
        <h1 style={stagger(1)}>{slide.title}</h1>
        <p style={stagger(2)}>{slide.subtitle}</p>
      </section>
    );
  }
  if (slide.kind === 'summary') {
    const b = slide.brief;
    const Icon = b.trend?.direction === 'up' ? TrendingUp : b.trend?.direction === 'down' ? TrendingDown : Minus;
    return (
      <section className={`story-slide ${motion}`} aria-label="Summary">
        <small className="story-kicker"><BrainCircuit size={15} /> Analyst</small>
        <h2 style={stagger(0, 80)}>{b.headline}</h2>
        <ul className="story-points">{b.summary.slice(1, 5).map((s, i) => <li key={i} style={stagger(i)}>{s}</li>)}</ul>
        {b.trend && <p className={`story-trend ${b.trend.direction}`} style={stagger(5)}><Icon size={18} /> {b.trend.direction === 'flat' ? 'No significant trend' : `Significant ${b.trend.direction}ward trend`}</p>}
      </section>
    );
  }
  if (slide.kind === 'kpis') {
    return (
      <section className={`story-slide ${motion}`} aria-label="Key figures">
        <small className="story-kicker">Key figures</small>
        <div className="story-kpis">{slide.kpis.map((k, i) => (
          <div key={k.label} className="story-kpi" style={stagger(i, 120)}>
            <span>{k.label}</span>
            <b><CountUp text={k.value} /></b>
            {k.note && <small className={k.note.startsWith('Down') ? 'down' : 'up'}>{k.note}</small>}
          </div>
        ))}</div>
      </section>
    );
  }
  if (slide.kind === 'forecast') {
    const f = slide.brief.forecast!;
    return (
      <section className={`story-slide ${motion}`} aria-label="Forecast">
        <small className="story-kicker"><BrainCircuit size={15} /> Forecast</small>
        <h2 style={stagger(0, 80)}>{f.text.split('. ')[0]}.</h2>
        <div className="story-chart" style={stagger(1)}><EChart option={forecastOption(slide.brief, dark, true)} label={f.text} patterns={false} /></div>
        <p className="story-note" style={stagger(3)}>{f.method}{f.mape !== null ? ` · backtest error about ${(f.mape * 100).toFixed(0)}%` : ''} · shaded band shows the 95% range</p>
      </section>
    );
  }
  if (slide.kind === 'time') {
    const palette = useStore.getState().palette;
    return (
      <section className={`story-slide ${motion}`} aria-label="Over time">
        <small className="story-kicker"><History size={15} /> Over time</small>
        <h2 style={stagger(0, 80)}>{slide.spec.mode === 'race' ? `How ${slide.spec.value} built up by ${slide.spec.dim}` : `${slide.spec.value}, period by period`}</h2>
        <div className="story-chart" style={stagger(1)}><TimePlayback spec={slide.spec} dark={dark} palette={palette} totalMs={7500} controls={false} /></div>
      </section>
    );
  }
  if (slide.kind === 'insights') {
    const b = slide.brief;
    return (
      <section className={`story-slide ${motion}`} aria-label="What drives the numbers">
        <small className="story-kicker">What the analysis found</small>
        <div className="story-columns">
          <div>
            <h3>What drives the numbers</h3>
            <ul className="story-points small">{b.drivers.slice(0, 3).map((d, i) => (
              <li key={d.dim} style={stagger(i)}><span className={`story-meter ${d.level}`}><i style={{ width: `${Math.max(8, Math.min(100, d.strength * 100))}%` }} /></span>{d.text}</li>
            ))}</ul>
          </div>
          <div>
            <h3>Risks and unusual results</h3>
            {b.risks.length ? <ul className="story-points small">{b.risks.slice(0, 4).map((r, i) => (
              <li key={i} className={`risk ${r.level}`} style={stagger(i + 3)}>{r.level === 'low' ? <Info size={16} /> : <AlertTriangle size={16} />}{r.text}</li>
            ))}</ul> : <p className="story-ok" style={stagger(3)}><CheckCircle2 size={18} /> No anomalies or open data issues.</p>}
          </div>
        </div>
      </section>
    );
  }
  return (
    <section className={`story-slide closing ${motion}`} aria-label="Recommended actions">
      <div className="story-glow" aria-hidden="true" />
      <small className="story-kicker"><Sparkles size={15} /> Recommendations</small>
      <h2 style={stagger(0, 80)}>What to do next</h2>
      <ol className="story-points">{slide.brief.actions.map((a, i) => <li key={i} style={stagger(i)}>{a}</li>)}</ol>
      <p className="story-note" style={stagger(slide.brief.actions.length + 1)}>Confidence: {slide.brief.confidence.level}. {slide.brief.confidence.reason}</p>
    </section>
  );
}
