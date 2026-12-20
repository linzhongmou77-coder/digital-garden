// 摆放规则：占地、碰撞、外墙边界、前后遮挡
import { OBJECTS } from '../config/objects.js';
import { OUTER_WALL, INNER_WALLS, GATE, PATH_WIDTHS } from '../config/scene.js';
import { SPEC, variantOf } from './plants.js';
import { axisOf } from './ornaments.js';
import { polysOverlap, polyInside, segHitsPoly, columnAt, lerp, pointInPoly, distToPolyEdge, nearestOnSeg, pathPoints, dist } from './geometry.js';

export const DEF = Object.fromEntries(OBJECTS.map(o => [o.id, o]));
export const place = (def, pose, P) => P.map(([x, y]) => [pose.x + (pose.flip ? -1 : 1) * (x - def.anchor[0]), pose.y + y - def.anchor[1]]);
export const footprintOf = pose => DEF[pose.id].footprint.map(P => place(DEF[pose.id], pose, P));
export const sortBaseOf = pose => (DEF[pose.id].uprightBase || DEF[pose.id].footprint).map(P => place(DEF[pose.id], pose, P));

// 真正占住地面的部分：廊架只有柱脚
export function solidsOf(pose) {
  const def = DEF[pose.id], feet = footprintOf(pose);
  if (!def.posts) return feet;
  const [a, b, c, d] = feet[0], out = [], r = 1.6;
  for (let i = 0; i < def.posts; i++) for (const [p, q] of [[a, b], [d, c]]) {
    const [x, y] = lerp(p, q, i / (def.posts - 1));
    out.push([[x - r, y - r], [x + r, y - r], [x + r, y + r], [x - r, y + r]]);
  }
  return out;
}

// 廊架和水池相遇时，水池只算水面（略缩），柱脚可以立在池沿
const rimOf = pose => [DEF[pose.id].water].map(W => { const c = W.reduce((s, p) => [s[0] + p[0] / W.length, s[1] + p[1] / W.length], [0, 0]); return place(DEF[pose.id], pose, W.map(p => lerp(p, c, 0.08))); });
const against = (pose, other) => {
  const A = DEF[pose.id], B = DEF[other.id];
  if (A.posts && B.posts) return footprintOf(pose);
  return A.postsOnRim && B.posts ? rimOf(pose) : solidsOf(pose);
};

// 返回 null 表示可以放，否则返回原因
export function checkObject(layout, pose) {
  const solids = solidsOf(pose), feet = footprintOf(pose);
  if (!feet.every(P => polyInside(P, OUTER_WALL))) return '超出外墙了';
  if (feet.some(P => polysOverlap(P, GATE))) return '挡住正门了';
  if (layout.showInnerWalls && solids.some(P => INNER_WALLS.some(([a, b]) => segHitsPoly(a, b, P)))) return '和内墙重叠了';
  for (const other of layout.objects) {
    if (other.id === pose.id) continue;
    const theirs = against(other, pose);
    if (against(pose, other).some(P => theirs.some(Q => polysOverlap(P, Q)))) return `和${DEF[other.id].name}重叠了`;
  }
  return null;
}

export const inGarden = (p, tol = 0) => pointInPoly(p, OUTER_WALL) || distToPolyEdge(p, OUTER_WALL) <= tol;
export function segInGarden(p, q, tol = 12) {
  const n = Math.max(1, Math.ceil(Math.hypot(p[0] - q[0], p[1] - q[1]) / 8));
  for (let i = 0; i <= n; i++) if (!inGarden(lerp(p, q, i / n), tol)) return false;
  return true;
}

// ---------- 植物和小品 ----------
// 绿地上哪里都能种：只有真正被占住的地方不行。region.js 用同一组数画出可种区域。
export const ROOM = { wall: 1.5, plant: 2, water: 2 }; // 根部离墙线、两株之间、离池岸的最小距离
const onPath = (p, path) => { const w = PATH_WIDTHS[path.width].w / 2, P = pathPoints(path.nodes, path.curve); return P.some((q, i) => i && nearestOnSeg(p, P[i - 1], q).d < w); };
export const waterOf = pose => DEF[pose.id].water && place(DEF[pose.id], pose, DEF[pose.id].water);
export const dryOf = pose => (DEF[pose.id].dry || []).map(P => place(DEF[pose.id], pose, P));
// 种植时不能占的地面：廊架只有柱脚，锦鲤池按池岸和桥面，其余按占地
export const blockOf = pose => { const d = DEF[pose.id]; return d.shore ? [place(d, pose, d.shore), ...dryOf(pose), ...sortBaseOf(pose)] : solidsOf(pose); };
const edgeOf = spec => Math.max(ROOM.water, spec.under ? 4 : 0);
// 所在的水池；不在水面上返回 undefined。桥下可以有鱼，别的水生植物要避开桥面
export const pondAt = (layout, p, spec) => layout.objects.find(o => { const W = waterOf(o); return W && (!spec.pond || spec.pond === o.id) && pointInPoly(p, W) && distToPolyEdge(p, W) >= edgeOf(spec) && (spec.under || !dryOf(o).some(P => pointInPoly(p, P))); });
// 竹篱、长凳这类长东西，两头也要站得住
function feetOf(spec, plant) {
  const p = [plant.x, plant.y]; if (!spec.span) return [p];
  const [ax, ay] = axisOf(variantOf(spec, plant.variant)), k = plant.flip ? -1 : 1;
  return [p, ...[-1, -0.5, 0.5, 1].map(s => [p[0] + ax * k * spec.span * s, p[1] + ay * spec.span * s])];
}

