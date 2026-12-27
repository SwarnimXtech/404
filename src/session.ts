import { useCallback, useState, type Dispatch, type SetStateAction } from 'react';

/** What was typed on a tool page. Held in memory only, so a visit to another page does not lose it. */
const drafts = new Map<string, unknown>();
export function useDraft<T>(key: string, start: T | (() => T)): [T, Dispatch<SetStateAction<T>>] {
  const [value, set] = useState<T>(() => (drafts.has(key) ? (drafts.get(key) as T) : typeof start === 'function' ? (start as () => T)() : start));
  const put = useCallback<Dispatch<SetStateAction<T>>>(
    (next) =>
      set((now) => {
        const v = typeof next === 'function' ? (next as (x: T) => T)(now) : next;
        drafts.set(key, v);
        return v;
      }),
    [key],
  );
  return [value, put];
}

// Only the language, lesson progress and whether someone is signed in are kept, and only until the tab closes.
// Chat text must never be passed to these functions.
type Key = 'lang' | 'done' | 'in';
export function recall(key: Key): string | null {
  try {
    return sessionStorage.getItem(`ds-${key}`);
  } catch {
    return null;
  }
}
export function remember(key: Key, value: string) {
  try {
    sessionStorage.setItem(`ds-${key}`, value);
  } catch {
    /* Private browsing can refuse storage. The site works without it. */
  }
}

/** Wipes the page and leaves for a neutral site. */
export function quickExit() {
  try {
    sessionStorage.clear();
  } catch {
    /* nothing stored */
  }
  drafts.clear();
  document.body.replaceChildren();
  // Inside a frame, as in the preview, the address cannot change. A dull page of notes takes its place.
  if (window.top !== window) return cover();
  document.title = 'Wikipedia';
  location.replace('https://www.wikipedia.org/');
}

function cover() {
  document.title = 'Notes';
  const page = document.createElement('main');
  page.className = 'wrap max-w-[720px]! py-10';
  const add = (tag: string, text: string, look = '') => {
    const e = document.createElement(tag);
    e.textContent = text;
    e.className = look;
    page.append(e);
    return e;
  };
  add('h1', 'Science notes', 'text-page');
  add('h2', 'Photosynthesis', 'mt-8 text-h3');
  add('p', 'Plants make glucose from carbon dioxide and water, using light. Oxygen is released. It happens in the chloroplasts, mostly in the leaves.', 'mt-2');
  add('h2', 'To revise', 'mt-8 text-h3');
  add('p', 'Light and dark reactions. Why leaves look green. Diagram of a chloroplast.', 'mt-2');
  // Looks like part of the notes. It opens the site again from the start.
  const back = add('button', 'Reload', 'mt-10 min-h-11 text-sm text-quiet underline');
  back.addEventListener('click', () => {
    history.replaceState(null, '', location.pathname + location.search);
    location.reload();
  });
  document.body.append(page);
  scrollTo(0, 0);
}
