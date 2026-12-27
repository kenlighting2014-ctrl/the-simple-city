/* =====================================================================
   22. CITY LEVELS, EXPANDED UTILITIES, 20-LEVEL EVOLUTION & PREMIUM MODE
   ===================================================================== */
const NEON = { cyan: 0x38f3ff, pink: 0xff4fd8, mint: 0x52ff9a, gold: 0xffd84a, blue: 0x4ca6ff };
Object.values(NEON).forEach(c => GLOW.add(c));

/* ---------- City Level (Lv. 1 -> Lv. 20) ---------- */
const CITY_LV_POP = [0, 60, 160, 350, 650, 1100, 1750, 2600, 3800, 5400, 7500, 10000, 13500, 18000, 24000, 32000, 44000, 60000, 85000, 120000];
const CITY_TITLES = [
  'Hamlet', 'Village', 'Crossroads', 'Township', 'Market Town',
  'Boomtown', 'Borough', 'Small City', 'Mid City', 'Urban Hub',
  'Metro City', 'Skyline City', 'Grand Metro', 'Cyber Hub', 'Future City',
  'Neo-Metropolis', 'Megalopolis', 'Apex Skyline', 'Solarpunk Capital', 'Utopian Megacity'
];
function cityLevel(w) {
  if (!w) return 1;
  const pop = w.stats?.pop || 0;
  let lv = 1;
  for (let i = 1; i < CITY_LV_POP.length; i++) if (pop >= CITY_LV_POP[i]) lv = i + 1;
  return lv;
}
function cityLevelInfo(w) {
  const lv = cityLevel(w), pop = w.stats?.pop || 0, cur = CITY_LV_POP[lv - 1], next = CITY_LV_POP[lv] || cur;
  const frac = lv >= 20 ? 1 : clamp((pop - cur) / Math.max(1, next - cur), 0, 1);
  return { lv, title: CITY_TITLES[lv - 1], cur, next, frac };
}
function cityLevelTick(w) {
  if (!w.meta.live || w.day % 5) return;
  const lv = cityLevel(w), best = w.meta.bestLv || 1;
  if (lv > best) {
    w.meta.bestLv = lv;
    const reward = 4 + Math.min(12, lv);
    if (w === City.w) {
      toast(t('toast.lv', lv, t('lvtitle.' + lv)), 'warn');
      Sound.play('level');
      drawDock();
    }
    Light.add(reward, `City Level ${lv}`);
  }
}

/* ---------- Expanded Power Plants & Water Utilities (City Level unlocks) ---------- */
const NEO_GLASS = (base, neon, sv = 4, su = 3) => (u, v, f, W, H) => {
  if (v === H - 2 || (v > 3 && v % (sv * 2) === 0)) return neon;
  if (v % sv === 0) return SH(base, 0.56);
  if (u % su === 0) return SH(base, 0.78);
  const k = hash2(((u / su) | 0) + f * 23, ((v / sv) | 0) * 7 + W) % 10;
  return SH(base, (k > 7 ? 1.32 : k < 2 ? 0.85 : 1.05) + (v / H) * 0.25) | 0x1000000;
};

