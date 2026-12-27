/* =====================================================================
   17. ZONES: paint, grow, upgrade, decay
   ===================================================================== */
function setZone(w, x, y, t) {
  const i = y * w.n + x; if (w.zone[i] === t) return;
  if (t && !w.zone[i]) { if (w.nZones === w.zones.length) { const a = new Int32Array(w.nZones * 2); a.set(w.zones); w.zones = a; } w.zones[w.nZones++] = i; }
  w.zone[i] = t; if (!t) w.zoneDirty = true; w.touch(x, y);
}
function packZoneList(w) { let k = 0; for (let a = 0; a < w.nZones; a++) if (w.zone[w.zones[a]]) w.zones[k++] = w.zones[a]; w.nZones = k; w.zoneDirty = false; }
function packZones(w) {
  if (w.zoneDirty) packZoneList(w);
  const z = new Bytes(), zs = w.zones.slice(0, w.nZones).sort(); let p = 0; z.vi(zs.length); for (const i of zs) { z.vi((i - p) * 16 + w.zone[i]); p = i; }
  const r = new Bytes(), rs = Int32Array.from(w.rubble).sort(); p = 0; r.vi(rs.length); for (const i of rs) { r.vi(i - p); p = i; }
  const ab = [], a = new Bytes(); for (let b = 0; b < w.nb; b++) if (w.bt[b] && w.fl[b] & F.ABAN) ab.push(w.by[b] * w.n + w.bx[b]); ab.sort((x, y) => x - y); p = 0; a.vi(ab.length); for (const i of ab) { a.vi(i - p); p = i; }
  const c = new Bytes(), cs = Int32Array.from(w.craters).sort(); p = 0; c.vi(cs.length); for (const i of cs) { c.vi((i - p) * 2 + ((w.terr[i] & 7) === 7 ? 1 : 0)); p = i; }
  return { z: z.str(), rb: r.str(), ab: a.str(), cr: c.str() };
}
function unpackZones(w, s) {
  const n = w.n; if (s.z) { const q = Bytes.from(s.z); let p = 0; for (let k = q.rv(); k > 0; k--) { const v = q.rv(); p += v >>> 4; setZone(w, p % n, (p / n) | 0, v & 15); } }
  if (s.rb) { const q = Bytes.from(s.rb); let p = 0; for (let k = q.rv(); k > 0; k--) { p += q.rv(); makeRubble(w, p % n, (p / n) | 0, true); } }
  if (s.cr) { const q = Bytes.from(s.cr); let p = 0; for (let k = q.rv(); k > 0; k--) { const v = q.rv(); p += v >>> 1; makeCrater(w, p % n, (p / n) | 0, v & 1 ? 7 : 6); } }
  if (s.ab) { const q = Bytes.from(s.ab); let p = 0; for (let k = q.rv(); k > 0; k--) { p += q.rv(); const b = w.bid[p] - 1; if (b >= 0) { w.fl[b] |= F.ABAN; w.pop[b] = 0; } } }
  for (let b = 0; b < w.nb; b++) { // every home and business belongs to a zone, including ones from older saves
    if (!w.bt[b] || !ZONE_OF[DEFS[w.bt[b]].id]) continue; if (w.zone[w.by[b] * n + w.bx[b]]) w.fl[b] |= F.ZONE; else zoneUnder(w, b);
  }
}
function zoneUnder(w, b) { const tt = w.bt[b]; if (!tt) return; const z = ZONE_OF[DEFS[tt].id]; if (!z) return; const d = DEFS[tt]; for (let j = 0; j < d.s; j++) for (let i = 0; i < d.s; i++) setZone(w, w.bx[b] + i, w.by[b] + j, z); w.fl[b] |= F.ZONE; }
/** Demand per zone type, -1..1. Dense zones trail their light cousins a little. */
function zoneDemand(w) { const s = w.stats, D = diffOf(w), k = D.demand; return [0, s.dR + k, s.dR - 0.15 + k, s.dC + k, s.dC - 0.2 + k, s.dI + k, s.dI - 0.2 + k, Math.max(s.dI, 0.25) + k, (s.dC + s.dI) / 2 + k].map(v => clamp(v, -1, 1)); }
function roadNear(w, x, y, s) { // any road within 2 tiles of an s x s footprint
  const n = w.n, R = w.road; for (let j = Math.max(0, y - 2); j < Math.min(n, y + s + 2); j++) for (let i = Math.max(0, x - 2); i < Math.min(n, x + s + 2); i++) if (R[j * n + i]) return true; return false;
}
function zoneFits(w, tt, x, y, s) { const n = w.n; if (x < 0 || y < 0 || x + s > n || y + s > n) return false; for (let j = y; j < y + s; j++) for (let i = x; i < x + s; i++) { const q = j * n + i; if (w.zone[q] !== tt || w.bid[q] || w.road[q] || w.water(q) || w.blocked(q)) return false; } return true; }
/** What grows on a zoned tile: small buildings anywhere, big ones when demand, space and city size allow. */
function growAt(w, tt, x, y, d) {
  const pop = w.stats.pop, cands = ZONES[tt].builds.map(id => DEFS[T[id]]).filter(c => !c.minPop || pop >= c.minPop);
  if (tt === 4 && (Light.premium || w.sandbox) && d > 0.1 && Math.random() < 0.04) { // premium mayors: citizens may raise a Sky Tower
    if (w.skyDay !== w.day) { w.skyDay = w.day; w.skyN = 0; for (let b = 0; b < w.nb; b++) if (w.bt[b] === T.skytower) w.skyN++; }
    if (w.skyN < 1 + ((pop / 12000) | 0)) cands.push(DEFS[T.skytower]);
  }
  const big = cands.filter(c => c.s > 1), small = cands.filter(c => c.s === 1);
  if (big.length && d > 0.1 && Math.random() < 0.55) {
    const c = big[(Math.random() * big.length) | 0], s = c.s;
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const X = x - i, Y = y - j; if (zoneFits(w, tt, X, Y, s) && roadNear(w, X, Y, s) && !w.why(c.t, X, Y)) return [c.t, X, Y]; }
  }
  const c = small.length ? small[(Math.random() * small.length) | 0] : null;
  return c && zoneFits(w, tt, x, y, 1) && roadNear(w, x, y, 1) && !w.why(c.t, x, y) ? [c.t, x, y] : null;
}
/** Citizens put up a new building. It joins the road network without forcing a full recount. */
function construct(w, g) {
  const dirty = w.netDirty, b = w.add(g[0], g[1], g[2], 0); w.fl[b] |= F.ZONE;
  const a = findRoad(w, b); w.acc[b] = a; w.net[b] = a < 0 ? 0 : w.comp[a]; w.netDirty = dirty; w.hap[b] = 58;
  if (g[0] === T.skytower) { w.skyN++; if (w === City.w) toast(t('toast.skyt'), 'warn', g[1], g[2]); }
  return b;
}
function zoneTick(w) {
  const D = diffOf(w), dem = zoneDemand(w);
  if (w.nZones) {
    const n = w.n, step = Math.min(w.nZones, 2500); let k = w.zscan, grown = 0;
    for (let q = 0; q < step; q++, k++) {
      if (k >= w.nZones) k = 0; const i = w.zones[k], tt = w.zone[i]; if (!tt || w.bid[i] || w.road[i]) continue; const d = dem[tt];
      if (d <= 0 || Math.random() > D.grow * 0.22 * Math.min(1, d + 0.25)) continue;
      if (w.rad.length && w.radAt(i % n, (i / n) | 0) > 12) continue;
      const g = growAt(w, tt, i % n, (i / n) | 0, d); if (!g) continue;
      construct(w, g); if (++grown < 6 && w === City.w) dust(g[1], g[2], DEFS[g[0]].s);
    }
    w.zscan = k;
  }
  growthTick(w, D, dem);
}
/** How long a building copes with trouble before stepping down, and how long an empty shell stands. */
const STRESS_MAX = 100, DERELICT_DAYS = 160, UP_AGE = [30, 75], UP_HAP = [46, 60];
/** What is wrong with a building's site: 0 = fine, bigger numbers wear it down faster. */
function siteState(w, b) {
  const net = w.net[b], luck = (hash2(b, 71) % 1000) / 1000, why = []; let bad = 0;
  if (!net) { bad += 4; why.push(t('why.nor')); }
  else {
    if (luck >= w.ratioP[net]) { bad += w.stats.pS > 0 ? 3 : 1.5; why.push(t('why.nop')); }
    if (luck >= w.ratioW[net]) { bad += w.stats.wS > 0 ? 2.5 : 1.2; why.push(t('why.now')); }
  }
  if (w.rad.length && w.radAt(w.bx[b], w.by[b]) > 12) { bad += 6; why.push(t('why.rad')); }
  else if (!bad && w.hap[b] < 20 && !(w.fl[b] & F.ABAN)) { bad += 1.5; why.push(t('why.unh')); }
  return { bad, why };
}
/** Each building has its own patience, so a district doesn'tt give up all on the same day. */
const tolerance = (w, b) => (w.bl[b] > 0 ? STRESS_MAX : STRESS_MAX * 1.5) * (0.75 + (hash2(b, 9) % 50) / 100);
function rezoned(w, b, zt) { const s = DEFS[w.bt[b]].s; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { const z = w.zone[(w.by[b] + j) * w.n + w.bx[b] + i]; if (z && z !== zt) return true; } return false; }
function touchBuilding(w, b) { const s = DEFS[w.bt[b]].s; for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) w.touch(w.bx[b] + i, w.by[b] + j); }
function demolish(w, b) { const x = w.bx[b], y = w.by[b], s = DEFS[w.bt[b]].s; w.remove(b); if (w === City.w) dust(x, y, s); }
function abandon(w, b) {
  const d = DEFS[w.bt[b]]; w.fl[b] = (w.fl[b] | F.ABAN) & ~(F.NOP | F.NOW); w.pop[b] = 0; w.stress[b] = 0; w.age[b] = 0; touchBuilding(w, b);
  if (w === City.w && performance.now() - (City.abanAt || 0) > 9000) { City.abanAt = performance.now(); const what = dName(d).toLowerCase(); toast(t('toast.aban', what), 'warn', w.bx[b], w.by[b]); }
}
/** Level up, step down, abandon, move back in or redevelop: citizens decide, one slice per day. */
function growthTick(w, D, dem) {
  if (!w.nb) return; const from = (w.zb || 0) >= w.nb ? 0 : w.zb || 0, to = Math.min(w.nb, from + 4000), k = Math.max(1, Math.ceil(w.nb / 4000)); w.zb = to >= w.nb ? 0 : to;
  for (let b = from; b < to; b++) {
    const tt = w.bt[b]; if (!tt || !(w.fl[b] & F.ZONE) || w.fl[b] & F.FIRE) continue;
    const d = DEFS[tt], zt = ZONE_OF[d.id], l = w.bl[b];
    w.age[b] = Math.min(60000, w.age[b] + k);
    if (rezoned(w, b, zt)) { w.stress[b] += 6 * k; if (w.stress[b] >= 30) demolish(w, b); continue; }
    const st = siteState(w, b);
    if (w.fl[b] & F.ABAN) {
      if (!st.bad && dem[zt] > -0.1 && Math.random() < 0.03 * D.grow * k) { w.fl[b] &= ~F.ABAN; w.stress[b] = 0; w.age[b] = 0; w.born[b] = performance.now(); touchBuilding(w, b); }
      else if (w.age[b] > DERELICT_DAYS) demolish(w, b);
      continue;
    }
    const cap = (d.cap || d.jobs)[l], occ = w.pop[b] / cap;
    if (st.bad) w.stress[b] += Math.ceil(st.bad * D.decay * k);
    else if (dem[zt] < -0.45 && occ < 0.55) w.stress[b] += Math.ceil(D.decay * k);
    else w.stress[b] = Math.max(0, w.stress[b] - 6 * k);
    if (w.stress[b] >= tolerance(w, b)) {
      if (l > 0) { w.setLevel(b, l - 1); w.born[b] = -1e6; w.stress[b] = STRESS_MAX / 2; } // no scaffolding when a building runs down
      else abandon(w, b);
      continue;
    }
    if (l < 2 && !st.bad && !w.stress[b] && w.age[b] >= UP_AGE[l] && occ >= 0.7 && dem[zt] > -0.25 && w.hap[b] >= UP_HAP[l] && Math.random() < 0.06 * D.grow * k) {
      w.setLevel(b, l + 1); if (w === City.w && Math.random() < 0.12) floatText(w.bx[b], w.by[b] - 1, t('float.level', l + 2), '#ffe08a');
    }
  }
}
/** The inspector's view of a building that runs itself. */
function growthHTML(w, b) {
  const d = DEFS[w.bt[b]], l = w.bl[b], fl = w.fl[b], st = siteState(w, b), zt = ZONE_OF[d.id], dem = zoneDemand(w)[zt], cap = (d.cap || d.jobs)[l], need = [];
  if (fl & F.ABAN) return `<div class="grow bad">Abandoned. New tenants move in once ${st.why.length ? 'the problem below is fixed' : 'demand returns'}.</div><ul class="why">${st.why.map(tt => `<li class="bad">${tt}</li>`).join('')}</ul>`;
  const wear = w.stress[b] / tolerance(w, b);
  if (wear > 0.02) return `<div class="grow">${l > 0 ? t('grow.down') : t('grow.aban2')}</div>${meter(wear, '#e0392b')}<ul class="why">${(st.why.length ? st.why : [t('grow.lowdem')]).map(tt => `<li class="bad">${tt}</li>`).join('')}</ul>`;
  if (l >= 2) return `<div class="grow good">${ZONES[zt].name} · top level. Citizens manage it.</div>`;
  if (w.age[b] < UP_AGE[l]) need.push(t('grow.time')); if (w.pop[b] < cap * 0.7) need.push(d.cap ? t('grow.res') : t('grow.wrk')); if (w.hap[b] < UP_HAP[l]) need.push(t('grow.hap', UP_HAP[l])); if (dem <= -0.25) need.push(t('grow.dem'));
  return `<div class="grow">Grows to level ${l + 2} on its own${need.length ? ' once it has:' : ' soon.'}</div>${need.length ? `<ul class="why">${need.map(tt => `<li>${tt}</li>`).join('')}</ul>` : ''}`;
}
/** Zone paint plan: a rectangle of land tiles that can hold the zone. */
function planZone(a, b) {
  const w = City.w, p = { tiles: [], jobs: [], cost: 0, text: '', bad: '' }, tt = tool.t, Z = ZONES[tt], r = (p.rect = clipRect(rectOf(a, b))); p.color = css(Z.color); let why = '', left = w.sandbox ? Infinity : w.cash;
  for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
    const i = y * w.n + x, own = w.bid[i] - 1; if (w.zone[i] === tt || w.road[i] || (own >= 0 && !(w.fl[own] & F.ZONE))) continue; if (w.water(i)) { why = t('plan.water'); continue; } if (w.blocked(i)) { why = (w.terr[i] & 7) >= 6 ? t('plan.crater') : (w.terr[i] & 7) >= 4 ? t('plan.rock') : t('plan.rub'); continue; } if (Z.water && !w.nearWater(x, y, 1, 2)) { why = t('plan.pump'); continue; }
    if (Z.cost > left) { why = t('plan.cash'); continue; } left -= Z.cost; p.cost += Z.cost; p.jobs.push([x, y]);
  }
  p.n = p.jobs.length; p.text = p.n ? `${Z.name}: ${p.n} tile${p.n > 1 ? 's' : ''}` : ''; if (!p.n) p.bad = why || t('plan.built'); else if (why === t('plan.cash')) p.bad = why; return p;
}
function planDezone(a, b) { const w = City.w, p = { tiles: [], jobs: [], cost: 0, text: '', bad: '' }, r = (p.rect = clipRect(rectOf(a, b))); p.color = '#ffffff'; for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) { const i = y * w.n + x; if (w.zone[i] && !w.bid[i]) p.jobs.push([x, y]); } p.n = p.jobs.length; p.text = p.n ? t('plan.rmz', p.n) : ''; if (!p.n) p.bad = t('plan.none'); return p; }
function planDeco(a, b) {
  const w = City.w, p = { tiles: [], jobs: [], cost: 0, text: '', bad: '' }, r = clipRect(rectOf(a, b, 12)), k = tool.t; let left = w.sandbox ? Infinity : w.cash, why = '';
  for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) { const i = y * w.n + x; if (w.bid[i] || w.road[i] || w.water(i) || w.blocked(i) || ((w.terr[i] >> 3) & 7) === k) { if (w.water(i)) why = t('plan.water'); p.tiles.push({ x, y, k: 'bad' }); continue; } if (12 > left) { why = t('plan.cash'); p.tiles.push({ x, y, k: 'bad' }); continue; } left -= 12; p.cost += 12; p.jobs.push([x, y]); p.tiles.push({ x, y, k: 'ok' }); }
  p.n = p.jobs.length; p.text = p.n ? `${DECO_NAMES[k]} x ${p.n}` : ''; if (!p.n) p.bad = why || t('plan.built'); return p;
}
const DECO_NAMES = { 1: 'Conifer', 2: 'Broadleaf tree', 3: 'Bush', 4: 'Palm', 5: 'Rock', 6: 'Flowers' };

