/*! @akshittiwari/toran v0.1.1 | MIT License | https://akshittiwari.cv */
// The ornaments: small drawings that the effects scatter, hang and line up.
// Every ornament is drawn in a 32 by 32 box and is made of layers. A layer is
//   [slot, path]                          a filled shape
//   [slot, path, width]                   a stroked line with round ends
//   [slot, path, width, opacity, dash]    the same, with the optional extras
// A slot is a letter that names one of the ornament's colours, so any ornament can be recoloured.
// The slot "f" is a flame: trims make it flicker.

const n2 = (v) => Math.round(v * 100) / 100;
const rad = Math.PI / 180;

/* ---------- small geometry helpers, each returns path data ---------- */
export const circ = (cx, cy, r) => `M${n2(cx - r)} ${n2(cy)}a${r} ${r} 0 1 0 ${n2(2 * r)} 0a${r} ${r} 0 1 0 ${n2(-2 * r)} 0Z`;
const hole = (cx, cy, r) => `M${n2(cx - r)} ${n2(cy)}a${r} ${r} 0 1 1 ${n2(2 * r)} 0a${r} ${r} 0 1 1 ${n2(-2 * r)} 0Z`;
const ell = (cx, cy, rx, ry) => `M${n2(cx - rx)} ${n2(cy)}a${rx} ${ry} 0 1 0 ${n2(2 * rx)} 0a${rx} ${ry} 0 1 0 ${n2(-2 * rx)} 0Z`;
const rr = (x, y, w, h, r = 0) => r
  ? `M${n2(x + r)} ${n2(y)}h${n2(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${n2(h - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${r}h${n2(2 * r - w)}a${r} ${r} 0 0 1 ${-r} ${-r}v${n2(2 * r - h)}a${r} ${r} 0 0 1 ${r} ${-r}Z`
  : `M${n2(x)} ${n2(y)}h${n2(w)}v${n2(h)}h${n2(-w)}Z`;
const poly = (pts) => 'M' + pts.map((p) => n2(p[0]) + ' ' + n2(p[1])).join('L') + 'Z';
const at = (cx, cy, r, deg) => [cx + r * Math.cos(deg * rad), cy + r * Math.sin(deg * rad)];
const star = (cx, cy, n, R, r, rot = -90) => poly(Array.from({ length: n * 2 }, (_, i) => at(cx, cy, i % 2 ? r : R, rot + (i * 180) / n)));
// A pointed leaf or petal that starts at (x, y) and grows len units towards the angle rot.
const leaf = (x, y, len, wid, rot) => {
  const tip = at(x, y, len, rot), mid = at(x, y, len * 0.5, rot);
  const a = at(mid[0], mid[1], wid, rot + 90), b = at(mid[0], mid[1], wid, rot - 90);
  return `M${n2(x)} ${n2(y)}Q${n2(a[0])} ${n2(a[1])} ${n2(tip[0])} ${n2(tip[1])}Q${n2(b[0])} ${n2(b[1])} ${n2(x)} ${n2(y)}Z`;
};
// A rounded petal: wide near the tip, narrow at the base.
const petal = (x, y, len, wid, rot) => {
  const tip = at(x, y, len, rot), far = at(x, y, len * 0.72, rot);
  const a = at(far[0], far[1], wid, rot + 90), b = at(far[0], far[1], wid, rot - 90);
  const a2 = at(tip[0], tip[1], wid * 0.7, rot + 90), b2 = at(tip[0], tip[1], wid * 0.7, rot - 90);
  return `M${n2(x)} ${n2(y)}Q${n2(a[0])} ${n2(a[1])} ${n2(a2[0])} ${n2(a2[1])}Q${n2(tip[0] + (tip[0] - x) * 0.12)} ${n2(tip[1] + (tip[1] - y) * 0.12)} ${n2(b2[0])} ${n2(b2[1])}Q${n2(b[0])} ${n2(b[1])} ${n2(x)} ${n2(y)}Z`;
};
const ringOf = (fn, cx, cy, n, rot0, ...args) => Array.from({ length: n }, (_, i) => fn(cx, cy, ...args, rot0 + (i * 360) / n)).join('');
const dots = (cx, cy, n, dist, r, rot0 = 0) => Array.from({ length: n }, (_, i) => circ(...at(cx, cy, dist, rot0 + (i * 360) / n), r)).join('');
const heart = (cx, cy, s, rot = 0) => {
  const pts = [[0, 1], [-1.45, 0], [-1.1, -1], [-0.5, -1], [-0.2, -1], [0, -0.75], [0, -0.45], [0, -0.75], [0.2, -1], [0.5, -1], [1.1, -1], [1.45, 0], [0, 1]];
  const c = Math.cos(rot * rad), s2 = Math.sin(rot * rad);
  const q = pts.map(([x, y]) => [n2(cx + (x * c - y * s2) * s), n2(cy + (x * s2 + y * c) * s)]);
  return `M${q[0]}C${q[1]} ${q[2]} ${q[3]}C${q[4]} ${q[5]} ${q[6]}C${q[7]} ${q[8]} ${q[9]}C${q[10]} ${q[11]} ${q[12]}Z`.replace(/,/g, ' ');
};
// A flame or drop: round at the bottom, pointed at the top.
const drop = (cx, top, r, h) => `M${n2(cx)} ${n2(top)}C${n2(cx + r * 0.3)} ${n2(top + h * 0.35)} ${n2(cx + r)} ${n2(top + h * 0.5)} ${n2(cx + r)} ${n2(top + h - r)}a${r} ${r} 0 0 1 ${n2(-2 * r)} 0C${n2(cx - r)} ${n2(top + h * 0.5)} ${n2(cx - r * 0.3)} ${n2(top + h * 0.35)} ${n2(cx)} ${n2(top)}Z`;
// A six-armed snow crystal. branches is a list of [place along the arm, length, angle].
const flake = (R, branches, r0 = 0) => {
  let d = '';
  for (let i = 0; i < 6; i++) {
    const a = -90 + i * 60, p0 = at(16, 16, r0, a), p1 = at(16, 16, R, a);
    d += `M${n2(p0[0])} ${n2(p0[1])}L${n2(p1[0])} ${n2(p1[1])}`;
    for (const [t, len, ang] of branches) {
      const b = at(16, 16, R * t, a);
      for (const s of [-1, 1]) { const e = at(b[0], b[1], len, a + s * ang); d += `M${n2(b[0])} ${n2(b[1])}L${n2(e[0])} ${n2(e[1])}`; }
    }
  }
  return d;
};
const hex = (r, rot = 0) => poly(Array.from({ length: 6 }, (_, i) => at(16, 16, r, rot + i * 60)));
// A holly leaf: a leaf whose edge is pulled into spikes.
const holly = (x, y, len, wid, rot) => {
  const side = (s) => [0.22, 0.5, 0.78].map((t, i) => { const m = at(x, y, len * t, rot); return at(m[0], m[1], wid * [0.8, 1, 0.75][i], rot + 90 * s); });
  const tip = at(x, y, len, rot), pull = (p, q) => { const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], ax = at(x, y, len * 0.5, rot); return [m[0] + (ax[0] - m[0]) * 0.45, m[1] + (ax[1] - m[1]) * 0.45]; };
  const run = [[x, y], ...side(1), tip, ...side(-1).reverse(), [x, y]];
  let d = `M${n2(x)} ${n2(y)}`;
  for (let i = 1; i < run.length; i++) { const c = pull(run[i - 1], run[i]); d += `Q${n2(c[0])} ${n2(c[1])} ${n2(run[i][0])} ${n2(run[i][1])}`; }
  return d + 'Z';
};
// A paint splat with rays and a few stray drops. The seed keeps each splat the same every time.
const splat = (seed) => {
  let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const pts = Array.from({ length: 18 }, (_, i) => at(16, 16, i % 2 ? 6 + rnd() * 2 : 9.5 + rnd() * 4.5, i * 20 + rnd() * 8));
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let m = mid(pts[17], pts[0]), d = `M${n2(m[0])} ${n2(m[1])}`;
  for (let i = 0; i < 18; i++) { m = mid(pts[i], pts[(i + 1) % 18]); d += `Q${n2(pts[i][0])} ${n2(pts[i][1])} ${n2(m[0])} ${n2(m[1])}`; }
  d += 'Z';
  for (let i = 0; i < 4; i++) d += circ(...at(16, 16, 13 + rnd() * 2, rnd() * 360), 0.7 + rnd() * 0.9);
  return d;
};
const spiral = (turns, r1) => { let d = ''; for (let i = 0; i <= turns * 24; i++) { const p = at(16, 16, 1 + (r1 - 1) * (i / (turns * 24)), i * 15); d += (i ? 'L' : 'M') + n2(p[0]) + ' ' + n2(p[1]); } return d; };
const rays = (cx, cy, n, r1, r2, rot = 0) => Array.from({ length: n }, (_, i) => { const a = at(cx, cy, r1, rot + (i * 360) / n), b = at(cx, cy, r2, rot + (i * 360) / n); return `M${n2(a[0])} ${n2(a[1])}L${n2(b[0])} ${n2(b[1])}`; }).join('');
const mirror = (d) => d; // kept for readability where a shape is drawn twice by hand

/* ---------- colours used again and again ---------- */
const W = '#ffffff', K = '#2a2230', GOLD = '#f5b942', RED = '#d8343c', GREEN = '#2f8f5b', PINE = '#1f6b4a', LEAF = '#4caf62';
const ORANGE = '#f28c28', SAFFRON = '#ff9a1f', YELLOW = '#ffd23f', PINK = '#ff6fa5', RANI = '#e0218a', PURPLE = '#7b4bd1';
const BLUE = '#3f8efc', SKY = '#9fd3ff', ICE = '#dff1ff', TEAL = '#12a59a', BROWN = '#8a5a3c', CLAY = '#c65f3a', FLAME = '#ff8a1e', GLOW = '#ffe27a', CREAM = '#fff3d6';

const list = [];
const o = (id, name, group, colors, layers) => list.push({ id, name, group, colors, layers });

