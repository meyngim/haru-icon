import { Head, Link } from '@inertiajs/react';
import { Haruicon, type IconName, type HaruiconState } from '@haruicon/react';
import { useState } from 'react';
import CodeBlock from '@/components/CodeBlock';
import Layout from '@/components/Layout';
import StateSwitcher from '@/components/StateSwitcher';

const demo: IconName[] = ['check', 'bell', 'download', 'heart', 'loader', 'send'];

const features = [
  { icon: 'refresh' as IconName, title: 'Five states', text: 'Idle, active, loading, success and error. Each one moves, then settles.' },
  { icon: 'settings' as IconName, title: 'Pure CSS motion', text: 'No animation runtime. Works in Server Components and respects reduced motion.' },
  { icon: 'share' as IconName, title: 'Everywhere you ship', text: 'React, Next.js, Flutter, plain SVG and video, all from one source.' },
];

interface Props {
  iconCount: number;
}

export default function Home({ iconCount }: Props) {
  const [state, setState] = useState<HaruiconState>('active');
  const [replay, setReplay] = useState(0);

  function pick(next: HaruiconState) {
    setState(next);
    setReplay((n) => n + 1);
  }

  return (
    <Layout>
      <Head title="Animated state icons" />

      <section className="container-page pt-20 pb-16 sm:pt-28">
        <div className="max-w-3xl">
          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
            Icons that show what&rsquo;s happening.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-zinc-600 dark:text-zinc-400">
            State icons that animate idle, active, loading, success and error, then settle. Ship them to React,
            Next.js, Flutter and video.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/icons" className="btn-primary haru-group">
              <Haruicon name="search" size={18} trigger="group" accent="currentColor" />
              Browse {iconCount > 0 ? `${iconCount} icons` : 'icons'}
            </Link>
            <Link href="/pricing" className="btn-secondary">
              Pricing
            </Link>
          </div>
        </div>
      </section>

      <section className="container-page pb-16" aria-labelledby="demo-heading">
        <div className="card p-6 sm:p-10">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 id="demo-heading" className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
              Try a state
            </h2>
            <StateSwitcher value={state} onChange={pick} label="Demo state" />
          </div>
          <ul className="mt-10 grid grid-cols-3 gap-y-10 sm:grid-cols-6">
            {demo.map((name) => (
              <li key={name} className="flex flex-col items-center gap-3">
                <Haruicon key={`${name}-${replay}`} name={name} state={state} size={44} title={name} />
                <span className="text-xs text-zinc-500 dark:text-zinc-400">{name}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="container-page grid gap-10 pb-16 sm:grid-cols-3">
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
            Until then, copy any icon as SVG from its page.
          </p>
        </div>
      </section>
    </Layout>
  );
}
