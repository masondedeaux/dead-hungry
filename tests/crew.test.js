/* Checks zombie levels, rivals that steal customers, cash machines, the toxic barrel, the Meat Locker and the player's chef.
   Run: node tests/crew.test.js   The clock and the storage are stand-ins, so no real save is touched. */
const fs = require('fs'), vm = require('vm'), path = require('path'); let bad = 0, skew = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + n, x); };
class FD extends Date { constructor(...a) { a.length ? super(...a) : super(Date.now() + skew); } static now() { return Date.now() + skew; } }
const KEY = 'deadhungry.save.v1';
const play = (st = {}) => {
  const w = { Date: FD, console, performance, setTimeout: () => 0, clearTimeout, navigator: {}, location: { reload() { } }, localStorage: { getItem: k => k in st ? st[k] : null, setItem: (k, v) => { st[k] = '' + v; }, removeItem: k => { delete st[k]; } } };
  w.window = w; vm.createContext(w); for (const f of ['data', 'art-characters', 'game', 'net', 'raid']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'), w);
  const G = w.DH.Game; G.load(1); G.S.tut = 99; return { G, S: G.S, D: w.DH.Data, Raid: w.DH.Raid, N: w.DH.Net, st };
};
const run = (P, s, f) => { for (let t = 0; t < s; t += .1) { P.G.update(.1); if (f) f(); } };
const zombie = (P, o = {}) => { const z = Object.assign(JSON.parse(JSON.stringify(P.S.staff[0])), { id: 5000 + P.S.staff.length + P.S.locker.length * 50, name: 'Z' + P.S.staff.length, log: {}, xp: 0 }, o); P.S.staff.push(z); return z; };

{ // levels
  const P = play(), { G, S, D } = P, z = S.staff[0], g = D.growth; ok('new zombies start at level 1', G.zLevel(z) === 1 && G.vigor(z) === 1);
  let right = true; for (let l = 2; l <= g.max; l++) { z.xp = g.need(l) - 1; if (G.zLevel(z) !== l - 1) right = false; z.xp = g.need(l); if (G.zLevel(z) !== l) right = false; } ok('each level starts exactly at its number', right); z.xp = 1e9; ok('it stops at the top level', G.zLevel(z) === g.max);
  const m = G.might(z); z.xp = 0; ok('levels raise raid power', m > G.might(z) && m < G.might(z) * 1.3, (m / G.might(z)).toFixed(2));
  S.cash = 9999; G.startCook(G.itemsOf('stove')[0], 'brainburger'); run(P, 90); ok('cooking and serving teach', z.xp > 0 && z.log.cooked >= 1 && z.log.served >= 1, JSON.stringify(z.log));
  G.save(); const Q = play(P.st), q = Q.S.staff[0]; ok('level and story survive a reload', q.xp === z.xp && q.log.served === z.log.served && q.log.on === z.log.on);
  const o = JSON.parse(P.st[KEY]); o.staff[0].xp = 'x'; o.staff[0].log = [1]; delete o.locker; delete o.chef; delete o.poach; delete o.gifted; P.st[KEY] = JSON.stringify(o); const R = play(P.st); ok('odd or missing fields are repaired', R.S.staff[0].xp === 0 && R.S.locker.length === 0 && R.S.chef === null && R.S.poach.t === 0);
}
{ // tiring: a level 10 zombie lasts longer
  const left = xp => { const P = play(), z = P.S.staff[0]; z.xp = xp; z.role = 'guard'; P.S.open = false; P.S.level = 1; run(P, 100); return 100 - z.e; }, a = left(0), b = left(1e6); ok('a high level tires more slowly', b < a / 1.2 && b > 0, a.toFixed(1) + ' / ' + b.toFixed(1));
  const wins = v => { const { D, Raid } = play(); let n = 0; for (let i = 0; i < 400; i++) n += Raid.simulate({ rival: D.rivals[1], team: [1, 2].map(id => ({ id, name: 'a', cls: 'shambler', look: {}, spd: 4, str: 5, en: 4, e: 100, vigor: v })) }).win; return n; }; const lo = wins(1), hi = wins(1.27); ok('and wins more raids', hi > lo, lo + ' / ' + hi + ' of 400');
}
{ // raids write the story
  const P = play(), { G, S, D, Raid } = P, r = D.rivals[0], z = S.staff[0]; zombie(P); Object.assign(z, { str: 18, en: 18, spd: 18 }); G.raidStart(r, [z]); const o = Raid.simulate({ rival: r, team: [{ id: z.id, name: z.name, cls: z.cls, look: {}, spd: 18, str: 18, en: 18, e: 100 }] }); const res = G.raidEnd(r, [z], o);
  ok('a raid is remembered', z.log.raids === 1 && z.log.ate === o.team[0].ate && z.log.ate > 0 && z.xp >= D.growth.raid, JSON.stringify(z.log)); ok('a new level shows in the loot', G.zLevel(z) > 1 && res.loot.some(l => /reached level/.test(l.name)));
}
{ // rivals steal customers
  const P = play(), { G, S, D } = P, c = D.poach; S.level = 3; S.poach.t = 1e6; run(P, 1); ok('not before level ' + c.lvl, !S.poach.id); S.level = 8; S.poach.t = 0; run(P, 1); ok('not right away', !S.poach.id);
  S.open = false; S.poach.t = c.after - .5; run(P, 2); ok('not while you are closed', !S.poach.id); S.open = true; run(P, 2); const r = G.poacher(); ok('left alone too long, one starts', !!r && r.lvl <= S.level, r && r.name); ok('a small crew gets the easiest one', r === D.rivals[0]);
  G.save(); ok('it is saved', play(P.st).S.poach.id === r.id);
  let lured = 0; G.walkers = []; for (let i = 0; i < 400; i++) { G.spawnT = 0; G.customers = []; G.walkers = []; G.walkT = 9; G.S.poach.t = 0; G.update(.01); lured += G.walkers.filter(w => w.lured).length; } ok('about a quarter walks past', lured > 60 && lured < 145, lured + ' of 400');
  G.raidStart(r, []); G.raidStart(D.rivals[1], []); G.raidEnd(D.rivals[1], [], { win: true, team: [], stolen: [] }); ok('beating someone else does not stop it', S.poach.id === r.id); G.raidEnd(r, [], { win: false, team: [], stolen: [] }); ok('losing does not either', S.poach.id === r.id);
  const res = G.raidEnd(r, [], { win: true, team: [], stolen: [] }); ok('winning there does', !S.poach.id && S.poach.t === 0 && res.loot.some(l => /customers/.test(l.name)));
  S.poach = { t: c.stay - .5, id: r.id }; run(P, 2); ok('it ends by itself in the end', !S.poach.id && S.poach.t < 5); S.poach.t = 500; G.raidEnd(D.rivals[1], [], { win: true, team: [], stolen: [] }); ok('raiding regularly keeps them all quiet', S.poach.t === 0);
  G.save(); const o = JSON.parse(P.st[KEY]); o.poach.id = 'constructor'; P.st[KEY] = JSON.stringify(o); ok('an unknown rival is dropped', play(P.st).S.poach.id === '');
}
{ // cash machines
  const P = play(), { G, S, D } = P; S.level = 1; S.open = false; const i = { id: 9001, type: 'arcade', x: 5, y: 0, rot: 1 }; S.items.push(i); G.gridDirty = true; const c0 = S.cash; run(P, 61); ok('it fills by itself and pays nothing yet', i.till === 21 && S.cash === c0, i.till);
  ok('a tap empties it', G.emptyTill(i) === 21 && S.cash === c0 + 21 && i.till === 0 && G.emptyTill(i) === 0); i.till = G.tillMax(i) - 3; run(P, 45); ok('it stops when full', i.till === G.tillMax(i) && i.till === 7 * D.till.ticks);
  const c1 = S.cash; G.stow(i); ok('putting it away pays out first', S.cash === c1 + 315 && S.inv.arcade === 1); const j = { id: 9002, type: 'arcade', x: 5, y: 0, rot: 1, till: 50 }; S.items.push(j); const c2 = S.cash; G.sell(j); ok('so does selling', S.cash === c2 + 50 + G.sellValue(j));
  const k = { id: 9003, type: 'arcade', x: 5, y: 0, rot: 1, till: 0 }; S.items.push(k); G.save(); skew += 20 * 60e3; const Q = play(P.st), q = Q.S.items.find(i => i.type === 'arcade'); ok('it fills slowly while you are away', q.till === 105, q.till); skew += 1e9; const R = play(P.st); ok('and never past full', R.S.items.find(i => i.type === 'arcade').till === 315); skew = 0;
}
{ // the barrel
  const rest = n => { const P = play(), z = P.S.staff[0]; P.S.open = false; for (let i = 0; i < n; i++) P.S.items.push({ id: 9100 + i, type: 'barrel_toxic', x: 6, y: i > 2 ? i + 1 : i, rot: 0 }); P.G.gridDirty = true; z.role = 'rest'; run(P, 15); z.e = 10; run(P, 20); return z.e - 10; }, a = rest(0), b = rest(1), c = rest(3), d = rest(5); ok('barrels speed up rest, three at most', Math.abs(b / a - 1.1) < .02 && Math.abs(c / a - 1.3) < .02 && Math.abs(d - c) < .5, [a, b, c, d].map(v => v.toFixed(1)).join(' '));
}
{ // Meat Locker
  const P = play(), { G, S, D } = P; ok('the last zombie cannot go', !G.freeze(S.staff[0])); const z = zombie(P, { name: 'Icy', xp: 100, up: 4, str: 12 }); z.away = 50; ok('nor one out on a raid', !G.freeze(z)); z.away = 0; z.rage = true; ok('nor a raging one', !G.freeze(z)); z.rage = false;
  ok('a normal one can', G.freeze(z) && S.locker.length === 1 && !S.staff.includes(z)); G.save(); const Q = play(P.st), i = Q.S.locker[0]; ok('it is still there after a reload, unchanged', i.name === 'Icy' && i.xp === 100 && i.str === 12 && i.up === 4);
  while (S.staff.length < G.staffCap()) zombie(P); ok('no room, no thaw', !G.thaw(S.locker[0].id) && S.locker.length === 1); S.staff.pop(); ok('with room it comes back', G.thaw(S.locker[0].id) && !S.locker.length && S.staff.some(z => z.name === 'Icy' && z.xp === 100)); ok('an unknown one does nothing', !G.thaw(12345));
  S.exp = 6; S.perks.bunks = 5; while (S.locker.length < D.locker.size) G.freeze(zombie(P)); const y = zombie(P); ok('it holds ' + D.locker.size, !G.freeze(y) && S.staff.includes(y)); run(P, 5);
  const m = zombie(P, { cls: 'witch', name: 'Hex' }); G.freeze(m); ok('monsters go to their crypt', S.crypt.length === 1 && S.locker.length === D.locker.size);
}
{ // the chef
  const P = play(), { G, S, D, N } = P; ok('not before level ' + D.chefLvl, !G.setChef('nana')); S.level = 3; ok('nobody until chosen', !S.chef && G.crew() === S.staff); ok('locked ones stay locked', !G.setChef('zviking') && !S.chef); const n = G.staffCount(); ok('choose', G.setChef('nana') && S.chef.name === 'Nana' && G.staffCount() === n && S.staff.length === 1);
  S.staff[0].role = 'rest'; S.cash = 9999; G.startCook(G.itemsOf('stove')[0], 'brainburger'); run(P, 150); ok('cooks and serves without any zombie', S.chef.log.cooked >= 1 && S.chef.log.served >= 1, JSON.stringify(S.chef.log)); { const xp = me => { const Q = play(), z = Q.S.staff[0]; Q.S.level = 3; Q.G.setChef('home'); if (me) z.role = 'rest'; else Q.S.chef = null; Q.S.cash = 9999; Q.S.xp = 0; let got = 0, paid = 0; Q.G.on('served', () => paid++); Q.G.startCook(Q.G.itemsOf('stove')[0], 'brainburger'); const add = Q.G.addXP; run(Q, 40); const cooked = Q.S.xp; const s0 = Q.S.stats.served || 0; run(Q, 120); return [Q.S.xp - cooked, (Q.S.stats.served || 0) - s0]; }, me = xp(true), z = xp(false); ok('customers served by the chef give no experience, those of a zombie do', me[1] > 0 && me[0] === 0 && z[0] > 0, me + ' / ' + z); }
{ const paid = chef => { const Q = play(); let amt = 0; Q.S.cash = 9999; Q.G.startCook(Q.G.itemsOf('stove')[0], 'brainburger'); Q.G.on('served', n => { amt = amt || n; }); let c; for (let i = 0; i < 3000 && !c; i++) { Q.G.update(.1); c = Q.G.customers.find(c => c.state === 'eat'); } Object.assign(c, { type: 'local', ate: 'slime_sushi', ateV: undefined, crave: null, pat: 1, starServed: 0, byChef: chef, eat: .01 }); Q.S.rep = 20; run(Q, 1); return amt; }, me = paid(true), z = paid(false); ok('customers served by the chef pay less', z > 5 && Math.abs(me - z * D.chefPay) <= 1, me + ' / ' + z); }
  ok('never tired or hungry, never levels', S.chef.e === 100 && S.chef.hunger === 0 && !S.chef.xp);
  G.setRole(S.chef, 'cook'); S.level = 20; ok('change into a zombie, keep the job', G.setChef('zviking') && S.chef.role === 'cook' && S.chef.name === 'Beard of Doom'); G.renameZombie(S.chef, 'Mason'); G.setChef('home'); ok('a name you gave stays', S.chef.name === 'Mason'); ok('cannot be fired or frozen', (G.fire(S.chef), !G.freeze(S.chef)) && !!S.chef);
  G.save(); const Q = play(P.st); ok('survives a reload', Q.S.chef.name === 'Mason' && Q.S.chef.av === 'home' && Q.S.chef.me === true && Q.S.staff.length === S.staff.length); run(Q, 20);
  const o = JSON.parse(P.st[KEY]); o.chef.av = 'constructor'; P.st[KEY] = JSON.stringify(o); ok('an unknown chef means choosing again', play(P.st).S.chef === null);
  G.setChef('zviking'); for (let i = 0; i < 8; i++) zombie(P); const s = N.snapshot(S), c = N.clean(JSON.parse(JSON.stringify(s))); ok('friends meet the chef on guard', s.staff.length === 7 && c.staff.length === 7 && c.staff.some(z => z.name === 'Mason' && z.pw === D.chefs.zviking.def && !z.human)); G.setChef('nana'); const h = N.clean(JSON.parse(JSON.stringify(N.snapshot(S)))); ok('a person stays a person', h.staff.filter(z => z.human).length === 1);
  const kinds = Object.values(D.chefs); ok('every chef is a known type', kinds.every(c => (D.customers[c.type]) && (!c.cls || D.classes[c.cls]) && c.def >= 4 && c.def <= 130)); ok('zombie chefs guard better than people of their level', kinds.filter(c => c.cls).every(z => kinds.filter(c => !c.cls && c.lvl <= z.lvl).every(c => c.def < z.def)));
}
console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
