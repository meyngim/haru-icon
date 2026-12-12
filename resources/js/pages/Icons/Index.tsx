import { Head, Link } from '@inertiajs/react';
import { Haruicon, type HaruiconState } from '@haruicon/react';
import { useDeferredValue, useMemo, useState } from 'react';
import IconGlyph from '@/components/IconGlyph';
import Layout from '@/components/Layout';
import StateSwitcher from '@/components/StateSwitcher';
import { ACCENT } from '@/lib/icons';
import { isDrawable, type IconData } from '@/types';

interface Props {
  icons: IconData[];
}

export default function IconsIndex({ icons }: Props) {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<string | null>(null);
  const [state, setState] = useState<HaruiconState>('idle');
  const [replay, setReplay] = useState(0);
  const [size, setSize] = useState(32);
  const [accent, setAccent] = useState<string>(ACCENT);

  const groups = useMemo(() => Array.from(new Set(icons.map((i) => i.group))), [icons]);
  const search = useDeferredValue(query.trim().toLowerCase());

  const shown = useMemo(
    () =>
      icons.filter(
        (i) =>
          (group === null || i.group === group) &&
          (search === '' || i.name.includes(search) || i.group.toLowerCase().includes(search)),
      ),
    [icons, group, search],
  );

  function pickState(next: HaruiconState) {
    setState(next);
    setReplay((n) => n + 1);
  }

  return (
    <Layout>
      <Head title="Icons" />

      <div className="container-page py-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Icons</h1>
            <p className="mt-2 text-zinc-600 dark:text-zinc-400">
              {icons.length} icons. Hover one to see it move, or pick a state for all of them.
            </p>
          </div>
        </div>

        <div className="mt-8 space-y-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
            <div className="flex-1">
              <label htmlFor="icon-search" className="mb-1.5 block text-sm font-medium">
                Search
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-zinc-400">
                  <Haruicon name="search" size={16} trigger="none" />
                </span>
                <input
                  id="icon-search"
                  type="search"
                  className="field pl-9"
                  placeholder="Name or group, like bell or media"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  autoComplete="off"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-end gap-6">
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
                  className="h-9 w-36 accent-[var(--color-accent)]"
                />
              </div>
              <div>
                <label htmlFor="icon-accent" className="mb-1.5 block text-sm font-medium">
                  Accent
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="icon-accent"
                    type="color"
                    value={accent}
                    onChange={(e) => setAccent(e.target.value)}
                    className="h-9 w-12 cursor-pointer rounded-lg border border-zinc-300 bg-transparent p-1 dark:border-zinc-700"
                  />
                  {accent.toLowerCase() !== ACCENT ? (
                    <button type="button" className="text-sm link" onClick={() => setAccent(ACCENT)}>
                      Reset
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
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

        <p className="sr-only" aria-live="polite">
          {shown.length} icons shown
        </p>

        {shown.length === 0 ? (
          <div className="mt-16 text-center text-zinc-500 dark:text-zinc-400">
            <p>No icons match &ldquo;{query}&rdquo;.</p>
            <button
              type="button"
              className="mt-3 link"
              onClick={() => {
                setQuery('');
                setGroup(null);
              }}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
            {shown.map((icon) => (
              <li key={icon.name}>
                <Link
                  href={`/icons/${icon.name}`}
                  className="haru-group card relative flex aspect-square flex-col items-center justify-center gap-3 p-4 text-center transition-colors hover:border-zinc-400 dark:hover:border-zinc-600"
                >
                  {isDrawable(icon) ? (
                    <IconGlyph key={replay} icon={icon} state={state} size={size} trigger="group" accent={accent} />
                  ) : (
                    <span className="flex items-center justify-center text-zinc-300 dark:text-zinc-700" style={{ height: size }}>
                      <Haruicon name="lock" size={Math.max(20, size * 0.75)} trigger="group" accent={accent} />
                    </span>
                  )}
                  <span className="text-xs text-zinc-600 dark:text-zinc-400">{icon.name}</span>
                  {icon.locked ? (
                    <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2 py-0.5 text-[11px] font-medium text-white dark:bg-zinc-100 dark:text-zinc-900">
                      <Haruicon name="lock" size={11} trigger="none" accent="currentColor" />
                      Early access
                    </span>
                  ) : icon.earlyAccess ? (
                    <span className="absolute top-2 right-2 rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                      Early
                    </span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Layout>
  );
}
