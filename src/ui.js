// 工具栏、卡片、图鉴、提示。只负责把状态画成按钮，动作由各模式处理。
import { canUndo, canRedo } from './state.js';
import { CATEGORIES, SPECIES, STAGE_NAMES } from '../config/species.js';
import { thumb, fullGrowth } from './plants.js';
import { SEASONS } from './season.js';

const $ = s => document.querySelector(s);
export const bar = $('#toolbar'), card = $('#card'), atlas = $('#atlas');
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

let toastTimer;
export function toast(text) {
  const t = $('#toast');
  t.textContent = text; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}
export function ask(text, { ok, cancel }) {
  const d = $('#ask'), [no, yes] = d.querySelectorAll('button');
  d.querySelector('p').textContent = text; yes.textContent = ok; no.textContent = cancel; d.returnValue = '';
  return new Promise(done => { d.addEventListener('close', () => done(d.returnValue === 'yes'), { once: true }); d.showModal(); });
}

const btn = (act, text, o = {}) => `<button type="button" data-act="${act}" ${o.v ? `data-v="${o.v}"` : ''} ${o.on != null ? `aria-pressed="${o.on}"` : ''} ${o.off ? 'disabled' : ''} class="${o.cls || ''}" ${o.title ? `title="${o.title}"` : ''}>${text}</button>`;
const seg = (label, act, map, cur) => `<div class="seg" role="group" aria-label="${label}">${Object.entries(map).map(([k, v]) => btn(act, v.name || v, { v: k, on: k === cur })).join('')}</div>`;
const history = extra => `<div class="pair">${btn('undo', '撤销', { off: !canUndo() && !extra, title: 'Ctrl+Z' })}${btn('redo', '重做', { off: !canRedo(), title: 'Ctrl+Y' })}</div>`;

// 重绘按钮后保留键盘焦点
function swap(render) {
  const f = document.activeElement?.closest('#toolbar button, #card button');
  const keep = f && `[data-act="${f.dataset.act}"]${f.dataset.v ? `[data-v="${f.dataset.v}"]` : ''}`;
  render();
  if (keep) $('#dock').querySelector(keep)?.focus();
}
const setCard = html => { card.hidden = !html; card.innerHTML = html; };

export const layoutUI = {
  toast, ask,
  render: v => swap(() => {
    const styling = v.tool === 'path' || v.sel?.type === 'path';
    setCard([
      v.tool === 'path' ? `<strong>${v.drafting ? `已放 ${v.drafting} 个节点` : '点击庭院，依次放置节点'}</strong>` : v.sel ? `<strong>${v.sel.name}</strong>` : '',
      styling ? seg('宽度', 'width', v.widths, v.style.width) + seg('材质', 'material', v.materials, v.style.material) + seg('线型', 'line', v.lines, v.style.line) : '',
      v.tool === 'path' && v.drafting ? btn('finish', '完成这条路', { cls: 'primary', off: v.drafting < 2 }) + btn('cancelDraft', '放弃') : '',
      v.sel?.type === 'object' ? btn('flip', '水平翻转') : '',
      v.sel && v.sel.type !== 'object' ? btn('remove', v.sel.node != null ? '删除节点' : v.sel.type === 'path' ? '删除整条' : '删除铺地', { cls: 'danger' }) : '',
    ].join(''));
    bar.innerHTML = `<div class="seg" role="group" aria-label="工具">${btn('tool', '移动 / 选择', { v: 'select', on: v.tool === 'select' })}${btn('tool', '画小径', { v: 'path', on: v.tool === 'path' })}</div>`
      + history(v.drafting) + btn('innerWalls', '内墙', { on: v.innerWalls, title: '显示或隐藏内墙' }) + btn('restore', '恢复原设计') + btn('done', '完成', { cls: 'primary' });
  }),
};

