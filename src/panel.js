// 日常模式旁边的清单、养分和备份
import { getState, replaceState, normalize } from './state.js';
import { ECONOMY } from '../config/economy.js';
import { SPEC } from './plants.js';
import { SEASONS, seasonOf, clock, dayKey } from './season.js';
import { addTask, renameTask, deleteTask, complete, uncomplete, isDone, isArchived, nextUnlock, toggleTarget } from './tasks.js';
import { toast, ask, esc } from './ui.js';

const root = document.querySelector('#panel'), $ = s => root.querySelector(s);
let editing = null, onGain = () => {};

root.innerHTML = `
  <p id="today"></p>
  <dl id="purse"><div><dt>储备</dt><dd id="reserve"></dd></div><div><dt>累计</dt><dd id="total"></dd></div></dl>
  <p id="flow"></p>
  <section><h2>每日习惯</h2><ul id="habits"></ul>
    <form data-add="habit"><input maxlength="60" placeholder="添加一个每天做的习惯" aria-label="新习惯" enterkeyhint="done"><button>添加</button></form></section>
  <section><h2>待办</h2><ul id="todos"></ul>
    <form data-add="todo"><input maxlength="60" placeholder="添加一件要做的事" aria-label="新待办" enterkeyhint="done"><button>添加</button></form></section>
  <details id="archive"><summary></summary><ul></ul></details>
  <section id="backup"><h2>备份</h2><p>数据只存在这台设备的浏览器里。换设备或清理浏览器前，先导出一份。</p>
    <button type="button" data-do="export">导出备份</button> <button type="button" data-do="import">导入备份</button>
    <input type="file" accept=".json,application/json" hidden></section>`;

const row = (t, day) => {
  if (editing === t.id) return `<li class="editing"><form data-rename="${t.id}"><input maxlength="60" aria-label="修改名称" value="${esc(t.title)}"><button class="primary">保存</button><button type="button" class="danger" data-do="delete" data-id="${t.id}">删除</button></form></li>`;
  const done = isDone(t, day);
  return `<li class="${done ? 'done' : ''}"><button type="button" class="check" role="checkbox" aria-checked="${done}" data-do="toggle" data-id="${t.id}"><i></i><span>${esc(t.title)}</span><em>+${ECONOMY[t.type]}</em></button><button type="button" class="more" data-do="edit" data-id="${t.id}" aria-label="修改「${esc(t.title)}」">改</button></li>`;
};
export function render() {
  const s = getState(), day = dayKey(), d = clock.now(), N = s.nutrients;
  const f = document.activeElement?.closest?.('#habits button, #todos button'), keep = f && `[data-do="${f.dataset.do}"][data-id="${f.dataset.id}"]`;
  $('#today').textContent = `${d.getMonth() + 1} 月 ${d.getDate()} 日，${SEASONS[seasonOf(d.getMonth() + 1)]}`;
  $('#reserve').textContent = N.reserve; $('#total').textContent = N.total;
  const target = s.garden.find(g => g.id === N.targetId), next = nextUnlock(N.total);
  $('#flow').innerHTML = (target ? `生长养分只给${esc(target.name || SPEC[target.species]?.name || '')} <button type="button" class="link" data-do="untarget">改回轮流</button><br>` : '') + (next ? `再得 ${next.unlock - N.total} 养分，解锁${next.name}` : '图鉴里的植物都解锁了');
  const list = (sel, type, empty) => { const L = s.tasks.filter(t => t.type === type && !isArchived(t, day)); $(sel).innerHTML = L.length ? L.map(t => row(t, day)).join('') : `<li class="empty">${empty}</li>`; };
  list('#habits', 'habit', '还没有习惯。完成一次得 ' + ECONOMY.habit + ' 养分，每天可以完成一次。');
  list('#todos', 'todo', '没有待办。完成一件得 ' + ECONOMY.todo + ' 养分，第二天自动归档。');
  const old = s.tasks.filter(t => isArchived(t, day)).sort((a, b) => b.doneAt.localeCompare(a.doneAt));
  $('#archive').hidden = !old.length;
  $('#archive summary').textContent = `已归档 ${old.length} 件`;
  $('#archive ul').innerHTML = old.slice(0, 200).map(t => `<li><span>${esc(t.title)}</span><time>${t.doneAt.slice(5).replace('-', '/')}</time></li>`).join('');
  if (editing) { const i = $('[data-rename] input'); if (i && document.activeElement !== i) { i.focus(); i.select(); } } else if (keep) $(keep)?.focus();
}

root.addEventListener('submit', e => {
  e.preventDefault();
  const form = e.target, input = form.querySelector('input');
  if (form.dataset.add) { addTask(form.dataset.add, input.value); input.value = ''; input.focus(); }
  else { const id = form.dataset.rename, v = input.value; editing = null; renameTask(id, v); render(); }
});
root.addEventListener('keydown', e => { if (e.key === 'Escape' && editing) { editing = null; render(); } });
const actions = {
  toggle(id) {
    const t = getState().tasks.find(x => x.id === id); if (!t) return;
    if (isDone(t)) { const why = uncomplete(id); return why ? toast(why) : toast('已取消，养分收回'); }
    const r = complete(id); if (!r) return;
    navigator.storage?.persist?.().catch(() => {}); // 请浏览器别自动清掉存档
    onGain(r);
    const name = g => g.name || SPEC[g.species].name, news = [...r.unlocked.map(s => `解锁了${s.name}`), ...r.grown.map(g => `${name(g)}长大了`)];
    toast(news.length ? news.join('，') : r.fed.length ? `储备 +${r.reserve}，生长 +${r.amount - r.reserve}` : `储备 +${r.reserve}`);
  },
  edit(id) { editing = id; render(); },
  async delete(id) {
    const t = getState().tasks.find(x => x.id === id);
    if (t && await ask(`删除「${t.title}」？已经得到的养分会保留。`, { ok: '删除', cancel: '不删' })) { editing = null; deleteTask(id); }
  },
  untarget() { toggleTarget(getState().nutrients.targetId); },
  async export() {
    const name = `数字庭院-${dayKey()}.json`, file = new File([JSON.stringify(getState(), null, 1)], name, { type: 'application/json' });
    // iPad 用系统分享面板存到「文件」，电脑直接下载
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { try { return await navigator.share({ files: [file] }); } catch (err) { if (err.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000); toast('已导出备份');
  },
  import() { $('input[type=file]').click(); },
};
root.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) actions[b.dataset.do](b.dataset.id); });

export async function importText(text) {
  let data;
  try { data = normalize(JSON.parse(text)); } catch { return toast('这个文件不是数字庭院的备份，没有改动'); }
  const n = data.garden.length, m = data.tasks.length;
  if (!await ask(`导入会替换现在的庭院和清单，不能撤销。备份里有 ${n} 株植物和小品、${m} 条清单。`, { ok: '替换', cancel: '不导入' })) return;
  replaceState(data); toast('已导入备份');
}
$('input[type=file]').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (f) importText(await f.text()); });
export const init = cb => { onGain = cb; render(); };
