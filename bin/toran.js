#!/usr/bin/env node
/*! @akshittiwari/toran v0.1.1 | MIT License | https://akshittiwari.cv */
// The command line: ask the calendar a question, or save an ornament or a trim as an SVG file.
import { today, upcoming, dates, findOccasion, allOccasions } from '../src/calendar.js';
import { EFFECTS } from '../src/effects.js';
import { ORNAMENTS, ornament } from '../src/ornaments.js';
import { TRIMS, trimSVG, TRIM_CSS } from '../src/trims.js';

const args = process.argv.slice(2), flags = {}, words = [];
for (let i = 0; i < args.length; i++) {
  if (args[i].startsWith('--')) { const k = args[i].slice(2); flags[k] = args[i + 1] && !args[i + 1].startsWith('--') ? args[++i] : true; }
  else words.push(args[i]);
}
const [cmd = 'help', a, b] = words;
const opts = { region: flags.region || 'world', date: flags.date, kinds: flags.kinds ? (flags.kinds === 'all' ? 'all' : String(flags.kinds).split(',')) : undefined };
const fmt = (d) => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const pad = (s, n) => String(s).padEnd(n);
const out = (s) => process.stdout.write(s + '\n');
const stamp = (d, add = 0) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + add); return `${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, '0')}${String(x.getDate()).padStart(2, '0')}`; };

function yearList(year) {
  const p = { ...opts, date: `${year}-01-01` }, rows = [];
  for (const occ of allOccasions()) {
    if (opts.region !== 'all' && !occ.regions.includes('world') && !occ.regions.includes(opts.region)) continue;
    if (opts.kinds !== 'all' && !(opts.kinds || ['festival', 'day']).includes(occ.kind)) continue;
    for (const w of dates(occ, year, p)) rows.push({ occ, ...w });
  }
  return rows.sort((x, y) => x.day - y.day);
}

const HELP = `toran, decorations that know the calendar

  toran today                      What is on today
  toran next 10                    The next ten occasions
  toran when diwali 2027           When an occasion falls in a year
  toran year 2027                  Every occasion of a year, in order
  toran ics 2027 > festivals.ics   The same year as a calendar file
  toran list effects               Names of the effects, ornaments, trims or occasions
  toran ornament diya > diya.svg   One ornament as an SVG file
  toran trim toran > toran.svg     One trim as an SVG file
  toran json                       The whole calendar as JSON

Options
  --region in      A country code, "world" (the default) or "all"
  --date 2026-11-08
  --kinds festival,day,fun,season  or "all"
  --size 64  --width 1200  --tone light|dark   for the SVG commands`;

try {
  if (cmd === 'today') {
    const list = today(opts);
    out(list.length ? list.map((o) => `${pad(o.name, 34)} ${o.greeting}`).join('\n') : 'Nothing is on today. Try "toran next" to see what is coming.');
  } else if (cmd === 'next') {
    for (const o of upcoming(Number(a) || 8, opts)) out(`${pad(fmt(o.day), 18)} ${pad(o.name, 36)} ${o.daysAway === 0 ? 'today' : `in ${o.daysAway} day${o.daysAway === 1 ? '' : 's'}`}`);
  } else if (cmd === 'when') {
    if (!a) throw new Error('Name an occasion, for example: toran when diwali 2027');
    const occ = findOccasion(a);
    if (!occ) throw new Error(`Toran has no occasion called "${a}". Run "toran list occasions" to see the names.`);
    const year = Number(b) || new Date().getFullYear(), list = dates(occ, year, opts);
    out(list.length ? list.map((w) => `${occ.name}: ${fmt(w.day)}${w.end > w.day || w.start < w.day ? ` (on the page from ${fmt(w.start)} to ${fmt(w.end)})` : ''}`).join('\n') : `${occ.name} does not fall in ${year}, or ${year} is outside the tables Toran carries (2024 to 2040).`);
  } else if (cmd === 'year') {
    for (const r of yearList(Number(a) || new Date().getFullYear())) out(`${pad(fmt(r.day), 18)} ${r.occ.name}`);
  } else if (cmd === 'ics') {
    const year = Number(a) || new Date().getFullYear();
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//toran//calendar//EN', 'CALSCALE:GREGORIAN'];
    for (const r of yearList(year)) lines.push('BEGIN:VEVENT', `UID:${r.occ.id}-${stamp(r.day)}@toran`, `DTSTAMP:${stamp(new Date())}T000000Z`, `DTSTART;VALUE=DATE:${stamp(r.day)}`, `DTEND;VALUE=DATE:${stamp(r.day, 1)}`, `SUMMARY:${r.occ.name.replace(/,/g, '\\,')}`, `DESCRIPTION:${r.occ.about.replace(/,/g, '\\,')}`, 'END:VEVENT');
    lines.push('END:VCALENDAR');
    out(lines.join('\r\n'));
  } else if (cmd === 'list') {
    const sets = { effects: EFFECTS, ornaments: ORNAMENTS, trims: TRIMS, occasions: allOccasions() };
    const set = sets[a];
    if (!set) throw new Error('Choose one of: effects, ornaments, trims, occasions.');
    for (const x of set) if (!flags.group || x.group === flags.group || x.kind === flags.group) out(`${pad(x.id, 26)} ${x.name}`);
    out(`\n${set.length} ${a}`);
  } else if (cmd === 'ornament') {
    if (!a) throw new Error('Name an ornament, for example: toran ornament diya');
    out(ornament(a, { size: Number(flags.size) || 64 }));
  } else if (cmd === 'trim') {
    if (!a) throw new Error('Name a trim, for example: toran trim string-lights');
    const made = trimSVG(a, { width: Number(flags.width) || 1200, tone: flags.tone === 'dark' ? 'dark' : 'light' });
    out(made.svg.replace(/(<svg[^>]*>)/, `$1<style>${TRIM_CSS}</style>`));
  } else if (cmd === 'json') {
    const year = Number(a) || new Date().getFullYear();
    out(JSON.stringify(yearList(year).map((r) => ({ id: r.occ.id, name: r.occ.name, kind: r.occ.kind, regions: r.occ.regions, start: stamp(r.start), day: stamp(r.day), end: stamp(r.end), greeting: r.occ.greeting, palette: r.occ.palette })), null, 2));
  } else out(HELP);
} catch (err) {
  process.stderr.write(err.message + '\n');
  process.exitCode = 1;
}
