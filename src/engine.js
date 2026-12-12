// The engine: one canvas, one clock, and a small set of behaviours that every effect is built from.
// It has no DOM code of its own apart from making spare canvases, so it also runs under Node for tests.
import { ornamentMap } from './ornaments.js';

const TAU = Math.PI * 2, RAD = Math.PI / 180;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[(Math.random() * list.length) | 0];
const range = (v) => (Array.isArray(v) ? rand(v[0], v[1]) : v);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Stage {
  constructor(o) {
    this.canvas = o.canvas;
    this.ctx = o.canvas.getContext('2d');
    this.makeCanvas = o.makeCanvas || ((w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; });
    this.density = o.density ?? 1;
    this.speed = o.speed ?? 1;
    this.tone = o.tone || 'dark';
    this.wind = o.wind ?? 0;
    this.date = o.date || new Date();
    this.quality = 1;
    this.t = 0;
    this.effects = [];
    this.cache = new Map();
    this.pointer = { x: -1e4, y: -1e4, lx: -1e4, ly: -1e4, on: false };
    this.draining = false;
    this.resize(o.width, o.height, o.dpr || 1);
  }
  resize(w, h, dpr = this.dpr) {
    this.w = Math.max(1, w); this.h = Math.max(1, h); this.dpr = dpr;
    this.canvas.width = Math.round(this.w * dpr); this.canvas.height = Math.round(this.h * dpr);
    this.areaK = clamp((this.w * this.h) / (1280 * 720), 0.3, 2.4);
    for (const fx of this.effects) if (fx.resize) fx.resize();
  }
  // How many particles an effect should keep alive for a count written for a 1280 by 720 page.
  amount(n) { return Math.max(1, Math.round(n * this.areaK * this.density * this.quality)); }
  add(def) {
    const d = this.tone === 'light' && def.light ? { ...def, ...def.light } : def;
    const make = KINDS[d.kind];
    if (!make) throw new Error(`Toran has no effect kind called "${d.kind}".`);
    const fx = make(this, d);
    fx.def = d;
    this.effects.push(fx);
    return fx;
  }
  remove(fx) { const i = this.effects.indexOf(fx); if (i >= 0) this.effects.splice(i, 1); }
  clear() { this.effects.length = 0; this.ctx.setTransform(1, 0, 0, 1, 0, 0); this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height); }
  step(dt) {
    dt *= this.speed; this.t += dt;
    this.drainT = this.draining ? (this.drainT || 0) + dt : 0;
    const c = this.ctx;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    for (const fx of this.effects) { c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; fx.step(dt, this.t, c); }
    c.globalAlpha = 1;
    this.pointer.lx = this.pointer.x; this.pointer.ly = this.pointer.y;
  }
  move(x, y) { const p = this.pointer; if (!p.on) { p.lx = x; p.ly = y; } p.x = x; p.y = y; p.on = true; }
  leave() { this.pointer.on = false; }
  click(x, y) { for (const fx of this.effects) if (fx.click) fx.click(x, y); }
  // True when nothing is left on screen, which lets a stopped stage finish gracefully.
  get empty() { return this.effects.every((fx) => !fx.live || fx.live() === 0); }
  // An ornament drawn once on a spare canvas and reused for every particle that shows it.
  sprite(id, px, colors) {
    const size = Math.ceil((px * this.dpr) / 8) * 8;
    const key = id + '|' + size + '|' + (colors ? JSON.stringify(colors) : '');
    let img = this.cache.get(key);
    if (!img) {
      const orn = ornamentMap.get(id);
      if (!orn) throw new Error(`Toran has no ornament called "${id}".`);
      img = this.makeCanvas(size, size);
      const c = img.getContext('2d'), col = { ...orn.colors, ...colors };
      c.scale(size / 32, size / 32);
      c.lineJoin = 'round';
      for (const [slot, d, width, opacity, dash] of orn.layers) {
        const path = new Path2D(d);
        c.globalAlpha = opacity ?? 1;
        if (width) { c.strokeStyle = col[slot] || col.a; c.lineWidth = width; c.lineCap = dash ? 'butt' : 'round'; c.setLineDash(dash ? dash.split(' ').map(Number) : []); c.stroke(path); }
        else { c.fillStyle = col[slot] || col.a; c.fill(path); }
      }
      this.cache.set(key, img);
    }
    return img;
  }
  // A soft round glow in one colour, used for fog, bokeh, powder and embers.
  soft(color) {
    const key = 'soft|' + color;
    let img = this.cache.get(key);
    if (!img) {
      img = this.makeCanvas(64, 64);
      const c = img.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, color); g.addColorStop(0.35, color); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = 1; c.fillStyle = g; c.fillRect(0, 0, 64, 64);
      // The gradient ends in transparent black, so fade the colour itself instead of darkening it.
      c.globalCompositeOperation = 'source-in'; c.fillStyle = color; c.fillRect(0, 0, 64, 64);
      this.cache.set(key, img);
    }
    return img;
  }
}

