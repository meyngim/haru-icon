import type { HaruiconState } from '@haruicon/react';
import { STATES } from '@/types';

interface Props {
  value: HaruiconState;
  onChange: (state: HaruiconState) => void;
  label?: string;
  className?: string;
}

/** Five buttons, one per state. Pressing the current state again replays it. */
export default function StateSwitcher({ value, onChange, label = 'State', className = '' }: Props) {
  return (
    <div role="group" aria-label={label} className={`flex flex-wrap gap-1.5 ${className}`}>
      {STATES.map((state) => (
        <button
          key={state}
          type="button"
          className="chip capitalize"
          aria-pressed={value === state}
          onClick={() => onChange(state)}
        >
          {state}
        </button>
      ))}
    </div>
  );
}
