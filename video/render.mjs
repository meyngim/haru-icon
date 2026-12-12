#!/usr/bin/env node
// Haruicon video export.
// Renders each icon's state clip frame by frame (SVG -> PNG with resvg), then encodes with ffmpeg.
// Motion comes from icons/motion.json, the same source that generates haruicon.css.
//
//   node render.mjs [--icons check,bell|all] [--states active,success,loading,error|all]
//                   [--size 512] [--fps 60] [--formats webm,gif,mov,png]
//                   [--gif-size 128] [--gif-fps 30] [--crf 30]
//                   [--color #111111] [--accent #e4572e] [--bg transparent|#ffffff]
//                   [--pad 1] [--out video/out] [--jobs 4]

import { readFile, writeFile, mkdir, mkdtemp, rm, stat, readdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { tmpdir, availableParallelism } from 'node:os';
import { join, resolve, dirname, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { renderAsync } from '@resvg/resvg-js';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const { toSegments, pathLength } = await import(pathToFileURL(join(ROOT, 'scripts/lib/path.mjs')).href);

const ALL_STATES = ['active', 'success', 'loading', 'error'];
const ALL_FORMATS = ['webm', 'gif', 'mov', 'png'];
const LEAD_MS = 150; // rest pose before the motion
const TAIL_MS = 250; // rest pose after one-shot motion
const MAX_LOOP_MS = 3600; // longest seamless loop we accept before falling back
const DEFAULTS = { tx: 0, ty: 0, r: 0, s: 1, sx: 1, sy: 1, o: 1, dash: 0 };

// ---------- CLI ----------

function parseArgs(argv) {
  const o = {
    icons: 'all', states: 'active,success', size: 512, fps: 60, formats: 'webm,gif',
    'gif-size': 128, 'gif-fps': 30, crf: 30, color: '#111111', accent: null, bg: 'transparent',
    out: join(HERE, 'out'), jobs: 4, pad: 1,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') { o.help = true; continue; }
    if (!a.startsWith('--')) throw new Error(`Unexpected argument ${a}`);
    let [k, v] = a.slice(2).split(/=(.*)/s);
    if (v === undefined) v = argv[++i];
    if (!(k in o)) throw new Error(`Unknown option --${k}`);
    if (v === undefined) throw new Error(`Missing value for --${k}`);
    o[k] = v;
  }
  for (const k of ['size', 'fps', 'gif-size', 'gif-fps', 'crf', 'jobs', 'pad']) {
    o[k] = Number(o[k]);
    if (!Number.isFinite(o[k]) || o[k] < 0 || (o[k] === 0 && k !== 'pad')) throw new Error(`--${k} must be a positive number`);
  }
  o.out = resolve(process.cwd(), o.out);
  return o;
}

const HELP = `Usage: node render.mjs [options]
  --icons     check,bell | all            (default all)
  --states    active,success,loading,error | all   (default active,success)
  --size      px for webm/mov/png          (default 512)
  --fps       frames per second            (default 60)
  --formats   webm,gif,mov,png             (default webm,gif)
  --gif-size  px for gif                   (default 128)
  --gif-fps   gif frame rate               (default 30)
  --crf       VP9 quality, higher = smaller (default 30)
  --color     line colour                  (default #111111)
  --accent    dot colour                   (default accent from icons.json)
  --bg        transparent | #ffffff        (default transparent)
  --pad       margin around the 24 grid, in grid units, so motion that leaves
              the icon box is not cut off (the web SVG has overflow:visible) (default 1)
  --out       output folder                (default video/out)
  --jobs      clips rendered at once       (default 4)`;

// ---------- motion math ----------

/** CSS cubic-bezier(x1,y1,x2,y2): returns y for a given x (progress) in [0,1]. */
export function cubicBezier(x1, y1, x2, y2) {
  if (x1 === y1 && x2 === y2) return (x) => x; // linear
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t) => ((ax * t + bx) * t + cx) * t;
  const sy = (t) => ((ay * t + by) * t + cy) * t;
  const dsx = (t) => (3 * ax * t + 2 * bx) * t + cx;
  const solveT = (x) => {
    let t = x;
    for (let i = 0; i < 8; i++) { // Newton
      const err = sx(t) - x;
      if (Math.abs(err) < 1e-7) return t;
      const d = dsx(t);
      if (Math.abs(d) < 1e-6) break;
      t -= err / d;
    }
    let lo = 0, hi = 1; t = x; // bisection fallback
    if (t < lo) return lo;
    if (t > hi) return hi;
    for (let i = 0; i < 60 && lo < hi; i++) {
      const v = sx(t);
      if (Math.abs(v - x) < 1e-7) return t;
      if (x > v) lo = t; else hi = t;
      t = (lo + hi) / 2;
    }
    return t;
  };
  return (x) => (x <= 0 ? 0 : x >= 1 ? 1 : sy(solveT(x)));
}

/** Value of every key at progress p (0..1) of one animation, with the easing on each segment. */
export function sampleAnimation(anim, ease, p) {
  const fr = anim.frames;
  let k = 0;
  while (k < fr.length - 2 && p > fr[k + 1][0]) k++;
  const [t0, a0] = fr[k], [t1, a1] = fr[Math.min(k + 1, fr.length - 1)];
  const u = t1 > t0 ? Math.min(1, Math.max(0, (p - t0) / (t1 - t0))) : 1;
  const e = ease(u);
  const out = {};
  for (const key of Object.keys(DEFAULTS)) {
    const a = a0[key] ?? DEFAULTS[key], b = a1[key] ?? DEFAULTS[key];
    out[key] = a + (b - a) * e;
  }
  return out;
}

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
const lcm = (a, b) => (a * b) / gcd(a, b);

/** The animations that run for icon + state (all start together), and the clip timeline. */
export function planClip(icon, state, motion, fps) {
  const rules = motion.states[state];
  if (!rules) throw new Error(`Unknown state ${state}`);
  const names = [];
  for (const r of rules) {
    if (r === '$gesture') names.push(icon.gesture);
    else if (r === '$loop') { if (icon.loop === 'spin') names.push('spin-loop'); }
    else if (r === '$success') names.push(icon.gesture === 'draw' ? 'draw' : 'settle');
    else names.push(r);
  }
  const anims = names.map((n) => {
    const a = motion.animations[n];
    if (!a) throw new Error(`Icon ${icon.name}: unknown animation ${n}`);
    return { name: n, ...a, easeFn: cubicBezier(...motion.easings[a.ease]) };
  });
  const loops = anims.filter((a) => a.loop);
  const frameMs = 1000 / fps;
  if (loops.length) {
    // Seamless loop: no rest pose (it would stall the loop). Prefer one full common period;
    // if that is too long, use 2 cycles of the longest loop and accept a seam on the others.
    const periods = loops.map((a) => a.ms);
    const common = periods.reduce(lcm);
    let ms, seam = [];
    if (common <= MAX_LOOP_MS) {
      ms = common;
      while (ms < 1500) ms += common; // at least ~1.5 s so it reads as a loop
    } else {
      ms = 2 * Math.max(...periods);
      seam = loops.filter((a) => ms % a.ms !== 0).map((a) => `${a.name} ends at ${(ms % a.ms) / a.ms * 100}% of its cycle`);
    }
    const frames = Math.round(ms / frameMs);
    return { anims, loop: true, motionMs: ms, lead: 0, totalMs: ms, frames, seam };
  }
  const motionMs = Math.max(...anims.map((a) => a.ms));
  const totalMs = LEAD_MS + motionMs + TAIL_MS;
  // one-shot: frame i shows time i/fps; include a final frame at the end of the tail.
  const frames = Math.round(totalMs / frameMs) + 1;
  return { anims, loop: false, motionMs, lead: LEAD_MS, totalMs, frames, seam: [] };
}

/** Target values (body, dot, path) at clip time ms. */
export function poseAt(plan, ms) {
  const pose = { body: { ...DEFAULTS }, dot: { ...DEFAULTS }, path: { ...DEFAULTS } };
  const local = ms - plan.lead;
  for (const a of plan.anims) {
    let p;
    if (a.loop) p = (((local % a.ms) + a.ms) % a.ms) / a.ms;
    else if (local < 0 || local >= a.ms) continue; // before/after: no animation (fill-mode none) = rest
    else p = local / a.ms;
    pose[a.target] = sampleAnimation(a, a.easeFn, p);
  }
  return pose;
}

// ---------- SVG ----------

const f = (n) => +n.toFixed(4);

export function frameSvg(icon, style, pose, opt) {
  const [cx, cy] = icon.dot;
  const [ox, oy] = icon.origin || [12, 12];
  const b = pose.body, d = pose.dot, p = pose.path;
  const bodyT = `translate(${ox} ${oy}) translate(${f(b.tx)} ${f(b.ty)}) rotate(${f(b.r)}) scale(${f(b.sx * b.s)} ${f(b.sy * b.s)}) translate(${-ox} ${-oy})`;
  const dotT = `translate(${cx} ${cy}) scale(${f(d.s)}) translate(${-cx} ${-cy})`;
  let dash = '';
  if (p.dash > 0) {
    const L = icon._len;
    dash = ` stroke-dasharray="${f(L)} ${f(L)}" stroke-dashoffset="${f(p.dash * L)}"`;
  }
  const bodyOpacity = b.o !== 1 ? ` opacity="${f(b.o)}"` : '';
  const pad = opt.pad ?? 0, box = 24 + 2 * pad;
  const bg = opt.bg && opt.bg !== 'transparent' ? `<rect x="${-pad}" y="${-pad}" width="${box}" height="${box}" fill="${opt.bg}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${opt.size}" height="${opt.size}" viewBox="${-pad} ${-pad} ${box} ${box}" fill="none">${bg}` +
    `<defs><mask id="k" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">` +
    `<rect width="24" height="24" fill="#fff"/><circle cx="${cx}" cy="${cy}" r="${style.knockout}" fill="#000"/></mask></defs>` +
    `<g transform="${bodyT}"${bodyOpacity}>` +
    `<path d="${icon.d}" stroke="${opt.color}" stroke-width="${style.stroke}" stroke-linecap="round" stroke-linejoin="round" mask="url(#k)"${dash}/>` +
    `<circle cx="${cx}" cy="${cy}" r="${style.dotRadius}" fill="${opt.accent}" transform="${dotT}" opacity="${f(d.o)}"/>` +
    `</g></svg>`;
}

// ---------- process helpers ----------

function run(cmd, args) {
  return new Promise((res, rej) => {
    const ch = spawn(cmd, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    ch.stderr.on('data', (c) => { err += c; if (err.length > 20000) err = err.slice(-20000); });
    ch.on('error', rej);
    ch.on('close', (code) => (code === 0 ? res() : rej(new Error(`${cmd} exited ${code}\n${err.slice(-2000)}`))));
  });
}

async function pool(items, n, fn) {
  const results = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (next < items.length) { const i = next++; results[i] = await fn(items[i], i); }
  }));
  return results;
}

