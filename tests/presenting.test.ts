import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkReport, computeReport, detectColumns, planEntryCleanup, prepare, workerNames, type MswdReport } from '../src/core/mswd';
import { analyzeMswd } from '../src/core/mswdAnalyst';
import { mswdDeck, titleCase } from '../src/core/mswdDeck';
import { Engine } from '../src/core/engine';
import { inferTable } from '../src/core/parse';
import { clock, logoColors, rehearsal, rehearsalNote, speakSeconds } from '../src/core/presenting';
import { buildRace, chartCallouts, racePart, toneSteps } from '../src/core/timeline';
import { DEFAULT_LOCALE, type RawCell } from '../src/core/types';
import { htmlDeckDocument, type HtmlDeckModel } from '../src/export/htmlDeck';
import { readCsv } from '../src/ingest/readers';
import { scaledTable } from '../src/state/store';

const sample = (file: string) => {
  const [raw] = readCsv(readFileSync(join(__dirname, '..', 'public', 'samples', file), 'utf8'), file);
  return new Engine(inferTable(raw, DEFAULT_LOCALE).table);
};

describe('time playback', () => {
  it('builds a bar race whose totals add up to the whole', () => {
    const en = sample('branch-sales-q1-2025.csv');
    const value = { kind: 'col' as const, col: 'Sales', agg: 'sum' as const };
    const frames = buildRace(en, 'Branch', value, 'Sale Date', [], { part: 'month' });
    expect(frames.map((f) => f.label)).toEqual(['Jan 2025', 'Feb 2025', 'Mar 2025']);
    const last = frames[frames.length - 1].bars.reduce((s, b) => s + b.value, 0);
    expect(last).toBeCloseTo(en.evaluate(value, [])!, 0);
    // Running totals never go down.
    for (const b of frames[0].bars) expect(frames[2].bars.find((x) => x.name === b.name)!.value).toBeGreaterThanOrEqual(b.value);
  });

  it('shows averages period by period instead of adding them up', () => {
    const en = sample('service-operations.csv');
    const frames = buildRace(en, 'Team', { kind: 'col', col: 'Satisfaction Score', agg: 'avg' }, 'Opened', []);
    expect(frames.length).toBeGreaterThan(3);
    for (const f of frames) for (const b of f.bars) expect(b.value).toBeLessThanOrEqual(5);
  });

  it('uses coarser steps for long histories', () => {
    expect(racePart(sample('cafe-daily-sales.csv'), 'Date', [])).toBe('month');
    expect(racePart(sample('supply-chain.csv'), 'Order Date', [])).toBe('month');
  });
});

describe('chart callouts', () => {
  const labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
  const fmt = (x: number) => String(x);
  it('points out the peak, the low, and a large drop', () => {
    const marks = chartCallouts([100, 120, 150, 90, 95, 110], labels, fmt);
    expect(marks.find((m) => m.kind === 'peak')).toMatchObject({ index: 2, label: 'Peak 150' });
    expect(marks.find((m) => m.kind === 'low')).toMatchObject({ index: 3 });
    // The biggest drop is the low itself, so it is not labelled twice.
    expect(marks.filter((m) => m.index === 3)).toHaveLength(1);
  });
  it('labels a big drop that is not the low', () => {
    const marks = chartCallouts([50, 200, 210, 140, 160, 170], labels, fmt);
    expect(marks.find((m) => m.kind === 'drop')).toMatchObject({ index: 3, label: '−33% vs Mar' });
  });
  it('leaves an incomplete last period out, and needs at least four points', () => {
    expect(chartCallouts([100, 110, 120, 130, 5], [...labels.slice(0, 5)], fmt, { skipLast: true }).find((m) => m.kind === 'low')?.index).toBe(0);
    expect(chartCallouts([1, 2, 3], labels, fmt)).toEqual([]);
  });
});

describe('hear the trend', () => {
  it('maps low values to low notes and high values to high notes', () => {
    const t = toneSteps([10, null, 20, 30]);
    expect(t[0]).toBeCloseTo(220);
    expect(t[1]).toBeNull();
    expect(t[3]).toBeCloseTo(880);
    expect(t[2]!).toBeGreaterThan(t[0]!);
  });
});

describe('rehearsal coach', () => {
  it('estimates talk time from the notes', () => {
    expect(speakSeconds('one two three')).toBe(4);
    expect(speakSeconds(Array(48).fill('word').join(' '))).toBe(20);
    expect(clock(83000)).toBe('1:23');
  });
  it('summarizes a rehearsal and names slides that ran long', () => {
    const titles = ['Title', 'Sales', 'Actions'];
    const notes = ['Hello there.', Array(24).fill('word').join(' '), 'Do this next.'];
    const r = rehearsal(titles, notes, [5000, 70000, 6000]);
    expect(r.longest?.title).toBe('Sales');
    expect(r.long).toEqual(['Sales']);
    expect(rehearsalNote(titles, notes, [5000, 70000, 6000])).toMatch(/^Your talk ran 1:21 .*Longest slide: Sales, 1:10\. Consider shortening Sales\.$/);
    expect(rehearsalNote(titles, notes, [3000, 0, 0])).toBeNull();
  });
});

