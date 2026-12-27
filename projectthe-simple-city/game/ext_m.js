/* =====================================================================
   36. ED GATE, DISASTER INTENSITY, STORMS, TSUNAMI AS A TOOL
   ===================================================================== */
Object.assign(Light, { ED: 4000, earned: 0 });
// a getter, not a value: Object.assign would freeze it at its first result
Object.defineProperty(Light, 'edReady', { get() { return this.earned >= this.ED; }, enumerable: false });
const lightAdd0 = Light.add;
Light.add = function (n, why) { this.earned = Math.max(this.earned, this.bal) + n; localStorage.setItem('simplecity.earned', String(this.earned)); lightAdd0.call(this, n, why); };
Light.load0 = Light.load;
Light.load = function () {
  Light.load0.call(this);
  const e = localStorage.getItem('simplecity.earned');
  this.earned = e === null ? Math.max(this.bal, 40) : Math.max(+e || 0, this.bal); // older saves: assume what they hold was earned
};
const lightTick0 = lightTick;
lightTick = function (w) { const b = Light.bal; lightTick0(w); if (Light.bal !== b) localStorage.setItem('simplecity.earned', String(Light.earned)); };

City.intensity = +(localStorage.getItem('simplecity.intensity') || 2);
const INT_K = [0, 0.55, 1, 1.6, 2.4]; // destructive force per intensity
function setIntensity(v) { City.intensity = clamp(v, 1, 4); localStorage.setItem('simplecity.intensity', String(City.intensity)); if (!$('#drawer').hidden) drawDock(); }
/** Extreme force and the Atomic Bomb are the ED tier. */
function edBlocked(what) {
  if (Light.edReady || City.w?.sandbox) return false;
  toast(t('toast.noed', fmt(Light.ED - Light.earned), fmt(Light.earned)), 'warn');
  $('#edbar') && ($('#edbar').hidden = false);
  return true;
}

/* ---------- Storm & Strong Wind ---------- */
Disaster.storm = function (w, x, y) {
  const I = City.intensity, k = INT_K[I];
  City.weather = { w, x, y, I, k, t: 0, life: 14 + I * 7, last: performance.now(), bolt: 0, gust: 0 };
  City.disasterUntil = performance.now() + City.weather.life * 1000;
  City.wind = 0; Music.siren(1); Music.thunder();
  toast(t('toast.storm', I), 'bad', x, y);
};
Disaster.tsunami = function (w, x, y) {
  const I = City.intensity, k = INT_K[I];
  let best = null, bd = 1e9;
  for (let r = 0; r <= 60 && !best; r++) for (let j = -r; j <= r && !best; j++) {
    const i = r - Math.abs(j), nx = x + j, ny = y + i;
    for (const [a, b] of [[nx, ny], [nx, y - i]]) if (w.inside(a, b) && w.water(b * w.n + a)) { const d = Math.hypot(a - x, b - y); if (d < bd) { bd = d; best = [a, b]; } }
  }
  if (!best) return toast(t('toast.notsu'), 'bad');
  if (!startTsunami(w, best[0], best[1], clamp(0.28 + k * 0.42, 0.2, 1.3), 0.6)) toast(t('toast.small'), 'bad');
};
const quake1 = Disaster.quake;
Disaster.quake = function (w, x, y) { quake1(w, x, y); };
const tornado1 = Disaster.tornado;
Disaster.tornado = function (w, x, y) { tornado1(w, x, y); if (City.storm) City.storm.life = 8 + City.intensity * 4; };
const meteor1 = Disaster.meteor;
Disaster.meteor = function (w, x, y) { meteor1(w, x, y); if (City.meteor) City.meteor.r = 2 + Math.round(City.intensity * 0.9); };
const impact2 = impact;
impact = function (w, x, y, r) { impact2(w, x, y, City.meteor?.r || r); };

