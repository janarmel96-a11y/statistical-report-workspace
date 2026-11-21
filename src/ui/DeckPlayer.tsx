// Created by Jan Armel Java Ajeno. Copyright (c) 2026. All rights reserved.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, Captions as CaptionsIcon, Pause, Play, UserRound, Volume2, VolumeX, X } from 'lucide-react';
import { voiceOf } from '../video/avatars';
import { AvatarBubble, AvatarPicker, readAvatar, saveAvatar } from './AvatarPicker';
import { canSpeak, captionSentences, speak } from './narrator';
import { Captions } from './PresentExtras';

/** One slide of a stand-alone deck: what it shows and what the voice says. */
export interface DeckItem { title: string; notes: string; body: ReactNode }

const SLIDE_MS = 9000;
const MIN_SLIDE_MS = 5000;

const readPref = (key: string) => { try { return localStorage.getItem(key) === 'on'; } catch { return false; } };
const writePref = (key: string, on: boolean) => { try { localStorage.setItem(key, on ? 'on' : 'off'); } catch { /* private mode */ } };

/**
 * A full-screen deck with the same controls as Present mode: arrows, autoplay with a slide timer,
 * narration with captions, and Esc to leave. Drawn over everything, including open dialogs.
 */
export function DeckPlayer({ slides, label, onClose }: { slides: DeckItem[]; label: string; onClose: () => void }) {
  const [pos, setPos] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [voice, setVoiceState] = useState(() => canSpeak() && readPref('srw-present-voice'));
  const [captions, setCaptionsState] = useState(() => readPref('srw-present-captions'));
  const [sentenceAt, setSentenceAt] = useState(-1);
  const [avatar, setAvatar] = useState(readAvatar);
  const [showAvatar, setShowAvatarState] = useState(() => { try { return localStorage.getItem('srw-present-avatar') !== 'off'; } catch { return true; } });
  const [picking, setPicking] = useState(false);
  const setShowAvatar = (on: boolean) => { setShowAvatarState(on); writePref('srw-present-avatar', on); };
  const tune = showAvatar ? voiceOf(avatar) : { pitch: 1, rate: 1 };
  const root = useRef<HTMLDivElement>(null);
  const last = slides.length - 1;
  const setVoice = (on: boolean) => { setVoiceState(on); writePref('srw-present-voice', on); };
  const setCaptions = (on: boolean) => { setCaptionsState(on); writePref('srw-present-captions', on); };
  const step = useCallback((by: number) => setPos((p) => Math.max(0, Math.min(last, p + by))), [last]);
  const close = useCallback(() => { if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined); onClose(); }, [onClose]);

  useEffect(() => { void root.current?.requestFullscreen?.().catch(() => undefined); }, []);
  useEffect(() => setSentenceAt(-1), [pos]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (picking) return;
      if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); step(1); }
      if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); step(-1); }
      if (e.key === 'c') setCaptions(!captions);
      if (e.key === 'Escape') { e.stopImmediatePropagation(); close(); }
    };
    addEventListener('keydown', key, true);
    return () => removeEventListener('keydown', key, true);
  }, [step, close, captions, picking]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!playing) return;
    const end = pos >= last;
    const next = () => { if (end) setPlaying(false); else step(1); };
    if (voice && canSpeak()) {
      const begun = Date.now();
      let wait: ReturnType<typeof setTimeout> | undefined;
      const stop = speak(slides[pos].notes, () => { wait = setTimeout(next, Math.max(0, MIN_SLIDE_MS - (Date.now() - begun))); }, { onSentence: setSentenceAt, pitch: tune.pitch, rate: tune.rate });
      return () => { stop(); clearTimeout(wait); };
    }
    if (end) { setPlaying(false); return; }
    const t = setTimeout(next, SLIDE_MS);
    return () => clearTimeout(t);
  }, [playing, pos, last, voice, step, slides, tune.pitch, tune.rate]);

  const notes = slides[pos]?.notes ?? '';
  const caption = !captions ? '' : sentenceAt >= 0 ? captionSentences(notes)[sentenceAt] ?? '' : notes;

  return createPortal(
    <div className="deck-player" ref={root} role="dialog" aria-modal="true" aria-label={label}>
      <div className="story-stage"><div key={pos} className="deck-slide">{slides[pos]?.body}</div></div>
      {captions && <Captions text={caption} />}
      {voice && showAvatar && <AvatarBubble choice={avatar} onChange={() => { setPlaying(false); setPicking(true); }} />}
      {picking && <AvatarPicker portal={false} value={avatar} onSelect={(c) => { saveAvatar(c); setAvatar(c); setPicking(false); }} onClose={() => setPicking(false)} />}
      <nav className="present-bar" aria-label="Presentation controls">
        <span className="present-progress" aria-hidden="true"><i style={{ width: `${((pos + 1) / Math.max(1, slides.length)) * 100}%` }} /></span>
        <button className="icon-btn" aria-label="Previous slide" disabled={pos <= 0} onClick={() => step(-1)}><ArrowLeft size={17} /></button>
        <span role="status">{pos + 1} / {slides.length}</span>
        <button className="icon-btn" aria-label="Next slide" disabled={pos >= last} onClick={() => step(1)}><ArrowRight size={17} /></button>
        <button className="icon-btn" aria-label={playing ? 'Pause autoplay' : 'Play automatically'} aria-pressed={playing} onClick={() => setPlaying(!playing)}>{playing ? <Pause size={16} /> : <Play size={16} />}</button>
        {canSpeak() && <button className={`icon-btn ${voice ? 'on' : ''}`} aria-label={voice ? 'Turn the voice off' : 'Read the slides aloud'} aria-pressed={voice} onClick={() => setVoice(!voice)}>{voice ? <Volume2 size={16} /> : <VolumeX size={16} />}</button>}
        {playing && voice && <span className="present-speaking" aria-label="Narrating" role="img"><i /><i /><i /><i /></span>}
        {playing && !voice && pos < last && <span className="present-timer" key={pos} aria-hidden="true"><i style={{ animationDuration: `${SLIDE_MS}ms` }} /></span>}
        {canSpeak() && voice && <button className={`icon-btn ${showAvatar ? 'on' : ''}`} aria-label={showAvatar ? 'Hide the presenter' : 'Show the presenter'} aria-pressed={showAvatar} onClick={() => setShowAvatar(!showAvatar)}><UserRound size={16} /></button>}
        <button className={`icon-btn ${captions ? 'on' : ''}`} aria-label={captions ? 'Hide captions (C)' : 'Show captions (C)'} aria-pressed={captions} onClick={() => setCaptions(!captions)}><CaptionsIcon size={16} /></button>
        <button className="btn sm" onClick={close}><X size={14} /> Exit</button>
      </nav>
    </div>,
    document.body,
  );
}
