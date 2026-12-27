import type { Worker } from 'tesseract.js';

export type OcrStage = 'loading' | 'reading';
export class OcrError extends Error {
  constructor(public kind: 'type' | 'size' | 'read' | 'load') {
    super(kind);
  }
}

const MAX_BYTES = 15 * 1024 * 1024;
const TYPES = ['image/png', 'image/jpeg', 'image/webp'];

/** Enlarges small screenshots and turns dark mode into dark text on white, which reads better. */
async function prepareImage(file: Blob): Promise<HTMLCanvasElement> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new OcrError('type');
  }
  const wanted = Math.min(2.5, Math.max(1, 1500 / bitmap.width));
  const scale = Math.min(wanted, Math.sqrt(12_000_000 / (bitmap.width * bitmap.height)));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = image.data;
  let sum = 0;
  for (let i = 0; i < d.length; i += 4) {
    const g = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114;
    d[i] = d[i + 1] = d[i + 2] = g;
    sum += g;
  }
  if (sum / (d.length / 4) < 110) for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = d[i + 2] = 255 - d[i];
  ctx.putImageData(image, 0, 0);
  return canvas;
}

// Clock, battery, dates, delivery states and the message box are not part of the chat.
const NOISE =
  /^(?:[\d:. ]{1,8}(?:am|pm)?|\d{1,3} ?%|(?:today|yesterday|online|active.*|typing.*|seen|delivered|sent|read|message|type a message|aa|last seen.*)|[^\p{L}\p{N}]+)$/iu;

interface Line {
  text: string;
  confidence: number;
  bbox: { x0: number; x1: number; y0: number; y1: number };
}

/** Bubbles on the right are the phone owner's own messages in every common chat app. */
export function linesToChat(lines: Line[], width: number): string {
  const out: { me: boolean; text: string; y1: number; h: number }[] = [];
  for (const l of lines) {
    const text = l.text.replace(/\s+/g, ' ').replace(/\s*\d{1,2}[:.]\d{2}\s*(?:am|pm)?\s*[^\p{L}\p{N}]*$/iu, '').trim();
    if (l.confidence < 35 || !/[\p{L}\p{N}]{2}/u.test(text) || NOISE.test(text)) continue;
    const left = l.bbox.x0 / width;
    const right = 1 - l.bbox.x1 / width;
    const me = right < 0.14 && left > right + 0.06;
    const h = l.bbox.y1 - l.bbox.y0;
    const prev = out[out.length - 1];
    // Lines close together on the same side belong to one bubble.
    if (prev && prev.me === me && l.bbox.y0 - prev.y1 < Math.max(h, prev.h) * 0.62) {
      prev.text += ` ${text}`;
      prev.y1 = l.bbox.y1;
    } else out.push({ me, text, y1: l.bbox.y1, h });
  }
  return out.map((l) => `${l.me ? 'Me' : 'Other'}: ${l.text}`).join('\n');
}

/**
 * Preview hosts can block a worker from loading further files. There the page loads the
 * reader's files itself and hands them over. Built only with VITE_OCR_BLOB=1.
 */
async function blobFiles(base: string) {
  const get = async (name: string) => {
    const r = await fetch(base + name);
    if (!r.ok) throw new Error(name);
    return r.arrayBuffer();
  };
  const [worker, core, eng, nep] = await Promise.all(
    ['worker.min.js', 'tesseract-core-simd-lstm.wasm.js', 'eng.txt', 'nep.txt'].map(get),
  );
  // Such hosts also refuse unknown file types, so the language files are stored there as base64 text.
  const bytes = (b: ArrayBuffer) => Uint8Array.from(atob(new TextDecoder().decode(b).trim()), (c) => c.charCodeAt(0));
  const url = (...parts: BlobPart[]) => URL.createObjectURL(new Blob(parts, { type: 'text/javascript' }));
  const langs = JSON.stringify({ eng: url(bytes(eng)), nep: url(bytes(nep)) });
  // The reader asks for "<language>.traineddata". This points those requests at the files above.
  const redirect = `{const l=${langs},f=self.fetch;self.fetch=(u,o)=>f(l[/(\\w+)\\.traineddata/.exec(u)?.[1]]??u,o)}\n`;
  return { worker: url(redirect, worker), core: `${url(core)}#.js` };
}

/**
 * Reads a screenshot inside the browser. The reader and its language files come from our own
 * site, the image is never sent anywhere, and its pixels are cleared as soon as it is read.
 */
export async function readScreenshot(
  file: Blob,
  onProgress: (stage: OcrStage, part: number) => void,
  signal: AbortSignal,
): Promise<string> {
  if (!TYPES.includes(file.type)) throw new OcrError('type');
  if (file.size > MAX_BYTES) throw new OcrError('size');
  const canvas = await prepareImage(file);
  let worker: Worker | undefined;
  const stop = () => void worker?.terminate();
  signal.addEventListener('abort', stop);
  try {
    onProgress('loading', 0);
    const base = new URL('ocr/', document.baseURI).href;
    const { createWorker } = await import('tesseract.js');
    try {
      const files = import.meta.env.VITE_OCR_BLOB ? await blobFiles(base) : null;
      worker = await createWorker(['eng', 'nep'], 1, {
        workerPath: files?.worker ?? `${base}worker.min.js`,
        corePath: files?.core ?? base.replace(/\/$/, ''),
        langPath: base.replace(/\/$/, ''),
        workerBlobURL: false,
        cacheMethod: 'none',
        gzip: !files,
        logger: (m) => {
          if (m.status === 'recognizing text') onProgress('reading', m.progress);
          else if (m.status.startsWith('loading language')) onProgress('loading', m.progress);
        },
        errorHandler: () => {},
      });
    } catch {
      throw new OcrError('load');
    }
    signal.throwIfAborted();
    const { data } = await worker.recognize(canvas, {}, { blocks: true, text: false });
    signal.throwIfAborted();
    const lines = (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines)).sort((a, b) => a.bbox.y0 - b.bbox.y0);
    const chat = linesToChat(lines, canvas.width);
    if (!chat) throw new OcrError('read');
    return chat;
  } finally {
    signal.removeEventListener('abort', stop);
    canvas.width = canvas.height = 0;
    await worker?.terminate();
  }
}
