/* =====================================================================
   36. MENU CONSOLIDATION, WORLD-SCALE LANDMARKS, GARBAGE DISPATCH, DECOR
   ===================================================================== */
/* ---------- one Supply category for all utilities ---------- */
{
  const at = CATS.findIndex(c => c.id === 'power');
  const supply = {
    id: 'supply', name: 'Supply', color: '#f2b04e', icon: 'bolt',
    hint: 'Power and water plants, in unlock order. Higher tiers need a higher City Level.',
    items: []
  };
  CATS.splice(at, 2, supply); // replaces power + water
  const order = ['gen', 'wind', 'coal', 'solar', 'biomass', 'gas', 'salt', 'nuke', 'thorium', 'fusion', 'antimatter', 'stellar', 'spire', 'wtower', 'well', 'pump', 'treat', 'reservoir', 'hydro', 'condenser', 'aquifer'];
  supply.items = order.map(id => ({ k: 'build', t: T[id] }));
}
/* ---------- remove the Premium tab completely ---------- */
{
  const i = CATS.findIndex(c => c.id === 'premium');
  if (i >= 0) CATS.splice(i, 1);
}
/* ---------- buildings become plain tiered tech, not premium flags ---------- */
for (const id of ['spire', 'skytower']) { const d = DEFS[T[id]]; delete d.premium; if (!d.reqLv) d.reqLv = id === 'spire' ? 11 : 13; }