Object.assign(ART, {
  /* --- New Power Plants --- */
  gen: { s: 1, v: 1, h: 24, fn(V, l) {
    V.gnd(0, 0, 16, 16, noisy(0x8a877d, 0.08));
    V.box(2, 3, 0, 11, 9, 6 + l * 2, 0xc75c38, { f: ANY(RECT(2, 1, 4, 3, 0x3b444b), BAND(4 + l, 5 + l, 0xffc73a)), top: 0x6f757a });
    V.cyl(11, 4, 6 + l * 2, 5 + l * 2, 1.3, 0x555b5f, { top: 0x2a2d30 });
    V.emit(11, 4, 11 + l * 4, 'grey');
    V.box(3, 12, 0, 5, 2, 3, 0x4a555e, { top: 0xffc73a });
    if (l > 0) V.box(10, 12, 0, 4, 3, 3, 0x5a6870);
  } },
  gas: { s: 2, v: 1, h: 48, fn(V, l) {
    V.gnd(0, 0, 32, 32, noisy(0x7c8286, 0.06)); V.gnd(0, 26, 32, 5, TARMAC);
    V.box(2, 4, 0, 16, 18, 12 + l * 3, 0xd8dfe2, { f: ANY(BAND(9 + l * 2, 11 + l * 2, 0x2f7dc0), WN(0x5fa3c9, { su: 4, sv: 5, ov: 3 })), tf: RIM(0xffffff, 0x9aa6ad) });
    V.cyl(24, 9, 0, 28 + l * 5, 2.6, 0xcfd6d9, { f: k => k > 22 ? 0xe0732f : 0, top: 0x353b40 }); V.emit(24, 9, 28 + l * 5, 'steam');
    if (l > 0) { V.cyl(24, 18, 0, 26 + l * 5, 2.6, 0xcfd6d9, { f: k => k > 20 ? 0xe0732f : 0, top: 0x353b40 }); V.emit(24, 18, 26 + l * 5, 'steam'); }
    V.cyl(9, 25, 0, 6, 3.6, 0xf0f3f1, { top: 0x2f7dc0 }); V.box(18, 23, 0, 10, 4, 5, 0x5e6870, { tf: (i, j) => (i + j) % 2 ? 0x8a959c : 0xd5dce0 });
  } },
  fusion: { s: 3, v: 1, h: 64, fn(V, l) {
    V.gnd(0, 0, 48, 48, (x, y) => x < 2 || y < 2 || x > 45 || y > 45 ? 0x38f3ff : PAVE(x, y));
    V.box(3, 3, 0, 42, 42, 4, 0xdfe6ea, { f: BAND(1, 3, NEON.cyan), top: 0xc9d4da });
    // Glowing tokamak containment dome
    V.cyl(24, 24, 4, 10 + l * 3, 15, 0xeef4f6, { f: k => k % 4 === 2 ? NEON.cyan : 0, top: NEON.cyan });
    V.blob(24, 24, 14 + l * 3, 13.5, 11 + l * 2, [0x246b8f, 0x3aa0c8, NEON.cyan, 0xd8ffff]);
    // 4 futuristic capacitor pylons
    for (const [x, y] of [[6, 6], [39, 6], [6, 39], [39, 39]]) {
      V.box(x, y, 4, 4, 4, 22 + l * 6, 0xd5dfe4, { f: (u, z) => z % 5 === 2 ? NEON.cyan : 0, top: NEON.cyan });
      V.dot(x + 1, y + 1, 26 + l * 6, NEON.cyan);
    }
    V.emit(24, 24, 26 + l * 5, 'steam');
  } },
  /* --- New Mega Water Plant --- */
  hydro: { s: 3, v: 1, h: 52, fn(V, l) {
    V.gnd(0, 0, 48, 48, (x, y) => x < 2 || y < 2 || x > 45 || y > 45 ? 0x3f97c4 : PAVE(x, y));
    // Twin huge shimmering desalination basins
    for (const [cx, cy] of [[13, 13], [35, 13], [13, 35]]) {
      V.cyl(cx, cy, 0, 5, 9.5, 0xdce4e8, { f: k => k === 3 ? NEON.cyan : 0, top: 0x38b6e6 });
      V.cyl(cx, cy, 5, 2, 2.2, 0xffffff, { top: NEON.cyan });
    }
    // Sleek turbine & intake hall
    V.box(25, 24, 0, 20, 20, 14 + l * 5, 0xeef4f6, { f: NEO_GLASS(0x3f8fc8, NEON.cyan, 4, 4), tf: RIM(NEON.cyan, 0x9ab8c8) });
    V.blob(35, 34, 14 + l * 5, 7, 6, [0x2f7dc0, 0x5cc0e8, 0xbfeaf6]);
    if (l > 0) { V.cyl(35, 34, 20 + l * 5, 10 + l * 3, 1.4, 0xeef4f6, { top: NEON.cyan }); }
  } },

  /* --- 20-Level Autonomous Era 3 (Modern Glass) & Era 4 (Futuristic Neon Skyscrapers) --- */
  // Residential 1x1 & 2x2
  res_m1: { s: 1, v: 1, h: 56, L: 3, fn(V, l) {
    const H = 26 + l * 9, c = [0x4c8ab8, 0x4aa39a, 0x5b7fc4][l];
    V.gnd(0, 0, 16, 16, PAVE); V.gnd(1, 13, 14, 2, LAWN);
    V.box(1, 1, 0, 14, 12, H, 0xe4eaec, { f: GLASS(c, 4, 3), tf: RIM(0xffffff, 0x7b9a72) });
    V.box(3, 3, H, 5, 4, 3, 0xc9d2d6, { top: 0x5cc0e8 });
  } },
  res_m2: { s: 2, v: 1, h: 112, L: 3, fn(V, l) {
    const H = 56 + l * 16, c = [0x468ec4, 0x3ea6a0, 0x567ac8][l];
    V.gnd(0, 0, 32, 32, PAVE); V.gnd(1, 25, 30, 6, LAWN);
    V.box(2, 2, 0, 28, 22, 6, 0xdfe6ea, { f: GLASS(c, 4, 4), tf: RIM(0xffffff, 0x74b252) });
    V.box(4, 4, 6, 22, 18, H, 0xe8eff2, { f: GLASS(c, 4, 3), tf: RIM(0xffffff, 0x8ca2ae) });
    V.box(9, 8, 6 + H, 12, 10, 6, 0xd5dfe4, { f: GLASS(SH(c, 1.15), 3, 3), top: 0x74b252 });
    for (const [x, y] of [[4, 27], [14, 27], [26, 27]]) V.tree(x, y, 2.2, 1);
  } },
  res_f1: { s: 1, v: 1, h: 116, L: 4, fn(V, l) {
    const H = 46 + l * 11, neo = [NEON.cyan, NEON.mint, NEON.gold, NEON.pink][l];
    V.gnd(0, 0, 16, 16, PAVE); V.gnd(0, 14, 16, 2, neo);
    V.box(1, 1, 0, 14, 12, H, 0x1e2d3b, { f: NEO_GLASS(0x3a7ca8, neo, 4, 3), tf: RIM(neo, 0x2a3f52) });
    V.box(3, 3, H, 10, 8, 5 + l * 2, 0x2a3f52, { f: BAND(1, 3, neo), top: neo });
    if (l >= 2) { V.line(7, 6, H + 5 + l * 2, 7, 6, H + 15 + l * 2, 0xeef4f6); V.dot(7, 6, H + 15 + l * 2, neo); }
  } },
  res_f2: { s: 2, v: 1, h: 180, L: 4, fn(V, l) {
    const H = 86 + l * 15, neo = [NEON.cyan, NEON.mint, NEON.gold, NEON.pink][l];
    V.gnd(0, 0, 32, 32, PAVE); V.gnd(1, 26, 30, 5, LAWN);
    V.box(2, 2, 0, 28, 24, 8, 0x243442, { f: NEO_GLASS(0x3c76a0, neo, 4, 4), tf: RIM(neo, 0x5da84e) });
    V.box(5, 4, 8, 22, 18, H, 0x1d2b38, { f: NEO_GLASS(0x3b86b8, neo, 4, 3), tf: RIM(neo, 0x2d4356) });
    V.box(9, 8, 8 + H, 14, 10, 10 + l * 3, 0x2a3e50, { f: NEO_GLASS(0x4ea0d4, neo, 3, 3), tf: RIM(neo, 0x6fcf58) });
    V.cyl(16, 13, 18 + H + l * 3, 14 + l * 2, k => Math.max(1, 3.2 - k * 0.2), 0xe8f4f8, { f: k => k % 4 === 0 ? neo : 0, top: neo });
  } },

  // Commercial 1x1 & 2x2
  com_m1: { s: 1, v: 1, h: 60, L: 3, fn(V, l) {
    const H = 28 + l * 9, c = [0x3d7ec0, 0x566cc4, 0x2e949c][l];
    V.gnd(0, 0, 16, 16, PAVE);
    V.box(1, 1, 0, 14, 13, H, 0xd8e2e8, { f: GLASS(c, 4, 3), tf: RIM(0xffffff, 0x70808a) });
    V.box(2, 12, 5, 12, 2, 2, NEON.gold);
    V.box(4, 4, H, 8, 6, 4, c, { top: 0xbfeaf6 });
  } },
  com_m2: { s: 2, v: 1, h: 128, L: 3, fn(V, l) {
    const H = 64 + l * 16, c = [0x3b80c4, 0x4b68c8, 0x2ea0a8][l];
    V.gnd(0, 0, 32, 32, PAVE);
    V.box(2, 2, 0, 28, 26, 7, 0xdce4ea, { f: GLASS(c, 4, 4), tf: RIM(0xffffff, 0x829098) });
    V.box(4, 4, 7, 24, 20, H, 0xd8e6f0, { f: GLASS(c, 4, 3), tf: RIM(0xffffff, 0x6a7f8c) });
    V.box(9, 8, 7 + H, 14, 12, 10, c, { f: GLASS(SH(c, 1.15), 3, 3), tf: RIM(0xffffff, 0xbfeaf6) });
    V.line(16, 14, 17 + H, 16, 14, 29 + H, 0xffffff); V.dot(16, 14, 29 + H, 0xe8432f);
  } },
  com_f1: { s: 1, v: 1, h: 124, L: 4, fn(V, l) {
    const H = 48 + l * 12, neo = [NEON.blue, NEON.pink, NEON.cyan, NEON.gold][l];
    V.gnd(0, 0, 16, 16, PAVE);
    V.box(1, 1, 0, 14, 13, H, 0x1a2538, { f: NEO_GLASS(0x3a64a8, neo, 4, 3), tf: RIM(neo, 0x263650) });
    V.box(4, 4, H, 8, 7, 6 + l * 2, 0x263650, { f: BAND(1, 4, neo), top: neo });
    V.line(8, 7, H + 6 + l * 2, 8, 7, H + 18 + l * 2, neo);
  } },
  com_f2: { s: 2, v: 1, h: 188, L: 4, fn(V, l) {
    const H = 90 + l * 15, neo = [NEON.blue, NEON.pink, NEON.cyan, NEON.gold][l];
    V.gnd(0, 0, 32, 32, PAVE);
    V.box(2, 2, 0, 28, 26, 8, 0x1c283c, { f: NEO_GLASS(0x3866b0, neo, 4, 4), tf: RIM(neo, 0x2b3b56) });
    V.box(4, 4, 8, 24, 20, H, 0x162234, { f: NEO_GLASS(0x3f78cc, neo, 4, 3), tf: RIM(neo, 0x263a58) });
    // Twin futuristic sky-fins & holographic halo
    V.box(4, 4, 8 + H, 4, 20, 14 + l * 3, 0x263a58, { f: BAND(2, 5, neo), top: neo });
    V.box(24, 4, 8 + H, 4, 20, 14 + l * 3, 0x263a58, { f: BAND(2, 5, neo), top: neo });
    V.cyl(16, 14, 10 + H, 3, 7, neo, { top: 0xffffff });
    V.line(16, 14, 13 + H, 16, 14, 32 + H + l * 3, 0xffffff); V.dot(16, 14, 32 + H + l * 3, neo);
  } },

  // Industrial 1x1 & 2x2
  ind_m1: { s: 1, v: 1, h: 48, L: 3, fn(V, l) {
    const H = 18 + l * 6;
    V.gnd(0, 0, 16, 16, TARMAC);
    V.box(1, 1, 0, 14, 12, H, 0xd8dfe2, { f: ANY(BAND(H - 3, H - 1, 0x3aa0a8), GLASS(0x4b8ca0, 4, 4)), tf: RIM(0xffffff, 0x7c929c) });
    V.cyl(12, 3, H, 6 + l * 2, 1.8, 0xe8eff2, { top: NEON.cyan }); V.emit(12, 3, H + 6 + l * 2, 'steam');
  } },
  ind_m2: { s: 2, v: 1, h: 80, L: 3, fn(V, l) {
    const H = 30 + l * 10;
    V.gnd(0, 0, 32, 32, PAVE);
    V.box(2, 2, 0, 28, 22, H, 0xe4eaee, { f: ANY(BAND(H - 4, H - 2, 0x2f9a8f), GLASS(0x3f8ea4, 4, 4)), tf: RIM(0xffffff, 0x5da84e) });
    V.cyl(24, 10, H, 14 + l * 4, 3, 0xd8e4ea, { f: k => k % 5 === 0 ? NEON.cyan : 0, top: NEON.cyan }); V.emit(24, 10, H + 14 + l * 4, 'steam');
    V.box(4, 24, 0, 24, 5, 6, 0x4a78b8, { top: 0x62a6e0 });
  } },
  ind_f1: { s: 1, v: 1, h: 80, L: 4, fn(V, l) {
    const H = 34 + l * 9, neo = [NEON.gold, NEON.cyan, NEON.mint, NEON.pink][l];
    V.gnd(0, 0, 16, 16, PAVE);
    V.box(1, 1, 0, 14, 12, H, 0x262e36, { f: NEO_GLASS(0x4a6880, neo, 4, 3), tf: RIM(neo, 0x34404a) });
    V.cyl(8, 7, H, 6 + l * 2, 4, 0xe8eff2, { f: k => k === 2 ? neo : 0, top: neo });
  } },
  ind_f2: { s: 2, v: 1, h: 152, L: 4, fn(V, l) {
    const H = 64 + l * 14, neo = [NEON.gold, NEON.cyan, NEON.mint, NEON.pink][l];
    V.gnd(0, 0, 32, 32, PAVE);
    V.box(2, 2, 0, 28, 24, 8, 0x28323c, { f: BAND(3, 5, neo), tf: RIM(neo, 0x3b4956) });
    V.box(5, 5, 8, 22, 18, H, 0x222c36, { f: NEO_GLASS(0x4a7a9a, neo, 5, 4), tf: RIM(neo, 0x324250) });
    V.blob(16, 14, 8 + H + 4, 9, 8 + l * 2, [0x2a6a7f, neo, 0xffffff]);
    V.emit(16, 14, 18 + H + l * 2, 'steam');
  } },

  // Farm Modern (Greenhouses) & Futuristic (Vertical Agro-Towers)
  farm_m1: { s: 1, v: 1, h: 36, L: 3, fn(V, l) {
    V.gnd(0, 0, 16, 16, LAWN);
    V.box(1, 2, 0, 14, 12, 8 + l * 4, 0xeef4f0, { f: GLASS(0x6fd4a0, 3, 3), top: 0xbfeaf6 });
    V.gable(1, 2, 8 + l * 4, 14, 12, 0, 0x9fdcf0, 0xeef4f0, 0.5);
  } },
  farm_m2: { s: 2, v: 1, h: 60, L: 3, fn(V, l) {
    V.gnd(0, 0, 32, 32, LAWN);
    V.box(2, 2, 0, 28, 26, 12 + l * 6, 0xeef4f0, { f: GLASS(0x5ec98a, 4, 4), tf: RIM(0xffffff, 0x74d498) });
    V.blob(16, 15, 12 + l * 6, 10, 8 + l * 2, [0x3fa86a, 0x74d498, 0xcff6e2]);
  } },
  farm_f1: { s: 1, v: 1, h: 72, L: 4, fn(V, l) {
    const H = 28 + l * 9;
    V.gnd(0, 0, 16, 16, LAWN);
    V.box(2, 2, 0, 12, 12, H, 0x263b32, { f: NEO_GLASS(0x3ca86a, NEON.mint, 4, 3), tf: RIM(NEON.mint, 0x52c878) });
    V.blob(8, 8, H + 3, 5, 4, [0x389a56, NEON.mint, 0xd8ffe6]);
  } },
  farm_f2: { s: 2, v: 1, h: 120, L: 4, fn(V, l) {
    const H = 56 + l * 13;
    V.gnd(0, 0, 32, 32, LAWN);
    V.box(3, 3, 0, 26, 24, H, 0x22382e, { f: NEO_GLASS(0x3aa86a, NEON.mint, 5, 4), tf: RIM(NEON.mint, 0x56c878) });
    V.blob(16, 15, H + 5, 11, 9 + l * 2, [0x2f8a52, 0x56c878, NEON.mint, 0xe8fff0]);
  } },

  // Harbor Modern & Futuristic Automated Ports
  port_m1: { s: 1, v: 1, h: 40, L: 3, fn(V, l) {
    V.gnd(0, 0, 16, 16, TARMAC); V.gnd(0, 0, 16, 2, x => x % 4 < 2 ? 0xffc73a : 0x24282e);
    V.box(1, 3, 0, 14, 12, 14 + l * 5, 0xc9d4da, { f: ANY(BAND(10 + l * 3, 12 + l * 3, NEON.cyan), GLASS(0x4b7fa0, 4, 4)), tf: RIM(0xffffff, 0x6f808a) });
    V.box(3, 1, 14 + l * 5, 2, 12, 2, 0xffc73a);
  } },
  port_m2: { s: 2, v: 1, h: 84, L: 3, fn(V, l) {
    V.gnd(0, 0, 32, 32, TARMAC); V.gnd(0, 0, 32, 2, x => x % 4 < 2 ? 0xffc73a : 0x24282e);
    V.box(2, 4, 0, 28, 22, 18 + l * 8, 0xd8e2e8, { f: ANY(BAND(14 + l * 5, 16 + l * 5, NEON.cyan), GLASS(0x3f80a8, 4, 4)), tf: RIM(0xffffff, 0x708490) });
    V.box(4, 3, 18 + l * 8, 3, 3, 24 + l * 4, 0xe0802f); V.box(4, 3, 42 + l * 12, 24, 2, 2, 0xe0802f, { top: NEON.gold });
  } },
  port_f1: { s: 1, v: 1, h: 76, L: 4, fn(V, l) {
    const H = 30 + l * 9;
    V.gnd(0, 0, 16, 16, TARMAC);
    V.box(1, 2, 0, 14, 12, H, 0x1e2c3a, { f: NEO_GLASS(0x3a7ca0, NEON.cyan, 4, 3), tf: RIM(NEON.cyan, 0x2d4256) });
    V.box(2, 4, H, 12, 2, 4, NEON.cyan);
  } },
  port_f2: { s: 2, v: 1, h: 124, L: 4, fn(V, l) {
    const H = 58 + l * 13;
    V.gnd(0, 0, 32, 32, TARMAC);
    V.box(2, 3, 0, 28, 24, H, 0x1a2838, { f: NEO_GLASS(0x3884b4, NEON.cyan, 5, 4), tf: RIM(NEON.cyan, 0x263c52) });
    V.cyl(16, 15, H, 10 + l * 3, 5, 0xeef4f6, { f: k => k % 3 === 0 ? NEON.cyan : 0, top: NEON.cyan });
    V.box(4, 2, H + 4, 24, 2, 2, NEON.cyan);
  } }
});

