/* =====================================================================
   20. LIVING PIXELS: day and night, lamps, ripples, construction, ruins
   ===================================================================== */
Object.assign(ICONS, {
  sun: ['....k....', '.k..y..k.', '..kyyyk..', '..yyyyy..', 'kyyywyyyk', '..yyyyy..', '..kyyyk..', '.k..y..k.', '....k....'],
  moon: ['...kkkk..', '..kyyk...', '.kyyk....', '.kyyk....', '.kyyk....', '.kyyyk...', '..kyyyykk', '...kkkkk.', '.........'],
  daynight: ['..kkkkk..', '.kyyykkk.', 'kyyyykbkk', 'kyyyykkkk', 'kyyyykkbk', 'kyyyykkkk', 'kyyyykbkk', '.kyyykkk.', '..kkkkk..']
});
const SITE_MS = 1400; // how long a new building shows its scaffolding
const LAMP = ((ABGR(0xfff3b8) & 0xffffff) | 0xfe000000) >>> 0;

/** Soft elliptical shadow painted under trees and props. */
function groundShadow(V, cx, cy, rx, ry, a) { for (let y = 0; y < V.d; y++) for (let x = 0; x < V.w; x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 < 1) V.g[y * V.w + x] = (a << 24) >>> 0; }
/** Sprites that are not buildings; baked into the atlas with everything else. */
function bakeExtras() {
  // construction sites for 1x1, 2x2 and 3x3 lots
  Spr.site = [null];
  for (let s = 1; s <= 3; s++) {
    const N = s * 16, H = 5 + s * 4, m = 3, V = new Vox(N, N, H + 12); V.ink = true;
    V.gnd(0, 0, N, N, (x, y) => { const h = hash2(x, y) % 9; return h === 0 ? 0x86673f : h === 1 ? 0xbc9e6e : 0xa3845a; });
    V.gnd(1, 1, N - 2, 1, 0xe0b53a); V.gnd(1, N - 2, N - 2, 1, 0xe0b53a);
    V.box(m + 2, m + 2, 0, N - 2 * m - 4, N - 2 * m - 4, 2, 0x9a9d96, { top: 0xbcbfb8 });
    for (let i = m; i < N - m; i += ((N - 2 * m - 1) / (s + 1)) | 0) for (const j of [m, N - m - 1]) { V.box(i, j, 0, 1, 1, H, 0xc99a5a); V.box(j, i, 0, 1, 1, H, 0xc99a5a); }
    for (const z of [H >> 1, H - 1]) { V.box(m, N - m - 1, z, N - 2 * m, 1, 1, 0xdcb87c); V.box(N - m - 1, m, z, 1, N - 2 * m, 1, 0xb8905a); V.box(m, m, z, N - 2 * m, 1, 1, 0xdcb87c); V.box(m, m, z, 1, N - 2 * m, 1, 0xb8905a); }
    V.box(1, N - 4, 0, 4, 3, 2, 0xb05a3a); V.box(N - 6, N - 4, 0, 4, 3, 1, 0x8a8f8c);
    if (s > 1) { V.box(4, 4, 0, 2, 2, H + 8, 0xe0b53a); V.box(4, 4, H + 8, N - 10, 1, 1, 0xe0b53a); V.box(3, 3, H + 7, 4, 4, 2, 0xc9432f); V.line(N - 8, 4, H + 8, N - 8, 4, H, 0x3a3a3a); V.box(N - 9, 3, H - 1, 3, 3, 2, 0x8a8f8c); }
    Spr.site[s] = Atlas.add('site' + s, V);
  }
  // street lamps, one per road direction, with a head that lights up after dark
  Spr.lamp = [0, 1].map(ax => { const V = new Vox(16, 16, 16), [x, y] = ax ? [1, 7] : [7, 1]; V.box(x, y, 0, 1, 1, 10, 0x8d949b); V.box(x, y, 10, ax ? 3 : 1, ax ? 1 : 3, 1, 0x6d747c); V.put(ax ? x + 2 : x, ax ? y : y + 2, 9, LAMP, LAMP, LAMP); return Atlas.add('lamp' + ax, V); });
  const flat = (name, W, H, fn, ax = W >> 1, ay = 0) => { const out = new Uint32Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = fn(x, y); if (q) out[y * W + x] = q[1] ? ((ABGR(q[0]) & 0xffffff) | (q[1] << 24)) >>> 0 : 0; } return Atlas.addRaw(name, { W, H, out, ax, ay }); };
  Spr.glow = flat('glow', 32, 16, (x, y) => { const d = Math.hypot((x - 15.5) / 15.5, (y - 7.5) / 7.5); return d < 1 ? [0xffc85a, Math.round(((1 - d) ** 1.3 * 170) / 30) * 30] : 0; }, 16, 8);
  // two wave crests drifting across a water tile
  Spr.ripple = [0, 1, 2, 3].map(f => flat('ripple' + f, 32, 16, (x, y) => { for (const [cx, cy] of [[9 + f, 6], [19 - f, 10]]) { const dx = x - cx; if (dx >= 0 && dx < 5 && y === cy - (dx === 1 || dx === 2 ? 1 : 0)) return [0xffffff, (f === 1 || f === 2 ? 130 : 70) >> (dx === 4 ? 1 : 0)]; } return 0; }));
  // fallout: a sickly speckled diamond
  Spr.fallout = [0, 1].map(k => { const out = new Uint32Array(512); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const h = hash2(x + k * 17, y) % 11, q = ((ABGR(h ? 0x8ab82a : 0xe6ff5a) & 0xffffff) | ((h ? 105 : 210) << 24)) >>> 0, p = ((x + y) >> 1) * 32 + 16 + x - y; out[p] = q; out[p - 1] = q; } return Atlas.addRaw('fallout' + k, { W: 32, H: 16, out, ax: 16, ay: 0 }); });
  // fireball puffs for the mushroom cloud
  for (const [k, cols] of [['fire', [0xd8401a, 0xff8a1f, 0xffe27a]], ['ember', [0x7a2f22, 0xc2561f, 0xf09a3a]]]) Spr.puff[k] = [0, 1, 2].map(f => flat(`puff${k}${f}`, 16, 16, (x, y) => { const dx = x - 7.5, dy = y - 7.5, r = 5 + f * 1.1 + ((hash2(x >> 1, (y >> 1) + f) % 3) - 1) * 0.7; return Math.hypot(dx, dy) < r ? [cols[clamp(((-dy - dx) / r + 1.4) | 0, 0, 2)], [255, 240, 225][f]] : 0; }, 8, 8));
  // the bomb crater: dark bowl, lit far wall, shaded near wall, raised ejecta rim and scattered ash
  {
    const W = 240, H = 130, out = new Uint32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const sx = x - 119.5, sy = y - 64.5, u = (sx / 16 + sy / 8) / 2, v = (sy / 8 - sx / 16) / 2, r0 = Math.hypot(u, v), a = Math.atan2(v, u), h = hash2(x, y) % 97;
      const r = r0 + Math.sin(a * 7) * 0.14 + Math.sin(a * 13 + 2) * 0.09 + ((hash2(x >> 2, y >> 1) % 5) - 2) * 0.05, near = (u + v) / (r0 * 1.414 + 0.001);
      let c = 0, al = 255, ember = false;
      if (r < 1.3) { c = h < 7 ? 0xffa53a : h < 12 ? 0xd2491c : h < 40 ? 0x231915 : 0x19120f; ember = h < 12; }
      else if (r < 3.35) { const k = (r - 1.3) / 2.05, wall = near < -0.45 ? 0x85603f : near < 0.15 ? 0x5e4635 : 0x2c211b; c = mix(0x1f1713, wall, clamp(k * 1.35, 0, 1)); if (h < 9) c = SH(c, 1.28); else if (h < 18) c = SH(c, 0.78); }
      else if (r < 3.6) c = near < 0.3 ? 0xdcc096 : 0x8a6b48;
      else if (r < 4.35) { c = near > 0.35 ? 0x5e4631 : 0xa8875f; if (h < 14) c = SH(c, 1.2); else if (h < 30) c = SH(c, 0.8); }
      else if (r < 5.35 && h < (r < 4.8 ? 52 : 22)) { c = h & 1 ? 0x3d2e22 : 0x5a4330; al = 225; }
      if (c) out[y * W + x] = ((ABGR(c) & 0xffffff) | ((ember ? 0xfe : al) << 24)) >>> 0;
    }
    Spr.crater = Atlas.addRaw('crater', { W, H, out, ax: 120, ay: 65 });
  }
  Spr.abandoned = Atlas.addRaw('abandoned', asciiRaw(['.kkkkkkk.', 'kwwwwwwwk', 'kwwnnnwwk', 'kwnnnnnwk', 'kwnknknwk', 'kwnnnnnwk', 'kwnnknnwk', 'kwwwwwwwk', '.kkkkkkk.', '...kkk...', '....k....']));
  Spr.bomb = Atlas.addRaw('bomb', asciiRaw(['kk.kkk.kk', 'kGkGGGkGk', 'kGGGGGGGk', '.kkkSkkk.', '..kSSSk..', '.kSsssSk.', 'kSswssSSk', 'kSwsssSSk', 'kyyyyyyyk', 'kSssssSSk', 'kSsssSSSk', '.kSSSSSk.', '..kSSSk..', '...kkk...']));
}

