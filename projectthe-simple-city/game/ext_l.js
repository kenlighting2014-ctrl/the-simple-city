/* =====================================================================
   35. BACKGROUND MUSIC: real streamed tracks, no synthesized piano
   Public-domain / freely licensed recordings hosted on Wikimedia Commons
   (upload.wikimedia.org sends Access-Control-Allow-Origin: *).
   Each track lists an Ogg Vorbis source first and an MP3 transcode as a
   fallback for Safari. Errors skip to the next source, then the next
   track. Day and night playlists crossfade when the sky changes.
   ===================================================================== */
const U = 'https://upload.wikimedia.org/wikipedia/commons';
const TR = h => `${U}/${h}`;
const MP3 = (hash, name) => `${U}/transcoded/${hash}/${encodeURIComponent(name)}.mp3`;
const MUSIC = {
  day: [
    { t: 'Mozart — Sonata K.331, III. Allegro (Turkish March)', o: TR('b/bf/Mozart_-_Piano_Sonata_No._11_in_A_major_-_III._Allegro_%28Turkish_March%29.ogg'), m: MP3('b/bf', 'Mozart_-_Piano_Sonata_No._11_in_A_major_-_III._Allegro_(Turkish_March).ogg') },
    { t: 'Mozart — Sonata K.331, theme', o: TR('d/de/Piano_Sonata_No._11%2C_Tema.ogg'), m: MP3('d/de', 'Piano_Sonata_No._11,_Tema.ogg') },
    { t: 'Beethoven — Moonlight Sonata, II. Allegretto', o: TR('4/47/Beethoven_Moonlight_2nd_movement.ogg'), m: MP3('4/47', 'Beethoven_Moonlight_2nd_movement.ogg') },
    { t: 'Debussy — Arabesque No. 1', o: TR('0/0f/Claude_Debussy_-_Premi%C3%A8re_Arabesque_-_Patrizia_Prati.ogg'), m: MP3('0/0f', 'Claude_Debussy_-_Première_Arabesque_-_Patrizia_Prati.ogg') },
    { t: 'Scott Joplin — Maple Leaf Rag', o: TR('f/fe/Maple_Leaf_Rag.ogg'), m: MP3('f/fe', 'Maple_Leaf_Rag.ogg') }
  ],
  night: [
    { t: 'Beethoven — Moonlight Sonata, I. Adagio sostenuto', o: TR('e/eb/Beethoven_Moonlight_1st_movement.ogg'), m: MP3('e/eb', 'Beethoven_Moonlight_1st_movement.ogg') },
    { t: 'Beethoven — Moonlight Sonata (piano transcription)', o: TR('d/d0/Moonlight_Sonata.ogg'), m: MP3('d/d0', 'Moonlight_Sonata.ogg') },
    { t: 'Chopin — Nocturne Op. 9 No. 2', o: TR('c/ca/Chopin.Nocturne.Es-Dur.opus.9.2.ogg'), m: MP3('c/ca', 'Chopin.Nocturne.Es-Dur.opus.9.2.ogg') },
    { t: 'Debussy — Clair de Lune', o: TR('6/67/Clair_de_Lune_by_Claude_Debussy_%281905%2C_piano_solo%29.opus'), m: TR('6/67/Clair_de_Lune_by_Claude_Debussy_%281905%2C_piano_solo%29.opus') + '.mp3' },
    { t: 'Debussy — Arabesque No. 2', o: TR('8/89/Claude_Debussy_-_Deuxi%C3%A8me_Arabesque_-_Patrizia_Prati.ogg'), m: MP3('8/89', 'Claude_Debussy_-_Deuxième_Arabesque_-_Patrizia_Prati.ogg') }
  ]
};
Object.assign(Music, {
  els: null, vols: [0, 0], targets: [0, 0], lists: MUSIC, idx: { day: 0, night: 0 }, active: 0, want: 'auto', // auto follows the sky
  track: null, playlistName: 'day', online: true, ramp: null,

  /** Build the two streaming elements once audio is allowed. */
  start() {
    if (this.els) return;
    if (!Sound.on) return;
    const mk = () => { const a = new Audio(); a.preload = 'auto'; a.crossOrigin = 'anonymous'; return a; };
    this.els = [mk(), mk()];
    for (const [k, el] of this.els.entries()) {
      el.addEventListener('ended', () => this.next(1));
      el.addEventListener('error', () => this.skipSource(k));
    }
    this.ramp = setInterval(() => { if (isFinite(this.targets[0]) && isFinite(this.targets[1])) this.rampVols(); }, 120);
    this.setPlaylist(this.want === 'auto' ? (Sky.phase === 2 ? 'night' : 'day') : this.want, true);
  },
  current() { return this.lists[this.playlistName][this.idx[this.playlistName]]; },
  /** Load track i of the given playlist into element k. */
  load(k, name, i) {
    const tr = this.lists[name][i]; if (!tr) return;
    const el = this.els[k]; el.src = ''; el.dataset.si = 0; el.dataset.name = name; el.dataset.i = i;
    el.src = tr.o; el.load();
    el.dataset.mp3 = tr.m;
    this.track = tr.t; this.playlistName = name; this.idx[name] = i;
    if (!$('#settings').hidden) drawSettings();
  },
  /** If the Ogg source failed, try the MP3 transcode, else the next track. */
  skipSource(k) {
    const el = this.els[k], tr = this.lists[el.dataset.name]?.[+el.dataset.i]; if (!tr) return;
    const si = +el.dataset.si;
    if (si === 0 && tr.m && tr.m !== el.src) { el.dataset.si = 1; el.src = tr.m; el.load(); this.online = true; return; }
    this.online = false; this.next(1, k);
  },
  next(step, k = this.active) {
    const name = this.playlistName, list = this.lists[name];
    const i = (this.idx[name] + step + list.length) % list.length;
    this.load(k, name, i); this.play(k);
  },
  prev() { this.next(-1); },
  /** Start element k with a fade in, crossfading the other out. */
  play(k, fade = 2.5) {
    const el = this.els[k], other = 1 - k;
    this.active = k;
    el.volume = 0;
    const tryPlay = () => el.play().then(() => {
      // watchdog: if nothing actually decoded/played in 6s, the source is bad — skip it
      clearTimeout(this.wd);
      this.wd = setTimeout(() => { if (el.currentTime === 0 && !el.paused) { this.online = false; this.next(1, k); } }, 6000);
    }).catch(() => {
      // autoplay blocked (no gesture yet): retry on the next interaction
      const retry = () => { el.play().catch(() => this.skipSource(k)); removeEventListener('pointerdown', retry); removeEventListener('keydown', retry); };
      addEventListener('pointerdown', retry, { once: false }); addEventListener('keydown', retry, { once: false });
    });
    tryPlay();
    this.targets[k] = 1; this.targets[other] = 0;
    this.els[other].pause();
  },
  /** Switch playlists, crossfading. */
  setPlaylist(name, instant = false) {
    if (!this.els) { this.want = name; return; }
    if (name === this.playlistName && !instant) return;
    const k = 1 - this.active;
    this.load(k, name, 0);
    if (instant) { this.targets[this.active] = 0; this.els[this.active].pause(); this.active = k; this.els[k].volume = 1; this.els[k].play().catch(() => {}); this.targets[k] = 1; }
    else this.play(k);
  },
  rampVols() {
    if (!this.els) return;
    let base = (Sound.on ? Sound.vol : 0) * (Sound.musicVol || 0.55);
    if (!isFinite(base) || base < 0) base = 0; if (base > 1) base = 1;
    for (let k = 0; k < 2; k++) {
      const cur = this.vols[k], tgt = this.targets[k] * base;
      const nv = Math.abs(tgt - cur) < 0.02 ? tgt : cur + (tgt - cur) * 0.12;
      this.vols[k] = nv; if (isFinite(nv)) this.els[k].volume = clamp(nv, 0, 1);
    }
  },
  duck(f) { this.duckLevel = f; for (let k = 0; k < 2; k++) this.targets[k] *= f; }, // disasters: fade music, keep SFX
  unduck() { if (this.duckLevel !== undefined && this.duckLevel !== 1) { for (let k = 0; k < 2; k++) this.targets[k] /= this.duckLevel; this.duckLevel = 1; } }
});
/* ---------- replace the synth piano pieces with the real tracks ---------- */
const ensure1 = Music.ensure;
Music.ensure = function () { const ac = ensure1.call(this); if (ac && Sound.on) { this.start(); } return ac; };
Music.syncVol = function () {
  if (!this.master || !this.ac) return;
  const t = this.ac.currentTime, v = Sound.on ? Sound.vol : 0;
  this.master.gain.setTargetAtTime(v, t, 0.08);
  if (this.sfxBus) this.sfxBus.gain.setTargetAtTime(v * 0.9 * Sound.sfxVol, t, 0.08);
  if (this.windGain) this.windGain.gain.setTargetAtTime(this.windGain.gain.value > 0.001 ? 0.45 * Sound.sfxVol : 0.0001, t, 0.2);
  this.rampVols();
};
/* The disaster climax ducks the real music instead of replacing it with synth pads. */
const setMood1 = Music.setMood;
Music.setMood = function (intense) {
  if (this.chillBus) {
    const t = this.ac.currentTime;
    this.chillBus.gain.setTargetAtTime(intense ? 0.0001 : 0.24 * (Sound.on ? Sound.vol : 0), t, intense ? 0.6 : 1.6);
    this.tenseBus.gain.setTargetAtTime(0.0001, t, 0.4);
  }
  if (intense) this.duck(0.18); else this.unduck();
};
/* follow the sky so dusk/night glide into the night playlist */
const stepCam2 = stepCam;
stepCam = function (now) {
  stepCam2(now);
  if (Music.els && Music.want === 'auto') Music.setPlaylist(Sky.phase === 2 ? 'night' : 'day');
};
const ensure0 = Music.ensure;
Music.ensure = function () { const ac = ensure0.call(this); if (ac && Sound.on) this.start(); return ac; };
Object.assign(window.SimpleCity, { MUSIC });
/* The old synth score scheduler must never run: real tracks play on the elements. */
Music.tick = function () {};
Music.duck = function (f) { if (this.duckLevel === f || this.duckLevel === undefined) { this.duckLevel = f; return; } for (let k = 0; k < 2; k++) this.targets[k] *= f / this.duckLevel; this.duckLevel = f; };
Music.unduck = function () { if (this.duckLevel && this.duckLevel !== 1) { for (let k = 0; k < 2; k++) this.targets[k] /= this.duckLevel; this.duckLevel = 1; } };
