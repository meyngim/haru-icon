import type { HaruiconState } from '@haruicon/react';
import { STATES } from '@/types';

interface Props {
  value: HaruiconState;
  onChange: (state: HaruiconState) => void;
  label?: string;
  className?: string;
  /** soft: small quiet chips for side panels. */
  tone?: 'default' | 'soft';
}

const SOFT =
  'rounded-md px-2 py-1 text-xs capitalize text-zinc-600 ring-1 ring-zinc-200 transition-colors hover:text-zinc-900 aria-pressed:bg-white aria-pressed:font-medium aria-pressed:text-zinc-900 aria-pressed:shadow-sm aria-pressed:ring-zinc-300 dark:text-zinc-400 dark:ring-zinc-800 dark:hover:text-zinc-100 dark:aria-pressed:bg-white/[0.08] dark:aria-pressed:text-white dark:aria-pressed:shadow-none dark:aria-pressed:ring-white/15';

/** Five buttons, one per state. Pressing the current state again replays it. */
export default function StateSwitcher({ value, onChange, label = 'State', className = '', tone = 'default' }: Props) {
  return (
    <div role="group" aria-label={label} className={`flex flex-wrap ${tone === 'soft' ? 'gap-1' : 'gap-1.5'} ${className}`}>
      {STATES.map((state) => (
        <button
          key={state}
          type="button"
          className={tone === 'soft' ? SOFT : 'chip capitalize'}
          aria-pressed={value === state}
          onClick={() => onChange(state)}
        >
          {state}
        </button>
      ))}
    </div>
  );
}