function drawImg(c, img, x, y, size, rot, sx, sy) {
  if (!rot && sx === 1 && sy === 1) { c.drawImage(img, x - size / 2, y - size / 2, size, size); return; }
  c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (sx !== 1 || sy !== 1) c.scale(sx, sy);
  c.drawImage(img, -size / 2, -size / 2, size, size); c.restore();
}

/* ---------- flow: things that fall, rise, drift across or wander ---------- */
function flow(stage, d) {
  const P = [];
  let heights = null, melt = 0;
  const size = Array.isArray(d.size) ? d.size : [d.size, d.size];
  function spawn(p, initial) {
    const W = stage.w, H = stage.h;
    p.size = rand(size[0], size[1]);
    const depth = size[1] > size[0] ? (p.size - size[0]) / (size[1] - size[0]) : 1;
    const k = d.parallax === false ? 1 : 0.5 + 0.5 * depth;
    p.vy = range(d.vy ?? 0) * k; p.vx = range(d.vx ?? 0) * k;
    p.rot = d.rot != null ? range(d.rot) * RAD : d.spin ? rand(0, TAU) : 0;
    p.vr = d.spin ? range(d.spin) * RAD * (Math.random() < 0.5 ? -1 : 1) : 0;
    p.ph = rand(0, TAU); p.sw = range(d.sway ?? 0); p.hz = range(d.swayHz ?? [0.15, 0.5]);
    p.a = range(d.alpha ?? 1) * (d.depthFade ? 0.45 + 0.55 * depth : 1);
    p.color = d.colors ? pick(d.colors) : '#fff';
    p.sprite = d.sprites ? pick(d.sprites) : null;
    p.tint = d.tints ? pick(d.tints) : undefined;
    p.ch = d.chars ? pick(d.chars) : null;
    p.fl = rand(0, TAU); p.fv = d.flip ? range(d.flip) : 0; p.fp = d.flap ? range(d.flap) : 0;
    p.age = 0; p.life = d.life ? range(d.life) : Infinity;
    if (d.wander) { p.dir = d.wander.heading != null ? (d.wander.heading + rand(-30, 30)) * RAD : rand(0, TAU); p.sp = range(d.wander.speed) * k; }
    const m = p.size, from = d.from || 'top', band = d.band || [0, 1];
    if (initial || from === 'any') { p.x = rand(-m, W + m); p.y = rand(H * band[0], H * band[1]); }
    else if (from === 'top') { p.x = rand(-m - (p.vx > 0 ? H * 0.4 : 0), W + m + (p.vx < 0 ? H * 0.4 : 0)); p.y = -m; }
    else if (from === 'bottom') { p.x = rand(-m, W + m); p.y = H + m; }
    else if (from === 'left') { p.x = -m; p.y = rand(H * band[0], H * band[1]); }
    else { p.x = W + m; p.y = rand(H * band[0], H * band[1]); }
    p.bx = p.x;
    return p;
  }
  function landed(p) {
    if (!heights || heights.length !== Math.ceil(stage.w / 4) + 1) heights = new Float32Array(Math.ceil(stage.w / 4) + 1);
    const i = clamp(Math.round(p.x / 4), 0, heights.length - 1);
    if (p.y < stage.h - heights[i]) return false;
    const add = p.size * 0.5;
    for (let j = -3; j <= 3; j++) { const q = i + j; if (q >= 0 && q < heights.length) heights[q] = Math.min(d.settle, heights[q] + add * (1 - Math.abs(j) / 4)); }
    return true;
  }
  return {
    live: () => P.length,
    step(dt, t, c) {
      const want = stage.draining ? 0 : stage.amount(d.count ?? 60), W = stage.w, H = stage.h;
      // Once the stage is asked to stop, whatever is still in the air fades out over a few seconds.
      const fade = stage.draining ? Math.max(0, 1 - stage.drainT / (d.drain ?? 3.5)) : 1;
      if (fade === 0) P.length = 0;
      if (P.length < want) { const first = P.length === 0 && d.prefill !== false; for (let i = P.length; i < want; i++) P.push(spawn({}, first)); }
      if (d.blend) c.globalCompositeOperation = d.blend;
      if (d.shape === 'streak') { c.lineCap = 'round'; }
      if (d.shape === 'text') { c.textAlign = 'center'; c.textBaseline = 'middle'; }
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i];
        p.age += dt;
        if (d.wander) {
          p.dir += Math.sin(p.ph + t * p.hz * TAU) * d.wander.turn * RAD * dt;
          p.x += Math.cos(p.dir) * p.sp * dt; p.y += Math.sin(p.dir) * p.sp * dt * (d.wander.flat ?? 1) + (d.wander.bob ? Math.sin(p.ph + t * 3) * d.wander.bob * dt : 0);
        } else {
          p.bx += (p.vx + stage.wind * (d.windK ?? 1)) * dt; p.y += p.vy * dt;
          p.x = p.bx + Math.sin(p.ph + t * p.hz * TAU) * p.sw; p.rot += p.vr * dt;
        }
        const m = p.size * 1.5;
        let gone = p.age > p.life || p.y > H + m || p.y < -m - 2 || p.x < -m - H * 0.5 || p.x > W + m + H * 0.5;
        if (!gone && d.settle && p.vy > 0 && p.y > H - d.settle - 2) gone = landed(p);
        if (gone) {
          if (P.length > want) { P[i] = P[P.length - 1]; P.pop(); continue; }
          if (d.wander && p.age <= p.life) { // wanderers come back in from the other side
            if (p.x < -m) p.x = W + m; else if (p.x > W + m) p.x = -m;
            if (p.y < -m) p.y = H + m; else if (p.y > H + m) p.y = -m;
          } else spawn(p, false);
        }
        let a = p.a;
        if (d.twinkle) a *= 0.55 + 0.45 * Math.sin(p.ph * 3 + t * d.twinkle);
        if (p.life < Infinity) a *= Math.min(1, p.age / 0.6, (p.life - p.age) / 0.8);
        a *= fade;
        if (a <= 0.01) continue;
        c.globalAlpha = a;
        const tilt = d.tilt ? Math.sin(p.ph + t * p.hz * TAU + 1.2) * d.tilt * RAD : 0;
        const face = (d.wander && d.wander.face ? (Math.cos(p.dir) < 0 ? -1 : 1) : 1) * (p.fp ? 0.3 + 0.7 * Math.abs(Math.cos(p.fl + t * p.fp)) : 1);
        const y0 = p.y; if (d.bob) p.y += Math.sin(p.ph * 1.7 + t * p.hz * 5) * d.bob;
        const sy = p.fv ? Math.cos(p.fl + t * p.fv) : 1;
        if (p.sprite) drawImg(c, stage.sprite(p.sprite, p.size, p.tint), p.x, p.y, p.size, p.rot + tilt, face, sy);
        else if (d.shape === 'soft') drawImg(c, stage.soft(p.color), p.x, p.y, p.size, 0, 1, 1);
        else if (d.shape === 'rect') { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.scale(1, sy); c.fillStyle = p.color; c.fillRect(-p.size / 2, -p.size * (d.aspect ?? 0.6) / 2, p.size, p.size * (d.aspect ?? 0.6)); c.restore(); }
        else if (d.shape === 'streak') { const L = d.len ?? 0.03, wx = p.vx + stage.wind * (d.windK ?? 1); c.strokeStyle = p.color; c.lineWidth = p.size; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - wx * L, p.y - p.vy * L); c.stroke(); }
        else if (d.shape === 'ribbon') { c.strokeStyle = p.color; c.lineWidth = Math.max(1.5, p.size * 0.16); c.lineCap = 'round'; c.beginPath(); for (let j = 0; j <= 8; j++) { const yy = (j / 8 - 0.5) * p.size * 1.6, xx = Math.sin(j * 0.9 + p.fl + t * 5) * p.size * 0.22; j ? c.lineTo(p.x + xx, p.y + yy) : c.moveTo(p.x + xx, p.y + yy); } c.stroke(); }
        else if (d.shape === 'ring') { c.strokeStyle = p.color; c.lineWidth = Math.max(1, p.size * 0.07); c.beginPath(); c.arc(p.x, p.y, p.size / 2, 0, TAU); c.stroke(); c.beginPath(); c.arc(p.x, p.y, p.size * 0.32, -2.3, -1.3); c.stroke(); }
        else if (d.shape === 'text') { c.fillStyle = p.color; c.font = `600 ${Math.round(p.size)}px ui-monospace, Menlo, Consolas, monospace`; c.fillText(p.ch, p.x, p.y); }
        else { c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.size / 2, 0, TAU); c.fill(); }
        p.y = y0;
      }
      if (d.settle && heights) {
        melt += dt;
        if (melt > 0.5) { melt = 0; for (let i = 0; i < heights.length; i++) { const l = heights[i - 1] ?? heights[i], r = heights[i + 1] ?? heights[i]; heights[i] = Math.max(0, (heights[i] * 2 + l + r) / 4 - (stage.draining ? 1.2 : 0.05)); } }
        c.globalAlpha = 0.96; c.globalCompositeOperation = 'source-over'; c.fillStyle = (d.colors && d.colors[0]) || '#fff';
        c.beginPath(); c.moveTo(0, H + 1);
        for (let i = 0; i < heights.length; i++) c.lineTo(i * 4, H - heights[i]);
        c.lineTo(W, H + 1); c.closePath(); c.fill();
      }
    },
  };
}

