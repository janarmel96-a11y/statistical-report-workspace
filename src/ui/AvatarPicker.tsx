// Created by Jan Armel Java Ajeno. Copyright (c) 2026. All rights reserved.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ImagePlus, Play, ShieldCheck, Square, X } from 'lucide-react';
import { AVATARS, avatarById, DEFAULT_AVATAR, liveMouth, nameOf, STYLE_NAMES, voiceOf, type AvatarChoice, type AvatarStyle } from '../video/avatars';
import { drawAvatar, drawPhotoAvatar, speakingRing } from '../video/avatarDraw';
import { readImageFile } from './imageFile';
import { canSpeak, speak, speechActivity } from './narrator';

/* ---------- The chosen presenter, remembered on this device ---------- */

const KEY = 'srw-avatar';

export function readAvatar(): AvatarChoice {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as AvatarChoice | null;
    if (v?.kind === 'character' && AVATARS.some((a) => a.id === v.id)) return v;
    if (v?.kind === 'photo' && typeof v.image === 'string' && /^data:image\/(png|jpeg|webp);base64,/.test(v.image)) return { kind: 'photo', image: v.image, name: String(v.name || 'Your photo').slice(0, 40) };
  } catch { /* nothing saved */ }
  return DEFAULT_AVATAR;
}
export function saveAvatar(c: AvatarChoice) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch { /* storage full or private mode */ } }

const photos = new Map<string, HTMLImageElement>();
function photoOf(src: string): HTMLImageElement | null {
  let img = photos.get(src);
  if (!img) { img = new Image(); img.src = src; photos.set(src, img); }
  return img.complete && img.naturalWidth ? img : null;
}

/* ---------- Drawing a presenter into a canvas ---------- */

/**
 * A presenter drawn in a canvas. `live` keeps it moving (blinking, breathing) and lets the mouth follow
 * the voice; otherwise it is drawn once, smiling. `card` fills a rectangle like a portrait instead of a circle.
 */
export function AvatarCanvas({ choice, width, height, live, card, className }: { choice: AvatarChoice; width: number; height?: number; live?: boolean; card?: boolean; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const h = height ?? width;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    el.width = Math.round(width * dpr); el.height = Math.round(h * dpr);
    const c = el.getContext('2d')!;
    let frame = 0;
    const draw = (now: number) => {
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, width, h);
      const t = live ? now / 1000 : 0.6;
      const mouth = live ? liveMouth(now, speechActivity) : 0;
      // A portrait card shows head and shoulders across the whole card.
      const r = card ? h * 0.6 : Math.min(width, h) / 2;
      const cx = width / 2;
      const cy = card ? h * 0.56 : h / 2;
      if (choice.kind === 'photo') {
        const img = photoOf(choice.image);
        if (img) { drawPhotoAvatar(c, img, cx, card ? h / 2 : cy, card ? Math.hypot(width, h) / 2 : r, t); if (live && !card) speakingRing(c, cx, cy, r - 3, '#3987e5', mouth); }
      } else drawAvatar(c, avatarById(choice.id), cx, cy, r, t, mouth, card ? { x: 0, y: 0, w: width, h } : undefined);
      if (live || (choice.kind === 'photo' && !photoOf(choice.image))) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [choice, width, h, live, card]);
  return <canvas ref={ref} className={className} style={{ width, height: h }} aria-hidden="true" />;
}

/* ---------- The gallery ---------- */

type Filter = 'all' | 'photo' | AvatarStyle;
const SAMPLE = 'Hello. Here are the key figures from this report, and what they mean for the next month.';

