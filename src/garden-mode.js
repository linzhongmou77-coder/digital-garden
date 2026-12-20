// 园艺模式：从图鉴选，放置、移动、翻转、换花色、起名、移除
import { getState, commit, undo, redo, newPlant } from './state.js';
import { toggleTarget } from './tasks.js';
import { checkPlant, pondAt } from './placement.js';
import { layers, draw, drawObjects, showRegion, plantBox } from './render.js';
import { scale } from './stage.js';
import { SPEC, describe } from './plants.js';
import { PLANTING } from '../config/planting.js';
import { currentMonth, preview } from './season.js';
import { dist, round1 } from './geometry.js';

let ui, active = false, sel = null, placing = null, ghost = null, drag = null, atlas = false, panel = false, quiet = false;
let hints = true; // 推荐布局的虚线提示
const S = () => getState(), find = id => S().garden.find(g => g.id === id);
const unlocked = spec => !spec.soon && S().nutrients.total >= spec.unlock;
const LIFT = 44; // 手指拖着放置时，植物显示在指尖上方，免得被挡住

// ---------- 推荐布局 ----------
function openHints() {
  if (!hints) return [];
  return PLANTING.map(([species, x, y]) => ({ species, x, y, id: 'hint' }))
    .filter(h => !S().garden.some(g => dist([g.x, g.y], [h.x, h.y]) < 11) && !checkPlant(S().layout, [], h));
}
function snapToHint(species, p) {
  const h = openHints().find(q => q.species === species && dist([q.x, q.y], p) < Math.max(10, 16 / scale()));
  return h ? [h.x, h.y] : p;
}

// ---------- 画面 ----------
function overlay() {
  if (!active) { layers.overlay.innerHTML = ''; return; }
  const k = scale(), lw = 1.8 / k; let h = '';
  for (const q of openHints()) {
    const spec = SPEC[q.species], r = Math.max(11, spec.root + 4), mine = placing?.species === q.species;
    if (placing && !mine) continue;
    h += `<g class="hint ${unlocked(spec) ? '' : 'locked'}" data-hint="${q.species}" ${placing ? 'style="pointer-events:none"' : ''}><ellipse cx="${q.x}" cy="${q.y}" rx="${r}" ry="${r * 0.6}" stroke-width="${lw}" stroke-dasharray="${4 / k} ${3 / k}"/><text x="${q.x}" y="${q.y + r * 0.6 + 12 / k}" font-size="${11.5 / k}" stroke-width="${3 / k}">${spec.name}</text></g>`;
  }
  const mark = ghost || (sel && find(sel)), spec = mark && SPEC[mark.species];
  if (mark && spec) {
    const r = Math.max(spec.root + 3, 8);
    h += `<ellipse class="ring ${ghost?.reason ? 'bad' : ''}" cx="${mark.x}" cy="${mark.y}" rx="${r}" ry="${r * 0.6}" stroke-width="${lw * 1.2}"/>`;
    if (!ghost) { const b = plantBox(mark.id); if (b) h += `<path class="spine" stroke-width="${lw * 1.2}" d="M${mark.x - 5 / k},${mark.y + b[1] - 9 / k} l${5 / k},${6 / k} l${5 / k},${-6 / k}"/>`; } // 被挡住时也知道选中了哪株
  }
  layers.overlay.innerHTML = h;
}
function paint() { // 放置/拖动中的那一株也参与遮挡排序，看到的就是放下后的样子
  const s = S(), list = !ghost ? s.garden : drag && !drag.place ? s.garden.map(g => g.id === ghost.id ? ghost : g) : [...s.garden, ghost];
  drawObjects(s.layout, list); overlay();
}
function refresh() {
  if (sel && !find(sel)) sel = null;
  overlay();
  if (active) ui.render(view());
}
function view() {
  const g = sel && find(sel);
  return {
    atlas, panel, hints, preview, total: S().nutrients.total, reserve: S().nutrients.reserve, target: S().nutrients.targetId,
    placing: placing && { ...placing, spec: SPEC[placing.species] },
    sel: g && { plant: g, spec: SPEC[g.species], ...describe(g, currentMonth()) },
  };
}

// ---------- 修改 ----------
const edit = (id, o) => commit(s => { Object.assign(s.garden.find(g => g.id === id), o); });
function setGhost(p, base) {
  const spec = SPEC[base.species], [x, y] = p.map(round1);
  ghost = { ...base, x, y };
  ghost.reason = checkPlant(S().layout, S().garden, ghost);
  ghost.bad = !!ghost.reason; ghost.ghost = true;
  ghost.parent = spec.habitat === 'water' ? pondAt(S().layout, [x, y], spec.root)?.id || null : null;
}
const clean = ({ reason, bad, ghost: _, ...g }) => g;
function plantAt(p) {
  setGhost(snapToHint(placing.species, p), newPlant(placing.species, 0, 0, { variant: placing.variant, flip: placing.flip }));
  const g = clean(ghost), why = ghost.reason;
  ghost = null;
  if (why) { ui.toast(why); paint(); return; }
  const { cost, name } = SPEC[g.species], left = S().nutrients.reserve - cost;
  if (left < 0) { ui.toast(`储备不够，种${name}还差 ${-left} 养分`); return stopPlacing(); }
  commit(s => { s.garden.push({ ...g, paid: cost }); s.nutrients.reserve -= cost; });
  if (left < cost) { ui.toast(`种下了${name}，储备还剩 ${left}，不够再种一株`); return stopPlacing(); }
  refresh();
}
function stopPlacing() { placing = ghost = null; showRegion(S().layout, null); paint(); refresh(); }
function startPlacing(species) {
  const spec = SPEC[species];
  if (!unlocked(spec)) return ui.toast(spec.soon ? `${spec.name}还没有加入图鉴` : `累计 ${spec.unlock} 养分后解锁${spec.name}`);
  const lack = spec.cost - S().nutrients.reserve;
  if (lack > 0) return ui.toast(`储备不够，种${spec.name}还差 ${lack} 养分`);
  atlas = false; sel = null; ghost = null;
  placing = { species, variant: spec.variants?.[0]?.id || null, flip: false };
  showRegion(S().layout, spec); paint(); refresh();
}

