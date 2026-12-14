import { Head, Link, router, usePage } from '@inertiajs/react';
import { Haruicon, defaultVariant, strokeFor, variants, type HaruiconState } from '@haruicon/react';
import { useEffect, useState } from 'react';
import CodeBlock from '@/components/CodeBlock';
import CopyButton from '@/components/CopyButton';
import IconGlyph from '@/components/IconGlyph';
import Layout from '@/components/Layout';
import StateSwitcher from '@/components/StateSwitcher';
import Tabs from '@/components/Tabs';
import VariantSwitcher from '@/components/VariantSwitcher';
import { VARIANT_LABEL, VARIANT_NOTE, readVariant, useVariant } from '@/lib/variant';
import {
  ACCENT,
  INSTALL_FLUTTER,
  INSTALL_REACT,
  cliCommand,
  componentName,
  downloadPng,
  downloadText,
  flutterSnippet,
  reactSnippet,
  svgFor,
  type IconLook,
} from '@/lib/icons';
import { buildQuery, currentQuery, readColor, readNumber, readState, useSyncedUrl } from '@/lib/query';
import { STATES, STATE_NOTES, type IconData } from '@/types';

interface Props {
  icon: IconData;
  prev: string | null;
  next: string | null;
  related: IconData[];
}

const SIZES = [16, 24, 32, 48, 64, 128, 256, 512];
const SIZE = 24;

/** Bumps a counter on an interval, to replay one-shot motion. Stops while the tab is hidden. */
function useTicker(ms: number): number {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) setTick((n) => n + 1);
    }, ms);
    return () => window.clearInterval(id);
  }, [ms]);
  return tick;
}

