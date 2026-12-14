// Haruicon artwork: SVG source files -> checked icon data.
//   node scripts/artwork.mjs          check every icon, then write the data files
//   node scripts/artwork.mjs --check  only check; exit 1 if any icon has an error
// Review:
//   node scripts/artwork.mjs --set <name> --status approved|draft|needs-work [--note "text"]
//
// Reads:
//   artwork/catalog.json         name -> category, tags, hint, gesture, loop, status
//   artwork/outline/<name>.svg   the drawing: strokes on a 24 grid plus <circle id="dot">,
//                                and optionally <path id="area"> (the solid region for filled styles)
// Writes:
//   icons/icons.json             approved icons only; scripts/build.mjs makes every output from it
//   database/data/artwork.json   every icon with its status and check results, for /studio
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { deriveStyles, subpaths } from './lib/styles.mjs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { toSegments } from './lib/path.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
/** Centre-to-centre room parts need in the Bold style. */
const BOLD_GAP = 3;
const STYLE = { grid: 24, stroke: 1.75, boldStroke: 2.25, dotRadius: 1.5, knockout: 2.9, accent: '#e4572e' };
// Geometry (line centres) should sit in the live area; the stroke then ends 1.125px from the edge.
const LIVE = { min: 2, max: 22 };
const HARD = { min: 1, max: 23 };
const STATUSES = ['draft', 'approved', 'needs-work'];
const GESTURES = ['swing', 'drop', 'rise', 'nudge', 'fly', 'spin', 'beat', 'pop', 'wobble', 'tilt', 'blink', 'draw', 'back'];

const r3 = (n) => +(+n).toFixed(3);

