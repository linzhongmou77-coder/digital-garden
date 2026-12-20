// 画面：底图 → 小径 → 水面 → 影子 → 建筑/墙/山石（按前后排序）→ 近处的树
import { VIEW, OUTER_WALL, GATE, SHADOW_OFFSET } from '../config/scene.js';
import { OBJECTS } from '../config/objects.js';
import { DEF, depthSort, footprintOf, sortBaseOf } from './placement.js';
import { pathsMarkup, dOf } from './paths.js';
import { SPEC, drawPlant, growthAtStage } from './plants.js';
import { currentMonth, preview } from './season.js';
import { plantableMarkup } from './region.js';
import { hull } from './geometry.js';
import { PATH_WIDTHS } from '../config/scene.js';
const NS = 'http://www.w3.org/2000/svg';
export const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent?.append(e); return e; };

const L = {}; let fixed = [], boxes = {}, parts = {}, lastOrder = '', garden = [];
const plants = new Map(); // 植物编号 → { key, el, box, r }，参数没变就不重画
export const layers = L;

export async function initScene(root) {
  // 几张叠放的画布：拖动时只重绘 mid，几千个图形的树林不用跟着重画
  const [back, svg, front, air, over] = ['back', 'mid', 'front', 'air', 'over'].map(c => el('svg', { class: c }, root));
  svg.innerHTML = `<defs>
    <clipPath id="lawn"><polygon points="${OUTER_WALL.join(' ')}"/></clipPath>
    <pattern id="gravel" width="13" height="11" patternUnits="userSpaceOnUse"><rect width="13" height="11" fill="#d9d1bf"/><g fill="#b9af99"><circle cx="2" cy="2.4" r="0.9"/><circle cx="7.6" cy="1.2" r="0.7"/><circle cx="10.8" cy="5" r="1"/><circle cx="4.6" cy="6.3" r="0.8"/><circle cx="8.2" cy="8.7" r="0.9"/><circle cx="1.4" cy="9.4" r="0.7"/></g><g fill="#efe9db"><circle cx="5" cy="3.4" r="0.8"/><circle cx="12" cy="9.2" r="0.8"/><circle cx="8.4" cy="4.7" r="0.6"/><circle cx="3.6" cy="9.8" r="0.6"/></g></pattern>
  </defs>`;
  el('image', { href: 'assets/base-far.svg', width: VIEW.w, height: VIEW.h }, back);
  L.paths = el('g', { 'clip-path': 'url(#lawn)' }, svg);
  L.pathHits = el('g', {}, svg);
  L.water = el('g', {}, svg);
  L.region = el('g', { 'pointer-events': 'none' }, svg);
  L.shadows = el('g', { fill: '#2f3a2a', opacity: 0.2, 'pointer-events': 'none', 'clip-path': 'url(#lawn)' }, svg);
  L.sorted = el('g', {}, svg);
  front.innerHTML = `<defs><radialGradient id="vig" cx="0.5" cy="0.55" r="0.75"><stop offset="0.6" stop-color="#f5f1e7" stop-opacity="0"/><stop offset="1" stop-color="#f5f1e7"/></radialGradient>
    ${[['l', 0, 0, 1, 0], ['r', 1, 0, 0, 0], ['t', 0, 0, 0, 1], ['b', 0, 1, 0, 0]].map(([k, a, b, c, d]) => `<linearGradient id="fade-${k}" x1="${a}" y1="${b}" x2="${c}" y2="${d}"><stop offset="0" stop-color="#f5f1e7"/><stop offset="1" stop-color="#f5f1e7" stop-opacity="0"/></linearGradient>`).join('')}</defs>`;
  el('image', { href: 'assets/near-trees.svg', width: VIEW.w, height: VIEW.h, class: 'near-trees' }, front);
  const fade = el('g', {}, front), { w, h } = VIEW, s = 70;
  el('rect', { width: w, height: h, fill: 'url(#vig)' }, fade);
  // 视野比原图宽时，边缘淡出到纸色；多出 1px 防止露缝
  el('rect', { x: -1, y: -1, width: s, height: h + 2, fill: 'url(#fade-l)' }, fade); el('rect', { x: w - s + 1, y: -1, width: s, height: h + 2, fill: 'url(#fade-r)' }, fade);
  el('rect', { x: -1, y: -1, width: w + 2, height: s, fill: 'url(#fade-t)' }, fade); el('rect', { x: -1, y: h - s + 1, width: w + 2, height: s, fill: 'url(#fade-b)' }, fade);
  L.air = air; L.overlay = el('g', {}, over);

  const res = await fetch('assets/objects.svg'); if (!res.ok) throw new Error('assets/objects.svg ' + res.status);
  const doc = new DOMParser().parseFromString(await res.text(), 'image/svg+xml');
  const take = n => document.importNode(n, true), bb = e => { const b = e.getBBox({ stroke: true }); return [b.x - 4, b.y - 4, b.x + b.width + 4, b.y + b.height + 4]; };
  for (const def of OBJECTS) {
    const src = doc.getElementById('obj-' + def.id), p = parts[def.id] = {};
    for (const k of ['ground', 'upright']) {
      const n = src.querySelector(`[data-part="${k}"]`); if (!n) continue;
      const g = p[k] = el('g', { 'data-obj': def.id, class: 'obj' }, k === 'ground' ? L.water : L.sorted); g.append(...take(n).childNodes);
      if (k === 'upright') boxes[def.id] = bb(g);
    }
  }
  // 锦鲤游在水面和桥面之间
  const pond = parts['koi-pond']; pond.fish = el('g', {}); pond.ground.insertBefore(pond.fish, pond.ground.children[3]);
  L.flow = el('path', { class: 'flow', d: 'M499.6,394 Q501.9,444.5 496.6,483', fill: 'none', stroke: '#fff', 'stroke-width': 1.7, 'stroke-linecap': 'round', 'stroke-dasharray': '6 10' }, parts.rockery.upright);
  const gate = el('g', { 'data-fixed': '正门' }, L.sorted); gate.append(...take(doc.getElementById('gate')).childNodes);
  fixed.push({ key: 'gate', el: gate, polys: [GATE], box: bb(gate) });
  doc.querySelectorAll('.wall').forEach((w, i) => {
    const g = el('g', { class: 'wall ' + w.dataset.kind }, L.sorted); g.append(...take(w).childNodes);
    const [x1, y1, x2, y2] = w.dataset.line.split(' ').map(Number);
    fixed.push({ key: 'w' + i, el: g, polys: [[[x1, y1], [x2, y2]]], box: bb(g), inner: w.dataset.kind.startsWith('inner') });
  });
}

