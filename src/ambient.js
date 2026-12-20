// 小动态：开花的植物飘落花瓣。瀑布和生长动画在 CSS 里。系统开启「减少动态效果」时全部关闭。
import { layers, el, plantBox } from './render.js';
import { SPEC, inBloom, variantOf } from './plants.js';
import { currentMonth } from './season.js';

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
