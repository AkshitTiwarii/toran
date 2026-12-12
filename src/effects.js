// The effects: everything that moves on the canvas. Each one is plain data read by a behaviour in engine.js,
// so a new effect is a few lines here and never new drawing code.
// "light" holds the changes an effect makes on a pale page, where white snow would be invisible.

const CONFETTI = ['#ff4d6d', '#ffb703', '#06d6a0', '#4cc9f0', '#b388ff', '#ff8fab'];
const GOLDS = ['#ffd166', '#ffe9a8', '#f5b942', '#fff4cf'];
const PASTEL = ['#ffc8dd', '#bde0fe', '#caffbf', '#fdffb6', '#e2cfff'];
const GULAL = ['#e0218a', '#ffb703', '#12a59a', '#7b4bd1', '#ff5a3c', '#3fb950'];
const WARM = ['#ffb347', '#ff7a1a', '#ffd27a'];
const SNOW = ['#ffffff', '#eaf4ff'], SNOW_L = ['#a9c0de', '#b9cde6', '#c7d6ea'];
const BALLOONS = [{ a: '#ff4d6d' }, { a: '#ffb703' }, { a: '#06d6a0' }, { a: '#4cc9f0' }, { a: '#b388ff' }];
const LEAVES = [{ a: '#e0522a', b: '#8a3a1a' }, { a: '#d9822b', b: '#8a4b1a' }, { a: '#f2c230', b: '#a8801a' }, { a: '#b8402a', b: '#6e2416' }];
const KITES = [{ a: '#e0218a', b: '#ffd23f', c: '#12a59a' }, { a: '#ff7a1a', b: '#fff3d6', c: '#7b4bd1' }, { a: '#12a59a', b: '#ffb703', c: '#e0218a' }, { a: '#7b4bd1', b: '#ff8fab', c: '#ffd23f' }];
const FLAKES = ['snowflake-fern', 'snowflake-star', 'snowflake-plate', 'snowflake-needle', 'snowflake-crown', 'snowflake-lace', 'snowflake-arrow', 'snowflake-bold'];
const FW = [['#ff5d5d', '#ffd166'], ['#5ee7ff', '#b8f2ff'], ['#c77dff', '#ffc8dd'], ['#7cff6b', '#d9ff8a'], ['#ffd166', '#fff1c1'], ['#ff8fab', '#ffe5ec'], ['#ff9f1c', '#ffe066']];
const FW_GOLD = [['#ffd166', '#fff1c1'], ['#ffb84d', '#ffe9a8']];

const list = [];
const add = (kind) => (id, name, group, o) => list.push({ id, name, group, kind, ...o });
const F = add('flow'), W = add('fireworks'), E = add('emit'), P = add('pointer'), S = add('sky');

/* ---------- snow and cold ---------- */
F('snow', 'Snow', 'snow', { size: [2, 6], vy: [30, 80], sway: [8, 30], count: 140, alpha: [0.5, 1], depthFade: true, colors: SNOW, light: { colors: SNOW_L } });
F('snow-gentle', 'Gentle snow', 'snow', { size: [2, 5], vy: [16, 42], sway: [10, 34], count: 60, alpha: [0.5, 1], depthFade: true, colors: SNOW, light: { colors: SNOW_L } });
F('snow-blizzard', 'Blizzard', 'snow', { size: [1.5, 5], vy: [120, 260], vx: [-260, -120], sway: [2, 10], count: 320, alpha: [0.4, 1], depthFade: true, colors: SNOW, light: { colors: SNOW_L } });
F('snow-crystals', 'Snow crystals', 'snow', { sprites: FLAKES, size: [12, 30], vy: [18, 52], sway: [10, 40], spin: [8, 40], count: 34, alpha: [0.6, 1], depthFade: true, light: { tints: [{ a: '#9db8da' }, { a: '#b3c8e4' }] } });
F('snow-bokeh', 'Soft snow', 'snow', { shape: 'soft', size: [18, 70], vy: [14, 40], sway: [10, 30], count: 46, alpha: [0.15, 0.5], colors: SNOW, light: { colors: ['#b9cde6'], alpha: [0.25, 0.6] } });
F('snow-settle', 'Settling snow', 'snow', { size: [2, 6], vy: [34, 86], sway: [8, 26], count: 150, alpha: [0.6, 1], colors: SNOW, settle: 44, light: { colors: ['#dbe6f4', '#c7d6ea'] } });
F('sleet', 'Sleet', 'snow', { shape: 'streak', size: [1, 1.7], vy: [300, 460], vx: [-90, -50], len: 0.02, count: 120, alpha: [0.4, 0.9], colors: ['#dff1ff'], light: { colors: ['#93aecf'] } });
S('frost', 'Frost at the corners', 'snow', { sky: 'frost', colors: ['#e8f4ff'], light: { colors: ['#9db8da'] } });
E('snow-puffs', 'Snowball puffs', 'snow', { emitters: [{ x: [0.1, 0.9], y: [0.2, 0.8], burst: [14, 22], every: [1.2, 2.4], speed: [30, 190], life: [0.6, 1.3], g: 240, drag: 0.2, shape: 'dot', size: [2, 5], colors: SNOW }], light: { emitters: [{ x: [0.1, 0.9], y: [0.2, 0.8], burst: [14, 22], every: [1.2, 2.4], speed: [30, 190], life: [0.6, 1.3], g: 240, drag: 0.2, shape: 'dot', size: [2, 5], colors: SNOW_L }] } });