/* ---------- world-scale landmarks ---------- */
Object.assign(ART, {
  bigpolice: { s: 4, v: 1, h: 120, fn(V, l) {
    V.gnd(0, 0, 64, 64, PAVE); V.gnd(0, 52, 64, 12, TARMAC); V.gnd(26, 0, 4, 64, PAVE);
    for (let x = 4; x < 60; x += 6) V.gnd(x, 56, 2, 6, 0xe8e8df);
    const H = 34 + l * 10, c = 0x3d5a80;
    V.box(4, 4, 0, 56, 30, H, c, { f: ANY(RECT(24, 0, 12, 12, 0x1c2a3a), BAND(H - 4, H - 2, 0xffc73a), WN(0x7fa8c8, { su: 6, sv: 7, hv: 3, ov: 3 })), tf: RIM(0xffc73a, 0x2a4262) });
    V.box(20, 30, 0, 24, 8, H + 16, 0x2c4666, { f: ANY(RECT(8, 0, 8, 10, 0x14202e), BAND(H + 10, H + 13, 0x3f7fff)), top: 0x1c2f4a });
    V.box(28, 36, 0, 8, 4, H + 26, 0x24405e); V.line(31, 38, H + 26, 31, 38, H + 44, 0x9fb6c8); V.dot(31, 38, H + 44, 0x3f7fff);
    for (let k = 0; k < 3 + l; k++) { V.car(6 + k * 9, 56, 0, 0x22303a); V.box(7 + k * 9, 57, 3, 1, 1, 1, 0x3f7fff); V.box(9 + k * 9, 57, 3, 1, 1, 1, 0xff4030); }
    for (const [x, y] of [[6, 6], [56, 6], [6, 20], [56, 20]]) V.box(x, y, H, 3, 3, 5, 0x9aa6ac);
  } },
  bigfire: { s: 4, v: 1, h: 110, fn(V, l) {
    V.gnd(0, 0, 64, 64, PAVE); V.gnd(0, 54, 64, 10, TARMAC);
    for (let x = 4; x < 60; x += 6) V.gnd(x, 58, 2, 5, 0xe8e8df);
    const H = 30 + l * 9, c = 0xb03a2a;
    V.box(4, 6, 0, 30, 30, H, c, { f: ANY((u, z, f) => f === 0 && z < 16 && u > 8 && (u - 9) % 10 < 8 ? (z % 2 ? 0xf0efe6 : 0xc8cbce) : 0, BAND(H - 4, H - 2, 0xf4e6b8), WN(0x6b7f92, { su: 5, sv: 6, hv: 3, ov: 14 })), tf: RIM(0xd9b8a0, 0x7a2a20) });
    V.box(38, 6, 0, 22, 22, H + 12, 0x8f2f22, { f: ANY((u, z, f) => f === 0 && z < 20 && u > 4 && (u - 5) % 7 < 5 ? 0xf0efe6 : 0, BAND(H + 6, H + 9, 0xffc73a)), top: 0x5e2015 });
    V.hip(37, 5, H + 12, 24, 24, 0x6b6870, 0.9);
    V.box(24, 36, 0, 16, 10, H + 6, 0xc9452f, { f: RECT(5, 0, 6, 10, 0x2a1c14), top: 0xa8341f });
    for (let k = 0; k < 2 + l; k++) { V.car(8 + k * 12, 56, 0, 0xd8402a); V.box(9 + k * 12, 57, 6, 1, 2, 1, 0xe8e8e2); }
    V.cyl(56, 48, 0, 18 + l * 3, 2.2, 0x9aa6ac, { top: 0xe8432f }); V.line(56, 48, 18 + l * 3, 56, 48, 30 + l * 3, 0x9aa6ac);
  } },
  bighospital: { s: 4, v: 1, h: 130, fn(V, l) {
    V.gnd(0, 0, 64, 64, PAVE); V.gnd(0, 54, 64, 10, TARMAC); V.gnd(2, 2, 60, 6, LAWN); V.gnd(2, 50, 60, 6, LAWN);
    const H = 52 + l * 14, c = 0xf2f5f3;
    V.box(4, 8, 0, 24, 40, H, c, { f: ANY(BAND(0, 2, 0xd93a2f), WN(0x6aa9c8, { su: 5, wu: 3, sv: 7, hv: 3, ov: 4 })), tf: RIM(0xffffff, 0xb8c0ba) });
    V.box(32, 8, 0, 28, 28, H + 10, c, { f: ANY(BAND(0, 2, 0xd93a2f), WN(0x6aa9c8, { su: 5, wu: 3, sv: 7, hv: 3, ov: 3 })), tf: RIM(0xffffff, 0xb8c0ba) });
    V.box(18, 40, 0, 28, 12, H + 4, 0xe2e9e6, { f: ANY(RECT(10, 0, 8, 9, 0x9fd4e6), BAND(H, H + 3, 0xd93a2f)), top: 0xd5dcd8 });
    // red-cross crown
    V.box(28, 20, H + 10, 8, 3, 6, 0xd93a2f); V.box(29, 21, H + 10, 6, 1, 6, 0xd93a2f); V.box(28, 19, H + 10, 8, 5, 1, 0xd93a2f);
    V.box(36, 14, H + 10, 4, 4, 8, 0xb8c0ba);
    for (let k = 0; k < 3 + l; k++) { V.car(6 + k * 9, 57, 0, 0xffffff); V.box(8 + k * 9, 58, 2, 1, 1, 1, 0xe8432f); }
    for (const [x, y] of [[4, 46], [58, 46], [4, 12], [58, 12]]) V.tree(x, y, 3, 1);
    V.line(46, 18, H + 14, 46, 18, H + 24, 0xd5d8d2); V.dot(46, 18, H + 24, 0xffffff);
  } },
});
/* upgrade the existing SWAT HQ into a massive 4x4 landmark */
ART.swat.s = 4; ART.swat.h = 132;
ART.swat.fn = function (V, l) {
  V.gnd(0, 0, 64, 64, PAVE); V.gnd(0, 54, 64, 10, TARMAC); for (let x = 4; x < 60; x += 6) V.gnd(x, 58, 2, 5, 0xe8e8df);
  const H = 40 + l * 12, c = 0x37474f;
  V.box(4, 4, 0, 56, 30, H, c, { f: ANY(RECT(24, 0, 14, 14, 0x101a1e), stripes(0xffc73a, H - 5, H - 2), WN(0x5b7f95, { su: 6, sv: 8, hv: 3, ov: 4 })), tf: RIM(0xffc73a, 0x26333a) });
  V.box(8, 34, 0, 48, 10, H - 6, 0x2b3a42, { f: (u, z) => z === 2 && u % 8 < 4 ? 0x14202e : 0 });
  V.box(24, 8, H, 16, 16, 12, 0x26333a, { f: (u, z) => z % 3 === 1 ? 0x3f7fff : 0, tf: RIM(0xffc73a, 0x37474f) });
  V.line(32, 16, H + 12, 32, 16, H + 30, 0x9aa6ac); V.dot(32, 16, H + 30, 0xff4030);
  for (let k = 0; k < 3 + l; k++) { V.car(6 + k * 12, 56, 0, 0x22303a); V.box(7 + k * 12, 57, 3, 1, 1, 1, 0x3f7fff); V.box(10 + k * 12, 57, 3, 1, 1, 1, 0xff4030); }
  for (const [x, y] of [[6, 6], [56, 6], [6, 26], [56, 26]]) V.box(x, y, H, 4, 4, 6, 0x9aa6ac);
};
// Keep the simulation footprint in sync with the expanded 4x4 SWAT sprite.
DEFS[T.swat].s = ART.swat.s;
const LANDMARKS = [
  { id: 'bigpolice', name: 'Police Citadel', cat: 'civic', cost: 120000, up: 2200, use: 12, svc: ['police', [42, 55, 70]], reqLv: 12, desc: 'World-scale HQ. Huge security coverage and emergency response' },
  { id: 'bigfire', name: 'Central Fire Command', cat: 'civic', cost: 95000, up: 1800, use: 10, svc: ['fire', [42, 55, 70]], reqLv: 10, desc: 'World-scale fire command. Answers fires fast' },
  { id: 'bighospital', name: 'University Hospital', cat: 'civic', cost: 260000, up: 4200, use: 30, svc: ['health', [50, 64, 80]], reqLv: 14, edu: 1, desc: 'World-scale hospital. City-wide health care' },
];
for (const d of LANDMARKS) { d.t = DEFS.length; d.s = ART[d.id].s; T[d.id] = d.t; DEFS.push(d); }
DEFS[T.swat].svc = ['police', [34, 44, 56]];
DEFS[T.swat].desc = 'Massive SWAT HQ landmark. Stronger security than police stations and it answers emergencies';
{
  const at = CATS.findIndex(c => c.id === 'civic');
  const make = (id, name, color, ids, hint) => ({ id, name, full: name, color, hint, items: ids.map(id => ({ k: 'build', t: T[id] })) });
  const groups = [
    make('education', 'Education', '#e5b85c', ['kinder', 'school', 'highschool', 'univ', 'academy'], 'Kindergarten, schools, university and academy.'),
    make('police', 'Police & Security', '#5d8fbd', ['police', 'bigpolice', 'swat'], 'Police stations and SWAT headquarters.'),
    make('fire', 'Fire & Rescue', '#d96b54', ['fire', 'bigfire'], 'Fire stations and central fire command.'),
    make('medical', 'Medical', '#68a9a0', ['clinic', 'hospital', 'bighospital'], 'Clinics and hospitals.'),
    make('civic', 'Parks & Civic', '#76a85e', ['park', 'bigpark', 'plaza'], 'Parks and public spaces.')
  ];
  if (at >= 0) { CATS.splice(at, 1, ...groups); const px = { education: 'education', police: 'police', fire: 'firedept', medical: 'medical', civic: 'civic' }; for (const c of groups) c.icon = px[c.id]; }
}

