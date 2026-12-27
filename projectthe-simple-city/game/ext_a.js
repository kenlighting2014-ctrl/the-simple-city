/* =====================================================================
   16. REGION, BIOMES AND TERRAIN TYPES
   ===================================================================== */
const BIOMES = {
  temperate: { name: 'Temperate Forest', vi: 'Rừng ôn đới', grass: [0x6f9f42, 0x78a946, 0x81b14b, 0x8bb952], sand: 0xe2cf97, shal: 0x4b97c6, deep: 0x2f6fa6, soil: 0x9a7446, rock: 0x8a8d86, peak: 0xf2f4f0, trees: ['pine0', 'pine1', 'oak0', 'oak1'] },
  desert: { name: 'Desert', vi: 'Sa mạc', grass: [0xd3bb72, 0xdcc57c, 0xe4cf88, 0xc9ae66], sand: 0xf1e3b4, shal: 0x5fb4cf, deep: 0x2f86a8, soil: 0xb0885a, rock: 0xb07a52, peak: 0xdcb98e, trees: ['cactus', 'cactus', 'deadtree', 'cactus'] },
  tundra: { name: 'Tundra / Snow', vi: 'Lãnh nguyên', grass: [0xdfe8ea, 0xe8eff0, 0xf1f5f6, 0xcbd7db], sand: 0xb9c2c4, shal: 0x7fc0dc, deep: 0x3f7fa8, soil: 0x7c8a90, rock: 0x6f7a80, peak: 0xffffff, trees: ['snowpine', 'snowpine', 'snowpine', 'deadtree'] },
  tropical: { name: 'Tropical / Jungle', vi: 'Nhiệt đới', grass: [0x3f9a3a, 0x4aa843, 0x56b64c, 0x63c257], sand: 0xf6ecc4, shal: 0x4fd0d0, deep: 0x1f93b0, soil: 0x8a5a35, rock: 0x7a7f74, peak: 0xc9cfc4, trees: ['palm', 'jungle', 'jungle', 'palm'] },
  swamp: { name: 'Swamp', vi: 'Đầm lầy', grass: [0x6a7f3a, 0x72883f, 0x7b9246, 0x5f7334], sand: 0x8f7f55, shal: 0x5f7f5a, deep: 0x3f5a44, soil: 0x5a4a30, rock: 0x6a6d62, peak: 0x9a9d92, trees: ['willow', 'willow', 'oak0', 'willow'] },
  volcanic: { name: 'Volcanic Ash', vi: 'Tro núi lửa', grass: [0x5a5752, 0x625f5a, 0x6b6862, 0x4f4c48], sand: 0x3a3835, shal: 0x4a6a78, deep: 0x27404c, soil: 0x3a3330, rock: 0x3b3736, peak: 0xff7a2a, trees: ['deadtree', 'deadtree', 'deadtree', 'rock'] }
};
const TERRAIN2 = { plains: 'Flat Plains', hills: 'Rolling Hills', mountains: 'Mountains', island: 'Islands', river: 'River Valley', coastal: 'Coastal' };
Object.assign(TERRAINS, TERRAIN2);
const RSIZES = { small: { grid: 3, km: '6.6 km²', name: 'Small' }, medium: { grid: 6, km: '26 km²', name: 'Medium' }, large: { grid: 12, km: '105 km²', name: 'Large' } };
const PAL = { grass: BIOMES.temperate.grass, sand: SANDC, shal: SHAL, deep: DEEP, rock: 0x8a8d86, peak: 0xf2f4f0 };
const Region = {
  cur: { seed: 988640, size: 'medium', terrain: 'plains', biome: 'temperate', trees: 0.6, deco: 1 },
  load() { if (Store.region) Object.assign(this.cur, Store.region); GRID = RSIZES[this.cur.size].grid; },
  save() { Store.region = { ...this.cur }; Store.saveIndex(); GRID = RSIZES[this.cur.size].grid; }
};
const regionSeed = id => (hash2(Region.cur.seed, id * 7 + 1) % 900000) + 1000;
const regionOpts = () => Region.cur;
const newSeed = () => 100000 + (Math.random() * 900000 | 0);

