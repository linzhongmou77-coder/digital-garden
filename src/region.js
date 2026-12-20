// 种植时淡淡显示「哪里可以种」，和 placement.js 的判断用同一份占地数据
import { OUTER_WALL, INNER_WALLS, GATE, PATH_WIDTHS, VIEW } from '../config/scene.js';
import { blockOf, waterOf, dryOf, ROOM } from './placement.js';
import { dOf } from './paths.js';

export function plantableMarkup(layout, spec) {
  const poly = (P, fill, w = 0) => `<polygon points="${P.join(' ')}" fill="${fill}" stroke="#000" stroke-width="${w * 2}" stroke-linejoin="round"/>`;
  let m = '';
  if (spec.habitat === 'water') {
    for (const o of layout.objects) { const W = waterOf(o); if (W && (!spec.pond || spec.pond === o.id)) m += poly(W, '#fff', spec.under ? 4 : ROOM.water) + (spec.under ? '' : dryOf(o).map(P => poly(P, '#000')).join('')); }
  } else {
    m = poly(OUTER_WALL, '#fff', ROOM.wall) + poly(GATE, '#000');
    for (const o of layout.objects) for (const P of blockOf(o)) m += poly(P, '#000');
    if (!spec.onPaving && !spec.anywhere) for (const v of layout.pavings) m += poly(v.points, '#000');
    if (!spec.anywhere) for (const p of layout.paths) m += `<path d="${dOf(p.nodes, p.curve)}" fill="none" stroke="#000" stroke-width="${PATH_WIDTHS[p.width].w}" stroke-linejoin="round" stroke-linecap="round"/>`;
    if (layout.showInnerWalls) for (const [a, b] of INNER_WALLS) m += `<path d="${dOf([a, b])}" stroke="#000" stroke-width="${ROOM.wall * 2}" stroke-linecap="round"/>`;
  }
  return `<mask id="plantable" maskUnits="userSpaceOnUse" x="0" y="0" width="${VIEW.w}" height="${VIEW.h}">${m}</mask><rect width="${VIEW.w}" height="${VIEW.h}" fill="#fbf7cf" fill-opacity="0.42" mask="url(#plantable)"/>`;
}
