import { Head, Link, usePage } from '@inertiajs/react';
import { Haruicon, type HaruiconState } from '@haruicon/react';
import { useState } from 'react';
import CodeBlock from '@/components/CodeBlock';
import CopyButton from '@/components/CopyButton';
import IconGlyph from '@/components/IconGlyph';
import Layout from '@/components/Layout';
import StateSwitcher from '@/components/StateSwitcher';
import Tabs from '@/components/Tabs';
import { componentName, downloadText, flutterName, svgFor } from '@/lib/icons';
import { isDrawable, type DrawableIcon, type IconData } from '@/types';

interface Props {
  icon: IconData;
  prev: string | null;
  next: string | null;
}

export default function IconShow({ icon, prev, next }: Props) {
  const [state, setState] = useState<HaruiconState>('idle');
  const [replay, setReplay] = useState(0);

  function pick(nextState: HaruiconState) {
    setState(nextState);
    setReplay((n) => n + 1);
  }

  return (
    <Layout>
      <Head title={icon.name} />

      <div className="container-page py-10">
        <Link href="/icons" className="haru-group inline-flex items-center gap-1.5 text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100">
          <span className="inline-flex -scale-x-100">
            <Haruicon name="arrow-right" size={16} trigger="group" />
          </span>
          All icons
        </Link>

        <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <section aria-label="Preview">
            <div className="card flex aspect-square max-h-96 w-full items-center justify-center">
              {isDrawable(icon) ? (
                <IconGlyph key={replay} icon={icon} state={state} size={96} trigger="hover" title={icon.name} />
              ) : (
                <span className="text-zinc-300 dark:text-zinc-700">
                  <Haruicon name="lock" size={96} title="Locked" />
                </span>
              )}
            </div>
            {isDrawable(icon) ? (
              <StateSwitcher value={state} onChange={pick} label="Preview state" className="mt-4" />
            ) : null}
          </section>

          <section>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-mono text-3xl font-semibold tracking-tight">{icon.name}</h1>
              {icon.earlyAccess ? (
                <span className="rounded-full bg-zinc-900 px-2.5 py-0.5 text-xs font-medium text-white dark:bg-zinc-100 dark:text-zinc-900">
                  Early access
                </span>
              ) : null}
            </div>
            <dl className="mt-5 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              <dt className="text-zinc-500 dark:text-zinc-400">Group</dt>
              <dd>{icon.group}</dd>
              <dt className="text-zinc-500 dark:text-zinc-400">Gesture</dt>
              <dd className="capitalize">{icon.gesture}</dd>
              <dt className="text-zinc-500 dark:text-zinc-400">Drawn for</dt>
              <dd>{icon.hint}</dd>
            </dl>

            <div className="mt-8">{isDrawable(icon) ? <Usage icon={icon} /> : <UpgradePanel />}</div>
          </section>
        </div>

        <nav aria-label="Other icons" className="mt-14 flex items-center justify-between border-t border-zinc-200 pt-6 text-sm dark:border-zinc-800">
          {prev ? (
            <Link href={`/icons/${prev}`} className="link" preserveScroll>
              &larr; {prev}
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link href={`/icons/${next}`} className="link" preserveScroll>
              {next} &rarr;
            </Link>
          ) : null}
        </nav>
      </div>
    </Layout>
  );
}

function Usage({ icon }: { icon: DrawableIcon }) {
  const component = componentName(icon.name);
  const svg = svgFor(icon);

  const react = `import { ${component} } from '@haruicon/react';\n\n<${component} state="active" />`;
  const flutter = `import 'package:haruicon/haruicon.dart';\n\nHaruiconIcon(Haruicon.${flutterName(icon.name)}, state: HaruiconState.active)`;

  return (
    <Tabs
      label="Use this icon"
      tabs={[
        {
          id: 'react',
          label: 'React',
          content: (
            <div className="space-y-3">
              <CodeBlock code={react} />
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Next.js: works in Server Components. Import{' '}
                <code className="font-mono text-[13px]">&apos;@haruicon/react/haruicon.css&apos;</code> once in your
                root layout.
              </p>
            </div>
          ),
        },
        {
          id: 'flutter',
          label: 'Flutter',
          content: (
            <div className="space-y-3">
              <CodeBlock code={flutter} />
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                From the <code className="font-mono text-[13px]">haruicon</code> package.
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
                <button
                  type="button"
                  className="btn-secondary haru-group"
                  onClick={() => downloadText(`${icon.name}.svg`, svg)}
                >
                  <Haruicon name="download" size={16} trigger="group" />
                  Download .svg
                </button>
              </div>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">A still frame. Lines use currentColor.</p>
            </div>
          ),
        },
      ]}
    />
  );
}

function UpgradePanel() {
  const { auth } = usePage().props;

  return (
    <div className="card haru-group p-6">
      <div className="flex items-start gap-4">
        <Haruicon name="lock" size={28} trigger="group" />
        <div>
          <h2 className="font-semibold">This icon is in early access</h2>
          <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">
            Early access members get new icons weeks before release. It becomes free for everyone after a few weeks.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/pricing" className="btn-primary">
              See early access
            </Link>
            {auth.user ? null : (
              <Link href="/login" className="btn-secondary">
                Log in
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
