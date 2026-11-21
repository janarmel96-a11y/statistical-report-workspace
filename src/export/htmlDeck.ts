// Created by Jan Armel Java Ajeno. Copyright (c) 2026. All rights reserved.
import { analyzeReport } from '../core/analyst';
import { resolveDesign } from '../core/design';
import { formatNumber, formatPct } from '../core/format';
import { generateInsights } from '../core/insights';
import { queryKpi, visualConstraints, visualTable, type Visual } from '../core/report';
import { buildStory } from '../core/story';
import type { Cell, Constraint } from '../core/types';
import { forecastOption } from '../ui/analystChart';
import { buildChart, designTheme, vizTheme } from '../ui/chartOptions';
import { download, safeFileName, type ExportContext, type Progress } from './reportExports';

/**
 * The report as one interactive web page that opens in any browser, even offline: animated slides,
 * charts with tooltips, a filter, autoplay, a voice that reads each slide, and captions. No app or account needed.
 */

export interface DeckKpi { label: string; value: string; note?: string }
export interface DeckView { kpis: DeckKpi[]; charts: { title: string; option: unknown }[]; tables: { title: string; headers: string[]; rows: string[][] }[]; points: string[] }
export type HtmlSlide =
  | { kind: 'title'; title: string; subtitle: string; notes: string }
  | { kind: 'points'; kicker: string; title: string; points: string[]; notes: string; numbered?: boolean }
  | { kind: 'kpis'; kicker: string; title: string; kpis: DeckKpi[]; notes: string }
  | { kind: 'chart'; kicker: string; title: string; option: unknown; caption?: string; notes: string }
  | { kind: 'page'; title: string; notes: string; views: Record<string, DeckView> };

export interface HtmlDeckModel {
  title: string;
  organization?: string;
  accent: string;
  generated: string;
  /** One filter that works in the file: every page is prepared for each of its values. */
  filter?: { col: string; values: string[] };
  slides: HtmlSlide[];
}

/** Chart settings as plain data. Functions (custom labels) are dropped, so the charts use their standard labels. */
const plain = (o: unknown): unknown => JSON.parse(JSON.stringify(o, (_, v) => (typeof v === 'number' && !Number.isFinite(v) ? null : v)));

const ALL = 'All';
const NO_CHART = new Set(['kpi', 'insights', 'table']);

function pageView(ctx: ExportContext, visuals: Visual[], cs: Constraint[]): DeckView {
  const theme = designTheme(vizTheme(false, ctx.palette), resolveDesign(ctx.report.design, false).series);
  const view: DeckView = { kpis: [], charts: [], tables: [], points: [] };
  for (const v of visuals) {
    if (v.type === 'kpi' && v.values[0]) {
      const k = queryKpi(ctx.engine, v.values[0], visualConstraints(v, cs));
      view.kpis.push({ label: v.title, value: formatNumber(k.value, { ...k, compact: true }), note: k.change !== null ? `${k.change >= 0 ? 'Up' : 'Down'} ${formatPct(Math.abs(k.change))} ${k.previousLabel}` : undefined });
    } else if (v.type === 'table') {
      const t = visualTable(ctx.engine, v, cs);
      if (t) view.tables.push({ title: v.title, headers: t.headers, rows: t.rows.slice(0, 8).map((r) => r.map((c, j) => (typeof c === 'number' ? formatNumber(c, t.formats[j] ?? {}) : String(c ?? '')))) });
    } else if (v.type === 'insights') {
      view.points.push(...generateInsights(ctx.engine, cs).slice(0, 3).map((i) => i.text));
    } else if (!NO_CHART.has(v.type)) {
      const b = buildChart(ctx.engine, v, cs, theme, null, null);
      if (!b.meta.empty) view.charts.push({ title: v.title, option: plain({ ...b.option, tooltip: { trigger: ['line', 'area'].includes(v.type) ? 'axis' : 'item', confine: true } }) });
    }
  }
  return view;
}

/** A filter field with a handful of values, so every page can be prepared for each of them. */
function pickFilter(ctx: ExportContext): { col: string; values: Cell[] } | null {
  const en = ctx.engine;
  const fields = [...ctx.report.slicerFields.filter((f) => !f.part).map((f) => f.col), ...en.table.columns.filter((c) => c.type === 'category').map((c) => c.name)];
  for (const col of [...new Set(fields)]) {
    if (en.column(col)?.type !== 'category') continue;
    const groups = [...en.groupRows(ctx.constraints, { col }).entries()].filter(([k]) => k !== null).sort((a, b) => b[1].length - a[1].length);
    if (groups.length >= 2 && groups.length <= 12) return { col, values: groups.map(([k]) => k) };
  }
  return null;
}

