import { Head, Link, usePage } from '@inertiajs/react';
import { Haruicon, defaultVariant, strokeFor, variants, type HaruiconState } from '@haruicon/react';
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import CopyButton from '@/components/CopyButton';
import IconGlyph from '@/components/IconGlyph';
import IconQuickView from '@/components/IconQuickView';
import IconTile from '@/components/IconTile';
import Layout from '@/components/Layout';
import StateSwitcher from '@/components/StateSwitcher';
import UseCommands from '@/components/UseCommands';
import { ACCENT, downloadText, svgFor } from '@/lib/icons';
import { buildQuery, currentQuery, readColor, readNumber, readState, useSyncedUrl } from '@/lib/query';
import { useTrash } from '@/lib/trash';
import { VARIANT_LABEL, VARIANT_NOTE, readVariant, useVariant } from '@/lib/variant';
import type { IconData, IconTrash } from '@/types';

interface Props {
  icons: IconData[];
  /** Icons waiting for review. Only sent on a developer's machine (APP_ENV=local). */
  drafts?: IconData[] | null;
  /** Turns on the delete buttons. Only sent on the developer's own machine. */
  trash?: IconTrash | null;
}

const NONE: IconData[] = [];

type Review = 'approved' | 'all' | 'drafts' | 'deleted';
const REVIEWS: { value: Review; label: string }[] = [
  { value: 'approved', label: 'Shipped' },
  { value: 'all', label: 'All' },
  { value: 'drafts', label: 'Drafts' },
  { value: 'deleted', label: 'Deleted' },
];

const SIZE = 32;
const SIZES = [24, 32, 40, 48];
const SIDEBAR_KEY = 'haruicon.sidebar';

