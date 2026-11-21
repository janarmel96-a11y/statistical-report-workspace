// Created by Jan Armel Java Ajeno. Copyright (c) 2026. All rights reserved.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, MessageCircleQuestion, Pause, Play, RotateCcw, Send, SlidersHorizontal, Volume2, VolumeX, X } from 'lucide-react';
import type { AssistantReply } from '../core/assistant';
import { resolveDesign } from '../core/design';
import { clock, rehearsal, speakSeconds } from '../core/presenting';
import { pickPlan } from '../core/insights';
import type { Constraint } from '../core/types';
import { useStore } from '../state/store';
import { buildChart, designTheme, vizTheme } from './chartOptions';
import { EChart } from './EChart';

/* ---------- What-if ---------- */

/** Raise or lower one number column and watch every chart and figure follow. The scenario is never saved. */
export function WhatIfControl({ compact }: { compact?: boolean }) {
  const engine = useStore((s) => s.baseEngine ?? s.engine)!;
  const whatIf = useStore((s) => s.whatIf);
  const setWhatIf = useStore((s) => s.setWhatIf);
  const cols = engine.table.columns.filter((c) => c.type === 'number' && c.role === 'measure');
  // The report's main number comes first, such as revenue or patients.
  const main = pickPlan(engine).metric;
  const [col, setCol] = useState(whatIf?.col ?? (main?.kind === 'col' && cols.some((c) => c.name === main.col) ? main.col : cols[0]?.name) ?? '');
  const [pct, setPct] = useState(whatIf?.pct ?? 0);
  // The slider moves smoothly; the report recalculates once it settles.
  useEffect(() => {
    const t = setTimeout(() => { if (col && (pct !== (whatIf?.pct ?? 0) || col !== (whatIf?.col ?? col))) setWhatIf(pct ? { col, pct } : null); }, 160);
    return () => clearTimeout(t);
  }, [col, pct]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!cols.length) return <p className="hint">What-if needs a number column, such as sales or patients.</p>;
  return (
    <div className={`whatif ${compact ? 'compact' : ''}`}>
      <label className="field compact">Change <select aria-label="Column to change" value={col} onChange={(e) => setCol(e.target.value)}>{cols.map((c) => <option key={c.name}>{c.name}</option>)}</select></label>
      <label className="whatif-slider">
        <span>by <b className={pct > 0 ? 'up' : pct < 0 ? 'down' : ''}>{pct > 0 ? '+' : ''}{pct}%</b></span>
        <input type="range" min={-50} max={50} step={5} value={pct} aria-label="Percentage change" onChange={(e) => setPct(Number(e.target.value))} />
      </label>
      <button className="btn sm" disabled={!pct} onClick={() => { setPct(0); setWhatIf(null); }}><RotateCcw size={13} /> Real numbers</button>
    </div>
  );
}

export function WhatIfBadge() {
  const whatIf = useStore((s) => s.whatIf);
  const setWhatIf = useStore((s) => s.setWhatIf);
  if (!whatIf) return null;
  return (
    <span className="whatif-badge" role="status">
      <SlidersHorizontal size={13} /> What-if: {whatIf.col} {whatIf.pct > 0 ? '+' : ''}{whatIf.pct}%
      <button aria-label="Show the real numbers" title="Show the real numbers" onClick={() => setWhatIf(null)}><X size={12} /></button>
    </span>
  );
}

/* ---------- Live answers ---------- */

export interface LiveAnswer { question: string; reply: AssistantReply }