/* ---------- day, dusk and night copies of the atlas ---------- */
const WARM = [0xffd76a, 0xffe9a0, 0xffc94f, 0xfff4c8, 0xbfe4ff].map(c => ABGR(c) & 0xffffff);
/** Every sprite after dark: a cool tint, with some windows and lamps glowing warm. */
function nightPixels(dusk) {
  const S = Atlas.S, src = Atlas.px, lit = Atlas.lit, out = new Uint32Array(S * Atlas.H), on = new Uint8Array(S * Atlas.H), kr = dusk ? 0.98 : 0.34, kg = dusk ? 0.76 : 0.42, kb = dusk ? 0.7 : 0.66, add = dusk ? 6 : 18, share = dusk ? 28 : 64;
  for (let i = 0; i < out.length; i++) {
    const p = src[i]; if (!p) continue;
    if (lit[i]) { const x = i % S, h = hash2(x >> 2, (((i / S) | 0) - (x >> 1)) >> 2) % 100; if (h < share) { out[i] = ((p & 0xff000000) | WARM[h % WARM.length]) >>> 0; on[i] = 1; continue; } }
    out[i] = ((p & 0xff000000) | (Math.min(255, ((p >> 16) & 255) * kb + add) << 16) | ((((p >> 8) & 255) * kg) << 8) | ((p & 255) * kr)) >>> 0;
  }
  if (!dusk) for (let i = S; i < out.length - S; i++) { // soft halo around lit panes
    if (on[i] || !out[i]) continue; const n = on[i - 1] + on[i + 1] + on[i - S] + on[i + S]; if (!n) continue; const p = out[i];
    out[i] = ((p & 0xff000000) | (Math.min(255, ((p >> 16) & 255) + 4 * n) << 16) | (Math.min(255, ((p >> 8) & 255) + 16 * n) << 8) | Math.min(255, (p & 255) + 28 * n)) >>> 0;
  }
  return out;
}
/** Abandoned buildings: drained of colour, windows boarded up. */
function derelictPixels(night) {
  const S = Atlas.S, y0 = Atlas.dy0, h = Atlas.dy1 - y0, src = Atlas.px, lit = Atlas.lit, out = new Uint32Array(S * h), k = night ? 0.4 : 0.84;
  for (let i = 0, j = y0 * S; i < out.length; i++, j++) {
    const p = src[j]; if (!p) continue; const v = ((p & 255) * 0.3 + ((p >> 8) & 255) * 0.55 + ((p >> 16) & 255) * 0.15) * k; let r = v * 1.08, g = v, b = v * 0.84;
    if (lit[j]) { r = 62 * k; g = 48 * k; b = 36 * k; } else if (hash2(j % S >> 1, (j / S) >> 1) % 9 === 0) { r *= 0.68; g *= 0.68; b *= 0.68; }
    out[i] = ((p & 0xff000000) | (Math.min(255, b) << 16) | (Math.min(255, g) << 8) | Math.min(255, r)) >>> 0;
  }
  return Atlas.canvasOf(out, S, h);
}
const Sky = {
  pref: localStorage.getItem('simplecity.sky') || 'auto', phase: 0, clock: 40, last: 0,
  CYCLE: [[0, 100], [1, 14], [2, 45], [1, 10]], // [phase, seconds]
  sets: [], ruins: [],
  get night() { return this.phase === 2; },
  apply(phase) {
    if (!Atlas.day || phase === this.phase) return; this.phase = phase;
    if (!this.sets[phase]) this.sets[phase] = phase === 0 ? Atlas.day : Atlas.pyramid(nightPixels(phase === 1), Atlas.S, Atlas.H);
    Atlas.cv = this.sets[phase]; for (const c of City.chunks.values()) c.dirty = true; City.warm = true;
  },
  derelict() { const k = this.night ? 1 : 0; return this.ruins[k] || (this.ruins[k] = derelictPixels(k)); },
  tick(now) {
    const dt = Math.min(0.1, (now - this.last) / 1000); this.last = now;
    if (mode !== 'city') return this.apply(0);
    if (this.pref !== 'auto') return this.apply(this.pref === 'night' ? 2 : 0);
    if (!City.paused) this.clock += dt;
    let t = this.clock % this.CYCLE.reduce((s, c) => s + c[1], 0);
    for (const [p, len] of this.CYCLE) { if (t < len) return this.apply(p); t -= len; }
  },
  water() { return this.phase === 2 ? mix(PAL.deep, 0x081030, 0.64) : this.phase === 1 ? mix(PAL.deep, 0x6a3438, 0.3) : PAL.deep; },
  toggle() { this.pref = { auto: 'day', day: 'night', night: 'auto' }[this.pref]; localStorage.setItem('simplecity.sky', this.pref); this.button(); Sound.play('tick'); toast({ auto: 'Day and night cycle on', day: 'Always day', night: 'Always night' }[this.pref]); },
  button() { const b = $('#sidebtns [data-ui=sky]'); b.innerHTML = icon({ auto: 'daynight', day: 'sun', night: 'moon' }[this.pref]); b.title = { auto: 'Day/night cycle', day: 'Always day', night: 'Always night' }[this.pref]; b.setAttribute('aria-label', b.title); }
};
/** Build the dusk and night sprite sets while the player is busy, so nightfall never stutters. */
Sky.warm = function () {
  const idle = window.requestIdleCallback ? f => window.requestIdleCallback(f, { timeout: 2000 }) : f => setTimeout(f, 50);
  [1, 2].forEach((p, i) => setTimeout(() => idle(() => { if (Atlas.day && !this.sets[p]) this.sets[p] = Atlas.pyramid(nightPixels(p === 1), Atlas.S, Atlas.H); }), 2500 + i * 1500));
};
const startCity1 = startCity;
startCity = function (w, fresh) { startCity1(w, fresh); Sky.warm(); };
Sky.button();
$('#sidebtns [data-ui=sky]').addEventListener('click', () => Sky.toggle());
const stepCam0 = stepCam;
stepCam = function (now) { stepCam0(now); Sky.tick(now); };

