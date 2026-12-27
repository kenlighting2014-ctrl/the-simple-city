/* =====================================================================
   30. TSUNAMI, PARTICLES, LIGHT FLASHES, SMOOTH SHAKE AND SFX
   ===================================================================== */
const TILE_M = 7;          // metres per tile
const WAVE_SPEED = 13;     // tiles per second
const RECEDE_S = 4.5, HOLD_S = 1.4, CREST_W = 3.2;

/* ---------- smooth camera shake: decays by time and moves on curves, not random jumps ---------- */
const Shake = { last: 0 };
function camShake(now, z) {
  const dt = Math.min(0.1, (now - Shake.last) / 1000); Shake.last = now;
  if (City.shake <= 0) return [0, 0];
  const amp = Math.min(1, City.shake / 60) ** 1.6 * (City.shakeAmp || 1) * 3.6 * z;
  if (!City.paused) City.shake = Math.max(0, City.shake - dt * 55);
  if (City.shake <= 0) City.shakeAmp = 1;
  if (REDUCED) return [0, 0];
  const t = now / 1000;
  return [Math.round(amp * (Math.sin(t * 41) * 0.65 + Math.sin(t * 23.7 + 1.3) * 0.45)), Math.round(amp * 0.6 * (Math.sin(t * 35.3 + 2) * 0.7 + Math.sin(t * 17.9) * 0.4))];
}

/* ---------- particles: water, embers, sparks, smoke ---------- */
const FX = { parts: [], flashes: [], bolts: [], burning: [], scan: 0, last: 0, bolt: 0 };
const PART = {
  splash: { g: 34, c: ['#eaf8ff', '#bfe6f7', '#6fc0e6', '#ffffff'], life: 1100, size: 2 },
  ember: { g: -7, c: ['#ffd23a', '#ff8a1f', '#ff5a1f'], life: 1300, size: 1, add: true },
  spark: { g: 40, c: ['#fff8d8', '#ffd23a', '#ff8a1f'], life: 800, size: 1, add: true },
  smoke: { g: -3, c: ['grey', 'dark'], life: 2400, size: 1, puff: true },
  dust: { g: 1, c: ['dust', 'grey'], life: 1300, size: 1, puff: true }
};
function emit(kind, x, y, n, o = {}) {
  const P = PART[kind], now = performance.now();
  for (let k = 0; k < n; k++) {
    const a = Math.random() * 6.283, sp = (o.speed ?? 1.5) * (0.3 + Math.random());
    FX.parts.push({ kind, x: x + (Math.random() - 0.5) * (o.spread ?? 0.8), y: y + (Math.random() - 0.5) * (o.spread ?? 0.8), z: (o.z ?? 2) + Math.random() * 4,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: (o.up ?? 14) * (0.4 + Math.random()), c: P.c[(Math.random() * P.c.length) | 0], t: now + Math.random() * (o.delay ?? 0), life: P.life * (0.6 + Math.random() * 0.7) });
  }
  if (FX.parts.length > 700) FX.parts.splice(0, FX.parts.length - 700);
}
function flash(x, y, radius, color, dur = 420, sky = 0) { FX.flashes.push({ x, y, r: radius, color, t: performance.now(), dur, sky }); }