/* --- Register Expanded Utilities & City Level Locks --- */
const EXTRA_UTILS = [
  { id: 'gen', name: 'Small Generator', cat: 'power', cost: 600, mw: [12, 18, 26], up: 12, pol: [25, 4], reqLv: 1, desc: 'Cheap starter power, light smog' },
  { id: 'gas', name: 'Gas Turbine Plant', cat: 'power', cost: 42000, mw: [520, 780, 1150], up: 1600, pol: [70, 10], reqLv: 5, desc: 'Strong mid-tier power, low smog' },
  { id: 'fusion', name: 'Advanced Fusion Plant', cat: 'power', cost: 320000, mw: [4500, 6800, 10000], up: 6500, reqLv: 12, desc: '100% clean futuristic mega-energy' },
  { id: 'hydro', name: 'Mega Desalination Plant', cat: 'water', cost: 68000, kl: [6000, 9500, 14500], up: 1600, use: 30, pol: [-160, 22], reqLv: 10, desc: 'Must touch water. Massive clean supply' }
];
for (const d of EXTRA_UTILS) { d.t = DEFS.length; d.s = ART[d.id].s; T[d.id] = d.t; DEFS.push(d); }

// Assign City Level unlocks & upgraded outputs to existing utilities
Object.assign(DEFS[T.wind], { mw: [15, 24, 36], reqLv: 1 });
Object.assign(DEFS[T.coal], { mw: [220, 330, 480], reqLv: 2 });
Object.assign(DEFS[T.solar], { mw: [50, 80, 120], reqLv: 3 });
Object.assign(DEFS[T.nuke], { mw: [1600, 2400, 3600], reqLv: 8 });
Object.assign(DEFS[T.spire], { mw: [1800, 2800, 4200] });
Object.assign(DEFS[T.wtower], { kl: [90, 150, 230], reqLv: 1 });
Object.assign(DEFS[T.pump], { kl: [420, 680, 1050], reqLv: 2 });
Object.assign(DEFS[T.treat], { kl: [1600, 2500, 3800], reqLv: 5 });