function stepWeather(now) {
  const S = City.weather; if (!S || S.w !== City.w) return;
  const dt = Math.min(0.1, (now - S.last) / 1000); S.last = now;
  if (City.paused) return;
  S.t += dt; S.gust = 0.45 + 0.55 * Math.abs(Math.sin(S.t * 0.7)) * (0.6 + S.k * 0.3);
  City.wind = S.gust;
  const w = S.w;
  if (now > S.bolt) {
    S.bolt = now + (2600 - S.I * 420) * (0.4 + Math.random());
    const bx = S.x + (Math.random() - 0.5) * 60, by = S.y + (Math.random() - 0.5) * 60;
    FX.bolts.push({ x: bx, y: by, t: now, seed: (Math.random() * 1e6) | 0 });
    flash(bx, by, 14, '205,225,255', 260, REDUCED ? 0 : 0.1 + S.I * 0.03); Music.thunder();
    if (w.inside(bx | 0, by | 0) && Math.random() < 0.05 * S.k) { const b = w.bid[(by | 0) * w.n + (bx | 0)] - 1; if (b >= 0 && !(w.fl[b] & F.FIRE)) { w.fl[b] |= F.FIRE; w.aux[b] = 0; } }
  }
  if (!City.paused && Math.random() < dt * 26) emit('splash', S.x + (Math.random() - 0.5) * 46, S.y + (Math.random() - 0.5) * 46, 1, { up: 6, z: 3, speed: 0.5 });
  // the wind tears at trees and weak structures, and the rain puts fires out
  if (Math.random() < dt * 2.2 * S.k) {
    const x = (S.x + (Math.random() - 0.5) * 50) | 0, y = (S.y + (Math.random() - 0.5) * 50) | 0;
    if (w.inside(x, y)) {
      const i = y * w.n + x, b = w.bid[i] - 1;
      if (b >= 0) { if (w.fl[b] & F.FIRE) { w.fl[b] &= ~F.FIRE; w.aux[b] = 0; } else if (Math.random() < 0.03 * S.k && spriteFor(w, b, 0).ay < 40) wreck(w, x, y, 1, 0); }
      else if ((w.terr[i] >> 3 & 7) && Math.random() < 0.22 * S.k) { w.clearDeco(x, y); if (Math.random() < 0.3) makeRubble(w, x, y); }
    }
  }
  for (let b = 0; b < w.nb && S.t > 2; b++) if (w.bt[b] && w.fl[b] & F.FIRE && Math.random() < 0.0009) { w.fl[b] &= ~F.FIRE; w.aux[b] = 0; }
  if (S.t > S.life) { City.weather = null; City.wind = 0; after(w); toast(t('toast.stormend')); }
}
function drawWeather(now, z) {
  const S = City.weather; if (!S || S.w !== City.w) return;
  const g = G2, { W, H } = View, n = 60 + S.I * 70, a = REDUCED ? 0.12 : 0.3 + S.I * 0.06;
  g.strokeStyle = `rgba(200,225,245,${a})`; g.lineWidth = Math.max(1, z * 0.9); g.beginPath();
  const tilt = -0.32 * S.gust, seed = (now / 16) | 0;
  for (let k = 0; k < n; k++) {
    const h = hash2(k, seed), h2 = hash2(seed, k);
    const x = ((h % 1000) / 1000 * (W + 200)) - 100 + ((now * 0.35 * S.gust) % (W + 200)), y = ((h2 % 1000) / 1000) * (H + 120) - 60 + ((now * (0.9 + S.I * 0.25)) % (H + 120));
    const X = (x % (W + 200)) - 100, Y = (y % (H + 120)) - 60, L = 12 + S.I * 7;
    g.moveTo(X, Y); g.lineTo(X + tilt * L, Y + L);
  }
  g.stroke();
  g.fillStyle = `rgba(30,44,60,${0.1 + S.I * 0.045})`; g.fillRect(0, 0, W, H);
}
const monitor0 = monitorDisasters;
monitorDisasters = function (now) { monitor0(now); stepWeather(now); };
const drawFx5 = drawFx;
drawFx = function (now, z, ox, oy) { drawFx5(now, z, ox, oy); drawWeather(now, z); };
const clearFx0 = clearFx;
clearFx = function () { clearFx0(); City.weather = null; City.wind = 0; };
/* =====================================================================
   38. SWAT HQ, MORE SCHOOLS AND DECORATIONS
   ===================================================================== */
