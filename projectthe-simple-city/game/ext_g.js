/* =====================================================================
   23. REMOVE MELTDOWN, ULTRA-REALISTIC BOMB & TORNADO, ADAPTIVE AUDIO
   ===================================================================== */

/* ---------- Remove Nuclear Meltdown from Disasters completely ---------- */
for (let i = DISASTERS.length - 1; i >= 0; i--) if (DISASTERS[i][0] === 'meltdown') DISASTERS.splice(i, 1);
delete Disaster.meltdown;
{
  const disCat = CATS.find(c => c.id === 'dis');
  if (disCat) disCat.items = disCat.items.filter(it => !(it.k === 'disaster' && it.t === 'meltdown'));
}
// Update Atomic Bomb & Tornado descriptions
{
  const ab = DISASTERS.find(d => d[0] === 'atom');
  
  const tr = DISASTERS.find(d => d[0] === 'tornado');
  
}

/* =====================================================================
   24. DYNAMIC PROCEDURAL WEB AUDIO ENGINE (Chill <-> Intense Disaster)
   ===================================================================== */
const Music = {
  ac: null, master: null, chillBus: null, tenseBus: null, sfxBus: null,
  windNode: null, windGain: null, windFilter: null,
  started: false, step: 0, timer: null, mode: 'chill',
  CHILL_CHORDS: [
    [261.63, 329.63, 392.0, 493.88], // Cmaj7
    [220.0, 261.63, 329.63, 392.0],  // Am7
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [196.0, 246.94, 293.66, 329.63]  // G6
  ],
  CHILL_MEL: [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 440.0, 523.25, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33, 392.0],
  TENSE_BASS: [73.42, 73.42, 87.31, 73.42, 98.0, 73.42, 82.41, 65.41], // D minor driving ostinato
  TENSE_ARP: [293.66, 349.23, 440.0, 466.16, 440.0, 349.23, 329.63, 293.66],

  ensure() {
    if (!Sound.on) return null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ac = Sound.ac = Sound.ac || new AC();
      if (this.ac.state === 'suspended') this.ac.resume();
      if (!this.master) {
        const ac = this.ac;
        this.master = ac.createGain();
        this.master.gain.value = Sound.on ? Sound.vol : 0;
        this.master.connect(ac.destination);

        this.chillBus = ac.createGain();
        this.chillBus.gain.value = 0.24;
        const lp = ac.createBiquadFilter();
        lp.type = 'lowpass'; lp.frequency.value = 1450;
        this.chillBus.connect(lp).connect(this.master);

        this.tenseBus = ac.createGain();
        this.tenseBus.gain.value = 0.0001;
        const lp2 = ac.createBiquadFilter();
        lp2.type = 'lowpass'; lp2.frequency.value = 2400;
        this.tenseBus.connect(lp2).connect(this.master);

        this.sfxBus = ac.createGain();
        this.sfxBus.gain.value = 0.85;
        this.sfxBus.connect(this.master);
      }
      if (!this.started) {
        this.started = true;
        this.timer = setInterval(() => this.tick(), 190);
      }
      return this.ac;
    } catch { return null; }
  },

  syncVol() {
    if (!this.master || !this.ac) return;
    const now = this.ac.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(Sound.on ? Sound.vol : 0, now, 0.06);
  },

  setMood(intense) {
    const target = intense ? 'tense' : 'chill';
    if (target === this.mode) return;
    this.mode = target;
    if (!this.ac || !this.chillBus) return;
    const now = this.ac.currentTime, dur = intense ? 0.55 : 1.4;
    this.chillBus.gain.cancelScheduledValues(now);
    this.tenseBus.gain.cancelScheduledValues(now);
    this.chillBus.gain.setTargetAtTime(intense ? 0.001 : 0.24, now, dur * 0.35);
    this.tenseBus.gain.setTargetAtTime(intense ? 0.32 : 0.0001, now, dur * 0.35);
  },

  note(bus, freq, dur, type = 'triangle', vol = 0.14, delay = 0) {
    const ac = this.ac; if (!ac || !bus) return;
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g).connect(bus); o.start(t); o.stop(t + dur + 0.04);
  },

  tick() {
    if (!this.ac || this.ac.state !== 'running' || !Sound.on || Sound.vol <= 0.01 || document.hidden) return;
    const s = this.step++;
    // Chill ambient layer: warm chord every 16 steps + gentle retro pluck
    if (s % 16 === 0) {
      const ch = this.CHILL_CHORDS[((s / 16) | 0) % this.CHILL_CHORDS.length];
      for (const f of ch) this.note(this.chillBus, f * 0.5, 3.0, 'triangle', 0.08);
      this.note(this.chillBus, ch[0] * 0.25, 2.8, 'sine', 0.12);
    }
    if (s % 4 === 0 && (s % 16 !== 12)) {
      const f = this.CHILL_MEL[((s / 4) | 0) % this.CHILL_MEL.length];
      this.note(this.chillBus, f, 0.55, 'triangle', 0.09);
    }
    // Intense climax disaster layer: driving minor ostinato + urgent arpeggios + percussion
    if (this.mode === 'tense') {
      const b = this.TENSE_BASS[s % this.TENSE_BASS.length];
      this.note(this.tenseBus, b, 0.18, 'sawtooth', 0.17);
      if (s % 2 === 0) this.note(this.tenseBus, this.TENSE_ARP[((s / 2) | 0) % this.TENSE_ARP.length], 0.16, 'square', 0.08);
      if (s % 8 === 0) this.note(this.tenseBus, 55, 1.4, 'sine', 0.22); // tense sub-drone
      if (s % 4 === 0 || s % 8 === 6) this.drum(s % 4 === 0);
    }
  },

  drum(kick) {
    const ac = this.ac; if (!ac || !this.tenseBus) return;
    const t = ac.currentTime;
    if (kick) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(115, t); o.frequency.exponentialRampToValueAtTime(34, t + 0.14);
      g.gain.setValueAtTime(0.28, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      o.connect(g).connect(this.tenseBus); o.start(t); o.stop(t + 0.18);
    } else {
      const n = Math.floor(ac.sampleRate * 0.07), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      src.buffer = buf; f.type = 'highpass'; f.frequency.value = 1800; g.gain.value = 0.14;
      src.connect(f).connect(g).connect(this.tenseBus); src.start(t);
    }
  },

  /* --- Realistic Procedural Disaster SFX --- */
  siren(cycles = 2) {
    const ac = this.ensure(); if (!ac || !this.sfxBus) return;
    let t = ac.currentTime;
    for (let k = 0; k < cycles; k++) {
      for (const det of [0, 7]) {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sawtooth'; o.detune.value = det;
        o.frequency.setValueAtTime(390, t);
        o.frequency.linearRampToValueAtTime(840, t + 0.7);
        o.frequency.linearRampToValueAtTime(380, t + 1.4);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.06, t + 0.15);
        g.gain.setValueAtTime(0.055, t + 1.2);
        g.gain.exponentialRampToValueAtTime(0.001, t + 1.42);
        const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1600;
        o.connect(lp).connect(g).connect(this.sfxBus);
        o.start(t); o.stop(t + 1.45);
      }
      t += 1.42;
    }
  },

  nukeBlast() {
    const ac = this.ensure(); if (!ac || !this.sfxBus) return;
    const t = ac.currentTime;
    // 1. Massive sub-bass impact punch
    const sub = ac.createOscillator(), sg = ac.createGain();
    sub.type = 'sine'; sub.frequency.setValueAtTime(95, t); sub.frequency.exponentialRampToValueAtTime(22, t + 1.8);
    sg.gain.setValueAtTime(0.8, t); sg.gain.exponentialRampToValueAtTime(0.001, t + 2.2);
    sub.connect(sg).connect(this.sfxBus); sub.start(t); sub.stop(t + 2.3);
    // 2. Sharp supersonic shockwave crack
    const n1 = Math.floor(ac.sampleRate * 0.45), b1 = ac.createBuffer(1, n1, ac.sampleRate), d1 = b1.getChannelData(0);
    for (let i = 0; i < n1; i++) d1[i] = (Math.random() * 2 - 1) * (1 - i / n1) ** 2.6;
    const s1 = ac.createBufferSource(), g1 = ac.createGain();
    s1.buffer = b1; g1.gain.value = 0.7; s1.connect(g1).connect(this.sfxBus); s1.start(t);
    // 3. Long rolling low-pass shockwave & roaring fallout rumble (5.5s)
    const len = 5.5, n2 = Math.floor(ac.sampleRate * len), b2 = ac.createBuffer(1, n2, ac.sampleRate), d2 = b2.getChannelData(0);
    let v = 0;
    for (let i = 0; i < n2; i++) { v = (v + 0.04 * (Math.random() * 2 - 1)) / 1.012; const env = Math.min(1, i / (ac.sampleRate * 0.15)) * (1 - i / n2) ** 1.65; d2[i] = v * 6.5 * env; }
    const s2 = ac.createBufferSource(), lp = ac.createBiquadFilter(), g2 = ac.createGain();
    s2.buffer = b2; lp.type = 'lowpass'; lp.frequency.setValueAtTime(950, t); lp.frequency.exponentialRampToValueAtTime(110, t + len);
    g2.gain.value = 0.9; s2.connect(lp).connect(g2).connect(this.sfxBus); s2.start(t + 0.06);
  },

  quakeSfx() {
    const ac = this.ensure(); if (!ac || !this.sfxBus) return;
    const t = ac.currentTime, len = 3.6, n = Math.floor(ac.sampleRate * len), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    let v = 0;
    for (let i = 0; i < n; i++) { v = (v + 0.06 * (Math.random() * 2 - 1)) / 1.02; const pulse = 0.65 + 0.35 * Math.sin(i / 1800); d[i] = v * 6 * pulse * (1 - i / n) ** 1.3; }
    const src = ac.createBufferSource(), lp = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = buf; lp.type = 'lowpass'; lp.frequency.value = 180; g.gain.value = 0.85;
    src.connect(lp).connect(g).connect(this.sfxBus); src.start(t);
  },

  fireSfx() {
    const ac = this.ensure(); if (!ac || !this.sfxBus) return;
    const t = ac.currentTime, len = 2.2, n = Math.floor(ac.sampleRate * len), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) { const pop = Math.random() < 0.012 ? 1.8 : 0.25; d[i] = (Math.random() * 2 - 1) * pop * (1 - i / n); }
    const src = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = 1200; bp.Q.value = 0.8; g.gain.value = 0.35;
    src.connect(bp).connect(g).connect(this.sfxBus); src.start(t);
  },

  meteorSfx() {
    const ac = this.ensure(); if (!ac || !this.sfxBus) return;
    const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(1150, t); o.frequency.exponentialRampToValueAtTime(160, t + 1.25);
    g.gain.setValueAtTime(0.01, t); g.gain.linearRampToValueAtTime(0.14, t + 0.9); g.gain.exponentialRampToValueAtTime(0.001, t + 1.3);
    o.connect(g).connect(this.sfxBus); o.start(t); o.stop(t + 1.32);
  },

  setWind(level) {
    const ac = this.ac;
    if (level <= 0.01) {
      if (this.windGain && ac) this.windGain.gain.setTargetAtTime(0.0001, ac.currentTime, 0.25);
      return;
    }
    if (!this.ensure() || !this.sfxBus) return;
    if (!this.windNode) {
      const len = 3, n = Math.floor(this.ac.sampleRate * len), buf = this.ac.createBuffer(1, n, this.ac.sampleRate), d = buf.getChannelData(0);
      let v = 0; for (let i = 0; i < n; i++) { v = (v + 0.04 * (Math.random() * 2 - 1)) / 1.015; d[i] = v * 3.5; }
      const src = this.ac.createBufferSource(); src.buffer = buf; src.loop = true;
      const bp = this.ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 340; bp.Q.value = 2.4;
      const g = this.ac.createGain(); g.gain.value = 0.0001;
      src.connect(bp).connect(g).connect(this.sfxBus); src.start();
      this.windNode = src; this.windFilter = bp; this.windGain = g;
    }
    const now = this.ac.currentTime;
    this.windFilter.frequency.setTargetAtTime(260 + Math.sin(now * 3.1) * 140 + level * 120, now, 0.12);
    this.windGain.gain.setTargetAtTime(0.45 * level, now, 0.18);
  }
};

