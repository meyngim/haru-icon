// Parse an SVG path (M L H V C S Q T A Z, absolute or relative) into absolute M / L / C / Z segments.
// Arcs become cubic curves, so every target (Flutter, video, length) needs only these four.

const ARGS = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7, Z: 0 };

function tokenize(d) {
  const out = [];
  const re = /([MLHVCSQTAZmlhvcsqtaz])|(-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)/g;
  let m;
  while ((m = re.exec(d))) out.push(m[1] ? m[1] : parseFloat(m[2]));
  return out;
}

function arcToCubics(x1, y1, rx, ry, phiDeg, fa, fs, x2, y2) {
  if (rx === 0 || ry === 0) return [[x1, y1, x2, y2, x2, y2]];
  const phi = (phiDeg * Math.PI) / 180, cos = Math.cos(phi), sin = Math.sin(phi);
  const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2;
  const x1p = cos * dx + sin * dy, y1p = -sin * dx + cos * dy;
  rx = Math.abs(rx); ry = Math.abs(ry);
  const lam = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
  if (lam > 1) { rx *= Math.sqrt(lam); ry *= Math.sqrt(lam); }
  const num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p;
  const den = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
  let co = Math.sqrt(Math.max(0, num / den));
  if (fa === fs) co = -co;
  const cxp = (co * rx * y1p) / ry, cyp = (-co * ry * x1p) / rx;
  const cx = cos * cxp - sin * cyp + (x1 + x2) / 2, cy = sin * cxp + cos * cyp + (y1 + y2) / 2;
  const ang = (ux, uy, vx, vy) => {
    const a = Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
    return a;
  };
  const t1 = ang(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let dt = ang((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
  if (!fs && dt > 0) dt -= 2 * Math.PI;
  if (fs && dt < 0) dt += 2 * Math.PI;
  const n = Math.max(1, Math.ceil(Math.abs(dt) / (Math.PI / 2)));
  const step = dt / n, k = (4 / 3) * Math.tan(step / 4);
  const pt = (t) => [cx + rx * Math.cos(t) * cos - ry * Math.sin(t) * sin, cy + rx * Math.cos(t) * sin + ry * Math.sin(t) * cos];
  const dv = (t) => [-rx * Math.sin(t) * cos - ry * Math.cos(t) * sin, -rx * Math.sin(t) * sin + ry * Math.cos(t) * cos];
  const res = [];
  for (let i = 0; i < n; i++) {
    const a = t1 + i * step, b = a + step;
    const p0 = pt(a), p3 = pt(b), d0 = dv(a), d3 = dv(b);
    res.push([p0[0] + k * d0[0], p0[1] + k * d0[1], p3[0] - k * d3[0], p3[1] - k * d3[1], p3[0], p3[1]]);
  }
  // snap the final point exactly
  res[res.length - 1][4] = x2; res[res.length - 1][5] = y2;
  return res;
}

export function toSegments(d) {
  const t = tokenize(d);
  const segs = [];
  let i = 0, cmd = null, x = 0, y = 0, sx = 0, sy = 0;
  // Last control points, for the smooth S and T commands.
  let lastC = null, lastQ = null;
  const quad = (qx, qy, ex, ey) => {
    segs.push({ t: 'C', p: [x + (2 / 3) * (qx - x), y + (2 / 3) * (qy - y), ex + (2 / 3) * (qx - ex), ey + (2 / 3) * (qy - ey), ex, ey] });
    lastQ = [qx, qy]; x = ex; y = ey;
  };
  while (i < t.length) {
    if (typeof t[i] === 'string') cmd = t[i++];
    if (!cmd) throw new Error('Path data must start with a command');
    const up = cmd.toUpperCase(), rel = cmd !== up;
    const n = ARGS[up];
    if (n === undefined) throw new Error('Unsupported path command ' + cmd);
    if (up === 'Z') { segs.push({ t: 'Z' }); x = sx; y = sy; lastC = lastQ = null; continue; }
    const a = t.slice(i, i + n); i += n;
    if (a.length < n || a.some((v) => typeof v !== 'number')) throw new Error(`Path command ${cmd} needs ${n} numbers`);
    const ox = rel ? x : 0, oy = rel ? y : 0;
    const prevC = lastC, prevQ = lastQ;
    lastC = lastQ = null;
    switch (up) {
      case 'S': {
        const [c1x, c1y] = prevC ? [2 * x - prevC[0], 2 * y - prevC[1]] : [x, y];
        segs.push({ t: 'C', p: [c1x, c1y, a[0] + ox, a[1] + oy, a[2] + ox, a[3] + oy] });
        lastC = [a[0] + ox, a[1] + oy]; x = a[2] + ox; y = a[3] + oy; break;
      }
      case 'Q': quad(a[0] + ox, a[1] + oy, a[2] + ox, a[3] + oy); break;
      case 'T': {
        const [qx, qy] = prevQ ? [2 * x - prevQ[0], 2 * y - prevQ[1]] : [x, y];
        quad(qx, qy, a[0] + ox, a[1] + oy); break;
      }
      case 'M': x = a[0] + ox; y = a[1] + oy; sx = x; sy = y; segs.push({ t: 'M', p: [x, y] }); cmd = rel ? 'l' : 'L'; break;
      case 'L': x = a[0] + ox; y = a[1] + oy; segs.push({ t: 'L', p: [x, y] }); break;
      case 'H': x = a[0] + (rel ? x : 0); segs.push({ t: 'L', p: [x, y] }); break;
      case 'V': y = a[0] + (rel ? y : 0); segs.push({ t: 'L', p: [x, y] }); break;
      case 'C': segs.push({ t: 'C', p: [a[0] + ox, a[1] + oy, a[2] + ox, a[3] + oy, a[4] + ox, a[5] + oy] }); lastC = [a[2] + ox, a[3] + oy]; x = a[4] + ox; y = a[5] + oy; break;
      case 'A': {
        const x2 = a[5] + ox, y2 = a[6] + oy;
        for (const c of arcToCubics(x, y, a[0], a[1], a[2], a[3], a[4], x2, y2)) segs.push({ t: 'C', p: c });
        x = x2; y = y2; break;
      }
      default: throw new Error('Unsupported path command ' + cmd);
    }
  }
  return segs.map((s) => (s.p ? { t: s.t, p: s.p.map((n) => +n.toFixed(3)) } : s));
}

export function toD(segs) {
  return segs.map((s) => (s.t === 'Z' ? 'Z' : s.t + s.p.join(' '))).join(' ');
}

export function pathLength(segs) {
  let len = 0, x = 0, y = 0, sx = 0, sy = 0;
  for (const s of segs) {
    if (s.t === 'M') { [x, y] = s.p; sx = x; sy = y; }
    else if (s.t === 'L') { len += Math.hypot(s.p[0] - x, s.p[1] - y); [x, y] = s.p; }
    else if (s.t === 'Z') { len += Math.hypot(sx - x, sy - y); x = sx; y = sy; }
    else {
      const [x1, y1, x2, y2, x3, y3] = s.p; let px = x, py = y;
      for (let k = 1; k <= 32; k++) {
        const u = k / 32, v = 1 - u;
        const qx = v * v * v * x + 3 * v * v * u * x1 + 3 * v * u * u * x2 + u * u * u * x3;
        const qy = v * v * v * y + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u * u * u * y3;
        len += Math.hypot(qx - px, qy - py); px = qx; py = qy;
      }
      x = x3; y = y3;
    }
  }
  return len;
}
