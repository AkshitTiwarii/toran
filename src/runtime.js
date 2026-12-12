// The runtime: the one part of Toran that touches the page. It makes a layer that ignores clicks,
// draws the effects on a canvas inside it, hangs the trims along its edges, and cleans up after itself.
import { Stage } from './engine.js';
import { effectMap } from './effects.js';
import { trimSVG, trimMap, TRIM_CSS } from './trims.js';

export const hasDOM = typeof window !== 'undefined' && typeof document !== 'undefined';
export const layers = new Set();

const LAYER_CSS = `.toran-layer{pointer-events:none;overflow:hidden}
.toran-layer canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:block}
.toran-edge{position:absolute;left:0;right:0;line-height:0;transition:opacity .7s ease,transform .9s cubic-bezier(.2,.8,.2,1)}
.toran-edge[data-edge=top]{top:0}.toran-edge[data-edge=bottom]{bottom:0}
.toran-edge.toran-in[data-edge=top]{opacity:0;transform:translateY(-18px)}
.toran-edge.toran-in[data-edge=bottom]{opacity:0;transform:translateY(18px)}
.toran-out .toran-edge{opacity:0}
.toran-ui{position:absolute;pointer-events:auto;font:500 12px/1 system-ui,sans-serif;letter-spacing:.01em;border-radius:999px;padding:9px 13px;border:1px solid rgba(127,127,127,.35);background:rgba(255,255,255,.86);color:#1d1b26;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);transition:opacity .5s ease,transform .5s ease}
.toran-dark .toran-ui{background:rgba(24,23,30,.82);color:#f4f2ec}
.toran-hide{right:14px;bottom:14px;cursor:pointer}
.toran-hide:focus-visible{outline:2px solid currentColor;outline-offset:2px}
.toran-greet{left:50%;bottom:18px;transform:translate(-50%,0);font-size:13px;white-space:nowrap}
.toran-greet.toran-in{opacity:0;transform:translate(-50%,10px)}
@media (prefers-reduced-motion:reduce){.toran-edge,.toran-ui{transition:none}}`;

function addStyle(node) {
  const root = node.getRootNode && node.getRootNode();
  const home = root && root.host ? root : document.head;
  if (home.querySelector('#toran-css')) return;
  const s = document.createElement('style');
  s.id = 'toran-css';
  s.textContent = TRIM_CSS + '\n' + LAYER_CSS;
  home.appendChild(s);
}

let probe;
function rgba(color) {
  if (!probe) { const c = document.createElement('canvas'); c.width = c.height = 1; probe = c.getContext('2d', { willReadFrequently: true }); }
  probe.clearRect(0, 0, 1, 1); probe.fillStyle = '#000'; probe.fillStyle = color; probe.fillRect(0, 0, 1, 1);
  return probe.getImageData(0, 0, 1, 1).data;
}
// Light or dark, read from the first solid background colour behind an element.
export function toneOf(el) {
  try {
    for (let node = el; node && node.nodeType === 1; node = node.parentElement) {
      const bg = getComputedStyle(node).backgroundColor;
      if (!bg || bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)') continue;
      const [r, g, b, a] = rgba(bg);
      if (a < 128) continue;
      return 0.2126 * r + 0.7152 * g + 0.0722 * b < 140 ? 'dark' : 'light';
    }
    const scheme = getComputedStyle(document.documentElement).colorScheme || '';
    if (/dark/.test(scheme) && (!/light/.test(scheme) || matchMedia('(prefers-color-scheme: dark)').matches)) return 'dark';
  } catch { /* A page that blocks canvas reads keeps the light tone. */ }
  return 'light';
}