// Unlock Web Audio cleanly on first user interaction
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, () => Music.ensure(), { once: true, capture: true });

// Wire volume slider inside City Menu
$('#menu').addEventListener('input', e => { if (e.target.id === 'volRange') Sound.setVol(e.target.value / 100); });

/* =====================================================================
   25. ULTRA-REALISTIC ATOMIC BOMB (Debris, Heat Glow, Cloud, Smoke)
   ===================================================================== */
Object.assign(BOMB, { crater: 5.2, destroy: 10.5, damage: 16, blast: 21, countdown: 3000, wave: 1900, cloud: 9500 });
City.debris = [];

function spawnDebris(x, y, count, speed, burning = 0.45) {
  const cols = ['#3b2f28', '#6b5a4d', '#8e7f70', '#c9432f', '#ff8a1f', '#ffd23a'];
  for (let k = 0; k < count; k++) {
    const a = Math.random() * Math.PI * 2, sp = speed * (0.35 + Math.random() * 0.95);
    City.debris.push({
      x: x + (Math.random() - 0.5) * 1.4, y: y + (Math.random() - 0.5) * 1.4, z: 2 + Math.random() * 8,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: 26 + Math.random() * 44,
      hot: Math.random() < burning, c: cols[(Math.random() * cols.length) | 0],
      sz: 1 + (Math.random() < 0.45 ? 1 : 0), t: performance.now(), life: 1300 + Math.random() * 1400
    });
  }
}
function drawDebris(now, z, ox, oy) {
  const L = City.debris; if (!L.length) return;
  if (L.length > 260) L.splice(0, L.length - 260);
  const g = G2;
  for (let i = L.length - 1; i >= 0; i--) {
    const p = L[i], dt = (now - p.t) / 1000;
    if (dt < 0) continue;
    if (now - p.t > p.life) { L.splice(i, 1); continue; }
    const x = p.x + p.vx * dt, y = p.y + p.vy * dt, h = Math.max(0, p.z + p.vz * dt - 32 * dt * dt);
    const px = Math.round(ox + (x - y) * 16 * z), py = Math.round(oy + (x + y) * 8 * z - h * z);
    const sz = Math.max(2, Math.round(p.sz * Math.max(1, z)));
    if (p.hot && h > 1) {
      g.fillStyle = dt < 0.5 ? '#fff3a0' : '#ff6b1f';
      g.fillRect(px - sz, py - sz, sz * 2, sz * 2);
      if (((now / 60 + i) | 0) % 3 === 0) { g.globalAlpha = 0.5; blit(g, Spr.puff.dark[1], px, py, Math.max(0.6, z * 0.55)); g.globalAlpha = 1; }
    } else {
      g.fillStyle = '#1c1816'; g.fillRect(px - 1, py - 1, sz + 2, sz + 2);
      g.fillStyle = p.c; g.fillRect(px, py, sz, sz);
    }
  }
}