/** Palette and tree set for the biome; every ground sprite reference goes through Spr.ground. */
function setBiome(b) {
  const B = BIOMES[b] || BIOMES.temperate, set = Spr.gset[B === BIOMES.temperate ? 'temperate' : b];
  Spr.ground = set.ground; Spr.fringe = set.fringe; Spr.deco[1] = [Atlas.sprites[B.trees[0]], Atlas.sprites[B.trees[1]]]; Spr.deco[2] = [Atlas.sprites[B.trees[2]], Atlas.sprites[B.trees[3]]];
  Object.assign(PAL, { grass: B.grass, sand: B.sand, shal: B.shal, deep: B.deep, rock: B.rock, peak: B.peak }); City.biome = b;
}
/** Ground slabs for every biome: grass, sand, water, rock and peaks. */
function bakeGround() {
  Spr.gset = {}; Spr.zone = [];
  const slab = (c, soil) => { const V = new Vox(16, 16, WATER_Z, WATER_Z); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const t = c(x, y); for (let z = 0; z < WATER_Z; z++) V.put(x, y, z, ABGR(t), ABGR(SH(soil, z === WATER_Z - 1 ? 1.1 : 0.9)), ABGR(SH(soil, z === WATER_Z - 1 ? 0.85 : 0.68))); } return V; };
  for (let b = 0; b < 4; b++) { const V = new Vox(16, 16, 4, 0); V.gnd(0, 0, 16, 16, (x, y) => { const q = [x, y, 15 - x, 15 - y][b], p = b & 1 ? x : y; return q < 1 || (q === 1 && hash2(p >> 1, b) % 3) ? 0xd6eef4 : q === 2 && hash2(p >> 1, b + 5) % 3 === 0 ? 0x9fd0e4 : 0; }); Spr.foam.push(Atlas.addRaw('foam' + b, waterRender(V))); }
  for (const [name, B] of Object.entries(BIOMES)) {
    const G = [], id = name[0] + name[1];
    for (let s = 0; s < 4; s++) for (let v = 0; v < 3; v++) { const c = B.grass[s]; G.push(Atlas.add(id + 'g' + s + v, slab((x, y) => { const h = hash2(x + v * 31 + s * 7, y * 3 + v); return h % 23 === 0 ? SH(c, 1.12) : h % 17 === 0 ? SH(c, 0.88) : h % 5 === 0 ? SH(c, 0.965) : c; }, B.soil))); }
    for (let v = 0; v < 3; v++) G.push(Atlas.add(id + 's' + v, slab((x, y) => { const h = hash2(x + v * 13, y * 7); return h % 19 === 0 ? SH(B.sand, 0.88) : h % 7 === 0 ? SH(B.sand, 1.04) : B.sand; }, SH(B.sand, 0.8))));
    for (const [k, c] of [['w', B.shal], ['d', B.deep], ['m', mix(B.shal, B.deep, 0.5)]]) for (let v = 0; v < 3; v++) { const V = new Vox(16, 16, 4, 0); V.gnd(0, 0, 16, 16, (x, y) => { const w = hash2(v * 5 + ((x + y) >> 2), ((x - y) >> 3) + v * 9) % 13; return w === 0 && (x + y) % 4 < 1 ? SH(c, 1.16) : w === 1 && (x + y) % 4 < 1 ? SH(c, 0.93) : c; }); G.push(Atlas.addRaw(id + k + v, waterRender(V))); }
    G.push(Atlas.add(id + 'wslab', slab(() => B.shal, SH(B.shal, 0.85))));
    for (let v = 0; v < 3; v++) G.push(Atlas.add(id + 'r' + v, slab((x, y) => { const h = hash2(x * 3 + v, y + v * 11); return h % 11 === 0 ? SH(B.rock, 0.7) : h % 7 === 0 ? SH(B.rock, 1.18) : (x + y + v) % 9 === 0 ? SH(B.rock, 0.86) : B.rock; }, SH(B.rock, 0.7))));
    for (let v = 0; v < 3; v++) G.push(Atlas.add(id + 'p' + v, slab((x, y) => { const h = hash2(x + v, y * 5 + v); return h % 9 === 0 ? SH(B.peak, 0.86) : h % 13 === 0 ? SH(B.rock, 1.1) : B.peak; }, SH(B.rock, 0.8))));
    // crater floor sits low like water, with glowing embers; the rim is scorched earth
    for (let v = 0; v < 3; v++) { const V = new Vox(16, 16, 4, 0); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const h = hash2(x * 5 + v * 9, y * 3 + v) % 41, c = h === 0 ? 0xffb03a : h === 1 ? 0xe0501f : h < 8 ? 0x241c18 : h < 13 ? 0x4a3a30 : 0x342a22; V.g[y * 16 + x] = h < 2 ? ((ABGR(c) & 0xffffff) | 0xfe000000) >>> 0 : ABGR(c); } G.push(Atlas.addRaw(id + 'cf' + v, waterRender(V))); }
    for (let v = 0; v < 3; v++) G.push(Atlas.add(id + 'cr' + v, slab((x, y) => { const h = hash2(x * 3 + v * 7, y * 5 + v) % 29; return h < 3 ? 0x2a211c : h < 8 ? 0x6e5844 : h === 8 ? mix(B.grass[0], 0x3a2c20, 0.5) : 0x55432f; }, 0x4a3a2c)));
    const fringe = [0, 1, 2, 3].map(b => { const V = new Vox(16, 16, 4, 0); V.gnd(0, 0, 16, 16, (x, y) => { const q = [x, y, 15 - x, 15 - y][b], p = b & 1 ? x : y; return q <= hash2(p >> 1, b * 7 + 3) % 4 ? B.grass[1 + (hash2(x, y) % 3 === 0 ? 1 : 0)] : 0; }); return Atlas.add(id + 'fr' + b, V); });
    Spr.gset[name] = { ground: G, fringe };
  }
  // zone tiles: a coloured frame with a light hatch, so empty zones read at every zoom
  ZONES.forEach((Z, t) => { if (!Z) return; const out = new Uint32Array(32 * 16), c = Z.color; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const e = x === 0 || y === 0 || x === 15 || y === 15, in2 = x === 1 || y === 1 || x === 14 || y === 14, hatch = (x + y) % 4 === 0, p = ((x + y) >> 1) * 32 + 16 + x - y; let q = 0; if (e) q = (ABGR(SH(c, 1.2)) & 0xffffff | 240 << 24) >>> 0; else if (in2) q = (ABGR(c) & 0xffffff | 150 << 24) >>> 0; else if (hatch) q = (ABGR(c) & 0xffffff | 95 << 24) >>> 0; if (q) { out[p] = q; out[p - 1] = q; } } Spr.zone[t] = Atlas.addRaw('zone' + t, { W: 32, H: 16, out, ax: 16, ay: 0 }); });
  Spr.ground = Spr.gset.temperate.ground; Spr.fringe = Spr.gset.temperate.fringe; // trees are wired up by setBiome once they exist
}
groundSprite = function (t, x, y) { const v = hash2(x, y) % 3, k = t & 7; return Spr.ground[k === 0 ? (t >> 6) * 3 + v : k === 1 ? 12 + v : k === 2 ? 15 + v : k === 3 ? 18 + v : k === 4 ? 25 + v : k === 5 ? 28 + v : k === 6 ? 31 + v : 34 + v]; };
ovColor = function (w, i) {
  const b = w.bid[i]; if (b) { if (w.fl[b - 1] & F.ABAN) return 0x6b6258; const d = DEFS[w.bt[b - 1]]; return SH(CATCOL[d.cat], 1.12 - w.bl[b - 1] * 0.12); }
  const r = w.road[i], t = w.terr[i]; if (r) return w.water(i) ? [0, 0xa87a48, 0xc9ccc6, 0xe07a62][r] : [0, 0xa67f4d, 0x5d6069, 0x3c3f48][r];
  const k = t & 7; if (k === 1) return PAL.sand; if (k === 2) return PAL.shal; if (k === 3) return PAL.deep; if (k === 4) return PAL.rock; if (k === 5) return PAL.peak; if (k === 6) return 0x2a211c; if (k === 7) return 0x57442f;
  if (w.zone[i]) return ZONES[w.zone[i]].color; const deco = (t >> 3) & 7; return deco === 7 ? 0x6e6a64 : deco === 1 ? SH(PAL.grass[0], 0.72) : deco === 2 ? SH(PAL.grass[1], 0.84) : PAL.grass[t >> 6];
};
/** Pure per-tile terrain. Legacy kinds reproduce the original maps exactly; new kinds and biome options extend it. */
terrainFn = function (kind, seed, n, o = {}) {
  const no = makeNoise(seed), R = rng(seed ^ 0x5bd1e995), p1 = R() * 6.28, p2 = R() * 6.28, am = 0.1 + R() * 0.09, mid = 0.42 + R() * 0.16, flip = R() < 0.5, tilt = (R() - 0.5) * 0.5;
  const w0 = Math.max(3.2, Math.min(n * 0.02, 17)), lk = 34, isle = kind === 'island', river = kind === 'river', hills = kind === 'hills', mount = kind === 'mountains', coast = kind === 'coastal', amt = isle ? 1.35 : 1;
  const tf = o.trees === undefined ? 1 : o.trees / 0.6, props = o.deco === undefined ? 1 : o.deco, side = hash2(seed, 3) & 3;
  return (x, y) => {
    const u = x / n, v = y / n, a = no(x / lk + 3, y / lk + 7), b = no(x / 9 + 40, y / 9 + 90); let e;
    if (isle) { const dx = (u - 0.5) * 2, dy = (v - 0.5) * 2, q = Math.sqrt(dx * dx + dy * dy), big = no(u * 5 + 11, v * 5 + 5) - 0.5; e = (0.86 - q) * 1.5 + big * 1.05 + (a - 0.5) * Math.min(0.5, 30 / n) + (b - 0.5) * 0.06; if (a > 0.84) e = Math.min(e, 0.84 - a); }
    else if (river) { const s = flip ? u : v, t = flip ? v : u, c = mid + tilt * (s - 0.5) + Math.sin(s * 6.5 + p1) * am + Math.sin(s * 15 + p2) * am * 0.22 + (no((s * n) / 22, 9) - 0.5) * Math.min(0.06, 6 / n); const d = Math.abs(t - c) * n, w = w0 * (0.8 + no((s * n) / 30 + 60, 3) * 0.6); e = (d - w) / 26 + (b - 0.5) * 0.05; if (d > w * 3 && a > 0.87) e = Math.min(e, 0.87 - a); }
    else if (coast) { const d = [u, v, 1 - u, 1 - v][side], edge = 0.16 + (no((side & 1 ? u : v) * 6 + 3, 50) - 0.5) * 0.14; e = (d - edge) * 4 + (b - 0.5) * 0.08; if (d > edge + 0.2 && a > 0.86) e = Math.min(e, 0.86 - a); }
    else if (mount) e = (0.83 - a) * 1.6 + (b - 0.5) * 0.1;
    else e = (0.79 - a) * 1.6 + (b - 0.5) * 0.1;
    if (e < -0.075) return 3; if (e < 0) return 2;
    const f = no(x / 21 + 130, y / 21 + 20), h = (hash2(x + seed, y - seed) % 1000) / 1000;
    const sh = hills || mount ? clamp(no(x / 19 + 300, y / 19 + 90) * 5 - 0.6 + h * 0.5, 0, 3.99) | 0 : clamp(no(x / 13 + 77, y / 13 + 33) * 2.6 + h * 1.1 - 0.1, 0, 3.99) | 0;
    if (mount) { const m = no(x / 26 + 500, y / 26 + 700) + (b - 0.5) * 0.1; if (m > 0.82) return 5; if (m > 0.69) return 4 | (h > 0.97 ? 5 << 3 : 0); }
    if (e < (isle ? 0.05 : 0.032)) return 1 | (isle && h < 0.06 ? 4 << 3 : h > 0.985 && props ? 5 << 3 : 0);
    let deco = 0; const dens = clamp((f - 0.5) * 3.2, 0, 0.82) * amt * tf;
    if (h < dens) deco = no(x / 40 + 5, y / 40 + 200) > 0.5 ? 1 : 2; else if (h < dens + 0.012 * props) deco = 3; else if (h > 0.992 && tf > 0) deco = 2; else if (h > 0.992 - 0.004 * props) deco = 5; else if (h > 0.955 && f < 0.4 && props > 0.4) deco = 6;
    return (deco << 3) | (sh << 6);
  };
};
previewLand = function (cv2, kind, seed, n, biome = Region.cur.biome, opts = regionOpts()) { const S = cv2.width, fn = terrainFn(kind, seed, n, opts), B = BIOMES[biome] || BIOMES.temperate, b = new Uint32Array(S * S), C = [0, B.sand, B.shal, B.deep, B.rock, B.peak]; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const t = fn((x * n) / S | 0, (y * n) / S | 0), d = (t >> 3) & 7; b[y * S + x] = ABGR(t & 7 ? C[t & 7] : d === 1 ? SH(B.grass[0], 0.72) : d === 2 ? SH(B.grass[1], 0.84) : B.grass[t >> 6]); } cv2.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(b.buffer), S, S), 0, 0); };

