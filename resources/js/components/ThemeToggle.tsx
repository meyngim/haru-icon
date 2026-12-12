import { Haruicon } from '@haruicon/react';
import { useEffect, useState } from 'react';

function currentlyDark(): boolean {
  return typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
}

/** Switches between light and dark, and remembers the choice. */
export default function ThemeToggle() {
  const [dark, setDark] = useState(currentlyDark);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
  }, [dark]);

  function toggle() {
    const next = !dark;
    setDark(next);
    try {
      localStorage.setItem('theme', next ? 'dark' : 'light');
    } catch {
      // Storage can be blocked; the theme still changes for this visit.
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className="haru-group inline-flex items-center gap-1.5 rounded-lg px-1.5 py-1.5 text-sm sm:px-2 text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
      aria-pressed={dark}
      title={dark ? 'Switch to light theme' : 'Switch to dark theme'}
    >
      <Haruicon name="eye" size={18} trigger="group" state={dark ? 'active' : 'idle'} />
      <span className="sr-only sm:not-sr-only">{dark ? 'Dark' : 'Light'}</span>
    </button>
  );
}
