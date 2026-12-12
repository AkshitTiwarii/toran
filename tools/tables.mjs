// Builds src/tables.js: the dates of festivals that follow the moon, for every year in RANGE.
// Chinese, Islamic, Hebrew and Persian dates come from the calendars built into JavaScript (Intl).
// Hindu dates are worked out from the positions of the sun and the moon (Meeus, Astronomical Algorithms),
// then corrected by the short list in FIXES, which holds dates checked against published calendars.
// Run: node tools/tables.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const RANGE = [2024, 2040];
const here = dirname(fileURLToPath(import.meta.url));
const DAY = 86400000;
const pad = (n) => String(n).padStart(2, '0');
const key = (d) => pad(d.getUTCMonth() + 1) + pad(d.getUTCDate());

/* ---------- calendars built into JavaScript ---------- */
function intlFinder(calendar) {
  const fmt = new Intl.DateTimeFormat('en-u-ca-' + calendar, { month: 'numeric', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
  return (date) => {
    const parts = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]));
    return { m: parts.month, d: +parts.day, leap: /bis|L/i.test(parts.month) };
  };
}
// The first day in the Gregorian year whose date in the other calendar is month m, day d.
function findIntl(calendar, m, d, year, from = 0, to = 366, skip = 0) {
  const at = intlFinder(calendar);
  for (let i = from; i < to; i++) {
    const date = new Date(Date.UTC(year, 0, 1 + i, 12));
    if (date.getUTCFullYear() !== year) break;
    const p = at(date);
    if (String(parseInt(p.m, 10)) === String(m) && !p.leap && p.d === d && skip-- <= 0) return date;
  }
  return null;
}

/* ---------- sun and moon ---------- */
const rad = Math.PI / 180;
const norm = (x) => ((x % 360) + 360) % 360;
const jd = (ms) => ms / DAY + 2440587.5;
function sunLon(ms) {
  const T = (jd(ms) - 2451545) / 36525;
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  const M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * rad;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
  return norm(L0 + C - 0.00569 - 0.00478 * Math.sin((125.04 - 1934.136 * T) * rad));
}
const MOON = [[0, 0, 1, 0, 6288774], [2, 0, -1, 0, 1274027], [2, 0, 0, 0, 658314], [0, 0, 2, 0, 213618], [0, 1, 0, 0, -185116], [0, 0, 0, 2, -114332], [2, 0, -2, 0, 58793], [2, -1, -1, 0, 57066], [2, 0, 1, 0, 53322], [2, -1, 0, 0, 45758], [0, 1, -1, 0, -40923], [1, 0, 0, 0, -34720], [0, 1, 1, 0, -30383], [2, 0, 0, -2, 15327], [0, 0, 1, 2, -12528], [0, 0, 1, -2, 10980], [4, 0, -1, 0, 10675], [0, 0, 3, 0, 10034], [4, 0, -2, 0, 8548], [2, 1, -1, 0, -7888], [2, 1, 0, 0, -6766], [1, 0, -1, 0, -5163], [1, 1, 0, 0, 4987], [2, -1, 1, 0, 4036], [2, 0, 2, 0, 3994], [4, 0, 0, 0, 3861], [2, 0, -3, 0, 3665], [0, 1, -2, 0, -2689], [2, 0, -1, 2, -2602], [2, -1, -2, 0, 2390], [1, 0, 1, 0, -2348], [2, -2, 0, 0, 2236]];
function moonLon(ms) {
  const T = (jd(ms) - 2451545) / 36525;
  const Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T * T;
  const D = (297.8501921 + 445267.1114034 * T - 0.0018819 * T * T) * rad;
  const M = (357.5291092 + 35999.0502909 * T) * rad;
  const Mp = (134.9633964 + 477198.8675055 * T + 0.0087414 * T * T) * rad;
  const F = (93.272095 + 483202.0175233 * T - 0.0036539 * T * T) * rad;
  const E = 1 - 0.002516 * T;
  let sum = 0;
  for (const [d, m, mp, f, c] of MOON) sum += c * (m ? (Math.abs(m) === 2 ? E * E : E) : 1) * Math.sin(d * D + m * M + mp * Mp + f * F);
  return norm(Lp + sum / 1e6);
}
const ayanamsa = (ms) => 23.853 + 0.013972 * ((jd(ms) - 2451545) / 365.25);
const elong = (ms) => norm(moonLon(ms) - sunLon(ms));
const tithi = (ms) => Math.floor(elong(ms) / 12); // 0 is the first day after the new moon, 14 the full moon, 29 the new moon
const sidereal = (lon, ms) => norm(lon - ayanamsa(ms));