/* ---------- rain and weather ---------- */
const RAIN = ['#bcd7f5'], RAIN_L = ['#7f9fc4'];
F('rain', 'Rain', 'weather', { shape: 'streak', size: [1, 1.8], vy: [620, 900], vx: [-90, -60], len: 0.03, count: 150, alpha: [0.25, 0.6], colors: RAIN, light: { colors: RAIN_L } });
F('rain-heavy', 'Monsoon rain', 'weather', { shape: 'streak', size: [1, 2], vy: [800, 1150], vx: [-220, -160], len: 0.035, count: 340, alpha: [0.25, 0.65], colors: RAIN, light: { colors: RAIN_L } });
F('drizzle', 'Drizzle', 'weather', { shape: 'streak', size: [0.8, 1.2], vy: [300, 420], vx: [-30, -10], len: 0.02, count: 80, alpha: [0.3, 0.6], colors: RAIN, light: { colors: RAIN_L } });
F('fog', 'Fog', 'weather', { shape: 'soft', from: 'left', size: [240, 460], vx: [8, 22], count: 12, alpha: [0.05, 0.13], band: [0.1, 1], parallax: false, colors: ['#ffffff'], light: { colors: ['#9aa7b8'] } });
F('mist', 'Low mist', 'weather', { shape: 'soft', from: 'left', size: [200, 380], vx: [6, 16], count: 9, alpha: [0.08, 0.18], band: [0.82, 1.05], parallax: false, colors: ['#ffffff'], light: { colors: ['#9aa7b8'] } });
F('clouds', 'Passing clouds', 'weather', { sprites: ['cloud'], from: 'left', size: [70, 150], vx: [8, 22], count: 6, alpha: [0.5, 0.9], band: [0.02, 0.3], light: { tints: [{ a: '#dfe8f2' }] } });
S('lightning', 'Lightning', 'weather', { sky: 'lightning', colors: ['#f4f0ff', '#cfc6ff'], light: { colors: ['#6b5fb5', '#b9b0e8'] } });
S('rainbow', 'Rainbow', 'weather', { sky: 'rainbow', colors: ['#ff5d5d', '#ff9f1c', '#ffd166', '#5fd38d', '#4cc9f0', '#8f7cf0'] });
S('sunrays', 'Sun rays', 'weather', { sky: 'sunrays', colors: ['#ffd166', '#ffe9a8'], alpha: 0.1, light: { alpha: 0.16 } });
F('sun-motes', 'Sun motes', 'weather', { from: 'any', size: [1, 3], wander: { speed: [4, 14], turn: 60 }, count: 50, alpha: [0.2, 0.7], twinkle: 1.5, colors: GOLDS, light: { colors: ['#e0a93a', '#d99a2b'] } });
F('paper-boats', 'Paper boats', 'weather', { sprites: ['paper-boat'], from: 'left', size: [26, 40], vx: [18, 34], bob: 3, tilt: 6, count: 4, band: [0.9, 0.95], parallax: false, light: { tints: [{ a: '#e8edf5', b: '#9fd3ff' }] } });