/* ---------- new trees and props ---------- */
Object.assign(DECO_ART, {
  cactus: V => { V.box(7, 7, 0, 2, 2, 12, 0x4f9a46, { f: (u, z) => z % 3 === 1 ? 0x3f7f38 : 0 }); V.box(5, 7, 4, 2, 1, 1, 0x4f9a46); V.box(5, 7, 5, 1, 1, 4, 0x4f9a46); V.box(9, 8, 6, 2, 1, 1, 0x4f9a46); V.box(10, 8, 7, 1, 1, 3, 0x4f9a46); V.dot(7, 7, 12, 0xe8729a); },
  deadtree: V => { V.box(7, 7, 0, 2, 2, 7, 0x6b5440); V.line(8, 8, 7, 4, 7, 11, 0x6b5440); V.line(8, 8, 6, 11, 9, 10, 0x6b5440); V.line(8, 8, 9, 8, 8, 13, 0x6b5440); V.line(11, 9, 10, 13, 9, 12, 0x5a4636); },
  snowpine: V => { V.box(7, 7, 0, 2, 2, 3, 0x5c4028); V.cyl(8, 8, 3, 14, k => (k < 5 ? 5 - k * 0.6 : k < 10 ? 4 - (k - 5) * 0.6 : 2.2 - (k - 10) * 0.5), PINE[2], { f: (k, x, y) => k % 5 === 4 || y - x > 1.5 ? 0xf2f6f8 : PINE[clamp(1 + (y > x ? 1 : 0), 0, 3)] }); V.dot(8, 8, 17, 0xffffff); },
  jungle: V => { V.box(7, 7, 0, 2, 2, 9, 0x7a5a38); V.blob(8, 8, 11, 6.2, 3.6, [0x1f6b2e, 0x2f8a3a, 0x3fa347, 0x62c257]); V.blob(5, 10, 7, 3, 2.4, [0x2f8a3a, 0x3fa347]); V.blob(11, 6, 8, 2.6, 2, [0x2f8a3a, 0x62c257]); },
  willow: V => { V.box(7, 7, 0, 2, 2, 6, 0x5a4a30); V.blob(8, 8, 8, 5.4, 3.4, [0x4f6a2a, 0x5f7f34, 0x74923f, 0x8aa84a]); for (let k = 0; k < 8; k++) { const a = k * 0.8, x = 8 + Math.cos(a) * 4.6 | 0, y = 8 + Math.sin(a) * 4.6 | 0; V.line(x, y, 7, x, y, 2 + (k & 1), 0x5f7f34); } },
  rubble0: V => { V.gnd(2, 2, 12, 12, (x, y) => hash2(x, y) % 4 ? 0x7d7872 : 0x6a655f); for (let k = 0; k < 9; k++) { const x = 2 + hash2(k, 1) % 11, y = 2 + hash2(1, k) % 11; V.box(x, y, 0, 1 + (k & 1), 1, 1 + (k % 3 === 0 ? 1 : 0), [0x8d8780, 0xa89686, 0x6f6a64][k % 3]); } V.box(3, 9, 0, 6, 1, 3, 0xb0a08c, { f: (u, z) => (u + z) & 1 ? 0x9c8c78 : 0 }); },
  rubble1: V => { V.gnd(1, 3, 13, 11, (x, y) => hash2(x * 3, y) % 5 ? 0x78736d : 0x8a847d); for (let k = 0; k < 11; k++) { const x = 1 + hash2(k, 9) % 13, y = 3 + hash2(9, k) % 10; V.box(x, y, 0, 1, 1 + (k & 1), 1, [0x8d8780, 0x6f6a64, 0xb8a080][k % 3]); } V.box(9, 3, 0, 1, 5, 4, 0xa89686); V.box(10, 3, 0, 4, 1, 2, 0xa89686); }
});

