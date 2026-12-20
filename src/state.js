// 存档、撤销/重做、导入校验
import { OBJECTS } from '../config/objects.js';
import { ORIGINAL_PATHS, ORIGINAL_PAVINGS } from '../config/original-layout.js';
import { PATH_WIDTHS, PATH_MATERIALS } from '../config/scene.js';
import { ECONOMY } from '../config/economy.js';
// 网址带 ?test 时用独立存档，测试不会碰到真正的庭院
const KEY = new URLSearchParams(location.search).has('test') ? 'digital-garden-test' : 'digital-garden', LIMIT = 100;
const clone = v => structuredClone(v);

export const originalLayout = () => clone({
  objects: OBJECTS.map(o => ({ id: o.id, x: o.anchor[0], y: o.anchor[1], flip: false })),
  paths: ORIGINAL_PATHS, pavings: ORIGINAL_PAVINGS, showInnerWalls: true,
});
const fresh = () => ({ version: 1, layout: originalLayout(), garden: [], tasks: [], nutrients: { reserve: ECONOMY.startReserve, total: 0, targetId: null, lastFed: null } });

// 读存档和导入备份都先过这里：只留认识的字段和合法的值。结构不对就抛错。
export function normalize(raw) {
  if (raw?.version !== 1 || typeof raw.layout !== 'object' || !raw.layout) throw new Error('不是数字庭院的备份文件');
  const base = fresh(), arr = v => Array.isArray(v) ? v : [], num = v => Number.isFinite(v), count = v => num(v) && v > 0 ? Math.round(v) : 0;
  const id = v => typeof v === 'string' && /^[\w-]{1,40}$/.test(v), ref = v => id(v) ? v : null, str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  const day = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v), pts = (v, n) => Array.isArray(v) && v.length >= n && v.every(p => Array.isArray(p) && p.length === 2 && p.every(num));
  const L = raw.layout, N = raw.nutrients || {};
  const gain = g => g && day(g.day) ? { day: g.day, amount: count(g.amount), reserve: count(g.reserve), fed: arr(g.fed).filter(f => id(f?.id)).map(f => ({ id: f.id, n: count(f.n) })) } : null;
  return {
    version: 1,
    layout: {
      // 配置里新增或删掉对象时，旧存档仍能用
      objects: base.layout.objects.map(o => { const s = arr(L.objects).find(x => x?.id === o.id); return s && num(s.x) && num(s.y) ? { id: o.id, x: s.x, y: s.y, flip: !!s.flip } : o; }),
      paths: arr(L.paths).filter(p => id(p?.id) && pts(p.nodes, 2) && Object.hasOwn(PATH_WIDTHS, p.width) && Object.hasOwn(PATH_MATERIALS, p.material)).map(p => ({ id: p.id, width: p.width, material: p.material, curve: !!p.curve, nodes: p.nodes })),
      pavings: arr(L.pavings).filter(v => id(v?.id) && pts(v.points, 3)).map(v => ({ id: v.id, name: str(v.name, 20), material: 'slab', ...(v.plain ? { plain: true } : {}), points: v.points })),
      showInnerWalls: L.showInnerWalls !== false,
    },
    garden: arr(raw.garden).filter(g => id(g?.id) && id(g.species) && num(g.x) && num(g.y)).map(g => ({ id: g.id, species: g.species, x: g.x, y: g.y, flip: !!g.flip, variant: ref(g.variant), name: str(g.name, 12), growth: count(g.growth), parent: ref(g.parent), paid: count(g.paid) })),
    tasks: arr(raw.tasks).filter(t => id(t?.id) && ['habit', 'todo'].includes(t.type) && str(t.title, 60)).map(t => ({ id: t.id, type: t.type, title: str(t.title, 60), createdAt: day(t.createdAt) ? t.createdAt : null, doneDates: [...new Set(arr(t.doneDates).filter(day))], doneAt: day(t.doneAt) ? t.doneAt : null, gain: gain(t.gain) })),
    nutrients: { reserve: N.reserve === undefined ? base.nutrients.reserve : count(N.reserve), total: count(N.total), targetId: ref(N.targetId), lastFed: ref(N.lastFed) },
  };
}
function load() {
  const text = localStorage.getItem(KEY);
  if (!text) return fresh();
  try { return normalize(JSON.parse(text)); } catch {
    localStorage.setItem(KEY + '-damaged', text); // 读不懂也不丢，留一份原文
    return fresh();
  }
}

let state = load(), past = [], future = [];
const subs = new Set();
const emit = () => subs.forEach(f => f(state));
export const getState = () => state;
export const subscribe = f => { subs.add(f); return () => subs.delete(f); };
export function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; } }
const changed = () => { save(); emit(); };

// 参与撤销的部分：布局、种植、养分。清单不参与。
const snap = () => clone({ layout: state.layout, garden: state.garden, nutrients: state.nutrients });
export function commit(change) {
  const before = snap(), next = snap();
  change(next);
  if (JSON.stringify(before) === JSON.stringify(next)) return false;
  past.push(before); if (past.length > LIMIT) past.shift(); future = [];
  state = { ...state, ...next }; changed(); return true;
}
const step = (from, to) => { if (!from.length) return false; to.push(snap()); state = { ...state, ...from.pop() }; changed(); return true; };
export const undo = () => step(past, future);
export const redo = () => step(future, past);
export const canUndo = () => past.length > 0;
export const canRedo = () => future.length > 0;

// 不进撤销历史的改动。all 会同时作用到历史里的每一步（得到养分），now 只改当前（清单）
export function mutate({ all, now }) {
  state = clone(state);
  if (all) { [state, ...past, ...future].forEach(all); if (future.some(f => f.nutrients.reserve < 0)) future = []; }
  now?.(state);
  changed();
}
export function replaceState(raw) { state = normalize(raw); past = []; future = []; changed(); }
// 另一个标签页改了存档：跟着更新，避免互相覆盖
addEventListener('storage', e => { if (e.key === KEY && e.newValue) { state = load(); past = []; future = []; emit(); } });

export const newId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
export const newPlant = (species, x, y, o = {}) => ({ id: newId('g'), species, x, y, flip: false, variant: null, name: '', growth: 0, parent: null, paid: 0, ...o });
