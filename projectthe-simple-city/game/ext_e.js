/* =====================================================================
   21. ATOMIC BOMB: countdown, flash, shockwave, crater, fire and fallout
   ===================================================================== */
const BOMB = { crater: 4.6, destroy: 9.5, damage: 14.5, blast: 19, countdown: 3000, wave: 1700, cloud: 6500 };
ICONS.atom = ['kk.kkk.kk', 'kGkGGGkGk', '.kGGGGGk.', '..kSSSk..', '.kSwssSk.', '.kSwsSSk.', '.kyyyyyk.', '.kSsssSk.', '..kSSSk..', '...kkk...'];
DISASTERS.unshift(['atom', 'Atomic Bomb', 'atom', '']);
CATS.find(c => c.id === 'dis').items.unshift({ k: 'disaster', t: 'atom' });

/* ---------- sounds: countdown beeps, air-raid siren and a rumbling blast ---------- */
Sound.tone = function (notes, type = 'square', vol = 0.04) {
  if (!this.on) return; try { this.ac = this.ac || new (window.AudioContext || window.webkitAudioContext)(); if (this.ac.state === 'suspended') this.ac.resume(); } catch { return; }
  let tt = this.ac.currentTime; for (const [f, d, f2] of notes) { const o = this.ac.createOscillator(), g = this.ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, tt); if (f2) o.frequency.linearRampToValueAtTime(f2, tt + d); g.gain.setValueAtTime(vol, tt); g.gain.exponentialRampToValueAtTime(0.001, tt + d); o.connect(g).connect(this.ac.destination); o.start(tt); o.stop(tt + d + 0.02); tt += d; }
};
Sound.blast = function (len = 3.2) {
  if (!this.on) return; try { this.ac = this.ac || new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  const ac = this.ac, n = Math.floor(ac.sampleRate * len), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0); let v = 0;
  for (let i = 0; i < n; i++) { v = (v + 0.035 * (Math.random() * 2 - 1)) / 1.015; d[i] = v * 4.5 * (1 - i / n) ** 2; }
  const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = buf; g.gain.value = 0.7; src.connect(g).connect(ac.destination); src.start();
};

/* ---------- the drop ---------- */
const abortBtn = document.createElement('button');
abortBtn.id = 'abort'; abortBtn.className = 'btn danger'; abortBtn.textContent = 'Abort strike (Esc)'; abortBtn.hidden = true; $('#hud').append(abortBtn);
function abortBomb() { if (!City.bomb || City.bomb.stage !== 'drop') return false; City.bomb = null; abortBtn.hidden = true; toast(t('toast.abort')); Sound.play('tick'); return true; }
abortBtn.addEventListener('click', abortBomb);
addEventListener('keydown', e => { if (e.key === 'Escape' && abortBomb()) e.stopImmediatePropagation(); }, true);
Disaster.atom = function (w, x, y) {
  if (City.bomb) return toast(t('toast.bomb2'), 'bad');
  City.bomb = { w, x, y, t0: performance.now(), r: -1, stage: 'drop', beep: 3 }; abortBtn.hidden = false;
  Sound.tone([[420, 0.5, 760], [760, 0.5, 420], [420, 0.5, 760]], 'sawtooth', 0.025);
};
function detonate(B, now) {
  B.stage = 'boom'; B.t1 = now; abortBtn.hidden = true; City.shake = 100; City.shakeAmp = 3.2; Sound.blast();
  B.w.rad.push({ x: B.x, y: B.y, r: BOMB.blast + 3, s: 255, k: 255 / (YEAR * 1.5) });
  City.cars = City.cars.filter(c => Math.hypot(c.x - B.x, c.y - B.y) > BOMB.damage); closeInspector();
  let dry = true; for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) if (B.w.inside(B.x + i, B.y + j) && (B.w.water((B.y + j) * B.w.n + B.x + i) || (B.w.terr[(B.y + j) * B.w.n + B.x + i] & 7) >= 4)) dry = false;
  if (dry) (B.w.meta.blasts || (B.w.meta.blasts = [])).push({ x: B.x, y: B.y }); // the big crater dish
}
/** Scorch one tile into a crater: 6 is the sunken floor, 7 the burnt rim. */
function makeCrater(w, x, y, type) {
  if (!w.inside(x, y)) return; const i = y * w.n + x, k = w.terr[i] & 7; if (w.water(i) || k === 4 || k === 5) return;
  w.terr[i] = (w.terr[i] & 0xc0) | type; w.craters.add(i); w.rubble.delete(i); w.cleared.add(i); w.touch(x, y);
}
function ignite(w, b) { if (!w.bt[b] || w.fl[b] & F.FIRE || DEFS[w.bt[b]].id === 'nuke') return; // reactors have their own meltdown logic
  w.fl[b] |= F.FIRE | F.ASH; w.aux[b] = -((Math.random() * 5) | 0); }