export function AvatarPicker({ value, onSelect, onClose, portal = true }: { value: AvatarChoice; onSelect: (c: AvatarChoice) => void; onClose: () => void; portal?: boolean }) {
  const [filter, setFilter] = useState<Filter>('all');
  const [picked, setPicked] = useState<AvatarChoice>(value);
  const [photo, setPhoto] = useState<AvatarChoice | null>(value.kind === 'photo' ? value : null);
  const [error, setError] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const stop = useRef<(() => void) | null>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => () => stop.current?.(), []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); onClose(); } };
    addEventListener('keydown', key, true);
    return () => removeEventListener('keydown', key, true);
  }, [onClose]);

  const same = (a: AvatarChoice, b: AvatarChoice) => (a.kind === 'photo' ? b.kind === 'photo' && a.image === b.image : b.kind === 'character' && a.id === b.id);
  const preview = () => {
    stop.current?.();
    if (previewing) { setPreviewing(false); return; }
    const v = voiceOf(picked);
    setPreviewing(true);
    stop.current = speak(SAMPLE, () => setPreviewing(false), { pitch: v.pitch, rate: v.rate });
  };
  const upload = async (f: File) => {
    setError(null);
    try { const image = await readImageFile(f, 480); const c: AvatarChoice = { kind: 'photo', image, name: 'Your photo' }; setPhoto(c); setPicked(c); } catch (e) { setError((e as Error).message); }
  };

  const card = (c: AvatarChoice, key: string, label: string, note: string) => (
    <button key={key} className={`avatar-card ${same(c, picked) ? 'on' : ''}`} aria-pressed={same(c, picked)} title={note} onClick={() => setPicked(c)}>
      <AvatarCanvas choice={c} width={176} height={132} card live={previewing && same(c, picked)} />
      {same(c, picked) && <span className="avatar-check"><Check size={14} /></span>}
      <span className="avatar-name"><b>{label}</b><small>{note}</small></span>
    </button>
  );
  const section = (style: AvatarStyle) => (filter === 'all' || filter === style) && (
    <section key={style} className="avatar-section">
      <h3>{STYLE_NAMES[style]}</h3>
      <div className="avatar-grid">{AVATARS.filter((a) => a.style === style).map((a) => card({ kind: 'character', id: a.id }, a.id, a.name, a.voice.label))}</div>
    </section>
  );

  const view = (
    <div className="overlay avatar-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal wide avatar-modal" role="dialog" aria-modal="true" aria-label="Presenter">
        <header><h2>Presenter</h2><button className="icon-btn" aria-label="Close" onClick={onClose}><X size={18} /></button></header>
        <div className="avatar-filters" role="radiogroup" aria-label="Style">
          {(['all', 'photo', '3d', '2d'] as Filter[]).map((f) => <button key={f} role="radio" aria-checked={filter === f} className={`chip-btn ${filter === f ? 'on' : ''}`} onClick={() => setFilter(f)}>{filter === f && <Check size={13} />} {f === 'all' ? 'All' : STYLE_NAMES[f]}</button>)}
        </div>
        <div className="modal-body avatar-body">
          {(filter === 'all' || filter === 'photo') && (
            <section className="avatar-section">
              <h3>{STYLE_NAMES.photo}</h3>
              <div className="avatar-grid">
                {photo && card(photo, 'photo', 'Your photo', 'Moves gently, with a ring that follows the voice')}
                <button className="avatar-card add" onClick={() => input.current?.click()}><ImagePlus size={22} /><b>{photo ? 'Use another photo' : 'Use a photo'}</b><small>A realistic presenter from your own picture</small></button>
                <input ref={input} type="file" hidden accept="image/png,image/jpeg,image/webp" aria-label="Choose a presenter photo" onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ''; }} />
              </div>
              <p className="hint"><ShieldCheck size={13} /> Use a photo of yourself or of someone who agreed to be shown. It stays on this device.{error ? ` ${error}` : ''}</p>
            </section>
          )}
          {section('3d')}
          {section('2d')}
        </div>
        <footer className="avatar-foot">
          <AvatarCanvas choice={picked} width={44} live={previewing} />
          <span><b>{nameOf(picked)}</b><small>{voiceOf(picked).label}</small></span>
          {canSpeak() && <button className="btn" onClick={preview}>{previewing ? <><Square size={13} /> Stop</> : <><Play size={14} /> Preview</>}</button>}
          <button className="btn primary" onClick={() => { stop.current?.(); onSelect(picked); }}>Select</button>
        </footer>
      </div>
    </div>
  );
  return portal ? createPortal(view, document.body) : view;
}

/* ---------- The presenter in Present mode ---------- */

/** The presenter in the corner of the screen while the slides are read aloud. Click it to choose another. */
export function AvatarBubble({ choice, onChange }: { choice: AvatarChoice; onChange: () => void }) {
  return (
    <button className="avatar-bubble" onClick={onChange} title="Change the presenter" aria-label={`Presenter: ${nameOf(choice)}. Change the presenter`}>
      <AvatarCanvas choice={choice} width={136} live />
      <span>{nameOf(choice)}</span>
    </button>
  );
}
