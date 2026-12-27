/* =====================================================================
   28. REGION SAVE SLOTS
   Every region has its own world index, city saves and Lighting balance.
   Slot 0 keeps the original storage keys, so older saves load untouched.
   ===================================================================== */
const Slots = {
  KEY: 'simplecity.regions.v1', active: 0, list: [],
  load() {
    try { const j = JSON.parse(localStorage.getItem(this.KEY)); if (j && j.list?.length) { this.list = j.list; this.active = j.active; } } catch { /* start over with one slot */ }
    if (!this.list.length) { this.list = [{ id: 0, name: 'Region 1', created: Date.now() }]; this.active = 0; }
    if (!this.list.some(s => s.id === this.active)) this.active = this.list[0].id;
  },
  save() { localStorage.setItem(this.KEY, JSON.stringify({ active: this.active, list: this.list })); },
  worldKey(id = this.active) { return id ? `simplecity.r${id}.world` : 'simplecity.world.v2'; },
  cityKey(plot, id = this.active) { return id ? `simplecity.r${id}.city.${plot}` : 'simplecity.city.v2.' + plot; },
  lightKey(id = this.active) { return id ? `simplecity.r${id}.light` : 'simplecity.light'; },
  /** Next unused id. Ids are never reused while their slot exists. */
  nextId() { return this.list.reduce((m, s) => Math.max(m, s.id), 0) + 1; },
  get current() { return this.list.find(s => s.id === this.active); },
  /** Summary of a slot without loading it. */
  peek(id) {
    let j = null; try { j = JSON.parse(localStorage.getItem(this.worldKey(id))); } catch { /* unreadable slot */ }
    const plots = Object.values(j?.plots || {}), light = localStorage.getItem(this.lightKey(id));
    return { region: j?.region, cities: plots.length, pop: plots.reduce((s, p) => s + (p.pop || 0), 0), names: plots.map(p => p.name), light: light === null ? (id ? 0 : 40) : +light };
  },
  remove(id) {
    let j = null; try { j = JSON.parse(localStorage.getItem(this.worldKey(id))); } catch { /* still delete the keys */ }
    for (const plot of Object.keys(j?.plots || {})) localStorage.removeItem(this.cityKey(plot, id));
    localStorage.removeItem(this.worldKey(id)); localStorage.removeItem(this.lightKey(id));
    this.list = this.list.filter(s => s.id !== id); this.save();
  }
};
Slots.load();

const REGION_DEFAULT = { ...Region.cur };
/** Read the active slot into the game and redraw the world map for it. */
function openSlot() {
  Store.plots = {}; Store.region = null; Store.warned = false; Store.load(); Light.load();
  Region.cur = { ...REGION_DEFAULT }; Region.load(); setBiome(Region.cur.biome); resetWorldMap(); drawLight();
}
function resetWorldMap() { Lobby.plots = []; Lobby.boats.length = 0; Lobby.clouds.length = 0; Lobby.sea = null; Lobby.sel = -1; Lobby.hover = -1; $('#card').hidden = true; }

async function switchRegion(id) {
  if (Lobby.busy || id === Slots.active || !Slots.list.some(s => s.id === id)) return;
  Lobby.busy = true; $('#regions').close();
  try {
    if (City.w) await leaveCity(); // saves into the slot the city belongs to
    await Wipe.close(300); mode = 'boot';
    Slots.active = id; Slots.save(); openSlot();
    initLobby(); showLobby(); mode = 'lobby'; $('#lobby').hidden = false; await Wipe.open(360);
    toast(t('toast.region', Slots.current.name));
  } finally { Lobby.busy = false; if (mode === 'boot') { initLobby(); mode = 'lobby'; } }
}

/** A new region goes into a new slot; the one you were playing stays exactly as it was. */
createRegion = async function () {
  const seed = parseInt($('#rseed').value, 10); RF.seed = seed > 0 ? seed : newSeed();
  const typed = $('#rname').value.trim().slice(0, 24);
  $('#region').close(); if (Lobby.busy) return; Lobby.busy = true;
  const first = !Store.region && !Object.keys(Store.plots).length, prev = Slots.active;
  let made = null;
  try {
    await Wipe.close(360); Wipe.say('New region', 0); mode = 'boot';
    if (first) { if (typed) Slots.current.name = typed; }
    else {
      made = Slots.nextId();
      Slots.list.push({ id: made, name: typed || `Region ${made + 1}`, created: Date.now() });
      Slots.active = made; localStorage.setItem(Slots.lightKey(made), '0'); // every new region starts at zero
    }
    Slots.save(); Store.plots = {}; Store.region = null; Store.warned = false; Light.load();
    Region.cur = { seed: RF.seed, size: RF.size, terrain: RF.terrain, biome: RF.biome, trees: RF.trees, deco: RF.deco };
    Region.save(); setBiome(RF.biome); resetWorldMap();
    await seedTowns((nm, f) => Wipe.say('Raising ' + nm, f));
    initLobby(); showLobby(); mode = 'lobby'; drawLight(); await Wipe.open(400);
    if (made !== null) toast(t('toast.newregion'));
  } catch (e) {
    console.warn('Could not create region', e);
    if (made !== null) { Slots.remove(made); Slots.active = prev; Slots.save(); }
    openSlot(); initLobby(); showLobby(); mode = 'lobby'; await Wipe.open(300);
    toast(t('toast.full'), 'bad');
  } finally { Lobby.busy = false; if (mode === 'boot') { initLobby(); mode = 'lobby'; } }
};

