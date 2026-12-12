import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EFFECTS, effectMap } from '../src/effects.js';
import { ORNAMENTS, ornament, ornamentMap } from '../src/ornaments.js';
import { TRIMS, trimSVG, trimMap } from '../src/trims.js';
import { OCCASIONS } from '../src/occasions.js';
import { easter, orthodoxEaster, resolve, parts, toDayNumber, windows } from '../src/dates.js';
import { today, upcoming, when, dates, define, undefine } from '../src/calendar.js';
import { Stage, moonPhase } from '../src/engine.js';
import { sortScene } from '../src/runtime.js';

const md = (n) => { const p = parts(n); return `${p.m}/${p.d}`; };
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

test('the library has between 200 and 400 pieces and no name is used twice', () => {
  const total = EFFECTS.length + ORNAMENTS.length + TRIMS.length;
  assert.ok(total >= 300 && total <= 400, `pieces: ${total}`);
  for (const [label, list] of [['effect', EFFECTS], ['ornament', ORNAMENTS], ['trim', TRIMS], ['occasion', OCCASIONS]]) {
    assert.equal(new Set(list.map((x) => x.id)).size, list.length, `a ${label} name repeats`);
    for (const x of list) assert.match(x.id, /^[a-z0-9-]+$/, `${label} ${x.id}`);
  }
  for (const e of EFFECTS) assert.ok(!trimMap.has(e.id), `${e.id} is both an effect and a trim`);
});

test('every occasion points at effects and trims that exist, and has words to show', () => {
  for (const o of OCCASIONS) {
    for (const f of o.fx) assert.ok(effectMap.has(typeof f === 'string' ? f : f[0]), `${o.id} uses a missing effect`);
    for (const t of o.trims) assert.ok(trimMap.has(t), `${o.id} uses a missing trim`);
    assert.ok(o.fx.length + o.trims.length > 0, `${o.id} shows nothing`);
    assert.ok(ornamentMap.has(o.icon), `${o.id} has no icon`);
    assert.ok(o.greeting && o.about && o.palette.length >= 3, `${o.id} is missing words or colours`);
    assert.ok(!/\u2014/.test(o.name + o.greeting + o.about), `${o.id} has a long dash`);
  }
});

test('every sprite an effect names is a real ornament', () => {
  const names = (v, out = []) => { if (Array.isArray(v)) v.forEach((x) => names(x, out)); else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (k === 'sprites') out.push(...x); else names(x, out); } return out; };
  for (const e of EFFECTS) for (const id of names(e)) assert.ok(ornamentMap.has(id), `${e.id} names the missing ornament ${id}`);
});

test('Easter and the fixed rules', () => {
  assert.equal(md(easter(2024)), '3/31');
  assert.equal(md(easter(2025)), '4/20');
  assert.equal(md(easter(2026)), '4/5');
  assert.equal(md(easter(2027)), '3/28');
  assert.equal(md(orthodoxEaster(2026)), '4/12');
  assert.equal(md(orthodoxEaster(2027)), '5/2');
  assert.equal(md(resolve('nth:11:4:4', 2026)[0]), '11/26');
  assert.equal(md(resolve('last:3:6', 2026)[0]), '3/28');
  assert.equal(md(resolve('yearday:256', 2026)[0]), '9/13');
  assert.equal(md(resolve('yearday:256', 2028)[0]), '9/12');
  assert.equal(resolve('leap', 2027).length, 0);
  assert.equal(md(resolve('leap', 2028)[0]), '2/29');
  assert.deepEqual(resolve('fri13', 2026).map(md), ['2/13', '3/13', '11/13']);
  assert.throws(() => resolve('nonsense', 2026));
});

test('festival dates that are known from published calendars', () => {
  const day = (id, y) => iso(when(id, y).day);
  assert.equal(day('diwali', 2024), '2024-10-31');
  assert.equal(day('diwali', 2025), '2025-10-20');
  assert.equal(day('diwali', 2026), '2026-11-08');
  assert.equal(day('diwali', 2027), '2027-10-29');
  assert.equal(day('holi', 2025), '2025-03-14');
  assert.equal(day('holi', 2026), '2026-03-04');
  assert.equal(day('holi', 2027), '2027-03-22');
  assert.equal(day('lunar-new-year', 2025), '2025-01-29');
  assert.equal(day('lunar-new-year', 2026), '2026-02-17');
  assert.equal(day('lunar-new-year', 2027), '2027-02-06');
  assert.equal(day('eid-al-fitr', 2026), '2026-03-20');
  assert.equal(day('hanukkah', 2026), '2026-12-05');
  assert.equal(day('ganesh-chaturthi', 2027), '2027-09-04');
  assert.equal(day('thanksgiving', 2027), '2027-11-25');
  assert.equal(when('diwali', 2050), null);
  assert.equal(dates('eid-al-fitr', 2033).length, 2);
});

test('every occasion resolves in every year the tables cover', () => {
  for (const o of OCCASIONS) for (let y = 2024; y <= 2040; y++) {
    const w = windows(o, y);
    if (o.rule !== 'leap' && !o.rule.startsWith('table:')) assert.ok(w.length >= 1, `${o.id} ${y}`);
    for (const x of w) assert.ok(x.start <= x.day && x.day <= x.end, `${o.id} ${y}`);
  }
});