/** Fire jumps to a neighbouring building unless a fire station covers it (checked by the caller). */
function spreadFire(w, b) {
  const s = DEFS[w.bt[b]].s, x = w.bx[b] + ((Math.random() * (s + 4)) | 0) - 2, y = w.by[b] + ((Math.random() * (s + 4)) | 0) - 2;
  if (!w.inside(x, y)) return; const o = w.bid[y * w.n + x] - 1; if (o < 0 || o === b || w.fl[o] & F.FIRE || DEFS[w.bt[o]].id === 'nuke') return;
  w.fl[o] |= F.FIRE | (w.fl[b] & F.ASH); w.aux[o] = 0;
}
/** Everything the shockwave reaches between radius r0 and r1. */
function blastRing(w, cx, cy, r0, r1) {
  const R = Math.ceil(r1);
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
    const d = Math.hypot(i, j); if (d > r1 || d <= r0) continue; const x = cx + i, y = cy + j; if (!w.inside(x, y)) continue;
    const q = y * w.n + x, b = w.bid[q] - 1;
    if (d <= BOMB.crater) { if (b >= 0) w.remove(b); if (w.road[q]) w.delRoad(x, y); if (w.zone[q]) setZone(w, x, y, 0); makeCrater(w, x, y, d > BOMB.crater - 1.6 ? 7 : 6); }
    else if (d <= BOMB.destroy) { if (b >= 0) wreck(w, x, y, 1, 1); else if (w.road[q]) { if (Math.random() < 0.45) { w.delRoad(x, y); makeRubble(w, x, y); } } else { if ((w.terr[q] & 0x38) !== 0x38) w.clearDeco(x, y); if (Math.random() < 0.3) makeRubble(w, x, y); } }
    else if (d <= BOMB.damage) { if (b >= 0) { if (Math.random() < 0.25) wreck(w, x, y, 1, 0); else ignite(w, b); } else if (!w.road[q] && (w.terr[q] & 0x38) !== 0x38 && Math.random() < 0.55) w.clearDeco(x, y); }
    else if (b >= 0 && Math.random() < 0.12) ignite(w, b);
  }
}
function finishBlast(B) { if (B.r < BOMB.blast) { blastRing(B.w, B.x, B.y, B.r, BOMB.blast); B.r = BOMB.blast; } if (!B.done) { B.done = true; after(B.w); toast(t('toast.boom'), 'bad', B.x, B.y); } }
function stepBomb(now) {
  const B = City.bomb; if (!B) return; if (B.w !== City.w) { City.bomb = null; abortBtn.hidden = true; return; }
  if (B.stage === 'drop') {
    const left = 3 - Math.floor((now - B.t0) / 1000); if (left < B.beep && left > 0) { B.beep = left; Sound.tone([[left === 1 ? 1320 : 990, 0.12]]); }
    if (now - B.t0 >= BOMB.countdown) detonate(B, now); return;
  }
  const tw = now - B.t1, tt = clamp(tw / BOMB.wave, 0, 1), R = BOMB.blast * (1 - (1 - tt) ** 2);
  if (tt < 1 && R > B.r) { blastRing(B.w, B.x, B.y, B.r, R); B.r = R; } else if (tt >= 1) finishBlast(B);
  if (tw > BOMB.cloud) { City.bomb = null; City.shakeAmp = 1; }
}
/* ---------- what it looks like ---------- */
function waveRing(ox, oy, z, x, y, r, c, th) {
  const g = G2, N = Math.min(640, Math.max(48, (r * 26 * Math.min(2, z)) | 0)), p = Math.max(1, Math.round(z * th)); g.fillStyle = c;
  for (let k = 0; k < N; k++) { const a = (k / N) * Math.PI * 2, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; g.fillRect(Math.round(ox + (X - Y) * 16 * z - p), Math.round(oy + (X + Y) * 8 * z - p / 2), p * 2, p); }
}
function mushroom(cx, cy, z, tw) {
  const g = G2, t = tw / BOMB.cloud; if (t >= 1) return;
  const rise = 1 - (1 - clamp(tw / 2600, 0, 1)) ** 2, s = Math.max(1, z), top = rise * 130 * s, fade = t > 0.65 ? 1 - (t - 0.65) / 0.35 : 1;
  const kind = tw < 700 ? 'fire' : tw < 2100 ? 'ember' : 'dark', core = tw < 1600 ? 'fire' : 'ember';
  const puff = (k, x, y, scale, f = 1) => blit(g, Spr.puff[k][f], Math.round(x), Math.round(y), s * scale);
  g.globalAlpha = fade;
  for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2, R = (8 + 34 * clamp(tw / 900, 0, 1)) * s; puff(tw < 900 ? 'ember' : 'dust', cx + Math.cos(a) * R, cy + Math.sin(a) * R * 0.45, 1.5); } // base surge
  for (let k = 0; k < 14; k++) { const u = k / 14, wob = Math.sin(tw / 130 + k * 1.7) * 2.5 * s; puff(u < 0.25 ? core : kind === 'fire' ? 'ember' : 'dark', cx + wob, cy - top * u, 1.9 - u * 0.5, 2); } // stem
  const capR = (14 + 36 * rise) * s;
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2 + tw / 2400; puff(kind, cx + Math.cos(a) * capR, cy - top + Math.sin(a) * capR * 0.36, 2.3, 2); }
  for (let k = 0; k < 9; k++) { const a = k * 2.4 + tw / 1700, R = capR * 0.55 * ((k % 3) / 3 + 0.3); puff(k < 4 ? kind : core, cx + Math.cos(a) * R, cy - top - (8 + (k % 4) * 5) * s + Math.sin(a) * R * 0.3, 2.7, 2); }
  g.globalAlpha = 1;
}
function drawBomb(now, z, ox, oy) {
  const B = City.bomb; if (!B || B.w !== City.w) return; const g = G2, d = View.dpr, cx = ox + (B.x - B.y) * 16 * z, cy = oy + (B.x + B.y + 1) * 8 * z, X = B.x + 0.5, Y = B.y + 0.5;
  if (B.stage === 'drop') {
    const tt = clamp((now - B.t0) / BOMB.countdown, 0, 1), blink = ((now / 160) | 0) % 2;
    ring(ox, oy, z, X, Y, BOMB.crater, blink ? '#ffffff' : '#e0392b'); ring(ox, oy, z, X, Y, BOMB.blast, '#e0392b');
    const sr = (3 + 16 * tt) * Math.max(1, z); g.fillStyle = `rgba(0,0,0,${0.15 + 0.4 * tt})`; g.beginPath(); g.ellipse(cx, cy, sr, sr / 2, 0, 0, Math.PI * 2); g.fill();
    const sp = Spr.bomb, k = Math.max(2, Math.round(z * 1.5)), fall = (1 - tt * tt) * View.H * 0.72;
    g.drawImage(Atlas.day[0], sp.x, sp.y, sp.w, sp.h, Math.round(cx - (sp.w * k) / 2 + Math.sin(now / 90) * z), Math.round(cy - fall - sp.h * k), sp.w * k, sp.h * k);
    pixelText(g, String(Math.max(1, 3 - Math.floor((now - B.t0) / 1000))), View.W / 2, View.H * 0.3, 96 * d, blink ? '#ffffff' : '#ffd23a');
    pixelText(g, t('px.bomb'), View.W / 2, View.H * 0.3 + 62 * d, 28 * d, '#ff9a8b'); return;
  }
  const tw = now - B.t1;
  if (tw < BOMB.wave + 500) {
    const a = 1 - clamp((tw - BOMB.wave * 0.75) / (BOMB.wave * 0.25 + 500), 0, 1), r = Math.max(0.5, B.r);
    g.globalAlpha = a; waveRing(ox, oy, z, X, Y, r, '#fff8d8', 4); waveRing(ox, oy, z, X, Y, r * 0.9, '#ffb03a', 3); waveRing(ox, oy, z, X, Y, r * 0.78, '#e8501f', 2);
    for (let k = 0; k < 40; k++) { const q = (k / 40) * Math.PI * 2 + 0.3, px = X + Math.cos(q) * r, py = Y + Math.sin(q) * r; blit(g, Spr.puff.dust[2 + (k % 3)], Math.round(ox + (px - py) * 16 * z), Math.round(oy + (px + py) * 8 * z - 3 * z), Math.max(1, z) * 1.3); }
    g.globalAlpha = 1;
  }
  mushroom(cx, cy, z, tw);
  if (tw < 1100) { const f = tw < 140 ? 1 : 1 - (tw - 140) / 960; g.globalAlpha = REDUCED ? f * 0.3 : f * f; g.fillStyle = tw < 320 ? '#ffffff' : '#ffc46a'; g.fillRect(0, 0, View.W, View.H); g.globalAlpha = 1; }
}
const drawFx2 = drawFx;
drawFx = function (now, z, ox, oy) { drawFx2(now, z, ox, oy); stepBomb(now); drawBomb(now, z, ox, oy); };
const saveNow0 = saveNow;
saveNow = function () { if (City.bomb && City.bomb.stage === 'boom' && City.bomb.w === City.w) finishBlast(City.bomb); return saveNow0(); }; // never save half a blast

/* ---------- recovery ---------- */
const deconCost = w => Math.round(w.rad.reduce((s, z) => s + Math.PI * z.r * z.r * (z.s / 255) * 5, 0) / 10) * 10;
function decontaminate(w) {
  if (!w.rad.length) return toast(t('toast.norad')); const c = w.sandbox ? 0 : deconCost(w); if (!canPay(c)) return toast(`Decontamination costs ${money(c)}`, 'bad');
  w.rad = []; pay(c); City.dirty = true; w.fieldDirty = true; for (const k of City.chunks.values()) k.dirty = true; toast(c ? t('toast.decon', ' ' + money(c)) : t('toast.decon', '')); Sound.play('level');
}
const startCity2 = startCity;
startCity = function (w, fresh) { City.bomb = null; City.shakeAmp = 1; abortBtn.hidden = true; startCity2(w, fresh); };
Object.assign(window.SimpleCity, { Sky, BOMB, decontaminate, clearRubbleAll, growthTick, siteState });
