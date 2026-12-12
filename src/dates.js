// The calendar: turns a rule such as "the fourth Thursday of November" or "Diwali" into real days.
// Days are counted as whole numbers since 1 January 1970, so no clock time or time zone can shift them.
import { TABLES, START, END } from './tables.js';

export const dayNumber = (y, m, d) => Math.round(Date.UTC(y, m - 1, d) / 864e5);
export const fromDayNumber = (n) => { const u = new Date(n * 864e5); return new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate()); };
export const parts = (n) => { const u = new Date(n * 864e5); return { y: u.getUTCFullYear(), m: u.getUTCMonth() + 1, d: u.getUTCDate(), wd: u.getUTCDay() }; };

// Accepts a Date, a day written as "2026-11-08", or nothing for today. The visitor's own calendar day is used.
export function toDayNumber(input) {
  if (typeof input === 'number') return input > 1e7 ? toDayNumber(new Date(input)) : input;
  if (typeof input === 'string') {
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(input);
    if (!m) throw new Error(`Toran could not read the date "${input}". Write it as 2026-11-08.`);
    return dayNumber(+m[1], +m[2], +m[3]);
  }
  const d = input instanceof Date ? input : new Date();
  return dayNumber(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

// Easter Sunday in the Gregorian calendar (the anonymous Gregorian algorithm).
export function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return dayNumber(y, month, day);
}
// Easter Sunday as the Orthodox churches keep it: the Julian reckoning, moved onto the Gregorian calendar.
export function orthodoxEaster(y) {
  const a = y % 4, b = y % 7, c = y % 19, d = (19 * c + 15) % 30, e = (2 * a + 4 * b - d + 34) % 7;
  const month = Math.floor((d + e + 114) / 31), day = ((d + e + 114) % 31) + 1;
  return dayNumber(y, month, day) + Math.floor(y / 100) - Math.floor(y / 400) - 2;
}
// The nth weekday of a month. Sunday is 0. An n of -1 means the last one.
export function nthWeekday(y, m, wd, n) {
  if (n > 0) { const first = dayNumber(y, m, 1), shift = (wd - parts(first).wd + 7) % 7; return first + shift + (n - 1) * 7; }
  const last = dayNumber(y, m + 1, 1) - 1, back = (parts(last).wd - wd + 7) % 7;
  return last - back + (n + 1) * 7;
}
const leap = (y) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

// Every day in one year that a rule lands on. Most rules give one day, a few give none or several.
// Rules: "1225" fixed day, "nth:11:4:4" fourth Thursday of November, "easter", "orthodox", "table:diwali",
// "last:3:6" last Saturday of March, "after:0916:6" first Saturday on or after 16 September, "yearday:256", "eom:2" last day of February, "fri13", "leap". Any rule can end in +3 or -2 to shift it by days.
export function resolve(rule, y, south = false) {
  let shift = 0, r = rule;
  const m = /^(.*?)([+-]\d+)$/.exec(rule);
  if (m && !/^\d{4}$/.test(rule)) { r = m[1]; shift = +m[2]; }
  const flip = (mo) => (south ? ((mo + 5) % 12) + 1 : mo);
  let out;
  if (/^\d{4}$/.test(r)) { const mo = flip(+r.slice(0, 2)), d = +r.slice(2); out = mo === 2 && d === 29 && !leap(y) ? [dayNumber(y, 2, 28)] : [dayNumber(y, mo, d)]; }
  else if (r === 'easter') out = [easter(y)];
  else if (r === 'orthodox') out = [orthodoxEaster(y)];
  else if (r === 'leap') out = leap(y) ? [dayNumber(y, 2, 29)] : [];
  else if (r === 'fri13') { out = []; for (let mo = 1; mo <= 12; mo++) { const n = dayNumber(y, mo, 13); if (parts(n).wd === 5) out.push(n); } }
  else if (r.startsWith('nth:')) { const [, mo, wd, n] = r.split(':').map(Number); out = [nthWeekday(y, mo, wd, n)]; }
  else if (r.startsWith('after:')) { const [, md, wd] = r.split(':'); const n = dayNumber(y, +md.slice(0, 2), +md.slice(2)); out = [n + ((+wd - parts(n).wd + 7) % 7)]; }
  else if (r.startsWith('last:')) { const [, mo, wd] = r.split(':').map(Number); out = [nthWeekday(y, mo, wd, -1)]; }
  else if (r.startsWith('yearday:')) out = [dayNumber(y, 1, 1) + +r.slice(8) - 1];
  else if (r.startsWith('eom:')) out = [dayNumber(y, flip(+r.slice(4)) + 1, 1) - 1];
  else if (r.startsWith('table:')) {
    const key = r.slice(6); out = [];
    if (!TABLES[key]) throw new Error(`Toran has no date table called "${key}".`);
    if (y >= START && y <= END) for (const k of [key, key + '2']) { const v = TABLES[k] && TABLES[k].substr((y - START) * 4, 4); if (v && v.length === 4 && v !== '0000') out.push(dayNumber(y, +v.slice(0, 2), +v.slice(2))); }
  }
  else throw new Error(`Toran could not read the date rule "${rule}".`);
  return shift ? out.map((n) => n + shift) : out;
}

// The stretches of days an occasion is on screen for in one year: its day, any lead-in before and tail after.
export function windows(occ, y, south = false) {
  const flip = south && occ.flip;
  return resolve(occ.rule, y, flip).map((day) => {
    let end = day + (occ.tail || 0);
    if (occ.until) {
      let e = resolve(occ.until, y, flip).filter((n) => n >= day)[0];
      if (e == null) e = resolve(occ.until, y + 1, flip)[0];
      if (e != null) end = e;
    }
    return { start: day - (occ.lead || 0), day, end };
  });
}

const cache = new WeakMap();
function cached(occ, y, south) {
  let c = cache.get(occ);
  if (!c) cache.set(occ, (c = new Map()));
  const key = y * 2 + (south ? 1 : 0);
  if (!c.has(key)) c.set(key, windows(occ, y, south));
  return c.get(key);
}
// The window that holds a day, if the occasion is on that day.
export function windowOn(occ, n, south = false) {
  const y = parts(n).y;
  for (const yy of [y - 1, y, y + 1]) for (const w of cached(occ, yy, south)) if (n >= w.start && n <= w.end) return w;
  return null;
}
// The next window that starts on or after a day, looking up to two years ahead.
export function nextWindow(occ, n, south = false) {
  const y = parts(n).y;
  let best = null;
  for (const yy of [y - 1, y, y + 1, y + 2]) for (const w of cached(occ, yy, south)) if (w.end >= n && (!best || w.day < best.day)) best = w;
  return best;
}

// A best guess at where the visitor is, from the time zone first and the browser language second.
const ZONES = { Kolkata: 'in', Calcutta: 'in', Tokyo: 'jp', Seoul: 'kr', Shanghai: 'cn', Hong_Kong: 'hk', Taipei: 'tw', Singapore: 'sg', Kuala_Lumpur: 'my', Bangkok: 'th', Ho_Chi_Minh: 'vn', Saigon: 'vn', Jakarta: 'id', Dubai: 'ae', Riyadh: 'sa', Karachi: 'pk', Dhaka: 'bd', Kathmandu: 'np', Colombo: 'lk', Tehran: 'ir', Jerusalem: 'il', Tel_Aviv: 'il', Istanbul: 'tr', Cairo: 'eg', London: 'uk', Dublin: 'ie', Berlin: 'de', Paris: 'fr', Madrid: 'es', Rome: 'it', Amsterdam: 'nl', Stockholm: 'se', Helsinki: 'fi', Athens: 'gr', Moscow: 'ru', Mexico_City: 'mx', Toronto: 'ca', Vancouver: 'ca', Edmonton: 'ca', Winnipeg: 'ca', Halifax: 'ca', New_York: 'us', Chicago: 'us', Denver: 'us', Los_Angeles: 'us', Phoenix: 'us', Anchorage: 'us', Honolulu: 'us', Detroit: 'us', Sao_Paulo: 'br', Buenos_Aires: 'ar', Santiago: 'cl', Johannesburg: 'za', Auckland: 'nz', Sydney: 'au', Melbourne: 'au', Brisbane: 'au', Perth: 'au', Adelaide: 'au' };
const SOUTH = new Set(['au', 'nz', 'br', 'ar', 'cl', 'za']);
export function guessRegion() {
  let region = 'world';
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const city = zone.split('/').pop();
    if (ZONES[city]) region = ZONES[city];
    else if (typeof navigator !== 'undefined' && navigator.language) { const tag = /[-_]([A-Za-z]{2})\b/.exec(navigator.language); if (tag) region = tag[1].toLowerCase() === 'gb' ? 'uk' : tag[1].toLowerCase(); }
  } catch { /* A browser without Intl keeps the world calendar. */ }
  return { region, south: SOUTH.has(region) };
}
export const isSouth = (region) => SOUTH.has(region);
