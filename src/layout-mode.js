// 布局模式：移动/翻转建筑与水景，绘制和编辑小径
import { getState, commit, undo, redo, originalLayout, newId } from './state.js';
import { DEF, checkObject, footprintOf, inGarden, segInGarden, carryAquatics, displaced, nearestFree } from './placement.js';
import { layers, draw, drawObjects, drawPaths } from './render.js';
import { scale } from './stage.js';
import { dOf } from './paths.js';
import { PATH_WIDTHS, PATH_MATERIALS } from '../config/scene.js';
import * as G from './geometry.js';

const LINES = { ortho: '直角吸附', free: '自由直线', curve: '曲线' };
let ui, active = false, tool = 'select', sel = null, node = null, draft = [], hoverPt = null, work = null, drag = null;
const style = { width: 'small', material: 'slab', line: 'ortho' };
const layout = () => work || getState().layout;
const getObj = id => layout().objects.find(o => o.id === id);
const getPath = id => layout().paths.find(p => p.id === id);
const getPav = id => layout().pavings.find(v => v.id === id);
const pts = P => P.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ');

// ---------- 吸附 ----------
function magnet(p, skip) { // 已有节点优先，其次路径本身
  const r = 13 / scale();
  let best = null;
  const others = layout().paths.filter(q => q.id !== skip);
  for (const q of others) for (const n of q.nodes) {
    const d = G.dist(n, p);
    if (d < r && (!best || d < best.d)) best = { q: n, d };
  }
  if (best) return best;
  for (const q of others) {
    const P = G.pathPoints(q.nodes, q.curve);
    for (let i = 1; i < P.length; i++) {
      const s = G.nearestOnSeg(p, P[i - 1], P[i]);
      if (s.d < r && (!best || s.d < best.d)) best = { ...s, seg: [P[i - 1], P[i]] };
    }
  }
  return best;
}
function alignTo(p, skip) { // 与其他节点在主轴上对齐
  const r = 7 / scale(), m0 = G.toAxes(p), m = [...m0], hit = [r, r];
  for (const q of layout().paths) if (q.id !== skip) for (const n of q.nodes) {
    const t = G.toAxes(n);
    for (const k of [0, 1]) {
      const d = Math.abs(t[k] - m0[k]);
      if (d < hit[k]) { hit[k] = d; m[k] = t[k]; }
    }
  }
  return G.fromAxes(m);
}
// 附近有翻转过的建筑时，也能吸附到镜像后的方向
const dirsNear = p => layout().objects.some(o => o.flip && G.dist([o.x, o.y], p) < 150) ? [...G.MAIN_DIRS, ...G.FLIP_DIRS] : G.MAIN_DIRS;
function nextNodes(p) { // 画线时，把指针位置变成要追加的节点
  const prev = draft.at(-1);
  if (style.line !== 'ortho') return [p];
  const m = magnet(p);
  if (!prev) return [m?.q || p];
  if (m) {
    // 靠近另一条路的中段：顺着主轴直接接上去，不拐多余的弯
    if (m.seg) for (const d of G.MAIN_DIRS) {
      const x = G.lineHitsSeg(prev, d, ...m.seg);
      if (x && G.dist(x, p) < 24 / scale()) return [x];
    }
    const c = G.elbow(prev, m.q, draft.length > 1 ? G.segAxis(draft.at(-2), prev) : null);
    return c ? [c, m.q] : [m.q];
  }
  const s = G.snapDir(prev, p, dirsNear(prev)), axis = G.segAxis(prev, s);
  if (!axis) return [s];
  const A = G.toAxes(prev), B = G.toAxes(alignTo(s));
  return [G.fromAxes(axis === 'a' ? [B[0], A[1]] : [A[0], B[1]])];
}