// Refresh Power & Water category menus in crisp tier order
// utility tiers live in the merged Supply category now (see ext_n)

/* ---------- 20-Level Autonomous Evolution Helpers ---------- */
const MAX_BLV = 19; // 0..19 -> Level 1..20
function eraName(l) {
  return l < 3 ? 'Classic Era' : l < 10 ? 'Mid-Rise Era' : l < 16 ? 'Modern Glass Era' : 'Futuristic Mega Era';
}
/** Smooth 20-level capacity / jobs scaling curve for any building. */
function capOf(d, l) {
  const arr = d.cap || d.jobs;
  if (!arr) return 0;
  if (!ZONE_OF[d.id] || l < arr.length) return arr[Math.min(arr.length - 1, l)];
  // Lv 4..20 grows dramatically into high-rise & futuristic mega-skyscraper capacity
  const base = arr[2], extra = l - 2;
  return Math.round(base * (1 + extra * 0.34 + extra * extra * 0.035));
}
/** Maps any building (and its 0..19 level) to its distinct pixel-art sprite across the 4 eras. */
function spriteFor(w, b, frame) {
  const d = DEFS[w.bt[b]], id = d.id, l = w.bl[b], v = w.bv[b];
  if (id === 'wind') return Spr.b.wind[Math.min(2, l)][(frame + hash2(w.bx[b], w.by[b])) & 3];
  const zt = ZONE_OF[id];
  if (!zt || l < 3) return Spr.b[id][Math.min(2, l)][v % Spr.b[id][0].length];
  const big = d.s >= 2;
  const pick = (key, idx) => { const arr = Spr.b[key][clamp(idx, 0, Spr.b[key].length - 1)]; return arr[v % arr.length]; };
  if (zt <= 2) { // Residential & Dense Residential
    if (l < 6) return big ? pick('high', l - 3) : pick('med', l - 3);
    if (l < 10) return big ? pick('res_m2', Math.min(1, (l - 6) >> 1)) : pick('res_m1', Math.min(1, (l - 6) >> 1));
    if (l < 16) return big ? pick('res_m2', Math.min(2, (l - 10) >> 1)) : pick('res_m1', Math.min(2, (l - 10) >> 1));
    return big ? pick('res_f2', l - 16) : pick('res_f1', l - 16);
  }
  if (zt <= 4) { // Commercial & Dense Commercial
    if (l < 6) return big ? pick(d.s === 3 ? 'mall' : 'office', l - 3) : pick('arcade', l - 3);
    if (l < 10) return big ? pick('com_m2', Math.min(1, (l - 6) >> 1)) : pick('com_m1', Math.min(1, (l - 6) >> 1));
    if (l < 16) return big ? pick('com_m2', Math.min(2, (l - 10) >> 1)) : pick('com_m1', Math.min(2, (l - 10) >> 1));
    return big ? pick('com_f2', l - 16) : pick('com_f1', l - 16);
  }
  if (zt <= 6) { // Industrial & Dense Industrial
    if (l < 6) return big ? pick(d.s === 3 ? 'factory' : 'tech', l - 3) : pick('foundry', l - 3);
    if (l < 10) return big ? pick('ind_m2', Math.min(1, (l - 6) >> 1)) : pick('ind_m1', Math.min(1, (l - 6) >> 1));
    if (l < 16) return big ? pick('ind_m2', Math.min(2, (l - 10) >> 1)) : pick('ind_m1', Math.min(2, (l - 10) >> 1));
    return big ? pick('ind_f2', l - 16) : pick('ind_f1', l - 16);
  }
  if (zt === 7) { // Farm Zone
    if (l < 10) return big ? pick('farm_m2', Math.min(1, (l - 3) >> 2)) : pick('farm_m1', Math.min(1, (l - 3) >> 2));
    if (l < 16) return big ? pick('farm_m2', Math.min(2, 1 + ((l - 10) >> 2))) : pick('farm_m1', Math.min(2, 1 + ((l - 10) >> 2)));
    return big ? pick('farm_f2', l - 16) : pick('farm_f1', l - 16);
  }
  // Harbor / Port Zone
  if (l < 10) return big ? pick('port_m2', Math.min(1, (l - 3) >> 2)) : pick('port_m1', Math.min(1, (l - 3) >> 2));
  if (l < 16) return big ? pick('port_m2', Math.min(2, 1 + ((l - 10) >> 2))) : pick('port_m1', Math.min(2, 1 + ((l - 10) >> 2)));
  return big ? pick('port_f2', l - 16) : pick('port_f1', l - 16);
}