Object.assign(ART, {
  swat: { s: 2, v: 1, h: 56, fn(V, l) {
    V.gnd(0, 0, 32, 32, PAVE); V.gnd(0, 24, 32, 8, TARMAC);
    const H = 13 + l * 4, c = 0x37474f;
    V.box(2, 2, 0, 28, 20, H, c, {
      f: ANY(
        RECT(11, 0, 6, 6, 0x1c2a2e),
        BAND(H - 3, H - 1, 0xffc73a),
        WN(0x5b7f95, { su: 4, sv: 5, ov: 2 })
      ),
      tf: RIM(0xffc73a, 0x26333a)
    });
    V.box(4, 20, 0, 24, 3, H - 4, 0x2b3a42, { f: RECT(2, 0, 20, 3, 0x101a1e) });
    V.box(12, 4, H, 8, 8, 4, 0x26333a, { tf: RIM(0xffc73a, 0x37474f) });
    for (const [x, y] of [[13, 5], [17, 5]]) V.line(x, y, H + 4, x, y, H + 12, 0x9aa6ac);
    V.box(2, 2, H - 2, 2, 2, 2, 0x3f7fff);
    V.box(28, 2, H - 2, 2, 2, 2, 0xff4030);
    for (let i = 0; i < 2 + l; i++) {
      V.car(4 + i * 8, 26, 0, 0x22303a);
      V.box(5 + i * 8, 27, 3, 1, 1, 1, 0x3f7fff);
      V.box(7 + i * 8, 27, 3, 1, 1, 1, 0xff4030);
    }
    if (l > 1) V.cyl(26, 6, H, 12, 1.2, 0x9aa6ac, { top: 0xff4030 });
  } },
  kinder: { s: 1, v: 2, h: 32, fn(V, l, v) {
    const c = [0xf6e2b8, 0xdceaf0][v], r = [0xe0732f, 0x4a9ad4][v];
    V.gnd(0, 0, 16, 16, (x, y) => y > 11 ? noisy(0xd8c897, 0.06)(x, y) : LAWN(x, y));
    V.box(1, 2, 0, 13, 9, 7 + l * 2, c, { f: ANY(RECT(5, 0, 3, 4, 0x7a4a2c), WN(0x7fc4ef, { su: 4, sv: 5, ov: 2, hv: 2 })), top: SH(c, 1.1) });
    V.gable(0, 1, 7 + l * 2, 15, 11, 0, r, c, 0.7);
    V.gnd(2, 12, 5, 3, 0xe8dcc0); V.box(3, 13, 0, 1, 1, 3, 0xe0732f); V.box(5, 12, 0, 3, 1, 2, 0x5da343);
    V.box(10, 12, 0, 4, 3, 1, 0xf2f2ea, { top: 0xffc73a });
    if (l > 0) { V.box(11, 3, 7 + l * 2, 2, 2, 5, 0xc9cbc3); V.dot(12, 4, 12 + l * 2, 0xe0732f); }
    V.tree(1, 13, 2, 1);
  } },
  highschool: { s: 3, v: 1, h: 64, fn(V, l) {
    V.gnd(0, 0, 48, 48, LAWN); V.gnd(2, 38, 44, 8, noisy(0xc77a52, 0.05)); V.gnd(20, 30, 6, 18, PAVE);
    for (let x = 4; x < 44; x += 8) V.gnd(x, 39, 2, 6, 0xf0e6d0);
    const c = 0xd9b48a, H = 15 + l * 4;
    V.box(3, 4, 0, 42, 24, H, c, { f: ANY(BAND(H - 2, H, 0x8f6240), WN(0x4f7488, { su: 5, wu: 3, sv: 6, hv: 3, ov: 2 })), tf: RIM(0xf4e6b8, 0x9a8f7a) });
    V.box(18, 24, 0, 12, 8, H + 6, 0xe8d6b0, { f: ANY(RECT(3, 0, 6, 7, 0x4b3528), BAND(H + 2, H + 4, 0x2f7dc0)), top: 0xa89878 });
    V.hip(17, 23, H + 6, 14, 10, 0x8f4a3a, 0.8);
    V.line(24, 28, H + 12, 24, 28, H + 22, 0xd5d8d2); V.box(24, 28, H + 20, 4, 1, 2, 0x2f7dc0);
    for (let i = 0; i < 2 + l; i++) V.box(6 + i * 14, 6, H, 6, 5, 3, 0x9aa6ac);
    for (const [x, y] of [[4, 33], [12, 33], [36, 33], [44, 33]]) V.tree(x, y, 2.8, 1);
    V.gnd(34, 32, 12, 12, 0x6fae42); for (let x = 35; x < 45; x += 2) V.gnd(x, 33, 1, 10, 0xf0f0e6);
  } },
  academy: { s: 3, v: 1, h: 84, fn(V, l) {
    V.gnd(0, 0, 48, 48, PAVE); V.gnd(2, 40, 44, 6, LAWN); const H = 26 + l * 8, c = 0xe6e2d6;
    V.box(3, 3, 0, 42, 34, H, c, { f: ANY(RECT(16, 0, 10, 10, 0x35505f), WN(0x4f8fb0, { su: 4, wu: 3, sv: 6, hv: 3, ov: 2, lit: 0.25 })), tf: RIM(0xffffff, 0x9aa6ac) });
    V.box(14, 34, 0, 20, 6, H + 8, 0xd8d2c2, { f: ANY(RECT(6, 0, 8, 9, 0x9fd4e6), BAND(H + 4, H + 6, 0x2f7dc0)) });
    for (let i = 0; i < 5; i++) V.box(16 + i * 4, 30, 0, 2, 4, H + 12, 0xf2efe4);
    V.hip(13, 29, H + 12, 22, 12, 0x4f7f9c, 0.9);
    V.box(20, 8, H, 8, 8, 10 + l * 2, 0xd8d2c2, { f: WN(0x4f8fb0, { su: 3, sv: 4, ov: 2 }) });
    V.cyl(24, 12, H + 10 + l * 2, 6, k => 4 - k * 0.5, 0x9fd4e6, { top: 0xffffff });
    V.line(24, 12, H + 16 + l * 2, 24, 12, H + 26 + l * 2, 0xd5d8d2);
    for (const [x, y] of [[4, 42], [14, 43], [34, 43], [44, 42]]) V.tree(x, y, 2.6, 1);
  } },
  statue: { s: 1, v: 2, h: 32, L: 1, fn(V, l, v) {
    V.gnd(2, 2, 12, 12, (x, y) => (x + y) % 4 < 2 ? 0xd9cdb0 : 0xc7b792);
    V.box(5, 5, 0, 6, 6, 3, 0xb8bdb8, { top: 0xd5d8d2 });
    if (v) { V.box(7, 7, 3, 2, 2, 9, 0x8a9a7a); V.box(6, 8, 6, 4, 1, 1, 0x8a9a7a); V.dot(8, 8, 12, 0xc9d8b8); }
    else { V.box(7, 7, 3, 2, 2, 7, 0xd5d8d2); V.box(6, 7, 8, 1, 1, 3, 0xd5d8d2); V.box(9, 7, 9, 1, 1, 2, 0xd5d8d2); V.dot(7, 7, 10, 0xf2f5f4); }
  } },
  bench: { s: 1, v: 2, h: 20, L: 1, fn(V, l, v) {
    V.gnd(3, 4, 10, 8, noisy(0x7fb548, 0.08));
    const c = v ? 0x8a5a35 : 0x4a6a7a;
    V.box(3, 6, 0, 10, 1, 2, 0x6b7378); V.box(3, 9, 0, 10, 1, 2, 0x6b7378);
    V.box(3, 5, 2, 10, 5, 1, c, { top: SH(c, 1.15) }); V.box(3, 4, 3, 10, 1, 3, c);
    V.box(4, 10, 0, 1, 1, 2, 0x555b5f); V.box(11, 10, 0, 1, 1, 2, 0x555b5f);
  } },
  fountain: { s: 1, v: 2, h: 28, L: 1, fn(V, l, v) {
    V.gnd(1, 1, 14, 14, (x, y) => (x + y) % 4 < 2 ? 0xd9cdb0 : 0xc7b792);
    V.cyl(8, 8, 0, 3, 6, 0xd5d8d2, { top: 0x55b2d8 });
    V.cyl(8, 8, 3, 4, 1.6, 0xe6e9e4, { top: 0xbfeaf6 });
    V.blob(8, 8, 8, 2.4, 2.2, [0x9fdcf0, 0xdff6fb, 0xffffff]);
    if (v) for (let k = 0; k < 6; k++) V.dot(8 + Math.cos(k) * 3, 8 + Math.sin(k) * 3, 5 + (k % 3), 0xffffff);
  } },
  slamp: { s: 1, v: 2, h: 28, L: 1, fn(V, l, v) {
    V.gnd(5, 5, 6, 6, noisy(0xbcbeb4, 0.05));
    V.box(7, 7, 0, 2, 2, 16, 0x37474f);
    if (v) { V.box(6, 6, 16, 4, 4, 3, 0x26333a); V.box(7, 7, 17, 2, 2, 1, 0xfff3b8); }
    else { V.box(5, 7, 16, 6, 2, 1, 0x26333a); V.box(6, 7, 15, 4, 1, 2, 0xfff3b8); V.box(9, 7, 17, 1, 1, 3, 0x26333a); }
  } },
  flowerbed: { s: 1, v: 3, h: 16, L: 1, fn(V, l, v) {
    V.gnd(1, 1, 14, 14, noisy(0x6b4a2b, 0.1)); V.gnd(0, 0, 16, 16, (x, y) => x === 0 || y === 0 || x === 15 || y === 15 ? 0xb8a888 : 0);
    const cols = [[0xe8567a, 0xffd24a, 0xf4f4f0], [0xff8a1f, 0xe8567a, 0xfff3c4], [0x9a6fd8, 0xf4f4f0, 0xffd24a]][v];
    for (let k = 0; k < 26; k++) { const x = 2 + hash2(k, v) % 12, y = 2 + hash2(v, k) % 12; V.box(x, y, 0, 1, 1, 1, 0x4f9a3c); V.dot(x, y, 1, cols[k % 3]); }
  } },
  hedge: { s: 1, v: 2, h: 20, L: 1, fn(V, l, v) {
    V.gnd(1, 3, 14, 10, noisy(0x7fb548, 0.08));
    for (let x = 1; x < 15; x++) for (let y = 3; y < 13; y++) { const h = v ? 4 : 3 + (hash2(x, y) % 2); V.box(x, y, 0, 1, 1, h, 0x3f7f38, { top: SH(0x5da343, 1 + (hash2(x, y) % 3 - 1) * 0.06) }); }
  } }
});
const MORE = [
  { id: 'swat', name: 'SWAT HQ', cat: 'civic', cost: 34000, up: 900, use: 5, svc: ['police', [30, 40, 52]], reqLv: 8, swat: 1, desc: 'Wider security than a police station, and it answers emergencies' },
  { id: 'kinder', name: 'Kindergarten', cat: 'civic', cost: 2200, up: 70, use: 1, svc: ['edu', [10, 13, 16]], eduTier: 1, reqLv: 1, desc: 'First schooling. Raises land value nearby' },
  { id: 'highschool', name: 'High School', cat: 'civic', cost: 14000, up: 420, use: 5, svc: ['edu', [24, 31, 39]], eduTier: 3, reqLv: 4, desc: 'Secondary schooling for a growing city' },
  { id: 'academy', name: 'Research Academy', cat: 'civic', cost: 52000, up: 1100, use: 12, svc: ['edu', [40, 52, 66]], eduTier: 5, reqLv: 9, desc: 'Top tier education. Strong boost to homes and skilled work' },
  { id: 'statue', name: 'Statue', cat: 'civic', cost: 900, up: 0, svc: ['park', [7, 7, 7]], noUp: 1, drag: 1, deco: 1, desc: 'A landmark for the square' },
  { id: 'bench', name: 'Bench', cat: 'civic', cost: 120, up: 0, svc: ['park', [4, 4, 4]], noUp: 1, drag: 1, deco: 1, desc: 'Cheap and cheerful' },
  { id: 'fountain', name: 'Fountain', cat: 'civic', cost: 1400, up: 4, svc: ['park', [9, 9, 9]], noUp: 1, drag: 1, deco: 1, desc: 'Lifts land value around it' },
  { id: 'slamp', name: 'Street Lamp', cat: 'civic', cost: 260, up: 1, svc: ['park', [4, 4, 4]], noUp: 1, drag: 1, deco: 1, desc: 'Lights a plaza after dark' },
  { id: 'flowerbed', name: 'Flower Bed', cat: 'civic', cost: 180, up: 0, svc: ['park', [5, 5, 5]], noUp: 1, drag: 1, deco: 1, desc: 'Colour for pavements' },
  { id: 'hedge', name: 'Hedge', cat: 'civic', cost: 90, up: 0, svc: ['park', [3, 3, 3]], noUp: 1, drag: 1, deco: 1, desc: 'Tidy edges' }
];
for (const d of MORE) { d.t = DEFS.length; d.s = ART[d.id].s; T[d.id] = d.t; DEFS.push(d); }
// education tier for the older schools, so the ladder reads clearly
DEFS[T.school].eduTier = 2; DEFS[T.univ].eduTier = 4;
// a bigger police footprint answers emergencies faster
const DIS_IDS = { police: 11, swat: 11, fire: 13, clinic: 12, hospital: 12 };