const variants = (spec, cur) => !spec.variants || spec.variants.length < 2 ? '' : seg('样式', 'variant', Object.fromEntries(spec.variants.map(v => [v.id, `<span class="swatch" style="background:${v.color2 ? `linear-gradient(90deg, ${v.color} 50%, ${v.color2} 50%)` : v.color}"></span>${v.name}`])), cur || spec.variants[0].id);
export const targetButton = (plant, spec, target) => spec.stages && plant.growth < fullGrowth(spec) ? btn('target', '养分只给它', { on: target === plant.id, title: '开启后，生长养分都给这一株，直到它长成' }) : '';
const infoCard = (title, lines, progress) => `<div class="info"><strong>${esc(title)}</strong>${lines.filter(Boolean).map(l => `<span>${esc(l)}</span>`).join('')}${progress != null ? `<progress value="${progress}" max="1" aria-label="生长进度"></progress>` : ''}</div>`;
export const showInfo = (title, lines = [], progress, extra = '') => setCard(title ? infoCard(title, lines, progress) + extra : '');

function drawAtlas(total, reserve) {
  const item = s => {
    const open = !s.soon && total >= s.unlock;
    return open ? `<button type="button" class="item" data-act="pick" data-v="${s.id}">${thumb(s)}<b>${s.name}</b><span class="${s.cost > reserve ? 'short' : ''}">${s.cost} 养分</span></button>`
      : `<div class="item locked">${thumb(s, null, 48)}<b>${s.name}</b>${s.soon ? '后续加入' : `累计 ${s.unlock} 解锁`}</div>`;
  };
  return `<p class="note">储备 ${reserve} 养分，累计得到 ${total}。种下时从储备里扣，移除会退回种植费。</p>` + CATEGORIES.map(c => `<h3>${c}</h3><div class="grid">${SPECIES.filter(s => s.cat === c).sort((a, b) => a.unlock - b.unlock).map(item).join('')}</div>`).join('');
}
export const gardenUI = {
  toast, ask,
  render: v => swap(() => {
    atlas.hidden = !v.atlas;
    if (v.atlas) { const y = atlas.scrollTop; atlas.innerHTML = drawAtlas(v.total, v.reserve); atlas.scrollTop = y; }
    const P = v.placing, s = v.sel;
    setCard(P ? `<strong>点一下亮起来的${P.spec.habitat === 'water' ? '水面' : '地方'}，放下${P.spec.name}</strong><span>每次 ${P.spec.cost}，储备 ${v.reserve}</span>` + variants(P.spec, P.variant) + btn('flip', '水平翻转', { on: P.flip }) + btn('stop', '种好了', { cls: 'primary' })
      : v.panel ? '<strong>预览</strong>' + seg('季节', 'season', { now: '今天', ...SEASONS }, v.preview.season || 'now') + seg('生长', 'stage', { now: '实际大小', ...Object.fromEntries(STAGE_NAMES.map((n, i) => ['s' + i, n])) }, v.preview.stage == null ? 'now' : 's' + v.preview.stage)
        : s ? infoCard(s.plant.name ? `${s.plant.name}（${s.species}）` : s.species, [s.text], s.progress) + `<input data-act="rename" maxlength="12" placeholder="起个名字" aria-label="名字" value="${esc(s.plant.name)}">` + variants(s.spec, s.plant.variant) + targetButton(s.plant, s.spec, v.target) + btn('flip', '水平翻转', { on: s.plant.flip }) + btn('remove', '移除', { cls: 'danger' }) : '');
    const previewing = v.preview.season || v.preview.stage != null;
    bar.innerHTML = btn('atlas', '图鉴', { on: v.atlas }) + btn('hints', '推荐布局', { on: v.hints, title: '用虚线显示参考图里的种植位置' })
      + history() + btn('panel', previewing ? '预览中' : '预览', { on: !!(v.panel || previewing), title: '看看其他季节和长大后的样子，不影响存档' }) + btn('done', '完成', { cls: 'primary' });
  }),
};