const isPair = (v) => Array.isArray(v) && v.length === 2 && typeof v[0] === 'string' && v[1] && typeof v[1] === 'object' && !Array.isArray(v[1]);
function merge(base, over) {
  const out = { ...base, ...over };
  if (base.light || over.light) {
    const light = { ...base.light };
    for (const k of Object.keys(over)) if (k !== 'light') delete light[k];
    out.light = { ...light, ...over.light };
  }
  return out;
}
// Sorts a mixed list of names into effects for the canvas and trims for the edges.
export function sortScene(what) {
  const list = what == null ? [] : typeof what === 'string' || isPair(what) || (what && what.kind) ? [what] : Array.from(what);
  const effects = [], trims = [];
  for (const it of list) {
    if (typeof it === 'string') {
      if (effectMap.has(it)) effects.push(effectMap.get(it));
      else if (trimMap.has(it)) trims.push(it);
      else throw new Error(`Toran has no effect or trim called "${it}".`);
    } else if (isPair(it)) {
      const base = effectMap.get(it[0]);
      if (!base) throw new Error(`Toran has no effect called "${it[0]}".`);
      effects.push(merge(base, it[1]));
    } else if (it && it.kind) effects.push(it);
    else throw new Error('Toran could not read an item in the scene. Use a name, a [name, changes] pair or an effect object.');
  }
  return { effects, trims };
}

function resolveTarget(target) {
  if (!target || target === document.body || target === document.documentElement) return null;
  const el = typeof target === 'string' ? document.querySelector(target) : target;
  if (!el) throw new Error(`Toran could not find the target "${target}".`);
  return el;
}

export class Layer {
  constructor(scene, o = {}) {
    this.o = { ...o };
    this.scene = scene;
    this.host = resolveTarget(o.target);
    this.page = !this.host;
    this.paused = false; this.dead = false; this.visible = true; this.raf = 0; this.last = 0;
    this.ema = 16; this.slow = 0; this.warm = 0;
    this.edges = [];
    this.undo = [];
    const motion = hasDOM && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    this.still = o.respectReducedMotion !== false && !!(motion && motion.matches);

    const el = (this.el = document.createElement('div'));
    const back = o.layer === 'back';
    el.className = 'toran-layer';
    el.style.cssText = `position:${this.page ? 'fixed' : 'absolute'};left:0;top:0;right:0;bottom:0;z-index:${o.zIndex ?? (back ? -1 : this.page ? 2147483000 : 5)}`;
    const parent = this.host || document.body;
    if (this.host) {
      const cs = getComputedStyle(this.host);
      if (cs.position === 'static') { const old = this.host.style.position; this.host.style.position = 'relative'; this.undo.push(() => { this.host.style.position = old; }); }
      if (back && cs.isolation !== 'isolate') { const old = this.host.style.isolation; this.host.style.isolation = 'isolate'; this.undo.push(() => { this.host.style.isolation = old; }); }
    }
    parent.appendChild(el);
    addStyle(el);
    this.measure();
    this.tone = !o.tone || o.tone === 'auto' ? toneOf(parent) : o.tone;
    el.classList.toggle('toran-dark', this.tone === 'dark');

    this.build();
    this.listen(motion);
    layers.add(this);
    this.wake();
  }

  measure() {
    const w = this.page ? window.innerWidth : this.host.clientWidth, h = this.page ? window.innerHeight : this.host.clientHeight;
    const changed = w !== this.w || h !== this.h;
    this.w = w; this.h = h;
    return changed;
  }

