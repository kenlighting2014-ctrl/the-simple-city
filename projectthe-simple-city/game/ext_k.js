/* =====================================================================
   31. CRISP SVG ICONS  (replaces the old ASCII bitmap icons)
   One 24x24 grid, one stroke weight, one accent: every icon inherits the
   colour of whatever it sits in, so the set reads as a family.
   ===================================================================== */
const SVG = {
  coin: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v9M9.6 9.4h3.6a1.7 1.7 0 0 1 0 3.4h-2.4a1.7 1.7 0 0 0 0 3.4h3.6"/>',
  people: '<circle cx="9" cy="8" r="3.2"/><path d="M2.8 20a6.2 6.2 0 0 1 12.4 0"/><circle cx="17.6" cy="9.2" r="2.4"/><path d="M15.4 20a5 5 0 0 1 6-4.8"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8.2 14.2a4.6 4.6 0 0 0 7.6 0"/><path d="M9 9.4h.01M15 9.4h.01" stroke-width="2.6"/>',
  meh: '<circle cx="12" cy="12" r="9"/><path d="M8.4 15h7.2"/><path d="M9 9.4h.01M15 9.4h.01" stroke-width="2.6"/>',
  sad: '<circle cx="12" cy="12" r="9"/><path d="M8.2 16.4a4.6 4.6 0 0 1 7.6 0"/><path d="M9 9.4h.01M15 9.4h.01" stroke-width="2.6"/>',
  angry: '<circle cx="12" cy="12" r="9"/><path d="M8.2 16.4a4.6 4.6 0 0 1 7.6 0M7.2 8l3.2 1.6M16.8 8l-3.2 1.6"/>',
  cool: '<circle cx="12" cy="12" r="9"/><path d="M3.4 10h17.2M6 10v1.8a2.2 2.2 0 0 0 4.4 0V10M13.6 10v1.8a2.2 2.2 0 0 0 4.4 0V10M9 15.4h6"/>',
  crown: '<path d="M4 18.5h16M3.4 18.5 2.4 7l5.4 3.4L12 3.6l4.2 6.8L21.6 7l-1 11.5"/>',
  bolt: '<path d="M13.4 2 5.6 13.2h5.2L9.8 22l8.6-11.6h-5.4z" fill="currentColor" stroke="none"/>',
  drop: '<path d="M12 2.8s6.2 6.8 6.2 10.9A6.2 6.2 0 0 1 5.8 13.7C5.8 9.6 12 2.8 12 2.8z"/>',
  pause: '<path d="M9.2 5v14M14.8 5v14" stroke-width="3.2"/>',
  play: '<path d="M7 4.2 19 12 7 19.8z" fill="currentColor"/>',
  ff: '<path d="M3 5.2 11 12l-8 6.8zM12.4 5.2 20.4 12l-8 6.8z" fill="currentColor" stroke="none"/>',
  fff: '<path d="M1.6 6.4 7.2 12l-5.6 5.6zM8.4 6.4 14 12l-5.6 5.6zM15.2 6.4 20.8 12l-5.6 5.6z" fill="currentColor" stroke="none"/>',
  ffff: '<path d="M.8 7 5 12l-4.2 5zM6.4 7 10.6 12 6.4 17zM12 7l4.2 5L12 17zM17.6 7 21.8 12l-4.2 5z" fill="currentColor" stroke="none"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3.2 12h17.6M12 3c2.6 2.6 4 6 4 9s-1.4 6.4-4 9c-2.6-2.6-4-6-4-9s1.4-6.4 4-9z"/>',
  save: '<path d="M4.6 3h11.2L20 7.2V21H4.6z"/><path d="M8 3v6h7.4V3M8 21v-6.4h8V21"/>',
  sound: '<path d="M3.6 9.2h3.2L12 5v14l-5.2-4.2H3.6z" fill="currentColor"/><path d="M15.8 9a4.4 4.4 0 0 1 0 6M18.4 6.4a8 8 0 0 1 0 11.2"/>',
  mute: '<path d="M3.6 9.2h3.2L12 5v14l-5.2-4.2H3.6z" fill="currentColor"/><path d="M16 9.4l5 5.2M21 9.4l-5 5.2"/>',
  layers: '<path d="M12 2.8 21 7.6l-9 4.8-9-4.8z"/><path d="M3 12.6l9 4.8 9-4.8M3 17l9 4.8 9-4.8"/>',
  plus: '<path d="M12 4.6v14.8M4.6 12h14.8"/>',
  minus: '<path d="M4.6 12h14.8"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  lens: '<circle cx="10.8" cy="10.8" r="6.6"/><path d="M15.6 15.6 21 21"/>',
  dozer: '<path d="M2.6 17.4h13.2M5 17.4v-5.6h6.6l3.2 5.6"/><circle cx="7" cy="19.8" r="1.7"/><circle cx="14.4" cy="19.8" r="1.7"/><path d="M19.4 7.6v9.8M19.4 7.6l2.8 3.2"/>',
  up: '<path d="M12 20.4V6M6 12l6-6 6 6"/><path d="M3.6 22.4h16.8"/>',
  star: '<path d="M12 2.8l2.9 6 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5L2.6 9.7l6.5-.9z" fill="currentColor"/>',
  starOff: '<path d="M12 2.8l2.9 6 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5L2.6 9.7l6.5-.9z"/>',
  dice: '<rect x="3.6" y="3.6" width="16.8" height="16.8" rx="3.4"/><circle cx="8.6" cy="8.6" r="1.5" fill="currentColor" stroke="none"/><circle cx="15.4" cy="15.4" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/>',
  warn: '<path d="M12 2.8 22 20.4H2z"/><path d="M12 9.2v5.2M12 17.6h.01" stroke-width="2.4"/>',
  rad: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none"/><path d="M12 3v5.2M4.6 16.6l4.5-2.6M19.4 16.6l-4.5-2.6"/>',
  flag: '<path d="M5.6 2.8v18.4M5.6 4.2h13l-2.6 4.4 2.6 4.4h-13"/>',
  map: '<path d="M9.2 3.6 3 6v15l6.2-2.4 5.6 2.4L21 18.6V3.6l-6.2 2.4z"/><path d="M9.2 3.6v15M14.8 6v15"/>',
  tick: '<path d="M3.6 12.8 9 18.2 20.4 6.4" stroke-width="2.6"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.4 9.4a2.7 2.7 0 1 1 3.6 2.5c-.8.3-1.2 1-1.2 1.8v.6M11.8 17.8h.01" stroke-width="2.2"/>',
  trash: '<path d="M3.6 6.8h16.8M9.2 6.8V3.6h5.6v3.2M5.6 6.8 6.8 21h10.4l1.2-14.2M10 10.6v6.6M14 10.6v6.6"/>',
  hammer: '<path d="M13.6 2.6 21.4 10.4l-3.2 3.2L10.4 5.8z"/><path d="M10.8 8.2 2.6 16.4v5h5l8.2-8.2"/>',
  fire: '<path d="M12 2.6s5.4 4.8 5.4 9.6a5.4 5.4 0 0 1-10.8 0c0-2.2 1-3.8 2.2-5 0 1.6.8 2.8 1.9 2.8C12 10 12 6 12 2.6z"/>',
  quake: '<path d="M1.6 15.4h4.2l2.2-5.6 3 9.6 3-13.6 2.4 9.6h5.8"/>',
  tornado: '<path d="M2.6 4.4h18.8M4.6 8.6h14.8M7.2 12.8h9.6M9.6 17h4.8M11.2 20.6h2"/>',
  meteor: '<circle cx="15.4" cy="15.4" r="4.8"/><path d="M11.6 11.6 3 3M13.4 8 8.4 3M8 13.4 3 8.4"/>',
  zones: '<rect x="2.8" y="2.8" width="8" height="8" rx="1.4"/><rect x="13.2" y="2.8" width="8" height="8" rx="1.4"/><rect x="2.8" y="13.2" width="8" height="8" rx="1.4"/><rect x="13.2" y="13.2" width="8" height="8" rx="1.4"/>',
  tree: '<path d="M12 2.6 17.4 10h-2.8l4 6.2H5.4l4-6.2H6.6z" fill="currentColor"/><path d="M12 16.2V21.4"/>',
  lock: '<rect x="4.4" y="10.2" width="15.2" height="11" rx="2.4"/><path d="M8 10.2V7a4 4 0 0 1 8 0v3.2M12 14.4v3"/>',
  padlock: '<rect x="4.4" y="10.2" width="15.2" height="11" rx="2.4"/><path d="M8 10.2V7a4 4 0 0 1 8 0v3.2M12 14.4v3"/>',
  sun: '<circle cx="12" cy="12" r="4.6"/><path d="M12 1.8v3M12 19.2v3M1.8 12h3M19.2 12h3M4.8 4.8l2.1 2.1M17.1 17.1l2.1 2.1M19.2 4.8l-2.1 2.1M6.9 17.1l-2.1 2.1"/>',
  moon: '<path d="M20.4 14.8A8.8 8.8 0 0 1 9.2 3.6a8.8 8.8 0 1 0 11.2 11.2z"/>',
  daynight: '<circle cx="7.6" cy="12" r="4.2"/><path d="M7.6 2.6v2.4M7.6 19v2.4M1.6 12H4M2.6 6.6l1.7 1.7M2.6 17.4l1.7-1.7"/><path d="M18.6 5.4a6.6 6.6 0 0 0 0 13.2 7 7 0 0 1 0-13.2z" fill="currentColor"/>',
  atom: '<circle cx="12" cy="12" r="2.4" fill="currentColor" stroke="none"/><ellipse cx="12" cy="12" rx="10" ry="4.4"/><ellipse cx="12" cy="12" rx="10" ry="4.4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4.4" transform="rotate(120 12 12)"/>',
  folder: '<path d="M2.8 5.6h6.4l2.2 3.2h9.8v11.6H2.8z"/>',
  gear: '<circle cx="12" cy="12" r="3.4"/><path d="M12 1.8v3.4M12 18.8v3.4M1.8 12h3.4M18.8 12h3.4M4.8 4.8l2.4 2.4M16.8 16.8l2.4 2.4M19.2 4.8l-2.4 2.4M7.2 16.8l-2.4 2.4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6.6V12l3.8 2.4"/>',
  lang: '<path d="M2.6 6.2h11M8.2 3.2v3c0 4.4-2.2 7.6-5.6 9M5.4 11.4c1.2 3 3.8 5.2 7 6.2"/><path d="M12.6 21l4.2-10.4 4.2 10.4M14.2 17.2h5.2"/>',
  music: '<path d="M9 18.4V5.2l11.4-2v13.2"/><circle cx="6.4" cy="18.4" r="2.6"/><circle cx="17.8" cy="16.4" r="2.6"/>',
  siren: '<path d="M6.8 15.4v-3.6a5.2 5.2 0 0 1 10.4 0v3.6"/><path d="M3.6 15.4h16.8v3.6H3.6zM12 2.6v2.6M4.6 6.2l1.8 1.8M19.4 6.2l-1.8 1.8"/>',
  medic: '<path d="M2.8 17.6V9h11l4.2 4.2h3.2v4.4"/><circle cx="7" cy="19" r="1.9"/><circle cx="17.2" cy="19" r="1.9"/><path d="M8.4 11v3.4M6.7 12.7h3.4"/>',
  swat: '<path d="M12 2.6 19.4 5.8v6.4c0 5-3.1 8.2-7.4 9.2-4.3-1-7.4-4.2-7.4-9.2V5.8z"/><path d="M12 8.2l1.3 2.6 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4z" fill="currentColor" stroke="none"/>',
  school: '<path d="M12 3.4 22 8.6 12 13.8 2 8.6z"/><path d="M6 11v5.2c0 1.6 2.7 3 6 3s6-1.4 6-3V11"/>',
  statue: '<circle cx="12" cy="4.6" r="2.4"/><path d="M9 21.4h6M10.4 21.4v-6.2l-2.2-4 3.8-2 3.8 2-2.2 4v6.2"/>',
  bench: '<path d="M2.8 12.4h18.4M4.4 12.4v6.4M19.6 12.4v6.4M2.8 8.8h18.4M6 8.8V6.4M18 8.8V6.4"/>',
  fountain: '<path d="M12 2.6v5.6M8.4 8.2h7.2"/><path d="M3.6 15.4c0-2.2 3.8-3.4 8.4-3.4s8.4 1.2 8.4 3.4v5.6H3.6z"/><path d="M8.8 5.6c-1 1-1 2 0 3M15.2 5.6c1 1 1 2 0 3"/>',
  lamp: '<path d="M12 21.4V8.4M8.4 21.4h7.2"/><path d="M8.6 8.4h6.8l1.2-4.6H7.4z" fill="currentColor"/>',
  flower: '<circle cx="12" cy="7.6" r="2.4"/><circle cx="8.2" cy="11.4" r="2.4"/><circle cx="15.8" cy="11.4" r="2.4"/><path d="M12 12.6v8.8"/>',
  rain: '<path d="M6.8 14.6a4.2 4.2 0 0 1 .6-8.4 5.8 5.8 0 0 1 11 1.6 3.6 3.6 0 0 1 .4 6.8"/><path d="M8 17.6 6.8 21M12.4 17.6 11.2 21M16.8 17.6 15.6 21"/>',
  wave: '<path d="M2 8.4c3 0 3 3 6 3s3-3 6-3 3 3 6 3 2.4-1.6 2-2.4"/><path d="M2 15.6c3 0 3 3 6 3s3-3 6-3 3 3 6 3 2.4-1.6 2-2.4"/>',
  crosshair: '<circle cx="12" cy="12" r="7.4"/><path d="M12 1.8v4.4M12 17.8v4.4M1.8 12h4.4M17.8 12h4.4"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/>',
  book: '<path d="M4 4.6h6a2.6 2.6 0 0 1 2 1 2.6 2.6 0 0 1 2-1h6v13.8h-6a2.6 2.6 0 0 0-2 1 2.6 2.6 0 0 0-2-1H4z"/><path d="M12 5.6v13.8"/>',
  pin: '<path d="M12 21.6s7.2-6.6 7.2-11.4a7.2 7.2 0 1 0-14.4 0C4.8 15 12 21.6 12 21.6z"/><circle cx="12" cy="10" r="2.6"/>',
  grid: '<path d="M3.6 3.6h6.8v6.8H3.6zM13.6 3.6h6.8v6.8h-6.8zM3.6 13.6h6.8v6.8H3.6zM13.6 13.6h6.8v6.8h-6.8z"/>'
};
const iconURL0 = iconURL;
icon = function (name, s = 2) {
  const d = SVG[name]; if (!d) { const o = ICONS[name] && iconURL0(name); return o ? `<img class="px" src="${o.url}" width="${o.w * s}" height="${o.h * s}" alt="">` : ''; }
  const px = Math.round(11 * s);
  return `<svg class="ico" viewBox="0 0 24 24" width="${px}" height="${px}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
};
Object.assign(ICONS, {}); // the ASCII table stays only for the few world sprites that still use it

/* =====================================================================
   32. i18n
   ===================================================================== */
const LANGS = { en: 'English', vi: 'Tiếng Việt', fr: 'Français', es: 'Español', de: 'Deutsch', pt: 'Português', id: 'Bahasa Indonesia' };
const I18N = {
  en: {
    'app.title': 'The Simple City', 'hud.cash': 'Funds', 'hud.pop': 'Population', 'hud.hap': 'Happiness', 'hud.power': 'Power', 'hud.water': 'Water', 'hud.light': 'Lighting', 'hud.demand': 'Demand', 'hud.level': 'City Level',
    'menu.regions': 'Regions', 'menu.save': 'Save now', 'menu.report': 'City report', 'menu.settings': 'Settings', 'menu.help': 'How to play', 'menu.map': 'World map', 'menu.sound': 'Sound',
    'cat.zones': 'Zones', 'cat.roads': 'Roads', 'cat.power': 'Power', 'cat.water': 'Water', 'cat.services': 'Services', 'cat.deco': 'Decorations', 'cat.dis': 'Disasters', 'cat.tools': 'Tools', 'cat.premium': 'Premium',
    'tool.inspect': 'Inspect', 'tool.doze': 'Bulldoze', 'tool.up': 'Upgrade', 'tool.dezone': 'Dezone', 'tool.rubble': 'Clear Rubble', 'tool.decon': 'Decontaminate', 'tool.rand': 'Random disasters', 'tool.police': 'Call Police', 'tool.medic': 'Call Ambulance',
    'zone.res': 'Residential', 'zone.dres': 'Dense Residential', 'zone.com': 'Commercial', 'zone.dcom': 'Dense Commercial', 'zone.ind': 'Industrial', 'zone.dind': 'Dense Industrial', 'zone.farm': 'Farm Zone', 'zone.port': 'Harbor / Port Zone',
    'diff.easy': 'Easy', 'diff.medium': 'Medium', 'diff.hard': 'Hard', 'diff.sandbox': 'Sandbox', 'diff.premium': 'Premium',
    'dis.atom': 'Atomic Bomb', 'dis.fire': 'Fire', 'dis.quake': 'Earthquake', 'dis.tornado': 'Tornado', 'dis.meteor': 'Meteor Strike', 'dis.storm': 'Storm & Strong Wind', 'dis.tsunami': 'Tsunami',
    'intensity': 'Intensity', 'int.1': 'Light', 'int.2': 'Moderate', 'int.3': 'Severe', 'int.4': 'Extreme',
    'set.title': 'Settings', 'set.time': 'Time Mode', 'set.time.game': 'Game Time', 'set.time.game.h': '40-minute day/night cycle, sped up by game speed', 'set.time.real': 'Real Time', 'set.time.real.h': 'Follows your device clock', 'set.lang': 'Language', 'set.audio': 'Audio', 'set.music': 'Music', 'set.sfx': 'Sound effects', 'set.mute': 'Mute all', 'set.night': 'Night piano', 'set.day': 'Day piano',
    'dlg.close': 'Close', 'dlg.cancel': 'Cancel', 'dlg.create': 'Create Region', 'dlg.replace': 'Replace Region', 'dlg.load': 'Load', 'dlg.delete': 'Delete', 'dlg.new': 'New Region', 'dlg.found': 'Found City',
    'reg.name': 'Region Name', 'reg.seed': 'Random Seed', 'reg.size': 'Region Size', 'reg.terrain': 'Terrain', 'reg.biome': 'Ecosystem / Biome', 'reg.trees': 'Trees', 'reg.deco': 'Decorations', 'reg.saved': 'Saved regions', 'reg.playing': 'Playing',
    'create.name': 'City name', 'create.size': 'Map size', 'create.terr': 'Terrain', 'create.diff': 'Difficulty',
    'report.title': 'City report', 'report.tax': 'Taxes', 'report.budget': 'Budget per month', 'report.people': 'People and jobs', 'report.cov': 'Homes covered', 'report.edu': 'Education',
    'ed.label': 'ED', 'ed.locked': 'ED locked', 'ed.hint': 'Atomic Bomb and Extreme disasters unlock at 4,000 ⚡',
    'prem.unlock': 'Spend {0} ⚡ to Unlock Premium Mode', 'prem.on': 'Premium Mode unlocked', 'light.title': 'Lighting ⚡ & Premium',
    'msg.saved': 'City saved', 'msg.linkcopied': 'Link copied', 'toast.noed': 'ED is locked. Earn {0} ⚡ first ({1}/4,000).',
    'lobby.hint': 'Pick a plot. Pick it again to go in.', 'lobby.new': 'New Region', 'lobby.regions': 'Saved regions',
    'insp.edu': 'Education tier', 'insp.reach': 'Reach', 'insp.security': 'Security', 'insp.dispatch': 'Emergency dispatch', 'dispatch.none': 'No station can reach this', 'dispatch.sent': 'Unit dispatched', 'dispatch.cost': 'Dispatch {0}'
  },
  vi: {
    'app.title': 'Thành Phố Đơn Giản', 'hud.cash': 'Ngân sách', 'hud.pop': 'Dân số', 'hud.hap': 'Hạnh phúc', 'hud.power': 'Điện', 'hud.water': 'Nước', 'hud.light': 'Tia sáng', 'hud.demand': 'Nhu cầu', 'hud.level': 'Cấp thành phố',
    'menu.regions': 'Khu vực', 'menu.save': 'Lưu ngay', 'menu.report': 'Báo cáo', 'menu.settings': 'Cài đặt', 'menu.help': 'Hướng dẫn', 'menu.map': 'Bản đồ thế giới', 'menu.sound': 'Âm thanh',
    'cat.zones': 'Phân khu', 'cat.roads': 'Đường', 'cat.power': 'Điện', 'cat.water': 'Nước', 'cat.services': 'Dịch vụ', 'cat.deco': 'Trang trí', 'cat.dis': 'Thảm hoạ', 'cat.tools': 'Công cụ', 'cat.premium': 'Đặc quyền',
    'tool.inspect': 'Xem', 'tool.doze': 'Phá dỡ', 'tool.up': 'Nâng cấp', 'tool.dezone': 'Xoá khu', 'tool.rubble': 'Dọn gạch vụn', 'tool.decon': 'Khử phóng xạ', 'tool.rand': 'Thảm hoạ ngẫu nhiên', 'tool.police': 'Gọi cảnh sát', 'tool.medic': 'Gọi cứu thương',
    'zone.res': 'Khu dân cư', 'zone.dres': 'Khu dân cư đông đúc', 'zone.com': 'Khu thương mại', 'zone.dcom': 'Khu thương mại đông đúc', 'zone.ind': 'Khu công nghiệp', 'zone.dind': 'Khu công nghiệp đông đúc', 'zone.farm': 'Khu trang trại', 'zone.port': 'Khu cảng',
    'diff.easy': 'Dễ', 'diff.medium': 'Vừa', 'diff.hard': 'Khó', 'diff.sandbox': 'Tự do', 'diff.premium': 'Đặc quyền',
    'dis.atom': 'Bom nguyên tử', 'dis.fire': 'Cháy', 'dis.quake': 'Động đất', 'dis.tornado': 'Lốc xoáy', 'dis.meteor': 'Thiên thạch', 'dis.storm': 'Bão và gió mạnh', 'dis.tsunami': 'Sóng thần',
    'intensity': 'Cường độ', 'int.1': 'Nhẹ', 'int.2': 'Vừa', 'int.3': 'Mạnh', 'int.4': 'Cực mạnh',
    'set.title': 'Cài đặt', 'set.time': 'Chế độ thời gian', 'set.time.game': 'Giờ trong game', 'set.time.game.h': 'Chu kỳ 40 phút, nhanh theo tốc độ game', 'set.time.real': 'Giờ thực', 'set.time.real.h': 'Theo đồng hồ thiết bị', 'set.lang': 'Ngôn ngữ', 'set.audio': 'Âm thanh', 'set.music': 'Nhạc', 'set.sfx': 'Hiệu ứng', 'set.mute': 'Tắt tất cả', 'set.night': 'Piano đêm', 'set.day': 'Piano ngày',
    'dlg.close': 'Đóng', 'dlg.cancel': 'Bỏ', 'dlg.create': 'Tạo khu vực', 'dlg.replace': 'Thay khu vực', 'dlg.load': 'Mở', 'dlg.delete': 'Xoá', 'dlg.new': 'Khu vực mới', 'dlg.found': 'Lập thành phố',
    'reg.name': 'Tên khu vực', 'reg.seed': 'Hạt ngẫu nhiên', 'reg.size': 'Kích thước', 'reg.terrain': 'Địa hình', 'reg.biome': 'Hệ sinh thái', 'reg.trees': 'Cây cối', 'reg.deco': 'Trang trí', 'reg.saved': 'Khu vực đã lưu', 'reg.playing': 'Đang chơi',
    'create.name': 'Tên thành phố', 'create.size': 'Cỡ bản đồ', 'create.terr': 'Địa hình', 'create.diff': 'Độ khó',
    'report.title': 'Báo cáo thành phố', 'report.tax': 'Thuế', 'report.budget': 'Ngân sách mỗi tháng', 'report.people': 'Dân và việc làm', 'report.cov': 'Hộ được phục vụ', 'report.edu': 'Giáo dục',
    'ed.label': 'ED', 'ed.locked': 'ED đang khoá', 'ed.hint': 'Bom nguyên tử và thảm hoạ cực mạnh mở ở 4.000 ⚡',
    'prem.unlock': 'Dùng {0} ⚡ để mở Đặc quyền', 'prem.on': 'Đã mở Đặc quyền', 'light.title': 'Tia sáng ⚡ & Đặc quyền',
    'msg.saved': 'Đã lưu', 'msg.linkcopied': 'Đã sao chép liên kết', 'toast.noed': 'ED đang khoá. Cần {0} ⚡ ({1}/4.000).',
    'lobby.hint': 'Chọn một ô. Chọn lần nữa để vào.', 'lobby.new': 'Khu vực mới', 'lobby.regions': 'Khu vực đã lưu',
    'insp.edu': 'Bậc giáo dục', 'insp.reach': 'Phạm vi', 'insp.security': 'An ninh', 'insp.dispatch': 'Điều xe khẩn cấp', 'dispatch.none': 'Không có trạm nào tới được', 'dispatch.sent': 'Đã điều xe', 'dispatch.cost': 'Điều xe {0}'
  },
  fr: { 'app.title': 'La Ville Simple', 'hud.cash': 'Fonds', 'hud.pop': 'Population', 'hud.hap': 'Bonheur', 'hud.power': 'Électricité', 'hud.water': 'Eau', 'hud.light': 'Éclairs', 'hud.demand': 'Demande', 'hud.level': 'Niveau', 'menu.regions': 'Régions', 'menu.save': 'Sauvegarder', 'menu.report': 'Rapport', 'menu.settings': 'Réglages', 'menu.help': 'Aide', 'menu.map': 'Carte du monde', 'menu.sound': 'Son', 'cat.zones': 'Zones', 'cat.roads': 'Routes', 'cat.power': 'Énergie', 'cat.water': 'Eau', 'cat.services': 'Services', 'cat.deco': 'Décorations', 'cat.dis': 'Catastrophes', 'cat.tools': 'Outils', 'cat.premium': 'Premium', 'tool.inspect': 'Inspecter', 'tool.doze': 'Démolir', 'tool.up': 'Améliorer', 'tool.dezone': 'Dézoner', 'tool.rubble': 'Déblayer', 'tool.decon': 'Décontaminer', 'tool.rand': 'Catastrophes aléatoires', 'tool.police': 'Appeler la police', 'tool.medic': 'Appeler une ambulance', 'zone.res': 'Résidentiel', 'zone.dres': 'Résidentiel dense', 'zone.com': 'Commercial', 'zone.dcom': 'Commercial dense', 'zone.ind': 'Industriel', 'zone.dind': 'Industriel dense', 'zone.farm': 'Zone agricole', 'zone.port': 'Zone portuaire', 'diff.easy': 'Facile', 'diff.medium': 'Moyen', 'diff.hard': 'Difficile', 'diff.sandbox': 'Libre', 'diff.premium': 'Premium', 'dis.atom': 'Bombe atomique', 'dis.fire': 'Incendie', 'dis.quake': 'Séisme', 'dis.tornado': 'Tornade', 'dis.meteor': 'Météore', 'dis.storm': 'Tempête et vent', 'dis.tsunami': 'Tsunami', 'intensity': 'Intensité', 'int.1': 'Légère', 'int.2': 'Modérée', 'int.3': 'Sévère', 'int.4': 'Extrême', 'set.title': 'Réglages', 'set.time': 'Mode horaire', 'set.time.game': 'Heure du jeu', 'set.time.game.h': 'Cycle de 40 min, accéléré par la vitesse', 'set.time.real': 'Heure réelle', 'set.time.real.h': "Suit l'horloge de l'appareil", 'set.lang': 'Langue', 'set.audio': 'Audio', 'set.music': 'Musique', 'set.sfx': 'Effets', 'set.mute': 'Tout couper', 'set.night': 'Piano nocturne', 'set.day': 'Piano diurne', 'dlg.close': 'Fermer', 'dlg.cancel': 'Annuler', 'dlg.create': 'Créer la région', 'dlg.replace': 'Remplacer', 'dlg.load': 'Charger', 'dlg.delete': 'Supprimer', 'dlg.new': 'Nouvelle région', 'dlg.found': 'Fonder la ville', 'reg.name': 'Nom de la région', 'reg.seed': 'Graine aléatoire', 'reg.size': 'Taille', 'reg.terrain': 'Terrain', 'reg.biome': 'Biome', 'reg.trees': 'Arbres', 'reg.deco': 'Décorations', 'reg.saved': 'Régions sauvegardées', 'reg.playing': 'En jeu', 'create.name': 'Nom de la ville', 'create.size': 'Taille de la carte', 'create.terr': 'Terrain', 'create.diff': 'Difficulté', 'report.title': 'Rapport de la ville', 'report.tax': 'Impôts', 'report.budget': 'Budget mensuel', 'report.people': 'Habitants et emplois', 'report.cov': 'Foyers couverts', 'report.edu': 'Éducation', 'ed.label': 'ED', 'ed.locked': 'ED verrouillé', 'ed.hint': 'Bombe atomique et catastrophes extrêmes à 4 000 ⚡', 'prem.unlock': 'Dépenser {0} ⚡ pour Premium', 'prem.on': 'Premium débloqué', 'light.title': 'Éclairs ⚡ et Premium', 'msg.saved': 'Ville sauvegardée', 'msg.linkcopied': 'Lien copié', 'toast.noed': 'ED verrouillé. Gagnez {0} ⚡ ({1}/4 000).', 'lobby.hint': 'Choisissez une parcelle, puis encore pour entrer.', 'lobby.new': 'Nouvelle région', 'lobby.regions': 'Régions', 'insp.edu': "Niveau d'éducation", 'insp.reach': 'Portée', 'insp.security': 'Sécurité', 'insp.dispatch': 'Secours', 'dispatch.none': 'Aucun poste ne peut intervenir', 'dispatch.sent': 'Unité envoyée', 'dispatch.cost': 'Envoyer {0}' },
  es: { 'app.title': 'La Ciudad Simple', 'hud.cash': 'Fondos', 'hud.pop': 'Población', 'hud.hap': 'Felicidad', 'hud.power': 'Energía', 'hud.water': 'Agua', 'hud.light': 'Chispas', 'hud.demand': 'Demanda', 'hud.level': 'Nivel', 'menu.regions': 'Regiones', 'menu.save': 'Guardar', 'menu.report': 'Informe', 'menu.settings': 'Ajustes', 'menu.help': 'Ayuda', 'menu.map': 'Mapa del mundo', 'menu.sound': 'Sonido', 'cat.zones': 'Zonas', 'cat.roads': 'Carreteras', 'cat.power': 'Energía', 'cat.water': 'Agua', 'cat.services': 'Servicios', 'cat.deco': 'Decoración', 'cat.dis': 'Desastres', 'cat.tools': 'Herramientas', 'cat.premium': 'Premium', 'tool.inspect': 'Inspeccionar', 'tool.doze': 'Demoler', 'tool.up': 'Mejorar', 'tool.dezone': 'Quitar zona', 'tool.rubble': 'Limpiar escombros', 'tool.decon': 'Descontaminar', 'tool.rand': 'Desastres aleatorios', 'tool.police': 'Llamar a la policía', 'tool.medic': 'Llamar ambulancia', 'zone.res': 'Residencial', 'zone.dres': 'Residencial densa', 'zone.com': 'Comercial', 'zone.dcom': 'Comercial densa', 'zone.ind': 'Industrial', 'zone.dind': 'Industrial densa', 'zone.farm': 'Zona agrícola', 'zone.port': 'Zona portuaria', 'diff.easy': 'Fácil', 'diff.medium': 'Media', 'diff.hard': 'Difícil', 'diff.sandbox': 'Libre', 'diff.premium': 'Premium', 'dis.atom': 'Bomba atómica', 'dis.fire': 'Incendio', 'dis.quake': 'Terremoto', 'dis.tornado': 'Tornado', 'dis.meteor': 'Meteorito', 'dis.storm': 'Tormenta y viento', 'dis.tsunami': 'Tsunami', 'intensity': 'Intensidad', 'int.1': 'Leve', 'int.2': 'Moderada', 'int.3': 'Severa', 'int.4': 'Extrema', 'set.title': 'Ajustes', 'set.time': 'Modo de hora', 'set.time.game': 'Hora del juego', 'set.time.game.h': 'Ciclo de 40 min, acelera con la velocidad', 'set.time.real': 'Hora real', 'set.time.real.h': 'Sigue el reloj del dispositivo', 'set.lang': 'Idioma', 'set.audio': 'Audio', 'set.music': 'Música', 'set.sfx': 'Efectos', 'set.mute': 'Silenciar todo', 'set.night': 'Piano nocturno', 'set.day': 'Piano diurno', 'dlg.close': 'Cerrar', 'dlg.cancel': 'Cancelar', 'dlg.create': 'Crear región', 'dlg.replace': 'Reemplazar', 'dlg.load': 'Cargar', 'dlg.delete': 'Borrar', 'dlg.new': 'Nueva región', 'dlg.found': 'Fundar ciudad', 'reg.name': 'Nombre de la región', 'reg.seed': 'Semilla aleatoria', 'reg.size': 'Tamaño', 'reg.terrain': 'Terreno', 'reg.biome': 'Bioma', 'reg.trees': 'Árboles', 'reg.deco': 'Decoración', 'reg.saved': 'Regiones guardadas', 'reg.playing': 'Jugando', 'create.name': 'Nombre de la ciudad', 'create.size': 'Tamaño del mapa', 'create.terr': 'Terreno', 'create.diff': 'Dificultad', 'report.title': 'Informe de la ciudad', 'report.tax': 'Impuestos', 'report.budget': 'Presupuesto mensual', 'report.people': 'Personas y empleos', 'report.cov': 'Viviendas cubiertas', 'report.edu': 'Educación', 'ed.label': 'ED', 'ed.locked': 'ED bloqueado', 'ed.hint': 'Bomba atómica y desastres extremos con 4.000 ⚡', 'prem.unlock': 'Gasta {0} ⚡ para Premium', 'prem.on': 'Premium desbloqueado', 'light.title': 'Chispas ⚡ y Premium', 'msg.saved': 'Ciudad guardada', 'msg.linkcopied': 'Enlace copiado', 'toast.noed': 'ED bloqueado. Gana {0} ⚡ ({1}/4.000).', 'lobby.hint': 'Elige una parcela y otra vez para entrar.', 'lobby.new': 'Nueva región', 'lobby.regions': 'Regiones', 'insp.edu': 'Nivel educativo', 'insp.reach': 'Alcance', 'insp.security': 'Seguridad', 'insp.dispatch': 'Emergencias', 'dispatch.none': 'Ninguna estación puede llegar', 'dispatch.sent': 'Unidad enviada', 'dispatch.cost': 'Enviar {0}' },
  de: { 'app.title': 'Die Einfache Stadt', 'hud.cash': 'Kasse', 'hud.pop': 'Bevölkerung', 'hud.hap': 'Zufriedenheit', 'hud.power': 'Strom', 'hud.water': 'Wasser', 'hud.light': 'Blitze', 'hud.demand': 'Nachfrage', 'hud.level': 'Stufe', 'menu.regions': 'Regionen', 'menu.save': 'Speichern', 'menu.report': 'Bericht', 'menu.settings': 'Einstellungen', 'menu.help': 'Hilfe', 'menu.map': 'Weltkarte', 'menu.sound': 'Ton', 'cat.zones': 'Zonen', 'cat.roads': 'Straßen', 'cat.power': 'Energie', 'cat.water': 'Wasser', 'cat.services': 'Dienste', 'cat.deco': 'Deko', 'cat.dis': 'Katastrophen', 'cat.tools': 'Werkzeuge', 'cat.premium': 'Premium', 'tool.inspect': 'Prüfen', 'tool.doze': 'Abreißen', 'tool.up': 'Ausbauen', 'tool.dezone': 'Zone löschen', 'tool.rubble': 'Schutt räumen', 'tool.decon': 'Dekontaminieren', 'tool.rand': 'Zufällige Katastrophen', 'tool.police': 'Polizei rufen', 'tool.medic': 'Krankenwagen rufen', 'zone.res': 'Wohnzone', 'zone.dres': 'Dichtes Wohnen', 'zone.com': 'Gewerbe', 'zone.dcom': 'Dichtes Gewerbe', 'zone.ind': 'Industrie', 'zone.dind': 'Dichte Industrie', 'zone.farm': 'Farmzone', 'zone.port': 'Hafenzone', 'diff.easy': 'Leicht', 'diff.medium': 'Mittel', 'diff.hard': 'Schwer', 'diff.sandbox': 'Sandbox', 'diff.premium': 'Premium', 'dis.atom': 'Atombombe', 'dis.fire': 'Feuer', 'dis.quake': 'Erdbeben', 'dis.tornado': 'Tornado', 'dis.meteor': 'Meteor', 'dis.storm': 'Sturm und Wind', 'dis.tsunami': 'Tsunami', 'intensity': 'Stärke', 'int.1': 'Leicht', 'int.2': 'Mäßig', 'int.3': 'Schwer', 'int.4': 'Extrem', 'set.title': 'Einstellungen', 'set.time': 'Zeitmodus', 'set.time.game': 'Spielzeit', 'set.time.game.h': '40-Minuten-Zyklus, folgt der Spielgeschwindigkeit', 'set.time.real': 'Echtzeit', 'set.time.real.h': 'Folgt der Geräteuhr', 'set.lang': 'Sprache', 'set.audio': 'Audio', 'set.music': 'Musik', 'set.sfx': 'Effekte', 'set.mute': 'Alles stumm', 'set.night': 'Nacht-Piano', 'set.day': 'Tag-Piano', 'dlg.close': 'Schließen', 'dlg.cancel': 'Abbrechen', 'dlg.create': 'Region erstellen', 'dlg.replace': 'Ersetzen', 'dlg.load': 'Laden', 'dlg.delete': 'Löschen', 'dlg.new': 'Neue Region', 'dlg.found': 'Stadt gründen', 'reg.name': 'Regionsname', 'reg.seed': 'Zufallsstartwert', 'reg.size': 'Größe', 'reg.terrain': 'Gelände', 'reg.biome': 'Biom', 'reg.trees': 'Bäume', 'reg.deco': 'Deko', 'reg.saved': 'Gespeicherte Regionen', 'reg.playing': 'Aktiv', 'create.name': 'Stadtname', 'create.size': 'Kartengröße', 'create.terr': 'Gelände', 'create.diff': 'Schwierigkeit', 'report.title': 'Stadtbericht', 'report.tax': 'Steuern', 'report.budget': 'Monatsbudget', 'report.people': 'Menschen und Jobs', 'report.cov': 'Versorgte Haushalte', 'report.edu': 'Bildung', 'ed.label': 'ED', 'ed.locked': 'ED gesperrt', 'ed.hint': 'Atombombe und extreme Katastrophen ab 4.000 ⚡', 'prem.unlock': '{0} ⚡ für Premium ausgeben', 'prem.on': 'Premium freigeschaltet', 'light.title': 'Blitze ⚡ und Premium', 'msg.saved': 'Stadt gespeichert', 'msg.linkcopied': 'Link kopiert', 'toast.noed': 'ED gesperrt. Sammle {0} ⚡ ({1}/4.000).', 'lobby.hint': 'Wähle ein Grundstück, dann erneut zum Betreten.', 'lobby.new': 'Neue Region', 'lobby.regions': 'Regionen', 'insp.edu': 'Bildungsstufe', 'insp.reach': 'Reichweite', 'insp.security': 'Sicherheit', 'insp.dispatch': 'Notruf', 'dispatch.none': 'Keine Wache erreichbar', 'dispatch.sent': 'Einheit unterwegs', 'dispatch.cost': '{0} senden' },
  pt: { 'app.title': 'A Cidade Simples', 'hud.cash': 'Fundos', 'hud.pop': 'População', 'hud.hap': 'Felicidade', 'hud.power': 'Energia', 'hud.water': 'Água', 'hud.light': 'Faíscas', 'hud.demand': 'Demanda', 'hud.level': 'Nível', 'menu.regions': 'Regiões', 'menu.save': 'Salvar', 'menu.report': 'Relatório', 'menu.settings': 'Ajustes', 'menu.help': 'Ajuda', 'menu.map': 'Mapa do mundo', 'menu.sound': 'Som', 'cat.zones': 'Zonas', 'cat.roads': 'Estradas', 'cat.power': 'Energia', 'cat.water': 'Água', 'cat.services': 'Serviços', 'cat.deco': 'Decorações', 'cat.dis': 'Desastres', 'cat.tools': 'Ferramentas', 'cat.premium': 'Premium', 'tool.inspect': 'Inspecionar', 'tool.doze': 'Demolir', 'tool.up': 'Melhorar', 'tool.dezone': 'Remover zona', 'tool.rubble': 'Limpar destroços', 'tool.decon': 'Descontaminar', 'tool.rand': 'Desastres aleatórios', 'tool.police': 'Chamar polícia', 'tool.medic': 'Chamar ambulância', 'zone.res': 'Residencial', 'zone.dres': 'Residencial densa', 'zone.com': 'Comercial', 'zone.dcom': 'Comercial densa', 'zone.ind': 'Industrial', 'zone.dind': 'Industrial densa', 'zone.farm': 'Zona agrícola', 'zone.port': 'Zona portuária', 'diff.easy': 'Fácil', 'diff.medium': 'Média', 'diff.hard': 'Difícil', 'diff.sandbox': 'Livre', 'diff.premium': 'Premium', 'dis.atom': 'Bomba atômica', 'dis.fire': 'Incêndio', 'dis.quake': 'Terremoto', 'dis.tornado': 'Tornado', 'dis.meteor': 'Meteoro', 'dis.storm': 'Tempestade e vento', 'dis.tsunami': 'Tsunami', 'intensity': 'Intensidade', 'int.1': 'Leve', 'int.2': 'Moderada', 'int.3': 'Severa', 'int.4': 'Extrema', 'set.title': 'Ajustes', 'set.time': 'Modo de hora', 'set.time.game': 'Hora do jogo', 'set.time.game.h': 'Ciclo de 40 min, acelera com a velocidade', 'set.time.real': 'Hora real', 'set.time.real.h': 'Segue o relógio do aparelho', 'set.lang': 'Idioma', 'set.audio': 'Áudio', 'set.music': 'Música', 'set.sfx': 'Efeitos', 'set.mute': 'Silenciar tudo', 'set.night': 'Piano noturno', 'set.day': 'Piano diurno', 'dlg.close': 'Fechar', 'dlg.cancel': 'Cancelar', 'dlg.create': 'Criar região', 'dlg.replace': 'Substituir', 'dlg.load': 'Carregar', 'dlg.delete': 'Excluir', 'dlg.new': 'Nova região', 'dlg.found': 'Fundar cidade', 'reg.name': 'Nome da região', 'reg.seed': 'Semente aleatória', 'reg.size': 'Tamanho', 'reg.terrain': 'Terreno', 'reg.biome': 'Bioma', 'reg.trees': 'Árbores', 'reg.deco': 'Decorações', 'reg.saved': 'Regiões salvas', 'reg.playing': 'Jogando', 'create.name': 'Nome da cidade', 'create.size': 'Tamanho do mapa', 'create.terr': 'Terreno', 'create.diff': 'Dificuldade', 'report.title': 'Relatório da cidade', 'report.tax': 'Impostos', 'report.budget': 'Orçamento mensal', 'report.people': 'Pessoas e empregos', 'report.cov': 'Casas atendidas', 'report.edu': 'Educação', 'ed.label': 'ED', 'ed.locked': 'ED bloqueado', 'ed.hint': 'Bomba atômica e desastres extremos com 4.000 ⚡', 'prem.unlock': 'Gaste {0} ⚡ para Premium', 'prem.on': 'Premium desbloqueado', 'light.title': 'Faíscas ⚡ e Premium', 'msg.saved': 'Cidade salva', 'msg.linkcopied': 'Link copiado', 'toast.noed': 'ED bloqueado. Ganhe {0} ⚡ ({1}/4.000).', 'lobby.hint': 'Escolha um lote e de novo para entrar.', 'lobby.new': 'Nova região', 'lobby.regions': 'Regiões', 'insp.edu': 'Nível educacional', 'insp.reach': 'Alcance', 'insp.security': 'Segurança', 'insp.dispatch': 'Emergências', 'dispatch.none': 'Nenhuma base alcança', 'dispatch.sent': 'Unidade enviada', 'dispatch.cost': 'Enviar {0}' },
  id: { 'app.title': 'Kota Sederhana', 'hud.cash': 'Dana', 'hud.pop': 'Penduduk', 'hud.hap': 'Kebahagiaan', 'hud.power': 'Listrik', 'hud.water': 'Air', 'hud.light': 'Kilau', 'hud.demand': 'Permintaan', 'hud.level': 'Level Kota', 'menu.regions': 'Wilayah', 'menu.save': 'Simpan', 'menu.report': 'Laporan', 'menu.settings': 'Pengaturan', 'menu.help': 'Bantuan', 'menu.map': 'Peta dunia', 'menu.sound': 'Suara', 'cat.zones': 'Zona', 'cat.roads': 'Jalan', 'cat.power': 'Listrik', 'cat.water': 'Air', 'cat.services': 'Layanan', 'cat.deco': 'Dekorasi', 'cat.dis': 'Bencana', 'cat.tools': 'Alat', 'cat.premium': 'Premium', 'tool.inspect': 'Periksa', 'tool.doze': 'Buldoser', 'tool.up': 'Tingkatkan', 'tool.dezone': 'Hapus zona', 'tool.rubble': 'Bersihkan puing', 'tool.decon': 'Dekontaminasi', 'tool.rand': 'Bencana acak', 'tool.police': 'Panggil polisi', 'tool.medic': 'Panggil ambulans', 'zone.res': 'Permukiman', 'zone.dres': 'Permukiman padat', 'zone.com': 'Komersial', 'zone.dcom': 'Komersial padat', 'zone.ind': 'Industri', 'zone.dind': 'Industri padat', 'zone.farm': 'Zona tani', 'zone.port': 'Zona pelabuhan', 'diff.easy': 'Mudah', 'diff.medium': 'Sedang', 'diff.hard': 'Sulit', 'diff.sandbox': 'Bebas', 'diff.premium': 'Premium', 'dis.atom': 'Bom atom', 'dis.fire': 'Kebakaran', 'dis.quake': 'Gempa', 'dis.tornado': 'Tornado', 'dis.meteor': 'Meteor', 'dis.storm': 'Badai & angin', 'dis.tsunami': 'Tsunami', 'intensity': 'Intensitas', 'int.1': 'Ringan', 'int.2': 'Sedang', 'int.3': 'Parah', 'int.4': 'Ekstrem', 'set.title': 'Pengaturan', 'set.time': 'Mode waktu', 'set.time.game': 'Waktu game', 'set.time.game.h': 'Siklus 40 menit, ikut kecepatan game', 'set.time.real': 'Waktu nyata', 'set.time.real.h': 'Ikut jam perangkat', 'set.lang': 'Bahasa', 'set.audio': 'Audio', 'set.music': 'Musik', 'set.sfx': 'Efek', 'set.mute': 'Bisukan semua', 'set.night': 'Piano malam', 'set.day': 'Piano siang', 'dlg.close': 'Tutup', 'dlg.cancel': 'Batal', 'dlg.create': 'Buat wilayah', 'dlg.replace': 'Ganti wilayah', 'dlg.load': 'Muat', 'dlg.delete': 'Hapus', 'dlg.new': 'Wilayah baru', 'dlg.found': 'Dirikan kota', 'reg.name': 'Nama wilayah', 'reg.seed': 'Benih acak', 'reg.size': 'Ukuran', 'reg.terrain': 'Medan', 'reg.biome': 'Bioma', 'reg.trees': 'Pohon', 'reg.deco': 'Dekorasi', 'reg.saved': 'Wilayah tersimpan', 'reg.playing': 'Dimainkan', 'create.name': 'Nama kota', 'create.size': 'Ukuran peta', 'create.terr': 'Medan', 'create.diff': 'Kesulitan', 'report.title': 'Laporan kota', 'report.tax': 'Pajak', 'report.budget': 'Anggaran bulanan', 'report.people': 'Warga dan kerja', 'report.cov': 'Rumah terlayani', 'report.edu': 'Pendidikan', 'ed.label': 'ED', 'ed.locked': 'ED terkunci', 'ed.hint': 'Bom atom & bencana ekstrem di 4.000 ⚡', 'prem.unlock': 'Belanjakan {0} ⚡ untuk Premium', 'prem.on': 'Premium terbuka', 'light.title': 'Kilau ⚡ & Premium', 'msg.saved': 'Kota tersimpan', 'msg.linkcopied': 'Tautan disalin', 'toast.noed': 'ED terkunci. Kumpulkan {0} ⚡ ({1}/4.000).', 'lobby.hint': 'Pilih petak, lalu pilih lagi untuk masuk.', 'lobby.new': 'Wilayah baru', 'lobby.regions': 'Wilayah', 'insp.edu': 'Tingkat pendidikan', 'insp.reach': 'Jangkauan', 'insp.security': 'Keamanan', 'insp.dispatch': 'Darurat', 'dispatch.none': 'Tidak ada pos yang terjangkau', 'dispatch.sent': 'Unit dikirim', 'dispatch.cost': 'Kirim {0}' }
};
let LANG = localStorage.getItem('simplecity.lang') || 'en';
function t(k, ...a) {
  let s = (I18N[LANG] && I18N[LANG][k]) ?? I18N.en[k] ?? k;
  for (let i = 0; i < a.length; i++) s = s.replace('{' + i + '}', a[i]);
  return s;
}
function setLang(l) { if (!I18N[l]) l = 'en'; LANG = l; localStorage.setItem('simplecity.lang', l); document.documentElement.lang = l === 'vi' ? 'vi' : l; redrawAll(); Sound.play('tick'); }
/** Every panel is rebuilt from data, so a language change is one call. */
function redrawAll() {
  document.title = t('app.title');
  for (const h of document.querySelectorAll('h1')) h.textContent = t('app.title');
  $('#hint').textContent = t('lobby.hint');
  $('#bRegion').innerHTML = icon('globe') + `<span>${t('lobby.new')}</span>`;
  $('#bRegions').innerHTML = icon('folder') + `<span>${t('lobby.regions')}</span>`;
  for (const [s, k] of [['#stCash', 'hud.cash'], ['#stPop', 'hud.pop'], ['#stHap', 'hud.hap'], ['#stPow', 'hud.power'], ['#stWat', 'hud.water'], ['#stLight', 'hud.light'], ['#rci', 'hud.demand']]) $(s).title = t(k);
  drawIcons(); drawSpeed(); drawLayers(); drawRegions();
  if (!$('#settings').hidden || $('#settings').open) drawSettings();
  if (!$('#lightwin').hidden) drawLightWin();
  if (!$('#demand').hidden) drawDemand();
  if (mode === 'city') { drawDock(); drawMenu(); if (!$('#report').hidden) drawReport(); if (!$('#insp').hidden) drawInspector(); if (City.sel) placeInspector(); }
  if (Lobby.sel >= 0) selectPlot(Lobby.sel);
  if ($('#create').open) { openCreate(New.plot); }
  if ($('#region').open) drawRegion();
}

/* ---------- localised names for the data tables ---------- */
const ZKEY = ['', 'zone.res', 'zone.dres', 'zone.com', 'zone.dcom', 'zone.ind', 'zone.dind', 'zone.farm', 'zone.port'];
const zoneName = t2 => t(ZKEY[t2] || 'zone.res');
const diffName = m => t('diff.' + m);
const disName = id => t('dis.' + id) || id;
const catName = c => t('cat.' + c.id) || c.full || c.name;

/* =====================================================================
   33. SETTINGS PANEL: time mode, language, audio
   ===================================================================== */
const Sky0 = { ...Sky };
Object.assign(Sky, {
  mode: localStorage.getItem('simplecity.time') || 'game', // 'game' | 'real'
  DAY_S: 1140, DUSK_S: 60, // 20 minutes of day + 20 of night, with short transitions
  CYCLE: [[0, 1140], [1, 60], [2, 1140], [1, 60]],
  /** Real Time: phase straight from the device clock. */
  realPhase(now) {
    const d = new Date(), m = d.getHours() * 60 + d.getMinutes();
    if (m >= 420 && m < 1020) return 0;          // 07:00-17:00 day
    if (m >= 1020 && m < 1170) return 1;         // 17:00-19:30 dusk
    if (m >= 1170 || m < 270) return 2;          // 19:30-04:30 night
    return 1;                                     // dawn
  },
  /** How far through the current phase, 0..1, for the music crossfade. */
  blend(now) {
    if (this.mode === 'real') { const p = this.realPhase(now), d = new Date(), m = d.getHours() * 60 + d.getMinutes(); return p === 2 ? 1 : p === 1 ? (m >= 1020 ? clamp((m - 1020) / 150, 0, 1) : 1 - clamp((m - 270) / 150, 0, 1)) : 0; }
    return this.phase === 2 ? 1 : this.phase === 1 ? 0.5 : 0;
  },
  tick(now) {
    const dt = Math.min(0.1, (now - this.last) / 1000); this.last = now;
    if (mode !== 'city') return this.apply(0);
    if (this.mode === 'real') return this.apply(this.realPhase(now));
    // Game Time: 40 real minutes for a full cycle, scaled by the game speed
    const sf = City.paused ? 0 : 480 / (DAY_MS[City.speed] || 480);
    this.clock += dt * sf;
    let x = this.clock % this.CYCLE.reduce((s, c) => s + c[1], 0);
    for (const [p, len] of this.CYCLE) { if (x < len) return this.apply(p); x -= len; }
  },
  toggle() { this.mode = this.mode === 'game' ? 'real' : 'game'; localStorage.setItem('simplecity.time', this.mode); this.button(); Sound.play('tick'); toast(t('toast.time', t('set.time'), t(this.mode === 'game' ? 'set.time.game' : 'set.time.real'))); if (!$('#settings').hidden) drawSettings(); },
  button() { const b = $('#sidebtns [data-ui=sky]'); if (!b) return; b.innerHTML = icon(this.mode === 'game' ? 'clock' : 'sun'); b.title = t('set.time') + ': ' + t(this.mode === 'game' ? 'set.time.game' : 'set.time.real'); b.setAttribute('aria-label', b.title); }
});
Sky.button();

function drawSettings() {
  const el = $('#settings');
  if (!el.firstChild) el.innerHTML = `<div class="bar"><b></b><button class="x" data-close aria-label="Close"></button></div><div class="setbody"></div>`;
  el.querySelector('.bar b').textContent = t('set.title'); el.querySelector('.x').innerHTML = icon('close');
  setHTML(el.querySelector('.setbody'), `<h3>${icon('clock')} ${t('set.time')}</h3>
    <div class="opts two">${[['game', 'set.time.game', 'set.time.game.h'], ['real', 'set.time.real', 'set.time.real.h']].map(([k, n, h]) => `<button data-time="${k}" aria-pressed="${Sky.mode === k}"><b>${t(n)}</b><span>${t(h)}</span></button>`).join('')}</div>
    <h3>${icon('lang')} ${t('set.lang')}</h3>
    <div class="langs">${Object.entries(LANGS).map(([k, n]) => `<button data-lang="${k}" aria-pressed="${LANG === k}">${n}</button>`).join('')}</div>
    <h3>${icon('music')} ${t('set.audio')}</h3>
    <div class="setrow"><span>${t('set.music')}</span><input type="range" id="vMusic" min="0" max="100" step="5" value="${Math.round((Sound.musicVol ?? 0.55) * 100)}"><output>${Math.round(Sound.musicVol * 100)}%</output></div>
    <div class="setrow"><span>${t('set.sfx')}</span><input type="range" id="vSfx" min="0" max="100" step="5" value="${Math.round((Sound.sfxVol ?? 0.8) * 100)}"><output>${Math.round(Sound.sfxVol * 100)}%</output></div>
    <div class="setrow"><span>${t('set.mute')}</span><button class="btn" data-mute aria-pressed="${!Sound.on}">${icon(Sound.on ? 'sound' : 'mute')}</button></div>
    <p class="note">${Sky.phase === 2 ? t('set.night') : t('set.day')} · ${diffName(City.w?.meta.mode || 'medium')}</p>`);
}
function openSettings() { drawSettings(); $('#settings').showModal(); }
$('#settings').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.time) return Sky.toggle();
  if (b.dataset.lang) { setLang(b.dataset.lang); return drawSettings(); }
  if (b.hasAttribute('data-mute')) { Sound.toggle(); return drawSettings(); }
});
$('#settings').addEventListener('input', e => {
  if (e.target.id === 'vMusic') { Sound.setMusicVol(e.target.value / 100); e.target.nextElementSibling.textContent = Math.round(Sound.musicVol * 100) + '%'; }
  if (e.target.id === 'vSfx') { Sound.setSfxVol(e.target.value / 100); e.target.nextElementSibling.textContent = Math.round(Sound.sfxVol * 100) + '%'; }
});
$('#sidebtns [data-ui=sky]').addEventListener('click', () => Sky.toggle());

/* ---------- localised chrome ---------- */
const drawIcons0 = drawIcons;
drawIcons = function () {
  for (const [s, i] of [['[data-ui=settings]', 'gear'], ['[data-ui=sound]', Sound.on ? 'sound' : 'mute'], ['[data-ui=help]', 'help'], ['[data-ui=map]', 'map'], ['[data-ui=layers]', 'layers'], ['[data-ui=in]', 'plus'], ['[data-ui=out]', 'minus'], ['#bMenu', 'menu'], ['#bDoze', 'dozer'], ['#rdice', 'dice'], ['#stCash i', 'coin'], ['#stPop i', 'people'], ['#stPow i', 'bolt'], ['#stWat i', 'drop'], ['#stLight i', 'bolt']]) { const e = $(s); if (e) e.innerHTML = icon(i); }
  document.querySelectorAll('dialog .x').forEach(b => (b.innerHTML = icon('close')));
};
const drawSpeed0 = drawSpeed;
drawSpeed = function () {
  $('#speed').innerHTML = [['pause', 'Pause (Space)', 0], ['play', '1x', 1], ['ff', '2x', 2], ['fff', '3x', 3], ['ffff', '5x', 5]].map(([i, ttl, v]) =>
    `<button class="btn" data-speed="${v}" aria-pressed="${v === 0 ? City.paused : !City.paused && City.speed === v}" title="${ttl}" aria-label="${ttl}">${icon(i)}</button>`).join('');
};
const drawMenu1 = drawMenu;
drawMenu = function () {
  $('#menu').innerHTML = `<div class="bar"><b>${esc(City.w.meta.name)}</b><button class="x" data-shut="menu" aria-label="Close">${icon('close')}</button></div><div class="col"><button class="btn go" data-m="map"><span>${icon('globe')}</span>${t('menu.map')}</button><button class="btn" data-m="regions"><span>${icon('folder')}</span>${t('menu.regions')}</button><button class="btn" data-m="save"><span>${icon('save')}</span>${t('menu.save')}</button><button class="btn" data-m="report"><span>${icon('coin')}</span>${t('menu.report')}</button><button class="btn" data-m="settings"><span>${icon('gear')}</span>${t('menu.settings')}</button><button class="btn" data-m="help"><span>${icon('help')}</span>${t('menu.help')}</button></div>`;
};
const catPic0 = catPic;
catPic = c => c.icon ? icon(c.icon, 1.9) : c.id === 'roads' ? thumb(Spr.road[2][5], 40, 24) : thumb(Spr.b.fire[1][0], 40, 26);
const drawDock1 = drawDock;
drawDock = function () {
  drawDock1();
  if (!City.w) return;
  const bt = $('#bBuild'); bt.innerHTML = icon('hammer', 1.8) + '<span></span>'; bt.querySelector('span').textContent = { en: 'Build', vi: 'Xây dựng', fr: 'Construire', es: 'Construir', de: 'Bauen', pt: 'Construir', id: 'Bangun' }[LANG] || 'Build';
  if ($('#drawer').hidden) return;
  for (const el of document.querySelectorAll('#cats .cat')) { const c = CATS[+el.dataset.cat]; el.querySelector('span').textContent = catName(c); el.title = c.full || c.name; }
  const sub = $('#subhead'); if (sub) sub.querySelector('b').textContent = catName(CATS[openCat]);
  for (const el of document.querySelectorAll('#items .item[data-item]')) {
    const it = CATS[openCat].items[+el.dataset.item]; if (!it) continue; const b = el.querySelector('b');
    if (it.k === 'zone') b.textContent = zoneName(it.t);
    else if (it.k === 'disaster') b.textContent = disName(it.t);
    else if (it.k === 'action') b.textContent = t('tool.' + it.t);
    else if (TOOLINFO[it.k]) b.textContent = t('tool.' + it.k);
  }
};
const drawRegions0 = drawRegions;
drawRegions = function (confirmId) {
  if (!$('#regions').firstChild) return drawRegions0(confirmId);
  drawRegions0(confirmId);
  const bar = $('#regions .bar'); if (bar) { bar.querySelector('b').textContent = t('reg.saved'); bar.querySelector('.x').innerHTML = icon('close'); }
  for (const li of document.querySelectorAll('#rlist li')) {
    const on = li.querySelector('em'), load = li.querySelector('[data-load]'), kill = li.querySelector('[data-kill]');
    if (on) on.textContent = t('reg.playing'); if (load) load.textContent = t('dlg.load');
    if (kill && kill.classList.contains('danger')) kill.textContent = t('dlg.delete') + '?'; else if (kill) kill.innerHTML = icon('trash');
  }
  const f = $('#regions .cfoot'); if (f) { f.querySelector('[data-close]').textContent = t('dlg.close'); $('#rnew').textContent = t('dlg.new'); }
};
const drawCreate0 = drawCreate;
drawCreate = function () {
  drawCreate0();
  const d = $('#create');
  d.querySelector('.bar b').textContent = t('dlg.found'); d.querySelector('.bar .x').innerHTML = icon('close');
  d.querySelector('label[for=cname]').textContent = t('create.name');
  for (const [sel, key] of [['#create h3', null]]) void sel;
  const h3 = d.querySelectorAll('h3'); h3[0].textContent = t('create.size'); h3[1].textContent = t('create.terr'); h3[2].textContent = t('create.diff');
  for (const b of d.querySelectorAll('[data-terrain]')) { const nm = b.querySelector('b'); if (nm) nm.textContent = TERRAINS[b.dataset.terrain]; }
  for (const b of d.querySelectorAll('[data-mode]')) { const nm = b.querySelector('b'); if (nm) nm.textContent = diffName(b.dataset.mode); }
  d.querySelector('.cfoot [data-close]').textContent = t('dlg.cancel'); $('#found').textContent = t('dlg.found');
};
const drawRegion0 = drawRegion;
drawRegion = function () {
  drawRegion0();
  const d = $('#region'); d.querySelector('.bar b').textContent = t('dlg.create'); d.querySelector('.bar .x').innerHTML = icon('close');
  d.querySelector('label[for=rname]').textContent = t('reg.name'); d.querySelector('label[for=rseed]').textContent = t('reg.seed');
  const h3 = d.querySelectorAll('h3'); h3[0].textContent = t('reg.size'); h3[1].textContent = t('reg.terrain'); h3[2].textContent = t('reg.biome');
  d.querySelectorAll('.sliders label')[0].textContent = t('reg.trees'); d.querySelectorAll('.sliders label')[1].textContent = t('reg.deco');
  for (const b of d.querySelectorAll('[data-rterr]')) { const nm = b.querySelector('b'); if (nm) nm.textContent = TERRAINS[b.dataset.rterr]; }
  for (const b of d.querySelectorAll('[data-rbiome]')) { const s = b.querySelector('span'); if (s) s.remove(); }
  d.querySelector('.cfoot [data-close]').textContent = t('dlg.cancel');
  $('#rgo').textContent = t(Object.keys(Store.plots).length && Store.region ? 'dlg.replace' : 'dlg.create');
};
const drawReport1 = drawReport;
drawReport = function () { drawReport1(); const d = $('#report'); if (d.firstChild) { d.querySelector('.bar b').textContent = t('report.title'); d.querySelector('.bar .x').innerHTML = icon('close'); const h = d.querySelectorAll('h3'); if (h[0]) h[0].textContent = t('report.tax'); if (h[1]) h[1].textContent = t('report.budget'); if (h[2]) h[2].textContent = t('report.people'); if (h[3]) h[3].textContent = t('report.cov'); } };
const drawLightWin0 = drawLightWin;
drawLightWin = function () {
  drawLightWin0();
  const d = $('#lightwin'); if (!d.firstChild) return;
  d.querySelector('.bar b').textContent = t('light.title'); d.querySelector('.bar .x').innerHTML = icon('close');
  const rows = d.querySelector('dl');
  if (rows) { const oldEd = d.querySelector('.edbox'); if (oldEd) oldEd.remove(); rows.insertAdjacentHTML('afterend', `<div class="edbox"><b>${t('ed.label')}: ${Light.edReady ? '✓' : fmt(Math.min(Light.earned, 4000)) + ' / 4,000 ⚡'}</b>${meter(clamp(Light.earned / 4000, 0, 1), Light.edReady ? '#6fcf58' : '#ffc73a')}<small>${t('ed.hint')}</small></div>`); }
};
const drawDemand0 = drawDemand;
drawDemand = function () { drawDemand0(); const d = $('#demand'); if (d.firstChild) { d.querySelector('.bar b').textContent = t('hud.demand'); d.querySelector('.bar .x').innerHTML = icon('close'); for (const [i, sp] of [...d.querySelectorAll('.drow span')].entries()) { sp.lastChild.textContent = zoneName(i + 1); } } };

/* =====================================================================
   34. PWA: installable and playable offline
   ===================================================================== */
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => { /* offline support is a bonus, never a blocker */ }); });
}

/* ---------- wire the new buttons ---------- */
function wireExt2() {
  for (const b of document.querySelectorAll('[data-ui=settings]')) b.addEventListener('click', openSettings);
  const m = $('#menu');
  m.addEventListener('click', e => { if (e.target.closest('[data-m=settings]')) { m.hidden = true; openSettings(); } });
  for (const b of document.querySelectorAll('[data-close]')) if (b.closest('#settings')) b.addEventListener('click', () => $('#settings').close());
  redrawAll();
};
const boot1 = boot;
boot = async function () {
  document.documentElement.lang = LANG === 'vi' ? 'vi' : LANG;
  $('#lobbybtns').insertAdjacentHTML('afterbegin', `<button class="btn sq" data-ui="settings" aria-label="${t('menu.settings')}" title="${t('menu.settings')}"></button>`);
  $('#sidebtns').insertAdjacentHTML('beforeend', `<button class="btn sq" data-ui="settings" aria-label="${t('menu.settings')}" title="${t('menu.settings')}"></button>`);
  await boot1(); wireExt2();
};
Object.assign(window.SimpleCity, { t, I18N, LANGS, setLang, Sky, openSettings });
