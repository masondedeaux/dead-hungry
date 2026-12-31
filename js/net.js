/* DEAD HUNGRY - online friends. Shares a small copy of your cafe and fetches copies of friends' cafes to raid.
   The key below is Supabase's public key and is meant to be visible; supabase/setup.sql decides what it can do.
   Everything that comes back was written by another player, so clean() rebuilds it from known values before it is used.
   The game must keep working when any call here fails. */
window.DH = window.DH || {};
DH.Net = (() => {
  const URL = 'https://caxwwczsgdgreyjibszh.supabase.co', KEY = 'sb_publishable_WnUMX3lmv7tkYC9TTmdsag_yxq2C4mZ', STORE = 'deadhungry.online.v1';
  const G = DH.Game, D = DH.Data, DOOR = 3, MAX = 12, DAY = 72000;
  const N = { MAX, cafes: {}, busy: false, error: '', orders: null, onchange() { }, onraided() { }, onorders() { }, onback() { } }; // orders stays null until the database can take them
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k), int = (v, a, b) => clamp(Math.round(typeof v === 'number' ? v : 0) || 0, a, b);

  /* ---------- connection ---------- */
  async function post(path, body, token, keepalive) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 12000);
    try {
      const r = await fetch(URL + path, { method: 'POST', keepalive: !!keepalive, signal: stop.signal, headers: { apikey: KEY, 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body) });
      const s = await r.text(); let o = null; try { o = s ? JSON.parse(s) : null; } catch (e) { /* not JSON */ }
      if (!r.ok) throw Object.assign(new Error((o && (o.message || o.msg || o.error_description)) || 'HTTP ' + r.status), { status: r.status }); return o;
    } finally { clearTimeout(t); }
  }
  const read = () => { try { return JSON.parse(localStorage.getItem(STORE)); } catch (e) { return null; } };
  const keep = o => { const s = { access: o.access_token, refresh: o.refresh_token, until: Date.now() + (o.expires_in || 3600) * 1000 }; localStorage.setItem(STORE, JSON.stringify(s)); return s; };
  // one hidden guest account per browser. Losing it means a new friend code, so it is only replaced when the server says it is gone
  async function login(old) {
    const s = read(); if (s && s.access && s.access !== old && s.until > Date.now() + 60000) return s.access;
    if (s && s.refresh) {
      try { return keep(await post('/auth/v1/token?grant_type=refresh_token', { refresh_token: s.refresh })).access; } catch (e) {
        if (e.status !== 400 && e.status !== 403) throw e;
        const n = read(); if (n && n.refresh !== s.refresh) return n.access; // another tab got there first
      }
    }
    return keep(await post('/auth/v1/signup', { data: {} })).access;
  }
  let logging = null; // calls made at the same moment share one sign-in, also between tabs
  const token = old => logging || (logging = (navigator.locks ? navigator.locks.request(STORE, () => login(old)) : login(old)).finally(() => { logging = null; }));
  async function rpc(name, args) {
    const t = await token(); try { return await post('/rest/v1/rpc/' + name, args, t); } catch (e) { if (e.status !== 401) throw e; return post('/rest/v1/rpc/' + name, args, await token(t)); }
  }

  /* ---------- your cafe, as others see it ---------- */
  N.snapshot = S => ({
    v: 1, exp: S.exp, floor: S.floor, wall: S.wall, win: S.window, hung: S.hung,
    items: S.items.slice(0, 225).map(i => i.dish && !i.dish.bad && i.dish.n > 0 ? [i.type, i.x, i.y, i.rot, i.dish.r, Math.min(40, i.dish.n)] : [i.type, i.x, i.y, i.rot]),
    staff: [...S.staff].sort((a, b) => G.might(b) - G.might(a)).slice(0, 6).map(z => ({ n: z.name, c: z.cls, p: Math.round(G.might(z)), l: z.look })).concat(S.chef ? [{ n: S.chef.name, c: D.chefs[S.chef.av].cls || 'chef', p: D.chefs[S.chef.av].def, l: S.chef.look, h: D.chefs[S.chef.av].cls ? 0 : 1 }] : []) // the chef comes last: an older copy of the game reads only the first six
  });

  /* ---------- someone else's cafe: trust nothing ---------- */
  function cleanLook(l, cls) {
    const b = DH.Chars ? DH.Chars.randomLook(has(D.monsters, cls) ? cls : 'local', () => .4) : {}; if (!l || typeof l !== 'object') return b;
    const lim = { build: [.8, 1.3], seed: [0, 1000], scar: [0, 1] };
    for (const k in b) {
      if (!has(l, k) || k === 'skinTone') continue; const v = l[k];
      if (typeof b[k] === 'number') { if (Number.isFinite(v)) b[k] = clamp(v, ...(lim[k] || [0, 1])); } else if (typeof b[k] === 'boolean') b[k] = v === true;
      else if (v === null || typeof v === 'string' && /^#?\w{1,24}$/.test(v) && !(v in {})) b[k] = v; // "constructor" and friends would match in any lookup table
    }
    return b;
  }
  N.clean = d => {
    d = d && typeof d === 'object' ? d : {}; const exp = int(d.exp, 0, D.expansions.length - 1), { w, h } = D.expansions[exp], pick = (t, k, or) => has(t, k) ? k : or, taken = {};
    const items = (Array.isArray(d.items) ? d.items : []).slice(0, 225).map(i => {
      if (!Array.isArray(i) || !has(D.furniture, i[0])) return null; const f = D.furniture[i[0]], x = int(i[1], 0, w - 1), y = int(i[2], 0, h - 1), key = [x, y, !!f.flat] + '';
      if (taken[key] || (!f.flat && x === w - 1 && y === DOOR)) return null; taken[key] = 1;
      return { type: i[0], x, y, rot: int(i[3], 0, 3), cat: f.cat, flat: !!f.flat, dish: f.cat === 'counter' && has(D.recipes, i[4]) && typeof i[5] === 'number' && i[5] > 0 ? { r: i[4], n: int(i[5], 1, 40) } : null };
    }).filter(Boolean);
    const staff = (Array.isArray(d.staff) ? d.staff : []).filter(z => z && typeof z === 'object').slice(0, 7).map(z => { const c = pick(D.classes, z.c, 'shambler'); return { name: G.cleanName(z.n), cls: c, pw: int(z.p, 4, 130), look: cleanLook(z.l, c), human: z.h === 1 }; }).sort((a, b) => b.pw - a.pw);
    if (!staff.length) staff.push({ name: 'Night Shift', cls: 'shambler', pw: 10, look: cleanLook(null, 'shambler') });
    return { w, h, door: DOOR, floor: pick(D.floors, d.floor, 'cracked'), wall: pick(D.walls, d.wall, 'rundown'), win: pick(D.windows, d.win, 'boarded'), hung: G.cleanHung(d.hung), sign: '#7be04a', zeds: true, items, staff, stove: (items.find(i => i.cat === 'stove') || {}).type };
  };
  // pay follows the best normal rival both players could raid, and shrinks for badly defended cafes
  N.rival = c => {
    const room = N.clean(c.data), level = int(c.level, 1, 999), def = room.staff.reduce((a, z) => a + z.pw, 0), t = D.rivals.filter(r => r.lvl <= Math.min(level, G.S.level)).pop() || D.rivals[0], m = clamp(def / t.def, .2, 1) * .9;
    return { id: 'f_' + c.code, code: c.code, friend: true, name: G.cleanName(c.name), level, lvl: 1, def, cash: t.cash.map(v => Math.round(v * m)), xp: Math.round(t.xp * m), cd: DAY, rec: t.rec, ingr: [t.ingr[0]], rareP: 0, room };
  };

  /* ---------- actions. Each returns '' when it worked, else a message for the player ---------- */
  const say = e => navigator.onLine === false || !e.status ? 'No connection. Try again in a moment.' : e.status === 429 ? 'Too many tries. Wait a minute.' : e.status === 404 ? 'Online cafes are not set up yet.' : 'The online service had a problem. Try again soon.';
  const run = async f => { if (N.busy) return 'Still working on it...'; N.busy = true; N.onchange(); let m; try { m = (await f()) || ''; } catch (e) { console.warn('online', e.message); m = say(e); } N.busy = false; N.onchange(); return m; };
  const code = s => String(s || '').toUpperCase().replace(/[^0-9A-F]/g, '');
  N.show = c => c.slice(0, 4) + '-' + c.slice(4);
  let sent = '';
  async function upload(S) {
    const d = N.snapshot(S), s = JSON.stringify([S.name, S.level, d]); if (s === sent) return;
    const o = await rpc('cafe_save', { p_slot: G.slot, p_name: S.name, p_level: S.level, p_data: d }); sent = s;
    const c = code(o.code); if (c.length !== 8) throw new Error('bad code'); if (!S.raidSeen) S.raidSeen = String(o.now); if (S.code !== c) { S.code = c; G.save(); }
  }
  async function inbox(S) {
    const l = await rpc('raid_inbox', { p_slot: G.slot, p_after: S.raidSeen }); if (!Array.isArray(l) || !l.length) return;
    const r = l.slice(-20).map(o => ({ name: G.cleanName(o.name), won: o.won === true, n: int(o.portions, 0, 999) }));
    S.raidSeen = String(l[l.length - 1].at); S.raidLog = [...r.slice().reverse(), ...S.raidLog].slice(0, 8); G.save(); N.onraided(r);
  }
  // food orders: what friends want from you, and what came back for you. Food is saved here before the server is told it arrived, so it can neither vanish nor arrive twice
  const settled = new Set(); let filling = false; // orders already answered, so a list that was on its way cannot bring them back
  const foodBack = r => { G.S.sending = null; G.gainDish(r, D.favour.n); G.save(); N.onback(); };
  async function orders(S) {
    if (S.sending && !filling) { // the game closed in the middle of a delivery: ask the server how it ended
      const q = S.sending; filling = true; try { const ok = await rpc('order_fill', { p_slot: G.slot, p_id: q.id }) === true; settled.add(q.id); S.sending = null; if (ok && q.gift) { S.gifted[q.gift] = Date.now(); G.giftDone(q.r); } else if (ok) G.favourDone(q.r); else foodBack(q.r); } catch (e) { if (e.status !== 404) throw e; } finally { filling = false; }
    }
    let o; try { o = await rpc('order_list', { p_slot: G.slot }); } catch (e) { if (e.status !== 404) throw e; N.orders = null; return; }
    const old = N.orders, list = l => (Array.isArray(l) ? l : []).filter(q => q && typeof q.id === 'string' && has(D.recipes, q.recipe)).slice(0, 20).map(q => ({ id: q.id, name: G.cleanName(q.name), r: q.recipe, done: q.done === true })), mine = list(o && o.mine), todo = list(o && o.todo).filter(q => !settled.has(q.id)), got = mine.filter(q => q.done), fresh = got.filter(q => !S.gotOrders.includes(q.id));
    fresh.forEach(q => { G.gainDish(q.r, D.favour.n); S.gotOrders.push(q.id); }); S.gotOrders = S.gotOrders.slice(-60);
    N.orders = { todo, mine: mine.filter(q => !q.done), gifts: !!o && o.gifts === true }; const kept = !fresh.length || G.save(); N.onorders(todo.filter(q => !old || !old.todo.some(p => p.id === q.id)), fresh);
    const junk = (o && Array.isArray(o.todo) ? o.todo : []).filter(q => q && typeof q.id === 'string' && !has(D.recipes, q.recipe)).slice(0, 12); // nobody can see or cook these, so do not let them fill the list
    for (const q of junk) await rpc('order_decline', { p_slot: G.slot, p_id: q.id });
    if (got.length && kept) await rpc('order_take', { p_slot: G.slot, p_ids: got.map(q => q.id) });
  }
  async function load(S, codes) {
    if (!codes.length) return []; const l = (await rpc('cafe_get', { p_slot: G.slot, p_codes: codes })) || [];
    codes.forEach(c => { N.cafes[c] = null; });
    l.forEach(c => { if (!codes.includes(c.code)) return; let r; try { r = N.rival(c); } catch (e) { return; } N.cafes[c.code] = r; // one broken cafe must not hide the others
      r.mine = c.mine === true; const f = S.friends.find(f => f.code === c.code); if (f) { f.name = r.name; f.level = r.level; } const st = S.rivals[r.id]; if (st || c.wait > 0) (S.rivals[r.id] = st || { cd: 0, wins: 0 }).cd = int(c.wait, 0, DAY); });
    return l;
  }
  N.join = () => run(async () => { const S = G.S; sent = ''; await upload(S); S.online = true; G.save(); await load(S, S.friends.map(f => f.code)); await orders(S); });
  N.leave = () => run(async () => { const S = G.S; await orders(S); await rpc('cafe_delete', { p_slot: G.slot }); S.online = false; S.code = ''; sent = ''; N.orders = null; G.save(); });
  N.newCode = () => run(async () => { const S = G.S, c = code(await rpc('cafe_newcode', { p_slot: G.slot })); if (c.length === 8) { S.code = c; G.save(); } else { sent = ''; await upload(S); } });
  N.refresh = () => run(async () => { const S = G.S; if (S.online) { await upload(S); await load(S, S.friends.map(f => f.code)); await orders(S); } });
  N.add = text => run(async () => {
    const S = G.S, c = code(text); if (c.length !== 8) return 'A friend code has 8 letters and numbers, like 1A2B-3C4D.'; if (c === S.code) return 'That is your own code!';
    if (S.friends.some(f => f.code === c)) return 'You already have that friend.'; if (S.friends.length >= MAX) return `You can have ${MAX} friends. Remove one first.`;
    if (!(await load(S, [c])).length) return 'No café has that code. Check it with your friend.'; if (N.cafes[c].mine) return 'That is one of your own cafés!';
    const r = N.cafes[c]; S.friends.push({ code: c, name: r.name, level: r.level }); G.save();
  });
  N.remove = c => { const S = G.S; S.friends = S.friends.filter(f => f.code !== c); delete N.cafes[c]; delete S.rivals['f_' + c]; G.save(); N.onchange(); };
  N.ask = (c, r) => run(async () => {
    const S = G.S, f = N.cafes[c]; if (!f || !G.canAsk(r, f.level)) return 'You cannot ask for that dish.'; if (G.asked(c)) return 'You already asked them today.';
    const go = () => rpc('order_ask', { p_slot: G.slot, p_code: c, p_recipe: r }); await upload(S); let o = await go(); if (o.error === 'offline') { sent = ''; await upload(S); o = await go(); }
    if (o.error === 'wait') S.asked[c] = Date.now() - 72e6 + int(o.wait, 1, DAY) * 1000; else if (!o.error) S.asked[c] = Date.now(); G.save();
    if (o.error) return { wait: 'You already asked them today.', gone: 'That café is not online any more.', own: 'That is your own café!', full: 'They have too many orders waiting. Try later.', limit: 'That is enough orders for one day.' }[o.error] || 'You cannot ask them right now.';
    await orders(S).catch(() => { }); // it was sent. The list catches up later
  });
  const drop = id => { settled.add(id); if (N.orders) N.orders.todo = N.orders.todo.filter(q => q.id !== id); };
  N.fill = id => {
    let paid = null; return run(async () => {
      const S = G.S, q = N.orders && N.orders.todo.find(q => q.id === id), n = D.favour.n; if (!q) return 'That order is gone.'; if (filling || S.sending) return 'Still working on it...'; if (G.portions(q.r) < n) return `You need ${n} portions of ${D.recipes[q.r].name} on your counters.`;
      filling = true; G.takePortions(q.r, n); S.sending = { id, r: q.r }; G.save(); let ok = null, bad; for (let i = 0; i < 3 && ok === null; i++) { try { ok = await rpc('order_fill', { p_slot: G.slot, p_id: id }) === true; } catch (e) { bad = e; if (e.status) break; await new Promise(r => setTimeout(r, 1200)); } } // asking again is safe: the server remembers who filled it
      filling = false; if (ok) { drop(id); S.sending = null; paid = G.favourDone(q.r); return; }
      if (ok === null && !(bad.status < 500)) return 'No answer yet. Your food is on its way, and we will check again soon.'; // it may have arrived, so S.sending stays and orders() asks again
      foodBack(q.r); if (ok === null) throw bad; drop(id); return 'That order is gone. You kept the food.';
    }).then(error => ({ error, paid }));
  };
  // food for a friend that they did not ask for. The id is made here, so sending again after a lost reply cannot give it twice
  const newId = () => { const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = b[6] & 15 | 64; b[8] = b[8] & 63 | 128; const h = [...b].map(v => v.toString(16).padStart(2, '0')).join(''); return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-'); };
  N.gift = (c, r) => run(async () => {
    const S = G.S, f = N.cafes[c], n = D.favour.n; if (!f || !has(D.recipes, r)) return 'You cannot send that.'; if (G.gaveTo(c)) return 'You already gave them something today.'; if (filling || S.sending) return 'Still working on it...'; if (G.portions(r) < n) return `You need ${n} portions of ${D.recipes[r].name} on your counters.`;
    await upload(S); filling = true; G.takePortions(r, n); const id = newId(); S.sending = { id, r, gift: c }; G.save(); let o = null, bad;
    const go = async () => { for (let i = 0; i < 3 && !o; i++) { try { o = await rpc('gift_send', { p_slot: G.slot, p_code: c, p_recipe: r, p_id: id }); } catch (e) { bad = e; if (e.status) break; await new Promise(q => setTimeout(q, 1200)); } } };
    await go(); if (o && o.error === 'offline') { try { sent = ''; await upload(S); o = null; await go(); } catch (e) { bad = e; } }
    filling = false; if (o && o.ok) { S.sending = null; S.gifted[c] = Date.now(); G.giftDone(r); return; }
    if (!o && !(bad.status < 500)) return 'No answer yet. Your food is on its way, and we will check again soon.';
    foodBack(r); if (!o) { if (bad.status === 404) return 'Gifts are not switched on yet. You kept the food.'; throw bad; }
    if (o.error === 'wait') S.gifted[c] = Date.now() - 72e6 + int(o.wait, 1, DAY) * 1000; G.save();
    return ({ wait: 'You already gave them something today.', gone: 'That café is not online any more.', own: 'That is your own café!', full: 'They have too much food waiting. Try later.' }[o.error] || 'You cannot send that right now.') + ' You kept the food.';
  });
  N.decline = id => run(async () => { await rpc('order_decline', { p_slot: G.slot, p_id: id }); drop(id); });
  // resolves to { id, rival } or { error }
  N.start = async c => {
    let out = null; const m = await run(async () => {
      const S = G.S; await upload(S); let o = await rpc('raid_start', { p_slot: G.slot, p_code: c });
      if (o.error === 'offline') { sent = ''; await upload(S); o = await rpc('raid_start', { p_slot: G.slot, p_code: c }); }
      if (o.error === 'wait') { (S.rivals['f_' + c] = S.rivals['f_' + c] || { cd: 0, wins: 0 }).cd = int(o.wait, 1, DAY); return 'You already raided them today.'; }
      if (o.error) return { gone: 'That café is not online any more.', own: 'That is your own café!', limit: 'That is enough raiding for one day.' }[o.error] || 'You cannot raid them right now.';
      out = { id: o.id, rival: N.cafes[c] = N.rival(o.cafe) };
    });
    return out || { error: m };
  };
  N.finish = async (id, won, portions) => { for (let i = 0; i < 3; i++) { try { return await rpc('raid_finish', { p_id: id, p_won: won, p_portions: portions }); } catch (e) { await new Promise(r => setTimeout(r, 4000)); } } };
  N.forget = async slot => { try { const s = read(); if (s) await Promise.race([token().then(t => post('/rest/v1/rpc/cafe_delete', { p_slot: slot }, t, true)), new Promise(r => setTimeout(r, 3000))]); } catch (e) { /* the next cafe in this slot replaces it */ } };
  // quiet background update
  N.sync = async () => { const S = G.S; if (!S || !S.online || N.busy) return; try { await upload(S); await inbox(S); await orders(S); if (!N.busy) N.onchange(); } catch (e) { console.warn('online', e.message); } };
  return N;
})();
