import type { HaruiconState, HaruiconVariant } from '@haruicon/react';
import { memo, useEffect, useRef, type MouseEvent } from 'react';
import IconGlyph from '@/components/IconGlyph';
import type { IconData } from '@/types';

interface Props {
  icon: IconData;
  picked: boolean;
  onPick: (name: string) => void;
  state: HaruiconState;
  /** Changes when the state should play again. */
  replay: number;
  size: number;
  stroke: number;
  variant: HaruiconVariant;
  accent: string;
  showDraft: boolean;
  /** Deleted: the tile turns into one undo button in the same place. */
  gone?: boolean;
  /** The site needs this icon, so its x only says why. */
  locked?: boolean;
  /** Given only where icons can be deleted (local review). */
  onDelete?: (name: string) => void;
  onRestore?: (name: string) => void;
}

/** One icon in the grid. In local review it has an x that deletes it; the empty place undoes that. */
export default memo(function IconTile({ icon, picked, onPick, state, replay, size, stroke, variant, accent, showDraft, gone = false, locked = false, onDelete, onRestore }: Props) {
  const ref = useRef<HTMLLIElement>(null);
  // Deleting swaps the buttons: keep the keyboard's place on the tile.
  const refocus = useRef(false);
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    ref.current?.querySelector('button')?.focus({ preventScroll: true });
  }, [gone]);

  /** The second click of a double click must not undo the first. */
  function once(e: MouseEvent, act: () => void) {
    if (e.detail > 1) return;
    refocus.current = !!ref.current?.contains(document.activeElement);
    act();
  }

  if (gone) {
    return (
      <li ref={ref}>
        <button
          type="button"
          onClick={(e) => once(e, () => onRestore?.(icon.name))}
          aria-label={`Undo: bring back ${icon.name}`}
          title={`${icon.name} is deleted. Click to bring it back.`}
          className="group/tile relative grid aspect-square w-full place-items-center rounded-xl border border-dashed border-zinc-300 text-zinc-500 transition-colors hover:border-zinc-500 hover:text-zinc-900 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-zinc-500 dark:hover:text-zinc-100"
        >
          <span className="-translate-y-2 opacity-25 transition-opacity group-hover/tile:opacity-60" aria-hidden>
            <IconGlyph icon={icon} size={Math.min(size, 32)} strokeWidth={stroke} variant={variant} trigger="none" accent={accent} />
          </span>
          <span className="absolute inset-x-0 bottom-1.5 text-center text-[11px] leading-4 font-medium">Undo</span>
        </button>
      </li>
    );
  }

  return (
    <li ref={ref} className="group/tile relative">
      <button
        type="button"
        onClick={() => onPick(icon.name)}
        onKeyDown={(e) => {
          if (!onDelete || (e.key !== 'Delete' && e.key !== 'Backspace') || e.repeat) return;
          e.preventDefault();
          refocus.current = !locked;
          onDelete(icon.name);
        }}
        aria-pressed={picked}
        aria-label={icon.name}
        aria-keyshortcuts={onDelete ? 'Delete' : undefined}
        title={icon.name}
        className="haru-group relative grid aspect-square w-full place-items-center rounded-xl border border-zinc-200 bg-white transition-colors hover:border-zinc-400 aria-pressed:border-accent aria-pressed:ring-2 aria-pressed:ring-accent/25 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-600"
      >
        <IconGlyph key={replay} icon={icon} state={state} size={size} strokeWidth={stroke} variant={variant} trigger="group" accent={accent} />
        {showDraft ? <span className="absolute top-1.5 left-1.5 rounded px-1 text-[9px] leading-4 font-medium tracking-wide text-zinc-400 uppercase ring-1 ring-zinc-200 dark:text-zinc-500 dark:ring-zinc-700">draft</span> : null}
      </button>
      {onDelete ? (
        <button
          type="button"
          onClick={(e) => once(e, () => onDelete(icon.name))}
          aria-disabled={locked || undefined}
          aria-label={`Delete ${icon.name}`}
          title={locked ? `${icon.name} is used by the site itself, so it can’t be deleted here` : `Delete ${icon.name}`}
          className="absolute top-0.5 right-0.5 grid size-6 place-items-center rounded-lg text-zinc-400 transition-colors group-hover/tile:text-zinc-600 hover:bg-red-600 hover:text-white focus-visible:bg-red-600 focus-visible:text-white aria-disabled:cursor-not-allowed aria-disabled:opacity-35 aria-disabled:hover:bg-transparent aria-disabled:hover:text-zinc-500 aria-disabled:focus-visible:bg-transparent aria-disabled:focus-visible:text-zinc-500 dark:text-zinc-500 dark:group-hover/tile:text-zinc-300 dark:hover:text-white"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden>
            <path d="M5 5l14 14M19 5L5 19" />
          </svg>
        </button>
      ) : null}
    </li>
  );
});
