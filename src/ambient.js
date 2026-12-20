// 小动态：花瓣飘落（CSS）、小动物和瀑布（这里的节拍器）。系统开启「减少动态效果」时全部关闭。
import { layers, el, plantBox, liveParts } from './render.js';
import { SPEC, inBloom, variantOf, rng } from './plants.js';
import { currentMonth } from './season.js';
import { DEF } from './placement.js';
import { pointInPoly, distToPolyEdge, pathPoints, dist, lerp } from './geometry.js';

const MAX = 14, calm = matchMedia('(prefers-reduced-motion: reduce)');
let group = null, last = '';
export function petals(garden, on) {
  const month = currentMonth(), list = on && !calm.matches ? garden.filter(g => SPEC[g.species]?.flower && inBloom(SPEC[g.species], g.growth, month)) : [];
  const key = list.map(g => [g.id, g.x, g.y, g.variant].join()).join('|') + month;
  if (key === last) return;
  last = key; group?.remove(); group = null;
  if (!list.length) return;
  group = el('g', { class: 'petals' }, layers.air);
  for (let i = 0; i < Math.min(MAX, list.length * 4); i++) {
    const g = list[i % list.length], v = variantOf(SPEC[g.species], g.variant), b = plantBox(g.id); if (!b) continue;
    const w = (b[2] - b[0]) * 0.3, h = -b[1], x = g.x + (Math.random() * 2 - 1) * w, y = g.y - h * (0.45 + Math.random() * 0.4);
    const p = el('g', { transform: `translate(${x.toFixed(1)} ${y.toFixed(1)})` }, group);
    el('ellipse', { class: 'petal', rx: 1.8, ry: 1.1, fill: v.mass?.[1] || v.color, style: `--dx:${(10 + Math.random() * 22).toFixed(0)}px;--dy:${(g.y - y + Math.random() * 8).toFixed(0)}px;animation-duration:${(6 + Math.random() * 5).toFixed(1)}s;animation-delay:-${(Math.random() * 11).toFixed(1)}s` }, p);
  }
}

// ---------- 小动物 ----------
// 锦鲤的路线：在池子里随机找几个点连成一圈，整圈都不碰池岸；桥在鱼的上面，可以从桥下游过
const routes = new Map();
function routeFor(id, W, from) {
  const key = [id, from.map(Math.round)].join(), hit = routes.get(id); if (hit?.key === key) return hit;
  const rnd = rng(id + 'swim'), ok = (p, m) => pointInPoly(p, W) && distToPolyEdge(p, W) >= m, xs = W.map(p => p[0]), ys = W.map(p => p[1]);
  const free = (a, b) => { const n = Math.ceil(dist(a, b) / 3) || 1; for (let i = 0; i <= n; i++) if (!ok(lerp(a, b, i / n), 4)) return false; return true; };
  const N = [from];
  for (let i = 0; i < 400 && N.length < 7; i++) {
    const p = [Math.min(...xs) + rnd() * (Math.max(...xs) - Math.min(...xs)), Math.min(...ys) + rnd() * (Math.max(...ys) - Math.min(...ys))], d = dist(p, N.at(-1));
    if (ok(p, 6) && d > 16 && d < 60 && free(N.at(-1), p)) N.push(p);
  }
  const back = [...N, ...N.slice(1, -1).reverse(), from], curve = pathPoints(back, true), P = curve.every(p => ok(p, 2.5)) ? curve : back; // 原路折回，保证首尾相接
  const at = [0]; for (let i = 1; i < P.length; i++) at.push(at[i - 1] + dist(P[i - 1], P[i]));
  const route = { key, P, at, len: at.at(-1) }; routes.set(id, route); return route;
}
export function swimAt(id, W, from, t) {
  const R = routeFor(id, W, from); if (R.len < 1) return { p: from, a: 0 };
  const s = (t * 5) % R.len; let i = 1; while (R.at[i] < s) i++;
  const p = lerp(R.P[i - 1], R.P[i], (s - R.at[i - 1]) / (R.at[i] - R.at[i - 1] || 1));
  return { p, a: Math.atan2(R.P[i][1] - R.P[i - 1][1], R.P[i][0] - R.P[i - 1][0]) * 180 / Math.PI };
}
const bump = (u, a, b) => u > a && u < b ? Math.sin((u - a) / (b - a) * Math.PI) : 0; // 在 a–b 之间起落一次
const MOVES = {
  hop: t => { const u = t % 6, h = bump(u, 0, 0.35) + bump(u, 0.4, 0.75), back = bump(u, 3, 6); return `translate(${(u < 3 ? -Math.min(u, 0.75) * 8 : -6 + 6 * (u - 3) / 3).toFixed(1)} ${(-3.4 * h - (back ? Math.abs(Math.sin(u * 9)) * 1.2 : 0)).toFixed(1)})`; },
  flutter: t => `translate(${(13 * Math.sin(t * 0.7) + 5 * Math.sin(t * 1.9)).toFixed(1)} ${(-6 * Math.sin(t * 1.1) - 3 * Math.sin(t * 2.7)).toFixed(1)}) scale(${(0.3 + 0.7 * Math.abs(Math.sin(t * 8))).toFixed(2)} 1)`,
  drift: t => `translate(${(3.2 * Math.sin(t * 0.32)).toFixed(1)} ${(1.1 * Math.sin(t * 0.5) + 0.4 * Math.sin(t * 2)).toFixed(1)})`,
  peek: t => `translate(${(-2.4 * Math.max(0, Math.sin(t * 0.45))).toFixed(1)} 0)`,
  tail: t => `rotate(${(13 * Math.sin(t * 1.5)).toFixed(1)} -3.6 -1.4)`,
  dip: t => `rotate(${(62 * bump(t % 11, 6, 8.4)).toFixed(1)} 3.4 -14.6)`,
  tip: t => { const u = t % 8, a = u < 6.4 ? u / 6.4 * 5 : 5 + 27 * bump(u, 6.4, 7.6); return `rotate(${a.toFixed(1)} -8 -9.4)`; },
};
const STEP = 100; // 每秒 10 次、所有动物一起动，只重绘一遍
let on = false, raf = 0, before = 0;
function frame(now) {
  raf = requestAnimationFrame(frame);
  if (now - before < STEP - 8) return;
  before = now; tick(now / 1000);
}
export function tick(t) {
  layers.flow?.setAttribute('stroke-dashoffset', (-(t * 26) % 64).toFixed(0));
  for (const { g, spec, act, pond, local } of liveParts()) {
    if (!spec.move || !act) continue;
    const tt = t + rng(g.id)() * 60;
    if (spec.move !== 'swim') { act.setAttribute('transform', MOVES[spec.move](tt)); continue; }
    if (!pond) continue;
    const { p, a } = swimAt(g.id, DEF[pond.id].water, local, tt), k = g.flip ? -1 : 1;
    act.setAttribute('transform', `translate(${((p[0] - local[0]) * k).toFixed(1)} ${(p[1] - local[1]).toFixed(1)}) rotate(${(k < 0 ? 180 - a : a).toFixed(0)})`);
  }
}
export function critters(want) {
  want = want && !calm.matches; if (want === on) return;
  on = want; cancelAnimationFrame(raf);
  if (on) raf = requestAnimationFrame(frame);
  else for (const { act } of liveParts()) act?.removeAttribute('transform'); // 编辑时回到放置的位置，方便点选
}