  build() {
    const { effects, trims } = this.scene, o = this.o;
    if (this.stage) { this.stage.clear(); this.stage = null; }
    if (this.canvas) { this.canvas.remove(); this.canvas = null; }
    for (const e of this.edges) e.box.remove();
    this.edges = [];
    if (effects.length && !this.still) {
      const canvas = (this.canvas = document.createElement('canvas'));
      canvas.setAttribute('aria-hidden', 'true');
      this.el.prepend(canvas);
      const stage = (this.stage = new Stage({ canvas, width: this.w, height: this.h, dpr: Math.min(window.devicePixelRatio || 1, o.maxDpr || 2), density: o.density ?? 1, speed: o.speed ?? 1, wind: o.wind ?? 0, tone: this.tone, date: o.date ? new Date(o.date) : new Date() }));
      for (const def of effects) stage.add(def);
    }
    for (const id of trims) {
      const box = document.createElement('div');
      box.className = 'toran-edge toran-in';
      box.setAttribute('aria-hidden', 'true');
      this.el.appendChild(box);
      const edge = { id, box, items: [], scale: 1 };
      this.edges.push(edge);
      this.drawEdge(edge);
    }
    if (this.edges.length) requestAnimationFrame(() => requestAnimationFrame(() => { for (const e of this.edges) e.box.classList.remove('toran-in'); }));
  }

  drawEdge(edge) {
    const o = this.o, scale = o.trimScale ?? (this.w < 560 ? 0.7 : this.w < 900 ? 0.85 : 1);
    const made = trimSVG(edge.id, { width: Math.max(40, this.w), tone: this.tone, scale, colors: o.colors });
    edge.box.dataset.edge = made.edge;
    edge.box.innerHTML = made.svg;
    edge.scale = scale; edge.height = made.height;
    edge.items = Array.from(edge.box.querySelectorAll('.trn-pu')).map((node) => ({ node, x: parseFloat(node.dataset.x) || 0 }));
  }

  listen(motion) {
    const on = (target, type, fn, opt) => { target.addEventListener(type, fn, opt); this.undo.push(() => target.removeEventListener(type, fn, opt)); };
    const resized = () => {
      if (this.dead || !this.measure()) return;
      if (this.stage) this.stage.resize(this.w, this.h);
      for (const e of this.edges) this.drawEdge(e);
    };
    if (typeof ResizeObserver !== 'undefined') { const ro = new ResizeObserver(resized); ro.observe(this.host || document.documentElement); this.undo.push(() => ro.disconnect()); }
    on(window, 'resize', resized, { passive: true });
    on(document, 'visibilitychange', () => { if (!document.hidden) this.wake(); });
    if (this.host && typeof IntersectionObserver !== 'undefined') {
      const io = new IntersectionObserver((entries) => { this.visible = entries[entries.length - 1].isIntersecting; if (this.visible) this.wake(); });
      io.observe(this.host); this.undo.push(() => io.disconnect());
    }
    if (motion && this.o.respectReducedMotion !== false) {
      const changed = () => { if (this.dead) return; this.still = motion.matches; this.build(); this.wake(); };
      if (motion.addEventListener) { motion.addEventListener('change', changed); this.undo.push(() => motion.removeEventListener('change', changed)); }
    }
    if (this.o.interactive === false) return;
    let px = null;
    on(window, 'pointermove', (ev) => {
      const r = this.el.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
      const inside = x >= 0 && y >= 0 && x <= r.width && y <= r.height;
      if (this.stage) { if (inside) this.stage.move(x, y); else this.stage.leave(); }
      if (inside && !this.still && this.edges.length && (px == null || Math.abs(x - px) > 3)) this.push(x, y, px == null ? 0 : x - px, r.height);
      px = x;
    }, { passive: true });
    on(window, 'pointerdown', (ev) => {
      if (!this.stage) return;
      const r = this.el.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top;
      if (x >= 0 && y >= 0 && x <= r.width && y <= r.height) this.stage.click(x, y);
    }, { passive: true });
    on(document.documentElement, 'pointerleave', () => { if (this.stage) this.stage.leave(); px = null; });
  }

