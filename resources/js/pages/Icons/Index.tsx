import { Head, usePage } from '@inertiajs/react';
import { Haruicon, defaultVariant, strokeFor, variants, type HaruiconState } from '@haruicon/react';
import { useDeferredValue, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import CopyButton from '@/components/CopyButton';
import IconGlyph from '@/components/IconGlyph';
import IconQuickView from '@/components/IconQuickView';
import Layout from '@/components/Layout';
import StateSwitcher from '@/components/StateSwitcher';
import { ACCENT, componentName, downloadText, svgFor } from '@/lib/icons';
import { buildQuery, currentQuery, readColor, readNumber, readState, useSyncedUrl } from '@/lib/query';
import { VARIANT_LABEL, VARIANT_NOTE, readVariant, useVariant } from '@/lib/variant';
import type { IconData } from '@/types';

interface Props {
  icons: IconData[];
}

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

/** One row of a sidebar list: a pressed-state button with an optional icon and count. */
function ListButton({ pressed, onClick, children, count, disabled }: { pressed: boolean; onClick: () => void; children: ReactNode; count?: number; disabled?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className="haru-group flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-sm text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-40 aria-pressed:bg-zinc-900 aria-pressed:text-white dark:text-zinc-300 dark:hover:bg-zinc-800 dark:aria-pressed:bg-zinc-100 dark:aria-pressed:text-zinc-900"
    >
      {children}
      {count !== undefined ? <span className="ml-auto text-xs tabular-nums opacity-60">{count}</span> : null}
    </button>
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

function SideHeading({ children }: { children: ReactNode }) {
  return <h2 className="mb-1.5 px-2.5 text-xs font-semibold tracking-wide text-zinc-500 uppercase dark:text-zinc-400">{children}</h2>;
}

export default function IconsIndex({ icons }: Props) {
  const initial = currentQuery(usePage().url);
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
    window.requestAnimationFrame(() => {
      const el = document.getElementById(id);
      // Scroll the sidebar only, not the page.
      if (el && sideRef.current) sideRef.current.scrollTop = el.offsetTop - 56;
      el?.querySelector<HTMLElement>('button, input')?.focus({ preventScroll: true });
    });
  }
  const searchRef = useRef<HTMLInputElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const sideRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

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
    for (const i of found) c.set(i.group, (c.get(i.group) ?? 0) + 1);
    return c;
  }, [found]);
  const current = selected ? (icons.find((i) => i.name === selected) ?? null) : null;

  const look = buildQuery({ style: variant, accent }, { style: defaultVariant, accent: ACCENT });
  useSyncedUrl(
    '/icons',
    buildQuery(
      { q: query.trim(), group, style: variant, state, size, accent, icon: selected },
      { state: 'idle', style: defaultVariant, size: SIZE, accent: ACCENT },
    ),
  );

  const customised = stroke !== defaultStroke || accent.toLowerCase() !== ACCENT || state !== 'idle';

  // "/" jumps to the search box. Escape closes the menu, then the full panel, then the picked icon.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const typing = (e.target as HTMLElement | null)?.closest('input, textarea, select');
      if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === 'Escape' && !typing) {
        if (menuOpen) setMenuOpen(false);
        else if (details) setDetails(false);
        else if (selected) setSelected(null);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen, details, selected]);

  function pick(name: string) {
    if (selected === name) {
      setSelected(null);
      setDetails(false);
    } else {
      setSelected(name);
    }
  }

  function pickState(next: HaruiconState) {
    setState(next);
    setReplay((n) => n + 1);
  }

  function resetLook() {
    setStroke(defaultStroke);
    setAccent(ACCENT);
    pickState('idle');
  }

  function clearFilters() {
    setQuery('');
    setGroup(null);
  }

  const filters = (
    <div className="space-y-6">
      <section id="side-style" className="scroll-mt-16">
        <SideHeading>Style</SideHeading>
        <div role="group" aria-label="Style" className="space-y-0.5">
          {variants.map((v) => (
            <ListButton key={v} pressed={variant === v} onClick={() => setVariant(v)}>
              <Haruicon name="heart" size={18} variant={v} trigger="group" accent={accent} />
              {VARIANT_LABEL[v]}
            </ListButton>
          ))}
        </div>
        <p className="mt-2 px-2.5 text-xs text-zinc-500 dark:text-zinc-400">{VARIANT_NOTE[variant]}</p>
      </section>

      <section id="side-category" className="scroll-mt-16">
        <SideHeading>Category</SideHeading>
        <div role="group" aria-label="Category" className="space-y-0.5">
          <ListButton pressed={group === null} onClick={() => setGroup(null)} count={found.length}>
            All icons
          </ListButton>
          {groups.map((g) => (
            <ListButton key={g} pressed={group === g} onClick={() => setGroup(group === g ? null : g)} count={counts.get(g) ?? 0} disabled={!counts.get(g)}>
              {g}
            </ListButton>
          ))}
        </div>
      </section>

      <section id="side-state" className="scroll-mt-16">
        <SideHeading>State</SideHeading>
        <StateSwitcher value={state} onChange={pickState} label="State for all icons" className="px-2.5" />
      </section>

      <section id="side-adjust" className="scroll-mt-16 space-y-3 px-2.5">
        <SideHeading>
          <span className="-ml-2.5">Adjust</span>
        </SideHeading>
        <div>
          <label htmlFor="icon-stroke" className="mb-1 flex justify-between text-xs text-zinc-600 dark:text-zinc-400">
            Stroke <span className="tabular-nums">{stroke}</span>
          </label>
          <input id="icon-stroke" type="range" min={1} max={2.5} step={0.25} value={stroke} onChange={(e) => setStroke(Number(e.target.value))} className="h-6 w-full accent-[var(--color-accent)]" />
        </div>
        <div className="flex items-center justify-between">
          <label htmlFor="icon-accent" className="text-xs text-zinc-600 dark:text-zinc-400">
            Accent
          </label>
          <input
            id="icon-accent"
            type="color"
            value={accent}
            onChange={(e) => setAccent(e.target.value)}
            className="h-8 w-12 cursor-pointer rounded-lg border border-zinc-300 bg-transparent p-1 dark:border-zinc-700"
          />
        </div>
        {customised ? (
          <button type="button" className="link text-sm" onClick={resetLook}>
            Reset
          </button>
        ) : null}
      </section>
    </div>
  );

  const tile = Math.max(wide ? 76 : 64, size + 36);
  const columns = { gridTemplateColumns: `repeat(auto-fill, minmax(${tile}px, 1fr))` } as CSSProperties;
  const file = current ? (variant === defaultVariant ? current.name : `${current.name}-${variant}`) : '';
  const svg = current ? svgFor(current, { variant, accent, strokeWidth: stroke }) : '';
  const importLine = current ? `import { ${componentName(current.name)} } from '@haruicon/react';` : '';

  return (
    <Layout full>
      <Head title="Icons" />

      <div className="h-full w-full lg:flex">
        {wide ? (
          <aside
            ref={sideRef}
            aria-label="Filters"
            className={`relative z-30 h-full shrink-0 border-r border-zinc-200 dark:border-zinc-800 ${sideOpen ? 'w-64 overflow-y-auto overscroll-contain' : 'w-14'}`}
          >
            <div className={`sticky top-0 z-10 flex bg-white py-3 dark:bg-zinc-950 ${sideOpen ? 'items-center justify-between px-5' : 'justify-center'}`}>
              {sideOpen ? <span className="text-sm font-semibold">Browse</span> : null}
              <button
                type="button"
                className="group/tip relative rounded-lg p-2 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                aria-expanded={sideOpen}
                aria-controls="side-panel"
                aria-label={sideOpen ? 'Close sidebar' : 'Open sidebar'}
                title={sideOpen ? 'Close sidebar' : undefined}
                onClick={() => setSideOpen(!sideOpen)}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <rect x="3" y="4" width="18" height="16" rx="3" />
                  <path d="M9.5 4v16" />
                  {sideOpen ? <path d="M15.5 10l-2 2l2 2" /> : <path d="M13.5 10l2 2l-2 2" />}
                </svg>
                {sideOpen ? null : <Tip>Open sidebar</Tip>}
              </button>
            </div>
            {sideOpen ? (
              <div id="side-panel" className="px-2.5 pb-6">
                {filters}
              </div>
            ) : (
              <nav id="side-panel" aria-label="Sidebar sections" className="flex flex-col items-center gap-1 pt-1">
                {[
                  { id: 'side-style', label: `Style: ${VARIANT_LABEL[variant]}`, icon: <Haruicon name="heart" size={18} variant={variant} accent={accent} trigger="group" /> },
                  { id: 'side-category', label: `Category: ${group ?? 'All icons'}`, icon: <Haruicon name="folder" size={18} variant="outline" trigger="group" /> },
                  { id: 'side-state', label: `State: ${state[0].toUpperCase()}${state.slice(1)}`, icon: <Haruicon name="refresh" size={18} variant="outline" trigger="group" /> },
                  { id: 'side-adjust', label: 'Adjust stroke and accent', icon: <Haruicon name="settings" size={18} variant="outline" trigger="group" /> },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openAt(item.id)}
                    aria-label={item.label}
                    className="haru-group group/tip relative grid size-10 place-items-center rounded-lg text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                  >
                    {item.icon}
                    <Tip>{item.label}</Tip>
                  </button>
                ))}
              </nav>
            )}
          </aside>
        ) : null}

        <div className={`h-full min-w-0 flex-1 overflow-y-auto overscroll-contain px-5 sm:px-6 ${current ? 'pb-40' : 'pb-10'}`}>
          <div className="sticky top-0 z-20 -mx-5 flex items-center gap-2 bg-white/95 px-5 py-3 backdrop-blur sm:-mx-6 sm:px-6 dark:bg-zinc-950/95">
            {!wide ? (
              <button type="button" className="btn-secondary haru-group relative shrink-0 px-3" aria-expanded={menuOpen} aria-controls="filters-menu" onClick={() => setMenuOpen(true)}>
                <Haruicon name="menu" size={16} variant="outline" trigger="group" />
                <span className="sr-only">Style and category</span>
                {variant !== defaultVariant || group !== null || customised ? <span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-accent" aria-hidden /> : null}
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
                placeholder={`Search ${icons.length} icons`}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoComplete="off"
              />
              <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded border border-zinc-300 px-1.5 text-[11px] text-zinc-400 sm:block dark:border-zinc-700">
                /
              </kbd>
            </div>
            <div role="group" aria-label="Icon size" className="hidden shrink-0 rounded-lg border border-zinc-300 p-0.5 sm:flex dark:border-zinc-700">
              {SIZES.map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={size === s}
                  onClick={() => setSize(s)}
                  className="rounded-md px-2.5 py-1 text-xs text-zinc-600 tabular-nums aria-pressed:bg-zinc-900 aria-pressed:text-white dark:text-zinc-400 dark:aria-pressed:bg-zinc-100 dark:aria-pressed:text-zinc-900"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <p className="mt-1 mb-3 text-sm text-zinc-500 dark:text-zinc-400" aria-live="polite">
            <span className="font-medium text-zinc-900 dark:text-zinc-100">{group ?? 'All icons'}</span> &middot; {shown.length}
            {shown.length === 1 ? ' icon' : ' icons'} in {VARIANT_LABEL[variant]}
            {state !== 'idle' ? <span className="capitalize"> &middot; {state}</span> : null}
          </p>

          {shown.length === 0 ? (
            <div className="py-16 text-center text-zinc-500 dark:text-zinc-400">
              <p>No icons match &ldquo;{query}&rdquo;{group ? ` in ${group}` : ''}.</p>
              <button type="button" className="mt-3 link" onClick={clearFilters}>
                Clear search
              </button>
            </div>
          ) : (
            <ul className="grid gap-2" style={columns}>
              {shown.map((icon) => (
                <li key={icon.name}>
                  <button
                    type="button"
                    onClick={() => pick(icon.name)}
                    aria-pressed={selected === icon.name}
                    aria-label={icon.name}
                    title={icon.name}
                    className="haru-group grid aspect-square w-full place-items-center rounded-xl border border-zinc-200 bg-white transition-colors hover:border-zinc-400 aria-pressed:border-accent aria-pressed:ring-2 aria-pressed:ring-accent/25 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-600"
                  >
                    <IconGlyph key={replay} icon={icon} state={state} size={size} strokeWidth={stroke} variant={variant} trigger="group" accent={accent} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* The picked icon: a small bar at the bottom with the quick actions. */}
      {current && !details ? (
        <div className="fixed inset-x-3 bottom-3 z-30 mx-auto max-w-3xl sm:bottom-5">
          <div role="region" aria-label={`${current.name} actions`} className="card relative flex flex-wrap items-center gap-3 p-3 shadow-[0_12px_40px_rgba(0,0,0,0.16)] sm:flex-nowrap">
            <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-zinc-50 dark:bg-zinc-800/60">
              <IconGlyph icon={current} size={28} strokeWidth={stroke} variant={variant} accent={accent} trigger="hover" state={state} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-mono text-sm font-semibold">{current.name}</p>
              <p className="truncate font-mono text-xs text-zinc-500 dark:text-zinc-400">{importLine}</p>
            </div>
            <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:flex-nowrap">
              <CopyButton text={importLine} label="Copy import" className="btn-secondary px-3 text-xs" />
              <CopyButton text={svg} label="Copy SVG" className="btn-secondary px-3 text-xs" />
              <button type="button" className="btn-secondary haru-group px-3 text-xs" onClick={() => downloadText(`${file}.svg`, svg)}>
                <Haruicon name="download" size={16} variant="outline" trigger="group" />
                Download
              </button>
              <button type="button" className="btn-primary px-3 text-xs" onClick={() => setDetails(true)}>
                More
              </button>
            </div>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="haru-group absolute -top-2 -right-2 rounded-full border border-zinc-200 bg-white p-1 text-zinc-500 shadow-sm hover:text-zinc-900 sm:static sm:border-0 sm:shadow-none dark:border-zinc-700 dark:bg-zinc-900 dark:hover:text-zinc-100"
              aria-label="Close"
              title="Close (Esc)"
            >
              <Haruicon name="close" size={18} variant="outline" trigger="group" />
            </button>
          </div>
        </div>
      ) : null}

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
              detailHref={`/icons/${current.name}${look}`}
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
            <div className="mb-4 flex items-center justify-between px-2.5">
              <span className="font-semibold">Browse</span>
              <button type="button" className="haru-group rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800" aria-label="Close" onClick={() => setMenuOpen(false)}>
                <Haruicon name="close" size={18} variant="outline" trigger="group" />
              </button>
            </div>
            <div className="mb-6 px-2.5">
              <SideHeading>
                <span className="-ml-2.5">Size</span>
              </SideHeading>
              <div role="group" aria-label="Icon size" className="flex gap-1.5">
                {SIZES.map((s) => (
                  <button key={s} type="button" className="chip tabular-nums" aria-pressed={size === s} onClick={() => setSize(s)}>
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
