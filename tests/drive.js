// 操作回归：打开 http://localhost:5173/?test ，在控制台运行 import('./tests/drive.js').then(m => m.run()).then(console.log)
const wait = ms => new Promise(r => setTimeout(r, ms)), S = document.querySelector('#stage');
const L = () => JSON.parse(localStorage['digital-garden-test']).layout, obj = id => L().objects.find(o => o.id === id);
const scr = ([x, y]) => { const m = S.querySelector('.mid').getScreenCTM(); return [m.a * x + m.e, m.d * y + m.f]; };
const ev = (type, [x, y], id = 1, kind = 'mouse') => { const t = type === 'pointerdown' ? document.elementFromPoint(x, y) || S : S; t.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: id, pointerType: kind, clientX: x, clientY: y, button: type === 'pointermove' ? -1 : 0 })); };
const tap = async (p, k) => { ev('pointerdown', scr(p), 1, k); ev('pointerup', scr(p), 1, k); await wait(400); };
const drag = async (a, b, k) => { const A = scr(a), B = scr(b); ev('pointerdown', A, 1, k); for (let i = 1; i <= 6; i++) ev('pointermove', [0, 1].map(d => A[d] + (B[d] - A[d]) * i / 6), 1, k); ev('pointerup', B, 1, k); await wait(0); };
const act = (a, v) => document.querySelector(`#dock [data-act=${a}]${v ? `[data-v=${v}]` : ''}`).click();
const key = (k, o = {}) => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...o }));
const toast = () => document.querySelector('#toast').textContent;