test('today picks by date, region and kind', () => {
  assert.equal(today({ date: '2026-11-08', region: 'in' })[0].id, 'diwali');
  assert.ok(!today({ date: '2026-11-08', region: 'us' }).some((o) => o.id === 'diwali'));
  assert.ok(today({ date: '2026-11-08', region: 'all' }).some((o) => o.id === 'diwali'));
  assert.ok(today({ date: '2026-11-08', region: 'us', occasions: ['diwali'] }).some((o) => o.id === 'diwali'));
  assert.equal(today({ date: '2026-12-25', region: 'world' })[0].id, 'christmas');
  assert.equal(today({ date: '2026-10-31', region: 'us' })[0].id, 'halloween');
  assert.ok(!today({ date: '2026-03-14', region: 'world' }).some((o) => o.id === 'pi-day'));
  assert.ok(today({ date: '2026-03-14', region: 'world', kinds: 'all' }).some((o) => o.id === 'pi-day'));
  assert.ok(today({ date: '2026-07-10', region: 'au', kinds: ['season'] }).some((o) => o.id === 'winter'));
  assert.ok(today({ date: '2026-07-10', region: 'in', kinds: ['season'] }).some((o) => o.id === 'summer'));
  assert.deepEqual(today({ date: '2026-12-25', exclude: ['christmas'], only: ['christmas'] }), []);
});

test('upcoming is in order and starts today', () => {
  const list = upcoming(12, { date: '2026-12-12', region: 'in' });
  assert.equal(list.length, 12);
  assert.equal(list[0].id, 'christmas');
  for (let i = 1; i < list.length; i++) assert.ok(list[i].daysAway >= list[i - 1].daysAway);
  assert.equal(upcoming(1, { date: '2026-12-25', region: 'world' })[0].daysAway, 0);
});

test('an occasion of your own joins the calendar', () => {
  define({ id: 'launch-day', name: 'Launch day', rule: '0907', fx: ['confetti'], trims: ['bunting'], greeting: 'We are live' });
  assert.equal(today({ date: '2027-09-07', region: 'world' })[0].id, 'launch-day');
  assert.ok(undefine('launch-day'));
  assert.ok(!today({ date: '2027-09-07', region: 'world' }).some((o) => o.id === 'launch-day'));
  assert.throws(() => define({ id: 'broken', rule: 'whenever' }));
});

test('ornaments and trims come out as tidy SVG', () => {
  for (const o of ORNAMENTS) {
    const svg = ornament(o.id, { size: 24 });
    assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>') && !svg.includes('NaN') && !svg.includes('undefined'), o.id);
  }
  for (const t of TRIMS) for (const tone of ['light', 'dark']) for (const width of [360, 1280]) {
    const made = trimSVG(t.id, { width, tone, scale: width < 500 ? 0.7 : 1 });
    assert.ok(made.height > 0 && made.height < 420, `${t.id} height ${made.height}`);
    assert.ok(['top', 'bottom'].includes(made.edge), t.id);
    assert.ok(!made.svg.includes('NaN') && !made.svg.includes('undefined'), t.id);
    assert.equal(trimSVG(t.id, { width, tone }).svg, trimSVG(t.id, { width, tone }).svg, `${t.id} changes between renders`);
  }
  assert.ok(!ornament('diya', { colors: { a: '"><script>' } }).includes('<script'));
  assert.throws(() => ornament('nope'));
  assert.throws(() => trimSVG('nope'));
});

test('a scene sorts names into effects and trims', () => {
  const s = sortScene(['snow', 'string-lights', ['fireworks', { rate: 2 }]]);
  assert.equal(s.effects.length, 2);
  assert.deepEqual(s.trims, ['string-lights']);
  assert.equal(s.effects[1].rate, 2);
  assert.equal(sortScene('snow').effects[0].id, 'snow');
  assert.throws(() => sortScene(['no-such-thing']));
  const over = sortScene([['snow', { colors: ['#f00'] }]]).effects[0];
  assert.ok(!over.light || !over.light.colors, 'a colour you set should also win on pale pages');
});

// A canvas that accepts every call, so the engine can run without a browser.
function fakeCanvas() {
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 8 }) : k === 'getImageData' ? () => ({ data: [0, 0, 0, 0] }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
  return { width: 0, height: 0, getContext: () => ctx };
}
globalThis.Path2D = globalThis.Path2D || class { constructor() {} };

test('every effect runs for five seconds in both tones and then drains', () => {
  const late = [];
  for (const tone of ['dark', 'light']) for (const def of EFFECTS) {
    const stage = new Stage({ canvas: fakeCanvas(), makeCanvas: fakeCanvas, width: 900, height: 600, tone });
    stage.add(def);
    stage.move(200, 200);
    for (let i = 0; i < 300; i++) { stage.step(1 / 60); if (i === 30) stage.click(300, 300); if (i % 7 === 0) stage.move(200 + i, 220); }
    stage.resize(500, 800);
    stage.draining = true;
    let frames = 0;
    while (!stage.empty && frames < 30 * 12) { stage.step(1 / 30); frames++; }
    if (!stage.empty) late.push(`${def.id} (${tone})`);
  }
  assert.deepEqual(late, [], 'these effects are still on screen twelve seconds after a stop');
});

test('the moon is full and new on the right nights', () => {
  const full = moonPhase(new Date(Date.UTC(2026, 10, 24, 14)));
  assert.ok(full.lit > 0.97, `lit ${full.lit}`);
  assert.equal(full.name, 'Full moon');
  assert.ok(moonPhase(new Date(Date.UTC(2026, 10, 9, 7))).lit < 0.03);
});
