// 通用函数画不好的品种。参数仍来自 config/species.js。
// 每个函数收到 { spec, stage, k, v: 变体, leaf: 当季叶色, month, R, H, rnd, bloom }，返回 { svg, box?, r? }
const f1 = v => (Math.round(v * 10) / 10).toString();
const ell = (x, y, rx, ry, fill, extra = '') => `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${fill}" ${extra}/>`;
const line = (x1, y1, x2, y2, stroke, w) => `<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" stroke="${stroke}" stroke-width="${f1(w)}" stroke-linecap="round"/>`;
const shoot = (x, y, h) => `<path d="M${f1(x - h * 0.2)},${f1(y)} Q${f1(x - h * 0.2)},${f1(y - h * 0.6)} ${f1(x)},${f1(y - h)} Q${f1(x + h * 0.2)},${f1(y - h * 0.6)} ${f1(x + h * 0.2)},${f1(y)} Z" fill="#8a7448" stroke="#6b5836" stroke-width="0.5"/>` + line(x, y - h * 0.15, x, y - h * 0.8, '#a88f5d', 0.6);

export const SPECIAL = {
  bamboo({ spec, stage, k, v, leaf, month, R, H, rnd }) {
    if (stage === 0) return { svg: shoot(-4, 0.5, 9 + 8 * k) + shoot(3, 1.5, 13 + 12 * k) + shoot(7, 0, 7 + 6 * k), box: [-10, -24, 12, 5], r: 9 };
    const n = [0, 4, 7, 10][stage], culms = [];
    for (let i = 0; i < 10; i++) { // 先按满丛取随机数，长大时原来的竹竿不会换位置
      const u = ((i * 7) % 10) / 9 * 2 - 1, x = u * 8.5 + (rnd() - 0.5) * 3, y = (rnd() - 0.5) * 5, h = 0.72 + rnd() * 0.28, lean = u * 6 + (rnd() - 0.5) * 5, c = Math.floor(rnd() * 3);
      if (i < n) culms.push({ x: x * (0.6 + 0.4 * k), y, h: (H - 11 * k) * h, lean, c });
    }
    culms.sort((a, b) => a.y - b.y);
    let svg = '', tops = '';
    for (const c of culms) {
      const tx = c.x + c.lean, ty = c.y - c.h;
      svg += line(c.x, c.y, tx, ty, v.color, 1.5);
      for (const t of [0.35, 0.6]) { const x = c.x + c.lean * t, y = c.y - c.h * t; svg += line(x - 0.9, y, x + 0.9, y, leaf[2], 0.5); } // 竹节
      tops += ell(tx - 2.5, ty + 9 * k, 5 * k + 1, 9 * k + 1, leaf[(c.c + 1) % 3], 'fill-opacity="0.8"') + ell(tx, ty, 6 * k + 1, 10.5 * k + 1, leaf[c.c], 'fill-opacity="0.88"');
    }
    svg += tops;
    if (spec.sprout?.includes(month)) svg += shoot(-R * 0.55, 3, 9) + shoot(R * 0.5, 4, 12); // 春笋
    return { svg, box: [-R - 8, -H - 6, R + 8, 8], r: R * 0.95 };
  },

  lantern({ v }) {
    const s = v.color, dark = '#6f6b61';
    let svg = ell(0, -0.6, 6.6, 2.6, dark) + ell(0, -1.6, 6, 2.2, s)
      + line(0, -2, 0, -11, s, 4) + line(1.2, -2.4, 1.2, -11, dark, 1)
      + `<path d="M-5.6,-11 L5.6,-11 L4.4,-13.2 L-4.4,-13.2 Z" fill="${dark}"/>`
      + `<rect x="-3.8" y="-19" width="7.6" height="6" fill="#f2d68a" stroke="${dark}" stroke-width="1.1"/>` + line(0, -18.6, 0, -13.4, dark, 0.8)
      + '<path d="M-8,-18.8 Q-3,-21 0,-25 Q3,-21 8,-18.8 Z" fill="#7d7a70" stroke="#5f5c53" stroke-width="0.6"/>' + `<circle cx="0" cy="-25.4" r="1.5" fill="${dark}"/>`;
    if (v.color2) svg += ell(-3.6, -20.6, 2.8, 1, v.color2, 'transform="rotate(-24 -3.6 -20.6)"') + ell(-3, -1.8, 2.4, 1, v.color2) + ell(-0.8, -6, 1, 2.2, v.color2);
    return { svg, box: [-12, -30, 12, 5], r: 7 };
  },

  stone({ v, rnd }) {
    // 一大一小两块，大小和位置随种子略有变化
    const rock = (x, y, w, h) => {
      const P = [[-1, 0], [-0.86, -0.52], [-0.4, -0.96], [0.22, -1], [0.74, -0.62], [1, -0.06], [0.7, 0.22], [-0.66, 0.24]].map(([a, b]) => [x + a * w * (0.94 + rnd() * 0.12), y + b * h * (0.92 + rnd() * 0.16)]);
      return `<path d="M${P.map(p => p.map(f1).join(',')).join('L')}Z" fill="${v.color}" stroke="#6c6960" stroke-width="0.8" stroke-linejoin="round"/>`
        + `<path d="M${[P[1], P[2], P[3], [x + 0.1 * w, y - 0.55 * h], [x - 0.5 * w, y - 0.42 * h]].map(p => p.map(f1).join(',')).join('L')}Z" fill="#fff" fill-opacity="0.26"/>`
        + `<path d="M${[P[4], P[5], P[6], [x + 0.4 * w, y - 0.1 * h]].map(p => p.map(f1).join(',')).join('L')}Z" fill="#2f2b28" fill-opacity="0.16"/>`;
    };
    const side = rnd() > 0.5 ? 1 : -1;
    let svg = rock(-side * 2.5, 0, 10 + rnd() * 1.5, 11 + rnd() * 2.5) + rock(side * 9, 2, 5 + rnd(), 5 + rnd() * 1.5);
    if (v.color2) svg += ell(-side * 2.5 - 3, -8, 4, 1.8, v.color2, 'fill-opacity="0.9"') + ell(side * 9, -1.5, 2.4, 1.2, v.color2, 'fill-opacity="0.9"');
    return { svg, box: [-17, -17, 17, 6], r: 11 };
  },

  banana({ stage, k, leaf, R, H, rnd }) {
    const n = [3, 4, 6, 7][stage], top = -H * 0.34, leaves = [];
    for (let i = 0; i < n; i++) {
      const u = n === 1 ? 0 : i / (n - 1) * 2 - 1, a = u * 1.3 + (rnd() - 0.5) * 0.22, len = H * (0.62 - 0.1 * Math.abs(u)) * (0.9 + rnd() * 0.15);
      leaves.push({ a, len, c: leaf[[1, 2, 0][i % 3]], z: Math.abs(u) });
    }
    let svg = `<path d="M${f1(-2.6 * k)},0 L${f1(-1.6 * k)},${f1(top)} L${f1(1.6 * k)},${f1(top)} L${f1(2.8 * k)},0 Z" fill="#8c9650" stroke="#66703a" stroke-width="0.5"/>`;
    for (const l of leaves.sort((p, q) => p.z - q.z)) {
      // 叶子先向上再被自重压弯
      const sx = Math.sin(l.a), tx = sx * l.len * 1.02, ty = top - Math.cos(l.a) * l.len + Math.abs(sx) * l.len * 0.18, mx = tx * 0.5 - sx * 1, my = top + (ty - top) * 0.62 - l.len * 0.08, w = 9.5 * k + 1, nx = Math.cos(l.a) * w, ny = sx * w;
      svg += `<path d="M0,${f1(top)} Q${f1(mx - nx)},${f1(my - ny)} ${f1(tx)},${f1(ty)} Q${f1(mx + nx)},${f1(my + ny)} 0,${f1(top)} Z" fill="${l.c}" stroke="#4a6a32" stroke-width="0.6" stroke-linejoin="round"/><path d="M0,${f1(top)} Q${f1(mx)},${f1(my)} ${f1(tx)},${f1(ty)}" fill="none" stroke="#eef2cf" stroke-opacity="0.55" stroke-width="0.7"/>`;
    }
    return { svg, box: [-R - 6, -H - 10, R + 6, 6], r: R * 0.8 };
  },

  // 造型松：弯曲的主干托着几片云片
  niwaki({ spec, stage, k, leaf, R, H, rnd }) {
    const sway = t => Math.sin(t * 5.2) * R * 0.13, pads = stage === 0 ? [[0, 0.9, 0.6]] : spec.pads.slice(-(stage + 1 + (stage === 3 ? 9 : 0)));
    const steps = Array.from({ length: 13 }, (_, i) => [sway(i / 12), -H * 0.92 * i / 12]);
    let svg = `<path d="M${steps.map(p => p.map(f1).join(',')).join('L')}" fill="none" stroke="#4e3b2c" stroke-width="${f1(1.5 + 3.4 * k)}" stroke-linecap="round" stroke-linejoin="round"/>`, tops = '';
    for (const [px, py, pr] of pads) {
      const x = px * R, y = -H * py, rx = pr * R * (0.95 + rnd() * 0.12), ry = rx * 0.36, t = Math.max(0.1, py - 0.14) / 0.92;
      svg += line(sway(t), -H * 0.92 * t, x * 0.8, y + ry * 0.3, '#4e3b2c', 0.8 + 1.5 * k);
      tops += ell(x, y, rx, ry, leaf[0]) + ell(x - rx * 0.08, y - ry * 0.26, rx * 0.84, ry * 0.68, leaf[1]) + ell(x - rx * 0.3, y - ry * 0.46, rx * 0.36, ry * 0.3, leaf[2], 'fill-opacity="0.85"');
    }
    return { svg: svg + tops, box: [-R - 6, -H - 8, R + 6, 6], r: R * 0.85 };
  },

  waterlily({ stage, k, v, leaf, month, R, rnd, bloom }) {
    const all = [[-7, -2], [5, 1.5], [12, -3], [-13, 2.5], [0, -5.5], [-3, 5], [10, 6], [-10, -6]], cold = month === 12 || month <= 2;
    const n = Math.ceil([2, 4, 6, 8][stage] * (cold ? 0.5 : 1));
    let svg = '';
    all.slice(0, n).forEach(([x, y], i) => {
      const r = (4.2 + rnd() * 1.4) * (0.55 + 0.45 * k), a = rnd() * 6.28;
      svg += ell(x, y, r, r * 0.52, leaf[0]) + ell(x - 0.3, y - 0.4, r * 0.88, r * 0.42, leaf[i % 2 ? 1 : 2]) + line(x, y - 0.3, x + Math.cos(a) * r * 0.85, y - 0.3 + Math.sin(a) * r * 0.42, leaf[0], 0.8);
    });
    if (bloom) for (const [x, y] of [[-2, -1], [9, 1.5], [-10, 1]]) {
      for (const a of [-62, -34, 34, 62, 0]) svg += ell(x, y - 2.6, 1.25, 2.9, v.color, `transform="rotate(${a} ${x} ${y})" stroke="#2f2b28" stroke-opacity="0.18" stroke-width="0.4"`);
      svg += ell(x, y - 1.2, 1, 0.8, '#efbe3c');
    }
    return { svg, box: [-20, -12, 20, 12], r: 0 };
  },

  sweetflag({ stage, k, v, leaf, R, H, rnd, bloom, month }) {
    const n = [4, 8, 12, 16][stage], short = month === 12 || month <= 2 ? 0.62 : 1;
    let svg = '';
    for (let i = 0; i < n; i++) {
      const u = ((i * 5) % n) / (n - 1) * 2 - 1, x = u * 5 * (0.5 + 0.5 * k), h = H * (0.72 + rnd() * 0.28) * short, tx = x + u * R * 0.75 + (rnd() - 0.5) * 2.5, y = (rnd() - 0.5) * 2.4;
      svg += `<path d="M${f1(x - 0.9)},${f1(y)} Q${f1(x + u - 0.6)},${f1(y - h * 0.6)} ${f1(tx)},${f1(y - h)} Q${f1(x + u + 1.2)},${f1(y - h * 0.5)} ${f1(x + 1)},${f1(y)} Z" fill="${leaf[i % 3]}"/>`;
    }
    if (bloom) for (const [x, h] of [[-4, 0.82], [1.5, 0.98], [6, 0.76]]) {
      const y = -H * h;
      svg += line(x * 0.4, 0, x, y, leaf[0], 0.9) + ell(x - 1.8, y + 0.6, 2, 1.1, v.color, `transform="rotate(28 ${x} ${f1(y)})"`) + ell(x + 1.8, y + 0.6, 2, 1.1, v.color, `transform="rotate(-28 ${x} ${f1(y)})"`) + ell(x, y - 1.6, 1.2, 2.1, v.color) + ell(x, y + 0.3, 0.8, 0.6, '#f6e29a');
    }
    return { svg, box: [-R - 5, -H - 6, R + 5, 5], r: 4 };
  },

  lotus({ stage, k, v, leaf, month, R, H, rnd, bloom }) {
    const season = month === 12 || month <= 2 ? 'winter' : month >= 10 ? 'autumn' : 'warm', n = [2, 4, 7, 10][stage], list = [];
    for (let i = 0; i < 10; i++) { const u = ((i * 7) % 10) / 9 * 2 - 1, it = { x: u * R * 0.72, y: (rnd() - 0.5) * 9, h: H * (0.3 + rnd() * 0.36), r: (5.2 + rnd() * 1.8) * (0.5 + 0.5 * k), c: i % 3 }; if (i < (season === 'winter' ? Math.ceil(n * 0.5) : n)) list.push(it); }
    list.sort((a, b) => a.y - b.y);
    let svg = '';
    for (const p of list) {
      const ty = p.y - p.h;
      if (season === 'winter') { // 残荷：折断的茎和蜷缩的枯叶
        svg += `<path d="M${f1(p.x)},${f1(p.y)} L${f1(p.x + 1)},${f1(ty)} L${f1(p.x + 5)},${f1(ty + 4)}" fill="none" stroke="${leaf[0]}" stroke-width="0.9"/>` + ell(p.x + 5.4, ty + 5.4, 2.6, 1.8, leaf[p.c]);
        continue;
      }
      svg += line(p.x, p.y, p.x, ty, leaf[0], 0.9) + ell(p.x, ty, p.r, p.r * 0.46, leaf[0]) + ell(p.x - 0.4, ty - 0.5, p.r * 0.88, p.r * 0.36, leaf[p.c === 2 ? 2 : 1]) + ell(p.x - 0.2, ty - 0.3, 0.9, 0.5, '#e6ecc6');
    }
    if (bloom) for (const [x, y, h] of [[-9, -2, 0.82], [3, 1, 0.98], [11, 3, 0.74]]) {
      const t = y - H * h;
      svg += line(x, y, x, t, leaf[0], 1);
      for (const a of [-58, 58, -30, 30]) svg += ell(x, t - 2.6, 1.7, 3.9, v.color, `transform="rotate(${a} ${x} ${f1(t)})"`);
      svg += ell(x, t - 2.9, 1.9, 3.7, v.color2 || v.color) + ell(x, t - 0.3, 1.2, 0.7, '#e9c04a');
    }
    if (season === 'autumn' && stage === 3) for (const [x, h] of [[-5, 0.8], [7, 0.7]]) svg += line(x, 0, x, -H * h, leaf[0], 1) + ell(x, -H * h, 2.4, 1.7, '#6f5b3c') + ell(x, -H * h - 0.7, 2.2, 0.8, '#a08a5c');
    return { svg, box: [-R - 5, -H - 8, R + 8, 8], r: 5 };
  },
};