function drawParticles(now, z, ox, oy) {
  const g = G2, L = FX.parts; if (!L.length) return;
  for (let i = L.length - 1; i >= 0; i--) {
    const p = L[i], age = now - p.t; if (age < 0) continue;
    if (age > p.life) { L.splice(i, 1); continue; }
    const P = PART[p.kind], s = age / 1000, f = age / p.life, x = p.x + p.vx * s, y = p.y + p.vy * s, h = Math.max(0, p.z + p.vz * s - P.g * s * s * 0.5);
    const px = Math.round(ox + (x - y) * 16 * z), py = Math.round(oy + (x + y) * 8 * z - h * z);
    if (px < -60 || py < -60 || px > View.W + 60 || py > View.H + 60) continue;
    if (P.puff) { g.globalAlpha = 0.75 * (1 - f); blit(g, Spr.puff[p.c][Math.min(5, (f * 6) | 0)], px, py, Math.max(0.6, z * (0.7 + f))); continue; }
    const sz = Math.max(1, Math.round(P.size * Math.max(1, z)));
    g.globalCompositeOperation = P.add ? 'lighter' : 'source-over'; g.globalAlpha = f > 0.6 ? (1 - f) / 0.4 : 1; g.fillStyle = p.c;
    g.fillRect(px - (sz >> 1), py - (sz >> 1), sz, p.kind === 'splash' ? sz * 2 : sz);
    g.globalCompositeOperation = 'source-over';
  }
  g.globalAlpha = 1;
}
function drawFlashes(now, z, ox, oy) {
  const g = G2; g.globalCompositeOperation = 'lighter';
  for (let i = FX.flashes.length - 1; i >= 0; i--) {
    const f = FX.flashes[i], t = (now - f.t) / f.dur; if (t >= 1) { FX.flashes.splice(i, 1); continue; }
    const a = (1 - t) ** 1.5 * (REDUCED ? 0.35 : 1), cx = ox + (f.x - f.y) * 16 * z, cy = oy + (f.x + f.y) * 8 * z, r = Math.max(4, f.r * 16 * z);
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, `rgba(${f.color},${0.75 * a})`); gr.addColorStop(1, `rgba(${f.color},0)`);
    g.fillStyle = gr; g.fillRect(cx - r, cy - r, r * 2, r * 2);
    if (f.sky) { g.fillStyle = `rgba(${f.color},${f.sky * a})`; g.fillRect(0, 0, View.W, View.H); }
  }
  g.globalCompositeOperation = 'source-over';
}