async function renderFrames(icon, style, plan, opt, size, fps, dir) {
  await mkdir(dir, { recursive: true });
  const frameMs = 1000 / fps;
  const frames = plan.loop ? Math.round(plan.totalMs / frameMs) : Math.round(plan.totalMs / frameMs) + 1;
  const bg = opt.bg && opt.bg !== 'transparent' ? opt.bg : undefined;
  for (let i = 0; i < frames; i++) {
    const svg = frameSvg(icon, style, poseAt(plan, i * frameMs), { ...opt, size });
    const png = await renderAsync(svg, { fitTo: { mode: 'width', value: size }, background: bg, font: { loadSystemFonts: false } });
    await writeFile(join(dir, String(i + 1).padStart(4, '0') + '.png'), png.asPng());
  }
  return frames;
}

const ffBase = ['-hide_banner', '-loglevel', 'error', '-y'];

async function encode(format, dir, fps, file, opt) {
  const input = ['-framerate', String(fps), '-i', join(dir, '%04d.png')];
  if (format === 'webm') {
    await run('ffmpeg', [...ffBase, ...input, '-c:v', 'libvpx-vp9', '-pix_fmt', 'yuva420p', '-b:v', '0', '-crf', String(opt.crf),
      '-auto-alt-ref', '0', '-row-mt', '1', '-an', file]);
  } else if (format === 'mov') {
    await run('ffmpeg', [...ffBase, ...input, '-c:v', 'prores_ks', '-profile:v', '4444', '-pix_fmt', 'yuva444p10le',
      '-vendor', 'apl0', '-an', file]);
  } else if (format === 'gif') {
    const palette = join(dir, 'palette.png');
    await run('ffmpeg', [...ffBase, ...input, '-vf', 'palettegen=reserve_transparent=1:stats_mode=full', palette]);
    await run('ffmpeg', [...ffBase, ...input, '-i', palette, '-lavfi', '[0:v][1:v]paletteuse=alpha_threshold=128:dither=none',
      '-loop', '0', file]);
  }
}