/* ---------- zone-grown and premium buildings ---------- */
const CROP = [0x7fb548, 0xd9b53a, 0xe0732f];
Object.assign(ART, {
  crop: { s: 1, v: 3, h: 16, fn(V, l, v) { const c = CROP[v]; V.gnd(0, 0, 16, 16, (x, y) => x === 0 || y === 0 ? 0x8a6a3c : y % 3 === 0 ? 0x9a7446 : SH(c, 1 + (hash2(x, y) % 3 - 1) * 0.06)); for (let y = 1; y < 16; y += 3) for (let x = 1 + (y & 1); x < 15; x += 2) if (l > 0 || hash2(x, y) % 3) V.box(x, y, 0, 1, 1, 1 + (l > 1 ? 1 : 0), SH(c, 0.9), { top: c }); if (l > 0) { V.box(13, 1, 0, 2, 2, 4, 0xb8864a, { top: 0x8a5a35 }); } if (l > 1) { V.box(1, 1, 0, 1, 1, 5, 0x8a5a35); V.box(0, 1, 4, 3, 1, 1, 0xc9553b); V.dot(1, 1, 5, 0xe0b53a); } } },
  barn: { s: 2, v: 2, h: 40, fn(V, l, v) { const c = CROP[v]; V.gnd(0, 0, 32, 32, (x, y) => x > 17 && y % 3 ? SH(c, 1 + (hash2(x, y) % 3 - 1) * 0.06) : x > 17 ? 0x9a7446 : LAWN(x, y)); V.gnd(0, 14, 17, 3, 0xcdbf9a); for (let y = 1; y < 31; y += 3) for (let x = 19; x < 31; x += 2) V.box(x, y, 0, 1, 1, 1, SH(c, 0.9), { top: c }); const B = 0xb4432f; V.box(2, 2, 0, 12, 10, 8, B, { f: ANY(RECT(4, 0, 4, 5, 0x5a3823), (u, z) => z === 7 ? 0xf0e6d8 : u % 4 === 0 ? SH(B, 0.85) : 0) }); V.gable(1, 1, 8, 14, 12, 0, 0x8a8f8c, B, 0.9); V.cyl(10, 17, 0, 12 + l * 3, 3, 0xc9cbc3, { top: 0x8a8f8c }); V.cyl(10, 17, 12 + l * 3, 3, k => 3 - k, 0x9aa3a0); if (l > 0) V.cyl(4, 17, 0, 10 + l * 2, 2.6, 0xc9cbc3, { top: 0x8a8f8c }); if (l > 1) { V.box(2, 22, 0, 10, 7, 5, 0xe0d8c4, { f: RECT(3, 0, 3, 3, 0x5a3823) }); V.gable(1, 21, 5, 12, 9, 0, 0x6f7f4a, 0xe0d8c4, 0.7); } V.car(14, 24, 1, 0x3f8f3a); for (let x = 0; x < 17; x += 2) V.box(x, 31, 0, 1, 1, 2, 0xd9c8a0); } },
  wharf: { s: 1, v: 2, h: 24, fn(V, l, v) { V.gnd(0, 0, 16, 16, noisy(0x9fa3a0, 0.05)); V.gnd(0, 0, 16, 2, (x) => x % 4 < 2 ? 0xe0b53a : 0x2b2b2b); const c = [0x5f8fb0, 0x7f8a90][v]; V.box(1, 4, 0, 9, 11, 6 + l, c, { f: ANY(RECT(3, 0, 4, 4, 0x35505f), (u, z) => u & 1 ? SH(c, 0.9) : 0), top: SH(c, 1.15) }); for (let k = 0; k < 9; k++) if (k < 3 + l * 3) V.box(11 + (k % 2) * 2, 3 + ((k / 2) | 0) % 4 * 3, (k / 8 | 0) * 3, 2, 3, 3, [0xc9432f, 0x3f77bf, 0xe0b53a, 0x3f8f3a][k % 4]); } },
  dock: { s: 2, v: 1, h: 60, fn(V, l) { V.gnd(0, 0, 32, 32, noisy(0x9fa3a0, 0.05)); V.gnd(0, 0, 32, 2, (x) => x % 4 < 2 ? 0xe0b53a : 0x2b2b2b); V.gnd(0, 0, 2, 32, (x, y) => y % 4 < 2 ? 0xe0b53a : 0x2b2b2b); const col = [0xc9432f, 0x3f77bf, 0xe0b53a, 0x3f8f3a, 0xe8e8e2]; for (let k = 0; k < 18; k++) if (k < 7 + l * 5) V.box(14 + (k % 3) * 6, 4 + ((k / 3 | 0) % 3) * 8, (k / 9 | 0) * 3, 5, 7, 3, col[k % 5], { f: (u) => u % 2 ? SH(col[k % 5], 0.85) : 0 }); V.box(3, 3, 0, 3, 3, 30 + l * 4, 0xd9a23a); V.box(4, 4, 30 + l * 4, 1, 26, 2, 0xd9a23a); V.box(1, 1, 30 + l * 4, 7, 7, 3, 0xd9a23a, { f: RECT(1, 0, 4, 2, 0x35505f) }); V.line(4, 22, 30 + l * 4, 4, 22, 6, 0x2b2b2b); V.box(3, 20, 3, 3, 4, 3, 0x3f77bf); V.box(4, 10, 0, 8, 10, 7, 0x7f8a90, { f: ANY(RECT(2, 0, 4, 4, 0x35505f)), top: 0x9aa3a0 }); if (l > 1) { V.box(22, 26, 0, 8, 5, 6, 0xe8e8e2, { f: BAND(2, 3, 0x2f7dc0) }); } V.car(8, 25, 0, 0xe0b53a); } },
  arcade: { s: 1, v: 2, h: 44, fn(V, l, v) { const c = [0xe9e2d2, 0xd7dde2][v], a = [0xc2487a, 0x2f66b0][v], H = [12, 18, 25][l]; V.gnd(0, 0, 16, 16, PAVE);
    V.box(1, 1, 0, 14, 12, H, c, { f: ANY((u, z) => (z < 5 && z > 0 && u > 0 && u < 13 && u % 4 ? 0x8fc6dc : 0), BAND(5, 7, a), WN(0x5b86a2, { su: 3, sv: 4, hv: 2, ov: 8, lit: 0.3 })), tf: RIM(SH(c, 1.12), 0x9a9d99) });
    V.box(1, 13, 5, 14, 1, 1, a); V.box(12, 12, H - 8, 2, 2, 7, a, { f: (u, z) => (z > 0 && z < 6 && z % 2 ? 0xfff3c4 : 0) });
    if (l > 0) V.box(3, 3, H, 9, 1, 5, 0x35505f, { f: (u, z) => (z > 0 && z < 4 && u > 0 && u < 8 ? ((u + z) % 3 ? 0xffe27a : 0xffc73a) : 0) });
    if (l > 1) { V.box(9, 7, H, 4, 4, 3, 0xb4b8b4); V.box(3, 8, H, 3, 3, 2, 0xb4b8b4); }
    V.box(1, 14, 0, 2, 1, 2, 0x8a5a35, { top: 0x5da343 }); V.box(13, 14, 0, 2, 1, 2, 0x8a5a35, { top: 0x5da343 }); } },
  foundry: { s: 1, v: 2, h: 48, fn(V, l, v) { const c = [0x9a4f3a, 0x776459][v], H = 8 + l * 2; V.gnd(0, 0, 16, 16, noisy(0x7d776c, 0.1));
    V.box(1, 4, 0, 10, 11, H, c, { f: ANY(RECT(3, 0, 4, 5, 0x2f2a28), (u, z) => (z > 4 && z < 7 && u % 4 > 1 ? 0xf29a4e : 0), (u, z) => (z % 3 === 0 ? SH(c, 0.84) : 0)), top: 0x5e6468 });
    V.gable(1, 4, H, 10, 11, 0, 0x55595e, c, 0.55);
    V.cyl(13, 3, 0, 22 + l * 5, 1.8, 0xc2b4a4, { f: k => (k % 8 === 7 ? 0x9a4f3a : 0), top: 0x2f2f2f }); V.emit(13, 3, 22 + l * 5, 'dark');
    if (l > 0) { V.cyl(13, 10, 0, 16 + l * 4, 1.5, 0xa89888, { top: 0x2f2f2f }); V.emit(13, 10, 16 + l * 4, 'grey'); }
    V.cyl(4, 2, 0, 6 + l, 2.2, 0xc9c4b8, { top: 0x8a8f8c }); V.box(12, 13, 0, 3, 2, 2, 0x3a3330, { top: 0x2a2624 }); if (l > 1) V.box(7, 1, 0, 4, 3, 3, 0xc9a23a); } },
  spire: { s: 2, v: 1, h: 110, fn(V, l) { V.gnd(0, 0, 32, 32, PAVE); V.gnd(4, 4, 24, 24, (x, y) => (x + y) & 2 ? 0x2d4f86 : 0x3f6db4); V.cyl(16, 16, 0, 6, 11, 0x8b979e, { top: 0x5e6870 }); V.cyl(16, 16, 6, 60 + l * 14, k => 5 - k / 24, 0xb9c2c4, { f: k => k % 10 < 2 ? 0x5cc0e8 : k % 10 === 5 ? 0x24406e : 0 }); for (let r = 0; r < 3; r++) V.cyl(16, 16, 20 + r * 16 + l * 4, 2, 7 + r, 0x5cc0e8, { top: 0xbfeaf6 }); V.cyl(16, 16, 66 + l * 14, 8, k => 2 + k, 0x5cc0e8, { top: 0xffffff }); V.blob(16, 16, 78 + l * 14, 5, 5, [0x5cc0e8, 0x9fdcf0, 0xffffff]); V.emit(16, 16, 84 + l * 14, 'steam'); for (const [x, y] of [[2, 2], [28, 2], [2, 28], [28, 28]]) V.box(x, y, 0, 2, 2, 10 + l * 3, 0x8b979e, { top: 0x5cc0e8 }); } },
  skytower: { s: 2, v: 1, h: 172, fn(V, l) { V.gnd(0, 0, 32, 32, PAVE); V.gnd(2, 24, 28, 6, LAWN); const c = 0x5fa3c9, H = 90 + l * 20; V.box(3, 3, 0, 26, 20, 8, 0xdfe5e8, { f: GLASS(c, 4, 4), tf: RIM(0xffffff, 0x8e938f) }); V.box(9, 7, 8, 14, 12, H, 0xdfe5e8, { f: GLASS(c, 5, 3), tf: RIM(0xffffff, 0x8e938f) }); V.cyl(16, 13, 8 + H, 8, k => (k < 3 ? 8 + k * 1.3 : k < 6 ? 12 : 12 - (k - 5) * 2.2), 0xdfe5e8, { f: k => k > 2 && k < 6 ? 0x2f7dc0 : 0, top: 0xf0f3f1 }); V.box(15, 12, 16 + H, 2, 2, 22, 0xb9c2c4); V.dot(16, 13, 38 + H, 0xe8432f); if (l > 0) V.cyl(16, 13, 30 + H, 2, 5, 0x5cc0e8, { top: 0xbfeaf6 }); for (const [x, y] of [[4, 26], [12, 27], [20, 27], [28, 26]]) V.tree(x, y, 2.4, 1); } }
});
const NEWDEFS = [
  { id: 'crop', name: 'Farm Field', cat: 'I', cost: 0, jobs: [3, 5, 8], up: 0, farm: 1, desc: 'Grows in farm zones' },
  { id: 'barn', name: 'Farmstead', cat: 'I', cost: 0, jobs: [12, 18, 26], up: 0, farm: 1, desc: 'Barn, silo and fields' },
  { id: 'wharf', name: 'Wharf Warehouse', cat: 'I', cost: 0, jobs: [16, 26, 38], up: 0, port: 1, pol: [20, 4], desc: 'Grows in harbor zones' },
  { id: 'dock', name: 'Container Dock', cat: 'I', cost: 0, jobs: [70, 110, 160], up: 0, port: 1, pol: [50, 7], desc: 'Cranes and containers' },
  { id: 'arcade', name: 'Department Store', cat: 'C', cost: 0, jobs: [40, 65, 95], up: 0, desc: 'Grows in dense commercial zones' },
  { id: 'foundry', name: 'Foundry', cat: 'I', cost: 0, jobs: [40, 60, 90], up: 0, pol: [90, 9], desc: 'Grows in dense industrial zones' },
  { id: 'spire', name: 'Lightning Spire', cat: 'power', cost: 48000, mw: [600, 900, 1300], up: 900, premium: 1, desc: 'Clean power from the sky. Premium' },
  { id: 'skytower', name: 'Sky Tower', cat: 'C', cost: 90000, jobs: [600, 900, 1300], up: 0, premium: 1, svc: ['park', [24, 30, 38]], desc: 'Premium landmark that citizens raise in dense commercial zones' }
];
for (const d of NEWDEFS) { d.t = DEFS.length; d.s = ART[d.id].s; T[d.id] = d.t; DEFS.push(d); }

