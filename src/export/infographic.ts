// Created by Jan Armel Java Ajeno. Copyright (c) 2026. All rights reserved.
import { analyzeReport } from '../core/analyst';
import { resolveDesign } from '../core/design';
import { formatNumber } from '../core/format';
import { activeField } from '../core/report';
import { forecastOption } from '../ui/analystChart';
import { buildChart, designTheme, vizTheme } from '../ui/chartOptions';
import { renderChartImage } from '../ui/EChart';
import { download, safeFileName, type ExportContext, type Progress } from './reportExports';

/** A one-page, poster-style summary of the report: headline, key figures, the main chart, drivers, findings, and actions. */

const W = 1240;
const H = 1754;
const M = 64;
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';

function wrap(g: CanvasRenderingContext2D, text: string, width: number, maxLines = 99): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const test = line ? `${line} ${word}` : word;
    if (g.measureText(test).width > width && line) { lines.push(line); line = word; } else line = test;
    if (lines.length === maxLines) break;
  }
  if (line && lines.length < maxLines) lines.push(line);
  if (lines.length === maxLines && text.length > lines.join(' ').length) lines[maxLines - 1] = `${lines[maxLines - 1].replace(/\s*\S*$/, '')}…`;
  return lines;
}

function text(g: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, color: string, weight = 400, width = W - 2 * M, maxLines = 99, lineHeight = 1.3): number {
  g.font = `${weight} ${size}px ${FONT}`;
  g.fillStyle = color;
  const lines = wrap(g, s, width, maxLines);
  lines.forEach((l, i) => g.fillText(l, x, y + i * size * lineHeight));
  return y + lines.length * size * lineHeight;
}

function round(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string, stroke?: string) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fillStyle = fill;
  g.fill();
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.5; g.stroke(); }
}

