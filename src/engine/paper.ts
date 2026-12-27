/** Builds the documents a student can save: one list of blocks becomes the preview, plain text and a PDF. */
export type Block =
  | { t: 'h1' | 'h2' | 'p' | 'small' | 'quote'; text: string }
  | { t: 'list'; items: string[]; ordered?: boolean }
  | { t: 'pairs'; rows: [string, string][] }
  | { t: 'image'; blob: Blob; url: string; caption: string }
  | { t: 'page' };

export function plain(blocks: Block[]): string {
  return blocks
    .map((b) => {
      switch (b.t) {
        case 'h1': return b.text.toUpperCase();
        case 'h2': return `\n${b.text}`;
        case 'quote': return `  "${b.text}"`;
        case 'list': return b.items.map((x, i) => `${b.ordered ? `${i + 1}.` : '-'} ${x}`).join('\n');
        case 'pairs': return b.rows.map(([k, v]) => `${k}: ${v || '________'}`).join('\n');
        case 'image': return b.caption;
        case 'page': return '';
        default: return b.text;
      }
    })
    .join('\n')
    .trim();
}

const W = 1240; // A4 at 150 dots per inch
const H = 1754;
const M = 110;
const FAMILY = '"Inter Variable", "Anek Devanagari Variable", sans-serif';
const HEAD = '"Manrope Variable", "Anek Devanagari Variable", sans-serif';
interface Style { font: string; line: number; color: string; before: number; after: number }
const STYLE: Record<'h1' | 'h2' | 'p' | 'small' | 'quote', Style> = {
  h1: { font: `700 50px ${HEAD}`, line: 62, color: '#172b3a', before: 0, after: 14 },
  h2: { font: `700 31px ${HEAD}`, line: 42, color: '#172b3a', before: 34, after: 8 },
  p: { font: `400 25px ${FAMILY}`, line: 39, color: '#252c32', before: 0, after: 12 },
  small: { font: `400 21px ${FAMILY}`, line: 32, color: '#58646b', before: 0, after: 10 },
  quote: { font: `500 25px ${FAMILY}`, line: 39, color: '#172b3a', before: 6, after: 14 },
};

async function toJpeg(c: HTMLCanvasElement): Promise<Uint8Array<ArrayBuffer>> {
  const blob = await new Promise<Blob>((yes, no) => c.toBlob((b) => (b ? yes(b) : no(new Error('image'))), 'image/jpeg', 0.88));
  return new Uint8Array(await blob.arrayBuffer());
}