// ---------- 选择与叠加层 ----------
function select(s, n = null) {
  sel = s; node = n; refresh();
}
function syncStyle() { // 按钮始终反映选中那条路的实际样式（包括撤销之后）
  const p = sel?.type === 'path' && getPath(sel.id);
  if (!p) return;
  style.width = p.width; style.material = p.material;
  if (p.curve) style.line = 'curve'; else if (style.line === 'curve') style.line = 'ortho';
}
function overlay() {
  if (!active) { layers.overlay.innerHTML = ''; return; }
  const k = scale(), r = 6.5 / k, hit = 17 / k, lw = 2 / k, dash = `${6 / k} ${4 / k}`, bad = drag?.reason ? 'bad' : '';
  const handle = (p, key, cls) => {
    const f = cls === 'mid' ? 0.7 : 1;
    return `<circle class="h ${cls}" cx="${p[0]}" cy="${p[1]}" r="${r * f}" stroke-width="${lw}"/><circle data-h="${key}" cx="${p[0]}" cy="${p[1]}" r="${hit * f}" fill="transparent"/>`;
  };
  const foot = P => `<polygon class="foot ${bad}" points="${pts(P)}" stroke-width="${lw}" stroke-dasharray="${dash}"/>`;
  let h = '';
  if (sel?.type === 'object') h += footprintOf(getObj(sel.id)).map(foot).join('');
  else if (sel?.type === 'paving') h += foot(getPav(sel.id).points);
  else if (sel?.type === 'path') {
    const p = getPath(sel.id);
    h += `<path class="spine ${bad}" d="${dOf(p.nodes, p.curve)}" stroke-width="${lw}"/>`;
    if (!drag) for (let i = 1; i < p.nodes.length; i++) {
      if (G.dist(p.nodes[i - 1], p.nodes[i]) * k > 46) h += handle(G.lerp(p.nodes[i - 1], p.nodes[i], 0.5), 'mid:' + i, 'mid');
    }
    p.nodes.forEach((n, i) => { h += handle(n, 'node:' + i, i === node ? 'on' : ''); });
  }
  if (tool === 'path') {
    const add = hoverPt ? nextNodes(hoverPt) : [], all = [...draft, ...add], curve = style.line === 'curve';
    if (all.length > 1) h += `<path class="draft" d="${dOf(all, curve)}" stroke-width="${PATH_WIDTHS[style.width].w}"/><path class="spine" d="${dOf(all, curve)}" stroke-width="${lw}"/>`;
    draft.forEach((n, i) => { h += `<circle class="h ${i === draft.length - 1 ? 'on' : ''}" cx="${n[0]}" cy="${n[1]}" r="${r}" stroke-width="${lw}"/>`; });
    if (add.length) h += `<circle class="h ghost" cx="${add.at(-1)[0]}" cy="${add.at(-1)[1]}" r="${r * 0.8}" stroke-width="${lw}"/>`;
  }
  layers.overlay.innerHTML = h;
}
function refresh() {
  // 撤销后，选中的东西可能已经不在了
  if ((sel?.type === 'path' && !getPath(sel.id)) || (sel?.type === 'paving' && !getPav(sel.id))) sel = node = null;
  if (sel?.type === 'path' && node != null && node >= getPath(sel.id).nodes.length) node = null;
  syncStyle();
  overlay();
  if (active) ui.render(view());
}
const view = () => ({
  tool, style, lines: LINES, widths: PATH_WIDTHS, materials: PATH_MATERIALS, drafting: draft.length, innerWalls: getState().layout.showInnerWalls,
  sel: sel && { ...sel, node, name: sel.type === 'object' ? DEF[sel.id].name : sel.type === 'paving' ? getPav(sel.id).name || '铺地' : '小径' },
});