/** Whether the screen is wide enough for the sidebar. */
function useWide(): boolean {
  const query = '(min-width: 1024px)';
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setWide(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return wide;
}

function matches(icon: IconData, search: string): boolean {
  return (
    search === '' ||
    icon.name.includes(search) ||
    icon.group.toLowerCase().includes(search) ||
    icon.hint.toLowerCase().includes(search) ||
    icon.gesture.includes(search)
  );
}

/** A label beside a rail button, shown on hover and keyboard focus. */
function Tip({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute top-1/2 left-full z-40 ml-3 -translate-x-1 -translate-y-1/2 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs leading-none font-medium whitespace-nowrap text-zinc-100 opacity-0 shadow-lg shadow-zinc-950/20 transition duration-150 group-hover/tip:translate-x-0 group-hover/tip:opacity-100 group-focus-visible/tip:translate-x-0 group-focus-visible/tip:opacity-100 dark:border-zinc-700 dark:bg-zinc-800"
    >
      {/* A small pointer toward the button. */}
      <span className="absolute top-1/2 -left-[5px] size-2 -translate-y-1/2 rotate-45 border-b border-l border-zinc-800 bg-zinc-900 dark:border-zinc-700 dark:bg-zinc-800" />
      {children}
    </span>
  );
}

/** Quiet selected state for side panels: a raised surface, not a solid pill. */
const PRESSED =
  'aria-pressed:bg-white aria-pressed:font-medium aria-pressed:text-zinc-900 aria-pressed:shadow-sm aria-pressed:ring-1 aria-pressed:ring-zinc-200 dark:aria-pressed:bg-white/[0.07] dark:aria-pressed:text-white dark:aria-pressed:shadow-none dark:aria-pressed:ring-white/10';

/** One row of a sidebar list: a pressed-state button with an optional count. */
function ListButton({ pressed, onClick, children, count, disabled }: { pressed: boolean; onClick: () => void; children: ReactNode; count?: number; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={`relative flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-left text-sm text-zinc-600 transition-colors hover:bg-zinc-200/50 hover:text-zinc-900 disabled:opacity-40 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-zinc-100 ${PRESSED}`}
    >
      {/* The picked row gets a small accent mark, like the logo's dot. */}
      {pressed ? <span className="absolute top-1/2 left-1 h-3.5 w-[3px] -translate-y-1/2 rounded-full bg-accent" aria-hidden /> : null}
      {children}
      {count !== undefined ? <span className="ml-auto text-xs text-zinc-400 tabular-nums dark:text-zinc-500">{count}</span> : null}
    </button>
  );
}

/** A sidebar section whose heading folds it; folded, the heading shows the current value. */
function Section({ id, title, summary, changed, open, onToggle, children }: { id: string; title: string; summary?: string; changed?: boolean; open: boolean; onToggle: () => void; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-2">
      <h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-body`}
          onClick={onToggle}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase hover:text-zinc-900 dark:text-zinc-500 dark:hover:text-zinc-200"
        >
          {title}
          {changed ? <span className="size-1.5 rounded-full bg-accent" aria-label="changed" /> : null}
          <span className="ml-auto flex min-w-0 items-center gap-1.5">
            {!open && summary ? <span className="truncate text-xs font-normal tracking-normal normal-case text-zinc-400 dark:text-zinc-500">{summary}</span> : null}
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={`shrink-0 transition-transform ${open ? '' : '-rotate-90'}`}>
              <path d="M6 9l6 6l6-6" />
            </svg>
          </span>
        </button>
      </h2>
      {open ? (
        <div id={`${id}-body`} className="mt-1">
          {children}
        </div>
      ) : null}
    </section>
  );
}

const SECTIONS_KEY = 'haruicon.sections';

/** Which sidebar sections are folded, remembered between visits. */
function useFolded() {
  const [folded, setFolded] = useState<string[]>(() => {
    try {
      const v = JSON.parse(window.localStorage.getItem(SECTIONS_KEY) ?? '[]');
      return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });
  function save(next: string[]) {
    setFolded(next);
    try {
      window.localStorage.setItem(SECTIONS_KEY, JSON.stringify(next));
    } catch {
      // Not remembered, still applied.
    }
  }
  const isOpen = (id: string) => !folded.includes(id);
  const toggle = (id: string) => save(isOpen(id) ? [...folded, id] : folded.filter((x) => x !== id));
  const open = (id: string) => {
    if (!isOpen(id)) save(folded.filter((x) => x !== id));
  };
  return { isOpen, toggle, open };
}

/** A small reset arrow, drawn inline so it works whatever icons are approved. */
function ResetGlyph() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v4h4" />
    </svg>
  );
}

export default function IconsIndex({ icons: sentShipped, drafts: sentDrafts, trash }: Props) {
  const initial = currentQuery(usePage().url);
  const bin = useTrash(trash, sentShipped, sentDrafts ?? NONE);
  const { shipped, deleted, gone, undo } = bin;
  const drafts = sentDrafts ? bin.drafts : null;
  // Local review: drafts can be shown next to, or instead of, the shipped icons.
  const [review, setReview] = useState<Review>(() => {
    const r = initial.get('review');
    return (drafts && (r === 'all' || r === 'drafts')) || (trash && r === 'deleted') ? r : 'approved';
  });
  // Icons deleted on this visit keep their place in the grid, as an undo button; they are not counted.
  const icons = useMemo(
    () => (review === 'deleted' ? deleted : !drafts || review === 'approved' ? shipped : review === 'drafts' ? drafts : [...shipped, ...drafts]),
    [shipped, drafts, deleted, review],
  );
  const isGone = useCallback((name: string) => review === 'deleted' || gone.has(name), [review, gone]);
  const left = (list: IconData[]) => list.reduce((n, i) => (gone.has(i.name) ? n : n + 1), 0);
  const reviewCount: Record<Review, number> = {
    approved: left(shipped),
    all: left(shipped) + left(drafts ?? NONE),
    drafts: left(drafts ?? NONE),
    deleted: deleted.length,
  };
  const groups = useMemo(() => Array.from(new Set(icons.map((i) => i.group))), [icons]);

  const [query, setQuery] = useState(initial.get('q') ?? '');
  const [group, setGroup] = useState<string | null>(() => {
    const g = initial.get('group');
    return g && groups.includes(g) ? g : null;
  });
  const [state, setState] = useState<HaruiconState>(readState(initial));
  const [replay, setReplay] = useState(0);
  const [size, setSize] = useState(readNumber(initial, 'size', SIZE, 16, 64));
  const [initialVariant] = useState(() => readVariant(initial));
  // The stroke is a try-out: it is not kept in the URL, so a refresh starts again from the style's default.
  const [stroke, setStroke] = useState(() => strokeFor(initialVariant));
  const [variant, setVariant] = useVariant(initialVariant, stroke, setStroke);
  const defaultStroke = strokeFor(variant);
  const [accent, setAccent] = useState<string>(readColor(initial, 'accent') ?? ACCENT);
  const [selected, setSelected] = useState<string | null>(() => {
    const n = initial.get('icon');
    return n && icons.some((i) => i.name === n) ? n : null;
  });
  // The full panel (states and code) opens only when asked for.
  const [details, setDetails] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const wide = useWide();
  // The desktop sidebar folds into a narrow rail; the choice is remembered between visits.
  const [sideOpen, setSideOpenState] = useState(() => {
    try {
      return window.localStorage.getItem(SIDEBAR_KEY) !== 'closed';
    } catch {
      return true;
    }
  });
  function setSideOpen(open: boolean) {
    setSideOpenState(open);
    try {
      window.localStorage.setItem(SIDEBAR_KEY, open ? 'open' : 'closed');
    } catch {
      // Not remembered, still applied.
    }
  }
  /** Open the sidebar at one of its sections. */
  function openAt(id: string) {
    setSideOpen(true);
    folds.open(id);
    window.requestAnimationFrame(() => {
      const el = document.getElementById(id);
      // Scroll the sidebar only, not the page.
      if (el && sideRef.current) sideRef.current.scrollTop = el.offsetTop - sideRef.current.offsetTop - 4;
      el?.querySelector<HTMLElement>('button, input')?.focus({ preventScroll: true });
    });
  }
  const searchRef = useRef<HTMLInputElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const sideRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const folds = useFolded();

  // Move focus into a drawer when it opens, so keyboard users land in it.
  useEffect(() => {
    if (details) drawerRef.current?.focus();
  }, [details]);
  useEffect(() => {
    if (menuOpen) menuRef.current?.focus();
  }, [menuOpen]);

  const search = useDeferredValue(query.trim().toLowerCase());
  const found = useMemo(() => icons.filter((i) => matches(i, search)), [icons, search]);
  const shown = useMemo(() => found.filter((i) => group === null || i.group === group), [found, group]);
  const counts = useMemo(() => {
    const c = new Map<string, number>();
    for (const i of found) if (review === 'deleted' || !gone.has(i.name)) c.set(i.group, (c.get(i.group) ?? 0) + 1);
    return c;
  }, [found, gone, review]);
  const total = Array.from(counts.values()).reduce((a, b) => a + b, 0);
  const shownCount = group === null ? total : (counts.get(group) ?? 0);
  const current = selected && !isGone(selected) ? (icons.find((i) => i.name === selected) ?? null) : null;

  const look = buildQuery({ style: variant, accent }, { style: defaultVariant, accent: ACCENT });
  useSyncedUrl(
    '/icons',
    buildQuery(
      { q: query.trim(), group, style: variant, state, size, accent, icon: selected, review },
      { state: 'idle', style: defaultVariant, size: SIZE, accent: ACCENT, review: 'approved' },
    ),
  );


  // "/" jumps to the search box. Ctrl+Z or Cmd+Z brings the last deleted icon back. Escape closes the menu, then the full panel, then the picked icon.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const typing = (e.target as HTMLElement | null)?.closest('input, textarea, select');
      if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key.toLowerCase() === 'z' && (e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && !typing) {
        if (undo()) e.preventDefault();
      } else if (e.key === 'Escape' && !typing) {
        if (menuOpen) setMenuOpen(false);
        else if (details) setDetails(false);
        else if (selected) setSelected(null);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen, details, selected, undo]);

  const pick = useCallback((name: string) => {
    setSelected((was) => (was === name ? null : name));
    setDetails(false);
  }, []);

  function pickState(next: HaruiconState) {
    setState(next);
    setReplay((n) => n + 1);
  }

  // What differs from a fresh visit, for the Reset button and the rail's dots.
  const styleChanged = variant !== defaultVariant;
  const adjustChanged = stroke !== defaultStroke || accent.toLowerCase() !== ACCENT;
  const anyChanged = styleChanged || group !== null || state !== 'idle' || adjustChanged;

  function resetAll() {
    setVariant(defaultVariant);
    setStroke(strokeFor(defaultVariant));
    setAccent(ACCENT);
    setGroup(null);
    pickState('idle');
  }

  function clearFilters() {
    setQuery('');
    setGroup(null);
  }

  const filters = (
    <div className="space-y-3">
      {drafts ? (
        <Section id="side-review" title="Review" summary={REVIEWS.find((r) => r.value === review)?.label} changed={review !== 'approved'} open={folds.isOpen('side-review')} onToggle={() => folds.toggle('side-review')}>
          <div role="group" aria-label="Which icons" className="grid grid-cols-2 gap-1 px-3">
            {REVIEWS.filter((r) => r.value !== 'deleted' || bin.enabled).map((r) => (
              <button
                key={r.value}
                type="button"
                aria-pressed={review === r.value}
                onClick={() => {
                  setReview(r.value);
                  setGroup(null);
                }}
                className={`rounded-md px-2 py-1 text-xs whitespace-nowrap text-zinc-600 ring-1 ring-zinc-200 hover:text-zinc-900 dark:text-zinc-400 dark:ring-zinc-800 dark:hover:text-zinc-100 ${PRESSED}`}
              >
                {r.label}
                <span className="ml-1 text-zinc-400 tabular-nums dark:text-zinc-500">{reviewCount[r.value]}</span>
              </button>
            ))}
          </div>
          <p className="mt-2 px-3 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">Only on your machine. Ship a draft with the artwork script&rsquo;s <code className="font-mono text-[11px]">--set</code> command (README, step 5).</p>
          {bin.enabled ? (
            <p className="mt-2 px-3 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              The x on an icon deletes it. Click its empty place, or press Ctrl+Z or Cmd+Z, to bring it back.
              {deleted.length ? (
                <>
                  {' '}
                  When you are done, run <code className="font-mono text-[11px]">npm run icons:build</code> before you commit.
                </>
              ) : null}
            </p>
          ) : null}
          <Link href="/contest" className="link mt-2 block px-3 text-xs">
            AI icon contest
          </Link>
        </Section>
      ) : null}

      <Section id="side-style" title="Style" summary={VARIANT_LABEL[variant]} changed={styleChanged} open={folds.isOpen('side-style')} onToggle={() => folds.toggle('side-style')}>
        <div role="group" aria-label="Style" className="grid grid-cols-3 gap-1">
          {variants.map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={variant === v}
              onClick={() => setVariant(v)}
              title={VARIANT_NOTE[v]}
              className={`haru-group relative flex flex-col items-center gap-1 rounded-lg px-1 pt-2.5 pb-1.5 text-[11px] text-zinc-600 transition-colors hover:bg-zinc-200/50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-zinc-100 ${PRESSED}`}
            >
              {variant === v ? <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-accent" aria-hidden /> : null}
              <Haruicon name="heart" size={20} variant={v} trigger="group" accent={accent} />
              {VARIANT_LABEL[v]}
            </button>
          ))}
        </div>
        <p className="mt-2 px-3 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">{VARIANT_NOTE[variant]}</p>
      </Section>

      <Section id="side-category" title="Category" summary={group ?? 'All icons'} changed={group !== null} open={folds.isOpen('side-category')} onToggle={() => folds.toggle('side-category')}>
        <div role="group" aria-label="Category" className="space-y-px">
          <ListButton pressed={group === null} onClick={() => setGroup(null)} count={total}>
            All icons
          </ListButton>
          {groups.map((g) => (
            <ListButton key={g} pressed={group === g} onClick={() => setGroup(group === g ? null : g)} count={counts.get(g) ?? 0} disabled={!counts.get(g)}>
              {g}
            </ListButton>
          ))}
        </div>
      </Section>

      <Section id="side-state" title="State" summary={state[0].toUpperCase() + state.slice(1)} changed={state !== 'idle'} open={folds.isOpen('side-state')} onToggle={() => folds.toggle('side-state')}>
        <StateSwitcher value={state} onChange={pickState} label="State for all icons" tone="soft" className="px-3" />
      </Section>

      <Section id="side-adjust" title="Adjust" summary={`${stroke} · ${accent.toUpperCase()}`} changed={adjustChanged} open={folds.isOpen('side-adjust')} onToggle={() => folds.toggle('side-adjust')}>
        <div className="space-y-3 px-3">
          <div>
            <label htmlFor="icon-stroke" className="mb-1 flex justify-between text-xs text-zinc-600 dark:text-zinc-400">
              Stroke
              <span className="tabular-nums">
                {stroke}
                {stroke === defaultStroke ? <span className="text-zinc-400 dark:text-zinc-500"> default</span> : null}
              </span>
            </label>
            <input id="icon-stroke" type="range" min={1} max={2.5} step={0.25} value={stroke} onChange={(e) => setStroke(Number(e.target.value))} className="h-5 w-full accent-[var(--color-accent)]" />
          </div>
          <div className="flex items-center justify-between">
            <label htmlFor="icon-accent" className="text-xs text-zinc-600 dark:text-zinc-400">
              Accent
            </label>
            <span className="flex items-center gap-2">
              <span className="font-mono text-xs text-zinc-500 uppercase dark:text-zinc-400">{accent}</span>
              <input
                id="icon-accent"
                type="color"
                value={accent}
                onChange={(e) => setAccent(e.target.value)}
                className="h-7 w-9 cursor-pointer rounded-md border border-zinc-300 bg-transparent p-0.5 dark:border-zinc-700"
              />
            </span>
          </div>
        </div>
      </Section>
    </div>
  );

  const resetButton = anyChanged ? (
    <button
      type="button"
      onClick={resetAll}
      className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-zinc-500 hover:bg-zinc-200/50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-zinc-100"
      title="Back to Dot style, all icons, idle, default stroke and accent"
    >
      <ResetGlyph />
      Reset
    </button>
  ) : null;

  const tile = Math.max(wide ? 76 : 64, size + 36);
  const columns = { gridTemplateColumns: `repeat(auto-fill, minmax(${tile}px, 1fr))` } as CSSProperties;
  const file = current ? (variant === defaultVariant ? current.name : `${current.name}-${variant}`) : '';
  const svg = current ? svgFor(current, { variant, accent, strokeWidth: stroke }) : '';

  return (
    <Layout full>
      <Head title="Icons" />

      <div className="h-full w-full lg:flex">
        {wide ? (
          <aside
            aria-label="Filters"
            className={`relative z-30 flex h-full shrink-0 flex-col bg-zinc-50 transition-[width] duration-200 dark:bg-zinc-900/40 ${sideOpen ? 'w-64' : 'w-14'}`}
          >
            {/* The header stays put while the sections scroll. */}
            <div className={`flex h-14 shrink-0 items-center ${sideOpen ? 'gap-1 pr-2 pl-5' : 'justify-center'}`}>
              {sideOpen ? <span className="mr-auto text-sm font-semibold">Browse</span> : null}
              {sideOpen ? resetButton : null}
              <button
                type="button"
                className="group/tip relative rounded-lg p-2 text-zinc-500 hover:bg-zinc-200/60 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-zinc-100"
                aria-expanded={sideOpen}
                aria-controls="side-panel"
                aria-label={sideOpen ? 'Close sidebar' : 'Open sidebar'}
                title={sideOpen ? 'Close sidebar' : undefined}
                onClick={() => setSideOpen(!sideOpen)}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <rect x="3" y="4" width="18" height="16" rx="3" />
                  <path d="M9.5 4v16" />
                  {sideOpen ? <path d="M15.5 10l-2 2l2 2" /> : <path d="M13.5 10l2 2l-2 2" />}
                </svg>
                {sideOpen ? null : <Tip>Open sidebar</Tip>}
              </button>
            </div>
            {sideOpen ? (
              <div ref={sideRef} id="side-panel" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-6">
                {filters}
              </div>
            ) : (
              <nav id="side-panel" aria-label="Sidebar sections" className="flex flex-col items-center gap-1">
                <span className="mb-1 h-px w-6 bg-zinc-200 dark:bg-zinc-800" aria-hidden />
                {[
                  { id: 'side-style', label: `Style: ${VARIANT_LABEL[variant]}`, changed: styleChanged, icon: <Haruicon name="heart" size={18} variant={variant} accent={accent} trigger="group" /> },
                  { id: 'side-category', label: `Category: ${group ?? 'All icons'}`, changed: group !== null, icon: <Haruicon name="folder" size={18} variant="outline" trigger="group" /> },
                  { id: 'side-state', label: `State: ${state[0].toUpperCase()}${state.slice(1)}`, changed: state !== 'idle', icon: <Haruicon name="refresh" size={18} variant="outline" trigger="group" /> },
                  { id: 'side-adjust', label: adjustChanged ? `Adjust: stroke ${stroke}, accent ${accent.toUpperCase()}` : 'Adjust stroke and accent', changed: adjustChanged, icon: <Haruicon name="settings" size={18} variant="outline" trigger="group" /> },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openAt(item.id)}
                    aria-label={item.label}
                    className="haru-group group/tip relative grid size-10 place-items-center rounded-lg text-zinc-600 hover:bg-zinc-200/60 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-zinc-100"
                  >
                    {item.icon}
                    {/* A dot marks a section that differs from the default. */}
                    {item.changed ? <span className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-accent ring-2 ring-zinc-50 dark:ring-zinc-950" aria-hidden /> : null}
                    <Tip>{item.label}</Tip>
                  </button>
                ))}
                {anyChanged ? (
                  <>
                    <span className="my-1 h-px w-6 bg-zinc-200 dark:bg-zinc-800" aria-hidden />
                    <button
                      type="button"
                      onClick={resetAll}
                      aria-label="Reset filters"
                      className="group/tip relative grid size-10 place-items-center rounded-lg text-zinc-500 hover:bg-zinc-200/60 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/5 dark:hover:text-zinc-100"
                    >
                      <ResetGlyph />
                      <Tip>Reset filters</Tip>
                    </button>
                  </>
                ) : null}
              </nav>
            )}
          </aside>
        ) : null}

        <div className="relative h-full min-w-0 flex-1">
        <div className={`h-full overflow-y-auto overscroll-contain px-5 sm:px-6 ${current && !details ? 'pb-72 sm:pb-48' : 'pb-10'}`}>
          <div className="sticky top-0 z-20 -mx-5 flex items-center gap-2 bg-white/95 px-5 py-3 backdrop-blur sm:-mx-6 sm:px-6 dark:bg-zinc-950/95">
            {!wide ? (
              <button type="button" className="btn-secondary haru-group relative shrink-0 px-3" aria-expanded={menuOpen} aria-controls="filters-menu" onClick={() => setMenuOpen(true)}>
                <Haruicon name="menu" size={16} variant="outline" trigger="group" />
                <span className="sr-only">Style and category</span>
                {anyChanged ? <span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-accent" aria-hidden /> : null}
              </button>
            ) : null}
            <div className="relative flex-1">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-zinc-400">
                <Haruicon name="search" size={16} variant="outline" trigger="none" />
              </span>
              <label htmlFor="icon-search" className="sr-only">
                Search icons
              </label>
              <input
                ref={searchRef}
                id="icon-search"
                type="search"
                className="field h-10 pr-10 pl-9"
                placeholder={`Search ${reviewCount[review]} icons`}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoComplete="off"
              />
              <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded border border-zinc-300 px-1.5 text-[11px] text-zinc-400 sm:block dark:border-zinc-700">
                /
              </kbd>
            </div>
            <div role="group" aria-label="Icon size" className="hidden shrink-0 gap-0.5 rounded-lg bg-zinc-100 p-0.5 sm:flex dark:bg-zinc-900">
              {SIZES.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={size === s}
                  onClick={() => setSize(s)}
                  className={`rounded-md px-2.5 py-1 text-xs text-zinc-600 tabular-nums hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 ${PRESSED}`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <p className="mt-1 mb-3 text-sm text-zinc-500 dark:text-zinc-400" aria-live="polite">
            <span className="font-medium text-zinc-900 dark:text-zinc-100">{group ?? 'All icons'}</span> &middot; {shownCount}
            {shownCount === 1 ? ' icon' : ' icons'} in {VARIANT_LABEL[variant]}
            {state !== 'idle' ? <span className="capitalize"> &middot; {state}</span> : null}
          </p>

          {bin.enabled ? (
            <p className="sr-only" role="status">
              {bin.said}
            </p>
          ) : null}

          {review === 'deleted' && deleted.length === 0 ? (
            <p className="py-16 text-center text-zinc-500 dark:text-zinc-400">No deleted icons.</p>
          ) : shown.length === 0 ? (
            <div className="py-16 text-center text-zinc-500 dark:text-zinc-400">
              <p>No icons match &ldquo;{query}&rdquo;{group ? ` in ${group}` : ''}.</p>
              <button type="button" className="mt-3 link" onClick={clearFilters}>
                Clear search
              </button>
            </div>
          ) : (
            <ul className="grid gap-2" style={columns}>
              {shown.map((icon) => (
                <IconTile
                  key={icon.name}
                  icon={icon}
                  picked={selected === icon.name}
                  onPick={pick}
                  state={state}
                  replay={replay}
                  size={size}
                  stroke={stroke}
                  variant={variant}
                  accent={accent}
                  showDraft={review === 'all' && !!icon.status && icon.status !== 'approved'}
                  gone={isGone(icon.name)}
                  locked={bin.locked.has(icon.name)}
                  onDelete={bin.enabled ? bin.remove : undefined}
                  onRestore={bin.restore}
                />
              ))}
            </ul>
          )}
        </div>

        {/* A delete or undo that did not work, over the grid so it is seen wherever the page is scrolled. */}
        {bin.problem ? (
          <div role="alert" className="card absolute top-16 left-1/2 z-30 flex w-max max-w-[90%] -translate-x-1/2 items-center gap-3 py-2 pr-2 pl-4 text-sm shadow-[0_12px_40px_rgba(0,0,0,0.16)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.5)]">
            {bin.problem}
            <button type="button" onClick={bin.clearProblem} className="rounded-lg px-2 py-1 text-xs text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100">
              OK
            </button>
          </div>
        ) : null}

        {/* The picked icon: a bar across the bottom of the grid with the quick actions. It sizes to the
            grid's width (not the window's), so it lines up with the tiles beside a sidebar or rail. */}
        {current && !details ? (
          <div className="@container absolute inset-x-3 bottom-3 z-30 sm:inset-x-6 sm:bottom-5">
            <div
              role="region"
              aria-label={`${current.name} actions`}
              className="card relative mx-auto flex max-w-6xl flex-col gap-3 p-3 shadow-[0_12px_40px_rgba(0,0,0,0.16)] @3xl:flex-row @3xl:items-center @3xl:gap-4 @3xl:p-3.5 dark:shadow-[0_12px_40px_rgba(0,0,0,0.5)]"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3 pr-9 @3xl:pr-0">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-zinc-50 dark:bg-zinc-800/60">
                  <IconGlyph icon={current} size={28} strokeWidth={stroke} variant={variant} accent={accent} trigger="hover" state={state} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-sm font-semibold">{current.name}</p>
                  <div className="mt-1.5">
                    <UseCommands name={current.name} />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2 @3xl:flex @3xl:shrink-0">
                <CopyButton text={svg} label="Copy SVG" className="btn-secondary justify-center px-3 text-xs whitespace-nowrap" />
                <button type="button" className="btn-secondary haru-group justify-center px-3 text-xs whitespace-nowrap" onClick={() => downloadText(`${file}.svg`, svg)}>
                  <Haruicon name="download" size={16} variant="outline" trigger="group" />
                  Download
                </button>
                <button type="button" className="btn-primary justify-center px-4 text-xs" onClick={() => setDetails(true)}>
                  More
                </button>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="haru-group absolute top-3 right-3 rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 @3xl:static @3xl:shrink-0 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                aria-label="Close"
                title="Close (Esc)"
              >
                <Haruicon name="close" size={18} variant="outline" trigger="group" />
              </button>
            </div>
          </div>
        ) : null}
        </div>
      </div>

      {/* The full panel, on request: a drawer on the right, or a sheet from the bottom on phones. */}
      {current && details ? (
        <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-labelledby="quick-title">
          <button type="button" className="absolute inset-0 bg-zinc-950/30" aria-label="Close" tabIndex={-1} onClick={() => setDetails(false)} />
          <div ref={drawerRef} tabIndex={-1} className="absolute inset-x-0 bottom-0 max-h-[85vh] outline-none overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:inset-y-0 sm:right-0 sm:left-auto sm:max-h-none sm:w-[400px] sm:rounded-none sm:rounded-l-2xl dark:bg-zinc-900">
            <IconQuickView
              key={`${current.name}-${state}`}
              icon={current}
              variant={variant}
              accent={accent}
              strokeWidth={stroke}
              state={state}
              detailHref={current.status && current.status !== 'approved' ? undefined : `/icons/${current.name}${look}`}
              onClose={() => setDetails(false)}
            />
          </div>
        </div>
      ) : null}

      {/* Phones: the sidebar opens from a menu button. */}
      {!wide && menuOpen ? (
        <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label="Style and category">
          <button type="button" className="absolute inset-0 bg-zinc-950/30" aria-label="Close" tabIndex={-1} onClick={() => setMenuOpen(false)} />
          <div ref={menuRef} tabIndex={-1} id="filters-menu" className="outline-none absolute inset-y-0 left-0 w-[min(300px,85vw)] overflow-y-auto bg-white p-4 shadow-2xl dark:bg-zinc-900">
            <div className="mb-4 flex items-center gap-1 px-2.5">
              <span className="mr-auto font-semibold">Browse</span>
              {resetButton}
              <button type="button" className="haru-group rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Close" onClick={() => setMenuOpen(false)}>
                <Haruicon name="close" size={18} variant="outline" trigger="group" />
              </button>
            </div>
            <div className="mb-6 px-2.5">
              <h2 className="mb-1.5 text-[11px] font-semibold tracking-wider text-zinc-500 uppercase">Size</h2>
              <div role="group" aria-label="Icon size" className="flex gap-1">
                {SIZES.map((s) => (
                  <button key={s} type="button" className={`rounded-md px-2.5 py-1 text-xs tabular-nums text-zinc-600 ring-1 ring-zinc-200 dark:text-zinc-400 dark:ring-zinc-800 ${PRESSED}`} aria-pressed={size === s} onClick={() => setSize(s)}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
            {filters}
          </div>
        </div>
      ) : null}
    </Layout>
  );
}
