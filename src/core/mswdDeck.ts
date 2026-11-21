// Created by Jan Armel Java Ajeno. Copyright (c) 2026. All rights reserved.
import { CLASSES, PATIENT_TYPES, type MswdReport } from './mswd';
import type { MswdBrief } from './mswdAnalyst';

/**
 * The monthly MSWD briefing: one deck from the MSWD performance report, with what the voice says on each slide.
 * Every number comes from the report's own counts.
 */

export interface MswdDeck {
  month: string;
  previous?: string;
  partial?: string;
  total: number;
  previousTotal?: number;
  change?: number;
  average?: number;
  entries: number;
  workers: { name: string; value: number }[];
  types: { name: string; value: number }[];
  classes: { name: string; value: number }[];
  newPatients: number;
  oldPatients: number;
  actions: string[];
  watch: string[];
  notes: { title: string; numbers: string; workload: string; mix: string; newOld: string; trend: string; actions: string };
}

const n = (v: number) => Math.round(v).toLocaleString('en-US');
const pct = (v: number) => `${Math.round(v * 100)}%`;
export const titleCase = (label: string) => label.split(' ').map((w) => (/^\d+$/.test(w) || w.length < 2 ? w : w[0] + w.slice(1).toLowerCase())).join(' ');

export function mswdDeck(report: MswdReport, brief: MswdBrief | null): MswdDeck | null {
  const months = report.months;
  if (!months.length) return null;
  const blocks = report.blocks.slice(0, months.length);
  // The briefing is about the latest complete month. A month still being filled in is mentioned, not used.
  let i = months.length - 1;
  if (months[i].partial && i > 0) i--;
  const block = blocks[i];
  const prev = i > 0 ? blocks[i - 1] : undefined;
  const month = titleCase(months[i].label);
  const previous = i > 0 ? titleCase(months[i - 1].label) : undefined;
  const total = block.total.total;
  const previousTotal = prev?.total.total;
  const change = previousTotal ? (total - previousTotal) / previousTotal : undefined;
  const complete = blocks.filter((_, k) => !months[k].partial);
  const average = complete.length ? complete.reduce((s, b) => s + b.total.total, 0) / complete.length : undefined;
  const workers = block.lines.filter((l) => l.total > 0).map((l) => ({ name: l.name, value: l.total })).sort((a, b) => b.value - a.value);
  const types = PATIENT_TYPES.map((name, k) => ({ name, value: block.total.types[k] ?? 0 })).filter((x) => x.value > 0);
  const classes = CLASSES.map((name, k) => ({ name, value: block.total.classes[k] ?? 0 })).filter((x) => x.value > 0);
  const { newPatients, oldPatients } = block.total;
  const section = (h: string) => brief?.sections.find((s) => s.heading === h)?.lines ?? [];
  const actions = section('Recommended actions').map((a) => a.replace(/^\d+\.\s*/, ''));
  const watch = section('RSWs to watch').slice(0, 3);
  const partial = i < months.length - 1 ? titleCase(months[months.length - 1].label) : undefined;

  const topType = [...types].sort((a, b) => b.value - a.value)[0];
  const topClass = [...classes].sort((a, b) => b.value - a.value)[0];
  const both = newPatients + oldPatients;
  const notes = {
    title: `MSWD performance briefing for ${month}. ${n(report.rows)} entries from ${workers.length} RSWs are included${partial ? `, and ${partial} is still being filled in` : ''}.`,
    numbers: `In ${month}, ${n(total)} patients were catered${previousTotal !== undefined && change !== undefined ? `, ${change >= 0 ? 'up' : 'down'} ${pct(Math.abs(change))} from ${n(previousTotal)} in ${previous}` : ''}.${average !== undefined ? ` The average is ${n(average)} patients per complete month.` : ''}`,
    workload: workers.length ? `${workers[0].name.replace(/\.$/, '')} catered the most patients in ${month}, with ${n(workers[0].value)}.${workers[1] ? ` Next is ${workers[1].name.replace(/\.$/, '')} with ${n(workers[1].value)}.` : ''} ${workers.length} RSWs catered patients this month.` : `No RSW catered patients in ${month}.`,
    mix: `${topType ? `By type of patient, ${topType.name} is the largest group with ${n(topType.value)} patients.` : ''}${topClass ? ` By classification, ${topClass.name} leads with ${n(topClass.value)}.` : ''}`.trim(),
    newOld: both ? `There were ${n(newPatients)} new and ${n(oldPatients)} old patients, so ${pct(newPatients / both)} of patients were new.` : 'No new or old patient status was recorded this month.',
    trend: brief?.forecast?.text ?? (brief?.monthly.length ? `Patients per month went from ${n(brief.monthly[0].value)} in ${titleCase(brief.monthly[0].label)} to ${n(total)} in ${month}.` : ''),
    actions: actions.length ? `Recommended actions. ${actions.join(' ')}` : 'No action is needed: patient numbers, workload, and data quality are all in order.',
  };
  return { month, previous, partial, total, previousTotal, change, average, entries: report.rows, workers, types, classes, newPatients, oldPatients, actions, watch, notes };
}