/* ---------- garbage trucks and trash ---------- */
// Emergency dispatch is not implemented in this build; keep litter simulation only.
Object.assign(ICONS, { trash2: '<path d="M4 7h16l-1.4 13.4H5.4z"/><path d="M9 7V4h6v3M10 11v6M14 11v6"/>' });
// buildings slowly fill with trash; it shows as pollution and looks untidy
{
  const w0 = World.prototype.add;
  World.prototype.add = function (t, x, y, lvl, v) { const b = w0.call(this, t, x, y, lvl, v); if (!this.trash) this.trash = new Uint16Array(this.cap); this.trash[b] = 0; return b; };
  const grow0 = World.prototype.grow;
  World.prototype.grow = function () { grow0.call(this); if (this.trash) { const a = new Uint16Array(this.cap); a.set(this.trash); this.trash = a; } };
}
const processSlice1 = processSlice;
processSlice = function (w, from, to, m) {
  processSlice1(w, from, to, m);
  if (!w.trash) return;
  for (let b = from; b < to; b++) { const t = w.bt[b]; if (!t) continue; const d = DEFS[t]; if (d.cap || d.jobs) w.trash[b] = Math.min(600, w.trash[b] + (w.pop[b] > 4 ? 2 : 0.4)); }
};
{
  const rf = rebuildFields;
  rebuildFields = function (w, budget) {
    if (w.trash) for (let b = 0; b < w.nb && w.bt[b]; b++) { const t = w.trash[b] | 0; if (t > 250 && DEFS[w.bt[b]]) { const d = DEFS[w.bt[b]], x = w.bx[b] + d.s / 2, y = w.by[b] + d.s / 2; splat(w.f.pol, w.G, x, y, 3, Math.min(60, (t - 250) / 6)); } }
    rf(w, budget);
  };
}
// draw a little litter pile on heavily trashed buildings
const drawObjects1 = drawObjects;
drawObjects = function (w, now, z, ox, oy, x0, y0, x1, y1) {
  drawObjects1(w, now, z, ox, oy, x0, y0, x1, y1);
  if (!w.trash || z < 0.75) return;
  const g = G2;
  for (let b = 0; b < w.nb; b++) { const t = w.bt[b]; if (!t || (w.trash[b] | 0) < 260) continue;
    const d = DEFS[t], x = w.bx[b], y = w.by[b], px = Math.round(ox + (x - y) * 16 * z), py = Math.round(oy + (x + y + d.s) * 8 * z);
    if (px < -40 || py < -40 || px > View.W + 40 || py > View.H + 40) continue;
    for (let k = 0; k < 6; k++) { const hx = hash2(b, k), c = [0xb0a080, 0x8a8f86, 0xc9c2a8, 0x7a6a4a][hx % 4]; g.fillStyle = css(c); g.fillRect(px + ((hx >> 3) % 14) * z - 7 * z, py + ((hx >> 6) % 6) * z, Math.max(2, z * 1.6), Math.max(2, z * 1.2)); }
  }
};
// trash builds up over time and clears slowly on its own in rich areas
const dayTick1 = dayTick;
dayTick = function (w) {
  dayTick1(w);
  if (!w.trash || w.day % 6) return;
  for (let b = 0; b < w.nb; b++) if (w.bt[b]) w.trash[b] = Math.max(0, w.trash[b] - (w.f.land[(w.by[b] >> 2) * w.G + (w.bx[b] >> 2)] > 120 ? 3 : 0.5));
};

