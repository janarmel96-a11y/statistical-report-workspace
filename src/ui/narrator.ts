// Created by Jan Armel Java Ajeno. Copyright (c) 2026. All rights reserved.
import { speakSeconds } from '../core/presenting';
import { bestVoice, splitSentences, spokenText } from '../video/speech';

/** Reads Present mode slides aloud with a voice installed on this device. Nothing is sent anywhere. */

export const canSpeak = () => typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';

/** Ends a phrase with a full stop, so the voice pauses between items. */
export const sentence = (s: string) => { const t = s.trim(); return !t || /[.!?。]$/.test(t) ? t : `${t}.`; };

/** Sentences as the captions show them, in the same order the voice reads them. */
export const captionSentences = (text: string, lang = 'en') => (lang === 'en' ? splitSentences(spokenText(text)) : splitSentences(text));

/** A device voice for a language, if one is installed. Filipino voices are often listed as Tagalog. */
export function voiceFor(lang: string): SpeechSynthesisVoice | undefined {
  if (!canSpeak()) return undefined;
  const voices = speechSynthesis.getVoices();
  if (lang === 'en') { const name = bestVoice(voices); return voices.find((v) => v.name === name); }
  const codes = lang === 'fil' ? ['fil', 'tl'] : [lang];
  return voices.find((v) => codes.some((c) => v.lang.toLowerCase().startsWith(c)));
}

export interface SpeakOptions {
  lang?: string;
  /** Called as each sentence starts, for captions. */
  onSentence?: (index: number) => void;
}

/**
 * Speaks the text one sentence at a time and calls onDone once, shortly after the last sentence.
 * Without a voice for the language, it waits as long as reading the text would take, so captions can be read.
 * Returns a function that stops the voice. If the browser never reports the end, a time limit moves on.
 */
export function speak(text: string, onDone: () => void, opts: SpeakOptions = {}): () => void {
  const lang = opts.lang ?? 'en';
  let stopped = false;
  let finished = false;
  const finish = () => { if (!finished && !stopped) { finished = true; onDone(); } };
  const sentences = captionSentences(text, lang);
  const voice = voiceFor(lang);
  if (!canSpeak() || !sentences.length || (lang !== 'en' && !voice)) {
    opts.onSentence?.(0);
    const timers = sentences.length > 1
      ? sentences.slice(1).map((_, i) => setTimeout(() => { if (!stopped) opts.onSentence?.(i + 1); }, speakSeconds(sentences.slice(0, i + 1).join(' ')) * 1000))
      : [];
    const t = setTimeout(finish, sentences.length ? speakSeconds(text) * 1000 + 1000 : 9000);
    return () => { stopped = true; clearTimeout(t); timers.forEach(clearTimeout); };
  }
  const words = text.split(/\s+/).length;
  const guard = setTimeout(finish, Math.max(7000, (words / 1.8) * 1000 + 6000));
  speechSynthesis.cancel();
  sentences.forEach((s, i) => {
    const u = new SpeechSynthesisUtterance(s);
    if (voice) { u.voice = voice; u.lang = voice.lang; }
    u.onstart = () => { if (!stopped) opts.onSentence?.(i); };
    if (i === sentences.length - 1) {
      u.onend = () => setTimeout(finish, 800);
      u.onerror = () => setTimeout(finish, 800);
    }
    speechSynthesis.speak(u);
  });
  return () => { stopped = true; clearTimeout(guard); speechSynthesis.cancel(); };
}
