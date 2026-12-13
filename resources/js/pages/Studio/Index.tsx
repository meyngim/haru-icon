import { Head, router, usePage } from '@inertiajs/react';
import { variants, type HaruiconProps, type HaruiconState } from '@haruicon/react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import IconGlyph from '@/components/IconGlyph';
import Layout from '@/components/Layout';
import { buildQuery, currentQuery, useSyncedUrl } from '@/lib/query';
import { VARIANT_LABEL } from '@/lib/variant';
import { STATES, type ArtworkIcon, type ArtworkStatus, type ArtworkStyle, type IconData, type SharedData } from '@/types';

interface Props {
  style: ArtworkStyle;
  categories: string[];
  icons: ArtworkIcon[];
}

type Filter = 'all' | ArtworkStatus | 'warnings';
type View = 'review' | 'style';

const STATUS_LABEL: Record<ArtworkStatus, string> = { draft: 'Draft', approved: 'Approved', 'needs-work': 'Needs work' };
const STATUS_TONE: Record<ArtworkStatus, string> = {
  draft: 'bg-amber-100 text-amber-900 dark:bg-amber-400/15 dark:text-amber-200',
  approved: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-400/15 dark:text-emerald-200',
  'needs-work': 'bg-rose-100 text-rose-900 dark:bg-rose-400/15 dark:text-rose-200',
};
const STATUS_DOT: Record<ArtworkStatus, string> = { draft: 'bg-amber-500', approved: 'bg-emerald-500', 'needs-work': 'bg-rose-500' };
const SIZES = [16, 20, 24, 32, 48];
const FILTERS: Filter[] = ['all', 'draft', 'needs-work', 'approved', 'warnings'];
const FILTER_LABEL: Record<Filter, string> = { all: 'All', ...STATUS_LABEL, warnings: 'With warnings' };

/** Icons that can be drawn (no file errors), typed as site icons. */
const drawable = (icon: ArtworkIcon): icon is ArtworkIcon & { d: string; dot: [number, number] } => !!icon.d && !!icon.dot;
const asIcon = (icon: ArtworkIcon & { d: string; dot: [number, number] }): IconData => ({
  ...icon,
  loop: icon.loop ?? null,
  origin: icon.origin ?? null,
});

function Glyph({ icon, ...props }: HaruiconProps & { icon: ArtworkIcon }) {
  if (!drawable(icon)) {
    const size = props.size ?? 24;
    return <span style={{ width: size, height: size }} className="inline-grid place-items-center rounded bg-rose-100 text-[10px] font-semibold text-rose-700">!</span>;
  }
  return <IconGlyph icon={asIcon(icon)} {...props} />;
}