/* ---------- two more decorations ---------- */
Object.assign(ART, {
  planter: { s: 1, v: 2, h: 18, L: 1, fn(V, l, v) {
    V.gnd(2, 2, 12, 12, noisy(0xbcbeb4, 0.05));
    V.box(3, 3, 0, 10, 10, 3, v ? 0xb05a3a : 0x8a8f8c, { top: 0x6b4a2b });
    for (let k = 0; k < 5; k++) { const x = 4 + hash2(k, v) % 8, y = 4 + hash2(v, k) % 8; V.box(x, y, 3, 1, 1, 3 + (k % 2), [0x3f8f3c, 0x5da343, 0x74b352][k % 3]); V.dot(x, y, 6 + (k % 2), [0xe8567a, 0xffd24a][k % 2]); }
  } },
  kiosk: { s: 1, v: 2, h: 34, L: 1, fn(V, l, v) {
    V.gnd(2, 3, 12, 10, noisy(0xd9cdb0, 0.05));
    const c = v ? 0x3f6f8f : 0xc9553b;
    V.box(3, 4, 0, 10, 8, 8, c, { f: ANY(RECT(1, 0, 8, 5, v ? 0xa8dcec : 0xfff0c2), WN(0x5b86a2, { su: 3, sv: 4, hv: 2, ov: 2 })), top: SH(c, 1.12) });
    V.gable(2, 3, 8, 12, 10, 0, v ? 0x2a4d6b : 0x8f3a28, c, 0.8);
    V.box(5, 12, 0, 6, 2, 1, 0xd9d3c0);
  } }
});
for (const d of [
  { id: 'planter', name: 'Planter', cat: 'civic', cost: 70, up: 0, svc: ['park', [3, 3, 3]], noUp: 1, drag: 1, deco: 1, desc: 'A pot of flowers' },
  { id: 'kiosk', name: 'News Kiosk', cat: 'civic', cost: 420, up: 1, svc: ['park', [5, 5, 5]], noUp: 1, drag: 1, deco: 1, desc: 'Little shop on the corner' }
]) { d.t = DEFS.length; d.s = ART[d.id].s; T[d.id] = d.t; DEFS.push(d); }
{
  const deco = CATS.find(c => c.id === 'deco');
  deco.items = deco.items.concat(['planter', 'kiosk'].map(id => ({ k: 'build', t: T[id] })));
}


