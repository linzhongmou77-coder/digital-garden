// 纯几何函数，不碰 DOM
import { AXIS_A, AXIS_B } from '../config/scene.js';
const [ax, ay] = AXIS_A, [bx, by] = AXIS_B, DET = ax * by - ay * bx;

export const toAxes = ([x, y]) => [(x * by - y * bx) / DET, (ax * y - ay * x) / DET];
export const fromAxes = ([a, b]) => [a * ax + b * bx, a * ay + b * by];
export const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
export const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
export const round1 = v => Math.round(v * 10) / 10;
export const roundPt = p => [round1(p[0]), round1(p[1])];

export function pointInPoly([x, y], poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = poly[i], [d, f] = poly[j];
    if ((b > y) !== (f > y) && x < (d - a) * (y - b) / (f - b) + a) c = !c;
  }
  return c;
}
export function nearestOnSeg(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
  const t = L ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)) : 0;
  const q = [a[0] + dx * t, a[1] + dy * t];
  return { q, t, d: dist(p, q) };
}
export const distToPolyEdge = (p, poly) => Math.min(...poly.map((a, i) => nearestOnSeg(p, a, poly[(i + 1) % poly.length]).d));

const cross = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
// 真正交叉才算；仅端点相触或贴边不算
export function segsCross(p, q, r, s) {
  const E = 1e-6, d1 = cross(r, s, p), d2 = cross(r, s, q), d3 = cross(p, q, r), d4 = cross(p, q, s);
  return ((d1 > E && d2 < -E) || (d1 < -E && d2 > E)) && ((d3 > E && d4 < -E) || (d3 < -E && d4 > E));
}
const centroid = P => [P.reduce((s, p) => s + p[0], 0) / P.length, P.reduce((s, p) => s + p[1], 0) / P.length];
// 先向各自中心收缩一点点，贴边摆放不会误判为重叠
const shrink = (P, k = 0.002) => { const c = centroid(P); return P.map(p => lerp(p, c, k)); };
export function polysOverlap(P0, Q0) {
  const P = shrink(P0), Q = shrink(Q0);
  for (let i = 0; i < P.length; i++) for (let j = 0; j < Q.length; j++) if (segsCross(P[i], P[(i + 1) % P.length], Q[j], Q[(j + 1) % Q.length])) return true;
  return pointInPoly(P[0], Q) || pointInPoly(Q[0], P) || pointInPoly(centroid(P), Q) || pointInPoly(centroid(Q), P);
}
export function polyInside(P, outer) {
  return P.every(p => pointInPoly(p, outer)) && !P.some((p, i) => outer.some((o, j) => segsCross(p, P[(i + 1) % P.length], o, outer[(j + 1) % outer.length])));
}
export const segHitsPoly = (a, b, P) => pointInPoly(a, P) || pointInPoly(b, P) || P.some((p, i) => segsCross(a, b, p, P[(i + 1) % P.length]));