/** A question asked during the presentation, answered on its own slide from the report's data. */
export function AnswerSlide({ answer, cs, onClose }: { answer: LiveAnswer; cs: Constraint[]; onClose: () => void }) {
  const engine = useStore((s) => s.engine)!;
  const report = useStore((s) => s.report)!;
  const palette = useStore((s) => s.palette);
  const dark = document.documentElement.dataset.theme === 'dark';
  const chart = useMemo(() => {
    const a = answer.reply.actions.find((x) => x.type === 'addChart');
    if (a?.type !== 'addChart') return null;
    const theme = designTheme(vizTheme(dark, palette), resolveDesign(report.design, dark).series);
    const b = buildChart(engine, a.visual, cs, theme, null, null);
    return b.meta.empty ? null : { option: b.option, title: a.visual.title };
  }, [answer, engine, cs, dark, palette, report.design]);
  const table = answer.reply.table;
  return (
    <section className="story-slide answer zoom" aria-label="Answer">
      <small className="story-kicker"><MessageCircleQuestion size={15} /> {answer.question}</small>
      <h2>{answer.reply.text}</h2>
      {chart && <div className="story-chart answer-chart"><EChart option={chart.option} label={chart.title} patterns={false} entrance /></div>}
      {!chart && table && (
        <div className="vt answer-table"><table><thead><tr>{table.headers.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{table.rows.slice(0, 8).map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={j ? 'num' : ''}>{c}</td>)}</tr>)}</tbody></table></div>
      )}
      <button className="btn answer-back" onClick={onClose}><ArrowLeft size={15} /> Back to the slides</button>
    </section>
  );
}

export function AskBox({ onAsk, onClose }: { onAsk: (q: string) => void; onClose: () => void }) {
  const [q, setQ] = useState('');
  return (
    <form className="present-ask" onSubmit={(e) => { e.preventDefault(); if (q.trim()) { onAsk(q.trim()); setQ(''); } }}>
      <MessageCircleQuestion size={15} aria-hidden="true" />
      <input autoFocus aria-label="Ask a question about this report" placeholder="Ask a question, such as: which month was lowest?" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }} />
      <button className="icon-btn sm" aria-label="Ask" disabled={!q.trim()}><Send size={14} /></button>
      <button type="button" className="icon-btn sm" aria-label="Close" onClick={onClose}><X size={14} /></button>
    </form>
  );
}

/* ---------- Captions ---------- */

export function Captions({ text }: { text: string }) {
  if (!text) return null;
  return <div className="present-captions" aria-live="polite"><p key={text}>{text}</p></div>;
}

/* ---------- Presenter view ---------- */

/**
 * Opens a second window for the presenter and draws into it from this page, so both always show the same slide.
 * Calls onClosed when the window is closed, or right away with false when the browser blocks it.
 */
export function PresenterWindow({ children, onClosed }: { children: ReactNode; onClosed: (opened: boolean) => void }) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  const closed = useRef(onClosed);
  closed.current = onClosed;
  useEffect(() => {
    const w = window.open('', 'srw-presenter', 'width=1040,height=680');
    if (!w) { closed.current(false); return; }
    const d = w.document;
    d.title = 'Presenter view';
    d.head.innerHTML = '<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">';
    // Styles are copied with full addresses, because the new window has no address of its own.
    document.querySelectorAll('style, link[rel="stylesheet"]').forEach((n) => {
      if (n instanceof HTMLLinkElement) { const l = d.createElement('link'); l.rel = 'stylesheet'; l.href = n.href; d.head.appendChild(l); } else d.head.appendChild(n.cloneNode(true));
    });
    d.documentElement.dataset.theme = document.documentElement.dataset.theme ?? 'light';
    d.body.innerHTML = '';
    d.body.className = 'presenter-body';
    const div = d.createElement('div');
    d.body.appendChild(div);
    setHost(div);
    const gone = () => closed.current(true);
    w.addEventListener('pagehide', gone);
    return () => { w.removeEventListener('pagehide', gone); w.close(); };
  }, []);
  return host ? createPortal(children, host) : null;
}

export interface PresenterProps {
  index: number;
  titles: string[];
  notes: string[];
  spentMs: number[];
  slideStart: number;
  started: number;
  playing: boolean;
  voice: boolean;
  canVoice: boolean;
  onStep: (by: number) => void;
  onPlay: () => void;
  onVoice: () => void;
  onAsk: (q: string) => void;
  onResetTimes: () => void;
}