/* ---------- winter ---------- */
const FL = { a: ICE };
o('snowflake-fern', 'Fern snowflake', 'winter', FL, [['a', flake(13, [[0.35, 4.2, 60], [0.6, 3.6, 60], [0.82, 2.4, 60]]), 1.5]]);
o('snowflake-star', 'Star snowflake', 'winter', FL, [['a', flake(13, [[0.55, 5, 55]]), 1.9], ['a', hex(3.4), 1.5]]);
o('snowflake-plate', 'Plate snowflake', 'winter', FL, [['a', flake(12.5, [[0.78, 3, 90]], 5), 1.7], ['a', hex(5, 30), 1.7], ['a', circ(16, 16, 1.6)]]);
o('snowflake-needle', 'Needle snowflake', 'winter', FL, [['a', flake(13.5, [[0.3, 2.2, 45], [0.5, 2.2, 45], [0.7, 2.2, 45]]), 1.2]]);
o('snowflake-crown', 'Crown snowflake', 'winter', FL, [['a', flake(11, [[0.95, 3.2, 40], [0.5, 3, 70]]), 1.7], ['a', dots(16, 16, 6, 13.6, 1, -90)]]);
o('snowflake-lace', 'Lace snowflake', 'winter', FL, [['a', flake(13, [[0.42, 3.4, 60], [0.42, 3.4, 120], [0.75, 2.6, 50]]), 1.3], ['a', hex(2.6), 1.2]]);
o('snowflake-arrow', 'Arrow snowflake', 'winter', FL, [['a', flake(13, [[1, 3.6, 145], [0.45, 2.6, 60]]), 1.7]]);
o('snowflake-bold', 'Bold snowflake', 'winter', FL, [['a', flake(12, [[0.6, 4.4, 60]]), 2.6]]);
o('bauble', 'Bauble', 'winter', { a: RED, b: GOLD, c: W }, [['a', circ(16, 19, 9.5)], ['c', 'M6.9 16.6Q16 21 25.1 16.6L25.4 20.6Q16 25 6.6 20.6Z', 0, 0.28], ['c', 'M10 14.5a7 7 0 0 1 4.5-3.6', 1.4, 0.7], ['b', rr(13.4, 6.6, 5.2, 3.6, 0.8)], ['b', circ(16, 5, 1.7), 1.1]]);
o('bell', 'Bell', 'winter', { a: GOLD, b: '#c98a1d', c: RED }, [['a', 'M16 5c-5 0-7.6 4-7.6 9v5.4l-3 4.6h21.2l-3-4.6V14c0-5-2.6-9-7.6-9Z'], ['b', circ(16, 26.2, 2.3)], ['b', rr(5.2, 22.6, 21.6, 1.6, 0.8)], ['c', leaf(16, 6, 6.5, 2.6, 200) + leaf(16, 6, 6.5, 2.6, -20) + circ(16, 5.6, 1.7)]]);
o('candy-cane', 'Candy cane', 'winter', { a: W, b: RED }, [['a', 'M11 28V12a5.5 5.5 0 0 1 11 0v2.5', 5], ['b', 'M11 28V12a5.5 5.5 0 0 1 11 0v2.5', 5, 1, '2.6 3.6']]);
o('gift', 'Gift', 'winter', { a: RED, b: GOLD, c: '#b3202a' }, [['a', rr(6, 13, 20, 15, 1.5)], ['c', rr(4.5, 9.5, 23, 5, 1.2)], ['b', rr(14, 9.5, 4, 18.5)], ['b', 'M16 9.5c-2-5.4-8.4-5.4-7.4-1.6c.6 2.2 4.4 2.2 7.4 1.6ZM16 9.5c2-5.4 8.4-5.4 7.4-1.6c-.6 2.2-4.4 2.2-7.4 1.6Z']]);
o('stocking', 'Stocking', 'winter', { a: RED, b: W }, [['a', 'M11 5h9.5v12.4l5 4.2a4.3 4.3 0 0 1-2.8 7.6h-7.6a4.1 4.1 0 0 1-4.1-4.1Z'], ['b', rr(9.8, 3, 12, 5.4, 1.6)], ['b', 'M22.2 21.8c2 .2 3.4 1.6 3.6 3.6', 1.2, 0.6]]);
o('holly', 'Holly', 'winter', { a: PINE, b: RED }, [['a', holly(15, 17, 14, 6, 205) + holly(17, 17, 14, 6, -25) + holly(16, 18, 12, 5.4, 90)], ['b', circ(14, 16.4, 2.5) + circ(18.2, 16, 2.5) + circ(16.2, 19.6, 2.5)], ['c', circ(13.4, 15.6, 0.7) + circ(17.6, 15.2, 0.7)]]);
o('tree', 'Christmas tree', 'winter', { a: PINE, b: BROWN, c: GOLD, d: RED }, [['b', rr(14, 25, 4, 5, 0.6)], ['a', 'M16 5l6.4 8.2H9.6ZM16 9.6l8.4 10.6H7.6ZM16 15l10.4 11.4H5.6Z'], ['c', star(16, 5, 5, 3.6, 1.5)], ['d', circ(13, 17.6, 1.1) + circ(19.6, 22.6, 1.1)], ['c', circ(18.4, 13.4, 1) + circ(11.4, 23.2, 1) + circ(16, 20.4, 1)]]);
o('gingerbread', 'Gingerbread person', 'winter', { a: '#b5713c', b: W, c: RED }, [['a', circ(16, 8, 4.7) + rr(5, 13, 22, 6, 3) + rr(11.6, 11, 8.8, 12, 3) + 'M12.4 20.5l-3.2 7.4a2.5 2.5 0 0 0 4.6 1.8L16 24.2l2.2 5.5a2.5 2.5 0 0 0 4.6-1.8l-3.2-7.4Z'], ['b', circ(14.3, 7.4, 0.7) + circ(17.7, 7.4, 0.7)], ['b', 'M14.2 9.4q1.8 1.3 3.6 0M7.4 14v4M24.6 14v4', 0.9], ['c', circ(16, 14.6, 1) + circ(16, 18.2, 1)]]);
o('snowman', 'Snowman', 'winter', { a: RED, b: ORANGE, c: W, k: K }, [['c', circ(16, 22.4, 7.4) + circ(16, 11.8, 5.2)], ['k', rr(12.6, 2.6, 6.8, 4.8, 0.6) + rr(10.4, 6.8, 11.2, 1.7, 0.8)], ['k', circ(14.2, 10.8, 0.75) + circ(17.8, 10.8, 0.75) + circ(16, 20, 0.8) + circ(16, 23.4, 0.8)], ['b', 'M16 11.8l5 1l-5 1.1Z'], ['a', rr(11, 15.4, 10, 2.7, 1.3) + rr(18.4, 16.4, 2.7, 6, 1.2)]]);
o('mitten', 'Mitten', 'winter', { a: BLUE, b: W }, [['a', 'M10 23v-13a6 6 0 0 1 12 0v2.6a3 3 0 0 1 4.6 3.8L22 21v2Z'], ['b', rr(9, 23, 14, 5.4, 1.6)], ['b', 'M13 13l3 3l3-3M13 17l3 3l3-3', 1.1, 0.7]]);
o('santa-hat', 'Santa hat', 'winter', { a: RED, b: W }, [['a', 'M5.4 24C6 12 12 5 20 5c5 0 8 4 7.6 9.4l-3.4-.6c-.2-2.2-2-3.2-4-2.4c2 4 3 8 3 12.6Z'], ['b', rr(3.4, 22.6, 21.4, 5.8, 2.9)], ['b', circ(26.6, 15, 3.1)]]);
o('wreath', 'Wreath', 'winter', { a: PINE, b: RED, c: LEAF }, [['a', circ(16, 16, 9.2), 6.4], ['c', circ(16, 16, 9.2), 3, 0.7, '1.6 3.2'], ['b', dots(16, 16, 5, 9.2, 1.4, -54)], ['b', 'M16 24.4c-2.4-3.6-6.6-2.4-5.6 0s3.6 1.6 5.6 0ZM16 24.4c2.4-3.6 6.6-2.4 5.6 0s-3.6 1.6-5.6 0Z' + circ(16, 24.6, 1.5)]]);
o('candle', 'Candle', 'winter', { a: CREAM, b: GOLD, f: FLAME, g: GLOW }, [['b', rr(8.5, 27, 15, 3, 1.5)], ['a', rr(12.4, 13, 7.2, 14.4, 1.4)], ['k', 'M16 13v-2', 0.9], ['f', drop(16, 3.4, 3.2, 8.4)], ['g', drop(16, 6.4, 1.6, 5)]]);
o('mistletoe', 'Mistletoe', 'winter', { a: LEAF, b: W, c: RED }, [['a', 'M16 2v11', 1.5], ['a', leaf(16, 12, 13, 4.4, 128) + leaf(16, 12, 13, 4.4, 52) + leaf(16, 9, 9, 3.4, 160) + leaf(16, 9, 9, 3.4, 20)], ['b', circ(13.8, 14.6, 2.1) + circ(18.2, 14.6, 2.1) + circ(16, 17.8, 2.1)], ['c', 'M16 5.4c-2-2.8-5.4-1.8-4.6.2s3 1 4.6-.2ZM16 5.4c2-2.8 5.4-1.8 4.6.2s-3 1-4.6-.2Z']]);
o('hot-cocoa', 'Hot cocoa', 'winter', { a: RED, b: '#6b3f2a', c: W }, [['a', 'M22 15h2.6a3.6 3.6 0 0 1 0 7.2H22', 2.4], ['a', rr(7, 12, 15.4, 15, 3.4)], ['b', ell(14.7, 13.4, 6.6, 1.9)], ['c', rr(11.6, 11.6, 3, 2.6, 0.8) + rr(15.4, 12.2, 3, 2.6, 0.8)], ['c', 'M11 8.4q-1.6-2.2 0-4.4M16 8.4q1.6-2.2 0-4.4', 1.1, 0.75]]);
o('icicle', 'Icicle', 'winter', { a: SKY, b: W }, [['a', 'M11.4 2h9.2L16.6 29.4a.6.6 0 0 1-1.2 0Z'], ['b', 'M14 4.4l1.6 15', 1, 0.75]]);
o('penguin', 'Penguin', 'winter', { a: K, b: W, c: ORANGE }, [['a', ell(16, 17, 8.4, 11) + 'M7.6 14.4L3.4 21l4.6-1.6ZM24.4 14.4l4.2 6.6l-4.6-1.6Z'], ['b', ell(16, 19.4, 5.2, 7.6) + circ(13.4, 11, 2) + circ(18.6, 11, 2)], ['a', circ(13.6, 11, 0.9) + circ(18.4, 11, 0.9)], ['c', 'M14.2 13.4h3.6L16 16Z' + ell(12.6, 28, 2.6, 1.3) + ell(19.4, 28, 2.6, 1.3)]]);
o('poinsettia', 'Poinsettia', 'winter', { a: RED, b: '#a81e2c', c: YELLOW, d: PINE }, [['d', ringOf(leaf, 16, 16, 3, -90, 14, 4.2)], ['b', ringOf(leaf, 16, 16, 6, 0, 12.6, 4)], ['a', ringOf(leaf, 16, 16, 6, 30, 9.6, 3.4)], ['c', circ(16, 16, 1.2) + dots(16, 16, 5, 2.4, 0.9)]]);