/* ---------- Supply picker: Electricity / Water sub-panels ---------- */
{
  let supplyView = 'choose';
  let supplyKind = '';
  let visibleSupplyItems = [];

  const supplyIndex = () => CATS.findIndex(c => c.id === 'supply');
  const supplyItems = kind => {
    const cat = CATS[supplyIndex()];
    const buildings = (cat?.items || []).filter(it => {
      const d = it.k === 'build' ? DEFS[it.t] : null;
      return d && d.cat === (kind === 'power' ? 'power' : 'water');
    });
    return kind === 'water'
      ? [{ k: 'utility', t: 'pipe' }, ...buildings]
      : [{ k: 'utility', t: 'cable' }, ...buildings, { k: 'build', t: T.utilityPole }, { k: 'build', t: T.highVoltagePole }];
  };
  const drawDockBeforeSupply = drawDock;
  drawDock = function () {
    drawDockBeforeSupply();
    const idx = supplyIndex();
    if (!City.w || !City.drawer || openCat !== idx) return;
    const sub = $('#sub');
    if (!sub) return;

    if (supplyView === 'choose') {
      sub.innerHTML = `
        <div class="supply-panel supply-fade-in">
          <div class="supply-heading"><b>Choose a supply</b><span>Select the utility you want to build.</span></div>
          <div class="supply-choices">
            <button class="supply-choice power" data-supply-kind="power">
              ${icon('bolt', 3)}<b>Electricity</b><small>Power plants and generators</small>
            </button>
            <button class="supply-choice water" data-supply-kind="water">
              ${icon('drop', 3)}<b>Water</b><small>Towers, wells and water plants</small>
            </button>
          </div>
        </div>`;
      return;
    }

    visibleSupplyItems = supplyItems(supplyKind);
    const title = supplyKind === 'power' ? 'Electricity' : 'Water';
    sub.innerHTML = `
      <div class="supply-panel supply-fade-in">
        <div class="supply-heading supply-tools-heading">
          <button class="btn supply-back" data-supply-back>← <span>Back</span></button>
          <b>${title}</b>
          <span>${visibleSupplyItems.length} tools</span>
        </div>
        <div id="items" class="supply-items">${visibleSupplyItems.map((it, i) => { const utility = it.k === 'utility'; const lockedCable = utility && it.t === 'cable' && localStorage.getItem('simplecity.utilityCableUnlocked.v1') !== '1'; const d = it.k === 'build' ? DEFS[it.t] : null; const name = utility ? (it.t === 'pipe' ? 'Underground Water Pipe' : 'Underground Power Cable') : d.name; const cost = utility ? (it.t === 'pipe' ? 12 : 16) : d.cost; const pixel = utility ? (it.t === 'pipe' ? '<span class="utility-pixel pipe">▦</span>' : '<span class="utility-pixel cable">▥</span>') : thumb(Spr.b[d.id][it.t === T.wind ? 0 : 1][0], 104, 66); const sub = lockedCable ? 'Double-click to unlock · 2,000 ⚡' : utility ? 'Drag to lay a connected underground route' : esc(d.desc || ''); return '<button class="item' + (lockedCable ? ' locked' : '') + '" data-item="' + i + '" aria-pressed="' + (!lockedCable && tool.k === it.k && tool.t === it.t) + '"><div class="pic">' + pixel + (lockedCable ? '<span class="lock">🔒</span>' : '') + '</div><b>' + esc(name) + '</b><em>' + (lockedCable ? '2,000 ⚡ to unlock' : money(cost)) + '</em><small>' + sub + '</small></button>'; }).join('')}</div>
      </div>`;
  };

  const cats = $('#cats');
  cats?.addEventListener('click', e => {
    const b = e.target.closest('[data-cat]');
    if (!b) return;
    const idx = supplyIndex();
    if (+b.dataset.cat === idx) {
      e.preventDefault();
      e.stopImmediatePropagation();
      supplyView = 'choose';
      supplyKind = '';
      toggleCat(idx);
    } else {
      supplyView = 'choose';
      supplyKind = '';
    }
  }, true);

  $('#sub')?.addEventListener('click', e => {
    if (openCat !== supplyIndex()) return;
    const choice = e.target.closest('[data-supply-kind]');
    const back = e.target.closest('[data-supply-back]');
    const item = e.target.closest('[data-item]');
    if (!choice && !back && !item) return;
    e.preventDefault();
    e.stopImmediatePropagation();

    const panel = $('#sub .supply-panel');
    if (panel) panel.classList.add('supply-fade-out');
    if (choice) {
      const nextKind = choice.dataset.supplyKind;
      setTimeout(() => { supplyKind = nextKind; supplyView = 'tools'; drawDock(); }, 170);
    } else if (back) {
      setTimeout(() => { supplyKind = ''; supplyView = 'choose'; drawDock(); }, 170);
    } else if (item) {
      const selected = visibleSupplyItems[Number(item.dataset.item)];
      if (selected) {
        if (selected.k === 'utility' && selected.t === 'cable' && localStorage.getItem('simplecity.utilityCableUnlocked.v1') !== '1') {
          if (e.detail < 2) {
            toast('Double-click Underground Power Cable to unlock it for 2,000 Lighting ⚡.', 'warn');
            Sound.play('bad');
            return;
          }
          if (Light.bal < 2000) {
            toast('Need ' + (2000 - Light.bal) + ' more Lighting ⚡ to unlock the underground power cable.', 'warn');
            Sound.play('bad');
            return;
          }
          Light.bal -= 2000;
          localStorage.setItem(Slots.lightKey(), String(Light.bal));
          localStorage.setItem('simplecity.utilityCableUnlocked.v1', '1');
          drawLight();
          if (!$('#lightwin').hidden) drawLightWin();
          toast('Underground Power Cable permanently unlocked!', 'good');
          Sound.play('level');
          setTool({ ...selected }, supplyIndex());
        } else {
          Sound.play('tick');
          if (!(tool.k === selected.k && tool.t === selected.t)) setTool({ ...selected }, supplyIndex());
        }
      }
    }
  }, true);
}