/* ---------- per-tile details drawn with the objects ---------- */
function drawLamp(g, w, x, y, px, py, z) {
  const m = w.mask(x, y); if (m !== 5 && m !== 10) return; const ax = m === 10 ? 1 : 0;
  if (Sky.phase) { g.globalCompositeOperation = 'lighter'; const a = g.globalAlpha; g.globalAlpha = Sky.night ? 0.85 : 0.35; blit(g, Spr.glow, px + (ax ? -4 : 4) * z, py + 6 * z, z); g.globalAlpha = a; g.globalCompositeOperation = 'source-over'; }
  blit(g, Spr.lamp[ax], px, py, z);
}
function drawWater(g, x, y, px, py, z, wave, now) {
  const h = hash2(x + 9, y);
  if (h % 3 === 0) blit(g, Spr.ripple[(((now / 280) | 0) + (h >>> 5)) & 3], px, py + WATER_Z * z, z);
  else if (!(((h >>> 4) + wave) & 15)) blit(g, Spr.spark[h % 3], px + (((h >> 8) % 11) - 5) * z, py + (10 + ((h >> 12) % 5)) * z, z);
}
function drawCrater(g, x, y, px, py, z, now) {
  const h = hash2(x * 3, y * 7); if (h % 6) return;
  blit(g, Spr.flame[((now / 130 + h) % 3) | 0], px + (((h >> 6) % 9) - 4) * z, py + (13 + ((h >> 10) % 4)) * z, Math.max(1, z - 1));
}
function drawFallout(g, w, x, y, px, py, z) {
  if ((w.terr[y * w.n + x] & 7) >= 6) return; const r = w.radAt(x, y); if (r <= 12) return; const a = g.globalAlpha;
  g.globalAlpha = a * Math.min(0.62, 0.18 + r / 520); blit(g, Spr.fallout[hash2(x, y) & 1], px, py, z); g.globalAlpha = a;
  if (r > 25 && hash2(x, y + 7) % 9 === 0) blit(g, Spr.radTile, px, py + 11 * z, z);
}
/** Zoomed-out extras: fallout discs, and dusk or night over the one-pixel overview. */
const drawFx1 = drawFx;
drawFx = function (now, z, ox, oy) {
  const g = G2, w = City.w;
  if (z < 0.75 && w.rad.length) { g.setTransform(16 * z, 8 * z, -16 * z, 8 * z, ox, oy); g.fillStyle = '#9acd32'; for (const r of w.rad) { g.globalAlpha = 0.1 + r.s / 900; g.beginPath(); g.arc(r.x + 0.5, r.y + 0.5, r.r * 0.85, 0, Math.PI * 2); g.fill(); } g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; }
  if (z < 0.1875 && Sky.phase) { g.globalCompositeOperation = 'multiply'; g.fillStyle = Sky.night ? '#5a68ac' : '#f2bca8'; g.fillRect(0, 0, View.W, View.H); g.globalCompositeOperation = 'source-over'; }
  drawFx1(now, z, ox, oy);
};