/* ---------- petals and leaves ---------- */
const PETAL = { sprites: ['sakura-petal'], size: [10, 20], vy: [30, 70], vx: [10, 40], sway: [20, 50], spin: [20, 80], flip: [1.5, 3.5], count: 46 };
F('petals-sakura', 'Cherry petals', 'petals', { ...PETAL });
F('petals-rose', 'Rose petals', 'petals', { ...PETAL, tints: [{ a: '#e5383b', b: '#a4161a' }, { a: '#ff5c7a', b: '#c9184a' }] });
F('petals-marigold', 'Marigold petals', 'petals', { ...PETAL, vx: [-10, 20], tints: [{ a: '#ff9a1f', b: '#f28c28' }, { a: '#ffd23f', b: '#ffb703' }] });
F('blossoms', 'Blossoms', 'petals', { sprites: ['sakura', 'blossom', 'sakura-petal'], size: [12, 24], vy: [26, 60], vx: [6, 30], sway: [20, 50], spin: [10, 60], count: 34 });
F('flower-shower', 'Flower shower', 'petals', { sprites: ['marigold', 'marigold', 'blossom', 'daisy', 'lotus'], size: [14, 28], vy: [40, 90], sway: [16, 40], spin: [20, 90], count: 36 });
F('leaves-autumn', 'Autumn leaves', 'petals', { sprites: ['maple-leaf', 'oak-leaf', 'fall-leaf', 'ginkgo-leaf'], size: [16, 32], vy: [40, 90], vx: [10, 40], sway: [30, 70], spin: [20, 90], flip: [1, 3], count: 30 });
F('leaves-maple', 'Maple leaves', 'petals', { sprites: ['maple-leaf'], tints: LEAVES, size: [16, 34], vy: [40, 90], vx: [10, 40], sway: [30, 70], spin: [20, 90], flip: [1, 3], count: 28 });
F('leaves-ginkgo', 'Ginkgo leaves', 'petals', { sprites: ['ginkgo-leaf'], size: [14, 28], vy: [34, 76], sway: [30, 70], spin: [20, 90], flip: [1, 3], count: 30 });
F('leaves-mango', 'Mango leaves', 'petals', { sprites: ['mango-leaf'], size: [18, 32], vy: [40, 90], sway: [24, 60], spin: [30, 100], flip: [1, 2.6], count: 26 });
F('feathers', 'Peacock feathers', 'petals', { sprites: ['peacock-feather'], size: [26, 44], vy: [18, 42], sway: [30, 60], tilt: 24, count: 10 });
F('shamrocks', 'Shamrocks', 'petals', { sprites: ['shamrock', 'clover', 'shamrock'], size: [14, 26], vy: [34, 80], sway: [20, 50], spin: [20, 80], count: 32 });
F('seeds', 'Drifting seeds', 'petals', { from: 'any', size: [2, 4.5], wander: { speed: [10, 30], turn: 40, heading: -20 }, count: 36, alpha: [0.4, 0.9], colors: SNOW, light: { colors: ['#b8b3a6'] } });
E('leaf-gust', 'Gust of leaves', 'petals', { clickable: false, emitters: [{ x: -0.02, y: [0.15, 0.75], burst: [10, 18], every: [2.6, 5], angle: [-24, 18], speed: [320, 680], life: [2.4, 4], g: 70, drag: 0.45, shape: 'sprite', sprites: ['maple-leaf', 'oak-leaf', 'fall-leaf', 'ginkgo-leaf'], size: [16, 30], flip: true, spread: 40, fade: 'late' }] });

