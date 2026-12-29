/* =====================================================================
   19. BUILD DRAWER, PANELS, REGION DIALOG, BOOT
   ===================================================================== */
Object.assign(ICONS, {
  hammer: ['..kkkkkk.', '.kssssssk', '.kssSSssk', '..kkknkkk', '....knk..', '....knk..', '....knk..', '....knk..', '....kk...'],
  angry: ['..kkkkk..', '.krrrrrk.', 'krkrrrkrk', 'krrkrkrrk', 'krkrrrkrk', 'krrrrrrrc', 'krrkkkrrk', 'krkrrrkrk', '.krrrrrk.', '..kkkkk..'],
  cool: ['..kkkkk..', '.kyyyyyk.', 'kyyyyyyyk', 'kkkkkkkkk', 'kkkkykkkk', 'kyyyyyyyk', 'kyykkkyyk', 'kyyyyyyyk', '.kyyyyyk.', '..kkkkk..'],
  fire: ['....r....', '...rr....', '..rro.r..', '..roo.r..', '.rooyorr.', '.royyoor.', '.royyyor.', '.rooyoor.', '..rooor..', '...rrr...'],
  quake: ['kkkk.kkkk', 'kssk.kssk', 'kskk.kksk', 'ksk.k.ksk', 'kskk.kksk', 'kssk.kssk', 'ksskk.ssk', 'kkkk.kkkk'],
  tornado: ['kkkkkkkkk', 'ksssssssk', '.kssssskk', '..ksssk..', '..kssk...', '...ksk...', '...kk....', '...k.....', '..k......'],
  meteor: ['.......oy', '......oyy', '.....oy..', '..kkkoy..', '.kSSsk...', 'kSSSsSk..', 'kSsSSSk..', '.kSSSk...', '..kkk....'],
  zones: ['gggg.bbbb', 'gggg.bbbb', 'gggg.bbbb', '.........', 'yyyy.cccc', 'yyyy.cccc', 'yyyy.cccc'],
  tree: ['...gg....', '..gGgg...', '.gGGGgg..', '.gGGgGg..', '..gGgg...', '...nn....', '...nn....', '..nnnn...'],
  lock: ['..kkkk...', '.kk..kk..', '.kk..kk..', 'kkkkkkkkk', 'kkkyykkkk', 'kkkyykkkk', 'kkkkkkkkk', 'kkkkkkkkk'],
  education: ['..bbbb...', '.bwwwwb..', 'bwwyywwb.', 'bwwyywwb.', 'bwwwwwwb.', 'bbbbbbbbb', '..b..b...', '..bbbbb..'],
  police: ['...bbbb...', '..bwwwwb..', '.bwwyywwb.', '.bwwwwwwb.', '..bwwwwb..', '...bwwb...', '..bbbbbbb..'],
  medical: ['...rrrr...', '..rrrrrr..', 'rrrrrrrrrr', 'rrrrrrrrrr', '...rrrr...', '...rrrr...'],
  civic: ['...ggg...', '..ggggg..', '.ggggggg.', '..nn.nn..', '..nn.nn..', '.nnn.nnn.'],
  firedept: ['...rrrr...', '..rrrrrr..', '.rwwrrwwr.', '.rrrrrrrr.', '..rrrrrr..', '...r..r...'],
  decoicon: ['...ggg...', '..gGGGg..', '.gGGGGGg.', '..gGGGg..', '...nnn...'],
});
Object.assign(TOOLINFO, { dezone: ['Dezone', 'close', 'Drag over empty zone tiles to clear them.'], up: ['Upgrade', 'up', 'Raises roads, plants and services a level. Homes and businesses upgrade themselves.'] });
const premiumDefs = () => DEFS.filter(d => d && d.premium && !ZONE_OF[d.id]).map(d => ({ k: 'build', t: d.t }));
const notPremium = items => items.filter(it => it.k !== 'build' || !DEFS[it.t].premium);
CATS.splice(0, CATS.length,
  { id: 'zones', name: 'Zones', color: '#8fd96b', icon: 'zones', hint: 'Drag to paint. Zoned land beside a road grows by itself.', items: ZONES.map((Z, t) => Z && { k: 'zone', t }).filter(Boolean).concat([{ k: 'dezone' }]) },
  { id: 'roads', name: 'Roads', color: '#8b949b', hint: 'Drag to lay a road. Water becomes a bridge.', items: [1, 2, 3].map(t => ({ k: 'road', t })) },
  { id: 'power', name: 'Power', color: '#f29a4e', icon: 'bolt', hint: 'Plants feed every building on the same road network.', items: notPremium(ofCat('power')) },
  { id: 'water', name: 'Water', color: '#62c8ea', icon: 'drop', hint: 'Water flows along roads too.', items: ofCat('water') },
  { id: 'civic', name: 'Services', full: 'Civic & Services', color: '#f08cb4', hint: 'The ring shows how far a service reaches.', items: ofCat('civic') },
  { id: 'deco', name: 'Decorations', color: '#6fae42', icon: 'tree', hint: 'Trees, rocks and flowers. $12 a tile.', items: [1, 2, 3, 4, 5, 6].map(t => ({ k: 'deco', t })) },
  { id: 'dis', name: 'Disasters', color: '#e0392b', icon: 'warn', hint: 'Pick one, then tap the map.', items: DISASTERS.map(d => ({ k: 'disaster', t: d[0] })).concat([{ k: 'action', t: 'rubble' }, { k: 'action', t: 'decon' }, { k: 'action', t: 'rand' }]) },
  { id: 'tools', name: 'Tools', color: '#b7a5e0', icon: 'lens', hint: '', items: [{ k: 'inspect' }, { k: 'doze' }, { k: 'up' }] },
  { id: 'premium', name: 'Premium', color: '#5cc0e8', icon: 'bolt', hint: 'Exclusive power for mayors with 130 ⚡. Citizens also raise Sky Towers in dense commercial zones.', items: premiumDefs(), premium: 1 }
);
let catPic = c => c.icon && ICONS[c.icon] ? icon(c.icon, 2) : c.id === 'roads' ? thumb(Spr.road[2][5], 40, 24) : icon('warn', 2);
function thumbOf(it) {
  if (it.k === 'zone') return thumb(Spr.zone[it.t], 64, 40); if (it.k === 'road') return thumb(Spr.road[it.t][5], 64, 40); if (it.k === 'deco') return thumb(Spr.deco[it.t][0], 64, 56);
  if (it.k === 'build') { const d = DEFS[it.t]; return thumb(Spr.b[d.id][d.id === 'wind' ? 0 : 1][0], 104, 52); }
  if (it.k === 'disaster') return icon(DISASTERS.find(d => d[0] === it.t)[2], 4); if (it.k === 'action') return icon(it.t === 'rubble' ? 'trash' : it.t === 'decon' ? 'rad' : 'dice', 4); return icon(TOOLINFO[it.k][1], 4);
}
function itemCard(it, i) {
  const press = sameTool(it, tool), w = City.w; let name, cost = 0, em = '', small = '', dis = '';
  if (it.k === 'zone') { const Z = ZONES[it.t]; name = zoneName(it.t); em = `$${Z.cost} / tile`; }
  else if (it.k === 'road') { name = roadName(it.t); cost = ROADS[it.t].cost; small = t('stat.bridge', money(ROADS[it.t].bcost)); }
  else if (it.k === 'build') { const d = DEFS[it.t]; name = dName(d); cost = d.cost; small = itemStat(it); if (d.premium && !Light.premium && !w.sandbox) { dis = 'disabled'; small = `Needs ${Light.NEED} ⚡`; } }
  else if (it.k === 'deco') { name = decoName(it.t); cost = 12; }
  else if (it.k === 'disaster') { const d = DISASTERS.find(q => q[0] === it.t); name = disName(it.t); small = t('dis.' + it.t + '.h'); }
  else if (it.k === 'action') {
    name = it.t === 'rubble' ? t('tool.rubble') : it.t === 'decon' ? t('tool.decon') : t('tool.rand');
    small = it.t === 'rubble' ? `${w.sandbox ? 'Free' : money(w.rubble.size * 3 + w.craters.size * 8)} · ${fmt(w.rubble.size + w.craters.size)} tiles` : it.t === 'decon' ? (w.rad.length ? `${w.sandbox ? 'Free' : money(deconCost(w))} · ${w.rad.length} zone${w.rad.length > 1 ? 's' : ''}` : 'No fallout') : w.sandbox ? 'Off in sandbox' : randomOK(w) ? 'On · tap to turn off' : 'Off · tap to turn on';
  }
  else { name = t('tool.' + it.k); }
  if (cost) em = money(cost);
  return `<button class="item" data-item="${i}" aria-pressed="${press}" ${dis}><div class="pic">${thumbOf(it)}</div><b>${esc(name)}</b>${em ? `<em class="${cost && !canPay(cost) ? 'bad' : ''}">${em}</em>` : ''}${small ? `<small>${esc(small)}</small>` : ''}</button>`;
}
function toolLabel() { const current = tool; if (!current || current.k === 'inspect') return ''; if (current.k === 'zone') return zoneName(current.t); if (current.k === 'road') return roadName(current.t); if (current.k === 'build') return DEFS[current.t] ? dName(DEFS[current.t]) : ''; if (current.k === 'deco') return decoName(current.t); if (current.k === 'disaster') return disName(current.t); return TOOLINFO[current.k] ? t('tool.' + current.k) : ''; }
drawDock = function () {
  if (!City.w) return; const open = !!City.drawer && openCat >= 0, dr = $('#drawer'); dr.hidden = !open; dr.style.setProperty('display', open ? 'flex' : 'none', 'important'); $('#bBuild').setAttribute('aria-expanded', open); $('#bBuild').innerHTML = icon('hammer', 2) + '<span>Build</span>';
  const lab = toolLabel(), bt = $('#bTool'); bt.hidden = !lab; if (lab) bt.innerHTML = `<span>${esc(lab)}</span>${icon('close', 1.5)}`; $('#bDoze').setAttribute('aria-pressed', tool.k === 'doze');
  if (!open) return; $('#sub').hidden = false; const vis = CATS.map((c, i) => ({ c, i }));
  $('#cats').innerHTML = vis.map(({ c, i }) => `<button class="cat" style="--k:${c.color}" data-cat="${i}" aria-expanded="${i === openCat}" title="${esc(c.full || c.name)} (${i + 1})">${catPic(c)}<span>${esc(c.name)}</span>${c.premium && !Light.premium && !City.w.sandbox ? icon('lock', 1.5) : ''}</button>`).join('');
  const c = CATS[openCat], keep = $('#items')?.scrollLeft || 0; if (!c) return; const act = c.items.find(i => sameTool(i, tool));
  const hint = act ? (act.k === 'build' ? dName(DEFS[act.t]) + '. ' + (DEFS[act.t].drag ? t('plan.drag') : t('plan.tap')) : act.k === 'zone' ? t('tool.dezone.h') : t('tool.' + act.k + '.h') || c.hint) : c.premium && !Light.premium && !City.w.sandbox ? `Premium Mode unlocks at ${Light.NEED} ⚡. You have ${Light.bal} ⚡.` : c.hint;
  $('#sub').innerHTML = `<div id="subhead"><b>${esc(c.full || c.name)}</b><span>${esc(hint)}</span></div><div id="items">${c.items.map(itemCard).join('')}</div>`; $('#items').scrollLeft = keep;
};
toggleCat = function (i) { if (!CATS[i]) return; if (City.drawer && openCat === i) return; Sound.play('tick'); openCat = i; City.drawer = true; $('#menu').hidden = $('#report').hidden = true; drawDock(); };
const setTool0 = setTool;
setTool = function (nextTool, cat = -1) {
  // Selecting a tool must not implicitly close the category drawer, including on narrow screens.
  setTool0(nextTool, cat);
};
const closeTools0 = closeTools;
closeTools = function () { closeTools0(); City.drawer = false; for (const s of ['#demand', '#lightwin']) $(s).hidden = true; };
function toggleDrawer() { const isOpen = !!City.drawer; City.drawer = !isOpen; if (City.drawer && openCat < 0) openCat = 0; drawDock(); Sound.play('tick'); }