export default function IconShow({ icon, prev, next, related }: Props) {
  const initial = currentQuery(usePage().url);
  const [state, setState] = useState<HaruiconState>(readState(initial, 'active'));
  const [replay, setReplay] = useState(0);
  const [accent, setAccent] = useState(readColor(initial, 'accent') ?? ACCENT);
  const [color, setColor] = useState<string | null>(readColor(initial, 'color'));
  const [initialVariant] = useState(() => readVariant(initial));
  // Not kept in the URL: a refresh starts again from the style's default stroke.
  const [stroke, setStroke] = useState(() => strokeFor(initialVariant));
  const [variant, setVariant] = useVariant(initialVariant, stroke, setStroke);
  const defaultStroke = strokeFor(variant);
  const [size, setSize] = useState(() => {
    const s = readNumber(initial, 'size', SIZE, 16, 512);
    return SIZES.includes(s) ? s : SIZE;
  });
  const tick = useTicker(2600);

  const look: IconLook = { accent, color, strokeWidth: stroke, size, variant };
  const lookQuery = buildQuery({ style: variant, accent, color }, { style: defaultVariant, accent: ACCENT, color: null });
  useSyncedUrl(
    `/icons/${icon.name}`,
    buildQuery(
      { style: variant, state, accent, color, size },
      { style: defaultVariant, state: 'active', accent: ACCENT, color: null, size: SIZE },
    ),
  );

  const customised = accent.toLowerCase() !== ACCENT || color !== null || stroke !== defaultStroke || size !== SIZE;

  function play(nextState: HaruiconState = state) {
    setState(nextState);
    setReplay((n) => n + 1);
  }

  function reset() {
    setAccent(ACCENT);
    setColor(null);
    setStroke(defaultStroke);
    setSize(SIZE);
  }

  // Left and right arrows move to the neighbouring icons.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || target?.closest('input, textarea, select, [role="tab"]')) return;
      const to = e.key === 'ArrowLeft' ? prev : e.key === 'ArrowRight' ? next : null;
      if (to) router.visit(`/icons/${to}${lookQuery}`, { preserveScroll: true });
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [prev, next, lookQuery]);

  const lineStyle = color ? { color } : undefined;

  return (
    <Layout>
      <Head title={icon.name} />

      <div className="container-page py-10">
        <Link
          href={`/icons${lookQuery}`}
          className="haru-group inline-flex items-center gap-1.5 text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          <span className="inline-flex -scale-x-100">
            <Haruicon name="arrow-right" size={16} trigger="group" accent="currentColor" />
          </span>
          All icons
        </Link>

        <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <section aria-label="Preview">
            <button
              type="button"
              onClick={() => play()}
              className="card group relative flex aspect-square w-full items-center justify-center lg:max-h-[28rem]"
              style={lineStyle}
              aria-label={`Replay ${state}`}
            >
              <IconGlyph key={replay} icon={icon} state={state} size={160} strokeWidth={stroke} variant={variant} accent={accent} trigger="none" title={icon.name} />
              <span className="absolute right-3 bottom-3 inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-white/90 px-2.5 py-1 text-xs text-zinc-600 opacity-80 transition-opacity group-hover:opacity-100 dark:border-zinc-700 dark:bg-zinc-900/90 dark:text-zinc-300">
                <Haruicon name="refresh" size={14} trigger="group" accent="currentColor" />
                Replay
              </span>
            </button>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <StateSwitcher value={state} onChange={play} label="Preview state" />
              <p className="text-sm text-zinc-500 dark:text-zinc-400">{STATE_NOTES[state]}</p>
            </div>
          </section>

          <section className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <h1 className="font-mono text-3xl font-semibold tracking-tight">{icon.name}</h1>
              <span className="font-mono text-sm text-zinc-500 dark:text-zinc-400">{componentName(icon.name)}</span>
            </div>
            <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              <dt className="text-zinc-500 dark:text-zinc-400">Group</dt>
              <dd>
                <Link href={`/icons?group=${encodeURIComponent(icon.group)}`} className="link">
                  {icon.group}
                </Link>
              </dd>
              <dt className="text-zinc-500 dark:text-zinc-400">Gesture</dt>
              <dd className="capitalize">
                {icon.gesture}
                {icon.loop ? <span className="text-zinc-500 normal-case dark:text-zinc-400"> · spins while loading</span> : null}
              </dd>
              <dt className="text-zinc-500 dark:text-zinc-400">Drawn for</dt>
              <dd>{icon.hint}</dd>
            </dl>

            <fieldset className="card mt-6 p-4">
              <legend className="sr-only">Customise</legend>
              <div className="mb-4 space-y-2 border-b border-zinc-200 pb-4 dark:border-zinc-800">
                <span className="block text-sm font-medium">Style</span>
                <VariantSwitcher value={variant} onChange={setVariant} accent={accent} />
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {VARIANT_NOTE[variant]}
                  {(variant === 'filled' || variant === 'duotone' || variant === 'glass') && !icon.area ? ' This is a line icon, so it draws as lines in this style.' : ''}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <label htmlFor="look-color" className="mb-1.5 block text-sm font-medium">
                    Line
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="look-color"
                      type="color"
                      value={color ?? '#18181b'}
                      onChange={(e) => setColor(e.target.value)}
                      className="h-9 w-12 cursor-pointer rounded-lg border border-zinc-300 bg-transparent p-1 dark:border-zinc-700"
                    />
                    <span className="text-xs text-zinc-500 dark:text-zinc-400">{color ?? 'Text colour'}</span>
                  </div>
                </div>
                <div>
                  <label htmlFor="look-accent" className="mb-1.5 block text-sm font-medium">
                    Accent
                  </label>
                  <input
                    id="look-accent"
                    type="color"
                    value={accent}
                    onChange={(e) => setAccent(e.target.value)}
                    className="h-9 w-12 cursor-pointer rounded-lg border border-zinc-300 bg-transparent p-1 dark:border-zinc-700"
                  />
                </div>
                <div>
                  <label htmlFor="look-stroke" className="mb-1.5 block text-sm font-medium">
                    Stroke <span className="font-normal text-zinc-500 tabular-nums">{stroke}</span>
                  </label>
                  <input
                    id="look-stroke"
                    type="range"
                    min={1}
                    max={2.5}
                    step={0.25}
                    value={stroke}
                    onChange={(e) => setStroke(Number(e.target.value))}
                    className="h-9 w-full accent-[var(--color-accent)]"
                  />
                </div>
                <div>
                  <label htmlFor="look-size" className="mb-1.5 block text-sm font-medium">
                    Size
                  </label>
                  <select id="look-size" className="field" value={size} onChange={(e) => setSize(Number(e.target.value))}>
                    {SIZES.map((s) => (
                      <option key={s} value={s}>
                        {s}px
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {customised ? (
                <button type="button" className="link mt-3 text-sm" onClick={reset}>
                  Reset to defaults
                </button>
              ) : null}
            </fieldset>

            <div className="mt-8">
              <Usage icon={icon} state={state} look={look} />
            </div>
          </section>
        </div>

        <section className="mt-14" aria-labelledby="states-heading">
          <h2 id="states-heading" className="text-lg font-semibold">
            Every state
          </h2>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {STATES.map((s) => (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => play(s)}
                  className="card flex w-full flex-col items-center gap-3 p-5 text-center transition-colors hover:border-zinc-400 dark:hover:border-zinc-600"
                  style={lineStyle}
                >
                  <IconGlyph
                    key={s === 'loading' || s === 'idle' ? s : `${s}-${tick}`}
                    icon={icon}
                    state={s}
                    size={48}
                    strokeWidth={stroke}
                    variant={variant}
                    accent={accent}
                    trigger="none"
                  />
                  <span>
                    <span className="block text-sm font-medium capitalize text-zinc-900 dark:text-zinc-100">{s}</span>
                    <span className="block text-xs text-zinc-500 dark:text-zinc-400">{STATE_NOTES[s]}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-14" aria-labelledby="styles-heading">
          <h2 id="styles-heading" className="text-lg font-semibold">
            Every style
          </h2>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {variants.map((v) => (
              <li key={v}>
                <button
                  type="button"
                  onClick={() => setVariant(v)}
                  aria-pressed={variant === v}
                  className="card haru-group flex w-full flex-col items-center gap-3 p-5 text-center transition-colors hover:border-zinc-400 aria-pressed:border-zinc-900 dark:hover:border-zinc-600 dark:aria-pressed:border-zinc-100"
                  style={lineStyle}
                >
                  <IconGlyph icon={icon} size={48} variant={v} accent={accent} trigger="group" />
                  <span>
                    <span className="block text-sm font-medium text-zinc-900 dark:text-zinc-100">{VARIANT_LABEL[v]}</span>
                    <span className="block text-xs text-zinc-500 dark:text-zinc-400">{VARIANT_NOTE[v]}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        {related.length > 0 ? (
          <section className="mt-14" aria-labelledby="related-heading">
            <h2 id="related-heading" className="text-lg font-semibold">
              More in {icon.group}
            </h2>
            <ul className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-6 lg:grid-cols-8">
              {related.map((other) => (
                <li key={other.name}>
                  <Link
                    href={`/icons/${other.name}${lookQuery}`}
                    className="haru-group card flex aspect-square flex-col items-center justify-center gap-2 p-2 text-center transition-colors hover:border-zinc-400 dark:hover:border-zinc-600"
                    style={lineStyle}
                  >
                    <IconGlyph icon={other} size={28} strokeWidth={stroke} variant={variant} accent={accent} trigger="group" />
                    <span className="w-full truncate text-[11px] text-zinc-600 dark:text-zinc-400">{other.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <nav aria-label="Other icons" className="mt-14 flex items-center justify-between border-t border-zinc-200 pt-6 text-sm dark:border-zinc-800">
          {prev ? (
            <Link href={`/icons/${prev}${lookQuery}`} className="link" preserveScroll>
              &larr; {prev}
            </Link>
          ) : (
            <span />
          )}
          <span className="hidden text-xs text-zinc-400 sm:inline dark:text-zinc-500">Use the arrow keys to move between icons</span>
          {next ? (
            <Link href={`/icons/${next}${lookQuery}`} className="link" preserveScroll>
              {next} &rarr;
            </Link>
          ) : (
            <span />
          )}
        </nav>
      </div>
    </Layout>
  );
}

function Usage({ icon, state, look }: { icon: IconData; state: HaruiconState; look: IconLook }) {
  const svg = svgFor(icon, look);
  const file = look.variant === defaultVariant ? icon.name : `${icon.name}-${look.variant}`;
  const [saving, setSaving] = useState(false);

  async function png() {
    setSaving(true);
    try {
      // PNGs need a real colour; text colour falls back to near-black.
      const scale = look.size <= 64 ? 4 : 1;
      await downloadPng(`${file}-${look.size * scale}.png`, svgFor(icon, { ...look, color: look.color ?? '#18181b', size: look.size * scale }), look.size * scale);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Tabs
      label="Use this icon"
      tabs={[
        {
          id: 'react',
          label: 'React',
          content: (
            <div className="space-y-3">
              <CodeBlock code={INSTALL_REACT} />
              <CodeBlock code={reactSnippet(icon, state, look)} />
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Next.js: works in Server Components. Import{' '}
                <code className="font-mono text-[13px]">&apos;@haruicon/react/haruicon.css&apos;</code> once in your root layout.
              </p>
            </div>
          ),
        },
        {
          id: 'flutter',
          label: 'Flutter',
          content: (
            <div className="space-y-3">
              <CodeBlock code={INSTALL_FLUTTER} />
              <CodeBlock code={flutterSnippet(icon, state, look)} />
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                From the <code className="font-mono text-[13px]">haruicon</code> package.
              </p>
            </div>
          ),
        },
        {
          id: 'cli',
          label: 'CLI',
          content: (
            <div className="space-y-3">
              <CodeBlock code={cliCommand(icon.name)} />
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Coming soon: the <code className="font-mono text-[13px]">haruicon</code> CLI will copy just this icon into your project, with no package to install.
              </p>
            </div>
          ),
        },
        {
          id: 'svg',
          label: 'SVG',
          content: (
            <div className="space-y-3">
              <pre className="code max-h-56 text-xs break-all whitespace-pre-wrap">
                <code>{svg}</code>
              </pre>
              <div className="flex flex-wrap gap-2">
                <CopyButton text={svg} label="Copy SVG" />
                <button type="button" className="btn-secondary haru-group" onClick={() => downloadText(`${file}.svg`, svg)}>
                  <Haruicon name="download" size={16} trigger="group" />
                  Download .svg
                </button>
                <button type="button" className="btn-secondary haru-group" onClick={png} disabled={saving}>
                  <Haruicon name="image" size={16} trigger="group" state={saving ? 'loading' : 'idle'} />
                  Download .png
                </button>
              </div>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                A still frame at {look.size}px. {look.color ? '' : 'Lines use currentColor in the SVG.'} Sizes up to 64px export the PNG at 4x for sharp edges.
              </p>
            </div>
          ),
        },
      ]}
    />
  );
}