/* ---------- sparks: short-lived particles thrown by fireworks, fountains, cannons and the pointer ---------- */
class Sparks {
  constructor(stage) { this.stage = stage; this.p = []; }
  add(o) { if (this.p.length < 1500 * this.stage.quality) { o.max = o.life; o.age = 0; this.p.push(o); } }
  step(dt, t, c) {
    const P = this.p, st = this.stage;
    c.lineCap = 'round';
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      p.life -= dt; p.age += dt;
      if (p.life <= 0 || p.y > st.h + 60) { if (p.life <= 0 && p.then) p.then(p); P[i] = P[P.length - 1]; P.pop(); continue; }
      const drag = Math.pow(p.drag ?? 0.2, dt);
      p.vx = p.vx * drag + st.wind * (p.windK ?? 0.15) * dt; p.vy = p.vy * drag + (p.g ?? 90) * dt;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.vr) p.rot = (p.rot || 0) + p.vr * dt;
      if (p.trail && Math.random() < p.trail * dt) this.add({ x: p.x, y: p.y, vx: rand(-8, 8), vy: rand(-8, 8), life: rand(0.25, 0.6), color: p.color, size: p.size * 0.7, g: 30, drag: 0.1, shape: 'dot' });
      const f = p.life / p.max;
      let a = (p.a ?? 1) * (p.fade === 'late' ? Math.min(1, f * 4) : Math.min(1, f * 1.8));
      if (p.strobe && Math.sin(p.age * p.strobe + p.x) < 0.2) a *= 0.1;
      if (a <= 0.01) continue;
      c.globalAlpha = a;
      if (p.shape === 'sprite') drawImg(c, st.sprite(p.sprite, p.size, p.tint), p.x, p.y, p.size * (p.grow ? 1 + (1 - f) * p.grow : 1), p.rot || 0, 1, p.fv ? Math.cos(p.age * p.fv) : 1);
      else if (p.shape === 'soft') { const s = p.size * (1 + (1 - f) * (p.grow ?? 0)); c.drawImage(st.soft(p.color), p.x - s / 2, p.y - s / 2, s, s); }
      else if (p.shape === 'rect') { c.save(); c.translate(p.x, p.y); c.rotate(p.rot || 0); c.scale(1, Math.cos(p.age * (p.fv || 8))); c.fillStyle = p.color; c.fillRect(-p.size / 2, -p.size * 0.3, p.size, p.size * 0.6); c.restore(); }
      else if (p.shape === 'dot') { c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.size / 2, 0, TAU); c.fill(); }
      else { const k = p.tail ?? 0.05; c.strokeStyle = p.color; c.lineWidth = p.size; c.beginPath(); c.moveTo(p.x - p.vx * k, p.y - p.vy * k); c.lineTo(p.x, p.y); c.stroke(); }
    }
  }
}

