// 通用植物绘制：品种参数 + 生长 + 月份 → SVG。根部在 (0, 0)，向上生长。
import { SPECIES, STAGE_NAMES } from '../config/species.js';
import { seasonOf, monthsText } from './season.js';
import { SPECIAL } from './plants-special.js';
import { ORNAMENTS } from './ornaments.js';
const DRAW = { ...SPECIAL, ...ORNAMENTS };

export const SPEC = Object.fromEntries(SPECIES.map(s => [s.id, s]));
export const f1 = v => (Math.round(v * 10) / 10).toString();
export const ell = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${fill}" ${extra}/>`;
export const line = (x1, y1, x2, y2, stroke, w) => `<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="${stroke}" stroke-width="${f1(w)}" stroke-linecap="round"/>`;

// 每株用自己的编号做随机种子：同一株每次画出来都一样，株与株之间略有不同
export function rng(seed) {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// ---------- 生长 ----------
export const thresholds = spec => (spec.stages || []).reduce((a, v) => [...a, (a.at(-1) || 0) + v], []);
export function stageOf(spec, growth) {
  if (!spec.stages) return 3;
  return thresholds(spec).filter(t => growth >= t).length;
}
export const growthAtStage = (spec, stage) => stage ? thresholds(spec)[stage - 1] || 0 : 0;
export const fullGrowth = spec => thresholds(spec).at(-1) || 0;
// 大小随养分连续变化，不是只在换阶段时跳一下
function sizeOf(spec, growth) {
  const T = thresholds(spec), s = stageOf(spec, growth);
  const k = (a, b) => Math.min(1, (growth - a) / (b - a));
  return s === 0 ? 0.26 + 0.12 * k(0, T[0]) : s === 1 ? 0.52 + 0.2 * k(T[0], T[1]) : s === 2 ? 0.78 + 0.16 * k(T[1], T[2]) : 1;
}
export const inBloom = (spec, growth, month) => !!spec.bloom?.includes(month) && stageOf(spec, growth) === 3;
export const variantOf = (spec, id) => spec.variants?.find(v => v.id === id) || spec.variants?.[0] || {};

export function describe(plant, month) {
  const spec = SPEC[plant.species], names = spec.stageNames || STAGE_NAMES, out = { species: spec.name };
  const bloom = spec.bloom && `花期 ${monthsText(spec.bloom)}`;
  if (!spec.stages) return { ...out, text: [`${spec.cat}，不需要养分`, bloom, spec.seen && `${monthsText(spec.seen)}会来`].filter(Boolean).join('，') };
  const s = stageOf(spec, plant.growth), T = thresholds(spec);
  out.progress = Math.min(1, plant.growth / T[2]);
  if (s === 3) out.text = [spec.bloom ? (inBloom(spec, plant.growth, month) ? '正在开花' : '已经长成') : names[3], bloom].filter(Boolean).join('，');
  else out.text = [`${names[s]}，再 ${T[s] - plant.growth} 养分到${spec.bloom && s === 2 ? '开花' : names[s + 1]}`, bloom].filter(Boolean).join('，');
  return out;
}

// ---------- 树形：由若干团树冠组成 ----------
function shape(spec, k) {
  const H = spec.h * k, R = spec.w / 2 * k, asp = spec.asp || 1;
  const L = (x, y, rx, ry) => ({ x: x * R, y: -H + y, rx: rx * R, ry });
  switch (spec.form) {
    case 'umbrella': { const ry = R * 0.5 * asp; return [L(-0.5, ry * 1.25, 0.55, ry * 0.8), L(0.52, ry * 1.3, 0.52, ry * 0.8), L(0.04, ry, 0.74, ry)]; }
    case 'tower': { const u = H * 0.86 / 4; return [L(0.04, u * 3, 1, u * 1.05), L(0, u * 2, 0.78, u * 1.05), L(-0.03, u * 1.05, 0.5, u)]; }
    case 'weeping': return [L(-0.4, R * 0.62, 0.5, R * 0.42), L(0.42, R * 0.66, 0.5, R * 0.42), L(0, R * 0.5, 0.68, R * 0.5)];
    case 'clump': return [L(-0.5, H * 0.55, 0.52, H * 0.42), L(0.52, H * 0.58, 0.5, H * 0.4), L(0.02, H * 0.46, 0.66, H * 0.46)];
    case 'vine': return [L(-0.7, H * 0.7, 0.36, H * 0.3), L(0.68, H * 0.72, 0.36, H * 0.28), L(-0.18, H * 0.45, 0.42, H * 0.42), L(0.3, H * 0.55, 0.4, H * 0.4)];
    default: return [L(0.12, R * asp, 1, R * asp)];
  }
}
// 参考图的画法：一团暗色，上面叠四块中间色，左上一块高光
function paintCrown(lobes, [dark, mid, light], rnd) {
  let a = '', b = '', c = '';
  for (const l of lobes) {
    a += ell(l.x, l.y, l.rx, l.ry, dark);
    const n = lobes.length > 1 ? 3 : 4, turn = rnd() * 6.28;
    for (let i = 0; i < n; i++) {
      const t = turn + i * 6.28 / n + (rnd() - 0.5) * 0.8, r = 0.56 + rnd() * 0.1, d = 0.27 + rnd() * 0.08;
      b += ell(l.x + (Math.cos(t) * d - 0.11) * l.rx, l.y + (Math.sin(t) * d - 0.07) * l.ry, l.rx * r, l.ry * r, mid);
    }
    c += ell(l.x - 0.46 * l.rx, l.y - 0.36 * l.ry, l.rx * 0.43, l.ry * 0.43, light, 'fill-opacity="0.85"');
  }
  return a + b + c;
}
function sprinkle(lobes, n, size, colors, rnd) {
  const area = lobes.map(l => l.rx * l.ry), sum = area.reduce((s, v) => s + v, 0);
  const paths = colors.map(() => ''); // 同色的点合成一条路径，一株桂花就不用上百个元素
  for (let i = 0; i < n; i++) {
    let pick = rnd() * sum, j = 0; while (pick > area[j] && j < lobes.length - 1) pick -= area[j++];
    const l = lobes[j], t = i * 2.4 + rnd() * 0.9, d = Math.sqrt((i + rnd()) / n) * 0.86, r = Math.round(size * (0.7 + rnd() * 0.55) * 10) / 10;
    const x = l.x - 0.05 * l.rx + Math.cos(t) * d * l.rx, y = l.y - 0.05 * l.ry + Math.sin(t) * d * l.ry;
    paths[i % colors.length] += `M${f1(x - r)} ${f1(y)}a${r} ${r} 0 1 0 ${f1(r * 2)} 0a${r} ${r} 0 1 0 -${f1(r * 2)} 0`;
  }
  return paths.map((p, i) => `<path d="${p}" fill="${colors[i]}"/>`).join('');
}
// 大朵的花：深色底、本色、高光三层
function balls(lobes, n, size, colors, rnd) {
  const list = [];
  for (let i = 0; i < n; i++) {
    const l = lobes[i % lobes.length], t = i * 2.4 + rnd() * 0.8, d = Math.sqrt((i + 0.5) / n) * 0.8;
    list.push([l.x + Math.cos(t) * d * l.rx, l.y - 0.12 * l.ry + Math.sin(t) * d * l.ry * 0.85, size * (0.8 + rnd() * 0.35), colors[i % colors.length]]);
  }
  return list.sort((a, b) => a[1] - b[1]).map(([x, y, r, c]) => ell(x + r * 0.12, y + r * 0.14, r, r * 0.92, '#2f2b28', 'fill-opacity="0.22"') + ell(x, y, r, r * 0.9, c) + ell(x - r * 0.25, y - r * 0.28, r * 0.5, r * 0.4, '#fff', 'fill-opacity="0.35"')).join('');
}
const BARK = '#5a4636';
function wood(spec, k, lobes, bare, rnd) {
  const top = lobes.at(-1), w = (spec.trunk || 3) * (0.45 + 0.55 * k), y = top.y + top.ry * 0.25;
  let out = '';
  if (spec.form === 'clump' || spec.form === 'vine') for (const l of lobes) out += line(l.x * 0.25, 0, l.x * 0.8, l.y, BARK, w * 0.6);
  else {
    out += line(0, 0, 0, y, BARK, w);
    if (lobes.length > 1 && spec.form !== 'tower') for (const l of lobes.slice(0, -1)) out += line(0, y * 0.55, l.x * 0.8, l.y, BARK, w * 0.55);
  }
  if (!bare) return out;
  // 落叶后的枝条：从树干往树冠范围里分叉
  const grow = (x, yy, ang, len, d) => {
    if (d > 4) return;
    const x2 = x + Math.cos(ang) * len, y2 = yy + Math.sin(ang) * len;
    out += line(x, yy, x2, y2, BARK, Math.max(0.6, w * 0.62 ** d));
    for (const s of [-1, 1]) grow(x2, y2, ang + s * (0.32 + rnd() * 0.3), len * (0.66 + rnd() * 0.12), d + 1);
  };
  for (const l of lobes) {
    // 宽树冠的枝条从侧枝上长出来，不全挤在主干顶端
    const wide = spec.form === 'umbrella' || spec.form === 'weeping', bx = l.x * (spec.form === 'clump' ? 0.25 : wide ? 0.62 : 0);
    const by = Math.min(0, l.y + l.ry * 0.95), reach = wide ? Math.max(l.ry, l.rx * 0.62) : Math.min(l.rx, l.ry);
    for (const s of [-0.65, 0, 0.65]) grow(bx, by, -1.57 + s + (l.x - bx) / (l.rx * 4), reach * 0.62, 1);
  }
  return out;
}
function seedling(spec, k, [, mid, light], bare, rnd) {
  const h = Math.max(7, spec.h * k * 0.9), n = 3 + Math.round(k * 6);
  let out = line(0, 0, 0.4, -h, bare ? BARK : '#6d7a48', 1.3);
  if (!bare) for (let i = 0; i < n; i++) {
    const s = i % 2 ? 1 : -1, y = -h * (0.35 + 0.65 * i / (n - 1)), r = 2.6 + k * 5 * (1 - 0.35 * i / n), x = s * r * 0.85 * (i === n - 1 ? 0.1 : 1);
    out += ell(x, y, r, r * 0.52, i % 3 === 2 ? light : mid, `transform="rotate(${f1(s * (i === n - 1 ? 80 : 28 + rnd() * 14) * -1)} ${f1(x)} ${f1(y)})"`);
  }
  return out;
}
function strands(spec, k, lobes, [dark, mid, light], rnd) {
  const R = spec.w / 2 * k, H = spec.h * k, n = 9;
  let out = '';
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1) * 2 - 1, x = u * R * 0.95, y0 = -H + R * (0.45 + 0.4 * u * u), y1 = -H * (0.14 + rnd() * 0.16), c = [dark, mid, light][(i * 2) % 3];
    out += line(x * 0.9, y0, x, y1, c, 1);
    for (let y = y0 + 4; y < y1; y += 8.5 * k + 2) out += ell(x * 0.9 + x * 0.1 * (y - y0) / (y1 - y0), y + 2, 2.9 * k + 0.6, 6 * k + 1, c, 'fill-opacity="0.9"');
  }
  return out;
}

