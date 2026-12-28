import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { IconData, IconTrash } from '@/types';

/**
 * What changed since the server sent the page: true for a deleted icon, false for one put back.
 * Kept outside React, so going back to the page from an icon's own page still knows it.
 */
const moved = new Map<string, boolean>();
/** The same, but only what the server has confirmed: where an icon returns to when a request fails. */
const settled = new Map<string, boolean>();
/** Requests run one after another, so quick clicks reach the files in the order they were made. */
let queue: Promise<unknown> = Promise.resolve();

async function send(method: 'DELETE' | 'POST', url: string): Promise<void> {
  const token = document.cookie.split('; ').find((c) => c.startsWith('XSRF-TOKEN='))?.slice('XSRF-TOKEN='.length) ?? '';
  const res = await fetch(url, { method, headers: { Accept: 'application/json', 'X-XSRF-TOKEN': decodeURIComponent(token) } });
  if (res.ok) return;
  if (res.status === 419) throw new Error('The page is too old. Reload it and try again.');
  const body = (await res.json().catch(() => null)) as { message?: string } | null;
  throw new Error(body?.message || `The site answered with error ${res.status}.`);
}

/**
 * Deleting icons during local review. The grid changes at once; the files follow in the background,
 * and the icon comes back with a message if that fails.
 */
export function useTrash(trash: IconTrash | null | undefined, shipped: IconData[], drafts: IconData[]) {
  const [version, setVersion] = useState(0);
  const [problem, setProblem] = useState<string | null>(null);
  /** For screen readers: the last thing that happened. */
  const [said, setSaid] = useState('');
  /** Deleted on this page, the last one at the end, for Ctrl+Z or Cmd+Z. */
  const history = useRef<string[]>([]);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const move = useCallback((name: string, deleted: boolean) => {
    const set = (value: boolean | undefined) => {
      if (value === undefined) moved.delete(name);
      else moved.set(name, value);
      if (alive.current) setVersion((n) => n + 1);
    };
    set(deleted);
    history.current = history.current.filter((n) => n !== name);
    if (deleted) history.current.push(name);
    setProblem(null);
    setSaid(deleted ? `${name} deleted. Press again to undo.` : `${name} is back.`);
    queue = queue
      .then(() => (deleted ? send('DELETE', `/icons/${name}`) : send('POST', `/icons/${name}/restore`)))
      .then(() => settled.set(name, deleted))
      .catch((e: unknown) => {
        set(settled.get(name));
        history.current = history.current.filter((n) => n !== name);
        if (alive.current) setProblem(e instanceof TypeError ? `Could not reach the site, so ${name} did not change. Is it still running?` : (e as Error).message);
      });
  }, []);

  const locked = useMemo(() => new Set(trash?.locked), [trash]);
  const remove = useCallback(
    (name: string) => {
      if (locked.has(name)) setProblem(`The site itself uses “${name}”, so it can’t be deleted here.`);
      else move(name, true);
    },
    [locked, move],
  );
  const restore = useCallback((name: string) => move(name, false), [move]);
  const undo = useCallback(() => {
    const last = history.current.at(-1);
    if (last) move(last, false);
    return last !== undefined;
  }, [move]);

  const lists = useMemo(() => {
    const old = trash?.deleted ?? [];
    // Put back, or deleted again, after the page loaded: not in the server's lists yet.
    const back = old.filter((i) => moved.has(i.name));
    const allShipped = [...shipped, ...back.filter((i) => i.status === 'approved')];
    const allDrafts = [...drafts, ...back.filter((i) => i.status !== 'approved')];
    const now = [...shipped, ...drafts].filter((i) => moved.get(i.name) && !old.some((o) => o.name === i.name));
    return {
      shipped: allShipped,
      drafts: allDrafts,
      deleted: [...now, ...old.filter((i) => moved.get(i.name) !== false)],
      gone: new Set([...moved].filter(([, deleted]) => deleted).map(([name]) => name)),
    };
    // `version` counts the changes in `moved`.
  }, [trash, shipped, drafts, version]);

  return { ...lists, enabled: !!trash, locked, remove, restore, undo, problem, clearProblem: () => setProblem(null), said };
}