// The shapes a firework shell can open into. Each returns nothing and throws sparks into the pool.
const SHELLS = {
  peony(s, x, y, col, S) { for (let i = 0; i < 80; i++) { const a = rand(0, TAU), v = S * Math.pow(Math.random(), 0.4); s.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.9, 1.5), color: pick(col), size: 2.2, drag: 0.12, g: 70 }); } },
  ring(s, x, y, col, S) { const tilt = rand(0.35, 1), rot = rand(0, TAU); for (let i = 0; i < 56; i++) { const a = (i / 56) * TAU, px = Math.cos(a), py = Math.sin(a) * tilt; s.add({ x, y, vx: (px * Math.cos(rot) - py * Math.sin(rot)) * S, vy: (px * Math.sin(rot) + py * Math.cos(rot)) * S, life: rand(1, 1.3), color: col[0], size: 2.4, drag: 0.1, g: 50 }); } },
  willow(s, x, y, col, S) { for (let i = 0; i < 64; i++) { const a = rand(0, TAU), v = S * rand(0.35, 0.8); s.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(2, 3), color: col[0], size: 1.7, drag: 0.22, g: 115, tail: 0.16, trail: 14, fade: 'late' }); } },
  palm(s, x, y, col, S) { for (let i = 0; i < 11; i++) { const a = rand(0, TAU), v = S * rand(0.75, 1); s.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: rand(1.4, 1.9), color: col[0], size: 3.2, drag: 0.2, g: 150, tail: 0.1, trail: 46 }); } },
  chrysanthemum(s, x, y, col, S) { for (let i = 0; i < 120; i++) { const a = rand(0, TAU), v = S * rand(0.25, 1); s.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(1.2, 1.9), color: pick(col), size: 1.8, drag: 0.1, g: 60, tail: 0.09, strobe: i % 3 ? 0 : 34 }); } },
  crossette(s, x, y, col, S) { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + rand(-0.1, 0.1); s.add({ x, y, vx: Math.cos(a) * S * 0.8, vy: Math.sin(a) * S * 0.8, life: 0.55, color: col[0], size: 3, drag: 0.2, g: 40, a: 1, fade: 'late', then: (p) => { for (let j = 0; j < 4; j++) { const b = a + j * (TAU / 4) + 0.6; s.add({ x: p.x, y: p.y, vx: Math.cos(b) * S * 0.45, vy: Math.sin(b) * S * 0.45, life: rand(0.7, 1), color: pick(col), size: 2, drag: 0.15, g: 70, tail: 0.08 }); } } }); } },
  heart(s, x, y, col, S) { for (let i = 0; i < 70; i++) { const a = (i / 70) * TAU, hx = 16 * Math.pow(Math.sin(a), 3), hy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)); s.add({ x, y, vx: (hx / 17) * S, vy: (hy / 17) * S, life: rand(1.2, 1.5), color: col[0], size: 2.4, drag: 0.08, g: 36 }); } },
  star(s, x, y, col, S) { const rot = rand(0, TAU); for (let i = 0; i < 80; i++) { const u = (i / 80) * 10, k = Math.floor(u), f = u - k, r0 = k % 2 ? 0.42 : 1, r1 = k % 2 ? 1 : 0.42, a0 = rot + (k * TAU) / 10, a1 = rot + ((k + 1) * TAU) / 10, px = Math.cos(a0) * r0 * (1 - f) + Math.cos(a1) * r1 * f, py = Math.sin(a0) * r0 * (1 - f) + Math.sin(a1) * r1 * f; s.add({ x, y, vx: px * S, vy: py * S, life: rand(1.2, 1.5), color: col[0], size: 2.3, drag: 0.08, g: 36 }); } },
  strobe(s, x, y, col, S) { for (let i = 0; i < 90; i++) { const a = rand(0, TAU), v = S * Math.pow(Math.random(), 0.5) * 0.8; s.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(1.6, 2.6), color: '#fff8e0', size: 2.4, drag: 0.05, g: 34, tail: 0.01, strobe: rand(26, 44), fade: 'late' }); } },
  spiral(s, x, y, col, S) { const rot = rand(0, TAU); for (let i = 0; i < 72; i++) { const u = i / 72, a = rot + u * TAU * 2; s.add({ x, y, vx: Math.cos(a) * S * (0.25 + u * 0.75), vy: Math.sin(a) * S * (0.25 + u * 0.75), life: rand(1.1, 1.4), color: col[i % col.length], size: 2.3, drag: 0.1, g: 45 }); } },
  saturn(s, x, y, col, S) { SHELLS.peony(s, x, y, [col[0]], S * 0.55); SHELLS.ring(s, x, y, [col[1] || col[0]], S * 1.05); },
  glitter(s, x, y, col, S) { for (let i = 0; i < 100; i++) { const a = rand(0, TAU), v = S * Math.pow(Math.random(), 0.6); s.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(1.4, 2.4), color: pick(col), size: 1.6, drag: 0.07, g: 80, tail: 0.02, strobe: rand(18, 30) }); } },
};
export const SHELL_TYPES = Object.keys(SHELLS);