  // A passing pointer gives the nearest hanging pieces a push, and they swing back to rest by themselves.
  push(x, y, dx, height) {
    for (const e of this.edges) {
      if (!e.items.length) continue;
      const top = e.box.dataset.edge === 'bottom' ? height - e.height : 0;
      if (y < top - 6 || y > top + e.height + 14) continue;
      const lx = x / e.scale, reach = 26 / e.scale, force = Math.max(7, Math.min(22, 7 + Math.abs(dx) * 0.9));
      for (const it of e.items) {
        if (Math.abs(it.x - lx) > reach || it.node.classList.contains('trn-go')) continue;
        it.node.style.setProperty('--p', `${dx < 0 ? force : -force}deg`);
        it.node.classList.add('trn-go');
        it.node.addEventListener('animationend', () => it.node.classList.remove('trn-go'), { once: true });
      }
    }
  }

  get running() { return !this.dead && !this.paused && this.visible && !document.hidden && !!this.stage; }
  wake() {
    if (this.raf || !this.running) return;
    this.last = 0; this.warm = 0;
    this.raf = requestAnimationFrame(this.frame);
  }
  frame = (now) => {
    this.raf = 0;
    if (!this.running) return;
    const raw = this.last ? now - this.last : 16;
    this.last = now;
    this.stage.step(Math.min(0.05, raw / 1000));
    // A slow device gets fewer particles instead of a slow page.
    if (this.warm < 40) this.warm++;
    else {
      this.ema += (Math.min(raw, 100) - this.ema) * 0.08;
      if (this.ema > 26) { if (++this.slow > 45 && this.stage.quality > 0.3) { this.stage.quality = Math.max(0.3, this.stage.quality * 0.75); this.slow = 0; this.ema = 16; } }
      else this.slow = 0;
    }
    if (this.stage.draining && this.stage.empty) return this.destroy();
    this.raf = requestAnimationFrame(this.frame);
  };

  pause() { this.paused = true; }
  resume() { this.paused = false; this.wake(); }
  // Changes that apply while it runs: density, speed, wind and tone.
  set(change = {}) {
    Object.assign(this.o, change);
    if (change.tone || change.colors || change.trimScale != null) {
      this.tone = !this.o.tone || this.o.tone === 'auto' ? toneOf(this.host || document.body) : this.o.tone;
      this.el.classList.toggle('toran-dark', this.tone === 'dark');
      this.build(); this.wake();
    } else if (this.stage) {
      if (change.density != null) this.stage.density = change.density;
      if (change.speed != null) this.stage.speed = change.speed;
      if (change.wind != null) this.stage.wind = change.wind;
    }
    return this;
  }
  // Lets what is on screen finish falling, then removes the layer. Pass true to remove it at once.
  stop(now) {
    if (this.dead) return;
    if (now === true || this.still || document.hidden) return this.destroy();
    if (this.leaving) return;
    this.leaving = true;
    this.el.classList.add('toran-out');
    if (this.running) { this.stage.draining = true; this.timer = setTimeout(() => this.destroy(), 9000); }
    else this.timer = setTimeout(() => this.destroy(), 750);
  }
  destroy() {
    if (this.dead) return;
    this.dead = true;
    clearTimeout(this.timer);
    if (this.raf) cancelAnimationFrame(this.raf);
    for (const fn of this.undo) fn();
    this.el.remove();
    layers.delete(this);
    if (this.o.onStop) this.o.onStop();
  }

  // A small button that lets a visitor switch the decorations off.
  addHide(label, onHide) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'toran-ui toran-hide'; b.textContent = label;
    b.addEventListener('click', () => { onHide(); this.stop(); });
    this.el.appendChild(b);
  }
  // A greeting that shows for a few seconds and then leaves.
  greet(text, seconds = 6) {
    const g = document.createElement('div');
    g.className = 'toran-ui toran-greet toran-in'; g.setAttribute('role', 'status'); g.textContent = text;
    g.style.pointerEvents = 'none';
    this.el.appendChild(g);
    requestAnimationFrame(() => requestAnimationFrame(() => g.classList.remove('toran-in')));
    setTimeout(() => { g.classList.add('toran-in'); setTimeout(() => g.remove(), 700); }, seconds * 1000);
  }
}
