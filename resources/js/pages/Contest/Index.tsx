import { Head, Link, router } from '@inertiajs/react';
import { createElement, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import CopyButton from '@/components/CopyButton';
import Layout from '@/components/Layout';
import { ACCENT } from '@/lib/icons';

/** One shape of a contest drawing, already rebuilt from the allowlist on the server. */
interface Shape {
  tag: 'path' | 'line' | 'polyline' | 'polygon' | 'circle' | 'ellipse' | 'rect';
  attrs: Record<string, string>;
}

interface Entry {
  shapes: Shape[];
  /** The artwork checker's notes. Shown on the tile; they never block an entry. */
  notes: string[];
}

interface Entrant {
  slug: string;
  name: string;
  entries: Record<string, Entry>;
}

interface ContestIcon {
  name: string;
  group: string;
}

interface AnswerResult {
  entrant: string;
  found: number;
  saved: string[];
  replaced: string[];
  unknown: string[];
  invalid: { name: string; reason: string }[];
  missing: string[];
  repeated: string[];
  confirm: string[];
}

interface Props {
  prompt: string;
  seed: string;
  icons: ContestIcon[];
  entrants: Entrant[];
  scores: { stars: Record<string, Record<string, number>>; best: Record<string, string> };
  result: AnswerResult | null;
}

type View = 'model' | 'icon';
const SIZES = [16, 24, 48, 96] as const;
type Size = (typeof SIZES)[number];

interface Prefs {
  view: View;
  size: Size;
  dot: boolean;
  hidden: boolean;
}

const PREFS_KEY = 'haruicon.contest';
const DEFAULT_PREFS: Prefs = { view: 'model', size: 48, dot: true, hidden: false };
const KEEP = { preserveScroll: true, preserveState: true } as const;

function readPrefs(): Prefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const saved = JSON.parse(window.localStorage.getItem(PREFS_KEY) ?? '{}') as Partial<Prefs>;
    return {
      view: saved.view === 'icon' ? 'icon' : 'model',
      size: SIZES.includes(saved.size as Size) ? (saved.size as Size) : DEFAULT_PREFS.size,
      dot: saved.dot !== false,
      hidden: saved.hidden === true,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

/** A small stable hash, so the hidden order is shuffled but the same on every visit. */
function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** A contest drawing, built from its clean shapes with React elements: no raw markup is ever rendered. */
function Drawing({ shapes, size, dot }: { shapes: Shape[]; size: number; dot: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      className="block shrink-0"
    >
      {shapes.map(({ tag, attrs }, i) => {
        const { id, ...geometry } = attrs;
        if (id === 'dot') return dot ? createElement('circle', { key: i, ...geometry, fill: ACCENT, stroke: 'none' }) : null;
        return createElement(tag, { key: i, ...geometry });
      })}
    </svg>
  );
}

function Stars({ value, onChange, label }: { value: number; onChange: (stars: number) => void; label: string }) {
  return (
    <div role="group" aria-label={`Stars for ${label}`} className="flex items-center">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          aria-pressed={value === n}
          title={value === n ? 'Clear stars' : `${n} star${n > 1 ? 's' : ''}`}
          onClick={() => onChange(value === n ? 0 : n)}
          className={`rounded p-0.5 transition-colors ${n <= value ? 'text-amber-500 dark:text-amber-400' : 'text-zinc-300 hover:text-zinc-400 dark:text-zinc-700 dark:hover:text-zinc-500'}`}
        >
          <svg viewBox="0 0 24 24" width={14} height={14} aria-hidden fill="currentColor">
            <path d="M12 3.2 L14.6 8.6 L20.5 9.3 L16.2 13.4 L17.3 19.3 L12 16.4 L6.7 19.3 L7.8 13.4 L3.5 9.3 L9.4 8.6 Z" />
          </svg>
        </button>
      ))}
    </div>
  );
}

