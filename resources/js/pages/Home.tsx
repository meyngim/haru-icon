import { Head, Link, router } from '@inertiajs/react';
import { Haruicon, defaultVariant, variants, type HaruiconState, type IconName } from '@haruicon/react';
import { useEffect, useState, type CSSProperties, type FormEvent } from 'react';
import CodeBlock from '@/components/CodeBlock';
import IconGlyph from '@/components/IconGlyph';
import VariantSwitcher from '@/components/VariantSwitcher';
import { VARIANT_LABEL, VARIANT_NOTE, readVariant, useVariant } from '@/lib/variant';
import Layout from '@/components/Layout';
import StateSwitcher from '@/components/StateSwitcher';
import { STATE_NOTES, type IconData } from '@/types';

interface Props {
  icons: IconData[];
}

/** The order the wall plays through on its own. */
const TOUR: HaruiconState[] = ['active', 'loading', 'success', 'error', 'idle'];
const TOUR_MS = 2400;

const steps: Array<{ icon: IconName; title: string; text: string; code: string }> = [
  {
    icon: 'search',
    title: '1. Pick an icon',
    text: 'Browse, set the colour and stroke, and copy the component.',
    code: "import { SaveIcon } from '@haruicon/react';",
  },
  {
    icon: 'refresh',
    title: '2. Give it a state',
    text: 'Pass what is happening right now. The icon plays the matching motion.',
    code: "<SaveIcon state={saving ? 'loading' : 'success'} />",
  },
  {
    icon: 'check',
    title: '3. It plays once and settles',
    text: 'No timers to clean up. Loading loops until the state changes.',
    code: "@import '@haruicon/react/haruicon.css';",
  },
];

/** The icons each style card shows. */
const SAMPLE: IconName[] = ['bell', 'heart', 'folder', 'camera', 'check', 'user'];

const features: Array<{ icon: IconName; title: string; text: string }> = [
  { icon: 'settings', title: 'Pure CSS motion', text: 'No animation runtime. Works in Server Components and respects reduced motion.' },
  { icon: 'share', title: 'Everywhere you ship', text: 'React, Next.js, Flutter, plain SVG and video, all from one source.' },
  { icon: 'heart', title: 'Free to use', text: 'MIT code and CC0 artwork, in any project, with no attribution needed.' },
];