/* ---------- SIMPLE CITY: underground water and power networks ---------- */
{
  const utilityPrices = { pipe: 12, cable: 16 };
  Object.assign(ART, {
    utilityPole: { s: 1, v: 1, h: 48, fn(V) {
      V.gnd(5, 5, 6, 6, 0x777d78);
      V.cyl(8, 8, 0, 35, 1.5, 0x8a6845, { top: 0xb38a5b });
      V.box(3, 7, 32, 10, 2, 2, 0x8a6845);
      V.box(4, 6, 34, 1, 1, 2, 0xd8d0ad);
      V.box(11, 6, 34, 1, 1, 2, 0xd8d0ad);
    } },
    highVoltagePole: { s: 1, v: 1, h: 64, fn(V) {
      V.gnd(5, 5, 6, 6, 0x777d78);
      V.line(8, 8, 0, 8, 8, 48, 0x8c969d);
      V.line(1, 8, 39, 15, 8, 39, 0x8c969d);
      V.line(3, 8, 43, 13, 8, 43, 0x8c969d);
      for (const x of [2, 8, 14]) { V.line(x, 8, 39, x, 8, 45, 0x454f58); V.dot(x, 8, 45, 0x4d91c7); }
    } }
  });
  for (const d of [
    { id: 'utilityPole', name: 'Utility Pole', cat: 'power', cost: 180, up: 2, desc: 'Above-ground electricity distribution pole' },
    { id: 'highVoltagePole', name: 'High-Voltage Pole', cat: 'power', cost: 650, up: 6, desc: 'High-voltage transmission pole' }
  ]) { d.t = DEFS.length; d.s = ART[d.id].s; T[d.id] = d.t; DEFS.push(d); }

  function ensureUtility(w) {
    if (!w.pipe) w.pipe = new Uint8Array(w.N);
    if (!w.cable) w.cable = new Uint8Array(w.N);
    if (!w.pipeCells) w.pipeCells = new Set();
    if (!w.cableCells) w.cableCells = new Set();
    if (!w.pipeComp) w.pipeComp = new Int32Array(w.N);
    if (!w.cableComp) w.cableComp = new Int32Array(w.N);
  }
  function rebuildUtilityNetworks(w) {
    ensureUtility(w);
    for (const kind of ['pipe', 'cable']) {
      const bits = kind === 'pipe' ? w.pipe : w.cable;
      const cells = kind === 'pipe' ? w.pipeCells : w.cableCells;
      const comp = kind === 'pipe' ? w.pipeComp : w.cableComp;
      comp.fill(0); let id = 0; const stack = [];
      for (const start of cells) {
        if (!bits[start] || comp[start]) continue;
        comp[start] = ++id; stack.push(start);
        while (stack.length) {
          const q = stack.pop(), x = q % w.n, y = (q / w.n) | 0;
          const near = [x ? q - 1 : -1, x + 1 < w.n ? q + 1 : -1, y ? q - w.n : -1, y + 1 < w.n ? q + w.n : -1];
          for (const v of near) if (v >= 0 && bits[v] && !comp[v]) { comp[v] = id; stack.push(v); }
        }
      }
    }
    w.utilityDirty = false;
  }
  World.prototype.setUtility = function(kind, x, y) {
    ensureUtility(this);
    if (!this.inside(x, y)) return false;
    const q = y * this.n + x, bits = kind === 'pipe' ? this.pipe : this.cable;
    const cells = kind === 'pipe' ? this.pipeCells : this.cableCells;
    if (bits[q]) return false;
    bits[q] = 1; cells.add(q); this.utilityDirty = true;
    return true;
  };
  World.prototype.utilityComponentNear = function(b, kind) {
    ensureUtility(this);
    if (this.utilityDirty) rebuildUtilityNetworks(this);
    const d = DEFS[this.bt[b]], x = this.bx[b], y = this.by[b], s = d.s;
    const bits = kind === 'pipe' ? this.pipe : this.cable;
    const comp = kind === 'pipe' ? this.pipeComp : this.cableComp;
    for (let yy = y - 1; yy <= y + s; yy++) for (let xx = x - 1; xx <= x + s; xx++) {
      if (xx < 0 || yy < 0 || xx >= this.n || yy >= this.n) continue;
      if (xx >= x && xx < x + s && yy >= y && yy < y + s) continue;
      const q = yy * this.n + xx;
      if (bits[q] && comp[q]) return comp[q];
    }
    return 0;
  };

  const packBeforeUtility = packCity;
  packCity = function(w) {
    const obj = JSON.parse(packBeforeUtility(w));
    ensureUtility(w);
    obj.utilityRoutes = {
      pipe: Array.from(w.pipeCells),
      cable: Array.from(w.cableCells)
    };
    return JSON.stringify(obj);
  };
  const unpackBeforeUtility = unpackCity;
  unpackCity = async function(json, onProgress) {
    const w = await unpackBeforeUtility(json, onProgress);
    ensureUtility(w);
    const data = JSON.parse(json).utilityRoutes || {};
    for (const q of data.pipe || []) if (Number.isInteger(q) && q >= 0 && q < w.N) { w.pipe[q] = 1; w.pipeCells.add(q); }
    for (const q of data.cable || []) if (Number.isInteger(q) && q >= 0 && q < w.N) { w.cable[q] = 1; w.cableCells.add(q); }
    rebuildUtilityNetworks(w);
    return w;
  };

  const planBeforeUtility = plan;
  plan = function(a, b) {
    if (tool.k !== 'utility') return planBeforeUtility(a, b);
    const w = City.w, p = { tiles: [], jobs: [], cost: 0, text: '', bad: '' };
    ensureUtility(w);
    const kind = tool.t, bits = kind === 'pipe' ? w.pipe : w.cable, price = utilityPrices[kind];
    let left = w.sandbox ? Infinity : w.cash;
    for (const [x, y] of roadLine(a, b)) {
      if (!w.inside(x, y) || w.blocked(y * w.n + x)) { p.tiles.push({ x, y, k: 'bad' }); continue; }
      const q = y * w.n + x;
      if (bits[q]) { p.tiles.push({ x, y, k: 'old' }); continue; }
      if (left < price) { p.tiles.push({ x, y, k: 'bad' }); p.bad = t('plan.cash'); continue; }
      left -= price; p.cost += price; p.jobs.push([x, y]); p.tiles.push({ x, y, k: 'ok' });
    }
    p.n = p.jobs.length;
    p.text = p.n ? p.n + (kind === 'pipe' ? ' pipe tiles' : ' cable tiles') : '';
    if (!p.n && !p.bad) p.bad = 'Route already exists or terrain is blocked.';
    return p;
  };
  const applyBeforeUtility = apply;
  apply = function(a, b) {
    if (tool.k !== 'utility') return applyBeforeUtility(a, b);
    const w = City.w, p = plan(a, b);
    if (!p.n) { toast(p.bad || 'No route placed.', 'bad'); Sound.play('bad'); return; }
    for (const [x, y] of p.jobs) w.setUtility(tool.t, x, y);
    pay(p.cost); rebuildUtilityNetworks(w);
    City.dirty = true; hudT = 0; Sound.play('place');
    if (!w.sandbox) floatText(b[0], b[1], '-' + money(p.cost), '#ffb0a4');
  };

  const drawObjectsBeforeUtility = drawObjects;
  drawObjects = function(w, now, z, ox, oy, x0, y0, x1, y1) {
    ensureUtility(w);
    const kind = City.layer === 'power' ? 'cable' : City.layer === 'water' ? 'pipe' : '';
    if (kind && z >= 0.42) {
      const g = G2, n = w.n, bits = kind === 'pipe' ? w.pipe : w.cable;
      const cells = kind === 'pipe' ? w.pipeCells : w.cableCells;
      g.save();
      g.setTransform(16 * z, 8 * z, -16 * z, 8 * z, ox, oy);
      g.lineCap = 'round'; g.lineJoin = 'round';
      const pipe = kind === 'pipe';
      // Draw each connected tile edge as a layered cylinder, not a flat map line.
      const edge = (x1, y1, x2, y2) => {
        const dx = x2 - x1, dy = y2 - y1;
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        const angle = Math.atan2(dy, dx);
        const stroke = (color, width, offsetY = 0) => {
          g.strokeStyle = color; g.lineWidth = width / (16 * z);
          g.beginPath(); g.moveTo(x1, y1 + offsetY); g.lineTo(x2, y2 + offsetY); g.stroke();
        };
        if (pipe) {
          // A buried pressure pipe: dark trench shadow, thick coated wall,
          // blue enamel body and two restrained specular reflections.
          stroke('#061522', 9.0, 0.16);
          stroke('#09283e', 8.0, 0.08);
          stroke('#123e5b', 7.0, 0.015);
          stroke('#1479a8', 5.2, -0.025);
          stroke('#269fc9', 3.6, -0.075);
          stroke('#75ddf4', 1.35, -0.15);
          stroke('#d0f8ff', 0.55, -0.21);
        } else {
          // Buried armoured power cable: thick black jacket, steel braid,
          // inner insulation and a narrow copper/gold conductor glint.
          stroke('#080b0e', 8.6, 0.14);
          stroke('#141a20', 7.2, 0.065);
          stroke('#303a44', 5.8, 0.005);
          stroke('#59636c', 3.8, -0.045);
          stroke('#b07b27', 2.15, -0.095);
          stroke('#f0c45b', 1.0, -0.15);
          stroke('#fff0b4', 0.45, -0.20);
        }
        // Reinforced coupling sleeve, rotated to follow the route direction.
        g.save();
        g.translate(mx, my);
        g.rotate(angle);
        if (pipe) {
          g.fillStyle = '#071c2b'; g.fillRect(-0.075, -0.31, 0.15, 0.62);
          g.fillStyle = '#145477'; g.fillRect(-0.061, -0.285, 0.122, 0.57);
          g.fillStyle = '#58c9e8'; g.fillRect(-0.025, -0.28, 0.05, 0.56);
          g.fillStyle = '#d2f8ff'; g.fillRect(-0.012, -0.27, 0.024, 0.54);
        } else {
          g.fillStyle = '#080b0e'; g.fillRect(-0.085, -0.32, 0.17, 0.64);
          g.fillStyle = '#4a535b'; g.fillRect(-0.067, -0.29, 0.134, 0.58);
          g.fillStyle = '#b17a27'; g.fillRect(-0.035, -0.275, 0.07, 0.55);
          g.fillStyle = '#f4cf72'; g.fillRect(-0.012, -0.26, 0.024, 0.52);
        }
        g.restore();
        // Small direction marker embedded in the line, not floating above it.
        const len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
        const ax = mx + ux * 0.25, ay = my + uy * 0.25;
        g.fillStyle = pipe ? '#e0faff' : '#ffe9a5';
        g.beginPath();
        g.moveTo(ax + ux * 0.13, ay + uy * 0.13);
        g.lineTo(ax - ux * 0.09 - uy * 0.075, ay - uy * 0.09 + ux * 0.075);
        g.lineTo(ax - ux * 0.09 + uy * 0.075, ay - uy * 0.09 - ux * 0.075);
        g.closePath(); g.fill();
      };
      // Draw an actual continuous run between every pair of adjacent route tiles.
      // The previous renderer only painted the round node markers; it never called edge().
      for (const q of cells) {
        const tx = q % n, ty = (q / n) | 0;
        const x = tx + 0.5, y = ty + 0.5;
        if (tx + 1 < n && cells.has(q + 1)) edge(x, y, x + 1, y);
        if (ty + 1 < n && cells.has(q + n)) edge(x, y, x, y + 1);
      }
      // Only show compact inspection/coupling nodes at route ends and junctions.
      for (const q of cells) {
        const tx = q % n, ty = (q / n) | 0;
        let degree = 0;
        if (tx > 0 && cells.has(q - 1)) degree++;
        if (tx + 1 < n && cells.has(q + 1)) degree++;
        if (ty > 0 && cells.has(q - n)) degree++;
        if (ty + 1 < n && cells.has(q + n)) degree++;
        if (degree === 2) continue;
        const x = tx + 0.5, y = ty + 0.5;
        g.fillStyle = pipe ? '#071c2b' : '#080b0e';
        g.fillRect(x - 0.13, y - 0.13, 0.26, 0.26);
        g.fillStyle = pipe ? '#58c9e8' : '#b17a27';
        g.fillRect(x - 0.075, y - 0.075, 0.15, 0.15);
        g.fillStyle = pipe ? '#d2f8ff' : '#f4cf72';
        g.fillRect(x - 0.025, y - 0.025, 0.05, 0.05);
      }
      g.restore();
    }
    drawObjectsBeforeUtility(w, now, z, ox, oy, x0, y0, x1, y1);
  };
}


/* ---------- automatic utility overlay selection ---------- */
{
  const setToolBeforeUtilityLayer = setTool;
  setTool = function(nextTool, cat = -1) {
    setToolBeforeUtilityLayer(nextTool, cat);
    let layer = '';
    if (nextTool?.k === 'utility') {
      if (nextTool.t === 'pipe') layer = 'water';
      else if (nextTool.t === 'cable') layer = 'power';
    } else if (nextTool?.k === 'build') {
      const d = DEFS[nextTool.t];
      if (d?.cat === 'power') layer = 'power';
      else if (d?.cat === 'water') layer = 'water';
    }
    setLayer(layer);
  };
}