/* ---------- fireworks: shells rise from the ground and open in the sky ---------- */
function fireworks(stage, d) {
  const sparks = new Sparks(stage);
  let wait = 0.2;
  const types = d.shells || SHELL_TYPES, palettes = d.palettes;
  function burst(x, y) { SHELLS[pick(types)](sparks, x, y, pick(palettes), rand(170, 250) * clamp(Math.sqrt(stage.areaK), 0.6, 1.25) * (d.power ?? 1)); }
  function launch(tx, ty) {
    const x = tx ?? rand(stage.w * 0.12, stage.w * 0.88), y = ty ?? rand(stage.h * 0.12, stage.h * 0.48);
    if (d.launch === false) return burst(x, y);
    const time = rand(0.7, 1), g = 130, x0 = x + rand(-60, 60);
    sparks.add({ x: x0, y: stage.h + 4, vx: (x - x0) / time, vy: (y - stage.h) / time - (g * time) / 2, life: time, color: '#ffd9a0', size: 2, drag: 1, g, tail: 0.06, trail: 40, a: 0.9, fade: 'late', then: (p) => burst(p.x, p.y) });
  }
  return {
    live: () => sparks.p.length,
    click(x, y) { burst(x, y); },
    step(dt, t, c) {
      if (!stage.draining) { wait -= dt; if (wait <= 0) { const n = d.volley ? ((Math.random() * d.volley) | 0) + 1 : 1; for (let i = 0; i < n; i++) launch(); wait = rand(0.5, 1.5) / ((d.rate ?? 1) * clamp(stage.density, 0.3, 3)); } }
      if (stage.tone !== 'light') c.globalCompositeOperation = 'lighter';
      sparks.step(dt, t, c);
    },
  };
}

