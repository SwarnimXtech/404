import { useCallback, useEffect, useRef, useState } from 'react';
import { CHANGED, Trouble, type Client } from './client';
import type { HomeView } from './service';

export type Fault = Trouble['fault'];
export const faultOf = (e: unknown): Fault => (e instanceof Trouble ? e.fault : 'offline');

/** Asks again every few seconds while the page is in view and someone is signed in. */
export function usePoll<T>(ask: () => Promise<T>, everyMs: number, key: string): { data: T | null; fault: Fault | null; again: () => Promise<void> } {
  const [data, setData] = useState<T | null>(null);
  const [fault, setFault] = useState<Fault | null>(null);
  const run = useRef(ask);
  run.current = ask;
  const live = useRef(key);
  const out = useRef(false);
  // An answer that was asked for earlier never replaces a newer one, as after a change of portal.
  const asked = useRef(0);
  const shown = useRef(0);
  const again = useCallback(async () => {
    const mine = live.current;
    const turn = ++asked.current;
    const old = () => live.current !== mine || turn < shown.current;
    try {
      const next = await run.current();
      if (old()) return;
      shown.current = turn;
      setData((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
      out.current = false;
      setFault(null);
    } catch (e) {
      if (old()) return;
      shown.current = turn;
      out.current = faultOf(e) === 'auth';
      if (out.current) setData(null);
      setFault(faultOf(e));
    }
  }, []);
  useEffect(() => {
    live.current = key;
    setData(null);
    setFault(null);
    out.current = false;
    void again();
    const timer = setInterval(() => document.visibilityState === 'visible' && !out.current && void again(), everyMs);
    const now = () => !out.current && void again();
    addEventListener(CHANGED, now);
    return () => {
      removeEventListener(CHANGED, now);
      live.current = '';
      clearInterval(timer);
    };
  }, [key, everyMs, again]);
  return { data, fault, again };
}

export const useHome = (client: Client, everyMs: number, key: string) => usePoll(() => client.call<HomeView>('home'), everyMs, key);