// ---------- 修改 ----------
// 布局的每次改动都走这里：如果会压到植物，先问是把植物挪开还是取消
function apply(change, onCancel) {
  const cur = getState(), next = structuredClone({ layout: cur.layout, garden: cur.garden });
  change(next);
  next.garden = carryAquatics(cur.layout, next.layout, next.garden);
  const save = () => commit(s => { s.layout = next.layout; s.garden = next.garden; });
  const hit = displaced(next.layout, next.garden);
  if (!hit.length) return save();
  // 先把改动后的样子画出来，压到的植物标红，让人看着决定
  const ids = new Set(hit.map(h => h.id));
  draw(next.layout, next.garden.map(g => ids.has(g.id) ? { ...g, bad: true } : g));
  const back = () => { draw(getState().layout, getState().garden); onCancel?.(); refresh(); };
  ui.ask(`这样会压到 ${hit.length} 株植物或小品`, { ok: '把它们挪到旁边', cancel: '取消这次改动' }).then(yes => {
    if (!yes) return back();
    for (const h of hit) {
      const rest = next.garden.filter(g => !ids.has(g.id) || g.moved), to = nearestFree(next.layout, rest, h);
      if (!to) { ui.toast('附近没有足够的空位，没有改动'); return back(); }
      next.garden = next.garden.map(g => g.id === h.id ? { ...to, moved: true } : g);
    }
    next.garden = next.garden.map(({ moved, ...g }) => g);
    save();
    ui.toast(`已挪开 ${hit.length} 株，可以撤销`);
    refresh();
  });
  return 'asking';
}
const pathOk = (nodes, curve) => G.pathPoints(nodes, curve).every((p, i, P) => !i || segInGarden(P[i - 1], p));
// raw：保留同一直线上的节点（刚加的节点还没拖动时）
const editPath = (id, f, raw) => apply(s => {
  const p = s.layout.paths.find(q => q.id === id);
  f(p);
  if (!raw) p.nodes = G.cleanNodes(p.nodes);
  if (p.nodes.length < 2) s.layout.paths = s.layout.paths.filter(q => q !== p);
});
function finishDraft() {
  const nodes = G.cleanNodes(draft), curve = style.line === 'curve';
  if (nodes.length >= 2 && curve && !pathOk(nodes, true)) return ui.toast('曲线有一段超出外墙，撤销几个节点再试');
  draft = []; hoverPt = null;
  if (nodes.length >= 2) apply(s => { s.layout.paths.push({ id: newId('p'), width: style.width, material: style.material, curve, nodes }); }, () => { if (active && tool === 'path') draft = nodes; });
  refresh();
}
function removeSelected() {
  if (!sel || sel.type === 'object') return;
  const { id, type } = sel;
  if (type === 'path' && node != null && getPath(id).nodes.length > 2) {
    const p = getPath(id), i = node, nodes = p.nodes.filter((_, k) => k !== i);
    // 直角模式下删掉节点后，补一个转角保持相接
    if (style.line === 'ortho' && !p.curve && i > 0 && i < nodes.length) {
      const c = G.elbow(nodes[i - 1], nodes[i], i > 1 ? G.segAxis(nodes[i - 2], nodes[i - 1]) : null);
      if (c && inGarden(c, 8) && G.dist(c, p.nodes[i]) > 2) nodes.splice(i, 0, c);
    }
    if (!pathOk(nodes, p.curve)) return ui.toast('删掉这个节点后小径会超出外墙');
    node = null;
    editPath(id, q => { q.nodes = nodes; });
    return;
  }
  sel = node = null;
  apply(s => { const k = type === 'path' ? 'paths' : 'pavings'; s.layout[k] = s.layout[k].filter(x => x.id !== id); });
}
function tryPose(pose) {
  const why = checkObject(getState().layout, pose);
  if (!why) apply(s => { s.layout.objects = s.layout.objects.map(o => o.id === pose.id ? pose : o); });
  return why;
}

