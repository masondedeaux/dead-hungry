/* DEAD HUNGRY - simulation core. No drawing in here. */
window.DH = window.DH || {};
DH.Game = (() => {
  const D = DH.Data, SAVE = 'deadhungry.save.v1', DOOR = 3;
  const VEC = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const G = { S: null, customers: [], hunters: [], walkers: [], fx: [], coins: [], rush: 0, doorY: DOOR, VEC, gridDirty: true, bgDirty: true, spawnT: 2, walkT: 1, shake: 0 };
  const listeners = {};
  G.on = (e, f) => (listeners[e] = listeners[e] || []).push(f);
  const emit = G.emit = (e, a) => (listeners[e] || []).forEach(f => f(a));
  const sfx = n => { try { DH.Audio && DH.Audio.play(n); } catch (e) { /* sound is optional */ } };
  const toast = (msg, icon, kind) => emit('toast', { msg, icon, kind });
  let uid = 1;

  /* ---------- state ---------- */
  function mkStaff(name, cls, look, st, extra) {
    return Object.assign({ id: uid++, name, cls, look, spd: st[0], str: st[1], en: st[2], up: 0, xp: 0, log: { on: Date.now() }, e: 100, hunger: 10, role: 'auto', away: 0, kind: 'staff', x: 3.5, y: 2.5, dir: 1, anim: 'idle', at: 0 }, extra || {});
  }
  function fresh() {
    const it = (type, x, y, rot) => ({ id: uid++, type, x, y, rot });
    const S = {
      v: 1, cash: 500, brains: 5, xp: 0, level: 1, rep: 22, exp: 0, floor: 'cracked', wall: 'rundown', owned: { cracked: 1, rundown: 1 },
      items: [it('stove_rusty', 1, 0, 1), it('counter_wood', 3, 0, 1), it('table_crate', 2, 3, 0), it('chair_crate', 1, 3, 0), it('table_crate', 3, 5, 0), it('chair_crate', 2, 5, 0), it('plant_dead', 0, 6, 0)],
      staff: [], messes: [], ingr: { ghost_pepper: 1, grave_truffle: 0, moon_salt: 0 }, inv: {}, perks: {}, stats: {}, ach: {}, goalsDone: [], goalsBase: 0, tut: 0, rivals: {}, window: 'boarded', open: true, awayRule: 1, pace: 2, learned: {}, loot: [], fridge: [], name: 'Dead Hungry', crypt: [], locker: [], chef: null, poach: { t: 0, id: '' }, gifted: {}, invSeen: 0, online: false, code: '', friends: [], raidSeen: '', raidLog: [], made: {}, cater: { offers: [], order: null, next: 0 }, visits: {}, asked: {}, gotOrders: [], sending: null,
      review: { stars: 0, until: 0, tasks: [] }, day: { n: 0, streak: 0, base: 0, paid: false }, lesson: 0, hung: {}, books: {}, tomb: {}, gift: 0,
      set: { sfx: true, music: true, speed: 1, goals: true, pops: true }, time: 0, last: Date.now(), seen: {}
    };
    const look = DH.Chars && DH.Chars.randomLook ? DH.Chars.randomLook('local', Math.random) : { type: 'local' };
    S.staff.push(mkStaff('Mortimer', 'shambler', look, [4, 3, 4]));
    return S;
  }
  const KEEP = ['resting', 'id', 'name', 'cls', 'look', 'spd', 'str', 'en', 'up', 'e', 'hunger', 'role', 'away', 'kind', 'x', 'y', 'dir', 'xp', 'log', 'me', 'av'];
  const strip = z => { const r = {}; KEEP.forEach(k => { if (z[k] !== undefined) r[k] = z[k]; }); return r; };
  // slot 1 keeps the original key, so saves made before slots existed still load
  G.SLOTS = 3; G.slot = 1;
  const slotKey = n => n === 1 ? SAVE : SAVE + '.slot' + n;
  /* SAVE COMPATIBILITY - read before changing what gets saved.
     Never rename SAVE or slotKey: players would lose their games.
     New fields: add them to fresh(); older saves pick up the default in upgrade().
     Changed or renamed fields: add MIGRATE[n] turning version n into n + 1 and raise VERSION. */
  G.cleanName = (n, or = 'Dead Hungry') => (typeof n === 'string' ? n : '').replace(/[^\p{L}\p{N} '!.,-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 16).trim() || or;
  G.rename = n => { G.S.name = G.cleanName(n); sfx('unlock'); G.save(); return G.S.name; };
  G.renameZombie = (z, n) => { z.name = G.cleanName(n, z.name); sfx('unlock'); G.save(); return z.name; }; // nothing usable typed: the old name stays
  // what hangs where, from a save or from a friend: known places and known things only
  G.cleanHung = h => Object.fromEntries(Object.entries(h && typeof h === 'object' ? h : {}).filter(([k, id]) => /^[rl]\d$/.test(k) && (id === 'bare' || typeof id === 'string' && Object.keys(D.wallarts).includes(id))));
  const VERSION = 1, MIGRATE = {};
  const parse = k => { try { const o = JSON.parse(localStorage.getItem(k)); return o && o.v >= 1 && Array.isArray(o.items) && Array.isArray(o.staff) ? o : null; } catch (e) { return null; } };
  // level curve before saves had `pace`: keeps the level and how full its bar was
  const oldNeed = l => Math.round(28 + 34 * Math.pow(l - 1, 1.55) + 18 * (l - 1));
  const repace = o => { if (o.pace === undefined) { const l = Math.max(1, Number(o.level) || 1); o.xp = Math.floor(clamp((Number(o.xp) || 0) / oldNeed(l), 0, 1) * D.xpNeed(l)); } };
  const readSlot = n => parse(slotKey(n)) || parse(slotKey(n) + '.bak');
  const LOG = ['on', 'served', 'cooked', 'cleaned', 'raids', 'ate', 'ko'], CHEFJOBS = G.chefJobs = ['auto', 'cook', 'serve', 'clean'];
  const chefLook = G.chefLook = av => { const c = D.chefs[av]; return DH.Chars && DH.Chars.randomLook ? DH.Chars.randomLook(c.type, () => c.seed) : { type: c.type }; };
  function upgrade(o) {
    while (o.v < VERSION && MIGRATE[o.v]) { MIGRATE[o.v](o); o.v++; }
    const fill = (to, from) => { for (const k in from) { if (to[k] === undefined || to[k] === null) to[k] = from[k]; else if (from[k] && typeof from[k] === 'object' && !Array.isArray(from[k]) && typeof to[k] === 'object' && k !== 'inv' && k !== 'ingr') fill(to[k], from[k]); } };
    fill(o, fresh());
    o.exp = clamp(o.exp, 0, D.expansions.length - 1); o.level = Math.max(1, o.level);
    if (!D.floors[o.floor]) o.floor = 'cracked'; if (!D.walls[o.wall]) o.wall = 'rundown'; if (!D.windows[o.window]) o.window = 'boarded';
    ['loot', 'fridge'].forEach(k => { o[k] = (Array.isArray(o[k]) ? o[k] : []).filter(d => d && D.recipes[d.r] && d.n > 0); });
    o.items = o.items.filter(i => D.furniture[i.type]); o.name = G.cleanName(o.name);
    const codes = new Set(); o.friends = (Array.isArray(o.friends) ? o.friends : []).filter(f => f && /^[0-9A-F]{8}$/.test(f.code) && !codes.has(f.code) && codes.add(f.code)).map(f => ({ code: f.code, name: G.cleanName(f.name), level: Math.max(1, Math.round(Number(f.level)) || 1) }));
    if (!/^[0-9A-F]{8}$/.test(o.code)) o.code = ''; o.online = o.online === true && !!o.code; o.raidSeen = typeof o.raidSeen === 'string' ? o.raidSeen : '';
    o.raidLog = (Array.isArray(o.raidLog) ? o.raidLog : []).filter(r => r).slice(0, 8).map(r => ({ name: G.cleanName(r.name), won: !!r.won, n: Number(r.n) || 0 }));
    const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, nums = v => Object.fromEntries(Object.entries(obj(v)).filter(([, n]) => Number.isFinite(n) && n > 0)); o.made = nums(o.made); o.visits = nums(o.visits); o.asked = nums(o.asked); o.gifted = nums(o.gifted); if (!o.sending || typeof o.sending.id !== 'string' || !D.recipes[o.sending.r]) o.sending = null; o.gotOrders = (Array.isArray(o.gotOrders) ? o.gotOrders : []).filter(i => typeof i === 'string');
    const job = j => j && D.recipes[j.r] && j.n > 0 && j.cash >= 0 && j.xp >= 0 && j.brains >= 0, ct = obj(o.cater); o.cater = { offers: (Array.isArray(ct.offers) ? ct.offers : []).filter(job), order: job(ct.order) && ct.order.have >= 0 ? ct.order : null, next: Number(ct.next) || 0 };
    const num = n => Number(n) || 0, rv = obj(o.review), T = D.review.tasks, dy = obj(o.day);
    o.review = { stars: clamp(Math.floor(num(rv.stars)), 0, D.review.max), until: num(rv.until), tasks: (Array.isArray(rv.tasks) ? rv.tasks : []).filter(t => t && Object.keys(T).includes(t.k) && t.n > 0).map(t => ({ k: t.k, n: num(t.n), base: Math.max(0, num(t.base)), paid: t.paid === true })) }; if (o.review.tasks.length !== D.review.size) o.review.tasks = [];
    o.day = { n: num(dy.n), streak: clamp(Math.floor(num(dy.streak)), 0, D.daily.days), base: Math.max(0, num(dy.base)), paid: dy.paid === true };
    o.hung = G.cleanHung(o.hung); const bk = nums(o.books); o.books = Object.fromEntries(D.books.filter(b => bk[b.id]).map(b => [b.id, clamp(Math.floor(bk[b.id]), 0, D.mastery.length)]));
    const tb = obj(o.tomb); o.tomb = Object.fromEntries(['str', 'hp'].filter(k => tb[k]).map(k => [k, { n: Math.max(0, num(tb[k].n)), until: num(tb[k].until) }]));
    o.gift = Math.max(0, num(o.gift)); // the day the Magic Fridge last paid out
    o.crypt = (Array.isArray(o.crypt) ? o.crypt : []).filter(z => z && D.monsters[z.cls]); o.locker = (Array.isArray(o.locker) ? o.locker : []).filter(z => z && z.id && D.classes[z.cls]);
    const pc = obj(o.poach); o.poach = { t: Math.max(0, num(pc.t)), id: D.rivals.some(r => r.id === pc.id) ? pc.id : '' };
    if (o.chef) { const c = o.chef = Object.keys(D.chefs).includes(o.chef.av) && o.chef.id ? o.chef : null; if (c) { Object.assign(c, { cls: 'chef', me: true, kind: 'staff', look: chefLook(c.av), name: G.cleanName(c.name, D.chefs[c.av].name), resting: false }); if (!CHEFJOBS.includes(c.role)) c.role = 'auto'; } }
    o.items.forEach(i => { [i.cook, i.dish].forEach(f => { if (f && !Object.keys(D.versions).includes(f.v)) delete f.v; }); if (i.cook && !D.recipes[i.cook.r]) i.cook = null; if (i.dish) { if (!D.recipes[i.dish.r]) i.dish = null; else i.dish.res = 0; } });
    o.items.forEach(i => { const n = D.furniture[i.type].income; if (n) i.till = clamp(num(i.till), 0, n * D.till.ticks); else delete i.till; });
    if (o.sending) o.sending = { id: o.sending.id, r: o.sending.r, ...(typeof o.sending.gift === 'string' ? { gift: o.sending.gift } : {}) };
    [...o.staff, ...o.crypt, ...o.locker, ...(o.chef ? [o.chef] : [])].forEach(z => { z.xp = Math.max(0, num(z.xp)); const l = nums(z.log); z.log = Object.fromEntries(LOG.filter(k => l[k]).map(k => [k, l[k]])); if (!D.classes[z.cls]) z.cls = 'shambler'; if (!D.roles[z.role]) z.role = 'auto'; ['spd', 'str', 'en'].forEach(k => { z[k] = Number(z[k]) || 3; }); ['up', 'away', 'hunger'].forEach(k => { z[k] = Number(z[k]) || 0; }); if (!(z.e >= 0)) z.e = 100; });
    return o;
  }
  G.slots = () => Array.from({ length: G.SLOTS }, (_, i) => { const o = readSlot(i + 1); return { n: i + 1, used: !!o, online: !!(o && o.online), name: o ? G.cleanName(o.name) : '', level: o ? Number(o.level) || 1 : 0, cash: o ? Number(o.cash) || 0 : 0, staff: o && o.staff ? o.staff.length : 0, last: o ? Number(o.last) || 0 : 0 }; });
  G.deleteSlot = n => { try { localStorage.removeItem(slotKey(n)); localStorage.removeItem(slotKey(n) + '.bak'); } catch (e) { /* storage may be blocked */ } };
  // true when the save was really written. Failures are reported once, or every time when loud
  G.save = loud => {
    if (!G.S || G.noSave) return false;
    G.S.last = Date.now();
    const o = Object.assign({}, G.S);
    // customers being bitten are paid for already, so they are saved as staff
    const bit = biting(); o.staff = [...G.S.staff, ...bit.map(recruit)].map(strip); if (o.chef) o.chef = strip(o.chef);
    o.items = G.S.items.map(i => { const r = Object.assign({}, i); delete r.claim; delete r.user; delete r.food; return r; });
    o.messes = G.S.messes.map(m => ({ id: m.id, x: m.x, y: m.y, k: m.k }));
    if (bit.length) { o.xp += 12 * bit.length; o.stats = Object.assign({}, G.S.stats, { infected: (G.S.stats.infected || 0) + bit.length }); }
    o.uid = uid;
    try { localStorage.setItem(slotKey(G.slot), JSON.stringify(o)); G.saveFailed = false; return true; } catch (e) {
      if (loud === true || !G.saveFailed) toast('Could not save! This browser is blocking saves or is out of space.', 'warning', 'bad');
      G.saveFailed = true; return false;
    }
  };
  // money made while the game was closed: an open restaurant slowly sells what was left on its counters.
  // Zombies work far slower unsupervised: 4 hours away, the most that counts, pays about as much as 3 to 5 minutes of play.
  // Saves from before this rule (no awayRule yet) get paid once even if no food was left out.
  function sellAway(o, el, old) {
    const most = Math.round(Math.min(el / 60, 240) * (2 + o.level * 1.5) * Math.max(1, o.staff.length) * .15), r = { mins: Math.round(el / 60), cash: old ? most : 0, sold: 0, left: 0, open: o.open };
    if (!old) items('counter').forEach(i => {
      const d = i.dish; if (!d) return; if (d.bad) { r.bad = true; return; } const p = G.price(d.r, d.v), n = o.open ? Math.min(d.n, Math.floor((most - r.cash) / p)) : 0;
      r.cash += n * p; r.sold += n; d.n -= n; r.left += d.n; if (d.n <= 0) i.dish = null;
    });
    // the stars move a little too: up when guests were fed, down when the door was open and there was nothing to eat
    const hrs = Math.min(4, el / 3600), was = o.rep, slow = items('stove').some(i => i.cook && isSlow(i.cook));
    if (!old && o.open && o.tut >= 90) { if (r.sold) { if (hrs >= 1) o.rep = Math.max(was, Math.min(G.repCap(), was + hrs)); } else if (!slow && hrs >= 2) o.rep = Math.max(Math.min(was, 20), was - hrs); }
    r.stars = Math.abs(o.rep - was) >= .5 ? (o.rep - was) / 20 : 0;
    o.cash += r.cash; return r.cash || r.stars || (el > 600 && (!r.open || !r.left)) ? r : null; // short breaks without sales need no message
  }
  G.load = (slot = 1) => {
    G.slot = slot; const o = readSlot(slot);
    if (o) {
      try { localStorage.setItem(slotKey(slot) + '.bak', JSON.stringify(o)); } catch (e) { /* no room for a backup */ }
      const old = o.awayRule === undefined; repace(o); upgrade(o); uid = o.uid || 10000; G.S = o;
      G.crew().forEach(z => { z.anim = 'idle'; z.at = 0; z.x = clamp(z.x, .5, W() - .5); z.y = clamp(z.y, .5, H() - .5); });
      const el = Math.max(0, (Date.now() - o.last) / 1000);
      o.items.forEach(i => { const c = i.cook; if (c && c.phase === 'cook' && !isSlow(c)) { c.t = Math.min(c.dur, c.t + el); } if (c && c.phase === 'ready') { c.t = 0; c.warn = 0; } });
      for (const k in o.rivals) o.rivals[k].cd = Math.max(0, (o.rivals[k].cd || 0) - el);
      o.staff.forEach(z => { z.away = Math.max(0, z.away - el); z.e = Math.min(100, z.e + el * .2 * restMul()); if (el > 60) z.hunger = Math.min(z.hunger, 55); });
      o.items.forEach(i => { if (def(i).income) i.till = Math.min(G.tillMax(i), i.till + Math.floor(el / 20 * D.till.away) * def(i).income); });
      if (el > 90) G.offline = sellAway(o, el, old);
      return true;
    }
    G.S = fresh(); return false;
  };
  G.reset = () => { G.noSave = true; G.deleteSlot(G.slot); location.reload(); };

  /* ---------- helpers ---------- */
  const W = G.W = () => D.expansions[G.S.exp].w, H = G.H = () => D.expansions[G.S.exp].h;
  const def = G.def = i => D.furniture[i.type || i];
  const foot = G.foot = (type, rot) => { const d = D.furniture[type], w = d.w || 1, h = d.h || 1; return rot % 2 ? [h, w] : [w, h]; };
  const cells = (i) => { const [w, h] = foot(i.type, i.rot), r = []; for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) r.push([i.x + a, i.y + b]); return r; };
  G.center = i => { const [w, h] = foot(i.type, i.rot); return [i.x + w / 2, i.y + h / 2]; };
  const items = c => G.S.items.filter(i => def(i).cat === c);
  const countHas = p => G.S.items.filter(i => def(i)[p]).length; // fridges are what can `store`, sinks what can `clean`
  const countType = t => G.S.items.filter(i => i.type === t).length;
  const perk = k => G.S.perks[k] || 0, restMul = () => 1 + Math.min(3, countHas('rest')) * .1;
  G.charm = () => G.S.items.reduce((a, i) => a + def(i).charm, 0) + D.floors[G.S.floor].charm + D.walls[G.S.wall].charm + D.windows[G.S.window].charm + [...new Set(Object.values(G.S.hung))].reduce((a, id) => a + (id === 'bare' ? 0 : D.wallarts[id].charm), 0) + D.sets.reduce((a, s) => a + (G.setDone(s) ? s.charm : 0), 0);
  G.setParts = s => Object.entries(s.items).map(([k, n]) => ({ k, n, have: Math.min(n, G.S.items.filter(i => i.type === k).length) }));
  G.setDone = s => G.setParts(s).every(p => p.have >= p.n);
  G.repCap = () => clamp(48 + G.charm() * .45, 0, 100);
  G.staffCap = () => 3 + G.S.exp + perk('bunks');
  G.stars = r => D.mastery.filter(n => (G.S.made[r] || 0) >= n).length;
  const ver = v => D.versions[v] || { name: '', time: 1, cost: 1, serv: 1, price: 1, xp: 1, eat: 1 }; // no version: the plain dish
  const isSlow = c => !!D.recipes[c.r].slow;
  G.dishName = (r, v) => (v ? ver(v).name + ' ' : '') + D.recipes[r].name;
  G.price = (r, v) => { const p = D.recipes[r].price * ver(v).price * (1 + perk('sauce') * .08), s = G.stars(r); return Math.max(Math.round(p * (1 + s * .05)), Math.round(p) + s); };
  G.stat = (S, k) => S.stats[k] = (S.stats[k] || 0);
  const bump = (k, n = 1) => { G.S.stats[k] = (G.S.stats[k] || 0) + n; };
  G.bump = bump;
  const fxText = G.fxText = (x, y, z, text, color, icon) => G.fx.push({ k: 'text', x, y, z, text, color, icon, t: 0, life: 1.5 });
  const puff = G.puff = (x, y, z, color, n = 8) => { for (let i = 0; i < n; i++) G.fx.push({ k: 'puff', x, y, z: z + rnd(10), vx: rnd(-40, 40), vz: rnd(10, 60), r: rnd(5, 12), color, t: 0, life: rnd(.4, .9) }); };
  G.addCash = (n, x, y) => {
    G.S.cash += n; if (n > 0) bump('earned', n);
    if (x !== undefined && n > 0) { fxText(x, y, 78, '+$' + n, '#c8ff6a'); G.coins.push({ x, y, n: Math.min(6, 2 + Math.floor(n / 25)), t: 0 }); }
  };
  G.addXP = (n, x, y) => {
    const S = G.S; S.xp += n;
    if (x !== undefined) fxText(x, y, 100, '+' + n + ' XP', '#7ff0ff');
    while (S.xp >= D.xpNeed(S.level)) {
      S.xp -= D.xpNeed(S.level); S.level++;
      const cash = 60 + S.level * 45; S.cash += cash; S.brains += 2;
      const un = [];
      Object.entries(D.recipes).forEach(([k, r]) => r.lvl === S.level && !S.learned[k] && un.push({ icon: k, name: r.name }));
      Object.entries(D.furniture).forEach(([k, f]) => f.lvl === S.level && un.push({ furn: k, name: f.name }));
      Object.entries(D.wallarts).forEach(([k, a]) => a.lvl === S.level && un.push({ art: k, name: a.name }));
      Object.entries(D.customers).forEach(([k, c]) => c.lvl === S.level && un.push({ look: k, name: c.many || c.name + 's' }));
      D.rivals.forEach(r => r.lvl === S.level && un.push({ building: r.id, name: r.name }));
      sfx('levelup'); emit('levelup', { level: S.level, cash, brains: 2, unlocks: un });
    }
  };
  const addRep = n => { G.S.rep = n > 0 ? Math.max(G.S.rep, Math.min(G.repCap(), G.S.rep + n)) : clamp(G.S.rep + n, 5, 100); };
  G.spend = (n, cur = 'cash') => {
    if (G.S[cur] < n) { sfx('error'); toast(cur === 'cash' ? 'Not enough cash!' : 'Not enough brains!', cur === 'cash' ? 'cash' : 'brain', 'bad'); return false; }
    G.S[cur] -= n; return true;
  };

  /* ---------- grid + pathfinding ---------- */
  let grid = null, gy = 9, gw = 0, gh = 0;
  function rebuild() {
    const w = W(), h = H(); gw = w + 2; gh = h + 19; grid = new Uint8Array(gw * gh);
    G.S.items.forEach(i => { if (!def(i).flat) cells(i).forEach(([x, y]) => { grid[x * gh + y + gy] = 1; }); });
    G.gridDirty = false;
  }
  const inRoom = (x, y) => x >= 0 && y >= 0 && x < W() && y < H();
  function walk(x, y) {
    if (x < 0 || x >= gw) return false;
    if (x >= gw - 2) return y >= -gy && y < gh - gy;
    if (y >= H()) return y < H() + 2; // yard
    return y >= 0 && !grid[x * gh + y + gy];
  }
  const zone = (x, y) => x >= W() ? 's' : y >= H() ? 'y' : 'r'; // street, yard, room
  const canStep = (ax, ay, bx, by) => { const a = zone(ax, ay), b = zone(bx, by); return a === b || (a !== 'r' && b !== 'r') || (a !== 'y' && b !== 'y' && ay === DOOR && by === DOOR); };
  // breadth first search to the closest tile where goal() is true
  function path(sx, sy, goal) {
    if (G.gridDirty) rebuild();
    sx = clamp(Math.floor(sx), 0, gw - 1); sy = clamp(Math.floor(sy), -gy, gh - gy - 1);
    const prev = new Int32Array(gw * gh).fill(-2), q = [[sx, sy]]; prev[sx * gh + sy + gy] = -1;
    for (let i = 0; i < q.length; i++) {
      const [x, y] = q[i];
      if (goal(x, y)) { const r = []; let k = x * gh + y + gy; while (k >= 0) { r.push([Math.floor(k / gh), k % gh - gy]); k = prev[k]; } r.reverse(); r.shift(); return r; }
      const o = (x + y) & 1;
      for (let d = 0; d < 4; d++) {
        const v = VEC[(d + o) % 4], nx = x + v[0], ny = y + v[1];
        if (!walk(nx, ny) || !canStep(x, y, nx, ny)) continue;
        const k = nx * gh + ny + gy; if (prev[k] !== -2) continue; prev[k] = x * gh + y + gy; q.push([nx, ny]);
      }
    }
    return null;
  }
  const adj = (it) => { const cs = cells(it); return (x, y) => walk(x, y) && inRoom(x, y) && cs.some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) === 1); };
  const at = (tx, ty) => (x, y) => x === tx && y === ty;
  function setAnim(a, n) { if (a.anim !== n) { a.anim = n; a.at = 0; } }
  function face(a, x, y) { const dx = x - a.x, dy = y - a.y; a.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3); }
  // returns true when the path is finished
  function follow(a, dt, sp) {
    if (!a.path || !a.path.length) return true;
    let left = sp * dt;
    while (left > 0 && a.path.length) {
      const [tx, ty] = a.path[0], gx = tx + .5, gy2 = ty + .5, dx = gx - a.x, dy = gy2 - a.y, d = Math.hypot(dx, dy);
      if (d > .01) face(a, gx, gy2);
      if (d <= left) { a.x = gx; a.y = gy2; a.path.shift(); left -= d; } else { a.x += dx / d * left; a.y += dy / d * left; left = 0; }
    }
    return !a.path.length;
  }

  /* ---------- seats ---------- */
  const itemAt = (x, y, cat) => G.S.items.find(i => i.x === x && i.y === y && def(i).cat === cat);
  G.seatTable = c => itemAt(c.x + VEC[c.rot][0], c.y + VEC[c.rot][1], 'table');
  const seats = G.seats = () => items('chair').filter(G.seatTable);
  // everyone who works here: the zombies, and the player's own chef
  G.crew = () => G.S.chef ? [...G.S.staff, G.S.chef] : G.S.staff;
  G.tillMax = i => def(i).income * D.till.ticks;
  G.emptyTill = i => { const n = i.till || 0; if (!n) return 0; i.till = 0; const [x, y] = G.center(i); G.addCash(n, x, y); sfx('coin'); return n; };
  const freeSeats = () => seats().filter(c => !c.dirty && !c.user);

  /* ---------- food ---------- */
  const freshMul = () => 1 + Math.min(3, countHas('store')) * .35;
  G.known = r => G.S.level >= D.recipes[r].lvl || !!G.S.learned[r];
  G.cookInfo = (stove, r, v) => {
    const d = stove ? def(stove) : { speed: 1 }, R = D.recipes[r], V = ver(v);
    return { time: R.time * V.time / d.speed / (1 + perk('knives') * .1), serv: Math.round(R.serv * V.serv * (1 + (d.bonus || 0) + perk('portions') * .1)), cost: Math.round(R.cost * V.cost), xp: Math.round(R.xp * V.xp) };
  };
  G.startCook = (stove, r, v) => {
    const R = D.recipes[r], S = G.S, inf = G.cookInfo(stove, r, v);
    if (stove.cook || !G.known(r) || (v && !(D.versions[v] && D.versions[v].open(S)))) return false;
    if (R.slow && !items('stove').some(s => s !== stove && !(s.cook && isSlow(s.cook)))) { sfx('error'); toast('Keep one stove for quicker dishes. Buy another in Build!', 'stove', 'bad'); return false; } // a day-long dish on the only stove would leave nothing to sell
    if (R.ingr) for (const k in R.ingr) if ((S.ingr[k] || 0) < R.ingr[k]) { sfx('error'); toast('You need more ' + D.ingredients[k].name + '. Raid for it!', k, 'bad'); return false; }
    if (!G.spend(inf.cost)) return false;
    if (R.ingr) for (const k in R.ingr) S.ingr[k] -= R.ingr[k];
    stove.cook = { r, phase: 'prep', t: 0, dur: inf.time, serv: inf.serv }; delete stove.claim; if (v) stove.cook.v = v;
    if (R.slow) { G.beginStove(stove); stove.cook.at = Date.now(); }
    sfx('sizzle'); emit('cookstart', r); return true;
  };
  G.beginStove = s => { if (s.cook && s.cook.phase === 'prep') { s.cook.phase = 'cook'; s.cook.t = 0; const [x, y] = G.center(s); puff(x, y, 50, '#fff3d0', 5); sfx('sizzle'); } };
  G.findCounter = (r, v) => { const cs = items('counter'); return cs.find(c => c.dish && c.dish.r === r && c.dish.v === v && !c.dish.bad && c.dish.n < 150) || cs.find(c => !c.dish); };
  // put n portions on a counter that findCounter picked
  const putDish = (ct, r, v, n) => {
    const max = (D.recipes[r].keep || 260) * (ver(v).keep || 1) * (def(ct).fresh || 1) * freshMul();
    if (ct.dish) { ct.dish.n += n; ct.dish.t = Math.max(ct.dish.t, max * .8); } else { ct.dish = { r, n, t: max, max }; if (v) ct.dish.v = v; }
  };
  G.plate = (stove) => {
    const c = stove.cook; if (!c || c.phase !== 'ready') return false;
    const ct = G.findCounter(c.r, c.v);
    if (!ct) { if (!G._ctT || G.S.time - G._ctT > 8) { G._ctT = G.S.time; toast('No free counter! Buy one in Build.', 'warning', 'bad'); } return false; }
    putDish(ct, c.r, c.v, c.serv);
    const [x, y] = G.center(stove); stove.cook = null; delete stove.claim;
    bump('cooked'); mastered(c.r); G.addXP(Math.round(D.recipes[c.r].xp * ver(c.v).xp), x, y); puff(x, y, 55, '#ffffff', 6); sfx('plate'); emit('plated', c.r);
    return true;
  };
  function tossDish(it) { if (it.cook) { it.cook = null; } if (it.dish) it.dish = null; delete it.claim; bump('cleaned'); sfx('clean'); }
  G.toss = it => { tossDish(it); const [x, y] = G.center(it); puff(x, y, 50, '#9bd14a', 8); };

  /* ---------- customers ---------- */
  function chooseType() {
    const l = Object.entries(D.customers).filter(([, c]) => c.lvl <= G.S.level); let t = rnd(l.reduce((a, [, c]) => a + c.w, 0));
    for (const [k, c] of l) { t -= c.w; if (t <= 0) return k; } return 'local';
  }
  const look = t => DH.Chars && DH.Chars.randomLook ? DH.Chars.randomLook(t, Math.random) : { type: t };
  function outsideActor(type) {
    const top = Math.random() < .5;
    return { id: uid++, type, look: look(type), x: W() + (Math.random() < .5 ? .5 : 1.5), y: top ? -7.5 : H() + 7.5, top, dir: 1, anim: 'walk', at: 0, sp: rnd(1.7, 2.3) };
  }
  G.spawnCustomer = type => {
    type = type || chooseType(); const c = D.customers[type], a = outsideActor(type);
    const free = freeSeats(); if (!free.length) return null;
    const seat = pick(free); a.kind = 'customer'; seat.user = a.id; a.seat = seat; a.state = 'enter';
    const prime = Math.random() < .08;
    a.st = c.st.map(v => clamp(v + Math.floor(rnd(-1, 2)) + (prime ? 2 : 0), 1, 9)); a.prime = prime; a.cost = Math.round(c.cost * (prime ? 1.6 : 1) * (.85 + a.st.reduce((x, y) => x + y) / 60) / 5) * 5;
    const known = Object.keys(D.recipes).filter(r => G.known(r) && !D.recipes[r].ingr && !D.recipes[r].slow);
    const onC = items('counter').filter(k => k.dish).map(k => k.dish.r);
    a.crave = Math.random() < .6 ? (onC.length && Math.random() < .5 ? pick(onC) : pick(known.slice(-4))) : null;
    a.name = pick(D.names); a.dash = G.S.level >= 3 && Math.random() < .045;
    a.path = path(a.x, a.y, adj(seat)); if (!a.path) { delete seat.user; return null; }
    a.path.push([seat.x, seat.y]); G.customers.push(a); return a;
  };
  const patience = a => 46 * D.customers[a.type].pat * (1 + (def(a.seat).pat || 0)) * (1 + Math.min(2, countType('jukebox')) * .2);
  function leaveSeat(a, dirty) { const s = a.seat; if (s) { if (s.user === a.id) delete s.user; delete s.food; if (dirty) s.dirty = true; } a.seat = null; }
  function goHome(a, st, sp) {
    a.state = st || 'leave'; a.sp = sp || a.sp; const ty = a.top ? H() + 8 : -8;
    a.path = path(a.x, a.y, at(W(), ty)) || path(a.x, a.y, at(W(), a.top ? -8 : H() + 8));
    if (!a.path) { a.gone = true; }
  }
  G.toggleOpen = () => {
    const S = G.S; S.open = !S.open; sfx(S.open ? 'ding' : 'place');
    if (!S.open) G.customers.forEach(c => { if (c.state === 'enter' && c.x >= W()) { leaveSeat(c); goHome(c); } });
    toast(S.open ? 'Open for business!' : 'Closed. Seated customers will finish up, nobody new comes in.', S.open ? 'check' : 'lock'); G.save(); return S.open;
  };
  G.scare = a => { if (a.state === 'flee' || a.state === 'infect') return; leaveSeat(a, a.state === 'eat'); if (a.claim) a.claim = null; a.mood = 'scared'; goHome(a, 'flee', 4.2); fxText(a.x, a.y, 95, 'EEEK!', '#ff8f6a'); };
  function pay(a) {
    const c = D.customers[a.type], t = G.seatTable(a.seat), hit = a.crave && a.crave === a.ate;
    const star = a.starServed || 1; // byChef: an extra worker would make levels go faster, so the chef's serving and cleaning give no experience, and those customers pay less
    const amt = Math.max(1, Math.round(G.price(a.ate, a.ateV) * c.pay * (1 + ((t && def(t).tip) || 0)) * (hit ? 1.5 : 1) * (.95 + G.S.rep / 250) * star * (a.byChef ? D.chefPay : 1) * (a.pat > .6 ? 1.1 : 1)));
    G.addCash(amt, a.x, a.y); if (!a.byChef) G.addXP(2 + Math.floor(D.recipes[a.ate].lvl / 2) + (hit ? 1 : 0)); bump('served'); if (hit) bump('cravings');
    addRep((hit ? 1.1 : .55) * (c.repx || 1)); sfx('cash'); emit('served', amt);
  }
  function updCustomer(a, dt) {
    a.at += dt;
    switch (a.state) {
      case 'enter':
        setAnim(a, 'walk');
        if (!G.S.items.includes(a.seat) || !G.seatTable(a.seat)) { leaveSeat(a); goHome(a); break; }
        if (follow(a, dt, a.sp)) { a.state = 'wait'; a.pat = 1; a.dir = a.seat.rot; setAnim(a, 'sit'); a.mood = 'happy'; sfx('order'); }
        break;
      case 'wait':
        a.dir = a.seat.rot; setAnim(a, 'sit'); a.pat -= dt / patience(a); a.mood = a.pat > .55 ? 'happy' : a.pat > .25 ? 'ok' : 'angry';
        if (a.pat <= 0) { fxText(a.x, a.y, 95, 'Too slow!', '#ff6a5a', 'angry'); addRep(-2 * (D.customers[a.type].repx || 1)); bump('lost'); leaveSeat(a); goHome(a); a.mood = 'angry'; sfx('angry'); }
        break;
      case 'eat':
        a.dir = a.seat.rot; setAnim(a, 'eat'); a.eat -= dt;
        if (a.eat <= 0) {
          const [mx, my] = [Math.floor(a.x), Math.floor(a.y)];
          if (a.dash) { leaveSeat(a, true); goHome(a, 'dash', 2.5); a.hp = 3; fxText(a.x, a.y, 95, 'No pay! Hee hee!', '#ffcf4a', 'warning'); emit('dash', a); sfx('whoosh'); break; }
          pay(a); a.mood = 'happy'; leaveSeat(a, true); goHome(a);
          if (Math.random() < .16) { const v = pick(VEC), x = mx + v[0], y = my + v[1]; if (inRoom(x, y) && walk(x, y) && G.S.messes.length < 12) G.S.messes.push({ id: uid++, x, y, k: 0 }); }
        }
        break;
      case 'infect':
        a.inf = Math.min(1, (a.inf || 0) + dt / 1.8); setAnim(a, 'infect'); if (a.inf >= 1) turn(a);
        break;
      default: // leave, flee, dash
        setAnim(a, a.state === 'leave' ? 'walk' : 'flee');
        if (a.x > W() && a.state === 'dash') { a.state = 'flee'; bump('dashed'); }
        if (!a.path || follow(a, dt, a.sp)) a.gone = true;
    }
  }
  G.catchDasher = a => { if (a.state !== 'dash') return; a.state = 'leave'; a.sp = 1.6; a.dash = false; const amt = G.price(a.ate, a.ateV) * 3; G.addCash(amt, a.x, a.y); G.addXP(5, a.x, a.y); bump('caught'); fxText(a.x, a.y, 115, 'Gotcha!', '#ffe27a'); sfx('coin'); };
  G.canInfect = a => a.kind === 'customer' && ['wait', 'eat', 'enter', 'leave'].includes(a.state) && inRoom(Math.floor(a.x), Math.floor(a.y));
  G.infect = a => {
    if (!G.canInfect(a)) { toast('They got away!', 'warning', 'bad'); return false; }
    if (G.staffCount() >= G.staffCap()) { sfx('error'); toast('No room for more zombies. Expand or buy Staff Bunks.', 'staff', 'bad'); return false; }
    if (!G.spend(a.cost)) return false;
    leaveSeat(a, a.state === 'eat'); a.claim = null; a.state = 'infect'; a.path = null; sfx('bite'); setTimeout(() => sfx('scream'), 250); G.shake = .4;
    puff(a.x, a.y, 40, '#8fe04a', 14);
    G.customers.forEach(o => { if (o !== a && o.state === 'wait' && Math.hypot(o.x - a.x, o.y - a.y) < 2.3 && Math.random() < .3) G.scare(o); });
    addRep(-.8); return true;
  };
  const biting = () => G.customers.filter(a => a.state === 'infect' && !a.gone);
  G.staffCount = () => G.S.staff.length + biting().length;
  // the zombie a customer turns into, made once so a save during the bite and the finished bite agree
  function recruit(a) {
    if (a.hire) return a.hire; const c = D.customers[a.type], used = [...G.S.staff, ...biting().map(b => b.hire).filter(Boolean)].map(z => z.name); let n = a.name; if (used.includes(n)) n = pick(D.names.filter(x => !used.includes(x))) || n + ' II';
    return a.hire = mkStaff(n, c.cls, a.look, a.st, { x: a.x, y: a.y, dir: a.dir, prime: a.prime });
  }
  function turn(a) {
    const z = recruit(a); a.gone = true; G.S.staff.push(z); bump('infected'); G.addXP(12, a.x, a.y);
    puff(a.x, a.y, 40, '#7fe04a', 18); sfx('zombie'); emit('infected', z);
  }

  /* ---------- staff ---------- */
  const inHouse = z => z.away <= 0;
  // a zombie's level comes from its work. Every level lets it take a bit more before it is worn out, at work and in raids
  G.zLevel = z => Math.min(D.growth.max, 1 + Math.floor(Math.sqrt((z.xp || 0) / D.growth.need(2))));
  G.vigor = z => 1 + (G.zLevel(z) - 1) * D.growth.energy / 100;
  // writes down what a zombie did and gives the experience for it. True when it reached a new level
  function grow(z, k, xp, n = 1) {
    z.log = z.log || {}; if (n) z.log[k] = (z.log[k] || 0) + n; if (z.me) return false; const was = G.zLevel(z); z.xp = (z.xp || 0) + xp; if (G.zLevel(z) === was) return false;
    if (inHouse(z)) { sfx('upgrade'); puff(z.x, z.y, 40, '#7ff0ff', 10); fxText(z.x, z.y, 112, 'Level ' + G.zLevel(z) + '!', '#7ff0ff'); toast(`<b>${z.name}</b> reached level ${G.zLevel(z)} and tires more slowly`, 'staff', 'gold'); } return true;
  }
  // might is what a rested zombie can do, and only training and new levels change it: show this one to players. power is what is left of it right now, for the odds
  G.might = z => (z.str * 2 + z.spd + z.en) * (z.cls === 'bruiser' ? 1.35 : D.classes[z.cls].pow || 1) * Math.sqrt(G.vigor(z)); // a raid is won with health times damage, and a level only adds health
  G.power = z => G.might(z) * (.45 + .55 * z.e / 100);
  G.trainCost = z => Math.round(50 * Math.pow(1.38, z.up));
  G.train = (z, k) => { if (z[k] >= 20) return toast('Already at the maximum!', 'muscle'); if (!G.spend(G.trainCost(z))) return false; z[k]++; z.up++; bump('trained'); sfx('upgrade'); if (inHouse(z)) { puff(z.x, z.y, 40, '#ffe27a', 10); fxText(z.x, z.y, 100, 'Stronger!', '#ffe27a'); } G.addXP(4); return true; };
  G.setRole = (z, r) => { endTask(z, true); z.role = r; z.resting = r === 'rest'; bump('assigned'); sfx('click'); emit('assigned', z); };
  G.feedCost = z => 8 + G.S.level * 3;
  G.feed = z => { if (z.hunger < 5 || z.cls === 'skeleton') return toast(z.name + ' is not hungry.', 'drumstick'); if (!G.spend(G.feedCost(z))) return false; z.hunger = 0; if (z.rage) calm(z); sfx('eat'); if (inHouse(z)) fxText(z.x, z.y, 95, 'Yum!', '#ffd27a', 'drumstick'); return true; };
  /* rare monsters: one of each, for Brains. Sent home they wait in the crypt and come back free, exactly as they left */
  G.monster = k => G.S.staff.find(z => z.cls === k) || G.S.crypt.find(z => z.cls === k);
  G.summon = k => {
    const m = D.monsters[k], S = G.S, i = S.crypt.findIndex(z => z.cls === k); if (S.staff.some(z => z.cls === k)) return false;
    if (i < 0 && S.level < m.lvl) { sfx('error'); toast('Unlocks at level ' + m.lvl, 'lock', 'bad'); return false; }
    if (G.staffCount() >= G.staffCap()) { sfx('error'); toast('No room for more zombies. Expand or buy Staff Bunks.', 'staff', 'bad'); return false; }
    if (i < 0 && !G.spend(m.brains, 'brains')) return false;
    const at = { x: W() - 1.5, y: DOOR + .5, dir: 1 }, z = i < 0 ? mkStaff(m.who, k, DH.Chars && DH.Chars.randomLook ? DH.Chars.randomLook(k, Math.random) : { type: k }, m.st, at) : Object.assign(S.crypt.splice(i, 1)[0], at, { anim: 'idle', at: 0, task: null, path: null });
    S.staff.push(z); if (inHouse(z)) puff(z.x, z.y, 50, D.classes[k].color, 26); G.shake = .4; sfx('zombie'); toast('<b>' + z.name + '</b> has risen! ' + D.classes[k].perk, 'bite', 'gold'); G.save(); return true;
  };
  G.sendHome = z => { endTask(z, true); if (z.inBed || z.spot) wake(z); const r = strip(z); r.resting = false; G.S.staff = G.S.staff.filter(o => o !== z); G.S.crypt.push(r); if (inHouse(z)) puff(z.x, z.y, 40, '#b9a0d0', 16); sfx('whoosh'); toast(z.name + ' went back to the crypt.', 'skull'); G.save(); };
  /* the Meat Locker: ordinary zombies on ice, to make room for new ones. They come back exactly as they left */
  G.freeze = z => {
    const S = G.S; if (D.monsters[z.cls]) return G.sendHome(z); const no = !S.staff.includes(z) || z.me ? 'x' : S.staff.length < 2 ? 'Somebody has to run this place.' : !inHouse(z) ? z.name + ' is out on a raid.' : z.rage ? z.name + ' is out of control. Feed them first.' : S.locker.length >= D.locker.size ? 'The Meat Locker is full.' : '';
    if (no) { sfx('error'); if (no !== 'x') toast(no, 'warning', 'bad'); return false; }
    endTask(z, true); if (z.inBed || z.spot) wake(z); const r = strip(z); r.resting = false; S.staff = S.staff.filter(o => o !== z); S.locker.push(r); puff(z.x, z.y, 40, '#bfeaff', 18); sfx('whoosh'); toast(z.name + ' is on ice in the Meat Locker.', 'staff'); G.save(); return true;
  };
  G.thaw = id => {
    const S = G.S, i = S.locker.findIndex(z => z.id === id); if (i < 0) return false; if (G.staffCount() >= G.staffCap()) { sfx('error'); toast('No room for more zombies. Expand or buy Staff Bunks.', 'staff', 'bad'); return false; }
    const z = Object.assign(S.locker.splice(i, 1)[0], { x: W() - 1.5, y: DOOR + .5, dir: 1, anim: 'idle', at: 0, task: null, path: null }); S.staff.push(z); puff(z.x, z.y, 50, '#bfeaff', 18); sfx('zombie'); toast('<b>' + z.name + '</b> has thawed out!', 'staff', 'gold'); G.save(); return true;
  };
  // the player's own chef. Changing who it is keeps the name, unless it was never changed
  G.setChef = av => {
    const a = D.chefs[av], S = G.S, was = S.chef; if (!a || was && was.av === av) return false; const need = Math.max(a.lvl, D.chefLvl); if (S.level < need) { sfx('error'); toast('Unlocks at level ' + need, 'lock', 'bad'); return false; }
    if (was) { if (was.name === D.chefs[was.av].name) was.name = a.name; Object.assign(was, { av, look: chefLook(av) }); } else S.chef = mkStaff(a.name, 'chef', chefLook(av), [1, 1, 1], { x: W() - 1.5, y: DOOR + .5, me: true, av });
    puff(S.chef.x, S.chef.y, 45, '#fff3a8', 18); sfx('unlock'); G.save(); return true;
  };
  G.fire = z => { if (z.me) return; if (D.monsters[z.cls]) return G.sendHome(z); endTask(z, true); G.S.staff = G.S.staff.filter(o => o !== z); puff(z.x, z.y, 40, '#b9a0d0', 16); const r = 20 + z.up * 25; G.S.cash += r; toast(z.name + ' returned to the grave. +$' + r, 'skull'); };
  function calm(z) { z.rage = false; z.hunger = Math.min(z.hunger, 45); z.path = null; z.task = null; fxText(z.x, z.y, 95, 'Phew...', '#b9ff8a'); }
  const slow = z => (z.me ? .7 : 1) * (z.role === 'auto' ? .8 : 1) * (z.e < 20 ? .65 : 1);
  G.walkSpeed = z => (1.35 + z.spd * .16) * (z.cls === 'runner' ? 1.25 : z.cls === 'werewolf' ? 1.5 : 1) * slow(z);
  const work = (z, s) => s / ((.75 + z.spd * .07) * slow(z));
  function endTask(z, abort) { const t = z.task; z.task = null; z.path = null; z.carry = null; if (abort && t && t.abort) t.abort(); }
  function setTask(z, name, steps, valid, abort) { z.task = { name, steps, i: 0, valid, abort, start: true }; }
  function runTask(z, dt) {
    const t = z.task; if (t.valid && !t.valid()) { endTask(z, true); return; }
    const s = t.steps[t.i]; if (!s) { endTask(z); return; }
    if (t.start) {
      t.start = false; t.w = 0;
      if (s.go || s.tile) { z.path = path(z.x, z.y, s.go ? adj(s.go) : at(s.tile[0], s.tile[1])); if (!z.path) { endTask(z, true); z.think = 1.5; return; } if (s.onto) z.path.push(s.onto); t.rev = G.rev; }
      if (s.anim && !s.go && !s.tile) setAnim(z, s.anim);
    }
    if (s.go || s.tile) {
      if (t.rev !== G.rev) { t.start = true; return; }
      setAnim(z, z.carry ? 'carry' : 'walk');
      if (follow(z, dt, G.walkSpeed(z))) { if (s.go) { const [x, y] = G.center(s.go); face(z, x, y); } t.i++; t.start = true; }
    } else if (s.work !== undefined) {
      t.w += dt; if (s.tick) s.tick(dt); z.prog = s.work > 0 && s.work < 90 ? t.w / s.work : 0;
      if (t.w >= s.work || (s.until && s.until())) { z.prog = 0; t.i++; t.start = true; }
    } else if (s.run) { if (s.run() === false) { endTask(z, true); return; } t.i++; t.start = true; if (z.task === t && t.i >= t.steps.length) endTask(z); } // finished: end here, or the check above would call it off and hand the plate back
  }
  /* task makers: each returns true when it found something to do */
  const near = (z, l) => l.sort((a, b) => Math.hypot(a.x - z.x, a.y - z.y) - Math.hypot(b.x - z.x, b.y - z.y))[0];
  const cookRate = z => (z.cls === 'witch' ? 2 : 1) * (z.role === 'cook' ? 1 + (z.cls === 'gutbuster' ? .8 : .4) * slow(z) : z.cls === 'gutbuster' ? 1.5 : 1);
  const plated = () => items('counter').some(c => c.dish && !c.dish.bad && c.dish.n - (c.dish.res || 0) > 0);
  // a Cook leaves a pot only when worn out or starving. An All-Rounder also leaves when too few others can serve or clean
  function mustLeave(z) {
    if (z.e <= 6 || (z.hunger > 80 && plated())) return true; if (z.role === 'cook') return false;
    const free = role => G.crew().filter(o => o !== z && inHouse(o) && !o.rage && !o.resting && (o.role === 'auto' || o.role === role) && !(o.task && o.task.pot)).length;
    return (plated() && G.customers.filter(c => c.state === 'wait' && !c.claim).length > 2 * free('serve')) || items('chair').filter(c => c.dirty && !c.claim).length > 2 * free('clean');
  }
  // the zombie standing at this stove right now. Food only cooks while there is one
  G.cookAt = s => G.crew().find(z => { const t = z.task; return t && t.pot === s && t.steps[t.i] && t.steps[t.i].tend; });
  G.canCook = () => G.crew().some(z => ['auto', 'cook'].includes(z.role));
  const tasks = {
    serve(z) {
      const dishes = items('counter').filter(c => c.dish && c.dish.n - (c.dish.res || 0) > 0 && !c.dish.bad); if (!dishes.length) return false;
      const w = G.customers.filter(c => c.state === 'wait' && !c.claim).sort((a, b) => a.pat - b.pat)[0]; if (!w) return false;
      const ct = dishes.find(c => c.dish.r === w.crave) || near(z, dishes), r = ct.dish.r, dish = ct.dish, v = dish.v; let took = false;
      w.claim = z.id; dish.res = (dish.res || 0) + 1;
      setTask(z, 'serve', [{ go: ct }, { work: work(z, .35), anim: 'idle' }, { run() { if (ct.dish !== dish || dish.n < 1) return false; dish.n--; dish.res = Math.max(0, dish.res - 1); took = true; z.carry = r; if (dish.n <= 0) ct.dish = null; } }, { go: w.seat }, { run() { deliver(z, w, r, v); } }],
        () => w.state === 'wait' && w.claim === z.id && w.seat, () => { if (w.claim === z.id) w.claim = null; if (!took) dish.res = Math.max(0, (dish.res || 0) - 1); else if (ct.dish === dish) dish.n++; else if (!ct.dish) { dish.n = 1; dish.res = 0; ct.dish = dish; } });
      return true;
    },
    plate(z) {
      const s = near(z, items('stove').filter(i => i.cook && i.cook.phase === 'ready' && !i.claim && G.findCounter(i.cook.r, i.cook.v))); if (!s) return false; const c = s.cook; s.claim = z.id;
      setTask(z, 'cook', [{ go: s }, { work: work(z, .7), anim: 'cook' }, { run() { delete s.claim; return G.plate(s); } }], () => s.cook === c && c.phase === 'ready', () => { if (s.claim === z.id) delete s.claim; }); return true;
    },
    // one zombie per pot, from prep until it is done. When furniture moves (G.rev) they let go and walk back to it. Pots that are already cooking come first
    cook(z) {
      const l = items('stove').filter(i => i.cook && ['prep', 'cook'].includes(i.cook.phase) && !isSlow(i.cook) && !i.claim), on = l.filter(i => i.cook.phase === 'cook'), s = near(z, on.length ? on : l); if (!s) return false; const c = s.cook; s.claim = z.id;
      setTask(z, 'cook', [{ go: s }, { work: work(z, 2.2) / (z.cls === 'gutbuster' ? 1.5 : 1), anim: 'cook', until: () => c.phase === 'cook' }, { run() { G.beginStove(s); } },
        { work: 9999, anim: 'cook', tend: true, tick(dt) { const raw = c.t < c.dur; c.t += dt * cookRate(z); if (raw && c.t >= c.dur) grow(z, 'cooked', D.growth.cook); }, until: () => c.t >= c.dur || z.task.rev !== G.rev || mustLeave(z) }, { run() { delete s.claim; } }], () => s.cook === c && ['prep', 'cook'].includes(c.phase) && G.S.items.includes(s), () => { if (s.claim === z.id) delete s.claim; });
      z.task.pot = s; return true;
    },
    clean(z) {
      const l = [...items('chair').filter(c => c.dirty && !c.claim), ...G.S.messes.filter(m => !m.claim), ...G.S.items.filter(i => !i.claim && ((i.cook && i.cook.phase === 'spoiled') || (i.dish && i.dish.bad)))]; const o = near(z, l), mess = o && o.k !== undefined && !o.type; if (!o) return false;
      if (mess && !path(z.x, z.y, at(o.x, o.y))) { G.S.messes = G.S.messes.filter(m => m !== o); return false; } // furniture shut this spill in: drop it, or every zombie would try for it forever
      o.claim = z.id; const was = [o.cook, o.dish, o.dirty], dur = work(z, 1.5) / (1 + Math.min(3, countHas('clean')) * .25) / (.85 + z.str * .04);
      setTask(z, 'clean', [mess ? { tile: [o.x, o.y] } : { go: o }, { work: dur, anim: mess ? 'mop' : 'clean' }, { run() { cleanUp(o, z.x, z.y, z.me); grow(z, 'cleaned', D.growth.clean); } }], () => mess ? G.S.messes.includes(o) : G.S.items.includes(o) && o.cook === was[0] && o.dish === was[1] && o.dirty === was[2], () => { if (o.claim === z.id) delete o.claim; }); return true; // stop if someone else cleared it, or new food would be thrown away
    },
    eat(z) {
      const c = near(z, items('counter').filter(i => i.dish && !i.dish.bad && i.dish.n - (i.dish.res || 0) > 0)); if (!c) return false; const dish = c.dish;
      setTask(z, 'eat', [{ go: c }, { run() { if (c.dish !== dish || dish.n < 1) return false; dish.n--; if (dish.n <= 0) c.dish = null; z.hunger = Math.max(0, z.hunger - 60); sfx('eat'); fxText(z.x, z.y, 95, 'Snack!', '#ffd27a', 'drumstick'); } }, { work: 1.2, anim: 'idle' }]); return true;
    },
    guard(z) {
      const th = [...G.hunters.filter(h => h.state !== 'out'), ...G.S.staff.filter(o => o.rage && inHouse(o)), ...G.customers.filter(c => c.state === 'dash' && c.x < W())]; if (!th.length) return false; const o = near(z, th); z.foe = o; return true;
    }
  };
  const order = { auto: ['serve', 'plate', 'clean', 'cook'], cook: ['plate', 'cook'], serve: ['serve'], clean: ['clean'], guard: ['guard'] };
  function cleanUp(o, x, y, byChef) {
    if (o.k !== undefined && !o.type) G.S.messes = G.S.messes.filter(m => m !== o); else if (o.dirty) o.dirty = false; else return tossDish(o);
    delete o.claim; bump('cleaned'); if (!byChef) G.addXP(1, x, y); sfx('clean'); puff(x, y, 20, '#d8f6ff', 5); emit('cleaned');
  }
  G.tapClean = o => { const c = o.type ? G.center(o) : [o.x + .5, o.y + .5]; cleanUp(o, c[0], c[1]); };
  function deliver(z, c, r, v) {
    c.state = 'eat'; c.ate = r; c.ateV = v; c.eat = rnd(5.5, 8.5) * ver(v).eat; c.claim = null; c.seat.food = r; c.byChef = !!z.me; z.carry = null; grow(z, 'served', D.growth.serve); c.starServed = z.cls === 'star' ? 1.3 : z.cls === 'pumpkin' ? 2 : 0; sfx('plate');
    if (c.crave === r) { fxText(c.x, c.y, 100, 'My favourite!', '#ff9ad0', 'heart'); sfx('happy'); }
  }
  function napSpot(z) { // first free place in the line outside, two rows if the staff is large
    const used = G.S.staff.filter(o => o !== z && o.spot).map(o => o.spot + '');
    for (let y = 0; y < 2; y++) for (let x = 0; x < W(); x++) if (!used.includes([x, H() + y] + '')) return [x, H() + y]; return [0, H()];
  }
  function goRest(z) {
    z.resting = true;
    const co = G.S.items.find(i => i.type === 'coffin' && !G.S.staff.some(o => o !== z && o.bed === i.id)); z.bed = co ? co.id : null;
    if (co) setTask(z, 'rest', [{ go: co }, { run() { const [x, y] = G.center(co); z.back = [z.x, z.y]; z.x = x; z.y = y; z.inBed = true; z.dir = co.rot; } }, { work: 9999, anim: 'sleep', until: () => done(z) }, { run() { wake(z); } }], () => G.S.items.includes(co), () => wake(z));
    else { z.spot = napSpot(z); setTask(z, 'rest', [{ tile: z.spot }, { run() { z.dir = 1; } }, { work: 9999, anim: 'doze', until: () => done(z) }, { run() { wake(z); } }], null, () => wake(z)); }
  }
  const done = z => z.e >= 99 && z.role !== 'rest';
  function wake(z) { if (z.inBed && z.back) { z.x = z.back[0]; z.y = z.back[1]; } z.inBed = false; z.bed = null; z.spot = null; z.resting = false; }
  G.wake = z => { if (z.role === 'rest') z.role = 'auto'; endTask(z, true); wake(z); };
  G.napNow = z => { endTask(z, true); z.resting = true; };
  function updStaff(z, dt) {
    z.at += dt; if (z.cls === 'skeleton') z.hunger = 0;
    if (z.away > 0) { z.away -= dt; if (z.away <= 0) { z.x = W() + .5; z.y = DOOR + .5; z.task = null; toast(z.name + ' is back from the raid!', 'staff'); setTask(z, 'return', [{ tile: [W() - 1, DOOR] }, { tile: [W() - 2, DOOR] }]); } return; }
    const resting = z.task && z.task.name === 'rest' && (z.anim === 'sleep' || z.anim === 'doze');
    z.hunger = z.cls === 'skeleton' ? 0 : Math.min(100, z.hunger + dt * (resting ? .1 : .2));
    if (resting) z.e = Math.min(100, z.e + dt * (z.inBed ? 5.4 : 1.8) * restMul());
    else z.e = Math.max(0, z.e - dt * (z.task ? .42 : .1) / (.55 + z.en * .11) * (z.cls === 'embalmer' ? .6 : 1) / G.vigor(z));
    if (z.cls === 'dracula' || z.me) z.e = 100; if (z.me) z.hunger = 0;
    if (z.rage) return rage(z, dt);
    if (z.hunger >= 100) { endTask(z, true); wake(z); z.rage = true; z.rageT = 22; z.scared = 0; sfx('zombie'); G.shake = .5; toast(z.name + ' is STARVING and lost control! Tap to feed!', 'warning', 'bad'); emit('rage', z); return; }
    if (z.foe) return fight(z, dt);
    if (z.role === 'guard' && !z.resting && tasks.guard(z)) { endTask(z, true); return; }
    if (z.task) return runTask(z, dt);
    if ((z.think = (z.think || 0) - dt) > 0) { if (z.path && z.path.length) { setAnim(z, 'walk'); follow(z, dt, G.walkSpeed(z) * .6); } else setAnim(z, z.role === 'guard' ? 'guard' : 'idle'); return; }
    if (z.e <= 6 || z.role === 'rest' || z.resting) { if (z.e <= 6) fxText(z.x, z.y, 95, 'So... tired...', '#a9c7ff', 'zzz'); z.path = null; goRest(z); return; }
    if (z.hunger > 62 && tasks.eat(z)) return;
    for (const k of order[z.role] || order.auto) if (tasks[k](z)) return;
    if (z.x >= W() || z.y >= H()) return setTask(z, 'return', [{ tile: [W() - 2, DOOR] }]);
    z.think = rnd(.25, .5);
    if (z.role === 'guard') { const px = W() - 1, py = DOOR + 1 < H() ? DOOR + 1 : DOOR - 1; if (Math.hypot(z.x - px - .5, z.y - py - .5) > 1.5) z.path = path(z.x, z.y, at(px, py)); else { z.path = null; z.dir = 1; setAnim(z, 'guard'); } }
    else if (Math.random() < .22 && !(z.path && z.path.length)) { const tx = Math.floor(rnd(W() - 1)), ty = Math.floor(rnd(H())); if (walk(tx, ty)) z.path = path(z.x, z.y, at(tx, ty)); z.think = rnd(1, 2.5); }
  }
  function chase(z, o, dt, sp) {
    const d = Math.hypot(o.x - z.x, o.y - z.y); if (d < .95) return true;
    z.rp = (z.rp || 0) - dt; if (!z.path || !z.path.length || z.rp <= 0) { z.rp = .5; const tx = Math.floor(o.x), ty = Math.floor(o.y); z.path = path(z.x, z.y, (x, y) => Math.abs(x - tx) + Math.abs(y - ty) <= 1); if (z.path && !z.path.length) return true; }
    if (z.path) follow(z, dt, sp); return false;
  }
  function rage(z, dt) {
    z.rageT -= dt; setAnim(z, 'rage'); const v = near(z, G.customers.filter(c => c.x < W() && !['flee', 'infect', 'leave'].includes(c.state)));
    if (v && chase(z, v, dt, 2.6)) { G.scare(v); addRep(-1.6); z.scared++; sfx('scream'); z.path = null; }
    if (z.rageT <= 0 || z.scared >= 4) { calm(z); z.e = Math.max(5, z.e - 30); toast(z.name + ' calmed down... for now.', 'staff'); }
  }
  function fight(z, dt) {
    const o = z.foe, dead = o.kind === 'staff' ? !o.rage : o.kind === 'hunter' ? (o.hp <= 0 || o.state === 'out') : o.state !== 'dash';
    if (dead || z.e <= 2 || o.gone) { z.foe = null; z.path = null; return; }
    setAnim(z, 'walk');
    if (chase(z, o, dt, G.walkSpeed(z) * 1.5)) { face(z, o.x, o.y); setAnim(z, 'fight'); z.hitT = (z.hitT || 0) - dt; if (z.hitT <= 0) { z.hitT = .6; if (o.kind === 'staff') { calm(o); o.hunger = 60; } else if (o.kind === 'hunter') hitHunter(o, z.str * .5 * (z.cls === 'bruiser' ? 1.35 : 1)); else G.catchDasher(o); z.e = Math.max(0, z.e - 1.5); } }
  }

  /* ---------- hunters ---------- */
  G.spawnHunter = () => { const a = outsideActor('hunter'); a.kind = 'hunter'; a.maxhp = a.hp = 6 + G.S.level * 1.1; a.state = 'in'; a.path = path(a.x, a.y, at(W() - 2, DOOR)); a.sp = 2; a.life = 40; if (!a.path) return; G.hunters.push(a); toast('A zombie hunter is coming! Tap to fight!', 'warning', 'bad'); sfx('angry'); emit('hunter'); };
  const hitHunter = G.hitHunter = (h, n) => {
    if (h.state === 'out') return; h.hp -= n; h.hurt = .2; sfx('whoosh'); fxText(h.x + rnd(-.3, .3), h.y, 90, pick(['BONK!', 'CHOMP!', 'POW!', 'SPLAT!']), '#ffb14a'); G.shake = .15;
    if (h.hp <= 0) { h.state = 'out'; bump('hunters'); const c = 25 + G.S.level * 8; G.addCash(c, h.x, h.y); G.addXP(15 + G.S.level * 2, h.x, h.y); if (Math.random() < .3) { G.S.brains++; fxText(h.x, h.y, 120, '+1', '#ff9ad0', 'brain'); } h.top = Math.random() < .5; goHome(h, 'out', 4); sfx('win'); }
  };
  function updHunter(h, dt) {
    h.at += dt; h.hurt = Math.max(0, (h.hurt || 0) - dt);
    if (h.state === 'out') { setAnim(h, 'flee'); if (!h.path || follow(h, dt, h.sp)) h.gone = true; return; }
    h.life -= dt; if (h.life <= 0) { goHome(h, 'out', 2.4); return; }
    if (h.state === 'in') { setAnim(h, 'walk'); if (follow(h, dt, h.sp)) h.state = 'hunt'; return; }
    const v = near(h, G.S.staff.filter(z => inHouse(z) && z.e > 1 && !z.inBed && z.y < H() && z.x < W())); if (!v) { setAnim(h, 'idle'); return; }
    setAnim(h, 'walk');
    if (chase(h, v, dt, 1.7)) { face(h, v.x, v.y); setAnim(h, 'fight'); h.hitT = (h.hitT === undefined ? .8 : h.hitT) - dt; if (h.hitT <= 0) { h.hitT = 1.4; const dmg = 9 / (1 + v.str * .06) / G.vigor(v); v.e = Math.max(0, v.e - dmg); fxText(v.x, v.y, 95, '-' + Math.round(dmg), '#ff7a7a', 'bolt'); sfx('whoosh'); if (v.str > 0 && v.task && v.task.name === 'rest') G.wake(v); hitHunter(h, v.str * .12); } }
  }

  /* ---------- building ---------- */
  G.rev = 0; const changed = () => { G.gridDirty = true; G.rev++; }; // the background only needs a redraw for expand and setStyle
  G.canPlace = (type, x, y, rot, ignore) => {
    const d = D.furniture[type], [w, h] = foot(type, rot);
    for (let a = 0; a < w; a++) for (let b = 0; b < h; b++) if (!inRoom(x + a, y + b)) return 'Out of bounds';
    if (!d.flat && x <= W() - 1 && x + w > W() - 1 && y <= DOOR && y + h > DOOR) return 'Blocks the entrance';
    const over = G.S.items.some(i => { if (i === ignore || !!def(i).flat !== !!d.flat) return false; const [iw, ih] = foot(i.type, i.rot); return x < i.x + iw && x + w > i.x && y < i.y + ih && y + h > i.y; });
    if (over) return 'Space is taken';
    if (d.flat) return '';
    // everything people use must still be reachable from the door
    const blocked = new Set(); G.S.items.forEach(i => { if (i !== ignore && !def(i).flat) cells(i).forEach(c => blocked.add(c + '')); });
    const mine = { type, x, y, rot }; cells(mine).forEach(c => blocked.add(c + ''));
    const seen = new Set([[W() - 1, DOOR] + '']), q = [[W() - 1, DOOR]];
    for (let i = 0; i < q.length; i++) VEC.forEach(v => { const n = [q[i][0] + v[0], q[i][1] + v[1]], k = n + ''; if (inRoom(n[0], n[1]) && !blocked.has(k) && !seen.has(k)) { seen.add(k); q.push(n); } });
    const need = [...G.S.items.filter(i => i !== ignore), mine].filter(i => ['chair', 'stove', 'counter'].includes(def(i).cat) || i.type === 'coffin');
    if (need.some(i => !cells(i).some(([a, b]) => VEC.some(v => seen.has([a + v[0], b + v[1]] + ''))))) return 'Would block the way';
    return '';
  };
  const unstick = () => { if (G.gridDirty) rebuild(); [...G.crew().filter(inHouse), ...G.customers, ...G.hunters].forEach(a => { if (a.inBed || (a.seat && a.state !== 'enter') || a.x >= W() || a.y >= H()) return; const x = Math.floor(a.x), y = Math.floor(a.y); if (!walk(x, y)) { let best = null, bd = 99; for (let i = 0; i < W(); i++) for (let j = 0; j < H(); j++) if (walk(i, j)) { const d = Math.hypot(i - x, j - y); if (d < bd) { bd = d; best = [i, j]; } } if (best) { a.x = best[0] + .5; a.y = best[1] + .5; } } if (a.path && a.path.length) { if (a.kind === 'customer') { if (a.state === 'enter') { const p = path(a.x, a.y, adj(a.seat)); if (p) { p.push([a.seat.x, a.seat.y]); a.path = p; } else { leaveSeat(a); goHome(a); } } else goHome(a, a.state, a.sp); } else a.path = null; } }); };
  G.priceOf = t => { const d = D.furniture[t]; return d.brains ? { n: d.brains, cur: 'brains' } : { n: d.cost, cur: 'cash' }; };
  G.buy = (type, x, y, rot) => {
    const why = G.canPlace(type, x, y, rot); if (why) { sfx('error'); toast(why, 'warning', 'bad'); return null; }
    const free = G.S.inv[type] > 0; if (free) G.S.inv[type]--; else { const p = G.priceOf(type); if (!G.spend(p.n, p.cur)) return null; if (p.cur === 'cash') bump('spent', p.n); }
    const i = { id: uid++, type, x, y, rot }; G.S.items.push(i); changed(); unstick(); const [cx, cy] = G.center(i); puff(cx, cy, 10, '#e8d9b0', 10); sfx('place'); if (!free) G.addXP(3, cx, cy); emit('placed', i); return i;
  };
  const evict = i => { G.customers.forEach(c => { if (c.seat && (c.seat === i || G.seatTable(c.seat) === i) && c.state !== 'infect') { leaveSeat(c); c.claim = null; goHome(c); } }); G.S.staff.forEach(z => { if (z.bed === i.id) G.wake(z); }); };
  G.move = (i, x, y, rot) => { const why = G.canPlace(i.type, x, y, rot, i); if (why) { sfx('error'); toast(why, 'warning', 'bad'); return false; } if (i.x !== x || i.y !== y || i.rot !== rot) evict(i); i.x = x; i.y = y; i.rot = rot; changed(); unstick(); sfx('place'); return true; };
  G.sellValue = i => def(i).brains ? def(i).brains * 60 : Math.round(def(i).cost * .5);
  const removable = i => { if (['stove', 'counter'].includes(def(i).cat) && items(def(i).cat).length <= 1) { sfx('error'); toast('You need at least one of those!', 'warning', 'bad'); return false; } if (def(i).store && G.S.fridge.length > G.fridgeSpace() - def(i).store) { sfx('error'); toast('There is food in there! Serve or learn it first.', 'fridge', 'bad'); return false; } return true; };
  // put furniture away for later instead of selling it. Food on it has to go first, so nothing paid for disappears
  G.stow = i => { if (!G.S.items.includes(i) || !removable(i)) return false; if (!(i.cook || i.dish)) G.emptyTill(i); if (i.cook || i.dish) { sfx('error'); toast('There is food on it! Finish or clear that first.', 'warning', 'bad'); return false; } evict(i); G.S.items = G.S.items.filter(o => o !== i); G.S.inv[i.type] = (G.S.inv[i.type] || 0) + 1; const [x, y] = G.center(i); puff(x, y, 15, '#cbb8a0', 10); changed(); sfx('place'); G.save(); return true; };
  G.sellStored = t => { if (!(G.S.inv[t] > 0)) return false; G.S.inv[t]--; const v = G.sellValue({ type: t }); G.S.cash += v; sfx('coin'); toast(D.furniture[t].name + ' sold for $' + v, 'cash'); G.save(); return true; };
  G.sell = i => { if (!G.S.items.includes(i) || !removable(i)) return false; G.emptyTill(i); evict(i); G.S.items = G.S.items.filter(o => o !== i); const v = G.sellValue(i), [x, y] = G.center(i); G.S.cash += v; fxText(x, y, 40, '+$' + v, '#c8ff6a'); puff(x, y, 15, '#cbb8a0', 10); changed(); sfx('coin'); return true; };
  G.expand = () => { const n = D.expansions[G.S.exp + 1]; if (!n) return; if (G.S.level < n.lvl) { sfx('error'); return toast('Unlocks at level ' + n.lvl, 'lock', 'bad'); } if (!G.spend(n.cost)) return; bump('spent', n.cost); const ow = W(), oh = H(); G.S.exp++; [...G.customers, ...G.hunters, ...G.walkers].forEach(a => { if (a.x >= ow) { a.x += W() - ow; } if (a.path) a.path = a.path.map(([x, y]) => x >= ow ? [x + W() - ow, y] : [x, y]); }); changed(); G.bgDirty = true; G.S.staff.forEach(z => { if (z.spot || z.y >= oh) { endTask(z, true); z.x = W() - .5; z.y = DOOR + .5; z.resting = z.e < 60; } }); G.customers.forEach(c => { if (c.state === 'enter') { rebuild(); const p = path(c.x, c.y, adj(c.seat)); if (p) { p.push([c.seat.x, c.seat.y]); c.path = p; } } else if (['leave', 'flee', 'dash'].includes(c.state)) goHome(c, c.state, c.sp); }); sfx('unlock'); G.addXP(25); emit('expanded'); return true; };
  // hang something on a wall, or 'bare' to leave the place empty. A design is paid for the first time only
  G.hang = (k, id) => {
    const S = G.S, a = id === 'bare' ? { cost: 0 } : D.wallarts[id]; if (!a || S.hung[k] === id) return false;
    if (a.cost && !S.owned[id]) { if (S.level < a.lvl || !G.spend(a.cost)) return false; bump('spent', a.cost); S.owned[id] = 1; }
    S.hung[k] = id; G.bgDirty = true; sfx('place'); G.save(); return true;
  };
  G.setStyle = (kind, id) => { const t = D[kind + 's'][id]; if (!G.S.owned[id]) { if (!G.spend(t.cost)) return false; bump('spent', t.cost); G.S.owned[id] = 1; sfx('unlock'); } G.S[kind] = id; G.bgDirty = true; sfx('place'); return true; };
  G.perkCost = k => Math.round(D.perks[k].cost * Math.pow(D.perks[k].mult, perk(k)));
  G.buyPerk = k => { if (perk(k) >= D.perks[k].max || !G.spend(G.perkCost(k))) return false; G.S.perks[k] = perk(k) + 1; sfx('upgrade'); return true; };
  // why buying this now would do nothing, or '' when it would help. Checked first, so nobody pays for no effect
  const unfinished = () => items('stove').filter(s => s.cook && ['prep', 'cook'].includes(s.cook.phase) && s.cook.t < s.cook.dur);
  const noUse = k => k === 'energy' && !G.S.staff.some(z => z.e < 85 || z.hunger > 25 || z.rage) ? 'Nobody is tired or hungry.'
    : k === 'rush' && !G.S.open ? 'Open your restaurant first.' : k === 'rush' && G.rush > 0 ? 'Rush Hour is already running.'
      : k === 'instant' && !unfinished().length ? 'Nothing is cooking.' : '';
  G.buyPremium = k => {
    const p = D.premium[k], S = G.S, no = noUse(k); if (no) { sfx('error'); toast(no + ' No brains spent.', p.icon, 'bad'); return false; }
    if (!G.spend(p.brains, 'brains')) return false; sfx('unlock');
    if (k === 'energy') {
      S.staff.forEach(z => { z.e = 100; z.hunger = 0; if (z.rage) calm(z); if (inHouse(z)) { if (z.resting && z.role !== 'rest') G.wake(z); fxText(z.x, z.y, 95, 'Zap!', '#ffe27a', 'bolt'); } });
      const bed = S.staff.some(z => inHouse(z) && z.role === 'rest'), out = S.staff.some(z => !inHouse(z));
      toast('Zap! Every zombie is fed and full of energy.' + (bed ? ' Those whose job is Rest stay in bed.' : '') + (out ? ' Raiders still need time to come back.' : ''), 'bolt', 'gold');
    }
    if (k === 'rush') G.rush = 60;
    if (k === 'instant') { const l = unfinished(); l.forEach(s => { s.cook.phase = 'cook'; s.cook.t = isSlow(s.cook) ? Math.min(s.cook.dur, s.cook.t + 1800) : s.cook.dur; }); const slow = l.filter(s => s.cook.t < s.cook.dur).length; toast(slow < l.length ? 'Your food is ready!' + (slow ? ' Slow dishes jumped ahead 30 minutes.' : '') : 'Your slow dishes jumped ahead 30 minutes.', 'stove', 'gold'); }
    if (k === 'cash_s') { const c = 200 + S.level * 120; S.cash += c; toast('+$' + c, 'cash'); }
    if (k === 'crate') { const loot = [], g = pick(Object.keys(D.ingredients)), n = 2 + Math.floor(rnd(3)); S.ingr[g] = (S.ingr[g] || 0) + n; loot.push({ icon: g, name: n + 'x ' + D.ingredients[g].name }); const c = Math.round(rnd(80, 200) * S.level); S.cash += c; loot.push({ icon: 'cash', name: '$' + c }); if (Math.random() < .3) { const f = pick(['gargoyle', 'gargoyle', 'disco', 'golden_brain']); S.inv[f] = (S.inv[f] || 0) + 1; loot.push({ furn: f, name: D.furniture[f].name + ' (free in Build)' }); } else { const f = pick(Object.keys(D.furniture).filter(q => D.furniture[q].cat === 'decor' && !D.furniture[q].rare && D.furniture[q].lvl <= S.level + 3)); S.inv[f] = (S.inv[f] || 0) + 1; loot.push({ furn: f, name: D.furniture[f].name + ' (free in Build)' }); } emit('loot', { title: 'Coffin Crate!', loot }); }
    return true;
  };

  /* ---------- raids ---------- */
  G.raidChance = (r, team) => { const p = team.reduce((a, z) => a + G.power(z), 0); return team.length ? clamp(.5 + (p - r.def) / (r.def * .8), .02, .98) : 0; };
  // called when the fight starts: raiders leave the restaurant
  G.raidStart = (r, team) => {
    const st = G.S.rivals[r.id] = G.S.rivals[r.id] || { cd: 0, wins: 0 };
    team.forEach(z => { endTask(z, true); wake(z); z.foe = null; z.away = r.rec; }); st.cd = r.friend ? r.cd : r.cd * .5; bump('raids'); G.save();
  };
  // called with DH.Raid's result: pays out and sets recovery times
  G.raidEnd = (r, team, out) => {
    const S = G.S, win = out.win, st = S.rivals[r.id], res = { win, retreated: out.retreated, rival: r, loot: [], xp: 0 };
    team.forEach(z => {
      const o = out.team.find(t => t.id === z.id) || { e: 5, ko: true };
      z.e = clamp(o.e, 3, 100); z.hunger = clamp(z.hunger + 8 - out.eaten * 6, 0, 90);
      z.away = (o.ko ? r.rec * 2 : r.rec * .4) * (1 - Math.min(.4, z.en * .025)); if (o.ko) { z.e = 5; res.loot.push({ icon: 'zzz', name: z.name + ' was knocked out' }); }
      const x = D.growth; if (o.ate) grow(z, 'ate', 0, o.ate); if (o.ko) grow(z, 'ko', 0); if (grow(z, 'raids', x.raid + (win ? x.win : 0) + (o.ate || 0) * x.bite)) res.loot.push({ icon: 'staff', name: z.name + ' reached level ' + G.zLevel(z) });
      if (!o.ko && win && Math.random() < .25) { z.str = Math.min(20, z.str + 1); res.loot.push({ icon: 'muscle', name: z.name + ' got stronger!' }); }
    });
    let cash = Math.round(out.cash || 0); st.cd = r.friend ? st.cd : r.cd * (win ? 1 : .5);
    // stolen food waits in S.loot (saved) until the player serves or learns each dish
    (out.stolen || []).forEach(d => {
      if (!D.recipes[d.r] || !(d.n > 0)) return; const had = S.loot.find(l => l.r === d.r);
      if (had) had.n += d.n; else S.loot.push({ r: d.r, n: d.n });
    });
    if (win) {
      if (!r.friend) { if (S.poach.id === r.id) { S.poach.id = ''; res.loot.push({ icon: 'heart', name: 'Your customers are back' }); } if (!S.poach.id) S.poach.t = 0; }
      st.wins++; bump('raidsWon'); cash += Math.round(rnd(r.cash[0], r.cash[1])); res.xp = r.xp;
      const g = {}; r.ingr.forEach(i => { g[i] = (g[i] || 0) + 1 + Math.floor(rnd(2)); }); for (const k in g) { S.ingr[k] = (S.ingr[k] || 0) + g[k]; res.loot.push({ icon: k, name: g[k] + 'x ' + D.ingredients[k].name }); }
      if (!r.friend && (st.wins === 1 || Math.random() < .3)) { S.brains += 2; res.loot.push({ icon: 'brain', name: '2 Brains' }); }
      if (r.rare && Math.random() < r.rareP + (st.wins === 3 ? 1 : 0)) { S.inv[r.rare] = (S.inv[r.rare] || 0) + 1; res.loot.push({ furn: r.rare, name: 'RARE: ' + D.furniture[r.rare].name }); }
    }
    if (cash) { S.cash += cash; bump('earned', cash); res.loot.unshift({ icon: 'cash', name: '$' + cash }); }
    G.save(); return res;
  };
  /* rivals left alone too long lure customers away. Counted in play time, so nobody comes back to a robbed cafe */
  G.poacher = () => D.rivals.find(r => r.id === G.S.poach.id) || null;
  function poachTick(dt) {
    const S = G.S, p = S.poach, c = D.poach; if (S.level < c.lvl || S.tut < 90 || !S.open) return; p.t += dt;
    if (p.id) { if (p.t >= c.stay) { toast(G.poacher().name + ' ended their lunch special. Your customers are back.', 'heart'); p.id = ''; p.t = 0; } return; }
    if (p.t < c.after) return; const team = S.staff.map(z => ({ m: G.might(z) })).sort((a, b) => b.m - a.m).slice(0, 6).reduce((a, z) => a + z.m, 0), l = D.rivals.filter(r => r.lvl <= S.level && r.def <= team);
    const r = (l.length ? l : [D.rivals[0]]).slice().sort((a, b) => ((S.rivals[a.id] || {}).wins || 0) - ((S.rivals[b.id] || {}).wins || 0) || b.def - a.def)[0]; // one they can beat, the least beaten first
    p.id = r.id; p.t = 0; if (S.rivals[r.id]) S.rivals[r.id].cd = 0; sfx('angry'); toast(`<b>${r.name}</b> is stealing your customers with a cheap lunch special! Win a raid there to stop it.`, 'warning', 'bad');
  }
  function mastered(r) {
    const was = G.stars(r); G.S.made[r] = (G.S.made[r] || 0) + (D.recipes[r].slow || 1); const s = G.stars(r); if (s === was) return;
    if (s === D.mastery.length) G.S.brains += 2; sfx('achievement'); toast(s === D.mastery.length ? `You mastered <b>${D.recipes[r].name}</b>! It sells for $${G.price(r)}. +2 brains` : `<b>${D.recipes[r].name}</b> earned star ${s}. It now sells for $${G.price(r)}`, r, 'gold');
  }

  // a cookbook has as many stars as its worst dish
  G.bookStars = b => Math.min(...b.dishes.map(G.stars));
  G.bookTick = () => D.books.forEach(b => { const n = G.S.books[b.id] || 0; if (n >= G.bookStars(b)) return; G.S.books[b.id] = n + 1; G.S.brains += D.bookPay[n]; sfx('achievement'); toast(`<b>${b.name}</b>: every dish has ${n + 1} star${n ? 's' : ''}! +${D.bookPay[n]} brains`, 'recipes', 'gold'); });

  /* ---------- tombstones: help during a raid. Uses come back a day after the first one was spent ---------- */
  G.tomb = k => {
    const S = G.S, cap = S.items.reduce((a, i) => a + (def(i).boost === k ? def(i).uses : 0), 0), now = Date.now(); let t = S.tomb[k];
    if (t && now >= t.until) { delete S.tomb[k]; t = null; } if (t) t.until = Math.min(t.until, now + 24 * HOUR); // a clock that was wrong for a while cannot lock them for longer than a day
    return { cap, left: Math.max(0, cap - (t ? t.n : 0)), until: t ? t.until : 0 };
  };
  G.useTomb = k => { if (!G.tomb(k).left) return false; const t = G.S.tomb[k] = G.S.tomb[k] || { n: 0, until: Date.now() + 24 * HOUR }; t.n++; G.save(); return true; };

  /* ---------- orders: food taken off the counters in bulk ---------- */
  const spare = r => items('counter').filter(c => c.dish && c.dish.r === r && !c.dish.bad && c.dish.n - (c.dish.res || 0) > 0); // portions a zombie is already fetching stay put
  G.portions = r => spare(r).reduce((a, c) => a + c.dish.n - (c.dish.res || 0), 0);
  G.takePortions = (r, most) => {
    let left = most; spare(r).sort((a, b) => G.price(r, a.dish.v) - G.price(r, b.dish.v)).forEach(c => { const k = Math.min(left, c.dish.n - (c.dish.res || 0)); c.dish.n -= k; left -= k; if (c.dish.n <= 0) c.dish = null; }); return most - left;
  };
  // add food that is not from a stove to the pile waiting for a choice (S.loot)
  G.gainDish = (r, n) => { const had = G.S.loot.find(l => l.r === r); if (had) had.n += n; else G.S.loot.push({ r, n }); };
  // times are real ones, so a job also runs while the game is closed. The clamps stop a changed clock from freezing the board
  const HOUR = 36e5;
  /* ---------- reviews, daily bonus and furniture sets ---------- */
  const total = t => G.S.stats[D.review.tasks[t.k].stat] || 0;
  G.taskHave = t => t.paid ? t.n : clamp(total(t) - t.base, 0, t.n);
  G.bonusStars = () => G.S.level >= D.review.lvl ? G.S.review.stars : 0;
  const newTasks = () => { const S = G.S, T = D.review.tasks, l = Object.keys(T).filter(k => !T[k].open || T[k].open(S)); return Array.from({ length: D.review.size }, () => { const k = l.splice(Math.floor(Math.random() * l.length), 1)[0], t = { k, n: T[k].n(S.level), base: 0, paid: false }; t.base = total(t); return t; }); };
  G.reviewTick = () => {
    const S = G.S, V = S.review, c = D.review, now = Date.now(); if (S.level < c.lvl) return;
    V.until = Math.min(V.until, now + c.cap * HOUR); let lost = 0; // a clock that was moved cannot make stars last forever
    while (V.stars && now >= V.until) { V.stars--; V.until += c.hours[2] * HOUR; lost++; }
    if (lost) { toast(lost > 1 ? lost + ' bonus stars faded.' : 'A bonus star faded.', 'star_empty', 'bad'); G.save(); }
    if (!V.tasks.length) { V.tasks = newTasks(); if (!S.stats.reviews) toast('Critics have found you! Tap your stars to see what they want.', 'star', 'gold'); }
    if (!V.tasks.every(t => G.taskHave(t) >= t.n)) return;
    V.until = Math.min((V.stars ? V.until : now) + c.hours[Math.min(V.stars, 2)] * HOUR, now + c.cap * HOUR); V.stars = Math.min(c.max, V.stars + 1); V.tasks = newTasks(); bump('reviews');
    sfx('unlock'); emit('review', { who: pick(c.who), note: pick(c.notes), stars: V.stars }); G.save();
  };
  G.bribe = i => { const t = G.S.review.tasks[i]; if (!t || G.taskHave(t) >= t.n || !G.spend(D.review.bribe, 'brains')) return false; t.paid = true; sfx('unlock'); G.reviewTick(); G.save(); return true; };
  const today = () => { const d = new Date(); return Math.floor((Date.now() - d.getTimezoneOffset() * 6e4) / 864e5); };
  G.cookedToday = () => clamp((G.S.stats.cooked || 0) - G.S.day.base, 0, D.daily.cook);
  G.dayTick = () => {
    const S = G.S, d = S.day, c = D.daily, t = today(); if (S.tut < 90) return;
    if (d.n > t + 1) { d.n = t; d.streak = 1; } // the clock was far ahead: start counting from today
    if (t > d.n) {
      const first = !d.n; d.streak = t === d.n + 1 ? d.streak % c.days + 1 : 1; d.n = t; d.base = S.stats.cooked || 0; d.paid = false;
      if (d.streak >= c.days) { S.brains += c.brains; sfx('unlock'); emit('loot', { title: c.days + ' DAYS IN A ROW!', loot: [{ icon: 'brain', name: c.brains + ' Brains' }] }); }
      else if (!first) toast(`Day ${d.streak} of ${c.days} in a row. Day ${c.days} pays ${c.brains} Brains!`, 'brain', 'gold'); G.save();
    }
    if (!d.paid && G.cookedToday() >= c.cook) { const cash = c.cash(S.level), xp = c.xp(S.level); d.paid = true; G.addCash(cash); emit('loot', { title: 'FRY DAY BONUS!', loot: [{ icon: 'cash', name: '$' + cash }, { icon: 'xp', name: '+' + xp + ' XP' }] }); G.addXP(xp); G.save(); }
  };
  const setTick = () => D.sets.forEach(s => { const k = 'set_' + s.id; if (!G.S.seen[k] && G.setDone(s)) { G.S.seen[k] = 1; sfx('unlock'); toast(`${s.name} set complete! Charm +${s.charm}`, 'star', 'gold'); } });
  G.caterTick = () => {
    const S = G.S, K = S.cater, c = D.catering, now = Date.now(), o = K.order; if (S.level < c.lvl) return;
    if (o) {
      o.until = Math.min(Number(o.until) || 0, now + c.hours * HOUR);
      if (now >= o.until) { // late: what was sent is still paid for
        const cash = Math.round(o.cash * o.have / o.n * c.late); K.order = null; if (cash) G.addCash(cash); toast(cash ? `Catering ran out of time. ${o.who} paid $${cash} for the ${o.have} portions you sent.` : `Catering ran out of time for ${o.who}.`, 'clock', 'bad'); G.save();
      }
    }
    K.next = Math.min(K.next, now + c.renew * HOUR); if (now < K.next) return;
    const l = Object.keys(D.recipes).filter(r => G.known(r) && !D.recipes[r].ingr && !D.recipes[r].slow).sort((a, b) => D.recipes[b].lvl - D.recipes[a].lvl).slice(0, 5), who = c.who.slice();
    K.offers = c.sizes.map((b, i) => { const r = l.splice(Math.floor(Math.random() * l.length), 1)[0], R = D.recipes[r], n = Math.ceil(R.serv * b / 5) * 5; return { r, n, who: who.splice(Math.floor(Math.random() * who.length), 1)[0], cash: Math.round(n * G.price(r) * c.pay / 10) * 10, xp: Math.round(R.xp * b / 2), brains: c.brains[i] }; });
    K.next = now + c.renew * HOUR; G.save();
  };
  G.caterTake = i => { G.caterTick(); const K = G.S.cater, o = K.offers[i]; if (!o || K.order) return false; K.offers.splice(i, 1); K.order = Object.assign({}, o, { have: 0, until: Date.now() + D.catering.hours * HOUR }); sfx('unlock'); G.save(); return true; };
  // sends what is on the counters. Returns { sent, done }, or null when there is nothing to send
  G.caterSend = () => {
    G.caterTick(); const o = G.S.cater.order; if (!o) return null; const sent = G.takePortions(o.r, o.n - o.have); if (!sent) return null; o.have += sent; const done = o.have >= o.n ? o : null;
    if (done) { G.S.cater.order = null; G.S.brains += o.brains; bump('catered'); G.addCash(o.cash); G.addXP(o.xp); sfx('achievement'); } else sfx('plate'); G.save(); return { sent, done };
  };
  // a friend's order. The net code takes the food, asks the server, then pays or gives it back
  G.favourPay = r => ({ cash: Math.round(D.favour.n * G.price(r) * D.favour.pay), xp: Math.round(D.recipes[r].xp / 2) });
  G.favourDone = r => { const p = G.favourPay(r); bump('favours'); G.addCash(p.cash); G.addXP(p.xp); sfx('coin'); G.save(); return p; };
  G.canAsk = (r, lvl) => !!D.recipes[r] && !D.recipes[r].slow && D.recipes[r].lvl <= Math.min(lvl, G.S.level + D.learnEarly);
  // food for a friend, once a day each. It costs the portions and pays experience, no cash
  G.giftDone = r => { const xp = G.favourPay(r).xp; bump('gifts'); G.addXP(xp); sfx('unlock'); G.save(); return xp; };
  G.gaveTo = code => !!recent(G.S.gifted)[code];
  // tips for looking in on a friend: once per friend every 20 hours, and the first visit of the day adds a brain
  const recent = o => { const now = Date.now(); for (const k in o) if (o[k] > now || now - o[k] >= 20 * HOUR) delete o[k]; return o; };
  G.asked = code => !!recent(G.S.asked)[code];
  G.visitTip = f => { const v = recent(G.S.visits), n = Object.keys(v).length; return v[f.code] || n >= D.favour.tips ? null : { cash: 25 + 20 * Math.min(f.level, G.S.level), brains: n ? 0 : 1 }; };
  G.takeTip = f => { const t = G.visitTip(f); if (!t) return null; G.S.visits[f.code] = Date.now(); G.S.brains += t.brains; bump('visits'); G.addCash(t.cash); sfx('coin'); G.save(); return t; };

  /* stolen dishes: serve the portions, give them up to learn the recipe for good, or keep them in a fridge and decide later.
     `from` is the list the dish is in: 'loot' (just stolen) or 'fridge' */
  G.learnLevel = r => Math.max(1, D.recipes[r].lvl - D.learnEarly);
  G.canLearn = r => !G.known(r) && G.S.level >= G.learnLevel(r);
  G.lootPrice = d => Math.round(d.n * D.recipes[d.r].price * .4); // when no counter is free
  const takeLoot = (r, from = 'loot') => { const l = G.S[from], i = l.findIndex(d => d.r === r); return i < 0 ? null : l.splice(i, 1)[0]; };
  G.fridgeSpace = () => items('appliance').reduce((a, i) => a + (def(i).store || 0), 0);
  G.canStore = r => G.fridgeSpace() > 0 && (G.S.fridge.some(d => d.r === r) || G.S.fridge.length < G.fridgeSpace());
  G.storeLoot = r => {
    if (!G.canStore(r)) return false; const d = takeLoot(r); if (!d) return false; const had = G.S.fridge.find(f => f.r === r);
    if (had) had.n += d.n; else G.S.fridge.push({ r, n: d.n }); sfx('place'); G.save(); return true;
  };
  // the Magic Fridge: one batch of a dish the player knows, once per calendar day and per save, however many fridges were bought and sold
  G.giftReady = () => { const S = G.S, t = today(); if (S.gift > t + 1) S.gift = t; return t > S.gift && countHas('gift') > 0; }; // the clock was far ahead: wait one day at most
  G.takeGift = () => { if (!G.giftReady()) return null; const r = pick(Object.keys(D.recipes).filter(k => G.known(k) && !D.recipes[k].slow)); G.S.gift = today(); G.gainDish(r, D.recipes[r].serv); sfx('unlock'); G.save(); return r; };
  // returns { n } when served, { cash } when sold, null when the dish is not there. Fridge food is never sold, it waits for a counter
  G.serveLoot = (r, from) => {
    const ct = G.findCounter(r); if (from === 'fridge' && !ct) return null; const d = takeLoot(r, from); if (!d) return null; let res;
    if (!ct) { const c = G.lootPrice(d); G.addCash(c); sfx('coin'); res = { cash: c }; } else {
      putDish(ct, r, undefined, d.n);
      sfx('plate'); res = { n: d.n };
    }
    G.save(); return res;
  };
  G.learnLoot = (r, from) => { if (!G.canLearn(r) || !takeLoot(r, from)) return false; G.S.learned[r] = 1; bump('learned'); sfx('unlock'); G.save(); return true; };

  /* ---------- goals + achievements ---------- */
  G.activeGoals = () => { const r = []; for (let i = 0; i < D.goals.length && r.length < 3; i++) if (!G.S.goalsDone.includes(i)) r.push({ i, g: D.goals[i], v: Math.min(D.goals[i].n, D.goals[i].v(G.S) || 0) }); return r; };
  G.claimGoal = i => { const g = D.goals[i]; if (G.S.goalsDone.includes(i) || g.v(G.S) < g.n) return false; G.S.goalsDone.push(i); if (g.cash) G.S.cash += g.cash; if (g.brains) G.S.brains += g.brains; sfx('coin'); if (g.xp) G.addXP(g.xp); return true; };
  function checkAch() { D.achievements.forEach(a => { const n = G.S.ach[a.id] || 0; if (n < a.tiers.length && a.v(G.S) >= a.tiers[n]) { G.S.ach[a.id] = n + 1; const b = 1 + n * 2; G.S.brains += b; sfx('achievement'); emit('achievement', { a, tier: n + 1, brains: b }); } }); }

  /* ---------- main tick ---------- */
  function stroll(lured) { const a = outsideActor(chooseType()); a.kind = 'walker'; a.lured = !!lured; a.path = [[Math.floor(a.x), a.top ? H() + 8 : -8]]; a.sp = rnd(1.1, 1.8); G.walkers.push(a); }
  let caterT = 0, achT = 0, incT = 0, saveT = 0, hunterT = 100;
  G.update = dt => {
    const S = G.S; S.time += dt; if (G.gridDirty) rebuild();
    if ((caterT -= dt) <= 0) { caterT = 2; G.caterTick(); G.reviewTick(); G.dayTick(); setTick(); G.bookTick(); }
    if (G.rush > 0) G.rush -= dt; poachTick(dt);
    const ns = seats().length;
    if (S.open && (G.spawnT -= dt) <= 0) {
      const base = 7.5 / (1 + ns * .13) / (.6 + S.rep / 80) / (1 + perk('flyers') * .12) / (1 + G.bonusStars() * D.review.more) / (G.rush > 0 ? 3 : 1);
      G.spawnT = base * rnd(.7, 1.3); if (S.poach.id && Math.random() < D.poach.share) stroll(true); else if (S.tut === undefined || S.tut !== 0 || G.customers.length < 1) G.spawnCustomer();
    }
    if ((G.walkT -= dt) <= 0) { G.walkT = rnd(5, 11); if (G.walkers.length < 5) stroll(); }
    if (S.open && S.level >= 4 && (hunterT -= dt) <= 0) { hunterT = rnd(110, 190); if (!G.hunters.length) G.spawnHunter(); }
    G.customers.forEach(c => updCustomer(c, dt)); G.customers = G.customers.filter(c => !c.gone);
    G.hunters.forEach(h => updHunter(h, dt)); G.hunters = G.hunters.filter(h => !h.gone);
    G.walkers.forEach(w => { w.at += dt; if (w.lured && (w.top ? w.y > DOOR : w.y < DOOR + 1)) { w.lured = false; if (S.poach.id) fxText(w.x, w.y, 105, pick(['Cheap lunch!', 'Lunch special!', 'Half price!']), '#ff9a62'); } if (follow(w, dt, w.sp)) w.gone = true; }); G.walkers = G.walkers.filter(w => !w.gone);
    [...G.crew()].forEach(z => updStaff(z, dt));
    const fm = freshMul(), magic = S.staff.some(z => z.cls === 'wizard' && inHouse(z));
    S.items.forEach(i => {
      const c = i.cook;
      if (c) {
        if (c.phase === 'cook' && isSlow(c)) { const now = Date.now(); c.t += Math.max(0, now - (c.at || now)) / 1000; c.at = now; } // real time, whatever the game speed, and it catches up after a closed or sleeping game
        else if (['prep', 'cook'].includes(c.phase) && !i.claim && !G.canCook() && !(G.S.time - G._ckT < 40)) { G._ckT = G.S.time; toast('Nobody can cook! Set a zombie to Cook or All-Rounder.', 'role_cook', 'bad'); }
        if (c.phase === 'cook') { if (c.t >= c.dur) { c.phase = 'ready'; c.t = 0; sfx('ding'); emit('ready', i); } }
        else if (c.phase === 'ready') {
          if (!magic) c.t += dt / fm; const R = D.recipes[c.r], stage = c.t > R.spoil * .6 ? 2 : 1;
          if ((c.warn || 0) < stage && !G.findCounter(c.r, c.v)) { c.warn = stage; toast(G.dishName(c.r, c.v) + (stage > 1 ? ' is about to spoil! ' : ' is stuck on the stove. ') + (items('counter').some(k => k.dish && k.dish.bad) ? 'Clear the bad food off your counter.' : 'Every counter is full, buy one in Build.'), 'warning', 'bad'); }
          if (c.t > D.recipes[c.r].spoil) { c.phase = 'spoiled'; delete i.claim; sfx('spoil'); toast(G.dishName(c.r, c.v) + ' spoiled on the stove!', 'spoiled', 'bad'); } }
      }
      if (i.dish && !i.dish.bad && !magic) { i.dish.t -= dt; if (i.dish.t <= 0) { i.dish.bad = true; sfx('spoil'); toast(G.dishName(i.dish.r, i.dish.v) + ' went off! Clean it up.', 'spoiled', 'bad'); } }
    });
    if ((incT += dt) >= 20) { incT = 0; S.items.forEach(i => { const n = def(i).income; if (n) i.till = Math.min(G.tillMax(i), (i.till || 0) + n); }); }
    for (const k in S.rivals) if (S.rivals[k].cd > 0) S.rivals[k].cd -= dt;
    if ((achT += dt) > 1) { achT = 0; checkAch(); }
    if ((saveT += dt) > 5) { saveT = 0; G.save(); }
  };
  G.tickFx = dt => { G.fx.forEach(f => { f.t += dt; }); G.fx = G.fx.filter(f => f.t < f.life); if (G.fx.length > 220) G.fx.splice(0, G.fx.length - 220); G.shake = Math.max(0, G.shake - dt); };
  G.itemAt = itemAt; G.itemsOf = items; G.inHouse = inHouse; G.path = path; G.toast = toast; G.sfx = sfx; G.patience = patience;
  return G;
})();