// 能不能放在这里：null 表示可以，否则返回原因。garden 传空数组就只看布局。
export function checkPlant(layout, garden, plant) {
  const spec = SPEC[plant.species], at = [plant.x, plant.y];
  if (spec.habitat === 'water') { if (!pondAt(layout, at, spec)) return spec.pond ? `${spec.name}要养在${DEF[spec.pond].name}里` : '只能种在水面上'; }
  else for (const p of feetOf(spec, plant)) {
    if (!pointInPoly(p, OUTER_WALL)) return '要放在外墙里面';
    if (distToPolyEdge(p, OUTER_WALL) < ROOM.wall) return '贴着外墙了';
    if (pointInPoly(p, GATE)) return '挡住正门了';
    if (layout.showInnerWalls && INNER_WALLS.some(([a, b]) => nearestOnSeg(p, a, b).d < ROOM.wall)) return '贴着内墙了';
    const o = layout.objects.find(q => blockOf(q).some(P => pointInPoly(p, P)));
    if (o) return `${DEF[o.id].name}占着这里`;
    if (!spec.anywhere && layout.paths.some(q => onPath(p, q))) return '这里是小径';
    if (!spec.anywhere && !spec.onPaving && layout.pavings.some(v => pointInPoly(p, v.points))) return '这里是铺地';
  }
  const near = garden.find(g => g.id !== plant.id && SPEC[g.species] && dist(at, [g.x, g.y]) < ROOM.plant);
  return near ? `这里已经有${near.name || SPEC[near.species].name}了` : null;
}
// 紧挨在建筑或假山背后，会被挡住看不见
const behind = (layout, { x, y }) => layout.objects.some(o => DEF[o.id].shadow && footprintOf(o).some(P => { const [lo] = columnAt([P], x); return lo >= y - 1 && lo - y < 45; }));
// 从原位置一圈圈往外找最近的空位，先找看得见的，实在没有再放宽
export const nearestFree = (layout, garden, plant) => search(layout, garden, plant, 200, true) || search(layout, garden, plant, 520, false);
function search(layout, garden, plant, max, visible) {
  for (let d = 4; d < max; d += 5) {
    const n = Math.max(8, Math.round(d / 2.5));
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2, q = { ...plant, x: Math.round((plant.x + Math.cos(a) * d) * 10) / 10, y: Math.round((plant.y + Math.sin(a) * d) * 10) / 10 };
      if (!checkPlant(layout, garden, q) && !(visible && behind(layout, q))) return q;
    }
  }
  return null;
}
// 水池移动或翻转时，池里的水生植物跟着走
export function carryAquatics(before, after, garden) {
  return garden.map(g => {
    const a = g.parent && before.objects.find(o => o.id === g.parent), b = a && after.objects.find(o => o.id === g.parent);
    if (!b || (a.x === b.x && a.y === b.y && a.flip === b.flip)) return g;
    return { ...g, x: Math.round((b.x + (g.x - a.x) * (a.flip === b.flip ? 1 : -1)) * 10) / 10, y: Math.round((b.y + g.y - a.y) * 10) / 10 };
  });
}
// 布局改成 layout 后，哪些植物没地方站了
export const displaced = (layout, garden) => garden.filter(g => SPEC[g.species] && checkPlant(layout, [], g));

// ---- 遮挡：items = [{ key, polys, box:[x0,y0,x1,y1] }]，返回从后到前的顺序 ----
const spanX = polys => { const xs = polys.flat().map(p => p[0]); return [Math.min(...xs), Math.max(...xs)]; };
const midY = (polys, x) => { const [lo, hi] = columnAt(polys, x); return (lo + hi) / 2; };
export function depthSort(items) {
  const N = items.map(it => { const s = spanX(it.polys); return { it, s, y: Math.max(...it.polys.flat().map(p => p[1])), out: [], deg: 0 }; });
  for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) {
    const A = N[i], B = N[j], a = A.it.box, b = B.it.box;
    if (a[0] > b[2] || b[0] > a[2] || a[1] > b[3] || b[1] > a[3]) continue;
    const lo = Math.max(A.s[0], B.s[0]), hi = Math.min(A.s[1], B.s[1]);
    // 占地有共同的竖线就在那条线上比，否则比最靠近的两端
    const [xa, xb] = lo <= hi ? [(lo + hi) / 2, (lo + hi) / 2] : A.s[1] < B.s[0] ? [A.s[1], B.s[0]] : [A.s[0], B.s[1]];
    const d = midY(A.it.polys, xa) - midY(B.it.polys, xb);
    const [back, front] = d <= 0 ? [A, B] : [B, A];
    back.out.push(front); front.deg++;
  }
  const left = new Set(N), res = [];
  while (left.size) {
    let best = null;
    for (const n of left) if (n.deg === 0 && (!best || n.y < best.y)) best = n;
    if (!best) for (const n of left) if (!best || n.y < best.y) best = n;   // 极少见的循环遮挡
    left.delete(best); res.push(best.it); best.out.forEach(n => n.deg--);
  }
  return res;
}