/* ---------- confetti and things that rain down ---------- */
const CONF = { shape: 'rect', size: [6, 12], vy: [70, 160], sway: [10, 40], spin: [90, 360], flip: [4, 10], count: 110 };
F('confetti', 'Confetti', 'confetti', { ...CONF, colors: CONFETTI });
F('confetti-gold', 'Gold confetti', 'confetti', { ...CONF, colors: GOLDS, light: { colors: ['#e0a93a', '#f5b942', '#c98a1d'] } });
F('confetti-pastel', 'Pastel confetti', 'confetti', { ...CONF, colors: PASTEL, light: { colors: ['#ff9fc0', '#8cc4f5', '#8fdc86', '#e8d44d', '#b99cf0'] } });
F('confetti-tricolor', 'Tricolour confetti', 'confetti', { ...CONF, colors: ['#ff9933', '#ffffff', '#138808'], light: { colors: ['#ff9933', '#138808', '#22408f'] } });
F('confetti-rainbow', 'Rainbow confetti', 'confetti', { ...CONF, colors: ['#e40303', '#ff8c00', '#ffed00', '#008026', '#24408e', '#732982'] });
F('streamers', 'Streamers', 'confetti', { shape: 'ribbon', size: [26, 46], vy: [50, 110], sway: [10, 30], count: 26, colors: CONFETTI });
F('glitter', 'Glitter', 'confetti', { size: [1.5, 3.5], vy: [20, 60], sway: [6, 20], twinkle: 9, count: 120, colors: GOLDS, light: { colors: ['#e0a93a', '#d99a2b', '#f5b942'] } });
F('hearts', 'Falling hearts', 'confetti', { sprites: ['heart', 'heart-shine', 'heart'], size: [12, 26], vy: [40, 90], sway: [16, 40], tilt: 14, count: 30 });
F('stars-fall', 'Falling stars', 'confetti', { sprites: ['star-5', 'sparkle', 'twinkle'], size: [10, 22], vy: [40, 100], sway: [10, 30], spin: [20, 120], twinkle: 3, count: 34, light: { tints: [{ a: '#f5b942' }] } });
F('coins', 'Lucky coins', 'confetti', { sprites: ['fortune-coin'], size: [16, 26], vy: [90, 170], sway: [6, 20], spin: [20, 80], flip: [3, 6], count: 22 });
F('red-envelopes', 'Red envelopes', 'confetti', { sprites: ['hongbao', 'hongbao', 'fortune-coin'], size: [18, 30], vy: [60, 120], sway: [14, 34], tilt: 18, count: 20 });
F('gifts', 'Raining gifts', 'confetti', { sprites: ['gift', 'bauble', 'stocking', 'candy-cane', 'gingerbread'], size: [18, 30], vy: [50, 110], sway: [12, 30], tilt: 16, count: 22 });
F('treats', 'Spooky treats', 'confetti', { sprites: ['candy-corn', 'pumpkin', 'ghost', 'bat'], size: [18, 30], vy: [50, 110], sway: [12, 30], tilt: 16, count: 22 });
F('eggs', 'Painted eggs', 'confetti', { sprites: ['egg-zigzag', 'egg-dots', 'egg-bands', 'chick'], size: [16, 26], vy: [50, 110], sway: [12, 30], tilt: 16, count: 22 });
F('sweets', 'Festival sweets', 'confetti', { sprites: ['laddoo', 'modak', 'laddoo', 'marigold'], size: [16, 26], vy: [50, 110], sway: [12, 30], spin: [10, 50], count: 22 });
F('caps', 'Graduation caps', 'confetti', { sprites: ['grad-cap'], size: [22, 36], vy: [60, 130], sway: [12, 30], spin: [30, 120], count: 16, light: {} });
F('code-rain', 'Code rain', 'confetti', { shape: 'text', chars: ['0', '1', '{', '}', '<', '>', '/', ';', '=', '(', ')'], size: [11, 18], vy: [80, 200], count: 70, alpha: [0.3, 0.9], colors: ['#5ef2c5', '#3fd6a8'], light: { colors: ['#12a59a', '#0d7f77'] } });
F('pi-digits', 'Digits of pi', 'confetti', { shape: 'text', chars: ['3', '1', '4', '1', '5', '9', '2', '6', '5', '3', 'π'], size: [12, 22], vy: [40, 110], count: 46, alpha: [0.35, 0.9], colors: ['#b79cf5', '#d9c8ff'], light: { colors: ['#7b4bd1', '#5a35a8'] } });
F('gulal-rain', 'Gulal splashes', 'confetti', { sprites: ['gulal-splash', 'gulal-burst', 'gulal-puff'], tints: GULAL.map((a) => ({ a })), size: [14, 34], vy: [50, 120], sway: [10, 26], spin: [20, 80], count: 34, alpha: [0.7, 1] });

