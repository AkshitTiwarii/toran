/*! @akshittiwari/toran v0.1.1 | MIT License | https://akshittiwari.cv */
// The trims: garlands, lights and edges that hang on the page itself instead of moving across it.
// Every trim is a function of the width it has to cover, and returns plain SVG, so it also works on a server.
import { ornamentMap, ornamentInner } from './ornaments.js';

const n1 = (v) => Math.round(v * 10) / 10;
const DEG = 180 / Math.PI;
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const between = (r, a, b) => a + r() * (b - a);

// An ornament with its top centre at 0,0, or its middle there when it sits on a wire.
function body(id, size, colors, rot, centred) {
  const o = ornamentMap.get(id);
  if (!o) throw new Error(`Toran has no ornament called "${id}".`);
  return `<g transform="${rot ? `rotate(${n1(rot)}) ` : ''}translate(${n1(-size / 2)} ${centred ? n1(-size / 2) : 0}) scale(${n1((size / 32) * 100) / 100})">${ornamentInner(o, colors)}</g>`;
}
// Anything that hangs from a point and swings there. The inner group is the one a passing pointer pushes.
function hung(x, y, inner, r, { a = 3, len = 0, thread = '#8a8a8a' } = {}) {
  const line = len > 0 ? `<path d="M0 0V${n1(len)}" stroke="${thread}" stroke-width="1" fill="none"/>` : '';
  return `<g transform="translate(${n1(x)} ${n1(y)})"><g class="trn-sw" style="--a:${n1(a)}deg;--t:${n1(between(r, 2.6, 4.4))}s;--d:-${n1(between(r, 0, 4))}s"><g class="trn-pu" data-x="${n1(x)}">${line}${len > 0 ? `<g transform="translate(0 ${n1(len)})">${inner}</g>` : inner}</g></g></g>`;
}

/* ---------- small shapes that are not ornaments ---------- */
const bulb = (c, r) => `<circle cy="11" r="12" fill="${c}" opacity=".2" class="trn-tw" style="--t:${n1(between(r, 1.4, 3.2))}s;--d:-${n1(between(r, 0, 3))}s"/><rect x="-2.6" y="0" width="5.2" height="5" rx="1" fill="#3b3b40"/><path d="M0 4.6c3.4 0 5 2.8 5 5.6a5 5 0 0 1-10 0c0-2.8 1.6-5.6 5-5.6Z" fill="${c}"/><path d="M-2.4 9.4a2.6 2.6 0 0 1 1.6-2.2" stroke="#fff" stroke-width="1" stroke-linecap="round" fill="none" opacity=".7"/>`;
const dot = (c, r) => `<circle r="7" fill="${c}" opacity=".22" class="trn-tw" style="--t:${n1(between(r, 1.2, 3))}s;--d:-${n1(between(r, 0, 3))}s"/><circle r="2.3" fill="${c}"/>`;
const festoon = (c, r) => `<circle cy="13" r="16" fill="${c}" opacity=".18" class="trn-tw" style="--t:${n1(between(r, 2, 4))}s;--d:-${n1(between(r, 0, 3))}s"/><rect x="-3" y="0" width="6" height="6" rx="1.2" fill="#3b3b40"/><circle cy="13" r="7.4" fill="${c}"/><path d="M-3.6 11a4 4 0 0 1 2.6-3" stroke="#fff" stroke-width="1.2" stroke-linecap="round" fill="none" opacity=".75"/>`;
const pennant = (c) => `<path d="M-13 0h26L0 30Z" fill="${c}"/>`;
const flagRect = (c) => `<path d="M-11 0h22v26l-11-7-11 7Z" fill="${c}"/>`;