/** One drawing: the icon on a quiet tile, its name, stars, and any checker notes. */
function Tile({
  icon,
  entry,
  size,
  dot,
  stars,
  onStars,
  onRemove,
  best,
  onBest,
}: {
  icon: string;
  entry?: Entry;
  size: Size;
  dot: boolean;
  stars: number;
  onStars: (stars: number) => void;
  onRemove?: () => void;
  best?: boolean;
  onBest?: () => void;
}) {
  const pad = size >= 48 ? 'p-5' : 'p-3';
  return (
    <div
      className={`group relative flex flex-col items-center gap-2 rounded-xl border bg-white px-2 pt-2 pb-2 dark:bg-zinc-900 ${
        best ? 'border-accent ring-2 ring-accent/40' : 'border-zinc-200 dark:border-zinc-800'
      }`}
    >
      <div className={`flex w-full items-center justify-center rounded-lg ${pad} ${entry ? 'text-zinc-900 dark:text-zinc-100' : 'border border-dashed border-zinc-300 dark:border-zinc-700'}`} style={{ minHeight: size + 24 }}>
        {entry ? <Drawing shapes={entry.shapes} size={size} dot={dot} /> : <span className="text-[11px] text-zinc-400 dark:text-zinc-600">not in</span>}
      </div>
      <div className="flex w-full items-center justify-between gap-1">
        <span className="truncate text-xs text-zinc-600 dark:text-zinc-400" title={icon}>
          {icon}
        </span>
        {entry && entry.notes.length ? (
          <span
            className="shrink-0 cursor-help rounded-full bg-amber-100 px-1.5 text-[10px] leading-4 font-medium text-amber-800 tabular-nums dark:bg-amber-400/15 dark:text-amber-300"
            title={entry.notes.join('\n')}
            aria-label={`${entry.notes.length} checker notes: ${entry.notes.join('; ')}`}
          >
            {entry.notes.length} note{entry.notes.length > 1 ? 's' : ''}
          </span>
        ) : null}
      </div>
      {/* The row is kept on empty tiles too, so every tile in a grid is the same height. */}
      {entry ? (
        <div className="flex h-6 w-full items-center justify-between">
          <Stars value={stars} onChange={onStars} label={icon} />
          {onBest ? (
            <button
              type="button"
              aria-pressed={best}
              onClick={onBest}
              className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium ${best ? 'bg-accent-ink text-white dark:bg-accent-soft dark:text-zinc-950' : 'text-zinc-500 ring-1 ring-zinc-200 hover:text-zinc-900 dark:text-zinc-400 dark:ring-zinc-700 dark:hover:text-zinc-100'}`}
            >
              Best
            </button>
          ) : null}
        </div>
      ) : (
        <div className="h-6" aria-hidden />
      )}
      {entry && onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${icon}`}
          title="Remove this drawing"
          className="absolute top-1 right-1 rounded-md px-1.5 text-xs text-zinc-400 opacity-0 group-hover:opacity-100 hover:bg-zinc-100 hover:text-zinc-900 focus-visible:opacity-100 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          ×
        </button>
      ) : null}
    </div>
  );
}

function Toggle({ on, onChange, children }: { on: boolean; onChange: (on: boolean) => void; children: ReactNode }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="inline-flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
      <span className={`relative h-5 w-9 rounded-full transition-colors ${on ? 'bg-accent-ink dark:bg-accent-soft' : 'bg-zinc-300 dark:bg-zinc-700'}`}>
        <span className={`absolute top-0.5 size-4 rounded-full bg-white shadow transition-all ${on ? 'left-[18px]' : 'left-0.5'}`} />
      </span>
      {children}
    </button>
  );
}

function Segmented<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-lg bg-zinc-100 p-0.5 dark:bg-zinc-800/70">
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className="rounded-md px-2.5 py-1 text-sm text-zinc-600 tabular-nums hover:text-zinc-900 aria-pressed:bg-white aria-pressed:font-medium aria-pressed:text-zinc-900 aria-pressed:shadow-sm dark:text-zinc-400 dark:hover:text-zinc-100 dark:aria-pressed:bg-zinc-950 dark:aria-pressed:text-white"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function names(list: string[]): string {
  return list.join(', ');
}

