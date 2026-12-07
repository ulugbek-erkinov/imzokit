import type { Lang } from '@imzokit/core';

// The texts live in @imzokit/core, so React, Vue, Angular and Svelte apps show the same words.
export { EIMZO_DOWNLOAD_URL, type Lang, type MessageKey, t } from '@imzokit/core';

/** The language of an element: its own or the nearest `lang` attribute; Uzbek by default. */
export function langOf(el: Element): Lang {
  const lang = (el.closest('[lang]')?.getAttribute('lang') ?? 'uz').slice(0, 2).toLowerCase();
  return lang === 'ru' || lang === 'en' ? lang : 'uz';
}