export const actions = {
  tool(t) { if (draft.length) finishDraft(); if (draft.length) return; tool = t; hoverPt = null; if (t === 'path') sel = node = null; refresh(); },
  style(k, v) {
    const p = sel?.type === 'path' && getPath(sel.id);
    if (k === 'line' && p && v === 'curve' && !pathOk(p.nodes, true)) return ui.toast('改成曲线会超出外墙');
    style[k] = v;
    if (p) editPath(sel.id, q => { if (k === 'line') q.curve = v === 'curve'; else q[k] = v; }, true);
    refresh();
  },
  flip() {
    const o = getObj(sel.id), why = tryPose({ ...o, flip: !o.flip });
    if (why) ui.toast(`翻转后${why}，先挪开一点再翻`);
  },
  remove: removeSelected,
  finish: finishDraft,
  cancelDraft() { draft = []; hoverPt = null; refresh(); },
  undo() { if (draft.length) { draft.pop(); refresh(); } else if (!undo()) ui.toast('没有可以撤销的了'); },
  redo() { if (!redo()) ui.toast('没有可以重做的了'); },
  innerWalls() {
    const L = getState().layout, next = { ...L, showInnerWalls: !L.showInnerWalls };
    const bad = next.showInnerWalls && L.objects.find(o => checkObject(next, o));
    if (bad) return ui.toast(`${DEF[bad.id].name}占着内墙的位置，先把它挪开`);
    apply(s => { s.layout.showInnerWalls = next.showInnerWalls; });
  },
  restore() {
    draft = []; sel = node = null;
    const done = apply(s => { s.layout = originalLayout(); });
    if (done !== 'asking') ui.toast(done ? '已恢复原设计，可以撤销' : '现在就是原设计');
    refresh();
  },
};

// ---------- 指针 ----------
const isCollinear = (N, i) => i > 0 && i < N.length - 1 && !!G.segAxis(N[i - 1], N[i]) && G.segAxis(N[i - 1], N[i]) === G.segAxis(N[i], N[i + 1]);
function pick(t) {
  const d = t?.closest?.('[data-obj],[data-path],[data-paving]')?.dataset;
  if (!d) return null;
  return d.obj ? { type: 'object', id: d.obj } : d.path ? { type: 'path', id: d.path } : { type: 'paving', id: d.paving };
}
function dragPathNodes(p, w) {
  const d = [p[0] - drag.from[0], p[1] - drag.from[1]], mv = q => [q[0] + d[0], q[1] + d[1]];
  if (drag.kind === 'path') return drag.start.nodes.map(mv);
  const N = drag.nodes, i = drag.i, ortho = style.line === 'ortho' && !w.curve, mid = drag.kind === 'mid';
  let q = mv(mid ? G.lerp(N[i - 1], N[i], 0.5) : N[i]);
  if (!ortho) return mid ? N.toSpliced(i, 0, q) : N.with(i, q);
  q = magnet(q, sel.id)?.q || alignTo(q, sel.id);
  if (mid) return N.toSpliced(i, 0, ...G.jogNode(N[i - 1], N[i], q));
  if (isCollinear(N, i)) return N.toSpliced(i, 1, ...G.jogNode(N[i - 1], N[i + 1], q));
  return G.dragNodeOrtho(N, i, q);
}
export const handler = {
  hover(p, e) { if (tool !== 'path' || e?.pointerType === 'touch') return; hoverPt = p; overlay(); },
  tap(p, target, dbl) {
    if (tool === 'path') {
      if (dbl || (draft.length > 1 && G.dist(p, draft.at(-1)) < 9 / scale())) return finishDraft();
      const add = nextNodes(p).map(G.roundPt);
      if (!add.every(q => inGarden(q, 8))) return ui.toast('小径只能画在外墙里面');
      if (draft.length && ![draft.at(-1), ...add].every((q, i, A) => !i || segInGarden(A[i - 1], q))) return ui.toast('这一段会穿出外墙');
      draft.push(...add); hoverPt = null;
      return refresh();
    }
    const h = target.dataset?.h;
    if (h?.startsWith('node:')) { const i = +h.slice(5); node = node === i ? null : i; return refresh(); }
    if (h?.startsWith('mid:')) {
      const i = +h.slice(4);
      editPath(sel.id, q => { q.nodes.splice(i, 0, G.roundPt(G.lerp(q.nodes[i - 1], q.nodes[i], 0.5))); }, true);
      node = i;
      return refresh();
    }
    select(pick(target));
  },
  dragStart(p, target) {
    if (tool === 'path') return false;
    const h = target.dataset?.h;
    if (h && sel?.type === 'path') {
      const [kind, i] = h.split(':');
      node = kind === 'node' ? +i : null;
      drag = { kind, i: +i, nodes: getPath(sel.id).nodes, from: p };
    } else {
      const s = pick(target);
      // 建筑可以直接拖；小径和铺地要先点选，避免平移画面时误拖
      if (!s || (s.type !== 'object' && sel?.id !== s.id)) return false;
      if (sel?.id !== s.id) { sel = s; node = null; }
      const get = { object: getObj, path: getPath, paving: getPav }[s.type];
      drag = { kind: s.type, from: p, start: structuredClone(get(s.id)) };
    }
    work = structuredClone(getState().layout);
    refresh();
    return true;
  },
  dragMove(p) {
    if (!drag) return;
    const d = [p[0] - drag.from[0], p[1] - drag.from[1]];
    if (drag.kind === 'object') {
      const o = getObj(sel.id);
      [o.x, o.y] = G.roundPt([drag.start.x + d[0], drag.start.y + d[1]]);
      drag.reason = checkObject(work, o);
      drawObjects(work, carryAquatics(getState().layout, work, getState().garden));
    } else if (drag.kind === 'paving') {
      const v = getPav(sel.id);
      v.points = drag.start.points.map(q => G.roundPt([q[0] + d[0], q[1] + d[1]]));
      drag.reason = v.points.every((q, i, A) => segInGarden(q, A[(i + 1) % A.length], 6)) ? null : '铺地超出外墙了';
      drawPaths(work);
    } else {
      const w = getPath(sel.id);
      w.nodes = dragPathNodes(p, w).map(G.roundPt);
      drag.reason = pathOk(w.nodes, w.curve) ? null : '小径超出外墙了';
      drawPaths(work);
    }
    overlay();
  },
  dragEnd() {
    if (!drag) return;
    const D = drag, done = work;
    drag = work = null;
    if (D.reason) { ui.toast(D.reason + '，已放回原处'); draw(getState().layout, getState().garden); return refresh(); }
    if (D.kind === 'mid' || D.kind === 'node') node = null;
    const changed = D.kind === 'object' ? apply(s => { s.layout.objects = done.objects; })
      : D.kind === 'paving' ? apply(s => { s.layout.pavings = done.pavings; })
        : editPath(sel.id, q => { q.nodes = done.paths.find(x => x.id === q.id).nodes; });
    if (!changed) draw(getState().layout, getState().garden);
    refresh();
  },
  cancel() { if (!drag) return; drag = work = null; draw(getState().layout, getState().garden); refresh(); },
};

