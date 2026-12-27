import { firstLink } from './engine/link';

/** Something that arrived from another page of the site or from the phone's Share menu. */
export type Incoming =
  | { kind: 'text'; text: string }
  | { kind: 'image'; file: File }
  | { kind: 'history'; file: File }
  | { kind: 'link'; text: string }
  /** Typed on the front page, for Ask Sajag. */
  | { kind: 'ask'; text: string };

export interface Shared {
  text: string;
  file: File | null;
}

/** Decides which page should open what was shared. */
export function sort({ text, file }: Shared): Incoming | null {
  if (file) {
    if (file.type.startsWith('image/')) return { kind: 'image', file };
    return { kind: 'history', file };
  }
  const clean = text.trim();
  if (!clean) return null;
  const link = firstLink(clean);
  // A link on its own, or with only a title beside it, goes to the link reader.
  if (link && clean.replace(link, '').trim().length < 12) return { kind: 'link', text: clean };
  return { kind: 'text', text: clean };
}

/** Collects what the service worker is holding. It keeps it in memory only and forgets it once it is taken. */
export async function takeShared(): Promise<Incoming | null> {
  if (!new URLSearchParams(location.search).has('shared')) return null;
  history.replaceState(null, '', location.pathname + location.hash);
  const worker = navigator.serviceWorker?.controller ?? (await navigator.serviceWorker?.ready)?.active;
  if (!worker) return null;
  return new Promise((done) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = (e) => done(e.data ? sort(e.data as Shared) : null);
    setTimeout(() => done(null), 3000);
    worker.postMessage('take-shared', [port2]);
  });
}
