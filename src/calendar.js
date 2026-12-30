/*! @akshittiwari/toran v0.1.1 | MIT License | https://akshittiwari.cv */
// The calendar: which occasions are on for a day and a place, what comes next, and when a festival falls.
// Nothing here touches the page, so it runs the same in a browser, on a server and in the command line.
import { OCCASIONS } from './occasions.js';
import { toDayNumber, fromDayNumber, parts, resolve, windows, windowOn, guessRegion, isSouth } from './dates.js';

const custom = [];
export const DEFAULT_KINDS = ['festival', 'day'];
export const allOccasions = () => (custom.length ? custom.concat(OCCASIONS.filter((o) => !custom.some((c) => c.id === o.id))) : OCCASIONS);
export const findOccasion = (id) => allOccasions().find((o) => o.id === id) || null;

// Adds an occasion of your own, or replaces a built in one that has the same id.
export function define(occ) {
  if (!occ || !occ.id || !occ.rule) throw new Error('Toran needs an id and a rule to define an occasion.');
  const made = { name: occ.id, kind: 'festival', regions: ['world'], icon: 'sparkle', fx: [], trims: [], palette: [], greeting: '', about: '', priority: 90, ...occ };
  resolve(made.rule, 2028);
  if (made.until) resolve(made.until, 2028);
  const at = custom.findIndex((o) => o.id === made.id);
  if (at >= 0) custom[at] = made; else custom.push(made);
  return made;
}
export function undefine(id) { const at = custom.findIndex((o) => o.id === id); if (at >= 0) custom.splice(at, 1); return at >= 0; }

// Where and when: the region code, the hemisphere and the day, from the options or from the browser.
export function place(opts = {}) {
  let region = opts.region ?? 'auto', south = opts.hemisphere ? opts.hemisphere === 'south' : opts.south;
  if (region === 'auto') { const g = guessRegion(); region = g.region; if (south == null) south = g.south; }
  region = String(region).toLowerCase();
  if (region === 'gb') region = 'uk';
  if (south == null) south = isSouth(region);
  return { region, south: !!south, day: toDayNumber(opts.date) };
}

function wanted(occ, p, opts) {
  if (opts.exclude && opts.exclude.includes(occ.id)) return false;
  if (opts.only) return opts.only.includes(occ.id);
  if (opts.occasions && opts.occasions.includes(occ.id)) return true;
  const kinds = opts.kinds === 'all' ? null : opts.kinds || DEFAULT_KINDS;
  if (kinds && !kinds.includes(occ.kind)) return false;
  return p.region === 'all' || occ.regions.includes('world') || occ.regions.includes(p.region);
}
const describe = (occ, w, p) => ({ ...occ, start: fromDayNumber(w.start), day: fromDayNumber(w.day), end: fromDayNumber(w.end), daysAway: w.day - p.day, active: p.day >= w.start && p.day <= w.end });

// Every occasion that is on for the day, most important first.
export function today(opts = {}) {
  const p = place(opts), out = [];
  for (const occ of allOccasions()) {
    if (!wanted(occ, p, opts)) continue;
    const w = windowOn(occ, p.day, p.south);
    if (w) out.push(describe(occ, w, p));
  }
  return out.sort((a, b) => b.priority - a.priority || Math.abs(a.daysAway) - Math.abs(b.daysAway) || a.id.localeCompare(b.id));
}

function nextDay(occ, n, south) {
  const y = parts(n).y;
  let best = null;
  for (const yy of [y, y + 1, y + 2]) for (const w of windows(occ, yy, south)) if (w.day >= n && (!best || w.day < best.day)) best = w;
  return best;
}
// The next occasions whose main day is today or later, soonest first.
export function upcoming(count = 5, opts = {}) {
  const p = place(opts), out = [];
  for (const occ of allOccasions()) {
    if (!wanted(occ, p, opts)) continue;
    const w = nextDay(occ, p.day, p.south);
    if (w) out.push(describe(occ, w, p));
  }
  return out.sort((a, b) => a.daysAway - b.daysAway || b.priority - a.priority).slice(0, count);
}

// Every stretch an occasion covers in one year. Most have one. Ramadan and the Eids have two in some years.
export function dates(id, year, opts = {}) {
  const occ = typeof id === 'string' ? findOccasion(id) : id;
  if (!occ) throw new Error(`Toran has no occasion called "${id}".`);
  const south = opts.hemisphere ? opts.hemisphere === 'south' : opts.south ?? (opts.region ? isSouth(String(opts.region).toLowerCase()) : false);
  return windows(occ, year ?? new Date().getFullYear(), south).map((w) => ({ start: fromDayNumber(w.start), day: fromDayNumber(w.day), end: fromDayNumber(w.end) }));
}
// When an occasion falls in a year, or null when it does not fall in that year or the year is outside the tables.
export function when(id, year, opts) { return dates(id, year, opts)[0] || null; }
