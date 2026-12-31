/* Checks that the Brain Bazaar never takes brains for nothing. Run: node tests/bazaar.test.js
   The storage is a stand-in, so no real save is touched. */
const fs = require('fs'), vm = require('vm'), path = require('path'); let bad = 0;
const ok = (n, c, x = '') => { if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + n, x); };
const play = () => {
  const w = { Date, console, performance, setTimeout, clearTimeout, navigator: {}, location: { reload() { } }, localStorage: { getItem: () => null, setItem() { }, removeItem() { } } };
  w.window = w; vm.createContext(w); for (const f of ['data', 'game']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'), w);
  const G = w.DH.Game; G.load(1); const S = G.S, msgs = []; S.tut = 99; S.brains = 100; S.open = false; S.items.forEach(i => { i.cook = i.dish = null; }); G.on('toast', m => msgs.push(m.msg)); return { G, S, D: w.DH.Data, msgs, z: S.staff[0], run: s => { for (let i = 0; i < s * 10; i++) G.update(.1); } };
};
{ // the report: an exhausted zombie in bed, and seven taps
  const { G, S, D, msgs, z, run } = play(); z.e = 3; run(20); ok('an exhausted zombie goes to rest', z.resting && z.e < 60); msgs.length = 0;
  for (let i = 0; i < 7; i++) G.buyPremium('energy'); ok('seven taps on the recharge cost one', S.brains === 100 - D.premium.energy.brains, S.brains); ok('it says what happened, then why it refused', msgs.length === 7 && /full of energy/.test(msgs[0]) && /No brains spent/.test(msgs[6]));
  ok('the zombie gets up at once', !z.resting && !z.inBed && z.e === 100 && z.hunger === 0); run(5); ok('and does not go back to bed', !z.resting && !(z.task && z.task.name === 'rest'));
}
{ const { G, S, z, msgs, run } = play(); z.e = 40; G.setRole(z, 'rest'); run(5); G.buyPremium('energy'); ok('a zombie whose job is Rest stays in bed, and the message says so', z.role === 'rest' && z.resting && /job is Rest/.test(msgs.pop()));
  S.brains = 100; z.e = 5; z.away = 300; ok('a zombie on a raid is charged up too', G.buyPremium('energy') && z.e === 100 && z.away > 0 && /Raiders/.test(msgs.pop())); }
{ const { G, S, z } = play(); z.hunger = 100; z.rage = true; ok('it calms a starving zombie', G.buyPremium('energy') && !z.rage); S.brains = 1; z.e = 5; ok('too few brains buys nothing', !G.buyPremium('energy') && S.brains === 1 && z.e === 5); }
{ const { G, S, D } = play(); ok('no rush while closed', !G.buyPremium('rush') && S.brains === 100); S.open = true; G.buyPremium('rush'); G.buyPremium('rush'); ok('one rush at a time', S.brains === 100 - D.premium.rush.brains && G.rush === 60); G.rush = 0; }
{ const { G, S, D, msgs } = play(), s = G.itemsOf('stove')[0]; ok('Hellfire needs food on the stove', !G.buyPremium('instant') && S.brains === 100); G.startCook(s, 'brainburger'); G.buyPremium('instant'); G.buyPremium('instant'); ok('Hellfire charges once', S.brains === 100 - D.premium.instant.brains && s.cook.t === s.cook.dur && msgs.some(m => /ready/.test(m))); }
{ const { G, S, D, msgs } = play(); let loot = 0; G.on('loot', () => loot++); const c = S.cash; G.buyPremium('cash_s'); ok('Grave Robbery pays and says so', S.cash > c && /\$/.test(msgs.pop())); G.buyPremium('crate'); ok('the crate opens', loot === 1 && S.brains === 100 - D.premium.cash_s.brains - D.premium.crate.brains); }
console.log(bad ? bad + ' FAILED' : 'all passed'); process.exitCode = bad ? 1 : 0;