// Smooth ovColor for levels 0..19
ovColor = function (w, i) {
  const b = w.bid[i];
  if (b) {
    if (w.fl[b - 1] & F.ABAN) return 0x6b6258;
    const d = DEFS[w.bt[b - 1]], l = w.bl[b - 1];
    return l >= 16 ? mix(CATCOL[d.cat], NEON.cyan, 0.35) : SH(CATCOL[d.cat], 1.14 - Math.min(16, l) * 0.02);
  }
  const r = w.road[i], t = w.terr[i];
  if (r) return w.water(i) ? [0, 0xa87a48, 0xc9ccc6, 0xe07a62][r] : [0, 0xa67f4d, 0x5d6069, 0x3c3f48][r];
  const k = t & 7;
  if (k === 1) return PAL.sand; if (k === 2) return PAL.shal; if (k === 3) return PAL.deep; if (k === 4) return PAL.rock; if (k === 5) return PAL.peak; if (k === 6) return 0x2a211c; if (k === 7) return 0x57442f;
  if (w.zone[i]) return ZONES[w.zone[i]].color;
  const deco = (t >> 3) & 7;
  return deco === 7 ? 0x6e6a64 : deco === 1 ? SH(PAL.grass[0], 0.72) : deco === 2 ? SH(PAL.grass[1], 0.84) : PAL.grass[t >> 6];
};

