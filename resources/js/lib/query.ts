import { router } from '@inertiajs/react';
import { useEffect, useRef } from 'react';
import { STATES } from '@/types';
import type { HaruiconState } from '@haruicon/react';

/** The query string of the current page. */
export function currentQuery(pageUrl: string): URLSearchParams {
  const i = pageUrl.indexOf('?');
  return new URLSearchParams(i === -1 ? '' : pageUrl.slice(i + 1));
}

export function readState(q: URLSearchParams, fallback: HaruiconState = 'idle'): HaruiconState {
  const s = q.get('state');
  return (STATES as readonly string[]).includes(s ?? '') ? (s as HaruiconState) : fallback;
}

export function readNumber(q: URLSearchParams, key: string, fallback: number, min: number, max: number): number {
  const n = Number(q.get(key));
  return q.has(key) && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

export function readColor(q: URLSearchParams, key: string): string | null {
  const v = q.get(key);
  return v && /^[0-9a-f]{6}$/i.test(v) ? `#${v.toLowerCase()}` : null;
}

/** Build a query string, leaving out values that are empty or equal to their default. */
export function buildQuery(values: Record<string, string | number | null | undefined>, defaults: Record<string, string | number | null> = {}): string {
  const q = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value === null || value === undefined || value === '' || value === defaults[key]) continue;
    q.set(key, typeof value === 'string' ? value.replace(/^#/, '') : String(value));
  }
  const s = q.toString();
  return s ? `?${s}` : '';
}

/** Keep the address bar in step with the page's settings, without a server round trip. */
export function useSyncedUrl(path: string, query: string): void {
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = window.setTimeout(() => {
      router.replace({ url: `${path}${query}`, preserveState: true, preserveScroll: true });
    }, 250);
    return () => window.clearTimeout(t);
  }, [path, query]);
}