export function buildHtmlDeckModel(ctx: ExportContext): HtmlDeckModel {
  const en = ctx.engine;
  const cs = ctx.constraints;
  const brief = analyzeReport(en, ctx.findings, cs);
  const scenes = buildStory(en, ctx.report, ctx.findings, cs, { detail: 'detailed', filterText: ctx.filterText });
  const look = resolveDesign(ctx.report.design, false);
  const filter = pickFilter(ctx);
  const slides: HtmlSlide[] = [
    { kind: 'title', title: ctx.report.title, subtitle: brief.summary[0] ?? '', notes: `${ctx.report.title}. ${brief.summary[0] ?? ''}` },
    { kind: 'points', kicker: 'Summary', title: brief.headline, points: brief.summary.slice(1, 5), notes: [brief.headline, ...brief.summary.slice(1, 5)].join(' ') },
  ];
  const kpis = scenes.find((s) => s.kind === 'kpis')?.kpis ?? [];
  if (kpis.length) slides.push({ kind: 'kpis', kicker: 'At a glance', title: 'Key figures', kpis: kpis.slice(0, 4), notes: `Key figures. ${kpis.slice(0, 4).map((k) => `${k.label}: ${k.value}.`).join(' ')}` });
  if (brief.forecast) slides.push({ kind: 'chart', kicker: 'Forecast', title: `${brief.forecast.text.split('. ')[0]}.`, option: plain(forecastOption(brief, false, true)), caption: `${brief.forecast.method}. The shaded band is the 95% range.`, notes: brief.forecast.text });
  for (const p of ctx.report.pages) {
    const views: Record<string, DeckView> = { [ALL]: pageView(ctx, p.visuals, cs) };
    if (filter) for (const value of filter.values) views[String(value)] = pageView(ctx, p.visuals, [...cs, { col: filter.col, kind: 'in', values: [value] }]);
    const ids = new Set(p.visuals.map((v) => v.id));
    const told = scenes.filter((x) => x.visualId && ids.has(x.visualId)).slice(0, 2).map((x) => x.narration).join(' ');
    slides.push({ kind: 'page', title: p.name, notes: `${p.name}. ${told}`, views });
  }
  if (brief.drivers.length || brief.risks.length) {
    const points = [...brief.drivers.slice(0, 3).map((d) => d.text), ...brief.risks.slice(0, 2).map((r) => r.text)];
    slides.push({ kind: 'points', kicker: 'What the analysis found', title: 'What drives the numbers', points, notes: points.join(' ') });
  }
  slides.push({ kind: 'points', kicker: 'Recommendations', title: 'What to do next', points: brief.actions, numbered: true, notes: `What to do next. ${brief.actions.join(' ')}` });
  return {
    title: ctx.report.title, organization: look.design.organization, accent: look.vars['--accent'] ?? '#1c5cab',
    generated: new Date().toISOString().slice(0, 10), filter: filter ? { col: filter.col, values: filter.values.map(String) } : undefined, slides,
  };
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
/** Data and code are placed inside script tags, so nothing in them can close the tag early. */
const safeScript = (s: string) => s.replace(/<\/(script)/gi, '<\\/$1');
const safeJson = (o: unknown) => JSON.stringify(o).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, (c) => `\\u${c.charCodeAt(0).toString(16)}`);