/* ---------- Rebalanced Chill Sandbox & Unlockable Premium Mode (Earned via Points) ---------- */
ICONS.crown = ['.........', 'k...k...k', 'ky.kyk.yk', 'kyykykyyk', 'kyyyyyyyk', 'kyrkykyrk', 'kyyyyyyyk', '.kkkkkkk.', '.........'];
Object.assign(DIFF, {
  easy: { name: 'Easy', vi: 'Dễ', face: 'smile', cash: 150000, hap: 12, income: 1.25, grow: 1.45, decay: 0.3, demand: 0.18, upkeep: 0.85, desc: 'Big budget, forgiving people' },
  medium: { name: 'Medium', vi: 'Vừa', face: 'meh', cash: 60000, hap: 0, income: 1, grow: 1, decay: 1, demand: 0, upkeep: 1, desc: 'Balanced TheoTown economy' },
  hard: { name: 'Hard', vi: 'Khó', face: 'angry', cash: 25000, hap: -8, income: 0.85, grow: 0.75, decay: 2.2, demand: -0.1, upkeep: 1.15, desc: 'Tight budget, strict citizens' },
  sandbox: { name: 'Sandbox', vi: 'Tự do', face: 'cool', cash: 0, hap: 24, income: 1.5, grow: 1.85, decay: 0.04, demand: 0.45, upkeep: 0.25, chill: 1, desc: 'Unlimited cash, super chill, almost no abandonment' },
  premium: { name: 'Premium', vi: 'Đặc quyền', face: 'crown', cash: 0, hap: 38, income: 2.0, grow: 3.0, decay: 0, demand: 0.85, upkeep: 0.1, chill: 2, premium: 1, desc: 'Ultra growth, max happiness, minimal upkeep & perks' }
});

// Upgrade Light: players permanently unlock Premium Mode by spending 130 earned Lighting ⚡ (NO real money!)
Object.assign(Light, {
  unlocked: false,
  load() {
    const v = localStorage.getItem(Slots.lightKey());
    this.bal = v === null ? (Slots.active ? 0 : 40) : +v || 0; // new regions start at zero
    this.unlocked = localStorage.getItem('simplecity.premUnlocked') === '1';
  },
  unlockPremium() {
    if (this.unlocked) return true;
    if (this.bal < this.NEED) {
      toast(t('toast.needmore', this.NEED - this.bal), 'warn');
      Sound.play('bad');
      return false;
    }
    this.bal -= this.NEED;
    this.unlocked = true;
    localStorage.setItem(Slots.lightKey(), String(this.bal));
    localStorage.setItem('simplecity.premUnlocked', '1');
    toast(t('toast.prem'), 'warn');
    Sound.play('level');
    drawLight();
    if (City.w) drawDock();
    if (!$('#lightwin').hidden) drawLightWin();
    if ($('#create').open) { const b = $('#cdiff [data-mode=premium]'); b.classList.remove('locked'); b.innerHTML = `${icon('crown', 2)}<b>${DIFF.premium.name}</b><span>${DIFF.premium.desc}</span>`; New.mode = 'premium'; }
    return true;
  },
  add(n, why) {
    this.bal += n;
    localStorage.setItem(Slots.lightKey(), String(this.bal));
    toast(t('toast.need', n, why), 'warn');
    if (!this.unlocked && this.bal >= this.NEED) {
      toast(t('toast.earn', this.bal), 'warn');
    }
    Sound.play('level');
    drawLight();
  }
});

/* ---------- 20-Level Autonomous Growth + Chill Sandbox / Premium Rules ---------- */
const upNeed = (w, b, l) => {
  const D = diffOf(w), lv = cityLevel(w), p = ((w.by[b] >> 2) * w.G) + (w.bx[b] >> 2), land = w.f.land[p];
  // Sandbox & Premium evolve freely without strict City Level caps
  const reqCityLv = D.chill ? 1 : Math.min(20, 1 + Math.floor(l * 0.95));
  const reqHap = D.chill >= 2 ? 30 : D.chill ? 38 : Math.min(82, 42 + l * 2.1);
  const reqLand = D.chill ? 0 : l >= 16 ? 135 : l >= 10 ? 105 : l >= 5 ? 85 : 0;
  const reqAge = D.chill >= 2 ? 6 + l * 2 : D.chill ? 12 + l * 3 : 22 + l * 6;
  return { reqCityLv, reqHap, reqLand, reqAge, lv, land };
};

siteState = function (w, b) {
  const D = diffOf(w), net = w.net[b], luck = (hash2(b, 71) % 1000) / 1000, why = [];
  let bad = 0;
  if (w.rad.length && w.radAt(w.bx[b], w.by[b]) > 12) { bad += 6; why.push('Radioactive fallout'); }
  if (!net) { bad += D.chill >= 2 ? 0 : D.chill ? 0.5 : 4; why.push('No road within 2 tiles'); }
  else if (!D.chill) {
    if (luck >= w.ratioP[net]) { bad += w.stats.pS > 0 ? 3 : 1.5; why.push('No power'); }
    if (luck >= w.ratioW[net]) { bad += w.stats.wS > 0 ? 2.5 : 1.2; why.push('No water'); }
  }
  if (!bad && !D.chill && w.hap[b] < 20 && !(w.fl[b] & F.ABAN)) { bad += 1.5; why.push('Too unhappy to stay'); }
  return { bad, why };
};

