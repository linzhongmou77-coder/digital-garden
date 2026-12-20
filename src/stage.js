// 视野（平移、缩放）和指针手势。鼠标、触屏、Apple Pencil 共用一套 Pointer Events。
import { VIEW } from '../config/scene.js';
const FIT = [92, 215, 1148, 884]; // 默认视野：刚好装下院墙
const cam = { x: 620, y: 550, k: 1 };
let root, handler = {}, onCam = () => {}, touched = false, inset = 0; // inset：底部工具栏占掉的高度
const ptrs = new Map(); let g = null, lastTap = null;

const size = () => { const r = root.getBoundingClientRect(); return [r.width || 1, r.height || 1, r.left, r.top]; };
const minK = () => { const [w, h] = size(); return Math.min(w / VIEW.w, h / VIEW.h) * 0.95; };
function apply() {
  const [w, h] = size(); cam.k = Math.max(minK(), Math.min(6, cam.k));
  const hw = w / 2 / cam.k, hh = h / 2 / cam.k, lim = (c, half, max) => half * 2 >= max ? max / 2 : Math.max(half, Math.min(max - half, c));
  cam.x = lim(cam.x, hw, VIEW.w); cam.y = lim(cam.y, hh, VIEW.h + inset / cam.k);
  const box = `${cam.x - hw} ${cam.y - hh} ${hw * 2} ${hh * 2}`;
  for (const s of root.children) s.setAttribute('viewBox', box);
  onCam(cam.k);
}
export const setInset = v => { inset = v; };
export function fit() { const [w, H] = size(), h = H - inset; cam.k = Math.min(w / (FIT[2] - FIT[0]), h / (FIT[3] - FIT[1])); cam.x = (FIT[0] + FIT[2]) / 2; cam.y = (FIT[1] + FIT[3]) / 2 + inset / 2 / cam.k; touched = false; apply(); }
export const scale = () => cam.k;
export const toScene = (cx, cy) => { const [w, h, l, t] = size(); return [cam.x + (cx - l - w / 2) / cam.k, cam.y + (cy - t - h / 2) / cam.k]; };
export function zoomAt(f, cx, cy) {
  const [w, h, l, t] = size(); cx ??= l + w / 2; cy ??= t + h / 2;
  const p = toScene(cx, cy); cam.k = Math.max(minK(), Math.min(6, cam.k * f)); const q = toScene(cx, cy); cam.x += p[0] - q[0]; cam.y += p[1] - q[1]; touched = true; apply();
}
export const setHandler = h => { handler = h || {}; };

export function initStage(element, camChanged) {
  root = element; onCam = camChanged;
  new ResizeObserver(() => touched ? apply() : fit()).observe(root);
  root.addEventListener('wheel', e => { e.preventDefault(); zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX, e.clientY); }, { passive: false });
  root.addEventListener('contextmenu', e => e.preventDefault());

  const pinch = () => { const [a, b] = [...ptrs.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  root.addEventListener('pointerdown', e => {
    if (e.button > 1) return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { root.setPointerCapture(e.pointerId); } catch {}
    if (ptrs.size === 2) { if (g?.drag) handler.cancel?.(); g = { pinch: pinch() }; return; }
    if (ptrs.size > 2) return;
    g = { id: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY, target: e.target, type: e.pointerType, mid: e.button === 1, slop: e.pointerType === 'mouse' ? 4 : 9 };
  });
  root.addEventListener('pointermove', e => {
    const P = ptrs.get(e.pointerId);
    if (!P) { if (e.pointerType !== 'touch') handler.hover?.(toScene(e.clientX, e.clientY), e); return; }
    P.x = e.clientX; P.y = e.clientY;
    if (g?.pinch) { if (ptrs.size < 2) return; const n = pinch(), o = g.pinch; cam.x -= (n.x - o.x) / cam.k; cam.y -= (n.y - o.y) / cam.k; zoomAt(n.d / (o.d || 1), n.x, n.y); g.pinch = n; return; }
    if (!g || g.id !== e.pointerId) return;
    if (!g.moved) {
      if (Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < g.slop) return;
      g.moved = true; g.drag = !g.mid && !!handler.dragStart?.(toScene(g.sx, g.sy), g.target, g.type);
    }
    if (g.drag) handler.dragMove?.(toScene(e.clientX, e.clientY));
    else { cam.x -= (e.clientX - g.x) / cam.k; cam.y -= (e.clientY - g.y) / cam.k; touched = true; apply(); }
    g.x = e.clientX; g.y = e.clientY;
  });
  const end = (e, cancelled) => {
    if (!ptrs.delete(e.pointerId)) return;
    if (g?.pinch) { if (!ptrs.size) g = null; return; }
    if (!g || g.id !== e.pointerId) return;
    const G = g; g = null;
    if (cancelled) { if (G.drag) handler.cancel?.(); return; }
    if (G.drag) return handler.dragEnd?.(toScene(e.clientX, e.clientY));
    if (G.moved || G.mid) return;
    const now = performance.now(), dbl = lastTap && now - lastTap.t < 380 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 22;
    lastTap = dbl ? null : { t: now, x: e.clientX, y: e.clientY };
    handler.tap?.(toScene(e.clientX, e.clientY), G.target, !!dbl, G.type);
  };
  root.addEventListener('pointerup', e => end(e, false)); root.addEventListener('pointercancel', e => end(e, true));
  root.addEventListener('pointerleave', () => handler.hover?.(null));
  fit();
}