/* ---------- zones, difficulty, Lighting ---------- */
const ZONES = [null,
  { id: 'res', name: 'Residential', vi: 'Khu dân cư', color: 0x8fd96b, cat: 'R', builds: ['low'], cost: 2 },
  { id: 'dres', name: 'Dense Residential', vi: 'Khu dân cư đông đúc', color: 0x2f7a3a, cat: 'R', builds: ['med', 'high'], cost: 5 },
  { id: 'com', name: 'Commercial', vi: 'Khu thương mại', color: 0x7fc4ef, cat: 'C', builds: ['shop'], cost: 3 },
  { id: 'dcom', name: 'Dense Commercial', vi: 'Khu thương mại đông đúc', color: 0x24479c, cat: 'C', builds: ['arcade', 'super', 'office', 'mall'], cost: 6 },
  { id: 'ind', name: 'Industrial', vi: 'Khu công nghiệp', color: 0xf2d36b, cat: 'I', builds: ['workshop'], cost: 3 },
  { id: 'dind', name: 'Dense Industrial', vi: 'Khu công nghiệp đông đúc', color: 0xd49a1c, cat: 'I', builds: ['foundry', 'tech', 'factory'], cost: 6 },
  { id: 'farm', name: 'Farm Zone', vi: 'Khu trang trại', color: 0x9c8a3c, cat: 'F', builds: ['crop', 'barn'], cost: 1 },
  { id: 'port', name: 'Harbor / Port Zone', vi: 'Khu cảng', color: 0x3f8f93, cat: 'H', builds: ['wharf', 'dock'], cost: 4, water: 1 }
];
const ZONE_OF = {}; ZONES.forEach((Z, t) => Z && Z.builds.forEach(id => (ZONE_OF[id] = t)));
ZONE_OF.skytower = 4;
// bigger buildings wait for a bigger city
for (const [id, n] of Object.entries({ high: 400, tech: 300, office: 500, factory: 800, mall: 1500 })) DEFS[T[id]].minPop = n;
GLOW.add(0xf29a4e);
F.ZONE = 32;
const DIFF = {
  easy: { name: 'Easy', vi: 'Dễ', face: 'smile', cash: 150000, hap: 10, income: 1.25, grow: 1.4, decay: 0.4, demand: 0.15, desc: 'Big budget, forgiving people' },
  medium: { name: 'Medium', vi: 'Vừa', face: 'meh', cash: 60000, hap: 0, income: 1, grow: 1, decay: 1, demand: 0, desc: 'Balanced economy' },
  hard: { name: 'Hard', vi: 'Khó', face: 'angry', cash: 25000, hap: -8, income: 0.85, grow: 0.75, decay: 2.2, demand: -0.1, desc: 'Tight budget, strict citizens' },
  sandbox: { name: 'Sandbox', vi: 'Tự do', face: 'cool', cash: 0, hap: 5, income: 1, grow: 1.3, decay: 0.4, demand: 0.3, desc: 'Unlimited money, everything unlocked' }
};
const diffOf = w => DIFF[w.meta.mode] || DIFF.medium;
const randomOK = w => !w.sandbox && w.meta.rand !== false;
const Light = {
  bal: 0, NEED: 130,
  load() { const v = localStorage.getItem('simplecity.light'); this.bal = v === null ? 40 : +v || 0; },
  unlocked: false, get premium() { return this.unlocked; },
  add(n, why) { const was = this.premium; this.bal += n; localStorage.setItem('simplecity.light', this.bal); toast(`+${n} ⚡ ${why}`, 'warn'); if (!was && this.premium) { toast('Premium Mode unlocked! Exclusive buildings and +10% income.', 'warn'); Sound.play('level'); if (City.w) drawDock(); } Sound.play('level'); drawLight(); }
};
const MILESTONES = [[100, 3], [500, 6], [1000, 10], [5000, 15], [10000, 20], [25000, 25], [50000, 30], [100000, 40]];
function lightTick(w) {
  if (!w.meta.live || w.day % 10) return; const m = w.meta, done = m.ms || (m.ms = []);
  for (const [pop, n] of MILESTONES) if (w.stats.pop >= pop && !done.includes(pop)) { done.push(pop); Light.add(n, `${m.name} reached ${fmt(pop)} people`); }
  if (!done.includes('bridge')) for (let k = 0; k < w.nRoads; k++) if (w.water(w.roads[k])) { done.push('bridge'); Light.add(5, 'first bridge'); break; }
}
function drawLight() { const t = `${Light.bal} ⚡`; for (const s of ['#sLight', '#lightBal']) { const e = $(s); if (e) e.textContent = t + (Light.premium ? ' Premium' : ''); } }
