// 清单与养分。规则都是纯函数，改存档的入口在下半部分。
import { ECONOMY } from '../config/economy.js';
import { SPECIES } from '../config/species.js';
import { SPEC, fullGrowth, stageOf } from './plants.js';
import { dayKey } from './season.js';
import { getState, mutate, newId } from './state.js';

const growing = g => { const s = SPEC[g.species]; return !!s && !s.soon && !!s.stages && g.growth < fullGrowth(s); };
export const isDone = (t, day = dayKey()) => t.type === 'habit' ? t.doneDates.includes(day) : !!t.doneAt;
export const isArchived = (t, day = dayKey()) => t.type === 'todo' && !!t.doneAt && t.doneAt !== day;

// 一份养分怎么分：指定了植物就先给它，否则从上次喂过的下一株开始，一次给一株；给满了再轮到下一株
export function computeGain({ garden, nutrients }, amount) {
  const list = garden.filter(growing), pool = list.length ? Math.round(amount * ECONOMY.growthShare) : 0, fed = [];
  const after = garden.findIndex(g => g.id === nutrients.lastFed), target = list.find(g => g.id === nutrients.targetId);
  const order = [...list.filter(g => garden.indexOf(g) > after), ...list.filter(g => garden.indexOf(g) <= after)];
  let left = pool;
  for (const g of target ? [target, ...order.filter(x => x !== target)] : order) {
    if (!left) break;
    const n = Math.min(left, fullGrowth(SPEC[g.species]) - g.growth); fed.push({ id: g.id, n }); left -= n;
  }
  return { amount, reserve: amount - pool + left, fed };
}
export function applyGain(s, gain, sign) {
  s.nutrients.reserve += sign * gain.reserve; s.nutrients.total += sign * gain.amount;
  for (const f of gain.fed) { const g = s.garden.find(x => x.id === f.id); if (g) g.growth = Math.max(0, g.growth + sign * f.n); }
}
export const nextUnlock = total => SPECIES.filter(s => !s.soon && s.unlock > total).sort((a, b) => a.unlock - b.unlock)[0] || null;

// ---------- 改存档 ----------
const edit = (id, f) => mutate({ now: s => { const t = s.tasks.find(x => x.id === id); if (t) f(t, s); } });
export function addTask(type, title) {
  title = title.trim().slice(0, 60); if (!title) return;
  mutate({ now: s => { s.tasks.push({ id: newId('t'), type, title, createdAt: dayKey(), doneDates: [], doneAt: null, gain: null }); } });
}
export const renameTask = (id, title) => { title = title.trim().slice(0, 60); if (title) edit(id, t => { t.title = title; }); };
export const deleteTask = id => mutate({ now: s => { s.tasks = s.tasks.filter(t => t.id !== id); } });

export function complete(id) {
  const st = getState(), t = st.tasks.find(x => x.id === id), day = dayKey();
  if (!t || isDone(t, day)) return null;
  const gain = { day, ...computeGain(st, ECONOMY[t.type]) }, before = st.garden, total = st.nutrients.total;
  mutate({
    all: s => applyGain(s, gain, 1), // 连同撤销历史一起加，之后撤销种植或布局不会丢掉这份养分
    now: s => {
      const x = s.tasks.find(y => y.id === id);
      x.gain = gain; if (x.type === 'habit') x.doneDates.push(day); else x.doneAt = day;
      if (gain.fed.length) s.nutrients.lastFed = gain.fed.at(-1).id;
      const target = s.garden.find(g => g.id === s.nutrients.targetId); if (target && !growing(target)) s.nutrients.targetId = null;
    },
  });
  const now = getState();
  return {
    ...gain,
    grown: gain.fed.map(f => ({ a: before.find(g => g.id === f.id), b: now.garden.find(g => g.id === f.id) })).filter(({ a, b }) => stageOf(SPEC[a.species], a.growth) < stageOf(SPEC[b.species], b.growth)).map(x => x.b),
    unlocked: SPECIES.filter(s => !s.soon && s.unlock > total && s.unlock <= now.nutrients.total),
  };
}
// 当天误点可以取消；养分已经花掉就不能取消
export function uncomplete(id) {
  const st = getState(), t = st.tasks.find(x => x.id === id), day = dayKey(), gain = t?.gain;
  if (!t || !isDone(t, day) || gain?.day !== day) return '只能取消今天完成的';
  if (st.nutrients.reserve < gain.reserve) return '这份养分已经种进庭院了，先移除或撤销种植才能取消';
  mutate({
    all: s => applyGain(s, gain, -1),
    now: s => { const x = s.tasks.find(y => y.id === id); x.gain = null; if (x.type === 'habit') x.doneDates = x.doneDates.filter(d => d !== day); else x.doneAt = null; },
  });
  return null;
}
export const toggleTarget = id => mutate({ now: s => { s.nutrients.targetId = s.nutrients.targetId === id ? null : id; } });