export const actions = {
  atlas() { atlas = !atlas; panel = false; if (atlas && placing) stopPlacing(); refresh(); },
  pick: startPlacing,
  stop: stopPlacing,
  hints() { hints = !hints; refresh(); },
  panel() { panel = !panel; atlas = false; refresh(); },
  season(v) { preview.season = v === 'now' ? null : v; paint(); refresh(); },
  stage(v) { preview.stage = v === 'now' ? null : +v.slice(1); paint(); refresh(); },
  variant(v) { if (placing) { placing.variant = v; ghost = null; paint(); refresh(); } else edit(sel, { variant: v }); },
  flip() { if (placing) { placing.flip = !placing.flip; refresh(); } else edit(sel, { flip: !find(sel).flip }); },
  // 先不重画卡片：改完名直接点旁边的按钮时，按钮不能在按下的瞬间被换掉
  rename(v) { if (!sel || !find(sel)) return; quiet = true; edit(sel, { name: v.trim().slice(0, 12) }); quiet = false; setTimeout(refresh, 300); },
  remove() { const g = find(sel); if (!g) return; sel = null; commit(s => { s.garden = s.garden.filter(x => x.id !== g.id); s.nutrients.reserve += g.paid || 0; if (s.nutrients.targetId === g.id) s.nutrients.targetId = null; }); ui.toast(`已移除${g.name || SPEC[g.species].name}${g.paid ? `，退回 ${g.paid} 养分` : ''}`); },
  target() { toggleTarget(sel); },
  undo() { if (!undo()) ui.toast('没有可以撤销的了'); },
  redo() { if (!redo()) ui.toast('没有可以重做的了'); },
};

// ---------- 指针 ----------
const plantId = t => t?.closest?.('[data-plant]')?.dataset.plant;
export const handler = {
  hover(p, e) {
    if (!placing || e?.pointerType === 'touch') return;
    if (p) setGhost(snapToHint(placing.species, p), newPlant(placing.species, 0, 0, { id: 'ghost', variant: placing.variant, flip: placing.flip })); else ghost = null;
    paint();
  },
  tap(p, target) {
    if (placing) return plantAt(p);
    if (atlas) { atlas = false; return refresh(); }
    const hint = target.closest?.('[data-hint]')?.dataset.hint;
    if (hint) return startPlacing(hint);
    sel = plantId(target) || null; panel = false; refresh();
  },
  dragStart(p, target, type) {
    if (placing) { // 触屏按住拖动 = 预览着放；鼠标拖动仍是平移画面
      if (type === 'mouse') return false;
      drag = { place: true, lift: type === 'touch' ? LIFT / scale() : 0 }; return true;
    }
    const id = plantId(target); if (!id || id === 'ghost') return false;
    sel = id; atlas = false;
    const g = find(id); drag = { from: p, start: g };
    showRegion(S().layout, SPEC[g.species]); refresh(); return true;
  },
  dragMove(p) {
    if (!drag) return;
    if (drag.place) {
      const at = [p[0], p[1] - drag.lift];
      setGhost(snapToHint(placing.species, at), newPlant(placing.species, 0, 0, { id: 'ghost', variant: placing.variant, flip: placing.flip }));
    } else {
      const at = [drag.start.x + p[0] - drag.from[0], drag.start.y + p[1] - drag.from[1]];
      setGhost(snapToHint(drag.start.species, at), drag.start);
    }
    paint();
  },
  dragEnd() {
    if (!drag) return;
    const d = drag, g = ghost; drag = ghost = null;
    if (d.place) { if (g) plantAt([g.x, g.y]); return; }
    showRegion(S().layout, null);
    if (g?.reason) ui.toast(g.reason + '，已放回原处');
    else if (g) edit(g.id, { x: g.x, y: g.y, parent: g.parent });
    paint(); refresh();
  },
  cancel() { if (!drag) return; drag = ghost = null; if (!placing) showRegion(S().layout, null); paint(); refresh(); },
};

export function key(e) {
  const K = e.key.toLowerCase();
  if (K === 'escape') { if (atlas || panel) { atlas = panel = false; refresh(); } else if (placing) stopPlacing(); else { sel = null; refresh(); } }
  else if ((K === 'delete' || K === 'backspace') && sel) actions.remove();
  else if (K.startsWith('arrow') && sel && !drag) {
    const s = e.shiftKey ? 10 : 1, [dx, dy] = { arrowleft: [-s, 0], arrowright: [s, 0], arrowup: [0, -s], arrowdown: [0, s] }[K], g = find(sel);
    setGhost([g.x + dx, g.y + dy], g); const n = clean(ghost), why = ghost.reason; ghost = null;
    if (why) ui.toast(why); else edit(sel, { x: n.x, y: n.y, parent: n.parent });
  } else return false;
  return true;
}
export const enter = u => { ui = u; active = true; sel = placing = ghost = drag = null; atlas = panel = false; refresh(); };
export const exit = () => { active = false; sel = placing = ghost = drag = null; atlas = panel = false; preview.season = preview.stage = null; showRegion(S().layout, null); draw(S().layout, S().garden); overlay(); };
export const camChanged = () => { if (active) overlay(); };
export const changed = () => { if (!active || quiet) return; if (placing) showRegion(S().layout, SPEC[placing.species]); refresh(); };