/* ---------- things that rise, float and fly ---------- */
F('sky-lanterns', 'Sky lanterns', 'float', { sprites: ['sky-lantern'], from: 'bottom', size: [24, 48], vy: [-50, -20], sway: [8, 24], tilt: 5, count: 16, alpha: [0.75, 1], depthFade: true });
F('balloons', 'Balloons', 'float', { sprites: ['balloon'], tints: BALLOONS, from: 'bottom', size: [28, 48], vy: [-90, -40], sway: [10, 30], tilt: 6, count: 14 });
F('bubbles', 'Bubbles', 'float', { shape: 'ring', from: 'bottom', size: [10, 34], vy: [-70, -25], sway: [10, 30], count: 30, alpha: [0.4, 0.9], colors: ['#cfe9ff'], light: { colors: ['#86b6e0'] } });
F('fizz', 'Champagne fizz', 'float', { shape: 'ring', from: 'bottom', size: [3, 9], vy: [-160, -70], sway: [4, 12], count: 60, alpha: [0.5, 1], colors: ['#ffe9a8'], light: { colors: ['#d99a2b'] } });
F('embers', 'Embers', 'float', { shape: 'soft', from: 'bottom', size: [5, 12], vy: [-120, -40], sway: [10, 40], life: [2, 5], twinkle: 6, count: 60, colors: WARM, blend: 'lighter', prefill: true, light: { blend: null, colors: ['#ff7a1a', '#f28c28'] } });
F('hearts-rise', 'Rising hearts', 'float', { sprites: ['heart', 'heart-shine'], from: 'bottom', size: [12, 24], vy: [-110, -50], sway: [14, 36], tilt: 12, life: [3, 6], count: 26 });
F('ghosts', 'Ghosts', 'float', { sprites: ['ghost'], from: 'any', size: [26, 44], wander: { speed: [14, 30], turn: 30, bob: 10 }, count: 7, alpha: [0.35, 0.8], light: { tints: [{ a: '#dfe3ee' }] } });
F('bats', 'Bats', 'float', { sprites: ['bat'], tints: [{ a: '#8573ab' }], from: 'any', size: [18, 34], wander: { speed: [90, 170], turn: 120 }, flap: [9, 14], count: 9, light: { tints: [{ a: '#2a2230' }] } });
F('butterflies', 'Butterflies', 'float', { sprites: ['butterfly'], tints: [{ a: '#7b4bd1', b: '#ff6fa5' }, { a: '#ff9a1f', b: '#ffd23f' }, { a: '#12a59a', b: '#9fe8d5' }], from: 'any', size: [16, 26], wander: { speed: [40, 80], turn: 160 }, flap: [7, 11], count: 10 });
F('bees', 'Bees', 'float', { sprites: ['bee'], from: 'any', size: [12, 18], wander: { speed: [50, 90], turn: 200, face: true }, count: 7 });
F('fireflies', 'Fireflies', 'float', { shape: 'soft', from: 'any', size: [6, 14], wander: { speed: [8, 26], turn: 90 }, twinkle: 2.2, count: 34, colors: ['#e9ff70', '#c8f560'], blend: 'lighter', light: { blend: null, colors: ['#9dbb1e'] } });
F('kites', 'Kites', 'float', { sprites: ['kite'], tints: KITES, from: 'any', size: [28, 46], vx: [4, 14], sway: [20, 60], bob: 14, tilt: 14, count: 8, band: [0.04, 0.5] });
F('carp-streamers', 'Carp streamers', 'float', { sprites: ['koinobori'], tints: [{ a: '#3f8efc' }, { a: '#e5383b' }, { a: '#2a2230' }], from: 'right', size: [30, 50], vx: [-60, -30], sway: [0, 0], bob: 6, tilt: 5, count: 7, band: [0.06, 0.6] });
F('bokeh-warm', 'Warm bokeh', 'float', { shape: 'soft', from: 'any', size: [30, 110], wander: { speed: [3, 10], turn: 30 }, twinkle: 0.8, count: 22, alpha: [0.08, 0.3], colors: GOLDS, blend: 'lighter', light: { blend: null, colors: ['#f5b942', '#ffb347'], alpha: [0.1, 0.3] } });
F('bokeh-festive', 'Festive bokeh', 'float', { shape: 'soft', from: 'any', size: [30, 110], wander: { speed: [3, 10], turn: 30 }, twinkle: 0.8, count: 24, alpha: [0.08, 0.28], colors: CONFETTI, blend: 'lighter', light: { blend: null, alpha: [0.1, 0.3] } });

/* ---------- fireworks ---------- */
W('fireworks', 'Fireworks', 'fireworks', { palettes: FW });
for (const [shell, name] of [['peony', 'Peony shells'], ['ring', 'Ring shells'], ['willow', 'Willow shells'], ['palm', 'Palm shells'], ['chrysanthemum', 'Chrysanthemum shells'], ['crossette', 'Crossette shells'], ['star', 'Star shells'], ['strobe', 'Strobe shells'], ['spiral', 'Spiral shells'], ['saturn', 'Saturn shells'], ['glitter', 'Glitter shells']])
  W('fireworks-' + shell, name, 'fireworks', { shells: [shell], palettes: shell === 'willow' || shell === 'palm' ? FW_GOLD : FW });
W('fireworks-heart', 'Heart shells', 'fireworks', { shells: ['heart'], palettes: [['#ff4d6d'], ['#ff8fab'], ['#ff5d5d']] });
W('fireworks-gold', 'Gold fireworks', 'fireworks', { shells: ['willow', 'palm', 'glitter', 'chrysanthemum'], palettes: FW_GOLD });
W('fireworks-tricolor', 'Tricolour fireworks', 'fireworks', { shells: ['peony', 'ring', 'chrysanthemum'], palettes: [['#ff9933'], ['#ffffff'], ['#2fbf4a']], light: { palettes: [['#ff9933'], ['#22408f'], ['#138808']] } });
W('fireworks-finale', 'Grand finale', 'fireworks', { palettes: FW, rate: 3, volley: 3 });
W('fireworks-quiet', 'Quiet bursts', 'fireworks', { palettes: FW, shells: ['peony', 'ring', 'glitter', 'strobe'], launch: false, rate: 0.6, power: 0.7 });