// ---------- SVG reading ----------
function attrs(tag) {
  const out = {};
  for (const m of tag.matchAll(/([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*("([^"]*)"|'([^']*)')/g)) out[m[1]] = m[3] ?? m[4];
  return out;
}
const n = (v, name, el) => {
  const x = Number(v);
  if (v === undefined || !Number.isFinite(x)) throw new Error(`<${el}> needs a number for ${name}`);
  return x;
};
const fmt = (...v) => v.map(r3).join(' ');

/** Every supported shape as path data, so the whole icon becomes one path. */
function shapeToD(el, a) {
  switch (el) {
    case 'path':
      if (!a.d) throw new Error('<path> without d');
      return a.d.trim();
    case 'line':
      return `M${fmt(n(a.x1, 'x1', el), n(a.y1, 'y1', el))} L${fmt(n(a.x2, 'x2', el), n(a.y2, 'y2', el))}`;
    case 'polyline':
    case 'polygon': {
      const pts = (a.points ?? '').trim().split(/[\s,]+/).map(Number);
      if (pts.length < 4 || pts.length % 2 || pts.some((p) => !Number.isFinite(p))) throw new Error(`<${el}> needs pairs of points`);
      let d = `M${fmt(pts[0], pts[1])}`;
      for (let i = 2; i < pts.length; i += 2) d += ` L${fmt(pts[i], pts[i + 1])}`;
      return el === 'polygon' ? `${d} Z` : d;
    }
    case 'circle':
    case 'ellipse': {
      const cx = n(a.cx ?? 0, 'cx', el), cy = n(a.cy ?? 0, 'cy', el);
      const rx = el === 'circle' ? n(a.r, 'r', el) : n(a.rx, 'rx', el);
      const ry = el === 'circle' ? rx : n(a.ry, 'ry', el);
      const ring = `M${fmt(cx, cy - ry)} A${fmt(rx, ry)} 0 1 1 ${fmt(cx, cy + ry)} A${fmt(rx, ry)} 0 1 1 ${fmt(cx, cy - ry)} Z`;
      // A tiny circle is a dot. Thicker lines (bold) would leave a hole in its middle, so a
      // zero-length stroke at the centre keeps it solid in every style.
      return Math.max(rx, ry) < STYLE.boldStroke / 2 ? `${ring} M${fmt(cx, cy)} h0.01` : ring;
    }
    case 'rect': {
      const x = n(a.x ?? 0, 'x', el), y = n(a.y ?? 0, 'y', el), w = n(a.width, 'width', el), h = n(a.height, 'height', el);
      let rx = a.rx !== undefined ? Number(a.rx) : a.ry !== undefined ? Number(a.ry) : 0;
      rx = Math.max(0, Math.min(rx, w / 2, h / 2));
      if (!rx) return `M${fmt(x, y)} H${r3(x + w)} V${r3(y + h)} H${r3(x)} Z`;
      const arc = (ex, ey) => `A${fmt(rx, rx)} 0 0 1 ${fmt(ex, ey)}`;
      return [
        `M${fmt(x + rx, y)}`, `H${r3(x + w - rx)}`, arc(x + w, y + rx),
        `V${r3(y + h - rx)}`, arc(x + w - rx, y + h),
        `H${r3(x + rx)}`, arc(x, y + h - rx),
        `V${r3(y + rx)}`, arc(x + rx, y), 'Z',
      ].join(' ');
    }
    default:
      throw new Error(`<${el}> is not supported; use path, line, polyline, polygon, circle, ellipse or rect`);
  }
}

export function readArtwork(svg) {
  const open = svg.match(/<svg\b[^>]*>/);
  if (!open) throw new Error('No <svg> element');
  const top = attrs(open[0]);
  if (top.viewBox && top.viewBox.trim().split(/[\s,]+/).map(Number).join(' ') !== '0 0 24 24') throw new Error(`viewBox must be 0 0 24 24, not ${top.viewBox}`);
  const body = svg.slice(open.index + open[0].length).replace(/<!--[\s\S]*?-->/g, '');
  const parts = [];
  const areaParts = [];
  const partParts = [];
  const trackParts = [];
  const notes = [];
  let dot = null;
  let badge = false;
  for (const m of body.matchAll(/<([a-zA-Z]+)\b([^>]*?)\/?>/g)) {
    const el = m[1];
    if (['svg', 'g', 'title', 'desc', 'defs'].includes(el)) {
      if (el === 'g' && /transform\s*=/.test(m[2])) throw new Error('<g transform> is not supported; apply transforms to the shapes');
      continue;
    }
    const a = attrs(m[0]);
    if (a.transform) throw new Error(`<${el} transform> is not supported; apply the transform to the shape`);
    if (a.id === 'area') {
      // The solid region for the filled, duotone and glass styles. Not drawn in outline.
      areaParts.push(shapeToD(el, a));
      continue;
    }
    if (a.id === 'part') {
      // What the dot stands for: drawn in every style except dot, where the dot takes its place.
      partParts.push(shapeToD(el, a));
      continue;
    }
    if (a.id === 'track') {
      // A faint guide behind the line (a loader's full circle), drawn in every style.
      trackParts.push(shapeToD(el, a));
      continue;
    }
    if (el === 'circle' && a.id === 'dot') {
      dot = [r3(n(a.cx, 'cx', 'circle#dot')), r3(n(a.cy, 'cy', 'circle#dot'))];
      badge = a['data-badge'] === 'true';
      continue;
    }
    if (a.fill && a.fill !== 'none') notes.push(`<${el}> has fill="${a.fill}"; outline artwork is strokes only, the fill is ignored`);
    if (a['stroke-width'] && Number(a['stroke-width']) !== STYLE.stroke) notes.push(`<${el}> sets stroke-width ${a['stroke-width']}; every line uses ${STYLE.stroke}`);
    parts.push(shapeToD(el, a));
  }
  if (!parts.length) throw new Error('No shapes found');
  const origin = top['data-origin'] ? top['data-origin'].trim().split(/[\s,]+/).map(Number) : null;
  if (origin && (origin.length !== 2 || origin.some((v) => !Number.isFinite(v)))) throw new Error('data-origin must be two numbers, like "12 4"');
  return { d: parts.join(' '), area: areaParts.length ? areaParts.join(' ') : null, part: partParts.length ? partParts.join(' ') : null, track: trackParts.length ? trackParts.join(' ') : null, dot, badge, origin, notes };
}

// ---------- Checks ----------
/** Points along every subpath, about every 0.25px. */
function sample(segs) {
  const subs = [];
  let cur = null, x = 0, y = 0, sx = 0, sy = 0;
  const line = (x2, y2) => {
    const steps = Math.max(1, Math.ceil(Math.hypot(x2 - x, y2 - y) / 0.25));
    for (let k = 1; k <= steps; k++) cur.push([x + ((x2 - x) * k) / steps, y + ((y2 - y) * k) / steps]);
    x = x2; y = y2;
  };
  for (const s of segs) {
    if (s.t === 'M') { [x, y] = s.p; sx = x; sy = y; cur = [[x, y]]; subs.push(cur); }
    else if (s.t === 'L') line(...s.p);
    else if (s.t === 'Z') line(sx, sy);
    else {
      const [x1, y1, x2, y2, x3, y3] = s.p;
      const len = Math.hypot(x1 - x, y1 - y) + Math.hypot(x2 - x1, y2 - y1) + Math.hypot(x3 - x2, y3 - y2);
      const steps = Math.max(2, Math.ceil(len / 0.25));
      const x0 = x, y0 = y;
      for (let k = 1; k <= steps; k++) {
        const u = k / steps, v = 1 - u;
        cur.push([
          v * v * v * x0 + 3 * v * v * u * x1 + 3 * v * u * u * x2 + u * u * u * x3,
          v * v * v * y0 + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u * u * u * y3,
        ]);
      }
      x = x3; y = y3;
    }
  }
  return subs;
}

/** Problems with one icon: errors stop a build, warnings are for the designer. */
export function checkIcon(name, meta, art, categories) {
  const errors = [], warnings = [...art.notes];
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) errors.push('Name must be lower-case words joined by hyphens, like arrow-up-right');
  if (!meta) { errors.push('Missing from artwork/catalog.json'); return { errors, warnings }; }
  if (!categories.includes(meta.category)) errors.push(`Unknown category "${meta.category}"`);
  if (!STATUSES.includes(meta.status)) errors.push(`Status must be one of ${STATUSES.join(', ')}`);
  if (!GESTURES.includes(meta.gesture)) errors.push(`Unknown gesture "${meta.gesture}"`);
  if (meta.loop && meta.loop !== 'spin') errors.push('loop can only be "spin"');
  if (!meta.tags || meta.tags.length < 2) warnings.push('Add at least two search tags');
  if (!art.dot) { errors.push('No signal dot: add <circle id="dot" cx=".." cy=".." r="1.5"/>'); }

  let segs;
  try { segs = toSegments(art.d); } catch (e) { errors.push(e.message); return { errors, warnings }; }
  const subs = sample(segs);
  const pts = subs.flat();
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map(r3);
  if (box[0] < HARD.min || box[1] < HARD.min || box[2] > HARD.max || box[3] > HARD.max) errors.push(`Lines reach the edge of the grid (bounds ${box.join(', ')}); keep them inside ${HARD.min}..${HARD.max}`);
  else if (box[0] < LIVE.min - 0.01 || box[1] < LIVE.min - 0.01 || box[2] > LIVE.max + 0.01 || box[3] > LIVE.max + 0.01) warnings.push(`Lines leave the ${LIVE.min}..${LIVE.max} live area (bounds ${box.join(', ')})`);
  const w = box[2] - box[0], h = box[3] - box[1];
  if (Math.max(w, h) < 12) warnings.push(`Drawing is small (${r3(w)} x ${r3(h)}); most icons span 16 to 20px`);

  if (art.dot) {
    const [cx, cy] = art.dot;
    const r = STYLE.dotRadius;
    if (cx - r < 0.5 || cy - r < 0.5 || cx + r > 23.5 || cy + r > 23.5) errors.push('The dot sits outside the grid');
    const near = Math.min(...pts.map(([px, py]) => Math.hypot(px - cx, py - cy)));
    // A dot sits on a line (its cut-out opens the line evenly) or stands clear of every line.
    // In between, the cut-out nicks the line on one side only.
    const clear = r3(STYLE.knockout + STYLE.stroke / 2);
    // A dot standing in for a part sits where the part was, so lines meet the part's edge: no nick to report.
    if (near > 0.6 && near < clear && !art.part) warnings.push(`The dot is ${r3(near)}px from a line: its cut-out nicks the line. Put it on the line or at least ${clear}px away`);
    // How much line the knockout removes.
    const eaten = pts.filter(([px, py]) => Math.hypot(px - cx, py - cy) < STYLE.knockout).length * 0.25;
    if (eaten > 9) warnings.push(`The dot's cut-out removes about ${r3(eaten)}px of line; move it to a quieter spot`);

    // Only the dot style draws the dot; the other styles show the drawing without it, so the
    // drawing must be whole there. A dot clear of every line either stands for a part of the
    // object (drawn as id="part" for those styles) or is only a badge (data-badge="true").
    if (near >= clear && !art.part && !art.badge) {
      errors.push('The dot stands clear of every line, so the styles without the dot leave it out. Draw what it stands for as <path id="part" d=".."/> (shown in every style but dot), or mark it <circle id="dot" data-badge="true"> if the drawing is whole without it');
    }
    if (art.part && art.badge) errors.push('The dot has both a part and data-badge; it is one or the other');
    // A line that stops under the dot leaves a gap once the dot is gone: draw lines through it.
    for (const sp of subpaths(art.d)) {
      if (sp.closed) continue;
      for (const [px, py] of [sp.pts[0], sp.pts[sp.pts.length - 1]]) {
        const dd = Math.hypot(px - cx, py - cy);
        if (dd > 0.3 && dd < STYLE.dotRadius) errors.push(`A line stops ${r3(dd)}px from the dot's centre, under the dot: run it through the dot or end it at the centre, so the styles without the dot have no gap`);
      }
    }
  }
  if (art.part && !art.dot) errors.push('id="part" needs a dot to stand in for it');
  if (art.track) {
    try { toSegments(art.track); } catch (e) { errors.push(`id="track": ${e.message}`); }
  }
  if (art.part) {
    try { toSegments(art.part); } catch (e) { errors.push(`id="part": ${e.message}`); }
  }

  // Parts that nearly touch blur together at small sizes.
  for (let a = 0; a < subs.length; a++) {
    for (let b = a + 1; b < subs.length; b++) {
      // A dot's centre stroke (a tiny circle drawn solid) is part of that dot.
      if (subs[a].length < 3 || subs[b].length < 3) continue;
      let min = Infinity;
      for (const p of subs[a]) for (const q of subs[b]) min = Math.min(min, Math.hypot(p[0] - q[0], p[1] - q[1]));
      if (min > 0.35 && min < 2.5) warnings.push(`Two parts are ${r3(min)}px apart (centre to centre); under 2.5px they merge at 16px`);
    }
  }

  // Bold draws 2.25 lines, so parts (and small round details) need more room: 3px centre to
  // centre leaves 0.75 of clear space. The part the dot stood for is drawn in Bold too.
  let boldSegs = segs;
  if (art.part) { try { boldSegs = [...segs, ...toSegments(art.part)]; } catch { /* reported above */ } }
  const boldSubs = sample(boldSegs);
  let boldMin = Infinity;
  for (let a = 0; a < boldSubs.length; a++) {
    for (let b = a + 1; b < boldSubs.length; b++) {
      let min = Infinity;
      for (const p of boldSubs[a]) for (const q of boldSubs[b]) min = Math.min(min, Math.hypot(p[0] - q[0], p[1] - q[1]));
      // A tiny circle's centre stroke sits inside its own ring.
      if ((boldSubs[a].length < 3 || boldSubs[b].length < 3) && min < STYLE.boldStroke / 2) continue;
      if (min > 0.35) boldMin = Math.min(boldMin, min);
    }
  }
  if (boldMin < BOLD_GAP) warnings.push(`In Bold two parts are ${r3(boldMin)}px apart (centre to centre); keep ${BOLD_GAP}px so the 2.25 lines do not merge`);
  return { errors, warnings: [...new Set(warnings)], box };
}

// ---------- Build ----------
function main() {
  const args = process.argv.slice(2);
  const check = args.includes('--check');
  const catalog = JSON.parse(readFileSync(join(root, 'artwork/catalog.json'), 'utf8'));

  // --set <name> --status <status> [--note <text>]: review an icon (used by /studio), then rebuild.
  const set = args.indexOf('--set');
  if (set !== -1) {
    const name = args[set + 1];
    const flag = (f) => { const i = args.indexOf(f); return i === -1 ? undefined : args[i + 1]; };
    const status = flag('--status');
    const note = flag('--note');
    if (!catalog.icons[name]) { console.error(`No icon called "${name}" in artwork/catalog.json`); process.exit(1); }
    if (!STATUSES.includes(status)) { console.error(`--status must be one of: ${STATUSES.join(', ')}`); process.exit(1); }
    catalog.icons[name].status = status;
    if (note?.trim()) catalog.icons[name].note = note.trim();
    else delete catalog.icons[name].note;
    writeFileSync(join(root, 'artwork/catalog.json'), JSON.stringify(catalog, null, 1) + '\n');
    console.log(`${name}: ${status}${note?.trim() ? ` (${note.trim()})` : ''}`);
  }
  const dir = join(root, 'artwork/outline');
  const files = readdirSync(dir).filter((f) => f.endsWith('.svg')).sort();
  const names = new Set(files.map((f) => basename(f, '.svg')));
  const order = [...Object.keys(catalog.icons).filter((k) => names.has(k)), ...[...names].filter((k) => !catalog.icons[k]).sort()];

  const all = [];
  let errorCount = 0, warnCount = 0;
  for (const name of order) {
    const meta = catalog.icons[name];
    let art, res;
    try {
      art = readArtwork(readFileSync(join(dir, `${name}.svg`), 'utf8'));
      res = checkIcon(name, meta, art, catalog.categories);
    } catch (e) {
      art = null;
      res = { errors: [e.message], warnings: [] };
    }
    errorCount += res.errors.length; warnCount += res.warnings.length;
    for (const e of res.errors) console.log(`  error  ${name}: ${e}`);
    if (check) for (const w of res.warnings) console.log(`  warn   ${name}: ${w}`);
    all.push({ name, meta, art, ...res });
  }
  for (const name of Object.keys(catalog.icons)) if (!names.has(name)) { console.log(`  error  ${name}: in catalog.json but artwork/outline/${name}.svg is missing`); errorCount++; }

  const counts = Object.fromEntries(STATUSES.map((s) => [s, all.filter((i) => i.meta?.status === s).length]));
  console.log(`Artwork: ${all.length} icons (${STATUSES.map((s) => `${counts[s]} ${s}`).join(', ')}), ${errorCount} errors, ${warnCount} warnings.`);
  if (check) process.exit(errorCount ? 1 : 0);

  const good = all.filter((i) => i.art && i.meta && !i.errors.length);
  const entry = (i) => {
    const o = { name: i.name, group: i.meta.category, hint: i.meta.hint ?? 'idle, active', gesture: i.meta.gesture };
    if (i.meta.loop) o.loop = i.meta.loop;
    if (i.art.origin) o.origin = i.art.origin;
    o.d = i.art.d;
    o.dot = i.art.dot;
    if (i.art.part) o.part = i.art.part;
    if (i.art.track) o.track = i.art.track;
    // Filled, duotone and glass: the solid region, the details inside it, and lines that cross its
    // edge, for the drawing as those styles show it (with the part the dot stood for).
    const v = deriveStyles(i.art.part ? `${i.art.d} ${i.art.part}` : i.art.d, i.art.area);
    for (const k of ['area', 'inner', 'cross']) if (v[k]) o[k] = v[k];
    return o;
  };
  const write = (rel, text) => { const p = join(root, rel); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, text); };
  write('icons/icons.json', JSON.stringify({
    $comment: 'Generated by scripts/artwork.mjs from artwork/ (approved icons only). Do not edit; edit artwork/outline/*.svg and artwork/catalog.json.',
    ...STYLE,
    icons: good.filter((i) => i.meta.status === 'approved').map(entry),
  }, null, 1) + '\n');
  write('database/data/artwork.json', JSON.stringify({
    style: { ...STYLE, live: LIVE },
    categories: catalog.categories,
    icons: all.map((i) => ({
      ...(i.art && i.meta ? entry(i) : { name: i.name, group: i.meta?.category ?? null, hint: '', gesture: i.meta?.gesture ?? 'pop', d: null, dot: null }),
      tags: i.meta?.tags ?? [],
      status: i.meta?.status ?? 'draft',
      note: i.meta?.note ?? null,
      errors: i.errors,
      warnings: i.warnings,
    })),
  }, null, 1) + '\n');
  if (errorCount) process.exitCode = 1;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