// Upgrade Disaster triggers to activate intense climax music & realistic SFX
const Dis0 = { ...Disaster };
Disaster.fire = function (w, x, y) { Dis0.fire(w, x, y); City.disasterUntil = performance.now() + 8500; Music.fireSfx(); };
Disaster.quake = function (w, x, y) { Dis0.quake(w, x, y); City.disasterUntil = performance.now() + 6500; City.shakeAmp = 2.4; spawnDebris(x, y, 28, 3.5, 0.1); Music.quakeSfx(); };
Disaster.meteor = function (w, x, y) { Dis0.meteor(w, x, y); City.disasterUntil = performance.now() + 6000; Music.meteorSfx(); };
const impact0 = impact;
impact = function (w, x, y, r) { impact0(w, x, y, r); spawnDebris(x, y, 42, 6, 0.7); Music.nukeBlast(); };

Disaster.atom = function (w, x, y) {
  if (City.bomb) return toast('A bomb is already on its way', 'bad');
  City.bomb = { w, x, y, t0: performance.now(), r: -1, stage: 'drop', beep: 3 };
  abortBtn.hidden = false;
  City.disasterUntil = performance.now() + 14000;
  Music.siren(2);
};

const detonate0 = detonate;
detonate = function (B, now) {
  detonate0(B, now);
  City.shake = 140; City.shakeAmp = 4.2;
  City.disasterUntil = now + BOMB.cloud + 3000;
  Music.nukeBlast();
  spawnDebris(B.x, B.y, 85, 9.5, 0.65);
};

