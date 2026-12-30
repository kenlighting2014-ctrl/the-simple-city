/* =====================================================================
   38. UNDERGROUND UTILITY NETWORK SIMULATION + UNDER-BUILDING ROUTES
   ===================================================================== */
{
  const utilityPlanBase = plan;
  plan = function(a, b) {
    if (tool.k !== 'utility') return utilityPlanBase(a, b);
    const w = City.w, p = { tiles: [], jobs: [], cost: 0, text: '', bad: '' };
    if (!w) return p;
    const kind = tool.t, bits = kind === 'pipe' ? w.pipe : w.cable;
    const price = kind === 'pipe' ? 12 : 16;
    let left = w.sandbox ? Infinity : w.cash;
    for (const [x, y] of roadLine(a, b)) {
      if (!w.inside(x, y)) { p.tiles.push({ x, y, k: 'bad' }); continue; }
      const q = y * w.n + x;
      if (bits && bits[q]) { p.tiles.push({ x, y, k: 'old' }); continue; }
      if (left < price) { p.tiles.push({ x, y, k: 'bad' }); p.bad = t('plan.cash'); continue; }
      left -= price; p.cost += price; p.jobs.push([x, y]); p.tiles.push({ x, y, k: 'ok' });
    }
    p.n = p.jobs.length;
    p.text = p.n ? p.n + (kind === 'pipe' ? ' pipe tiles' : ' cable tiles') : '';
    if (!p.n && !p.bad) p.bad = 'Route already exists.';
    return p;
  };

  const utilityNearBeforeFootprint = World.prototype.utilityComponentNear;
  World.prototype.utilityComponentNear = function(b, kind) {
    const near = utilityNearBeforeFootprint.call(this, b, kind);
    if (near) return near;
    const d = DEFS[this.bt[b]];
    if (!d) return 0;
    const x = this.bx[b], y = this.by[b], bits = kind === 'pipe' ? this.pipe : this.cable;
    const comp = kind === 'pipe' ? this.pipeComp : this.cableComp;
    // A route directly underneath a building also connects to that building.
    for (let yy = y; yy < y + d.s; yy++) for (let xx = x; xx < x + d.s; xx++) {
      if (xx < 0 || yy < 0 || xx >= this.n || yy >= this.n) continue;
      const q = yy * this.n + xx;
      if (bits && bits[q] && comp && comp[q]) return comp[q];
    }
    return 0;
  };

  function utilityRatiosForCity(w) {
    if (!w || typeof w.utilityComponentNear !== 'function') return;
    const power = new Map(), water = new Map();
    const byBuildingP = new Float32Array(w.cap), byBuildingW = new Float32Array(w.cap);
    const attachedP = new Int32Array(w.cap), attachedW = new Int32Array(w.cap);

    // First pass: collect utility production and demand per connected component.
    for (let b = 0; b < w.nb; b++) {
      const type = w.bt[b];
      if (!type) continue;
      const d = DEFS[type], level = Math.min(2, w.bl[b] | 0), pop = w.pop[b] || 0;
      if (w.fl[b] & F.ABAN) continue;

      const cable = w.utilityComponentNear(b, 'cable');
      const pipe = w.utilityComponentNear(b, 'pipe');

      if (cable) {
        attachedP[b] = cable;
        let v = power.get(cable);
        if (!v) power.set(cable, v = { supply: 0, demand: 0 });
        if (d.cat === 'power' && d.mw && w.net[b] && !(w.fl[b] & F.OFF)) {
          v.supply += d.mw[level] || 0;
        } else if (d.cat !== 'power' && d.id !== 'wtower' && !(d.svc && d.svc[0] === 'park')) {
          let demand = d.use || 0;
          if (d.cat === 'R') demand = 0.05 + pop * 0.02;
          else if (d.jobs) demand = 0.2 + pop * (d.cat === 'C' ? 0.032 : 0.048);
          v.demand += demand;
        }
      }

      if (pipe) {
        attachedW[b] = pipe;
        let v = water.get(pipe);
        if (!v) water.set(pipe, v = { supply: 0, demand: 0 });
        if (d.cat === 'water' && d.kl && w.net[b] && !(w.fl[b] & F.OFF) && !(w.fl[b] & F.NOP)) {
          v.supply += d.kl[level] || 0;
        } else if (d.cat !== 'power' && d.cat !== 'water' && !(d.svc && d.svc[0] === 'park')) {
          let demand = 0;
          if (d.cat === 'R') demand = pop * 0.11;
          else if (d.jobs) demand = pop * 0.06;
          if (d.id === 'nuke') demand = 60;
          v.demand += demand;
        }
      }
    }

    const ratio = v => v ? (v.demand > 0.01 ? Math.min(1, v.supply / v.demand) : (v.supply > 0 ? 1 : 0)) : 0;
    for (let b = 0; b < w.nb; b++) {
      if (attachedP[b]) byBuildingP[b] = ratio(power.get(attachedP[b]));
      if (attachedW[b]) byBuildingW[b] = ratio(water.get(attachedW[b]));
    }
    w.utilityPowerRatioByBuilding = byBuildingP;
    w.utilityWaterRatioByBuilding = byBuildingW;
  }

  // The base simulation expects one power/water ratio per road network.
  // Process one building at a time so each building can use its own underground
  // utility component while retaining the original traffic/road calculations.
  const processSliceBeforeUtilitySimulation = processSlice;
  processSlice = function(w, from, to, m) {
    if (from === 0) utilityRatiosForCity(w);
    const pRatios = w.utilityPowerRatioByBuilding;
    const wRatios = w.utilityWaterRatioByBuilding;
    if (!pRatios || !wRatios) {
      processSliceBeforeUtilitySimulation(w, from, to, m);
      return;
    }
    for (let b = from; b < to; b++) {
      const net = w.net[b] || 0;
      if (!net) {
        processSliceBeforeUtilitySimulation(w, b, b + 1, m);
        continue;
      }
      const oldP = w.ratioP[net], oldW = w.ratioW[net];
      w.ratioP[net] = pRatios[b] || 0;
      w.ratioW[net] = wRatios[b] || 0;
      processSliceBeforeUtilitySimulation(w, b, b + 1, m);
      w.ratioP[net] = oldP;
      w.ratioW[net] = oldW;
    }
  };
}


