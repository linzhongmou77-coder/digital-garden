// 小径与铺地的绘制。先画完所有描边，再画路面，交叉和相接处就不会留下边线。
import { PATH_WIDTHS } from '../config/scene.js';
import { pathPoints, dist, lerp, pointInPoly } from './geometry.js';
const EDGE = '#a9a08b', JOINT = '#c7bfac', FILL = { slab: '#e2dccd', gravel: 'url(#gravel)', step: '#ddd6c6' };
const f1 = v => v.toFixed(1);
export const dOf = (nodes, curve, close) => 'M' + pathPoints(nodes, curve).map(p => p.map(f1).join(',')).join('L') + (close ? 'Z' : '');
const stroke = (p, color, w, extra = '') => `<path d="${dOf(p.nodes, p.curve)}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linejoin="${p.curve ? 'round' : 'miter'}" ${extra}/>`;

function stones(p, placed, covers) {
  const w = PATH_WIDTHS[p.width].w, gap = w * 0.52 + 5, pts = pathPoints(p.nodes, p.curve);
  let out = '', need = gap * 0.4, k = 0;
  for (let i = 1; i < pts.length; i++) {
    const L = dist(pts[i - 1], pts[i]); let at = need;
    const ang = Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]) * 180 / Math.PI;
    for (; at <= L; at += gap) {
      const c = lerp(pts[i - 1], pts[i], at / L); k++;
      if (placed.some(q => dist(q, c) < gap * 0.85) || covers.some(P => pointInPoly(c, P))) continue;
      placed.push(c);
      const j = ((k * 37) % 11 - 5) / 5, len = w * 0.52, wid = w * (0.86 + 0.06 * j);
      out += `<g transform="translate(${f1(c[0])} ${f1(c[1])}) rotate(${f1(ang + j * 4)})"><rect x="${f1(-len / 2)}" y="${f1(-wid / 2)}" width="${f1(len)}" height="${f1(wid)}" rx="3" fill="${EDGE}" transform="translate(0.6 1.2)"/><rect x="${f1(-len / 2)}" y="${f1(-wid / 2)}" width="${f1(len)}" height="${f1(wid)}" rx="3" fill="${FILL.step}" stroke="${EDGE}" stroke-width="0.8"/></g>`;
    }
    need = at - L;
  }
  return out;
}

export function pathsMarkup(paths, pavings) {
  const solid = paths.filter(p => p.material !== 'step').sort((a, b) => PATH_WIDTHS[a.width].w - PATH_WIDTHS[b.width].w);
  const placed = []; let out = '';
  for (const p of paths) if (p.material === 'step') out += stones(p, placed, pavings.map(v => v.points));
  for (const v of pavings) out += `<path d="${dOf(v.points, false, true)}" fill="${EDGE}" stroke="${EDGE}" stroke-width="2.4" stroke-linejoin="miter"/>`;
  for (const p of solid) out += stroke(p, EDGE, PATH_WIDTHS[p.width].w + 3, `stroke-linecap="${p.curve ? 'round' : 'square'}"`);
  for (const p of solid) {
    const w = PATH_WIDTHS[p.width].w;
    out += stroke(p, FILL[p.material], w, `stroke-linecap="${p.curve ? 'round' : 'square'}"`);
    if (p.material === 'slab') out += stroke(p, JOINT, w, 'stroke-dasharray="1.2 7"');
  }
  for (const v of pavings) {
    out += `<path d="${dOf(v.points, false, true)}" fill="#e4dfd3"/>`;
    if (v.plain || v.points.length !== 4) continue;
    const [a, b, c, d] = v.points, n = Math.max(2, Math.round(dist(b, c) / 15));
    for (let i = 1; i < n; i++) { const p = lerp(b, c, i / n), q = lerp(a, d, i / n); out += `<path d="${dOf([p, q])}" stroke="#cfc8b8" stroke-width="0.7"/>`; }
  }
  return out;
}