export async function run() {
  if (!new URLSearchParams(location.search).has('test')) throw new Error('请在 /?test 页面运行');
  const out = [], ok = (n, v, info) => out.push(`${v ? 'ok  ' : 'FAIL'} ${n}${v ? '' : ' ' + JSON.stringify(info)}`);
  const St = await import('../src/state.js'), P = await import('../src/placement.js'); St.commit(s => { s.garden = []; s.layout = St.originalLayout(); s.nutrients = { reserve: 1000, total: 0, targetId: null, lastFed: null }; }); St.mutate({ now: s => { s.tasks = []; } }); // 从干净的庭院开始
  document.querySelector('[data-mode=layout]').click(); await wait(150);
  act('innerWalls'); act('innerWalls'); // 先产生一次存档
  act('restore'); document.querySelector('[data-z=fit]').click();
  const orig = JSON.stringify(L());

  await drag([607, 330], [560, 700], 'touch'); const h = obj('hex-pavilion'); ok('触屏拖动六角亭', h.x < 570 && h.y > 740, h);
  key('z', { ctrlKey: true }); ok('Ctrl+Z', JSON.stringify(L()) === orig); key('y', { ctrlKey: true }); ok('Ctrl+Y', obj('hex-pavilion').x === h.x);
  key('z', { metaKey: true }); key('z', { metaKey: true, shiftKey: true }); ok('Cmd+Shift+Z', obj('hex-pavilion').x === h.x); key('z', { ctrlKey: true });

  await tap([870, 320]); act('flip'); ok('厢房翻转', obj('side-hall').flip || /翻转后/.test(toast()), [obj('side-hall'), toast()]);
  act('restore'); await tap([235, 310]); act('flip'); ok('泳池亭翻转', obj('pool-pavilion').flip || /翻转后/.test(toast()), toast());
  act('restore'); await tap([607, 330]); act('flip'); ok('六角亭翻转', obj('hex-pavilion').flip, toast()); act('flip'); ok('再翻回来', JSON.stringify(L()) === orig);
  key('ArrowRight'); ok('方向键微调', Math.abs(obj('hex-pavilion').x - 608.2) < 0.01, obj('hex-pavilion')); act('restore');

  act('innerWalls'); ok('隐藏内墙', !L().showInnerWalls); await drag([607, 330], [790, 310]); ok('可越过隐藏的内墙', obj('hex-pavilion').x > 780, [obj('hex-pavilion'), toast()]);
  act('innerWalls'); ok('被占用时不能显示内墙', !L().showInnerWalls && /六角亭占着/.test(toast()), toast()); act('restore');

  await tap([700, 690]); ok('选中广场', /主楼前广场/.test(document.querySelector('#card').innerText), document.querySelector('#card').innerText);
  await drag([700, 690], [690, 730]); ok('移动铺地', L().pavings[1].points[0][0] < 770, L().pavings[1]); key('Delete'); ok('删除铺地', L().pavings.length === 2); act('restore');

  act('tool', 'path'); act('line', 'ortho'); await tap([526, 676.3], 'touch'); await tap([570, 762], 'touch'); await tap([750, 730], 'touch');
  act('undo'); act('redo'); act('finish'); const pp = L().paths.at(-1); ok('撤销会退掉最后一个节点', L().paths.length === 11 && pp.nodes.length === 2, pp);
  await tap([300, 600]); ok('墙外不能画', /外墙里面/.test(toast()), toast());
  await tap([526, 676.3]); await tap([570, 762]); await tap([750, 730]); key('Enter'); const joined = L().paths.at(-1); ok('接到主路不带多余的弯', joined.nodes.length === 3, joined.nodes);
  act('restore'); act('tool', 'select');

  const vb = () => S.querySelector('.mid').viewBox.baseVal.width, w0 = vb(), [cx, cy] = scr([620, 600]);
  ev('pointerdown', [cx - 40, cy], 1, 'touch'); ev('pointerdown', [cx + 40, cy], 2, 'touch'); ev('pointermove', [cx - 100, cy], 1, 'touch'); ev('pointermove', [cx + 100, cy], 2, 'touch'); ev('pointerup', [cx - 100, cy], 1, 'touch'); ev('pointerup', [cx + 100, cy], 2, 'touch');
  ok('双指放大 2.5 倍', Math.abs(w0 / vb() - 2.5) < 0.05, w0 / vb()); ok('双指不会误动布局', JSON.stringify(L()) === orig); document.querySelector('[data-z=fit]').click();

  // ---- 园艺模式 ----
  const gd = () => JSON.parse(localStorage['digital-garden-test']).garden, pick = id => document.querySelector(`#atlas [data-v=${id}]`).click(), cardText = () => document.querySelector('#card').innerText;
  act('done'); document.querySelector('[data-mode=garden]').click(); await wait(150);
  act('atlas'); ok('图鉴可选五种，其余未解锁', document.querySelectorAll('#atlas button.item').length === 5 && document.querySelectorAll('#atlas .locked').length === 38, [document.querySelectorAll('#atlas button.item').length, document.querySelectorAll('#atlas .locked').length]);
  const n0 = gd().length; pick('camellia'); ok('选好后图鉴收起', document.querySelector('#atlas').hidden);
  act('hints'); act('variant', 'pink'); await tap([629, 706]); let g = gd().at(-1); ok('吸附到推荐位置，花色正确', gd().length === n0 + 1 && g.x === 626.4 && g.variant === 'pink', g);
  await tap([757, 752]); ok('小径上不能种', gd().length === n0 + 1 && toast() === '这里是小径', toast());
  ev('pointermove', scr([757, 752])); ok('预览显示不可放', !!document.querySelector('.ring.bad') && !!document.querySelector('.plant.ghost.bad'));
  ev('pointermove', scr([560, 760])); ok('预览显示可放', !!document.querySelector('.ring:not(.bad)') && !!document.querySelector('.plant.ghost:not(.bad)'));
  await drag([560, 800], [560, 790], 'touch'); ok('触屏拖着放，落点在指尖上方', gd().length === n0 + 2 && gd().at(-1).y < 770, gd().at(-1));
  act('stop'); ok('结束后没有残留预览', !document.querySelector('.ghost'));
  key('z', { ctrlKey: true }); ok('撤销种植', gd().length === n0 + 1); key('y', { ctrlKey: true }); ok('重做种植', gd().length === n0 + 2); key('z', { ctrlKey: true });
  await drag([626.4, 694], [570, 750]); g = gd().at(-1); ok('拖动植物', Math.abs(g.x - 570) < 2 && Math.abs(g.y - 758) < 2, g);
  await drag([570, 750], [660, 600]); ok('不能拖到主楼上', Math.abs(gd().at(-1).x - 570) < 2 && /主楼/.test(toast()), toast());
  await tap([570, 750]); act('flip'); act('variant', 'white'); const inp = document.querySelector('#card input'); inp.value = '<b>小白</b>'; inp.dispatchEvent(new Event('change', { bubbles: true })); await wait(350);
  g = gd().at(-1); ok('翻转、换花色、起名', g.flip && g.variant === 'white' && g.name === '<b>小白</b>' && !document.querySelector('#card b'), g); ok('卡片显示进度和花期', /幼苗/.test(cardText()) && /花期 12–3 月/.test(cardText()), cardText());
  const beforePreview = localStorage['digital-garden-test']; act('panel'); act('season', 'spring'); act('stage', 's3'); ok('预览不写进存档', localStorage['digital-garden-test'] === beforePreview); act('stage', 'now'); act('season', 'now'); act('panel');

  // ---- 布局压到植物 ----
  const dlg = document.querySelector('#ask'), answer = async v => { const closed = new Promise(r => dlg.addEventListener('close', () => setTimeout(r, 0), { once: true })); dlg.querySelector(`[value=${v}]`).click(); await closed; };
  act('done'); document.querySelector('[data-mode=layout]').click(); await wait(150);
  await drag([607, 330], [570, 720], 'touch'); ok('压到植物时先询问', dlg.open && /压到 1 株/.test(dlg.innerText) && obj('hex-pavilion').y === 383, dlg.innerText);
  await answer('no'); ok('取消后都不变', obj('hex-pavilion').y === 383 && Math.abs(gd().at(-1).x - 570) < 2);
  await drag([607, 330], [570, 720], 'touch'); await answer('yes'); const moved = gd().at(-1); ok('植物被挪开，名字和花色保留', obj('hex-pavilion').y > 700 && P.checkPlant(L(), [], moved) === null && moved.y > 750 && moved.name === '<b>小白</b>' && !('moved' in moved), moved);
  key('z', { ctrlKey: true }); ok('一次撤销同时还原建筑和植物', obj('hex-pavilion').y === 383 && Math.abs(gd().at(-1).x - 570) < 2);
  act('tool', 'path'); act('line', 'free'); await tap([500, 740]); await tap([640, 780]); act('finish'); await answer('no'); ok('取消后草稿还在', /已放 2 个节点/.test(cardText()), cardText()); act('cancelDraft'); act('line', 'ortho'); act('tool', 'select');
  act('done'); document.querySelector('[data-mode=garden]').click(); await wait(150); await tap([570, 750]); key('Delete'); ok('移除植物', gd().length === n0, gd().length);
  // ---- 清单与养分 ----
  act('done');
  const full = () => JSON.parse(localStorage['digital-garden-test']), N = () => full().nutrients, q = s => document.querySelector(s), { clock } = await import('../src/season.js'), realNow = clock.now;
  const add = (type, title) => { const f = q(`[data-add=${type}]`); f.querySelector('input').value = title; f.requestSubmit(); }, check = i => document.querySelectorAll('#panel .check')[i].click();
  const setN = o => St.mutate({ now: s => Object.assign(s.nutrients, o) }), nextDay = n => { clock.now = () => new Date(Date.now() + n * 864e5); document.dispatchEvent(new Event('visibilitychange')); };
  // ---- 小品和小动物 ----
  St.commit(s => { s.garden = []; s.nutrients = { reserve: 900, total: 9000, targetId: null, lastFed: null }; });
  q('[data-mode=garden]').click(); await wait(100); ok('推荐布局默认关闭', !q('.hint') || (act('hints'), !q('.hint')));
  act('atlas'); pick('koi'); await tap([600, 760]); ok('锦鲤不能放在草地上', !gd().length && /要养在锦鲤池/.test(toast()), toast()); await tap([850, 675]); ok('锦鲤放进池子，画在桥下', gd().length === 1 && gd()[0].parent === 'koi-pond' && q(`[data-plant="${gd()[0].id}"]`).parentNode.parentNode === q('[data-obj=koi-pond]'), gd()); act('stop');
  act('atlas'); pick('cat'); await tap([757, 752]); act('stop'); act('atlas'); pick('fence'); await tap([600, 790]); await tap([604, 790]); act('stop'); ok('猫待在小径上，竹篱可以紧挨着', gd().length === 4, [gd(), toast()]);
  act('atlas'); pick('butterfly'); await tap([650, 760]); act('stop'); ok('冬天蝴蝶在编辑时变淡', !!q('.away')); act('done'); ok('日常里冬天看不到蝴蝶', getComputedStyle(q('.away')).display === 'none');
  const A = await import('../src/ambient.js'), fish = q(`[data-plant="${gd()[0].id}"] .act`); A.tick(10); const f1 = fish.getAttribute('transform'); A.tick(16); ok('锦鲤会游', f1 !== fish.getAttribute('transform') && /rotate/.test(f1), f1);
  await tap([757, 746]); ok('点猫看说明', /猫/.test(cardText()) && /小动物，不需要养分/.test(cardText()), cardText());
  q('[data-mode=layout]').click(); await wait(100); await drag([850, 650], [846, 654]); ok('水池移动时锦鲤跟着', Math.abs(gd()[0].x - 846) < 1.5 && Math.abs(gd()[0].y - 679) < 1.5, [gd()[0], toast()]); act('restore'); act('done');
  St.commit(s => { s.garden = []; s.nutrients = { reserve: 12, total: 0, targetId: null, lastFed: null }; });
  add('habit', '早起 <i>喝水</i>'); add('todo', '修水管'); add('todo', '   '); ok('添加习惯和待办，空白不算', full().tasks.length === 2 && !q('#habits i i'), full().tasks);
  check(0); ok('没有植物时 10 养分全进储备', N().reserve === 22 && N().total === 10, N()); check(0); ok('误点可以取消', N().reserve === 12 && N().total === 0 && !full().tasks[0].doneDates.length, N());
  q('[data-mode=garden]').click(); await wait(100); act('atlas'); pick('osmanthus'); ok('储备不够不能种，说明还差多少', /还差 3 养分/.test(toast()) && !q('#atlas').hidden, toast());
  pick('camellia'); await tap([560, 760]); ok('种山茶扣 10，剩余不够时停止', N().reserve === 2 && gd().length === 1 && gd()[0].paid === 10 && /还剩 2/.test(toast()) && !q('.ghost'), [N(), toast()]);
  act('done'); check(0); ok('有植物时一半储备一半生长', N().reserve === 7 && gd()[0].growth === 5, [N(), gd()]); ok('生长动画和 +5', !!q('.plant.pulse') && q('.gain')?.textContent === '+5');
  q('[data-mode=garden]').click(); await wait(100); act('undo'); ok('撤销种植退回种植费，但不丢刚得的养分', gd().length === 0 && N().reserve === 17 && N().total === 10, N()); act('redo'); ok('重做后生长还在', gd()[0].growth === 5 && N().reserve === 7, [gd(), N()]);
  await tap([560, 753]); act('remove'); ok('移除退回种植费', N().reserve === 17 && !gd().length, N()); act('undo'); act('done');
  setN({ reserve: 3 }); check(0); ok('养分已花掉时不能取消', /已经种进庭院/.test(toast()) && full().tasks[0].doneDates.length === 1, toast()); setN({ reserve: 7 });
  await tap([560, 753]); ok('日常点植物看进度', /山茶/.test(cardText()) && /再 15 养分到小树/.test(cardText()), cardText()); act('target'); ok('指定只给它', N().targetId === gd()[0].id && /只给山茶/.test(q('#flow').innerText), N());
  St.mutate({ now: s => { s.garden[0].growth = 114; s.nutrients.total = 140; } }); check(1); ok('长成后停止指定，多余回储备', gd()[0].growth === 120 && N().targetId === null && N().reserve === 7 + 9, [N(), gd()]); ok('提示解锁和长大', /解锁了茶梅/.test(toast()) && /山茶长大了/.test(toast()), toast());
  q('[data-mode=garden]').click(); await wait(100); act('atlas'); ok('解锁的品种能选', !!q('#atlas button[data-v=sasanqua]')); act('done');
  nextDay(1); ok('第二天习惯重新可做，待办归档', q('#habits .check').getAttribute('aria-checked') === 'false' && !q('#todos .check') && /已归档 1 件/.test(q('#archive summary').textContent), q('#panel').innerText); check(0); ok('每天可完成一次', full().tasks[0].doneDates.length === 2); clock.now = realNow; document.dispatchEvent(new Event('visibilitychange'));
  q('#habits .more').click(); const ren = q('[data-rename] input'); ren.value = '晨跑'; q('[data-rename]').requestSubmit(); ok('修改名称', full().tasks[0].title === '晨跑' && !q('[data-rename]'));
  q('#habits .more').click(); q('[data-do=delete]').click(); await answer('yes'); ok('删除习惯，养分保留', full().tasks.length === 1 && N().total > 150, [full().tasks, N()]);
  const { importText } = await import('../src/panel.js'), backup = localStorage['digital-garden-test']; St.commit(s => { s.garden = []; }); await importText('{"a":1}'); ok('错误文件不改动', /不是数字庭院的备份/.test(toast()) && !gd().length, toast());
  const imp = importText(backup); await answer('yes'); await imp; ok('导入备份后完全还原', localStorage['digital-garden-test'] === backup && !St.canUndo());

  q('[data-mode=garden]').click(); await wait(50); act('done'); ok('完成后回到日常', document.querySelector('#app').dataset.mode === 'daily' && /已保存/.test(toast()));
  return out.join('\n');
}
