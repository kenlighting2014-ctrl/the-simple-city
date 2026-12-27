
      'use strict';
      /* =====================================================================
   1. HELPERS
   ===================================================================== */
      const $ = (s) => document.querySelector(s);
      const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
      const lerp = (a, b, t) => a + (b - a) * t;
      const fmt = (n) => Math.round(n).toLocaleString('en-US');
      const money = (n) => (n < 0 ? '-$' : '$') + fmt(Math.abs(n));
      const short = (n) => {
        const a = Math.abs(n);
        return a >= 1e6 ? (n / 1e6).toFixed(a >= 1e7 ? 1 : 2) + 'M' : a >= 1e5 ? (n / 1e3).toFixed(0) + 'k' : fmt(n);
      };
      const compact = (n) => (n >= 1e4 ? (n / 1e3).toFixed(n >= 1e5 ? 0 : 1) + 'k' : fmt(n));
      const nextFrame = () => new Promise((r) => (document.hidden ? setTimeout(r, 0) : requestAnimationFrame(() => r())));
      const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

      /** Fast integer hash used for every "random but stable" decision on the map. */
      function hash2(x, y) {
        let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
        h = Math.imul(h ^ (h >>> 13), 1274126177);
        return (h ^ (h >>> 16)) >>> 0;
      }
      function rng(seed) {
        let a = seed | 0;
        return () => {
          a = (a + 0x6d2b79f5) | 0;
          let t = Math.imul(a ^ (a >>> 15), 1 | a);
          t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
      }

      /* Colours are plain 0xRRGGBB numbers; SH() shades, ABGR() packs for ImageData. */
      function SH(c, f) {
        const r = Math.min(255, ((c >> 16) & 255) * f) | 0,
          g = Math.min(255, ((c >> 8) & 255) * f) | 0,
          b = Math.min(255, (c & 255) * f) | 0;
        return (r << 16) | (g << 8) | b;
      }
      const ABGR = (c) => (0xff000000 | ((c & 255) << 16) | (c & 0xff00) | ((c >> 16) & 255)) >>> 0;
      const css = (c) => '#' + (c & 0xffffff).toString(16).padStart(6, '0');
      function mix(a, b, t) {
        return (
          ((lerp((a >> 16) & 255, (b >> 16) & 255, t) | 0) << 16) |
          ((lerp((a >> 8) & 255, (b >> 8) & 255, t) | 0) << 8) |
          (lerp(a & 255, b & 255, t) | 0)
        );
      }

      /* Isometric constants: one tile is a 32x16 diamond at 1x. */
      const TW = 16,
        TH = 8;
      const OCEAN = 0x2f6fa6;

      /* =====================================================================
   2. SOUND (tiny square-wave synth, no assets)
   ===================================================================== */
      const Sound = {
        on: localStorage.getItem('simplecity.sound') !== '0',
        vol: +(localStorage.getItem('simplecity.vol') ?? 0.65),
  musicVol: +(localStorage.getItem('simplecity.musicVol') ?? 0.55) || 0.55,
  sfxVol: +(localStorage.getItem('simplecity.sfxVol') ?? 0.8) || 0.8,
  setMusicVol(v) { this.musicVol = clamp(+v || 0, 0, 1); localStorage.setItem('simplecity.musicVol', String(this.musicVol)); if (typeof Music !== 'undefined') Music.syncVol(); },
  setSfxVol(v) { this.sfxVol = clamp(+v || 0, 0, 1); localStorage.setItem('simplecity.sfxVol', String(this.sfxVol)); if (typeof Music !== 'undefined') Music.syncVol(); },
        ac: null,
        play(name) {
          if (typeof Music !== 'undefined' && !Music.els) Music.ensure();
          if (!this.on || this.vol <= 0.01) return;
          try {
            this.ac = this.ac || new (window.AudioContext || window.webkitAudioContext)();
            if (this.ac.state === 'suspended') this.ac.resume();
          } catch {
            return;
          }
          const N = {
            tick: [[520, 0.03]],
            place: [
              [196, 0.04],
              [294, 0.05],
            ],
            road: [
              [150, 0.03],
              [180, 0.03],
            ],
            level: [
              [392, 0.05],
              [523, 0.05],
              [784, 0.09],
            ],
            bad: [
              [150, 0.07],
              [110, 0.1],
            ],
            doze: [
              [110, 0.05],
              [82, 0.08],
            ],
            enter: [
              [262, 0.06],
              [330, 0.06],
              [392, 0.06],
              [523, 0.12],
            ],
            alarm: [
              [660, 0.12],
              [440, 0.12],
              [660, 0.12],
              [440, 0.12],
            ],
          }[name];
          if (!N) return;
          let t = this.ac.currentTime;
          for (const [f, d] of N) {
            const o = this.ac.createOscillator(),
              g = this.ac.createGain();
            o.type = 'square';
            o.frequency.value = f;
            const v = Math.max(0.002, 0.045 * this.vol);
            g.gain.setValueAtTime(v, t);
            g.gain.exponentialRampToValueAtTime(0.0008, t + d);
            o.connect(g).connect(this.ac.destination);
            o.start(t);
            o.stop(t + d + 0.02);
            t += d;
          }
        },
        setVol(v) {
          this.vol = clamp(+v || 0, 0, 1);
          localStorage.setItem('simplecity.vol', String(this.vol));
          if (typeof Music !== 'undefined') Music.syncVol();
        },
        toggle() {
          this.on = !this.on;
          localStorage.setItem('simplecity.sound', this.on ? '1' : '0');
          if (typeof Music !== 'undefined') Music.syncVol();
          this.play('tick');
        },
      };

      /* =====================================================================
   3. SPRITE ENGINE
   Every sprite is modelled as small voxels and projected to 2:1 pixel art,
   then packed into one atlas (plus half- and quarter-size copies for LOD).
   ===================================================================== */
      class Vox {
        constructor(w, d, h, base = 0) {
          h = (h + 3) & ~3;
          this.w = w;
          this.d = d;
          this.h = h;
          this.base = base;
          this.g = new Uint32Array(w * d);
          const n = w * d * h;
          this.T = new Uint32Array(n);
          this.L = new Uint32Array(n);
          this.R = new Uint32Array(n);
          this.emits = [];
        }
        put(x, y, z, t, l, r) {
          if (x < 0 || y < 0 || z < 0 || x >= this.w || y >= this.d || z >= this.h) return;
          const i = (z * this.d + y) * this.w + x;
          this.T[i] = t;
          this.L[i] = l;
          this.R[i] = r;
        }
        dot(x, y, z, c) {
          this.put(x | 0, y | 0, z | 0, ABGR(c), ABGR(c), ABGR(SH(c, 0.8)));
        }
        /** Flat paint on the ground plane. */
        gnd(x, y, w, d, c) {
          for (let j = y; j < y + d; j++)
            for (let i = x; i < x + w; i++) {
              if (i < 0 || j < 0 || i >= this.w || j >= this.d) continue;
              const q = typeof c === 'function' ? c(i, j) : c;
              if (q) this.g[j * this.w + i] = ABGR(q);
            }
        }
        /** Solid box. o.top = roof colour, o.f(u,v,face,W,H) = wall texture, o.tf(i,j,w,d) = roof texture. */
        box(x, y, z, w, d, h, c, o = {}) {
          const tc = o.top ?? SH(c, 1.17),
            L0 = ABGR(c),
            R0 = ABGR(SH(c, 0.7)),
            T0 = ABGR(tc);
          for (let k = 0; k < h; k++)
            for (let j = 0; j < d; j++)
              for (let i = 0; i < w; i++) {
                let t = T0,
                  l = L0,
                  r = R0,
                  q;
                if (o.f) {
                  if (j === d - 1 && (q = o.f(i, k, 0, w, h))) l = glowPix(q, q);
                  if (i === w - 1 && (q = o.f(d - 1 - j, k, 1, d, h))) r = glowPix(q, SH(q, 0.7));
                }
                if (o.tf && k === h - 1 && (q = o.tf(i, j, w, d))) t = glowPix(q, q);
                this.put(x + i, y + j, z + k, t, l, r);
              }
        }
        /** Pitched roof. ax=0: ridge runs along x; ax=1: ridge runs along y. */
        gable(x, y, z, w, d, ax, c, wall, slope = 1) {
          const span = ax ? w : d,
            half = span / 2;
          for (let j = 0; j < d; j++)
            for (let i = 0; i < w; i++) {
              const p = ax ? i : j,
                hh = Math.ceil((half - Math.abs(p + 0.5 - half)) * slope),
                front = p + 0.5 > half;
              for (let k = 0; k < hh; k++) {
                const base = front ? (ax ? SH(c, 0.8) : c) : SH(c, ax ? 1.12 : 0.92),
                  sc = k & 1 ? base : SH(base, 0.92);
                let l = sc,
                  r = ax ? sc : SH(sc, 0.8);
                if (ax === 0 && i === w - 1) r = k >= hh - 1 ? SH(c, 0.66) : SH(wall, 0.74);
                if (ax === 1 && j === d - 1) l = k >= hh - 1 ? SH(c, 1.05) : wall;
                this.put(x + i, y + j, z + k, ABGR(sc), ABGR(l), ABGR(r));
              }
            }
        }
        /** Four-sided roof. */
        hip(x, y, z, w, d, c, slope = 1) {
          for (let j = 0; j < d; j++)
            for (let i = 0; i < w; i++) {
              const a = Math.min(i, w - 1 - i),
                b = Math.min(j, d - 1 - j),
                hh = Math.ceil((Math.min(a, b) + 1) * slope);
              const left = b <= a && j > d / 2,
                right = a < b && i > w / 2;
              for (let k = 0; k < hh; k++) {
                const s = SH(c, (left ? 1 : right ? 0.74 : 1.12) * (k & 1 ? 1 : 0.94));
                this.put(x + i, y + j, z + k, ABGR(s), ABGR(s), ABGR(s));
              }
            }
        }
        /** Round body with cylinder shading. rad may be a number or fn(k). */
        cyl(cx, cy, z, h, rad, c, o = {}) {
          for (let k = 0; k < h; k++) {
            const r = typeof rad === 'function' ? rad(k) : rad,
              R = Math.ceil(r);
            for (let j = -R; j <= R; j++)
              for (let i = -R; i <= R; i++) {
                const dx = i + 0.5,
                  dy = j + 0.5,
                  q = Math.hypot(dx, dy);
                if (q > r) continue;
                const s = Math.round((1.12 - (0.5 * ((dx - dy) / (r * 1.42) + 1)) / 2) * 8) / 8;
                const cc = o.f ? o.f(k, dx, dy) || c : c;
                const top =
                  k === h - 1 && o.top !== undefined ? (q < r - 1.2 ? o.top : SH(c, 1.15)) : SH(cc, k === h - 1 ? 1.12 : s);
                const side = glowPix(cc, SH(cc, s));
                this.put(Math.floor(cx + i), Math.floor(cy + j), z + k, ABGR(top), side, side);
              }
          }
        }
        /** Shaded ellipsoid; cols runs dark to light. */
        blob(cx, cy, cz, r, rz, cols) {
          for (let z = Math.floor(cz - rz); z <= cz + rz; z++)
            for (let y = Math.floor(cy - r); y <= cy + r; y++)
              for (let x = Math.floor(cx - r); x <= cx + r; x++) {
                const dx = (x + 0.5 - cx) / r,
                  dy = (y + 0.5 - cy) / r,
                  dz = (z + 0.5 - cz) / rz;
                if (dx * dx + dy * dy + dz * dz > 1) continue;
                const n = 0.47 + 0.44 * dz + 0.28 * (dy - dx) + ((hash2(x * 7 + z, y * 13 + z * 3) % 100) / 100 - 0.5) * 0.3;
                const c = ABGR(cols[clamp((n * cols.length) | 0, 0, cols.length - 1)]);
                this.put(x, y, z, c, c, c);
              }
        }
        line(x0, y0, z0, x1, y1, z1, c) {
          const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), 1);
          for (let i = 0; i <= n; i++)
            this.dot(Math.round(lerp(x0, x1, i / n)), Math.round(lerp(y0, y1, i / n)), Math.round(lerp(z0, z1, i / n)), c);
        }
        /** Little parked car. */
        car(x, y, along, c) {
          const [a, b] = along ? [3, 6] : [6, 3];
          this.box(x, y, 0, a, b, 1, SH(c, 0.8));
          this.box(x, y, 1, a, b, 1, c);
          if (along) this.box(x, y + 1, 2, 3, 3, 1, 0x2b3a46, { top: c });
          else this.box(x + 1, y, 2, 3, 3, 1, 0x2b3a46, { top: c });
        }
        tree(x, y, r, h = 0) {
          this.box(x, y, 0, 1, 1, h + 2, 0x6b4a2b);
          this.blob(x + 0.5, y + 0.5, h + 2 + r * 0.8, r, r, OAK);
        }
        emit(x, y, z, kind) {
          this.emits.push({ x, y, z, kind });
        }
        /** Soft shadows baked onto the lot: the light comes from the front-left. */
        castShadows() {
          const { w, d, h } = this,
            tall = new Uint8Array(w * d);
          for (let i = 0; i < w * d; i++)
            for (let z = h - 1; z >= 0; z--)
              if (this.T[i + z * w * d]) {
                tall[i] = z + 1;
                break;
              }
          for (let y = 0; y < d; y++)
            for (let x = 0; x < w; x++) {
              const p = y * w + x;
              if (!this.g[p] || tall[p]) continue;
              for (let k = 1; k <= 9; k++) {
                const sx = x - k,
                  sy = y + Math.round(k * 0.45);
                if (sx < 0 || sy >= d) break;
                if (tall[sy * w + sx] > k * 1.5) {
                  this.g[p] = shadeABGR(this.g[p], k < 4 ? 0.64 : 0.76);
                  break;
                }
              }
            }
        }
        render() {
          const { w, d, h, base } = this,
            W = w + d,
            H = ((w + d) >> 1) + h,
            out = new Uint32Array(W * H),
            ink = this.ink,
            face = ink ? new Uint8Array(W * H) : null,
            depth = ink ? new Int16Array(W * H) : null,
            low = ink ? new Uint8Array(W * H) : null;
          if (ink) this.castShadows();
          for (let y = 0; y < d; y++)
            for (let x = 0; x < w; x++) {
              const c = this.g[y * w + x];
              if (!c) continue;
              const p = (((x + y) >> 1) + h - base) * W + d + x - y;
              out[p] = c;
              out[p - 1] = c;
            }
          const wd = w * d;
          const set = (p, c, f, dp, z) => {
            out[p] = c;
            if (ink) {
              face[p] = f;
              depth[p] = dp;
              low[p] = z < 2 ? 1 : 0;
            }
          };
          for (let y = 0; y < d; y++)
            for (let x = 0; x < w; x++) {
              const col = d + x - y,
                row = ((x + y) >> 1) + h;
              for (let z = 0, i = y * w + x; z < h; z++, i += wd) {
                const t = this.T[i];
                if (!t) continue;
                const p = (row - z) * W + col,
                  dp = x + y + z;
                if (y === d - 1 || !this.T[i + w]) set(p - 1, this.L[i], 2, dp, z);
                if (x === w - 1 || !this.T[i + 1]) set(p, this.R[i], 3, dp, z);
                if (z === h - 1 || !this.T[i + wd]) {
                  set(p - W, t, 1, dp, z);
                  set(p - W - 1, t, 1, dp, z);
                }
              }
            }
          if (ink) inkSprite(out, face, depth, low, W, H);
          return {
            W,
            H,
            out,
            ax: d,
            ay: h - base,
            emits: this.emits.map((e) => ({ x: e.x - e.y, y: (e.x + e.y) / 2 - e.z, kind: e.kind })),
          };
        }
      }
      const shadeABGR = (c, k) =>
        (((c >>> 24) << 24) | (Math.min(255, ((c >> 16) & 255) * k) << 16) | (Math.min(255, ((c >> 8) & 255) * k) << 8) | Math.min(255, (c & 255) * k)) >>> 0;
      /** Glass, lamps and signs: these colours light up after dark. */
      const GLOW = new Set([0x8fc6dc, 0x9fd4e6, 0xa8dcec, 0xfff3d0, 0xfff0c2, 0xffe8a0, 0xfff3c4, 0xffe27a, 0xffc73a, 0xbfe0ea, 0x7fb6d4, 0x86b7c8, 0xbfeaf6, 0x6fb0cc, 0x5fa3c9, 0x5cc0e8, 0xfff3b8]);
      /** ABGR colour; lit surfaces keep a marker in the alpha byte until the atlas reads it. */
      function glowPix(q, c) {
        const v = ABGR(c);
        return q > 0xffffff || GLOW.has(q) ? ((v & 0xffffff) | 0xfe000000) >>> 0 : v;
      }
      /** Dark outlines, lit roof edges, contact shading and depth edges so small volumes read clearly. */
      function inkSprite(out, face, depth, low, W, H) {
        const src = out.slice();
        for (let y = 0; y < H; y++)
          for (let x = 0; x < W; x++) {
            const p = y * W + x,
              f = face[p];
            if (!f) continue;
            const up = y > 0 ? face[p - W] : 0,
              dn = y < H - 1 ? face[p + W] : 0,
              lf = x > 0 ? face[p - 1] : 0,
              rt = x < W - 1 ? face[p + 1] : 0;
            let k = 1;
            if ((!up && dn) || (!lf && rt) || (!rt && lf)) k = 0.42;          // outer silhouette: near-black edge
            else if (!dn && up) k = 0.58;
            else if (f === 1 && (dn === 2 || dn === 3)) k = 1.34;            // roof lip catches the light
            else if (f === 1 && !up && !lf) k = 1.42;                          // roof top-left corner glint
            else if (f === 2 && rt === 3) k = 1.16;
            else if ((lf && depth[p - 1] - depth[p] > 5) || (rt && depth[p + 1] - depth[p] > 5) || (dn && depth[p + W] - depth[p] > 5)) k = 0.62; // depth seams
            else if (f !== 1 && low[p]) k = 0.78;                             // grounded contact shade
            if (k !== 1) out[p] = shadeABGR(src[p], k);
          }
      }
      const OAK = [0x2f6a2c, 0x3d7d33, 0x4c913b, 0x62a646, 0x7cb953];
      const PINE = [0x1f5134, 0x286240, 0x33754a, 0x438a55];

      /* ---------- atlas ---------- */
      const Atlas = {
        S: 2048,
        H: 2560,
        x: 0,
        y: 0,
        rowH: 0,
        px: null,
        lit: null,
        cv: [],
        sprites: {},
        init() {
          this.px = new Uint32Array(this.S * this.H);
          this.lit = new Uint8Array(this.S * this.H);
          const c = document.createElement('canvas');
          c.width = this.S;
          c.height = this.H;
          this.cv[0] = c;
          this.ctx = c.getContext('2d');
        },
        addRaw(name, r) {
          const { W, H, out } = r,
            S = this.S,
            pw = (W + 7) & ~3,
            ph = (H + 7) & ~3;
          if (this.x + pw > S) {
            this.x = 0;
            this.y += this.rowH;
            this.rowH = 0;
          }
          if (this.y + ph > this.H) throw new Error('Sprite atlas is full');
          const X = this.x,
            Y = this.y;
          for (let i = 0; i < out.length; i++)
            if (out[i] >>> 24 === 0xfe) {
              out[i] = (out[i] | 0xff000000) >>> 0;
              this.lit[(Y + ((i / W) | 0)) * S + X + (i % W)] = 1;
            }
          for (let y = 0; y < H; y++) this.px.set(out.subarray(y * W, y * W + W), (Y + y) * S + X);
          this.ctx.putImageData(new ImageData(new Uint8ClampedArray(out.buffer), W, H), X, Y);
          this.x += pw;
          this.rowH = Math.max(this.rowH, ph);
          return (this.sprites[name] = { x: X, y: Y, w: W, h: H, ax: r.ax, ay: r.ay, emits: r.emits || [] });
        },
        add(name, vox) {
          return this.addRaw(name, vox.render());
        },
        /** Box-filtered half copy, for any width and height. */
        halve(src, w, h) {
          const nw = w >> 1, nh = h >> 1, dst = new Uint32Array(nw * nh);
          for (let y = 0; y < nh; y++)
            for (let x = 0; x < nw; x++) {
              let r = 0, g = 0, b = 0, a = 0, k = 0;
              for (let q = 0; q < 4; q++) {
                const p = src[(y * 2 + (q >> 1)) * w + x * 2 + (q & 1)], al = p >>> 24;
                if (al) { r += (p & 255) * al; g += ((p >> 8) & 255) * al; b += ((p >> 16) & 255) * al; a += al; k++; }
              }
              if (k >= 2) dst[y * nw + x] = ((Math.min(255, a / k) << 24) | (((b / a) | 0) << 16) | (((g / a) | 0) << 8) | (r / a)) >>> 0;
            }
          return { data: dst, w: nw, h: nh };
        },
        canvasOf(data, w, h) {
          const c = document.createElement('canvas');
          c.width = w; c.height = h;
          c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(data.buffer), w, h), 0, 0);
          return c;
        },
        /** Full, half and quarter size canvases of one set of atlas pixels. */
        pyramid(data, w, h) {
          const out = [this.canvasOf(data, w, h)];
          let cur = { data, w, h };
          for (let lod = 1; lod <= 2; lod++) { cur = this.halve(cur.data, cur.w, cur.h); out.push(this.canvasOf(cur.data, cur.w, cur.h)); }
          return out;
        },
        finish() {
          let cur = { data: this.px, w: this.S, h: this.H };
          for (let lod = 1; lod <= 2; lod++) { cur = this.halve(cur.data, cur.w, cur.h); this.cv[lod] = this.canvasOf(cur.data, cur.w, cur.h); }
          this.day = this.cv; // night copies are built from px the first time it gets dark
          // hit-test mask, so clicks never have to read pixels back from the atlas
          this.solid = new Uint8Array(this.S * this.H);
          for (let i = 0; i < this.solid.length; i++) if (this.px[i]) this.solid[i] = 1;
        },
      };
      /** Draw a sprite so its ground apex lands on (x,y), at scale z, from LOD copy `lod`. */
      function blit(g, sp, x, y, z, lod = 0) {
        g.drawImage(
          Atlas.cv[lod],
          sp.x >> lod,
          sp.y >> lod,
          sp.w >> lod,
          sp.h >> lod,
          x - sp.ax * z,
          y - sp.ay * z,
          sp.w * z,
          sp.h * z,
        );
      }

      /* ---------- wall textures ---------- */
      const WN =
        (c, { su = 3, wu = 2, ou = 1, sv = 4, hv = 2, ov = 2, lit = 0.15 } = {}) =>
        (u, v, f, W, H) => {
          const a = u - ou,
            b = v - ov;
          if (a < 0 || b < 0 || v > H - 2 || a % su >= wu || b % sv >= hv || u - (a % su) + wu > W - ou + 0.01) return 0;
          const k = (hash2(((a / su) | 0) + f * 31 + W, ((b / sv) | 0) * 7 + H) % 100) / 100,
            base = k < lit ? 0xbfe0ea : k < lit + 0.3 ? SH(c, 1.2) : c,
            top = b % sv === hv - 1;
          return (top && a % su === 0 ? SH(base, 1.4) : b % sv === 0 && hv > 1 ? SH(base, 0.8) : base) | 0x1000000;
        };
      const GLASS =
        (c, sv = 4, su = 3) =>
        (u, v, f, W, H) => {
          if (v % sv === 0) return SH(c, 0.6);
          if (u % su === 0) return SH(c, 0.8);
          const k = hash2(((u / su) | 0) + f * 19, ((v / sv) | 0) * 5 + W) % 10,
            glint = u % su === 1 && v % sv === sv - 1 ? 1.28 : 1;
          return SH(c, glint * ((k > 7 ? 1.3 : k < 2 ? 0.86 : 1.02) + (v / H) * 0.24)) | 0x1000000;
        };
      const BAND = (v0, v1, c) => (u, v) => (v >= v0 && v < v1 ? c : 0);
      const RECT =
        (u0, v0, w, h, c, face = 0) =>
        (u, v, f) =>
          f === face && u >= u0 && u < u0 + w && v >= v0 && v < v0 + h ? c : 0;
      const ANY =
        (...fs) =>
        (u, v, f, W, H) => {
          for (const q of fs) {
            const r = q(u, v, f, W, H);
            if (r) return r;
          }
          return 0;
        };
      const RIM = (a, b) => (i, j, w, d) => (i === 0 || j === 0 || i === w - 1 || j === d - 1 ? a : b);
      const CROSS =
        (cu, cv, c, face = 0) =>
        (u, v, f) =>
          f === face && ((Math.abs(u - cu) < 1 && Math.abs(v - cv) < 3) || (Math.abs(v - cv) < 1 && Math.abs(u - cu) < 3))
            ? c
            : 0;
      const noisy =
        (c, a = 0.05) =>
        (x, y) =>
          SH(c, 1 + (((hash2(x * 3 + 1, y * 5 + 2) % 5) - 2) * a) / 2);
      const PAVE = (x, y) => (x % 4 === 0 || y % 4 === 0 ? 0xa9aba2 : 0xbcbeb4);
      const LAWN = noisy(0x7fb548, 0.1);
      const TARMAC = noisy(0x5b5f66, 0.06);

      /* ---------- buildings ----------
   s = footprint, v = variants, h = canvas height, fn(V, level 0..2, variant) */
      const ART = {
        low: {
          s: 1,
          v: 3,
          h: 24,
          fn(V, l, v) {
            const roof = [0xc9553b, 0x4d6f96, 0x8f6240][v],
              wall = [0xf4e8cc, 0xeaeeee, 0xf2dca8][v],
              ax = v === 1 ? 1 : 0;
            V.gnd(0, 0, 16, 16, (x, y) => (x === 15 || y === 15 || !x || !y ? 0x5e9238 : LAWN(x, y)));
            const w = WN(0x5f93b8, { su: 4, sv: 5, hv: 2, ov: 2 });
            if (l === 0) {
              V.gnd(7, 11, 2, 5, 0xcdbf9a);
              V.box(4, 3, 0, 9, 8, 5, wall, { f: ANY(RECT(3, 0, 2, 3, 0x7a4a2c), w) });
              V.gable(3, 2, 5, 11, 10, ax, roof, wall);
              V.blob(2.5, 13, 1.5, 2, 2, OAK);
            } else if (l === 1) {
              V.gnd(11, 10, 4, 6, 0xb3b3aa);
              V.car(12, 9, 1, [0x3f77bf, 0xd8d8d8, 0xc7402f][v]);
              V.box(2, 2, 0, 10, 9, 9, wall, { f: ANY(RECT(4, 0, 2, 3, 0x7a4a2c), w) });
              V.box(9, 3, 9, 2, 2, 8, 0x9b5b45);
              V.emit(10, 4, 18, 'chim');
              V.gable(1, 1, 9, 12, 11, ax, roof, wall);
              V.blob(3, 13, 1.5, 2.4, 2.2, OAK);
            } else {
              V.gnd(2, 12, 8, 3, 0xe8e2d0);
              V.gnd(3, 13, 6, 1, 0x4fb3dd);
              V.box(2, 1, 0, 12, 8, 10, wall, { f: ANY(RECT(5, 0, 3, 4, 0x5a3823), w), top: 0xe9e2d0 });
              V.box(9, 8, 0, 5, 4, 6, SH(wall, 0.96), { f: RECT(1, 0, 3, 4, 0xa8b1b5), top: SH(wall, 0.9) });
              V.hip(1, 0, 10, 14, 10, roof, 1);
              V.box(4, 2, 12, 2, 2, 6, 0xa9a9a2);
              V.emit(5, 3, 19, 'chim');
              V.blob(13, 14, 1.6, 2, 2.4, OAK);
            }
          },
        },
        med: {
          s: 1,
          v: 3,
          h: 40,
          fn(V, l, v) {
            const c = [0xb9694c, 0xdcc79c, 0x9db1ba][v],
              H = [14, 20, 27][l];
            V.gnd(0, 0, 16, 16, PAVE);
            V.gnd(1, 13, 14, 2, LAWN);
            V.gnd(7, 13, 2, 3, 0xc9c9be);
            const fl = WN(0x54809f, { su: 4, wu: 2, ou: 1, sv: 5, hv: 3, ov: 2, lit: 0.2 });
            V.box(1, 1, 0, 14, 12, H, c, {
              f: ANY(RECT(6, 0, 3, 4, 0x4b3528), fl, (u, v2) => (v2 % 5 === 0 ? SH(c, 0.86) : 0)),
              top: 0x8b8f8d,
              tf: RIM(SH(c, 1.2), 0x90938f),
            });
            if (l > 0)
              for (let z = 6; z < H - 3; z += 5) {
                V.box(2, 13, z, 4, 1, 2, 0xe6e6da);
                V.box(10, 13, z, 4, 1, 2, 0xe6e6da);
              }
            V.box(3, 3, H, 3, 3, 2, 0xb9bcb8);
            if (l > 1) {
              V.box(9, 3, H, 4, 4, 3, 0x7f8683);
              V.line(4, 9, H, 4, 9, H + 6, 0x555b5f);
            }
            V.blob(2.5, 14.2, 1.6, 1.8, 2, OAK);
            V.blob(13, 14.2, 1.6, 1.8, 2, OAK);
          },
        },
        high: {
          s: 2,
          v: 2,
          h: 92,
          fn(V, l, v) {
            const c = [0xe3dcc8, 0xb7c6cc][v],
              a = [0xc26a45, 0x3f7f86][v];
            V.gnd(0, 0, 32, 32, PAVE);
            V.gnd(1, 24, 30, 7, LAWN);
            V.gnd(25, 1, 6, 30, LAWN);
            V.gnd(14, 22, 3, 10, PAVE);
            const f = ANY(
              (u, z, fc, W) => (u === W >> 1 || u === (W >> 1) - 1 ? a : 0),
              WN(0x4b7594, { su: 4, wu: 3, ou: 1, sv: 4, hv: 2, ov: 2, lit: 0.2 }),
            );
            const tower = (x, y, w, d, z, h) => {
              V.box(x, y, z, w, d, h, c, { f, tf: RIM(SH(c, 1.12), 0x8e938f) });
              V.box(x + 3, y + 3, z + h, w - 7, d - 7, 3, a, { top: 0xa5aaa6 });
            };
            if (l === 0) {
              tower(5, 4, 18, 17, 0, 38);
            } else if (l === 1) {
              V.box(3, 3, 0, 22, 21, 5, SH(c, 0.9), { f: WN(0x3b5a70, { su: 5, wu: 4, sv: 9, hv: 3, ov: 1 }), top: 0x9da39e });
              tower(5, 4, 17, 16, 5, 50);
              V.line(9, 9, 58, 9, 9, 66, 0xd84a3a);
            } else {
              V.box(2, 2, 0, 27, 25, 6, SH(c, 0.9), {
                f: WN(0x3b5a70, { su: 5, wu: 4, sv: 9, hv: 4, ov: 1, lit: 0.5 }),
                tf: RIM(0xd6d8d0, 0x86b257),
              });
              tower(3, 3, 13, 13, 6, 72);
              tower(15, 12, 13, 13, 6, 52);
              V.line(8, 8, 80, 8, 8, 88, 0xd84a3a);
            }
            for (const [x, y] of [
              [3, 28],
              [9, 28],
              [21, 28],
              [28, 28],
              [28, 20],
              [28, 6],
            ])
              V.tree(x, y, 2.4, 1);
          },
        },
        shop: {
          s: 1,
          v: 3,
          h: 32,
          fn(V, l, v) {
            const c = [0xe8d3a8, 0xd98c6a, 0xbcd0d2][v],
              a = [0xcf3f34, 0x2f7f5a, 0x2f66b0][v],
              H = [8, 13, 18][l];
            V.gnd(0, 0, 16, 16, PAVE);
            V.box(1, 1, 0, 14, 11, H, c, {
              f: ANY(
                (u, z) => (z < 5 && z > 0 && u % 5 && u > 0 && u < 13 ? 0x8fc6dc : 0),
                WN(0x5b86a2, { su: 4, sv: 5, hv: 2, ov: 8 }),
              ),
              tf: RIM(SH(c, 1.14), 0x9a9d99),
            });
            for (let i = 0; i < 14; i++) {
              const q = (i >> 1) & 1 ? 0xf6f2e6 : a;
              V.box(1 + i, 12, 5, 1, 2, 1, q, { top: q });
              V.box(1 + i, 13, 4, 1, 1, 1, q);
            }
            if (l === 0) V.box(3, 9, H, 9, 1, 3, a, { f: (u, z) => (z === 1 && u > 1 && u < 8 ? 0xfff3c4 : 0) });
            else {
              V.box(4, 10, H, 8, 1, 4 + l, a, {
                f: (u, z) => (z > 0 && z < 3 + l && u > 0 && u < 7 && (u + z) % 2 ? 0xffe27a : 0),
              });
              V.box(3, 3, H, 4, 3, 2, 0xb4b8b4);
            }
            V.box(13, 14, 0, 2, 1, 2, 0x8a5a35, { top: 0x5da343 });
            V.box(1, 14, 0, 2, 1, 2, 0x8a5a35, { top: 0x5da343 });
          },
        },
        super: {
          s: 2,
          v: 2,
          h: 36,
          fn(V, l, v) {
            const a = [0xe0622f, 0x2f9a56][v],
              H = [9, 12, 15][l];
            V.gnd(0, 0, 32, 32, TARMAC);
            V.gnd(0, 18, 32, 2, PAVE);
            for (let x = 2; x < 31; x += 5) V.gnd(x, 23, 1, 7, 0xe8e8df);
            [
              [3, 0xc7402f],
              [8, 0xe8e8e2],
              [18, 0x3f77bf],
              [23, 0xe0b53a],
            ].forEach(([x, q], i) => {
              if (i < 2 + l) V.car(x + 1, 23, 1, q);
            });
            V.box(1, 1, 0, 30, 17, H, 0xefeadb, {
              f: ANY(BAND(H - 4, H - 1, a), (u, z, f) =>
                f === 0 && z < 5 && u > 9 && u < 21 ? (u % 3 ? 0x8fc6dc : 0x5a7f92) : 0,
              ),
              tf: RIM(0xffffff, 0xb9bcb6),
            });
            V.box(11, 16, 0, 9, 3, H + 3, a, { f: ANY(RECT(2, 0, 5, 5, 0x9fd4e6), RECT(1, H - 3, 7, 4, 0xfff3d0)) });
            V.box(4, 4, H, 5, 4, 2, 0x9aa19f);
            V.box(22, 5, H, 5, 4, 2, 0x9aa19f);
            if (l > 1) for (let y = 3; y < 14; y += 4) V.box(11, y, H, 9, 2, 1, 0x2d4f86, { top: 0x3f6db4 });
          },
        },
        office: {
          s: 2,
          v: 2,
          h: 104,
          fn(V, l, v) {
            const c = [0x4f8fc4, 0x4aa39a][v],
              m = [0xdfe5e8, 0xe9dcc2][v];
            V.gnd(0, 0, 32, 32, PAVE);
            V.gnd(2, 25, 11, 5, LAWN);
            V.gnd(19, 25, 11, 5, LAWN);
            const cap = { tf: RIM(m, 0x7f8a90) };
            if (v === 0) {
              const H = [44, 56, 60][l];
              V.box(3, 3, 0, 25, 21, 6, m, { f: WN(0x5fa3c9, { su: 4, wu: 3, sv: 9, hv: 4, ov: 1, lit: 0.4 }), top: 0xc3c9c7 });
              V.box(5, 4, 6, 20, 17, H - 6, c, { f: GLASS(c), ...cap });
              if (l === 0) V.box(9, 8, H, 9, 8, 3, m);
              else V.box(8, 6, H, 14, 12, 12, c, { f: GLASS(SH(c, 1.06)), ...cap });
              if (l === 2) {
                V.box(11, 8, H + 12, 8, 8, 12, c, { f: GLASS(SH(c, 1.12)), ...cap });
                V.line(14, 11, H + 24, 14, 11, H + 38, 0xdfe5e8);
                V.dot(14, 11, H + 39, 0xe8432f);
              }
            } else {
              const H = [40, 58, 80][l];
              V.box(3, 3, 0, 26, 21, 5, m, { f: WN(0x47727a, { su: 4, wu: 3, sv: 9, hv: 3, ov: 1, lit: 0.4 }), top: 0xc9c3b2 });
              V.box(5, 5, 5, 13, 15, H - 5, m, {
                f: WN(0x47727a, { su: 3, wu: 2, sv: 4, hv: 3, ov: 1 }),
                tf: RIM(0xffffff, 0x8c8f88),
              });
              V.box(16, 5, 5, 10, 13, H - 13, c, { f: GLASS(c, 4, 4), ...cap });
              V.box(8, 8, H, 6, 6, 4, 0x9da39e);
              if (l > 1) {
                V.cyl(20, 11, H - 8, 1, 4, 0x6d757a, { top: 0x6d757a });
                V.line(10, 10, H + 4, 10, 10, H + 14, 0xe8432f);
              }
            }
            V.tree(5, 27, 2.4, 1);
            V.tree(10, 27, 2.2, 1);
            V.tree(22, 27, 2.4, 1);
            V.tree(27, 27, 2.2, 1);
          },
        },
        mall: {
          s: 3,
          v: 1,
          h: 60,
          fn(V, l) {
            V.gnd(0, 0, 48, 48, TARMAC);
            V.gnd(0, 33, 48, 4, PAVE);
            for (let x = 2; x < 47; x += 5) V.gnd(x, 39, 1, 7, 0xe8e8df);
            [0xc7402f, 0xe8e8e2, 0x3f77bf, 0xe0b53a, 0x5f8f4a, 0x222b33].forEach((q, i) => {
              if (i < 3 + l * 2) V.car(3 + i * 5 + (i > 2 ? 10 : 0), 39, 1, q);
            });
            const H = 12 + l * 3,
              c = 0xe7dfcf;
            V.box(1, 1, 0, 46, 32, H, c, {
              f: ANY(BAND(H - 3, H - 1, 0xc2487a), WN(0x6fb0cc, { su: 6, wu: 5, sv: 7, hv: 4, ov: 1, lit: 0.35 })),
              tf: RIM(0xffffff, 0xb4b7b0),
            });
            V.box(18, 30, 0, 12, 5, H + 5, 0xc2487a, { f: ANY(RECT(2, 0, 8, 7, 0xa8dcec), RECT(1, H - 1, 10, 4, 0xfff0c2)) });
            V.gable(20, 4, H, 9, 26, 1, 0x7cc6de, 0xa8dcec);
            if (l > 0) {
              V.cyl(10, 15, H, 3, 7, 0xe7dfcf);
              V.blob(10, 15, H + 3, 6.4, 6, [0x3f86a8, 0x5aa7c6, 0x7cc6de, 0xb4e6f2]);
            }
            if (l > 1) {
              V.box(32, 4, H, 12, 22, 26, 0xd7c6a2, {
                f: WN(0x4f7f9c, { su: 4, wu: 3, sv: 4, hv: 2, ov: 1, lit: 0.25 }),
                tf: RIM(0xffffff, 0x8f948f),
              });
              V.box(35, 9, H + 26, 5, 9, 3, 0x9aa19f);
            } else {
              V.box(34, 6, H, 7, 5, 2, 0x9aa19f);
              V.box(34, 17, H, 7, 5, 2, 0x9aa19f);
            }
          },
        },
        workshop: {
          s: 1,
          v: 2,
          h: 32,
          fn(V, l, v) {
            const c = [0xb7764f, 0x8fa3a8][v],
              r = [0x7b858a, 0x46606d][v];
            V.gnd(0, 0, 16, 16, noisy(0x9c9484, 0.08));
            const wall = (u, z) => (v ? (u & 1 ? SH(c, 0.93) : 0) : z % 2 ? SH(c, 0.93) : 0);
            const H = [7, 8, 10][l];
            V.box(1, 1, 0, 14, 10, H, c, { f: ANY(RECT(2, 0, 5, 5, 0xd9dcd6), RECT(9, 2, 3, 2, 0x7fb0c4), wall), top: r });
            if (l === 0) V.gable(1, 1, H, 14, 10, 0, r, c, 0.6);
            else
              for (let i = 0; i < 2; i++)
                for (let k = 0; k < 7; k++)
                  V.box(1 + i * 7 + k, 1, H, 1, 10, 1 + (k >> 1), k > 5 ? 0xa8d3e2 : r, { top: k > 5 ? 0xa8d3e2 : SH(r, 1.15) });
            if (l > 1) {
              V.cyl(12, 3, H, 14, 1.6, 0xb8bdb8, { f: (k) => (k > 10 ? 0xc9432f : 0) });
              V.emit(12, 3, H + 14, 'grey');
            }
            V.box(10, 12, 0, 3, 3, 2, 0xc18b4d);
            V.box(13, 13, 0, 2, 2, 3, 0x3f77a5);
            if (l > 0) V.car(2, 12, 0, 0xe0b53a);
          },
        },
        factory: {
          s: 3,
          v: 1,
          h: 60,
          fn(V, l) {
            V.gnd(0, 0, 48, 48, noisy(0x8d887c, 0.08));
            V.gnd(0, 34, 48, 5, TARMAC);
            V.gnd(34, 0, 5, 48, TARMAC);
            const c = 0xa85f45,
              r = 0x77828a;
            V.box(2, 2, 0, 30, 30, 12, c, {
              f: ANY(
                (u, z, f) => (f === 0 && z < 7 && u % 10 > 2 && u % 10 < 8 ? 0xcfd3cc : 0),
                (u, z, f) => (f && z > 5 && z < 9 && u % 5 > 1 ? 0x86b7c8 : 0),
                (u, z) => (z % 3 === 0 ? SH(c, 0.9) : 0),
              ),
            });
            for (let b = 0; b < 3; b++)
              for (let k = 0; k < 10; k++)
                V.box(2 + b * 10 + k, 2, 12, 1, 30, 1 + (k >> 1), k > 8 ? 0xa8d3e2 : r, { top: k > 8 ? 0xa8d3e2 : SH(r, 1.12) });
            const chim = (x, y, h) => {
              V.cyl(x, y, 0, h, (k) => (k < 3 ? 3.4 : 2.6), 0xc9c4b8, {
                f: (k) => (k > h - 9 && ((k - h + 9) / 3) % 2 < 1 ? 0xc9432f : 0),
                top: 0x2f2f2f,
              });
              V.emit(x, y, h, 'dark');
            };
            chim(43, 6, 38);
            if (l > 0) chim(43, 15, 44);
            if (l > 1) chim(43, 24, 50);
            V.cyl(43, 33, 0, 9 + l * 2, 3.8, 0xd5d8d2, { top: 0xb8bdb8 });
            V.cyl(43, 42, 0, 9 + l * 2, 3.8, 0xd5d8d2, { top: 0xb8bdb8 });
            [0x3f77a5, 0xc9553b, 0x5f8f4a, 0xd9a23a].forEach((q, i) => {
              V.box(3 + i * 7, 41, 0, 6, 4, 4, q, { f: (u) => (u & 1 ? SH(q, 0.88) : 0) });
              if (i < l) V.box(3 + i * 7, 41, 4, 6, 4, 4, 0xb8bdb8);
            });
            if (l > 0) V.box(6, 34, 0, 20, 1, 9, 0x8f8a7c);
          },
        },
        tech: {
          s: 2,
          v: 1,
          h: 48,
          fn(V, l) {
            V.gnd(0, 0, 32, 32, LAWN);
            V.gnd(0, 21, 32, 2, PAVE);
            V.gnd(15, 0, 2, 32, PAVE);
            V.gnd(20, 25, 9, 5, (x, y) => (x === 20 || y === 25 || x === 28 || y === 29 ? 0xd9d9cd : 0x55b2d8));
            const g = 0x3aa0a8,
              w = 0xf0f3f1,
              st = (u, z, f, W, H) => (z % 4 < 1 || z === H - 1 ? w : GLASS(g, 4, 5)(u, z, f, W, H));
            V.box(2, 3, 0, 12, 16, 9 + l * 4, w, { f: st, tf: RIM(w, 0x86b257) });
            if (l > 0) {
              V.box(18, 3, 0, 12, 16, 13 + l * 5, w, { f: st, tf: RIM(w, 0xaeb5b2) });
              V.box(14, 9, 5, 4, 4, 3, g, { top: 0xdfe8ea });
            } else V.box(18, 5, 0, 11, 12, 6, w, { f: st, tf: RIM(w, 0x4a78b8) });
            if (l > 1) {
              V.cyl(24, 11, 23, 3, 1, 0x8b9296);
              V.cyl(24, 11, 26, 3, (k) => 2 + k * 1.4, 0xf4f6f4, { top: 0xc4ccd0 });
              V.box(4, 5, 17, 8, 12, 1, 0x2d4f86, { tf: (i, j) => (i % 3 && j % 3 ? 0x3f6db4 : 0x24406e) });
            }
            V.tree(4, 26, 2.8, 1);
            V.tree(10, 28, 2.4, 1);
          },
        },
        wind: {
          s: 1,
          v: 4,
          h: 64,
          fn(V, l, v) {
            const H = [32, 37, 42][l],
              R = 12 + l;
            V.gnd(4, 4, 8, 8, 0xb9bbb2);
            V.cyl(8, 8, 0, 3, 3, 0xc8cbc4);
            V.cyl(8, 8, 3, H - 3, (k) => 1.7 - (k / H) * 0.6, 0xf2f5f3);
            V.box(7, 5, H, 2, 6, 2, 0xe4e8e6);
            for (let b = 0; b < 3; b++) {
              const a = ((b * 120 + v * 30 + 15) * Math.PI) / 180;
              for (let q = 1; q <= R; q++) {
                const x = 8 + Math.cos(a) * q * 0.52,
                  z = H + 1 + Math.sin(a) * q;
                V.dot(x, 11, z, 0xffffff);
                if (q < R * 0.6)
                  V.dot(x + (Math.abs(Math.sin(a)) > 0.6 ? 1 : 0), 11, z + (Math.abs(Math.sin(a)) > 0.6 ? 0 : 1), 0xe3e9ea);
              }
            }
            V.dot(8, 12, H + 1, 0xc9432f);
          },
        },
        solar: {
          s: 2,
          v: 1,
          h: 20,
          fn(V, l) {
            V.gnd(0, 0, 32, 32, noisy(0xb7a676, 0.08));
            const p = [0x2f62a8, 0x2a55a0, 0x24406e][l],
              sp = 8;
            for (let y = 2; y < 29; y += sp)
              for (let s = 0; s < 2; s++)
                for (let k = 0; k < 5; k++)
                  V.box(2 + s * 15, y + k, 0, 13, 1, 6 - k, 0x9da39e, {
                    top: k === 0 || k === 4 ? 0xd5dbe0 : p,
                    tf: (i) => (i % 4 === 0 ? 0xc4d2e4 : k === 2 ? SH(p, 1.25) : 0),
                    f: () => (k === 4 ? 0xd5dbe0 : 0),
                  });
            if (l > 0) V.box(26, 26, 0, 5, 5, 7, 0xe4e6e0, { f: RECT(1, 1, 3, 3, 0xffc73a) });
            if (l > 1) for (let i = 0; i < 3; i++) V.box(2 + i * 6, 27, 0, 5, 4, 5, 0xf0f3f1, { f: BAND(1, 2, 0x4f9a3c) });
          },
        },
        coal: {
          s: 3,
          v: 1,
          h: 68,
          fn(V, l) {
            V.gnd(0, 0, 48, 48, noisy(0x7d7a70, 0.1));
            V.gnd(0, 40, 48, 4, TARMAC);
            V.box(4, 4, 0, 18, 20, 28 + l * 3, 0x8b979e, {
              f: ANY(
                BAND(20, 22, 0xd9a23a),
                (u, z) => (u % 4 === 0 ? 0x76828a : 0),
                WN(0xbfe0ea, { su: 6, wu: 3, sv: 9, hv: 3, ov: 4, lit: 0.5 }),
              ),
              tf: RIM(0xb5bec2, 0x666f75),
            });
            V.box(22, 8, 0, 14, 14, 16, 0xa85f45, {
              f: WN(0xe9c06a, { su: 4, wu: 2, sv: 6, hv: 3, ov: 3 }),
              tf: RIM(0xc67a5c, 0x6f7478),
            });
            const chim = (x, y, h) => {
              V.cyl(x, y, 0, h, (k) => 3.6 - (k / h) * 1.1, 0xcfc9bb, {
                f: (k) => (k > h - 12 && ((k - h + 12) / 4) % 2 < 1 ? 0xc9432f : 0),
                top: 0x2b2b2b,
              });
              V.emit(x, y, h, 'dark');
            };
            chim(42, 7, 52);
            chim(42, 18, 52);
            if (l > 1) chim(42, 29, 52);
            V.cyl(13, 33, 0, 7, (k) => 8 - k * 1.1, 0x34363b);
            V.cyl(27, 34, 0, 5, (k) => 6 - k * 1.1, 0x3e4046);
            V.line(14, 32, 7, 14, 24, 18, 0xd9a23a);
            V.line(15, 32, 7, 15, 24, 18, 0x9f7a30);
            V.box(33, 33, 0, 10, 5, 5, 0x5e6870, { tf: (i, j) => ((i + j) % 3 ? 0x7d8890 : 0xc9cfd2) });
            if (l > 0) V.cyl(30, 28, 0, 9, 3.6, 0xd5d8d2, { top: 0xb8bdb8 });
          },
        },
        nuke: {
          s: 4,
          v: 1,
          h: 60,
          fn(V, l) {
            V.gnd(0, 0, 64, 64, (x, y) => (x < 1 || y < 1 || x > 62 || y > 62 ? 0xd9b13a : noisy(0xa3a69c, 0.06)(x, y)));
            V.gnd(2, 50, 60, 5, TARMAC);
            const cool = (x, y) => {
              V.cyl(
                x,
                y,
                0,
                38,
                (k) => 11.4 - 4.2 * Math.sin((Math.min(1, k / 27) * Math.PI) / 2) + (k > 27 ? (k - 27) * 0.13 : 0),
                0xe2e0d6,
                { f: (k) => (k > 34 ? 0xc9c6b9 : k % 9 === 0 ? 0xd3d0c4 : 0), top: 0x5c6468 },
              );
              V.emit(x, y, 38, 'steam');
            };
            cool(14, 14);
            cool(40, 14);
            if (l > 1) cool(14, 40);
            const react = (x, y) => {
              V.cyl(x, y, 0, 15, 7.4, 0xeceae0, { f: (k) => (k > 9 && k < 12 ? 0xe0b53a : 0) });
              V.blob(x, y, 15, 7.2, 7, [0xa9aca4, 0xc9cbc3, 0xe2e3dc, 0xf6f6f0]);
            };
            react(l > 1 ? 32 : 18, 39);
            if (l > 0) react(l > 1 ? 32 : 36, l > 1 ? 24 + 32 - 17 : 39);
            V.box(44, 28, 0, 14, 20, 13, 0x9fb1b8, {
              f: ANY(BAND(9, 11, 0x2f7dc0), RECT(4, 2, 5, 5, 0xffc73a), WN(0x54707e, { su: 4, sv: 5, hv: 2, ov: 2 })),
              tf: RIM(0xcfd9dc, 0x7d8b91),
            });
            V.box(56, 6, 0, 5, 12, 6, 0x5e6870, { tf: (i, j) => ((i + j) % 3 ? 0x7d8890 : 0xc9cfd2) });
            V.box(4, 57, 0, 8, 4, 5, 0xe8e6dc, { f: BAND(3, 4, 0xc9432f) });
            V.car(18, 57, 0, 0xe8e8e2);
            V.car(28, 57, 0, 0x3f77bf);
          },
        },
        wtower: {
          s: 1,
          v: 1,
          h: 40,
          fn(V, l) {
            const c = [0xb8d3dc, 0x7fb6d4, 0xeef2f0][l],
              H = 15 + l * 3;
            V.gnd(2, 2, 12, 12, 0xaeb1a6);
            for (const [x, y] of [
              [4, 4],
              [11, 4],
              [4, 11],
              [11, 11],
            ])
              V.box(x, y, 0, 1, 1, H, 0x7d868a);
            V.line(4, 11, 3, 11, 11, H - 4, 0x949da1);
            V.line(11, 11, 3, 11, 4, H - 4, 0x949da1);
            V.box(7, 7, 0, 2, 2, H, 0x5f8fb0);
            V.cyl(8, 8, H, 9, (k) => (k < 2 ? 4.6 + k * 0.8 : 6.2), c, { f: (k) => (k === 4 || k === 5 ? 0x2f7dc0 : 0) });
            V.cyl(8, 8, H + 9, 5, (k) => 6 - k * 1.2, [0xa65a40, 0x4d6f96, 0x2f7dc0][l]);
          },
        },
        pump: {
          s: 1,
          v: 1,
          h: 24,
          fn(V, l) {
            V.gnd(0, 0, 16, 16, noisy(0xaeb1a6, 0.06));
            V.box(2, 2, 0, 9, 8, 7 + l * 2, 0xe0d8c4, {
              f: ANY(RECT(3, 0, 3, 4, 0x35556b), BAND(5 + l * 2, 6 + l * 2, 0x2f7dc0)),
            });
            V.gable(1, 1, 7 + l * 2, 11, 10, 0, 0x3f7fa8, 0xe0d8c4, 0.6);
            V.box(12, 3, 1, 2, 12, 2, 0x3f8fc8);
            V.box(4, 12, 1, 9, 2, 2, 0x3f8fc8);
            V.box(12, 12, 0, 3, 3, 5, 0xc9432f);
            if (l > 0) V.cyl(5, 13, 0, 6 + l, 2, 0xdfe5e2, { top: 0x9ab });
          },
        },
        treat: {
          s: 3,
          v: 1,
          h: 28,
          fn(V, l) {
            V.gnd(0, 0, 48, 48, (x, y) => (x < 1 || y < 1 || x > 46 || y > 46 ? 0x8b9090 : LAWN(x, y)));
            V.gnd(22, 0, 4, 48, PAVE);
            V.gnd(0, 23, 48, 4, PAVE);
            const pool = (x, y, r) => {
              V.cyl(x, y, 0, 4, r, 0xc6c9c0, { top: 0x3f97c4 });
              V.box((x - r + 1) | 0, y | 0, 4, r * 2 - 2, 1, 1, 0xe4e6e0);
              V.cyl(x, y, 4, 2, 1.4, 0xe4e6e0);
            };
            pool(11, 12, 8.6);
            pool(36, 12, 8.6);
            pool(11, 37, 8.6);
            if (l > 0)
              for (let i = 0; i < 2 + l; i++) V.box(28 + i * 5, 41, 0, 4, 5, 3, 0xc6c9c0, { tf: RIM(0xe4e6e0, 0x56b3d6) });
            V.box(28, 28, 0, 17, 11, 10 + l * 3, 0xe6ebe8, {
              f: ANY(BAND(7 + l * 3, 9 + l * 3, 0x2f7dc0), WN(0x5b95b4, { su: 4, sv: 6, hv: 3, ov: 2 })),
              tf: RIM(0xffffff, 0x9aa6a8),
            });
          },
        },
        police: {
          s: 2,
          v: 1,
          h: 48,
          fn(V, l) {
            V.gnd(0, 0, 32, 32, PAVE);
            V.gnd(0, 22, 32, 10, TARMAC);
            const H = 12 + l * 6;
            V.box(2, 2, 0, 27, 18, H, 0xe9edee, {
              f: ANY(
                RECT(11, 0, 5, 5, 0x28455e),
                BAND(6, 8, 0x2453a8),
                WN(0x4f7f9c, { su: 4, wu: 3, sv: 6, hv: 3, ov: 9 }),
                WN(0x4f7f9c, { su: 4, wu: 3, sv: 20, hv: 3, ov: 2 }),
              ),
              tf: RIM(0x2453a8, 0x9ba3a6),
            });
            V.box(11, 19, 5, 6, 3, 1, 0x2453a8);
            V.box(5, 5, H, 2, 2, 2, 0xe8432f);
            V.box(8, 5, H, 2, 2, 2, 0x3f8fff);
            V.line(24, 6, H, 24, 6, H + 9, 0x6b7378);
            if (l > 1) {
              V.cyl(17, 11, H, 1, 6, 0x5b6368, { top: 0x5b6368 });
              V.box(15, 9, H + 1, 1, 5, 0, 0);
              V.gnd(0, 0, 1, 1, 0);
              for (let k = 0; k < 5; k++) {
                V.dot(15, 9 + k, H, 0xffffff);
                V.dot(19, 9 + k, H, 0xffffff);
              }
              for (let k = 15; k < 20; k++) V.dot(k, 11, H, 0xffffff);
            }
            for (let i = 0; i < 2 + l; i++) {
              V.car(3 + i * 7, 26, 0, 0xf2f5f5);
              V.box(4 + i * 7, 27, 3, 1, 1, 1, 0x3f8fff);
            }
          },
        },
        fire: {
          s: 2,
          v: 1,
          h: 48,
          fn(V, l) {
            V.gnd(0, 0, 32, 32, PAVE);
            V.gnd(0, 21, 32, 11, noisy(0x8b8f8c, 0.05));
            const H = 11 + l * 4,
              c = 0xc24a38;
            V.box(2, 2, 0, 27, 18, H, c, {
              f: ANY(
                (u, z, f) => (f === 0 && z < 7 && u > 6 && (u - 7) % 7 < 5 ? (z % 2 ? 0xf0efe6 : 0xd3d4cb) : 0),
                BAND(H - 3, H - 2, 0xf4e6b8),
                WN(0x4f7f9c, { su: 4, sv: 5, hv: 2, ov: 9 }),
              ),
              tf: RIM(0xe8d7ae, 0x8f908a),
            });
            V.box(2, 2, 0, 7, 7, H + 14, SH(c, 0.95), { f: ANY(BAND(H + 8, H + 11, 0xf0efe6)), top: 0x8b3527 });
            V.hip(1, 1, H + 14, 9, 9, 0x5e6870);
            const truck = (x, y) => {
              V.box(x, y, 0, 4, 9, 1, 0x30343a);
              V.box(x, y, 1, 4, 9, 3, 0xe0392b, { f: BAND(1, 2, 0xffffff) });
              V.box(x, y + 6, 4, 4, 2, 1, 0x9fd4e6);
              V.box(x + 1, y, 4, 2, 6, 1, 0xd9dcd6);
            };
            truck(10, 22);
            if (l > 0) truck(17, 22);
            if (l > 1) truck(24, 22);
          },
        },
        clinic: {
          s: 1,
          v: 1,
          h: 28,
          fn(V, l) {
            V.gnd(0, 0, 16, 16, PAVE);
            const H = 8 + l * 5;
            V.box(1, 1, 0, 14, 11, H, 0xf4f6f4, {
              f: ANY(RECT(6, 0, 3, 4, 0x5fa3c9), CROSS(3, H - 4, 0xd93a2f), WN(0x7fb6d4, { su: 4, sv: 5, hv: 2, ov: 2 })),
              tf: (i, j) =>
                (Math.abs(i - 6.5) < 1 && Math.abs(j - 5) < 4) || (Math.abs(j - 5) < 1.5 && Math.abs(i - 6.5) < 4)
                  ? 0xd93a2f
                  : 0xd5dad7,
            });
            V.car(9, 13, 0, 0xf4f6f4);
            V.box(1, 13, 0, 5, 2, 1, 0x5da343);
          },
        },
        hospital: {
          s: 3,
          v: 1,
          h: 64,
          fn(V, l) {
            V.gnd(0, 0, 48, 48, PAVE);
            V.gnd(0, 38, 48, 10, TARMAC);
            V.gnd(2, 32, 14, 5, LAWN);
            const H = 20 + l * 8,
              w = 0xf2f5f3;
            const f = WN(0x6aa9c8, { su: 4, wu: 3, sv: 5, hv: 3, ov: 2, lit: 0.2 });
            V.box(2, 3, 0, 14, 28, H - 8, w, { f, tf: RIM(0xffffff, 0xb3bab7) });
            V.box(16, 3, 0, 29, 16, H, w, {
              f: ANY(CROSS(14, H - 5, 0xd93a2f), CROSS(8, H - 5, 0xd93a2f, 1), f),
              tf: RIM(0xffffff, 0xb3bab7),
            });
            V.box(18, 19, 0, 16, 12, 9, 0xe3ebe9, {
              f: ANY(RECT(3, 0, 10, 5, 0x9fd4e6), BAND(6, 8, 0xd93a2f)),
              tf: RIM(0xffffff, 0xc4cbc8),
            });
            V.cyl(30, 11, H, 1, 7, 0x4a5258, { top: 0x4a5258 });
            for (let k = -3; k < 4; k++) {
              V.dot(27, 11 + k, H, 0xffffff);
              V.dot(32, 11 + k, H, 0xffffff);
            }
            for (let k = 27; k < 33; k++) V.dot(k, 11, H, 0xffffff);
            V.box(5, 8, H - 8, 6, 6, 2, 0x9aa6a8);
            V.car(8, 41, 0, 0xffffff);
            V.car(20, 41, 0, 0xffffff);
            V.box(10, 42, 3, 1, 1, 1, 0xe8432f);
            V.box(22, 42, 3, 1, 1, 1, 0xe8432f);
            V.car(34, 41, 0, 0x3f77bf);
            V.tree(5, 34, 2.4, 1);
            V.tree(11, 34, 2.4, 1);
            V.tree(41, 26, 2.8, 1);
            V.tree(41, 33, 2.4, 1);
          },
        },
        school: {
          s: 2,
          v: 1,
          h: 40,
          fn(V, l) {
            V.gnd(0, 0, 32, 32, LAWN);
            V.gnd(17, 20, 13, 10, (x, y) => (x === 17 || y === 20 || x === 29 || y === 29 || x === 23 ? 0xf0e6d0 : 0xc77a52));
            V.gnd(8, 18, 3, 14, PAVE);
            const H = 9 + l * 4,
              c = 0xd99a55;
            V.box(2, 3, 0, 28, 13, H, c, {
              f: ANY(RECT(6, 0, 4, 4, 0x4b3528), BAND(H - 1, H, 0xf4e6b8), WN(0x6aa9c8, { su: 5, wu: 3, sv: 5, hv: 2, ov: 2 })),
              top: 0x8f948f,
            });
            V.gable(1, 2, H, 30, 15, 0, 0xa6493a, c, 0.55);
            V.box(7, 9, H, 5, 8, 7, 0xf0e2c0, { f: CROSS(2, 4, 0x35556b) });
            V.hip(6, 8, H + 7, 7, 9, 0xa6493a);
            V.line(4, 25, 0, 4, 25, 14, 0xd5d8d2);
            V.box(5, 25, 11, 5, 1, 3, 0x2f7dc0);
            if (l > 0) {
              V.box(2, 16, 0, 5, 6, H - 3, SH(c, 0.95), { f: WN(0x6aa9c8, { su: 3, sv: 5 }), top: 0x9a9d99 });
            }
            V.tree(14, 27, 2.6, 1);
          },
        },
        univ: {
          s: 3,
          v: 1,
          h: 60,
          fn(V, l) {
            V.gnd(0, 0, 48, 48, LAWN);
            V.gnd(22, 16, 4, 32, PAVE);
            V.gnd(4, 32, 42, 4, PAVE);
            const c = 0xcfa777,
              r = 0x4f8f78,
              H = 13 + l * 4;
            const f = ANY(BAND(0, 1, 0x9c7a55), WN(0x4f7488, { su: 4, wu: 2, sv: 6, hv: 4, ov: 2 }));
            V.box(3, 3, 0, 42, 13, H, c, { f });
            V.gable(2, 2, H, 44, 15, 0, r, c, 0.6);
            V.box(3, 16, 0, 12, 15, H - 3, c, { f });
            V.gable(2, 16, H - 3, 14, 16, 1, r, c, 0.6);
            if (l > 0) {
              V.box(33, 16, 0, 12, 15, H - 3, c, { f });
              V.gable(32, 16, H - 3, 14, 16, 1, r, c, 0.6);
            }
            V.box(20, 11, 0, 8, 8, H + 16, 0xe3cda6, {
              f: ANY(
                RECT(2, 0, 4, 6, 0x4b3528),
                RECT(2, H + 9, 4, 4, 0xfdfbf0),
                RECT(2, H + 9, 4, 4, 0xfdfbf0, 1),
                WN(0x4f7488, { su: 4, ou: 2, wu: 1, sv: 6, hv: 3, ov: 9 }),
              ),
            });
            V.hip(19, 10, H + 16, 10, 10, r, 1.6);
            V.cyl(24, 40, 0, 2, 4, 0xd5d3c4, { top: 0x55b2d8 });
            for (const [x, y] of [
              [7, 41],
              [14, 40],
              [35, 41],
              [42, 40],
              [29, 25],
              [18, 26],
            ])
              V.tree(x, y, 3, 1);
          },
        },
        park: {
          s: 1,
          v: 3,
          h: 24,
          fn(V, l, v) {
            V.gnd(0, 0, 16, 16, noisy(0x6fae42, 0.1));
            if (v === 0) {
              V.gnd(7, 0, 2, 16, 0xd8c897);
              V.gnd(0, 7, 16, 2, 0xd8c897);
              V.tree(3, 3, 3, 2);
              V.tree(12, 12, 3, 2);
              V.tree(12, 3, 2.4, 1);
            }
            if (v === 1) {
              V.gnd(4, 4, 9, 8, (x, y) => ((x - 8) ** 2 + (y - 7.5) ** 2 < 17 ? 0x55b2d8 : 0));
              V.tree(2, 12, 3, 2);
              V.tree(13, 2, 3, 2);
            }
            if (v === 2) {
              V.gnd(3, 5, 10, 8, 0xe3cf94);
              V.box(4, 6, 0, 1, 5, 5, 0xc9432f);
              V.box(9, 6, 0, 1, 5, 5, 0xc9432f);
              V.box(4, 8, 5, 6, 1, 1, 0xe0b53a);
              V.line(11, 11, 0, 11, 7, 4, 0x3f8fc8);
              V.tree(2, 2, 2.8, 2);
              V.tree(13, 13, 2.2, 1);
            }
            if (l > 0)
              for (let i = 0; i < 9; i++)
                V.gnd(1 + (hash2(i, v) % 14), 1 + (hash2(v, i) % 14), 1, 1, [0xe8567a, 0xffd24a, 0xf4f4f0][i % 3]);
            if (l > 1) {
              V.cyl(8, 8, 0, 2, 2.4, 0xd5d3c4);
              V.box(7, 7, 2, 2, 2, 6, 0x8fa39a);
            }
          },
        },
        bigpark: {
          s: 2,
          v: 1,
          h: 28,
          fn(V, l) {
            V.gnd(0, 0, 32, 32, (x, y) => {
              const q = Math.hypot(x - 18, (y - 13) * 1.15);
              return q < 8 ? 0x4fa9d2 : q < 9.4 ? 0xe3cf94 : Math.abs(q - 12.5) < 1.2 ? 0xd8c897 : noisy(0x6fae42, 0.1)(x, y);
            });
            for (const [x, y, r] of [
              [3, 3, 3],
              [9, 3, 2.6],
              [3, 10, 2.6],
              [28, 3, 3],
              [29, 26, 3],
              [3, 27, 3],
              [10, 28, 2.6],
              [22, 29, 2.6],
            ])
              V.tree(x, y, r, 2);
            V.cyl(6, 19, 0, 1, 3.6, 0xe6e6da);
            for (const [x, y] of [
              [4, 17],
              [8, 17],
              [4, 21],
              [8, 21],
            ])
              V.box(x, y, 1, 1, 1, 5, 0xffffff);
            V.cyl(6.5, 19.5, 6, 3, (k) => 4 - k * 1.3, 0xc9553b);
            if (l > 0)
              for (let i = 0; i < 16; i++)
                V.gnd(hash2(i, 3) % 31, 22 + (hash2(3, i) % 9), 1, 1, [0xe8567a, 0xffd24a, 0xf4f4f0][i % 3]);
            if (l > 1) {
              V.box(17, 12, 0, 2, 2, 9, 0xbfeaf6);
              V.blob(18, 13, 9, 2.6, 2, [0x9fdcf0, 0xdff6fb, 0xffffff]);
            }
          },
        },
        plaza: {
          s: 1,
          v: 1,
          h: 28,
          fn(V, l) {
            V.gnd(0, 0, 16, 16, (x, y) => (((x >> 1) + (y >> 1)) & 1 ? 0xd9cdb0 : 0xc7b792));
            V.gnd(0, 0, 16, 16, (x, y) => (!x || !y || x === 15 || y === 15 ? 0xa89a78 : 0));
            if (l < 2) {
              V.cyl(8, 8, 0, 2, 4.4, 0xd5d3c4, { top: 0x55b2d8 });
              V.box(7, 7, 2, 2, 2, 3 + l * 2, 0xd5d3c4);
              V.blob(8, 8, 6 + l * 2, 1.8, 1.4, [0x9fdcf0, 0xffffff]);
            } else {
              V.cyl(8, 8, 0, 2, 4.4, 0xd5d3c4);
              for (let k = 0; k < 17; k++)
                V.box(k > 14 ? 7 : 6, k > 14 ? 7 : 6, 2 + k, k > 14 ? 2 : 3, k > 14 ? 2 : 3, 1, 0xe8dcc0);
            }
            V.box(1, 13, 0, 4, 1, 2, 0x8a5a35);
            V.box(13, 2, 0, 1, 4, 2, 0x8a5a35);
            V.box(1, 1, 0, 2, 2, 3, 0x5da343);
            V.box(13, 13, 0, 2, 2, 3, 0x5da343);
          },
        },
      };

      /* ---------- roads and bridges ---------- */
      // Neighbour bits: 1 = x-1, 2 = y-1, 4 = x+1, 8 = y+1
      const ROAD_HW = [0, 5, 5, 7];
      function roadCell(type, m, x, y) {
        const hw = ROAD_HW[type],
          ax = Math.abs(x - 7.5),
          ay = Math.abs(y - 7.5);
        const mid = ax < hw && ay < hw;
        const on = mid || (ay < hw && (x < 8 ? m & 1 : m & 4)) || (ax < hw && (y < 8 ? m & 2 : m & 8));
        const n = (m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1) + ((m >> 3) & 1);
        if (type === 1) {
          if (!on) return 0;
          const edge = mid
            ? (!(m & (x < 8 ? 1 : 4)) && ax > hw - 1.6) || (!(m & (y < 8 ? 2 : 8)) && ay > hw - 1.6)
            : Math.min(ax, ay) > hw - 1.6;
          if (edge && hash2(x + m, y * 3) % 5 < 2) return 0;
          const rut = Math.min(ax, ay) > 1.6 && Math.min(ax, ay) < 3 && !mid;
          return SH(rut ? 0x93703f : edge ? 0xb18b58 : 0xa67f4d, 1 + ((hash2(x * 5, y * 7) % 5) - 2) * 0.025);
        }
        const walk = type === 2 ? 0xb9bbb1 : 0xc6c9c4,
          tar = type === 2 ? 0x53565f : 0x41444d;
        if (!on) {
          const near =
            roadCellOn(type, m, x - 1, y) ||
            roadCellOn(type, m, x + 1, y) ||
            roadCellOn(type, m, x, y - 1) ||
            roadCellOn(type, m, x, y + 1);
          if (near) {
            // lit curb on the far side of the road, shaded curb on the near side
            const far = roadCellOn(type, m, x, y + 1) || roadCellOn(type, m, x + 1, y);
            return far ? (type === 3 ? 0xf4f6f1 : 0xd6d8ce) : type === 3 ? 0xbcbfb8 : 0x787b73;
          }
          return SH(walk, x % 4 === 0 || y % 4 === 0 ? 0.92 : 1);
        }
        const straightX = !(m & 2) && !(m & 8),
          straightY = !(m & 1) && !(m & 4);
        const rim = (y > 0 && !roadCellOn(type, m, x, y - 1)) || (x > 0 && !roadCellOn(type, m, x - 1, y));
        const base = SH(tar, (rim ? 0.82 : 1) + ((hash2(x * 5 + 1, y * 7) % 5) - 2) * 0.018);
        if (n >= 3) {
          if (type === 2 || n === 4) {
            if ((m & 1 && x > 0 && x < 3 && ay < hw - 0.5 && y & 1) || (m & 4 && x > 12 && x < 15 && ay < hw - 0.5 && y & 1))
              return 0xe4e4dc;
            if ((m & 2 && y > 0 && y < 3 && ax < hw - 0.5 && x & 1) || (m & 8 && y > 12 && y < 15 && ax < hw - 0.5 && x & 1))
              return 0xe4e4dc;
          }
          return base;
        }
        const lane = (p, q) => {
          if (type === 2) return p === 7 && q % 8 < 4 ? 0xf6f3dc : 0;
          if (p === 7 || p === 8) return p === 7 ? 0xffc846 : 0xcf9a2a;
          return (p === 4 || p === 11) && q % 8 < 3 ? 0xe8e8e0 : 0;
        };
        if (straightX && !straightY) return lane(y, x) || base;
        if (straightY && !straightX) return lane(x, y) || base;
        if (
          type === 3 &&
          Math.min(ax, ay) < 1 &&
          (Math.max(ax, ay) > 1 ? on && (ax > ay ? m & (x < 8 ? 1 : 4) : m & (y < 8 ? 2 : 8)) : 1)
        )
          return 0xe0a834;
        return base;
      }
      function roadCellOn(type, m, x, y) {
        if (x < 0 || y < 0 || x > 15 || y > 15) return false;
        const hw = ROAD_HW[type],
          ax = Math.abs(x - 7.5),
          ay = Math.abs(y - 7.5);
        return (ax < hw && ay < hw) || (ay < hw && (x < 8 ? m & 1 : m & 4)) || (ax < hw && (y < 8 ? m & 2 : m & 8));
      }
      const WATER_Z = 4; // water surface sits this many pixels below the land

      const DECO_ART = {
        pine0: (V) => {
          V.box(7, 7, 0, 2, 2, 3, 0x5c4028);
          V.cyl(8, 8, 3, 15, (k) => (k < 6 ? 5 - k * 0.55 : k < 11 ? 4.2 - (k - 6) * 0.6 : 2.4 - (k - 11) * 0.6), PINE[2], {
            f: (k, x, y) =>
              PINE[clamp(1 + (y > x ? 1 : 0) + (k % 5 === 0 ? -1 : 0) + (hash2((x * 9) | 0, k) % 3 === 0 ? 1 : 0), 0, 3)],
          });
        },
        pine1: (V) => {
          V.box(7, 7, 0, 2, 2, 3, 0x5c4028);
          V.cyl(8, 8, 2, 11, (k) => (k < 5 ? 4.2 - k * 0.5 : 3 - (k - 5) * 0.5), PINE[1], {
            f: (k, x, y) => PINE[clamp((y > x ? 2 : 1) + (hash2((x * 9) | 0, k) % 3 === 0 ? 1 : 0), 0, 3)],
          });
        },
        oak0: (V) => {
          V.box(7, 7, 0, 2, 2, 5, 0x6b4a2b);
          V.blob(8, 8, 9, 5.2, 5, OAK);
        },
        oak1: (V) => {
          V.box(7, 8, 0, 2, 1, 4, 0x6b4a2b);
          V.blob(6.5, 9, 7, 4, 4, OAK);
          V.blob(10, 7, 9, 4, 4, OAK);
        },
        bush: (V) => {
          V.blob(6, 9, 2, 3, 2.6, OAK);
          V.blob(11, 6, 1.6, 2.4, 2.2, OAK);
        },
        palm: (V) => {
          for (let k = 0; k < 11; k++) V.box(7 + (k > 6 ? 1 : 0), 7, k, 1, 1, 1, k & 1 ? 0x9a7547 : 0x86643b);
          for (let a = 0; a < 7; a++) {
            const q = a * 0.9;
            V.line(8, 7, 11, 8 + Math.cos(q) * 5, 7 + Math.sin(q) * 5, 8 + (a % 2), a % 2 ? 0x4f9a46 : 0x6fb653);
          }
          V.dot(8, 7, 11, 0x6fb653);
        },
        rock: (V) => {
          V.blob(7, 8, 1.5, 4, 3.2, [0x6d7274, 0x858b8c, 0xa0a6a5, 0xbcc1bf]);
          V.blob(12, 11, 0.8, 2.2, 1.8, [0x6d7274, 0x858b8c, 0xa0a6a5]);
        },
        flower: (V) => {
          for (let i = 0; i < 9; i++)
            V.gnd(2 + (hash2(i, 77) % 12), 2 + (hash2(77, i) % 12), 1, 1, [0xffd24a, 0xf2f2ea, 0xe8729a][i % 3]);
        },
      };
      const DECO = [
        null,
        ['pine0', 'pine1'],
        ['oak0', 'oak1'],
        ['bush', 'bush'],
        ['palm', 'palm'],
        ['rock', 'rock'],
        ['flower', 'flower'],
      ];

      const GRASS = [0x6f9f42, 0x78a946, 0x81b14b, 0x8bb952],
        SANDC = 0xe2cf97,
        SHAL = 0x4b97c6,
        DEEP = OCEAN;
      const CARC = [0xd8412f, 0x3f77bf, 0xf0f0ea, 0x2f353d, 0xe0b53a, 0x5a9a4c];
      const Spr = {
        b: {},
        ground: [],
        deco: [],
        road: [[], [], [], []],
        deck: [[], [], [], []],
        rail: [[], [], [], []],
        cable: [[], []],
        car: [],
        foam: [],
      };

      function* bakeSprites() {
        Atlas.init();
        bakeGround();
        yield 'Mowing the grass';
        for (const k in DECO_ART) {
          const V = new Vox(16, 16, 20);
          V.ink = !k.startsWith('rubble') && k !== 'flower';
          if (/pine|oak|jungle|willow|palm|cactus|deadtree/.test(k)) groundShadow(V, 10.5, 7, 4.8, 3.6, 72);
          else if (k === 'bush' || k === 'rock') groundShadow(V, 10, 8, 5, 4, 55);
          DECO_ART[k](V);
          Atlas.add(k, V);
        }
        for (const d of DECO) Spr.deco.push(d && d.map((k) => Atlas.sprites[k]));
        yield 'Planting trees';
        for (let t = 1; t <= 3; t++)
          for (let m = 0; m < 16; m++) {
            const V = new Vox(16, 16, 4);
            V.gnd(0, 0, 16, 16, (x, y) => roadCell(t, m, x, y));
            Spr.road[t][m] = Atlas.add('r' + t + m, V);
            Spr.deck[t][m] = Atlas.add('b' + t + m, bridgeDeck(t, m));
            Spr.rail[t][m] = Atlas.add('f' + t + m, bridgeRail(t, m));
          }
        for (let ax = 0; ax < 2; ax++) for (let k = 0; k < 3; k++) Spr.cable[ax][k] = Atlas.add('c' + ax + k, cableStay(ax, k));
        yield 'Laying asphalt';
        bakeVehicles();
        bakeFx();
        Spr.puff.chim = [0, 0, 0, 1, 1, 2].map((k) => Spr.puff.grey[k]); // thin wisps
        bakeExtras();
        yield 'Fuelling the buses';
        const label = {
          low: 'Building homes',
          shop: 'Opening shops',
          workshop: 'Firing up factories',
          wind: 'Raising turbines',
          nuke: 'Cooling the reactor',
          wtower: 'Filling water towers',
          police: 'Hiring officers',
          school: 'Ringing the school bell',
        };
        let msg = 'Building homes';
        Atlas.dy0 = Atlas.y;
        for (const k in ART) {
          const A = ART[k], lvls = A.L || 3;
          msg = label[k] || msg;
          Spr.b[k] = [];
          for (let l = 0; l < lvls; l++) {
            Spr.b[k][l] = [];
            for (let v = 0; v < A.v; v++) {
              const V = new Vox(A.s * 16, A.s * 16, A.h);
              V.ink = true;
              A.fn(V, l, v);
              Spr.b[k][l][v] = Atlas.add(k + l + v, V);
            }
            yield msg;
          }
        }
        Atlas.dy1 = Atlas.y + Atlas.rowH;
        Atlas.maxAy = 0;
        for (const set of Object.values(Spr.b)) for (const lv of set) for (const sp of lv) Atlas.maxAy = Math.max(Atlas.maxAy, sp.ay);
        HEADS[1] = (Atlas.maxAy >> 1) + 6;
        HEADS[2] = (Atlas.maxAy >> 2) + 6;
        Atlas.finish();
        yield 'Opening the gates';
      }
      function waterRender(V) {
        // flat diamond, anchored WATER_Z below ground level
        const W = 32,
          H = 20,
          out = new Uint32Array(W * H);
        for (let y = 0; y < 16; y++)
          for (let x = 0; x < 16; x++) {
            const c = V.g[y * 16 + x];
            if (c) {
              const p = (((x + y) >> 1) + 4) * W + 16 + x - y;
              out[p] = c;
              out[p - 1] = c;
            }
          }
        return { W, H, out, ax: 16, ay: 4 - WATER_Z };
      }
      const DECK_HW = [0, 5, 7, 8],
        RAILC = [0, 0x9c6c3d, 0xdfe1da, 0xd8503c],
        POST = [0, 5, 1, 4];
      function onDeck(t, m, x, y) {
        const hw = DECK_HW[t],
          ax = Math.abs(x - 7.5),
          ay = Math.abs(y - 7.5);
        return (ax < hw && ay < hw) || (ay < hw && (x < 8 ? m & 1 : m & 4)) || (ax < hw && (y < 8 ? m & 2 : m & 8));
      }
      function railPost(V, t, m, x, y, q) {
        if (!onDeck(t, m, x, y)) return;
        const c = RAILC[t];
        V.put(x, y, 4, ABGR(c), ABGR(c), ABGR(SH(c, 0.75)));
        if (q % POST[t] === 0) V.put(x, y, 5, ABGR(SH(c, 1.1)), ABGR(c), ABGR(SH(c, 0.75)));
      }
      /** Bridge deck, pillars and back railings. Wood, concrete or steel depending on the road. */
      function bridgeDeck(t, m) {
        const V = new Vox(16, 16, 8, WATER_Z),
          side = [0, 0x7a5430, 0xb9bcb4, 0x8a99a3][t],
          alongX = !(m & 10),
          a = 8 - DECK_HW[t];
        for (let y = 0; y < 16; y++)
          for (let x = 0; x < 16; x++) {
            if (!onDeck(t, m, x, y)) continue;
            const p = alongX ? x : y,
              q = alongX ? y : x;
            const pil =
              t === 1
                ? (p === 3 || p === 12) && (q === 3 || q === 12)
                : t === 2
                  ? p > 5 && p < 10 && q > 1 && q < 14
                  : p > 5 && p < 10 && (q < 4 || q > 11);
            if (pil) for (let z = 0; z < 2; z++) V.put(x, y, z, ABGR(side), ABGR(SH(side, 0.8)), ABGR(SH(side, 0.55)));
            const c =
              t === 1
                ? SH(0xb58450, p % 3 === 0 ? 0.8 : 1 + ((hash2(p, q >> 2) % 3) - 1) * 0.05)
                : roadCell(t, m, x, y) || 0xc9cbc3;
            for (let z = 2; z < 4; z++)
              V.put(x, y, z, ABGR(c), ABGR(SH(side, z === 3 ? 1.08 : 0.82)), ABGR(SH(side, z === 3 ? 0.8 : 0.6)));
          }
        for (let q = 0; q < 16; q++) {
          if (!(m & 2)) railPost(V, t, m, q, a, q);
          if (!(m & 1)) railPost(V, t, m, a, q, q);
        }
        return V;
      }
      /** Front railings are a separate sprite so they can be drawn over the traffic. */
      function bridgeRail(t, m) {
        const V = new Vox(16, 16, 8, WATER_Z),
          b = 7 + DECK_HW[t];
        for (let q = 0; q < 16; q++) {
          if (!(m & 8)) railPost(V, t, m, q, b, q);
          if (!(m & 4)) railPost(V, t, m, b, q, q);
        }
        return V;
      }
      function cableStay(ax, k) {
        // k: 0 = pylon tile, 1 = tile after the pylon, 2 = tile before it
        const V = new Vox(16, 16, 36, WATER_Z),
          H = 26,
          P = 0xd8503c,
          C = 0xf0f3f2;
        const put = (p, q, z, c) => (ax ? V.dot(q, p, z + WATER_Z, c) : V.dot(p, q, z + WATER_Z, c));
        for (const q of [0, 15]) {
          for (const reach of [12, 18, 24])
            for (let p = 0; p < 16; p++) {
              const d = k === 0 ? Math.abs(p - 7.5) : k === 1 ? p + 8.5 : 24 - p - 0.5;
              if (d < reach) {
                const z = (H - 3) * (1 - d / reach);
                if (z >= 1) put(p, q, Math.round(z), C);
              }
            }
          if (k === 0)
            for (let z = 0; z < H; z++) {
              put(7, q, z, P);
              put(8, q, z, SH(P, 0.9));
            }
        }
        if (k === 0)
          for (let q = 0; q < 16; q++) {
            put(7, q, H - 2, P);
            put(8, q, H - 2, P);
            put(7, q, H - 9, SH(P, 0.85));
          }
        return V;
      }
      function bakeVehicles() {
        const kinds = CARC.map((c) => ({ c, len: 7, h: 'car' }));
        kinds.push(
          { c: 0xf6c12f, len: 7, h: 'taxi' },
          { c: 0xe9ebe6, len: 8, h: 'van' },
          { c: 0x3f77a5, len: 10, h: 'truck' },
          { c: 0xc9553b, len: 10, h: 'truck' },
          { c: 0xd8412f, len: 12, h: 'bus' },
        );
        for (const k of kinds) {
          const set = [];
          for (let dir = 0; dir < 4; dir++) {
            // 0:-x 1:-y 2:+x 3:+y
            const V = new Vox(16, 16, 8),
              L = k.len,
              W = 4,
              along = dir & 1,
              fwd = dir > 1,
              o = 8 - (L >> 1);
            const B = (p, z, len, h, c, op) => {
              const a = fwd ? p : L - p - len;
              along ? V.box(6, o + a, z, W, len, h, c, op) : V.box(o + a, 6, z, len, W, h, c, op);
            };
            B(0, 0, L, 1, 0x24282e);
            if (k.h === 'car' || k.h === 'taxi') {
              B(0, 1, L, 1, k.c);
              B(1, 2, 4, 1, 0x35505f, { top: SH(k.c, 1.08) });
              if (k.h === 'taxi') B(2, 3, 1, 1, 0xffffff);
            }
            if (k.h === 'van') {
              B(0, 1, L, 1, k.c);
              B(0, 2, 6, 2, k.c, { f: (u, v) => (v === 0 && u % 3 ? 0x35505f : 0) });
            }
            if (k.h === 'truck') {
              B(0, 1, 7, 4, 0xe9ebe6, { f: (u, v) => (v === 1 ? k.c : 0) });
              B(7, 1, 3, 3, k.c, { f: (u, v) => (v === 1 ? 0x35505f : 0) });
            }
            if (k.h === 'bus') B(0, 1, L, 4, k.c, { f: (u, v) => (v > 0 && v < 3 && u % 3 ? 0xbfe0ea : 0), top: 0xf0e6d8 });
            B(L - 1, 1, 1, 1, 0xfff3b8);
            for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (!V.T[y * 16 + x] && ((x > 1 && V.T[y * 16 + x - 2]) || (x > 0 && y < 15 && V.T[(y + 1) * 16 + x - 1]))) V.g[y * 16 + x] = (80 << 24) >>> 0;
            B(0, 1, 1, 1, 0xb52a20);
            set.push(Atlas.add('car' + Spr.car.length + dir, V));
          }
          Spr.car.push(set);
        }
        // emergency vehicles: police car, ambulance and fire engine, each facing four ways
        const emg = [
          { body: 0xf2f5f5, len: 8, light: 0x3f7fff, stripe: 0x2f5fb0 },
          { body: 0xfafafa, len: 9, light: 0xff3b2f, stripe: 0xd93a2f, cross: 1 },
          { body: 0xd93a2f, len: 12, light: 0xff8a1f, stripe: 0xf0e6d8, ladder: 1 },
          { body: 0x4a7f2f, len: 12, light: 0xb8e07a, stripe: 0xe8e8e2, compactor: 1 }
        ];
        for (const k of emg) {
          const set = [];
          for (let dir = 0; dir < 4; dir++) {
            const V = new Vox(16, 16, 10), L = k.len, along = dir & 1, fwd = dir > 1, o = 8 - (L >> 1);
            const B = (p, z, len, h, c, op) => { const a = fwd ? p : L - p - len; along ? V.box(6, o + a, z, 4, len, h, c, op) : V.box(o + a, 6, z, len, 4, h, c, op); };
            B(0, 0, L, 1, 0x24282e); B(0, 1, L, k.ladder ? 4 : 3, k.body, { f: (u, v) => (v === 1 ? k.stripe : 0) });
            if (k.cross) B(2, 2, 3, 1, 0xd93a2f);
            if (k.ladder) { B(1, 4, 2, 1, 0xe6e9e4); V.box(along ? 7 : o + 1, along ? o + 1 : 7, 5, along ? 1 : 9, along ? 9 : 1, 1, 0xcfd6d9); }
      if (k.compactor) { B(1, 4, 6, 2, 0x6f9f4a); V.box(along ? 7 : o + 1, along ? o + 1 : 7, 6, along ? 1 : 9, along ? 9 : 1, 1, 0xb8e07a); }
            B(L - 3, k.ladder ? 4 : 3, 3, 1, 0x9fd4e6, { top: k.body });
            V.box(along ? 6 : o + 2, along ? o + 2 : 6, k.ladder ? 5 : 4, along ? 4 : 1, along ? 1 : 4, 1, 0x2b3138);
            V.dot(along ? 6 : o + 2, along ? o + 2 : 6, k.ladder ? 6 : 5, k.light);
            V.dot(along ? 9 : o + 4, along ? o + 4 : 6, k.ladder ? 6 : 5, 0xffffff);
            B(L - 1, 1, 1, 1, 0xfff3b8); B(0, 1, 1, 1, 0xb52a20);
            for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (!V.T[y * 16 + x] && ((x > 1 && V.T[y * 16 + x - 2]) || (x > 0 && y < 15 && V.T[(y + 1) * 16 + x - 1]))) V.g[y * 16 + x] = (80 << 24) >>> 0;
            set.push(Atlas.add('car' + Spr.car.length + dir, V));
          }
          Spr.car.push(set);
        }
      }
      /** Ascii art to raw sprite, anchored at its bottom centre. */
      const INK = {
        k: 0x1c2a2e,
        w: 0xffffff,
        y: 0xffc73a,
        o: 0xe8842f,
        r: 0xd93a2f,
        b: 0x2f7dc0,
        c: 0x5cc0e8,
        g: 0x4f9a3c,
        G: 0x2f6a2c,
        s: 0xb9c2bf,
        S: 0x6b7779,
        n: 0x8a5a35,
        p: 0xe8729a,
        l: 0xcfe07a,
      };
      function asciiRaw(rows) {
        const H = rows.length,
          W = Math.max(...rows.map((r) => r.length)),
          out = new Uint32Array(W * H);
        rows.forEach((r, y) =>
          [...r].forEach((ch, x) => {
            if (INK[ch] !== undefined) out[y * W + x] = ABGR(INK[ch]);
          }),
        );
        return { W, H, out, ax: W >> 1, ay: H };
      }
      function bakeFx() {
        Spr.puff = {};
        for (const [k, cols] of Object.entries({
          grey: [0x9a9c98, 0xb4b6b1, 0xcdcfca],
          dark: [0x4d4f50, 0x67696a, 0x85878a],
          steam: [0xd3dcde, 0xe9eff0, 0xffffff],
          dust: [0xa58c63, 0xc2a97d, 0xdcc79c],
        })) {
          Spr.puff[k] = [];
          for (let f = 0; f < 6; f++) {
            const S = 16,
              out = new Uint32Array(S * S),
              r = 1.6 + f * 1.05,
              al = [255, 245, 220, 180, 130, 70][f];
            for (let y = 0; y < S; y++)
              for (let x = 0; x < S; x++) {
                const dx = x - 7.5,
                  dy = y - 7.5;
                if (Math.hypot(dx, dy) > r + ((hash2(x >> 1, y >> (1 + f)) % 3) - 1) * 0.6) continue;
                out[y * S + x] = ((ABGR(cols[clamp(((-dy - dx) / r + 1.4) | 0, 0, 2)]) & 0xffffff) | (al << 24)) >>> 0;
              }
            Spr.puff[k].push(Atlas.addRaw('puff' + k + f, { W: S, H: S, out, ax: 8, ay: 8 }));
          }
        }
        const fl = [
          ['....o...', '...oo...', '..ooyo..', '..oyyoo.', '.ooyyyo.', '.oyywyo.', '.oyywyo.', '..oyyo..'],
          ['...o....', '..oo..o.', '..oyo.o.', '.ooyyoo.', '.oyyyyo.', '.oywwyo.', '.oyywyo.', '..oyyo..'],
          ['.....o..', '.o..oo..', '.oo.oyo.', '.oyooyo.', '.oyyyyo.', '.oywwyo.', '.oywyyo.', '..oyyo..'],
        ];
        Spr.flame = fl.map((r, i) => Atlas.addRaw('flame' + i, asciiRaw(r)));
        const bal = (n, rows) => (Spr[n] = Atlas.addRaw(n, asciiRaw(rows)));
        bal('noPower', [
          '.kkkkkkk.',
          'kwwwwoowk',
          'kwwwoowwk',
          'kwwoowwwk',
          'kwoooooowk'.slice(0, 9),
          'kwwwoowwk',
          'kwwoowwwk',
          'kwoowwwwk',
          '.kkkkkkk.',
          '...kkk...',
          '....k....',
        ]);
        bal('noWater', [
          '.kkkkkkk.',
          'kwwwbwwwk',
          'kwwwbwwwk',
          'kwwbbbwwk',
          'kwbbbbbwk',
          'kwbcbbbwk',
          'kwbbbbbwk',
          'kwwbbbwwk',
          '.kkkkkkk.',
          '...kkk...',
          '....k....',
        ]);
        bal('noRoad', [
          '.kkkkkkk.',
          'kwwSSSwwk',
          'kwwSwSwwk',
          'kwSSSSSwk',
          'kwSSwSSwk',
          'kwSSSSSwk',
          'kSSSwSSSk',
          'kSSSSSSSk',
          '.kkkkkkk.',
          '...kkk...',
          '....k....',
        ]);
        bal('radTile', ['..yyyy..', '.ykyyky.', 'ykkyykky', 'yyykkyyy', 'yyykkyyy', '.yykkyy.', '..kkkk..']);
        Spr.spark = [['w'], ['.w.', 'w.w'], ['ww.', '..w']].map((r, i) => Atlas.addRaw('spark' + i, asciiRaw(r)));
        // ghosts: flat translucent diamonds
        const dia = (n, c, a, edge) => {
          const out = new Uint32Array(32 * 16);
          for (let y = 0; y < 16; y++)
            for (let x = 0; x < 16; x++) {
              const e = x === 0 || y === 0 || x === 15 || y === 15;
              if (edge && !e) continue;
              const p = ((x + y) >> 1) * 32 + 16 + x - y,
                q = ((ABGR(e ? SH(c, 1.25) : c) & 0xffffff) | ((e ? 235 : a) << 24)) >>> 0;
              out[p] = q;
              out[p - 1] = q;
            }
          Spr[n] = Atlas.addRaw(n, { W: 32, H: 16, out, ax: 16, ay: 0 });
        };
        dia('ok', 0x58c24a, 120);
        dia('bad', 0xe0402f, 150);
        dia('wet', 0x59c6ee, 130);
        dia('pick', 0xffffff, 0, true);
        dia('old', 0xffc73a, 90);
        // boats for the world map
        Spr.boat = [0, 1].map((k) =>
          [0, 1].map((ax) => {
            const V = new Vox(16, 16, 20, 2),
              B = (p, q, z, l, w, h, c, o) => (ax ? V.box(q, p, z, w, l, h, c, o) : V.box(p, q, z, l, w, h, c, o));
            if (k) {
              B(1, 5, 2, 14, 5, 2, 0x35505f, { top: 0xc9a26a });
              B(3, 6, 4, 7, 3, 3, 0xf0f3f1, { f: (u, v) => (v === 1 && u % 2 ? 0x2f7dc0 : 0) });
              B(5, 7, 7, 2, 1, 4, 0xd8412f);
            } else {
              B(4, 6, 2, 8, 3, 2, 0x8a5a35);
              B(8, 7, 4, 1, 1, 12, 0x6b4a2b);
              for (let z = 0; z < 10; z++) B(8 - ((9 - z) >> 1), 7, 5 + z, (9 - z) >> 1, 1, 1, 0xfaf6e8);
            }
            return Atlas.add('boat' + k + ax, V);
          }),
        );
        // clouds
        Spr.cloud = [0, 1, 2].map((i) => {
          const W = 96,
            H = 40,
            out = new Uint32Array(W * H),
            R = rng(i * 91 + 5),
            bl = [];
          for (let k = 0; k < 7; k++) bl.push([16 + R() * 64, 22 + R() * 6, 9 + R() * 9]);
          for (let y = 0; y < H; y++)
            for (let x = 0; x < W; x++) {
              let q = 0,
                up = 0;
              for (const [a, b, r] of bl) {
                const d = Math.hypot(x - a, (y - b) * 1.5);
                if (d < r) {
                  q = 1;
                  up = Math.max(up, (b - y) / r);
                }
              }
              if (q && y < 32)
                out[y * W + x] = ((ABGR(up > 0.1 ? 0xffffff : up > -0.15 ? 0xe6eff4 : 0xcddde7) & 0xffffff) | (235 << 24)) >>> 0;
            }
          return Atlas.addRaw('cloud' + i, { W, H, out, ax: 48, ay: 20 });
        });
      }

      /* ---------- UI icons ---------- */
      const ICONS = {
        coin: [
          '..kkkkk..',
          '.kyyyyyk.',
          'kyywkyyyk',
          'kywkkkyyk',
          'kywkyyyok',
          'kyykkkyok',
          'kyyyykyok',
          'kyykkkook',
          '.kyyoook.',
          '..kkkkk..',
        ],
        people: [
          '..kk..kk..',
          '.kppkkppk.',
          '.kppkkppk.',
          '..kk..kk..',
          '.kbbkkrrk.',
          'kbbbbkrrrk',
          'kbbbbkrrrk',
          'kbbbbkrrrk',
          '.kkkkkkkk.',
        ],
        smile: [
          '..kkkkk..',
          '.kyyyyyk.',
          'kyyyyyyyk',
          'kykyyykyk',
          'kykyyykyk',
          'kyyyyyyyk',
          'kykyyykyk',
          'kyykkkyok',
          '.kyyyook.',
          '..kkkkk..',
        ],
        meh: [
          '..kkkkk..',
          '.kyyyyyk.',
          'kyyyyyyyk',
          'kykyyykyk',
          'kykyyykyk',
          'kyyyyyyyk',
          'kyyyyyyyk',
          'kykkkkkok',
          '.kyyyook.',
          '..kkkkk..',
        ],
        sad: [
          '..kkkkk..',
          '.koooook.',
          'koooooook',
          'kokoookok',
          'kokoookok',
          'koooooook',
          'kookkkook',
          'kokoookok',
          '.koooook.',
          '..kkkkk..',
        ],
        bolt: ['....kkk.', '...kyyk.', '..kyyk..', '.kyykkk.', '.kyyyyk.', '.kkkyyk.', '..kyyk..', '..kyk...', '..kk....'],
        drop: ['...kk...', '...kbk..', '..kbbk..', '..kbbbk.', '.kbbbbk.', '.kcbbbbk', '.kcbbbbk', '.kbcbbk.', '..kkkk..'],
        pause: ['kkk..kkk', 'kkk..kkk', 'kkk..kkk', 'kkk..kkk', 'kkk..kkk', 'kkk..kkk', 'kkk..kkk', 'kkk..kkk'],
        play: ['kk......', 'kkkk....', 'kkkkkk..', 'kkkkkkkk', 'kkkkkkkk', 'kkkkkk..', 'kkkk....', 'kk......'],
        ff: ['k....k....', 'kk...kk...', 'kkk..kkk..', 'kkkk.kkkk.', 'kkkk.kkkk.', 'kkk..kkk..', 'kk...kk...', 'k....k....'],
        fff: [
          'k...k...k...',
          'kk..kk..kk..',
          'kkk.kkk.kkk.',
          'kkkkkkkkkkkk',
          'kkkkkkkkkkkk',
          'kkk.kkk.kkk.',
          'kk..kk..kk..',
          'k...k...k...',
        ],
        menu: ['kkkkkkkkk', 'kkkkkkkkk', '.........', 'kkkkkkkkk', 'kkkkkkkkk', '.........', 'kkkkkkkkk', 'kkkkkkkkk'],
        globe: [
          '...kkkk...',
          '.kkbggbkk.',
          '.kbbgggbk.',
          'kbbbbggbbk',
          'kggbbbbbbk',
          'kgggbbbgbk',
          '.kggbbggk.',
          '.kkbbbgkk.',
          '...kkkk...',
        ],
        save: [
          'kkkkkkkkk',
          'kbwwwwsbk',
          'kbwwwwsbk',
          'kbwwwwwbk',
          'kbbbbbbbk',
          'kbkkkkkbk',
          'kbkwskkbk',
          'kbkwskkbk',
          'kkkkkkkkk',
        ],
        sound: ['....kk....', '...kkk..k.', 'kkkkkk.k.k', 'kkkkkk.k.k', 'kkkkkk.k.k', 'kkkkkk.k.k', '...kkk..k.', '....kk....'],
        mute: ['....kk....', '...kkk....', 'kkkkkkr..r', 'kkkkkk.rr.', 'kkkkkk.rr.', 'kkkkkkr..r', '...kkk....', '....kk....'],
        layers: [
          '....kk....',
          '..kkggkk..',
          'kkggggggkk',
          '..kkggkk..',
          'kk..kk..kk',
          '..kk..kk..',
          'kk..kk..kk',
          '..kk..kk..',
          '....kk....',
        ],
        plus: ['...kk...', '...kk...', '...kk...', 'kkkkkkkk', 'kkkkkkkk', '...kk...', '...kk...', '...kk...'],
        minus: ['........', '........', '........', 'kkkkkkkk', 'kkkkkkkk', '........', '........', '........'],
        close: ['kk....kk', 'kkk..kkk', '.kkkkkk.', '..kkkk..', '..kkkk..', '.kkkkkk.', 'kkk..kkk', 'kk....kk'],
        lens: [
          '...kkkk.....',
          '..kccwck....',
          '.kccwwcck...',
          '.kcwwcccck..',
          '.kccccccck..',
          '.kcccccck...',
          '..kccccknk..',
          '...kkkk.knk.',
          '.........knk',
          '..........k.',
        ],
        dozer: [
          '....kkkkk...',
          '....kcckyk..',
          '....kcckykk.',
          'k...kyyyyyyk',
          'kk..kyyyyyyk',
          'ksk.kyoooyyk',
          'kskkkkkkkkkk',
          'kskkSkSkSkSk',
          'kkk.kkkkkkk.',
        ],
        up: [
          '.....kk.....',
          '....kggk....',
          '...kggggk...',
          '..kggggggk..',
          '.kkkkggkkkk.',
          '....kggk....',
          '.....kk.....',
          '....kyyk....',
          '...kyyyyk...',
          '..kkkyykkk..',
          '....kyyk....',
          '....kkkk....',
        ],
        star: [
          '....k....',
          '...kyk...',
          '...kyk...',
          'kkkkyykkk'.slice(0, 9),
          'kyyyyyyyk',
          '.kyyyyyk.',
          '.kyyyyyk.',
          'kyykkkyyk',
          'kkk...kkk',
        ],
        starOff: [
          '....k....',
          '...ksk...',
          '...ksk...',
          'kkksssskk'.slice(0, 9),
          'ksssssssk',
          '.ksssssk.',
          '.ksssssk.',
          'ksskkkssk',
          'kkk...kkk',
        ],
        dice: [
          'kkkkkkkkk',
          'kwwwwwwwk',
          'kwkwwwkwk',
          'kwwwwwwwk',
          'kwwwkwwwk',
          'kwwwwwwwk',
          'kwkwwwkwk',
          'kwwwwwwwk',
          'kkkkkkkkk',
        ],
        warn: [
          '....kk....',
          '...kyyk...',
          '...kyyk...',
          '..kykkyk..',
          '..kykkyk..',
          '.kyykkyyk.',
          '.kyyyyyyk.',
          'kyyykkyyyk',
          'kyyyyyyyyk',
          'kkkkkkkkkk',
        ],
        rad: [
          '..kkkkk..',
          '.kykkkyk.',
          'kyykkkyyk',
          'kyyykyyyk',
          'kyyykyyyk',
          'kkkyyykkk',
          'kkkkykkkk',
          '.kkyyykk.',
          '..kkkkk..',
        ],
        flag: [
          'kk.......',
          'kkrrrrr..',
          'kkrrrrrrr',
          'kkrrrrr..',
          'kkrrrrrrr',
          'kk.......',
          'kk.......',
          'kk.......',
          'kkkk.....',
        ],
        map: ['kkk..kkk..', 'kggkkgbkkk', 'kggkggbkbk', 'kgbkgbbkgk', 'kbbkgggkgk', 'kbgkbggkbk', 'kkkkbgbkbk', '...kkkkkkk'],
        tick: ['........gg', '.......ggg', 'gg....ggg.', 'ggg..ggg..', '.ggggg....', '..ggg.....', '...g......'],
        help: [
          '..kkkkk..',
          '.kkk.kkk.',
          '......kk.',
          '.....kkk.',
          '....kkk..',
          '....kk...',
          '.........',
          '....kk...',
          '....kk...',
        ],
        trash: ['...kkk...', 'kkkkkkkkk', '.kssSssk.', '.kssSssk.', '.kssSssk.', '.kssSssk.', '.kssSssk.', '..kkkkk..'],
      };
      const iconCache = {};
      function iconURL(name) {
        if (iconCache[name]) return iconCache[name];
        const r = asciiRaw(ICONS[name]),
          c = document.createElement('canvas');
        c.width = r.W;
        c.height = r.H;
        c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(r.out.buffer), r.W, r.H), 0, 0);
        return (iconCache[name] = { url: c.toDataURL(), w: r.W, h: r.H });
      }
      // Keep UI pixel-art slots empty until the custom Pixel icon set is supplied.
      const UI_PIXEL_ASSETS_ENABLED = false;
      let icon = (name, s = 2) => {
        if (!UI_PIXEL_ASSETS_ENABLED) return '';
        const i = iconURL(name);
        return `<img class="px" src="${i.url}" width="${i.w * s}" height="${i.h * s}" alt="">`;
      };
      /** Building sprite as an <img>, cropped to its opaque pixels. */
      const thumbCache = {};
      function thumb(sp, maxW = 64, maxH = 52) {
        if (!UI_PIXEL_ASSETS_ENABLED) return '';
        const key = sp.x + ',' + sp.y + ',' + maxW + ',' + maxH;
        if (thumbCache[key]) return thumbCache[key];
        const c = document.createElement('canvas');
        c.width = sp.w;
        c.height = sp.h;
        const g = c.getContext('2d', { willReadFrequently: true });
        g.drawImage((Atlas.day || Atlas.cv)[0], sp.x, sp.y, sp.w, sp.h, 0, 0, sp.w, sp.h);
        const d = new Uint32Array(g.getImageData(0, 0, sp.w, sp.h).data.buffer);
        let x0 = sp.w,
          x1 = 0,
          y0 = sp.h,
          y1 = 0;
        for (let y = 0; y < sp.h; y++)
          for (let x = 0; x < sp.w; x++)
            if (d[y * sp.w + x]) {
              x0 = Math.min(x0, x);
              x1 = Math.max(x1, x);
              y0 = Math.min(y0, y);
              y1 = Math.max(y1, y);
            }
        const w = x1 - x0 + 1,
          h = y1 - y0 + 1;
        let lod = 0;
        while (lod < 2 && (w >> lod > maxW || h >> lod > maxH)) lod++;
        const s = lod ? 1 : Math.max(1, Math.min(2, Math.floor(Math.min(maxW / w, maxH / h)))),
          o = document.createElement('canvas');
        o.width = w >> lod;
        o.height = h >> lod;
        o.getContext('2d').drawImage(
          (Atlas.day || Atlas.cv)[lod],
          (sp.x + x0) >> lod,
          (sp.y + y0) >> lod,
          w >> lod,
          h >> lod,
          0,
          0,
          w >> lod,
          h >> lod,
        );
        return (thumbCache[key] =
          `<img class="px" src="${o.toDataURL()}" width="${o.width * s}" height="${o.height * s}" alt="">`);
      }

      /* =====================================================================
   4. GAME DATA
   ===================================================================== */
      // cat: R C I power water civic. mw/kl > 0 = produced. pol = pollution, svc = [service, radius]
      const DEFS = [
        null,
        { id: 'low', name: 'Low-Density Homes', cat: 'R', cost: 100, cap: [8, 14, 22], up: 0, drag: 1, desc: 'Family houses' },
        {
          id: 'med',
          name: 'Medium-Density Flats',
          cat: 'R',
          cost: 450,
          cap: [32, 52, 80],
          up: 0,
          drag: 1,
          desc: 'Apartment blocks',
        },
        {
          id: 'high',
          name: 'High-Density Towers',
          cat: 'R',
          cost: 3600,
          cap: [210, 330, 500],
          up: 0,
          drag: 1,
          desc: 'High-rise living',
        },
        { id: 'shop', name: 'Corner Shop', cat: 'C', cost: 250, jobs: [8, 14, 22], up: 0, drag: 1, desc: 'Everyday goods' },
        { id: 'super', name: 'Supermarket', cat: 'C', cost: 2200, jobs: [60, 95, 140], up: 0, drag: 1, desc: 'Parking included' },
        {
          id: 'office',
          name: 'Office Tower',
          cat: 'C',
          cost: 7500,
          jobs: [190, 320, 500],
          up: 0,
          drag: 1,
          edu: 1,
          desc: 'Fills best near schools',
        },
        { id: 'mall', name: 'Shopping Mall', cat: 'C', cost: 12000, jobs: [280, 420, 620], up: 0, desc: 'Big retail draw' },
        {
          id: 'workshop',
          name: 'Workshop',
          cat: 'I',
          cost: 300,
          jobs: [14, 22, 34],
          up: 0,
          drag: 1,
          pol: [45, 5],
          desc: 'A little noisy',
        },
        {
          id: 'factory',
          name: 'Heavy Factory',
          cat: 'I',
          cost: 9000,
          jobs: [260, 390, 560],
          up: 0,
          pol: [150, 14],
          desc: 'Many jobs, heavy smog',
        },
        {
          id: 'tech',
          name: 'Tech Park',
          cat: 'I',
          cost: 11000,
          jobs: [170, 270, 410],
          up: 0,
          drag: 1,
          edu: 1,
          desc: 'Clean, needs schools',
        },
        { id: 'wind', name: 'Wind Turbine', cat: 'power', cost: 2500, mw: [10, 16, 24], up: 25, desc: 'Clean and small' },
        { id: 'solar', name: 'Solar Farm', cat: 'power', cost: 8500, mw: [36, 54, 80], up: 60, desc: 'Clean, takes space' },
        {
          id: 'coal',
          name: 'Coal Power Plant',
          cat: 'power',
          cost: 24000,
          mw: [180, 260, 360],
          up: 900,
          pol: [220, 20],
          desc: 'Cheap power, heavy smog',
        },
        {
          id: 'nuke',
          name: 'Nuclear Power Plant',
          cat: 'power',
          cost: 160000,
          mw: [1200, 1800, 2600],
          up: 5200,
          desc: 'High-output clean energy. Needs water within 3 tiles',
        },
        { id: 'wtower', name: 'Water Tower', cat: 'water', cost: 1500, kl: [70, 110, 160], up: 20, desc: 'Works anywhere' },
        {
          id: 'pump',
          name: 'Pumping Station',
          cat: 'water',
          cost: 5500,
          kl: [340, 520, 760],
          up: 140,
          use: 4,
          desc: 'Must touch water',
        },
        {
          id: 'treat',
          name: 'Water Treatment Plant',
          cat: 'water',
          cost: 22000,
          kl: [1300, 2000, 2900],
          up: 700,
          use: 14,
          pol: [-110, 16],
          desc: 'Big supply, cleans the area',
        },
        {
          id: 'police',
          name: 'Police Station',
          cat: 'civic',
          cost: 5000,
          up: 320,
          use: 2,
          svc: ['police', [18, 24, 31]],
          desc: 'Keeps streets safe',
        },
        {
          id: 'fire',
          name: 'Fire Station',
          cat: 'civic',
          cost: 5000,
          up: 320,
          use: 2,
          svc: ['fire', [18, 24, 31]],
          desc: 'Stops fires, guards reactors',
        },
        {
          id: 'clinic',
          name: 'Clinic',
          cat: 'civic',
          cost: 2500,
          up: 150,
          use: 1,
          svc: ['health', [11, 14, 18]],
          desc: 'Local health care',
        },
        {
          id: 'hospital',
          name: 'Hospital',
          cat: 'civic',
          cost: 18000,
          up: 1300,
          use: 10,
          svc: ['health', [28, 36, 46]],
          desc: 'City-wide health care',
        },
        {
          id: 'school',
          name: 'School',
          cat: 'civic',
          cost: 5500,
          up: 300,
          use: 2,
          svc: ['edu', [16, 21, 27]],
          desc: 'Educates workers',
        },
        {
          id: 'univ',
          name: 'University',
          cat: 'civic',
          cost: 26000,
          up: 1600,
          use: 8,
          svc: ['edu', [32, 42, 54]],
          desc: 'Staff for tech and offices',
        },
        {
          id: 'park',
          name: 'Pocket Park',
          cat: 'civic',
          cost: 180,
          up: 4,
          drag: 1,
          svc: ['park', [5, 6, 8]],
          desc: 'Lifts land value',
        },
        {
          id: 'bigpark',
          name: 'City Park',
          cat: 'civic',
          cost: 1100,
          up: 18,
          drag: 1,
          svc: ['park', [10, 12, 15]],
          desc: 'Lake and gazebo',
        },
        { id: 'plaza', name: 'Plaza', cat: 'civic', cost: 260, up: 5, drag: 1, svc: ['park', [6, 8, 10]], desc: 'Paved square' },
      ];
      const T = {};
      DEFS.forEach((d, i) => {
        if (d) {
          T[d.id] = i;
          d.s = ART[d.id].s;
          d.t = i;
        }
      });
      const upgradeCost = (d, lvl) => Math.round((d.cost * (lvl === 0 ? 0.7 : 1.1)) / 10) * 10;

      const ROADS = [
        null,
        { name: 'Dirt Road', bridge: 'Wooden Bridge', cost: 10, bcost: 60, up: 0.2, bup: 1, cap: 160, speed: 1.5, w: 1.7 },
        { name: 'Asphalt Road', bridge: 'Concrete Bridge', cost: 40, bcost: 220, up: 0.6, bup: 3, cap: 650, speed: 2.4, w: 1 },
        {
          name: 'Highway / Avenue',
          bridge: 'Cable-Stayed Bridge',
          cost: 130,
          bcost: 700,
          up: 1.8,
          bup: 8,
          cap: 2600,
          speed: 3.8,
          w: 0.6,
        },
      ];
      const SIZES = {
        small: { n: 128, name: 'Small' },
        medium: { n: 512, name: 'Medium' },
        large: { n: 1024, name: 'Large' },
        mega: { n: 2000, name: 'Mega' },
      };
      const TERRAINS = { plains: 'Plains', river: 'River Valley', island: 'Coastal Island' };
      const FIELDS = ['pol', 'police', 'fire', 'health', 'edu', 'park', 'land'];

      /* =====================================================================
   5. WORLD: TypedArray map storage
   terr: bits 0-2 ground (0 grass, 1 sand, 2 shallow, 3 deep), 3-5 deco, 6-7 shade
   ===================================================================== */
      class World {
        constructor(meta) {
          const n = (this.n = meta.n),
            N = (this.N = n * n);
          this.meta = meta;
          this.terr = new Uint8Array(N);
          this.road = new Uint8Array(N);
          this.bid = new Int32Array(N);
          this.comp = new Uint16Array(N);
          this.traf = new Uint16Array(N);
        this.zone = new Uint8Array(N);
        this.zones = new Int32Array(1024);
        this.nZones = 0;
        this.zscan = 0;
        this.rubble = new Set();
          this.cleared = new Set();
          this.roads = new Int32Array(1024);
          this.nRoads = 0;
          this.roadDirty = false;
          this.cap = 1024;
          this.nb = 0;
          this.free = [];
          this.bx = new Uint16Array(this.cap);
          this.by = new Uint16Array(this.cap);
          this.bt = new Uint8Array(this.cap);
          this.bl = new Uint8Array(this.cap);
          this.bv = new Uint8Array(this.cap);
          this.pop = new Uint16Array(this.cap);
          this.hap = new Uint8Array(this.cap);
          this.net = new Uint16Array(this.cap);
          this.acc = new Int32Array(this.cap);
          this.fl = new Uint8Array(this.cap);
          this.aux = new Float32Array(this.cap);
          this.born = new Float32Array(this.cap);
          this.stress = new Uint16Array(this.cap);
          this.age = new Uint16Array(this.cap);
          this.craters = new Set();
          const G = (this.G = Math.ceil(n / 4));
          this.f = {};
          for (const k of FIELDS) this.f[k] = new Uint8Array(G * G);
          this.shore = new Uint8Array(G * G);
          this.cash = meta.cash ?? 60000;
          this.day = meta.day ?? 0;
          this.tax = meta.tax ?? 9;
          this.rad = meta.rad || [];
          this.count = 0;
          this.netDirty = true;
          this.fieldDirty = true;
          this.scan = 0;
          this.stats = blankStats();
          this.sums = null;
          this.ratioP = new Float32Array(1);
          this.ratioW = new Float32Array(1);
          this.listeners = null;
        }
        get sandbox() {
          return this.meta.mode === 'sandbox' || this.meta.mode === 'premium';
        }
        get premiumMode() {
          return this.meta.mode === 'premium';
        }
        grow() {
          this.cap *= 2;
          for (const k of ['bx', 'by', 'bt', 'bl', 'bv', 'pop', 'hap', 'net', 'acc', 'fl', 'aux', 'born', 'stress', 'age']) {
            const a = new this[k].constructor(this.cap);
            a.set(this[k]);
            this[k] = a;
          }
        }
        inside(x, y) {
          return x >= 0 && y >= 0 && x < this.n && y < this.n;
        }
        water(i) {
          return (this.terr[i] & 7 | 1) === 3;
        }
        touch(x, y) {
          this.listeners && this.listeners(x, y);
        }
        /** 4-bit mask of neighbouring roads. */
        mask(x, y) {
          const n = this.n,
            i = y * n + x,
            r = this.road;
          return (
            (x > 0 && r[i - 1] ? 1 : 0) |
            (y > 0 && r[i - n] ? 2 : 0) |
            (x < n - 1 && r[i + 1] ? 4 : 0) |
            (y < n - 1 && r[i + n] ? 8 : 0)
          );
        }
        /** Rock and rubble stop roads, zones and buildings. */
        blocked(i) {
          const t = this.terr[i];
          return (t & 7) >= 4 || (t & 0x38) === 0x38;
        }
        roadCost(x, y, t) {
          // cost of making (x,y) a road of type t; -1 = blocked, 0 = nothing to do
          if (!this.inside(x, y)) return -1;
          const i = y * this.n + x,
            wet = this.water(i),
            key = wet ? 'bcost' : 'cost',
            old = this.road[i];
          if (this.bid[i] || this.blocked(i)) return -1;
          if (old >= t) return 0;
          return ROADS[t][key] - (old ? ROADS[old][key] : 0);
        }
        setRoad(x, y, t) {
          const i = y * this.n + x;
          if (!this.road[i]) {
            if (this.nRoads === this.roads.length) {
              const a = new Int32Array(this.nRoads * 2);
              a.set(this.roads);
              this.roads = a;
            }
            this.roads[this.nRoads++] = i;
          }
          this.road[i] = t;
          this.terr[i] &= 0xc7;
          this.netDirty = true;
          this.touchAround(x, y);
        }
        delRoad(x, y) {
          const i = y * this.n + x;
          if (!this.road[i]) return;
          this.road[i] = 0;
          this.traf[i] = 0;
          this.comp[i] = 0;
          this.cleared.add(i);
          this.netDirty = this.roadDirty = true;
          this.touchAround(x, y);
        }
        touchAround(x, y) {
          this.touch(x, y);
          this.touch(x - 1, y);
          this.touch(x + 1, y);
          this.touch(x, y - 1);
          this.touch(x, y + 1);
        }
        packRoads() {
          let k = 0;
          for (let a = 0; a < this.nRoads; a++) if (this.road[this.roads[a]]) this.roads[k++] = this.roads[a];
          this.nRoads = k;
          this.roadDirty = false;
        }
        /** Returns '' when a building fits, otherwise the reason it does not. */
        why(type, x, y) {
          const d = DEFS[type],
            n = this.n,
            s = d.s;
          if (x < 0 || y < 0 || x + s > n || y + s > n) return t('plan.out');
          for (let j = y; j < y + s; j++)
            for (let i = x; i < x + s; i++) {
              const q = j * n + i;
              if (this.water(q)) return t('plan.water');
              if (this.bid[q]) return t('plan.bid');
              if (this.road[q]) return t('plan.road');
              if (this.blocked(q)) return (this.terr[q] & 7) >= 6 ? t('plan.crater') : (this.terr[q] & 7) >= 4 ? t('plan.rock') : t('plan.rub');
            }
          if ((d.id === 'pump' || d.id === 'hydro') && !this.nearWater(x, y, s, 1)) return t('plan.pump');
          if (d.id === 'nuke' && !this.nearWater(x, y, s, 3)) return t('plan.nuke');
          if (d.port && !this.nearWater(x, y, s, 2)) return 'Must be near water';
          return '';
        }
        nearWater(x, y, s, r) {
          const n = this.n;
          for (let j = Math.max(0, y - r); j < Math.min(n, y + s + r); j++)
            for (let i = Math.max(0, x - r); i < Math.min(n, x + s + r); i++) if (this.water(j * n + i)) return true;
          return false;
        }
        add(t, x, y, lvl = 0, v = -1) {
          const d = DEFS[t],
            n = this.n;
          let b;
          if (this.free.length) b = this.free.pop();
          else {
            if (this.nb === this.cap) this.grow();
            b = this.nb++;
          }
          this.bx[b] = x;
          this.by[b] = y;
          this.bt[b] = t;
          this.bl[b] = lvl;
          this.bv[b] = v < 0 ? hash2(x * 3 + 1, y * 5 + 2) % (d.id === 'wind' ? 1 : ART[d.id].v) : v;
          this.pop[b] = 0;
          this.hap[b] = 60;
          this.net[b] = 0;
          this.acc[b] = -1;
          this.fl[b] = 0;
          this.aux[b] = 0;
          this.born[b] = performance.now();
          this.stress[b] = 0;
          this.age[b] = 0;
          for (let j = y; j < y + d.s; j++)
            for (let i = x; i < x + d.s; i++) {
              const q = j * n + i;
              this.bid[q] = b + 1;
              this.terr[q] &= 0xc7;
              this.touch(i, j);
            }
          this.count++;
          this.netDirty = true;
          if (d.svc || d.pol) this.fieldDirty = true;
          return b;
        }
        remove(b) {
          const t = this.bt[b];
          if (!t) return;
          const d = DEFS[t],
            n = this.n,
            x = this.bx[b],
            y = this.by[b];
          for (let j = y; j < y + d.s; j++)
            for (let i = x; i < x + d.s; i++) {
              const q = j * n + i;
              this.bid[q] = 0;
              this.cleared.add(q);
              this.touch(i, j);
            }
          this.bt[b] = 0;
          this.pop[b] = 0;
          this.fl[b] = 0;
          this.free.push(b);
          this.count--;
          if (d.svc || d.pol) this.fieldDirty = true;
        }
        setLevel(b, l) {
          this.bl[b] = l;
          this.age[b] = 0;
          this.born[b] = performance.now();
          const d = DEFS[this.bt[b]];
          if (d.svc || d.pol) this.fieldDirty = true;
          for (let j = 0; j < d.s; j++) for (let i = 0; i < d.s; i++) this.touch(this.bx[b] + i, this.by[b] + j);
        }
        clearDeco(x, y) {
          const i = y * this.n + x;
          if (this.terr[i] & 0x38) {
            this.terr[i] &= 0xc7;
            this.rubble.delete(i);
            this.cleared.add(i);
            this.touch(x, y);
            return true;
          }
          return false;
        }
        radAt(x, y) {
          let r = 0;
          for (const z of this.rad) {
            const d = Math.hypot(x - z.x, y - z.y);
            if (d < z.r) r = Math.max(r, z.s * (1 - (d / z.r) * 0.7));
          }
          return r;
        }
        field(k, x, y) {
          return this.f[k][(y >> 2) * this.G + (x >> 2)];
        }
      }
      function blankStats() {
        return {
          pop: 0,
          jobsC: 0,
          jobsI: 0,
          work: 0,
          hap: 60,
          dR: 1,
          dC: 0.4,
          dI: 0.5,
          incR: 0,
          incC: 0,
          incI: 0,
          upR: 0,
          upB: 0,
          net: 0,
          pS: 0,
          pD: 0,
          wS: 0,
          wD: 0,
          noP: 0,
          noW: 0,
          noR: 0,
          edu: 0,
          jam: 0,
          cov: {},
        };
      }

      /* ---------- terrain ---------- */
      function makeNoise(seed) {
        const P = new Float32Array(65536),
          R = rng(seed);
        for (let i = 0; i < 65536; i++) P[i] = R();
        return (x, y) => {
          const xi = Math.floor(x),
            yi = Math.floor(y);
          let u = x - xi,
            v = y - yi;
          u = u * u * (3 - 2 * u);
          v = v * v * (3 - 2 * v);
          const a = (yi & 255) << 8,
            b = ((yi + 1) & 255) << 8,
            c = xi & 255,
            d = (xi + 1) & 255,
            p = P[a | c],
            q = P[b | c];
          const top = p + (P[a | d] - p) * u;
          return top + (q + (P[b | d] - q) * u - top) * v;
        };
      }
      /** Returns a pure per-tile terrain function, so previews and the real map always match. */
      function terrainFn(kind, seed, n) {
        const no = makeNoise(seed),
          R = rng(seed ^ 0x5bd1e995),
          p1 = R() * 6.28,
          p2 = R() * 6.28,
          am = 0.1 + R() * 0.09,
          mid = 0.42 + R() * 0.16,
          flip = R() < 0.5,
          tilt = (R() - 0.5) * 0.5;
        const w0 = Math.max(3.2, Math.min(n * 0.02, 17)),
          lk = 34,
          isle = kind === 'island',
          river = kind === 'river',
          amt = isle ? 1.35 : 1;
        return (x, y) => {
          const u = x / n,
            v = y / n,
            a = no(x / lk + 3, y / lk + 7),
            b = no(x / 9 + 40, y / 9 + 90);
          let e; // e = height above the waterline
          if (isle) {
            const dx = (u - 0.5) * 2,
              dy = (v - 0.5) * 2,
              q = Math.sqrt(dx * dx + dy * dy),
              big = no(u * 5 + 11, v * 5 + 5) - 0.5;
            e = (0.86 - q) * 1.5 + big * 1.05 + (a - 0.5) * Math.min(0.5, 30 / n) + (b - 0.5) * 0.06;
            if (a > 0.84) e = Math.min(e, 0.84 - a);
          } else if (river) {
            const s = flip ? u : v,
              t = flip ? v : u,
              c =
                mid +
                tilt * (s - 0.5) +
                Math.sin(s * 6.5 + p1) * am +
                Math.sin(s * 15 + p2) * am * 0.22 +
                (no((s * n) / 22, 9) - 0.5) * Math.min(0.06, 6 / n);
            const d = Math.abs(t - c) * n,
              w = w0 * (0.8 + no((s * n) / 30 + 60, 3) * 0.6);
            e = (d - w) / 26 + (b - 0.5) * 0.05;
            if (d > w * 3 && a > 0.87) e = Math.min(e, 0.87 - a);
          } else e = (0.79 - a) * 1.6 + (b - 0.5) * 0.1;
          if (e < -0.075) return 3;
          if (e < 0) return 2;
          const f = no(x / 21 + 130, y / 21 + 20),
            h = (hash2(x + seed, y - seed) % 1000) / 1000,
            sh = clamp(no(x / 13 + 77, y / 13 + 33) * 2.6 + h * 1.1 - 0.1, 0, 3.99) | 0;
          if (e < (isle ? 0.05 : 0.032)) return 1 | (isle && h < 0.06 ? 4 << 3 : h > 0.985 ? 5 << 3 : 0);
          let deco = 0;
          const dens = clamp((f - 0.5) * 3.2, 0, 0.82) * amt;
          if (h < dens) deco = no(x / 40 + 5, y / 40 + 200) > 0.5 ? 1 : 2;
          else if (h < dens + 0.012) deco = 3;
          else if (h > 0.992) deco = 2;
          else if (h > 0.988) deco = 5;
          else if (h > 0.955 && f < 0.4) deco = 6;
          return (deco << 3) | (sh << 6);
        };
      }
      /** Fills the map a few rows at a time so the loading bar keeps moving. */
      async function buildTerrain(w, onProgress) {
        const fn = terrainFn(w.meta.terrain, w.meta.seed, w.n, w.meta),
          n = w.n;
        let t = performance.now();
        for (let y = 0, i = 0; y < n; y++) {
          for (let x = 0; x < n; x++) w.terr[i++] = fn(x, y);
          if (onProgress && (y & 7) === 7 && performance.now() - t > 24) {
            onProgress(y / n);
            await nextFrame();
            t = performance.now();
          }
        }
        const G = w.G; // coarse map of "is there water nearby", feeds land value
        for (let y = 0; y < n; y += 2)
          for (let x = 0; x < n; x += 2) if ((w.terr[y * n + x] & 7 | 1) === 3) w.shore[(y >> 2) * G + (x >> 2)] = 1;
      }

      /* =====================================================================
   6. SAVES (localStorage)
   Terrain is rebuilt from its seed; only the player's changes are stored,
   delta-packed so even a Mega map city stays small.
   ===================================================================== */
      const CKEY = (id) => Slots.cityKey(id); // each region has its own save slot
      class Bytes {
        constructor(a) {
          this.a = a || new Uint8Array(4096);
          this.p = 0;
        }
        u8(v) {
          if (this.p === this.a.length) {
            const b = new Uint8Array(this.p * 2);
            b.set(this.a);
            this.a = b;
          }
          this.a[this.p++] = v;
        }
        vi(v) {
          while (v > 127) {
            this.u8((v & 127) | 128);
            v >>>= 7;
          }
          this.u8(v);
        }
        r8() {
          return this.a[this.p++];
        }
        rv() {
          let v = 0,
            s = 0,
            b;
          do {
            b = this.a[this.p++];
            v |= (b & 127) << s;
            s += 7;
          } while (b & 128);
          return v >>> 0;
        }
        str() {
          let s = '';
          for (let i = 0; i < this.p; i += 8192)
            s += String.fromCharCode.apply(null, this.a.subarray(i, Math.min(this.p, i + 8192)));
          return btoa(s);
        }
        static from(s) {
          const b = atob(s),
            a = new Uint8Array(b.length);
          for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
          return new Bytes(a);
        }
      }
      function packCity(w) {
        if (w.roadDirty) w.packRoads();
        const r = new Bytes(),
          rs = w.roads.slice(0, w.nRoads).sort();
        let p = 0;
        r.vi(rs.length);
        for (const i of rs) {
          r.vi((i - p) * 4 + w.road[i]);
          p = i;
        }
        const b = new Bytes(),
          ids = [];
        for (let k = 0; k < w.nb; k++) if (w.bt[k]) ids.push(k);
        const at = (k) => w.by[k] * w.n + w.bx[k];
        ids.sort((a, c) => at(a) - at(c));
        p = 0;
        b.vi(ids.length);
        for (const k of ids) {
          b.vi(at(k) - p);
          p = at(k);
          b.u8(w.bt[k]);
          b.u8((w.bl[k] & 31) | ((w.bv[k] & 3) << 5) | (w.fl[k] & F.OFF ? 128 : 0));
          b.vi(w.pop[k]);
          b.u8(w.hap[k]);
        }
        const c = new Bytes(),
          cs = Int32Array.from(w.cleared).sort();
        p = 0;
        c.vi(cs.length);
        for (const i of cs) {
          c.vi(i - p);
          p = i;
        }
        const zx = packZones(w);
        return JSON.stringify({
          v: 4,
          z: zx.z,
          rb: zx.rb,
          ab: zx.ab,
          cr: zx.cr,
          meta: { ...w.meta, cash: Math.round(w.cash), day: w.day, tax: w.tax, rad: w.rad },
          r: r.str(),
          b: b.str(),
          c: c.str(),
        });
      }
      async function unpackCity(json, onProgress) {
        const s = JSON.parse(json),
          w = new World(s.meta);
        await buildTerrain(w, onProgress);
        const n = w.n;
        let q = Bytes.from(s.c),
          p = 0;
        for (let k = q.rv(); k > 0; k--) {
          p += q.rv();
          w.cleared.add(p);
          w.terr[p] &= 0xc7;
        }
        q = Bytes.from(s.r);
        p = 0;
        for (let k = q.rv(); k > 0; k--) {
          const v = q.rv();
          p += v >>> 2;
          w.setRoad(p % n, (p / n) | 0, v & 3);
        }
        q = Bytes.from(s.b);
        p = 0;
        for (let k = q.rv(); k > 0; k--) {
          p += q.rv();
          const t = q.r8(),
            lv = q.r8(),
            pop = q.rv(),
            hap = q.r8(),
            b = w.add(t, p % n, (p / n) | 0, s.v >= 4 ? lv & 31 : lv & 3, s.v >= 4 ? (lv >> 5) & 3 : (lv >> 2) & 31);
          w.pop[b] = pop;
          w.hap[b] = hap;
          w.born[b] = -1e6;
          if (lv & 128) w.fl[b] |= F.OFF;
        }
        unpackZones(w, s);
        return w;
      }
      const Store = {
        plots: {},
        warned: false,
        load() {
          try {
            const j = JSON.parse(localStorage.getItem(Slots.worldKey()));
            this.plots = j?.plots || {};
            this.region = j?.region || null;
            return !!localStorage.getItem(Slots.worldKey());
          } catch {
            this.plots = {};
            return false;
          }
        },
        saveIndex() {
          localStorage.setItem(Slots.worldKey(), JSON.stringify({ v: 3, plots: this.plots, region: this.region }));
        },
        saveCity(w) {
          const m = w.meta;
          try {
            localStorage.setItem(CKEY(m.plot), packCity(w));
            this.plots[m.plot] = {
              name: m.name,
              n: m.n,
              terrain: m.terrain,
              mode: m.mode,
              seed: m.seed,
              pop: w.stats.pop,
              cash: Math.round(w.cash),
              day: w.day,
              hap: Math.round(w.stats.hap),
              mini: miniOf(w),
            };
            this.saveIndex();
            return true;
          } catch (e) {
            console.warn('Save failed', e);
            if (!this.warned) {
              this.warned = true;
              toast('Could not save. Storage is full: delete an old region under Regions.', 'bad');
            }
            return false;
          }
        },
        remove(id) {
          delete this.plots[id];
          localStorage.removeItem(CKEY(id));
          this.saveIndex();
        },
      };
      /** 16 building slots that summarise the city for its plot on the world map. */
      function miniOf(w) {
        let x0 = 1e9,
          y0 = 1e9,
          x1 = 0,
          y1 = 0;
        const S = 4,
          best = Array.from({ length: 16 }, () => ({ big: 0, bs: 0, small: [] }));
        for (let b = 0; b < w.nb; b++)
          if (w.bt[b]) {
            x0 = Math.min(x0, w.bx[b]);
            y0 = Math.min(y0, w.by[b]);
            x1 = Math.max(x1, w.bx[b] + 1);
            y1 = Math.max(y1, w.by[b] + 1);
          }
        let maxR = 0;
        for (let k = 0; k < w.nRoads; k += 7) maxR = Math.max(maxR, w.road[w.roads[k]]);
        if (w.nRoads) maxR = Math.max(maxR, w.road[w.roads[0]]);
        if (x1 === 0) return { r: maxR, s: [] };
        const sx = Math.max(8, x1 - x0) / S,
          sy = Math.max(8, y1 - y0) / S;
        for (let b = 0; b < w.nb; b++) {
          const t = w.bt[b];
          if (!t) continue;
          const c = best[clamp(((w.by[b] - y0) / sy) | 0, 0, 3) * S + clamp(((w.bx[b] - x0) / sx) | 0, 0, 3)],
            d = DEFS[t],
            ml = Math.min(2, w.bl[b]),
            score = (d.cost || 400) * (1 + w.bl[b] * 0.4) + (hash2(b, 5) % 900);
          if (d.s === 2 && score > c.bs) {
            c.bs = score;
            c.big = t * 16 + ml * 4 + Math.min(3, w.bv[b]);
          }
          if (d.s === 1 && c.small.length < 4 && hash2(b, 9) % 3 === 0) c.small.push(t * 16 + ml * 4 + Math.min(3, w.bv[b]));
        }
        return {
          r: maxR,
          s: best.map((c, i) => (c.big && (i % 3 !== 1 || !c.small.length) ? c.big : c.small.length ? c.small : 0)),
        };
      }

      /* =====================================================================
   7. SIMULATION
   One tick = one day. Buildings are processed in slices so a tick stays
   cheap no matter how big the city or the map is.
   ===================================================================== */
      const ONE = { low: 'a house', med: 'an apartment block', high: 'a residential tower', office: 'an office tower' };
      const F = { NOP: 1, NOW: 2, NOR: 4, OFF: 8, FIRE: 16, ABAN: 64, ASH: 128 }; // building flags: no power, no water, no road, shut down, on fire
      const MONTH = 30,
        YEAR = 360;

      /** Labels connected road networks. Power and water travel along roads. */
      function rebuildNet(w) {
        if (w.roadDirty) w.packRoads();
        const { n, road, comp, roads, nRoads } = w,
          N = w.N,
          stack = new Int32Array(nRoads + 1);
        let id = 0;
        for (let k = 0; k < nRoads; k++) comp[roads[k]] = 0;
        for (let k = 0; k < nRoads; k++) {
          if (comp[roads[k]]) continue;
          if (id < 65534) id++;
          let sp = 0;
          stack[sp++] = roads[k];
          comp[roads[k]] = id;
          while (sp) {
            const i = stack[--sp],
              x = i % n;
            if (x > 0 && road[i - 1] && !comp[i - 1]) {
              comp[i - 1] = id;
              stack[sp++] = i - 1;
            }
            if (x < n - 1 && road[i + 1] && !comp[i + 1]) {
              comp[i + 1] = id;
              stack[sp++] = i + 1;
            }
            if (i >= n && road[i - n] && !comp[i - n]) {
              comp[i - n] = id;
              stack[sp++] = i - n;
            }
            if (i < N - n && road[i + n] && !comp[i + n]) {
              comp[i + n] = id;
              stack[sp++] = i + n;
            }
          }
        }
        const oldP = w.ratioP,
          oldW = w.ratioW,
          fresh = w.nNet === undefined;
        w.nNet = id;
        w.ratioP = new Float32Array(id + 1).fill(1);
        w.ratioW = new Float32Array(id + 1).fill(1);
        for (let b = 0; b < w.nb; b++) {
          if (!w.bt[b]) continue;
          const was = w.net[b],
            a = findRoad(w, b);
          w.acc[b] = a;
          const c = (w.net[b] = a < 0 ? 0 : comp[a]);
          if (!fresh && was && c) {
            if (was < oldP.length) w.ratioP[c] = Math.min(w.ratioP[c], oldP[was]);
            if (was < oldW.length) w.ratioW[c] = Math.min(w.ratioW[c], oldW[was]);
          }
        }
        w.scan = 0;
        w.sums = null;
        w.netDirty = false;
      }
      /** Nearest road tile within 2 tiles of the building's footprint. */
      function findRoad(w, b) {
        const s = DEFS[w.bt[b]].s,
          x = w.bx[b],
          y = w.by[b],
          n = w.n,
          R = w.road;
        for (let r = 1; r <= 2; r++) {
          const x0 = x - r,
            x1 = x + s - 1 + r,
            y0 = y - r,
            y1 = y + s - 1 + r;
          for (let i = Math.max(0, x0 + r); i <= Math.min(n - 1, x1 - r); i++) {
            if (y1 < n && R[y1 * n + i]) return y1 * n + i;
            if (y0 >= 0 && R[y0 * n + i]) return y0 * n + i;
          }
          for (let j = Math.max(0, y0 + r); j <= Math.min(n - 1, y1 - r); j++) {
            if (x1 < n && R[j * n + x1]) return j * n + x1;
            if (x0 >= 0 && R[j * n + x0]) return j * n + x0;
          }
        }
        return -1;
      }
      function splat(a, G, x, y, r, v) {
        // soft disc on a coarse grid
        const cx = x / 4,
          cy = y / 4,
          q = r / 4;
        for (let j = Math.max(0, Math.floor(cy - q)); j <= Math.min(G - 1, cy + q); j++)
          for (let i = Math.max(0, Math.floor(cx - q)); i <= Math.min(G - 1, cx + q); i++) {
            const d = Math.hypot(i + 0.5 - cx, j + 0.5 - cy) / q;
            if (d >= 1) continue;
            const p = j * G + i;
            a[p] = clamp(a[p] + v * Math.min(1, 1.35 * (1 - d * d)), 0, 255);
          }
      }
      /**
       * Pollution, service coverage and land value, on 4x4-tile cells.
       * Runs in one go for normal cities. Huge ones pass a budget and the work is
       * spread over several days, building into back buffers that swap in at the end.
       */
      function rebuildFields(w, budget = Infinity) {
        const G = w.G,
          Z = G * G;
        let J = w.fieldJob;
        if (!J || budget === Infinity) {
          J = w.fieldJob = { f: w.fieldBack || {}, neg: [], b: 0, r: 0, z: -1 };
          for (const k of FIELDS) J.f[k] ? J.f[k].fill(0) : (J.f[k] = new Uint8Array(Z));
          w.fieldBack = null;
          w.fieldDirty = false;
        }
        const f = J.f;
        let left = budget;
        for (; J.b < w.nb && left > 0; J.b++) {
          left--;
          const b = J.b,
            t = w.bt[b];
          if (!t) continue;
          const d = DEFS[t];
          if (!d.svc && !d.pol) continue;
          left -= 3;
          const x = w.bx[b] + d.s / 2,
            y = w.by[b] + d.s / 2,
            l = w.bl[b];
          if (d.svc && !(w.fl[b] & F.OFF))
            splat(f[d.svc[0]], G, x, y, d.svc[1][Math.min(2, l)], d.svc[0] === 'park' ? 90 : w.fl[b] & (F.NOP | F.NOR) ? 60 : 235);
          if (d.pol) {
            const pm = ZONE_OF[d.id] && l >= 16 ? 0.12 : ZONE_OF[d.id] && l >= 10 ? 0.45 : 1 + Math.min(2, l) * 0.15;
            d.pol[0] > 0 ? splat(f.pol, G, x, y, d.pol[1], d.pol[0] * pm) : J.neg.push([x, y, d.pol[1], d.pol[0]]);
          }
        }
        for (; J.r < w.nRoads && left > 0; J.r++) {
          left--;
          const i = w.roads[J.r],
            v = w.traf[i];
          if (v > 60) {
            const p = ((i / w.n) >> 2) * G + ((i % w.n) >> 2);
            f.pol[p] = Math.min(255, f.pol[p] + Math.min(9, v / 260));
          }
        }
        if (left <= 0) return;
        if (J.z < 0) {
          for (const q of J.neg) splat(f.pol, G, ...q);
          J.z = 0;
        }
        for (const S = w.shore; J.z < Z && left > 0; J.z++, left -= 0.25) {
          const p = J.z,
            wet = S[p] || S[p - 1] || S[p + 1] || S[p - G] || S[p + G];
          f.land[p] = clamp(
            88 + (wet ? 32 : 0) + f.park[p] * 0.34 + (f.police[p] + f.fire[p] + f.health[p] + f.edu[p]) * 0.085 - f.pol[p] * 0.7,
            0,
            255,
          );
        }
        if (J.z >= Z) {
          w.fieldBack = w.f;
          w.f = f;
          w.fieldJob = null;
        }
      }
      const smallCity = (w) => w.nb < 15000;
      function newSums(w) {
        const n = w.nNet + 1;
        return {
          pS: new Float64Array(n),
          pD: new Float64Array(n),
          wS: new Float64Array(n),
          wD: new Float64Array(n),
          s: blankStats(),
          hp: 0,
          land: 0,
          cov: { police: 0, fire: 0, health: 0, edu: 0 },
          nukes: [],
          eduN: 0,
        };
      }

      /** Happiness of one building, with the reasons, so the inspector can explain it. */
      function mood(w, b, why) {
        const d = DEFS[w.bt[b]],
          x = w.bx[b] + (d.s >> 1),
          y = w.by[b] + (d.s >> 1),
          p = (y >> 2) * w.G + (x >> 2),
          f = w.f,
          fl = w.fl[b],
          big = clamp(w.stats.pop / 1500, 0, 1);
        let h = 58 + diffOf(w).hap;
        const add = (v, lbl) => {
          v = Math.round(v);
          h += v;
          if (why && v) why.push([lbl, v]);
        };
        if (fl & F.NOR) add(-40, t('why.nor'));
        if (fl & F.NOP) add(-26, t('why.nop'));
        if (fl & F.NOW) add(-24, t('why.now'));
        if (d.cat === 'R') {
          for (const [k, lbl] of [
            ['police', 'Police'],
            ['fire', 'Fire cover'],
            ['health', 'Health care'],
            ['edu', 'Schools'],
          ]) {
            const c = f[k][p] / 255;
            add(c > 0.15 ? c * 9 : -7 * big, c > 0.15 ? lbl : 'No ' + lbl.toLowerCase());
          }
          add((f.park[p] / 255) * 22, 'Parks nearby');
        } else if (d.edu) add((f.edu[p] / 255 - 0.4) * 30, f.edu[p] > 102 ? 'Skilled workers' : 'Few skilled workers');
        add((-f.pol[p] / 255) * (d.cat === 'I' ? 6 : 38), t('why.pol2'));
        add((9 - w.tax) * 2.2, t(w.tax > 9 ? 'why.tax' : 'why.tax2'));
        const a = w.acc[b];
        if (a >= 0) {
          const c = w.traf[a] / 4 / ROADS[w.road[a] || 1].cap;
          if (c > 0.6) add(-Math.min(16, (c - 0.5) * 14), 'Traffic jams');
        }
        if (w.rad.length && w.radAt(x, y) > 12) add(-90, t('why.rad'));
        return clamp(h, 0, 100);
      }

      function processSlice(w, from, to, m) {
        const S = w.stats,
          tax = w.tax / 9,
          workforce = S.pop * 0.5,
          jobs = S.jobsC + S.jobsI,
          fill = jobs ? Math.min(1, workforce / jobs) : 0;
        const useC = clamp((26 + S.pop * 0.25) / Math.max(1, S.jobsC), 0.3, 1.15),
          useI = clamp((60 + S.pop * 0.34) / Math.max(1, S.jobsI), 0.35, 1.15),
          st = m.s;
        for (let b = from; b < to; b++) {
          const t = w.bt[b];
          if (!t) continue;
          const d = DEFS[t],
            l = w.bl[b],
            net = w.net[b],
            old = w.fl[b];
          let fl = old & (F.OFF | F.FIRE | F.ZONE | F.ABAN | F.ASH),
            pop = w.pop[b];
          const luck = (hash2(b, 71) % 1000) / 1000,
            x = w.bx[b],
            y = w.by[b],
            p = (y >> 2) * w.G + (x >> 2);
          if (!net) {
            fl |= F.NOR;
            st.noR++;
          }
          const wantsP = d.cat !== 'power' && d.id !== 'wtower' && !(d.svc && d.svc[0] === 'park'),
            wantsW = d.cat !== 'power' && d.cat !== 'water' && wantsP;
          if (wantsP && net && !(fl & F.ABAN) && luck >= w.ratioP[net]) {
            fl |= F.NOP;
            st.noP++;
          }
          if (wantsW && net && !(fl & F.ABAN) && luck >= w.ratioW[net]) {
            fl |= F.NOW;
            st.noW++;
          }
          if (d.id === 'nuke' || d.id === 'fusion') {
            if (net && w.ratioW[net] < 1 && d.id === 'nuke') fl |= F.NOW;
            if (d.id === 'nuke') m.nukes.push(b);
          }
          w.fl[b] = fl;
          let mw = d.use || 0,
            kl = 0;
          if (fl & F.ABAN) {
            pop = w.pop[b] = 0;
            mw = 0;
          } else if (d.cat === 'R') {
            const h = (w.hap[b] = lerp(w.hap[b], mood(w, b), 0.3) + 0.5),
              cap = capOf(d, l);
            let goal = cap * clamp(0.3 + h / 100, 0, 1);
            if (fl & F.NOR || h < 14) goal = 0;
            else if (fl & (F.NOP | F.NOW)) goal *= 0.45;
            if (pop < goal && (S.dR > 0 || pop < cap * 0.15))
              pop = Math.min(goal, pop + Math.max(1, (goal - pop) * 0.16 * (0.25 + S.dR)));
            else if (pop > goal) pop = Math.max(goal, pop - Math.max(1, (pop - goal) * 0.12));
            else if (S.dR < -0.25 && luck < -S.dR * 0.3) pop = Math.max(0, pop - 1);
            pop = w.pop[b] = Math.round(pop);
            st.pop += pop;
            m.hp += h * pop;
            mw = 0.05 + pop * 0.02;
            kl = pop * 0.11;
            const lv = w.f.land[p];
            st.incR += pop * 1.1 * tax * (0.62 + lv / 270);
            for (const k in m.cov) if (w.f[k][p] > 40) m.cov[k] += pop;
          } else if (d.jobs) {
            const h = (w.hap[b] = lerp(w.hap[b], mood(w, b), 0.3) + 0.5),
              cap = capOf(d, l),
              isC = d.cat === 'C';
            let run = fill * Math.min(1, isC ? useC : useI) * clamp(0.35 + h / 85, 0, 1);
            if (d.edu) run *= 0.45 + 0.55 * Math.min(1, w.f.edu[p] / 150);
            if (fl & F.NOR) run = 0;
            else if (fl & (F.NOP | F.NOW)) run *= 0.3;
            const goal = Math.round(cap * run);
            pop = w.pop[b] = Math.round(pop + clamp(goal - pop, -Math.max(1, cap * 0.08), Math.max(1, cap * 0.08)));
            if (!(fl & F.NOR)) isC ? (st.jobsC += cap) : (st.jobsI += cap);
            st.work += pop;
            mw = 0.2 + pop * (isC ? 0.032 : 0.048);
            kl = pop * 0.06;
            if (isC) st.incC += pop * 2.3 * tax * (0.7 + w.f.land[p] / 330);
            else st.incI += pop * 2.2 * tax * (d.edu ? 1.35 : 1);
          }
          const ul = Math.min(2, l);
          if (d.mw && net && !(fl & F.OFF)) m.pS[net] += d.mw[ul];
          if (d.kl && net && !(fl & F.OFF) && !(fl & F.NOP)) m.wS[net] += d.kl[ul];
          if (d.id === 'nuke') kl = 60;
          st.upB += d.up * (1 + ul * 0.45) * (diffOf(w).upkeep ?? 1);
          if (net) {
            m.pD[net] += mw;
            m.wD[net] += kl;
          }
          if ((fl ^ old) & F.NOP && d.svc) w.fieldDirty = true;
          // fires
          if (fl & F.FIRE) {
            w.aux[b] += 1;
            const c = w.f.fire[p];
            if (c < 60 && Math.random() < 0.07) spreadFire(w, b);
            if (c > 40 && w.aux[b] > 3) {
              w.fl[b] &= ~(F.FIRE | F.ASH);
              w.aux[b] = 0;
            } else if (w.aux[b] > 9) {
              const X = x,
                Y = y,
                ash = w.fl[b] & F.ASH;
              w.remove(b);
              if (ash) for (let j = 0; j < d.s; j++) for (let k = 0; k < d.s; k++) makeRubble(w, X + k, Y + j);
              if (w === City.w) {
                boom(X, Y, d.s);
                const who = ONE[d.id] || dName(d).toLowerCase();
                toast(t('toast.burn', who), 'bad', X, Y);
              }
            }
          } else if (
            S.pop > 900 &&
            randomOK(w) &&
            d.cat !== 'power' &&
            d.cat !== 'water' &&
            !(d.svc && d.svc[0] === 'park') &&
            w.meta.live &&
            Math.random() < 0.000022 * Math.min(1, 2500 / w.count) * (1.25 - w.f.fire[p] / 255)
          ) {
            w.fl[b] |= F.FIRE;
            w.aux[b] = 0;
            if (w === City.w) toast(t('toast.fire', ONE[d.id] || dName(d).toLowerCase()), 'bad', x, y);
          }
        }
      }
      function commitStats(w, m) {
        const s = m.s,
          n = w.nNet + 1;
        let pS = 0,
          pD = 0,
          wS = 0,
          wD = 0;
        for (let k = 1; k < n; k++) {
          pS += m.pS[k];
          pD += m.pD[k];
          wS += m.wS[k];
          wD += m.wD[k];
          w.ratioP[k] = m.pD[k] <= 0.01 ? (m.pS[k] > 0 ? 1 : 0) : Math.min(1, m.pS[k] / m.pD[k]);
          w.ratioW[k] = m.wD[k] <= 0.01 ? (m.wS[k] > 0 ? 1 : 0) : Math.min(1, m.wS[k] / m.wD[k]);
        }
        Object.assign(s, { pS, pD, wS, wD });
        s.hap = s.pop ? m.hp / s.pop : 60;
        for (const k in m.cov) s.cov[k] = s.pop ? m.cov[k] / s.pop : 0;
        let up = 0,
          jam = 0;
        for (let k = 0; k < w.nRoads; k++) {
          const i = w.roads[k],
            r = ROADS[w.road[i]];
          up += w.water(i) ? r.bup : r.up;
          if (w.traf[i] / 4 > r.cap) jam++;
        }
        s.upR = up * (diffOf(w).upkeep ?? 1);
        s.jam = w.nRoads ? jam / w.nRoads : 0;
        const wf = s.pop * 0.5,
          jobs = s.jobsC + s.jobsI;
        s.dR = clamp((jobs * 1.05 + 70 - wf) / (wf * 0.35 + 70), -1, 1) * (s.hap < 45 ? s.hap / 60 : 1);
        s.dC = clamp((26 + s.pop * 0.25 - s.jobsC) / (s.pop * 0.1 + 26), -1, 1);
        s.dI = clamp((60 + s.pop * 0.34 - s.jobsI) / (s.pop * 0.14 + 60), -1, 1);
        const km = diffOf(w).income * (Light.premium ? 1.1 : 1);
        s.incR *= km;
        s.incC *= km;
        s.incI *= km;
        s.net = s.incR + s.incC + s.incI - s.upR - s.upB;
        w.stats = s;
        w.nukes = m.nukes;
      }
      function dayTick(w) {
        w.day++;
        if (w.netDirty) rebuildNet(w);
        if (w.fieldJob || w.fieldDirty || w.day % 12 === 0) rebuildFields(w, smallCity(w) ? Infinity : 16000);
        if (!w.sums) {
          w.sums = newSums(w);
          w.scan = 0;
        }
        const step = Math.max(6000, Math.ceil(w.nb / 16)),
          to = Math.min(w.nb, w.scan + step);
        processSlice(w, w.scan, to, w.sums);
        w.scan = to;
        if (to >= w.nb) {
          if (w.sums) commitStats(w, w.sums);
          w.sums = null;
        }
        if (!w.sandbox) w.cash += w.stats.net / MONTH;
        tripDay(w);
        coolReactors(w);
        zoneTick(w);
        disasterTick(w);
        lightTick(w);
        cityLevelTick(w);
        if (w.rad.length) w.rad = w.rad.filter((z) => (z.s -= z.k || 255 / (YEAR * 4)) > 8);
      }

      /* ---------- traffic: sampled home-to-work trips on an A* path ---------- */
      const PF = {
        SZ: 32768,
        key: new Int32Array(32768),
        stamp: new Int32Array(32768),
        g: new Float32Array(32768),
        from: new Int32Array(32768),
        run: 0,
        heap: new Int32Array(40000),
        hf: new Float32Array(40000),
      };
      function slot(i) {
        let h = Math.imul(i, 0x9e3779b1) >>> 17;
        while (PF.stamp[h] === PF.run && PF.key[h] !== i) h = (h + 1) & (PF.SZ - 1);
        return h;
      }
      function findPath(w, a, z, limit = 5000) {
        PF.run++;
        const { n, road } = w,
          { heap, hf, g, from, key, stamp } = PF,
          zx = z % n,
          zy = (z / n) | 0;
        let hn = 0,
          seen = 0,
          best = a,
          bestH = 1e9;
        const H = (i) => (Math.abs((i % n) - zx) + Math.abs(((i / n) | 0) - zy)) * 0.62;
        const push = (i, f) => {
          let c = hn++;
          while (c) {
            const p = (c - 1) >> 1;
            if (hf[p] <= f) break;
            heap[c] = heap[p];
            hf[c] = hf[p];
            c = p;
          }
          heap[c] = i;
          hf[c] = f;
        };
        const pop = () => {
          const r = heap[0],
            i = heap[--hn],
            f = hf[hn];
          let c = 0;
          for (;;) {
            let k = c * 2 + 1;
            if (k >= hn) break;
            if (k + 1 < hn && hf[k + 1] < hf[k]) k++;
            if (hf[k] >= f) break;
            heap[c] = heap[k];
            hf[c] = hf[k];
            c = k;
          }
          heap[c] = i;
          hf[c] = f;
          return r;
        };
        let s = slot(a);
        stamp[s] = PF.run;
        key[s] = a;
        g[s] = 0;
        from[s] = -1;
        push(a, H(a));
        while (hn && seen++ < limit) {
          const i = pop(),
            h = H(i);
          if (h < bestH) {
            bestH = h;
            best = i;
          }
          if (i === z) break;
          const gi = g[slot(i)],
            x = i % n;
          for (let k = 0; k < 4; k++) {
            const j = k === 0 ? (x ? i - 1 : -1) : k === 1 ? i - n : k === 2 ? (x < n - 1 ? i + 1 : -1) : i + n;
            if (j < 0 || j >= w.N || !road[j]) continue;
            const r = ROADS[road[j]],
              c = gi + r.w * (1 + Math.min(2.5, (w.traf[j] / 4 / r.cap) * 0.8));
            s = slot(j);
            if (stamp[s] !== PF.run) {
              stamp[s] = PF.run;
              key[s] = j;
            } else if (g[s] <= c) continue;
            g[s] = c;
            from[s] = i;
            if (hn < 39000) push(j, c + H(j));
          }
        }
        const path = [];
        for (let i = best; i >= 0; i = from[slot(i)]) path.push(i);
        return path;
      }
      function pick(w, test) {
        for (let k = 0; k < 40; k++) {
          const b = (Math.random() * w.nb) | 0;
          if (w.bt[b] && w.acc[b] >= 0 && test(DEFS[w.bt[b]]) && w.pop[b]) return b;
        }
        return -1;
      }
      function tripDay(w) {
        const { traf, roads, nRoads } = w;
        for (let k = 0; k < nRoads; k++) {
          const i = roads[k],
            v = traf[i];
          if (v) traf[i] = v - Math.max(1, (v * 0.06) | 0);
        }
        const S = 6,
          load = ((w.stats.pop * 0.55) / S) * 0.06 * 4;
        if (w.stats.pop < 5) return;
        for (let k = 0; k < S; k++) {
          const a = pick(w, (d) => d.cat === 'R');
          if (a < 0) return;
          let z = -1,
            bd = 1e9;
          for (let q = 0; q < 5; q++) {
            const c = pick(w, (d) => d.jobs);
            if (c < 0 || w.net[c] !== w.net[a]) continue;
            const dist = Math.abs(w.bx[a] - w.bx[c]) + Math.abs(w.by[a] - w.by[c]);
            if (dist < bd) {
              bd = dist;
              z = c;
            }
          }
          if (z < 0) continue;
          for (const i of findPath(w, w.acc[a], w.acc[z])) traf[i] = Math.min(65000, traf[i] + load + 0.5);
        }
      }
      const congestion = (w, i) => (w.road[i] ? w.traf[i] / 4 / ROADS[w.road[i]].cap : 0);

      /* ---------- nuclear safety ---------- */
      function reactorRisks(w, b) {
        const net = w.net[b],
          p = ((w.by[b] + 2) >> 2) * w.G + ((w.bx[b] + 2) >> 2),
          r = [];
        if (!net) r.push(['No road: crews cannot reach it', 3]);
        else if (w.ratioW[net] < 1) r.push(['Cooling water is short', 5 * (1 - w.ratioW[net]) + 1.2]);
        if (w.f.fire[p] < 90) r.push(['No fire station cover', 0.9]);
        if (net && w.ratioP[net] < 1) r.push(['Grid overloaded', 1.4]);
        return r;
      }
      function coolReactors(w) {
        if (!w.nukes || !w.meta.live) return;
        for (const b of w.nukes) {
          if (DEFS[w.bt[b]]?.id !== 'nuke') continue;
          const old = w.aux[b],
            off = w.fl[b] & F.OFF;
          let d = -2.5;
          if (off) d = -6;
          else for (const [, v] of reactorRisks(w, b)) d = d < 0 ? v : d + v;
          const h = (w.aux[b] = clamp(old + d, 0, 100));
          if (old < 40 && h >= 40) toast('Reactor core is heating up. Check its cooling.', 'warn', w.bx[b] + 2, w.by[b] + 2);
          if (old < 75 && h >= 75) {
            toast('Reactor critical! Shut it down now.', 'bad', w.bx[b] + 2, w.by[b] + 2);
            Sound.play('alarm');
          }
          if (h >= 100) meltdown(w, b);
        }
      }
      const FALLOUT = 16;
      function meltdown(w, b) {
        const x = w.bx[b] + 2,
          y = w.by[b] + 2;
        w.remove(b);
        w.nukes = w.nukes.filter((k) => k !== b);
        for (let k = 0; k < w.nb; k++) if (w.bt[k] && Math.hypot(w.bx[k] - x, w.by[k] - y) < 6) w.remove(k);
        w.rad.push({ x, y, r: FALLOUT, s: 255 });
        if (w === City.w) {
          boom(x - 2, y - 2, 4, true);
          toast('MELTDOWN. The area around the plant is contaminated.', 'bad', x, y);
          Sound.play('alarm');
        }
      }

      /* =====================================================================
   8. STARTER TOWNS
   Small cities laid out by the same rules the player uses.
   ===================================================================== */
      function raiseTown(w, { cx, cy, rad = 30, seed = 1, grand = 1 }) {
        const R = rng(seed),
          n = w.n,
          X = 9,
          Y = 5;
        let best = 1e9,
          bx = cx,
          by = cy;
        for (let y = Math.max(8, cy - 24); y < Math.min(n - 8, cy + 24); y += 2)
          for (let x = Math.max(8, cx - 24); x < Math.min(n - 8, cx + 24); x += 2) {
            let wet = 0;
            for (let j = -8; j <= 8; j += 4)
              for (let i = -8; i <= 8; i += 4) if (w.inside(x + i, y + j) && w.water((y + j) * n + x + i)) wet++;
            const s = wet * 6 + Math.hypot(x - cx, y - cy);
            if (s < best) {
              best = s;
              bx = x;
              by = y;
            }
          }
        cx = bx;
        cy = by;
        const lay = (x, y, t) => {
          if (w.inside(x, y) && w.roadCost(x, y, t) >= 0) w.setRoad(x, y, Math.max(t, w.road[y * n + x]));
        };
        const reach = (q) => Math.sqrt(Math.max(0, rad * rad - q * q)) | 0;
        for (let k = -Math.ceil(rad / Y); k <= rad / Y; k++) {
          const y = cy + k * Y,
            e = Math.ceil(reach(k * Y) / X) * X,
            main = k === 0;
          if (y < 2 || y > n - 3) continue;
          for (const dir of [-1, 1])
            for (let q = 0; q <= e; q++) {
              const x = cx + q * dir;
              if (x < 2 || x > n - 3) break;
              if (!main && w.water(y * n + x)) break;
              lay(x, y, main ? 3 : Math.abs(k) > (rad / Y) * 0.72 ? 1 : 2);
            }
        }
        for (let k = -Math.ceil(rad / X); k <= rad / X; k++) {
          const x = cx + k * X,
            e = Math.ceil(reach(k * X) / Y) * Y,
            main = k === 0 || k === 2;
          if (x < 2 || x > n - 3) continue;
          for (const dir of [-1, 1])
            for (let q = 0; q <= e; q++) {
              const y = cy + q * dir;
              if (y < 2 || y > n - 3) break;
              if (!main && w.water(y * n + x)) break;
              lay(x, y, main ? (k ? 2 : 3) : Math.abs(k) > (rad / X) * 0.72 ? 1 : 2);
            }
        }
        // reconnect stubs cut off by water
        rebuildNet(w);
        const main = w.comp[cy * n + cx];
        for (let k = 0; k < w.nRoads; k++) {
          const i = w.roads[k];
          if (w.comp[i] !== main && Math.hypot((i % n) - cx, ((i / n) | 0) - cy) <= rad + X * 2) {
            w.cleared.add(i);
            w.road[i] = 0;
            w.comp[i] = 0;
            w.roadDirty = true;
          }
        }
        w.packRoads();
        w.netDirty = true;
        const near = (id, x, y, r, l = 0) => {
          const t = T[id],
            s = DEFS[t].s;
          for (let q = 0; q <= r; q++)
            for (let j = -q; j <= q; j++)
              for (let i = -q; i <= q; i++) {
                if (Math.max(Math.abs(i), Math.abs(j)) !== q) continue;
                const a = x + i,
                  b = y + j;
                if (w.why(t, a, b)) continue;
                let ok = false;
                for (let e = 0; e < s && !ok; e++)
                  ok = [
                    [a + e, b - 1],
                    [a + e, b + s],
                    [a - 1, b + e],
                    [a + s, b + e],
                  ].some(([p, v]) => w.inside(p, v) && w.road[v * n + p]);
                if (ok) return w.add(t, a, b, l);
              }
          return -1;
        };
        const fac = R() * 6.28,
          fx = Math.round(cx + Math.cos(fac) * rad * 0.75),
          fy = Math.round(cy + Math.sin(fac) * rad * 0.75);
        if (rad > 20) {
          near('coal', fx, fy, 16, 1);
          near('factory', fx, fy, 14, 1);
          near('factory', fx, fy, 14, 0);
        }
        near('hospital', cx - 12, cy + 6, 12, 1);
        near('police', cx + 10, cy - 6, 10);
        near('fire', cx - 10, cy - 8, 10);
        near('fire', fx, fy, 14);
        near('school', cx + 12, cy + 8, 10, 1);
        near('school', cx - 16, cy - 10, 12);
        if (grand) {
          near('univ', cx + 18, cy - 14, 14, 1);
          near('mall', cx - 4, cy + 4, 9, 1);
          near('treat', cx - 20, cy + 16, 16, 1);
          near('police', cx - 18, cy + 14, 12);
          near('school', cx + 18, cy + 18, 12);
        }
        near('bigpark', cx + 3, cy + 2, 6, 2);
        near('plaza', cx + 1, cy + 1, 4, 2);
        for (let q = 0; q < 5; q++) near('pump', cx, cy, rad, 1);
        for (let q = 0; q < 6; q++) near('wtower', (cx + (R() - 0.5) * rad * 1.4) | 0, (cy + (R() - 0.5) * rad * 1.4) | 0, 10, 1);
        for (let y = cy - rad; y < cy + rad; y++)
          for (let x = cx - rad; x < cx + rad; x++) {
            if (!w.inside(x, y)) continue;
            const i = y * n + x;
            if (w.bid[i] || w.road[i] || w.water(i)) continue;
            const q = Math.hypot(x - cx, y - cy) / rad,
              r = R(),
              ind = Math.hypot(x - fx, y - fy) < rad * 0.34;
            if (q > 1) continue;
            let id = '';
            if (ind) id = r < 0.62 ? 'workshop' : '';
            else if (q < 0.34)
              id = r < 0.34 ? 'high' : r < 0.41 ? 'office' : r < 0.46 ? 'super' : r < 0.8 ? 'med' : r < 0.9 ? 'shop' : 'plaza';
            else if (q < 0.62) id = r < 0.42 ? 'med' : r < 0.45 ? 'high' : r < 0.51 ? 'shop' : r < 0.53 ? 'super' : r < 0.62 ? 'park' : r < 0.65 ? 'bigpark' : r < 0.69 ? 'tech' : 'low';
      else id = r < 0.6 ? 'low' : r < 0.65 ? 'park' : r < 0.67 ? 'shop' : '';
      if (!id) continue;
            if (DEFS[T[id]].s > 1 && w.why(T[id], x, y)) id = q < 0.34 ? 'med' : 'low';
            if (w.why(T[id], x, y)) continue;
            const b = w.add(T[id], x, y, R() < 0.4 - q * 0.3 ? 2 : R() < 0.55 ? 1 : 0);
            w.acc[b] = findRoad(w, b);
            if (w.acc[b] < 0) {
              w.remove(b);
            }
          }
        for (let q = 0; q < 14; q++) {
          const a = R() * 6.28;
          near('wind', (cx + Math.cos(a) * rad * 0.92) | 0, (cy + Math.sin(a) * rad * 0.92) | 0, 8, 1);
        }
        for (let q = 0; q < 3; q++) {
          const a = R() * 6.28;
          near('solar', (cx + Math.cos(a) * rad * 0.85) | 0, (cy + Math.sin(a) * rad * 0.85) | 0, 10, 1);
        }
        return { cx, cy, near };
      }
      /** Let a town settle: run days until the numbers stop moving. */
      /** Settle a new town, adding plants and pumps until nobody is left in the dark. */
      function settleTown(w, { cx, cy, near }, rad) {
        settle(w, 90);
        const lift = (ids) => {
          for (let b = 0; b < w.nb; b++) if (ids.includes(DEFS[w.bt[b]]?.id)) w.setLevel(b, 2);
        };
        for (let k = 0; k < 18; k++) {
          const s = w.stats,
            a = k * 2.4,
            x = (cx + Math.cos(a) * rad * 0.95) | 0,
            y = (cy + Math.sin(a) * rad * 0.95) | 0;
          if (s.pD > s.pS * 0.82 && near(k % 3 ? 'solar' : 'coal', x, y, 24, 2) < 0) lift(['solar', 'wind', 'coal']);
          if (s.wD > s.wS * 0.82 && near('wtower', x, y, 20, 2) < 0) lift(['wtower', 'pump', 'treat']);
          settle(w, 14);
        }
        settle(w, 40);
      }
      function settle(w, days) {
        for (let k = 0; k < days; k++) {
          w.cash = 1e6;
          dayTick(w);
        }
      }

      /* =====================================================================
   9. CAMERA
   z is device pixels per art pixel. It always settles on a crisp level.
   ===================================================================== */
      const cv = $('#view'),
        G2 = cv.getContext('2d', { alpha: false });
      const View = { W: 1, H: 1, dpr: 1, x: 0, y: 0, z: 2, anim: null, levels: [1], box: null, ms: 0, now: 0 };
      function resize() {
        const dpr = (View.dpr = Math.min(3, window.devicePixelRatio || 1));
        View.W = cv.width = Math.max(1, Math.round(innerWidth * dpr));
        View.H = cv.height = Math.max(1, Math.round(innerHeight * dpr));
      }
      function setLevels(minZ, maxZ) {
        View.levels = [1 / 32, 1 / 16, 1 / 8, 0.25, 0.5, 1, 2, 3, 4, 6, 8].filter((z) => z >= minZ && z <= maxZ);
        if (!View.levels.length) View.levels = [1];
      }
      const toWorld = (sx, sy) => [(sx - View.W / 2) / View.z + View.x, (sy - View.H / 2) / View.z + View.y];
      const toScreen = (wx, wy) => [(wx - View.x) * View.z + View.W / 2, (wy - View.y) * View.z + View.H / 2];
      const toTile = (sx, sy) => {
        const [a, b] = toWorld(sx, sy);
        return [Math.floor((a / TW + b / TH) / 2), Math.floor((b / TH - a / TW) / 2)];
      };
      function clampCam() {
        const b = View.box;
        if (b) {
          View.x = clamp(View.x, b[0], b[2]);
          View.y = clamp(View.y, b[1], b[3]);
        }
      }
      /** Animated zoom that keeps the world point under (sx,sy) still. */
      function zoomTo(z, sx = View.W / 2, sy = View.H / 2, ms = 170) {
        if (z === View.z && !View.anim) return;
        const [wx, wy] = toWorld(sx, sy);
        if (ms <= 0 || REDUCED) {
          View.z = z;
          View.x = wx - (sx - View.W / 2) / z;
          View.y = wy - (sy - View.H / 2) / z;
          View.anim = null;
          clampCam();
          return;
        }
        View.anim = { a: View.z, b: z, sx, sy, wx, wy, t: performance.now(), ms };
      }
      const goalZ = () => (View.anim ? View.anim.b : View.z);
      function zoomStep(d, sx, sy) {
        const L = View.levels,
          z = goalZ();
        let i = 0;
        for (let k = 0; k < L.length; k++) if (Math.abs(Math.log(L[k] / z)) < Math.abs(Math.log(L[i] / z))) i = k;
        zoomTo(L[clamp(i + d, 0, L.length - 1)], sx, sy);
      }
      function snapZoom(sx, sy) {
        zoomStep(0, sx, sy);
      }
      function stepCam(now) {
        const a = View.anim;
        if (!a) return;
        const t = clamp((now - a.t) / a.ms, 0, 1),
          e = 1 - (1 - t) ** 3;
        View.z = t >= 1 ? a.b : a.a * (a.b / a.a) ** e;
        if (a.to) {
          View.x = lerp(a.from[0], a.to[0], e);
          View.y = lerp(a.from[1], a.to[1], e);
        } else {
          View.x = a.wx - (a.sx - View.W / 2) / View.z;
          View.y = a.wy - (a.sy - View.H / 2) / View.z;
        }
        clampCam();
        if (t >= 1) {
          View.anim = null;
          a.done && a.done();
        }
      }
      function flyTo(wx, wy, z, ms) {
        return new Promise((done) => {
          if (REDUCED) ms = 1;
          View.anim = { a: View.z, b: z, from: [View.x, View.y], to: [wx, wy], t: performance.now(), ms, done };
        });
      }

      /* =====================================================================
   10. CITY RENDERER
   zoom >= 1    ground from cached 16x16 chunks, objects drawn one by one
   1/2 and 1/4  whole chunks (32x32, 64x64 tiles) cached with their objects
   below that   the one-pixel-per-tile overview, skewed into isometric space
   ===================================================================== */
      const City = {
        w: null,
        ov: null,
        og: null,
        mm: null,
        mg: null,
        M: 1,
        chunks: new Map(),
        pool: [],
        cars: [],
        vis: new Int32Array(9000),
        nVis: 0,
        fx: [],
        layer: '',
        lay: null,
        layT: 0,
        layKey: '',
        ghost: null,
        sel: null,
        icons: [],
        shake: 0,
        paused: false,
        speed: 1,
        tickAcc: 0,
        spawn: 0,
      };
      const HEADS = [8, 84, 42],
        CATCOL = { R: 0x5fb04c, C: 0x3f86d0, I: 0xd9a930, power: 0xe8842f, water: 0x46b4e0, civic: 0xe0669a };
      const cssCache = new Map();
      const cssOf = (c) => {
        let s = cssCache.get(c);
        if (!s) cssCache.set(c, (s = css(c)));
        return s;
      };
      const OVG = GRASS.map((c) => SH(c, 1));
      function ovColor(w, i) {
        const b = w.bid[i];
        if (b) {
          const d = DEFS[w.bt[b - 1]];
          return SH(CATCOL[d.cat], 1.12 - w.bl[b - 1] * 0.12);
        }
        const r = w.road[i],
          t = w.terr[i];
        if (r) return w.water(i) ? [0, 0xa87a48, 0xc9ccc6, 0xe07a62][r] : [0, 0xa67f4d, 0x5d6069, 0x3c3f48][r];
        const k = t & 7;
        if (k === 1) return SANDC;
        if (k === 2) return SHAL;
        if (k === 3) return DEEP;
        const deco = (t >> 3) & 7;
        return deco === 1 ? 0x2f6e46 : deco === 2 ? 0x4a8a3a : OVG[t >> 6];
      }
      async function openCity(w, onProgress) {
        closeCity();
        setBiome(Region.cur.biome);
        City.w = w;
        const n = w.n,
          ov = (City.ov = document.createElement('canvas'));
        ov.width = ov.height = n;
        const og = (City.og = ov.getContext('2d'));
        const M = (City.M = Math.min(n, 250)),
          mm = (City.mm = document.createElement('canvas'));
        mm.width = mm.height = M;
        City.mg = mm.getContext('2d');
        const rows = 100,
          buf = new Uint32Array(n * rows),
          mb = new Uint32Array(M * M);
        let t = performance.now();
        const tick = (f) => performance.now() - t > 24 && (onProgress && onProgress(f), 1);
        for (let y0 = 0; y0 < n; y0 += rows) {
          const h = Math.min(rows, n - y0);
          for (let k = 0, i = y0 * n; k < h * n; k++, i++) buf[k] = ABGR(ovColor(w, i));
          og.putImageData(new ImageData(new Uint8ClampedArray(buf.buffer, 0, h * n * 4), n, h), 0, y0);
          for (let my = Math.ceil((y0 * M) / n); my < M && (((my * n) / M) | 0) < y0 + h; my++) {
            const y = ((my * n) / M) | 0;
            if (y >= y0) for (let mx = 0; mx < M; mx++) mb[my * M + mx] = buf[(y - y0) * n + (((mx * n) / M) | 0)];
          }
          if (tick(y0 / n)) {
            await nextFrame();
            t = performance.now();
          }
        }
        City.mg.putImageData(new ImageData(new Uint8ClampedArray(mb.buffer), M, M), 0, 0);
        for (let k = 0; k < w.nRoads; k++) {
          const i = w.roads[k];
          miniDot(w, i % n, (i / n) | 0, ovColor(w, i));
        }
        for (let b = 0; b < w.nb; b++) if (w.bt[b]) miniDot(w, w.bx[b], w.by[b], ovColor(w, w.by[b] * n + w.bx[b]));
        w.listeners = (x, y) => {
          if (x < 0 || y < 0 || x >= n || y >= n) return;
          const c = ovColor(w, y * n + x);
          og.fillStyle = cssOf(c);
          og.fillRect(x, y, 1, 1);
          miniDot(w, x, y, c);
          for (let l = 0; l < 3; l++) {
            const c2 = City.chunks.get(ckey(l, x >> (4 + l), y >> (4 + l)));
            if (c2) c2.dirty = true;
          }
        };
        let fit = 1;
        for (const z of [1, 0.5, 0.25, 1 / 8, 1 / 16, 1 / 32]) {
          fit = z;
          if (n * 32 * z <= View.W * 1.15) break;
        }
        setLevels(fit, View.dpr >= 2 ? 8 : 6);
        View.box = [-n * TW, 0, n * TW, n * TH * 2];
      }
      function miniDot(w, x, y, c) {
        City.mg.fillStyle = cssOf(c);
        City.mg.fillRect(((x * City.M) / w.n) | 0, ((y * City.M) / w.n) | 0, 1, 1);
      }
      function closeCity() {
        $('#toasts').replaceChildren();
        if (City.w) City.w.listeners = null;
        City.w = City.ov = City.og = City.lay = null;
        City.chunks.clear();
        City.pool.length = 0;
        City.cars.length = 0;
        City.fx.length = 0;
        City.nVis = 0;
        City.ghost = City.sel = null;
        City.layer = '';
        City.icons.length = 0;
      }

      const ckey = (l, cx, cy) => l * 1048576 + cy * 1024 + cx;
      function groundSprite(t, x, y) {
        const v = hash2(x, y) % 3,
          k = t & 7;
        return Spr.ground[k === 0 ? (t >> 6) * 3 + v : k === 1 ? 12 + v : k === 2 ? 15 + v : 18 + v];
      }
      function drawGround(g, w, x, y, i, px, py, z, lod) {
        const t = w.terr[i],
          n = w.n,
          wet = (t & 7 | 1) === 3,
          r = w.road[i];
        let sp = groundSprite(t, x, y);
        if (
          (t & 7) === 2 &&
          lod < 2 &&
          ((x > 0 && (w.terr[i - 1] & 7) === 3) ||
            (y > 0 && (w.terr[i - n] & 7) === 3) ||
            (x < n - 1 && (w.terr[i + 1] & 7) === 3) ||
            (y < n - 1 && (w.terr[i + n] & 7) === 3))
        )
          sp = Spr.ground[21 + (hash2(x, y) % 3)];
        blit(g, sp, px, py, z, lod);
        if ((t & 7) === 1 && lod < 2) {
          if (x > 0 && !(w.terr[i - 1] & 7)) blit(g, Spr.fringe[0], px, py, z, lod);
          if (y > 0 && !(w.terr[i - n] & 7)) blit(g, Spr.fringe[1], px, py, z, lod);
          if (x < n - 1 && !(w.terr[i + 1] & 7)) blit(g, Spr.fringe[2], px, py, z, lod);
          if (y < n - 1 && !(w.terr[i + n] & 7)) blit(g, Spr.fringe[3], px, py, z, lod);
        }
        if (wet && lod < 2) {
          if (x > 0 && !w.water(i - 1)) blit(g, Spr.foam[0], px, py, z, lod);
          if (y > 0 && !w.water(i - n)) blit(g, Spr.foam[1], px, py, z, lod);
          if (x < n - 1 && !w.water(i + 1)) blit(g, Spr.foam[2], px, py, z, lod);
          if (y < n - 1 && !w.water(i + n)) blit(g, Spr.foam[3], px, py, z, lod);
        }
        if (r) blit(g, (wet ? Spr.deck : Spr.road)[r][w.mask(x, y)], px, py, z, lod);
        else if (w.zone[i] && !w.bid[i]) blit(g, Spr.zone[w.zone[i]], px, py, z, lod);
      }
      /** Where on its bridge a highway tile sits, so pylons land every four tiles. Returns null when there is no pylon here. */
      function cablePart(w, x, y) {
        const m = w.mask(x, y),
          n = w.n,
          ax = !(m & 10) ? 0 : !(m & 5) ? 1 : -1;
        if (ax < 0) return null;
        const st = ax ? n : 1,
          i = y * n + x,
          ok = (j) => w.road[j] === 3 && w.water(j);
        let a = 0,
          b = 0;
        while (a < 400 && (ax ? y - a - 1 >= 0 : x - a - 1 >= 0) && ok(i - (a + 1) * st)) a++;
        while (b < 2 && (ax ? y + b + 1 < n : x + b + 1 < n) && ok(i + (b + 1) * st)) b++;
        if (a + b + 1 < 3 && a + b < 2) return null;
        const k = a % 4;
        return k === 1 ? Spr.cable[ax][0] : k === 2 ? Spr.cable[ax][1] : k === 0 && b > 0 ? Spr.cable[ax][2] : null;
      }
      /** One vertical strip of a building per front tile keeps painter's order exact for any footprint. */
      function drawStrip(g, w, b, x, y, ox, oy, z, lod, frame, now) {
        const t = w.bt[b],
          d = DEFS[t],
          s = d.s,
          x0 = w.bx[b],
          y0 = w.by[b],
          lx = x - x0,
          ly = y - y0;
        if (lx !== s - 1 && ly !== s - 1) return false;
        const age = now - w.born[b],
  zoned = w.fl[b] & F.ZONE,
  site = lod === 0 && zoned && w.bl[b] === 0 && age < SITE_MS;
const sp = site ? Spr.site[s] : spriteFor(w, b, frame),
          corner = lx === ly;
        let sx = sp.ax + (lx - ly) * 16,
          sw = 16;
        if (corner) {
          sx -= 16;
          sw = 32;
        } else if (ly === s - 1) sx -= 16;
        let top = 0;
        const rise = zoned && w.bl[b] === 0 ? age - SITE_MS : age;
        if (lod === 0 && !site && rise < 700) top = (sp.h * (1 - clamp(rise / 600, 0.12, 1))) & ~1;
        const dx = ox + ((x0 - y0) * 16 - sp.ax + sx) * z,
          dy = oy + ((x0 + y0) * 8 - sp.ay + top) * z;
        if (!site && w.fl[b] & F.ABAN) g.drawImage(Sky.derelict(), sp.x + sx, sp.y + top - Atlas.dy0, sw, sp.h - top, dx, dy, sw * z, (sp.h - top) * z);
        else g.drawImage(
          Atlas.cv[lod],
          (sp.x + sx) >> lod,
          (sp.y + top) >> lod,
          sw >> lod,
          (sp.h - top) >> lod,
          dx,
          dy,
          sw * z,
          (sp.h - top) * z,
        );
        return corner;
      }
      function decoSprite(w, i, x, y) {
        const k = (w.terr[i] >> 3) & 7;
        return k ? Spr.deco[k][(hash2(x, y) >> 3) & 1] : null;
      }
      function bakeChunk(w, lod, cx, cy, c) {
        const S = 16 << lod,
          k = 1 / (1 << lod),
          g = c.g,
          n = w.n,
          X = cx * S,
          Y = cy * S,
          hd = HEADS[lod];
        g.clearRect(0, 0, 512, c.cv.height);
        g.imageSmoothingEnabled = false;
        const ox = 256 - (X - Y) * 16 * k,
          oy = hd - (X + Y) * 8 * k;
        for (let s = 0; s < 2 * S - 1; s++)
          for (let lx = Math.max(0, s - S + 1); lx <= Math.min(s, S - 1); lx++) {
            const x = X + lx,
              y = Y + s - lx;
            if (x >= n || y >= n) continue;
            const i = y * n + x,
              px = ox + (x - y) * 16 * k,
              py = oy + (x + y) * 8 * k;
            drawGround(g, w, x, y, i, px, py, k, lod);
            if (!lod) continue;
            const b = w.bid[i];
            if (b) drawStrip(g, w, b - 1, x, y, ox, oy, k, lod, 0, 1e9);
            else if (w.road[i]) {
              if (w.water(i)) {
                const m = w.mask(x, y);
                blit(g, Spr.rail[w.road[i]][m], px, py, k, lod);
                if (w.road[i] === 3) {
                  const q = cablePart(w, x, y);
                  q && blit(g, q, px, py, k, lod);
                }
              }
            } else {
              const q = decoSprite(w, i, x, y);
              q && blit(g, q, px, py, k, lod);
            }
          }
        c.dirty = false;
      }
      function getChunk(w, lod, cx, cy, budget) {
        const key = ckey(lod, cx, cy);
        let c = City.chunks.get(key);
        if (c && (!c.dirty || !budget)) {
          c.used = View.now;
          return c;
        }
        if (!budget) return null;
        if (!c) {
          const h = 256 + HEADS[lod] + 8;
          c = City.pool.pop();
          if (!c) {
            const v = document.createElement('canvas');
            v.width = 512;
            v.height = 264 + HEADS[1];
            c = { cv: v, g: v.getContext('2d') };
          }
          c.h = h;
          c.key = key;
          City.chunks.set(key, c);
        }
        bakeChunk(w, lod, cx, cy, c);
        c.used = View.now;
        return c;
      }
      function trimChunks(limit) {
        if (City.chunks.size <= limit) return;
        const old = [...City.chunks.values()].filter((c) => c.used !== View.now).sort((a, b) => a.used - b.used);
        for (const c of old) {
          if (City.chunks.size <= limit) break;
          City.chunks.delete(c.key);
          if (City.pool.length < 40) City.pool.push(c);
        }
      }

      function drawCity(now) {
        const w = City.w,
          g = G2,
          z = View.z,
          { W, H } = View,
          n = w.n;
        let ox = Math.round(W / 2 - View.x * z),
          oy = Math.round(H / 2 - View.y * z);
        const [shx, shy] = camShake(now, z);
        ox += shx;
        oy += shy;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalAlpha = 1;
        g.imageSmoothingEnabled = false;
        g.fillStyle = css(Sky.water());
        g.fillRect(0, 0, W, H);
        const lod = z >= 0.75 ? 0 : z >= 0.375 ? 1 : z >= 0.1875 ? 2 : 3,
          x0 = -ox / z,
          x1 = (W - ox) / z,
          y0 = -oy / z,
          y1 = (H - oy) / z,
          iso = () => g.setTransform(16 * z, 8 * z, -16 * z, 8 * z, ox, oy);
        if (lod < 3) {
          const S = 16 << lod,
            cw = S * 16,
            ch = S * 8,
            hd = HEADS[lod] * (1 << lod),
            C = Math.ceil(n / S),
            list = [],
            t0 = performance.now(),
            limit = View.anim ? 4 : 7;
          let missing = 0;
          for (let s = Math.max(0, Math.floor(y0 / ch) - 2); s <= Math.min(2 * C - 2, Math.ceil((y1 + hd) / ch)); s++)
            for (let d = Math.max(-s, Math.floor(x0 / cw) - 1); d <= Math.min(s, Math.ceil(x1 / cw) + 1); d++) {
              if ((s + d) & 1) continue;
              const cx = (s + d) >> 1,
                cy = (s - d) >> 1;
              if (cx >= C || cy >= C || cx < 0 || cy < 0) continue;
              const px = (cx - cy) * cw,
                py = s * ch;
              if (px + cw < x0 || px - cw > x1 || py + 2 * ch + 8 < y0) continue;
              const c = getChunk(w, lod, cx, cy, performance.now() - t0 < limit || City.warm);
              if (c) list.push(c, px, py);
              else missing++;
            }
          City.warm = false;
          City.missing = missing;
          if (missing) {
            iso();
            g.drawImage(City.ov, 0, 0);
            g.setTransform(1, 0, 0, 1, 0, 0);
          }
          const k = z * (1 << lod);
          for (let q = 0; q < list.length; q += 3) {
            const c = list[q];
            g.drawImage(
              c.cv,
              0,
              0,
              512,
              c.h,
              Math.round(ox + (list[q + 1] - cw) * z),
              Math.round(oy + list[q + 2] * z - HEADS[lod] * k),
              Math.ceil(512 * k),
              Math.ceil(c.h * k),
            );
          }
          trimChunks(Math.max(110, ((list.length / 3) * 1.6) | 0));
        } else {
          iso();
          g.drawImage(City.ov, 0, 0);
          g.setTransform(1, 0, 0, 1, 0, 0);
        }
        if (City.layer) {
          drawLayer(w, now, z, ox, oy, x0, y0, x1, y1, lod);
          if (lod === 0) g.globalAlpha = 0.42;
        }
        City.nVis = 0;
        City.icons.length = 0;
        if (lod < 3 && w.meta.blasts) for (const c of w.meta.blasts) blit(g, Spr.crater, Math.round(ox + (c.x - c.y) * 16 * z), Math.round(oy + (c.x + c.y + 1) * 8 * z), z, lod);
        if (lod === 0) drawObjects(w, now, z, ox, oy, x0, y0, x1, y1);
        else if (lod === 1) drawCarsFar(w, z, ox, oy, x0, y0, x1, y1);
        g.globalAlpha = 1;
        drawGhost(w, z, ox, oy, lod);
        drawSelection(w, z, ox, oy, now);
        drawFx(now, z, ox, oy);
      }

      const rowCars = [];
      function drawObjects(w, now, z, ox, oy, x0, y0, x1, y1) {
        const g = G2,
          n = w.n,
          { terr, road, bid } = w,
          img = Atlas.cv[0],
          sMin = Math.max(0, Math.floor(y0 / 8) - 2),
          sMax = Math.min(2 * n - 2, Math.ceil((y1 + Atlas.maxAy + 8) / 8)),
          frame = (now / 130) | 0,
          wave = (now / 420) | 0;
        let nv = 0;
        for (let s = sMin; s <= sMax; s++) if (rowCars[s - sMin]) rowCars[s - sMin].length = 0;
        for (const c of City.cars) {
          const s = Math.floor(c.fx) + Math.floor(c.fy) - sMin;
          if (s >= 0 && s <= sMax - sMin) (rowCars[s] || (rowCars[s] = [])).push(c);
        }
        const rails = [],
          rad = w.rad.length > 0,
          badge = (now / 600) % 2 < 1.4,
          tone = City.layer ? 0.42 : 1;
        for (let s = sMin; s <= sMax; s++) {
          const dA = Math.max(-s, s - 2 * n + 2, Math.floor(x0 / 16) - 1),
            dB = Math.min(s, 2 * n - 2 - s, Math.ceil(x1 / 16) + 1);
          rails.length = 0;
          const py = oy + s * 8 * z;
          for (let d = dA + ((dA + s) & 1); d <= dB; d += 2) {
            const x = (s + d) >> 1,
              y = (s - d) >> 1,
              i = y * n + x,
              b = bid[i];
            if (City.tsu) tsuTile(g, i, x, y, ox, oy, z);
            if (b) {
              const q = b - 1;
              if (!drawStrip(g, w, q, x, y, ox, oy, z, 0, frame, now)) continue;
              const D = DEFS[w.bt[q]],
                S = D.s,
                sp = spriteFor(w, q, 0),
                fl = w.fl[q],
                bx = ox + (w.bx[q] - w.by[q]) * 16 * z,
                by = oy + (w.bx[q] + w.by[q]) * 8 * z;
              if (sp.emits.length && !(fl & (F.OFF | F.NOP | F.NOR | F.ABAN)) && tone === 1 && !(fl & F.ZONE && now - w.born[q] < SITE_MS))
                for (let e = 0; e < sp.emits.length; e++) {
                  const E = sp.emits[e],
                    m = E.kind === 'steam' ? 1.7 : 1;
                  if (E.kind === 'chim' && (z < 2 || hash2(q, 7) % 5 > 1)) continue;
                  for (let k = 0; k < (E.kind === 'chim' ? 2 : 3); k++) {
                    const t = (now / 2600 + k / 3 + (hash2(q, e) % 97) / 97) % 1;
                    blit(
                      g,
                      Spr.puff[E.kind][Math.min(5, (t * 6) | 0)],
                      bx + Math.round((E.x + t * 9 * m) * z),
                      by + Math.round((E.y - 3 - t * 17 * m) * z),
                      z * m,
                    );
                  }
                }
              if (fl & F.FIRE)
                for (let k = 0; k < S * 2; k++) {
                  const f = Spr.flame[((now / 110 + k) % 3) | 0];
                  blit(
                    g,
                    f,
                    bx + ((hash2(q, k) % (S * 18)) - S * 9) * z,
                    by + (S * 16 - 4 - (hash2(k, q) % Math.max(8, (sp.h * 0.6) | 0))) * z,
                    z * (1 + (k & 1)),
                  );
                }
              if (fl & (7 | F.ABAN) && badge) City.icons.push(q);
              continue;
            }
            const r = road[i];
            if (r) {
              if (nv < 9000) City.vis[nv++] = i;
if (r > 1 && (terr[i] & 7 | 1) !== 3 && (x + y) % 3 === 0) drawLamp(g, w, x, y, ox + d * 16 * z, py, z);
              if ((terr[i] & 7 | 1) === 3) rails.push(i, x, y);
              continue;
            }
            const t = terr[i],
              k = (t >> 3) & 7,
              px = ox + d * 16 * z;
            if (k) {
              const sp = Spr.deco[k][(hash2(x, y) >> 3) & 1];
              const sway = City.wind ? Math.round(Math.sin(now / (150 + k * 17) + x * 0.7 + y * 0.4) * City.wind * 2.2 * z) : 0;
              g.drawImage(img, sp.x, sp.y, sp.w, sp.h, px - sp.ax * z + sway, py - sp.ay * z, sp.w * z, sp.h * z);
            } else if ((t & 7) >= 6) drawCrater(g, x, y, px, py, z, now);
            else if ((t & 7 | 1) === 3) drawWater(g, x, y, px, py, z, wave, now);
            if (rad && (t & 7 | 1) !== 3) drawFallout(g, w, x, y, px, py, z);
          }
          const rc = rowCars[s - sMin];
          if (rc)
            for (let c = 0; c < rc.length; c++) {
              const q = rc[c];
              blit(
                g,
                Spr.car[q.k][q.d],
                Math.round(ox + (q.fx - q.fy) * 16 * z),
                Math.round(oy + ((q.fx + q.fy) * 8 - 8) * z),
                z,
              );
              if (q.emg && ((now / 150) | 0) % 2) { g.fillStyle = q.emg === 'fire' ? '#ff8a1f' : q.emg === 'medic' ? '#ff3b2f' : '#3f7fff'; const fw = Math.max(2, z * 2.4); g.fillRect(Math.round(ox + (q.fx - q.fy) * 16 * z) - fw / 2, Math.round(oy + ((q.fx + q.fy) * 8 - 8) * z) - 7 * z, fw, fw); }
            }
          for (let k = 0; k < rails.length; k += 3) {
            const i = rails[k],
              x = rails[k + 1],
              y = rails[k + 2],
              px = ox + (x - y) * 16 * z;
            blit(g, Spr.rail[road[i]][w.mask(x, y)], px, py, z);
            if (road[i] === 3) {
              const q = cablePart(w, x, y);
              q && blit(g, q, px, py, z);
            }
          }
        }
        City.nVis = nv;
        g.globalAlpha = 1;
        for (const q of City.icons) {
          const fl = w.fl[q],
            D = DEFS[w.bt[q]],
            sp = spriteFor(w, q, 0),
            f = fl & F.ABAN ? Spr.abandoned : fl & F.NOR ? Spr.noRoad : fl & F.NOP ? Spr.noPower : Spr.noWater;
          blit(
            g,
            f,
            ox + (w.bx[q] - w.by[q]) * 16 * z,
            oy + ((w.bx[q] + w.by[q]) * 8 - Math.max(0, sp.ay * 0.8 - 6) + Math.round(Math.sin(now / 260 + q) * 1.5)) * z,
            z,
          );
        }
      }
      /** Cars at half zoom, hidden when a taller building stands in front of them. */
      function drawCarsFar(w, z, ox, oy, x0, y0, x1, y1) {
        const n = w.n,
          sMin = Math.max(0, Math.floor(y0 / 8)),
          sMax = Math.min(2 * n - 2, (y1 / 8) | 0);
        let nv = 0;
        for (let s = sMin; s <= sMax; s++) {
          const dA = Math.max(-s, s - 2 * n + 2, Math.floor(x0 / 16)),
            dB = Math.min(s, 2 * n - 2 - s, Math.ceil(x1 / 16));
          for (let d = dA + ((dA + s) & 1); d <= dB; d += 2) {
            const i = ((s - d) >> 1) * n + ((s + d) >> 1);
            if (w.road[i] && nv < 9000) City.vis[nv++] = i;
          }
        }
        City.nVis = nv;
        for (const c of City.cars) {
          const x = c.fx | 0,
            y = c.fy | 0;
          let hid = false;
          for (let k = 1; k < 7 && !hid; k++)
            for (const [a, b] of [
              [k, k],
              [k, k - 1],
              [k - 1, k],
            ]) {
              if (!w.inside(x + a, y + b)) continue;
              const q = w.bid[(y + b) * n + x + a];
              if (q && spriteFor(w, q - 1, 0).ay > (a + b) * 8) {
                hid = true;
                break;
              }
            }
          if (!hid)
            blit(
              G2,
              Spr.car[c.k][c.d],
              Math.round(ox + (c.fx - c.fy) * 16 * z),
              Math.round(oy + ((c.fx + c.fy) * 8 - 8) * z),
              z,
              1,
            );
        }
      }

      /* ---------- cars ---------- */
      const laneOf = (r, ln) => (r === 3 ? (ln ? 5.4 : 2.4) : 2.6);
      const DX = [-1, 0, 1, 0],
        DY = [0, -1, 0, 1],
        laneMap = new Map();
      function nextDir(w, x, y, d) {
        // prefers straight ahead and busier roads, U-turns only at dead ends
        const m = w.mask(x, y),
          back = (d + 2) & 3;
        let best = back,
          bs = -1;
        for (let k = 0; k < 4; k++) {
          if (k === back || !((m >> k) & 1)) continue;
          const i = (y + DY[k]) * w.n + x + DX[k],
            s = Math.random() * (k === d ? 2.4 : 1) * (0.4 + Math.min(1.5, congestion(w, i)) + w.road[i] * 0.25);
          if (s > bs) {
            bs = s;
            best = k;
          }
        }
        return best;
      }
      function stepCars(dt) {
        const w = City.w,
          n = w.n,
          cars = City.cars,
          z = View.z;
        if (z < 0.4 || City.paused) return;
        laneMap.clear();
        const [ax, ay] = toWorld(0, 0),
          [bx, by] = toWorld(View.W, View.H),
          M = 60;
        for (const c of cars) {
          const k = (c.y * n + c.x) * 8 + c.d * 2 + c.ln;
          const l = laneMap.get(k);
          l ? l.push(c) : laneMap.set(k, [c]);
        }
        const sp = dt * [0, 1, 1.5, 2, 3.4][City.speed];
        for (let q = cars.length - 1; q >= 0; q--) {
          const c = cars[q],
            i = c.y * n + c.x,
            tx = c.x + DX[c.d],
            ty = c.y + DY[c.d],
            j = ty * n + tx;
          const wx = (c.fx - c.fy) * 16,
            wy = (c.fx + c.fy) * 8;
          if (!w.road[i] || !w.inside(tx, ty) || !w.road[j] || (!c.emg && (wx < ax - M || wx > bx + M || wy < ay - M || wy > by + M))) {
            cars[q] = cars[cars.length - 1];
            cars.pop();
            continue;
          }
          let v = ROADS[w.road[i]].speed / (1 + congestion(w, i) * 0.7),
            gap = 9;
          const same = laneMap.get(i * 8 + c.d * 2 + c.ln),
            next = laneMap.get(j * 8 + c.nd * 2 + (w.road[j] === 3 ? c.ln : 0));
          if (same) for (const o of same) if (o !== c && o.t > c.t) gap = Math.min(gap, o.t - c.t);
          if (next && c.t > 0.4) for (const o of next) gap = Math.min(gap, 1 - c.t + o.t);
          if (gap < c.len && c.wait < 2.5) {
            v = 0;
            c.wait += dt;
          } else if (v) c.wait = Math.max(0, c.wait - dt * 0.5);
          c.t += v * sp;
          if (c.t >= 1) {
            // crossed into the next tile
            const l0 = laneOf(w.road[i], c.ln);
            c.ox = -DY[c.d] * l0;
            c.oy = DX[c.d] * l0;
            c.t -= 1;
            c.x = tx;
            c.y = ty;
            c.d = c.nd;
            if (c.route) { const rd = routeDir(w, c, tx, ty); if (rd >= 0) c.d = rd; else c.nd = -1; }
            if (w.road[j] !== 3) c.ln = 0;
            if (!((w.mask(tx, ty) >> c.d) & 1)) c.d = nextDir(w, tx, ty, c.d);
            const a = tx + DX[c.d],
              b = ty + DY[c.d];
            c.nd = (c.route && c.route.length) ? c.d : (w.inside(a, b) ? nextDir(w, a, b, c.d) : c.d);
          }
          const lane = laneOf(w.road[c.y * n + c.x], c.ln),
            T = Math.min(1, c.t * 3.5);
          c.fx = c.x + 0.5 + DX[c.d] * c.t + lerp(c.ox, -DY[c.d] * lane, T) / 16;
          c.fy = c.y + 0.5 + DY[c.d] * c.t + lerp(c.oy, DX[c.d] * lane, T) / 16;
        }
        if (w.stats.pop < 5 || !City.nVis) return;
        const cap = Math.min(420, City.nVis * 0.5);
        for (let k = 0; k < 14 && cars.length < cap; k++) {
          const i = City.vis[(Math.random() * City.nVis) | 0],
            x = i % n,
            y = (i / n) | 0,
            r = w.road[i],
            v = w.traf[i] / 4;
          if (!r || Math.random() > 0.02 + Math.min(1, (v / ROADS[r].cap) * 1.1 + v / 1500)) continue;
          const m = w.mask(x, y);
          if (!m) continue;
          let d = (Math.random() * 4) | 0;
          while (!((m >> d) & 1)) d = (d + 1) & 3;
          const ln = r === 3 && Math.random() < 0.5 ? 1 : 0,
            key = i * 8 + d * 2 + ln;
          if (laneMap.has(key)) continue;
          const kd = hash2(performance.now() | 0, k) % 100,
            kk = kd < 78 ? kd % 6 : kd < 84 ? 6 : kd < 90 ? 7 : kd < 93 ? 8 : kd < 96 ? 9 : 10,
            lane = laneOf(r, ln),
            ex = -DY[d] * lane,
            ey = DX[d] * lane,
            t = Math.random() * 0.5;
          const c = {
            x,
            y,
            d,
            nd: 0,
            t,
            k: kk,
            ln,
            wait: 0,
            len: kk > 7 ? 0.8 : 0.56,
            ox: ex,
            oy: ey,
            fx: x + 0.5 + DX[d] * t + ex / 16,
            fy: y + 0.5 + DY[d] * t + ey / 16,
          };
          c.nd = nextDir(w, x + DX[d], y + DY[d], d);
          cars.push(c);
          laneMap.set(key, [c]);
        }
      }

      /* ---------- data layers ---------- */
      const ramp = (v, bad) => {
        const t = clamp(v, 0, 1);
        return bad
          ? t < 0.5
            ? mix(0x5fc04c, 0xffd23a, t * 2)
            : mix(0xffd23a, 0xe0392b, t * 2 - 1)
          : t < 0.5
            ? mix(0xd8584a, 0xffd23a, t * 2)
            : mix(0xffd23a, 0x3fae4a, t * 2 - 1);
      };
      const LAYERS = {
        zones: ['Zones', 'map'],
        power: ['Power', 'bolt'],
        water: ['Water', 'drop'],
        traffic: ['Traffic', 'ff'],
        pol: ['Pollution', 'warn'],
        land: ['Land value', 'coin'],
        police: ['Police', 'star'],
        fire: ['Fire cover', 'flag'],
        health: ['Health', 'plus'],
        edu: ['Education', 'save'],
        rad: ['Reactor safety', 'rad'],
      };
      const LEGEND = {
        zones: [
          ['Homes', 0x5fb04c],
          ['Shops', 0x3f86d0],
          ['Industry', 0xd9a930],
          ['Services', 0xe0669a],
        ],
        power: [
          ['Supplied', 0x5fc04c],
          ['No power', 0xe0392b],
          ['Plant', 0xffc73a],
        ],
        water: [
          ['Supplied', 0x46b4e0],
          ['Dry', 0xe0392b],
          ['Source', 0x2f5fd0],
        ],
        traffic: [
          ['Free', 0x5fc04c],
          ['Busy', 0xffd23a],
          ['Jammed', 0xe0392b],
        ],
        pol: [
          ['Clean', 0x5fc04c],
          ['Hazy', 0xffd23a],
          ['Toxic', 0xe0392b],
        ],
        rad: [
          ['Safety zone', 0xffc73a],
          ['Fallout', 0xc93ac0],
        ],
      };
      function layerColor(w, k, x, y, i) {
        // returns packed ABGR, 0 = nothing
        const A = (c, a) => ((ABGR(c) & 0xffffff) | (a << 24)) >>> 0,
          b = w.bid[i] - 1;
        if (k === 'power' || k === 'water') {
          if (w.road[i]) {
            const r = (k === 'power' ? w.ratioP : w.ratioW)[w.comp[i]];
            return A(r === undefined || r <= 0 ? 0x5a5f66 : k === 'power' ? 0xd8e07a : 0x9fdcf0, 210);
          }
          if (b < 0) return A(0x1c2a2e, 110);
          const d = DEFS[w.bt[b]];
          if (k === 'power' ? d.mw : d.kl) return A(k === 'power' ? 0xffc73a : 0x2f5fd0, 235);
          return A(
            w.fl[b] & (k === 'power' ? F.NOP | F.NOR : F.NOW | F.NOR) ? 0xe0392b : k === 'power' ? 0x5fc04c : 0x46b4e0,
            215,
          );
        }
        if (k === 'traffic') return w.road[i] ? A(ramp(congestion(w, i), 1), 245) : A(0x1c2a2e, 110);
        if (k === 'zones') return b < 0 ? 0 : A(SH(CATCOL[DEFS[w.bt[b]].cat], 1.18 - Math.min(19, w.bl[b]) * 0.025), 225);
        if (k === 'rad') {
          if (w.rad.length) {
            const r = w.radAt(x, y);
            if (r > 4) return A(0xc93ac0, 70 + r * 0.65);
          }
          if (w.nukes)
            for (const q of w.nukes) {
              const D = Math.hypot(x - w.bx[q] - 1.5, y - w.by[q] - 1.5);
              if (D < FALLOUT) return A(D > FALLOUT - 1 ? 0xe0392b : 0xffc73a, D > FALLOUT - 1 ? 235 : (x + y) & 2 ? 120 : 80);
            }
          return 0;
        }
        if (w.water(i) && !w.road[i]) return 0;
        const v = w.field(k, x, y) / 255;
        return A(ramp(v, k === 'pol'), k === 'pol' && v < 0.03 ? 70 : 165);
      }
      function drawLayer(w, now, z, ox, oy, x0, y0, x1, y1, lod) {
        const n = w.n,
          u0 = x0 / 32,
          u1 = x1 / 32,
          v0 = y0 / 16,
          v1 = y1 / 16;
        let a = clamp(Math.floor(u0 + v0) - 1, 0, n - 1),
          b = clamp(Math.ceil(u1 + v1) + 1, 0, n),
          c = clamp(Math.floor(v0 - u1) - 1, 0, n - 1),
          d = clamp(Math.ceil(v1 - u0) + 1, 0, n);
        let st = 1;
        while ((b - a) / st > 420 || (d - c) / st > 420) st *= 2;
        a -= a % st;
        c -= c % st;
        const cw = Math.max(1, Math.ceil((b - a) / st)),
          ch = Math.max(1, Math.ceil((d - c) / st)),
          key = [City.layer, a, c, cw, ch, st].join();
        if (key !== City.layKey || now - City.layT > 350) {
          if (!City.lay) {
            City.lay = document.createElement('canvas');
            City.lg = City.lay.getContext('2d');
          }
          if (City.lay.width !== cw || City.lay.height !== ch) {
            City.lay.width = cw;
            City.lay.height = ch;
          }
          const buf = new Uint32Array(cw * ch);
          for (let y = 0, p = 0; y < ch; y++)
            for (let x = 0; x < cw; x++, p++) {
              const X = a + x * st,
                Y = c + y * st;
              if (X >= n || Y >= n) continue;
              let i = Y * n + X;
              if (st > 1 && City.layer !== 'pol') {
                for (let q = 0; q < st && !w.road[i] && !w.bid[i]; q++)
                  i = Math.min(w.N - 1, Y + q < n ? (Y + q) * n + X + ((q * 3) % st) : i);
              }
              buf[p] = layerColor(w, City.layer, X, Y, i);
            }
          City.lg.putImageData(new ImageData(new Uint8ClampedArray(buf.buffer), cw, ch), 0, 0);
          City.layKey = key;
          City.layT = now;
          City.layA = a;
          City.layC = c;
          City.layS = st;
        }
        const g = G2;
        g.setTransform(16 * z, 8 * z, -16 * z, 8 * z, ox, oy);
        g.globalAlpha = lod ? 0.72 : 0.85;
        g.drawImage(City.lay, City.layA, City.layC, cw * City.layS, ch * City.layS);
        g.globalAlpha = 1;
        g.setTransform(1, 0, 0, 1, 0, 0);
      }

      /* ---------- ghosts, selection, effects ---------- */
      function isoLine(ox, oy, z, x0, y0, x1, y1, c, th = 1) {
        const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 16,
          g = G2;
        g.fillStyle = c;
        const s = z < 1 ? Math.max(1, Math.round(1 / z)) : 1,
          pz = Math.max(1, z);
        for (let k = 0; k <= n; k += s) {
          const x = lerp(x0, x1, k / n),
            y = lerp(y0, y1, k / n);
          g.fillRect(Math.round(ox + (x - y) * 16 * z - pz), Math.round(oy + (((x + y) * 8) | 0) * z), pz * 2, pz * th);
        }
      }
      const isoRect = (ox, oy, z, x, y, w, h, c, th) => {
        isoLine(ox, oy, z, x, y, x + w, y, c, th);
        isoLine(ox, oy, z, x, y, x, y + h, c, th);
        isoLine(ox, oy, z, x + w, y, x + w, y + h, c, th);
        isoLine(ox, oy, z, x, y + h, x + w, y + h, c, th);
      };
      function ring(ox, oy, z, x, y, r, c) {
        const g = G2,
          pz = Math.max(1, Math.min(3, z)),
          N = Math.min(240, Math.max(40, (r * 7 * Math.min(2, z)) | 0));
        g.fillStyle = c;
        for (let k = 0; k < N; k++) {
          if (k % 4 > 2) continue;
          const a = (k / N) * Math.PI * 2,
            X = x + Math.cos(a) * r,
            Y = y + Math.sin(a) * r;
          g.fillRect(Math.round(ox + (X - Y) * 16 * z) - pz, Math.round(oy + (X + Y) * 8 * z), pz * 2, pz);
        }
      }
      function drawGhost(w, z, ox, oy, lod) {
        const gh = City.ghost;
        if (!gh) return;
        const g = G2;
        if (gh.rect) {
          const { x, y, w: a, h: b } = gh.rect;
          g.setTransform(16 * z, 8 * z, -16 * z, 8 * z, ox, oy);
          g.globalAlpha = 0.28;
          g.fillStyle = gh.color;
          g.fillRect(x, y, a, b);
          g.setTransform(1, 0, 0, 1, 0, 0);
          g.globalAlpha = 1;
          isoRect(ox, oy, z, x, y, a, b, gh.color);
        }
        if (lod > 1) {
          g.setTransform(16 * z, 8 * z, -16 * z, 8 * z, ox, oy);
          for (const t of gh.tiles) {
            g.fillStyle = t.k === 'bad' ? '#e0402f' : t.k === 'wet' ? '#59c6ee' : t.k === 'old' ? '#ffc73a' : '#ffffff';
            g.fillRect(t.x, t.y, t.s || 1, t.s || 1);
          }
          g.setTransform(1, 0, 0, 1, 0, 0);
        } else
          for (const t of gh.tiles) {
            const px = ox + (t.x - t.y) * 16 * z,
              py = oy + (t.x + t.y) * 8 * z;
            if (t.r) {
              g.globalAlpha = 0.9;
              blit(g, (t.k === 'wet' ? Spr.deck : Spr.road)[t.r][t.m], px, py, z);
              if (t.k === 'wet') blit(g, Spr.rail[t.r][t.m], px, py, z);
              g.globalAlpha = 0.55;
            }
            for (let a = 0; a < (t.s || 1); a++)
              for (let b = 0; b < (t.s || 1); b++) blit(g, Spr[t.k], px + (a - b) * 16 * z, py + (a + b) * 8 * z, z);
            g.globalAlpha = 1;
            if (t.t) {
              const d = DEFS[t.t];
              g.globalAlpha = t.k === 'bad' ? 0.45 : 0.82;
              blit(g, Spr.b[d.id][0][d.id === 'wind' ? 0 : hash2(t.x * 3 + 1, t.y * 5 + 2) % ART[d.id].v], px, py, z);
              g.globalAlpha = 1;
            }
          }
        for (const r of gh.rings || []) ring(ox, oy, z, r.x, r.y, r.r, r.c);
      }
      function drawSelection(w, z, ox, oy, now) {
        const s = City.sel;
        if (!s) return;
        const c = now % 900 < 600 ? '#ffffff' : '#ffc73a';
        if (s.b !== undefined) {
          if (!w.bt[s.b]) {
            City.sel = null;
            return;
          }
          const d = DEFS[w.bt[s.b]],
            x = w.bx[s.b],
            y = w.by[s.b];
          isoRect(ox, oy, z, x, y, d.s, d.s, c, 2);
          if (d.svc) ring(ox, oy, z, x + d.s / 2, y + d.s / 2, d.svc[1][Math.min(2, w.bl[s.b])], '#ffffff');
          if (d.id === 'nuke') {
            ring(ox, oy, z, x + 2, y + 2, FALLOUT, '#e0392b');
            ring(ox, oy, z, x + 2, y + 2, FALLOUT * 0.55, '#ffc73a');
          }
        } else isoRect(ox, oy, z, s.x, s.y, 1, 1, c, 2);
      }
      function floatText(x, y, text, color = '#ffffff') {
        City.fx.push({ k: 'text', x, y, text, color, t: performance.now(), life: 1300 });
      }
      function dust(x, y, s = 1) {
        for (let k = 0; k < 2 + s * 2; k++)
          City.fx.push({
            k: 'puff',
            x: x + Math.random() * s,
            y: y + Math.random() * s,
            vx: Math.random() * 10 - 5,
            t: performance.now() + k * 30,
            life: 480,
            p: 'dust',
          });
      }
      function boom(x, y, s, big) {
        for (let k = 0; k < (big ? 40 : 8); k++)
          City.fx.push({
            k: 'puff',
            x: x + Math.random() * s,
            y: y + Math.random() * s,
            vx: Math.random() * 60 - 30,
            t: performance.now() + k * (big ? 60 : 25),
            life: big ? 1500 : 700,
            p: k % 3 ? 'dark' : 'grey',
            m: big ? 3 : 1.5,
          });
        City.shake = big ? 40 : 6;
        Sound.play('doze');
      }
      const FONT = (px) => `${px}px "Jersey 10", monospace`;
      function pixelText(g, s, x, y, px, color, align = 'center') {
        g.font = FONT(px);
        g.textAlign = align;
        g.textBaseline = 'middle';
        const o = Math.max(1, Math.round(px / 14));
        x = Math.round(x);
        y = Math.round(y);
        g.fillStyle = '#1c2a2e';
        for (const [a, b] of [
          [-o, 0],
          [o, 0],
          [0, -o],
          [0, o],
          [o, o],
          [-o, o],
          [o, -o],
          [-o, -o],
          [0, 2 * o],
        ])
          g.fillText(s, x + a, y + b);
        g.fillStyle = color;
        g.fillText(s, x, y);
      }
      function drawFx(now, z, ox, oy) {
        const g = G2,
          L = City.fx;
        if (L.length > 160) L.splice(0, L.length - 160);
        for (let k = L.length - 1; k >= 0; k--) {
          const f = L[k],
            t = (now - f.t) / f.life;
          if (t < 0) continue;
          if (t >= 1) {
            L.splice(k, 1);
            continue;
          }
          const px = ox + (f.x - f.y) * 16 * z,
            py = oy + (f.x + f.y) * 8 * z;
          if (f.k === 'text') {
            g.globalAlpha = t > 0.7 ? (1 - t) / 0.3 : 1;
            pixelText(g, f.text, px, py - (12 + t * 26) * View.dpr, 24 * View.dpr, f.color);
            g.globalAlpha = 1;
          } else
            blit(
              g,
              Spr.puff[f.p][Math.min(5, (t * 6) | 0)],
              px + f.vx * t * z,
              py + (6 - t * 12 * (f.m || 1)) * z,
              Math.max(1, z) * (f.m || 1),
            );
        }
      }

      /* ---------- minimap ---------- */
      const mapCv = $('#map'),
        mapG = mapCv.getContext('2d');
      let mapT = 0;
      function drawMinimap(now) {
        if (now - mapT < 90 || !mapCv.offsetParent || !City.mm) return;
        mapT = now;
        const w = City.w,
          d = View.dpr,
          W = Math.round(mapCv.clientWidth * d),
          H = Math.round(W / 2);
        if (mapCv.width !== W) {
          mapCv.width = W;
          mapCv.height = H;
        }
        const g = mapG,
          k = W / (2 * City.M),
          q = W / (2 * w.n);
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.fillStyle = '#21464f';
        g.fillRect(0, 0, W, H);
        g.imageSmoothingEnabled = false;
        g.setTransform(k, k / 2, -k, k / 2, W / 2, 0);
        g.drawImage(City.mm, 0, 0);
        g.setTransform(1, 0, 0, 1, 0, 0);
        const [a, b] = toWorld(0, 0),
          [c, e] = toWorld(View.W, View.H),
          X = W / 2 + (a / 16) * q,
          Y = (b / 16) * q,
          X2 = W / 2 + (c / 16) * q,
          Y2 = (e / 16) * q;
        g.strokeStyle = '#1c2a2e';
        g.lineWidth = 3 * d;
        g.strokeRect(X | 0, Y | 0, Math.max(4 * d, (X2 - X) | 0), Math.max(4 * d, (Y2 - Y) | 0));
        g.strokeStyle = '#ffffff';
        g.lineWidth = d;
        g.strokeRect(X | 0, Y | 0, Math.max(4 * d, (X2 - X) | 0), Math.max(4 * d, (Y2 - Y) | 0));
      }
      function mapJump(e) {
        const r = mapCv.getBoundingClientRect(),
          q = r.width / (2 * City.w.n);
        View.anim = null;
        View.x = ((e.clientX - r.left - r.width / 2) / q) * 16;
        View.y = ((e.clientY - r.top) / q) * 16;
        clampCam();
      }

      /* =====================================================================
   11. WORLD MAP (the lobby)
   Sixteen plots of land drawn with the same sprites as the cities. Founded
   plots show a small model of the real city saved on them.
   ===================================================================== */
      let GRID = 4;
      const PLOT = 10,
        PITCH = 12,
        LINES = [2, 7],
        SLOTS = [0, 3, 5, 8];
      const WILD = [
        'plains',
        'river',
        'island',
        'plains',
        'river',
        'island',
        'plains',
        'river',
        'island',
        'river',
        'plains',
        'island',
        'plains',
        'island',
        'river',
        'plains',
      ];
      const Lobby = { plots: [], sel: -1, hover: -1, boats: [], clouds: [], sea: null, busy: false };

      function buildPlot(id) {
        const saved = Store.plots[id],
          p = Lobby.plots[id] || { id, lift: 0 },
          kind = saved ? saved.terrain : Region.cur.terrain,
          seed = saved ? saved.seed : regionSeed(id),
          fn = terrainFn(kind, seed, 128, regionOpts()),
          q = 128 / PLOT;
        Object.assign(p, {
          px: id % GRID,
          py: (id / GRID) | 0,
          kind,
          seed,
          saved,
          terr: new Uint8Array(100),
          road: new Uint8Array(100),
          objs: [],
          cars: [],
        });
        p.x = p.px * PITCH;
        p.y = p.py * PITCH;
        for (let y = 0; y < PLOT; y++)
          for (let x = 0; x < PLOT; x++) {
            let t = fn(((x + 0.5) * q) | 0, ((y + 0.5) * q) | 0),
              wet = 0;
            for (let k = 0; k < 9; k++)
              if ((fn(((x + ((k % 3) + 0.5) / 3) * q) | 0, ((y + (((k / 3) | 0) + 0.5) / 3) * q) | 0) & 7 | 1) === 3) wet++;
            if (wet > 3 && (t & 7) < 2) t = 2;
            if (wet < 3 && (t & 7 | 1) === 3) t = 128;
            p.terr[y * PLOT + x] = t;
          }
        const at = (x, y) => p.terr[y * PLOT + x],
          wet = (x, y) => (at(x, y) & 7 | 1) === 3;
        if (saved && saved.mini && saved.mini.r) {
          for (let y = 0; y < PLOT; y++)
            for (let x = 0; x < PLOT; x++)
              if (LINES.includes(x) || LINES.includes(y))
                p.road[y * PLOT + x] = saved.mini.r > 1 && (x === 7 || y === 2) ? saved.mini.r : Math.min(2, saved.mini.r);
          saved.mini.s.forEach((c, i) => {
            const x = SLOTS[i % 4],
              y = SLOTS[(i / 4) | 0];
            if (!c) return;
            const make = (q, X, Y) => {
              const t = q >> 4,
                d = DEFS[t];
              if (!d) return;
              p.objs.push({
                x: X,
                y: Y,
                s: d.s,
                id: d.id,
                l: (q >> 2) & 3,
                v: Math.min(q & 3, ART[d.id].v - 1),
                key: X + Y + (d.s - 1),
              });
              for (let a = 0; a < d.s; a++) for (let b = 0; b < d.s; b++) p.terr[(Y + b) * PLOT + X + a] &= 0xc7;
            };
            if (Array.isArray(c)) {
              for (let k = 0; k < 4; k++) {
                const X = x + (k & 1),
                  Y = y + (k >> 1);
                if (!wet(X, Y)) make(c[k % c.length], X, Y);
              }
            } else if (!wet(x, y) && !wet(x + 1, y) && !wet(x, y + 1) && !wet(x + 1, y + 1)) make(c, x, y);
          });
          const n = clamp((3 + saved.pop / 900) | 0, saved.pop ? 2 : 0, 9),
            R = rng(id + 3);
          for (let k = 0; k < n; k++) {
            const v = (R() * 10) | 0,
              l = LINES[(R() * 2) | 0];
            p.cars.push({
              x: k & 1 ? v : l,
              y: k & 1 ? l : v,
              d: k & 1 ? 0 : 1,
              t: R(),
              k: (R() * Spr.car.length) | 0,
              v: 1.1 + R() * 0.8,
            });
          }
        }
        for (let y = 0; y < PLOT; y++)
          for (let x = 0; x < PLOT; x++) {
            const i = y * PLOT + x,
              k = (p.terr[i] >> 3) & 7;
            if (p.road[i]) p.terr[i] &= 0xc7;
            else if (k) p.objs.push({ x, y, s: 1, deco: Spr.deco[k][hash2(x + id, y) & 1], key: x + y });
          }
        p.objs.sort((a, b) => a.key - b.key);
        // bake the slab
        const c = (p.cv = p.cv || document.createElement('canvas'));
        c.width = 320;
        c.height = 192;
        const g = c.getContext('2d');
        for (let s = 0; s < PLOT * 2 - 1; s++)
          for (let x = Math.max(0, s - PLOT + 1); x <= Math.min(s, PLOT - 1); x++) {
            const y = s - x,
              i = y * PLOT + x,
              X = 160 + (x - y) * 16,
              Y = 4 + s * 8,
              t = p.terr[i],
              w = (t & 7 | 1) === 3,
              r = p.road[i];
            if (x === PLOT - 1 || y === PLOT - 1) for (const o of [12, 8, 4]) blit(g, Spr.ground[w ? 24 : 3], X, Y + o, 1);
            blit(g, groundSprite(t, x + id * 31, y), X, Y, 1);
            const land = (a, b) => a >= 0 && b >= 0 && a < PLOT && b < PLOT && !wet(a, b);
            if (w) {
              if (land(x - 1, y)) blit(g, Spr.foam[0], X, Y, 1);
              if (land(x, y - 1)) blit(g, Spr.foam[1], X, Y, 1);
              if (land(x + 1, y)) blit(g, Spr.foam[2], X, Y, 1);
              if (land(x, y + 1)) blit(g, Spr.foam[3], X, Y, 1);
            }
            if (r) {
              const m = LINES.includes(x) && LINES.includes(y) ? 15 : LINES.includes(x) ? 10 : 5;
              blit(g, (w ? Spr.deck : Spr.road)[r][m], X, Y, 1);
              if (w) blit(g, Spr.rail[r][m], X, Y, 1);
            }
          }
        return (Lobby.plots[id] = p);
      }
      function initLobby() {
        for (let i = 0; i < GRID * GRID; i++) buildPlot(i);
        if (!Lobby.sea) {
          // seamless 256x128 ocean pattern
          const c = (Lobby.sea = document.createElement('canvas'));
          c.width = 256;
          c.height = 128;
          const g = c.getContext('2d');
          for (let s = -2; s < 18; s++)
            for (let d = -10; d < 11; d++)
              if (!((s + d) & 1)) blit(g, Spr.ground[18 + (hash2((d + 32) % 16, (s + 32) % 16) % 3)], 128 + d * 16, s * 8, 1);
          const R = rng(4);
          for (let k = 0; k < GRID * 2; k++)
            Lobby.boats.push({
              ax: k & 1,
              lane: ((k * 3) % (GRID + 1)) - 1,
              p: R() * GRID * PITCH,
              v: (0.35 + R() * 0.5) * (R() < 0.5 ? -1 : 1),
              k: k % 2,
            });
          for (let k = 0; k < 8; k++) Lobby.clouds.push({ x: R() * 2200 - 1100, y: R() * 1000 - 60, v: 5 + R() * 6, k: k % 3 });
        }
      }
      function showLobby() {
        Lobby.sel = -1;
        const span = (GRID * PITCH - 2) * 32,
          GC = (GRID - 1) / 2;
        let z = Math.max(1, Math.round(View.dpr * 0.7));
        for (const q of [1, 2, 3, 4]) if (span * q <= View.W * 1.5 && (span * q) / 2 <= View.H * 1.5) z = Math.max(z, q);
        setLevels(View.W < 1100 ? 0.5 : 1, 4 * Math.max(1, Math.ceil(View.dpr / 2)));
        View.anim = null;
        View.z = z;
        const home = Lobby.plots
            .filter((p) => p.saved)
            .sort((a, b) => Math.hypot(a.px - GC, a.py - GC) - Math.hypot(b.px - GC, b.py - GC))[0],
          narrow = span * z > View.W * 1.3 && home;
        View.x = narrow ? (home.x - home.y) * 16 : 0;
        View.y = narrow ? (home.x + home.y + 10) * 8 : (GRID * PITCH - 2) * 8 - 14;
        View.box = [-GRID * PITCH * 16 - 120, -40, GRID * PITCH * 16 + 120, GRID * PITCH * 16 + 120];
      }
      const plotCentre = (p) => [(p.x - p.y) * 16, (p.x + p.y + PLOT) * 8];
      function plotAt(sx, sy) {
        const [wx, wy] = toWorld(sx, sy);
        for (let k = Lobby.plots.length - 1; k >= 0; k--) {
          const p = Lobby.plots[k],
            y = wy + p.lift,
            a = (wx / 16 + y / 8) / 2 - p.x,
            b = (y / 8 - wx / 16) / 2 - p.y;
          if (a >= 0 && b >= 0 && a < PLOT && b < PLOT) return k;
        }
        return -1;
      }
      function drawLobby(now, dt) {
        const g = G2,
          z = View.z,
          { W, H } = View,
          ox = Math.round(W / 2 - View.x * z),
          oy = Math.round(H / 2 - View.y * z);
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalAlpha = 1;
        g.imageSmoothingEnabled = false;
        const pw = 256 * z,
          ph = 128 * z,
          drift = REDUCED ? 0 : Math.round(now / 260) * z;
        let a = ((((ox + drift) % pw) + pw) % pw) - pw,
          b0 = ((((oy + (drift >> 1)) % ph) + ph) % ph) - ph;
        for (let x = a; x < W; x += pw) for (let y = b0; y < H; y += ph) g.drawImage(Lobby.sea, x, y, pw, ph);
        for (let k = 0; k < 90; k++) {
          const t = (now / 1500 + (hash2(k, 1) % 100) / 100) % 1;
          if (t > 0.45) continue;
          const ep = (now / 1500 + (hash2(k, 1) % 100) / 100) | 0,
            x = (hash2(k, ep) % 2400) - 1200,
            y = (hash2(ep, k) % 1000) - 100;
          blit(g, Spr.spark[k % 3], ox + x * z, oy + y * z, z);
        }
        for (let k = 0; k < 160; k++) { const x = hash2(k, 7) % 2400 - 1200, y = hash2(7, k) % 1100 - 120; blit(g, Spr.ripple[(((now / 300) | 0) + k) & 3], ox + (x + ((now / 260) % 40 | 0)) * z, oy + y * z, z); }
        const list = Lobby.plots.map((p) => ({ key: (p.px + p.py) * PITCH + PLOT, p }));
        for (const b of Lobby.boats) {
          b.p += b.v * dt;
          if (b.p > GRID * PITCH + 10) b.p = -10;
          if (b.p < -10) b.p = GRID * PITCH + 10;
          const c = b.lane * PITCH + 10.6,
            x = b.ax ? c : b.p,
            y = b.ax ? b.p : c;
          list.push({ key: x + y, b, x, y });
        }
        list.sort((p, q) => p.key - q.key);
        for (const it of list) {
          if (it.b) {
            const bob = REDUCED ? 0 : Math.round(Math.sin(now / 500 + it.b.lane * 2) * 0.8),
              X = Math.round(ox + (it.x - it.y) * 16 * z),
              Y = Math.round(oy + ((it.x + it.y) * 8 + 12 + bob) * z);
            blit(g, Spr.boat[it.b.k][it.b.ax], X, Y - 8 * z, z);
            continue;
          }
          const p = it.p,
            sel = p.id === Lobby.sel,
            goal = sel ? 16 : p.id === Lobby.hover ? 5 : 0;
          p.lift = REDUCED ? goal : p.lift + (goal - p.lift) * Math.min(1, dt * 11);
          if (Math.abs(goal - p.lift) < 0.3) p.lift = goal;
          const X = ox + (p.x - p.y) * 16 * z,
            sea = oy + (p.x + p.y) * 8 * z,
            Y = sea - Math.round(p.lift) * z;
          if (X + 170 * z < 0 || X - 170 * z > W || Y - 110 * z > H || Y + 200 * z < 0) continue;
          // sea foam and shadow under the slab
          if (p.lift > 1) {
            g.setTransform(16 * z, 8 * z, -16 * z, 8 * z, X, sea + 14 * z);
            g.fillStyle = 'rgba(16,44,74,.42)';
            g.fillRect(0, 0, PLOT, PLOT);
            g.setTransform(1, 0, 0, 1, 0, 0);
          }
          const e = REDUCED ? 0.2 : 0.2 + Math.round((Math.sin(now / 700 + p.id) + 1) * 2) / 16;
          isoRect(X, sea + 13 * z, z, -e, -e, PLOT + 2 * e, PLOT + 2 * e, '#9fd0e4');
          g.drawImage(p.cv, X - 160 * z, Y - 4 * z, 320 * z, 192 * z);
          // objects and cars, back to front
          const cars = p.cars;
          for (const c of cars) {
            c.t += c.v * dt;
            if (c.t >= 1) {
              c.t -= 1;
              c.x += DX[c.d];
              c.y += DY[c.d];
              if (c.x < 0 || c.y < 0 || c.x >= PLOT || c.y >= PLOT) {
                c.x = clamp(c.x, 0, PLOT - 1);
                c.y = clamp(c.y, 0, PLOT - 1);
                c.d = (c.d + 2) & 3;
                c.t = 0;
              } else if (LINES.includes(c.x) && LINES.includes(c.y) && Math.random() < 0.5)
                c.d = Math.random() < 0.5 ? (c.d + 1) & 3 : (c.d + 3) & 3;
            }
            c.fx = clamp(c.x + 0.5 + DX[c.d] * c.t - DY[c.d] * 0.16, 0.3, PLOT - 0.3);
            c.fy = clamp(c.y + 0.5 + DY[c.d] * c.t + DX[c.d] * 0.16, 0.3, PLOT - 0.3);
            c.key = Math.floor(c.fx) + Math.floor(c.fy) + 0.1;
          }
          if (cars.length > 1) cars.sort((q, r) => q.key - r.key);
          let ci = 0;
          const car = (c) =>
            blit(g, Spr.car[c.k][c.d], Math.round(X + (c.fx - c.fy) * 16 * z), Math.round(Y + ((c.fx + c.fy) * 8 - 8) * z), z);
          for (const o of p.objs) {
            while (ci < cars.length && cars[ci].key < o.key) car(cars[ci++]);
            const px = X + (o.x - o.y) * 16 * z,
              py = Y + (o.x + o.y) * 8 * z;
            if (o.deco) {
              blit(g, o.deco, px, py, z);
              continue;
            }
            const sp = Spr.b[o.id][o.l][o.id === 'wind' ? (((now / 130) | 0) + o.x) & 3 : o.v];
            blit(g, sp, px, py, z);
            for (let q = 0; q < sp.emits.length; q++)
              for (let k = 0; k < 2; k++) {
                const t = (now / 2600 + k / 2 + q / 3) % 1,
                  E = sp.emits[q];
                blit(
                  g,
                  Spr.puff[E.kind][Math.min(5, (t * 6) | 0)],
                  px + Math.round((E.x + t * 8) * z),
                  py + Math.round((E.y - 3 - t * 15) * z),
                  z,
                );
              }
          }
          while (ci < cars.length) car(cars[ci++]);
          if (sel) isoRect(X, Y, z, 0, 0, PLOT, PLOT, now % 900 < 600 ? '#ffffff' : '#ffc73a', 2);
          else if (p.id === Lobby.hover) isoRect(X, Y, z, 0, 0, PLOT, PLOT, '#ffffff');
        }
        for (const c of Lobby.clouds) {
          c.x += c.v * dt * (REDUCED ? 0 : 1);
          if (c.x > 1200) c.x = -1200;
          const X = Math.round(ox + c.x * z),
            Y = Math.round(oy + c.y * z),
            sp = Spr.cloud[c.k];
          g.globalAlpha = 0.13;
          g.drawImage(cloudShadow(c.k), X - 30 * z, Y + 60 * z, 96 * z, 40 * z);
          g.globalAlpha = 0.9;
          if (z < 3) blit(g, sp, X, Y, z);
          g.globalAlpha = 1;
        }
        const px = 20 * View.dpr;
        for (const p of Lobby.plots) {
          if (!p.saved || p.id === Lobby.sel) continue;
          const [cx] = plotCentre(p),
            [X, Y] = toScreen(cx, (p.x + p.y) * 8 - p.lift - 34);
          if (X < -100 || X > W + 100) continue;
          pixelText(g, p.saved.name, X, Y - px * 1.1, px * 1.1, '#ffffff');
          pixelText(g, t('lobby.pop', fmt(p.saved.pop)), X, Y - px * 0.15, px * 0.85, '#ffe08a');
        }
      }
      const shadowCv = [];
      function cloudShadow(k) {
        if (shadowCv[k]) return shadowCv[k];
        const s = Spr.cloud[k],
          c = document.createElement('canvas');
        c.width = s.w;
        c.height = s.h;
        const g = c.getContext('2d');
        g.drawImage(Atlas.cv[0], s.x, s.y, s.w, s.h, 0, 0, s.w, s.h);
        g.globalCompositeOperation = 'source-in';
        g.fillStyle = '#0d2438';
        g.fillRect(0, 0, s.w, s.h);
        return (shadowCv[k] = c);
      }

      /* ---------- plot card ---------- */
      const dateText = (d) =>
        `Year ${1 + ((d / YEAR) | 0)}, ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][((d % YEAR) / MONTH) | 0]} ${1 + ((d % MONTH) | 0)}`;
      const sizeName = (n) => {
        const s = Object.values(SIZES).find((q) => q.n === n);
        return s ? `${t('size.' + (n === 128 ? 'small' : n === 512 ? 'medium' : n === 1024 ? 'large' : 'mega'))}, ${n} x ${n}` : `${n} x ${n}`;
      };
      function selectPlot(id) {
        Lobby.sel = id;
        const c = $('#card');
        if (id < 0) {
          c.hidden = true;
          return;
        }
        const p = Lobby.plots[id],
          s = p.saved;
        Sound.play('tick');
        c.innerHTML = s
          ? `<div class="bar"><b>${esc(s.name)}</b></div><dl><dt>${t('card.people')}</dt><dd>${fmt(s.pop)}</dd><dt>${t('card.funds')}</dt><dd>${s.mode === 'sandbox' || s.mode === 'premium' ? '∞' : money(s.cash)}</dd><dt>${t('card.date')}</dt><dd>${dateText(s.day)}</dd><dt>${t('card.map')}</dt><dd>${sizeName(s.n)}</dd><dt>${t('card.land')}</dt><dd>${terrName(s.terrain)}</dd></dl><div class="row"><button class="btn go" data-a="enter">${t('card.enter')}</button><button class="btn sq" data-a="del" aria-label="Delete ${esc(s.name)}" title="Delete city">${icon('trash')}</button></div>`
          : `<div class="bar"><b>${t('card.empty')}</b></div><p>${t('card.' + (p.kind === 'river' ? 'river' : p.kind === 'island' ? 'island' : 'plains'))}</p><div class="row"><button class="btn go" data-a="enter">${t('card.found')}</button></div>`;
        c.hidden = false;
        placeCard();
      }
      function placeCard() {
        const c = $('#card');
        if (c.hidden || Lobby.sel < 0) return;
        const p = Lobby.plots[Lobby.sel],
          d = View.dpr,
          [cx, cy] = plotCentre(p),
          [X, Y] = toScreen(cx, cy - p.lift);
        if (innerWidth < 640) {
          c.style.transform = '';
          c.classList.add('dock');
          return;
        }
        c.classList.remove('dock');
        const w = c.offsetWidth,
          h = c.offsetHeight,
          right = X / d + (165 * View.z) / d,
          x = right + w < innerWidth - 8 ? right - (24 * View.z) / d : X / d - (141 * View.z) / d - w;
        c.style.transform = `translate(${Math.round(clamp(x, 8, innerWidth - w - 8))}px,${Math.round(clamp(Y / d - h * 0.75, 8, innerHeight - h - 8))}px)`;
      }
      async function openPlot(id) {
        if (Lobby.busy) return;
        const p = Lobby.plots[id];
        if (!p.saved) return openCreate(id);
        Lobby.busy = true;
        try {
          await enterCity(id);
        } catch (e) {
          console.error(e);
          toast('That city could not be loaded.', 'bad');
          await leaveCity(true);
        } finally {
          Lobby.busy = false;
        }
      }
      async function enterCity(id, fresh) {
        Sound.play('enter');
        const p = Lobby.plots[id];
        $('#card').hidden = true;
        const [cx, cy] = plotCentre(p);
        const fly = flyTo(cx, cy, Math.max(...View.levels) * 1.5, 620);
        await Promise.all([fly, Wipe.close(560)]);
        $('#lobby').hidden = true;
        let w;
        const name = fresh ? fresh.name : p.saved.name,
          prog = (f) => Wipe.say(name, f);
        Wipe.say(name, 0);
        await nextFrame();
        if (fresh) {
          w = new World(fresh);
          await buildTerrain(w, (f) => prog(f * 0.8));
        } else w = await unpackCity(localStorage.getItem(CKEY(id)), (f) => prog(f * 0.8));
        w.meta.live = true;
        await openCity(w, (f) => prog(0.8 + f * 0.2));
        startCity(w, !!fresh);
        mode = 'city';
        Wipe.say(name, 1);
        City.warm = true;
        await nextFrame();
        await nextFrame();
        const z = View.z;
        View.z = Math.max(View.levels[0], z / 2);
        City.warm = true;
        zoomTo(z, undefined, undefined, 700);
        await Wipe.open(480);
      }
      async function leaveCity(broken) {
        if (!broken) {
          saveNow();
          await Wipe.close(360);
        }
        const id = City.w ? City.w.meta.plot : -1;
        closeTools();
        $('#hud').hidden = true;
        closeCity();
        mode = 'lobby';
        Sky.apply(0);
        initLobby();
        showLobby();
        $('#lobby').hidden = false;
        if (id >= 0 && Lobby.plots[id].saved) {
          const [x, y] = plotCentre(Lobby.plots[id]);
          if (View.W < 1300) {
            View.x = x;
            View.y = y;
          }
          selectPlot(id);
        }
        await nextFrame();
        await Wipe.open(360);
      }

      /* ---------- pixel wipe between scenes ---------- */
      const Wipe = {
        c: $('#wipe'),
        msg: $('#wipemsg'),
        run(ms, dir) {
          const c = this.c,
            g = c.getContext('2d'),
            S = 28;
          c.hidden = false;
          c.width = Math.ceil(innerWidth / S);
          c.height = Math.ceil(innerHeight / S);
          if (REDUCED) ms = 1;
          const mx = c.width / 2,
            my = c.height / 2,
            far = Math.hypot(mx, my) + 3;
          return new Promise((done) => {
            const t0 = performance.now(),
              f = () => {
                const t = clamp((performance.now() - t0) / ms, 0, 1),
                  k = dir > 0 ? 1 - t : t;
                g.clearRect(0, 0, c.width, c.height);
                g.fillStyle = '#17353d';
                for (let y = 0; y < c.height; y++)
                  for (let x = 0; x < c.width; x++)
                    if (Math.hypot(x + 0.5 - mx, y + 0.5 - my) + (hash2(x, y) % 300) / 100 >= k * far) g.fillRect(x, y, 1, 1);
                if (t < 1) nextFrame().then(f);
                else {
                  if (dir < 0) c.hidden = true;
                  done();
                }
              };
            f();
          });
        },
        close(ms) {
          return this.run(ms, 1);
        },
        open(ms) {
          this.msg.hidden = true;
          return this.run(ms, -1);
        },
        say(name, f) {
          this.msg.hidden = false;
          this.msg.querySelector('b').textContent = name;
          this.msg.querySelector('span').textContent = f < 0.8 ? 'Surveying the land' : 'Drawing the map';
          this.msg.querySelector('i').style.width = Math.round(f * 100) + '%';
        },
      };

      /* ---------- world creation ---------- */
      const NAMES = [
        'Ashford',
        'Bellhaven',
        'Cedar Falls',
        'Dunmere',
        'Eastwick',
        'Foxglove',
        'Granby',
        'Harrowgate',
        'Ironvale',
        'Juniper Bay',
        'Kestrel Point',
        'Larkspur',
        'Millbrook',
        'Northgate',
        'Otterburn',
        'Pinecrest',
        'Quarry Hill',
        'Redwater',
        'Saltmarsh',
        'Thornbury',
        'Umberton',
        'Violet Bay',
        'Westmoor',
        'Yarrow',
      ];
      const New = { plot: 0, size: 'small', terrain: 'plains', mode: 'normal', seed: 1 };
      function openCreate(id) {
        Object.assign(New, {
          plot: id,
          size: 'small',
          terrain: Lobby.plots[id].kind,
          mode: 'normal',
          seed: Lobby.plots[id].seed,
        });
        const used = new Set(Object.values(Store.plots).map((p) => p.name)),
          free = NAMES.filter((n) => !used.has(n));
        $('#cname').value = free[(Math.random() * free.length) | 0] || 'New City';
        drawCreate();
        $('#create').showModal();
        if (innerWidth > 640) $('#cname').select();
      }
      function previewLand(cv2, kind, seed, n) {
        const S = cv2.width,
          fn = terrainFn(kind, seed, n),
          b = new Uint32Array(S * S),
          C = [0, SANDC, SHAL, DEEP];
        for (let y = 0; y < S; y++)
          for (let x = 0; x < S; x++) {
            const t = fn(((x * n) / S) | 0, ((y * n) / S) | 0),
              d = (t >> 3) & 7;
            b[y * S + x] = ABGR(t & 7 ? C[t & 7] : d === 1 ? 0x2f6e46 : d === 2 ? 0x4a8a3a : GRASS[t >> 6]);
          }
        cv2.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(b.buffer), S, S), 0, 0);
      }
      function drawCreate() {
        const n = SIZES[New.size].n;
        for (const k of ['size', 'terrain', 'mode'])
          for (const b of document.querySelectorAll(`#create [data-${k}]`))
            b.setAttribute('aria-pressed', b.dataset[k] === New[k]);
        for (const c of document.querySelectorAll('#create [data-terrain] canvas'))
          previewLand(c, c.parentElement.dataset.terrain, New.seed, n);
        previewLand($('#cmap'), New.terrain, New.seed, n);
        $('#cinfo').textContent = `${fmt(n * n)} tiles of ${TERRAINS[New.terrain].toLowerCase()}`;
      }
      async function foundCity() {
        const name = $('#cname').value.trim().slice(0, 24);
        if (!name) {
          $('#cname').focus();
          return;
        }
        $('#create').close();
        if (Lobby.busy) return;
        Lobby.busy = true;
        const meta = {
          plot: New.plot,
          name,
          n: SIZES[New.size].n,
          terrain: New.terrain,
          mode: New.mode,
          seed: New.seed,
          cash: 60000,
          day: 0,
        };
        try {
          await enterCity(New.plot, meta);
          saveNow();
        } catch (e) {
          console.error(e);
          toast('This device could not open a map that large.', 'bad');
          await leaveCity(true);
        } finally {
          Lobby.busy = false;
        }
      }
      function askDelete(id) {
        const s = Store.plots[id];
        $('#delname').textContent = s.name;
        $('#del').dataset.id = id;
        $('#del').showModal();
      }

      /* =====================================================================
   12. TOOLS
   ===================================================================== */
      const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
      const ofCat = (c) => DEFS.filter((d) => d && d.cat === c).map((d) => ({ k: 'build', t: d.t }));
      const CATS = [
        {
          id: 'roads',
          name: 'Roads',
          color: '#8b949b',
          hint: 'Drag to lay a road. Water becomes a bridge.',
          items: [1, 2, 3].map((t) => ({ k: 'road', t })),
        },
        { id: 'R', name: 'Residential', color: '#6fcf58', hint: 'Drag to fill an area.', items: ofCat('R') },
        {
          id: 'C',
          name: 'Commercial',
          color: '#6ab2f2',
          hint: 'Shops and offices need customers and workers.',
          items: ofCat('C'),
        },
        { id: 'I', name: 'Industrial', color: '#ffc73a', hint: 'Keep the smoke away from homes.', items: ofCat('I') },
        {
          id: 'power',
          name: 'Power',
          color: '#f29a4e',
          hint: 'Plants feed every building on the same road network.',
          items: ofCat('power'),
        },
        { id: 'water', name: 'Water', color: '#62c8ea', hint: 'Water flows along roads too.', items: ofCat('water') },
        {
          id: 'civic',
          name: 'Civic',
          full: 'Civic & Services',
          color: '#f08cb4',
          hint: 'The ring shows how far a service reaches.',
          items: ofCat('civic'),
        },
        { id: 'tools', name: 'Tools', color: '#b7a5e0', hint: '', items: [{ k: 'inspect' }, { k: 'doze' }, { k: 'up' }] },
      ];
      const TOOLINFO = {
        inspect: ['Inspect', 'lens', 'Tap anything to see how it is doing.'],
        doze: ['Bulldoze', 'dozer', 'Drag to clear an area. $5 a tile.'],
        up: ['Upgrade / Zone', 'up', 'Tap or drag. Raises a level, or rezones level 3 homes.'],
      };
      let tool = { k: 'inspect' },
        openCat = -1,
        drag = null,
        hoverTile = null;
      const canPay = (c) => City.w.sandbox || City.w.cash >= c;
      const pay = (c) => {
        if (!City.w.sandbox) City.w.cash -= c;
      };

      /** L-shaped run of tiles, longest side first. */
      function roadLine(a, b) {
        const out = [],
          sx = Math.sign(b[0] - a[0]),
          sy = Math.sign(b[1] - a[1]),
          hx = Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]);
        let [x, y] = a;
        out.push([x, y]);
        const goX = () => {
            while (x !== b[0]) {
              x += sx;
              out.push([x, y]);
            }
          },
          goY = () => {
            while (y !== b[1]) {
              y += sy;
              out.push([x, y]);
            }
          };
        hx ? (goX(), goY()) : (goY(), goX());
        return out;
      }
      function rezone(w, b) {
        // level 3 homes: low -> medium in place, a 2x2 of medium -> high
        const id = DEFS[w.bt[b]].id,
          x = w.bx[b],
          y = w.by[b];
        if (w.bl[b] < 2) return null;
        if (id === 'low') return { t: T.med, x, y, gone: [b], cost: 320 };
        if (id !== 'med') return null;
        for (const [i, j] of [
          [0, 0],
          [-1, 0],
          [0, -1],
          [-1, -1],
        ]) {
          const g = [];
          for (let k = 0; k < 4; k++) {
            const X = x + i + (k & 1),
              Y = y + j + (k >> 1),
              q = w.inside(X, Y) ? w.bid[Y * w.n + X] - 1 : -1;
            if (q >= 0 && DEFS[w.bt[q]].id === 'med' && w.bl[q] === 2) g.push(q);
          }
          if (g.length === 4) return { t: T.high, x: x + i, y: y + j, gone: g, cost: 2600 };
        }
        return null;
      }
      const rectOf = (a, b, lim = 64) => {
        const x1 = clamp(b[0], a[0] - lim + 1, a[0] + lim - 1),
          y1 = clamp(b[1], a[1] - lim + 1, a[1] + lim - 1);
        return { x: Math.min(a[0], x1), y: Math.min(a[1], y1), w: Math.abs(x1 - a[0]) + 1, h: Math.abs(y1 - a[1]) + 1 };
      };
      const clipRect = (r) => {
        const n = City.w.n,
          x = clamp(r.x, 0, n),
          y = clamp(r.y, 0, n);
        return { x, y, w: Math.max(0, Math.min(n, r.x + r.w) - x), h: Math.max(0, Math.min(n, r.y + r.h) - y) };
      };

      /** Works out what the current tool would do between tiles a and b. Used for both the ghost and the build. */
      function plan(a, b) {
        const w = City.w,
          p = { tiles: [], jobs: [], cost: 0, text: '', bad: '' };
        if (tool.k === 'road') {
          const tt = tool.t,
            line = roadLine(a, b),
            set = new Set(line.map(([x, y]) => y * w.n + x));
          let wet = 0,
            made = 0,
            blocked = 0,
            left = w.sandbox ? Infinity : w.cash;
          for (const [x, y] of line) {
            const c = w.roadCost(x, y, tt);
            if (c < 0) {
              blocked++;
              if (w.inside(x, y)) p.tiles.push({ x, y, k: 'bad' });
              continue;
            }
            const i = y * w.n + x,
              isWet = w.water(i);
            let m = w.mask(x, y);
            if (x && set.has(i - 1)) m |= 1;
            if (set.has(i - w.n)) m |= 2;
            if (x < w.n - 1 && set.has(i + 1)) m |= 4;
            if (set.has(i + w.n)) m |= 8;
            if (c === 0) {
              p.tiles.push({ x, y, k: 'old' });
              continue;
            }
            if (c > left) {
              p.tiles.push({ x, y, k: 'bad' });
              p.bad = t('plan.cash');
              continue;
            }
            left -= c;
            p.cost += c;
            made++;
            if (isWet) wet++;
            p.tiles.push({ x, y, k: isWet ? 'wet' : 'ok', r: tt, m });
            p.jobs.push([x, y]);
          }
          p.text = made
            ? `${made} tile${made > 1 ? 's' : ''}` + (wet ? `, ${wet} on a ${ROADS[tt].bridge.toLowerCase()}` : '')
            : '';
          if (!made && !p.bad) p.bad = blocked ? 'Blocked. Clear buildings, rubble or craters first.' : t('plan.built');
          p.n = made;
        } else if (tool.k === 'build') {
          const d = DEFS[tool.t],
            s = d.s,
            o = (s - 1) >> 1,
            dx = Math.sign(b[0] - a[0]) || 1,
            dy = Math.sign(b[1] - a[1]) || 1,
            many = d.drag,
            A = many ? a : b,
            nx = many ? Math.min((48 / s) | 0, (Math.abs(b[0] - a[0]) / s + 1) | 0) : 1,
            ny = many ? Math.min((48 / s) | 0, (Math.abs(b[1] - a[1]) / s + 1) | 0) : 1;
          let left = w.sandbox ? Infinity : w.cash,
            why = '';
          for (let j = 0; j < ny; j++)
            for (let i = 0; i < nx; i++) {
              const x = A[0] - o + dx * i * s,
                y = A[1] - o + dy * j * s,
                r = w.why(d.t, x, y);
              if (r) why = r;
              if (r && nx * ny > 1) continue;
              const poor = !r && d.cost > left;
              if (poor) why = t('plan.cash');
              if (!r && !poor) {
                left -= d.cost;
                p.cost += d.cost;
                p.jobs.push([x, y]);
              }
              p.tiles.push({ x, y, s, k: r || poor ? 'bad' : 'ok', t: d.t });
            }
          p.n = p.jobs.length;
          p.text = p.n > 1 ? `${p.n} ${t('plan.plots')}` : dName(d);
          if (!p.n || why === t('plan.cash')) p.bad = why;
          const c = p.tiles[0];
          if (c && nx * ny === 1) {
            p.rings = [];
            if (d.svc) p.rings.push({ x: c.x + s / 2, y: c.y + s / 2, r: d.svc[1][0], c: '#ffffff' });
            if (d.pol && d.pol[0] > 0) p.rings.push({ x: c.x + s / 2, y: c.y + s / 2, r: d.pol[1], c: '#ffc73a' });
            if (d.id === 'nuke') p.rings.push({ x: c.x + 2, y: c.y + 2, r: FALLOUT, c: '#e0392b' });
          }
        } else if (tool.k === 'doze') {
          p.rect = clipRect(rectOf(a, b));
          p.color = '#e0402f';
          const seen = new Set(),
            r = p.rect;
          let back = 0;
          for (let y = r.y; y < r.y + r.h; y++)
            for (let x = r.x; x < r.x + r.w; x++) {
              const i = y * w.n + x,
                q = w.bid[i];
              if (q) {
                if (!seen.has(q)) {
                  seen.add(q);
                  const d = DEFS[w.bt[q - 1]];
                  p.cost += 5 * d.s * d.s;
                  back += Math.round(d.cost * 0.2);
                  p.jobs.push(['b', q - 1]);
                }
              } else if (w.road[i]) {
                p.cost += 5;
                p.jobs.push(['r', x, y]);
              } else if ((w.terr[i] & 7) >= 6) {
                p.cost += 8;
                p.jobs.push(['c', i]);
              } else if (w.terr[i] & 0x38) {
                p.cost += 5;
                p.jobs.push(['t', x, y]);
              }
            }
          p.back = back;
          p.n = p.jobs.length;
          p.text = p.n ? t('plan.clear', p.n) + (back ? t('plan.back', money(back)) : '') : '';
          if (!p.n) p.bad = t('plan.noclear');
          else if (!canPay(p.cost)) p.bad = t('plan.cash');
        } else if (tool.k === 'up') {
          p.rect = clipRect(rectOf(a, b));
          p.color = '#58c24a';
          const seen = new Set(),
            r = p.rect,
            roads = [];
          let left = w.sandbox ? Infinity : w.cash,
            last = '';
          for (let y = r.y; y < r.y + r.h; y++)
            for (let x = r.x; x < r.x + r.w; x++) {
              const i = y * w.n + x,
                q = w.bid[i] - 1;
              if (w.road[i]) roads.push([x, y]);
              if (q < 0 || seen.has(q)) continue;
              seen.add(q);
              const d = DEFS[w.bt[q]],
                l = w.bl[q];
              if (ZONE_OF[d.id]) {
                last = t('plan.up');
                continue;
              }
              if (d.noUp) {
                last = t('plan.noup');
                continue;
              }
              let c,
                z = null;
              if (l < 2) {
                c = upgradeCost(d, l);
                last = t('plan.lv', dName(d), l + 2);
              } else {
                z = rezone(w, q);
                if (!z) {
                  last = d.id === 'med' ? t('plan.n2x2') : t('plan.lv3');
                  continue;
                }
                z.gone.forEach((g) => seen.add(g));
                c = z.cost;
                last = t('plan.rez', dName(DEFS[z.t]).toLowerCase());
              }
              if (c > left) {
                p.bad = t('plan.cash');
                continue;
              }
              left -= c;
              p.cost += c;
              p.jobs.push(z ? ['z', z] : ['u', q]);
            }
          if (!seen.size)
            for (const [x, y] of roads) {
              const tt = w.road[y * w.n + x];
              if (tt > 2) {
                last = t('plan.hw');
                continue;
              }
              const c = w.roadCost(x, y, tt + 1);
              if (c > left) {
                p.bad = t('plan.cash');
                continue;
              }
              left -= c;
              p.cost += c;
              p.jobs.push(['r', x, y, tt + 1]);
              last = t('plan.upto', roadName(tt + 1).toLowerCase());
            }
          p.n = p.jobs.length;
          p.text = p.n > 1 ? `${p.n} ↑` : last;
          if (!p.n && !p.bad) p.bad = last || t('plan.nup');
        }
        return p;
      }
      function apply(a, b) {
        const w = City.w,
          p = plan(a, b),
          end = b;
        if (!p.n) {
          toast(p.bad || t('plan.none'), 'bad');
          Sound.play('bad');
          return;
        }
        if (tool.k === 'doze' && !canPay(p.cost)) {
          toast(t('plan.cash'), 'bad');
          Sound.play('bad');
          return;
        }
        if (tool.k === 'road') {
          for (const [x, y] of p.jobs) w.setRoad(x, y, tool.t);
          Sound.play('road');
        }
        if (tool.k === 'build') {
          for (const [x, y] of p.jobs) {
            w.add(tool.t, x, y);
            if (p.n < 30) dust(x, y, DEFS[tool.t].s);
          }
          Sound.play('place');
        }
        if (tool.k === 'doze') {
          for (const j of p.jobs) {
            if (j[0] === 'b') {
              if (w.bt[j[1]]) {
                if (p.n < 20) dust(w.bx[j[1]], w.by[j[1]], DEFS[w.bt[j[1]]].s);
                w.remove(j[1]);
              }
            } else if (j[0] === 'r') {
              w.delRoad(j[1], j[2]);
              if (p.n < 20) dust(j[1], j[2]);
            } else if (j[0] === 'c') fillCrater(w, j[1]);
          else w.clearDeco(j[1], j[2]);
          }
          if (!w.sandbox) w.cash += p.back;
          Sound.play('doze');
        }
        if (tool.k === 'up') {
          for (const j of p.jobs) {
            if (j[0] === 'u') {
              w.setLevel(j[1], w.bl[j[1]] + 1);
              if (p.n < 24) floatText(w.bx[j[1]], w.by[j[1]] - 1, 'Level ' + (w.bl[j[1]] + 1), '#ffe08a');
            } else if (j[0] === 'r') w.setRoad(j[1], j[2], j[3]);
            else {
              const z = j[1],
                pop = z.gone.reduce((s, g) => s + w.pop[g], 0);
              z.gone.forEach((g) => w.remove(g));
              const nb = w.add(z.t, z.x, z.y);
              w.pop[nb] = Math.min(pop, DEFS[z.t].cap[0]);
              floatText(z.x, z.y - 1, DEFS[z.t].name, '#ffe08a');
            }
          }
          Sound.play('level');
        }
        pay(p.cost);
        if (!w.sandbox && p.cost) floatText(end[0], end[1], '-' + money(p.cost), '#ffb0a4');
        if (w.netDirty) {
          rebuildNet(w);
        }
        if (w.fieldDirty && smallCity(w)) rebuildFields(w);
        City.dirty = true;
        hudT = 0;
        if (p.bad === t('plan.cash')) toast('Cash ran out before the whole job was done', 'warn');
      }
      function setTool(t, cat = -1) {
        tool = t;
        City.ghost = null;
        drag = null;
        $('#tip').hidden = true;
        cv.style.cursor = t.k === 'inspect' ? 'default' : 'crosshair';
        if (t.k !== 'inspect') closeInspector();
        if (t.k === 'up' && !City.layer) {
          setLayer('zones');
          City.autoLayer = true;
        } else if (t.k !== 'up' && City.autoLayer) {
          setLayer('');
          City.autoLayer = false;
        }
        if (cat >= 0 && cat !== openCat) openCat = cat;
        drawDock();
      }
      function refreshGhost(clientX, clientY) {
        const tip = $('#tip');
        if (!City.w || tool.k === 'inspect' || !hoverTile) {
          City.ghost = null;
          tip.hidden = true;
          return;
        }
        const a = drag && drag.tool ? drag.start : hoverTile,
          p = (City.ghost = plan(a, hoverTile));
        if (clientX === undefined) return;
        const html =
          (p.text ? esc(p.text) + (p.cost && !City.w.sandbox ? ' &middot; ' + money(p.cost) : '') : '') +
          (p.bad ? `${p.text ? '<br>' : ''}<span class="bad">${esc(p.bad)}</span>` : '');
        tip.hidden = !html;
        if (html !== tip.last) {
          tip.innerHTML = html;
          tip.last = html;
        }
        const touch = View.touch,
          x = clamp(clientX + (touch ? -tip.offsetWidth / 2 : 18), 6, innerWidth - tip.offsetWidth - 6),
          y = clamp(clientY + (touch ? -78 : 20), 6, innerHeight - tip.offsetHeight - 6);
        tip.style.transform = `translate(${x | 0}px,${y | 0}px)`;
      }
      function closeTools() {
        openCat = -1;
        tool = { k: 'inspect' };
        City.ghost = null;
        City.autoLayer = false;
        $('#tip').hidden = true;
        for (const s of ['#menu', '#insp', '#report', '#layers', '#legend']) $(s).hidden = true;
      }

      /* =====================================================================
   13. DOCK, HUD AND WINDOWS
   ===================================================================== */
      const itemThumb = (it) =>
        it.k === 'road'
          ? thumb(Spr.road[it.t][5], 64, 40)
          : it.k === 'build'
            ? thumb(Spr.b[DEFS[it.t].id][it.t === T.wind ? 0 : 1][0], 104, 66)
            : icon(TOOLINFO[it.k][1], 4);
      function itemStat(it) {
        if (it.k === 'road') return `${t('stat.bridge', money(ROADS[it.t].bcost))}`;
        if (it.k !== 'build') return '';
        const d = DEFS[it.t];
        return d.cap
          ? `${d.cap[0]} people`
          : d.jobs
            ? `${d.jobs[0]} jobs`
            : d.mw
              ? `+${d.mw[0]} MW`
              : d.kl
                ? `+${fmt(d.kl[0])} kL`
                : `Reach ${d.svc[1][0]}`;
      }
      const sameTool = (a, b) => a.k === b.k && a.t === b.t;
      function drawDock() {
        $('#cats').innerHTML = CATS.map(
          (c, i) =>
            `<button class="cat" style="--k:${c.color}" data-cat="${i}" aria-expanded="${i === openCat}" title="${esc(c.full || c.name)} (${i + 1})" aria-label="${esc(c.full || c.name)}">${c.id === 'tools' ? icon(tool.k === 'doze' ? 'dozer' : tool.k === 'up' ? 'up' : 'lens', 2.5) : c.id === 'roads' ? thumb(Spr.road[2][5], 64, 34) : thumb(Spr.b[{ R: 'low', C: 'shop', I: 'workshop', power: 'coal', water: 'wtower', civic: 'fire' }[c.id]][1][0], 52, 40)}<span>${esc(c.name)}</span></button>`,
        ).join('');
        const s = $('#sub');
        if (openCat < 0) {
          s.hidden = true;
          return;
        }
        const c = CATS[openCat],
          keep = $('#items')?.scrollLeft || 0,
          act = c.items.find((i) => sameTool(i, tool)),
          hint = act
            ? act.k === 'build'
              ? DEFS[act.t].desc + '. ' + (DEFS[act.t].drag ? 'Drag to fill an area.' : 'Tap to place.')
              : act.k === 'road'
                ? c.hint
                : TOOLINFO[act.k][2]
            : c.hint;
        s.hidden = false;
        s.innerHTML = `<div id="subhead"><b>${esc(c.full || c.name)}</b><span>${esc(hint)}</span></div><div id="items">${c.items
          .map((it, i) => {
            const nm = it.k === 'road' ? ROADS[it.t].name : it.k === 'build' ? DEFS[it.t].name : TOOLINFO[it.k][0],
              cost = it.k === 'road' ? ROADS[it.t].cost : it.k === 'build' ? DEFS[it.t].cost : 0;
            return `<button class="item" data-item="${i}" aria-pressed="${sameTool(it, tool)}"><div class="pic">${itemThumb(it)}</div><b>${esc(nm)}</b>${cost ? `<em class="${canPay(cost) ? '' : 'bad'}">${money(cost)}</em><small>${itemStat(it)}</small>` : ''}</button>`;
          })
          .join('')}</div>`;
        $('#items').scrollLeft = keep;
      }
      function toggleCat(i) {
        Sound.play('tick');
        if (openCat === i) {
          openCat = -1;
          setTool({ k: 'inspect' });
        } else {
          openCat = i;
          if (i === 7) setTool(tool.k === 'doze' || tool.k === 'up' ? tool : { k: 'inspect' }, i);
          else setTool({ k: 'inspect' }, i);
        }
      }

      let hudT = 0;
      const setText = (s, v) => {
        const e = $(s);
        if (e.textContent !== v) e.textContent = v;
      };
      function drawHud(now) {
        if (now - hudT < 200) return;
        hudT = now;
        const w = City.w,
          s = w.stats;
        setText('#sName', w.meta.name);
        setText('#sDate', dateText(w.day));
        setText(
          '#sCash',
          w.sandbox ? 'Unlimited' : Math.abs(w.cash) < 1e6 ? money(w.cash) : (w.cash < 0 ? '-$' : '$') + short(Math.abs(w.cash)),
        );
        $('#sCash').classList.toggle('bad', !w.sandbox && w.cash < 0);
        setText('#sNet', w.sandbox ? '' : (s.net >= 0 ? '+' : '-') + '$' + short(Math.abs(s.net)));
        $('#sNet').classList.toggle('bad', s.net < 0);
        $('#sNet').title = 'Per month';
        setText('#sPop', fmt(s.pop));
        setText('#sHap', s.pop ? Math.round(s.hap) + '%' : '-');
        const face = s.hap > 58 ? 'smile' : s.hap > 38 ? 'meh' : 'sad',
          h = $('#hapIcon');
        if (h.dataset.f !== face) {
          h.dataset.f = face;
          h.innerHTML = icon(face);
        }
        // phones get "share of supply in use", wider screens get both numbers
        const load = (d, q) =>
          innerWidth > 760 ? `${compact(d)}/${compact(q)}` : q > 0.1 ? Math.round((d / q) * 100) + '%' : d > 0.1 ? 'None' : '-';
        setText('#sPow', load(s.pD, s.pS));
        $('#sPow').classList.toggle('bad', s.pD > s.pS + 0.1);
        setText('#sWat', load(s.wD, s.wS));
        $('#sWat').classList.toggle('bad', s.wD > s.wS + 0.1);
        document.querySelectorAll('#rci i').forEach((e, k) => {
          const v = [s.dR, s.dC, s.dI][k],
            h = Math.round(Math.min(1, Math.abs(v)) * 12);
          e.style.height = h + 'px';
          e.style.bottom = (v >= 0 ? 27 : 27 - h) + 'px';
          e.style.opacity = v >= 0 ? 1 : 0.45;
        });
        const ad = advise(w),
          A = $('#advisor');
        A.hidden = !ad || !$('#menu').hidden || !$('#report').hidden;
        if (ad && A.dataset.t !== ad[0]) {
          A.dataset.t = ad[0];
          A.innerHTML = icon(ad[2] || 'warn') + `<span>${esc(ad[0])}</span>`;
        }
        A.cat = ad ? ad[1] : -1;
        if (!$('#insp').hidden) drawInspector();
        if (!$('#report').hidden) drawReport();
        if (openCat >= 0 && !w.sandbox)
          for (const el of document.querySelectorAll('.item[data-item]')) {
            const it = CATS[openCat].items[+el.dataset.item], em = el.querySelector('em');
            const c = it && (it.k === 'road' ? ROADS[it.t].cost : it.k === 'build' ? DEFS[it.t].cost : 0);
            if (em && c) em.classList.toggle('bad', !canPay(c));
          }
      }
      /** The one thing the mayor should look at next. */
      function advise(w) {
        const s = w.stats;
        if (!w.nRoads) return [t('adv.road'), 0, 'flag'];
        if (!s.pop && !w.count) return [t('adv.zone'), 1, 'flag'];
        if (s.noR > Math.max(2, w.count * 0.04)) return [t('adv.noR', fmt(s.noR)), 0];
        if (s.pS < 0.1) return [t('adv.pow'), 4, 'bolt'];
        if (s.wS < 0.1) return [t('adv.wat'), 5, 'drop'];
        if (s.noP > 0 && s.pD > s.pS * 0.98) return [t('adv.pow2'), 4, 'bolt'];
        if (s.noW > 0 && s.wD > s.wS * 0.98) return [t('adv.wat2'), 5, 'drop'];
        if (s.noP > w.count * 0.05) return [t('adv.noP'), 0, 'bolt'];
        if (s.noW > w.count * 0.05) return [t('adv.noW'), 0, 'drop'];
        if (!w.sandbox && w.cash < 0) return [t('adv.debt'), () => toggleReport(true), 'coin'];
        if (s.pop > 20 && !s.jobsC && !s.jobsI) return [t('adv.jobs'), 3, 'flag'];
        if (s.jam > 0.05) return [t('adv.jam'), () => setLayer('traffic')];
        if (s.pop > 700 && s.cov.health < 0.3) return [t('adv.health'), 6];
        if (s.pop > 700 && s.cov.fire < 0.3) return [t('adv.fire'), 6];
        if (s.pop > 1000 && s.cov.edu < 0.3) return [t('adv.edu'), 6];
        if (s.dR > 0.75 && s.pop > 0) return [t('adv.move'), 1, 'people'];
        if (s.dI > 0.7) return [t('adv.ind'), 3, 'people'];
        if (s.dC > 0.7) return [t('adv.shop'), 2, 'people'];
        return null;
      }
      function setLayer(k) {
        City.layer = k;
        City.layKey = '';
        City.autoLayer = false;
        drawLayers();
        const L = $('#legend');
        L.hidden = !k;
        if (k)
          L.innerHTML =
            `<b style="font-weight:400">${LAYERS[k][0]}</b>` +
            (
              LEGEND[k] || [
                ['None', 0xd8584a],
                ['Some', 0xffd23a],
                ['Good', 0x3fae4a],
              ]
            )
              .map(([t, c]) => `<span><i style="background:${css(c)}"></i>${t}</span>`)
              .join('');
      }
      function drawLayers() {
        $('#layers').innerHTML = Object.entries({ '': ['None', 'close'], ...LAYERS })
          .map(
            ([k, [n, i]]) =>
              `<button class="btn" data-layer="${k}" aria-pressed="${City.layer === k}"><span>${icon(i, 2)}</span>${n}</button>`,
          )
          .join('');
      }
      function setSpeed(v) {
        if (v === 0) City.paused = !City.paused;
        else {
          City.paused = false;
          City.speed = v;
        }
        drawSpeed();
      }
      function drawSpeed() {
        $('#speed').innerHTML = [
          ['pause', 'Pause (Space)'],
          ['play', 'Normal speed'],
          ['ff', 'Fast'],
          ['fff', 'Fastest'],
        ]
          .map(
            ([i, t], k) =>
              `<button class="btn" data-speed="${k}" aria-pressed="${k === 0 ? City.paused : !City.paused && City.speed === k}" title="${t}" aria-label="${t}">${icon(i)}</button>`,
          )
          .join('');
      }
      function toggleReport(on) {
        const r = $('#report');
        r.hidden = on === undefined ? !r.hidden : !on;
        $('#menu').hidden = true;
        closeInspector();
        if (!r.hidden) drawReport();
        hudT = 0;
      }
      /** Writes markup only when it changed, so buttons are never swapped out from under a click. */
      const setHTML = (el, html) => {
        if (el.last !== html) {
          el.last = html;
          el.innerHTML = html;
        }
      };
      function drawReport() {
        const w = City.w,
          s = w.stats,
          pc = (v) => Math.round((v || 0) * 100) + '%',
          row = (a, b, c = '') => `<dt>${a}</dt><dd class="${c}">${b}</dd>`;
        const el = $('#report');
        if (!el.firstChild)
          el.innerHTML = `<div class="bar"><b>${t('report.title')}</b><button class="x" data-shut="report" aria-label="Close">${icon('close')}</button></div><div class="in"><h3>${t('report.tax')}</h3><div id="tax"><button class="btn sq" data-tax="-1" aria-label="-">${icon('minus')}</button><output></output><button class="btn sq" data-tax="1" aria-label="+">${icon('plus')}</button></div><div class="live"></div></div>`;
        setText('#tax output', w.tax + '%');
        setHTML(
          el.querySelector('.live'),
          `<h3>${t('report.budget')}</h3><dl>${row(t('rep.homes'), '+' + money(s.incR), 'good')}${row(t('rep.shops'), '+' + money(s.incC), 'good')}${row(t('rep.ind'), '+' + money(s.incI), 'good')}${row(t('rep.roads'), '-' + money(s.upR), 'bad')}${row(t('rep.plants'), '-' + money(s.upB), 'bad')}${row(t('rep.bal'), (s.net < 0 ? '' : '+') + money(s.net), s.net < 0 ? 'bad' : 'good')}</dl><h3>${t('report.people')}</h3><dl>${row(t('rep.pop'), fmt(s.pop))}${row(t('rep.jobs'), `${fmt(s.work)} of ${fmt(s.jobsC + s.jobsI)}`)}${row(t('rep.b'), fmt(w.count))}${row(t('rep.r'), fmt(w.nRoads))}</dl><h3>${t('report.cov')}</h3><dl>${row(t('rep.pol'), pc(s.cov.police))}${row(t('rep.fire'), pc(s.cov.fire))}${row(t('rep.health'), pc(s.cov.health))}${row(t('rep.edu'), pc(s.cov.edu))}</dl>`,
        );
      }
      function drawMenu() {
        $('#menu').innerHTML =
          `<div class="bar"><b>${esc(City.w.meta.name)}</b><button class="x" data-shut="menu" aria-label="Close">${icon('close')}</button></div><div class="col"><button class="btn go" data-m="map"><span>${icon('globe')}</span>${t('menu.map')}</button><button class="btn" data-m="save"><span>${icon('save')}</span>${t('menu.save')}</button><button class="btn" data-m="report"><span>${icon('coin')}</span>${t('menu.report')}</button><button class="btn" data-m="help"><span>${icon('help')}</span>${t('menu.help')}</button><button class="btn" data-m="sound"><span>${icon(Sound.on ? 'sound' : 'mute')}</span>${t('menu.sound')} ${Sound.on ? 'on' : 'off'}</button><label class="volrow"><span>Vol</span><input type="range" id="volRange" min="0" max="100" step="5" value="${Math.round(Sound.vol * 100)}"></label></div>`;
      }
      function toast(msg, kind = '', x, y) {
        const box = $('#toasts');
        if ([...box.children].some((t) => t.dataset.m === msg)) return;
        const t = document.createElement('div');
        t.className = 'toast ' + kind;
        t.dataset.m = msg;
        t.innerHTML = `<span>${esc(msg)}</span>` + (x !== undefined ? '<button>Show</button>' : '');
        if (x !== undefined)
          t.lastChild.onclick = () => {
            focusTile(x, y);
            t.remove();
          };
        box.append(t);
        while (box.children.length > 3) box.firstChild.remove();
        setTimeout(() => t.remove(), x !== undefined ? 7000 : 3200);
      }
      function focusTile(x, y) {
        flyTo((x - y) * 16, (x + y) * 8, Math.max(goalZ(), 1), 350);
      }

      /* ---------- inspector ---------- */
      function openInspector(s) {
        City.sel = s;
        $('#insp').hidden = false;
        $('#report').hidden = $('#menu').hidden = true;
        drawInspector();
        placeInspector();
      }
      function closeInspector() {
        City.sel = null;
        $('#insp').hidden = true;
      }
      const meter = (v, c = '#6fcf58') =>
        `<div class="meter"><i style="width:${clamp(Math.round(v * 100), 0, 100)}%;background:${c}"></i></div>`;
      function drawInspector() {
        const w = City.w,
          s = City.sel,
          el = $('#insp');
        if (!s || (s.b !== undefined && !w.bt[s.b])) {
          closeInspector();
          return;
        }
        let title,
          pic,
          body = '',
          btn = '';
        if (s.b !== undefined) {
          const b = s.b,
            d = DEFS[w.bt[b]],
            l = w.bl[b],
            fl = w.fl[b];
          title = dName(d);
          pic = thumb(spriteFor(w, b, 0), 128, 104);
          const isZ = !!ZONE_OF[d.id], ul = Math.min(2, l);
          body = isZ
            ? `<div class="lvbadge"><b>Level ${l + 1} / 20</b><span>${eraName(l)}</span></div><dl style="margin-top:8px">`
            : `<div class="stars" aria-label="Level ${ul + 1} of 3">${[0, 1, 2].map((k) => icon(k <= ul ? 'star' : 'starOff')).join('')}</div><dl style="margin-top:8px">`;
          const row = (a, v, c = '') => `<dt>${a}</dt><dd class="${c}">${v}</dd>`,
            cap = d.cap || d.jobs ? capOf(d, l) : 0;
          if (cap) body += row(t(d.cap ? 'insp.res' : 'insp.work'), `${w.pop[b]} of ${cap}`);
          if (d.mw)
            body += row(
              'Output',
              fl & F.OFF ? t('insp.off') : fl & F.NOR ? t('insp.noc') : `${fmt(d.mw[ul])} MW`,
              fl & (F.OFF | F.NOR) ? 'bad' : 'good',
            );
          if (d.kl)
            body += row('Output', fl & (F.NOP | F.NOR) ? t('insp.stop') : `${fmt(d.kl[ul])} kL`, fl & (F.NOP | F.NOR) ? 'bad' : 'good');
          if (d.svc) body += row(t('insp.reach'), `${d.svc[1][ul]}`);
          if (d.up) body += row(t('insp.up'), `${money(d.up * (1 + ul * 0.45) * (diffOf(w).upkeep ?? 1))} a month`);
          if (d.cat !== 'power') {
            const need = d.id !== 'wtower' && !(d.svc && d.svc[0] === 'park');
            if (need) body += row(t('insp.pow'), fl & (F.NOP | F.NOR) ? t('insp.none') : t('insp.con'), fl & (F.NOP | F.NOR) ? 'bad' : 'good');
            if (need && d.cat !== 'water')
              body += row(t('insp.wat'), fl & (F.NOW | F.NOR) ? t('insp.none') : t('insp.con'), fl & (F.NOW | F.NOR) ? 'bad' : 'good');
          }
          if (fl & F.NOR) body += row(t('insp.road'), t('why.nor'), 'bad');
          if (fl & F.FIRE) body += row(t('insp.status'), t('insp.fire'), 'bad');
          body += '</dl>';
          if (d.id === 'nuke' || d.id === 'fusion') {
            btn += `<button class="btn ${fl & F.OFF ? 'go' : 'danger'}" data-i="scram">${fl & F.OFF ? 'Restart' : 'Shut down'}</button>`;
          }
          if (cap) {
            const why = [],
              h = mood(w, b, why);
            body += `<div style="margin-top:9px">${t('insp.hap')} ${Math.round(w.hap[b])}%</div${meter(w.hap[b] / 100, h > 55 ? '#6fcf58' : h > 32 ? '#ffc73a' : '#e0392b')}<ul class="why">${why
              .sort((p, q) => Math.abs(q[1]) - Math.abs(p[1]))
              .slice(0, 5)
              .map(([t, v]) => `<li><span>${t}</span><span class="${v < 0 ? 'bad' : 'good'}">${v > 0 ? '+' : ''}${v}</span></li>`)
              .join('')}</ul>`;
          }
          if (ZONE_OF[d.id]) body += growthHTML(w, b);
          else if (l < 2) {
            const c = upgradeCost(d, l);
            btn =
              `<button class="btn go" data-i="up" ${canPay(c) ? '' : 'disabled'}>Upgrade ${w.sandbox ? '' : money(c)}</button>` +
              btn;
          } else {
            const z = rezone(w, b);
            if (z)
              btn =
                `<button class="btn go" data-i="zone" ${canPay(z.cost) ? '' : 'disabled'}>Rezone ${w.sandbox ? '' : money(z.cost)}</button>` +
                btn;
          }
          btn += `<button class="btn sq" data-i="doze" aria-label="Demolish" title="Demolish">${icon('trash')}</button>`;
        } else {
          const { x, y } = s,
            i = y * w.n + x,
            r = w.road[i],
            wet = w.water(i),
            row = (a, v, c = '') => `<dt>${a}</dt><dd class="${c}">${v}</dd>`;
          if (r) {
            const c = congestion(w, i);
            title = wet ? roadBridge(r) : roadName(r);
            pic = wet ? thumb(Spr.deck[r][w.mask(x, y)], 96, 60) : thumb(Spr.road[r][w.mask(x, y)], 96, 60);
            body = `<div>Traffic: ${c < 0.35 ? 'light' : c < 0.7 ? 'moderate' : c < 1 ? 'heavy' : 'jammed'}</div>${meter(c, css(ramp(c, 1)))}<dl>${row(t('insp.trips'), `${fmt(w.traf[i] / 4)} of ${fmt(ROADS[r].cap)}`)}${row(t('insp.up'), `$${(wet ? ROADS[r].bup : ROADS[r].up).toFixed(2)}`)}${row(t('insp.pow'), w.ratioP[w.comp[i]] >= 1 ? t('insp.con') : w.ratioP[w.comp[i]] > 0 ? t('insp.noc') : t('insp.none'), w.ratioP[w.comp[i]] >= 1 ? 'good' : 'bad')}${row(t('insp.wat'), w.ratioW[w.comp[i]] >= 1 ? t('insp.con') : w.ratioW[w.comp[i]] > 0 ? t('insp.noc') : t('insp.none'), w.ratioW[w.comp[i]] >= 1 ? 'good' : 'bad')}</dl>`;
            if (r < 3) {
              const q = w.roadCost(x, y, r + 1);
              btn = `<button class="btn go" data-i="road" ${canPay(q) ? '' : 'disabled'}>Upgrade ${w.sandbox ? '' : money(q)}</button>`;
            }
            btn += `<button class="btn sq" data-i="doze" aria-label="Demolish" title="Demolish">${icon('trash')}</button>`;
          } else {
            const tt = w.terr[i],
              k = (tt >> 3) & 7;
            title = (tt & 7) >= 6 ? 'Blast crater' : k === 7 ? 'Rubble' : wet
              ? (tt & 7) === 3
                ? 'Deep water'
                : 'Shallow water'
              : k === 1 || k === 2 || k === 4
                ? 'Woodland'
                : (tt & 7) === 1
                  ? 'Beach'
                  : 'Open land';
            pic = '';
            const p = w.field('pol', x, y) / 255,
              v = w.field('land', x, y) / 255;
            body = `<dl>${wet ? '' : row('Land value', v > 0.6 ? 'High' : v > 0.35 ? 'Fair' : 'Low')}${row('Pollution', p < 0.08 ? 'Clean' : p < 0.4 ? 'Some' : 'Heavy', p < 0.08 ? 'good' : p < 0.4 ? '' : 'bad')}${w.radAt(x, y) > 4 ? row(t('why.rad'), t('insp.rad'), 'bad') : ''}</dl>`;
          }
        }
        if (!el.firstChild)
          el.innerHTML = `<div class="bar"><b></b><button class="x" data-i="close" aria-label="Close">${icon('close')}</button></div><div class="pic"></div><div class="in"></div><div class="row"></div>`;
        const [bar, picEl, info, row] = el.children;
        bar.firstChild.textContent = title;
        picEl.hidden = !pic;
        row.hidden = !btn;
        info.style.paddingBottom = btn ? '' : '12px';
        setHTML(picEl, pic);
        setHTML(info, body);
        setHTML(row, btn);
      }
      function placeInspector() {
        const el = $('#insp'),
          s = City.sel;
        if (el.hidden || !s || innerWidth <= 760) return;
        const w = City.w,
          d = View.dpr;
        let x, y, r;
        if (s.b !== undefined) {
          const q = DEFS[w.bt[s.b]].s;
          x = w.bx[s.b] + q / 2;
          y = w.by[s.b] + q / 2;
          r = q * 16;
        } else {
          x = s.x + 0.5;
          y = s.y + 0.5;
          r = 16;
        }
        const [X, Y] = toScreen((x - y) * 16, (x + y) * 8),
          W = el.offsetWidth,
          H = el.offsetHeight,
          pad = (r * View.z) / d + 14;
        let px = X / d + pad;
        if (px + W > innerWidth - 256) px = X / d - pad - W;
        el.style.transform = `translate(${Math.round(clamp(px, 10, innerWidth - W - 10))}px,${Math.round(clamp(Y / d - H / 2, 74, Math.max(74, innerHeight - H - 96)))}px)`;
      }
      function inspectorAction(a) {
        const w = City.w,
          s = City.sel;
        if (a === 'close' || !s) return closeInspector();
        const at = s.b !== undefined ? [w.bx[s.b], w.by[s.b]] : [s.x, s.y],
          old = tool;
        if (a === 'scram') {
          w.fl[s.b] ^= F.OFF;
          Sound.play(w.fl[s.b] & F.OFF ? 'doze' : 'place');
          drawInspector();
          return;
        }
        tool = a === 'doze' ? { k: 'doze' } : { k: 'up' };
        apply(at, at);
        tool = old;
        if (a === 'zone' || a === 'doze') {
          const q = w.bid[at[1] * w.n + at[0]] - 1;
          q >= 0 ? (City.sel = { b: q }) : closeInspector();
        }
        if (City.sel) drawInspector();
      }

      /* =====================================================================
   14. INPUT
   ===================================================================== */
      const ptrs = new Map(),
        keys = new Set();
      let pinch = null,
        wheelAcc = 0,
        tabbing = false; // tabbing: keyboard focus is in use, so Space should press buttons
      addEventListener(
        'pointerdown',
        () => {
          tabbing = false;
        },
        true,
      );
      const dev = (e) => [e.clientX * View.dpr, e.clientY * View.dpr];
      cv.addEventListener('contextmenu', (e) => e.preventDefault());
      cv.addEventListener('pointerdown', (e) => {
        if (mode === 'boot' || Lobby.busy || View.anim?.to) return;
        cv.focus({ preventScroll: true });
        try {
          cv.setPointerCapture(e.pointerId);
        } catch {
          /* synthetic pointers cannot be captured */
        }
        View.touch = e.pointerType === 'touch';
        const p = { x: e.clientX, y: e.clientY };
        ptrs.set(e.pointerId, p);
        if (mode === 'city') {
          $('#menu').hidden = $('#layers').hidden = true;
        }
        if (ptrs.size === 2) {
          const [a, b] = [...ptrs.values()];
          drag = null;
          City.ghost = null;
          $('#tip').hidden = true;
          View.anim = null;
          pinch = {
            d: Math.hypot(a.x - b.x, a.y - b.y),
            z: View.z,
            w: toWorld(((a.x + b.x) / 2) * View.dpr, ((a.y + b.y) / 2) * View.dpr),
          };
          return;
        }
        if (ptrs.size > 2) return;
        const building = mode === 'city' && tool.k !== 'inspect' && e.button === 0 && !keys.has(' ');
        drag = { x: e.clientX, y: e.clientY, cx: View.x, cy: View.y, moved: false, tool: building, start: null, btn: e.button };
        if (building) {
          hoverTile = drag.start = toTile(...dev(e));
          refreshGhost(e.clientX, e.clientY);
        }
      });
      cv.addEventListener('pointermove', (e) => {
        if (mode === 'boot') return;
        const p = ptrs.get(e.pointerId);
        if (p) {
          p.x = e.clientX;
          p.y = e.clientY;
        }
        if (pinch && ptrs.size >= 2) {
          const [a, b] = [...ptrs.values()],
            L = View.levels,
            z = clamp((pinch.z * Math.hypot(a.x - b.x, a.y - b.y)) / Math.max(20, pinch.d), L[0], L[L.length - 1]);
          View.z = z;
          View.x = pinch.w[0] - (((a.x + b.x) / 2) * View.dpr - View.W / 2) / z;
          View.y = pinch.w[1] - (((a.y + b.y) / 2) * View.dpr - View.H / 2) / z;
          clampCam();
          return;
        }
        if (drag && drag.tool) {
          hoverTile = toTile(...dev(e));
          refreshGhost(e.clientX, e.clientY);
          return;
        }
        if (drag) {
          if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > (View.touch ? 9 : 5)) {
            drag.moved = true;
            View.anim = null;
            drag.cx = View.x;
            drag.cy = View.y;
            drag.x = e.clientX;
            drag.y = e.clientY;
            cv.style.cursor = 'grabbing';
          }
          if (drag.moved) {
            View.x = drag.cx - ((e.clientX - drag.x) * View.dpr) / View.z;
            View.y = drag.cy - ((e.clientY - drag.y) * View.dpr) / View.z;
            clampCam();
          }
          return;
        }
        if (e.pointerType !== 'touch') {
          View.touch = false;
          if (mode === 'lobby') {
            Lobby.hover = plotAt(...dev(e));
            cv.style.cursor = Lobby.hover >= 0 ? 'pointer' : 'default';
          } else {
            hoverTile = toTile(...dev(e));
            refreshGhost(e.clientX, e.clientY);
          }
        }
      });
      function pointerEnd(e, cancel) {
        if (!ptrs.delete(e.pointerId)) return;
        if (pinch) {
          if (ptrs.size < 2) {
            pinch = null;
            drag = null;
            snapZoom();
          }
          return;
        }
        const d = drag;
        drag = null;
        if (!d) return;
        cv.style.cursor = mode === 'city' && tool.k !== 'inspect' ? 'crosshair' : 'default';
        if (cancel) {
          City.ghost = null;
          return;
        }
        if (d.tool) {
          const t = toTile(...dev(e));
          apply(d.start, t);
          City.ghost = null;
          $('#tip').hidden = true;
          if (View.touch) hoverTile = null;
          return;
        }
        if (d.moved || d.btn > 0) {
          if (d.btn === 2 && !d.moved && mode === 'city') setTool({ k: 'inspect' });
          return;
        }
        if (mode === 'lobby') {
          const id = plotAt(...dev(e));
          if (id >= 0 && id === Lobby.sel) openPlot(id);
          else selectPlot(id);
        } else if (mode === 'city') {
          const [x, y] = toTile(...dev(e)),
            w = City.w;
          if (!w.inside(x, y)) return closeInspector();
          const b = hitBuilding(...dev(e)) ?? w.bid[y * w.n + x] - 1;
          Sound.play('tick');
          openInspector(b >= 0 ? { b } : { x, y });
        }
      }
      cv.addEventListener('pointerup', (e) => pointerEnd(e));
      cv.addEventListener('pointercancel', (e) => pointerEnd(e, true));
      cv.addEventListener('pointerleave', () => {
        if (!drag) {
          City.ghost = null;
          hoverTile = null;
          Lobby.hover = -1;
          $('#tip').hidden = true;
        }
      });
      /** Clicking the wall of a tall building should pick that building, not the ground behind it. */
      function hitBuilding(sx, sy) {
        const w = City.w;
        if (View.z < 0.5) return undefined;
        const [wx, wy] = toWorld(sx, sy),
          [tx, ty] = toTile(sx, sy);
        for (let k = 9; k >= 0; k--)
          for (const [i, j] of [
            [k, k],
            [k + 1, k],
            [k, k + 1],
          ]) {
            const x = tx + i,
              y = ty + j;
            if (!w.inside(x, y)) continue;
            const b = w.bid[y * w.n + x] - 1;
            if (b < 0) continue;
            const d = DEFS[w.bt[b]],
              sp = spriteFor(w, b, 0),
              px = (wx - (w.bx[b] - w.by[b]) * 16 + sp.ax) | 0,
              py = (wy - (w.bx[b] + w.by[b]) * 8 + sp.ay) | 0;
            if (px >= 0 && py >= 0 && px < sp.w && py < sp.h && Atlas.solid[(sp.y + py) * Atlas.S + sp.x + px]) return b;
          }
        return undefined;
      }
      cv.addEventListener(
        'wheel',
        (e) => {
          e.preventDefault();
          if (mode === 'boot' || Lobby.busy) return;
          wheelAcc += e.deltaMode ? e.deltaY * 40 : e.deltaY;
          if (Math.abs(wheelAcc) < 45) return;
          const s = wheelAcc < 0 ? 1 : -1;
          wheelAcc = 0;
          zoomStep(s, ...dev(e));
        },
        { passive: false },
      );
      addEventListener('keydown', (e) => {
        if (e.target.matches?.('input') || document.querySelector('dialog[open]')) return;
        const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        if (k === 'Tab') tabbing = true;
        if (k === 'm') {
          Sound.toggle();
          drawIcons();
          return;
        }
        keys.add(k);
        if (mode === 'lobby' && !Lobby.busy) {
          const s = Lobby.sel,
            mv = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -GRID, ArrowDown: GRID }[k];
          if (mv) {
            keys.delete(k);
            e.preventDefault();
            const n = s < 0 ? 0 : s + mv;
            if (n >= 0 && n < 16 && !(Math.abs(mv) === 1 && s >= 0 && ((n / GRID) | 0) !== ((s / GRID) | 0))) {
              selectPlot(n);
              const [x, y] = plotCentre(Lobby.plots[n]),
                [X, Y] = toScreen(x, y);
              if (X < 100 || Y < 100 || X > View.W - 100 || Y > View.H - 100) flyTo(x, y, View.z, 200);
            }
          }
          if (k === 'Enter' && s >= 0 && !e.target.matches?.('button')) openPlot(s);
          if (k === 'Escape') selectPlot(-1);
        }
        if (mode !== 'city') return;
        if (k === ' ' && !tabbing) e.preventDefault();
        if (k >= '1' && k <= '8') toggleCat(+k - 1);
        if (k === 'i') setTool({ k: 'inspect' }, 7);
        if (k === 'b') setTool({ k: 'doze' }, 7);
        if (k === 'u') setTool({ k: 'up' }, 7);
        if (k === '+' || k === '=') zoomStep(1);
        if (k === '-') zoomStep(-1);
        if (k === 'l') $('#layers').hidden = !$('#layers').hidden;
        if (k === 'n') $('#mapbox').hidden = !$('#mapbox').hidden;
        if (k === 'Escape') {
          if (!$('#menu').hidden || !$('#report').hidden || !$('#insp').hidden || !$('#layers').hidden) {
            $('#menu').hidden = $('#report').hidden = $('#layers').hidden = true;
            closeInspector();
          } else if (tool.k !== 'inspect') setTool({ k: 'inspect' });
          else {
            openCat = -1;
            drawDock();
          }
        }
      });
      addEventListener('keyup', (e) => {
        const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        if (k === ' ' && mode === 'city' && keys.has(' ') && !tabbing && !(drag && drag.moved)) setSpeed(0);
        keys.delete(k);
      });
      addEventListener('blur', () => {
        keys.clear();
        ptrs.clear();
        drag = pinch = null;
      });
      function keyPan(dt) {
        let x = 0,
          y = 0;
        if (keys.has('a') || keys.has('ArrowLeft')) x--;
        if (keys.has('d') || keys.has('ArrowRight')) x++;
        if (keys.has('w') || keys.has('ArrowUp')) y--;
        if (keys.has('s') || keys.has('ArrowDown')) y++;
        if ((!x && !y) || View.anim) return;
        const v = (900 * View.dpr * dt) / View.z;
        View.x += x * v;
        View.y += y * v;
        clampCam();
      }

      /* ---------- wiring ---------- */
      function drawIcons() {
        for (const [s, i] of [
          ['[data-ui=sound]', Sound.on ? 'sound' : 'mute'],
          ['[data-ui=help]', 'help'],
          ['[data-ui=map]', 'map'],
          ['[data-ui=layers]', 'layers'],
          ['[data-ui=in]', 'plus'],
          ['[data-ui=out]', 'minus'],
          ['#bMenu', 'menu'],
          ['#stCash i', 'coin'],
          ['#stPop i', 'people'],
          ['#stPow i', 'bolt'],
          ['#stWat i', 'drop'],
        ])
          $(s).innerHTML = icon(i);
        document.querySelectorAll('dialog .x').forEach((b) => (b.innerHTML = icon('close')));
      }
      function wire() {
        drawIcons();
        drawSpeed();
        drawLayers();
        const on = (s, f) => $(s).addEventListener('click', f),
          hit = (e, s) => e.target.closest(s);
        on('#card', (e) => {
          const b = hit(e, 'button');
          if (!b) return;
          b.dataset.a === 'del' ? askDelete(Lobby.sel) : openPlot(Lobby.sel);
        });
        on('#cats', (e) => {
          const b = hit(e, '[data-cat]');
          if (b) toggleCat(+b.dataset.cat);
        });
        on('#sub', (e) => {
          const b = hit(e, '[data-item]');
          if (!b) return;
          Sound.play('tick');
          const it = CATS[openCat].items[+b.dataset.item];
          setTool(sameTool(it, tool) && it.k !== 'inspect' ? { k: 'inspect' } : { ...it });
        });
        on('#speed', (e) => {
          const b = hit(e, '[data-speed]');
          if (b) setSpeed(+b.dataset.speed);
        });
        on('#layers', (e) => {
          const b = hit(e, '[data-layer]');
          if (b) {
            setLayer(b.dataset.layer);
            $('#layers').hidden = true;
          }
        });
        on('#bMenu', () => {
          $('#menu').hidden = !$('#menu').hidden;
          $('#report').hidden = true;
          drawMenu();
          hudT = 0;
        });
        on('#menu', (e) => {
          const b = hit(e, 'button');
          if (!b) return;
          const m = b.dataset.m;
          if (m === 'map') {
            if (!Lobby.busy) {
              Lobby.busy = true;
              leaveCity().finally(() => (Lobby.busy = false));
            }
          } else if (m === 'save') {
            if (saveNow()) toast(t('toast.saved'));
          } else if (m === 'report') return toggleReport(true);
          else if (m === 'help') $('#help').showModal();

          else if (m === 'sound') {
            Sound.toggle();
            drawIcons();
            drawMenu();
            return;
          }
          $('#menu').hidden = true;
          hudT = 0;
        });
        on('#insp', (e) => {
          const b = hit(e, '[data-i]');
          if (b) inspectorAction(b.dataset.i);
        });
        on('#report', (e) => {
          const b = hit(e, 'button');
          if (!b) return;
          if (b.dataset.tax) {
            City.w.tax = clamp(City.w.tax + +b.dataset.tax, 0, 20);
            City.dirty = true;
            drawReport();
          } else {
            $('#report').hidden = true;
            hudT = 0;
          }
        });
        for (const s of ['#stCash', '#stPop', '#stHap']) on(s, () => toggleReport());
        on('#stPow', () => setLayer(City.layer === 'power' ? '' : 'power'));
        on('#stWat', () => setLayer(City.layer === 'water' ? '' : 'water'));
        on('#advisor', () => {
          const c = $('#advisor').cat;
          if (typeof c === 'function') c();
          else if (c >= 0 && openCat !== c) toggleCat(c);
        });
        for (const b of document.querySelectorAll('[data-ui]'))
          b.addEventListener('click', () => {
            const u = b.dataset.ui;
            if (u === 'sound') {
              Sound.toggle();
              drawIcons();
            }
            if (u === 'help') $('#help').showModal();
            if (u === 'map') $('#mapbox').hidden = !$('#mapbox').hidden;
            if (u === 'layers') $('#layers').hidden = !$('#layers').hidden;
            if (u === 'in') zoomStep(1);
            if (u === 'out') zoomStep(-1);
          });
        mapCv.addEventListener('pointerdown', (e) => {
          mapCv.setPointerCapture(e.pointerId);
          mapJump(e);
        });
        mapCv.addEventListener('pointermove', (e) => {
          if (e.buttons) mapJump(e);
        });
        on('#create', (e) => {
          const b = hit(e, 'button');
          if (!b) return;
          for (const k of ['size', 'terrain', 'mode'])
            if (b.dataset[k]) {
              New[k] = b.dataset[k];
              Sound.play('tick');
              drawCreate();
            }
          if (b.id === 'reroll') {
            New.seed = (Math.random() * 1e9) | 0;
            drawCreate();
          }
          if (b.id === 'found') foundCity();
        });
        $('#cname').addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            foundCity();
          }
        });
        on('#delyes', () => {
          const id = +$('#del').dataset.id;
          Store.remove(id);
          buildPlot(id);
          $('#del').close();
          selectPlot(-1);
        });
        for (const b of document.querySelectorAll('[data-close]')) b.addEventListener('click', () => b.closest('dialog').close());
      }

      /* =====================================================================
   15. MAIN LOOP, AUTO-SAVE AND LOADING SCREEN
   ===================================================================== */
      let mode = 'boot',
        last = performance.now(),
        saveT = 0;
      const DAY_MS = [0, 480, 190, 70, 35];

      function startCity(w, fresh) {
        City.paused = false;
        City.speed = 1;
        City.tickAcc = 0;
        City.dirty = fresh;
        $('#hud').hidden = false;
        $('#mapbox').hidden = innerWidth < 760 || innerHeight < 560;
        closeTools();
        drawDock();
        drawSpeed();
        drawLayers();
        hudT = 0;
        saveT = performance.now();
        Store.warned = false;
        let x = 0,
          y = 0,
          k = 0;
        for (let b = 0; b < w.nb; b++)
          if (w.bt[b]) {
            x += w.bx[b];
            y += w.by[b];
            k++;
          }
        if (!k)
          for (let q = 0; q < Math.min(3000, w.nRoads); q++) {
            const i = w.roads[q];
            x += i % w.n;
            y += (i / w.n) | 0;
            k++;
          }
        if (k) {
          x /= k;
          y /= k;
        } else {
          // start new cities on dry land near the middle
          let best = 1e9;
          const c = w.n >> 1;
          for (let j = -40; j <= 40; j += 4)
            for (let i = -40; i <= 40; i += 4) {
              let wet = 0;
              for (let q = 0; q < 25; q++)
                if (w.water((c + j + ((q % 5) - 2) * 3) * w.n + c + i + (((q / 5) | 0) - 2) * 3)) wet++;
              const s = wet * 5 + Math.hypot(i, j);
              if (s < best) {
                best = s;
                x = c + i;
                y = c + j;
              }
            }
        }
        View.anim = null;
        View.z = Math.max(View.levels[0], View.dpr >= 2 ? Math.min(4, Math.round(View.dpr * 1.3)) : 2);
        View.x = (x - y) * 16;
        View.y = (x + y) * 8;
        clampCam();
        if (w.meta.live && !fresh) {
          rebuildNet(w);
          rebuildFields(w);
          for (let q = 0; q < 2; q++) {
            w.sums = newSums(w);
            processSlice(w, 0, w.nb, w.sums);
            commitStats(w, w.sums);
            w.sums = null;
          }
          for (let q = 0; q < 40; q++) tripDay(w);
        }
      }
      function saveNow() {
        if (!City.w) return false;
        saveT = performance.now();
        City.dirty = false;
        return Store.saveCity(City.w);
      }
      function simulate(dt) {
        const w = City.w;
        if (City.paused) return;
        City.tickAcc += dt * 1000;
        const step = DAY_MS[City.speed];
        let n = 0;
        while (City.tickAcc >= step && n++ < 3) {
          City.tickAcc -= step;
          const c0 = w.cash;
          dayTick(w);
          City.dirty = true;
          if (c0 >= 0 && w.cash < 0 && !w.sandbox) toast(t('toast.debt'), 'bad');
        }
        if (City.tickAcc > step * 3) City.tickAcc = 0;
      }
      function frame(now) {
        requestAnimationFrame(frame); // scheduled first, so one bad frame can never freeze the game
        const dt = Math.min(0.1, (now - last) / 1000);
        last = now;
        View.now = now;
        const t0 = performance.now();
        if (
          cv.width !== Math.max(1, Math.round(innerWidth * View.dpr)) ||
          cv.height !== Math.max(1, Math.round(innerHeight * View.dpr))
        )
          resize();
        stepCam(now);
        if (mode !== 'boot') keyPan(dt);
        if (mode === 'lobby') {
          drawLobby(now, dt);
          placeCard();
        } else if (mode === 'city' && City.w) {
          simulate(dt);
          stepCars(dt);
          drawCity(now);
          drawHud(now);
          placeInspector();
          drawMinimap(now);
          if (City.dirty && now - saveT > 20000 && !drag && !City.tsu && !City.bomb) saveNow(); // never cut a wave or blast short
        }
        View.ms = lerp(View.ms, performance.now() - t0, 0.1);
      }
      addEventListener('resize', () => {
        resize();
        if (mode === 'lobby') placeCard();
      });
      document.addEventListener('visibilitychange', () => {
        if (document.hidden && mode === 'city' && City.dirty) saveNow();
      });
      addEventListener('pagehide', () => {
        if (mode === 'city' && City.dirty) saveNow();
      });

      /** Loading screen: every sprite that finishes baking pops up on a little street. */
      function bootDraw(shown) {
        const g = G2,
          z = Math.max(1, Math.round(View.dpr * (innerWidth < 700 ? 1 : 2))),
          base = View.H - 128 * z;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.imageSmoothingEnabled = false;
        g.fillStyle = css(OCEAN);
        g.fillRect(0, 0, View.W, View.H);
        if (!Spr.ground.length || !Spr.road[2][5]) return;
        const N = Math.ceil(View.W / (32 * z)) + 6,
          cx = Math.round(View.W / 2);
        for (let s = -2; s < 18; s++)
          for (let d = -N; d <= N; d++)
            if (!((s + d) & 1)) {
              const a = (s + d) / 2,
                b = (s - d) / 2;
              blit(
                g,
                s < 0 ? Spr.ground[12 + (hash2(a, b) % 3)] : Spr.ground[3 + (hash2(a, b) % 6)],
                cx + d * 16 * z,
                base + s * 8 * z,
                z,
              );
              if (s > 0 && s < 15 && hash2(a, b) % 7 === 0 && Spr.deco[2])
                blit(g, Spr.deco[1 + (hash2(b, a) & 1)][(hash2(a, b) >> 4) & 1], cx + d * 16 * z, base + s * 8 * z, z);
            }
        if (Spr.cloud)
          for (let k = 0; k < 4; k++)
            blit(g, Spr.cloud[k % 3], View.W * (0.12 + k * 0.26), base - (70 + (hash2(k, 4) % 90)) * z, z);
        for (const row of [0, 1]) {
          const list = shown.filter((_, i) => i % 2 === row),
            wide = list.reduce((s, [id, l]) => s + Spr.b[id][l][0].w + 10, 0) * z;
          let x = cx - wide / 2;
          for (const [id, l] of list) {
            const sp = Spr.b[id][l][0];
            blit(g, sp, Math.round(x + sp.ax * z), base + ((row ? 92 : 40) - DEFS[T[id]].s * 8) * z, z);
            x += (sp.w + 10) * z;
          }
        }
      }
      async function boot() {
        resize();
        const bar = $('#bootbar'),
          txt = $('#boottext'),
          say = (t, f) => {
            txt.textContent = t;
            bar.style.width = Math.round(f * 100) + '%';
          };
        bootDraw([]);
        await Promise.all([document.fonts.load('20px "Jersey 10"'), document.fonts.load('700 20px "Pixelify Sans"')]).catch(
          () => {},
        );
        let n = 0,
          t = performance.now();
        const total = 5 + Object.keys(ART).length * 3,
          order = [
            'office',
            'nuke',
            'high',
            'low',
            'super',
            'univ',
            'coal',
            'tech',
            'wtower',
            'shop',
            'mall',
            'fire',
            'wind',
            'bigpark',
            'hospital',
            'school',
          ];
        for (const msg of bakeSprites()) {
          say(msg, (++n / total) * 0.8);
          if (performance.now() - t > 14) {
            bootDraw(order.filter((k) => Spr.b[k] && Spr.b[k][2]?.length).map((k) => [k, k === 'office' || k === 'low' ? 2 : 1]));
            await nextFrame();
            t = performance.now();
          }
        }
        if (!Store.load()) {
          // first visit: found three small towns so the world map is alive from the start
          const towns = [
            [5, 'Oakhaven', 'river', 4242, 34, 1],
            [2, 'Port Merrow', 'island', 90210, 30, 0],
            [8, 'Gridley', 'plains', 777, 24, 0],
          ];
          let k = 0;
          for (const [plot, name, terrain, seed, rad, grand] of towns) {
            say('Raising ' + name, 0.8 + ++k * 0.06);
            await nextFrame();
            const w = new World({ plot, name, n: 128, terrain, mode: 'normal', seed });
            await buildTerrain(w);
            settleTown(w, raiseTown(w, { cx: 64, cy: 64, rad, seed, grand }), rad);
            w.cash = 85000;
            w.day = 380 + k * 140;
            Store.saveCity(w);
            await nextFrame();
          }
        }
        say('Welcome, mayor', 1);
        wire();
        initLobby();
        await nextFrame();
        await Wipe.close(300);
        $('#boot').hidden = true;
        mode = 'lobby';
        showLobby();
        $('#lobby').hidden = false;
        await Wipe.open(480);
      }
      window.SimpleCity = {
        City,
        View,
        Lobby,
        Store,
        World,
        raiseTown,
        settleTown,
        settle,
        dayTick,
        packCity,
        unpackCity,
        enterCity,
        T,
        DEFS,
      };
    