/* ---------- builders ---------- */
// A wire that sags between posts, with things on it or hanging from it.
function swag(W, o, r, T) {
  const n = Math.max(1, Math.round(W / (o.span || 300))), sw = W / n, top = o.top ?? 4, sag = o.sag ?? 26;
  const yAt = (x) => { const u = (x - Math.floor(x / sw) * sw) / sw; return top + sag * 4 * u * (1 - u); };
  const slope = (x) => { const u = (x - Math.floor(x / sw) * sw) / sw; return Math.atan2(sag * 4 * (1 - 2 * u), sw) * DEG; };
  let wire = '', out = '', deep = 0;
  for (let i = 0; i < n; i++) wire += `M${n1(i * sw)} ${top}Q${n1(i * sw + sw / 2)} ${n1(top + sag * 2)} ${n1((i + 1) * sw)} ${top}`;
  if (o.under) out += o.under({ W, n, sw, yAt, slope, r, T });
  if (o.wire !== false) out += `<path d="${wire}" fill="none" stroke="${o.wireColor || T.ink}" stroke-width="${o.wireWidth || 1.4}" stroke-linecap="round"/>`;
  const per = Math.max(1, Math.floor(sw / o.every));
  let k = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < per; j++, k++) {
    const x = i * sw + ((j + 0.5) * sw) / per, y = yAt(x), it = o.items[k % o.items.length];
    const made = typeof it === 'function' ? it(r, k) : it;
    if (!made) continue;
    const [what, size, opt = {}] = made;
    const len = Array.isArray(opt.len) ? between(r, opt.len[0], opt.len[1]) : opt.len || 0;
    const inner = typeof what === 'function' ? what(r) : body(what, size, opt.c, opt.r, opt.on);
    out += opt.on ? `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(slope(x))})">${inner}</g>` : hung(x, y, opt.follow ? `<g transform="rotate(${n1(slope(x))})">${inner}</g>` : inner, r, { a: opt.a ?? 3, len, thread: T.ink });
    deep = Math.max(deep, y + len + (opt.on ? size / 2 : size));
  }
  if (o.over) out += o.over({ W, n, sw, yAt, slope, r, T });
  return { edge: 'top', height: Math.ceil(Math.max(deep, top + sag, o.minHeight || 0) + 6), body: out };
}
// Single things hanging on threads of different lengths.
function hang(W, o, r, T) {
  const count = Math.max(2, Math.round(W / o.every));
  let out = '', deep = 0;
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) * W) / count + between(r, -0.22, 0.22) * (W / count), it = o.items[Math.floor(r() * o.items.length)];
    const [id, size, opt = {}] = it, s = Array.isArray(size) ? between(r, size[0], size[1]) : size, len = between(r, o.len[0], o.len[1]);
    out += hung(x, 0, body(id, s, Array.isArray(opt.c) ? opt.c[Math.floor(r() * opt.c.length)] : opt.c), r, { a: opt.a ?? 4, len, thread: T.ink });
    deep = Math.max(deep, len + s);
  }
  return { edge: 'top', height: Math.ceil(deep + 6), body: out };
}
// Things standing in a row along the bottom edge.
function row(W, o, r) {
  const count = Math.max(2, Math.round(W / o.every)), H = o.height;
  let out = '';
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.5) * W) / count + between(r, -1, 1) * (o.jitter ?? 0), it = o.items[i % o.items.length];
    const [id, size, opt = {}] = it, s = Array.isArray(size) ? between(r, size[0], size[1]) : size;
    out += `<g transform="translate(${n1(x)} ${n1(H - s - (opt.lift || 0))})"${opt.cls ? ` class="${opt.cls}"` : ''}>${body(id, s, Array.isArray(opt.c) ? opt.c[i % opt.c.length] : opt.c)}</g>`;
  }
  return { edge: 'bottom', height: H, body: (o.under ? o.under(W, H, r) : '') + out };
}
// A cluster drawn in the left corner and mirrored into the right one. Pieces are [ornament, x, y, size, turn, options].
function corner(W, o, r, T) {
  const H = o.height, bottom = o.edge === 'bottom';
  const draw = () => {
    let s = o.draw ? o.draw(r, T, H) : '';
    for (const [id, x, y, size, rot = 0, opt = {}] of o.pieces || []) {
      const inner = `<g transform="translate(${x} ${bottom ? H - y : y}) rotate(${rot})"${opt.op ? ` opacity="${opt.op}"` : ''}>${body(id, size, opt.c, 0, true)}</g>`;
      s += opt.cls ? `<g class="${opt.cls}" style="--t:${n1(between(r, 2.4, 4.6))}s;--d:-${n1(between(r, 0, 4))}s">${inner}</g>` : inner;
    }
    return s;
  };
  let out = '';
  if (o.side !== 'right') out += draw();
  if (o.side !== 'left') out += `<g transform="translate(${n1(W)} 0) scale(-1 1)">${draw()}</g>`;
  return { edge: bottom ? 'bottom' : 'top', height: H, body: out };
}