/* ---------- demand meter and Lighting panels ---------- */
function drawDemand() {
  const w = City.w, d = zoneDemand(w), el = $('#demand');
  setHTML(el, `<div class="bar"><b>Demand meter</b><button class="x" data-x aria-label="Close">${icon('close')}</button></div><div class="in">${ZONES.slice(1).map((Z, i) => { const v = d[i + 1], p = Math.round(Math.abs(v) * 50); return `<div class="drow"><span><i style="background:${css(Z.color)}"></i>${Z.name}</span><div class="dbar"><i style="${v >= 0 ? 'left:50%' : 'right:50%'};width:${p}%;background:${v >= 0 ? '#6fcf58' : '#e0392b'}"></i></div></div>`; }).join('')}<p class="note">Bars to the right: people want more of that zone. Citizens only build where there is demand.</p></div>`);
}
function drawLightWin() {
  const w = City.w, done = (w && w.meta.ms) || [], el = $('#lightwin'), rows = [['Found a city', 5, true], ...MILESTONES.map(([p, n]) => [`Reach ${fmt(p)} people`, n, done.includes(p)]), ['Build your first bridge', 5, done.includes('bridge')], ['Every 3 minutes of play', 1, false]];
  setHTML(el, `<div class="bar"><b>Lighting ⚡</b><button class="x" data-x aria-label="Close">${icon('close')}</button></div><div class="in"><div class="big">${Light.bal} ⚡</div><div>${Light.premium ? 'Premium Mode is on: exclusive buildings and +10% income.' : `Premium Mode at ${Light.NEED} ⚡`}</div>${meter(Light.bal / Light.NEED, '#5cc0e8')}<dl>${rows.map(([tt, n, ok]) => `<dt class="${ok ? 'good' : ''}">${ok ? '✓ ' : ''}${tt}</dt><dd>+${n} ⚡</dd>`).join('')}</dl></div>`);
}
const drawHud0 = drawHud;
drawHud = function (now) { const tt = hudT; drawHud0(now); if (hudT !== tt) { if (!$('#demand').hidden) drawDemand(); if (!$('#lightwin').hidden) drawLightWin(); } };
const simulate0 = simulate;
simulate = function (dt) { simulate0(dt); const w = City.w; if (!w || City.paused) return; w.meta.play = (w.meta.play || 0) + dt; if (w.meta.play >= 180) { w.meta.play -= 180; Light.add(1, 'for playing'); } };
const startCity0 = startCity;
startCity = function (w, fresh) { startCity0(w, fresh); City.drawer = false; City.storm = City.meteor = null; $('#diffFace').innerHTML = icon(diffOf(w).face); $('#diffFace').title = diffOf(w).name + ' difficulty'; drawLight(); drawDock(); };