/* ---------- India ---------- */
o('diya', 'Diya', 'india', { a: CLAY, b: GOLD, f: FLAME, g: GLOW }, [['f', drop(16, 3.2, 3.5, 10.4)], ['g', drop(16, 7, 1.7, 6)], ['a', 'M3.6 16.4h24.8c0 6.4-5.2 11-12.4 11S3.6 22.8 3.6 16.4Z'], ['b', rr(3, 15.4, 26, 2.4, 1.2)], ['b', dots(16, 21, 1, 0, 1.1) + circ(11, 20.2, 0.9) + circ(21, 20.2, 0.9) + circ(13.4, 23.6, 0.8) + circ(18.6, 23.6, 0.8)]]);
o('kandil', 'Kandil lantern', 'india', { a: RANI, b: GOLD, c: YELLOW }, [['b', 'M16 1v3', 1], ['b', 'M10 22v8M16 24v7M22 22v8', 2.2], ['a', 'M16 3.6l9 5.4v10.4l-9 5.4l-9-5.4V9Z'], ['c', 'M16 8l5 3v6.4l-5 3l-5-3V11Z'], ['b', 'M16 3.6V8M25 9l-4 2M25 19.4l-4-2M16 24.8v-4.4M7 19.4l4-2M7 9l4 2', 0.9]]);
o('marigold', 'Marigold', 'india', { a: ORANGE, b: SAFFRON, c: YELLOW }, [['a', ringOf(petal, 16, 16, 14, 0, 12.4, 3.2)], ['b', ringOf(petal, 16, 16, 11, 14, 9, 2.8)], ['c', ringOf(petal, 16, 16, 8, 0, 5.6, 2.2)], ['a', circ(16, 16, 1.6)]]);
o('mango-leaf', 'Mango leaf', 'india', { a: '#3d9a50', b: '#8fd08a' }, [['a', leaf(16, 2, 28, 6.4, 90)], ['b', 'M16 4v22', 0.9, 0.8]]);
o('lotus', 'Lotus', 'india', { a: PINK, b: '#ffb3cf', c: GREEN }, [['c', 'M4 25q12 5 24 0q-12 2-24 0Z'], ['a', leaf(16, 25, 15, 5, -150) + leaf(16, 25, 15, 5, -30) + leaf(16, 25, 19, 5.4, -118) + leaf(16, 25, 19, 5.4, -62)], ['b', leaf(16, 25, 21, 5.6, -90)]]);
const rangoli = (id, name, c, n, r1, r2, r3) => o(id, name, 'india', c, [['a', ringOf(leaf, 16, 16, n, 0, r1, r1 * 0.3)], ['b', ringOf(leaf, 16, 16, n, 180 / n, r2, r2 * 0.34)], ['c', ringOf(petal, 16, 16, n, 0, r3, r3 * 0.34)], ['d', circ(16, 16, 2.2)], ['e', dots(16, 16, n, r2 + 2.2, 0.9, 180 / n)]]);
rangoli('rangoli-sun', 'Sun rangoli', { a: RANI, b: SAFFRON, c: YELLOW, d: RANI, e: W }, 8, 15, 11, 7);
rangoli('rangoli-lotus', 'Lotus rangoli', { a: PURPLE, b: PINK, c: W, d: GOLD, e: GOLD }, 12, 15, 11.6, 6.4);
rangoli('rangoli-star', 'Star rangoli', { a: TEAL, b: YELLOW, c: RED, d: W, e: W }, 6, 15, 10.6, 7.4);
rangoli('pookalam', 'Pookalam', { a: ORANGE, b: YELLOW, c: RED, d: W, e: GREEN }, 10, 15, 11.4, 7);
o('kalash', 'Kalash', 'india', { a: '#d98f2b', b: RED, c: BROWN, d: LEAF }, [['d', leaf(16, 10, 9, 2.6, -135) + leaf(16, 10, 9, 2.6, -45) + leaf(16, 10, 8, 2.4, -160) + leaf(16, 10, 8, 2.4, -20)], ['c', circ(16, 6.4, 3.7)], ['a', 'M11 10h10v2.4c5.6 3 6.4 12.4-1.6 15.6h-6.8c-8-3.2-7.2-12.6-1.6-15.6Z'], ['b', 'M8.2 19.4q7.8 3 15.6 0', 1.5], ['b', rr(10.4, 9.6, 11.2, 2, 1)]]);
o('rocket-cracker', 'Rocket cracker', 'india', { a: RED, b: GOLD, c: K }, [['c', 'M16 22v9', 1.2], ['a', rr(12.4, 10, 7.2, 13, 1)], ['b', 'M16 2.6l4.6 7.4h-9.2Z' + rr(12.4, 13.4, 7.2, 2) + rr(12.4, 18, 7.2, 2)]]);
o('anar', 'Anar fountain', 'india', { a: GREEN, b: GOLD, g: GLOW }, [['a', 'M9.6 29l3.6-11.4h5.6L22.4 29Z'], ['b', rr(11.2, 22, 9.6, 1.8)], ['g', 'M16 17V4M14.6 17L9 6.6M17.4 17L23 6.6M13.4 17.4L5.6 12M18.6 17.4L26.4 12', 1.1], ['g', circ(16, 3, 1) + circ(8.6, 5.6, 0.9) + circ(23.4, 5.6, 0.9) + circ(4.6, 11.4, 0.8) + circ(27.4, 11.4, 0.8) + circ(12, 9, 0.6) + circ(20, 9, 0.6)]]);
o('chakri', 'Chakri spinner', 'india', { a: RANI, g: GLOW }, [['a', spiral(2.6, 9.4), 2.2], ['g', rays(16, 16, 10, 11.4, 14.6, 8), 1], ['g', dots(16, 16, 5, 13.6, 0.7, 26)]]);
o('sparkler', 'Sparkler', 'india', { a: K, g: GLOW, b: W }, [['a', 'M5 29L18 13', 1.4], ['g', rays(20, 10.6, 12, 2, 8.6, 10), 1.1], ['b', star(20, 10.6, 4, 4.4, 1.3)], ['g', dots(20, 10.6, 6, 9.6, 0.6, 25)]]);
o('gulal-splash', 'Gulal splash', 'india', { a: RANI }, [['a', splat(7)]]);
o('gulal-burst', 'Gulal burst', 'india', { a: TEAL }, [['a', splat(23)]]);
o('gulal-puff', 'Gulal puff', 'india', { a: YELLOW }, [['a', splat(61)]]);
o('pichkari', 'Pichkari', 'india', { a: BLUE, b: YELLOW, c: RANI }, [['b', rr(1.6, 11.6, 2.6, 8.8, 1.2) + rr(3, 15, 6, 2)], ['a', rr(8, 12.4, 15, 7.2, 2.2)], ['b', rr(23, 14.8, 5, 2.4, 0.6)], ['c', circ(30, 14, 1) + circ(29.6, 18.2, 0.8)], ['c', 'M11.4 14.4h8', 1.2, 0.5]]);
o('balloon', 'Balloon', 'party', { a: RED, b: W }, [['a', 'M16 3c5.6 0 9 4.4 9 9.4c0 5.6-4.6 10.4-9 10.6c-4.4-.2-9-5-9-10.6C7 7.4 10.4 3 16 3ZM16 22.6l2 3h-4Z'], ['b', 'M11 9.6a5.6 5.6 0 0 1 3.6-3.4', 1.3, 0.7], ['a', 'M16 25.6q-2 2 0 3.4t0 2.8', 0.8, 0.8]]);
o('kite', 'Kite', 'india', { a: RANI, b: YELLOW, c: TEAL, k: K }, [['a', 'M16 1.6L27.6 13.6L16 26.4L4.4 13.6Z'], ['b', 'M4.4 13.6h23.2L16 26.4Z'], ['k', 'M16 1.6v24.8M4.4 13.6Q16 8 27.6 13.6', 0.8, 0.8], ['c', 'M16 26.4l-2.6 4.4h5.2Z']]);
o('rakhi', 'Rakhi', 'india', { a: RED, b: GOLD, c: RANI, d: W }, [['c', 'M1.6 16H10M22 16h8.4', 2], ['b', circ(4.6, 16, 1.5) + circ(27.4, 16, 1.5)], ['b', ringOf(petal, 16, 16, 10, 0, 9.6, 2.6)], ['a', circ(16, 16, 6)], ['d', dots(16, 16, 8, 3.8, 0.7) + circ(16, 16, 1.5)]]);
o('dhol', 'Dhol', 'india', { a: '#b5713c', b: GOLD, c: CREAM, d: RED }, [['a', rr(7, 7.4, 18, 17.2, 2)], ['c', ell(7, 16, 3, 8.6) + ell(25, 16, 3, 8.6)], ['b', 'M8.6 8.2l3.7 15.6l3.7-15.6l3.7 15.6l3.7-15.6', 1], ['d', 'M5 4.4Q16 0 27 4.4', 1.4]]);
o('dandiya', 'Dandiya sticks', 'india', { a: RANI, b: TEAL, c: GOLD }, [['a', 'M6 27L24 5', 3], ['b', 'M26 27L8 5', 3], ['c', 'M6 27L24 5M26 27L8 5', 3, 1, '1.4 5.2'], ['c', circ(5, 28.2, 1.7) + circ(27, 28.2, 1.7)]]);
o('modak', 'Modak', 'india', { a: CREAM, b: '#d9b77a' }, [['a', 'M16 3.6c1 4.2 9.4 8 9.4 15.4a9.4 7.6 0 0 1-18.8 0C6.6 11.6 15 7.8 16 3.6Z'], ['b', 'M16 5C15 12 12.4 18 9.6 23.4M16 5v20.6M16 5c1 7 3.6 13 6.4 18.4', 0.9]]);
o('matki', 'Matki pot', 'india', { a: CLAY, b: '#a34a2c', c: W }, [['a', 'M9.4 10h13.2v2.2c5.4 3.2 6.2 13-2 16.2h-9.2c-8.2-3.2-7.4-13-2-16.2Z'], ['b', rr(8.4, 8, 15.2, 3, 1.5)], ['c', 'M8 19q2-2.2 4 0t4 0t4 0t4 0', 1.1], ['c', circ(12, 23.6, 0.8) + circ(16, 24.4, 0.8) + circ(20, 23.6, 0.8)]]);
o('pongal-pot', 'Pongal pot', 'india', { a: '#d98f2b', b: RED, c: W }, [['a', 'M9.4 11h13.2v2c5.4 3.2 6.2 12.2-2 15.4h-9.2c-8.2-3.2-7.4-12.2-2-15.4Z'], ['b', 'M7.6 20q8.4 3.4 16.8 0', 1.5], ['c', circ(11, 9.4, 2.8) + circ(16, 8, 3.4) + circ(21, 9.4, 2.8) + rr(9, 9.4, 14, 2.6, 1.2) + 'M22 11v4.4a1.2 1.2 0 0 1-2.4 0V11Z']]);
o('peacock-feather', 'Peacock feather', 'india', { a: '#2e9d5b', b: TEAL, c: '#1d4ed8', d: GOLD }, [['a', 'M16 31V16', 1.2], ['a', ell(16, 11.4, 7.4, 9.8)], ['d', ell(16, 12, 5.2, 7)], ['b', ell(16, 12.6, 3.8, 5.2)], ['c', ell(16, 13.6, 2.4, 3.2)]]);
o('bansuri', 'Bansuri flute', 'india', { a: '#c9964b', b: K, c: RED }, [['a', 'M4 26L28 6', 3.4], ['b', circ(12, 19.4, 0.8) + circ(15.6, 16.4, 0.8) + circ(19.2, 13.4, 0.8) + circ(22.8, 10.4, 0.8)], ['c', 'M6 24.4q-3 3-1 6', 1.2], ['c', circ(5.2, 30.2, 1.3)]]);
o('bonfire', 'Bonfire', 'india', { a: BROWN, f: FLAME, g: GLOW }, [['f', 'M16 2.6c1 5.4 7.4 7.4 7.4 14.6a7.4 7.4 0 0 1-14.8 0c0-3 1.6-4.8 2.6-6.4c.6 2.2 1.6 3.2 2.6 3.2C12.8 9.8 13.8 5.6 16 2.6Z'], ['g', 'M16 12c.6 2.8 3.8 3.8 3.8 7.4a3.8 3.8 0 0 1-7.6 0c0-1.6.8-2.4 1.4-3.2c.4 1 .8 1.6 1.4 1.6c-.6-2.2-.2-4.2 1-5.8Z'], ['a', 'M6.6 28.6L25.4 23.4M25.4 28.6L6.6 23.4', 3]]);
o('laddoo', 'Til laddoo', 'india', { a: '#e0a04a', b: CREAM }, [['a', circ(16, 16, 11)], ['b', dots(16, 16, 7, 7, 0.9, 10) + dots(16, 16, 4, 3, 0.9, 40) + circ(16, 16, 0.9)]]);
o('sugarcane', 'Sugarcane', 'india', { a: '#7fb24a', b: '#4f7f2a', c: LEAF }, [['c', leaf(12, 8, 11, 2.2, -120) + leaf(12, 8, 11, 2.2, -70) + leaf(20, 9, 11, 2.2, -110) + leaf(20, 9, 11, 2.2, -55)], ['a', 'M12 30V8M20 30V9', 3.4], ['b', 'M10.3 13h3.4M10.3 19h3.4M10.3 25h3.4M18.3 14.6h3.4M18.3 20.6h3.4M18.3 26.6h3.4', 1.1]]);
o('snake-boat', 'Snake boat', 'india', { a: BROWN, b: GOLD, c: RED }, [['a', 'M1.6 19Q15 25.4 26.6 17.6l2.6-9l1.6.4l-2 11Q15 30.4 1.6 21.4Z'], ['b', circ(29.6, 7.6, 1.5)], ['c', 'M7 19.4l-2 5M12 20.6l-2 5M17 20.6l-2 5M22 19.2l-2 5', 1.1], ['b', 'M4 21.2q11 4.8 22.4-1.2', 0.9]]);
o('flag-stripes', 'Striped flag', 'india', { a: SAFFRON, b: W, c: '#1f8a3b', k: K }, [['k', 'M6 2.6V30', 1.7], ['a', 'M7 5q5-2 10 0t10 0v5q-5 2-10 0t-10 0Z'], ['b', 'M7 10q5-2 10 0t10 0v5q-5 2-10 0t-10 0Z'], ['c', 'M7 15q5-2 10 0t10 0v5q-5 2-10 0t-10 0Z'], ['k', circ(6, 2.8, 1.3)]]);
o('flag-bands', 'Banded flag', 'party', { a: '#1f8a3b', b: W, c: ORANGE, k: K }, [['k', 'M6 2.6V30', 1.7], ['a', rr(7, 5, 7, 15)], ['b', rr(14, 5, 7, 15)], ['c', rr(21, 5, 7, 15)], ['k', circ(6, 2.8, 1.3)]]);
o('sky-lantern', 'Sky lantern', 'india', { a: '#ffa94d', b: '#e8590c', f: GLOW }, [['a', 'M8.6 9.4c0-4.6 14.8-4.6 14.8 0l1.6 13.4c0 3-18 3-18 0Z'], ['f', ell(16, 19, 4.6, 5.4), 0, 0.55], ['b', ell(16, 22.9, 8.9, 1.9), 1.1], ['f', drop(16, 20.4, 1.5, 4.6)]]);

