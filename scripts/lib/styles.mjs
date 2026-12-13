// Style variants from outline artwork.
//
// Every variant reuses the outline strokes. Filled, duotone and glass also need
// the icon's solid region (its "area") and the details that sit inside it:
//   area   closed outer shapes of the drawing, or <path id="area"> when the artwork gives one
//   inner  strokes that lie inside the area: filled cuts them out of the solid shape
//   cross  strokes that run partly inside it (a slash, an arrow through a door): filled draws them
//          with a gap around them so they stay visible against the solid shape
import { toSegments, toD } from './path.mjs';

/** Points along every subpath, about every 0.25px. */
export function samplePath(segs) {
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

/** Split path data into subpaths: { d, closed, pts }. */
export function subpaths(d) {
  const segs = toSegments(d);
  const groups = [];
  for (const s of segs) {
    if (s.t === 'M' || !groups.length) groups.push([]);
    groups[groups.length - 1].push(s);
  }
  return groups.map((g) => {
    const pts = samplePath(g)[0] ?? [];
    const [a, b] = [pts[0], pts[pts.length - 1]];
    const closed = g[g.length - 1].t === 'Z' || (pts.length > 2 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.01);
    return { d: toD(g), closed, pts };
  });
}

/** Is the point inside the polygon (even-odd ray cast)? */
export function inside([x, y], poly) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** Inside the polygon and clear of its edge, so lines drawn along an edge do not count. */
function within(p, poly) {
  if (!inside(p, poly)) return false;
  for (const q of poly) if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.6) return false;
  return true;
}

const containedIn = (pts, poly) => pts.filter((p) => inside(p, poly)).length / Math.max(1, pts.length);
const share = (pts, polys) => pts.filter((p) => polys.some((poly) => within(p, poly))).length / Math.max(1, pts.length);

/**
 * The solid region, inner details and crossing lines of an icon.
 * @param {string} d       outline path data
 * @param {string|null} areaD  hand-drawn area from the artwork, if any
 * @returns {{ area: string|null, inner: string|null, cross: string|null }}
 */
export function deriveStyles(d, areaD = null) {
  const subs = subpaths(d);
  let areaSubs;
  if (areaD) {
    areaSubs = subpaths(areaD);
  } else {
    // A tiny closed shape is a dot, drawn as a line in every style, not a shape to fill.
    const big = (s) => {
      const xs = s.pts.map((p) => p[0]), ys = s.pts.map((p) => p[1]);
      return Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) > 2.5;
    };
    const closed = subs.filter((s) => s.closed && big(s));
    // Outer shapes: closed subpaths that are not inside another closed subpath.
    areaSubs = closed.filter((s) => !closed.some((o) => o !== s && containedIn(s.pts, o.pts) > 0.9));
  }
  if (!areaSubs.length) return { area: null, inner: null, cross: null };
  const polys = areaSubs.map((s) => s.pts);
  const areaSet = new Set(areaD ? [] : areaSubs);
  const inner = [], cross = [];
  for (const s of subs) {
    if (areaSet.has(s)) continue;
    // A closed shape inside the area (a pupil, a lens, a meridian) is a detail even where it touches the edge.
    const k = s.closed && polys.some((poly) => containedIn(s.pts, poly) > 0.9) ? 1 : share(s.pts, polys);
    if (k >= 0.8) inner.push(s.d);
    else if (k >= 0.1) cross.push(s.d);
  }
  return {
    area: areaSubs.map((s) => s.d).join(' '),
    inner: inner.length ? inner.join(' ') : null,
    cross: cross.length ? cross.join(' ') : null,
  };
}
