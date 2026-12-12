import { Head, Link, usePage } from '@inertiajs/react';
import { Haruicon, strokeFor, type HaruiconState } from '@haruicon/react';
import { useDeferredValue, useMemo, useState } from 'react';
import IconGlyph from '@/components/IconGlyph';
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

  const search = useDeferredValue(query.trim().toLowerCase());

  const shown = useMemo(
    () =>
      icons.filter(
        (i) =>
          (group === null || i.group === group) &&
          (search === '' ||
            i.name.includes(search) ||
            i.group.toLowerCase().includes(search) ||
            i.hint.toLowerCase().includes(search) ||
            i.gesture.includes(search)),
      ),
    [icons, group, search],
  );

  const look = buildQuery({ style: variant, accent, stroke }, { style: 'outline', accent: ACCENT, stroke: defaultStroke });
  useSyncedUrl(
    '/icons',
    buildQuery(
      { q: query.trim(), group, style: variant, state, size, stroke, accent },
      { state: 'idle', style: 'outline', size: SIZE, stroke: defaultStroke, accent: ACCENT },
    ),
  );

  const customised = size !== SIZE || stroke !== defaultStroke || accent.toLowerCase() !== ACCENT;

  function pickState(next: HaruiconState) {
    setState(next);
    setReplay((n) => n + 1);
  }

  function resetLook() {
    setSize(SIZE);
    setStroke(defaultStroke);
    setAccent(ACCENT);
  }

  function clearFilters() {
    setQuery('');
    setGroup(null);
  }

  return (
    <Layout>
      <Head title="Icons" />

      <div className="container-page py-12">
        <h1 className="text-3xl font-semibold tracking-tight">Icons</h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          {icons.length} animated icons in five styles. Hover or focus one to see it move, or pick a style and a state for all of them.
        </p>

        <div className="card mt-8 space-y-5 p-4 sm:p-5">
          <div className="flex flex-col gap-2 border-b border-zinc-200 pb-4 sm:flex-row sm:items-center sm:gap-4 dark:border-zinc-800">
            <span className="text-sm font-medium">Style</span>
            <VariantSwitcher value={variant} onChange={setVariant} accent={accent} />
            <span className="text-sm text-zinc-500 sm:ml-auto dark:text-zinc-400">{VARIANT_NOTE[variant]}</span>
          </div>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
            <div className="flex-1">
              <label htmlFor="icon-search" className="mb-1.5 block text-sm font-medium">
                Search
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-zinc-400">
                  <Haruicon name="search" size={16} trigger="none" accent="currentColor" />
                </span>
                <input
                  id="icon-search"
                  type="search"
                  className="field pl-9"
                  placeholder="Name, group or gesture, like bell, media or spin"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  autoComplete="off"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
              <div>
                <label htmlFor="icon-size" className="mb-1.5 block text-sm font-medium">
                  Size <span className="font-normal text-zinc-500 tabular-nums">{size}px</span>
                </label>
                <input
                  id="icon-size"
                  type="range"
                  min={16}
                  max={64}
                  step={4}
                  value={size}
                  onChange={(e) => setSize(Number(e.target.value))}
                  className="h-9 w-32 accent-[var(--color-accent)]"
                />
              </div>
              <div>
                <label htmlFor="icon-stroke" className="mb-1.5 block text-sm font-medium">
                  Stroke <span className="font-normal text-zinc-500 tabular-nums">{stroke}</span>
                </label>
                <input
                  id="icon-stroke"
                  type="range"
                  min={1}
                  max={2.5}
                  step={0.25}
                  value={stroke}
                  onChange={(e) => setStroke(Number(e.target.value))}
                  className="h-9 w-32 accent-[var(--color-accent)]"
                />
              </div>
              <div>
                <label htmlFor="icon-accent" className="mb-1.5 block text-sm font-medium">
                  Accent
                </label>
                <input
                  id="icon-accent"
                  type="color"
                  value={accent}
                  onChange={(e) => setAccent(e.target.value)}
                  className="h-9 w-12 cursor-pointer rounded-lg border border-zinc-300 bg-transparent p-1 dark:border-zinc-700"
                />
              </div>
              {customised ? (
                <button type="button" className="link h-9 text-sm" onClick={resetLook}>
                  Reset
                </button>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-zinc-200 pt-4 md:flex-row md:items-center md:justify-between dark:border-zinc-800">
            <div role="group" aria-label="Group" className="flex flex-wrap gap-1.5">
              <button type="button" className="chip" aria-pressed={group === null} onClick={() => setGroup(null)}>
                All
              </button>
              {groups.map((g) => (
                <button
                  key={g}
                  type="button"
                  className="chip"
                  aria-pressed={group === g}
                  onClick={() => setGroup(group === g ? null : g)}
                >
                  {g}
                </button>
              ))}
            </div>
            <StateSwitcher value={state} onChange={pickState} label="State for all icons" />
          </div>
        </div>

        <p className="mt-6 text-sm text-zinc-500 dark:text-zinc-400" aria-live="polite">
          {shown.length === icons.length ? `Showing all ${icons.length} icons` : `${shown.length} of ${icons.length} icons`}
          {state !== 'idle' ? <span className="capitalize"> · {state}</span> : null}
        </p>

        {shown.length === 0 ? (
          <div className="mt-16 text-center text-zinc-500 dark:text-zinc-400">
            <p>No icons match &ldquo;{query}&rdquo;.</p>
            <button type="button" className="mt-3 link" onClick={clearFilters}>
              Clear filters
            </button>
          </div>
        ) : (
          <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
            {shown.map((icon) => (
              <li key={icon.name}>
                <Link
                  href={`/icons/${icon.name}${look}`}
                  className="haru-group card flex aspect-square flex-col items-center justify-center gap-3 p-3 text-center transition-colors hover:border-zinc-400 focus-visible:border-zinc-400 dark:hover:border-zinc-600"
                >
                  <span className="flex flex-1 items-center justify-center">
                    <IconGlyph key={replay} icon={icon} state={state} size={size} strokeWidth={stroke} variant={variant} trigger="group" accent={accent} />
                  </span>
                  <span className="w-full truncate text-xs text-zinc-600 dark:text-zinc-400">{icon.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Layout>
  );
}