growthTick = function (w, D, dem) {
  if (!w.nb) return;
  const from = (w.zb || 0) >= w.nb ? 0 : w.zb || 0, to = Math.min(w.nb, from + 4000), k = Math.max(1, Math.ceil(w.nb / 4000));
  w.zb = to >= w.nb ? 0 : to;
  for (let b = from; b < to; b++) {
    const t = w.bt[b]; if (!t || !(w.fl[b] & F.ZONE) || w.fl[b] & F.FIRE) continue;
    const d = DEFS[t], zt = ZONE_OF[d.id], l = w.bl[b];
    w.age[b] = Math.min(60000, w.age[b] + k);
    if (rezoned(w, b, zt)) { w.stress[b] += 6 * k; if (w.stress[b] >= 30) demolish(w, b); continue; }
    const st = siteState(w, b);
    if (w.fl[b] & F.ABAN) {
      if (!st.bad && (dem[zt] > -0.1 || D.chill) && Math.random() < 0.05 * D.grow * k) {
        w.fl[b] &= ~F.ABAN; w.stress[b] = 0; w.age[b] = 0; w.born[b] = performance.now(); touchBuilding(w, b);
      } else if (!D.chill && w.age[b] > DERELICT_DAYS) demolish(w, b);
      continue;
    }
    const cap = capOf(d, l), occ = cap ? w.pop[b] / cap : 0;
    if (st.bad && D.decay > 0) w.stress[b] += Math.ceil(st.bad * D.decay * k);
    else if (!D.chill && dem[zt] < -0.45 && occ < 0.55) w.stress[b] += Math.ceil(D.decay * k);
    else w.stress[b] = Math.max(0, w.stress[b] - 8 * k);
    if (w.stress[b] >= tolerance(w, b)) {
      if (l > 0) { w.setLevel(b, l - 1); w.born[b] = -1e6; w.stress[b] = STRESS_MAX / 2; }
      else if (!D.chill || (w.rad.length && w.radAt(w.bx[b], w.by[b]) > 12)) abandon(w, b);
      else w.stress[b] = 0;
      continue;
    }
    if (l < MAX_BLV && !st.bad && !w.stress[b]) {
      const req = upNeed(w, b, l);
      const okOcc = D.chill >= 2 ? occ >= 0.35 : D.chill ? occ >= 0.5 : occ >= 0.65;
      const okDem = D.chill ? dem[zt] > -0.6 : dem[zt] > -0.25;
      if (w.age[b] >= req.reqAge && req.lv >= req.reqCityLv && req.land >= req.reqLand && w.hap[b] >= req.reqHap && okOcc && okDem && Math.random() < 0.08 * D.grow * k) {
        w.setLevel(b, l + 1);
        if (w === City.w && Math.random() < 0.14) floatText(w.bx[b], w.by[b] - 1, 'Lv. ' + (l + 2), l + 1 >= 16 ? '#38f3ff' : '#ffe08a');
      }
    }
  }
};

growthHTML = function (w, b) {
  const d = DEFS[w.bt[b]], l = w.bl[b], fl = w.fl[b], st = siteState(w, b), zt = ZONE_OF[d.id], dem = zoneDemand(w)[zt], cap = capOf(d, l);
  if (fl & F.ABAN) return `<div class="grow bad">Abandoned. Citizens move back once ${st.why.length ? 'issues are fixed' : 'demand returns'}.</div><ul class="why">${st.why.map(t => `<li class="bad">${t}</li>`).join('')}</ul>`;
  const wear = w.stress[b] / tolerance(w, b);
  if (wear > 0.04) return `<div class="grow">${l > 0 ? 'Close to downgrading' : 'Under stress'}</div>${meter(wear, '#e0392b')}<ul class="why">${(st.why.length ? st.why : ['Low demand']).map(t => `<li class="bad">${t}</li>`).join('')}</ul>`;
  if (l >= MAX_BLV) return `<div class="grow good">Max Level 20 · Futuristic Megastructure!</div>`;
  const req = upNeed(w, b, l), need = [];
  if (req.lv < req.reqCityLv) need.push(`City Level ${req.reqCityLv} (now Lv. ${req.lv})`);
  if (req.land < req.reqLand) need.push('Higher land value (parks & services)');
  if (w.hap[b] < req.reqHap) need.push(`Happiness ${Math.round(req.reqHap)}%+`);
  if (w.pop[b] < cap * (diffOf(w).chill ? 0.5 : 0.65)) need.push(d.cap ? 'More residents' : 'More workers');
  if (!diffOf(w).chill && dem <= -0.25) need.push('Zone demand');
  if (w.age[b] < req.reqAge) need.push('Time to mature');
  const prog = clamp(w.age[b] / Math.max(1, req.reqAge), 0, 1);
  return `<div class="grow">Evolves to Lv. ${l + 2} (${eraName(l + 1)})</div>${meter(prog, l + 1 >= 16 ? '#38f3ff' : '#6fcf58')}${need.length ? `<ul class="why">${need.slice(0, 4).map(t => `<li>${t}</li>`).join('')}</ul>` : '<div class="good">Ready to evolve soon!</div>'}`;
};

/* ---------- UI Overrides: City Level Locks, Premium Unlock Button, 5 Modes ---------- */
const itemCard0 = itemCard;
itemCard = function (it, i) {
  if (it.k === 'build') {
    const d = DEFS[it.t];
    if (isLocked(City.w, d)) {
      return `<button class="item locked" data-item="${i}" aria-pressed="false" disabled><div class="pic">${thumbOf(it)}<span class="lock">${icon('padlock', 2)}</span></div><b>${esc(d.name)}</b><em>${money(d.cost)}</em><small class="req">City Lv. ${d.reqLv}</small></button>`;
    }
  }
  return itemCard0(it, i);
};

// Locked tiers cannot be placed by any route
const plan1 = plan;
plan = function (a, b) {
  if (tool.k === 'build' && isLocked(City.w, DEFS[tool.t])) return { tiles: [], jobs: [], cost: 0, n: 0, text: '', bad: `Unlocks at City Level ${DEFS[tool.t].reqLv}` };
  return plan1(a, b);
};