/** Drawn with the browser's own text engine, because PDF libraries do not shape Nepali letters correctly. */
export async function toPdf(blocks: Block[], footer: string): Promise<Blob> {
  const sample = 'Aअ';
  await Promise.all([STYLE.h1.font, STYLE.p.font, STYLE.quote.font].map((f) => document.fonts.load(f, sample).catch(() => [])));
  const pages: HTMLCanvasElement[] = [];
  let ctx!: CanvasRenderingContext2D;
  let y = 0;
  const newPage = () => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    ctx = c.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = 'alphabetic';
    pages.push(c);
    y = M;
  };
  const room = (h: number) => {
    if (y + h > H - M - 20) newPage();
  };
  const wrap = (text: string, font: string, width: number): string[] => {
    ctx.font = font;
    const out: string[] = [];
    for (const paragraph of text.split('\n')) {
      let line = '';
      for (let word of paragraph.split(/\s+/)) {
        const next = line ? `${line} ${word}` : word;
        if (ctx.measureText(next).width <= width) {
          line = next;
          continue;
        }
        if (line) out.push(line);
        while (ctx.measureText(word).width > width) {
          let n = word.length;
          while (n > 1 && ctx.measureText(word.slice(0, n)).width > width) n--;
          out.push(word.slice(0, n));
          word = word.slice(n);
        }
        line = word;
      }
      out.push(line);
    }
    return out;
  };
  const write = (text: string, s: Style, x = M, width = W - 2 * M, bar = false) => {
    for (const line of wrap(text, s.font, width)) {
      room(s.line);
      ctx.font = s.font;
      ctx.fillStyle = s.color;
      ctx.fillText(line, x, y + s.line * 0.72);
      if (bar) {
        ctx.fillStyle = '#287c78';
        ctx.fillRect(M, y, 5, s.line);
      }
      y += s.line;
    }
  };

  newPage();
  for (const b of blocks) {
    if (b.t === 'page') {
      if (y > M) newPage();
    } else if (b.t === 'list') {
      b.items.forEach((x, i) => {
        room(STYLE.p.line);
        ctx.font = STYLE.p.font;
        ctx.fillStyle = '#287c78';
        ctx.fillText(b.ordered ? `${i + 1}.` : '•', M, y + STYLE.p.line * 0.72);
        write(x, STYLE.p, M + 42, W - 2 * M - 42);
        y += 7;
      });
      y += 8;
    } else if (b.t === 'pairs') {
      for (const [k, v] of b.rows) {
        const label = { ...STYLE.small, font: `600 21px ${FAMILY}` };
        const h = Math.max(wrap(k, label.font, 290).length * label.line, wrap(v || ' ', STYLE.p.font, W - 2 * M - 320).length * STYLE.p.line);
        room(Math.min(h, 500) + 20);
        const top = y;
        const page = pages.length;
        write(k, label, M, 290);
        y = pages.length === page ? top : y;
        write(v || ' ', STYLE.p, M + 320, W - 2 * M - 320);
        y = (pages.length === page ? Math.max(y, top + h) : y) + 8;
        ctx.fillStyle = v ? '#d5dad8' : '#58646b';
        ctx.fillRect(v ? M : M + 320, y, v ? W - 2 * M : W - 2 * M - 320, v ? 1 : 2);
        y += 12;
      }
      y += 8;
    } else if (b.t === 'image') {
      const image = await createImageBitmap(b.blob);
      // A long screenshot keeps a readable width and runs over several pages.
      const fit = (H - 2 * M - 320) / image.height;
      const scale = Math.min((W - 2 * M) / image.width, 1.6, Math.max(fit, 560 / image.width));
      room(Math.min(image.height * scale, H - 2 * M - 320) + 100);
      write(b.caption, STYLE.small);
      for (let from = 0; from < image.height; ) {
        if (from) newPage();
        const part = Math.min(image.height - from, Math.floor((H - M - 40 - y) / scale));
        ctx.drawImage(image, 0, from, image.width, part, M, y, image.width * scale, part * scale);
        ctx.strokeStyle = '#d5dad8';
        ctx.strokeRect(M, y, image.width * scale, part * scale);
        y += part * scale + 30;
        from += part;
      }
      image.close();
    } else {
      const s = STYLE[b.t];
      if (y > M) y += s.before;
      if (b.t === 'h2') room(s.line + 90); // Never leave a heading alone at the foot of a page.
      write(b.text, s, b.t === 'quote' ? M + 28 : M, W - 2 * M - (b.t === 'quote' ? 28 : 0), b.t === 'quote');
      y += s.after;
    }
  }
  pages.forEach((c, i) => {
    const g = c.getContext('2d')!;
    g.font = `400 18px ${FAMILY}`;
    g.fillStyle = '#58646b';
    g.fillText(footer, M, H - 60);
    const n = `${i + 1} / ${pages.length}`;
    g.fillText(n, W - M - g.measureText(n).width, H - 60);
  });
  return pdf(await Promise.all(pages.map(toJpeg)));
}

/** A minimal PDF: one JPEG for each page. */
export function pdf(images: Uint8Array<ArrayBuffer>[]): Blob {
  const parts: (string | Uint8Array<ArrayBuffer>)[] = [];
  const offsets: number[] = [];
  let at = 0;
  const put = (x: string | Uint8Array<ArrayBuffer>) => {
    parts.push(x);
    at += x.length; // Every string here is ASCII.
  };
  const object = (n: number, body: () => void) => {
    offsets[n] = at;
    put(`${n} 0 obj\n`);
    body();
    put('\nendobj\n');
  };
  put('%PDF-1.4\n');
  object(1, () => put('<< /Type /Catalog /Pages 2 0 R >>'));
  object(2, () => put(`<< /Type /Pages /Count ${images.length} /Kids [${images.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`));
  images.forEach((jpeg, i) => {
    const n = 3 + i * 3;
    const draw = 'q 595 0 0 842 0 0 cm /I Do Q';
    object(n, () => put(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents ${n + 1} 0 R /Resources << /XObject << /I ${n + 2} 0 R >> >> >>`));
    object(n + 1, () => put(`<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`));
    object(n + 2, () => {
      put(`<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);
      put(jpeg);
      put('\nendstream');
    });
  });
  const xref = at;
  const count = 3 + images.length * 3;
  put(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let n = 1; n < count; n++) put(`${String(offsets[n]).padStart(10, '0')} 00000 n \n`);
  put(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
