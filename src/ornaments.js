// 小品和小动物的画法。参数来自 config/species.js，返回 { svg, box, r: 影子半径, line?: 落地线 }
// class="act" 的部分在日常模式里会动，动法见 src/ambient.js
import { AXIS_A, AXIS_B } from '../config/scene.js';
const f1 = v => (Math.round(v * 10) / 10).toString();
const ell = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${fill}" ${extra}/>`;
const line = (x1, y1, x2, y2, stroke, w) => `<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="${stroke}" stroke-width="${f1(w)}" stroke-linecap="round"/>`;
const poly = (P, fill, extra = '') => `<polygon points="${P.map(p => p.map(f1).join(',')).join(' ')}" fill="${fill}" ${extra}/>`;
const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
const act = s => `<g class="act">${s}</g>`;

// 顺着庭院两条主轴摆放的东西（竹篱、长凳、汀步）
export const axisOf = v => v.axis === 'a' ? AXIS_A : [-AXIS_B[0], -AXIS_B[1]];
const otherAxis = v => v.axis === 'a' ? [-AXIS_B[0], -AXIS_B[1]] : AXIS_A;

export const ORNAMENTS = {
  steppingstone({ v, rnd }) {
    const [ax, ay] = v.axis ? axisOf(v) : [0, 0];
    const svg = (v.axis ? [-1, 0, 1] : [0]).map(i => { const x = i * ax * 13.5, y = i * ay * 13.5, r = 6.2 + rnd() * 1.1; return ell(x + 0.4, y + 1.2, r, r * 0.6, '#8f8873') + ell(x, y, r, r * 0.58, '#ddd6c6', 'stroke="#a9a08b" stroke-width="0.7"') + ell(x - r * 0.25, y - r * 0.14, r * 0.5, r * 0.22, '#fff', 'fill-opacity="0.35"'); }).join('');
    return { svg, box: [-22, -18, 22, 18], r: 0 };
  },

  fence({ spec, v }) {
    const [ax, ay] = axisOf(v), L = spec.span, H = 13, at = t => [ax * L * t, ay * L * t];
    let svg = '';
    for (let i = 0; i <= 8; i++) { const [x, y] = at(i / 4 - 1), tall = i % 4 === 0; svg += line(x, y, x, y - (tall ? H + 1.5 : H - 1.5), tall ? '#8a7a42' : '#b3a462', tall ? 2.2 : 1.5); }
    const [a, b] = [at(-1), at(1)];
    for (const h of [0.34, 0.78]) svg += line(a[0], a[1] - H * h, b[0], b[1] - H * h, '#9c8d4e', 1.7) + line(a[0], a[1] - H * h - 0.5, b[0], b[1] - H * h - 0.5, '#cdbf80', 0.6);
    return { svg, box: [-Math.abs(ax) * L - 3, -Math.abs(ay) * L - H - 4, Math.abs(ax) * L + 3, Math.abs(ay) * L + 4], r: 0, line: [a, b] };
  },

  bench({ spec, v }) {
    const [ax, ay] = axisOf(v), [bx, by] = otherAxis(v), L = spec.span, W = 4, z = 6.5;
    const c = (s, t, h = 0) => [ax * L * s + bx * W * t, ay * L * s + by * W * t - h], legs = [[-0.75, -0.7], [0.75, -0.7], [-0.75, 0.7], [0.75, 0.7]];
    const top = [c(-1, -1, z), c(1, -1, z), c(1, 1, z), c(-1, 1, z)];
    const svg = legs.map(([s, t]) => { const p = c(s, t); return line(p[0], p[1], p[0], p[1] - z + 1, '#6e4f33', 2); }).join('') + poly(top.map(([x, y]) => [x, y + 1.7]), '#7a5838') + poly(top, '#a9835a', 'stroke="#6e4f33" stroke-width="0.6"')
      + [-0.33, 0.33].map(t => { const p = c(-1, t, z), q = c(1, t, z); return line(p[0], p[1], q[0], q[1], '#7f5f3f', 0.6); }).join('');
    return { svg, box: [-20, -24, 20, 18], r: 6, line: [c(-1, 0), c(1, 0)] };
  },

  tableset() {
    const stool = (x, y) => `<rect x="${x - 3.2}" y="${y - 6.2}" width="6.4" height="6.6" rx="1" fill="#a39e92"/>` + ell(x, y - 6.2, 3.6, 1.7, '#c4bfb3', 'stroke="#8f8a7e" stroke-width="0.5"');
    const svg = stool(-11, -5) + stool(10, -6.5) + ell(0, 0.6, 6, 2.4, '#8f8a7e') + '<rect x="-2.8" y="-12" width="5.6" height="12.4" fill="#979286"/><rect x="0.8" y="-12" width="2" height="12.4" fill="#2f2b28" fill-opacity="0.14"/>'
      + ell(0, -11.2, 9.6, 4.3, '#8f8a7e') + ell(0, -12.4, 9.6, 4.3, '#cdc8bc', 'stroke="#8f8a7e" stroke-width="0.8"') + ell(-2.4, -13.2, 4.6, 1.6, '#fff', 'fill-opacity="0.3"') + stool(-8.5, 6.5) + stool(11.5, 5);
    return { svg, box: [-17, -20, 18, 10], r: 12 };
  },

  flowerpot({ v, leaf, bloom, rnd }) {
    let svg = path('M-5,-8.4 L5,-8.4 L3.6,0 Q0,1.4 -3.6,0 Z', '#b5683f', 'stroke="#7d4526" stroke-width="0.6"') + '<rect x="-5.8" y="-9.8" width="11.6" height="2.4" rx="0.8" fill="#c97c50" stroke="#7d4526" stroke-width="0.5"/>';
    svg += ell(0.5, -14, 7, 5.6, leaf[0]) + ell(-1, -14.6, 5.4, 4.4, leaf[1]) + ell(-2.8, -16.2, 2.6, 2, leaf[2], 'fill-opacity="0.85"');
    if (bloom) for (let i = 0; i < 11; i++) { const t = i * 2.4 + rnd(), d = Math.sqrt((i + 0.5) / 11); svg += ell(Math.cos(t) * d * 5.8, -14.4 + Math.sin(t) * d * 4.4, 1.5, 1.4, v.color) + ell(Math.cos(t) * d * 5.8, -14.4 + Math.sin(t) * d * 4.4, 0.5, 0.5, '#f7e7a6'); }
    return { svg, box: [-9, -22, 9, 4], r: 6 };
  },

  lotusvat({ v, leaf, bloom, month }) {
    const cold = month === 12 || month <= 2;
    let svg = path('M-9,-12.6 Q-10.6,0.4 0,1.4 Q10.6,0.4 9,-12.6 Z', '#5c6a72', 'stroke="#3a454b" stroke-width="0.9"') + path('M-7.6,-9 Q-8,-2 -3,0', 'none', 'stroke="#8798a1" stroke-width="1.2" stroke-linecap="round"') + ell(0, -12.6, 9.2, 3.5, '#77868e', 'stroke="#3a454b" stroke-width="0.8"') + ell(0, -12.4, 7.4, 2.5, '#4f7f84');
    const L = cold ? [[-2, -13, 2.6]] : [[-3.4, -13.2, 3.4], [3, -12.2, 3], [-5, -18, 4], [4.6, -20, 4.3]];
    for (const [x, y, r] of L) svg += (y < -15 ? line(x * 0.4, -12.6, x, y, leaf[0], 0.9) : '') + ell(x, y, r, r * 0.46, leaf[0]) + ell(x - 0.3, y - 0.4, r * 0.86, r * 0.34, leaf[1]);
    if (bloom) { svg += line(0, -12.6, 0.4, -24, leaf[0], 1); for (const a of [-55, 55, -28, 28]) svg += ell(0.4, -26.4, 1.6, 3.6, v.color, `transform="rotate(${a} 0.4 -24)"`); svg += ell(0.4, -26.6, 1.7, 3.3, v.color2) + ell(0.4, -24.2, 1.1, 0.6, '#e9c04a'); }
    return { svg, box: [-12, -33, 12, 5], r: 9 };
  },

  // 惊鹿：竹筒接满水就翻倒一次
  shishi() {
    const rock = (x, y, rx, ry) => ell(x, y, rx, ry, '#9d998e', 'stroke="#6c6960" stroke-width="0.6"') + ell(x - rx * 0.25, y - ry * 0.35, rx * 0.5, ry * 0.4, '#bdb9ae');
    const svg = rock(9, -3, 3.6, 2.4) + ell(1, 0, 10.5, 4.6, '#8e8b80', 'stroke="#6c6960" stroke-width="0.7"') + ell(1.4, -0.7, 7.6, 2.9, '#4f7f84') + ell(0, -1.3, 3.6, 0.9, '#a9dbe2', 'fill-opacity="0.6"')
      + line(-9.5, 0, -9.5, -12.5, '#7d8f4f', 1.8) + act(line(-15, -8, 2, -11.4, '#6f8044', 3.6) + line(-15, -8.6, 2, -12, '#a3b56c', 1.2) + ell(2.2, -11.4, 1, 1.8, '#dfe3b5')) + line(-6.5, 1, -6.5, -12, '#8c9e5b', 1.8) + rock(-9, 2.4, 4.2, 2.6);
    return { svg, box: [-18, -20, 15, 7], r: 9 };
  },

  // 轮廓取自参考图
  taihu({ v }) {
    const A = [[-13, 0], [-13.6, -5.1], [-14.4, -10.2], [-13.8, -15.2], [-7.1, -20.3], [-5.3, -25.4], [-2.4, -30.4], [-2.6, -35.5], [-5.1, -40.5], [4, -40.5], [2.2, -35.5], [2.1, -30.4], [0.8, -25.4], [1.7, -20.3], [2.6, -15.2], [10.1, -10.2], [9.1, -5.1], [13.2, 0]];
    const B = [[7.2, -40.5], [5.4, -35.5], [5.4, -30.4], [4.1, -25.4], [4.9, -20.3], [5.9, -15.2], [13.3, -10.2], [12.3, -5.1], [16.4, 0]];
    const svg = poly([...A.slice(9), ...B.reverse()], v.color2, 'stroke="#5f5e57" stroke-width="0.7" stroke-linejoin="round"') + poly(A, v.color, 'stroke="#5f5e57" stroke-width="0.9" stroke-linejoin="round"') + path('M-11,-12 Q-6,-18 -4,-26', 'none', 'stroke="#fff" stroke-opacity="0.35" stroke-width="1.6" stroke-linecap="round"') + ell(-2.1, -29.6, 2, 2.6, '#4f4e48') + ell(-1.2, -18.6, 2.8, 2.5, '#4f4e48') + ell(-6.4, -9, 2.4, 2.8, '#4f4e48') + ell(4.2, -8, 1.9, 2.1, '#4f4e48');
    return { svg, box: [-18, -45, 20, 5], r: 14 };
  },

  // ---------- 小动物 ----------
  sparrow() {
    const bird = (x, y, s, dir) => `<g transform="translate(${x} ${y}) scale(${dir * s} ${s})">` + line(-0.4, -1, -0.4, 0.4, '#a0704a', 0.6) + line(1, -1, 1, 0.4, '#a0704a', 0.6) + line(-3, -3.6, -6.6, -5, '#5e412c', 1.7) + ell(0, -3.4, 3.9, 2.9, '#8f6544') + ell(0.8, -2.6, 2.6, 1.7, '#dccbb0') + ell(-0.9, -4, 2.6, 1.5, '#6e4a30') + ell(3, -6, 2.2, 2.1, '#7d5336') + ell(3.5, -5.6, 1, 0.9, '#f0e6d3') + '<path d="M4.9,-6.2 L6.8,-5.6 L4.9,-5.1 Z" fill="#3f352c"/>' + ell(3.6, -6.5, 0.4, 0.4, '#201c18') + '</g>';
    return { svg: bird(-5, -1.5, 1, 1) + act(bird(6, 2, 1.1, -1)), box: [-14, -12, 16, 6], r: 6 };
  },

  butterfly({ v }) {
    const wing = s => ell(s * 2.5, -1.5, 2.9, 2.1, v.color, `transform="rotate(${s * -32} 0 0)" stroke="${v.color2}" stroke-width="0.6"`) + ell(s * 1.9, 1.3, 2, 1.5, v.color, `transform="rotate(${s * 28} 0 0)" stroke="${v.color2}" stroke-width="0.5"`);
    return { svg: `<g transform="translate(0 -15)">${act(wing(-1) + wing(1) + line(0, -2, 0, 2, '#3f352c', 0.9))}</g>`, box: [-24, -32, 24, 4], r: 2 };
  },

  koi({ v }) {
    const svg = '<g transform="scale(1 0.8)">' + path('M-4.6,0 L-8.6,-2.4 Q-7.4,0 -8.6,2.4 Z', v.color, 'fill-opacity="0.85"') + path('M0.6,-1.6 L-1.6,-3.8 L-1.8,-1.4 Z M0.6,1.6 L-1.6,3.8 L-1.8,1.4 Z', v.color, 'fill-opacity="0.7"') + ell(0, 0, 5.8, 2.2, v.color) + (v.color2 ? ell(2.2, -0.4, 1.9, 1.3, v.color2) + ell(-1.8, 0.3, 1.7, 1.2, v.color2) : '') + ell(4, 0, 0.5, 0.9, '#2b2b28', 'fill-opacity="0.5"') + '</g>';
    return { svg: act(svg), box: [-11, -6, 11, 6], r: 0 };
  },

  turtle() {
    const leg = (x, y, a) => ell(x, y, 2.2, 1.2, '#7c8a52', `transform="rotate(${a} ${x} ${y})"`);
    const svg = leg(-4.4, 0.6, 30) + leg(4, 1, -30) + leg(-3.8, -3.6, -30) + leg(4, -3.8, 30) + act(ell(7.2, -2, 2.1, 1.5, '#8a985c') + ell(8.3, -2.4, 0.4, 0.4, '#23211d')) + ell(0, -1.4, 6.2, 4, '#46502f') + ell(0, -2.2, 5.7, 3.5, '#66723f')
      + path('M-2,-4.6 L2,-4.6 L3.2,-2.2 L1.6,0 L-1.6,0 L-3.2,-2.2 Z M-3.2,-2.2 L-5.4,-2.2 M3.2,-2.2 L5.4,-2.2 M-2,-4.6 L-3,-5.2 M2,-4.6 L3,-5.2', 'none', 'stroke="#3d4628" stroke-width="0.6"') + ell(-1.6, -3.6, 1.8, 0.8, '#95a266', 'fill-opacity="0.6"');
    return { svg, box: [-10, -9, 12, 5], r: 0 };
  },

  ducks() {
    const male = ell(0, -2.4, 6.8, 3.2, '#b9763c') + ell(-1, -1.4, 5, 2, '#e9dcc0') + ell(4.4, -3, 2.9, 2.7, '#6f4470') + path('M-5.5,-3.4 Q-9,-4.2 -9.6,-6 Q-6,-6.4 -4,-4.6 Z', '#4d5a6b') + path('M-2.6,-4 Q-2.4,-8.8 1,-8 Q1.4,-5.4 -0.2,-3.6 Z', '#e8963a', 'stroke="#a9601f" stroke-width="0.5"') + ell(6.4, -7.2, 2.7, 2.4, '#d88a3e') + ell(5.6, -8.4, 2.4, 1.4, '#2f6b5a') + ell(7.2, -7.2, 1.3, 0.9, '#f7efdd') + ell(7.6, -7.4, 0.4, 0.4, '#201c18') + '<path d="M8.8,-7.3 L11,-6.5 L8.8,-6 Z" fill="#c9413a"/>';
    const female = '<g transform="translate(-11 4) scale(0.88)">' + ell(0, -2.4, 6.6, 3.1, '#8c8171') + ell(1.6, -1.6, 4, 1.8, '#cfc6b4') + path('M-5.4,-3.2 Q-8.4,-4 -8.8,-5.6 Q-5.6,-5.8 -4,-4.4 Z', '#6f6658') + ell(5.8, -6.6, 2.5, 2.2, '#9a9182') + ell(6.6, -6.8, 0.8, 0.6, '#f3ede0') + ell(6.8, -6.8, 0.4, 0.4, '#201c18') + '<path d="M8,-6.6 L10,-5.9 L8,-5.5 Z" fill="#7d7466"/></g>';
    const ripple = ell(1, 0.4, 9.6, 2, 'none', 'stroke="#d7eef0" stroke-opacity="0.7" stroke-width="0.7"') + ell(-10.6, 4.2, 8, 1.7, 'none', 'stroke="#d7eef0" stroke-opacity="0.7" stroke-width="0.7"');
    return { svg: act(ripple + male + female), box: [-22, -13, 14, 9], r: 0 };
  },

  cat({ v }) {
    const c = v.color, d = v.color2 || c, calico = v.id === 'calico';
    let svg = act(path('M-3.6,-1.4 Q-10.4,-0.6 -9.4,-6.4', 'none', `stroke="${calico ? v.color3 : c}" stroke-width="2.2" stroke-linecap="round"`)) + ell(0, -5, 4.9, 5.4, c, 'stroke="#2f2b28" stroke-opacity="0.18" stroke-width="0.5"') + ell(2, -4, 2.2, 3.6, v.belly || '#f6ead6') + ell(1.2, -0.2, 1.6, 1, c) + ell(3.8, -0.2, 1.6, 1, c);
    svg += v.stripes ? line(-4, -6.6, -2, -6.2, d, 0.9) + line(-4.2, -4.4, -2.2, -4.2, d, 0.9) : calico ? ell(-2.6, -6.4, 2, 2.4, d) + ell(-3, -2.6, 1.6, 1.4, v.color3) : '';
    svg += path('M-1.4,-13.4 L-0.9,-17 L1.6,-14.8 Z M3,-14.8 L5.4,-17 L6,-13.4 Z', c, 'stroke="#2f2b28" stroke-opacity="0.2" stroke-width="0.4"') + ell(2.3, -12, 4.1, 3.5, c) + (calico ? ell(0.4, -13.2, 1.7, 1.5, d) + ell(4.6, -13.2, 1.5, 1.4, v.color3) : v.stripes ? line(2.3, -15.2, 2.3, -13.8, d, 0.8) + line(0.9, -15, 1.2, -13.9, d, 0.7) + line(3.7, -15, 3.4, -13.9, d, 0.7) : '');
    svg += ell(2.8, -10.8, 1.7, 1.1, v.belly || '#f6ead6') + path('M0.4,-12.2 q0.8,-0.8 1.6,0 M3.8,-12.2 q0.8,-0.8 1.6,0', 'none', `stroke="${v.id === 'black' ? '#e8d27a' : '#2b2b28'}" stroke-width="0.6" stroke-linecap="round"`) + ell(2.9, -11.3, 0.5, 0.4, '#c46a6a');
    return { svg, box: [-13, -20, 9, 4], r: 6 };
  },

  egret() {
    const W = '#fbfaf4', S = 'stroke="#b9b8ac" stroke-width="0.6"';
    const svg = line(-0.6, -10, -1, 0, '#3d3c38', 0.9) + line(1.6, -10, 2, 0.6, '#3d3c38', 0.9) + path('M-9.5,-11 Q-4,-18 4.4,-15.4 Q6,-11.4 1,-9.6 Q-4,-9 -9.5,-11 Z', W, S) + path('M-8,-11.2 Q-3,-14.6 2,-13.2', 'none', 'stroke="#d5d4c8" stroke-width="0.8"')
      + act(path('M3.4,-14.6 Q9.4,-17 5.6,-21.4 Q3.6,-24.4 6.6,-27', 'none', 'stroke="#b9b8ac" stroke-width="3.2" stroke-linecap="round"') + path('M3.4,-14.6 Q9.4,-17 5.6,-21.4 Q3.6,-24.4 6.6,-27', 'none', `stroke="${W}" stroke-width="2.2" stroke-linecap="round"`) + ell(7.2, -27.4, 2.2, 1.6, W, S) + '<path d="M9,-28 L15.4,-26.6 L9,-26.4 Z" fill="#d9a53a"/>' + ell(7.8, -27.8, 0.4, 0.4, '#23211d') + path('M5.4,-28 Q2.6,-28.4 1,-26.6', 'none', 'stroke="#b9b8ac" stroke-width="0.8"'));
    return { svg, box: [-13, -33, 19, 5], r: 6 };
  },
};
