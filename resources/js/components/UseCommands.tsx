import { useState } from 'react';
import CopyButton from '@/components/CopyButton';
import { INSTALL_REACT, cliCommand, importLine } from '@/lib/icons';

type How = 'react' | 'cli';
const KEY = 'haruicon.how';

function readHow(): How {
  try {
    return window.localStorage.getItem(KEY) === 'cli' ? 'cli' : 'react';
  } catch {
    return 'react';
  }
}

/** One command line with its own copy button. */
function Line({ text, label }: { text: string; label: string }) {
  return (
    <div className="flex items-start gap-2">
      <code className="min-w-0 flex-1 py-0.5 font-mono text-xs break-words text-zinc-700 select-all dark:text-zinc-300">{text}</code>
      <CopyButton
        text={text}
        label={label}
        iconOnly
        className="-my-0.5 shrink-0 rounded-md p-1 text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-700 dark:hover:text-zinc-100"
      />
    </div>
  );
}

/**
 * How to use one icon: the React package (install once, then import), or the planned CLI
 * that copies just this icon into a project. The choice is remembered.
 */
export default function UseCommands({ name }: { name: string }) {
  const [how, setHowState] = useState<How>(readHow);
  function setHow(next: How) {
    setHowState(next);
    try {
      window.localStorage.setItem(KEY, next);
    } catch {
      // Not remembered, still applied.
    }
  }

  return (
    <div className="rounded-lg bg-zinc-50 px-2.5 pt-1.5 pb-2 dark:bg-zinc-800/60">
      <div role="tablist" aria-label="How to use it" className="mb-1 flex items-center gap-3 text-[11px] font-medium">
        {(
          [
            ['react', 'React'],
            ['cli', 'CLI'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={how === id}
            onClick={() => setHow(id)}
            className="flex items-center gap-1 border-b border-transparent py-0.5 text-zinc-500 hover:text-zinc-900 aria-selected:border-accent aria-selected:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 dark:aria-selected:text-zinc-100"
          >
            {label}
            {id === 'cli' ? <span className="rounded bg-accent/15 px-1 text-[9px] leading-4 tracking-wide text-accent-ink uppercase dark:text-accent-soft">Soon</span> : null}
          </button>
        ))}
        <span className="ml-auto hidden truncate text-[11px] font-normal text-zinc-400 @lg:block dark:text-zinc-500">
          {how === 'react' ? 'Install once, then import' : 'Copies just this icon into your project'}
        </span>
      </div>
      {how === 'react' ? (
        <div className="space-y-0.5">
          <Line text={INSTALL_REACT} label="Copy install command" />
          <Line text={importLine(name)} label="Copy import" />
        </div>
      ) : (
        <Line text={cliCommand(name)} label="Copy CLI command" />
      )}
    </div>
  );
}