/* ---------- crackers, fountains and cannons ---------- */
const SPARK = { life: [0.7, 1.5], g: 420, drag: 0.5, size: [1.4, 2.6], tail: 0.03, colors: GOLDS };
E('anar', 'Anar fountain', 'crackers', { blend: 'lighter', emitters: [{ x: 0.5, y: 1, angle: [-108, -72], speed: [260, 520], rate: 150, ...SPARK }], light: { emitters: [{ x: 0.5, y: 1, angle: [-108, -72], speed: [260, 520], rate: 150, ...SPARK, colors: ['#f5a623', '#e8590c', '#ffb703'] }] } });
E('anar-pair', 'Pair of anars', 'crackers', { blend: 'lighter', emitters: [{ x: 0.22, y: 1, angle: [-106, -74], speed: [240, 480], rate: 110, ...SPARK }, { x: 0.78, y: 1, angle: [-106, -74], speed: [240, 480], rate: 110, ...SPARK, colors: ['#ff8fab', '#ffd166', '#fff1c1'] }] });
E('chakri', 'Chakri spinner', 'crackers', { blend: 'lighter', emitters: [{ x: 0.5, y: 0.86, angle: [-7, 7], spin: 760, speed: [160, 320], rate: 190, life: [0.35, 0.8], g: 50, drag: 0.3, size: [1.4, 2.4], tail: 0.04, colors: ['#ffd166', '#ff6fb5', '#7cd8ff'] }] });
E('sparkler', 'Sparkler', 'crackers', { blend: 'lighter', emitters: [{ x: 0.5, y: 0.55, speed: [60, 280], rate: 260, life: [0.12, 0.42], g: 0, drag: 0.02, size: [1, 2], tail: 0.05, colors: ['#fff6d5', '#ffd97a'] }], light: { emitters: [{ x: 0.5, y: 0.55, speed: [60, 280], rate: 260, life: [0.12, 0.42], g: 0, drag: 0.02, size: [1, 2], tail: 0.05, colors: ['#f5a623', '#e8590c'] }] } });
const CANNON = { burst: [60, 90], every: [2.5, 4], speed: [500, 1050], life: [2.2, 3.6], g: 520, drag: 0.25, shape: 'rect', size: [6, 11], fade: 'late' };
E('cannons', 'Confetti cannons', 'crackers', { emitters: [{ x: 0.02, y: 1, angle: [-75, -50], ...CANNON, colors: CONFETTI, delay: 0.3 }, { x: 0.98, y: 1, angle: [-130, -105], ...CANNON, colors: CONFETTI, delay: 0.5 }] });
E('popper', 'Party popper', 'crackers', { emitters: [{ x: 0.5, y: 1.02, angle: [-112, -68], ...CANNON, burst: [80, 120], every: [3, 5], colors: CONFETTI, delay: 0.3 }] });
E('gold-pop', 'Gold pop', 'crackers', { emitters: [{ x: 0.5, y: 1.02, angle: [-108, -72], ...CANNON, shape: 'dot', size: [2, 4.5], burst: [70, 100], colors: GOLDS, delay: 0.3 }], light: { emitters: [{ x: 0.5, y: 1.02, angle: [-108, -72], ...CANNON, shape: 'dot', size: [2, 4.5], burst: [70, 100], colors: ['#e0a93a', '#f5b942', '#c98a1d'], delay: 0.3 }] } });
const POWDER = { shape: 'soft', life: [1.4, 2.6], g: -6, drag: 0.08, size: [50, 120], grow: 1.6, alpha: 0.5, colors: GULAL };
E('gulal-clouds', 'Gulal clouds', 'crackers', { emitters: [{ x: [0.08, 0.92], y: [0.25, 0.85], burst: [8, 14], every: [0.5, 1.1], speed: [20, 140], ...POWDER, delay: 0.1 }] });
E('gulal-cannons', 'Gulal cannons', 'crackers', { emitters: [{ x: 0.02, y: 1, angle: [-72, -40], burst: [16, 24], every: [1.6, 2.8], speed: [300, 760], ...POWDER, g: 160, drag: 0.12, delay: 0.2 }, { x: 0.98, y: 1, angle: [-140, -108], burst: [16, 24], every: [1.6, 2.8], speed: [300, 760], ...POWDER, g: 160, drag: 0.12, delay: 0.6 }] });
E('pichkari-jets', 'Pichkari jets', 'crackers', { emitters: [{ x: -0.01, y: 0.62, angle: [-38, -18], speed: [520, 760], rate: 90, life: [1.2, 1.8], g: 520, drag: 0.6, size: [2.4, 4], tail: 0.03, colors: ['#e0218a', '#ff5ca8'] }, { x: 1.01, y: 0.62, angle: [-162, -142], speed: [520, 760], rate: 90, life: [1.2, 1.8], g: 520, drag: 0.6, size: [2.4, 4], tail: 0.03, colors: ['#12a59a', '#5fd3c9'] }] });
E('heart-fountain', 'Heart fountain', 'crackers', { emitters: [{ x: 0.5, y: 1.02, angle: [-116, -64], speed: [320, 640], rate: 13, life: [2, 3], g: 380, drag: 0.5, shape: 'sprite', sprites: ['heart', 'heart-shine'], size: [14, 26], fade: 'late' }] });
E('star-fountain', 'Star fountain', 'crackers', { emitters: [{ x: 0.5, y: 1.02, angle: [-116, -64], speed: [320, 640], rate: 15, life: [2, 3], g: 380, drag: 0.5, shape: 'sprite', sprites: ['star-5', 'sparkle'], size: [12, 24], fade: 'late' }] });
E('bonfire-embers', 'Bonfire embers', 'crackers', { blend: 'lighter', emitters: [{ x: 0.5, y: 1, spread: 90, angle: [-112, -68], speed: [60, 220], rate: 60, life: [1.2, 2.8], g: -40, drag: 0.4, shape: 'soft', size: [5, 11], colors: WARM, strobe: 9 }], light: { emitters: [{ x: 0.5, y: 1, spread: 90, angle: [-112, -68], speed: [60, 220], rate: 60, life: [1.2, 2.8], g: -40, drag: 0.4, shape: 'soft', size: [5, 11], colors: ['#ff7a1a', '#f28c28'] }] } });

