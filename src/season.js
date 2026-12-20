// 季节跟随真实日期。preview 只影响画面，不写进存档。
export const SEASONS = { spring: '春', summer: '夏', autumn: '秋', winter: '冬' };
const PREVIEW_MONTH = { spring: 4, summer: 7, autumn: 10, winter: 1 };
export const seasonOf = m => m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter';

// 测试时可以换掉 now
export const clock = { now: () => new Date() };
export const dayKey = (d = clock.now()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const preview = { season: null, stage: null };
export const realMonth = () => clock.now().getMonth() + 1;
export const currentMonth = () => preview.season ? PREVIEW_MONTH[preview.season] : realMonth();

// [12,1,2,3] → 「12–3 月」，不连续时用顿号隔开
export function monthsText(months) {
  const set = new Set(months);
  if (set.size >= 12) return '全年';
  const runs = [...set].filter(m => !set.has(m === 1 ? 12 : m - 1)).map(a => { let b = a; while (set.has(b % 12 + 1)) b = b % 12 + 1; return [a, b]; });
  return runs.map(([a, b]) => a === b ? `${a}` : `${a}–${b}`).join('、') + ' 月';
}