const STYLE = `
*{box-sizing:border-box;margin:0;padding:0}html,body{height:100%}
body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#0b0b0b;background:radial-gradient(1200px 700px at 15% 10%,color-mix(in srgb,var(--accent) 14%,#f6f6f3),#f6f6f3 60%);overflow:hidden}
#stage{position:fixed;inset:0;display:grid;place-items:center;padding:40px 6vw 96px}
.slide{width:min(1180px,100%);max-height:100%;overflow:auto;display:grid;gap:18px;align-content:center;animation:zoom .8s cubic-bezier(.2,.7,.2,1) both}
.slide.rise{animation-name:rise}.slide.slidein{animation-name:slidein}
.slide>*,.pts li,.kpi,.card{animation:item .7s cubic-bezier(.2,.7,.2,1) both}
h1{font-size:clamp(34px,5.4vw,72px);line-height:1.05;letter-spacing:-.02em;max-width:18ch}
h2{font-size:clamp(22px,3vw,40px);line-height:1.15;max-width:32ch}
p{font-size:clamp(16px,1.6vw,21px);color:#52514e;max-width:62ch}
.kicker{font-size:14px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--accent)}
.chip{justify-self:start;padding:6px 14px;border-radius:99px;color:#fff;font-weight:650;background:linear-gradient(90deg,var(--accent),#7a4fd1)}
.pts{display:grid;gap:12px;list-style:none;font-size:clamp(15px,1.6vw,21px);line-height:1.45}
.pts li{padding:13px 18px;border-radius:14px;background:#fff;border:1px solid #e1e0d9;box-shadow:0 2px 10px rgba(0,0,0,.05)}
ol.pts{counter-reset:n}ol.pts li{display:flex;gap:12px}ol.pts li:before{counter-increment:n;content:counter(n);flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-weight:700;color:#fff;background:var(--accent)}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px}
.kpi{display:grid;gap:6px;padding:22px;border-radius:18px;background:#fff;border:1px solid #e1e0d9;box-shadow:0 8px 24px rgba(0,0,0,.07)}
.kpi span{color:#52514e;font-weight:600;font-size:14px}.kpi b{font-size:clamp(28px,3.6vw,48px);line-height:1;font-variant-numeric:tabular-nums}.kpi small{font-weight:700;font-size:13px;color:#52514e}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:14px}
.card{background:#fff;border:1px solid #e1e0d9;border-radius:16px;padding:12px 14px;box-shadow:0 2px 10px rgba(0,0,0,.05);min-width:0}
.card h3{font-size:14px;margin-bottom:6px}.chart{height:300px}.big{height:min(54vh,460px)}
table{width:100%;border-collapse:collapse;font-size:13px}th,td{padding:5px 8px;border-bottom:1px solid #eee;text-align:left}td.n,th.n{text-align:right;font-variant-numeric:tabular-nums}
.note{font-size:14px!important}
#bar{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);display:flex;align-items:center;gap:8px;padding:6px 10px;border-radius:14px;background:#fff;border:1px solid #d6d5cd;box-shadow:0 12px 32px rgba(0,0,0,.14);font-weight:600;font-variant-numeric:tabular-nums;z-index:5;max-width:calc(100vw - 24px);flex-wrap:wrap;justify-content:center}
#bar button,#bar select{font:inherit;border:1px solid #d6d5cd;background:#fff;border-radius:9px;padding:6px 10px;cursor:pointer}
#bar button.on{background:color-mix(in srgb,var(--accent) 14%,#fff);color:var(--accent);border-color:var(--accent)}
#bar button:disabled{opacity:.4;cursor:default}
#progress{position:fixed;left:0;right:0;top:0;height:4px;background:#e1e0d9}#progress i{display:block;height:100%;background:linear-gradient(90deg,var(--accent),#7a4fd1);transition:width .5s}
#timer{position:absolute;left:12px;right:12px;bottom:3px;height:2px;overflow:hidden;border-radius:2px}#timer i{display:block;height:100%;background:var(--accent);transform-origin:left;animation:timer linear both}
#cap{position:fixed;left:50%;bottom:76px;transform:translateX(-50%);width:min(900px,calc(100vw - 32px));text-align:center;z-index:4}
#cap p{display:inline-block;max-width:100%;padding:8px 14px;border-radius:10px;background:rgba(0,0,0,.78);color:#fff;font-size:clamp(15px,1.5vw,20px);line-height:1.4;animation:item .3s both}
footer{position:fixed;left:16px;top:12px;font-size:12px;color:#898781}
@keyframes zoom{from{opacity:0;transform:scale(.94);filter:blur(4px)}to{opacity:1;transform:none;filter:none}}
@keyframes rise{from{opacity:0;transform:translateY(40px)}to{opacity:1;transform:none}}
@keyframes slidein{from{opacity:0;transform:translateX(60px)}to{opacity:1;transform:none}}
@keyframes item{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
@keyframes timer{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
@media (max-width:640px){#stage{padding:24px 16px 140px}.chart{height:240px}}
`;

