import { getState, subscribe, save } from './state.js';
import { initScene, draw, pulse } from './render.js';
import { initStage, setHandler, setInset, fit, zoomAt } from './stage.js';
import * as layoutMode from './layout-mode.js';
import * as gardenMode from './garden-mode.js';
import { bar, card, atlas, toast, layoutUI, gardenUI, showInfo, targetButton } from './ui.js';
import { DEF } from './placement.js';
import { SPEC, describe } from './plants.js';
import { currentMonth, dayKey } from './season.js';
import { toggleTarget } from './tasks.js';
import { petals, critters } from './ambient.js';
import * as panel from './panel.js';

const $ = s => document.querySelector(s), app = $('#app');
const EDITORS = { layout: [layoutMode, layoutUI, '布局'], garden: [gardenMode, gardenUI, '庭院'] };
let mode = 'daily', shown = null, day = dayKey(); // shown：日常模式里点开的那株植物
const editor = () => EDITORS[mode]?.[0];

function showPlant(id) {
  const plant = getState().garden.find(g => g.id === id); shown = plant ? id : null;
  if (!plant) return showInfo();
  const d = describe(plant, currentMonth());
  showInfo(plant.name || d.species, [plant.name && d.species, d.text], d.progress, targetButton(plant, SPEC[plant.species], getState().nutrients.targetId));
}
const daily = {
  tap(p, t) {
    const at = k => t.closest?.(`[data-${k}]`)?.dataset[k];
    if (at('plant')) return showPlant(at('plant'));
    shown = null; showInfo(at('obj') ? DEF[at('obj')].name : at('fixed'));
  },
};
function refresh(s = getState()) {
  draw(s.layout, s.garden); editor()?.changed(); panel.render(); petals(s.garden, mode === 'daily');
  if (mode === 'daily' && shown) showPlant(shown);
}
function setMode(m) {
  if (m === mode) return;
  if (editor()) { const what = EDITORS[mode][2]; editor().exit(); toast(save() ? `${what}已保存` : '保存失败：浏览器存储不可用'); }
  mode = m; app.dataset.mode = m;
  const E = EDITORS[m];
  if (E) app.dataset.edit = ''; else delete app.dataset.edit;
  shown = null; showInfo(); atlas.hidden = true; bar.hidden = !E;
  document.querySelectorAll('#modes button').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m));
  setInset(E ? 76 : 0); fit();
  setHandler(E ? E[0].handler : daily);
  if (E) E[0].enter(E[1]);
  petals(getState().garden, m === 'daily'); critters(m === 'daily');
}

for (const box of [bar, card, atlas]) box.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (!editor()) { if (b.dataset.act === 'target' && shown) toggleTarget(shown); return; }
  const { act, v } = b.dataset, A = editor().actions;
  if (act === 'done') setMode('daily');
  else if (mode === 'layout' && ['width', 'material', 'line'].includes(act)) A.style(act, v);
  else A[act]?.(v);
});
card.addEventListener('change', e => { if (e.target.dataset.act === 'rename') gardenMode.actions.rename(e.target.value); });
card.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) e.target.blur(); });
$('#modes').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setMode(b.dataset.mode); });
$('#zoom').addEventListener('click', e => { const z = e.target.closest('button')?.dataset.z; if (z === 'fit') fit(); else if (z) zoomAt(+z); });
addEventListener('keydown', e => {
  if (!editor() || $('#ask').open || e.target.matches?.('input,textarea')) return;
  const k = e.key.toLowerCase(), A = editor().actions;
  if ((e.ctrlKey || e.metaKey) && (k === 'z' || k === 'y')) { e.preventDefault(); return (k === 'y' || e.shiftKey) ? A.redo() : A.undo(); }
  if (e.target.closest?.('button') && (k === 'enter' || k === ' ')) return;
  if (editor().key(e)) e.preventDefault();
});
addEventListener('pagehide', save);
// 跨过午夜：习惯重新可以完成，换月时花期和叶色跟着变。编辑到一半时等编辑完再换
const tick = () => { if (app.dataset.ready && !editor() && day !== dayKey()) { day = dayKey(); refresh(); } };
setInterval(tick, 30000);
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else tick(); });
// iPad Safari 会把双指手势当成网页缩放
for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, e => e.preventDefault());

try {
  await initScene($('#stage'));
  draw(getState().layout, getState().garden);
  initStage($('#stage'), () => { layoutMode.camChanged(); gardenMode.camChanged(); });
  setHandler(daily);
  panel.init(r => r.fed.forEach(f => pulse(f.id, `+${f.n}`)));
  subscribe(refresh);
  petals(getState().garden, true); critters(true);
  app.dataset.ready = '1';
} catch (err) {
  console.error(err);
  $('#loading').textContent = '庭院没有加载出来，请刷新页面再试。';
}

// 放到网上（https）时启用离线缓存；本机调试不用，免得看到旧文件。加 ?sw 可以在本机试
if ('serviceWorker' in navigator && app.dataset.ready && (location.protocol === 'https:' || new URLSearchParams(location.search).has('sw'))) {
  navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(reg => {
    const files = performance.getEntriesByType('resource').map(r => r.name);
    reg.active.postMessage({ files: [...new Set([new URL('./', location.href).href, ...files])] });
  }).catch(err => console.warn('离线缓存没有启用', err));
}