/* ---------- menus ---------- */
const decoCat = CATS.find(c => c.id === 'deco');
decoCat.items = decoCat.items.concat(['statue', 'bench', 'flowerbed', 'hedge', 'slamp', 'fountain'].map(id => ({ k: 'build', t: T[id] })));
decoCat.hint = 'Trees and props paint the ground; statues, benches, lamps, flowers, hedges and fountains are placed like buildings.';
const svcCat = CATS.find(c => c.id === 'civic');
svcCat.items = ['kinder', 'school', 'highschool', 'univ', 'academy', 'police', 'swat', 'fire', 'clinic', 'hospital', 'park', 'bigpark', 'plaza'].map(id => ({ k: 'build', t: T[id] })).concat([{ k: 'call', t: 'police' }, { k: 'call', t: 'medic' }]);
svcCat.hint = 'Schools teach, stations protect. Call Police or Call Ambulance sends a vehicle you can watch drive there.';
const disCat = CATS.find(c => c.id === 'dis');
DISASTERS.push(['storm', 'Storm & Strong Wind', 'rain', 'Rain, lightning and wind that tears at trees'], ['tsunami', 'Tsunami', 'wave', 'A wave that floods the shore']);
disCat.items = DISASTERS.map(d => ({ k: 'disaster', t: d[0] })).concat([{ k: 'action', t: 'rubble' }, { k: 'action', t: 'decon' }, { k: 'action', t: 'rand' }]);
ICONS.rain = 'rain'; ICONS.wave = 'wave';