/** What a pasted answer gave, and the replace prompt when some icons were already in. */
function ResultNote({ result, onReplace }: { result: AnswerResult; onReplace: () => void }) {
  const rows: { label: string; text: string; tone: string }[] = [];
  if (result.saved.length) rows.push({ label: 'Saved', text: names(result.saved), tone: 'text-emerald-700 dark:text-emerald-400' });
  if (result.replaced.length) rows.push({ label: 'Replaced', text: names(result.replaced), tone: 'text-emerald-700 dark:text-emerald-400' });
  if (result.repeated.length) rows.push({ label: 'Twice in the paste (kept the later one)', text: names(result.repeated), tone: 'text-amber-700 dark:text-amber-400' });
  if (result.unknown.length) rows.push({ label: 'Unknown names', text: names(result.unknown), tone: 'text-amber-700 dark:text-amber-400' });
  if (result.invalid.length) rows.push({ label: 'Invalid', text: result.invalid.map((i) => `${i.name} (${i.reason})`).join(', '), tone: 'text-red-700 dark:text-red-400' });
  if (result.missing.length) rows.push({ label: `Still missing (${result.missing.length})`, text: names(result.missing), tone: 'text-zinc-500 dark:text-zinc-400' });

  return (
    <div className="mt-3 space-y-1.5 rounded-xl bg-zinc-50 p-3 text-sm dark:bg-zinc-800/50" aria-live="polite">
      {result.found === 0 ? <p className="text-red-700 dark:text-red-400">No &lt;svg&gt; found in that text.</p> : null}
      {result.confirm.length ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-amber-800 dark:text-amber-300">
            Already in: <span className="font-medium">{names(result.confirm)}</span>. Nothing was saved yet.
          </p>
          <button type="button" className="btn-primary px-3 py-1.5 text-xs" onClick={onReplace}>
            Replace {result.confirm.length} and save
          </button>
        </div>
      ) : null}
      {rows.map((r) => (
        <p key={r.label}>
          <span className={`font-medium ${r.tone}`}>{r.label}:</span> <span className="text-zinc-700 dark:text-zinc-300">{r.text}</span>
        </p>
      ))}
    </div>
  );
}

/** Paste box for one model's reply. Several pastes add up; a repeated icon asks first. */
function AnswerBox({ entrant, result }: { entrant: Entrant; result: AnswerResult | null }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const mine = result && result.entrant === entrant.slug ? result : null;

  function send(replace: boolean) {
    if (!text.trim()) return;
    setBusy(true);
    router.post(`/contest/entrants/${entrant.slug}/answer`, { text, replace }, {
      ...KEEP,
      onSuccess: (page) => {
        const r = (page.props as unknown as Props).result;
        // Keep the text while the replace question is open; clear it once saved.
        if (r && r.confirm.length === 0 && r.found > 0) setText('');
      },
      onFinish: () => setBusy(false),
    });
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    send(false);
  }

  return (
    <form onSubmit={submit} className="mt-4">
      <label className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400" htmlFor={`answer-${entrant.slug}`}>
        Paste the whole reply. Every &lt;svg&gt; in it is read; paste again after "continue".
      </label>
      <textarea id={`answer-${entrant.slug}`} value={text} onChange={(e) => setText(e.target.value)} rows={6} spellCheck={false} className="field font-mono text-xs" placeholder={'```svg\n<svg data-name="bell" …>…</svg>\n```'} />
      <div className="mt-2 flex items-center gap-2">
        <button type="submit" className="btn-primary" disabled={busy || !text.trim()}>
          {busy ? 'Saving…' : 'Save drawings'}
        </button>
        {text ? (
          <button type="button" className="btn-secondary" onClick={() => setText('')}>
            Clear
          </button>
        ) : null}
      </div>
      {mine ? <ResultNote result={mine} onReplace={() => send(true)} /> : null}
    </form>
  );
}

