/* =====================================================================
   29. MORE POWER AND WATER TIERS, STRICT CITY LEVEL LOCKS
   New buildings are appended to DEFS so saved type numbers never change.
   ===================================================================== */
const stripes = (c, a, b) => (u, z) => (z >= a && z < b ? c : 0);
Object.assign(ART, {
  biomass: { s: 2, v: 1, h: 48, fn(V, l) {
    V.gnd(0, 0, 32, 32, noisy(0x8f8a72, 0.08));
    V.box(2, 3, 0, 17, 15, 10 + l * 3, 0x6f8f4a, { f: ANY(RECT(3, 0, 5, 5, 0x3a2a1c), stripes(0xf0e6c8, 7 + l * 2, 9 + l * 2)), tf: RIM(0xdde6c8, 0x59713b) });
    V.cyl(25, 8, 0, 22 + l * 5, 2.8, 0xc9b79a, { f: k => (k % 7 === 6 ? 0x6f8f4a : 0), top: 0x34302a }); V.emit(25, 8, 22 + l * 5, 'grey');
    for (let k = 0; k < 2 + l; k++) V.cyl(6 + k * 6, 25, 0, 4, 2.8, 0x9a6a3c, { top: 0xc99a5a });
    V.cyl(26, 22, 0, 8 + l * 2, 3.6, 0x8fb06a, { top: 0xcfe0a8 });
  } },
  geo: { s: 2, v: 1, h: 48, fn(V, l) {
    V.gnd(0, 0, 32, 32, noisy(0x8a7a68, 0.1));
    for (const [x, y] of [[8, 8], [23, 9]]) { V.cyl(x, y, 0, 14 + l * 3, k => 6.2 - k / 6, 0xd8d0c0, { f: k => (k % 6 === 5 ? 0xc25a2c : 0), top: 0x5c4638 }); V.emit(x, y, 14 + l * 3, 'steam'); }
    V.box(5, 19, 0, 22, 10, 8 + l * 2, 0xe4e0d4, { f: ANY(stripes(0xe0732f, 5 + l, 7 + l), WN(0x5b8aa6, { su: 4, sv: 5, ov: 2 })), tf: RIM(0xffffff, 0xa89c8a) });
    V.box(7, 14, 3, 2, 6, 2, 0xc25a2c); V.box(22, 14, 3, 2, 6, 2, 0xc25a2c);
  } },
  salt: { s: 3, v: 1, h: 92, fn(V, l) {
    V.gnd(0, 0, 48, 48, noisy(0xcbb384, 0.07));
    for (let y = 3; y < 46; y += 7) for (let x = 3; x < 45; x += 7) if (Math.hypot(x - 22, y - 22) > 9) V.box(x, y, 2, 5, 3, 1, 0x9fdcf0, { top: (x + y) % 2 ? 0xd9f4fb : 0x5fa3c9 });
    const H = 48 + l * 10;
    V.cyl(24, 24, 0, H, k => 4.6 - k / 40, 0xe6e2d8, { f: k => (k % 12 === 11 ? 0x9a9486 : 0), top: 0x8a8478 });
    V.cyl(24, 24, H, 10, 5.4, 0xffd84a, { f: k => (k > 2 && k < 7 ? 0xfff3c4 : 0), top: 0xff8a1f });
    V.blob(24, 24, H + 14, 4, 4, [0xff8a1f, 0xffd84a, 0xfff8d8]);
  } },
  thorium: { s: 3, v: 1, h: 64, fn(V, l) {
    V.gnd(0, 0, 48, 48, (x, y) => (x < 2 || y < 2 || x > 45 || y > 45 ? 0xffc73a : PAVE(x, y)));
    V.cyl(15, 16, 0, 12 + l * 3, 11, 0xdfe6e0, { f: k => (k === 7 || k === 8 ? 0x3fae6a : 0), top: 0xbfd6c4 });
    V.blob(15, 16, 12 + l * 3, 10, 9 + l, [0x3a7f58, 0x55b97c, 0x8fe0a8, 0xdfffe8]);
    V.cyl(36, 11, 0, 30 + l * 6, k => 6.5 - Math.sin(k / 12) * 1.6, 0xe8ece6, { top: 0x4a5a50 }); V.emit(36, 11, 30 + l * 6, 'steam');
    V.box(22, 30, 0, 22, 13, 11 + l * 2, 0xd5dfd8, { f: ANY(stripes(0x3fae6a, 7, 9), WN(0x3f7f8a, { su: 4, sv: 5, ov: 2 })), tf: RIM(0xffffff, 0x8aa092) });
  } },
  antimatter: { s: 3, v: 1, h: 96, fn(V, l) {
    V.gnd(0, 0, 48, 48, (x, y) => (x < 2 || y < 2 || x > 45 || y > 45 ? 0xff4fd8 : noisy(0x3a3f52, 0.06)(x, y)));
    V.cyl(24, 24, 0, 6, 18, 0x2b3148, { f: k => (k === 3 ? NEON.pink : 0), top: 0x1c2136 });
    for (const [x, y] of [[9, 9], [36, 9], [9, 36], [36, 36]]) { V.box(x, y, 0, 4, 4, 34 + l * 7, 0x39415c, { f: (u, z) => (z % 6 === 3 ? NEON.pink : 0), top: NEON.pink }); V.line(x + 2, y + 2, 34 + l * 7, 24, 24, 50 + l * 8, NEON.pink); }
    V.cyl(24, 24, 6, 30 + l * 6, 2.5, 0x8a90b0, { f: k => (k % 4 === 0 ? NEON.cyan : 0) });
    V.blob(24, 24, 48 + l * 8, 10, 9, [0x6a1f66, 0xb23aa0, NEON.pink, 0xffd6f4]);
  } },
  stellar: { s: 4, v: 1, h: 140, fn(V, l) {
    V.gnd(0, 0, 64, 64, (x, y) => (x < 2 || y < 2 || x > 61 || y > 61 ? 0xffd84a : (x + y) % 8 < 1 ? 0x38f3ff : PAVE(x, y)));
    V.cyl(32, 32, 0, 8, 26, 0xe8eef2, { f: k => (k === 4 ? NEON.gold : 0), top: 0xcdd8de });
    for (const [x, y] of [[8, 8], [52, 8], [8, 52], [52, 52]]) V.box(x, y, 0, 5, 5, 44 + l * 8, 0xf4f6f8, { f: (u, z) => (z % 7 === 5 ? NEON.gold : 0), top: NEON.gold });
    V.cyl(32, 32, 8, 46 + l * 8, k => 7 - k / 14, 0xf4f6f8, { f: k => (k % 8 < 2 ? NEON.cyan : 0) });
    for (let r = 0; r < 3; r++) V.cyl(32, 32, 24 + r * 16 + l * 3, 2, 16 - r * 3, NEON.gold, { top: 0xfff3c4 });
    V.blob(32, 32, 72 + l * 10, 15, 14, [0xe8842f, 0xffb03a, 0xffd84a, 0xfff8d8]);
  } },
  well: { s: 1, v: 1, h: 36, fn(V, l) {
    V.gnd(0, 0, 16, 16, noisy(0xa9a48c, 0.07));
    V.cyl(8, 8, 0, 4, 4.6, 0xb8b0a0, { top: 0x3f97c4 });
    for (const [x, y] of [[4, 4], [11, 4], [4, 11], [11, 11]]) V.line(x, y, 0, 8, 8, 18 + l * 3, 0x6b7379);
    V.box(7, 7, 4, 2, 2, 14 + l * 3, 0x2f7dc0); V.box(5, 7, 18 + l * 3, 6, 2, 3, 0xc9432f);
    V.box(11, 11, 0, 4, 3, 5 + l, 0xe0d8c4, { f: RECT(1, 0, 2, 3, 0x35556b), top: 0x3f7fa8 });
  } },
  reservoir: { s: 3, v: 1, h: 48, fn(V, l) {
    V.gnd(0, 0, 48, 48, LAWN);
    V.cyl(20, 26, 0, 7, 18, 0xb8bdb4, { top: 0x3fa0d0 });
    V.cyl(20, 26, 7, 1, 7, 0x8fd0ea, { top: 0xbfeaf6 });
    for (let k = 0; k < 2 + l; k++) V.cyl(40, 9 + k * 10, 0, 16 + l * 3, 4, 0xdfe6ea, { f: z => (z === 9 || z === 10 ? 0x2f7dc0 : 0), top: 0x2f7dc0 });
    V.box(5, 3, 0, 20, 8, 9 + l * 2, 0xe6e0d0, { f: ANY(stripes(0x2f7dc0, 6, 8), WN(0x5b95b4, { su: 4, sv: 5, ov: 2 })), tf: RIM(0xffffff, 0x9aa6a8) });
  } },
  condenser: { s: 3, v: 1, h: 108, fn(V, l) {
    V.gnd(0, 0, 48, 48, PAVE);
    for (const [x, y, k] of [[13, 13, 0], [35, 16, 1], [17, 35, 2]]) {
      const H = 40 + l * 8 + (k % 2) * 10;
      V.cyl(x, y, 0, H, z => 4 + Math.sin(z / 7) * 1.4, 0xeef6f8, { f: z => (z % 9 < 2 ? NEON.cyan : 0) });
      V.cyl(x, y, H, 3, 9, 0x5cc0e8, { top: 0xd9fbff }); V.blob(x, y, H + 6, 4, 3.5, [0x2f7dc0, 0x5cc0e8, 0xd9fbff]); V.emit(x, y, H + 8, 'steam');
    }
    V.box(30, 32, 0, 15, 13, 10, 0xdfe9ee, { f: NEO_GLASS(0x3f8fc8, NEON.cyan, 4, 4), tf: RIM(NEON.cyan, 0x9ab8c8) });
  } },
  aquifer: { s: 4, v: 1, h: 120, fn(V, l) {
    V.gnd(0, 0, 64, 64, (x, y) => (x < 2 || y < 2 || x > 61 || y > 61 ? 0x38f3ff : PAVE(x, y)));
    V.cyl(32, 32, 0, 7, 28, 0xdfe8ee, { f: k => (k === 4 ? NEON.cyan : 0), top: 0x2f9fd8 });
    V.cyl(32, 32, 7, 4, 17, 0xeef6fa, { top: 0x52c4ee });
    V.cyl(32, 32, 11, 30 + l * 8, k => 6 - Math.sin(k / 9) * 2, 0xf4fafc, { f: k => (k % 6 === 0 ? NEON.cyan : 0) });
    V.blob(32, 32, 56 + l * 8, 17, 17, [0x1f6f9a, 0x2f9fd8, 0x52c4ee, 0x9fe4fa, 0xe8fcff]);
    for (const [x, y] of [[10, 10], [52, 10], [10, 52], [52, 52]]) V.cyl(x, y, 0, 22 + l * 5, 3.4, 0xeef6fa, { f: k => (k % 5 === 4 ? NEON.cyan : 0), top: NEON.cyan });
  } }
});