// The new moon at or before a moment.
function newMoonBefore(ms) {
  let t = ms - (elong(ms) / 360) * 29.530588 * DAY;
  for (let i = 0; i < 6; i++) {
    let e = elong(t); if (e > 180) e -= 360;
    t -= (e / 360) * 29.530588 * DAY;
  }
  return t;
}
// The lunar month (ending at the new moon) that holds a moment: 0 Vaishakha ... 11 Chaitra. adhika marks a leap month.
function lunarMonth(ms) {
  const start = newMoonBefore(ms), end = newMoonBefore(start + 35 * DAY);
  const s0 = Math.floor(sidereal(sunLon(start), start) / 30), s1 = Math.floor(sidereal(sunLon(end), end) / 30);
  return { month: s0, adhika: s0 === s1 };
}
const IST = 5.5 * 3600000;
// The first day of the year on which the lunar month and tithi match at the given local hour in India.
function findHindu(year, month, t, hour, { next = 0 } = {}) {
  const at = (i, h) => Date.UTC(year, 0, 1 + i) - IST + h * 3600000;
  for (const pass of [0, 1]) {
    for (let i = 0; i < 366; i++) {
      const hours = pass ? [hour - 9, hour + 9] : [hour];
      for (const h of hours) {
        const ms = at(i, h);
        if (tithi(ms) !== t) continue;
        const lm = lunarMonth(ms);
        if (lm.month === month && !lm.adhika) return new Date(Date.UTC(year, 0, 1 + i + next, 12));
      }
    }
  }
  return null;
}
// Onam: the day in the solar month of Leo on which the moon is in the star Shravana at sunrise.
function findOnam(year) {
  let hit = null;
  for (let i = 200; i < 290; i++) {
    const ms = Date.UTC(year, 0, 1 + i) - IST + 6.25 * 3600000;
    const sun = sidereal(sunLon(ms), ms), moon = sidereal(moonLon(ms), ms);
    if (sun >= 120 && sun < 150 && moon >= 280 && moon < 293.3334) hit = new Date(Date.UTC(year, 0, 1 + i, 12));
  }
  return hit;
}