export default function ContestIndex({ prompt, seed, icons, entrants, scores, result }: Props) {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState<string | null>(result?.entrant ?? null);
  const [renaming, setRenaming] = useState<string | null>(null);
  const [newName, setNewName] = useState('');

  useEffect(() => {
    setPrefs(readPrefs());
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  }, [prefs, ready]);

  const set = <K extends keyof Prefs>(key: K, value: Prefs[K]) => setPrefs((p) => ({ ...p, [key]: value }));
  const { view, size, dot, hidden } = prefs;

  // With names hidden: a shuffled, stable order, and letters in that order.
  const shown = useMemo(() => {
    const list = hidden ? [...entrants].sort((a, b) => hash(seed + a.slug) - hash(seed + b.slug)) : entrants;
    return list.map((e, i) => ({ ...e, label: hidden ? `Model ${LETTERS[i] ?? i + 1}` : e.name }));
  }, [entrants, hidden, seed]);

  const starsOf = (slug: string, icon: string) => scores.stars[slug]?.[icon] ?? 0;
  const total = (slug: string) => Object.values(scores.stars[slug] ?? {}).reduce((a, b) => a + b, 0);
  const bests = (slug: string) => Object.values(scores.best).filter((s) => s === slug).length;

  const setStars = (entrant: string, icon: string, stars: number) => router.post('/contest/stars', { entrant, icon, stars }, KEEP);
  const setBest = (icon: string, entrant: string) => router.post('/contest/best', { icon, entrant: scores.best[icon] === entrant ? null : entrant }, KEEP);
  const removeEntry = (entrant: Entrant, icon: string) => {
    if (window.confirm(`Remove ${icon} from ${entrant.name}?`)) router.delete(`/contest/entrants/${entrant.slug}/icons/${icon}`, KEEP);
  };
  const removeEntrant = (entrant: Entrant) => {
    if (window.confirm(`Remove ${entrant.name} with all its drawings and stars?`)) router.delete(`/contest/entrants/${entrant.slug}`, KEEP);
  };

  function rename(e: FormEvent<HTMLFormElement>, entrant: Entrant) {
    e.preventDefault();
    const name = String(new FormData(e.currentTarget).get('name') ?? '').trim();
    if (name && name !== entrant.name) router.put(`/contest/entrants/${entrant.slug}`, { name }, KEEP);
    setRenaming(null);
  }

  function addEntrant(e: FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    router.post('/contest/entrants', { name: newName.trim() }, { ...KEEP, onSuccess: () => setNewName('') });
  }

  const tileMin = size + (size >= 48 ? 56 : 48);
  const grid = { gridTemplateColumns: `repeat(auto-fill, minmax(${Math.max(tileMin, 112)}px, 1fr))` };
  const groups = useMemo(() => icons.reduce<Record<string, number>>((acc, i) => ({ ...acc, [i.group]: (acc[i.group] ?? 0) + 1 }), {}), [icons]);

  return (
    <Layout>
      <Head title="AI icon contest" />
      <div className="container-page py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-wider text-accent-ink uppercase dark:text-accent-soft">Only on your machine</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight">AI icon contest</h1>
            <p className="mt-2 max-w-2xl text-zinc-600 dark:text-zinc-400">
              Every model gets the same brief and draws the same {icons.length} icons. Paste each reply under its model, then judge them side by side. Drawings stay here, apart from the library.
            </p>
          </div>
          <Link href="/icons" className="link text-sm">
            Back to icons
          </Link>
        </div>

        <section className="card mt-8 p-5" aria-labelledby="prompt-title">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 id="prompt-title" className="font-semibold">
                The prompt
              </h2>
              <p className="text-sm text-zinc-500 dark:text-zinc-400">
                {icons.length} icons in {Object.keys(groups).length} groups. Give it to each model as it is.
              </p>
            </div>
            <CopyButton text={prompt} label="Copy prompt" className="btn-primary" />
          </div>
          <details className="mt-4 group/prompt">
            <summary className="cursor-pointer text-sm text-zinc-600 select-none hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100">Show the full prompt</summary>
            <pre className="code mt-3 max-h-[28rem] overflow-y-auto whitespace-pre-wrap">{prompt}</pre>
          </details>
        </section>

        <div className="sticky top-0 z-20 -mx-2 mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 bg-white/85 px-2 py-3 backdrop-blur dark:bg-zinc-950/85">
          <Segmented<View> label="View" value={view} onChange={(v) => set('view', v)} options={[{ value: 'model', label: 'By model' }, { value: 'icon', label: 'By icon' }]} />
          <Segmented<Size> label="Tile size" value={size} onChange={(v) => set('size', v)} options={SIZES.map((s) => ({ value: s, label: String(s) }))} />
          <Toggle on={dot} onChange={(v) => set('dot', v)}>
            Signal dot
          </Toggle>
          <Toggle on={hidden} onChange={(v) => set('hidden', v)}>
            Hide names
          </Toggle>
        </div>

        {view === 'model' ? (
          <div className="mt-4 space-y-6">
            {shown.map((e) => {
              const count = icons.filter((i) => e.entries[i.name]).length;
              return (
                <section key={e.slug} className="card p-5" aria-label={e.label}>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    {renaming === e.slug && !hidden ? (
                      <form onSubmit={(ev) => rename(ev, e)} className="flex items-center gap-2">
                        <input name="name" defaultValue={e.name} autoFocus className="field w-64 py-1.5" aria-label="Model name" maxLength={80} />
                        <button type="submit" className="btn-secondary py-1.5">
                          Save
                        </button>
                        <button type="button" className="text-sm text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100" onClick={() => setRenaming(null)}>
                          Cancel
                        </button>
                      </form>
                    ) : (
                      <h2 className="text-lg font-semibold">{e.label}</h2>
                    )}
                    <span className="text-sm text-zinc-500 tabular-nums dark:text-zinc-400">
                      {count} of {icons.length} in
                    </span>
                    <span className="text-sm text-zinc-500 tabular-nums dark:text-zinc-400">
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">{total(e.slug)}</span> / {icons.length * 5} stars
                      {bests(e.slug) ? ` · best on ${bests(e.slug)}` : ''}
                    </span>
                    <div className="ml-auto flex items-center gap-1">
                      <button type="button" className="btn-secondary py-1.5" aria-expanded={open === e.slug} onClick={() => setOpen(open === e.slug ? null : e.slug)}>
                        {open === e.slug ? 'Close' : 'Add answer'}
                      </button>
                      {!hidden ? (
                        <>
                          <button type="button" className="rounded-lg px-2.5 py-1.5 text-sm text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-100" onClick={() => setRenaming(e.slug)}>
                            Rename
                          </button>
                          <button type="button" className="rounded-lg px-2.5 py-1.5 text-sm text-zinc-500 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-500/10 dark:hover:text-red-400" onClick={() => removeEntrant(e)}>
                            Remove
                          </button>
                        </>
                      ) : null}
                    </div>
                  </div>
                  {open === e.slug ? <AnswerBox entrant={e} result={result} /> : null}
                  <div className="mt-4 grid gap-2" style={grid}>
                    {icons.map((i) => (
                      <Tile
                        key={i.name}
                        icon={i.name}
                        entry={e.entries[i.name]}
                        size={size}
                        dot={dot}
                        stars={starsOf(e.slug, i.name)}
                        onStars={(s) => setStars(e.slug, i.name, s)}
                        onRemove={() => removeEntry(e, i.name)}
                        best={scores.best[i.name] === e.slug}
                      />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        ) : (
          // Wider than the page column, so every model fits side by side; scrolls sideways if not.
          <div className="relative left-1/2 mt-4 w-screen -translate-x-1/2 overflow-x-auto px-4 sm:px-6">
            <table className="w-full border-separate border-spacing-2">
              <thead>
                <tr>
                  <th className="sticky left-0 z-10 bg-white text-left text-xs font-semibold text-zinc-500 dark:bg-zinc-950">Icon</th>
                  {shown.map((e) => (
                    <th key={e.slug} className="text-left text-sm font-semibold whitespace-nowrap" style={{ minWidth: Math.max(tileMin, 120) }}>
                      {e.label}
                      <span className="ml-2 text-xs font-normal text-zinc-500 tabular-nums">{total(e.slug)}★</span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {icons.map((i, n) => (
                  <tr key={i.name}>
                    <th scope="row" className="sticky left-0 z-10 bg-white pr-2 text-left align-middle dark:bg-zinc-950">
                      <span className="block text-sm font-medium whitespace-nowrap">
                        <span className="mr-1.5 text-xs text-zinc-400 tabular-nums">{n + 1}</span>
                        {i.name}
                      </span>
                      <span className="text-xs text-zinc-500">{i.group}</span>
                    </th>
                    {shown.map((e) => (
                      <td key={e.slug} className="align-top">
                        <Tile
                          icon={e.label}
                          entry={e.entries[i.name]}
                          size={size}
                          dot={dot}
                          stars={starsOf(e.slug, i.name)}
                          onStars={(s) => setStars(e.slug, i.name, s)}
                          best={scores.best[i.name] === e.slug}
                          onBest={() => setBest(i.name, e.slug)}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <form onSubmit={addEntrant} className="card mt-8 flex flex-wrap items-end gap-3 p-5">
          <div className="min-w-60 flex-1">
            <label htmlFor="new-entrant" className="mb-1.5 block text-sm font-medium">
              Add a model
            </label>
            <input id="new-entrant" value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={80} className="field" placeholder="Model name and setting, like “Example 2 (High)”" />
          </div>
          <button type="submit" className="btn-secondary" disabled={!newName.trim()}>
            Add model
          </button>
        </form>
      </div>
    </Layout>
  );
}