const RUNTIME = `
(function(){
var D=JSON.parse(document.getElementById('deck-data').textContent);
var stage=document.getElementById('stage'),count=document.getElementById('count'),prog=document.querySelector('#progress i');
var pos=0,playing=false,voice=false,captions=false,filter='All',charts=[],timer=null,speaking=null;
var canSpeak='speechSynthesis' in window;
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function st(i,b){return ' style="animation-delay:'+((b||250)+i*150)+'ms"'}
function kpis(list){return '<div class="kpis">'+list.map(function(k,i){return '<div class="kpi"'+st(i,120)+'><span>'+esc(k.label)+'</span><b>'+esc(k.value)+'</b>'+(k.note?'<small>'+esc(k.note)+'</small>':'')+'</div>'}).join('')+'</div>'}
function render(){
  charts.forEach(function(c){c.dispose()});charts=[];
  var s=D.slides[pos],m=['','rise','slidein'][pos%3],h='';
  if(s.kind==='title')h='<span class="chip"'+st(0,150)+'>Automatic presentation</span>'+(D.organization?'<div class="kicker">'+esc(D.organization)+'</div>':'')+'<h1'+st(1)+'>'+esc(s.title)+'</h1><p'+st(2)+'>'+esc(s.subtitle)+'</p>';
  else if(s.kind==='points')h='<div class="kicker">'+esc(s.kicker)+'</div><h2'+st(0,80)+'>'+esc(s.title)+'</h2><'+(s.numbered?'ol':'ul')+' class="pts">'+s.points.map(function(p,i){return '<li'+st(i)+'>'+esc(p)+'</li>'}).join('')+'</'+(s.numbered?'ol':'ul')+'>';
  else if(s.kind==='kpis')h='<div class="kicker">'+esc(s.kicker)+'</div><h2>'+esc(s.title)+'</h2>'+kpis(s.kpis);
  else if(s.kind==='chart')h='<div class="kicker">'+esc(s.kicker)+'</div><h2'+st(0,80)+'>'+esc(s.title)+'</h2><div class="card"'+st(1)+'><div class="chart big" data-chart="0"></div></div>'+(s.caption?'<p class="note">'+esc(s.caption)+'</p>':'');
  else{var v=s.views[filter]||s.views.All;h='<div class="kicker">'+esc(D.title)+(filter!=='All'?' · '+esc(D.filter.col)+': '+esc(filter):'')+'</div><h2>'+esc(s.title)+'</h2>'+(v.kpis.length?kpis(v.kpis):'')+'<div class="grid">'+v.charts.map(function(c,i){return '<div class="card"'+st(i,200)+'><h3>'+esc(c.title)+'</h3><div class="chart" data-chart="'+i+'"></div></div>'}).join('')+v.tables.map(function(t,i){return '<div class="card"'+st(i+v.charts.length,200)+'><h3>'+esc(t.title)+'</h3><table><thead><tr>'+t.headers.map(function(x,j){return '<th'+(j?' class="n"':'')+'>'+esc(x)+'</th>'}).join('')+'</tr></thead><tbody>'+t.rows.map(function(r){return '<tr>'+r.map(function(x,j){return '<td'+(j?' class="n"':'')+'>'+esc(x)+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div>'}).join('')+'</div>'+(v.points.length?'<ul class="pts">'+v.points.map(function(p){return '<li>'+esc(p)+'</li>'}).join('')+'</ul>':'');}
  stage.innerHTML='<section class="slide '+m+'" aria-label="'+esc(s.title||s.kind)+'">'+h+'</section>';
  var opts=s.kind==='chart'?[s.option]:s.kind==='page'?(s.views[filter]||s.views.All).charts.map(function(c){return c.option}):[];
  stage.querySelectorAll('[data-chart]').forEach(function(el){var o=opts[+el.getAttribute('data-chart')];if(!o||!window.echarts)return;var c=echarts.init(el);o.animationDuration=1000;c.setOption(o);charts.push(c)});
  count.textContent=(pos+1)+' / '+D.slides.length;prog.style.width=((pos+1)/D.slides.length*100)+'%';
  document.getElementById('prev').disabled=pos<=0;document.getElementById('next').disabled=pos>=D.slides.length-1;
  setCaption(captions?s.notes:'');schedule();
}
function setCaption(t){document.getElementById('cap').innerHTML=t?'<p>'+esc(t)+'</p>':''}
function stopAll(){clearTimeout(timer);timer=null;if(canSpeak)speechSynthesis.cancel();var t=document.getElementById('timer');t.innerHTML=''}
function next(){if(pos<D.slides.length-1){pos++;render()}else{playing=false;sync()}}
function schedule(){stopAll();if(!playing)return;var s=D.slides[pos],begun=Date.now();
  if(voice&&canSpeak){var parts=s.notes.split(/(?<=[.!?])\\s+/).filter(Boolean);parts.forEach(function(p,i){var u=new SpeechSynthesisUtterance(p);u.lang='en-US';u.onstart=function(){if(captions)setCaption(p)};if(i===parts.length-1){u.onend=function(){timer=setTimeout(next,Math.max(800,5000-(Date.now()-begun)))}}speechSynthesis.speak(u)});return}
  if(pos>=D.slides.length-1){playing=false;sync();return}
  document.getElementById('timer').innerHTML='<i style="animation-duration:9000ms"></i>';timer=setTimeout(next,9000)}
function sync(){var p=document.getElementById('play');p.textContent=playing?'Pause':'Play';p.classList.toggle('on',playing);document.getElementById('voice').classList.toggle('on',voice);document.getElementById('cc').classList.toggle('on',captions);if(!playing)stopAll()}
function go(by){var n=Math.max(0,Math.min(D.slides.length-1,pos+by));if(n!==pos){pos=n;render()}}
document.getElementById('prev').onclick=function(){go(-1)};document.getElementById('next').onclick=function(){go(1)};
document.getElementById('play').onclick=function(){if(!playing&&pos>=D.slides.length-1)pos=0;playing=!playing;sync();render()};
var vb=document.getElementById('voice');if(!canSpeak)vb.hidden=true;vb.onclick=function(){voice=!voice;sync();schedule()};
document.getElementById('cc').onclick=function(){captions=!captions;sync();setCaption(captions?D.slides[pos].notes:'')};
document.getElementById('full').onclick=function(){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen()};
var fs=document.getElementById('filter');if(D.filter){fs.innerHTML='<option value="All">All '+esc(D.filter.col)+'</option>'+D.filter.values.map(function(v){return '<option>'+esc(v)+'</option>'}).join('');fs.onchange=function(){filter=fs.value;if(D.slides[pos].kind==='page')render()}}else fs.hidden=true;
addEventListener('keydown',function(e){if(e.target.tagName==='SELECT')return;if(['ArrowRight','PageDown',' '].indexOf(e.key)>=0){e.preventDefault();go(1)}if(['ArrowLeft','PageUp'].indexOf(e.key)>=0){e.preventDefault();go(-1)}if(e.key==='f')document.getElementById('full').click();if(e.key==='c')document.getElementById('cc').click()});
addEventListener('resize',function(){charts.forEach(function(c){c.resize()})});
render();sync();
})();
`;