/* ---------- panels: intensity, ED progress, localised cards ---------- */
const itemCard1 = itemCard;
itemCard = function (it, i) {
  if (it.k === 'call') {
    const E = EMG[it.t], on = sameTool(it, tool);
    return `<button class="item" data-item="${i}" aria-pressed="${on}"><div class="pic">${icon(it.t === 'police' ? 'siren' : 'medic', 4)}</div><b>${t(E.name)}</b><em class="${canPay(E.cost) ? '' : 'bad'}">${City.w.sandbox ? '—' : money(E.cost)}</em><small>${it.t === 'police' ? 'Needs a police or SWAT base' : 'Needs a clinic or hospital'}</small></button>`;
  }
  if (it.k === 'disaster') {
    const locked = it.t === 'atom' && !Light.edReady && !City.w.sandbox;
    const html = itemCard1(it, i);
    if (!locked) return html.replace(/<b>[^<]*<\/b>/, `<b>${esc(disName(it.t))}</b>`);
    return `<button class="item locked" data-item="${i}" aria-pressed="false" disabled><div class="pic">${thumbOf(it)}<span class="lock">${icon('padlock', 2)}</span></div><b>${esc(disName(it.t))}</b><em>ED</em><small class="req">${fmt(Light.earned)} / 4,000 ⚡</small></button>`;
  }
  return itemCard1(it, i);
};
const thumbOf0 = thumbOf;
thumbOf = function (it) {
  if (it.k === 'disaster') return icon({ atom: 'atom', fire: 'fire', quake: 'quake', tornado: 'tornado', meteor: 'meteor', storm: 'rain', tsunami: 'wave' }[it.t] || 'warn', 4);
  if (it.k === 'build') { const d = DEFS[it.t], set = Spr.b[d.id]; return thumb(set[Math.min(d.id === 'wind' ? 0 : 1, set.length - 1)][0], 104, 52); }
  return thumbOf0(it);
};
const drawDock2 = drawDock;
drawDock = function () {
  drawDock2();
  const sub = $('#sub'); if (sub.hidden || openCat !== CATS.findIndex(c => c.id === 'dis')) return;
  const head = sub.querySelector('#subhead');
  if (head && !head.querySelector('.ints')) {
    head.insertAdjacentHTML('beforeend', `<div class="ints"><span>${t('intensity')}</span>${[1, 2, 3, 4].map(k => {
      const lock = k === 4 && !Light.edReady && !City.w.sandbox;
      return `<button data-int="${k}" aria-pressed="${City.intensity === k}" ${lock ? 'disabled title="ED: 4,000 ⚡"' : ''}>${lock ? icon('padlock', 1) : ''}${t('int.' + k)}</button>`;
    }).join('')}</div>`);
    head.querySelector('.ints').addEventListener('click', e => { const b = e.target.closest('[data-int]'); if (!b) return; if (+b.dataset.int === 4 && !Light.edReady && !City.w.sandbox) return edBlocked(); setIntensity(+b.dataset.int); });
  }
};
const plan3 = plan;
plan = function (a, b) {
  const p = plan3(a, b);
  if (tool.k === 'disaster') {
    const I = City.intensity;
    if ((tool.t === 'atom' || City.intensity === 4) && !Light.edReady && !City.w.sandbox) return { tiles: [], jobs: [], cost: 0, n: 0, text: '', bad: t('toast.noed', fmt(Light.ED - Light.earned), fmt(Light.earned)) };
    p.text = `${disName(tool.t)} · ${t('int.' + I)}`;
    if (tool.t === 'tsunami') p.text += ` · ~${(3 + 27 * clamp(0.28 + INT_K[I] * 0.42, 0.2, 1.3)).toFixed(0)} m wave`;
    if (tool.t === 'storm') p.text += ` · ${14 + I * 7}s`;
  }
  return p;
};
const applyDis0 = apply;
apply = function (a, b) {
  if (tool.k === 'disaster' && tool.t === 'atom' && !Light.edReady && !City.w.sandbox) { edBlocked(); return; }
  if (tool.k === 'disaster' && City.intensity === 4 && !Light.edReady && !City.w.sandbox) { edBlocked(); return; }
  applyDis0(a, b);
};