/* ---------- East Asia ---------- */
o('red-lantern', 'Red lantern', 'asia', { a: RED, b: GOLD }, [['b', 'M16 1.6v4M16 26.4V31', 1.5], ['a', ell(16, 16, 10.4, 8.8)], ['b', ell(16, 16, 5.4, 8.8), 0.9, 0.9], ['b', 'M16 7.2v17.6', 0.9, 0.9], ['b', rr(11.4, 5.4, 9.2, 2.6, 0.8) + rr(11.4, 24, 9.2, 2.6, 0.8)], ['b', 'M14 27.4v3M18 27.4v3', 1]]);
o('hongbao', 'Red envelope', 'asia', { a: RED, b: GOLD, c: '#b3202a' }, [['a', rr(8, 4, 16, 24, 2)], ['c', 'M8 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2Q16 16 8 6Z'], ['b', circ(16, 13.4, 2.7)], ['b', 'M12 22h8M13.4 24.6h5.2', 0.9, 0.7]]);
o('fortune-coin', 'Fortune coin', 'asia', { a: GOLD, b: '#c98a1d' }, [['a', circ(16, 16, 11.6) + rr(13, 13, 6, 6, 0.6)], ['b', circ(16, 16, 9), 0.9], ['b', rr(12.2, 12.2, 7.6, 7.6, 0.8), 0.9]]);
o('sakura', 'Cherry blossom', 'asia', { a: '#ffb7d5', b: RANI, c: YELLOW }, [['a', Array.from({ length: 5 }, (_, i) => { const a = -90 + i * 72, t = at(16, 16, 12.6, a), l = at(16, 16, 9.6, a - 34), r = at(16, 16, 9.6, a + 34), nl = at(16, 16, 13.6, a - 9), nr = at(16, 16, 13.6, a + 9), n = at(16, 16, 11, a); return `M16 16Q${n2(l[0])} ${n2(l[1])} ${n2(nl[0])} ${n2(nl[1])}L${n2(n[0])} ${n2(n[1])}L${n2(nr[0])} ${n2(nr[1])}Q${n2(r[0])} ${n2(r[1])} 16 16Z`; }).join('')], ['b', rays(16, 16, 5, 1.6, 5, -90), 0.8], ['c', dots(16, 16, 5, 5.4, 0.8, -90) + circ(16, 16, 1.4)]]);
o('sakura-petal', 'Cherry petal', 'asia', { a: '#ffc4dc', b: '#ff8fba' }, [['a', 'M16 29C7 22 5.6 12 11.6 4.6L16 9l4.4-4.4C26.4 12 25 22 16 29Z'], ['b', 'M16 27V15', 0.8, 0.5]]);
o('mooncake', 'Mooncake', 'asia', { a: '#d9963a', b: '#a8641c' }, [['a', ringOf(petal, 16, 16, 12, 0, 13.4, 3.4) + circ(16, 16, 10.4)], ['b', circ(16, 16, 8), 0.9], ['b', ringOf(leaf, 16, 16, 4, 45, 6.4, 2.2), 0.9]]);
o('paper-fan', 'Paper fan', 'asia', { a: RED, b: GOLD, c: K }, [['a', `M16 27L${at(16, 27, 22, 205).map(n2).join(' ')}A22 22 0 0 1 ${at(16, 27, 22, 335).map(n2).join(' ')}Z`], ['b', rays(16, 27, 7, 4, 22, 205).split('M').filter(Boolean).slice(0, 7).map((s, i) => { const p = at(16, 27, 22, 205 + (i * 130) / 6); return `M16 27L${n2(p[0])} ${n2(p[1])}`; }).join(''), 0.8, 0.9], ['b', `M${at(16, 27, 14, 205).map(n2).join(' ')}A14 14 0 0 1 ${at(16, 27, 14, 335).map(n2).join(' ')}`, 1.2, 0.8], ['c', circ(16, 27, 1.6)]]);
o('koinobori', 'Carp streamer', 'asia', { a: BLUE, b: W, c: K }, [['a', 'M3.6 12Q16 6 26.6 11l3.4-3.4v16.8L26.6 21Q16 26 3.6 20Z'], ['b', circ(8.6, 15.4, 2.3)], ['c', circ(8.6, 15.4, 1)], ['b', 'M13.6 12.4q3 3.6 0 7.2M18.2 11.8q3 4.2 0 8.4M22.8 11.6q2.6 4.4 0 8.8', 1, 0.8]]);
o('cracker-string', 'Firecracker string', 'asia', { a: RED, b: GOLD }, [['b', 'M16 1v29', 1], ['a', 'M16 5l-5.4 3.2M16 9l5.4 3.2M16 13l-5.4 3.2M16 17l5.4 3.2M16 21l-5.4 3.2M16 25l5.4 3.2', 3.4], ['b', star(16, 30, 4, 2.4, 0.9)]]);
o('tanzaku', 'Wish strip', 'asia', { a: '#ffd6e7', b: RANI, c: GREEN }, [['c', 'M16 1v4', 1], ['a', rr(12, 5, 8, 24, 0.8)], ['b', 'M16 9v3M16 14.6v4M16 21v3', 1.2, 0.7]]);
o('wind-chime', 'Wind chime', 'asia', { a: SKY, b: RANI, c: K }, [['c', 'M16 1v4M16 14v6', 0.9], ['a', 'M7.6 14a8.4 8.4 0 0 1 16.8 0v1.4H7.6Z', 0, 0.85], ['b', dots(16, 11, 3, 3.4, 1.1, 90)], ['b', rr(14.2, 20, 3.6, 10, 0.5)]]);

