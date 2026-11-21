// Created by Jan Armel Java Ajeno. Copyright (c) 2026. All rights reserved.
import { useEffect, useState } from 'react';

/**
 * Captions and narration in other languages, using the translator built into recent desktop Chrome.
 * It runs on this device, so the text is never sent anywhere. Where the browser has no translator,
 * or not for a language, that language is simply not offered.
 */

interface Translator { translate(text: string): Promise<string> }
interface TranslatorApi {
  availability(o: { sourceLanguage: string; targetLanguage: string }): Promise<string>;
  create(o: { sourceLanguage: string; targetLanguage: string }): Promise<Translator>;
}

const api = () => (globalThis as unknown as { Translator?: TranslatorApi }).Translator;

export const canTranslate = () => Boolean(api());

export const LANGUAGES: [string, string][] = [
  ['fil', 'Filipino'], ['es', 'Spanish'], ['zh', 'Chinese'], ['ja', 'Japanese'], ['ko', 'Korean'], ['vi', 'Vietnamese'], ['id', 'Indonesian'],
  ['th', 'Thai'], ['hi', 'Hindi'], ['ar', 'Arabic'], ['fr', 'French'], ['de', 'German'], ['pt', 'Portuguese'], ['it', 'Italian'],
];

let offered: Promise<[string, string][]> | null = null;

/** Languages this browser can translate English into, on this device. */
export function availableLanguages(): Promise<[string, string][]> {
  const a = api();
  if (!a) return Promise.resolve([]);
  offered ??= (async () => {
    const out: [string, string][] = [];
    for (const [code, name] of LANGUAGES) {
      try { if ((await a.availability({ sourceLanguage: 'en', targetLanguage: code })) !== 'unavailable') out.push([code, name]); } catch { /* not offered */ }
    }
    return out;
  })();
  return offered;
}

const translators = new Map<string, Promise<Translator>>();
const done = new Map<string, string>();

export async function translate(text: string, lang: string): Promise<string> {
  if (lang === 'en' || !text.trim()) return text;
  const key = `${lang}|${text}`;
  const hit = done.get(key);
  if (hit !== undefined) return hit;
  const a = api();
  if (!a) return text;
  let t = translators.get(lang);
  if (!t) { t = a.create({ sourceLanguage: 'en', targetLanguage: lang }); translators.set(lang, t); }
  try {
    const out = await (await t).translate(text);
    done.set(key, out);
    return out;
  } catch {
    translators.delete(lang);
    return text;
  }
}

/** The text in the chosen language. Null while the translation is being made, so the voice waits for it. */
export function useTranslated(text: string, lang: string): string | null {
  const [out, setOut] = useState<{ key: string; text: string } | null>(null);
  const key = `${lang}|${text}`;
  useEffect(() => {
    if (lang === 'en') return;
    let live = true;
    void translate(text, lang).then((t) => { if (live) setOut({ key, text: t }); });
    return () => { live = false; };
  }, [key, text, lang]);
  if (lang === 'en') return text;
  return out?.key === key ? out.text : null;
}