/** The finished page. The chart library is included, so the file works without a connection. */
export function htmlDeckDocument(model: HtmlDeckModel, chartLibrary: string): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(model.title)}</title>
<style>:root{--accent:${/^#[0-9a-f]{6}$/i.test(model.accent) ? model.accent : '#1c5cab'}}${STYLE}</style>
</head><body>
<div id="progress"><i></i></div>
<footer>${esc(model.organization ? `${model.organization} · ` : '')}${esc(model.title)} · ${esc(model.generated)}</footer>
<main id="stage" aria-live="polite"></main>
<div id="cap" aria-live="polite"></div>
<nav id="bar" aria-label="Presentation controls">
<button id="prev" aria-label="Previous slide">&#8592;</button><span id="count"></span><button id="next" aria-label="Next slide">&#8594;</button>
<button id="play">Play</button><button id="voice" title="Read the slides aloud">Voice</button><button id="cc" title="Captions (C)">Captions</button>
<select id="filter" aria-label="Filter"></select><button id="full" title="Full screen (F)">Full screen</button><span id="timer"></span>
</nav>
<script type="application/json" id="deck-data">${safeJson(model)}</script>
<script>${safeScript(chartLibrary)}</script>
<script>${safeScript(RUNTIME)}</script>
</body></html>`;
}

export async function exportHtmlDeck(ctx: ExportContext, progress: Progress) {
  progress('Preparing slides and charts');
  await new Promise((r) => setTimeout(r, 30));
  const model = buildHtmlDeckModel(ctx);
  progress('Adding the chart library');
  const lib = (await import('echarts/dist/echarts.min.js?raw')).default;
  download(htmlDeckDocument(model, lib), `${safeFileName(ctx.report.title)} presentation.html`, 'text/html');
}
