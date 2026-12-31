/* Checks slow dishes and the Quick, Bulk, Spicy, Fancy and Frozen versions. Run: node tests/dishes.test.js
   The clock and the storage are stand-ins, so no real save is touched. */
const fs = require('fs'), vm = require('vm'), path = require('path'); let bad = 0, skew = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + n, x); };
class FD extends Date { constructor(...a) { a.length ? super(...a) : super(Date.now() + skew); } static now() { return Date.now() + skew; } }
const play = (st = {}) => {
  const w = { Date: FD, console, performance, setTimeout, clearTimeout, navigator: {}, location: { reload() { } }, localStorage: { getItem: k => k in st ? st[k] : null, setItem: (k, v) => { st[k] = '' + v; }, removeItem: k => { delete st[k]; } } };
  w.window = w; vm.createContext(w); for (const f of ['data', 'game']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'), w);
  const G = w.DH.Game; G.load(1); G.S.tut = 99; return { G, S: G.S, D: w.DH.Data, st };
};
const MIN = 6e4, rich = P => { P.S.level = 20; P.S.cash = 1e6; P.S.brains = 100; P.S.stats.raidsWon = 10; P.S.open = false; P.S.items.forEach(i => { i.cook = i.dish = null; }); const s = P.G.itemsOf('stove')[0]; if (P.G.itemsOf('stove').length < 2) P.S.items.push({ id: 9999, type: s.type, x: 0, y: 0, rot: s.rot }); return P; };
const stove = P => P.G.itemsOf('stove')[0], counter = P => P.G.itemsOf('counter')[0];

{ // a slow dish needs no cook, and runs on the real clock
  const P = rich(play()), { G, S, D } = P, s = stove(P); S.staff.forEach(z => { z.role = 'cook'; });
  ok('starts at once', G.startCook(s, 'swamp_stew') && s.cook.phase === 'cook' && !s.cook.v); const dur = s.cook.dur;
  for (let i = 0; i < 100; i++) G.update(.1); ok('game speed does not hurry it, no zombie is tied up', s.cook.t < 5 && !G.cookAt(s), s.cook.t);
  skew += 10 * MIN; G.update(.1); ok('a sleeping phone catches up', Math.abs(s.cook.t - 600) < 5, s.cook.t);
  skew -= 60 * MIN; G.update(.1); skew += MIN; G.update(.1); ok('a clock moved back does not freeze it', s.cook.t > 655, s.cook.t);
  // hidden for a while, then saved while closing: that time must still count, and only once
  skew += 5 * MIN; G.save(); skew += 5 * MIN; const Q = play(P.st), q = stove(Q); Q.S.open = false; Q.G.update(.1); ok('closing the game: time counts exactly once', Math.abs(q.cook.t - (s.cook.t + 600)) < 5, q.cook.t - s.cook.t);
  skew += dur * 1000; Q.G.save(); const E = play(Q.st), e = stove(E); E.S.staff = []; E.G.update(.1); ok('ready after a long break, not spoiled', e.cook.phase === 'ready' && e.cook.t < 1);
  const xp = E.S.made.swamp_stew || 0; E.G.itemsOf('counter').forEach(c => { c.dish = null; }); ok('plates it', E.G.plate(e) && counter(E).dish.n === D.recipes.swamp_stew.serv && counter(E).dish.max >= 3600 && E.S.made.swamp_stew === xp + 2);
}
{ // one stove always stays free for normal dishes
  const P = rich(play()), { G, S } = P, [a, b] = G.itemsOf('stove'), cash = S.cash; ok('the last stove refuses a slow dish', G.startCook(a, 'mummy_ham') && !G.startCook(b, 'swamp_stew') && S.cash === cash - 4300 && G.startCook(b, 'brainburger'));
  counter(P).dish = { r: 'rot_roast', v: 'fancy', n: 50, t: 99, max: 99 }; const c = { id: 9998, type: counter(P).type, x: 1, y: 0, rot: 0, dish: { r: 'rot_roast', n: 50, t: 99, max: 99 } }; S.items.push(c); ok('orders use plain food before fancy', G.takePortions('rot_roast', 60) === 60 && !c.dish && counter(P).dish.n === 40);
}
{ // Hellfire
  const P = rich(play()), { G } = P, s = stove(P); G.startCook(s, 'mummy_ham'); G.buyPremium('instant'); ok('Hellfire takes 30 minutes off a slow dish', s.cook.t >= 1800 && s.cook.t < 1805);
  s.cook = null; G.startCook(s, 'brainburger'); G.buyPremium('instant'); ok('Hellfire finishes a normal one', s.cook.t === s.cook.dur);
}
{ // versions
  const P = rich(play()), { G, S, D } = P, s = stove(P); let pays = true;
  for (const r in D.recipes) { const a = G.cookInfo(s, r), f = G.cookInfo(s, r, 'fancy'), sp = G.cookInfo(s, r, 'spicy'), b = G.cookInfo(s, r, 'bulk'), prof = (i, v) => i.serv * G.price(r, v) - i.cost; if (!(prof(f, 'fancy') > prof(a) && prof(sp, 'spicy') > prof(a) && prof(b, 'bulk') > prof(a) && G.cookInfo(s, r, 'quick').time < a.time)) { pays = false; console.log('  ', r, prof(a), prof(sp, 'spicy'), prof(f, 'fancy')); } }
  ok('every version is worth it for every dish', pays);
  const cash = S.cash; ok('fancy costs more', G.startCook(s, 'rot_roast', 'fancy') && S.cash === cash - 1440 && s.cook.v === 'fancy'); s.cook.phase = 'ready'; G.plate(s);
  const c = counter(P); ok('the counter remembers it', c.dish.v === 'fancy' && G.findCounter('rot_roast', 'fancy') === c && G.findCounter('rot_roast') !== c); G.save(); const Q = play(P.st); ok('it survives a reload', counter(Q).dish.v === 'fancy');
  S.stats.raidsWon = 0; S.stats.visits = 0; s.cook = null; ok('locked versions cannot be cooked', !G.startCook(s, 'rot_roast', 'fancy') && !G.startCook(s, 'rot_roast', 'mystery') && G.startCook(s, 'rot_roast', 'bulk'));
  S.stats.visits = 3; ok('visiting friends unlocks fancy', D.versions.fancy.open(S));
  counter(P).dish.v = 'constructor'; s.cook.v = 'mystery'; G.save(); const R = play(P.st); ok('unknown versions become plain', !counter(R).dish.v && !stove(R).cook.v && R.G.price('rot_roast', counter(R).dish.v) > 0);
}
{ // Frozen
  const P = rich(play()), { G, S, D } = P, s = stove(P); S.items = S.items.filter(i => i.type !== 'fridge'); ok('no fridge, no Frozen', !G.startCook(s, 'rot_roast', 'frozen'));
  S.items.push({ id: 9997, type: 'fridge', x: 3, y: 0, rot: 0 }); const a = G.cookInfo(s, 'rot_roast'), f = G.cookInfo(s, 'rot_roast', 'frozen'), cash = S.cash; ok('a third cheaper, twice as long, same food', f.cost === Math.round(a.cost * .67) && f.time === a.time * 2 && f.serv === a.serv && G.price('rot_roast', 'frozen') === G.price('rot_roast'));
  let slower = true; for (const r in D.recipes) { const i = G.cookInfo(s, r), z = G.cookInfo(s, r, 'frozen'), n = D.recipes[r]; if ((z.serv * G.price(r, 'frozen') - z.cost) / z.time >= (i.serv * G.price(r) - i.cost) / i.time) slower = false; } ok('Frozen never earns faster than plain', slower);
  ok('cooks', G.startCook(s, 'rot_roast', 'frozen') && S.cash === cash - f.cost); s.cook.phase = 'ready'; G.itemsOf('counter').forEach(c => { c.dish = null; }); G.plate(s); const cold = counter(P).dish.max; counter(P).dish = null; G.startCook(s, 'rot_roast'); s.cook.phase = 'ready'; G.plate(s); ok('keeps twice as long', cold === counter(P).dish.max * 2);
  s.cook = null; G.startCook(s, 'mummy_ham', 'frozen'); ok('a slow dish can be frozen too', s.cook.dur === G.cookInfo(s, 'mummy_ham').time * 2 && s.cook.v === 'frozen'); G.save(); const Q = play(P.st); ok('Frozen survives a reload', stove(Q).cook.v === 'frozen');
}
{ // raids
  const w = { performance }; w.window = w; vm.createContext(w); for (const f of ['data', 'game', 'raid']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'), w);
  const { Data: D, Raid } = w.DH, odd = D.rivals.filter(v => { const c = Raid.rivals[v.id], n = c.map.join('').split('C').length - 1; return c.dishes.length !== n || c.dishes.some(d => !D.recipes[d[0]] || !(d[1] > 0)); }), dull = D.rivals.filter(v => !Raid.rivals[v.id].dishes.some(d => D.recipes[d[0]].lvl > v.lvl));
  ok('every raid counter holds a real dish', !odd.length, odd.map(v => v.id)); ok('every restaurant can teach a dish early', !dull.length, dull.map(v => v.id));
}
{ // a real customer pays the fancy price
  const pay = v => { const P = rich(play()), { G, S } = P; S.open = true; const got = []; G.on('served', n => got.push(n)); S.staff.forEach(z => { z.role = 'serve'; }); G.itemsOf('counter').forEach(c => { c.dish = { r: 'rot_roast', n: 500, t: 1e6, max: 1e6 }; if (v) c.dish.v = v; }); for (let i = 0; got.length < 250 && i < 60000; i++) { G.update(.1); S.staff.forEach(z => { z.e = 100; z.hunger = 0; }); S.messes = []; G.itemsOf('chair').forEach(c => { c.dirty = false; }); S.rep = 60; } return [got.reduce((x, y) => x + y, 0) / got.length, got.length]; };
  const a = pay(), f = pay('fancy'), s = pay('spicy'); ok('customers pay more for fancy', f[0] / a[0] > 1.2 && f[0] > s[0], [a, f, s].map(q => q[0].toFixed(1) + ' x' + q[1]).join(' | '));
}
{ // slow dishes stay out of places where they would be unfair
  const P = rich(play()), { G, S, D } = P; let fair = true; for (let l = 5; l <= 32; l++) { S.level = l; S.cater = { offers: [], order: null, next: 0 }; G.caterTick(); if (S.cater.offers.some(o => D.recipes[o.r].slow)) fair = false; }
  ok('no slow catering jobs or friend orders', fair && !G.canAsk('mummy_ham', 99));
}
{ // every plate served leaves the counter for good. Only a plate nobody got goes back
  const serve = (n, leave) => {
    const P = play(), c = counter(P), z = P.S.staff[0], fed = new Set(); let left = false, after = 0; z.role = 'serve'; c.dish = { r: 'rot_roast', n, t: 1e6, max: 1e6 };
    for (let i = 0; i < 30 * 300; i++) {
      z.e = 100; z.hunger = 0; P.G.itemsOf('chair').forEach(s => { s.dirty = false; }); const w = P.G.customers.find(a => a.claim === z.id); if (leave && !left && z.carry && w) { left = true; w.state = 'leave'; w.claim = null; }
      P.G.update(1 / 30); P.G.customers.forEach(a => { if (a.state === 'eat') fed.add(a); }); if ((left || !z.carry && fed.size >= (n < 2 ? 1 : 3)) && ++after > 5) break; // a few more frames, that is when it went wrong
    }
    return { fed: fed.size, n: c.dish ? c.dish.n : 0, res: c.dish ? c.dish.res || 0 : 0, left, carry: z.carry };
  };
  const a = serve(20), b = serve(1), c = serve(20, true), d = serve(1, true);
  ok('each meal served takes one plate', a.fed >= 3 && a.n === 20 - a.fed, JSON.stringify(a)); ok('the last plate empties the counter', b.fed === 1 && b.n === 0, JSON.stringify(b));
  ok('a plate goes back if the customer leaves', c.left && c.n === 20 && d.left && d.n === 1 && !c.carry, JSON.stringify([c, d]));
}
console.log(bad ? bad + ' FAILED' : 'all passed'); process.exitCode = bad ? 1 : 0;