/* ---------- automatic city-wide pole grid, hidden overhead wires and utility readouts ---------- */
{
  const poleGridId = 0x3ffffffe;
  const hasPole = w => {
    if (w._poleGridCacheDay === w.day && w._poleGridCacheCount === w.nb) return w._hasPoleGrid;
    let found = false;
    for (let b = 0; b < w.nb; b++) {
      const d = DEFS[w.bt[b]];
      if (d && (d.id === 'utilityPole' || d.id === 'highVoltagePole')) { found = true; break; }
    }
    w._poleGridCacheDay = w.day; w._poleGridCacheCount = w.nb; w._hasPoleGrid = found;
    return found;
  };
  const nearBeforePoleGrid = World.prototype.utilityComponentNear;
  World.prototype.utilityComponentNear = function(b, kind) {
    const underground = nearBeforePoleGrid.call(this, b, kind);
    if (underground || kind !== 'cable') return underground;
    // One installed distribution/transmission pole activates the automatic city grid.
    return hasPole(this) ? poleGridId : 0;
  };
  const addBeforePoleGrid = World.prototype.add;
  World.prototype.add = function(...args) {
    this._poleGridCacheDay = -1;
    return addBeforePoleGrid.apply(this, args);
  };
  const removeBeforePoleGrid = World.prototype.remove;
  World.prototype.remove = function(...args) {
    this._poleGridCacheDay = -1;
    return removeBeforePoleGrid.apply(this, args);
  };

  // Draw overhead connections before building sprites, so wires naturally disappear
  // behind houses, apartments and all other buildings.
  const drawBeforePoleWires = drawObjects;
  drawObjects = function(w, now, z, ox, oy, x0, y0, x1, y1) {
    if (City.layer === 'power' && z >= 0.55) {
      const poles = [], plants = [], homes = [];
      for (let b = 0; b < w.nb; b++) {
        const d = DEFS[w.bt[b]];
        if (!d) continue;
        const p0 = [w.bx[b] + d.s / 2, w.by[b] + d.s / 2];
        if (d.id === 'utilityPole' || d.id === 'highVoltagePole') poles.push({ p: p0, id: d.id });
        else if (d.cat === 'power' && d.mw) plants.push(p0);
        else if (d.cat === 'R') homes.push(p0);
      }
      if (poles.length) {
        const g = G2;
        g.save();
        // Apply a screen-vertical offset. Translating in map coordinates here would
        // also shift the wires sideways because the canvas uses an isometric transform.
        g.setTransform(16 * z, 8 * z, -16 * z, 8 * z, ox, oy - 38.4 * z);
        // Conductors now sit above the pole shafts; building sprites are drawn afterwards,
        // so service drops are naturally occluded behind every residential building.
        g.lineCap = 'round'; g.lineJoin = 'round';
        const cable = (a, b, highVoltage = false) => {
          const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
          if (len < 0.01) return;
          const strands = highVoltage ? [-0.20, 0, 0.20] : [-0.12, 0.12];
          for (const off of strands) {
            const sx = a[0] + (len > 1 ? -dy / len * off : 0);
            const sy = a[1] + (len > 1 ? dx / len * off : off);
            const ex = b[0] + (len > 1 ? -dy / len * off : 0);
            const ey = b[1] + (len > 1 ? dx / len * off : off);
            const sag = Math.min(0.62, len * 0.035);
            const cx = (sx + ex) / 2, cy = (sy + ey) / 2 + sag;
            g.strokeStyle = '#26313a'; g.lineWidth = 2.6 / (16 * z);
            g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(cx, cy, ex, ey); g.stroke();
            g.strokeStyle = highVoltage ? '#b9c5cb' : '#d8bd79'; g.lineWidth = 0.85 / (16 * z);
            g.beginPath(); g.moveTo(sx, sy - 0.025); g.quadraticCurveTo(cx, cy - 0.025, ex, ey - 0.025); g.stroke();
          }
          // Small insulator caps at both ends make the cable visibly attach to the poles.
          for (const pt of [a, b]) {
            g.fillStyle = '#333d45'; g.fillRect(pt[0] - 0.11, pt[1] - 0.10, 0.22, 0.20);
            g.fillStyle = '#e1d3a5'; g.fillRect(pt[0] - 0.045, pt[1] - 0.08, 0.09, 0.16);
          }
          // Animated-looking current arrow, visible only in the Power layer.
          const t0 = 0.54, ax = a[0] + dx * t0, ay = a[1] + dy * t0;
          const ux = dx / len, uy = dy / len;
          g.fillStyle = '#fff0b0'; g.beginPath();
          g.moveTo(ax + ux * 0.16, ay + uy * 0.16);
          g.lineTo(ax - ux * 0.10 - uy * 0.09, ay - uy * 0.10 + ux * 0.09);
          g.lineTo(ax - ux * 0.10 + uy * 0.09, ay - uy * 0.10 - ux * 0.09);
          g.closePath(); g.fill();
        };
        // Transmission backbone: connect each pole to its nearest neighbour.
        // Deduplicate by pair rather than relying on array order, so a pole whose
        // nearest neighbour has a lower index still receives a visible wire.
        const linkedPolePairs = new Set();
        for (let i = 0; i < poles.length; i++) {
          let best = -1, dist = Infinity;
          for (let j = 0; j < poles.length; j++) if (j !== i) {
            const d = Math.abs(poles[i].p[0] - poles[j].p[0]) + Math.abs(poles[i].p[1] - poles[j].p[1]);
            if (d < dist) { dist = d; best = j; }
          }
          if (best >= 0 && dist <= 24) {
            const lo = Math.min(i, best), hi = Math.max(i, best), pair = lo + ':' + hi;
            if (!linkedPolePairs.has(pair)) {
              linkedPolePairs.add(pair);
              cable(poles[i].p, poles[best].p, poles[i].id === 'highVoltagePole' || poles[best].id === 'highVoltagePole');
            }
          }
          if (plants.length) {
            let src = plants[0], sd = Infinity;
            for (const p0 of plants) { const d = Math.abs(p0[0] - poles[i].p[0]) + Math.abs(p0[1] - poles[i].p[1]); if (d < sd) { sd = d; src = p0; } }
            if (sd <= 80) cable(src, poles[i].p, poles[i].id === 'highVoltagePole');
          }
          for (const h of homes) {
            const d = Math.abs(h[0] - poles[i].p[0]) + Math.abs(h[1] - poles[i].p[1]);
            if (d <= 5) cable(poles[i].p, h, false);
          }
        }
        g.restore();
      }
    }
    drawBeforePoleWires(w, now, z, ox, oy, x0, y0, x1, y1);
  };

  // Report the utility totals in engineering units instead of hiding them as percentages.
  const commitBeforeUtilityUnits = commitStats;
  commitStats = function(w, m) {
    commitBeforeUtilityUnits(w, m);
    let pS = 0, pD = 0, wS = 0, wD = 0;
    for (let b = 0; b < w.nb; b++) {
      const d = DEFS[w.bt[b]];
      if (!d || (w.fl[b] & F.ABAN)) continue;
      const level = Math.min(2, w.bl[b] | 0), pop = w.pop[b] || 0;
      const pc = w.utilityComponentNear(b, 'cable'), wc = w.utilityComponentNear(b, 'pipe');
      if (pc) {
        if (d.cat === 'power' && d.mw && !(w.fl[b] & F.OFF)) pS += d.mw[level] || 0;
        else if (d.cat !== 'power' && d.id !== 'wtower' && !(d.svc && d.svc[0] === 'park')) {
          if (d.cat === 'R') pD += 0.05 + pop * 0.02;
          else if (d.jobs) pD += 0.2 + pop * (d.cat === 'C' ? 0.032 : 0.048);
          else pD += d.use || 0;
        }
      }
      if (wc) {
        if (d.cat === 'water' && d.kl && !(w.fl[b] & F.OFF) && !(w.fl[b] & F.NOP)) wS += d.kl[level] || 0;
        else if (d.cat !== 'power' && d.cat !== 'water' && !(d.svc && d.svc[0] === 'park')) {
          if (d.cat === 'R') wD += pop * 0.11;
          else if (d.jobs) wD += pop * 0.06;
          if (d.id === 'nuke') wD += 60;
        }
      }
    }
    Object.assign(w.stats, { pS, pD, wS, wD });
  };
  const drawHudBeforeUtilityUnits = drawHud;
  drawHud = function(now) {
    drawHudBeforeUtilityUnits(now);
    const s = City.w && City.w.stats;
    if (!s) return;
    const fmtUnit = v => compact(v);
    const power = document.querySelector('#sPow'), water = document.querySelector('#sWat');
    if (power) { power.textContent = fmtUnit(s.pD) + '/' + fmtUnit(s.pS) + ' kW'; power.title = 'Electricity demand / available supply (kilowatts)'; }
    if (water) { water.textContent = fmtUnit(s.wD) + '/' + fmtUnit(s.wS) + ' L/s'; water.title = 'Water demand / available supply (litres per second)'; }
    power && power.classList.toggle('bad', s.pD > s.pS + 0.1);
    water && water.classList.toggle('bad', s.wD > s.wS + 0.1);
  };
}