/* =====================================================================
   18. RUBBLE AND DISASTERS
   ===================================================================== */
function makeRubble(w, x, y, quiet) { if (!w.inside(x, y)) return; const i = y * w.n + x; if (w.water(i) || w.bid[i] || w.road[i] || (w.terr[i] & 7) >= 4) return; w.terr[i] = (w.terr[i] & 0xc7) | 0x38; w.rubble.add(i); if (!quiet) w.touch(x, y); }
function fillCrater(w, i) { w.terr[i] = (hash2(i, 5) & 3) << 6; w.craters.delete(i); w.cleared.add(i); w.touch(i % w.n, (i / w.n) | 0); if (!w.craters.size) w.meta.blasts = []; }
function clearRubbleAll(w) {
  const n = w.rubble.size + w.craters.size, cost = w.sandbox ? 0 : w.rubble.size * 3 + w.craters.size * 8;
  if (!n) return toast(t('plan.noclear')); if (!canPay(cost)) return toast(t('toast.clearcost', fmt(n), money(cost)), 'bad');
  for (const i of w.rubble) { w.terr[i] &= 0xc7; w.cleared.add(i); w.touch(i % w.n, (i / w.n) | 0); }
  for (const i of [...w.craters]) fillCrater(w, i);
  w.rubble.clear(); w.meta.blasts = []; pay(cost); City.dirty = true; toast(t('toast.cleared', fmt(n), cost ? ' ' + t('plan.for', money(cost)) : '')); Sound.play('doze');
}
function wreck(w, x, y, chance = 1, roads = 0.3) { // destroy whatever stands on (x,y) and leave rubble
  if (!w.inside(x, y)) return; const i = y * w.n + x, b = w.bid[i] - 1;
  if (b >= 0) { if (Math.random() > chance) return; const d = DEFS[w.bt[b]], X = w.bx[b], Y = w.by[b]; w.remove(b); for (let j = 0; j < d.s; j++) for (let k = 0; k < d.s; k++) makeRubble(w, X + k, Y + j); if (w === City.w) dust(X, Y, d.s); }
  else if (w.road[i]) { if (Math.random() < roads) { w.delRoad(x, y); makeRubble(w, x, y); } }
  else if (Math.random() < chance * 0.5) { w.clearDeco(x, y); makeRubble(w, x, y); }
}
const Disaster = {
  fire(w, x, y) { let best = -1, bd = 9; for (let b = 0; b < w.nb; b++) if (w.bt[b] && !(w.fl[b] & F.FIRE)) { const d = Math.hypot(w.bx[b] - x, w.by[b] - y); if (d < bd) { bd = d; best = b; } } if (best < 0) return toast(t('toast.noburn'), 'bad'); w.fl[best] |= F.FIRE; w.aux[best] = 0; toast(t('dis.fire'), 'bad', x, y); Sound.play('alarm'); },
  quake(w, x, y) { const r = 9; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j); if (d <= r && Math.random() < 0.55 * (1 - d / r) + 0.05) wreck(w, x + i, y + j, 0.8, 0.5); } City.shake = 50; Sound.play('alarm'); toast(t('toast.quake'), 'bad', x, y); after(w); },
  tornado(w, x, y) { const a = Math.random() * 6.28; City.storm = { x, y, vx: Math.cos(a) * 3.2, vy: Math.sin(a) * 3.2, t: 0, life: 10, last: performance.now(), w }; Sound.play('alarm'); toast(t('toast.tornado'), 'bad', x, y); },
  meteor(w, x, y) { City.meteor = { x, y, t0: performance.now(), dur: 1300, w, done: false }; Sound.play('alarm'); },
  meltdown(w, x, y) { let best = -1, bd = 1e9; for (let b = 0; b < w.nb; b++) if (DEFS[w.bt[b]]?.id === 'nuke') { const d = Math.hypot(w.bx[b] - x, w.by[b] - y); if (d < bd) { bd = d; best = b; } } if (best < 0) return toast(t('toast.noplant'), 'bad'); meltdown(w, best); after(w); }
};
function after(w) { w.netDirty = true; w.fieldDirty = true; City.dirty = true; closeInspector(); }
function impact(w, x, y, r) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.hypot(i, j) <= r) wreck(w, x + i, y + j, 1, 1); for (let b = 0; b < w.nb; b++) if (w.bt[b] && Math.hypot(w.bx[b] - x, w.by[b] - y) < r + 3 && Math.random() < 0.6) { w.fl[b] |= F.FIRE; w.aux[b] = 0; } boom(x - r, y - r, r * 2, true); after(w); toast(t('toast.meteor'), 'bad', x, y); }
/** Moving tornado and falling meteor; called every frame from the renderer. */
function stepDisasters(now) {
  const s = City.storm; if (s && s.w === City.w) { const dt = Math.min(0.1, (now - s.last) / 1000); s.last = now; if (!City.paused) { s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt; if (Math.random() < 0.05) { const a = Math.atan2(s.vy, s.vx) + (Math.random() - 0.5); s.vx = Math.cos(a) * 3.2; s.vy = Math.sin(a) * 3.2; } const w = s.w, cx = s.x | 0, cy = s.y | 0; for (let k = 0; k < 3; k++) wreck(w, cx + ((Math.random() * 3) | 0) - 1, cy + ((Math.random() * 3) | 0) - 1, 0.35, 0.15); if (s.t > s.life || !w.inside(cx, cy)) { City.storm = null; after(w); } else if (((s.t * 10) | 0) % 10 === 0) w.netDirty = true; } }
  const m = City.meteor; if (m && !m.done && now - m.t0 > m.dur) { m.done = true; impact(m.w, m.x, m.y, 4); City.shake = 40; setTimeout(() => { if (City.meteor === m) City.meteor = null; }, 900); }
}
function drawDisasters(now, z, ox, oy) {
  const g = G2, s = City.storm; if (s) { const px = ox + (s.x - s.y) * 16 * z, py = oy + (s.x + s.y) * 8 * z; for (let k = 0; k < 9; k++) { const tt = ((now / 900 + k / 9) % 1), a = now / 120 + k * 0.8, r = 2 + k * 2.2; blit(g, Spr.puff[k & 1 ? 'grey' : 'dust'][Math.min(5, (tt * 6) | 0)], px + Math.cos(a) * r * z, py - (k * 7 + tt * 4) * z + Math.sin(a) * r * 0.5 * z, z * (1 + k * 0.25)); } }
  const m = City.meteor; if (m && !m.done) { const f = clamp((now - m.t0) / m.dur, 0, 1), px = ox + (m.x - m.y) * 16 * z + (1 - f) * 320 * z, py = oy + (m.x + m.y) * 8 * z - (1 - f) * 520 * z; for (let k = 0; k < 5; k++) blit(g, Spr.puff.dark[Math.min(5, k + 1)], px + k * 18 * z, py - k * 30 * z, z * 1.4); blit(g, Spr.flame[(now / 90 | 0) % 3], px + 4 * z, py + 6 * z, z * 3); blit(g, Spr.deco[5][0], px, py, z * 1.6); }
}
function disasterTick(w) {
  if (!w.meta.live || !randomOK(w) || w.stats.pop < 1500 || Math.random() > 1 / 2200) return;
  let b = -1; for (let k = 0; k < 20 && b < 0; k++) { const q = (Math.random() * w.nb) | 0; if (w.bt[q]) b = q; } if (b < 0) return;
  const kind = ['quake', 'tornado', 'meteor'][(Math.random() * 3) | 0]; Disaster[kind](w, w.bx[b], w.by[b]); if (w === City.w) toast(t('toast.met', t('dis.' + kind), w.meta.name), 'bad', w.bx[b], w.by[b]);
}
const DISASTERS = [['fire', 'Fire', 'fire', ''], ['quake', 'Earthquake', 'quake', ''], ['tornado', 'Tornado', 'tornado', ''], ['meteor', 'Meteor Strike', 'meteor', '']];
function planDisaster(a, b) { const w = City.w, [x, y] = b, p = { tiles: [{ x, y, k: 'bad' }], jobs: [[x, y]], cost: 0, rings: [], n: 1, text: DISASTERS.find(d => d[0] === tool.t)[1] }; const r = { fire: 2, quake: 9, tornado: 4, meteor: 4, meltdown: FALLOUT, atom: BOMB.blast }[tool.t]; p.rings.push({ x: x + 0.5, y: y + 0.5, r, c: '#e0392b' }); if (tool.t === 'atom') p.rings.push({ x: x + 0.5, y: y + 0.5, r: BOMB.crater, c: '#ffc73a' }); if (!w.inside(x, y)) { p.n = 0; p.bad = 'Outside the city'; } return p; }