/** Burning buildings: flickering light, rising embers and a smoke trail. */
function fireEffects(now, z, ox, oy, dt) {
  const w = City.w;
  if (now - FX.scan > 500) { FX.scan = now; FX.burning.length = 0; for (let b = 0; b < w.nb && FX.burning.length < 90; b++) if (w.bt[b] && w.fl[b] & F.FIRE) FX.burning.push(b); }
  if (z < 0.5) return FX.burning.length;
  const g = G2;
  for (const b of FX.burning) {
    if (!w.bt[b] || !(w.fl[b] & F.FIRE)) continue;
    const s = DEFS[w.bt[b]].s, x = w.bx[b] + s / 2, y = w.by[b] + s / 2, cx = ox + (x - y) * 16 * z, cy = oy + (x + y) * 8 * z;
    if (cx < -120 || cy < -120 || cx > View.W + 120 || cy > View.H + 160) continue;
    const flick = 0.75 + 0.25 * Math.sin(now / 70 + b) * Math.sin(now / 113 + b * 3), r = (14 + s * 12) * z * flick;
    g.globalCompositeOperation = 'lighter';
    const gr = g.createRadialGradient(cx, cy - 6 * z, 0, cx, cy - 6 * z, r); gr.addColorStop(0, `rgba(255,150,40,${Sky.night ? 0.5 : 0.28})`); gr.addColorStop(1, 'rgba(255,80,10,0)');
    g.fillStyle = gr; g.fillRect(cx - r, cy - 6 * z - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over';
    if (!City.paused) { if (Math.random() < dt * 5) emit('ember', x, y, 2, { up: 16, z: 10, speed: 0.7 }); if (Math.random() < dt * 2.2) emit('smoke', x, y, 1, { up: 14, z: 18, speed: 0.4 }); }
  }
  return FX.burning.length;
}

/* ---------- sound: splashes, thunder, roaring water, crackling fire ---------- */
Object.assign(Music, {
  noise(len, brown) {
    const n = Math.floor(this.ac.sampleRate * len), buf = this.ac.createBuffer(1, n, this.ac.sampleRate), d = buf.getChannelData(0); let v = 0;
    for (let i = 0; i < n; i++) { const r = Math.random() * 2 - 1; if (brown) { v = (v + 0.04 * r) / 1.015; d[i] = v * 3.5; } else d[i] = r; }
    return buf;
  },
  burst(len, type, f0, f1, vol, attack = 0.02, delay = 0, brown = false) {
    if (!this.ensure() || !this.sfxBus) return;
    const ac = this.ac, t = ac.currentTime + delay, src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = this.noise(len, brown); f.type = type; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    src.connect(f).connect(g).connect(this.sfxBus); src.start(t);
  },
  splash() { this.burst(1.3, 'highpass', 700, 2600, 0.45); this.burst(0.9, 'lowpass', 900, 160, 0.7, 0.01, 0, true); },
  thunder() { this.burst(0.18, 'highpass', 2500, 900, 0.4, 0.004); this.burst(2.4, 'lowpass', 420, 70, 0.8, 0.08, 0.06, true); },
  loops: {},
  /** A continuous noise bed whose level follows what is on screen. */
  loop(name, level, freq, type, brown) {
    let L = this.loops[name];
    if (level <= 0.01) { if (L && this.ac) L.gain.gain.setTargetAtTime(0.0001, this.ac.currentTime, 0.4); return; }
    if (!this.ensure() || !this.sfxBus) return;
    if (!L) {
      const src = this.ac.createBufferSource(), f = this.ac.createBiquadFilter(), gain = this.ac.createGain();
      src.buffer = this.noise(3, brown); src.loop = true; f.type = type; gain.gain.value = 0.0001; src.connect(f).connect(gain).connect(this.sfxBus); src.start();
      L = this.loops[name] = { src, f, gain };
    }
    const t = this.ac.currentTime;
    L.f.frequency.setTargetAtTime(freq * (1 + 0.25 * Math.sin(t * 2.2)), t, 0.1); L.gain.gain.setTargetAtTime(level, t, 0.2);
  }
});

/* ---------- the tsunami ---------- */
/** How much of the ground around an impact is water, 0..1, and the nearest wet tile. */
function waterAt(w, x, y, r) {
  let wet = 0, all = 0, best = null, bd = 1e9;
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    const d = Math.hypot(i, j); if (d > r || !w.inside(x + i, y + j)) continue; all++;
    if (w.water((y + j) * w.n + x + i)) { wet++; if (d < bd) { bd = d; best = [x + i, y + j]; } }
  }
  return { frac: all ? wet / all : 0, at: best };
}
const waveHeight = (H0, d) => H0 / Math.sqrt(1 + d / 22);
function startTsunami(w, x, y, energy, delay = 0.5) {
  if (City.tsu) finishTsunami(City.tsu);
  const hit = waterAt(w, x, y, 6); if (!hit.at) return null;
  const n = w.n, R = 75, origin = hit.at[1] * n + hit.at[0];
  // 1. flood the connected water body from the point of impact
  const dist = new Map([[origin, 0]]), queue = [origin];
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q], cx = i % n, cy = (i / n) | 0, d = dist.get(i);
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const X = cx + dx, Y = cy + dy, k = Y * n + X;
      if ((!dx && !dy) || !w.inside(X, Y) || dist.has(k) || !w.water(k) || Math.hypot(X - hit.at[0], Y - hit.at[1]) > R) continue;
      dist.set(k, d + (dx && dy ? 1.414 : 1)); queue.push(k);
    }
  }
  if (queue.length < 14) { emit('splash', x, y, 90, { up: 42, speed: 3, spread: 2 }); Music.splash(); return null; } // a puddle only splashes
  const body = clamp(queue.length / 700, 0.3, 1), H0 = Math.round((3 + 27 * energy * body) * 10) / 10;
  const tiles = new Map();
  for (const [i, d] of dist) tiles.set(i, { i, t: d, h: waveHeight(H0, d), j: 0, reach: 0 });
  // 2. run up the shore: each step inland loses height; rock and peaks stop the water
  let front = [];
  for (const tile of tiles.values()) front.push(tile);
  for (let step = 1; front.length && step <= 12; step++) {
    const next = [];
    for (const from of front) {
      const cx = from.i % n, cy = (from.i / n) | 0;
      for (let k = 0; k < 4; k++) {
        const X = cx + DX[k], Y = cy + DY[k], q = Y * n + X; if (!w.inside(X, Y) || w.water(q)) continue;
        const ground = w.terr[q] & 7; if (ground === 4 || ground === 5) continue;
        const source = from.j ? from.h0 : from.h, reach = Math.min(12, Math.floor(source / 2)), t = from.t + 1.5;
        if (step > reach) continue;
        const h = source * (1 - step / (reach + 1.5)), old = tiles.get(q);
        if (old && old.h >= h) continue;
        const tile = { i: q, t, h, h0: source, j: step, reach };
        tiles.set(q, tile); next.push(tile);
      }
    }
    front = next;
  }
  const order = [...tiles.values()].sort((a, b) => a.t - b.t);
  let maxT = 0, inland = 0; for (const t of order) { maxT = Math.max(maxT, t.t); inland = Math.max(inland, t.j); }
  City.tsu = { w, x: hit.at[0], y: hit.at[1], H0, tiles, order, next: 0, maxT, inland, el: -delay, last: performance.now(), stage: 'surge', level: 1, done: new Set(), lost: 0, hurt: 0, travel: 0 };
  City.disasterUntil = performance.now() + (maxT / WAVE_SPEED + HOLD_S + RECEDE_S + delay) * 1000;
  emit('splash', x, y, 160, { up: 58, speed: 5, spread: 3 }); flash(x, y, 9, '190,235,255', 600); Music.splash();
  toast(t('toast.tsu', H0.toFixed(1)), 'bad', hit.at[0], hit.at[1]);
  return City.tsu;
}
/** What the water does to a tile when the crest reaches it. */
function tsunamiHit(T0, tile) {
  const w = T0.w, i = tile.i, x = i % w.n, y = (i / w.n) | 0, h = tile.h;
  if (w.water(i)) { // only the timber bridges give way
    if (w.road[i] === 1 && h > 7 && Math.random() < 0.3) { w.delRoad(x, y); emit('splash', x + 0.5, y + 0.5, 14, { up: 26 }); spawnDebris(x, y, 4, 4, 0); }
    return;
  }
  const b = w.bid[i] - 1;
  if (b >= 0) {
    if (T0.done.has(b) || h < 1.2) return; T0.done.add(b);
    const d = DEFS[w.bt[b]], ay = spriteFor(w, b, 0).ay;
    // low buildings are swept away, mid-rises gutted, towers only flooded
    const lose = ay < 34 ? clamp((h - 2.5) / 9, 0, 0.95) : ay < 70 ? clamp((h - 8) / 24, 0, 0.6) : clamp((h - 18) / 60, 0, 0.2);
    if (Math.random() < lose) { T0.lost++; wreck(w, x, y, 1, 0); spawnDebris(x, y, 6, 4, 0); emit('splash', x + 0.5, y + 0.5, 16, { up: 30 }); }
    else if (h > 4 && ZONE_OF[d.id] && !(w.fl[b] & F.ABAN) && Math.random() < (ay < 70 ? 0.4 : 0.12)) { T0.hurt++; abandon(w, b); }
    if (w.bt[b]) w.fl[b] &= ~F.FIRE; // the sea puts fires out
  } else if (w.road[i]) {
    if (h > 6 && Math.random() < clamp((h - 6) / 45, 0, 0.45)) { w.delRoad(x, y); makeRubble(w, x, y); }
  } else if (h > 1.5 && (w.terr[i] & 0x38) && (w.terr[i] & 0x38) !== 0x38 && Math.random() < 0.6) { w.clearDeco(x, y); if (Math.random() < 0.25) makeRubble(w, x, y); }
}
function finishTsunami(T0) {
  for (; T0.next < T0.order.length; T0.next++) tsunamiHit(T0, T0.order[T0.next]);
  if (City.tsu === T0) City.tsu = null;
  $('#tsu').hidden = true; after(T0.w);
}
function stepTsunami(now) {
  const S = City.tsu; if (!S) return;
  if (S.w !== City.w) { City.tsu = null; $('#tsu').hidden = true; return; }
  const dt = Math.min(0.1, (now - S.last) / 1000); S.last = now;
  if (!City.paused) S.el += dt;
  const front = Math.max(0, S.el) * WAVE_SPEED, surgeEnd = S.maxT / WAVE_SPEED + 0.3;
  S.front = front;
  if (S.el >= 0) {
    let budget = 220;
    while (S.next < S.order.length && S.order[S.next].t <= front && budget-- > 0) {
      const tile = S.order[S.next++]; tsunamiHit(S, tile);
      if (tile.j === 1 && Math.random() < 0.18) emit('splash', (tile.i % S.w.n) + 0.5, ((tile.i / S.w.n) | 0) + 0.5, 7, { up: 24 + tile.h, speed: 1.4 });
    }
  }
  const receding = S.el - surgeEnd - HOLD_S;
  S.stage = S.el < surgeEnd ? 'surge' : receding < 0 ? 'flood' : 'recede';
  S.level = receding > 0 ? Math.max(0, 1 - receding / RECEDE_S) : 1;
  S.travel = Math.round(Math.min(front, S.maxT) * TILE_M);
  if (S.stage === 'surge') { City.shake = Math.max(City.shake, 10 + S.H0 * 0.6); City.shakeAmp = Math.max(City.shakeAmp || 1, 0.7); }
  const h = S.stage === 'surge' ? waveHeight(S.H0, front) : waveHeight(S.H0, S.maxT) * S.level;
  const el = $('#tsu'); el.hidden = false;
  setHTML(el, `<b>${t('tsu.title')}</b><span>${t('tsu.h')} <em>${t('tsu.m', h.toFixed(1))}</em></span><span>${t('tsu.d')} <em>${t('tsu.m', fmt(S.travel))}</em></span><small>${t('tsu.surge'), t('tsu.flood'), t('tsu.recede')}</small>`);
  Music.loop('surge', S.stage === 'recede' ? 0.35 * S.level : 0.8, S.stage === 'surge' ? 520 : 300, 'lowpass', true);
  if (S.level <= 0 && S.next >= S.order.length) {
    const { lost, hurt, H0, travel } = S; finishTsunami(S); Music.loop('surge', 0);
    toast(t('toast.tsuend', H0.toFixed(1), fmt(travel), lost, hurt), 'warn');
  }
}
/* Flood tiles are baked pixel diamonds, so they tile without seams and cost one blit each. */
const bakeExtras0 = bakeExtras;
bakeExtras = function () {
  bakeExtras0(); Spr.surge = [];
  const tile = (name, base, hi, lo, foam) => { const out = new Uint32Array(32 * 16); for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const h = hash2((x + y) >> 2, ((x - y) >> 1) + name.length * 7 + name.charCodeAt(name.length - 1)) % 17, f = hash2(x * 3 + name.charCodeAt(name.length - 1), y * 5) % 100, c = f < foam ? 0xffffff : h === 0 ? hi : h === 1 ? lo : base, p = ((x + y) >> 1) * 32 + 16 + x - y; out[p] = out[p - 1] = ABGR(c); } return Atlas.addRaw(name, { W: 32, H: 16, out, ax: 16, ay: 0 }); };
  for (const [k, base, hi, lo, foam] of [['sea', 0x3a94c6, 0x66bce0, 0x2f7fb4, 0], ['flood', 0x5a98a8, 0x8cc4cc, 0x4a8290, 1], ['crest', 0x9ad8f0, 0xe6f8ff, 0x6cc0e4, 26]]) Spr.surge.push([tile(k + '0', base, hi, lo, foam), tile(k + '1', base, hi, lo, foam)]);
};
/** Paint one tile's flood water; called in painter's order, so taller things rise out of it. */
function tsuTile(g, i, x, y, ox, oy, z) {
  const S = City.tsu, T0 = S.tiles.get(i); if (!T0) return;
  const since = S.front - T0.t; if (since < 0 || S.el < 0) return;
  if (T0.j && T0.j > Math.ceil(T0.reach * S.level)) return; // the furthest inland drains first
  const water = T0.j === 0, crest = since < CREST_W ? Math.sin(Math.PI * clamp((since + 0.6) / (CREST_W + 0.6), 0, 1)) : 0;
  const swell = Math.sin(S.el * 7 - T0.t * 0.8) * 0.6;
  const depth = (water ? T0.h * 0.1 + swell * 0.5 : T0.h * 0.28 + swell * 0.3) * S.level + crest * T0.h * 0.75;
  const lift = Math.round(clamp(depth * 0.95, 0, 30)) * z, px = Math.round(ox + (x - y) * 16 * z), base = Math.round(oy + (x + y) * 8 * z + (water ? WATER_Z * z : 0)), top = base - lift;
  const a = (water ? 0.6 : 0.7) * Math.min(1, S.level * 2.5) + crest * 0.3, W = 16 * z, Hh = 8 * z, old = g.globalAlpha;
  if (crest > 0.25 && lift > 2) { // only the wave front needs side walls
    g.globalAlpha = 1;
    g.fillStyle = `rgba(36,108,156,${a})`; g.beginPath(); g.moveTo(px - W, top + Hh); g.lineTo(px, top + 2 * Hh); g.lineTo(px, base + 2 * Hh); g.lineTo(px - W, base + Hh); g.fill();
    g.fillStyle = `rgba(22,76,118,${a})`; g.beginPath(); g.moveTo(px + W, top + Hh); g.lineTo(px, top + 2 * Hh); g.lineTo(px, base + 2 * Hh); g.lineTo(px + W, base + Hh); g.fill();
  }
  const edge = T0.j && T0.j >= Math.ceil(T0.reach * S.level), kind = crest > 0.55 || edge ? 2 : water ? 0 : 1;
  g.globalAlpha = kind === 2 ? Math.min(0.96, a + 0.1) : a;
  blit(g, Spr.surge[kind][((S.el * 5 + hash2(x, y)) | 0) & 1], px, top, z);
  if (crest > 0.4) { // the white lip, broken into pixels
    g.globalAlpha = 1; g.fillStyle = '#ffffff'; const tick = (S.el * 9) | 0, p1 = Math.max(1, Math.round(z));
    for (let k = 0; k < 5; k++) { const u = (hash2(i + k, tick + k) % 100) / 100, v = (hash2(tick + k, i) % 100) / 100; g.fillRect(Math.round(px + (u - v) * W), Math.round(top + (u + v) * Hh - crest * 3 * z), p1 * 3, p1); }
  }
  g.globalAlpha = old;
}
/** When zoomed far out the same flood is drawn flat over the map. */
function drawTsunamiFar(z, ox, oy) {
  const S = City.tsu, g = G2, n = S.w.n; g.setTransform(16 * z, 8 * z, -16 * z, 8 * z, ox, oy);
  for (const T0 of S.tiles.values()) {
    const since = S.front - T0.t; if (since < 0 || (T0.j && T0.j > Math.ceil(T0.reach * S.level))) continue;
    g.fillStyle = since < CREST_W ? 'rgba(255,255,255,.9)' : T0.j ? `rgba(80,165,200,${0.75 * S.level})` : `rgba(120,200,235,${0.25 * S.level})`;
    g.fillRect(T0.i % n, (T0.i / n) | 0, 1.05, 1.05);
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
}

/* ---------- strong impacts on water raise the sea ---------- */
function impactOnWater(w, x, y, power, radius, delay) {
  const hit = waterAt(w, x, y, radius);
  if (hit.frac <= 0.04) return false;
  emit('splash', hit.at[0] + 0.5, hit.at[1] + 0.5, 130, { up: 55, speed: 4.5, spread: 3 });
  return !!startTsunami(w, x, y, clamp(power * (0.55 + hit.frac), 0.15, 1), delay);
}
const detonate1 = detonate;
detonate = function (B, now) {
  const hit = waterAt(B.w, B.x, B.y, 6); // look before the crater changes the ground
  detonate1(B, now);
  flash(B.x, B.y, 40, '255,240,200', 1100, 0.35);
  emit('spark', B.x + 0.5, B.y + 0.5, 140, { up: 55, speed: 9, delay: 200 });
  emit('smoke', B.x + 0.5, B.y + 0.5, 50, { up: 22, speed: 2.5, spread: 6, delay: 1500 });
  if (hit.frac > 0.04) impactOnWater(B.w, B.x, B.y, 1, 6, 0.7);
};
const impact1 = impact;
impact = function (w, x, y, r) {
  const wet = waterAt(w, x, y, 3).frac > 0.04;
  impact1(w, x, y, r);
  flash(x, y, 16, '255,190,110', 700, 0.18); emit('spark', x + 0.5, y + 0.5, 60, { up: 45, speed: 6 });
  if (wet) impactOnWater(w, x, y, 0.55, 3, 0.3);
};
const quake0 = Disaster.quake;
Disaster.quake = function (w, x, y) {
  quake0(w, x, y);
  for (let k = 0; k < 16; k++) emit('dust', x + (Math.random() - 0.5) * 16, y + (Math.random() - 0.5) * 16, 2, { up: 8, delay: 1800 });
  if (w.inside(x, y) && w.water(y * w.n + x)) impactOnWater(w, x, y, 0.5, 4, 0.9); // a quake under the sea
};

/* ---------- per frame: tornado lightning, fires, particles and flashes ---------- */
function stormLightning(now, z, ox, oy) {
  const s = City.storm; if (!s || s.w !== City.w) return;
  if (now > FX.bolt && !City.paused) {
    FX.bolt = now + 1300 + Math.random() * 2200;
    const x = s.x + (Math.random() - 0.5) * 14, y = s.y + (Math.random() - 0.5) * 14;
    FX.bolts.push({ x, y, t: now, seed: (Math.random() * 1e6) | 0 }); flash(x, y, 10, '200,220,255', 300, REDUCED ? 0 : 0.14); Music.thunder();
  }
  if (!City.paused && Math.random() < 0.6) emit('dust', s.x, s.y, 1, { up: 26, speed: 4 });
  if (s.w.water((s.y | 0) * s.w.n + (s.x | 0)) && !City.paused) emit('splash', s.x, s.y, 6, { up: 30, speed: 3 }); // waterspout
}
function drawBolts(now, z, ox, oy) {
  const g = G2;
  for (let i = FX.bolts.length - 1; i >= 0; i--) {
    const b = FX.bolts[i], age = now - b.t; if (age > 220) { FX.bolts.splice(i, 1); continue; }
    if (age > 80 && age < 130) continue; // the double flicker
    let x = ox + (b.x - b.y) * 16 * z, y = oy + (b.x + b.y) * 8 * z; const R = rng(b.seed), pts = [[x, y]];
    for (let k = 0; k < 9; k++) { x += (R() - 0.5) * 30 * z; y -= (14 + R() * 10) * z; pts.push([x, y]); }
    for (const [wid, col] of [[5, 'rgba(150,190,255,.45)'], [2, '#ffffff']]) { g.strokeStyle = col; g.lineWidth = Math.max(1, wid * z * 0.6); g.beginPath(); g.moveTo(...pts[0]); for (const p of pts) g.lineTo(...p); g.stroke(); }
  }
}
const drawFx4 = drawFx;
drawFx = function (now, z, ox, oy) {
  const dt = Math.min(0.1, (now - FX.last) / 1000); FX.last = now;
  stepTsunami(now);
  if (City.tsu && z < 0.75) drawTsunamiFar(z, ox, oy);
  const fires = fireEffects(now, z, ox, oy, dt);
  drawFx4(now, z, ox, oy);
  stormLightning(now, z, ox, oy);
  drawParticles(now, z, ox, oy);
  drawBolts(now, z, ox, oy);
  drawFlashes(now, z, ox, oy);
  Music.loop('fire', City.paused || !fires ? 0 : Math.min(0.3, 0.08 + fires * 0.01) * (Math.random() < 0.08 ? 1.9 : 1), 1500, 'bandpass', false);
};
function clearFx() { City.tsu = null; FX.parts.length = FX.flashes.length = FX.bolts.length = FX.burning.length = 0; $('#tsu').hidden = true; for (const k in Music.loops) Music.loop(k, 0); }
const saveNow1 = saveNow;
saveNow = function () { if (City.tsu && City.tsu.w === City.w && City.tsu.el > 0) finishTsunami(City.tsu); return saveNow1(); }; // never save half a flood
const leaveCity1 = leaveCity;
leaveCity = async function (broken) { await leaveCity1(broken); clearFx(); City.storm = City.meteor = City.bomb = null; City.disasterUntil = 0; City.shake = 0; Music.setMood(false); Music.setWind(0); }; // the city kept drawing during the wipe
const startCity4 = startCity;
startCity = function (w, fresh) { clearFx(); startCity4(w, fresh); };

{
  const card = id => DISASTERS.find(d => d[0] === id);
  card('atom')[3] += ' · on water: tsunami';
  card('meteor')[3] = 'A crater, fires and rubble · on water: tsunami';
}
const tsuEl = document.createElement('div'); tsuEl.id = 'tsu'; tsuEl.className = 'win'; tsuEl.hidden = true; $('#hud').append(tsuEl);
Object.assign(window.SimpleCity, { startTsunami, FX, emit });