const flipBox = (def, pose, b) => { const k = pose.flip ? -1 : 1, xs = [b[0], b[2]].map(x => pose.x + k * (x - def.anchor[0])), dy = pose.y - def.anchor[1]; return [Math.min(...xs), b[1] + dy, Math.max(...xs), b[3] + dy]; };
export const boxOf = pose => flipBox(DEF[pose.id], pose, boxes[pose.id]);

function plantPart(g, month) {
  const spec = SPEC[g.species], growth = preview.stage != null && spec.stages ? growthAtStage(spec, preview.stage) : g.growth;
  const key = [g.species, growth, month, g.variant].join('|');
  let p = plants.get(g.id);
  if (p?.key === key) return p;
  const d = drawPlant(spec, { growth, month, variant: g.variant, seed: g.id });
  if (!p) plants.set(g.id, p = { el: el('g', { 'data-plant': g.id, class: 'plant' }) });
  // 小东西补一块透明的点击范围，手指也点得中
  p.el.innerHTML = `<ellipse cx="0" cy="-6" rx="12" ry="11" fill="transparent"/><g class="body">${d.svg}</g>`;
  return Object.assign(p, { key, box: d.box, r: d.r, line: d.line, act: p.el.querySelector('.act') });
}
export const liveParts = () => garden.map(g => ({ g, spec: SPEC[g.species], ...plants.get(g.id) })).filter(x => x.el);
export const plantBox = id => plants.get(id)?.box;