/* ---------- emit: fountains, spinners, sparklers, cannons and puffs that stay in one place ---------- */
function emit(stage, d) {
  const sparks = new Sparks(stage);
  const em = d.emitters.map((e) => ({ ...e, acc: 0, wait: e.delay ?? rand(0, range(e.every ?? 0)), ang: 0 }));
  function throwOne(e, x, y) {
    const a = (range(e.angle ?? [0, 360]) + e.ang) * RAD, v = range(e.speed);
    const o = { x: x + rand(-1, 1) * (e.spread ?? 0), y: y + rand(-1, 1) * (e.spread ?? 0) * 0.4, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: range(e.life), color: pick(e.colors || ['#fff']), size: range(e.size ?? 2), g: e.g, drag: e.drag, shape: e.shape, tail: e.tail, strobe: e.strobe, grow: e.grow, a: e.alpha, fade: e.fade, windK: e.windK };
    if (e.shape === 'rect') { o.rot = rand(0, TAU); o.vr = rand(-6, 6); o.fv = rand(5, 12); }
    if (e.shape === 'sprite') { o.sprite = pick(e.sprites); o.rot = rand(0, TAU); o.vr = rand(-2, 2); if (e.flip) o.fv = rand(3, 7); }
    sparks.add(o);
  }
  function fire(e, x, y) { const n = Math.round(range(e.burst) * clamp(stage.density, 0.4, 2)); for (let i = 0; i < n; i++) throwOne(e, x, y); }
  return {
    live: () => sparks.p.length,
    click(x, y) { for (const e of em) if (e.burst && d.clickable !== false) fire(e, x, y); },
    step(dt, t, c) {
      if (!stage.draining) for (const e of em) {
        const x = (typeof e.x === 'number' ? e.x : range(e.x ?? [0.1, 0.9])) * stage.w, y = (typeof e.y === 'number' ? e.y : range(e.y ?? 1)) * stage.h;
        if (e.spin) e.ang += e.spin * dt;
        if (e.burst) { e.wait -= dt; if (e.wait <= 0) { fire(e, x, y); e.wait = range(e.every ?? 3) / clamp(stage.density, 0.5, 2); } }
        else { e.acc += e.rate * stage.density * stage.quality * dt; while (e.acc >= 1) { e.acc--; throwOne(e, x, y); } }
      }
      if (d.blend && stage.tone !== 'light') c.globalCompositeOperation = d.blend;
      sparks.step(dt, t, c);
    },
  };
}

/* ---------- pointer: trails that follow the cursor and bursts where it clicks ---------- */
function pointer(stage, d) {
  const sparks = new Sparks(stage);
  let acc = 0;
  function one(e, x, y, k = 1) {
    const a = range(e.angle ?? [0, 360]) * RAD, v = range(e.speed) * k;
    const o = { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: range(e.life), color: pick(e.colors || ['#fff']), size: range(e.size ?? 2), g: e.g, drag: e.drag, shape: e.shape, tail: e.tail, strobe: e.strobe, grow: e.grow, a: e.alpha };
    if (e.shape === 'rect') { o.rot = rand(0, TAU); o.vr = rand(-6, 6); o.fv = rand(5, 12); }
    if (e.shape === 'sprite') { o.sprite = pick(e.sprites); o.rot = e.upright ? 0 : rand(0, TAU); o.vr = e.upright ? 0 : rand(-2, 2); }
    sparks.add(o);
  }
  return {
    live: () => sparks.p.length,
    click(x, y) { if (d.click) { if (d.click.shell) SHELLS[d.click.shell === 'any' ? pick(SHELL_TYPES) : d.click.shell](sparks, x, y, pick(d.click.palettes), d.click.power ?? 150); else for (let i = 0; i < (d.click.burst ?? 24); i++) one(d.click, x, y); } },
    step(dt, t, c) {
      const p = stage.pointer;
      if (d.trail && p.on && !stage.draining) {
        const dist = Math.hypot(p.x - p.lx, p.y - p.ly);
        acc += dist * (d.trail.per ?? 0.12) * stage.density;
        while (acc >= 1) { acc--; const f = Math.random(); one(d.trail, p.lx + (p.x - p.lx) * f, p.ly + (p.y - p.ly) * f); }
      }
      if (d.blend && stage.tone !== 'light') c.globalCompositeOperation = d.blend;
      sparks.step(dt, t, c);
    },
  };
}