/* ---------- tool hooks into the core plan/apply pipeline ---------- */
const EXT_PLAN = { zone: planZone, dezone: planDezone, deco: planDeco, disaster: planDisaster };
const plan0 = plan;
plan = function (a, b) {
  if (EXT_PLAN[tool.k]) return EXT_PLAN[tool.k](a, b);
  if (tool.k === 'build' && ZONE_OF[DEFS[tool.t].id]) return { tiles: [], jobs: [], cost: 0, n: 0, text: '', bad: t('plan.zone') };
  const p = plan0(a, b);
  if (tool.k === 'doze' && p.rect) { const w = City.w, r = p.rect; let z = 0; for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) { const i = y * w.n + x; if (w.zone[i] && !w.bid[i] && !w.road[i]) z++; } if (z) { p.zones = z; if (!p.n) { p.n = z; p.text = `Remove ${z} zone tile${z > 1 ? 's' : ''}`; p.bad = ''; } } }
  return p;
};
const apply0 = apply;
apply = function (a, b) {
  const w = City.w;
  if (EXT_PLAN[tool.k]) {
    const p = plan(a, b); if (!p.n) { toast(p.bad || t('plan.none'), 'bad'); Sound.play('bad'); return; }
    if (tool.k === 'zone') { for (const [x, y] of p.jobs) setZone(w, x, y, tool.t); Sound.play('place'); }
    if (tool.k === 'dezone') { for (const [x, y] of p.jobs) setZone(w, x, y, 0); Sound.play('doze'); }
    if (tool.k === 'deco') { for (const [x, y] of p.jobs) { const i = y * w.n + x; w.terr[i] = (w.terr[i] & 0xc7) | (tool.t << 3); w.cleared.delete(i); w.touch(x, y); } Sound.play('place'); }
    if (tool.k === 'disaster') { Disaster[tool.t](w, ...p.jobs[0]); setTool({ k: 'inspect' }); }
    pay(p.cost); if (p.cost && !w.sandbox) floatText(b[0], b[1], t('float.cost', money(p.cost)), '#ffb0a4'); City.dirty = true; hudT = 0; return;
  }
  const p = tool.k === 'doze' ? plan(a, b) : null;
  if (p && p.zones && p.jobs.length === 0) { const r = p.rect; for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) { const i = y * w.n + x; if (w.zone[i] && !w.bid[i] && !w.road[i]) setZone(w, x, y, 0); } Sound.play('doze'); City.dirty = true; return; }
  apply0(a, b);
  if (p && p.zones) { const r = p.rect; for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) { const i = y * w.n + x; if (w.zone[i] && !w.bid[i] && !w.road[i]) setZone(w, x, y, 0); } }
};
const drawFx0 = drawFx;
drawFx = function (now, z, ox, oy) { stepDisasters(now); drawDisasters(now, z, ox, oy); drawFx0(now, z, ox, oy); };
const advise0 = advise;
advise = function (w) { const r = advise0(w); if (r && typeof r[1] === 'number') r[1] = [1, 0, 0, 0, 2, 3, 4][r[1]]; return r; };