/* ---------- zone tiles in the inspector ---------- */
const drawInspector0 = drawInspector;
drawInspector = function () {
  const w = City.w, s = City.sel, el = $('#insp'); if (!s || s.b !== undefined) return drawInspector0(); const i = s.y * w.n + s.x, tt = w.zone[i]; if (!tt || w.bid[i]) return drawInspector0();
  const Z = ZONES[tt], d = zoneDemand(w)[tt], why = []; if (!roadNear(w, s.x, s.y, 1)) why.push('No road within 2 tiles'); if (d <= 0) why.push('No demand right now'); if (w.rad.length && w.radAt(s.x, s.y) > 12) why.push('Radioactive: decontaminate first'); if (Z.water && !w.nearWater(s.x, s.y, 1, 2)) why.push('Too far from water');
  if (!el.firstChild) el.innerHTML = `<div class="bar"><b></b><button class="x" data-i="close" aria-label="Close">${icon('close')}</button></div><div class="pic"></div><div class="in"></div><div class="row"></div>`;
  const [bar, pic, info, row] = el.children; bar.firstChild.textContent = Z.name; pic.hidden = false; row.hidden = false; info.style.paddingBottom = '';
  setHTML(pic, thumb(Spr.zone[tt], 96, 48)); setHTML(info, `<div style="margin-top:0">Demand ${Math.round(d * 100)}%</div>${meter(Math.max(0, d), d > 0 ? '#6fcf58' : '#e0392b')}<ul class="why">${why.length ? why.map(q => `<li class="bad">${q}</li>`).join('') : '<li class="good">Citizens will build here soon</li>'}</ul>`); setHTML(row, `<button class="btn" data-i="dezone">Dezone</button>`);
};
const inspectorAction0 = inspectorAction;
inspectorAction = function (a) { if (a === 'dezone' && City.sel && City.sel.x !== undefined) { setZone(City.w, City.sel.x, City.sel.y, 0); City.dirty = true; Sound.play('doze'); return closeInspector(); } inspectorAction0(a); };
const selectPlot0 = selectPlot;
selectPlot = function (id) { selectPlot0(id); const p = Lobby.plots[id]; if (id >= 0 && p && p.saved) { const dl = $('#card dl'); if (dl) dl.insertAdjacentHTML('beforeend', `<dt>${t('card.mode')}</dt><dd>${diffName(p.saved.mode || 'medium')}</dd>`); placeCard(); } };