export function key(e) {
  const K = e.key.toLowerCase();
  if (K === 'escape') { if (draft.length) actions.cancelDraft(); else if (tool === 'path') actions.tool('select'); else select(null); }
  else if (K === 'enter' && draft.length) finishDraft();
  else if ((K === 'delete' || K === 'backspace') && draft.length) { draft.pop(); refresh(); }
  else if (K === 'delete' || K === 'backspace') removeSelected();
  else if (K.startsWith('arrow') && sel?.type === 'object' && !drag) {
    const s = e.shiftKey ? 10 : 1, [dx, dy] = { arrowleft: [-s, 0], arrowright: [s, 0], arrowup: [0, -s], arrowdown: [0, s] }[K], o = getObj(sel.id);
    const why = tryPose({ ...o, x: G.round1(o.x + dx), y: G.round1(o.y + dy) });
    if (why) ui.toast(why);
  } else return false;
  return true;
}
export const enter = u => { ui = u; active = true; tool = 'select'; sel = node = drag = work = null; draft = []; refresh(); };
export const exit = () => { if (draft.length) finishDraft(); active = false; draft = []; sel = node = drag = work = hoverPt = null; overlay(); };
export const camChanged = () => { if (active) overlay(); };
export const changed = () => { if (active) refresh(); };