// Enhanced multi-stage realistic Mushroom Cloud + Heat Glow + Wilson Vapor Ring
mushroom = function (cx, cy, z, tw) {
  const g = G2, t = tw / BOMB.cloud; if (t >= 1) return;
  const rise = 1 - (1 - clamp(tw / 3400, 0, 1)) ** 2.2, s = Math.max(1, z), top = rise * 175 * s;
  const fade = t > 0.72 ? 1 - (t - 0.72) / 0.28 : 1;
  const kind = tw < 900 ? 'fire' : tw < 2900 ? 'ember' : 'dark', core = tw < 2200 ? 'fire' : tw < 4400 ? 'ember' : 'dark';
  const puff = (k, x, y, scale, f = 1) => blit(g, Spr.puff[k][Math.min(Spr.puff[k].length - 1, f)], Math.round(x), Math.round(y), s * scale);

  // Ground thermal heat glow under the cloud
  if (tw < 4500) {
    const ha = (1 - tw / 4500) * 0.55;
    const gr = g.createRadialGradient(cx, cy, 4 * s, cx, cy, (55 + rise * 70) * s);
    gr.addColorStop(0, `rgba(255,245,190,${ha})`);
    gr.addColorStop(0.45, `rgba(255,120,30,${ha * 0.75})`);
    gr.addColorStop(1, 'rgba(255,60,10,0)');
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(cx, cy, (75 + rise * 75) * s, (38 + rise * 38) * s, 0, 0, Math.PI * 2); g.fill();
  }

  g.globalAlpha = fade;
  // 1. Expanding ground base surge collar
  for (let k = 0; k < 24; k++) {
    const a = (k / 24) * Math.PI * 2 + tw / 3800, R = (14 + 54 * clamp(tw / 1600, 0, 1)) * s;
    puff(tw < 1100 ? 'ember' : k & 1 ? 'dust' : 'grey', cx + Math.cos(a) * R, cy + Math.sin(a) * R * 0.44, 1.85, 2);
  }
  // 2. Superheated turbulent rising fire/smoke stem
  for (let k = 0; k < 18; k++) {
    const u = k / 18, wob = Math.sin(tw / 110 + k * 1.4) * (3 + u * 4) * s;
    puff(u < 0.35 ? core : kind === 'fire' ? 'ember' : 'dark', cx + wob, cy - top * u, 2.3 - u * 0.55, 2);
  }
  // 3. White Wilson condensation vapor ring around the stem
  if (tw > 350 && tw < 4800) {
    const wa = Math.sin(clamp((tw - 350) / 4450, 0, 1) * Math.PI) * 0.75;
    g.globalAlpha = wa * fade;
    const wr = (28 + 38 * clamp((tw - 350) / 2600, 0, 1)) * s, wy = cy - top * 0.58;
    for (let k = 0; k < 20; k++) { const a = (k / 20) * Math.PI * 2; puff('steam', cx + Math.cos(a) * wr, wy + Math.sin(a) * wr * 0.32, 1.5, 1); }
    g.globalAlpha = fade;
  }
  // 4. Giant toroidal mushroom cap + boiling incandescent crown
  const capR = (20 + 54 * rise) * s;
  for (let k = 0; k < 22; k++) {
    const a = (k / 22) * Math.PI * 2 + tw / 2200;
    puff(kind, cx + Math.cos(a) * capR, cy - top + Math.sin(a) * capR * 0.34, 2.9, 2);
  }
  for (let k = 0; k < 14; k++) {
    const a = k * 2.1 + tw / 1500, R = capR * 0.58 * ((k % 3) / 3 + 0.25);
    puff(k < 5 ? kind : core, cx + Math.cos(a) * R, cy - top - (12 + (k % 5) * 6) * s + Math.sin(a) * R * 0.32, 3.2, 2);
  }
  if (tw < 1800) { // incandescent white-hot fireball core
    g.globalAlpha = (1 - tw / 1800) * 0.9;
    g.fillStyle = '#fff9d6';
    g.beginPath(); g.arc(cx, cy - top * 0.95, capR * 0.48, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;
};

// Lingering radiation smoke plumes over craters & fallout zones
function drawRadiationSmoke(now, z, ox, oy) {
  const w = City.w; if (!w || !w.rad.length || z < 0.5) return;
  const g = G2;
  for (const r of w.rad) {
    const cx = ox + (r.x - r.y) * 16 * z, cy = oy + (r.x + r.y) * 8 * z;
    if (cx < -300 || cx > View.W + 300 || cy < -300 || cy > View.H + 300) continue;
    g.globalAlpha = Math.min(0.55, r.s / 400);
    for (let k = 0; k < 6; k++) {
      const tt = ((now / 3600) + k / 6) % 1;
      const a = k * 1.15 + Math.sin(now / 1400 + k) * 0.4, dist = (1.5 + (k % 3) * 2.2);
      const wx = r.x + Math.cos(a) * dist, wy = r.y + Math.sin(a) * dist;
      const px = ox + (wx - wy) * 16 * z + tt * 14 * z, py = oy + (wx + wy) * 8 * z - tt * 34 * z;
      blit(g, Spr.puff[k & 1 ? 'grey' : 'dark'][Math.min(5, (tt * 6) | 0)], Math.round(px), Math.round(py), Math.max(0.9, z * (1.1 + tt * 0.7)));
    }
  }
  g.globalAlpha = 1;
}

/* =====================================================================
   26. BETTER REALISTIC TORNADO (Layered Funnel, Shadow, Debris Trail)
   ===================================================================== */
Disaster.tornado = function (w, x, y) {
  const a = Math.random() * 6.28;
  City.storm = {
    x, y, a, speed: 3.4, turn: 0, tt: 0, life: 14.5, last: performance.now(), w,
    trail: [], debris: Array.from({ length: 22 }, (_, i) => ({ ang: i * 0.6, r: 0.6 + (i % 5) * 0.55, h: (i * 5) % 42, sp: 5.5 + (i % 4) * 1.8, c: ['#6b5038', '#9a8470', '#4f8a3c', '#c9553b', '#3a3a3a'][i % 5] }))
  };
  City.disasterUntil = performance.now() + 15000;
  Music.siren(1);
  toast(t('toast.tornado'), 'bad', x, y);
};

stepDisasters = function (now) {
  const s = City.storm;
  if (s && s.w === City.w) {
    const dt = Math.min(0.1, (now - s.last) / 1000); s.last = now;
    if (!City.paused) {
      s.t += dt;
      // Erratic curved trajectory with occasional sudden gusts & direction swerves
      if (Math.random() < 0.08) s.turn = (Math.random() - 0.5) * 2.4;
      s.a += s.turn * dt + Math.sin(s.t * 2.3) * 0.6 * dt;
      s.speed = 2.6 + Math.sin(s.t * 1.7) * 1.2 + (Math.sin(s.t * 4.1) > 0.7 ? 1.1 : 0);
      s.x += Math.cos(s.a) * s.speed * dt;
      s.y += Math.sin(s.a) * s.speed * dt;
      const w = s.w, cx = s.x | 0, cy = s.y | 0;
      if (s.t % 0.15 < dt) { s.trail.push({ x: s.x, y: s.y, tt: now }); if (s.trail.length > 48) s.trail.shift(); }
      // Rip buildings & trees along its wake, hurling debris into the vortex
      for (let k = 0; k < 4; k++) {
        const tx = cx + ((Math.random() * 5) | 0) - 2, ty = cy + ((Math.random() * 5) | 0) - 2;
        if (!w.inside(tx, ty)) continue;
        const i = ty * w.n + tx, had = w.bid[i] || ((w.terr[i] >> 3) & 7);
        wreck(w, tx, ty, 0.45, 0.18);
        if (had && Math.random() < 0.45) spawnDebris(tx, ty, 3, 4.5, 0);
      }
      City.shake = Math.max(City.shake, 4); City.shakeAmp = Math.max(City.shakeAmp || 1, 0.8);
      if (s.t > s.life || !w.inside(cx, cy)) { City.storm = null; after(w); toast('The tornado dissipated.'); }
      else if (((s.t * 10) | 0) % 10 === 0) w.netDirty = true;
    }
  }
  const m = City.meteor;
  if (m && !m.done && now - m.t0 > m.dur) {
    m.done = true; impact(m.w, m.x, m.y, 4); City.shake = 48;
    setTimeout(() => { if (City.meteor === m) City.meteor = null; }, 900);
  }
};

drawDisasters = function (now, z, ox, oy) {
  const g = G2, s = City.storm;
  if (s && s.w === City.w) {
    const px = ox + (s.x - s.y) * 16 * z, py = oy + (s.x + s.y) * 8 * z, sc = Math.max(0.8, z);
    // 1. Scoured damage trail fading behind the tornado
    for (const tr of s.trail) {
      const a = 1 - clamp((now - tr.t) / 4500, 0, 1);
      if (a <= 0) continue;
      g.fillStyle = `rgba(54,42,30,${a * 0.32})`;
      g.beginPath(); g.ellipse(ox + (tr.x - tr.y) * 16 * z, oy + (tr.x + tr.y) * 8 * z, 18 * sc, 9 * sc, 0, 0, Math.PI * 2); g.fill();
    }
    // 2. Dynamic dark ground shadow
    g.fillStyle = 'rgba(12,18,24,0.48)';
    g.beginPath(); g.ellipse(px + 10 * sc, py + 4 * sc, 34 * sc, 16 * sc, 0, 0, Math.PI * 2); g.fill();
    // 3. Swirling ground dust & debris collar
    for (let k = 0; k < 10; k++) {
      const ang = now / 95 + (k / 10) * Math.PI * 2, r = (14 + (k % 3) * 6) * sc;
      blit(g, Spr.puff[k & 1 ? 'dust' : 'grey'][2 + (k % 3)], Math.round(px + Math.cos(ang) * r), Math.round(py + Math.sin(ang) * r * 0.42), sc * 1.15);
    }
    // 4. 18-layer tapered swirling funnel with dynamic S-curve sway
    const layers = 18;
    for (let k = 0; k < layers; k++) {
      const u = k / (layers - 1), h = u * 130 * sc;
      const bend = Math.sin(u * 3.4 - now / 220) * (7 + u * 18) * sc + Math.cos(s.a) * u * 14 * sc;
      const rx = (5 + u * u * 38 + Math.sin(now / 80 + k) * 2.5) * sc, ry = rx * 0.36;
      const shade = k < 5 ? 'rgba(98,90,82,0.72)' : k < 12 ? 'rgba(72,78,86,0.78)' : 'rgba(46,52,62,0.85)';
      g.fillStyle = shade;
      g.beginPath(); g.ellipse(px + bend, py - h, rx, ry, 0, 0, Math.PI * 2); g.fill();
      // Rotating vortex highlight bands
      const a = now / (70 - k * 2) + k * 0.9;
      g.fillStyle = 'rgba(185,198,210,0.42)';
      g.fillRect(Math.round(px + bend + Math.cos(a) * rx * 0.72 - 3 * sc), Math.round(py - h + Math.sin(a) * ry * 0.7), Math.max(3, 6 * sc), Math.max(2, 2 * sc));
    }
    // 5. Dark storm anvil cloud cap high above
    const capX = px + Math.cos(s.a) * 14 * sc, capY = py - 134 * sc;
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2 + now / 1200;
      blit(g, Spr.puff.dark[2 + (k % 3)], Math.round(capX + Math.cos(a) * 34 * sc), Math.round(capY + Math.sin(a) * 12 * sc), sc * 2.4);
    }
    // 6. Orbiting pixel debris chunks (roof tiles, splinters, leaves)
    for (const d of s.debris) {
      const a = d.ang + (now / 1000) * d.sp, u = ((d.h + now / 45) % 90) / 90;
      const rad = (8 + u * 34) * sc * d.r, bend = Math.sin(u * 3.4 - now / 220) * (7 + u * 18) * sc;
      const dx = Math.round(px + bend + Math.cos(a) * rad), dy = Math.round(py - u * 105 * sc + Math.sin(a) * rad * 0.35);
      const sz = Math.max(2, Math.round(2.5 * sc));
      g.fillStyle = '#1c1816'; g.fillRect(dx - 1, dy - 1, sz + 2, sz + 2);
      g.fillStyle = d.c; g.fillRect(dx, dy, sz, sz);
    }
  }
  const m = City.meteor;
  if (m && !m.done) {
    const f = clamp((now - m.t0) / m.dur, 0, 1), px = ox + (m.x - m.y) * 16 * z + (1 - f) * 320 * z, py = oy + (m.x + m.y) * 8 * z - (1 - f) * 520 * z;
    for (let k = 0; k < 6; k++) blit(g, Spr.puff.dark[Math.min(5, k + 1)], px + k * 18 * z, py - k * 30 * z, z * 1.5);
    blit(g, Spr.flame[((now / 90) | 0) % 3], px + 4 * z, py + 6 * z, z * 3.2);
    blit(g, Spr.deco[5][0], px, py, z * 1.7);
  }
};

/* ---------- Dynamic Music Crossfade Monitor (Runs every frame) ---------- */
function monitorDisasters(now) {
  if (mode !== 'city' || !City.w) { Music.setMood(false); Music.setWind(0); return; }
  const w = City.w;
  let fires = 0;
  if (now - (City.fireScan || 0) > 600) {
    City.fireScan = now;
    for (let b = 0; b < w.nb; b++) if (w.bt[b] && (w.fl[b] & F.FIRE)) { fires++; if (fires >= 2) break; }
    City.hasFires = fires > 0;
  }
  const intense = !!(City.bomb || City.storm || City.meteor || City.hasFires || now < (City.disasterUntil || 0));
  Music.setMood(intense);
  Music.setWind(City.storm && !City.paused ? 1 : 0);
}

const drawFx3 = drawFx;
drawFx = function (now, z, ox, oy) {
  drawFx3(now, z, ox, oy);
  drawRadiationSmoke(now, z, ox, oy);
  drawDebris(now, z, ox, oy);
  monitorDisasters(now);
};

// Also calm music when returning to lobby
const leaveCity0 = leaveCity;
leaveCity = async function (broken) { Music.setMood(false); Music.setWind(0); City.debris.length = 0; City.disasterUntil = 0; return leaveCity0(broken); };

Object.assign(window.SimpleCity, { Music, spawnDebris });
