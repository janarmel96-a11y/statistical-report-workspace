// Created by Jan Armel Java Ajeno. Copyright (c) 2026. All rights reserved.
import { useMemo } from 'react';
import { ClipboardList, HeartPulse, Sparkles, TrendingDown, TrendingUp, Users, UserPlus } from 'lucide-react';
import type { MswdReport } from '../core/mswd';
import type { MswdBrief } from '../core/mswdAnalyst';
import { mswdDeck } from '../core/mswdDeck';
import { forecastOption, rankedBarsOption } from './analystChart';
import { CountUp } from './CountUp';
import { DeckPlayer, type DeckItem } from './DeckPlayer';
import { EChart } from './EChart';

const n = (v: number) => Math.round(v).toLocaleString('en-US');
const COLORS = ['#1c5cab', '#b8860b', '#0f8a6d', '#c0357a', '#6d3fc4'];
const stagger = (i: number, base = 250) => ({ animationDelay: `${base + i * 160}ms` });

function donut(rows: { name: string; value: number }[], dark: boolean) {
  const ink = dark ? '#c9d3e0' : '#52606f';
  return {
    animationDuration: 1100, animationEasing: 'cubicOut' as const,
    tooltip: { trigger: 'item' },
    legend: { bottom: 0, textStyle: { color: ink, fontSize: 12 } },
    series: [{
      type: 'pie', radius: ['46%', '72%'], center: ['50%', '45%'], itemStyle: { borderColor: dark ? '#1a1a19' : '#fff', borderWidth: 2 },
      label: { formatter: '{b}\n{d}%', color: ink, fontSize: 12 },
      data: rows.map((r, i) => ({ name: r.name, value: r.value, itemStyle: { color: COLORS[i % COLORS.length] } })),
    }],
  };
}