/** 返回 { svg, box: [x0, y0, x1, y1], r: 冠幅半径（画影子用） } */
export function drawPlant(spec, { growth = 0, month = 6, variant, seed = 'x' } = {}) {
  const stage = stageOf(spec, growth), k = spec.stages ? sizeOf(spec, growth) : 1, v = variantOf(spec, variant);
  const leaf = Array.isArray(spec.leaf) ? spec.leaf : spec.leaf?.[seasonOf(month)];
  const R = spec.w / 2 * k, H = spec.h * k;
  const ctx = { spec, stage, k, v, leaf, month, R, H, rnd: rng(seed), bloom: inBloom(spec, growth, month) };
  if (spec.draw) {
    const d = { box: [-R - 8, -H - 8, R + 8, 8], r: R, ...DRAW[spec.draw](ctx) };
    // 这个月不出现的小动物：日常模式里看不到，编辑时画淡一点，还能选中
    return spec.seen && !spec.seen.includes(month) ? { ...d, svg: `<g class="away">${d.svg}</g>`, r: 0 } : d;
  }

  const bare = (!!spec.deciduous && seasonOf(month) === 'winter') || (ctx.bloom && spec.flower?.style === 'branch'), mass = ctx.bloom && spec.flower?.style === 'mass';
  if (stage === 0) return { svg: seedling(spec, k, leaf, bare, ctx.rnd), box: [-9, -H - 8, 9, 5], r: 5 + 6 * k };
  const lobes = shape(spec, k), crown = !bare || mass, colors = mass ? v.mass || leaf : leaf;
  // 花、果、枝条各用独立的随机序列，换季时树形不会跟着变
  let svg = wood(spec, k, lobes, !crown, rng(seed + 'w'));
  if (crown) svg += paintCrown(lobes, colors, ctx.rnd);
  if (crown && spec.form === 'weeping') svg += strands(spec, k, lobes, colors, rng(seed + 's'));
  if (spec.fruit?.months.includes(month) && stage === 3) svg += sprinkle(lobes, spec.fruit.count || 14, spec.fruit.size || 2, [spec.fruit.color], rng(seed + 'r'));
  if (ctx.bloom) svg += (spec.flower.style === 'ball' ? balls : sprinkle)(lobes, spec.flower.count, spec.flower.size, v.color2 ? [v.color, v.color2] : [v.color], rng(seed + 'f'));
  return { svg, box: [-R * 1.2 - 4, -H - 4, R * 1.3 + 4, 6], r: R };
}

// 图鉴缩略图：长成的样子，有花期的画开花时
export function thumb(spec, variant, size = 64) {
  if (spec.soon) return '';
  const { svg, box } = drawPlant(spec, { growth: fullGrowth(spec), month: spec.bloom?.[0] || spec.seen?.[0] || 6, variant, seed: spec.id });
  const w = box[2] - box[0], h = box[3] - box[1], s = Math.max(w, h, spec.stages ? 44 : 22);
  return `<svg viewBox="${f1((box[0] + box[2] - s) / 2)} ${f1(box[3] - s + 2)} ${f1(s)} ${f1(s)}" width="${size}" height="${size}" class="${spec.habitat === 'water' ? 'wet' : ''}" aria-hidden="true">${spec.habitat === 'water' || spec.flat ? '' : ell(box[2] * 0.35, 0.5, w * 0.36, w * 0.17, '#2f3a2a', 'fill-opacity="0.2"')}${svg}</svg>`;
}