export function drawObjects(layout, nextGarden = garden) {
  garden = nextGarden;
  let sh = '';
  const items = fixed.filter(f => layout.showInnerWalls || !f.inner);
  for (const pose of layout.objects) {
    const def = DEF[pose.id], [ax, ay] = def.anchor, t = `translate(${pose.x} ${pose.y}) scale(${pose.flip ? -1 : 1} 1) translate(${-ax} ${-ay})`;
    for (const k in parts[pose.id]) parts[pose.id][k].setAttribute('transform', t);
    items.push({ key: pose.id, el: parts[pose.id].upright, polys: sortBaseOf(pose), box: boxOf(pose) });
    (def.shadow ? footprintOf(pose) : []).forEach((P, i) => {
      const k = Array.isArray(def.shadow) ? def.shadow[i] : i ? 0 : def.shadow; if (!k) return;
      sh += `<polygon points="${hull([...P, ...P.map(([x, y]) => [x + SHADOW_OFFSET[0] * k, y + SHADOW_OFFSET[1] * k])]).map(p => p.map(v => v.toFixed(1)).join(',')).join(' ')}"/>`;
    });
  }
  const month = currentMonth(), alive = new Set();
  for (const g of garden) {
    if (!SPEC[g.species] || SPEC[g.species].soon) continue; // 图鉴里删掉或还没画好的品种：存档保留，只是不画
    const p = plantPart(g, month), [x0, y0, x1, y1] = p.box;
    alive.add(g.id);
    const spec = SPEC[g.species], k = g.flip ? -1 : 1, pond = spec.pond && layout.objects.find(o => o.id === spec.pond && o.id === g.parent);
    // 换算到水池自己的坐标：水池移动、翻转时鱼跟着走
    p.pond = pond; p.local = pond && [DEF[pond.id].anchor[0] + (g.x - pond.x) * (pond.flip ? -1 : 1), DEF[pond.id].anchor[1] + g.y - pond.y];
    const under = spec.under && pond;
    p.el.setAttribute('transform', `translate(${under ? p.local.join(' ') : `${g.x} ${g.y}`}) scale(${k} 1)`);
    p.el.classList.toggle('bad', !!g.bad); p.el.classList.toggle('ghost', !!g.ghost);
    if (under) { if (p.el.parentNode !== parts[pond.id].fish) parts[pond.id].fish.append(p.el); continue; }
    const base = p.line ? p.line.map(([x, y]) => [g.x + x * k, g.y + y]) : [[g.x - 2, g.y], [g.x + 2, g.y]];
    items.push({ key: g.id, el: p.el, polys: [base], box: [g.x - Math.max(-x0, x1), g.y + y0, g.x + Math.max(-x0, x1), g.y + y1] });
    sh += `<ellipse cx="${(g.x + p.r * 0.75).toFixed(1)}" cy="${(g.y + 0.8).toFixed(1)}" rx="${(p.r * 1.05).toFixed(1)}" ry="${(p.r * 0.52).toFixed(1)}"/>`;
  }
  for (const [id, p] of plants) if (!alive.has(id)) { p.el.remove(); plants.delete(id); }
  L.shadows.innerHTML = sh;
  fixed.forEach(f => { if (f.inner) f.el.style.display = layout.showInnerWalls ? '' : 'none'; });
  const order = depthSort(items), key = order.map(o => o.key).join();
  if (key !== lastOrder) { // 只移动位置变了的元素，其余不碰，免得整个庭院重绘
    lastOrder = key;
    for (let i = order.length - 1, next = null; i >= 0; i--) { const e = order[i].el; if (e.parentNode !== L.sorted || e.nextSibling !== next) L.sorted.insertBefore(e, next); next = e; }
  }
}

export function drawPaths(layout) {
  L.paths.innerHTML = pathsMarkup(layout.paths, layout.pavings);
  L.pathHits.innerHTML = layout.pavings.map(v => `<path data-paving="${v.id}" d="${dOf(v.points, false, true)}" fill="transparent"/>`).join('')
    + layout.paths.map(p => `<path data-path="${p.id}" d="${dOf(p.nodes, p.curve)}" fill="none" stroke="transparent" stroke-width="${PATH_WIDTHS[p.width].w + 6}" stroke-linecap="round"/>`).join('');
}
export const draw = (layout, nextGarden) => { drawPaths(layout); drawObjects(layout, nextGarden); };
export const showRegion = (layout, spec) => { L.region.innerHTML = spec ? plantableMarkup(layout, spec) : ''; };

// 得到养分的植物轻轻长一下，旁边飘出「+5」
export function pulse(id, text) {
  const p = plants.get(id), g = garden.find(x => x.id === id); if (!p || !g) return;
  p.el.classList.remove('pulse'); p.el.getBoundingClientRect(); p.el.classList.add('pulse');
  setTimeout(() => p.el.classList.remove('pulse'), 1200);
  const t = el('text', { class: 'gain', x: g.x, y: g.y + p.box[1] - 2 }, L.air); t.textContent = text;
  setTimeout(() => t.remove(), 1700);
}