/* ---------- autumn and Halloween ---------- */
o('pumpkin', 'Pumpkin', 'autumn', { a: '#e8721c', b: ORANGE, c: '#4d8a3a' }, [['c', 'M15 11c0-3.2 1-5.2 4.2-6.2l.9 2.2c-2 .6-2.4 2-2.4 4Z'], ['a', ell(9.8, 19, 6.2, 8.2) + ell(22.2, 19, 6.2, 8.2)], ['b', ell(16, 19, 6.6, 8.8)]]);
o('jack-o-lantern', 'Jack-o-lantern', 'autumn', { a: '#e8721c', b: ORANGE, c: '#4d8a3a', g: GLOW }, [['c', 'M15 11c0-3.2 1-5.2 4.2-6.2l.9 2.2c-2 .6-2.4 2-2.4 4Z'], ['a', ell(9.8, 19, 6.2, 8.2) + ell(22.2, 19, 6.2, 8.2)], ['b', ell(16, 19, 6.6, 8.8)], ['g', 'M9.6 15.4l4 1.6l-4 1.8ZM22.4 15.4l-4 1.6l4 1.8ZM16 17.6l1.4 2.4h-2.8ZM8.6 21.6l2.4 1.2l1.8-1.2l1.6 1.4l1.6-1.4l1.6 1.4l1.6-1.4l1.8 1.2l2.4-1.2c-1 3.6-4 5.6-7.4 5.6s-6.4-2-7.4-5.6Z']]);
o('bat', 'Bat', 'autumn', { a: K }, [['a', 'M16 12.4c.6-1.6 1.4-2.8 2.6-3.4l.6 2.4c3.2-3 7.4-3.4 11.2-1.8c-2 1.2-3 3.2-3 5.6c-2-1.6-4-1-5 1c-1.6-1.6-3.2-1-3.6 1L16 21l-2.8-3.8c-.4-2-2-2.6-3.6-1c-1-2-3-2.6-5-1c0-2.4-1-4.4-3-5.6c3.8-1.6 8-1.2 11.2 1.8l.6-2.4c1.2.6 2 1.8 2.6 3.4Z']]);
o('ghost', 'Ghost', 'autumn', { a: W, k: K }, [['a', 'M16 3.6c6.2 0 9.6 4.6 9.6 10.4v13.4l-3.2-2.6l-3.2 2.6l-3.2-2.6l-3.2 2.6l-3.2-2.6l-3.2 2.6V14C6.4 8.2 9.8 3.6 16 3.6Z'], ['k', ell(12.6, 13.6, 1.6, 2.3) + ell(19.4, 13.6, 1.6, 2.3) + ell(16, 18.8, 1.7, 2.1)]]);
o('spider', 'Spider', 'autumn', { a: K }, [['a', 'M16 0v10', 0.8], ['a', circ(16, 18.6, 4.6) + circ(16, 12.8, 2.9)], ['a', 'M12 16L6.6 12.6L4 16M11.6 18L5.6 17.6L3 21.6M12 20.4l-5 2.2l-1 4.4M13.6 22.2l-3 3.6l.6 4M20 16l5.4-3.4L28 16M20.4 18l6-.4l2.6 4M20 20.4l5 2.2l1 4.4M18.4 22.2l3 3.6l-.6 4', 1.1]]);
o('cobweb', 'Cobweb', 'autumn', { a: W }, [['a', rays(1, 1, 5, 0, 30, 0).split('M').filter(Boolean).map((_, i) => { const p = at(1, 1, 30 - (i === 2 ? 0 : 2), i * 22.5); return `M1 1L${n2(p[0])} ${n2(p[1])}`; }).join(''), 0.8, 0.9], ['a', [8, 15, 22, 29].map((r) => Array.from({ length: 4 }, (_, i) => { const p = at(1, 1, r, i * 22.5), q = at(1, 1, r, (i + 1) * 22.5), c = at(1, 1, r * 0.86, i * 22.5 + 11.25); return `M${n2(p[0])} ${n2(p[1])}Q${n2(c[0])} ${n2(c[1])} ${n2(q[0])} ${n2(q[1])}`; }).join('')).join(''), 0.7, 0.9]]);
o('calavera', 'Sugar skull', 'autumn', { a: W, b: RANI, c: TEAL, d: YELLOW, k: K }, [['a', 'M16 3.6c7.2 0 11.2 4.8 11.2 10.8c0 3.6-1.6 6.2-3.8 7.6v4a2 2 0 0 1-2 2H10.6a2 2 0 0 1-2-2v-4C6.4 20.6 4.8 18 4.8 14.4C4.8 8.4 8.8 3.6 16 3.6Z'], ['b', circ(11.4, 14.6, 3.3) + circ(20.6, 14.6, 3.3)], ['k', circ(11.4, 14.6, 1.6) + circ(20.6, 14.6, 1.6) + 'M16 18.2l1.7 2.8h-3.4Z'], ['k', 'M11 24.4h10M13.4 22.6v3.6M16 22.6v3.6M18.6 22.6v3.6', 0.9], ['c', ringOf(petal, 16, 8.4, 6, 0, 2.8, 1)], ['d', circ(16, 8.4, 1)]]);
o('candy-corn', 'Candy corn', 'autumn', { a: ORANGE, b: YELLOW, c: W }, [['a', 'M16 3.4l10 23.4a1.6 1.6 0 0 1-1.5 2.2H7.5A1.6 1.6 0 0 1 6 26.8Z'], ['c', 'M16 3.4l3.5 8.2h-7Z'], ['b', 'M8.5 21h15l2.5 5.8a1.6 1.6 0 0 1-1.5 2.2H7.5A1.6 1.6 0 0 1 6 26.8Z']]);
o('witch-hat', 'Witch hat', 'autumn', { a: '#4b2a7b', b: ORANGE, c: GOLD }, [['a', 'M17.4 2.6L23.6 22H8.4L14.4 9Z' + ell(16, 23.6, 13.4, 3.6)], ['b', 'M10.2 18.2h12.2l1.2 3.8H8.4Z'], ['c', rr(14, 18.5, 4, 3.4, 0.5), 1]]);
o('maple-leaf', 'Maple leaf', 'autumn', { a: '#e0522a' }, [['a', poly([[16, 2], [18.4, 7.2], [21.6, 5.6], [20.8, 12.4], [25.2, 9.6], [26, 13.2], [30, 14.4], [25.6, 18.8], [27, 21.6], [20, 21.2], [17, 22.6], [16.8, 30], [15.2, 30], [15, 22.6], [12, 21.2], [5, 21.6], [6.4, 18.8], [2, 14.4], [6, 13.2], [6.8, 9.6], [11.2, 12.4], [10.4, 5.6], [13.6, 7.2]])]]);
o('oak-leaf', 'Oak leaf', 'autumn', { a: '#c7772a' }, [['a', 'M16 3c2 1 3 3 2.6 5c2-.6 3.6.6 3.6 2.6c0 1-.5 1.8-1.2 2.4c2 0 3.4 1.4 3.4 3.2c0 1.4-.8 2.4-2 3c1.4.8 2 2.2 1.6 3.6c-.6 2-3 2.8-5 2.2l-2.2-.8V30h-1.6v-5.8l-2.2.8c-2 .6-4.4-.2-5-2.2c-.4-1.4.2-2.8 1.6-3.6c-1.2-.6-2-1.6-2-3c0-1.8 1.4-3.2 3.4-3.2c-.7-.6-1.2-1.4-1.2-2.4c0-2 1.6-3.2 3.6-2.6C13 6 14 4 16 3Z']]);
o('ginkgo-leaf', 'Ginkgo leaf', 'autumn', { a: '#f2c230' }, [['a', 'M16.6 30l-.9-11C8 19 3.4 14 4 8c4-3 8-3.4 11.2-1l.8 2.6l.8-2.6C20 4.6 24 5 28 8c.6 6-4 11-11.4 11l1 11Z']]);
o('fall-leaf', 'Fall leaf', 'autumn', { a: '#d9822b', b: '#8a4b1a' }, [['a', leaf(16, 29, 27, 9.4, -90)], ['b', 'M16 29V6M16 22l-4.6-4M16 22l4.6-4M16 16l-4-3.4M16 16l4-3.4', 0.8, 0.7]]);
o('acorn', 'Acorn', 'autumn', { a: '#c7772a', b: BROWN }, [['b', rr(15.2, 2, 1.6, 4)], ['a', 'M8.6 14h14.8c0 7-4 12.6-7.4 14.2C12.6 26.6 8.6 21 8.6 14Z'], ['b', 'M6.6 13.4c0-5 4.2-8.2 9.4-8.2s9.4 3.2 9.4 8.2a1 1 0 0 1-1 1H7.6a1 1 0 0 1-1-1Z']]);
o('mushroom', 'Mushroom', 'autumn', { a: RED, b: CREAM }, [['b', 'M12 15.6h8l1.6 11.4a1.6 1.6 0 0 1-1.6 1.8h-8a1.6 1.6 0 0 1-1.6-1.8Z'], ['a', 'M3.6 16c0-7 5.4-12.4 12.4-12.4S28.4 9 28.4 16a1 1 0 0 1-1 1H4.6a1 1 0 0 1-1-1Z'], ['b', circ(11, 11, 2) + circ(18.4, 8, 1.6) + circ(22.6, 13, 1.7) + circ(15.4, 13.6, 1.1)]]);
o('wheat', 'Wheat ear', 'autumn', { a: '#e0a93a' }, [['a', 'M16 31V8', 1.2], ['a', [0, 1, 2, 3, 4].map((i) => leaf(16, 22 - i * 4, 6.4, 2, -140) + leaf(16, 22 - i * 4, 6.4, 2, -40)).join('') + leaf(16, 7, 6, 2, -90)]]);
o('corn', 'Corn cob', 'autumn', { a: YELLOW, b: '#e0a93a', c: LEAF }, [['a', ell(16, 14.6, 5.6, 11.4)], ['b', 'M12.6 7v15M16 4v21.4M19.4 7v15M10.8 11h10.4M10.6 15h10.8M10.8 19h10.4', 0.7, 0.8], ['c', leaf(16, 30, 17, 5, -122) + leaf(16, 30, 17, 5, -58)]]);
o('beer-mug', 'Festival mug', 'autumn', { a: '#f0a82a', b: W, c: '#d9d9e3' }, [['c', 'M21 13.6h3a3.6 3.6 0 0 1 0 7.2h-3', 2.4], ['a', rr(7, 10, 14.4, 18.4, 2)], ['b', circ(9.6, 9.6, 2.8) + circ(14.2, 8.4, 3.2) + circ(19, 9.6, 2.8) + rr(7, 9, 14.4, 3.4, 1.4)], ['b', 'M10.6 15v9M14.2 15v9M17.8 15v9', 1.2, 0.45]]);

