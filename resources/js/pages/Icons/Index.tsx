import { Head, usePage } from '@inertiajs/react';
import { Haruicon, defaultVariant, strokeFor, variants, type HaruiconState } from '@haruicon/react';
import { useDeferredValue, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import IconGlyph from '@/components/IconGlyph';
import IconQuickView from '@/components/IconQuickView';
import Layout from '@/components/Layout';
import StateSwitcher from '@/components/StateSwitcher';
import VariantSwitcher from '@/components/VariantSwitcher';
import { ACCENT } from '@/lib/icons';
import { buildQuery, currentQuery, readColor, readNumber, readState, useSyncedUrl } from '@/lib/query';
import { VARIANT_NOTE, readVariant, useVariant } from '@/lib/variant';
import type { IconData } from '@/types';

interface Props {
  icons: IconData[];
}

const SIZE = 32;

/** Whether the screen is wide enough for the side panel. */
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
  const [stroke, setStroke] = useState(readNumber(initial, 'stroke', strokeFor(initialVariant), 1, 2.5));
  const [variant, setVariant] = useVariant(initialVariant, stroke, setStroke);
  const defaultStroke = strokeFor(variant);
  const [accent, setAccent] = useState<string>(readColor(initial, 'accent') ?? ACCENT);
  const [selected, setSelected] = useState<string | null>(() => {
    const n = initial.get('icon');
    return n && icons.some((i) => i.name === n) ? n : null;
  });
  const [customising, setCustomising] = useState(false);
  const wide = useWide();

  const searchRef = useRef<HTMLInputElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [barHeight, setBarHeight] = useState(0);

  const search = useDeferredValue(query.trim().toLowerCase());
  const found = useMemo(() => icons.filter((i) => matches(i, search)), [icons, search]);
  const shown = useMemo(() => found.filter((i) => group === null || i.group === group), [found, group]);
  const counts = useMemo(() => {
    const c = new Map<string, number>();
    for (const i of found) c.set(i.group, (c.get(i.group) ?? 0) + 1);
    return c;
  }, [found]);
  // With no search and no group picked, show the icons under their group names.
  const sections = useMemo(
    () => (group === null && search === '' ? groups.map((g) => ({ group: g, icons: shown.filter((i) => i.group === g) })) : null),
    [group, search, groups, shown],
  );
  const current = selected ? (icons.find((i) => i.name === selected) ?? null) : null;

  const look = buildQuery({ style: variant, accent, stroke }, { style: defaultVariant, accent: ACCENT, stroke: defaultStroke });
  useSyncedUrl(
    '/icons',
    buildQuery(
      { q: query.trim(), group, style: variant, state, size, stroke, accent, icon: selected },
      { state: 'idle', style: defaultVariant, size: SIZE, stroke: defaultStroke, accent: ACCENT },
    ),
  );

  const customised = size !== SIZE || stroke !== defaultStroke || accent.toLowerCase() !== ACCENT;

  // "/" jumps to the search box; Escape closes the picked icon.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const typing = (e.target as HTMLElement | null)?.closest('input, textarea, select');
      if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === 'Escape' && selected && !typing) {
        setSelected(null);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected]);

  // The side panel sticks just below the toolbar, whatever its height.
  useEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBarHeight(el.offsetHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  function pickState(next: HaruiconState) {
    setState(next);
    setReplay((n) => n + 1);
  }

  function resetLook() {
    setSize(SIZE);
    setStroke(defaultStroke);
    setAccent(ACCENT);
    pickState('idle');
  }

  function clearFilters() {
    setQuery('');
    setGroup(null);
  }

  const columns = { gridTemplateColumns: `repeat(auto-fill, minmax(${Math.max(wide ? 88 : 72, size + 40)}px, 1fr))` } as CSSProperties;

  function grid(list: IconData[]) {
    return (
      <ul className="grid gap-2" style={columns}>
        {list.map((icon) => (
          <li key={icon.name}>
            <button
              type="button"
              onClick={() => setSelected(selected === icon.name ? null : icon.name)}
              aria-pressed={selected === icon.name}
              className="haru-group flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-xl border border-zinc-200 bg-white p-2 text-center transition-colors hover:border-zinc-400 aria-pressed:border-accent aria-pressed:ring-2 aria-pressed:ring-accent/25 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-600"
            >
              <span className="flex flex-1 items-center justify-center">
                <IconGlyph key={replay} icon={icon} state={state} size={size} strokeWidth={stroke} variant={variant} trigger="group" accent={accent} />
              </span>
              <span className="w-full truncate text-[11px] text-zinc-600 dark:text-zinc-400">{icon.name}</span>
            </button>
          </li>
        ))}
      </ul>
    );
  }

  const panel = current ? (
    <IconQuickView
      key={`${current.name}-${state}`}
      icon={current}
      variant={variant}
      accent={accent}
      strokeWidth={stroke}
      state={state}
      detailHref={`/icons/${current.name}${look}`}
      onClose={() => setSelected(null)}
    />
  ) : null;

  return (
    <Layout>
      <Head title="Icons" />

      <div className={`container-page pt-8 ${current && !wide ? 'pb-[60vh]' : 'pb-16'}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Icons</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {icons.length} icons &middot; {variants.length} styles &middot; pick one to copy it
          </p>
        </div>

        <div
          ref={barRef}
          className="z-20 -mx-5 mt-4 space-y-3 border-b border-zinc-200 bg-white/95 px-5 py-3 backdrop-blur sm:sticky sm:top-0 sm:-mx-8 sm:px-8 dark:border-zinc-800 dark:bg-zinc-950/95"
        >
          <div className="flex gap-2">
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
                className="field pr-10 pl-9"
                placeholder={`Search ${icons.length} icons: bell, media, spin`}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoComplete="off"
              />
              <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded border border-zinc-300 px-1.5 text-[11px] text-zinc-400 sm:block dark:border-zinc-700">
                /
              </kbd>
            </div>
            <button
              type="button"
              className="btn-secondary haru-group relative shrink-0"
              aria-expanded={customising}
              aria-controls="customise"
              onClick={() => setCustomising((v) => !v)}
            >
              <Haruicon name="settings" size={16} variant="outline" trigger="group" />
              <span className="hidden sm:inline">Customise</span>
              <span className="sr-only sm:hidden">Customise</span>
              {customised || state !== 'idle' ? <span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-accent" aria-hidden /> : null}
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs font-medium text-zinc-500 sm:block dark:text-zinc-400">Style</span>
            <VariantSwitcher value={variant} onChange={setVariant} accent={accent} scroll className="min-w-0" />
            <span className="ml-auto hidden shrink-0 text-xs text-zinc-500 xl:block dark:text-zinc-400">{VARIANT_NOTE[variant]}</span>
          </div>

          <div role="group" aria-label="Group" className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 py-0.5">
            <button type="button" className="chip shrink-0" aria-pressed={group === null} onClick={() => setGroup(null)}>
              All <span className="opacity-60 tabular-nums">{found.length}</span>
            </button>
            {groups.map((g) => (
              <button
                key={g}
                type="button"
                className="chip shrink-0"
                aria-pressed={group === g}
                disabled={!counts.get(g)}
                onClick={() => setGroup(group === g ? null : g)}
              >
                {g} <span className="opacity-60 tabular-nums">{counts.get(g) ?? 0}</span>
              </button>
            ))}
          </div>

          {customising ? (
            <div id="customise" className="flex flex-wrap items-end gap-x-6 gap-y-3 border-t border-zinc-200 pt-3 dark:border-zinc-800">
              <div>
                <span className="mb-1.5 block text-xs font-medium text-zinc-500 dark:text-zinc-400">State for all icons</span>
                <StateSwitcher value={state} onChange={pickState} label="State for all icons" />
              </div>
              <div>
                <label htmlFor="icon-size" className="mb-1 block text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Size <span className="tabular-nums">{size}px</span>
                </label>
                <input id="icon-size" type="range" min={16} max={64} step={4} value={size} onChange={(e) => setSize(Number(e.target.value))} className="h-8 w-28 accent-[var(--color-accent)]" />
              </div>
              <div>
                <label htmlFor="icon-stroke" className="mb-1 block text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Stroke <span className="tabular-nums">{stroke}</span>
                </label>
                <input id="icon-stroke" type="range" min={1} max={2.5} step={0.25} value={stroke} onChange={(e) => setStroke(Number(e.target.value))} className="h-8 w-28 accent-[var(--color-accent)]" />
              </div>
              <div>
                <label htmlFor="icon-accent" className="mb-1 block text-xs font-medium text-zinc-500 dark:text-zinc-400">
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
              {customised || state !== 'idle' ? (
                <button type="button" className="link h-8 text-sm" onClick={resetLook}>
                  Reset
                </button>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className={`mt-5 ${current && wide ? 'lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-8' : ''}`}>
          <div className="min-w-0">
            <p className="mb-3 text-sm text-zinc-500 dark:text-zinc-400" aria-live="polite">
              {shown.length === icons.length ? `All ${icons.length} icons` : `${shown.length} of ${icons.length} icons`}
              {state !== 'idle' ? <span className="capitalize"> &middot; {state}</span> : null}
              {!current && shown.length > 0 ? <span className="hidden sm:inline"> &middot; hover to see one move, click to copy it</span> : null}
            </p>

            {shown.length === 0 ? (
              <div className="py-16 text-center text-zinc-500 dark:text-zinc-400">
                <p>No icons match &ldquo;{query}&rdquo;{group ? ` in ${group}` : ''}.</p>
                <button type="button" className="mt-3 link" onClick={clearFilters}>
                  Clear search
                </button>
              </div>
            ) : sections ? (
              <div className="space-y-8">
                {sections.map((s) => (
                  <section key={s.group} aria-labelledby={`g-${s.group}`}>
                    <h2 id={`g-${s.group}`} className="mb-3 flex items-baseline gap-2 text-sm font-semibold">
                      <button type="button" className="hover:underline" onClick={() => setGroup(s.group)}>
                        {s.group}
                      </button>
                      <span className="font-normal text-zinc-400 tabular-nums">{s.icons.length}</span>
                    </h2>
                    {grid(s.icons)}
                  </section>
                ))}
              </div>
            ) : (
              grid(shown)
            )}
          </div>

          {current && wide ? (
            <aside>
              <div className="card sticky max-h-[calc(100vh-2rem)] overflow-y-auto p-5" style={{ top: barHeight + 16 }}>
                {panel}
              </div>
            </aside>
          ) : null}
        </div>
      </div>

      {current && !wide ? (
        <div className="fixed inset-x-0 bottom-0 z-30 max-h-[80vh] overflow-y-auto rounded-t-2xl border-t border-zinc-200 bg-white p-5 shadow-[0_-12px_40px_rgba(0,0,0,0.12)] dark:border-zinc-800 dark:bg-zinc-900">
          {panel}
        </div>
      ) : null}
    </Layout>
  );
}