// ---------- main ----------

async function main() {
  const opt = parseArgs(process.argv.slice(2));
  if (opt.help) { console.log(HELP); return; }

  const iconsJson = JSON.parse(await readFile(join(ROOT, 'icons/icons.json'), 'utf8'));
  const motion = JSON.parse(await readFile(join(ROOT, 'icons/motion.json'), 'utf8'));
  const style = { stroke: iconsJson.stroke, dotRadius: iconsJson.dotRadius, knockout: iconsJson.knockout };
  opt.accent ??= iconsJson.accent;

  const byName = new Map(iconsJson.icons.map((i) => [i.name, i]));
  const iconNames = opt.icons === 'all' ? [...byName.keys()] : opt.icons.split(',').map((s) => s.trim()).filter(Boolean);
  for (const n of iconNames) if (!byName.has(n)) throw new Error(`Unknown icon "${n}"`);
  const states = opt.states === 'all' ? ALL_STATES : opt.states.split(',').map((s) => s.trim()).filter(Boolean);
  for (const s of states) if (!ALL_STATES.includes(s)) throw new Error(`Unknown state "${s}" (use ${ALL_STATES.join(', ')})`);
  const formats = opt.formats === 'all' ? ALL_FORMATS : opt.formats.split(',').map((s) => s.trim()).filter(Boolean);
  for (const s of formats) if (!ALL_FORMATS.includes(s)) throw new Error(`Unknown format "${s}" (use ${ALL_FORMATS.join(', ')})`);

  for (const fmt of formats) await mkdir(join(opt.out, fmt), { recursive: true });
  const tmpRoot = await mkdtemp(join(tmpdir(), 'haruicon-video-'));
  const ext = { webm: 'webm', gif: 'gif', mov: 'mov' };

  const jobs = [];
  for (const name of iconNames) for (const state of states) jobs.push({ icon: byName.get(name), state });
  const seams = new Set();
  const started = Date.now();
  let done = 0;

  try {
    const results = await pool(jobs, opt.jobs, async ({ icon, state }) => {
      icon._len ??= pathLength(toSegments(icon.d));
      const clip = `${icon.name}-${state}`;
      const plan = planClip(icon, state, motion, opt.fps);
      for (const s of plan.seam) seams.add(`${state}: ${s}`);
      const work = join(tmpRoot, clip);
      const outFiles = [];
      const video = formats.filter((x) => x === 'webm' || x === 'mov');
      let frames = 0;
      if (video.length || formats.includes('png')) {
        // the png sequence is rendered straight into its output folder; videos read from it or from temp
        const dir = formats.includes('png') ? join(opt.out, 'png', clip) : join(work, 'full');
        if (formats.includes('png')) await rm(dir, { recursive: true, force: true });
        frames = await renderFrames(icon, style, plan, opt, opt.size, opt.fps, dir);
        if (formats.includes('png')) outFiles.push(dir);
        for (const fmt of video) {
          const file = join(opt.out, fmt, `${clip}.${ext[fmt]}`);
          await encode(fmt, dir, opt.fps, file, opt);
          outFiles.push(file);
        }
      }
      if (formats.includes('gif')) {
        const dir = join(work, 'gif');
        await renderFrames(icon, style, plan, opt, opt['gif-size'], opt['gif-fps'], dir);
        const file = join(opt.out, 'gif', `${clip}.gif`);
        await encode('gif', dir, opt['gif-fps'], file, opt);
        outFiles.push(file);
      }
      await rm(work, { recursive: true, force: true });
      done++;
      if (process.stdout.isTTY) process.stdout.write(`\r  ${done}/${jobs.length} ${clip.padEnd(28)}`);
      return { clip, ms: plan.totalMs, frames, loop: plan.loop, outFiles };
    });
    if (process.stdout.isTTY) process.stdout.write('\n');

    let bytes = 0, files = 0;
    const sizeOf = async (p) => {
      const s = await stat(p);
      if (!s.isDirectory()) return s.size;
      let t = 0;
      for (const e of await readdir(p)) t += (await stat(join(p, e))).size;
      return t;
    };
    for (const r of results) for (const p of r.outFiles) { bytes += await sizeOf(p); files++; }
    const secs = ((Date.now() - started) / 1000).toFixed(1);
    console.log(`Haruicon video: ${results.length} clips (${iconNames.length} icons x ${states.join('/')}), formats ${formats.join(', ')}`);
    console.log(`  size ${opt.size}px @ ${opt.fps} fps, pad ${opt.pad}${formats.includes('gif') ? `, gif ${opt['gif-size']}px @ ${opt['gif-fps']} fps` : ''}`);
    const lens = [...new Set(results.map((r) => `${r.clip.split('-').pop()} ${r.ms} ms${r.loop ? ' loop' : ''}`))];
    console.log(`  clip lengths: ${lens.sort().join('; ')}`);
    for (const s of seams) console.log(`  note: loop seam, ${s}`);
    console.log(`  wrote ${files} outputs, ${(bytes / 1048576).toFixed(1)} MB, to ${relative(process.cwd(), opt.out) || '.'} in ${secs} s`);
  } finally {
    await rm(tmpRoot, { recursive: true, force: true });
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  main().catch((e) => { console.error(`\nrender failed: ${e.message}`); process.exit(1); });
}