/* ---------- the sky ---------- */
S('stars', 'Stars', 'sky', { sky: 'stars', count: 90, colors: ['#ffffff', '#ffe9a8', '#cfe3ff'], light: { colors: ['#e0a93a', '#b9a15c', '#8fa9cf'] } });
S('starry-night', 'Starry night', 'sky', { sky: 'stars', count: 150, band: 1, shooting: 0.5, colors: ['#ffffff', '#ffe9a8', '#cfe3ff'], light: { colors: ['#e0a93a', '#b9a15c', '#8fa9cf'] } });
S('shooting-stars', 'Shooting stars', 'sky', { sky: 'stars', count: 40, shooting: 2.4, colors: ['#ffffff', '#ffe9a8'], light: { colors: ['#e0a93a', '#b9a15c'] } });
S('aurora', 'Aurora', 'sky', { sky: 'aurora', colors: ['#3dffb0', '#35d0ff', '#9a6bff'], alpha: 0.42 });
S('aurora-rose', 'Rose aurora', 'sky', { sky: 'aurora', colors: ['#ff6fb5', '#b388ff', '#ffb86b'], alpha: 0.4 });
S('moon', 'Tonight’s moon', 'sky', { sky: 'moon', colors: ['#fff3c4', '#ffe9a8'], light: { colors: ['#e8c765', '#f5dc8a'] } });
S('diya-glow', 'Lamp glow', 'sky', { sky: 'glow', colors: ['#ff9a1f'], alpha: 0.34, height: 0.42 });
S('dusk-glow', 'Dusk glow', 'sky', { sky: 'glow', colors: ['#e0218a'], alpha: 0.22, height: 0.5, top: true, pulse: 0.6 });
S('cold-glow', 'Cold light', 'sky', { sky: 'glow', colors: ['#7cc4ff'], alpha: 0.22, height: 0.5, top: true, pulse: 0.5 });