function StatusBadge({ status }: { status: ArtworkStatus }) {
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${STATUS_TONE[status]}`}>{STATUS_LABEL[status]}</span>;
}

/** The 24 grid, keylines, live area and the dot's clear zone, drawn under a large preview. */
function Overlay({ style, icon, grid, keylines }: { style: ArtworkStyle; icon: ArtworkIcon; grid: boolean; keylines: boolean }) {
  const { min, max } = style.live;
  const clear = style.knockout + style.stroke / 2;
  return (
    <svg viewBox="0 0 24 24" className="absolute inset-0 h-full w-full" aria-hidden fill="none">
      {grid && (
        <g stroke="currentColor" strokeWidth={0.03} className="text-zinc-300 dark:text-zinc-700">
          {Array.from({ length: 25 }, (_, i) => (
            <g key={i}>
              <line x1={i} y1={0} x2={i} y2={24} strokeWidth={i % 12 === 0 ? 0.06 : 0.03} />
              <line x1={0} y1={i} x2={24} y2={i} strokeWidth={i % 12 === 0 ? 0.06 : 0.03} />
            </g>
          ))}
        </g>
      )}
      {keylines && (
        <g stroke="#3b82f6" strokeWidth={0.05} opacity={0.7}>
          <rect x={min} y={min} width={max - min} height={max - min} strokeDasharray="0.3 0.25" />
          <circle cx={12} cy={12} r={9} />
          <rect x={4} y={4} width={16} height={16} rx={2} />
          <rect x={5} y={3} width={14} height={18} rx={2} />
          <rect x={3} y={5} width={18} height={14} rx={2} />
        </g>
      )}
      {keylines && icon.dot && (
        <circle cx={icon.dot[0]} cy={icon.dot[1]} r={clear} stroke={style.accent} strokeWidth={0.05} strokeDasharray="0.25 0.2" />
      )}
    </svg>
  );
}

function Section({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Review({ icon }: { icon: ArtworkIcon }) {
  const { errors } = usePage<SharedData>().props;
  const [note, setNote] = useState(icon.note ?? '');
  const [busy, setBusy] = useState<ArtworkStatus | null>(null);
  useEffect(() => setNote(icon.note ?? ''), [icon.name, icon.note]);

  const send = (status: ArtworkStatus) => {
    router.post(`/studio/${icon.name}`, { status, note }, {
      preserveScroll: true,
      preserveState: true,
      onStart: () => setBusy(status),
      onFinish: () => setBusy(null),
    });
  };

  return (
    <div className="space-y-3">
      <label className="block space-y-1.5">
        <span className="text-sm text-zinc-600 dark:text-zinc-400">Note (what to change, or why it is good)</span>
        <textarea className="field min-h-20" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn-primary" disabled={!!busy || !!icon.errors.length} onClick={() => send('approved')}>
          {busy === 'approved' ? 'Approving…' : 'Approve'}
        </button>
        <button type="button" className="btn-secondary" disabled={!!busy} onClick={() => send('needs-work')}>
          {busy === 'needs-work' ? 'Saving…' : 'Needs work'}
        </button>
        {icon.status !== 'draft' && (
          <button type="button" className="btn-secondary" disabled={!!busy} onClick={() => send('draft')}>
            {busy === 'draft' ? 'Saving…' : 'Back to draft'}
          </button>
        )}
      </div>
      {icon.errors.length > 0 && <p className="text-sm text-rose-700 dark:text-rose-300">Fix the errors before approving.</p>}
      {errors.review && <p className="text-sm text-rose-700 dark:text-rose-300">{errors.review}</p>}
      <p className="text-xs text-zinc-500">
        Saves to artwork/catalog.json, rebuilds the packages and reloads the icons table. Approved icons show on the site at once.
      </p>
    </div>
  );
}

function Detail({ icon, style, neighbours, onPick }: { icon: ArtworkIcon; style: ArtworkStyle; neighbours: ArtworkIcon[]; onPick: (name: string) => void }) {
  const [grid, setGrid] = useState(true);
  const [keylines, setKeylines] = useState(true);
  const [replay, setReplay] = useState(0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-2xl font-semibold tracking-tight">{icon.name}</h2>
        <StatusBadge status={icon.status} />
        <span className="text-sm text-zinc-500">{icon.group} · {icon.gesture}{icon.loop ? ` + ${icon.loop}` : ''}</span>
      </div>
      {icon.tags.length > 0 && <p className="-mt-6 text-sm text-zinc-500">Tags: {icon.tags.join(', ')}</p>}

      <div className="grid gap-6 md:grid-cols-[minmax(0,320px)_1fr]">
        <div className="space-y-3">
          <div className="card relative aspect-square w-full overflow-hidden">
            <Overlay style={style} icon={icon} grid={grid} keylines={keylines} />
            <div className="absolute inset-0 grid place-items-center">
              <Glyph icon={icon} size={320} trigger="none" className="h-full w-full" />
            </div>
          </div>
          <div className="flex gap-2">
            <button type="button" className="chip" aria-pressed={grid} onClick={() => setGrid(!grid)}>Grid</button>
            <button type="button" className="chip" aria-pressed={keylines} onClick={() => setKeylines(!keylines)}>Keylines</button>
          </div>
        </div>

        <div className="space-y-8">
          <Section title="Sizes">
            <div className="grid gap-2 sm:grid-cols-2">
              {['bg-white text-zinc-900', 'bg-zinc-950 text-zinc-100'].map((tone) => (
                <div key={tone} className={`flex items-end gap-4 rounded-xl border border-zinc-200 px-4 py-3 dark:border-zinc-800 ${tone}`}>
                  {SIZES.map((size) => (
                    <div key={size} className="flex flex-col items-center gap-1">
                      <Glyph icon={icon} size={size} trigger="none" />
                      <span className="text-[10px] opacity-60">{size}</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </Section>

          <Section title="Styles">
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {variants.map((v) => (
                <div key={v} className="overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800">
                  <div className="flex flex-col items-center gap-2 bg-white px-2 py-3 text-zinc-900">
                    <Glyph icon={icon} size={48} variant={v} trigger="none" />
                    <span className="flex items-end gap-2">
                      <Glyph icon={icon} size={24} variant={v} trigger="none" />
                      <Glyph icon={icon} size={16} variant={v} trigger="none" />
                    </span>
                  </div>
                  <div className="flex items-end justify-center gap-2 bg-zinc-950 px-2 py-2 text-zinc-100">
                    <Glyph icon={icon} size={24} variant={v} trigger="none" />
                    <Glyph icon={icon} size={16} variant={v} trigger="none" />
                  </div>
                  <p className="py-1 text-center text-xs text-zinc-500">{VARIANT_LABEL[v]}</p>
                </div>
              ))}
            </div>
            {!icon.area && <p className="text-xs text-zinc-500">A line icon: filled, duotone and glass draw it as lines. Add a {'<path id="area">'} to give it a solid shape.</p>}
          </Section>

          <Section title="States" aside={<button type="button" className="link text-sm" onClick={() => setReplay((n) => n + 1)}>Replay</button>}>
            <div className="flex flex-wrap gap-2">
              {STATES.map((state: HaruiconState) => (
                <div key={state} className="card flex min-w-18 flex-1 flex-col items-center gap-2 py-3">
                  <Glyph key={`${state}-${replay}`} icon={icon} size={40} state={state} trigger="none" />
                  <span className="text-xs capitalize text-zinc-500">{state}</span>
                </div>
              ))}
            </div>
          </Section>

          <Section title="Checks">
            {icon.errors.length + icon.warnings.length === 0 ? (
              <p className="text-sm text-emerald-700 dark:text-emerald-300">Passes every check.</p>
            ) : (
              <ul className="space-y-1.5 text-sm">
                {icon.errors.map((m) => <li key={m} className="text-rose-700 dark:text-rose-300">Error: {m}</li>)}
                {icon.warnings.map((m) => <li key={m} className="text-amber-800 dark:text-amber-200">Warning: {m}</li>)}
              </ul>
            )}
          </Section>
        </div>
      </div>

      <Section title={`Next to other ${icon.group} icons`}>
        <div className="card flex flex-wrap gap-1 p-3">
          {neighbours.map((n) => (
            <button
              key={n.name}
              type="button"
              title={n.name}
              onClick={() => onPick(n.name)}
              className={`grid h-11 w-11 place-items-center rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 ${n.name === icon.name ? 'bg-zinc-100 ring-1 ring-zinc-400 dark:bg-zinc-800' : ''}`}
            >
              <Glyph icon={n} size={24} trigger="none" />
            </button>
          ))}
        </div>
      </Section>

      <Section title="Review">
        <Review icon={icon} />
      </Section>
    </div>
  );
}

function StyleGuide({ style }: { style: ArtworkStyle }) {
  const clear = +(style.knockout + style.stroke / 2).toFixed(1);
  const rules: [string, string][] = [
    ['Grid', `${style.grid} × ${style.grid}. Line centres stay in the live area, ${style.live.min} to ${style.live.max}.`],
    ['Line', `${style.stroke} stroke, round caps and joins. Outline style is strokes only.`],
    ['Corners', 'Soft: radius 2 for shapes 12px and up, 1.5 for small shapes, 1 for tiny ones.'],
    ['Gaps', 'At least 2.5 between line centres, or the lines merge at 16px.'],
    ['Size', 'Most icons span 16 to 20px. Use the keylines so round and square icons look the same size.'],
    ['Signal dot', `One dot, radius ${style.dotRadius}, in the accent colour, on the part that changes with state. It sits on a line (the line opens ${style.knockout} around it) or at least ${clear} clear of every line.`],
    ['Motion', 'Each icon has a gesture for hover and the active state. Set data-origin where the object hangs or rests.'],
  ];
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
      <dl className="space-y-4">
        {rules.map(([term, text]) => (
          <div key={term} className="grid gap-1 sm:grid-cols-[120px_1fr]">
            <dt className="font-medium">{term}</dt>
            <dd className="text-zinc-600 dark:text-zinc-400">{text}</dd>
          </div>
        ))}
        <p className="text-sm text-zinc-500">The full guide is artwork/STYLE.md. npm run icons:lint checks the measurable rules.</p>
      </dl>
      <figure className="space-y-2">
        <div className="card relative aspect-square">
          <svg viewBox="0 0 24 24" className="absolute inset-0 h-full w-full" fill="none" aria-hidden>
            <g stroke="currentColor" className="text-zinc-300 dark:text-zinc-700">
              {Array.from({ length: 25 }, (_, i) => (
                <g key={i} strokeWidth={0.03}>
                  <line x1={i} y1={0} x2={i} y2={24} />
                  <line x1={0} y1={i} x2={24} y2={i} />
                </g>
              ))}
            </g>
            <g stroke="#3b82f6" strokeWidth={0.06}>
              <rect x={style.live.min} y={style.live.min} width={style.live.max - style.live.min} height={style.live.max - style.live.min} strokeDasharray="0.3 0.25" />
              <circle cx={12} cy={12} r={9} />
              <rect x={4} y={4} width={16} height={16} rx={2} />
              <rect x={5} y={3} width={14} height={18} rx={2} />
              <rect x={3} y={5} width={18} height={14} rx={2} />
            </g>
          </svg>
        </div>
        <figcaption className="text-sm text-zinc-500">Keylines: circle 18, square 16, portrait 14 × 18, landscape 18 × 14. Dashed: live area.</figcaption>
      </figure>
    </div>
  );
}

export default function StudioIndex({ style, categories, icons }: Props) {
  const initial = currentQuery(usePage().url);
  const [view, setView] = useState<View>(initial.get('view') === 'style' ? 'style' : 'review');
  const [filter, setFilter] = useState<Filter>(() => {
    const f = initial.get('status') as Filter | null;
    return f && FILTERS.includes(f) ? f : 'all';
  });
  const [query, setQuery] = useState(initial.get('q') ?? '');
  const [selected, setSelected] = useState<string>(() => {
    const name = initial.get('icon');
    return icons.find((i) => i.name === name)?.name ?? icons.find((i) => i.status !== 'approved')?.name ?? icons[0]?.name ?? '';
  });

  useSyncedUrl('/studio', buildQuery({
    view: view === 'style' ? 'style' : null,
    status: filter === 'all' ? null : filter,
    q: query.trim() || null,
    icon: selected || null,
  }));

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: icons.length, draft: 0, approved: 0, 'needs-work': 0, warnings: 0 };
    for (const i of icons) {
      c[i.status]++;
      if (i.warnings.length || i.errors.length) c.warnings++;
    }
    return c;
  }, [icons]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return icons.filter((i) => {
      if (filter === 'warnings' ? !(i.warnings.length || i.errors.length) : filter !== 'all' && i.status !== filter) return false;
      return !q || i.name.includes(q) || i.tags.some((t) => t.includes(q));
    });
  }, [icons, filter, query]);

  const groups = useMemo(() => {
    const order = [...categories, ...new Set(shown.map((i) => i.group).filter((g) => !categories.includes(g)))];
    return order.map((g) => ({ group: g, icons: shown.filter((i) => i.group === g) })).filter((g) => g.icons.length);
  }, [shown, categories]);

  const icon = icons.find((i) => i.name === selected) ?? null;
  const neighbours = icon ? icons.filter((i) => i.group === icon.group) : [];

  // Arrow keys step through the icons in the list, outside text fields.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (view !== 'review' || e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.target as HTMLElement).closest('input, textarea, select, [contenteditable]')) return;
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const at = shown.findIndex((i) => i.name === selected);
      const next = shown[at + (e.key === 'ArrowRight' ? 1 : -1)];
      if (next) {
        e.preventDefault();
        setSelected(next.name);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [shown, selected, view]);

  return (
    <Layout>
      <Head title="Studio" />
      <div className="container-page max-w-7xl space-y-6 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight">Studio</h1>
            <p className="mt-1 text-sm text-zinc-500">
              {counts.all} icons: {counts.approved} approved, {counts.draft} draft, {counts['needs-work']} need work. Only on your machine.
            </p>
          </div>
          <div role="tablist" className="flex gap-1.5">
            {(['review', 'style'] as View[]).map((v) => (
              <button key={v} type="button" role="tab" className="chip" aria-selected={view === v} aria-pressed={view === v} onClick={() => setView(v)}>
                {v === 'review' ? 'Review' : 'Style guide'}
              </button>
            ))}
          </div>
        </div>

        {view === 'style' ? (
          <StyleGuide style={style} />
        ) : (
          <div className="grid gap-8 lg:grid-cols-[360px_1fr]">
            <aside className="space-y-4 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto lg:pr-2">
              <input className="field" type="search" placeholder="Search names and tags" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search icons" />
              <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-1.5">
                {FILTERS.map((f) => (
                  <button key={f} type="button" className="chip text-xs" aria-pressed={filter === f} onClick={() => setFilter(f)}>
                    {FILTER_LABEL[f]} <span className="opacity-60">{counts[f]}</span>
                  </button>
                ))}
              </div>
              {groups.length === 0 && <p className="text-sm text-zinc-500">No icons match.</p>}
              {groups.map(({ group, icons: list }) => (
                <div key={group} className="space-y-1.5">
                  <h2 className="text-xs font-medium tracking-wide text-zinc-500 uppercase">{group}</h2>
                  <ul className="grid grid-cols-6 gap-1">
                    {list.map((i) => {
                      const issues = i.errors.length + i.warnings.length;
                      return (
                        <li key={i.name}>
                          <button
                            type="button"
                            title={`${i.name} (${STATUS_LABEL[i.status]}${issues ? `, ${issues} to check` : ''})`}
                            aria-label={i.name}
                            aria-current={i.name === selected ? 'true' : undefined}
                            onClick={() => setSelected(i.name)}
                            className="haru-group relative grid aspect-square w-full place-items-center rounded-lg border border-transparent hover:border-zinc-300 aria-[current=true]:border-zinc-900 aria-[current=true]:bg-zinc-50 dark:hover:border-zinc-700 dark:aria-[current=true]:border-zinc-100 dark:aria-[current=true]:bg-zinc-900"
                          >
                            <Glyph icon={i} size={24} trigger="group" />
                            <span className={`absolute top-1 left-1 h-1.5 w-1.5 rounded-full ${STATUS_DOT[i.status]}`} aria-hidden />
                            {issues > 0 && (
                              <span className={`absolute top-0.5 right-0.5 rounded px-1 text-[9px] leading-tight font-semibold ${i.errors.length ? 'bg-rose-600 text-white' : 'bg-amber-200 text-amber-900'}`} aria-hidden>
                                {issues}
                              </span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
              <p className="flex flex-wrap gap-3 text-xs text-zinc-500">
                {(Object.keys(STATUS_LABEL) as ArtworkStatus[]).map((s) => (
                  <span key={s} className="flex items-center gap-1"><span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[s]}`} />{STATUS_LABEL[s]}</span>
                ))}
                <span>← → to step</span>
              </p>
            </aside>
            <div>{icon ? <Detail icon={icon} style={style} neighbours={neighbours} onPick={setSelected} /> : <p className="text-zinc-500">No icon selected.</p>}</div>
          </div>
        )}
      </div>
    </Layout>
  );
}