// Lighting panel with permanent point-based Premium Mode unlock button (NO real money)
drawLightWin = function () {
  const w = City.w, done = (w && w.meta.ms) || [], el = $('#lightwin');
  const rows = [
    [t('light.found'), 5, true],
    [t('light.lv'), '6–24', (w?.meta.bestLv || 1) > 1],
    ...MILESTONES.map(([p, n]) => [t('light.mile', fmt(p)), n, done.includes(p)]),
    [t('light.bridge'), 5, done.includes('bridge')],
    [t('light.play'), 1, false]
  ];
  const canBuy = !Light.unlocked && Light.bal >= Light.NEED;
  const action = Light.unlocked
    ? `<div class="good" style="margin:8px 0">✓ Premium Mode permanently unlocked! Select it when founding any city, plus +10% income & exclusive buildings everywhere.</div>`
    : `<button class="btn go" id="btnUnlockPrem" style="width:100%;margin:8px 0" ${canBuy ? '' : 'disabled'}>Spend ${Light.NEED} ⚡ to Unlock Premium Mode</button><p class="note" style="margin:0 0 8px">100% earned via gameplay milestones — never real money.</p>`;
  setHTML(el, `<div class="bar"><b>Lighting ⚡ &amp; Premium</b><button class="x" data-x aria-label="Close">${icon('close')}</button></div><div class="in"><div class="big">${Light.bal} ⚡</div>${!Light.unlocked ? meter(Light.bal / Light.NEED, '#5cc0e8') : ''}${action}<dl>${rows.map(([t, n, ok]) => `<dt class="${ok ? 'good' : ''}">${ok ? '✓ ' : ''}${t}</dt><dd>+${n} ⚡</dd>`).join('')}</dl></div>`);
};

// Create City modal: show 5 modes (Easy, Medium, Hard, Sandbox, Premium) with face/crown icons & point-unlock option
openCreate = function (id) {
  Object.assign(New, { plot: id, size: 'small', terrain: Region.cur.terrain, mode: 'medium', seed: regionSeed(id) });
  const used = new Set(Object.values(Store.plots).map(p => p.name)), free = NAMES.filter(n => !used.has(n)); $('#cname').value = free[(Math.random() * free.length) | 0] || 'New City';
  $('#cterr').innerHTML = Object.entries(TERRAIN2).map(([k, n]) => `<button data-terrain="${k}"><canvas width="64" height="64"></canvas><b>${n}</b></button>`).join('');
  $('#cdiff').className = 'opts five';
  $('#cdiff').innerHTML = Object.entries(DIFF).map(([k, d]) => {
    const locked = k === 'premium' && !Light.premium;
    const sub = locked ? (Light.bal >= Light.NEED ? `Tap to unlock (${Light.NEED} ⚡)` : `Earn ${Light.NEED} ⚡ (${Light.bal}/${Light.NEED})`) : d.desc;
    return `<button data-mode="${k}" class="${locked ? 'locked' : ''}">${icon(locked ? 'lock' : d.face, 2)}<b>${d.name}</b><span>${sub}</span></button>`;
  }).join('');
  drawCreate(); $('#create').showModal(); if (innerWidth > 640) $('#cname').select();
};

drawCreate = function () {
  if (New.mode === 'premium' && !Light.premium) {
    if (Light.bal >= Light.NEED) Light.unlockPremium();
    else { toast(t('toast.needmore2', Light.NEED, Light.bal, Light.NEED), 'warn'); New.mode = 'sandbox'; }
  }
  const n = SIZES[New.size].n;
  for (const k of ['size', 'terrain', 'mode']) for (const b of document.querySelectorAll(`#create [data-${k}]`)) b.setAttribute('aria-pressed', b.dataset[k] === New[k]);
  for (const c of document.querySelectorAll('#create [data-terrain] canvas')) previewLand(c, c.parentElement.dataset.terrain, New.seed, n);
  previewLand($('#cmap'), New.terrain, New.seed, n);
  const d = DIFF[New.mode];
  $('#cinfo').textContent = `${fmt(n * n)} tiles of ${TERRAINS[New.terrain].toLowerCase()} · ${BIOMES[Region.cur.biome].name} · ${d.name}${New.mode === 'sandbox' || New.mode === 'premium' ? ' (Unlimited)' : ', ' + money(d.cash)}`;
};

// Update HUD to show City Level badge next to city name & City Level progress in City Report
const drawHud1 = drawHud;
drawHud = function (now) {
  const prev = hudT;
  drawHud1(now);
  if (hudT !== prev && City.w) {
    const info = cityLevelInfo(City.w);
    const el = $('#sCityLv');
    if (el) { el.textContent = `Lv.${info.lv}`; el.title = `City Level ${info.lv}: ${info.title} (${fmt(City.w.stats.pop)} / ${fmt(info.next)} pop)`; }
  }
};

const drawReport0 = drawReport;
drawReport = function () {
  drawReport0();
  const w = City.w; if (!w) return;
  const info = cityLevelInfo(w), live = $('#report .live');
  if (live) {
    const old = live.querySelector('.clvbox'); if (old) old.remove();
    const box = `<div class="clvbox"><b>City Level ${info.lv} · ${info.title}</b>${meter(info.frac, '#5cc0e8')}<small>${info.lv >= 20 ? 'Maximum City Level reached!' : `${fmt(w.stats.pop)} / ${fmt(info.next)} people to Lv. ${info.lv + 1}`}</small></div>`;
    live.insertAdjacentHTML('afterbegin', box);
  }
};

// Wire unlock button inside Lighting panel & Lobby chip click
$('#lightwin').addEventListener('click', e => { if (e.target.closest('#btnUnlockPrem')) Light.unlockPremium(); });
$('#lightBal').addEventListener('click', () => {
  if (Light.unlocked) toast(`Premium Mode unlocked · ${Light.bal} ⚡`, 'warn');
  else if (Light.bal >= Light.NEED) Light.unlockPremium();
  else toast(`Lighting: ${Light.bal} / ${Light.NEED} ⚡ to unlock Premium Mode`, 'warn');
});
$('#title b').insertAdjacentHTML('afterend', '<em id="sCityLv" class="lvchip">Lv.1</em>');

Object.assign(window.SimpleCity, { cityLevel, cityLevelInfo, spriteFor, capOf, eraName, MAX_BLV });