async function image(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

export async function drawInfographic(ctx: ExportContext): Promise<HTMLCanvasElement> {
  const en = ctx.engine;
  const brief = analyzeReport(en, ctx.findings, ctx.constraints);
  const look = resolveDesign(ctx.report.design, false);
  const accent = look.vars['--accent'] ?? '#1c5cab';
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d')!;
  g.textBaseline = 'top';
  g.fillStyle = '#f7f7f4'; g.fillRect(0, 0, W, H);

  // Header band
  const band = g.createLinearGradient(0, 0, W, 300);
  band.addColorStop(0, accent); band.addColorStop(1, '#3b2a7a');
  g.fillStyle = band; g.fillRect(0, 0, W, 290);
  let x = M;
  if (look.design.logo) {
    try { const logo = await image(look.design.logo); const h = 64; const w = Math.min(220, (logo.width / logo.height) * h); round(g, M - 8, 40, w + 16, h + 16, 12, '#ffffff'); g.drawImage(logo, M, 48, w, h); x = M + w + 28; } catch { /* no logo */ }
  }
  text(g, (look.design.organization ?? 'Statistical report').toUpperCase(), x, 62, 20, 'rgba(255,255,255,.85)', 700);
  text(g, ctx.report.title, M, 136, 52, '#ffffff', 800, W - 2 * M, 2, 1.12);
  text(g, `${en.rows(ctx.constraints).length.toLocaleString('en-US')} records · ${ctx.filterText === 'None' ? 'all data' : ctx.filterText} · ${new Date().toISOString().slice(0, 10)}`, M, 252, 18, 'rgba(255,255,255,.8)', 500, W - 2 * M, 1);

  // Headline
  let y = text(g, brief.headline, M, 330, 34, '#0b0b0b', 750, W - 2 * M, 3, 1.22) + 26;

  // Key figures
  const tiles = brief.keyNumbers.slice(0, 4);
  const tw = (W - 2 * M - 18 * (tiles.length - 1)) / Math.max(1, tiles.length);
  tiles.forEach((k, i) => {
    const tx = M + i * (tw + 18);
    round(g, tx, y, tw, 150, 18, '#ffffff', '#e1e0d9');
    text(g, k.label, tx + 20, y + 20, 18, '#52514e', 600, tw - 40, 1);
    text(g, k.value, tx + 20, y + 52, 40, '#0b0b0b', 800, tw - 40, 1);
    if (k.note) text(g, k.note, tx + 20, y + 106, 16, k.tone === 'down' ? '#b42727' : k.tone === 'up' ? '#006300' : '#52514e', 600, tw - 40, 2, 1.15);
  });
  if (tiles.length) y += 182;

  // Main chart: the forecast, or the first trend in the report
  let chartTitle = '';
  let option: unknown = null;
  if (brief.forecast) { chartTitle = 'Trend and forecast'; option = forecastOption(brief, false, true); } else {
    const theme = designTheme(vizTheme(false, ctx.palette), look.series);
    const v = ctx.report.pages.flatMap((p) => p.visuals).find((x) => ['line', 'area', 'column'].includes(x.type) && activeField(x) && en.column(activeField(x)!.col)?.type === 'date')
      ?? ctx.report.pages.flatMap((p) => p.visuals).find((x) => ['column', 'bar'].includes(x.type));
    if (v) { const b = buildChart(en, v, ctx.constraints, theme, null, null); if (!b.meta.empty) { chartTitle = v.title; option = b.option; } }
  }
  if (option) {
    round(g, M, y, W - 2 * M, 470, 20, '#ffffff', '#e1e0d9');
    text(g, chartTitle, M + 24, y + 20, 22, '#0b0b0b', 700, W - 2 * M - 48, 1);
    const img = renderChartImage(option as never, 1060, 380);
    g.drawImage(await image(img.dataUrl), M + 26, y + 62, W - 2 * M - 52, 380);
    y += 500;
  }

  // Two columns: drivers or segments on the left, findings on the right
  const colW = (W - 2 * M - 32) / 2;
  const top = y;
  let left = top;
  const seg = brief.segments;
  if (seg?.rows.length) {
    left = text(g, `By ${seg.dim}`, M, top, 24, '#0b0b0b', 750) + 10;
    const rows = seg.rows.slice(0, 6);
    const max = Math.max(...rows.map((r) => r.value), 1);
    rows.forEach((r, i) => {
      const ry = left + i * 50;
      text(g, r.label, M, ry, 17, '#333', 600, 170, 1);
      const bw = Math.max(4, ((colW - 290) * r.value) / max);
      round(g, M + 180, ry + 2, bw, 22, 6, i === 0 ? accent : `${accent}99`);
      text(g, formatNumber(r.value, { ...brief.format, compact: true }), M + 190 + bw, ry + 2, 17, '#333', 700, 110, 1);
    });
    left += rows.length * 50;
  } else if (brief.drivers.length) {
    left = text(g, 'What drives the numbers', M, top, 24, '#0b0b0b', 750) + 10;
    for (const d of brief.drivers.slice(0, 3)) left = text(g, `• ${d.text}`, M, left, 18, '#333', 400, colW, 4) + 10;
  }
  let right = text(g, 'Key findings', M + colW + 32, top, 24, '#0b0b0b', 750) + 10;
  for (const s of brief.summary.slice(1, 4)) right = text(g, `• ${s}`, M + colW + 32, right, 18, '#333', 400, colW, 5) + 10;
  y = Math.max(left, right) + 28;

  // Recommended actions
  if (y < H - 260) {
    round(g, M, y, W - 2 * M, Math.min(H - 110 - y, 60 + brief.actions.slice(0, 3).length * 74), 20, `${accent}14`);
    let ay = text(g, 'Recommended actions', M + 24, y + 20, 24, accent, 800) + 12;
    brief.actions.slice(0, 3).forEach((a, i) => {
      if (ay > H - 150) return;
      g.beginPath(); g.arc(M + 42, ay + 14, 16, 0, Math.PI * 2); g.fillStyle = accent; g.fill();
      g.font = `800 17px ${FONT}`; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(String(i + 1), M + 42, ay + 5); g.textAlign = 'left';
      ay = text(g, a, M + 72, ay, 18, '#1a1a1a', 500, W - 2 * M - 100, 3) + 16;
    });
  }

  // Footer
  g.fillStyle = '#e1e0d9'; g.fillRect(M, H - 78, W - 2 * M, 1.5);
  text(g, `Confidence: ${brief.confidence.level}. Every number is calculated from the report's data on this device.`, M, H - 60, 15, '#6b6a66', 500, W - 2 * M - 300, 1);
  g.font = `600 15px ${FONT}`; g.fillStyle = '#6b6a66'; g.textAlign = 'right'; g.fillText('Statistical Report Workspace', W - M, H - 60); g.textAlign = 'left';
  return canvas;
}

export async function exportInfographic(ctx: ExportContext, format: 'png' | 'pdf', progress: Progress) {
  progress('Drawing the infographic');
  await new Promise((r) => setTimeout(r, 30));
  const canvas = await drawInfographic(ctx);
  const name = `${safeFileName(ctx.report.title)} infographic`;
  if (format === 'png') {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
    if (!blob) throw new Error('The infographic could not be drawn.');
    download(blob, `${name}.png`, 'image/png');
    return;
  }
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4', compress: true });
  doc.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, doc.internal.pageSize.getWidth(), doc.internal.pageSize.getHeight(), undefined, 'FAST');
  download(doc.output('arraybuffer'), `${name}.pdf`, 'application/pdf');
}