/* ---------- found a city: six terrains and four difficulties ---------- */
openCreate = function (id) {
  Object.assign(New, { plot: id, size: 'small', terrain: Region.cur.terrain, mode: 'medium', seed: regionSeed(id) });
  const used = new Set(Object.values(Store.plots).map(p => p.name)), free = NAMES.filter(n => !used.has(n)); $('#cname').value = free[(Math.random() * free.length) | 0] || 'New City';
  $('#cterr').innerHTML = Object.entries(TERRAIN2).map(([k, n]) => `<button data-terrain="${k}"><canvas width="64" height="64"></canvas><b>${terrName(k) || n}</b></button>`).join('');
  $('#cdiff').innerHTML = Object.entries(DIFF).map(([k, d]) => `<button data-mode="${k}">${icon(d.face, 2)}<b>${diffName(k)}</b><span>${t('diff.' + k + '.d')}</span></button>`).join('');
  drawCreate(); $('#create').showModal(); if (innerWidth > 640) $('#cname').select();
};
drawCreate = function () {
  const n = SIZES[New.size].n; for (const k of ['size', 'terrain', 'mode']) for (const b of document.querySelectorAll(`#create [data-${k}]`)) b.setAttribute('aria-pressed', b.dataset[k] === New[k]);
  for (const c of document.querySelectorAll('#create [data-terrain] canvas')) previewLand(c, c.parentElement.dataset.terrain, New.seed, n); previewLand($('#cmap'), New.terrain, New.seed, n);
  $('#cinfo').textContent = `${fmt(n * n)} tiles of ${terrName(New.terrain).toLowerCase()} · ${bioName(Region.cur.biome)} · ${diffName(New.mode)}${New.mode === 'sandbox' ? '' : ', ' + money(DIFF[New.mode].cash)}`;
};
foundCity = async function () {
  const name = $('#cname').value.trim().slice(0, 24); if (!name) return $('#cname').focus(); $('#create').close(); if (Lobby.busy) return; Lobby.busy = true; const R = Region.cur;
  const meta = { plot: New.plot, name, n: SIZES[New.size].n, terrain: New.terrain, mode: New.mode, seed: New.seed, cash: DIFF[New.mode].cash, day: 0, biome: R.biome, trees: R.trees, deco: R.deco, rand: true, ms: [] };
  try { await enterCity(New.plot, meta); saveNow(); Light.add(5, 'for founding ' + name); } catch (e) { console.error(e); toast('This device could not open a map that large.', 'bad'); await leaveCity(true); } finally { Lobby.busy = false; }
};