/** The monthly MSWD briefing as a narrated, animated deck. */
export default function MswdDeckView({ report, brief, organization, onClose }: { report: MswdReport; brief: MswdBrief | null; organization?: string; onClose: () => void }) {
  const dark = document.documentElement.dataset.theme === 'dark';
  const slides = useMemo<DeckItem[]>(() => {
    const d = mswdDeck(report, brief);
    if (!d) return [];
    const Trend = (d.change ?? 0) >= 0 ? TrendingUp : TrendingDown;
    const both = d.newPatients + d.oldPatients;
    const out: DeckItem[] = [
      {
        title: 'Title', notes: d.notes.title,
        body: (
          <section className="story-slide title zoom" aria-label="Title slide">
            <div className="story-glow" aria-hidden="true" />
            {organization && <small className="story-kicker" style={stagger(0, 100)}>{organization}</small>}
            <span className="story-chip" style={stagger(0, 150)}><HeartPulse size={15} /> MSWD performance briefing</span>
            <h1 style={stagger(1)}>{d.month}</h1>
            <p style={stagger(2)}>{n(d.entries)} entries · {d.workers.length} RSWs{d.partial ? ` · ${d.partial} is still being filled in` : ''}</p>
          </section>
        ),
      },
      {
        title: 'Patients this month', notes: d.notes.numbers,
        body: (
          <section className="story-slide rise" aria-label="Patients this month">
            <small className="story-kicker"><Users size={15} /> Patients catered</small>
            <h2 style={stagger(0, 80)}>{n(d.total)} patients in {d.month}</h2>
            <div className="story-kpis">
              <div className="story-kpi" style={stagger(0, 120)}><span>{d.month}</span><b><CountUp text={n(d.total)} /></b>{d.change !== undefined && <small className={d.change >= 0 ? 'up' : 'down'}><Trend size={14} /> {d.change >= 0 ? 'Up' : 'Down'} {Math.round(Math.abs(d.change) * 100)}%</small>}</div>
              {d.previousTotal !== undefined && <div className="story-kpi" style={stagger(1, 120)}><span>{d.previous}</span><b><CountUp text={n(d.previousTotal)} /></b></div>}
              {d.average !== undefined && <div className="story-kpi" style={stagger(2, 120)}><span>Average per month</span><b><CountUp text={n(d.average)} /></b></div>}
            </div>
          </section>
        ),
      },
    ];
    if (d.workers.length) out.push({
      title: 'Workload by RSW', notes: d.notes.workload,
      body: (
        <section className="story-slide slide" aria-label="Workload by RSW">
          <small className="story-kicker"><ClipboardList size={15} /> Workload by RSW</small>
          <h2 style={stagger(0, 80)}>Patients per RSW, {d.month}</h2>
          <div className="story-chart" style={{ ...stagger(1), height: `min(60vh, ${Math.max(220, d.workers.length * 30 + 30)}px)` }}><EChart option={rankedBarsOption(d.workers.map((w) => ({ label: w.name, value: w.value })), dark)} label={`Patients per RSW in ${d.month}`} patterns={false} /></div>
        </section>
      ),
    });
    if (d.types.length || d.classes.length) out.push({
      title: 'Patient mix', notes: d.notes.mix,
      body: (
        <section className="story-slide zoom" aria-label="Type of patient and classification">
          <small className="story-kicker"><HeartPulse size={15} /> Patient mix</small>
          <h2 style={stagger(0, 80)}>Type of patient and classification</h2>
          <div className="story-columns">
            {d.types.length > 0 && <div className="story-chart" style={stagger(1)}><h3>Type of patient</h3><EChart option={donut(d.types, dark)} label="Patients by type" patterns={false} /></div>}
            {d.classes.length > 0 && <div className="story-chart" style={stagger(2)}><h3>Classification</h3><EChart option={donut(d.classes, dark)} label="Patients by classification" patterns={false} /></div>}
          </div>
        </section>
      ),
    });
    if (both) out.push({
      title: 'New and old patients', notes: d.notes.newOld,
      body: (
        <section className="story-slide rise" aria-label="New and old patients">
          <small className="story-kicker"><UserPlus size={15} /> New and old patients</small>
          <h2 style={stagger(0, 80)}>{Math.round((d.newPatients / both) * 100)}% of patients were new</h2>
          <div className="story-kpis">
            <div className="story-kpi" style={stagger(0, 120)}><span>New patients</span><b><CountUp text={n(d.newPatients)} /></b></div>
            <div className="story-kpi" style={stagger(1, 120)}><span>Old patients</span><b><CountUp text={n(d.oldPatients)} /></b></div>
          </div>
          <div className="share-bar" style={stagger(2)} aria-hidden="true"><i style={{ width: `${(d.newPatients / both) * 100}%` }} /></div>
        </section>
      ),
    });
    if (brief && (brief.forecast || brief.monthly.length > 1)) out.push({
      title: 'Trend and forecast', notes: d.notes.trend,
      body: (
        <section className="story-slide slide" aria-label="Trend and forecast">
          <small className="story-kicker"><TrendingUp size={15} /> {brief.forecast ? 'Trend and forecast' : 'Patients per month'}</small>
          <h2 style={stagger(0, 80)}>{brief.forecast ? `${brief.forecast.text.split('. ')[0]}.` : 'Patients catered each month'}</h2>
          <div className="story-chart" style={stagger(1)}>
            <EChart option={brief.forecast ? forecastOption(brief, dark, true) : rankedBarsOption(brief.monthly.map((m) => ({ label: m.label, value: m.value })), dark)} label="Patients per month" patterns={false} />
          </div>
        </section>
      ),
    });
    out.push({
      title: 'Recommended actions', notes: d.notes.actions,
      body: (
        <section className="story-slide closing zoom" aria-label="Recommended actions">
          <div className="story-glow" aria-hidden="true" />
          <small className="story-kicker"><Sparkles size={15} /> Recommendations</small>
          <h2 style={stagger(0, 80)}>What to do next</h2>
          <ol className="story-points">{(d.actions.length ? d.actions : ['No action needed: patient numbers, workload, and data quality are all in order.']).slice(0, 5).map((a, i) => <li key={i} style={stagger(i)}>{a}</li>)}</ol>
          {d.watch.length > 0 && <p className="story-note" style={stagger(6)}>{d.watch[0]}</p>}
        </section>
      ),
    });
    return out;
  }, [report, brief, organization, dark]);
  if (!slides.length) return null;
  return <DeckPlayer slides={slides} label="MSWD performance briefing" onClose={onClose} />;
}