/* ---------- sky: slow things drawn across the whole page ---------- */
// The share of the moon that is lit, and whether it is growing, for any date.
export function moonPhase(date = new Date()) {
  const days = (date.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5;
  const age = ((days % 29.530588853) + 29.530588853) % 29.530588853, f = age / 29.530588853;
  return { age, fraction: f, lit: (1 - Math.cos(f * TAU)) / 2, waxing: f < 0.5, name: ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'][Math.round(f * 8) % 8] };
}
const SKY = {
  stars(stage, d) {
    const S = Array.from({ length: 150 }, () => ({ x: Math.random(), y: Math.pow(Math.random(), 1.4), r: rand(0.5, 1.7), ph: rand(0, TAU), hz: rand(0.6, 2.4), big: Math.random() < 0.08 }));
    const shots = []; let wait = rand(1, 3);
    return (dt, t, c) => {
      const n = Math.min(S.length, stage.amount(d.count ?? 90)), band = d.band ?? 0.75;
      for (let i = 0; i < n; i++) {
        const s = S[i], a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(s.ph + t * s.hz)), x = s.x * stage.w, y = s.y * stage.h * band;
        c.globalAlpha = a * (d.alpha ?? 1); c.fillStyle = d.colors[i % d.colors.length];
        if (s.big) { const r = s.r * 3.2; c.beginPath(); c.moveTo(x, y - r); c.quadraticCurveTo(x, y, x + r, y); c.quadraticCurveTo(x, y, x, y + r); c.quadraticCurveTo(x, y, x - r, y); c.quadraticCurveTo(x, y, x, y - r); c.fill(); }
        else { c.beginPath(); c.arc(x, y, s.r, 0, TAU); c.fill(); }
      }
      if (d.shooting) {
        wait -= dt * d.shooting * stage.density;
        if (wait <= 0 && !stage.draining) { wait = rand(1.2, 4); const a = rand(18, 40) * RAD, v = rand(520, 820), dir = Math.random() < 0.5 ? 1 : -1; shots.push({ x: rand(0.1, 0.9) * stage.w, y: rand(0, 0.3) * stage.h, vx: Math.cos(a) * v * dir, vy: Math.sin(a) * v, life: rand(0.5, 0.9), max: 0.9 }); }
        c.lineCap = 'round';
        for (let i = shots.length - 1; i >= 0; i--) {
          const s = shots[i]; s.life -= dt; if (s.life <= 0) { shots.splice(i, 1); continue; }
          s.x += s.vx * dt; s.y += s.vy * dt;
          const g = c.createLinearGradient(s.x, s.y, s.x - s.vx * 0.16, s.y - s.vy * 0.16);
          g.addColorStop(0, d.colors[0]); g.addColorStop(1, 'rgba(255,255,255,0)');
          c.globalAlpha = Math.min(1, s.life * 3); c.strokeStyle = g; c.lineWidth = 2; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - s.vx * 0.16, s.y - s.vy * 0.16); c.stroke();
        }
      }
      return shots.length;
    };
  },
  aurora(stage, d) {
    const strip = (color) => { const key = 'strip|' + color; let img = stage.cache.get(key); if (!img) { img = stage.makeCanvas(1, 128); const x = img.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.75, color); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 1, 128); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, 1, 128); stage.cache.set(key, img); } return img; };
    return (dt, t, c) => {
      const W = stage.w, H = stage.h, step = 7;
      if (stage.tone !== 'light') c.globalCompositeOperation = 'lighter';
      d.colors.forEach((col, b) => {
        const img = strip(col);
        for (let x = 0; x < W + step; x += step) {
          const u = x / W, base = H * (0.1 + b * 0.07) + Math.sin(u * 5 + t * 0.25 + b * 2) * H * 0.06 + Math.sin(u * 11 - t * 0.4 + b) * H * 0.025;
          const hgt = H * (0.26 + 0.1 * Math.sin(u * 7 + t * 0.6 + b * 1.7));
          c.globalAlpha = (d.alpha ?? 0.5) * (0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin(u * 23 + t * 0.9 + b * 4), 2));
          c.drawImage(img, x, base, step + 0.6, hgt);
        }
      });
      return 0;
    };
  },
  moon(stage, d) {
    return (dt, t, c) => {
      const ph = moonPhase(stage.date), r = clamp(Math.min(stage.w, stage.h) * 0.065, 22, 64), x = stage.w - r * 2.6, y = r * 2.4 + Math.sin(t * 0.3) * 3;
      c.globalAlpha = 0.5; c.drawImage(stage.soft(d.colors[1] || d.colors[0]), x - r * 2.6, y - r * 2.6, r * 5.2, r * 5.2);
      c.globalAlpha = 1; c.fillStyle = d.colors[0];
      // The lit part is half a disc plus or minus half an ellipse, depending on the phase.
      const k = Math.cos(ph.fraction * TAU), side = ph.waxing ? 1 : -1;
      c.beginPath(); c.arc(x, y, r, -Math.PI / 2, Math.PI / 2, side < 0);
      c.ellipse(x, y, Math.abs(k) * r, r, 0, Math.PI / 2, -Math.PI / 2, (k > 0) === (side > 0));
      c.closePath(); c.fill();
      c.globalAlpha = 0.16; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
      return 0;
    };
  },
  lightning(stage, d) {
    let wait = rand(1.5, 4), flash = 0, bolt = null;
    const make = () => { const pts = [[rand(0.15, 0.85) * stage.w, -5]]; let y = -5; while (y < stage.h * rand(0.5, 0.7)) { const p = pts[pts.length - 1]; y += rand(18, 46); pts.push([p[0] + rand(-34, 34), y]); } const br = []; for (let i = 2; i < pts.length - 2; i += 3) if (Math.random() < 0.6) { const b = [pts[i]]; for (let j = 0; j < 4; j++) { const q = b[b.length - 1]; b.push([q[0] + rand(8, 40) * (i % 2 ? 1 : -1), q[1] + rand(12, 30)]); } br.push(b); } return { pts, br }; };
    return (dt, t, c) => {
      wait -= dt * (d.rate ?? 1) * stage.density;
      if (wait <= 0 && !stage.draining) { wait = rand(2.5, 7); flash = 1; bolt = make(); }
      if (flash > 0) {
        flash -= dt * 3.2;
        const a = Math.max(0, flash) * (Math.sin(flash * 40) > -0.3 ? 1 : 0.3);
        c.globalAlpha = a * 0.16; c.fillStyle = d.colors[1]; c.fillRect(0, 0, stage.w, stage.h);
        c.globalAlpha = a; c.strokeStyle = d.colors[0]; c.lineJoin = 'round'; c.lineCap = 'round';
        const line = (pts, w) => { c.lineWidth = w; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke(); };
        line(bolt.pts, 2.6); bolt.br.forEach((b) => line(b, 1.2));
      }
      return flash > 0 ? 1 : 0;
    };
  },
  sunrays(stage, d) {
    return (dt, t, c) => {
      const R = Math.hypot(stage.w, stage.h), n = 9;
      c.fillStyle = d.colors[0];
      for (let i = 0; i < n; i++) {
        const a = (i / n) * (Math.PI / 2) * 1.3 - 0.2 + Math.sin(t * 0.12 + i) * 0.04, wd = 0.045 + 0.02 * Math.sin(t * 0.5 + i * 2);
        c.globalAlpha = (d.alpha ?? 0.1) * (0.6 + 0.4 * Math.sin(t * 0.7 + i * 1.3));
        c.beginPath(); c.moveTo(-20, -20); c.lineTo(Math.cos(a - wd) * R, Math.sin(a - wd) * R); c.lineTo(Math.cos(a + wd) * R, Math.sin(a + wd) * R); c.closePath(); c.fill();
      }
      c.globalAlpha = 0.5; c.drawImage(stage.soft(d.colors[1] || d.colors[0]), -160, -160, 320, 320);
      return 0;
    };
  },
  rainbow(stage, d) {
    return (dt, t, c) => {
      const r = Math.max(stage.w * 0.42, 220), cx = stage.w / 2, cy = stage.h + r * 0.25, band = clamp(r * 0.028, 5, 14);
      c.globalAlpha = (d.alpha ?? 0.5) * (0.75 + 0.25 * Math.sin(t * 0.6)); c.lineCap = 'butt'; c.lineWidth = band + 0.5;
      d.colors.forEach((col, i) => { c.strokeStyle = col; c.beginPath(); c.arc(cx, cy, r - i * band, Math.PI, TAU); c.stroke(); });
      return 0;
    };
  },
  glow(stage, d) {
    return (dt, t, c) => {
      const H = stage.h, hgt = H * (d.height ?? 0.4), top = d.top ? 0 : H - hgt, g = c.createLinearGradient(0, d.top ? hgt : top, 0, d.top ? 0 : H);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, d.colors[0]);
      c.globalAlpha = (d.alpha ?? 0.35) * (0.82 + 0.18 * Math.sin(t * (d.pulse ?? 1.3)) * Math.sin(t * 0.37 + 1));
      c.fillStyle = g; c.fillRect(0, top, stage.w, hgt);
      return 0;
    };
  },
  frost(stage, d) {
    let layer = null, grown = 0, tips = [], seeded = false;
    const seed = () => { layer = stage.makeCanvas(stage.canvas.width, stage.canvas.height); tips = []; grown = 0; seeded = true; const W = stage.w, H = stage.h; for (const [x, y, a] of [[0, 0, 45], [W, 0, 135], [0, H, -45], [W, H, -135]]) for (let i = 0; i < 7; i++) tips.push({ x, y, a: (a + rand(-44, 44)) * RAD, len: rand(60, 150) * clamp(Math.sqrt(stage.areaK), 0.7, 1.3), w: 1.5, gen: 0 }); };
    return {
      resize: () => { seeded = false; },
      step: (dt, t, c) => {
        if (!seeded) seed();
        const x = layer.getContext('2d');
        x.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0); x.strokeStyle = d.colors[0]; x.lineCap = 'round';
        let budget = Math.ceil(dt * 420);
        while (budget-- > 0 && tips.length) {
          const tip = tips.shift(), seg = 9;
          const nx = tip.x + Math.cos(tip.a) * seg, ny = tip.y + Math.sin(tip.a) * seg;
          x.globalAlpha = 0.75 - tip.gen * 0.16; x.lineWidth = tip.w; x.beginPath(); x.moveTo(tip.x, tip.y); x.lineTo(nx, ny); x.stroke();
          tip.len -= seg; grown++;
          if (tip.len > 0) tips.push({ ...tip, x: nx, y: ny, a: tip.a + rand(-0.05, 0.05) });
          if (tip.gen < 3 && Math.random() < 0.34) for (const s of [-1, 1]) tips.push({ x: nx, y: ny, a: tip.a + s * 60 * RAD, len: tip.len * rand(0.25, 0.42), w: Math.max(0.7, tip.w * 0.75), gen: tip.gen + 1 });
        }
        c.globalAlpha = d.alpha ?? 0.9; c.drawImage(layer, 0, 0, stage.w, stage.h);
        return 0;
      },
    };
  },
};
function sky(stage, d) {
  const made = SKY[d.sky](stage, d), step = typeof made === 'function' ? made : made.step;
  let n = 0;
  return { live: () => n, resize: made.resize, step(dt, t, c) { if (d.blend && stage.tone !== 'light') c.globalCompositeOperation = d.blend; n = stage.draining ? 0 : 1; const left = step(dt, t, c); if (stage.draining) n = left || 0; } };
}

export const KINDS = { flow, fireworks, emit, pointer, sky };