const TIERS = [
  { id: 'biomass', name: 'Biomass Plant', cat: 'power', cost: 30000, mw: [340, 500, 700], up: 900, pol: [80, 9], reqLv: 4, desc: 'Burns farm waste. Some smog' },
  { id: 'geo', name: 'Geothermal Plant', cat: 'power', cost: 65000, mw: [850, 1250, 1800], up: 1800, reqLv: 6, desc: 'Clean heat from below' },
  { id: 'salt', name: 'Solar Salt Tower', cat: 'power', cost: 90000, mw: [1150, 1700, 2450], up: 2200, reqLv: 7, desc: 'Mirrors that work day and night' },
  { id: 'thorium', name: 'Thorium Reactor', cat: 'power', cost: 220000, mw: [2900, 4200, 6000], up: 4800, reqLv: 10, desc: 'Safe next-generation fission' },
  { id: 'antimatter', name: 'Antimatter Plant', cat: 'power', cost: 640000, mw: [9500, 14000, 20000], up: 11000, reqLv: 15, desc: 'Enormous clean output' },
  { id: 'stellar', name: 'Stellar Core', cat: 'power', cost: 1400000, mw: [21000, 30000, 42000], up: 21000, reqLv: 18, desc: 'A small star, held in place' },
  { id: 'well', name: 'Deep Well', cat: 'water', cost: 3400, kl: [230, 340, 500], up: 55, reqLv: 3, desc: 'Works anywhere' },
  { id: 'reservoir', name: 'Grand Reservoir', cat: 'water', cost: 42000, kl: [3200, 4800, 7000], up: 900, reqLv: 7, desc: 'Big storage, no coast needed' },
  { id: 'condenser', name: 'Sky Condenser Array', cat: 'water', cost: 150000, kl: [12000, 17000, 24000], up: 3000, use: 45, reqLv: 14, desc: 'Draws water from the air' },
  { id: 'aquifer', name: 'Quantum Aquifer', cat: 'water', cost: 420000, kl: [28000, 40000, 58000], up: 7000, use: 80, reqLv: 17, desc: 'Water for a megacity' }
];
for (const d of TIERS) { d.t = DEFS.length; d.s = ART[d.id].s; T[d.id] = d.t; DEFS.push(d); }