/* ---------- the pointer ---------- */
P('trail-sparkle', 'Sparkle trail', 'pointer', { blend: 'lighter', trail: { per: 0.16, speed: [10, 70], life: [0.3, 0.8], g: 60, size: [1.4, 2.6], tail: 0.04, colors: GOLDS }, light: { trail: { per: 0.16, speed: [10, 70], life: [0.3, 0.8], g: 60, size: [1.4, 2.6], tail: 0.04, colors: ['#f5a623', '#e8590c'] } } });
P('trail-stars', 'Star trail', 'pointer', { trail: { per: 0.05, speed: [6, 40], life: [0.5, 1], g: 30, shape: 'sprite', sprites: ['sparkle', 'star-5', 'twinkle'], size: [8, 16] } });
P('trail-snow', 'Snow trail', 'pointer', { trail: { per: 0.14, speed: [4, 30], life: [0.8, 1.6], g: 60, drag: 0.3, shape: 'dot', size: [2, 5], colors: SNOW }, light: { trail: { per: 0.14, speed: [4, 30], life: [0.8, 1.6], g: 60, drag: 0.3, shape: 'dot', size: [2, 5], colors: SNOW_L } } });
P('trail-hearts', 'Heart trail', 'pointer', { trail: { per: 0.04, speed: [6, 30], life: [0.8, 1.4], g: -60, shape: 'sprite', sprites: ['heart', 'heart-shine'], size: [10, 18], upright: true } });
P('trail-petals', 'Petal trail', 'pointer', { trail: { per: 0.05, speed: [6, 40], life: [0.9, 1.6], g: 80, drag: 0.3, shape: 'sprite', sprites: ['sakura-petal'], size: [9, 16] } });
P('trail-gulal', 'Gulal trail', 'pointer', { trail: { per: 0.06, speed: [4, 30], life: [0.7, 1.3], g: -8, shape: 'soft', size: [26, 54], grow: 1.2, alpha: 0.5, colors: GULAL } });
P('trail-fire', 'Fire trail', 'pointer', { blend: 'lighter', trail: { per: 0.14, speed: [4, 30], life: [0.4, 0.9], g: -120, shape: 'soft', size: [8, 18], colors: WARM }, light: { trail: { per: 0.14, speed: [4, 30], life: [0.4, 0.9], g: -120, shape: 'soft', size: [8, 18], colors: ['#ff7a1a', '#f28c28'] } } });
P('trail-confetti', 'Confetti trail', 'pointer', { trail: { per: 0.1, speed: [10, 70], life: [0.7, 1.3], g: 220, shape: 'rect', size: [5, 9], colors: CONFETTI } });
P('click-confetti', 'Confetti on click', 'pointer', { click: { burst: 46, speed: [80, 420], life: [0.9, 1.7], g: 520, drag: 0.2, shape: 'rect', size: [5, 10], colors: CONFETTI } });
P('click-firework', 'Firework on click', 'pointer', { blend: 'lighter', click: { shell: 'any', palettes: FW, power: 150 } });
P('click-hearts', 'Hearts on click', 'pointer', { click: { burst: 12, speed: [60, 240], life: [0.9, 1.5], g: 160, drag: 0.3, shape: 'sprite', sprites: ['heart', 'heart-shine'], size: [12, 22], upright: true } });
P('click-gulal', 'Gulal on click', 'pointer', { click: { burst: 12, speed: [20, 200], life: [1, 1.8], g: -6, drag: 0.08, shape: 'soft', size: [40, 90], grow: 1.6, alpha: 0.5, colors: GULAL } });
P('click-stars', 'Stars on click', 'pointer', { click: { burst: 14, speed: [80, 300], life: [0.8, 1.4], g: 200, drag: 0.3, shape: 'sprite', sprites: ['star-5', 'sparkle'], size: [10, 20] } });
P('click-snow', 'Snowburst on click', 'pointer', { click: { burst: 30, speed: [40, 260], life: [0.7, 1.4], g: 260, drag: 0.2, shape: 'dot', size: [2, 5], colors: SNOW }, light: { click: { burst: 30, speed: [40, 260], life: [0.7, 1.4], g: 260, drag: 0.2, shape: 'dot', size: [2, 5], colors: SNOW_L } } });
P('click-petals', 'Petals on click', 'pointer', { click: { burst: 16, speed: [60, 260], life: [1, 1.8], g: 220, drag: 0.3, shape: 'sprite', sprites: ['marigold', 'sakura-petal', 'blossom'], size: [10, 20] } });
P('click-coins', 'Coins on click', 'pointer', { click: { burst: 10, speed: [120, 360], life: [0.9, 1.5], g: 620, drag: 0.4, shape: 'sprite', sprites: ['fortune-coin'], size: [14, 22] } });

/* ---------- late additions ---------- */
F('school', 'School day', 'confetti', { sprites: ['apple', 'book', 'pencil', 'grad-cap'], size: [18, 30], vy: [50, 110], sway: [12, 30], tilt: 18, count: 20 });
F('ducks', 'Rubber ducks', 'confetti', { sprites: ['rubber-duck'], size: [20, 34], vy: [50, 110], sway: [14, 34], tilt: 20, count: 18 });
F('poppies', 'Poppies', 'petals', { sprites: ['poppy'], size: [14, 26], vy: [30, 70], sway: [18, 44], spin: [10, 60], count: 30 });
F('lotus-drift', 'Drifting lotus', 'petals', { sprites: ['lotus'], size: [20, 36], vy: [18, 44], sway: [20, 50], tilt: 10, count: 14 });
F('rockets', 'Launch day', 'float', { sprites: ['rocket'], from: 'bottom', size: [24, 40], vy: [-260, -140], sway: [2, 8], count: 7, parallax: false, light: { tints: [{ c: '#d5dde9' }] } });
F('hearts-pride', 'Rainbow hearts', 'float', { sprites: ['heart'], tints: [{ a: '#e40303' }, { a: '#ff8c00' }, { a: '#ffcf00' }, { a: '#008026' }, { a: '#24408e' }, { a: '#732982' }], from: 'bottom', size: [14, 30], vy: [-80, -30], sway: [10, 30], tilt: 10, count: 26 });

export const EFFECTS = list;
export const effectMap = new Map(list.map((x) => [x.id, x]));