export default function Home({ icons }: Props) {
  const [state, setState] = useState<HaruiconState>('active');
  const [replay, setReplay] = useState(0);
  const [touring, setTouring] = useState(true);
  const [initialVariant] = useState(() => readVariant(new URLSearchParams()));
  // The home wall has no stroke control, so the stroke follows the style.
  const [variant, setVariant] = useVariant(initialVariant, 0, () => {});
  const [query, setQuery] = useState('');
  const styleQuery = variant === defaultVariant ? '' : `?style=${variant}`;

  function searchIcons(e: FormEvent) {
    e.preventDefault();
    const q = query.trim();
    router.visit(`/icons${q ? `?q=${encodeURIComponent(q)}` : ''}`);
  }

  // Walk through the states until someone picks one.
  useEffect(() => {
    if (!touring) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      setState((s) => TOUR[(TOUR.indexOf(s) + 1) % TOUR.length]);
      setReplay((n) => n + 1);
    }, TOUR_MS);
    return () => window.clearInterval(id);
  }, [touring]);

  function pick(next: HaruiconState) {
    setTouring(false);
    setState(next);
    setReplay((n) => n + 1);
  }

  return (
    <Layout>
      <Head title="Animated state icons" />

      <section className="container-page pt-20 pb-14 sm:pt-28">
        <div className="max-w-3xl">
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
            Icons that show what&rsquo;s happening.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-zinc-600 dark:text-zinc-400">
            {icons.length} icons that animate idle, active, loading, success and error, then settle. Six styles,
            from the signal dot to glass. Ship them to React, Next.js, Flutter and video.
          </p>
          <form onSubmit={searchIcons} role="search" className="mt-8 flex max-w-xl gap-2">
            <label htmlFor="home-search" className="sr-only">
              Search icons
            </label>
            <div className="relative flex-1">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-zinc-400">
                <Haruicon name="search" size={18} variant="outline" trigger="none" />
              </span>
              <input
                id="home-search"
                type="search"
                className="field h-11 pl-10 text-base"
                placeholder={`Search ${icons.length} icons`}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                autoComplete="off"
              />
            </div>
            <button type="submit" className="btn-primary h-11">
              {query.trim() ? 'Search' : 'Browse all'}
            </button>
          </form>
          <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
            <a href="#styles" className="link">
              See the styles
            </a>{' '}
            &middot;{' '}
            <a href="#how" className="link">
              How it works
            </a>
          </p>
        </div>
      </section>

      <section className="container-page pb-20" aria-labelledby="demo-heading">
        <div className="card p-5 sm:p-8">
          <div>
            <h2 id="demo-heading" className="font-medium">
              <span className="capitalize">{state}</span>
              <span className="font-normal text-zinc-500 dark:text-zinc-400"> &middot; {STATE_NOTES[state]}</span>
            </h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400" aria-live="off">
              {touring ? 'Playing every state. Pick one to stop.' : (
                <button type="button" className="link" onClick={() => setTouring(true)}>
                  Play every state again
                </button>
              )}
            </p>
          </div>
          <div className="mt-5 grid gap-3 border-y border-zinc-200 py-4 sm:grid-cols-[4rem_1fr] sm:items-center dark:border-zinc-800">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Style</span>
            <VariantSwitcher value={variant} onChange={setVariant} scroll />
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">State</span>
            <StateSwitcher value={state} onChange={pick} label="Demo state" />
          </div>
          <ul className="haru-wave mt-8 grid grid-cols-5 gap-x-2 gap-y-6 sm:grid-cols-8 lg:grid-cols-10">
            {icons.map((icon, i) => (
              <li key={icon.name} style={{ '--wave': `${(i % 10) * 35 + Math.floor(i / 10) * 35}ms` } as CSSProperties}>
                <Link
                  href={`/icons/${icon.name}${styleQuery}`}
                  className="flex flex-col items-center gap-2 rounded-lg py-2 text-zinc-800 hover:bg-zinc-50 dark:text-zinc-200 dark:hover:bg-zinc-800/60"
                  title={icon.name}
                >
                  <IconGlyph key={`${icon.name}-${replay}`} icon={icon} state={state} size={32} variant={variant} trigger="none" />
                  <span className="hidden w-full truncate px-1 text-center text-[11px] text-zinc-500 sm:block dark:text-zinc-400">{icon.name}</span>
                  <span className="sr-only sm:hidden">{icon.name}</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-6 text-center">
            <Link href={`/icons${styleQuery}`} className="link inline-flex items-center gap-1 text-sm">
              Browse and copy all {icons.length} icons
              <Haruicon name="arrow-right" size={16} variant="outline" trigger="none" />
            </Link>
          </div>
        </div>
      </section>

      <section id="styles" className="container-page scroll-mt-8 pb-20" aria-labelledby="styles-heading">
        <h2 id="styles-heading" className="text-2xl font-semibold tracking-tight">
          One name, six styles
        </h2>
        <p className="mt-2 max-w-2xl text-zinc-600 dark:text-zinc-400">
          Every icon comes in every style. Dot keeps the accent signal dot that shows the state; the others show the whole
          drawing. Switch with one prop: <code className="font-mono text-sm">{'variant="glass"'}</code>.
        </p>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {variants.map((v) => (
            <li key={v}>
              <Link
                href={`/icons${v === defaultVariant ? '' : `?style=${v}`}`}
                onClick={() => setVariant(v)}
                className="haru-group card flex h-full flex-col p-5 transition-colors hover:border-zinc-400 dark:hover:border-zinc-600"
              >
                <span className="flex flex-wrap gap-3">
                  {SAMPLE.map((name) => (
                    <Haruicon key={name} name={name} size={28} variant={v} trigger="group" />
                  ))}
                </span>
                <span className="mt-4 font-medium">
                  {VARIANT_LABEL[v]}
                  {v === defaultVariant ? <span className="ml-2 text-xs font-normal text-zinc-500">Default</span> : null}
                </span>
                <span className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{VARIANT_NOTE[v]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section id="how" className="container-page scroll-mt-8 pb-20" aria-labelledby="how-heading">
        <h2 id="how-heading" className="text-2xl font-semibold tracking-tight">
          How it works
        </h2>
        <ol className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {steps.map((s) => (
            <li key={s.title} className="haru-group card flex flex-col p-6">
              <Haruicon name={s.icon} size={28} trigger="group" />
              <h3 className="mt-4 font-medium">{s.title}</h3>
              <p className="mt-1.5 mb-4 text-sm text-zinc-600 dark:text-zinc-400">{s.text}</p>
              <pre className="code mt-auto pt-4 text-xs break-words whitespace-pre-wrap">
                <code>{s.code}</code>
              </pre>
            </li>
          ))}
        </ol>
      </section>

      <section className="container-page grid gap-10 pb-20 sm:grid-cols-3">
        {features.map((f) => (
          <div key={f.title} className="haru-group">
            <Haruicon name={f.icon} size={28} trigger="group" />
            <h3 className="mt-4 font-medium">{f.title}</h3>
            <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">{f.text}</p>
          </div>
        ))}
      </section>

      <section className="container-page pb-24" aria-labelledby="install-heading">
        <div className="max-w-xl">
          <div className="flex items-center gap-3">
            <h2 id="install-heading" className="text-lg font-semibold">
              Install
            </h2>
            <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
              Coming soon to npm
            </span>
          </div>
          <div className="mt-4">
            <CodeBlock code="npm i @haruicon/react" />
          </div>
          <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">
            Until then, copy any icon as SVG or PNG from its page.
          </p>
        </div>
      </section>
    </Layout>
  );
}