// menus in unlock order: cheapest tier first
{ const sup = CATS.find(c => c.id === 'supply'); if (sup) sup.items = DEFS.filter(d => d && (d.cat === 'power' || d.cat === 'water') && !d.premium).sort((a, b) => (a.reqLv || 1) - (b.reqLv || 1) || a.cost - b.cost).map(d => ({ k: 'build', t: d.t })); }

/** A tier stays unlocked once the city has reached its level, even if people later leave. */
function unlockLv(w) { return Math.max(cityLevel(w), w.meta.bestLv || 1); }
const isLocked = (w, d) => !!d.reqLv && !w.sandbox && unlockLv(w) < d.reqLv;
ICONS.padlock = ['..kkkkk..', '.kk...kk.', '.kk...kk.', 'kkkkkkkkk', 'kyyyyyyyk', 'kyyykyyyk', 'kyyykyyyk', 'kyyyyyyyk', 'kkkkkkkkk'];

const drawDock0 = drawDock;
drawDock = function () {
  const w = City.w;
  if (w) { const c = CATS.find(q => q.id === 'supply'); if (c) { const lv = unlockLv(w), next = c.items.map(i => DEFS[i.t]).find(d => d.reqLv > lv); c.hint = w.sandbox ? t('supply.all') : `${t('hud.level')} ${lv}.` + (next ? ` ${t('supply.next', dName(next), next.reqLv)}` : ` ${t('supply.all2')}`); } }
  drawDock0();
};