/* ---------- Create Region ---------- */
const RF = { seed: 988640, size: 'medium', terrain: 'plains', biome: 'temperate', trees: 0.6, deco: 1, first: false };
function openRegion(first) {
  Object.assign(RF, Region.cur, { first }); if (first) RF.seed = newSeed(); const n = Object.keys(Store.plots).length;
  $('#rsize').innerHTML = Object.entries(RSIZES).map(([k, s]) => `<button data-rsize="${k}"><b>${s.km}</b><span>${s.name} · ${s.grid} x ${s.grid} plots</span></button>`).join('');
  $('#rterr').innerHTML = Object.entries(TERRAIN2).map(([k, nm]) => `<button data-rterr="${k}"><canvas width="64" height="64"></canvas><b>${nm}</b></button>`).join('');
  $('#rbiome').innerHTML = Object.entries(BIOMES).map(([k, B]) => `<button data-rbiome="${k}"><canvas width="64" height="64"></canvas><b>${bioName(k)}</b></button>`).join('');
  $('#rcancel').hidden = $('#region .x').hidden = first; $('#rwarn').hidden = !n || first; $('#rwarn').textContent = `This replaces the current region and its ${n} ${n === 1 ? 'city' : 'cities'}.`; $('#rgo').textContent = n && !first ? 'Replace Region' : 'Create Region'; $('#rgo').classList.toggle('danger', n > 0 && !first);
  drawRegion(); $('#region').showModal();
}
function drawRegion() {
  $('#rseed').value = RF.seed; for (const [k, v] of [['rsize', RF.size], ['rterr', RF.terrain], ['rbiome', RF.biome]]) for (const b of document.querySelectorAll(`#region [data-${k}]`)) b.setAttribute('aria-pressed', b.dataset[k] === v);
  $('#rtrees').value = Math.round(RF.trees * 100); $('#rtreesv').textContent = Math.round(RF.trees * 100) + '%'; $('#rdeco').value = Math.round(RF.deco * 100); $('#rdecov').textContent = RF.deco === 0 ? 'Off' : RF.deco >= 1 ? 'Full' : Math.round(RF.deco * 100) + '%';
  const o = { trees: RF.trees, deco: RF.deco }; for (const c of document.querySelectorAll('#rterr canvas')) previewLand(c, c.parentElement.dataset.rterr, RF.seed, 128, RF.biome, o); for (const c of document.querySelectorAll('#rbiome canvas')) previewLand(c, RF.terrain, RF.seed, 128, c.parentElement.dataset.rbiome, o);
  previewLand($('#rmap'), RF.terrain, RF.seed, 128, RF.biome, o); const S = RSIZES[RF.size]; $('#rinfo').textContent = `${S.km} · ${S.grid} x ${S.grid} plots · ${terrName(RF.terrain)} · ${bioName(RF.biome)}`;
}
/** Small towns so a fresh region is alive from the start. */
async function seedTowns(say) {
  const R = Region.cur, cnt = { small: 2, medium: 3, large: 4 }[R.size], used = new Set(), N = GRID * GRID, Rn = rng(R.seed);
  for (let q = 0; q < cnt; q++) {
    let id; do id = (Rn() * N) | 0; while (used.has(id)); used.add(id); const name = NAMES[(Rn() * NAMES.length) | 0], seed = regionSeed(id); say(name, (q + 0.5) / cnt); await nextFrame();
    const w = new World({ plot: id, name, n: 128, terrain: R.terrain, mode: 'medium', seed, biome: R.biome, trees: R.trees, deco: R.deco, rand: true, ms: [] }); await buildTerrain(w);
    const rad = 24 + q * 4; settleTown(w, raiseTown(w, { cx: 64, cy: 64, rad, seed, grand: q === 0 ? 1 : 0 }), rad); for (let b = 0; b < w.nb; b++) { zoneUnder(w, b); w.fl[b] &= ~F.ABAN; w.stress[b] = 0; } w.cash = 85000; w.day = 380 + q * 140; w.meta.ms = MILESTONES.filter(([p]) => w.stats.pop >= p).map(([p]) => p).concat(['bridge']); w.meta.bestLv = cityLevel(w); Store.saveCity(w); await nextFrame();
  }
}
async function createRegion() {
  const seed = parseInt($('#rseed').value, 10); RF.seed = seed > 0 ? seed : newSeed(); $('#region').close(); if (Lobby.busy) return; Lobby.busy = true;
  try {
    await Wipe.close(360); Wipe.say(t('wipe.new'), 0); mode = 'boot'; for (const id of Object.keys(Store.plots)) Store.remove(+id);
    Region.cur = { seed: RF.seed, size: RF.size, terrain: RF.terrain, biome: RF.biome, trees: RF.trees, deco: RF.deco }; Region.save(); setBiome(RF.biome);
    Lobby.plots = []; Lobby.boats.length = 0; Lobby.clouds.length = 0; Lobby.sea = null; Lobby.sel = -1; $('#card').hidden = true;
    await seedTowns((nm, f) => Wipe.say('Raising ' + nm, f)); initLobby(); showLobby(); mode = 'lobby'; drawLight(); await Wipe.open(400);
  } finally { Lobby.busy = false; if (mode === 'boot') { initLobby(); mode = 'lobby'; } }
}
function wireExt() {
  $('#title').insertAdjacentHTML('afterbegin', '<i id="diffFace"></i>'); $('#bDoze').innerHTML = icon('dozer', 2); $('#bRegion').innerHTML = icon('globe') + '<span>New Region</span>'; $('#rdice').innerHTML = icon('dice');
  // Handle category clicks at document capture level so the handler survives any dock re-render.
  document.addEventListener('click', e => {
    const target = e.target instanceof Element ? e.target : e.target?.parentElement;
    const b = target?.closest('#cats [data-cat]');
    if (!b) return;
    const i = Number(b.dataset.cat);
    if (!Number.isInteger(i) || !CATS[i]) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (City.drawer && openCat === i) return;
    Sound.play('tick');
    openCat = i;
    City.drawer = true;
    $('#menu').hidden = $('#report').hidden = true;
    drawDock();
  }, true);
  $('#bBuild').addEventListener('click', toggleDrawer); $('#bDoze').addEventListener('click', () => setTool(tool.k === 'doze' ? { k: 'inspect' } : { k: 'doze' }, 7)); $('#bTool').addEventListener('click', () => setTool({ k: 'inspect' }));
  $('#sub').addEventListener('click', e => { const b = e.target.closest('[data-item]'); if (!b) return; const it = CATS[openCat].items[+b.dataset.item]; if (it.k !== 'action') return; if (it.t === 'rubble') clearRubbleAll(City.w); else if (it.t === 'decon') decontaminate(City.w); else if (!City.w.sandbox) { City.w.meta.rand = !randomOK(City.w); City.dirty = true; toast('Random disasters ' + (randomOK(City.w) ? 'on' : 'off')); } setTool({ k: 'inspect' }, openCat); });
  $('#rci').addEventListener('click', () => { const d = $('#demand'); d.hidden = !d.hidden; $('#lightwin').hidden = true; if (!d.hidden) drawDemand(); });
  $('#stLight').addEventListener('click', () => { const d = $('#lightwin'); d.hidden = !d.hidden; $('#demand').hidden = true; if (!d.hidden) drawLightWin(); });
  for (const s of ['#demand', '#lightwin']) $(s).addEventListener('click', e => { if (e.target.closest('[data-x]')) $(s).hidden = true; });
  $('#bRegion').addEventListener('click', () => openRegion(false)); $('#rgo').addEventListener('click', createRegion); $('#rdice').addEventListener('click', () => { RF.seed = newSeed(); Sound.play('tick'); drawRegion(); });
  $('#rseed').addEventListener('change', () => { const v = parseInt($('#rseed').value, 10); RF.seed = v > 0 ? v : newSeed(); drawRegion(); });
  $('#region').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; for (const k of ['rsize', 'rterr', 'rbiome']) if (b.dataset[k]) { RF[{ rsize: 'size', rterr: 'terrain', rbiome: 'biome' }[k]] = b.dataset[k]; Sound.play('tick'); drawRegion(); } });
  $('#region').addEventListener('cancel', e => { if (RF.first) e.preventDefault(); });
  $('#rtrees').addEventListener('input', () => { RF.trees = $('#rtrees').value / 100; drawRegion(); }); $('#rdeco').addEventListener('input', () => { RF.deco = $('#rdeco').value / 100; drawRegion(); });
  addEventListener('keydown', e => { if (mode !== 'city' || e.target.matches?.('input') || document.querySelector('dialog[open]')) return; if (e.key === '9') toggleCat(8); });
}