/* ---------- edges drawn as one shape ---------- */
function icicles(W, r, T) {
  let d = 'M0 -2', hi = '', x = 0;
  while (x < W) { const w = between(r, 9, 24), l = between(r, 12, 58) * (w / 24 + 0.35); d += `Q${n1(x + w * 0.3)} ${n1(l * 0.3)} ${n1(x + w / 2)} ${n1(l)}Q${n1(x + w * 0.7)} ${n1(l * 0.3)} ${n1(x + w)} 1`; if (w > 14) hi += `M${n1(x + w * 0.42)} 3L${n1(x + w * 0.48)} ${n1(l * 0.55)}`; x += w; }
  return { edge: 'top', height: 64, body: `<path d="${d}V-2Z" fill="${T.dark ? '#dcefff' : '#cfe3f6'}" opacity=".94"/><path d="${hi}" stroke="#fff" stroke-width="1.4" stroke-linecap="round" fill="none" opacity=".8"/>` };
}
function snowCap(W, r, T) {
  let d = `M0 -2H${n1(W)}V9`, x = W;
  while (x > 0) { const w = Math.min(x, between(r, 36, 96)), dep = between(r, 6, 20); d += `q${n1(-w / 2)} ${n1(dep)} ${n1(-w)} 0`; x -= w; }
  return { edge: 'top', height: 30, body: `<path d="${d}V-2Z" fill="${T.dark ? '#ffffff' : '#edf3fa'}" stroke="${T.dark ? 'none' : '#cddaea'}" stroke-width="1"/>` };
}
function snowGround(W, r, T) {
  const H = 46; let d = `M0 ${H + 2}V${H - 14}`, x = 0;
  while (x < W) { const w = Math.min(W - x, between(r, 70, 190)), up = between(r, 8, 26); d += `q${n1(w / 2)} ${n1(-up)} ${n1(w)} 0`; x += w; }
  return { edge: 'bottom', height: H, body: `<path d="${d}V${H + 2}Z" fill="${T.dark ? '#ffffff' : '#edf3fa'}" stroke="${T.dark ? 'none' : '#cddaea'}" stroke-width="1"/>` };
}
function drip(W, r, T, o) {
  let d = 'M0 -2V7', x = 0;
  while (x < W) { const gap = between(r, 6, 26), rad = between(r, 4, 9), len = between(r, 4, 46); d += `h${n1(gap)}v${n1(len)}a${n1(rad)} ${n1(rad)} 0 0 0 ${n1(rad * 2)} 0v${n1(-len)}`; x += gap + rad * 2; }
  return { edge: 'top', height: 70, body: `<path d="${d}H${n1(Math.max(W, x))}V-2Z" fill="${(o.colors || {}).a || '#7bd13f'}"/>` };
}
function grass(W, r) {
  const H = 44; const paths = ['', ''];
  for (let x = -4; x < W + 4; x += between(r, 4, 8)) { const h = between(r, 12, 34), lean = between(r, -7, 7), w = between(r, 4, 7); paths[r() < 0.5 ? 0 : 1] += `M${n1(x)} ${H + 1}q${n1(lean * 0.2)} ${n1(-h * 0.6)} ${n1(lean)} ${n1(-h)}q${n1(w - lean * 0.6)} ${n1(h * 0.5)} ${n1(w - lean)} ${n1(h)}Z`; }
  let fl = '';
  for (let x = between(r, 30, 90); x < W - 20; x += between(r, 90, 170)) { const s = between(r, 16, 24), up = between(r, 20, 30); fl += `<path d="M${n1(x)} ${H}V${n1(H - up)}" stroke="#3f9a55" stroke-width="1.6"/><g transform="translate(${n1(x)} ${n1(H - up - s * 0.7)})">${body(r() < 0.5 ? 'daisy' : 'tulip', s, r() < 0.5 ? undefined : { a: '#ffb703' })}</g>`; }
  return { edge: 'bottom', height: H, body: `<path d="${paths[0]}" fill="#3f9a55"/>${fl}<path d="${paths[1]}" fill="#62b96b"/>` };
}
function waves(W) {
  const H = 40, wave = (y, amp) => { let d = `M-120 ${y}`; for (let x = -120; x < W + 120; x += 60) d += `q15 ${-amp} 30 0t30 0`; return `${d}V${H + 2}H-120Z`; };
  return { edge: 'bottom', height: H, body: `<path class="trn-wave" style="--t:9s" d="${wave(14, 7)}" fill="#8fd3ee" opacity=".8"/><path class="trn-wave" style="--t:6s" d="${wave(23, 6)}" fill="#4fb0dc"/>` };
}
function awning(W, r, T, o) {
  const c = o.colors || {}, n = Math.max(2, Math.round(W / 40)), w = W / n; let a = '', b = '';
  for (let i = 0; i < n; i++) { const p = `M${n1(i * w)} -2h${n1(w)}v20a${n1(w / 2)} ${n1(w / 2)} 0 0 1 ${n1(-w)} 0Z`; if (i % 2) b += p; else a += p; }
  return { edge: 'top', height: 18 + Math.ceil(w / 2) + 4, body: `<path d="${a}" fill="${c.a || '#e5484d'}"/><path d="${b}" fill="${c.b || '#fff6ec'}" stroke="${T.dark ? 'none' : '#ecd9c6'}" stroke-width="1"/>` };
}
function clouds(W, r, T) {
  let s = '';
  for (let x = -10; x < W + 30; x += between(r, 26, 44)) s += `<circle cx="${n1(x)}" cy="${n1(between(r, -6, 8))}" r="${n1(between(r, 18, 34))}"/>`;
  return { edge: 'top', height: 44, body: `<g fill="${T.dark ? '#ffffff' : '#eef2f7'}" opacity=".96">${s}</g>` };
}
function tinsel(c) {
  return ({ W, yAt, r }) => { const p = ['', '', '']; for (let x = 0; x < W; x += 2.6) { const y = yAt(x), a = between(r, 0.5, 2.6), l = between(r, 5, 11); p[Math.floor(r() * 3)] += `M${n1(x)} ${n1(y)}l${n1(Math.cos(a) * l)} ${n1(Math.sin(a) * l)}`; } return p.map((d, i) => `<path d="${d}" stroke="${c[i]}" stroke-width="1.3" stroke-linecap="round" fill="none"/>`).join(''); };
}
function needles({ W, yAt, r }) {
  const p = ['', '', '']; const c = ['#1f6b4a', '#2f8f5b', '#17513a'];
  for (let x = 0; x < W; x += 2.2) { const y = yAt(x); for (const dir of [-1, 1]) { const a = between(r, 0.5, 2.6) * dir, l = between(r, 6, 13); p[Math.floor(r() * 3)] += `M${n1(x)} ${n1(y)}l${n1(Math.cos(a) * l)} ${n1(Math.sin(a) * l)}`; } }
  return p.map((d, i) => `<path d="${d}" stroke="${c[i]}" stroke-width="1.5" stroke-linecap="round" fill="none"/>`).join('');
}
function chain(colors) {
  return ({ W, yAt, slope }) => { let s = '', k = 0; for (let x = 6; x < W; x += 15, k++) s += `<ellipse cx="${n1(x)}" cy="${n1(yAt(x))}" rx="10" ry="${k % 2 ? 3.4 : 6.4}" transform="rotate(${n1(slope(x))} ${n1(x)} ${n1(yAt(x))})" fill="none" stroke="${colors[k % colors.length]}" stroke-width="3.6"/>`; return s; };
}
function bows({ n, sw, r }) {
  let s = '';
  for (let i = 0; i <= n; i++) s += `<g transform="translate(${n1(i * sw)} -6)">${body('ribbon', 34, { a: '#d8343c' })}</g>`;
  return s;
}
function web(r, T) {
  const R = 150, ink = T.dark ? '#c9c9d6' : '#8a8a9c', sp = [0, 18, 36, 54, 72, 90].map((a) => a / DEG);
  let d = '';
  for (const a of sp) d += `M0 0L${n1(Math.cos(a) * R)} ${n1(Math.sin(a) * R)}`;
  for (const q of [0.24, 0.45, 0.68, 0.92]) for (let i = 0; i < sp.length - 1; i++) { const a = sp[i], b = sp[i + 1], m = (a + b) / 2, k = R * q; d += `M${n1(Math.cos(a) * k)} ${n1(Math.sin(a) * k)}Q${n1(Math.cos(m) * k * 0.84)} ${n1(Math.sin(m) * k * 0.84)} ${n1(Math.cos(b) * k)} ${n1(Math.sin(b) * k)}`; }
  return `<path d="${d}" stroke="${ink}" stroke-width="1.1" fill="none" stroke-linecap="round"/>` + hung(118, 0, body('spider', 24, T.dark ? { a: '#b9b0cf' } : undefined), r, { a: 5, len: 96, thread: ink });
}
function branch() {
  return '<path d="M-6 26C40 30 86 44 128 74M52 34C66 26 78 12 84 2M92 52C112 46 132 44 150 34M30 30C34 44 36 56 34 70" stroke="#7a4a36" stroke-width="3.2" stroke-linecap="round" fill="none"/>';
}
function strings(r, T, H) {
  const ink = T.dark ? '#b9b9b9' : '#6a6a6a';
  return `<path d="M4 ${H}C20 ${H - 40} 40 ${H - 80} 48 ${H - 123}M4 ${H}C40 ${H - 30} 76 ${H - 50} 98 ${H - 80}M4 ${H}C8 ${H - 70} 10 ${H - 120} 18 ${H - 174}" stroke="${ink}" stroke-width="1" fill="none"/>`;
}
// The strands of flowers that hang down at each end of a toran.
function strands({ W, r, T }) {
  let s = '';
  for (const [x, n] of [[10, 5], [26, 3], [W - 10, 5], [W - 26, 3]]) {
    let inner = '';
    for (let i = 0; i < n; i++) inner += `<g transform="translate(0 ${10 + i * 15})">${body('marigold', 17, i % 2 ? { a: '#f5b942', b: '#ffd23f', c: '#fff0a8' } : undefined, 0, true)}</g>`;
    inner += `<g transform="translate(0 ${n * 15 + 2})">${body('mango-leaf', 26)}</g>`;
    s += hung(x, 5, inner, r, { a: 2.5 });
  }
  return s;
}