const openRegion0 = openRegion;
openRegion = function (first) {
  openRegion0(first);
  const has = !!Store.region;
  if (has) { RF.seed = newSeed(); drawRegion(); } // a new region is new land
  $('#rname').value = has ? `Region ${Slots.nextId() + 1}` : Slots.current.name;
  $('#rwarn').hidden = !has; $('#rwarn').classList.add('ok');
  $('#rwarn').textContent = `${Slots.current.name} stays saved. Load it again under Regions. The new region starts with 0 ⚡.`;
  $('#rgo').textContent = 'Create Region'; $('#rgo').classList.remove('danger');
};

/* ---------- the Regions window ---------- */
function drawRegions(confirmId) {
  const rows = [...Slots.list].sort((a, b) => (b.id === Slots.active) - (a.id === Slots.active) || b.created - a.created).map(s => {
    const p = Slots.peek(s.id), R = p.region, on = s.id === Slots.active;
    const land = R ? `${RSIZES[R.size].km} · ${TERRAIN2[R.terrain]} · ${BIOMES[R.biome].name} · seed ${R.seed}` : 'Not created yet';
    return `<li class="${on ? 'on' : ''}"><div><b>${esc(s.name)}</b><span>${land}</span><span>${p.cities} ${p.cities === 1 ? 'city' : 'cities'} · ${fmt(p.pop)} people · ${p.light} ⚡</span></div>` +
      (on ? '<em>Playing</em>' : `<button class="btn go" data-load="${s.id}">Load</button><button class="btn ${confirmId === s.id ? 'danger' : 'sq'}" data-kill="${s.id}" aria-label="Delete ${esc(s.name)}">${confirmId === s.id ? 'Delete?' : icon('trash')}</button>`) + '</li>';
  });
  $('#rlist').innerHTML = rows.join('');
}
function openRegions() { if (City.w) saveNow(); drawRegions(); $('#regions').showModal(); }
$('#rlist').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.load !== undefined) return switchRegion(+b.dataset.load);
  const id = +b.dataset.kill;
  if (!b.classList.contains('danger')) return drawRegions(id); // ask once more
  Slots.remove(id); drawRegions(); toast(t('toast.delregion'));
});
$('#rnew').addEventListener('click', async () => {
  $('#regions').close(); if (Lobby.busy) return;
  if (City.w) { Lobby.busy = true; try { await leaveCity(); } finally { Lobby.busy = false; } }
  openRegion(false);
});
$('#bRegions').addEventListener('click', openRegions);
$('#menu').addEventListener('click', e => { if (e.target.closest('[data-m=regions]')) { $('#menu').hidden = true; openRegions(); } });
const drawMenu0 = drawMenu;
drawMenu = function () {
  drawMenu0();
  $('#menu [data-m=map]').insertAdjacentHTML('afterend', `<button class="btn" data-m="regions"><span>${icon('folder')}</span>Regions</button>`);
};
ICONS.folder = ['.kkkk.....', 'kyyyykkkk.', 'kkkkkkkkkk', 'kyyyyyyyyk', 'kyyyyyyyyk', 'kyyyyyyyyk', 'kyyyyyyyyk', 'kkkkkkkkkk'];

const boot0 = boot;
boot = async function () { await boot0(); $('#bRegions').innerHTML = icon('folder') + `<span>${t('lobby.regions')}</span>`; $('#bRegion').innerHTML = icon('globe') + `<span>${t('lobby.new')}</span>`; };
// older saves have no record of the best City Level: take the current one rather than paying it out again
const startCity3 = startCity;
startCity = function (w, fresh) { startCity3(w, fresh); if (w.meta.bestLv === undefined) w.meta.bestLv = fresh ? 1 : cityLevel(w); };
Object.assign(window.SimpleCity, { Slots, switchRegion });