/* ---------- boot ---------- */
boot = async function () {
  resize(); const bar = $('#bootbar'), txt = $('#boottext'), say = (t, f) => { txt.textContent = t; bar.style.width = Math.round(f * 100) + '%'; };
  bootDraw([]); await Promise.all([document.fonts.load('20px "Jersey 10"'), document.fonts.load('700 20px "Pixelify Sans"')]).catch(() => {});
  let n = 0, tNow = performance.now(); const total = 5 + Object.values(ART).reduce((s, a) => s + (a.L || 3), 0), order = ['office', 'nuke', 'high', 'low', 'super', 'univ', 'coal', 'tech', 'wtower', 'shop', 'mall', 'fire', 'wind', 'bigpark', 'hospital', 'school'];
  for (const msg of bakeSprites()) { say(t('boot.' + (msg === 'Mowing the grass' ? 'grass' : msg === 'Planting trees' ? 'trees' : msg === 'Laying asphalt' ? 'road' : msg === 'Fuelling the buses' ? 'cars' : 'load')), (++n / total) * 0.85); if (performance.now() - tNow > 14) { bootDraw(order.filter(k => Spr.b[k] && Spr.b[k][2]?.length).map(k => [k, k === 'office' || k === 'low' ? 2 : 1])); await nextFrame(); tNow = performance.now(); } }
  Spr.deco[7] = [Atlas.sprites.rubble0, Atlas.sprites.rubble1];
  Store.load(); Light.load(); const hadRegion = !!Store.region, hadCities = Object.keys(Store.plots).length > 0;
  Region.load(); if (!hadRegion && hadCities) Region.save(); // older saves get a default region around their cities
  say(t('boot.welcome'), 1); wire(); wireExt(); setBiome(Region.cur.biome); initLobby(); drawLight(); await nextFrame(); await Wipe.close(300); $('#boot').hidden = true; mode = 'lobby'; showLobby(); $('#lobby').hidden = false; await Wipe.open(480);
  if (!hadRegion && !hadCities) openRegion(true);
};
Object.assign(window.SimpleCity, { ZONES, setZone, zoneTick, Disaster, Region, Light, BIOMES, createRegion, seedTowns, Store });