/* ---------- the list ---------- */
const BRIGHT = ['#ff4d6d', '#ffb703', '#06d6a0', '#4cc9f0', '#b388ff'];
const WARMS = ['#ffd27a', '#ffc24d', '#ffe2a3'];
const PRIDE = ['#e40303', '#ff8c00', '#ffcf00', '#008026', '#24408e', '#732982'];
const LEAF = [{ a: '#e0522a', b: '#8a3a1a' }, { a: '#d9822b', b: '#8a4b1a' }, { a: '#f2c230', b: '#a8801a' }];
const cyc = (list, make) => list.map(make);
const list = [];
const T = (id, name, group, make) => list.push({ id, name, group, make });
const S = (id, name, group, o) => T(id, name, group, (W, r, t) => swag(W, typeof o === 'function' ? o(t) : o, r, t));
const Hn = (id, name, o) => T(id, name, 'hanging', (W, r, t) => hang(W, typeof o === 'function' ? o(t) : o, r, t));
const R = (id, name, o) => T(id, name, 'rows', (W, r, t) => row(W, o, r, t));
const C = (id, name, o) => T(id, name, 'corners', (W, r, t) => corner(W, typeof o === 'function' ? o(t) : o, r, t));

/* lights */
S('string-lights', 'String lights', 'lights', { every: 30, sag: 24, items: cyc(BRIGHT, (c) => [(r) => bulb(c, r), 16, { a: 4 }]) });
S('fairy-lights', 'Fairy lights', 'lights', { every: 15, sag: 18, span: 240, wireWidth: 0.9, items: cyc(WARMS, (c) => [(r) => dot(c, r), 5, { on: true }]) });
S('festoon-lights', 'Festoon lights', 'lights', { every: 54, sag: 30, span: 360, wireWidth: 2, items: cyc(WARMS, (c) => [(r) => festoon(c, r), 22, { a: 3 }]) });
S('icicle-lights', 'Icicle lights', 'lights', (t) => ({ every: 13, sag: 0, top: 3, span: 400, wireWidth: 1, items: [5, 11, 19, 9, 15, 7, 21, 13].map((len) => [(r) => `<path d="M0 0V${len}" stroke="${t.ink}" stroke-width=".7"/><g transform="translate(0 ${len})">${dot(t.dark ? '#dff1ff' : '#8cc4f0', r)}</g>`, len + 4, { on: true }]) }));
S('lantern-string', 'Lantern string', 'lights', { every: 64, sag: 26, items: [['red-lantern', 34, { len: 3, a: 4 }]] });
S('kandil-string', 'Kandil string', 'lights', { every: 70, sag: 26, items: [{ a: '#e0218a' }, { a: '#ff7a1a' }, { a: '#12a59a' }, { a: '#7b4bd1' }].map((c) => ['kandil', 40, { len: 3, a: 4, c }]) });
S('fanoos-string', 'Fanoos string', 'lights', { every: 62, sag: 26, items: [['fanoos', 36, { len: 4, a: 4 }], ['crescent-star', 24, { len: 10, a: 5 }], ['fanoos', 30, { len: 14, a: 4 }], ['star-5', 16, { len: 8, a: 6, c: { a: '#ffd166' } }]] });
/* garlands */
S('toran', 'Toran', 'garlands', { every: 21, sag: 0, top: 5, span: 4000, minHeight: 112, wireColor: '#c98a1d', wireWidth: 2, over: strands, items: [['marigold', 21, { on: true }], ['mango-leaf', 34, { a: 5 }], ['marigold', 21, { on: true, c: { a: '#f5b942', b: '#ffd23f', c: '#fff0a8' } }], ['mango-leaf', 30, { a: 5 }]] });
S('marigold-garland', 'Marigold garland', 'garlands', { every: 17, sag: 34, span: 260, wire: false, items: [['marigold', 20, { on: true }], ['marigold', 20, { on: true, c: { a: '#f5b942', b: '#ffd23f', c: '#fff0a8' } }]] });
S('mango-leaf-toran', 'Mango leaf toran', 'garlands', { every: 15, sag: 0, top: 4, span: 600, wireColor: '#b8862b', wireWidth: 1.6, items: [['mango-leaf', 36, { a: 5 }], ['mango-leaf', 30, { a: 5, c: { a: '#4caf62', b: '#a8e0a0' } }]] });
S('bunting', 'Bunting', 'garlands', { every: 30, sag: 26, items: cyc(BRIGHT, (c) => [() => pennant(c), 30, { a: 3, follow: true }]) });
S('bunting-tricolor', 'Tricolour bunting', 'garlands', (t) => ({ every: 30, sag: 26, items: cyc(['#ff9933', t.dark ? '#ffffff' : '#e9edf3', '#138808'], (c) => [() => pennant(c), 30, { a: 3, follow: true }]) }));
S('bunting-rainbow', 'Rainbow bunting', 'garlands', { every: 26, sag: 26, items: cyc(PRIDE, (c) => [() => flagRect(c), 26, { a: 3, follow: true }]) });
S('papel-picado', 'Papel picado', 'garlands', { every: 40, sag: 18, items: cyc(['#e0218a', '#ff7a1a', '#12a59a', '#7b4bd1', '#ffb703', '#3fb950'], (a) => ['papel-picado', 38, { a: 3, c: { a } }]) });
S('pine-garland', 'Pine garland', 'garlands', { every: 74, sag: 34, span: 300, wire: false, under: needles, over: bows, items: [['bauble', 22, { len: 6, a: 5 }], ['bauble', 20, { len: 6, a: 5, c: { a: '#f5b942', b: '#c98a1d' } }], ['bauble', 22, { len: 6, a: 5, c: { a: '#2f8f5b', b: '#f5b942' } }]] });
S('tinsel', 'Tinsel', 'garlands', { every: 9999, sag: 30, span: 280, wire: false, under: tinsel(['#f5b942', '#ffe9a8', '#d9a520']), items: [null] });
S('tinsel-silver', 'Silver tinsel', 'garlands', { every: 9999, sag: 30, span: 280, wire: false, under: tinsel(['#b8c4d6', '#e6edf7', '#8fa0b8']), items: [null] });
S('paper-chain', 'Paper chain', 'garlands', { every: 9999, sag: 30, span: 280, wire: false, under: chain(BRIGHT), items: [null] });
S('heart-garland', 'Heart garland', 'garlands', { every: 36, sag: 24, items: [['heart', 24, { len: 2, a: 5 }], ['heart', 18, { len: 8, a: 6, c: { a: '#ff8fab' } }], ['heart', 22, { len: 4, a: 5, c: { a: '#e5383b' } }]] });
S('star-garland', 'Star garland', 'garlands', { every: 38, sag: 24, items: [['star-5', 24, { len: 3, a: 6 }], ['star-5', 16, { len: 12, a: 7, c: { a: '#ffd166' } }]] });
S('snowflake-garland', 'Snowflake garland', 'garlands', (t) => ({ every: 40, sag: 22, items: ['snowflake-star', 'snowflake-fern', 'snowflake-plate', 'snowflake-lace'].map((id, i) => [id, i % 2 ? 22 : 30, { len: i % 2 ? 14 : 4, a: 6, c: { a: t.dark ? '#e6f4ff' : '#8fb8dd' } }]) }));
S('pumpkin-string', 'Pumpkin string', 'garlands', (t) => ({ every: 58, sag: 24, items: [['jack-o-lantern', 34, { len: 2, a: 4 }], ['bat', 28, { len: 10, a: 6, c: t.dark ? { a: '#8573ab' } : undefined }], ['pumpkin', 30, { len: 4, a: 4 }], ['ghost', 28, { len: 8, a: 6, c: t.dark ? undefined : { a: '#e9e6f2' } }]] }));
S('ghost-garland', 'Ghost garland', 'garlands', (t) => ({ every: 44, sag: 24, items: [['ghost', 30, { len: 3, a: 7, c: t.dark ? undefined : { a: '#e9e6f2' } }], ['ghost', 24, { len: 12, a: 8, c: t.dark ? undefined : { a: '#e9e6f2' } }]] }));
S('egg-garland', 'Egg garland', 'garlands', { every: 40, sag: 24, items: [['egg-zigzag', 26, { len: 4, a: 5 }], ['egg-dots', 26, { len: 9, a: 5 }], ['egg-bands', 26, { len: 4, a: 5 }], ['chick', 26, { len: 9, a: 5 }]] });
S('shamrock-garland', 'Shamrock garland', 'garlands', { every: 36, sag: 24, items: [['shamrock', 26, { len: 3, a: 6 }], ['shamrock', 20, { len: 10, a: 7, c: { a: '#57c26f' } }]] });
S('sakura-garland', 'Blossom garland', 'garlands', { every: 22, sag: 30, span: 280, wireColor: '#7a4a36', wireWidth: 2.2, items: [['sakura', 24, { on: true }], ['sakura', 16, { on: true }], null, ['blossom', 18, { on: true, c: { a: '#ffc2da', b: '#ffd23f' } }]] });
S('leaf-garland', 'Autumn leaf garland', 'garlands', { every: 32, sag: 26, items: [['maple-leaf', 28, { len: 2, a: 7, c: LEAF[0] }], ['oak-leaf', 26, { len: 8, a: 7, c: LEAF[1] }], ['ginkgo-leaf', 26, { len: 3, a: 7, c: LEAF[2] }], ['acorn', 20, { len: 10, a: 6 }]] });
S('dreidel-garland', 'Dreidel garland', 'garlands', { every: 52, sag: 24, items: [['dreidel', 28, { len: 4, a: 6 }], ['star-5', 18, { len: 12, a: 7, c: { a: '#f5b942' } }]] });
S('flag-garland', 'Pennant garland', 'garlands', { every: 34, sag: 24, items: cyc(['#12a59a', '#ffb703', '#e0218a', '#7b4bd1'], (a) => ['pennant', 30, { a: 3, c: { a } }]) });
/* hanging */
Hn('hanging-stars', 'Hanging stars', { every: 90, len: [20, 120], items: [['star-5', [18, 34], { a: 6 }], ['sparkle', [16, 26], { a: 7, c: { a: '#ffd166' } }]] });
Hn('hanging-baubles', 'Hanging baubles', { every: 100, len: [16, 110], items: [['bauble', [24, 36], { c: [undefined, { a: '#f5b942', b: '#c98a1d' }, { a: '#2f8f5b', b: '#f5b942' }, { a: '#3f6fb5', b: '#f5b942' }] }]] });
Hn('hanging-snowflakes', 'Hanging snowflakes', (t) => ({ every: 86, len: [14, 130], items: ['snowflake-star', 'snowflake-fern', 'snowflake-plate', 'snowflake-crown', 'snowflake-lace'].map((id) => [id, [18, 38], { a: 6, c: { a: t.dark ? '#e6f4ff' : '#8fb8dd' } }]) }));
Hn('hanging-lanterns', 'Hanging lanterns', { every: 130, len: [10, 90], items: [['red-lantern', [34, 52]]] });
Hn('hanging-kandils', 'Hanging kandils', { every: 140, len: [10, 80], items: [['kandil', [40, 60], { c: [{ a: '#e0218a' }, { a: '#ff7a1a' }, { a: '#12a59a' }, { a: '#7b4bd1' }] }]] });
Hn('hanging-bells', 'Hanging bells', { every: 120, len: [14, 90], items: [['bell', [26, 40], { a: 7 }]] });
Hn('hanging-hearts', 'Hanging hearts', { every: 84, len: [16, 130], items: [['heart', [16, 32], { a: 6, c: [undefined, { a: '#ff8fab' }, { a: '#e5383b' }] }]] });
Hn('hanging-moons', 'Hanging moons', { every: 100, len: [16, 120], items: [['crescent', [26, 40], { a: 5 }], ['star-5', [14, 22], { a: 7, c: { a: '#ffd166' } }], ['fanoos', [30, 42], { a: 4 }], ['star-5', [12, 18], { a: 7, c: { a: '#ffe9a8' } }]] });
Hn('hanging-chimes', 'Wishes and chimes', { every: 96, len: [10, 70], items: [['wind-chime', [32, 44], { a: 5 }], ['tanzaku', [30, 42], { a: 8, c: [undefined, { a: '#d6ecff', b: '#3f6fb5', c: '#2f8f5b' }, { a: '#fff1c1', b: '#e8721c', c: '#2f8f5b' }] }]] });
Hn('hanging-spiders', 'Hanging spiders', (t) => ({ every: 150, len: [30, 150], items: [['spider', [20, 30], { a: 5, c: t.dark ? { a: '#b9b0cf' } : undefined }]] }));
Hn('hanging-crackers', 'Cracker strings', { every: 170, len: [6, 30], items: [['cracker-string', [46, 64], { a: 4 }]] });
Hn('hanging-ornaments', 'Christmas ornaments', { every: 96, len: [14, 110], items: [['bauble', [24, 34]], ['bell', [24, 32], { a: 6 }], ['candy-cane', [24, 32], { a: 6 }], ['star-5', [20, 28], { a: 6 }], ['gingerbread', [26, 32], { a: 6 }]] });
/* edges */
T('icicles', 'Icicles', 'edges', (W, r, t) => icicles(W, r, t));
T('snow-cap', 'Snow on the ledge', 'edges', (W, r, t) => snowCap(W, r, t));
T('snow-ground', 'Snow on the ground', 'edges', (W, r, t) => snowGround(W, r, t));
T('drip', 'Slime drip', 'edges', (W, r, t, o) => drip(W, r, t, o));
T('grass', 'Grass and flowers', 'edges', (W, r) => grass(W, r));
T('waves', 'Waves', 'edges', (W) => waves(W));
T('awning', 'Striped awning', 'edges', (W, r, t, o) => awning(W, r, t, o));
T('cloud-bank', 'Cloud bank', 'edges', (W, r, t) => clouds(W, r, t));
/* rows */
R('diya-row', 'Row of diyas', { every: 62, height: 40, items: [['diya', 32]] });
R('candle-row', 'Row of candles', { every: 54, height: 46, items: [['candle', 38], ['candle', 30]] });
R('pumpkin-row', 'Pumpkin patch', { every: 78, height: 46, jitter: 10, items: [['jack-o-lantern', 40], ['pumpkin', 32], ['pumpkin', 38, { c: [{ a: '#e9a23b', b: '#f2c230', c: '#4d8a3a' }] }]] });
R('tulip-row', 'Tulip bed', { every: 34, height: 44, jitter: 4, items: [['tulip', [30, 40], { c: [undefined, { a: '#ffb703', b: '#4caf62' }, { a: '#ff5c7a', b: '#4caf62' }, { a: '#b388ff', b: '#4caf62' }] }]] });
R('rangoli-border', 'Rangoli border', { every: 46, height: 40, items: [['rangoli-sun', 34], ['rangoli-star', 22, { lift: 6 }], ['rangoli-lotus', 34], ['rangoli-star', 22, { lift: 6 }]] });
R('gift-row', 'Gifts under the tree', { every: 70, height: 56, jitter: 8, items: [['gift', 30], ['tree', 52], ['gift', 26, { c: [{ a: '#2f8f5b', b: '#f5b942', c: '#1f6b4a' }] }], ['gift', 34, { c: [{ a: '#3f6fb5', b: '#ffffff', c: '#2b528c' }] }]] });
R('mushroom-row', 'Forest floor', { every: 58, height: 40, jitter: 12, items: [['mushroom', [22, 34]], ['acorn', 18], ['fall-leaf', 24, { c: LEAF }], ['mushroom', [18, 26]]] });
/* corners */
C('cobweb-corners', 'Cobweb corners', { height: 160, draw: web });
C('holly-corners', 'Holly corners', { height: 110, pieces: [['holly', 40, 38, 62, -20], ['holly', 92, 26, 44, 30], ['holly', 24, 88, 44, -70]] });
C('mistletoe-corners', 'Mistletoe corners', { height: 100, pieces: [['mistletoe', 44, 40, 70, -30], ['ribbon', 22, 20, 34, -40, { c: { a: '#d8343c' } }]] });
C('rangoli-corners', 'Rangoli corners', { height: 130, edge: 'bottom', pieces: [['rangoli-lotus', 0, 0, 250]] });
C('pookalam-corners', 'Pookalam corners', { height: 130, edge: 'bottom', pieces: [['pookalam', 0, 0, 250]] });
C('sakura-corners', 'Blossom branches', { height: 110, draw: branch, pieces: [['sakura', 30, 28, 26], ['sakura', 62, 38, 22, 20], ['sakura', 84, 6, 24, 40], ['sakura', 100, 56, 28, 10], ['sakura', 128, 76, 22], ['sakura', 150, 34, 26, 60], ['sakura', 34, 68, 22, 30], ['blossom', 118, 46, 16, 0, { c: { a: '#ffc2da', b: '#ffd23f' } }], ['sakura-petal', 70, 84, 14, 40], ['sakura-petal', 142, 96, 12, 120]] });
C('leaf-corners', 'Leaf piles', { height: 90, edge: 'bottom', pieces: [['maple-leaf', 26, 22, 56, -20, { c: LEAF[0] }], ['oak-leaf', 70, 16, 46, 40, { c: LEAF[1] }], ['ginkgo-leaf', 108, 12, 38, -30, { c: LEAF[2] }], ['fall-leaf', 46, 46, 40, 80, { c: LEAF[1] }], ['maple-leaf', 142, 8, 30, 60, { c: LEAF[2] }], ['acorn', 92, 34, 22, 20], ['oak-leaf', 12, 60, 34, 120, { c: LEAF[0] }]] });
C('snowflake-corners', 'Snowflake corners', (t) => { const c = { a: t.dark ? '#e6f4ff' : '#8fb8dd' }; return { height: 150, pieces: [['snowflake-fern', 44, 42, 72, 0, { c, cls: 'trn-tw' }], ['snowflake-star', 112, 30, 40, 20, { c, op: 0.8 }], ['snowflake-plate', 28, 112, 38, 10, { c, op: 0.8 }], ['snowflake-lace', 96, 90, 30, 0, { c, op: 0.6, cls: 'trn-tw' }], ['snowflake-crown', 160, 18, 24, 0, { c, op: 0.55 }], ['snowflake-bold', 16, 160, 20, 0, { c, op: 0.5 }]] }; });
C('marigold-corners', 'Marigold corners', { height: 120, pieces: [['mango-leaf', 70, 20, 50, -70], ['mango-leaf', 24, 70, 50, 0], ['mango-leaf', 60, 58, 46, -35], ['marigold', 26, 24, 50], ['marigold', 68, 14, 34, 0, { c: { a: '#f5b942', b: '#ffd23f', c: '#fff0a8' } }], ['marigold', 14, 66, 34, 0, { c: { a: '#f5b942', b: '#ffd23f', c: '#fff0a8' } }], ['marigold', 104, 10, 26], ['marigold', 10, 100, 26]] });
C('balloon-corners', 'Balloon bunches', { height: 220, edge: 'bottom', draw: strings, pieces: [['balloon', 48, 150, 56, 0, { cls: 'trn-bob' }], ['balloon', 98, 104, 50, 0, { c: { a: '#ffb703' }, cls: 'trn-bob' }], ['balloon', 18, 196, 46, 0, { c: { a: '#4cc9f0' }, cls: 'trn-bob' }]] });
C('sun-corner', 'Sun in the corner', { height: 120, side: 'right', pieces: [['sun', 0, 0, 210, 0, { cls: 'trn-spin' }]] });
C('moon-corner', 'Moon and stars', { height: 150, side: 'right', pieces: [['crescent', 84, 70, 84, 0], ['star-5', 150, 34, 18, 0, { cls: 'trn-tw', c: { a: '#ffe9a8' } }], ['star-5', 36, 30, 14, 0, { cls: 'trn-tw', c: { a: '#ffe9a8' } }], ['sparkle', 150, 112, 20, 0, { cls: 'trn-tw' }], ['sparkle', 26, 118, 14, 0, { cls: 'trn-tw' }]] });