/* ---------- inspector: education tier, dispatch, ED progress ---------- */
const drawInspector1 = drawInspector;
drawInspector = function () {
  drawInspector1();
  const w = City.w, s = City.sel, el = $('#insp'); if (!s || s.b === undefined || el.hidden) return;
  const b = s.b, d = DEFS[w.bt[b]]; if (!d) return;
  const info = el.querySelector('.in'); if (!info) return;
  let add = '';
  if (d.eduTier) add += `<dl><dt>${t('insp.edu')}</dt><dd>${d.eduTier} / 5</dd><dt>${t('report.edu')} boost</dt><dd class="good">+${Math.round(d.eduTier * 4 + d.svc[1][Math.min(2, w.bl[b])] * 0.6)}%</dd></dl>`;
  if (d.swat) add += `<dl><dt>${t('insp.security')}</dt><dd class="good">High</dd><dt>${t('insp.dispatch')}</dt><dd>Police + fire</dd></dl>`;
  // any building can call for help; the buttons say so when no base can reach it
  const hasPol = !!nearestStation(w, EMG.police.from, w.bx[b], w.by[b]), hasMed = !!nearestStation(w, EMG.medic.from, w.bx[b], w.by[b]);
  add += `<div class="row" style="padding:10px 0 0"><button class="btn" data-i="callpolice" ${hasPol ? '' : 'disabled title="' + t('dispatch.none') + '"'}>${icon('siren')} ${t('tool.police')}</button><button class="btn" data-i="callmedic" ${hasMed ? '' : 'disabled title="' + t('dispatch.none') + '"'}>${icon('medic')} ${t('tool.medic')}</button></div>`;
  // the inspector redraws several times a second: update one box instead of appending again
  let box = info.querySelector('.inspx');
  if (add) { if (!box) { box = document.createElement('div'); box.className = 'inspx'; info.append(box); } if (box.last !== add) { box.last = add; box.innerHTML = add; } }
  else if (box) box.remove();
};
const inspectorAction1 = inspectorAction;
inspectorAction = function (a) {
  if ((a === 'callpolice' || a === 'callmedic') && City.sel?.b !== undefined) {
    const w = City.w, kind = a === 'callpolice' ? 'police' : 'medic', E = EMG[kind];
    const near = nearestStation(w, E.from, w.bx[City.sel.b], w.by[City.sel.b]);
    if (!near) return toast(t('toast.nostation'), 'bad');
    if (!w.sandbox && !canPay(E.cost)) return toast('Not enough cash', 'bad');
    if (!sendUnit(kind, w.bx[City.sel.b], w.by[City.sel.b])) return toast(t('toast.nostation'), 'bad');
    if (!w.sandbox) w.cash -= E.cost;
    toast(t('dispatch.sent'), 'warn'); Sound.play('level'); City.dirty = true; return;
  }
  inspectorAction1(a);
};
const drawLightWin1 = drawLightWin;
drawLightWin = function () { drawLightWin1(); };

/* ---------- SWAT helps fires go out faster, and education lifts demand ---------- */
const rebuildFields1 = rebuildFields;
rebuildFields = function (w, budget) { rebuildFields1(w, budget); };
const commitStats1 = commitStats;
commitStats = function (w, m) {
  commitStats1(w, m);
  const s = w.stats;
  s.dR = clamp(s.dR + clamp(s.cov.edu, 0, 1) * 0.14, -1, 1); // better schools pull in more residents
  s.dC = clamp(s.dC + (s.cov.police > 0.4 ? 0.05 : 0), -1, 1);
};
