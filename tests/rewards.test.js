/* Checks reviews, bonus stars, the daily bonus, the login streak, furniture sets and stars that move while away.
   Run: node tests/rewards.test.js   The clock and the storage are stand-ins, so no real save is touched. */
const fs = require('fs'), vm = require('vm'), path = require('path'); let bad = 0, skew = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + n, x); };
class FD extends Date { constructor(...a) { a.length ? super(...a) : super(Date.now() + skew); } static now() { return Date.now() + skew; } }
const HOUR = 36e5, DAY = 24 * HOUR; { const d = new Date(); skew = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12) - d; } // noon, so an hour more or less stays on the same day
const play = (st = {}) => {
  const w = { Date: FD, console, performance, setTimeout, clearTimeout, navigator: {}, location: { reload() { } }, localStorage: { getItem: k => k in st ? st[k] : null, setItem: (k, v) => { st[k] = '' + v; }, removeItem: k => { delete st[k]; } } };
  w.window = w; vm.createContext(w); for (const f of ['data', 'game']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'), w);
  const G = w.DH.Game, ev = []; G.on('loot', e => ev.push(e.title)); G.on('review', () => ev.push('review')); G.on('toast', e => ev.push(e.msg)); G.offline = null; G.load(1); G.S.tut = 99; return { G, S: G.S, D: w.DH.Data, st, ev };
};
const finish = P => { P.S.review.tasks.forEach(t => { const k = P.D.review.tasks[t.k].stat; P.S.stats[k] = (P.S.stats[k] || 0) + t.n; }); P.G.reviewTick(); };

{ // reviews
  const P = play(), { G, S, D, ev } = P; S.brains = 20; G.reviewTick(); ok('no critics before level 6', !S.review.tasks.length && G.bonusStars() === 0);
  S.level = 6; S.stats.served = 500; G.reviewTick(); const T = S.review.tasks; ok('four different jobs, starting from zero', T.length === 4 && new Set(T.map(t => t.k)).size === 4 && T.every(t => t.n > 0 && G.taskHave(t) === 0), T.map(t => t.k + t.n).join());
  let tips = false; for (let i = 0; i < 200; i++) { S.review.tasks = []; G.reviewTick(); tips = tips || S.review.tasks.some(t => t.k === 'tips'); } ok('no friend job without friends', !tips);
  G.S.review.tasks[0].paid = true; G.save(); const Q = play(P.st); ok('jobs survive a reload', JSON.stringify(Q.S.review) === JSON.stringify(S.review));
  finish(P); ok('a finished set is a star for 48 hours and new jobs', S.review.stars === 1 && Math.abs(S.review.until - FD.now() - 48 * HOUR) < 5000 && ev.includes('review') && S.review.tasks.every(t => G.taskHave(t) === 0));
  for (let i = 0; i < 9; i++) finish(P); ok('never more than three stars or seven days', S.review.stars === 3 && S.review.until - FD.now() <= 168 * HOUR + 5000);
  skew += 168 * HOUR; G.reviewTick(); ok('stars fade one at a time', S.review.stars === 2); skew += 200 * HOUR; G.reviewTick(); ok('and all of them in the end', S.review.stars === 0);
  finish(P); S.review.until = FD.now() + 9999 * HOUR; G.reviewTick(); ok('a moved clock cannot make one last forever', S.review.until - FD.now() <= 168 * HOUR + 5000);
  S.brains = 8; const n = S.review.stars; for (let i = 0; i < 4; i++) ok('bribe ' + (i + 1), G.bribe(i)); ok('four bribes cost 8 Brains and finish the set', S.brains === 0 && S.review.stars === n + 1); ok('no Brains, no bribe', !G.bribe(0) && !S.review.tasks[0].paid);
  S.level = 40; ['spend', 'serve', 'cook'].forEach(k => ok('still a sane size at level 40: ' + k, D.review.tasks[k].n(40) > 0 && D.review.tasks[k].n(40) < 40000, D.review.tasks[k].n(40)));
}
{ // spending counts, storage does not
  const { G, S } = play(); S.cash = 1e5; S.level = 10; const spot = t => { for (let x = 0; x < G.W(); x++) for (let y = 0; y < G.H(); y++) if (!G.canPlace(t, x, y, 0)) return G.buy(t, x, y, 0); };
  spot('plant_dead'); ok('buying counts as spending', S.stats.spent === 35); G.setStyle('floor', 'checker'); G.setStyle('floor', 'cracked'); G.setStyle('floor', 'checker'); ok('a floor counts once', S.stats.spent === 285); S.inv.candles = 1; spot('candles'); ok('placing from storage is free', S.stats.spent === 285);
}
{ // the day: dishes and streak
  const P = play(), { G, S, ev, D } = P; S.level = 5; G.dayTick(); ok('day one starts quietly', S.day.streak === 1 && !ev.length); S.stats.cooked = 4; G.dayTick(); const c = S.cash; ok('four dishes are not enough', !S.day.paid); S.stats.cooked = 5; G.dayTick(); G.dayTick(); ok('five dishes pay once', S.day.paid && S.cash === c + D.daily.cash(5));
  S.stats.cooked = 50; G.dayTick(); ok('no second bonus the same day', S.cash === c + D.daily.cash(5)); const b = S.brains; for (let i = 2; i < 10; i++) { skew += DAY; G.dayTick(); } ok('nine days: nothing yet', S.day.streak === 9 && S.brains === b); skew += DAY; G.dayTick(); G.dayTick(); ok('ten days in a row: 5 Brains, once', S.brains === b + 5);
  skew += DAY; G.dayTick(); ok('then it starts over', S.day.streak === 1); skew += DAY; G.dayTick(); skew += 2 * DAY; G.dayTick(); ok('a missed day starts over', S.day.streak === 1 && !S.day.paid);
  skew -= DAY; const cash = S.cash; S.stats.cooked += 5; G.dayTick(); skew += DAY; ok('turning the clock back gives no new streak day', S.day.streak === 1); S.day.n += 900; G.dayTick(); ok('a clock from the far future heals', S.day.streak === 1 && S.day.n < 1e5 && !(S.cash > cash + 200)); skew += DAY; G.dayTick(); ok('and counts on', S.day.streak === 2);
}
{ // drawings
  const w = { Path2D: class { addPath() { } } }; w.window = w; vm.createContext(w); for (const f of ['data', 'art-icons', 'art-furniture']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'), w);
  const { Data: D, Furn, Icons } = w.DH, no = Object.keys(D.furniture).filter(k => !Furn.ids.includes(k)), nd = Object.keys(D.recipes).filter(k => !Icons.has(k));
  ok('every piece of furniture has a drawing', !no.length, no.join()); ok('every dish has a drawing', !nd.length, nd.join());
  const art = fs.readFileSync(path.join(__dirname, '../js/art-furniture.js'), 'utf8'), fns = [...art.matchAll(/^  function (\w+)\(/gm)].map(m => m[1]); ok('no two drawing helpers share a name', new Set(fns).size === fns.length); const ns = [...Object.keys(D.floors).slice(1), ...Object.keys(D.walls).slice(1), ...Object.keys(D.windows).slice(1)].filter(k => !art.includes('st === \'' + k + '\''));
  ok('every floor, wall and window has a drawing', !ns.length, ns.join()); const own = [D.floors, D.walls, D.windows].flatMap(Object.keys); ok('floors, walls and windows never share a name in the save', new Set(own).size === own.length);
}

{ // sets
  const { G, S, D } = play(); for (const s of D.sets) { S.items = []; const before = G.charm(); let i = 0; for (const [k, n] of Object.entries(s.items)) { ok(s.name + ' uses real furniture: ' + k, !!D.furniture[k] && n <= (D.furniture[k].max || 99)); for (let j = 0; j < n; j++) S.items.push({ id: 900 + i++, type: k, x: 0, y: 0, rot: 0 }); } const each = S.items.reduce((a, q) => a + D.furniture[q.type].charm, 0); ok(s.name + ' adds its bonus once', G.setDone(s) && G.charm() === before + each + s.charm); S.items.pop(); ok(s.name + ' needs every piece', !G.setDone(s)); }
}
{ // stars while away
  const away = (h, f) => { const P = play(), c = P.G.itemsOf('counter')[0]; P.S.rep = 40; P.S.open = true; c.dish = { r: 'brainburger', n: 500, t: 1e9, max: 1e9 }; f && f(P, c); P.G.save(); skew += h * HOUR; const Q = play(P.st); return [Q.S.rep, (Q.G.offline || {}).stars || 0]; };
  let r = away(10); ok('fed guests: a little up', r[0] === 44 && r[1] > 0, r); r = away(10, (P, c) => { c.dish = null; }); ok('open with no food: a little down', r[0] === 36 && r[1] < 0, r); r = away(10, (P, c) => { c.dish = null; P.S.open = false; }); ok('closed: no change', r[0] === 40 && !r[1]);
  r = away(.5, (P, c) => { c.dish = null; }); ok('a short break never hurts', r[0] === 40); r = away(10, (P, c) => { c.dish = null; P.S.rep = 21; }); ok('never pushed below one star', r[0] === 20); r = away(10, (P, c) => { c.dish = null; P.S.rep = 8; }); ok('a low rating is not raised by hunger', r[0] === 8); r = away(10, P => { P.S.rep = 48.5; }); ok('charm still caps it', r[0] < 50, r);
}
{ // damaged and old saves
  const P = play(); P.G.save(); const o = JSON.parse(P.st['deadhungry.save.v1']); delete o.review; delete o.day; delete o.lesson; const A = play({ 'deadhungry.save.v1': JSON.stringify(o) }); A.S.level = 9; A.G.reviewTick(); A.G.dayTick(); ok('a save from before this opens and gets jobs', A.S.review.tasks.length === 4 && A.S.day.streak === 1);
  Object.assign(o, { level: 9, review: { stars: 99, until: 'x', tasks: [{ k: 'constructor', n: 1 }, { k: 'serve', n: 'x' }, null] }, day: { n: 'x', streak: -4, base: null } }); const B = play({ 'deadhungry.save.v1': JSON.stringify(o) }); B.G.update(.1); ok('a damaged one is repaired', B.S.review.stars <= 3 && B.S.review.tasks.length === 4 && B.S.day.streak === 1 && B.S.brains >= 0);
}
console.log(bad ? bad + ' FAILED' : 'ALL PASS'); process.exit(bad ? 1 : 0);
