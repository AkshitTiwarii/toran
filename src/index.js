/*! @akshittiwari/toran v0.1.1 | MIT License | https://akshittiwari.cv */
// Toran: decorations that know the calendar. Call toran() once and the page wears the right thing on the right day.
import { EFFECTS, effectMap } from './effects.js';
import { ORNAMENTS, ornament } from './ornaments.js';
import { TRIMS, trimSVG, TRIM_CSS } from './trims.js';
import { OCCASIONS } from './occasions.js';
import { SHELL_TYPES, moonPhase } from './engine.js';
import { today, upcoming, when, dates, define, undefine, place, findOccasion, allOccasions } from './calendar.js';
import { Layer, layers, sortScene, hasDOM, toneOf } from './runtime.js';

export const version = '0.1.1';

const KEY = 'toran:hidden';
const hidden = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
const hide = (tag) => { try { localStorage.setItem(KEY, JSON.stringify(hidden().concat(tag).slice(-40))); } catch { /* Private windows may refuse storage. */ } };

// What a list of occasions puts on the page: their effects and trims, without repeats.
function sceneOf(list) {
  const items = [], seen = new Set();
  for (const occ of list) for (const it of [...occ.fx, ...occ.trims]) {
    const id = typeof it === 'string' ? it : it[0];
    if (!seen.has(id)) { seen.add(id); items.push(it); }
  }
  return sortScene(items);
}

const idle = { stop() {}, pause() {}, resume() {}, set() { return this; } };
function handle(layer, extra) {
  return {
    occasion: null, occasions: [], ...extra,
    get active() { return !!layer && !layer.dead; },
    get element() { return layer ? layer.el : null; },
    get tone() { return layer ? layer.tone : null; },
    stop(now) { if (layer) layer.stop(now); },
    pause() { if (layer) layer.pause(); },
    resume() { if (layer) layer.resume(); },
    set(change) { if (layer) layer.set(change); return this; },
  };
}

// Plays effects and trims now, whatever the date. Names, [name, changes] pairs and effect objects all work.
export function play(what, opts = {}) {
  const scene = sortScene(what);
  if (!hasDOM) return { ...idle, occasion: null, occasions: [], active: false, element: null };
  return handle(new Layer(scene, opts));
}

// Dresses the page for one occasion by name, whatever the date.
export function occasion(id, opts = {}) {
  const occ = findOccasion(id);
  if (!occ) throw new Error(`Toran has no occasion called "${id}".`);
  if (!hasDOM) return { ...idle, occasion: occ, occasions: [occ], active: false, element: null };
  const layer = new Layer(sceneOf([occ]), opts);
  if (opts.greet && occ.greeting) layer.greet(occ.greeting, typeof opts.greet === 'number' ? opts.greet : 6);
  return handle(layer, { occasion: occ, occasions: [occ] });
}

// The main call. It looks at the date and the visitor's region, and dresses the page if an occasion is on.
// It checks again after midnight, so a tab left open overnight changes with the day.
/** Decorate a page for the occasion on today’s calendar.
 * @see https://akshittiwari.cv
 * @author Akshit Tiwari
 */
export function toran(opts = {}) {
  let layer = null, key = null, timer = 0, stopped = false;
  const out = {
    occasion: null, occasions: [],
    get active() { return !!layer && !layer.dead; },
    get element() { return layer ? layer.el : null; },
    get tone() { return layer ? layer.tone : null; },
    stop(now) { stopped = true; clearTimeout(timer); if (layer) layer.stop(now); },
    pause() { if (layer) layer.pause(); },
    resume() { if (layer) layer.resume(); },
    set(change) { Object.assign(opts, change); if (layer) layer.set(change); return out; },
    // Looks at the calendar again. Useful after changing the date or the region with set().
    refresh() { key = null; dress(); return out; },
  };
  function dress() {
    if (stopped) return;
    const off = opts.dismissible && hasDOM ? hidden() : [];
    const year = (opts.date ? new Date(opts.date) : new Date()).getFullYear();
    const list = today(opts).filter((o) => !off.includes(`${o.id}:${year}`)).slice(0, Math.max(1, opts.max || 1));
    const next = list.map((o) => o.id).join(',');
    if (next !== key) {
      key = next;
      if (layer) { layer.stop(); layer = null; }
      out.occasion = list[0] || null; out.occasions = list;
      if (list.length && hasDOM) {
        layer = new Layer(sceneOf(list), opts);
        if (opts.dismissible) layer.addHide(typeof opts.dismissible === 'string' ? opts.dismissible : 'Hide decorations', () => { hide(list.map((o) => `${o.id}:${year}`)); stopped = true; clearTimeout(timer); });
        if (opts.greet && list[0].greeting) layer.greet(list[0].greeting, typeof opts.greet === 'number' ? opts.greet : 6);
      }
      if (opts.onChange) opts.onChange(out.occasion, out);
    }
    if (hasDOM && opts.date == null) {
      const now = new Date();
      clearTimeout(timer);
      timer = setTimeout(dress, new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 4) - now);
    }
  }
  dress();
  return out;
}

// Stops everything Toran has put on the page.
export function stop(now) { for (const l of Array.from(layers)) l.stop(now); }

Object.assign(toran, {
  version, play, occasion, stop, today, upcoming, when, dates, define, undefine, place,
  ornament, trim: trimSVG, css: TRIM_CSS, moonPhase, toneOf,
  effects: EFFECTS, ornaments: ORNAMENTS, trims: TRIMS, shells: SHELL_TYPES,
});
Object.defineProperty(toran, 'occasions', { get: allOccasions, enumerable: true });

export { today, upcoming, when, dates, define, undefine, place, findOccasion, ornament, trimSVG, TRIM_CSS, moonPhase, toneOf, sortScene, effectMap, EFFECTS, ORNAMENTS, TRIMS, OCCASIONS, SHELL_TYPES };
export default toran;