/* ---------- spring ---------- */
o('tulip', 'Tulip', 'spring', { a: RANI, b: LEAF }, [['b', 'M16 19v12', 1.9], ['b', 'M16 30C9.6 29 7.6 23.6 8.2 19.4c4.2 1 7.4 5 7.8 10.6Z'], ['a', 'M9 6.6l3.6 3.8L16 5l3.4 5.4L23 6.6v6.6a7 7 0 0 1-14 0Z']]);
o('daisy', 'Daisy', 'spring', { a: W, b: YELLOW }, [['a', ringOf(petal, 16, 16, 12, 0, 13, 2.5)], ['b', circ(16, 16, 4)]]);
o('blossom', 'Blossom', 'spring', { a: PINK, b: YELLOW }, [['a', dots(16, 16, 5, 6.6, 5.4, -90)], ['b', circ(16, 16, 3.4)]]);
o('sunflower', 'Sunflower', 'spring', { a: YELLOW, b: '#f2a51a', c: '#6b3f2a' }, [['b', ringOf(leaf, 16, 16, 12, 15, 14, 3)], ['a', ringOf(leaf, 16, 16, 12, 0, 14, 3.2)], ['c', circ(16, 16, 5.6)], ['b', dots(16, 16, 8, 3.2, 0.6), 0, 0.8]]);
o('poppy', 'Poppy', 'spring', { a: RED, b: K }, [['a', dots(16, 16, 4, 6, 6.6, 45)], ['b', circ(16, 16, 3.2)]]);
const EGG = 'M16 3c5.6 0 10 8 10 15.2a10 10 0 0 1-20 0C6 11 10.4 3 16 3Z';
o('egg-zigzag', 'Zigzag egg', 'spring', { a: SKY, b: RANI, c: YELLOW }, [['a', EGG], ['b', 'M6.6 15l3.1 3l3.2-3l3.1 3l3.2-3l3.1 3l3.1-3', 1.6], ['c', 'M7 22h18M9.4 9.6h13.2', 1.4]]);
o('egg-dots', 'Dotted egg', 'spring', { a: '#ffd6e7', b: PURPLE, c: W }, [['a', EGG], ['b', circ(12, 10, 1.5) + circ(20, 10, 1.5) + circ(16, 15, 1.5) + circ(10, 19, 1.5) + circ(22, 19, 1.5) + circ(16, 24, 1.5)], ['c', circ(16, 7, 1) + circ(11, 14.6, 1) + circ(21, 14.6, 1) + circ(13, 23, 1) + circ(19, 23, 1)]]);
o('egg-bands', 'Banded egg', 'spring', { a: YELLOW, b: TEAL, c: RANI }, [['a', EGG], ['b', 'M6.4 14.6q9.6 4 19.2 0v4.6q-9.6 4-19.2 0Z'], ['c', 'M9 8.6q7 2.6 14 0M8.6 24q7.4 3 14.8 0', 1.3]]);
o('bunny', 'Bunny', 'spring', { a: W, b: PINK, k: K }, [['a', rr(10.2, 2.6, 4.4, 14, 2.2) + rr(17.4, 2.6, 4.4, 14, 2.2) + circ(16, 20.6, 8)], ['b', rr(11.6, 4.6, 1.6, 9, 0.8) + rr(18.8, 4.6, 1.6, 9, 0.8) + 'M14.8 21.4h2.4L16 23Z'], ['k', circ(12.8, 19, 1) + circ(19.2, 19, 1)], ['k', 'M16 23v1.4q-1.4 1.4-2.8 0M16 24.4q1.4 1.4 2.8 0', 0.8]]);
o('chick', 'Chick', 'spring', { a: YELLOW, b: ORANGE, k: K }, [['a', circ(16, 18, 9.6) + 'M14 9.4l-1-4l3 2.4l1-3.4l1.4 5Z'], ['k', circ(12.4, 16, 1.1) + circ(19.6, 16, 1.1)], ['b', 'M13.6 19h4.8L16 22.4Z' + 'M11 27l-1.4 3h3.6ZM21 27l-2.2 3h3.6Z']]);
o('carrot', 'Carrot', 'spring', { a: ORANGE, b: LEAF, c: '#c96a14' }, [['b', leaf(16, 11, 9, 2.4, -120) + leaf(16, 11, 10, 2.4, -90) + leaf(16, 11, 9, 2.4, -60)], ['a', 'M16 30.4L9.6 13a6.4 4.4 0 0 1 12.8 0Z'], ['c', 'M11.4 15h4M14.6 19.4h4M13.6 23.6h3', 0.9]]);
const hearts = (n, d, s, rot0) => Array.from({ length: n }, (_, i) => { const a = rot0 + (i * 360) / n, p = at(16, 14.6, d, a); return heart(p[0], p[1], s, a + 90); }).join('');
o('shamrock', 'Shamrock', 'spring', { a: '#2f9e4f' }, [['a', 'M16 15q1.4 9-2.6 15', 1.6], ['a', hearts(3, 6.6, 5.6, -90)]]);
o('clover', 'Four-leaf clover', 'spring', { a: '#2f9e4f' }, [['a', 'M16 15q1.4 9-2.6 15', 1.6], ['a', hearts(4, 6.6, 5, -45)]]);
o('butterfly', 'Butterfly', 'spring', { a: PURPLE, b: PINK, k: K }, [['a', 'M16 15C12 4.4 2.6 5 3.6 12.4c.6 4.4 6.4 5.4 12.4 3ZM16 15c4-10.6 13.4-10 12.4-2.6c-.6 4.4-6.4 5.4-12.4 3Z'], ['b', 'M16 16c-5.4 1-9.4 4.4-7.8 8.4c1.6 3.6 6.2 1 7.8-8.4ZM16 16c5.4 1 9.4 4.4 7.8 8.4c-1.6 3.6-6.2 1-7.8-8.4Z'], ['k', rr(15.2, 9, 1.6, 14.6, 0.8)], ['k', 'M15.6 9.4q-1-3.4-3.4-4.4M16.4 9.4q1-3.4 3.4-4.4', 0.7]]);
o('bee', 'Bee', 'spring', { a: YELLOW, b: W, k: K }, [['b', ell(11.6, 9, 4.2, 5.6) + ell(20.4, 9, 4.2, 5.6), 0, 0.85], ['a', ell(16, 18, 8.4, 6.6)], ['k', 'M13 12.2v11.6M18 11.8v12.4', 2.4], ['k', circ(22, 16.6, 0.9) + 'M24.4 18l3 .8l-3 .8Z']]);
o('raindrop', 'Raindrop', 'spring', { a: SKY, b: W }, [['a', drop(16, 3, 8.4, 25.4)], ['b', 'M11.6 19a5 5 0 0 0 2.8 4.4', 1.4, 0.7]]);
o('umbrella', 'Umbrella', 'spring', { a: RED, k: K }, [['k', 'M16 14v11.6a2.6 2.6 0 0 1-5.2 0', 1.7], ['a', 'M3 16a13 13 0 0 1 26 0q-2.2-2.2-4.3 0q-2.2-2.2-4.4 0q-2.1-2.2-4.3 0q-2.2-2.2-4.3 0q-2.2-2.2-4.4 0q-2.1-2.2-4.3 0Z'], ['k', 'M16 3V1.6', 1.4]]);
o('cloud', 'Cloud', 'spring', { a: W }, [['a', 'M9 24a6 6 0 0 1-.6-12a8 8 0 0 1 15.4-1.6A6.8 6.8 0 0 1 23.4 24Z']]);
o('rainbow', 'Rainbow', 'spring', { a: RED, b: ORANGE, c: YELLOW, d: GREEN, e: BLUE }, ['a', 'b', 'c', 'd', 'e'].map((s, i) => [s, `M${n2(16 - 13 + i * 2.2)} 24a${n2(13 - i * 2.2)} ${n2(13 - i * 2.2)} 0 0 1 ${n2(26 - i * 4.4)} 0`, 2.2]));
o('paper-boat', 'Paper boat', 'spring', { a: W, b: SKY }, [['b', 'M16 4l7.4 13H8.6Z'], ['a', 'M2.6 17.6h26.8l-5.4 8.8H8Z'], ['b', 'M16 4v13.6', 0.8, 0.9]]);
o('sapling', 'Sapling', 'spring', { a: LEAF, b: BROWN }, [['a', 'M16 27V13', 1.7], ['a', leaf(16, 17, 11, 4, -150) + leaf(16, 14, 12, 4.4, -35)], ['b', 'M6 28.6q10-6.6 20 0Z']]);
o('earth', 'Earth', 'spring', { a: BLUE, b: LEAF }, [['a', circ(16, 16, 12.4)], ['b', 'M7 9.6c3-1.6 6.4-1 7.4 1.4s-1.4 3-2.4 5s.4 4.6-1.6 5.6s-5-2-5.8-5.4S5 10.8 7 9.6ZM19 6.6c3 .4 6.4 2.4 8 5.8c-1.6 1-3.4.4-4.6 1.6s-.4 3.6-2.4 3.8s-3-2.2-2.6-4.4s-1-4.4 1.6-6.8ZM18.6 22c1.6-1 4.4-.6 5.4.8c-1.4 2.4-3.8 4.2-6.4 5c-.6-2-.6-4.6 1-5.8Z']]);

