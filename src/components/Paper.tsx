import { useEffect, useMemo, useState } from 'react';
import { Download, Share2 } from 'lucide-react';
import { useApp } from '../app';
import { FILE } from '../content/toolkit';
import { canShare, save, share } from '../engine/files';
import { plain, toPdf, type Block } from '../engine/paper';
import type { Lang } from '../engine/types';
import { CopyButton } from './Bits';

function Piece({ b }: { b: Block }) {
  switch (b.t) {
    case 'h1': return <p className="font-head text-[1.625rem] leading-tight font-bold tracking-tight text-navy">{b.text}</p>;
    case 'h2': return <p className="mt-6 font-head text-lg font-bold text-navy">{b.text}</p>;
    case 'small': return <p className="mt-1.5 text-xs text-quiet">{b.text}</p>;
    case 'quote': return <p className="mt-2 border-l-[3px] border-teal pl-3 text-sm font-medium text-navy [overflow-wrap:anywhere]">{b.text}</p>;
    case 'list': {
      const Tag = b.ordered ? 'ol' : 'ul';
      return <Tag className={`mt-2 space-y-1 pl-5 text-sm ${b.ordered ? 'list-decimal' : 'list-disc'} marker:text-teal`}>{b.items.map((x) => <li key={x}>{x}</li>)}</Tag>;
    }
    case 'pairs':
      return (
        <dl className="mt-2 text-sm">
          {b.rows.map(([k, v]) => (
            <div key={k} className="grid grid-cols-[minmax(0,0.42fr)_minmax(0,1fr)] gap-4 border-b border-line py-2">
              <dt className="font-semibold text-quiet">{k}</dt>
              <dd className="min-h-6 [overflow-wrap:anywhere]">{v}</dd>
            </div>
          ))}
        </dl>
      );
    case 'image': return <figure className="mt-5"><figcaption className="text-xs text-quiet">{b.caption}</figcaption><img src={b.url} alt="" className="mt-1.5 max-h-72 border border-line" /></figure>;
    case 'page': return <hr className="-mx-5 my-8 border-0 border-t border-dashed border-[#9aa6ab] sm:-mx-9" />;
    default: return <p className="mt-2 text-[1rem] whitespace-pre-line [overflow-wrap:anywhere]">{b.text}</p>;
  }
}

/** The document exactly as it will be saved. */
export function Paper({ blocks, lang, label }: { blocks: Block[]; lang: Lang; label: string }) {
  return (
    <div lang={lang} role="region" aria-label={label} tabIndex={0} data-testid="paper" className="max-h-[78vh] overflow-y-auto border border-[#c4cbc9] bg-white px-5 py-7 sm:px-9 sm:py-10">
      {blocks.map((b, i) => <Piece key={i} b={b} />)}
    </div>
  );
}

export function PaperActions({ blocks, footer, filename, copy = true, label }: { blocks: Block[]; footer: string; filename: string; copy?: boolean; label?: string }) {
  const { say } = useApp();
  const [state, setState] = useState<'idle' | 'busy' | 'ok' | 'fail'>('idle');
  const text = useMemo(() => plain(blocks), [blocks]);
  const [shareable] = useState(canShare);
  useEffect(() => setState((s) => (s === 'busy' ? s : 'idle')), [text]);
  const run = async (hand: (name: string, b: Blob) => Promise<boolean>) => {
    setState('busy');
    try {
      setState((await hand(filename, await toPdf(blocks, footer))) ? 'ok' : 'fail');
    } catch {
      setState('fail');
    }
  };
  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <button type="button" className="btn btn-main" disabled={state === 'busy'} onClick={() => run(save)}><Download size={18} aria-hidden="true" />{label ?? say(FILE.save)}</button>
        {shareable && <button type="button" className="btn btn-line" disabled={state === 'busy'} onClick={() => run(share)}><Share2 size={18} aria-hidden="true" />{say(FILE.share)}</button>}
        {copy && <CopyButton text={text} label={say(FILE.copy)} />}
      </div>
      <p role="status" className={`mt-3 text-sm ${state === 'fail' ? 'text-red-dark' : 'text-quiet'}`}>
        {state === 'busy' ? say(FILE.making) : state === 'ok' ? say(FILE.saved) : state === 'fail' ? say(FILE.failed) : say(FILE.where)}
      </p>
    </div>
  );
}