const M = { vaishakha: 0, jyeshtha: 1, ashadha: 2, shravana: 3, bhadrapada: 4, ashwin: 5, kartika: 6, margashirsha: 7, pausha: 8, magha: 9, phalguna: 10, chaitra: 11 };
const HINDU = {
  vasant: (y) => findHindu(y, M.magha, 4, 10),
  shivratri: (y) => findHindu(y, M.magha, 28, 24),
  holi: (y) => findHindu(y, M.phalguna, 14, 18.5, { next: 1 }),
  ugadi: (y) => findHindu(y, M.chaitra, 0, 6.25),
  ramnavami: (y) => findHindu(y, M.chaitra, 8, 12),
  buddha: (y) => findHindu(y, M.vaishakha, 14, 6),
  rakhi: (y) => findHindu(y, M.shravana, 14, 6),
  janmashtami: (y) => findHindu(y, M.shravana, 22, 6),
  ganesh: (y) => findHindu(y, M.bhadrapada, 3, 12),
  onam: findOnam,
  navratri: (y) => findHindu(y, M.ashwin, 0, 6.25),
  dussehra: (y) => findHindu(y, M.ashwin, 9, 14.5),
  diwali: (y) => findHindu(y, M.ashwin, 29, 18.5),
  chhath: (y) => findHindu(y, M.kartika, 5, 17.5),
  gurunanak: (y) => findHindu(y, M.kartika, 14, 6.25),
};
const OTHER = {
  lunar: (y) => findIntl('chinese', 1, 1, y, 15, 60),
  lantern: (y) => findIntl('chinese', 1, 15, y, 25, 80),
  dragonboat: (y) => findIntl('chinese', 5, 5, y, 120, 200),
  qixi: (y) => findIntl('chinese', 7, 7, y, 190, 260),
  midautumn: (y) => findIntl('chinese', 8, 15, y, 240, 290),
  ramadan: (y) => findIntl('islamic-umalqura', 9, 1, y),
  eidfitr: (y) => findIntl('islamic-umalqura', 10, 1, y),
  eidadha: (y) => findIntl('islamic-umalqura', 12, 10, y),
  // The Islamic year is shorter than the solar year, so now and then a date comes twice in one year.
  ramadan2: (y) => findIntl('islamic-umalqura', 9, 1, y, 0, 366, 1),
  eidfitr2: (y) => findIntl('islamic-umalqura', 10, 1, y, 0, 366, 1),
  eidadha2: (y) => findIntl('islamic-umalqura', 12, 10, y, 0, 366, 1),
  hanukkah: (y) => findIntl('hebrew', 3, 25, y, 300, 366) || findHebrew(y, 'Kislev', 25),
  rosh: (y) => findHebrew(y, 'Tishri', 1),
  passover: (y) => findHebrew(y, 'Nisan', 15),
  purim: (y) => findHebrew(y, 'Adar II', 14) || findHebrew(y, 'Adar', 14),
  nowruz: (y) => findIntl('persian', 1, 1, y, 70, 90),
};
function findHebrew(year, monthName, day) {
  const fmt = new Intl.DateTimeFormat('en-u-ca-hebrew', { month: 'long', day: 'numeric', timeZone: 'UTC' });
  for (let i = 0; i < 366; i++) {
    const date = new Date(Date.UTC(year, 0, 1 + i, 12));
    if (date.getUTCFullYear() !== year) break;
    const parts = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]));
    if (parts.month === monthName && +parts.day === day) return date;
  }
  return null;
}
OTHER.hanukkah = (y) => findHebrew(y, 'Kislev', 25);

// Dates checked against published calendars, where the rule above lands a day off.
import { FIXES } from './fixes.mjs';

const out = {};
for (const [name, find] of Object.entries({ ...HINDU, ...OTHER })) {
  let row = '';
  for (let y = RANGE[0]; y <= RANGE[1]; y++) {
    const fixed = FIXES[name] && FIXES[name][y];
    const d = fixed ? null : find(y);
    row += fixed || (d ? key(d) : '0000');
  }
  out[name] = row;
}
if (process.argv.includes('--print')) {
  const years = process.argv.slice(3).map(Number);
  for (const [name, row] of Object.entries(out)) {
    console.log(name.padEnd(12), (years.length ? years : [2024, 2025, 2026, 2027, 2028, 2029, 2030]).map((y) => y + ':' + row.slice((y - RANGE[0]) * 4, (y - RANGE[0]) * 4 + 4)).join(' '));
  }
} else {
  const body = `// Made by tools/tables.mjs. Do not edit by hand.\n// Each row holds one date per year, as MMDD, starting from the year START.\nexport const START = ${RANGE[0]};\nexport const END = ${RANGE[1]};\nexport const TABLES = ${JSON.stringify(out, null, 1)};\n`;
  writeFileSync(join(here, '../src/tables.js'), body);
  console.log('src/tables.js written,', Object.keys(out).length, 'festivals,', RANGE.join(' to '));
}