describe('brand kit', () => {
  it('finds the main colors of a logo and ignores white, black, and grey', () => {
    const px = (r: number, g: number, b: number, a = 255, n = 1) => Array.from({ length: n }, () => [r, g, b, a]).flat();
    const rgba = [...px(255, 255, 255, 255, 50), ...px(10, 10, 10, 255, 30), ...px(128, 128, 128, 255, 30), ...px(200, 30, 40, 255, 40), ...px(20, 80, 200, 255, 25), ...px(0, 200, 0, 0, 60)];
    const colors = logoColors(rgba);
    expect(colors).toHaveLength(2);
    expect(colors[0]).toBe('#c81e28');
    expect(colors[1]).toBe('#1450c8');
  });
});

describe('what-if', () => {
  it('scales only the chosen column', () => {
    const en = sample('monthly-budget.csv');
    const t = scaledTable(en.table, { col: 'Actual', pct: 10 });
    const before = new Engine(en.table).evaluate({ kind: 'col', col: 'Actual', agg: 'sum' }, [])!;
    expect(new Engine(t).evaluate({ kind: 'col', col: 'Actual', agg: 'sum' }, [])).toBeCloseTo(before * 1.1, 4);
    expect(t.columns.find((c) => c.name === 'Planned')).toBe(en.table.columns.find((c) => c.name === 'Planned'));
  });
});

describe('MSWD briefing deck', () => {
  const at = (y: number, m: number, d: number) => ({ date: Date.UTC(y, m - 1, d, 9) });
  const HEADERS = ['Timestamp', 'Patient Status', 'Medical Social Worker', 'Type of Patient', 'Classification'];
  const rows: RawCell[][] = [];
  for (let d = 1; d <= 28; d++) {
    rows.push([at(2026, 1, d), d % 3 ? 'Old' : 'New', 'ABAJAR, MARY JOY E.', 'OP', 'C3']);
    rows.push([at(2026, 2, d), 'New', 'BALAIROS, KYROSE B.', d % 2 ? 'OP' : 'ER/ED', 'C2']);
    if (d % 2) rows.push([at(2026, 2, d), 'Old', 'ABAJAR, MARY JOY E.', 'IP', 'C1']);
  }
  const cols = detectColumns(HEADERS);
  const p = prepare(HEADERS, rows, cols, planEntryCleanup(HEADERS, rows, cols));
  const report: MswdReport = computeReport(p, workerNames(p));
  const deck = mswdDeck(report, analyzeMswd(p, report, checkReport(p, report)))!;

  it('briefs the latest complete month with its own counts', () => {
    expect(deck.month).toBe('February 2026');
    expect(deck.total).toBe(42);
    expect(deck.previousTotal).toBe(28);
    expect(deck.change).toBeCloseTo(0.5);
    expect(deck.workers.map((w) => w.name)).toEqual(['BALAIROS, KYROSE B.', 'ABAJAR, MARY JOY E.']);
    expect(deck.newPatients + deck.oldPatients).toBe(42);
    expect(deck.types.find((t) => t.name === 'IP')?.value).toBe(14);
  });
  it('writes what the voice says on each slide', () => {
    expect(deck.notes.numbers).toBe('In February 2026, 42 patients were catered, up 50% from 28 in January 2026. The average is 35 patients per complete month.');
    expect(deck.notes.workload).toMatch(/^BALAIROS, KYROSE B catered the most patients in February 2026, with 28\./);
    expect(titleCase('SEPTEMBER 2026')).toBe('September 2026');
  });
});

describe('interactive presentation file', () => {
  const model: HtmlDeckModel = {
    title: 'Sales </script><b>', accent: '#1c5cab', generated: '2026-11-21',
    slides: [{ kind: 'title', title: 'Sales', subtitle: 'Up 10%', notes: 'Sales.' }, { kind: 'points', kicker: 'Summary', title: 'It grew', points: ['a < b'], notes: 'It grew.' }],
  };
  const html = htmlDeckDocument(model, 'window.echarts={init:function(){}}; /* </script> */');
  it('is a complete page with the chart library and the slides inside', () => {
    expect(html.startsWith('<!doctype html>')).toBe(true);
    expect(html).toContain('<title>Sales &lt;/script&gt;&lt;b&gt;</title>');
    expect(html).toContain('window.echarts=');
    expect(html).toContain('"kind":"points"');
  });
  it('never lets data or code close a script tag early', () => {
    const scripts = html.split('<script').slice(1).map((s) => s.slice(0, s.indexOf('</script>')));
    expect(scripts).toHaveLength(3);
    for (const s of scripts) expect(s.toLowerCase()).not.toContain('</script');
    const data = JSON.parse(html.split('id="deck-data">')[1].split('</script>')[0]);
    expect(data.title).toBe('Sales </script><b>');
  });
});
