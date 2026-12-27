/**
 * Runs inside the page, only after the person clicks. Returns what they selected, or else the text
 * lines on screen, with "Me:" before lines that sit on the right as a person's own messages do.
 * The background guard passes its own function to learn which part of the page holds each line.
 * It must not use anything from outside this function, because the browser copies it into the page.
 */
export function readPage(each?: (at: Element, mine: boolean, text: string) => void): { text: string; picked: boolean } {
  const picked = each ? '' : getSelection()?.toString().trim();
  if (picked) return { text: picked, picked: true };
  const seen = (r: DOMRect) => r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  // The chat is usually the largest part of the page that scrolls. Its edges tell left from right.
  let frame: Element = document.body;
  let size = 0;
  for (const e of document.querySelectorAll<HTMLElement>('main, [role=main], [role=log], [role=application], div, section')) {
    if (e.scrollHeight <= e.clientHeight + 20 || !/auto|scroll/.test(getComputedStyle(e).overflowY)) continue;
    const r = e.getBoundingClientRect();
    if (seen(r) && r.width * r.height > size) {
      size = r.width * r.height;
      frame = e;
    }
  }
  const edge = frame.getBoundingClientRect();
  const skip = 'button, nav, header, footer, input, textarea, select, script, style, noscript, time, svg, [contenteditable=true], [aria-hidden=true], [role=button], [role=navigation], [role=textbox]';
  const blocks = new Map<Element, string>();
  const walk = document.createTreeWalker(frame, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const text = walk.currentNode.nodeValue!.replace(/\s+/g, ' ').trim();
    let at = walk.currentNode.parentElement;
    if (!text || !at || at.closest(skip)) continue;
    while (at.parentElement && at !== frame && getComputedStyle(at).display.startsWith('inline')) at = at.parentElement;
    if (!seen(at.getBoundingClientRect())) continue;
    blocks.set(at, `${blocks.get(at) ?? ''} ${text}`.trim());
  }
  const lines: string[] = [];
  for (const [e, text] of blocks) {
    if (/^[\d:.\s]*(am|pm)?$/i.test(text)) continue; // a time on its own
    const range = document.createRange();
    range.selectNodeContents(e);
    const r = range.getBoundingClientRect();
    const mine = edge.right - r.right < (r.left - edge.left) * 0.5;
    const words = text.replace(/^[^:]{1,24}:\s/, '').replace(/\s\d{1,2}:\d{2}(\s?[ap]m)?$/i, '');
    lines.push(`${mine ? 'Me' : 'Other'}: ${words}`);
    each?.(e, mine, words);
  }
  return { text: lines.slice(-60).join('\n').slice(0, 4000), picked: false };
}
