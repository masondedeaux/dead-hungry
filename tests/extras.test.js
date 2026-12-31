/* Checks raid power, wall art, tombstones, cookbooks, the "Very" versions and the themed kitchen.
   Run: node tests/extras.test.js   The clock and the storage are stand-ins, so no real save is touched. */
const fs = require('fs'), vm = require('vm'), path = require('path'); let bad = 0, skew = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + n, x); };
class FD extends Date { constructor(...a) { a.length ? super(...a) : super(Date.now() + skew); } static now() { return Date.now() + skew; } }
const HOUR = 36e5, KEY = 'deadhungry.save.v1';
const play = (st = {}) => {
  const w = { Date: FD, console, performance, setTimeout, clearTimeout, navigator: {}, location: { reload() { } }, Path2D: class { addPath() { } }, localStorage: { getItem: k => k in st ? st[k] : null, setItem: (k, v) => { st[k] = '' + v; }, removeItem: k => { delete st[k]; } } };
  w.window = w; vm.createContext(w); for (const f of ['data', 'art-furniture', 'game', 'net', 'raid']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'), w);
  const G = w.DH.Game; G.load(1); G.S.tut = 99; return { G, S: G.S, D: w.DH.Data, F: w.DH.Furn, Raid: w.DH.Raid, N: w.DH.Net, st };
};
let id = 9000; const put = (P, type, n = 1) => { for (let i = 0; i < n; i++) P.S.items.push({ id: id++, type, x: 0, y: 0, rot: 0 }); };

{ // the number players see: only training moves it, and always up
  const { G, S } = play(), z = S.staff[0]; Object.assign(z, { spd: 13, str: 20, en: 18, cls: 'shambler', e: 100 }); ok('rested: 71', Math.round(G.might(z)) === 71 && Math.round(G.power(z)) === 71);
  z.e = 0; ok('worn out: still shows 71, though only 32 is left for the odds', Math.round(G.might(z)) === 71 && Math.round(G.power(z)) === 32);
  S.cash = 1e9; let up = true; for (const cls of Object.keys(play().D.classes)) for (const k of ['spd', 'str', 'en']) { Object.assign(z, { spd: 5, str: 5, en: 5, cls, e: 40 }); const was = G.might(z); G.train(z, k); if (!(G.might(z) > was)) up = false; } ok('training never lowers it, for every kind of zombie', up);
}
{ // walls
  const P = play(), { G, S, D, F } = P, all = D.expansions.map(e => F.wallSlots(e.w, e.h)); ok('every place has its own name', all.every(l => new Set(l.map(q => q.k)).size === l.length && l.every(q => /^[rl]\d$/.test(q.k))));
  ok('growing keeps every place and what hangs there', all.every((l, i) => !i || all[i - 1].every(q => l.some(p => p.k === q.k && p.id === q.id)))); const no = Object.keys(D.wallarts).filter(a => a.startsWith('art_') && !F.artIds.includes(a)); ok('every picture has a drawing', !no.length, no.join());
  const drawn = h => { let n = 0; const c = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'measureText' ? () => ({ width: 1 }) : () => { n++; return { addColorStop() { } }; }, set: (o, k, v) => { o[k] = v; return true; } }); F.drawRoom(c, 7, 7, 'cracked', 'rundown', 3, 'boarded', h); return n; }, bare = drawn({ r0: 'bare', r1: 'bare', r2: 'bare', r3: 'bare' }); ok('the room really draws what hangs there', drawn({ r0: 'art_moaner', r1: 'bare', r2: 'bare', r3: 'bare' }) > bare && drawn() > bare);
  const own = [D.floors, D.walls, D.windows, D.wallarts].flatMap(Object.keys); ok('styles and pictures never share a name in the save', new Set(own).size === own.length);
  S.cash = 1000; const c = G.charm(); ok('too young for the Moaner Lisa', !G.hang('r0', 'art_moaner') && S.cash === 1000); S.level = 6; ok('hanging pays once', G.hang('r0', 'art_moaner') && S.cash === 100 && G.hang('r1', 'art_moaner') && S.cash === 100);
  ok('its charm counts once', G.charm() === c + 7); ok('no money, no picture', !G.hang('r2', 'art_neon') && !S.hung.r2); ok('take down and free things', G.hang('r0', 'bare') && G.charm() === c + 7 && G.hang('r1', 'lamp') && G.charm() === c && S.cash === 100); ok('back up for free', G.hang('r0', 'art_moaner') && S.cash === 100);
  const Q = play(P.st); ok('it survives a reload', JSON.stringify(Q.S.hung) === JSON.stringify(S.hung) && Q.G.charm() === c + 7);
  const h = G.cleanHung({ r0: 'constructor', r1: 'art_moaner', zz: 'lamp', l0: 7, l1: 'bare', __proto__x: 'lamp' }); ok('odd wall data is dropped', JSON.stringify(h) === '{"r1":"art_moaner","l1":"bare"}'); ok('no data at all is fine', JSON.stringify([G.cleanHung(null), G.cleanHung('x'), G.cleanHung([1])]) === '[{},{},{}]');
}
{ // friends see the walls too
  const { G, S, N } = play(); S.hung = { r0: 'art_moaner', r1: 'bare' }; const seen = N.clean(JSON.parse(JSON.stringify(N.snapshot(S)))); ok('a friend sees your walls', JSON.stringify(seen.hung) === JSON.stringify(S.hung)); ok('and older cafes still open', JSON.stringify(N.clean({ items: [] }).hung) === '{}');
}
{ // tombstones
  const P = play(), { G, S } = P; ok('none owned, nothing to use', G.tomb('str').cap === 0 && !G.useTomb('str')); put(P, 'tomb_str'); let n = 0; while (G.useTomb('str')) n++; ok('five uses', n === 5 && G.tomb('str').left === 0 && G.tomb('hp').cap === 0);
  put(P, 'tomb_str2'); while (G.useTomb('str')) n++; ok('the second one adds seven', n === 12); S.items = S.items.filter(i => !i.type.startsWith('tomb')); put(P, 'tomb_str'); ok('buying it again brings nothing back', G.tomb('str').left === 0);
  G.save(); const Q = play(P.st); ok('a reload brings nothing back', !Q.G.useTomb('str')); skew += 23 * HOUR; ok('23 hours: still empty', Q.G.tomb('str').left === 0); skew += 2 * HOUR; ok('a day later: full', Q.G.tomb('str').left === 5);
  Q.G.useTomb('str'); Q.S.tomb.str.until += 900 * HOUR; Q.G.tomb('str'); skew += 25 * HOUR; ok('a wrong clock cannot lock them for good', Q.G.tomb('str').left === 5);
}
{ // and what they do in the fight
  const { Raid, D } = play(), z = (id, e) => ({ id, name: 'Z' + id, look: {}, cls: 'shambler', spd: 8, str: 8, en: 8, e }), sim = () => Raid.Sim({ rival: D.rivals[0], team: [z(1, 100), z(2, 30), z(3, 60)] });
  const S = sim(); S.ev = () => { }; ok('nobody inside yet: nothing is wasted', !S.boost('str') && !S.boost('hp')); for (let i = 0; i < 4000 && !(S.zs.filter(q => q.x < S.W).length === 3); i++) S.step(.02); const [a, b, c] = S.zs; b.hp = b.max * .2; c.hp = c.max * .5; a.hp = a.max;
  ok('heals the chosen one', S.boost('hp', c) && c.hp === c.max && b.hp < b.max); ok('or the worst off', S.boost('hp', null) && b.hp === b.max); ok('all healthy: refuses', !S.boost('hp', a)); ok('rage lasts five seconds and does not stack', S.boost('str') && !S.boost('str')); for (let i = 0; i < 255; i++) { S.zs.forEach(q => { q.hp = q.max; }); S.step(.02); } ok('then it is over', S.fury <= 0 && (S.over || S.won || S.boost('str')));
  const win = help => { let w = 0; for (let i = 0; i < 60; i++) { const T = Raid.Sim({ rival: D.rivals[2], team: [z(1, 100), z(2, 100), z(3, 100)].map(q => Object.assign(q, { spd: 4, str: 5, en: 5 })) }); T.ev = () => { }; let s = 5, h = 5; while (!T.over) { T.step(.05); if (help) { if (s && T.foes.some(f => f.awake) && T.boost('str')) s--; if (h && T.zs.some(q => !q.ko && q.hp < q.max * .3) && T.boost('hp')) h--; } } if (T.over.win) w++; } return w; }, w0 = win(false), w1 = win(true); ok('they turn hard raids around', w1 > w0, w0 + ' wins of 60 without, ' + w1 + ' with');
}
{ // cookbooks
  const P = play(), { G, S, D } = P, l = D.books.flatMap(b => b.dishes); ok('every dish is in exactly one book', l.length === Object.keys(D.recipes).length && new Set(l).size === l.length && l.every(r => D.recipes[r]));
  const b = D.books[0], br = S.brains; b.dishes.slice(1).forEach(r => { S.made[r] = 75; }); G.bookTick(); ok('one dish missing: no star', S.brains === br); S.made[b.dishes[0]] = 10; G.bookTick(); G.bookTick(); ok('first star pays once', S.brains === br + 3 && S.books[b.id] === 1);
  S.made[b.dishes[0]] = 75; G.bookTick(); G.bookTick(); G.bookTick(); ok('a mastered book paid 24 in all', S.brains === br + 24 && S.books[b.id] === 3); G.save(); const Q = play(P.st), q = Q.S.brains; Q.G.bookTick(); ok('a reload pays nothing twice', Q.S.brains === q);
}
{ // "Very" versions
  const P = play(), { G, S, D } = P, V = D.versions, very = Object.keys(V).filter(k => V[k].of); ok('each version has one second step', very.length === 5 && new Set(very.map(k => V[k].of)).size === 5 && very.every(k => V[V[k].of] && !V[V[k].of].of));
  ok('all locked at first', very.every(k => !V[k].open(S))); put(P, 'fridge_lab'); ok('any fridge opens Frozen', V.frozen.open(S) && !V.vfrozen.open(S)); put(P, 'fridge_space'); ok('two open Very Frozen', V.vfrozen.open(S)); let first = true; for (let l = 1; l < 40; l++) for (let r = 0; r < 60; r++) { const T = { level: l, stats: { raidsWon: r, visits: r % 20 }, items: [] }; if (very.some(k => V[k].open(T) && !V[V[k].of].open(T))) first = false; } ok('never open before the first step', first);
  const s = G.itemsOf('stove')[0]; let good = true, cold = true; for (const r in D.recipes) { const i = v => G.cookInfo(s, r, v), pr = v => i(v).serv * G.price(r, v) - i(v).cost; if (!(pr('vfancy') > pr('fancy') && pr('vspicy') > pr('spicy') && pr('vbulk') > pr('bulk') && pr('vquick') > 0 && i('vquick').time < i('quick').time)) { good = false; console.log('  ', r, pr('fancy'), pr('vfancy'), pr('spicy'), pr('vspicy'), pr('vquick')); } if (pr('vfrozen') / i('vfrozen').time >= pr() / i().time) cold = false; } ok('each beats its first step', good); ok('Very Frozen never earns faster than plain', cold);
  S.level = 20; S.cash = 1e6; s.cook = null; ok('cooks and keeps its name', G.startCook(s, 'rot_roast', 'vquick') && G.dishName('rot_roast', 'vquick') === 'Very Quick Sunday Rot Roast'); G.save(); ok('survives a reload', play(P.st).G.itemsOf('stove')[0].cook.v === 'vquick');
}
{ // themed kitchen pieces work like the plain ones
  const time = types => { const P = play(); types.forEach(t => put(P, t)); const s = P.G.itemsOf('stove')[0]; P.S.cash = 1e6; s.cook = { r: 'rot_roast', phase: 'ready', t: 0, dur: 1, serv: 5 }; P.G.itemsOf('counter').forEach(c => { c.dish = null; }); P.G.plate(s); return P.G.itemsOf('counter')[0].dish.max; }, a = time([]), b = time(['fridge']); ok('any fridge keeps food fresh', b > a && time(['fridge_xmas']) === b && time(['fridge_lab', 'fridge_space', 'fridge']) === time(['fridge', 'fridge', 'fridge', 'fridge_xmas']));
  const P = play(); put(P, 'fridge_xmas'); put(P, 'fridge_space'); ok('their room adds up', P.G.fridgeSpace() === 13); const F = P.D.furniture, st = Object.values(F).filter(f => f.cat === 'stove'); ok('a dearer stove is never slower', st.every(p => st.every(q => p.cost <= q.cost || p.speed >= q.speed))); ok('every sink cleans', Object.keys(F).filter(k => k.startsWith('sink')).every(k => F[k].clean));
}
{ // the Magic Fridge
  const DAY = 24 * HOUR, P = play(), { G, S, D } = P; ok('no Magic Fridge, no free dish', !G.giftReady() && G.takeGift() === null && !S.loot.length); put(P, 'fridge_magic'); const cash = S.cash, r = G.takeGift(), n = S.loot.reduce((a, d) => a + d.n, 0);
  ok('one free batch of a dish you know', S.loot.length === 1 && S.loot[0].r === r && G.known(r) && n === D.recipes[r].serv && S.cash === cash, r + ' x' + n);
  ok('only once a day', !G.giftReady() && !G.takeGift()); S.items = S.items.filter(i => i.type !== 'fridge_magic'); put(P, 'fridge_magic'); ok('buying it again brings nothing back', !G.takeGift());
  const Q = play(P.st); ok('a reload brings nothing back', !Q.G.takeGift()); skew += DAY; ok('the next day there is a new one', !!Q.G.takeGift() && !Q.G.takeGift());
  Q.S.items = Q.S.items.filter(i => i.type !== 'fridge_magic'); skew += DAY; ok('without the fridge there is none', !Q.G.giftReady()); put(Q, 'fridge_magic'); Q.S.gift += 500; Q.G.giftReady(); skew += DAY; ok('a wrong clock costs one day at most', Q.G.giftReady());
  let good = true; for (const lv of [1, 12, 40]) { Q.S.level = lv; for (let i = 0; i < 150; i++) { Q.S.gift = 0; Q.S.loot = []; const k = Q.G.takeGift(); if (!k || !Q.G.known(k) || Q.D.recipes[k].slow) good = false; } } ok('never a locked or a long-cooking dish', good); Q.S.loot = []; Q.G.save();
  const o = JSON.parse(Q.st[KEY]); delete o.gift; ok('an older save starts with one ready', play({ [KEY]: JSON.stringify(o) }).G.giftReady()); o.gift = 'x'; const B = play({ [KEY]: JSON.stringify(o) }); ok('damaged gift data is repaired', B.S.gift === 0 && !!B.G.takeGift());
}
{ // a spill shut in by furniture must not stop the whole crew
  const P = play(), { G, S } = P, y = G.H() - 1, c = [[1, y], [0, y - 1]]; S.items = S.items.filter(i => !c.concat([[0, y]]).some(q => q[0] === i.x && q[1] === i.y)); c.forEach(q => S.items.push({ id: id++, type: 'guitar', x: q[0], y: q[1], rot: 0 })); G.gridDirty = true;
  S.messes = [{ id: id++, x: 0, y, k: 0 }]; S.cash = 1e4; const s = G.itemsOf('stove')[0]; s.cook = null; G.startCook(s, 'rot_roast'); for (let i = 0; i < 300; i++) G.update(.1); ok('a shut-in spill is dropped and cooking goes on', !S.messes.some(m => m.x === 0 && m.y === y) && (!s.cook || s.cook.phase !== 'prep'), s.cook && s.cook.phase);
}
{ // renaming a zombie
  const P = play(), { G, S, N } = P, z = S.staff[0], cafe = S.name, old = z.name; ok('a new name sticks', G.renameZombie(z, '  Big   Dave ') === 'Big Dave' && z.name === 'Big Dave' && S.name === cafe); const Q = play(P.st); ok('it is still there after a reload', Q.S.staff.find(q => q.id === z.id).name === 'Big Dave');
  ok('an empty name or only signs keeps the old one', ['', '   ', '<>"&', null].every(n => G.renameZombie(z, n) === 'Big Dave')); ok('code in a name is cut to plain text of 16 at most', !/[<>"&=]/.test(G.renameZombie(z, '<img src="x" onerror=1>')) && z.name.length <= 16, z.name); ok('letters from other languages work', G.renameZombie(z, 'Zoë Ñandú') === 'Zoë Ñandú');
  ok('friends see it', N.clean(JSON.parse(JSON.stringify(N.snapshot(S)))).staff.some(q => q.name === 'Zoë Ñandú')); ok('a nameless café still gets the usual name', G.cleanName('') === 'Dead Hungry' && !!old);
}
{ // saves from before this, and damaged ones
  const P = play(); P.G.save(); const o = JSON.parse(P.st[KEY]); delete o.hung; delete o.books; delete o.tomb; const A = play({ [KEY]: JSON.stringify(o) }); A.G.update(.1); ok('an older save opens', A.S.cash === P.S.cash && JSON.stringify([A.S.hung, A.S.books, A.S.tomb]) === '[{},{},{}]' && A.G.charm() === P.G.charm());
  Object.assign(o, { hung: 'x', books: { diner: 99, nope: 2, slow: 'x' }, tomb: { str: { n: 'x', until: null }, hp: 5, zz: {} } }); const B = play({ [KEY]: JSON.stringify(o) }); B.G.bookTick(); B.G.tomb('str'); B.G.tomb('hp'); ok('a damaged one is repaired', JSON.stringify([B.S.hung, B.S.books]) === '[{},{"diner":3}]' && B.G.charm() >= 0 && B.S.brains === o.brains, JSON.stringify(B.S.tomb));
}
console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exitCode = bad ? 1 : 0;