/* ---------- summer ---------- */
o('sun', 'Sun', 'summer', { a: YELLOW, b: ORANGE }, [['b', rays(16, 16, 12, 9.6, 14, 0), 1.9], ['a', circ(16, 16, 7.4)]]);
o('ice-cream', 'Ice cream', 'summer', { a: PINK, b: '#e0a04a', c: W }, [['b', 'M9.4 15.6h13.2L16 30.4Z'], ['a', circ(16, 11.4, 7.6) + 'M20.6 16.4v3.4a1.3 1.3 0 0 1-2.6 0v-3Z'], ['c', 'M11.6 8.6a5 5 0 0 1 3-2.6', 1.3, 0.7]]);
o('popsicle', 'Popsicle', 'summer', { a: TEAL, b: '#e0c08a', c: W }, [['b', rr(14.4, 21, 3.2, 9.4, 1.6)], ['a', 'M9 10a7 7 0 0 1 14 0v11.4a1.6 1.6 0 0 1-1.6 1.6H10.6A1.6 1.6 0 0 1 9 21.4Z'], ['c', 'M12.4 9.4v9', 1.5, 0.6]]);
o('watermelon', 'Watermelon', 'summer', { a: '#ff5a6e', b: '#2f9e4f', c: CREAM, k: K }, [['b', 'M2.6 11h26.8a13.4 13.4 0 0 1-26.8 0Z'], ['c', 'M4.6 11h22.8a11.4 11.4 0 0 1-22.8 0Z'], ['a', 'M6 11h20a10 10 0 0 1-20 0Z'], ['k', drop(11, 13.4, 0.8, 2.6) + drop(16, 15.4, 0.8, 2.6) + drop(21, 13.4, 0.8, 2.6)]]);
o('seashell', 'Seashell', 'summer', { a: '#ffc9a8', b: '#e88f6a' }, [['a', 'M16 28L4.6 14.6A11.6 11.6 0 0 1 27.4 14.6Z' + rr(12.6, 26.6, 6.8, 3, 1.2)], ['b', 'M16 27V4.4M16 27L9.6 6.4M16 27l6.4-20.6M16 27L5.2 11.6M16 27l10.8-15.4', 0.8, 0.8]]);
o('starfish', 'Starfish', 'summer', { a: '#ff8a5c', b: CREAM }, [['a', star(16, 17, 5, 13.4, 5.6), 2.4], ['a', star(16, 17, 5, 13.4, 5.6)], ['b', dots(16, 17, 5, 5.4, 0.7, -90) + circ(16, 17, 0.9)]]);
o('sunglasses', 'Sunglasses', 'summer', { a: K, b: W }, [['a', rr(3, 11.6, 11.4, 8.4, 3.4) + rr(17.6, 11.6, 11.4, 8.4, 3.4)], ['a', 'M14.4 13.6q1.6-1.4 3.2 0M3 13L1 11M29 13l2-2', 1.4], ['b', 'M5.6 14.4l3-1.4M20.2 14.4l3-1.4', 1.2, 0.6]]);
o('beach-ball', 'Beach ball', 'summer', { a: W, b: RED, c: BLUE, d: YELLOW }, [['a', circ(16, 16, 12.4)], ['b', 'M16 3.6C10 6 7 12 9 18.6L16 16Z'], ['c', 'M28.4 16c-1 6-6 10.4-12 12.2c2-4 2.2-8.2-.4-12.2Z'], ['d', 'M16 3.6C22 5 27 9.6 28.4 16L16 16Z', 0, 0.9], ['a', circ(16, 16, 1.8)]]);
o('palm-leaf', 'Palm leaf', 'summer', { a: '#2f9e4f' }, [['a', 'M16 31Q15 18 16 6', 1.3], ['a', [0, 1, 2, 3, 4, 5].map((i) => leaf(16, 26 - i * 3.6, 11 - i * 0.6, 1.9, -150 + i * 4) + leaf(16, 26 - i * 3.6, 11 - i * 0.6, 1.9, -30 - i * 4)).join('') + leaf(16, 7, 6, 1.6, -90)]]);

/* ---------- love ---------- */
o('heart', 'Heart', 'love', { a: '#ff3d6e' }, [['a', heart(16, 15.6, 11.6)]]);
o('heart-shine', 'Shiny heart', 'love', { a: RANI, b: W }, [['a', heart(16, 15.6, 11.6)], ['b', 'M8.6 10.4a4.4 4.4 0 0 1 3.4-3', 1.6, 0.75]]);
o('heart-arrow', 'Heart with arrow', 'love', { a: '#ff3d6e', b: GOLD }, [['b', 'M3 26L29 6', 1.5], ['a', heart(16, 15.6, 10)], ['b', 'M29 6l-5.4.6l4.2 3.8ZM3 26l1-4l2.6 3.4Z']]);
o('heart-pair', 'Pair of hearts', 'love', { a: '#ff3d6e', b: PINK }, [['b', heart(21, 11.4, 7, 12)], ['a', heart(12.4, 18.6, 9, -10)]]);
o('rose', 'Rose', 'love', { a: RED, b: LEAF, c: '#a81e2c' }, [['b', 'M16 17v13', 1.7], ['b', leaf(16, 25, 8, 2.8, -150) + leaf(16, 22, 8, 2.8, -30)], ['a', circ(16, 11, 7.6)], ['c', 'M16 11.4a2 2 0 1 1 2-2a4 4 0 1 1-4-3.6a6 6 0 0 1 6 4.6', 1.2]]);
o('love-letter', 'Love letter', 'love', { a: '#ff3d6e', b: W, c: '#e6dfe9' }, [['b', rr(3.6, 8, 24.8, 17.4, 2)], ['c', 'M4.4 9.6L16 18.6L27.6 9.6', 1.2], ['a', heart(16, 17.6, 4.2)]]);
o('ring', 'Ring', 'love', { a: GOLD, b: SKY, c: W }, [['a', circ(16, 20.4, 7.6), 2.6], ['b', 'M12.4 8.6L14.2 5h3.6l1.8 3.6L16 13Z'], ['c', 'M12.4 8.6h7.2M14.2 5L16 8.6L17.8 5', 0.6, 0.8]]);

/* ---------- party and new year ---------- */
o('party-hat', 'Party hat', 'party', { a: PURPLE, b: YELLOW, c: RANI }, [['a', 'M16 4.6l9.4 22H6.6Z'], ['b', circ(15, 14, 1.4) + circ(18.4, 20, 1.4) + circ(12.6, 21.4, 1.4) + circ(21.6, 24.6, 1.2) + circ(9.6, 25, 1.2)], ['c', circ(16, 4.4, 2.7)], ['c', rr(5.6, 25.6, 20.8, 2.8, 1.4)]]);
o('party-popper', 'Party popper', 'party', { a: PURPLE, b: YELLOW, c: RANI, d: TEAL }, [['a', 'M4.6 27.4L11.4 9.6l11 11Z'], ['b', 'M7.6 19.6l5 5M9.8 13.8l8.4 8.4', 1.5], ['c', circ(20, 6, 1.4) + rr(25, 12.6, 2.6, 2.6, 0.4) + circ(27.4, 21, 1.1)], ['d', rr(15, 3.4, 2.4, 2.4, 0.4) + circ(25.4, 5, 1.2) + circ(22.4, 15.6, 1)], ['b', 'M17.6 11.6q2-3.6 5-2.4t3.6-2.4', 1.3]]);
o('champagne', 'Champagne flute', 'party', { a: '#ffe9a8', b: W, c: '#d9d9e3' }, [['c', 'M16 17.6V27M11.4 28.4h9.2', 1.6], ['a', 'M10.6 3.6h10.8l-1 9.6a4.4 4.4 0 0 1-8.8 0Z'], ['b', circ(14.4, 9.6, 0.8) + circ(17.6, 7, 0.7) + circ(16.4, 11.6, 0.6) + circ(14.8, 5.4, 0.6)]]);
o('cake', 'Cake', 'party', { a: PINK, b: W, c: YELLOW, f: FLAME }, [['a', rr(5.6, 15, 20.8, 13, 2)], ['b', 'M5.6 17a2 2 0 0 1 2-2h16.8a2 2 0 0 1 2 2v2.4q-2.6 2.6-5.2 0t-5.2 0t-5.2 0t-5.2 0Z'], ['c', rr(14.8, 8.6, 2.4, 6.6, 0.6)], ['f', drop(16, 3, 1.7, 5)]]);
o('clock', 'Midnight clock', 'party', { a: GOLD, b: W, k: K }, [['b', circ(16, 16, 11.6)], ['a', circ(16, 16, 11.6), 2.2], ['k', 'M16 16V8M16 16l-2.4-5', 1.5], ['k', circ(16, 16, 1.3) + dots(16, 16, 4, 9, 0.7)]]);
o('streamer', 'Streamer', 'party', { a: TEAL }, [['a', 'M12 2q9 3.5 0 7t0 7t0 7t0 7', 2.4]]);
o('disco-ball', 'Disco ball', 'party', { a: '#c9cbe0', b: W, k: K }, [['k', 'M16 1v4', 1], ['a', circ(16, 17, 11.4)], ['b', 'M4.6 17h22.8M6 11.6h20M6 22.4h20M16 5.6v22.8M10.6 6.8q-3.6 10 0 20.4M21.4 6.8q3.6 10 0 20.4', 0.7, 0.75], ['b', star(11, 12, 4, 3, 0.9)]]);
o('mask', 'Carnival mask', 'party', { a: PURPLE, b: GOLD, k: K }, [['a', 'M2.6 12.6c4.4-4 9.4-3 13.4 0c4-3 9-4 13.4 0c0 7.4-5 10.6-9.2 9.6c-2-.5-3.2-2.6-4.2-2.6s-2.2 2.1-4.2 2.6C7.6 23.2 2.6 20 2.6 12.6Z'], ['k', ell(10.4, 15.4, 3.2, 2.1) + ell(21.6, 15.4, 3.2, 2.1)], ['b', 'M4.6 12.4q5.4-3 10.4.6M27.4 12.4q-5.4-3-10.4.6', 0.9], ['b', circ(16, 12.4, 1.2)]]);
o('crown', 'Crown', 'party', { a: GOLD, b: RED, c: BLUE }, [['a', 'M4 25L5.6 9.6l5.6 6.4L16 6l4.8 10l5.6-6.4L28 25Z'], ['b', circ(16, 20.4, 1.7)], ['c', circ(10, 21, 1.3) + circ(22, 21, 1.3)], ['a', circ(5.6, 8.6, 1.5) + circ(16, 5, 1.5) + circ(26.4, 8.6, 1.5)]]);
o('trophy', 'Trophy', 'party', { a: GOLD, b: '#c98a1d' }, [['a', 'M9.4 4h13.2v8a6.6 6.6 0 0 1-13.2 0Z'], ['a', 'M9.4 6.4H5.6a4 4 0 0 0 4.6 6M22.6 6.4h3.8a4 4 0 0 1-4.6 6', 1.5], ['b', rr(14.6, 18, 2.8, 6) + rr(10, 24, 12, 3.6, 1)]]);
o('medal', 'Medal', 'party', { a: GOLD, b: RED, c: BLUE }, [['b', 'M10 2h5l2 9h-4Z'], ['c', 'M22 2h-5l-2 9h4Z'], ['a', circ(16, 20, 8.4)], ['b', star(16, 20, 5, 4.6, 1.9)]]);

