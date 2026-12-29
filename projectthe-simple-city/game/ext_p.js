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
