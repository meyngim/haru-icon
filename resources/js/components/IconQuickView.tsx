import { Link } from '@inertiajs/react';
import { Haruicon, defaultVariant, type HaruiconState, type HaruiconVariant } from '@haruicon/react';
import { useState } from 'react';
import CodeBlock from '@/components/CodeBlock';
import CopyButton from '@/components/CopyButton';
import IconGlyph from '@/components/IconGlyph';
import StateSwitcher from '@/components/StateSwitcher';
import Tabs from '@/components/Tabs';
import { INSTALL_FLUTTER, INSTALL_REACT, cliCommand, componentName, downloadText, flutterSnippet, reactSnippet, svgFor, type IconLook } from '@/lib/icons';
import { VARIANT_LABEL } from '@/lib/variant';
import type { IconData } from '@/types';

interface Props {
  icon: IconData;
  variant: HaruiconVariant;
  accent: string;
  strokeWidth: number;
  /** State the page shows; the panel starts there. */
  state: HaruiconState;
  /** Link at the bottom, to the icon's own page. Left out for drafts, which have no page yet. */
  detailHref?: string;
  /** Text of the link at the bottom. */
  detailLabel?: string;
  onClose: () => void;
}

/** A picked icon, large, with its states and ready-to-copy code, without leaving the grid. */
export default function IconQuickView({ icon, variant, accent, strokeWidth, state: pageState, detailHref, detailLabel = 'Colours, sizes, PNG and every style', onClose }: Props) {
  const [state, setState] = useState<HaruiconState>(pageState);
  const [replay, setReplay] = useState(0);
  const look: IconLook = { color: null, accent, strokeWidth, size: 24, variant };
  const svg = svgFor(icon, look);
  const file = variant === defaultVariant ? icon.name : `${icon.name}-${variant}`;

  function pick(next: HaruiconState) {
    setState(next);
    setReplay((n) => n + 1);
  }

  return (
    <section aria-labelledby="quick-title" className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="quick-title" className="truncate font-mono text-lg font-semibold">
            {icon.name}
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {icon.group} &middot; {VARIANT_LABEL[variant]} &middot; <span className="font-mono">{componentName(icon.name)}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="haru-group -mt-1 -mr-1 rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          aria-label="Close"
          title="Close (Esc)"
        >
          <Haruicon name="close" size={18} variant="outline" trigger="group" />
        </button>
      </div>

      <div className="flex items-center gap-4">
        <button
          type="button"
          className="haru-group grid size-28 shrink-0 place-items-center rounded-xl bg-zinc-50 dark:bg-zinc-800/60"
          onClick={() => setReplay((n) => n + 1)}
          aria-label="Replay"
          title="Replay"
        >
          <IconGlyph key={replay} icon={icon} state={state} size={72} strokeWidth={strokeWidth} variant={variant} accent={accent} trigger="group" />
        </button>
        <StateSwitcher value={state} onChange={pick} label="Preview state" className="text-xs" />
      </div>

      <Tabs
        label="Code"
        tabs={[
          {
            id: 'react',
            label: 'React',
            content: (
              <div className="space-y-2">
                <CodeBlock code={INSTALL_REACT} />
                <CodeBlock code={reactSnippet(icon, state, look)} />
              </div>
            ),
          },
          {
            id: 'flutter',
            label: 'Flutter',
            content: (
              <div className="space-y-2">
                <CodeBlock code={INSTALL_FLUTTER} />
                <CodeBlock code={flutterSnippet(icon, state, look)} />
              </div>
            ),
          },
          {
            id: 'cli',
            label: 'CLI',
            content: (
              <div className="space-y-2">
                <CodeBlock code={cliCommand(icon.name)} />
                <p className="text-xs text-zinc-500 dark:text-zinc-400">Coming soon: the <code className="font-mono">haruicon</code> CLI will copy just this icon into your project.</p>
              </div>
            ),
          },
          {
            id: 'svg',
            label: 'SVG',
            content: (
              <div className="flex flex-wrap gap-2">
                <CopyButton text={svg} label="Copy SVG" />
                <button type="button" className="btn-secondary haru-group" onClick={() => downloadText(`${file}.svg`, svg)}>
                  <Haruicon name="download" size={16} trigger="group" />
                  {`${file}.svg`}
                </button>
              </div>
            ),
          },
        ]}
      />

      {detailHref ? (
        <Link href={detailHref} className="link inline-flex items-center gap-1 text-sm">
          {detailLabel}
          <Haruicon name="arrow-right" size={16} variant="outline" trigger="none" />
        </Link>
      ) : (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">Draft: not on the site yet, so it has no page of its own.</p>
      )}
    </section>
  );
}