export function PresenterPanel(p: PresenterProps) {
  const [, tick] = useState(0);
  const [q, setQ] = useState('');
  const keys = useRef(p.onStep);
  keys.current = p.onStep;
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t); }, []);
  // Arrow keys in the presenter window move the slides too.
  useEffect(() => {
    const w = root.current?.ownerDocument.defaultView;
    if (!w) return;
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); keys.current(1); }
      if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); keys.current(-1); }
    };
    w.addEventListener('keydown', key);
    return () => w.removeEventListener('keydown', key);
  }, []);
  const now = Date.now();
  const spent = p.spentMs.map((s, i) => s + (i === p.index ? now - p.slideStart : 0));
  const r = rehearsal(p.titles, p.notes, spent);
  const planned = speakSeconds(p.notes[p.index] ?? '') * 1000;
  const onThis = now - p.slideStart;
  return (
    <div className="presenter" ref={root}>
      <header className="presenter-top">
        <b>Slide {p.index + 1} of {p.titles.length}</b>
        <span className="presenter-clock" title="Time since the presentation started">{clock(now - p.started)}</span>
        <span className={`presenter-slide-clock ${onThis > planned * 1.6 && onThis - planned > 20000 ? 'over' : ''}`} title="Time on this slide">This slide {clock(onThis)} / about {clock(planned)}</span>
      </header>
      <main className="presenter-main">
        <section className="presenter-now">
          <small>Now</small>
          <h1>{p.titles[p.index]}</h1>
          <h2>Speaker notes</h2>
          <p className="presenter-notes">{p.notes[p.index] || 'No notes for this slide.'}</p>
        </section>
        <aside className="presenter-side">
          <section>
            <small>Next</small>
            <h3>{p.titles[p.index + 1] ?? 'End of the presentation'}</h3>
          </section>
          <div className="presenter-controls">
            <button className="btn" disabled={p.index <= 0} onClick={() => p.onStep(-1)}><ArrowLeft size={15} /> Back</button>
            <button className="btn primary" disabled={p.index >= p.titles.length - 1} onClick={() => p.onStep(1)}>Next <ArrowRight size={15} /></button>
            <button className="icon-btn" aria-label={p.playing ? 'Pause autoplay' : 'Play automatically'} onClick={p.onPlay}>{p.playing ? <Pause size={16} /> : <Play size={16} />}</button>
            {p.canVoice && <button className={`icon-btn ${p.voice ? 'on' : ''}`} aria-label={p.voice ? 'Turn the voice off' : 'Read the slides aloud'} onClick={p.onVoice}>{p.voice ? <Volume2 size={16} /> : <VolumeX size={16} />}</button>}
          </div>
          <form className="presenter-ask" onSubmit={(e) => { e.preventDefault(); if (q.trim()) { p.onAsk(q.trim()); setQ(''); } }}>
            <label>Answer a question on screen<input value={q} placeholder="Which month was lowest?" onChange={(e) => setQ(e.target.value)} /></label>
            <button className="btn sm" disabled={!q.trim()}><Send size={13} /> Show answer</button>
          </form>
          <section className="presenter-whatif">
            <small>What-if, live on screen</small>
            <WhatIfControl compact />
          </section>
          <section className="presenter-coach">
            <div className="presenter-coach-head"><small>Rehearsal</small><span>{clock(r.spent)} so far · about {clock(r.planned)} expected</span><button className="link" onClick={p.onResetTimes}>Reset</button></div>
            <ol>{r.rows.map((row, i) => (
              <li key={i} className={i === p.index ? 'on' : ''}>
                <span>{row.title}</span>
                <i className="coach-bar" aria-hidden="true"><b style={{ width: `${Math.min(100, (row.spentMs / Math.max(1, row.plannedMs)) * 60)}%` }} className={row.spentMs > row.plannedMs * 1.6 && row.spentMs - row.plannedMs > 20000 ? 'over' : ''} /></i>
                <small>{row.spentMs ? clock(row.spentMs) : '–'}</small>
              </li>
            ))}</ol>
          </section>
        </aside>
      </main>
    </div>
  );
}
