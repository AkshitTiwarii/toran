/*! @akshittiwari/toran v0.1.1 | MIT License | https://akshittiwari.cv */
// Web components, for pages with no framework at all.
//   <toran-season></toran-season> dresses the box it wraps, or the whole page when it has the "page" attribute.
//   <toran-effect name="snow string-lights"></toran-effect> plays named effects and trims.
import { toran, play, occasion } from './index.js';

const NUM = ['density', 'speed', 'wind', 'max'];
const WORDS = ['kinds', 'exclude', 'only', 'occasions'];
function options(el) {
  const o = {};
  for (const k of ['region', 'date', 'tone', 'layer', 'hemisphere']) if (el.hasAttribute(k)) o[k] = el.getAttribute(k);
  for (const k of NUM) if (el.hasAttribute(k)) o[k] = Number(el.getAttribute(k));
  for (const k of WORDS) if (el.hasAttribute(k)) { const v = el.getAttribute(k).trim(); o[k] = v === 'all' ? 'all' : v.split(/[\s,]+/).filter(Boolean); }
  if (el.hasAttribute('z-index')) o.zIndex = Number(el.getAttribute('z-index'));
  if (el.hasAttribute('trim-scale')) o.trimScale = Number(el.getAttribute('trim-scale'));
  if (el.hasAttribute('still')) o.interactive = false;
  if (el.hasAttribute('ignore-reduced-motion')) o.respectReducedMotion = false;
  if (el.hasAttribute('dismissible')) o.dismissible = el.getAttribute('dismissible') || true;
  if (el.hasAttribute('greet')) o.greet = Number(el.getAttribute('greet')) || true;
  if (!el.hasAttribute('page')) o.target = el;
  return o;
}

const Base = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;
class ToranBase extends Base {
  connectedCallback() {
    if (!this.hasAttribute('page') && getComputedStyle(this).display === 'inline') this.style.display = 'block';
    this.start();
  }
  disconnectedCallback() { if (this.handle) this.handle.stop(true); this.handle = null; }
  attributeChangedCallback() { if (this.handle && this.isConnected) { clearTimeout(this.wait); this.wait = setTimeout(() => this.start(), 30); } }
  start() {
    if (this.handle) this.handle.stop(true);
    try { this.handle = this.make(options(this)); }
    catch (err) { this.handle = null; console.warn(err.message); }
  }
  stop(now) { if (this.handle) this.handle.stop(now); }
}

export class ToranSeason extends ToranBase {
  static observedAttributes = ['region', 'date', 'tone', 'layer', 'hemisphere', 'occasion', 'page', 'trim-scale', ...NUM, ...WORDS];
  make(o) {
    o.onChange = (occ) => this.dispatchEvent(new CustomEvent('toran-change', { detail: occ, bubbles: true }));
    return this.hasAttribute('occasion') ? occasion(this.getAttribute('occasion'), o) : toran(o);
  }
  get occasion() { return this.handle ? this.handle.occasion : null; }
}
export class ToranEffect extends ToranBase {
  static observedAttributes = ['name', 'tone', 'layer', 'page', 'trim-scale', ...NUM];
  make(o) { return play((this.getAttribute('name') || '').split(/[\s,]+/).filter(Boolean), o); }
}

export function register() {
  if (typeof customElements === 'undefined') return;
  if (!customElements.get('toran-season')) customElements.define('toran-season', ToranSeason);
  if (!customElements.get('toran-effect')) customElements.define('toran-effect', ToranEffect);
}
register();