export const TRIMS = list.map(({ id, name, group }) => ({ id, name, group }));
export const trimMap = new Map(list.map((x) => [x.id, x]));

// A trim as an SVG string. Options: width in pixels, tone of the page behind it, scale, colors and seed.
export function trimSVG(id, { width = 1200, tone = 'light', scale = 1, colors, seed } = {}) {
  const def = trimMap.get(id);
  if (!def) throw new Error(`Toran has no trim called "${id}".`);
  const W = Math.max(40, width / scale), dark = tone === 'dark';
  const made = def.make(W, rng(seed ?? hash(id)), { dark, ink: dark ? '#9c9ca6' : '#55555c' }, { colors });
  const H = made.height;
  return { edge: made.edge, width, height: Math.ceil(H * scale), svg: `<svg xmlns="http://www.w3.org/2000/svg" class="toran-trim" viewBox="0 0 ${n1(W)} ${H}" width="${n1(width)}" height="${Math.ceil(H * scale)}" overflow="visible" aria-hidden="true" focusable="false">${made.body}</svg>` };
}

// The motion for trims. It is plain CSS, so a page that renders trims on the server only needs this once.
export const TRIM_CSS = `.toran-trim{display:block;overflow:visible;pointer-events:none}
.trn-sw{transform-origin:0 0;animation:trn-sw var(--t,3.2s) ease-in-out var(--d,0s) infinite alternate}
@keyframes trn-sw{from{transform:rotate(calc(var(--a,3deg)*-1))}to{transform:rotate(var(--a,3deg))}}
.trn-pu{transform-origin:0 0}
.trn-pu.trn-go{animation:trn-pu 2.1s cubic-bezier(.2,.7,.3,1) 1}
@keyframes trn-pu{0%{transform:rotate(0)}12%{transform:rotate(var(--p,16deg))}32%{transform:rotate(calc(var(--p,16deg)*-.62))}52%{transform:rotate(calc(var(--p,16deg)*.36))}70%{transform:rotate(calc(var(--p,16deg)*-.18))}86%{transform:rotate(calc(var(--p,16deg)*.07))}100%{transform:rotate(0)}}
.trn-tw{animation:trn-tw var(--t,2.4s) ease-in-out var(--d,0s) infinite alternate}
@keyframes trn-tw{from{opacity:.3}to{opacity:1}}
.trn-flame{transform-box:fill-box;transform-origin:50% 100%;animation:trn-fl .8s ease-in-out infinite alternate}
@keyframes trn-fl{from{transform:scale(1,.9) skewX(-4deg)}to{transform:scale(.92,1.1) skewX(4deg)}}
.trn-glow{animation:trn-tw 1.5s ease-in-out infinite alternate}
.trn-bob{animation:trn-bob var(--t,3s) ease-in-out var(--d,0s) infinite alternate}
@keyframes trn-bob{from{transform:translateY(0)}to{transform:translateY(-7px)}}
.trn-spin{transform-box:fill-box;transform-origin:center;animation:trn-spin 90s linear infinite}
@keyframes trn-spin{to{transform:rotate(360deg)}}
.trn-wave{animation:trn-wave var(--t,7s) linear infinite}
@keyframes trn-wave{to{transform:translateX(-120px)}}
@media (prefers-reduced-motion:reduce){.trn-sw,.trn-pu,.trn-tw,.trn-flame,.trn-glow,.trn-bob,.trn-spin,.trn-wave{animation:none!important}}`;