export function hull(points) {
  const P = [...points].sort((p, q) => p[0] - q[0] || p[1] - q[1]), half = L => { const h = []; for (const p of L) { while (h.length > 1 && cross(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  return [...half(P), ...half(P.reverse())];
}
// 一组多边形在竖线 x 处占据的纵向范围
export function columnAt(polys, x) {
  let lo = Infinity, hi = -Infinity;
  for (const P of polys) for (let i = 0; i < P.length; i++) {
    const [x1, y1] = P[i], [x2, y2] = P[(i + 1) % P.length];
    if (x < Math.min(x1, x2) || x > Math.max(x1, x2)) continue;
    const ys = x1 === x2 ? [y1, y2] : [y1 + (y2 - y1) * (x - x1) / (x2 - x1)];
    for (const y of ys) { lo = Math.min(lo, y); hi = Math.max(hi, y); }
  }
  return [lo, hi];
}

// ---- 曲线小径：Catmull-Rom，途经每个节点 ----
export function pathPoints(nodes, curve) {
  if (!curve || nodes.length < 3) return nodes;
  const out = [nodes[0]];
  for (let i = 0; i < nodes.length - 1; i++) {
    const p0 = nodes[i - 1] || nodes[i], p1 = nodes[i], p2 = nodes[i + 1], p3 = nodes[i + 2] || p2;
    const n = Math.max(4, Math.ceil(dist(p1, p2) / 8));
    for (let k = 1; k <= n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(d => 0.5 * (2 * p1[d] + (p2[d] - p0[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * t3)));
    }
  }
  return out;
}

// ---- 吸附 ----
const unit = ([x, y]) => { const l = Math.hypot(x, y); return [x / l, y / l]; };
export const MAIN_DIRS = [unit(AXIS_A), unit(AXIS_B)];
export const FLIP_DIRS = [unit([-ax, ay]), unit([-bx, by])];
export const projectDir = (from, p, d) => { const t = (p[0] - from[0]) * d[0] + (p[1] - from[1]) * d[1]; return [from[0] + d[0] * t, from[1] + d[1] * t]; };
// 把 p 投到经过 from 的若干方向里最近的一条上
export function snapDir(from, p, dirs = MAIN_DIRS) {
  let best = null;
  for (const d of dirs) { const q = projectDir(from, p, d), e = dist(p, q); if (!best || e < best.e) best = { q, e, d }; }
  return best.q;
}
const TOL = 0.9;
// 线段沿哪条主轴：'a'、'b' 或 null
export function segAxis(p, q) {
  const [a1, b1] = toAxes(p), [a2, b2] = toAxes(q);
  if (Math.abs(b1 - b2) < TOL) return 'a';
  return Math.abs(a1 - a2) < TOL ? 'b' : null;
}
// 从 p 到 q 的直角转折点；avoid 是上一段的方向，避免原路折返
export function elbow(p, q, prevAxis) {
  const [a1, b1] = toAxes(p), [a2, b2] = toAxes(q);
  if (Math.abs(a1 - a2) < TOL || Math.abs(b1 - b2) < TOL) return null;
  return prevAxis === 'a' ? fromAxes([a1, b2]) : prevAxis === 'b' ? fromAxes([a2, b1]) : Math.abs(a1 - a2) > Math.abs(b1 - b2) ? fromAxes([a2, b1]) : fromAxes([a1, b2]);
}
// 拖动节点 i 到 p，相邻的主轴线段跟着平移，保持平行
export function dragNodeOrtho(nodes, i, p) {
  const out = nodes.map(n => [...n]), axes = nodes.slice(1).map((n, k) => segAxis(nodes[k], n));
  out[i] = p;
  for (const dir of [-1, 1]) for (let k = i; nodes[k + dir]; k += dir) {
    const axis = axes[dir < 0 ? k - 1 : k]; if (!axis) break;
    const me = toAxes(out[k]), nb = toAxes(out[k + dir]), j = axis === 'a' ? 1 : 0;
    if (Math.abs(nb[j] - me[j]) < 1e-6) break;
    nb[j] = me[j]; out[k + dir] = fromAxes(nb);
  }
  return out;
}
// 拖动「新加的节点」：原本笔直的一段拐出一个直角折，两端不动
export function jogNode(prev, next, p) {
  const axis = segAxis(prev, next); if (!axis) return [p];
  const P = toAxes(prev), N = toAxes(next), M = toAxes(p);
  const far = axis === 'a' ? [(M[0] + N[0]) / 2, M[1]] : [M[0], (M[1] + N[1]) / 2];
  const c1 = axis === 'a' ? [M[0], P[1]] : [P[0], M[1]], c2 = axis === 'a' ? [far[0], N[1]] : [N[0], far[1]];
  return [c1, M, far, c2].map(fromAxes);
}
export function cleanNodes(nodes) {
  const out = [];
  for (const n of nodes) if (!out.length || dist(out.at(-1), n) > 1.5) out.push(n);
  for (let i = out.length - 2; i > 0; i--) if (nearestOnSeg(out[i], out[i - 1], out[i + 1]).d < 0.4) out.splice(i, 1);
  return out.map(roundPt);
}
// 从 from 沿方向 d 的直线与线段 ab 的交点；没有则为 null
export function lineHitsSeg(from, d, a, b) {
  const ex = b[0] - a[0], ey = b[1] - a[1], k = d[0] * ey - d[1] * ex;
  if (Math.abs(k) < 1e-9) return null;
  const t = ((from[1] - a[1]) * d[0] - (from[0] - a[0]) * d[1]) / k;
  return t >= 0 && t <= 1 ? [a[0] + ex * t, a[1] + ey * t] : null;
}
