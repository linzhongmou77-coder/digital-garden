// 种植时淡淡显示「哪里可以种」，和 placement.js 的判断用同一份占地数据
import { OUTER_WALL, INNER_WALLS, GATE, PATH_WIDTHS, VIEW } from '../config/scene.js';
import { footprintOf, waterOf, dryOf } from './placement.js';
import { dOf } from './paths.js';

export function plantableMarkup(layout, spec) {
  const r = spec.root, poly = (P, fill, w = 0) => `<polygon points="${P.join(' ')}" fill="${fill}" stroke="#000" stroke-width="${w * 2}" stroke-linejoin="round"/>`;
  let m = '';
  if (spec.habitat === 'water') {
    for (const o of layout.objects) { const W = waterOf(o); if (W) m += poly(W, '#fff', r) + dryOf(o).map(P => poly(P, '#000', r)).join(''); }
  } else {
    m = poly(OUTER_WALL, '#fff', r + 1) + poly(GATE, '#000', r);
    for (const o of layout.objects) for (const P of footprintOf(o)) m += poly(P, '#000', r * 0.8);
    if (!spec.onPaving) for (const v of layout.pavings) m += poly(v.points, '#000', r * 0.4);
    for (const p of layout.paths) m += `<path d="${dOf(p.nodes, p.curve)}" fill="none" stroke="#000" stroke-width="${PATH_WIDTHS[p.width].w + r * 0.8}" stroke-linejoin="round"/>`;
    if (layout.showInnerWalls) for (const [a, b] of INNER_WALLS) m += `<path d="${dOf([a, b])}" stroke="#000" stroke-width="${r * 2 + 3}" stroke-linecap="round"/>`;
  }
  return `<mask id="plantable" maskUnits="userSpaceOnUse" x="0" y="0" width="${VIEW.w}" height="${VIEW.h}">${m}</mask><rect width="${VIEW.w}" height="${VIEW.h}" fill="#fbf7cf" fill-opacity="0.42" mask="url(#plantable)"/>`;
}