/* ---------- lights of faith and season ---------- */
o('crescent', 'Crescent moon', 'night', { a: '#ffe08a' }, [['a', 'M21.4 3.6a12.8 12.8 0 1 0 6.6 20.6A10.4 10.4 0 0 1 21.4 3.6Z']]);
o('crescent-star', 'Crescent and star', 'night', { a: '#ffe08a' }, [['a', 'M18.4 4.6a12 12 0 1 0 6.2 19.4A9.8 9.8 0 0 1 18.4 4.6Z' + star(24, 11, 5, 4.4, 1.8)]]);
o('fanoos', 'Fanoos lantern', 'night', { a: '#c98a1d', g: GLOW, b: GOLD }, [['b', circ(16, 3.4, 1.7), 1], ['a', 'M12 10a4 4.6 0 0 1 8 0Z' + rr(10.4, 9.6, 11.2, 1.8, 0.6) + 'M10.6 11.4h10.8l2.2 8l-2.6 6.4h-10l-2.6-6.4Z' + rr(11, 25.4, 10, 2.6, 0.8)], ['g', 'M13 13h6l1.4 6.2l-1.6 4.6h-5.6l-1.6-4.6Z'], ['a', 'M16 13v10.8M12 19.2h8', 0.8]]);
o('menorah', 'Hanukkah lamp', 'night', { a: GOLD, f: FLAME }, [['a', 'M16 27V9M4 9v4a12 12 0 0 0 24 0V9M7 9v4a9 9 0 0 0 18 0V9M10 9v4a6 6 0 0 0 12 0V9M13 9v4a3 3 0 0 0 6 0V9', 1.4], ['a', 'M10 29h12', 2.6], ['f', [4, 7, 10, 13, 19, 22, 25, 28].map((x) => drop(x, 3.6, 1.1, 3.8)).join('') + drop(16, 2.6, 1.3, 4.6)]]);
o('dreidel', 'Dreidel', 'night', { a: BLUE, b: GOLD, c: W }, [['b', rr(14.4, 2.6, 3.2, 7, 1.2)], ['a', 'M9.6 9h12.8v9.4L16 28.6l-6.4-10.2Z'], ['c', 'M13 13h6v5M13 18h3', 1.3]]);
o('star-5', 'Star', 'shapes', { a: GOLD }, [['a', star(16, 16.6, 5, 13.6, 5.8)]]);
o('sparkle', 'Sparkle', 'shapes', { a: '#fff4c2' }, [['a', 'M16 1.6Q17.6 14.4 30.4 16Q17.6 17.6 16 30.4Q14.4 17.6 1.6 16Q14.4 14.4 16 1.6Z']]);
o('starburst', 'Starburst', 'shapes', { a: YELLOW }, [['a', star(16, 16, 12, 14, 8)]]);
o('twinkle', 'Twinkle', 'shapes', { a: W }, [['a', 'M16 3Q17 15 29 16Q17 17 16 29Q15 17 3 16Q15 15 16 3Z' + star(16, 16, 4, 6.4, 1.6, -45)]]);
o('diamond', 'Diamond', 'shapes', { a: SKY }, [['a', 'M16 2.6L27 16L16 29.4L5 16Z']]);
o('bulb', 'Light bulb', 'shapes', { a: YELLOW, b: '#4a4458' }, [['b', rr(13, 3, 6, 6, 1.2)], ['a', 'M16 8c4.4 0 6.6 4.4 6.6 9.4c0 5.4-3 11.6-6.6 11.6s-6.6-6.2-6.6-11.6C9.4 12.4 11.6 8 16 8Z'], ['c', 'M12.6 14a4.4 5.4 0 0 1 2-3.4', 1.2, 0.6]]);
o('pennant', 'Pennant', 'shapes', { a: RANI }, [['a', 'M4 3h24L16 28Z']]);
o('papel-picado', 'Papel picado', 'party', { a: RANI }, [['a', 'M4 3h24v20q-2 3.4-4 0q-2 3.4-4 0q-2 3.4-4 0q-2 3.4-4 0q-2 3.4-4 0q-2 3.4-4 0Z' + hole(16, 12, 3.2) + 'M8.6 7l2 2l-2 2l-2-2ZM23.4 7l-2 2l2 2l2-2ZM8.6 15.4l2 2l-2 2l-2-2ZM23.4 15.4l-2 2l2 2l2-2Z' + hole(16, 5.6, 1) + hole(16, 19.4, 1)]]);

/* ---------- makers' days ---------- */
o('pi', 'Pi', 'makers', { a: PURPLE }, [['a', 'M5.6 10h20.8M11.4 10v15.4M20.6 10v12a3.2 3.2 0 0 0 4.4 3', 2.8]]);
o('rocket', 'Rocket', 'makers', { a: BLUE, b: RED, c: W, f: FLAME }, [['f', 'M13 21.6h6c0 4-1.6 7-3 9c-1.4-2-3-5-3-9Z'], ['b', 'M10.4 16.6l-4.6 7h5.6ZM21.6 16.6l4.6 7h-5.6Z'], ['c', 'M16 1.6c5.2 4.2 7.4 10.4 6.2 20H9.8c-1.2-9.6 1-15.8 6.2-20Z'], ['a', circ(16, 11.4, 2.7)]]);
o('light-blade', 'Light blade', 'makers', { a: '#5ef2c5', b: W, k: K }, [['a', 'M12.4 20L26 4', 3.6, 0.55], ['b', 'M12.4 20L26 4', 1.5], ['k', 'M6 27.6l6.4-7.6', 3.6]]);
o('code-tag', 'Code tag', 'makers', { a: TEAL }, [['a', 'M11 9L4 16l7 7M21 9l7 7l-7 7M18.4 6.4l-4.8 19.2', 2.4]]);
o('floppy', 'Floppy disk', 'makers', { a: BLUE, b: W, c: K }, [['a', 'M5 5h18l4 4v18H5Z'], ['b', rr(9, 16, 14, 11, 1) + rr(10, 5, 10, 6.4)], ['c', rr(16, 6, 2.6, 4.4)]]);
o('rubber-duck', 'Rubber duck', 'makers', { a: YELLOW, b: ORANGE, k: K }, [['a', circ(19, 10.4, 5.8) + 'M5 19.6c2 1 4.6.8 6.4-.6c1.4-1.2 3.6-2 6.4-2c5.4 0 9.6 2.6 9.6 6.4s-4.6 5.4-11 5.4S5 25.6 5 19.6Z'], ['b', 'M24 9.4l4.6 1.2l-4.6 2Z'], ['k', circ(20.6, 9, 0.9)]]);
o('grad-cap', 'Graduation cap', 'makers', { a: K, b: GOLD }, [['a', 'M16 6l14 6l-14 6L2 12ZM8 15.4v6c2.6 2.6 13.4 2.6 16 0v-6l-8 3.4Z'], ['b', 'M28 12.6V20', 1.2], ['b', circ(28, 21, 1.4)]]);
o('book', 'Open book', 'makers', { a: BLUE, b: W }, [['a', rr(2.6, 7, 26.8, 19, 1.6)], ['b', 'M4.6 9q6-2 11.4 1q5.4-3 11.4-1v14q-6-2-11.4 1q-5.4-3-11.4-1Z'], ['a', 'M16 10v14', 0.9]]);
o('pencil', 'Pencil', 'makers', { a: YELLOW, b: PINK, c: '#e0c08a', k: K }, [['a', 'M8.4 19.4L21 6.8l4.2 4.2L12.6 23.6Z'], ['b', 'M21 6.8l2.2-2.2a1.6 1.6 0 0 1 2.2 0l2 2a1.6 1.6 0 0 1 0 2.2L25.2 11Z'], ['c', 'M8.4 19.4L6 26l6.6-2.4Z'], ['k', 'M6 26l.9-2.5l1.6 1.6Z']]);
o('apple', 'Apple', 'makers', { a: RED, b: LEAF, c: BROWN }, [['c', 'M16 9.6q0-3.6 2-5.6', 1.4], ['b', leaf(17, 7, 7, 2.4, -20)], ['a', 'M16 9.4c-3-2.6-9.4-1.6-9.4 5.6c0 6.2 4.2 13 7.4 13c1 0 1.4-.6 2-.6s1 .6 2 .6c3.2 0 7.4-6.8 7.4-13c0-7.2-6.4-8.2-9.4-5.6Z']]);
o('ribbon', 'Awareness ribbon', 'makers', { a: PINK }, [['a', 'M16 3.6c-4.2 0-6.4 3-5.2 6.4L20.4 28l4-2.2L14.2 9.4c-.4-1.4.4-2.2 1.8-2.2s2.2.8 1.8 2.2L7.6 25.8l4 2.2L21.2 10c1.2-3.4-1-6.4-5.2-6.4Z']]);
o('planet', 'Planet', 'makers', { a: ORANGE, b: '#ffd9a8', c: PURPLE }, [['a', circ(16, 16, 8.6)], ['b', 'M8 13.4q8 3 16-1M8.6 19q7.4 2.4 14.8-1', 1.3, 0.6], ['c', ell(16, 16, 14.4, 4), 1.5]]);

/* ---------- St Patrick, harvest, others ---------- */
o('lucky-hat', 'Lucky hat', 'spring', { a: '#2f9e4f', b: K, c: GOLD }, [['a', rr(9.6, 5, 12.8, 16, 1.2) + rr(4.6, 20, 22.8, 4.4, 2.2)], ['b', rr(9.6, 15, 12.8, 4.4)], ['c', rr(13.6, 14.6, 4.8, 5.2, 0.6), 1.3]]);
o('pot-of-gold', 'Pot of gold', 'spring', { a: K, b: GOLD, c: YELLOW }, [['b', ell(11.6, 11.4, 3.2, 1.6) + ell(17, 9.6, 3.2, 1.6) + ell(21, 11.8, 3.2, 1.6) + ell(15, 12.6, 3.2, 1.6)], ['a', 'M5 13h22a1.6 1.6 0 0 1 0 3.2h-.6c2.4 5.4-.6 12.4-10.4 12.4S3.2 21.6 5.6 16.2H5A1.6 1.6 0 0 1 5 13Z'], ['c', 'M9.6 19a7 7 0 0 0 1.4 5', 1.2, 0.5]]);

export const ORNAMENTS = list;
export const ornamentMap = new Map(list.map((x) => [x.id, x]));

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
// Colours go straight into markup, so anything that is not part of a colour value is dropped first.
const paint = (c) => String(c).replace(/[^#\w(),.%\s/-]/g, '');
// The inside of an ornament as SVG markup, without the outer svg tag.
export function ornamentInner(orn, colors) {
  const col = { ...orn.colors, ...colors };
  let out = '';
  for (const [slot, d, width, opacity, dash] of orn.layers) {
    const c = paint(col[slot] || col.a || '#000');
    const cls = slot === 'f' || slot === 'g' ? ` class="trn-${slot === 'f' ? 'flame' : 'glow'}"` : '';
    const op = opacity != null && opacity !== 1 ? ` opacity="${opacity}"` : '';
    out += width
      ? `<path${cls} d="${d}" fill="none" stroke="${c}" stroke-width="${width}" stroke-linecap="${dash ? 'butt' : 'round'}" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ''}${op}/>`
      : `<path${cls} d="${d}" fill="${c}"${op}/>`;
  }
  return out;
}
// A whole ornament as an SVG string. Options: size in pixels, colors by slot, title for screen readers.
export function ornament(id, { size = 32, colors, title } = {}) {
  const orn = typeof id === 'string' ? ornamentMap.get(id) : id;
  if (!orn) throw new Error(`Toran has no ornament called "${id}".`);
  const label = title ? ` role="img" aria-label="${esc(title)}"` : ' aria-hidden="true"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="${size}" height="${size}"${label}>${ornamentInner(orn, colors)}</svg>`;
}
