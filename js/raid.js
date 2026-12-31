/* DEAD HUNGRY - playable raids: a real time brawl inside the rival's restaurant.
   Sim() is the pure simulation (no DOM), View is camera + drawing + input, DH.Raid is the public API. */
window.DH = window.DH || {};
DH.Raid = (() => {
  const OUT = '#2a1633', FONT = '"Segoe UI Black","Arial Black",Impact,sans-serif';
  /* ---------- rivals ----------
     map: one character per tile, row = y, column = x, walls behind row 0 and column 0, door on the right at row `door`.
     S stove, C counter, T table, rdlu empty chair facing right/down/left/up, RDLU same with a customer, B boss, K cook (first = head chef), others = DECOR.
     k tunes the staff so that team power = rival.def wins about half the time. dishes: [recipe, servings] per counter, left to right, top to bottom. */
  const DECOR = { a: 'statue_angel', b: 'barrel_toxic', c: 'candles', f: 'fridge', g: 'golden_brain', h: 'arcade', j: 'jukebox', k: 'sink', m: 'gumball', n: 'lamp_lantern', p: 'plant_dead', q: 'aquarium', s: 'skeleton', t: 'tv', v: 'plant_flytrap', w: 'fountain_slime', y: 'gargoyle', '~': 'rug_web', o: 'disco', x: 'rocket_statue', i: 'tiki_idol', z: 'brain_jar' };
  const RIVALS = {
    sunny: { floor: 'checker', wall: 'diner', win: 'gingham', door: 4, k: 1.24, table: 'table_diner', chair: 'chair_diner', stove: 'stove_rusty', counter: 'counter_wood', sign: '#ffb52b', cook: 'Fry Cook', boss: 'Sunny Griddle',
      look: { head: 'round', shirt: '#ffd23f', shirtStyle: 'hawaii', hat: null, hair: 'afro', hairColor: '#e2703b', beard: 'stache', build: 1.12 }, dishes: [['toe_jam', 8], ['brainburger', 8], ['eyeball_soup', 8]],
      map: ['SSf...pm', '..B..K..', 'CC..C...', '........', '.RTL.K..', '........', 'nRTl.rTl', 'p.......'] },
    bbq: { floor: 'wood', wall: 'brick', win: 'boarded', door: 3, k: 1.34, table: 'table_crate', chair: 'chair_crate', stove: 'stove_gas', counter: 'counter_wood', sign: '#ff5a3a', cook: 'Pit Hand', boss: 'Big Bubba',
      look: { head: 'pear', shirt: '#c8402f', shirtStyle: 'overalls', hat: 'cap', hatColor: '#c8402f', hair: 'mullet', hairColor: '#7a4522', beard: 'full', sleeve: 'short', build: 1.3 }, dishes: [['bangers_gnash', 5], ['snake_skewers', 4], ['bone_ribs', 5]],
      map: ['SSSf.b.jb', '...B..K..', 'C.C.C....', '.....K...', '.D..D...v', '.T..T....', '.U..u....', 'b.K.....p'] },
    sushi: { floor: 'teal', wall: 'crypt', win: 'neon', door: 4, k: 1.28, table: 'table_neon', chair: 'chair_diner', stove: 'stove_gas', counter: 'counter_steel', sign: '#36d0e8', cook: 'Knife Student', boss: 'Master Wasabi', bossSpd: 1.65,
      look: { head: 'long', body: 'strong', shirt: '#3b2c52', shirtStyle: 'goth', hat: 'headband', hatColor: '#e8483f', hair: 'bun', hairColor: '#2b1d2e', beard: 'goatee', sleeve: 'long', glasses: null }, dishes: [['slime_sushi', 8], ['ghost_curry', 6], ['kraken_rings', 4]],
      map: ['fSS..q.q.p', '...B....K.', '.C.CC.....', '.K......K.', '..........', '.RTL.RTl..', '..........', 'cRTL.rTL.n', 'p........p'] },
    french: { floor: 'cracked', wall: 'purple', win: 'stained', door: 5, k: 1.27, table: 'table_tomb', chair: 'chair_throne', stove: 'stove_gas', counter: 'counter_marble', sign: '#d79bff', cook: 'Sous Snob', boss: 'Chef Snoot',
      look: { type: 'chef', head: 'long', body: 'slim', hat: 'toque', shirt: '#fbf6ea', shirtStyle: 'chef', hair: 'sidepart', hairColor: '#2b1d2e', beard: 'stache', noseStyle: 'long', sleeve: 'long', pants: '#5a2f7c' }, dishes: [['truffle_brain', 5], ['fish_hips', 8], ['tombstone_steak', 4], ['embalmed_cake', 5]],
      map: ['SSfk..c.a.', '....B..K..', 'CC..CC....', '..K.......', '.......K..', '.D..D.....', 'RT..TL....', '.u..u..K..', '......RTL.', 'a..n.....a'] },
    crab: { floor: 'slime', wall: 'rundown', win: 'gothic', door: 5, k: 1.32, table: 'table_crate', chair: 'chair_bone', stove: 'stove_cauldron', counter: 'counter_wood', sign: '#ff7a4a', cook: 'Deck Hand', boss: "Cap'n Crabby", crab: true, look: {}, dishes: [['kraken_rings', 9], ['rot_roast', 6], ['scurvy_pie', 6]],
      map: ['SSSf..q.q.b', '.....B..K..', '.C.C.C.....', '...K...K...', '...........', '.RTL.RTl...', '...........', '.RTL.rTL.K.', '..K........', 'b.y....w..b'] },
    gold: { floor: 'marble', wall: 'gold', win: 'golden', door: 5, k: 1.31, table: 'table_tomb', chair: 'chair_throne', stove: 'stove_inferno', counter: 'counter_marble', sign: '#ffd84a', cook: 'Star Chef', boss: 'Auguste Goldfork',
      look: { type: 'celeb', head: 'lantern', body: 'normal', gear: 'chain', shirt: '#ffc93c', shirtStyle: 'sequin', glasses: 'sun', hat: 'toque', hair: 'quiff', hairColor: '#f5d67a', beard: 'goatee', pants: '#5a2f7c', sleeve: 'long' }, dishes: [['petri_jelly', 7], ['truffle_brain', 8], ['midnight_feast', 6], ['embalmed_cake', 8]],
      map: ['SSSSf..c.q.g', '.....B...K..', 'C..CC...C...', '..K....K....', '............', '.RTL.RTl....', '.........K..', '.RTl.rTL....', '..K.....K...', '.....D......', 'a.g..T..n..a'] },
    pizza: { floor: 'checker', wall: 'brick', win: 'gingham', door: 5, k: 1.42, table: 'table_diner', chair: 'chair_diner', stove: 'stove_inferno', counter: 'counter_marble', sign: '#ff6a4a', cook: 'Cousin', boss: 'Papa Crustoni',
      look: { type: 'chef', head: 'pear', shirt: '#d8423c', shirtStyle: 'chef', hat: 'toque', hair: 'sidepart', hairColor: '#8f8794', beard: 'stache', noseStyle: 'long', build: 1.3 }, dishes: [['spleen_pizza', 16], ['tube_noodles', 6], ['gut_spaghetti', 14], ['volcano_wings', 5]],
      map: ['SSSSf.k.p.jp', '....B...K...', 'CC.CC...K...', '............', '..K....K....', '............', '.RTL.RTL....', '........K...', '.RTl.rTL....', '..K..K......', 'p..RTL..n..p'] },
    rocket: { floor: 'teal', wall: 'diner', win: 'neon', door: 5, k: 1.47, table: 'table_neon', chair: 'chair_diner', stove: 'stove_gas', counter: 'counter_steel', sign: '#5ad8ff', cook: 'Carhop', boss: 'Captain Ketchup', bossSpd: 1.75,
      look: { head: 'square', body: 'strong', shirt: '#e8483f', shirtStyle: 'varsity', hat: 'cap', hatColor: '#5ad8ff', hair: 'quiff', hairColor: '#2b1d2e', glasses: 'sun', build: 1.1 }, dishes: [['brainburger', 30], ['circus_corndogs', 5], ['meteor_balls', 7], ['midnight_feast', 8]],
      map: ['SSSSf..j.t.x', '.....B..K...', 'CCCC....K...', '..K.........', '......K.....', '............', '.RTL..RTL...', '..K.....K...', '.RTL..rTL...', '.....K......', 'm..RTl..n..m'] },
    tiki: { floor: 'wood', wall: 'crypt', win: 'gothic', door: 6, k: 1.5, table: 'table_crate', chair: 'chair_bone', stove: 'stove_cauldron', counter: 'counter_wood', sign: '#ffb03a', cook: 'Bouncer', boss: 'Big Kahuna Moe',
      look: { head: 'bulb', shirt: '#3fae6a', shirtStyle: 'dots', hair: 'bun', hairColor: '#2b1d2e', beard: 'full', sleeve: 'short', shorts: true, build: 1.3 }, dishes: [['volcano_wings', 6], ['bone_ribs', 14], ['circus_corndogs', 5], ['bat_tacos', 9]],
      map: ['SSSS.i..q.q.v', '.....B...K...', 'CC..CC...K...', '..K..........', '.......K.....', '.RTL.........', '.....RTL.....', '..K......K...', '.RTL.........', '.....RTl..K..', '..K..........', 'v..w...n...iv'] },
    circus: { floor: 'checker', wall: 'purple', win: 'stained', door: 6, k: 1.43, table: 'table_diner', chair: 'chair_throne', stove: 'stove_inferno', counter: 'counter_wood', sign: '#ff5a9a', cook: 'Clown', boss: 'Ringmaster Rex', bossSpd: 1.6,
      look: { type: 'celeb', head: 'lantern', shirt: '#c22f4a', shirtStyle: 'sequin', hat: 'cap', hatColor: '#2b1d2e', hair: 'mullet', hairColor: '#ff7a2a', beard: 'stache', sleeve: 'long', build: 1.2 }, dishes: [['circus_corndogs', 12], ['rocket_shake', 5], ['abduction_nachos', 8], ['mummy_burrito', 11]],
      map: ['SSSSf..h.h..m', '......B..K...', 'CC..CC...K...', '..K..........', '.......K.....', '.RTL..RTL....', '.............', '..K..o...K...', '.............', '.RTL..RTL.K..', '...K.........', 'm..RTL.RTl..m'] },
    cloud: { floor: 'marble', wall: 'crypt', win: 'golden', door: 6, k: 1.52, table: 'table_tomb', chair: 'chair_throne', stove: 'stove_inferno', counter: 'counter_marble', sign: '#bfe6ff', cook: 'Sky Chef', boss: 'Madame Altitude', bossSpd: 1.5,
      look: { type: 'celeb', head: 'egg', body: 'curvy', shirt: '#8fb8ff', shirtStyle: 'sequin', hair: 'bun', hairColor: '#f4f0ff', glasses: 'sun', lash: true, sleeve: 'long' }, dishes: [['truffle_brain', 24], ['grave_banquet', 5], ['midnight_feast', 14], ['hydra_hotpot', 11]],
      map: ['SSSSf..q.q.qg', '.....B...K...', 'C.CC.C...K...', '..K..........', '......K......', '.RTL.RTL..K..', '.............', '..K.....K....', '.RTL.RTL.....', '..........K..', '.RTL.RTl.....', '....K........', 'a..c..w..c..a'] },
    corp: { floor: 'marble', wall: 'gold', win: 'neon', door: 7, k: 1.57, table: 'table_neon', chair: 'chair_diner', stove: 'stove_inferno', counter: 'counter_steel', sign: '#7be04a', cook: 'Food Scientist', boss: 'Dr. Blandwell', bossSpd: 1.6,
      look: { type: 'nurse', head: 'square', body: 'strong', shirt: '#eef4f2', shirtStyle: 'chef', hat: null, hair: 'sidepart', hairColor: '#b9c4c9', glasses: 'sun', beard: null, noseStyle: 'long', sleeve: 'long', pants: '#2b2238', build: 1.2 }, dishes: [['grave_banquet', 10], ['rocket_shake', 12], ['embalmed_cake', 20], ['reaper_platter', 8], ['volcano_wings', 14]],
      map: ['SSSSSf..t.t.zb', '......B...K...', 'CC.CC.C...K...', '..K...........', '.......K...K..', '.RTL..RTL.....', '..............', '....K.........', '.RTL..RTL..K..', '..............', '..K....K...K..', '.RTL..RTL.....', 'b....K........', 'b.k..n..n..k.b'] }
  };
  const VEC = [[1, 0], [0, 1], [-1, 0], [0, -1]], rnd = (a, b) => a + Math.random() * (b - a), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dirOf = (dx, dy) => Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3);
  const GUESTS = ['local', 'local', 'local', 'granny', 'hipster', 'goth', 'jogger', 'nurse', 'builder', 'teen', 'nerd', 'bizman', 'bizwoman', 'grandpa', 'couch', 'teacher', 'punk', 'yoga'];
  const HOME = 1.3; // zombies fight harder at home: tuned so a team with the same power wins about half the time
  const HP = 28, OUTW = 4; // health per power point (sets how long raids last), street columns that can be walked on

  /* ---------- simulation ---------- */
  function Sim(opt) {
    const rv = opt.rival, cfg = rv.room || RIVALS[rv.id] || RIVALS.sunny, H = cfg.h || cfg.map.length, W = cfg.w || cfg.map[0].length, DY = cfg.door, GW = W + OUTW, solid = new Uint8Array(GW * H), base = (rv.cash && rv.cash[0]) || 100;
    const S = { cfg, W, H, DY, t: 0, inT: 0, items: [], counters: [], zs: [], foes: [], custs: [], bones: [], stolen: [], cash: 0, eaten: 0, boss: null, over: null, ev: () => { } };
    const look = (type, o) => Object.assign(DH.Chars ? DH.Chars.randomLook(type) : {}, o), power = rv.def * (cfg.k || HOME) * rnd(.82, 1.18); // some nights the kitchen is on form
    const guest = c => { c.user = { k: 'cust', x: c.x, y: c.y, dir: c.rot, hp: 2, max: 2, seat: c, react: rnd(.4, 2), brave: Math.random() < .4, look: look(GUESTS[Math.floor(Math.random() * GUESTS.length)]) }; S.custs.push(c.user); };
    if (cfg.zeds) cafe(); else cfg.map.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === '.') return; const add = (type, rot, more) => { const i = Object.assign({ type, rot, x: x + .5, y: y + .5 }, more); S.items.push(i); if (ch !== '~') solid[y * GW + x] = 1; return i; };
      if (ch === 'B' || ch === 'K') {
        const boss = ch === 'B', f = { k: boss ? 'boss' : 'cook', x: x + .5, y: y + .5, dir: 1, hx: x + .5, hy: y + .5, boss, name: boss ? cfg.boss : cfg.cook, look: boss ? look('local', Object.assign({ seed: 7, lash: false, beard: null, skirt: false, body: 'big', gear: null, face: null }, cfg.look)) : look('chef') };
        S.foes.push(f); if (boss) S.boss = f; else if (!S.chef) { S.chef = f; f.chef = true; f.name = 'Head Chef'; f.look.shirt = '#ffd23f'; }
      } else if (ch === 'S') add(cfg.stove, 1);
      else if (ch === 'C') { const d = cfg.dishes[S.counters.length]; S.counters.push(add(cfg.counter, 1, { dish: d ? { r: d[0], n: d[1] } : null })); }
      else if (ch === 'T') add(cfg.table, 0);
      else if ('rdluRDLU'.includes(ch)) {
        const rot = 'rdlu'.indexOf(ch.toLowerCase()), c = add(cfg.chair, rot, { chair: true });
        if (ch < 'a') guest(c);
      } else if (DECOR[ch]) add(DECOR[ch], 0, { flat: ch === '~' });
    }));
    // a friend's cafe: their own furniture, with their best zombies standing guard, the strongest one furthest from the door
    function cafe() {
      const rooms = [cfg.items, cfg.items.filter(i => i.flat || i.y === 0 || i.cat === 'counter'), cfg.items.filter(i => i.flat || i.y === 0)]; let open = [];
      for (const l of rooms) { // a room too full to fight in loses its loose furniture
        S.items.length = S.counters.length = 0; solid.fill(0);
        l.forEach(i => { const o = { type: i.type, rot: i.rot, x: i.x + .5, y: i.y + .5, flat: i.flat, chair: i.cat === 'chair', dish: i.dish ? { r: i.dish.r, n: i.dish.n } : null }; S.items.push(o); if (!i.flat) solid[i.y * GW + i.x] = 1; if (i.cat === 'counter') S.counters.push(o); });
        open = [{ x: W - 1, y: DY, d: 0 }]; const been = new Set([DY * GW + W - 1]);
        for (let k = 0; k < open.length; k++) VEC.forEach(v => { const x = open[k].x + v[0], y = open[k].y + v[1], c = y * GW + x; if (x < 0 || y < 0 || x >= W || y >= H || solid[c] || been.has(c)) return; been.add(c); open.push({ x, y, d: open[k].d + 1 }); });
        if (open.filter(o => o.d > 2).length >= cfg.staff.length + 6) break;
      }
      S.open = open; const spots = open.filter(o => o.d > 2), used = [];
      cfg.staff.forEach((m, i) => {
        const at = spots.map(o => [o, i ? Math.min(3.5, ...used.map(u => dist(u, o))) * 2 + o.d * .15 : o.d]).sort((a, b) => b[1] - a[1])[0][0]; used.push(at); spots.splice(spots.indexOf(at), 1);
        const f = { k: i ? 'cook' : 'boss', zed: true, x: at.x + .5, y: at.y + .5, dir: 1, hx: at.x + .5, hy: at.y + .5, boss: !i, name: m.name, look: m.look, cls: m.cls, pw: m.pw, human: m.human }; S.foes.push(f); if (!i) S.boss = f;
      });
      S.items.filter(i => i.chair && VEC.some(v => S.items.some(t => t.type.startsWith('table') && t.x === i.x + v[0] && t.y === i.y + v[1]))).slice(0, 8).forEach(c => { if (Math.random() < .6) guest(c); });
    }
    // staff share the rival's power: the boss holds about a third of it
    const cooks = S.foes.filter(f => !f.boss), units = cooks.length + .3;
    const all6 = S.foes.reduce((a, f) => a + (f.pw || 0), 0); // friends' zombies each bring their own power
    S.foes.forEach((f, i) => { const u = f.pw ? f.pw / all6 : f.boss ? .34 : .66 * (f.chef ? 1.3 : 1) / units; Object.assign(f, { max: power * HP * u, dps: power * (f.pw ? u : f.boss ? .32 : .68 * (f.chef ? 1.3 : 1) / units), rate: f.boss ? 1.3 : 1, spd: f.boss ? cfg.bossSpd || 1.35 : 1.55, id: i, cd: rnd(0, .5), at: rnd(0, 5), anim: f.boss || f.zed ? 'idle' : 'cook', hits: 0 }); f.hp = f.max; });
    opt.team.forEach((m, i) => {
      const cl = DH.Data.classes[m.cls] || {}, br = m.cls === 'bruiser' ? 1.35 : cl.dmg || 1, max = (m.en * 2 + m.str + m.spd) * HP * (cl.hp || 1) * (m.vigor || 1);
      S.zs.push({ k: 'z', id: m.id, name: m.name, look: m.look, cls: m.cls, max, hp: Math.max(1, max * clamp(m.e, 5, 100) / 100), dps: (m.str * 3 + m.spd) * br, rate: .85, spd: 1.35 + Math.min(10, m.spd) * .11 + (m.cls === 'runner' ? .3 : m.cls === 'werewolf' ? .6 : 0), leech: cl.leech || 0, x: W + 2 + (i % 2) * .8, y: clamp(DY + .5 + (i % 2 ? -1 : 1) * (.6 + i * .45), .4, H - .4), dir: 2, delay: i * .55, cd: 0, at: i, anim: 'idle', munch: 0, order: null, auto: null, think: 0 });
    });

    /* path finding: breadth first from the goal back to the walker, returns the next point to walk to */
    const cell = (x, y) => clamp(Math.floor(y), 0, H - 1) * GW + clamp(Math.floor(x), 0, GW - 1);
    const seen = new Int32Array(GW * H), q = new Int32Array(GW * H); let stamp = 0;
    const wall = (ax, bx, ay, by) => (ax < W) !== (bx < W) && (ay !== DY || by !== DY);
    function next(a, tx, ty) {
      const goal = cell(tx, ty), from = cell(a.x, a.y); if (goal === from) return [tx, ty];
      let h = 0, n = 0; stamp++; q[n++] = goal; seen[goal] = stamp;
      while (h < n) {
        const c = q[h++], cx = c % GW, cy = (c - cx) / GW;
        for (let i = 0; i < 8; i++) {
          const dx = i < 4 ? VEC[i][0] : i & 1 ? 1 : -1, dy = i < 4 ? VEC[i][1] : i > 5 ? 1 : -1, x = cx + dx, y = cy + dy, k = y * GW + x;
          if (x < 0 || y < 0 || x >= GW || y >= H || seen[k] === stamp || (solid[k] && k !== from) || wall(cx, x, cy, y)) continue;
          if (i > 3 && (solid[c] || solid[k] || solid[cy * GW + x] || solid[y * GW + cx])) continue;
          if (k === from) return c === goal && !solid[c] ? [tx, ty] : [cx + .5, cy + .5]; seen[k] = stamp; q[n++] = k;
        }
      }
      return null;
    }
    S.solid = (x, y) => !!solid[y * GW + x];
    S.reach = (a, b) => !!next(a, b.x, b.y);
    function go(a, x, y, dt, sp) {
      a.pt = (a.pt || 0) - dt; const g = cell(x, y);
      if (!a.wp || a.pt <= 0 || a.g !== g || Math.hypot(a.wp[0] - a.x, a.wp[1] - a.y) < .1) { a.wp = next(a, x, y); a.g = g; a.pt = .5; }
      if (!a.wp) { a.anim = 'idle'; return; }
      const dx = a.wp[0] - a.x, dy = a.wp[1] - a.y, d = Math.hypot(dx, dy), s = Math.min(d, sp * dt); if (d > .01) { a.x += dx / d * s; a.y += dy / d * s; if (d > .08) a.dir = dirOf(dx, dy); }
      a.anim = 'walk';
    }
    const free = (a, x, y) => x > .15 && y > .15 && x < GW - .1 && y < H - .1 && !solid[cell(x, y)] && !wall(Math.floor(a.x), Math.floor(x), Math.floor(a.y), Math.floor(y));
    const inside = z => !z.ko && z.x < W + .1, up = f => !f.dead, near = (a, l, w) => { let b = null, m = 1e9; l.forEach(o => { const d = dist(a, o) + (w ? w(o) : 0); if (d < m) { m = d; b = o; } }); return b; };
    const heal = (z, k) => { const v = Math.min(z.max - z.hp, z.max * k); z.hp += v; S.ev('heal', z, Math.round(k * 100)); };
    // a tombstone's help: 'str' makes the whole team hit harder for a while, 'hp' heals the chosen zombie, or the worst off. false when it would do nothing
    S.fury = 0; S.boost = (k, z) => {
      const l = S.zs.filter(inside); if (S.over || S.won || !l.length) return false;
      if (k === 'str') { if (S.fury > 0) return false; S.fury = 5; l.forEach(z => S.ev('fury', z)); return true; }
      const t = z && l.includes(z) && z.hp < z.max ? z : l.filter(z => z.hp < z.max).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; if (!t) return false; heal(t, 1); return true;
    };
    function hit(a, t, mul = 1) {
      const d = a.dps * a.rate * mul * (a.k === 'z' && S.fury > 0 ? 1.5 : 1) * rnd(.7, 1.3); t.hurt = .22;
      if (t.k === 'cust') { t.hp -= 1; S.ev('bite', t); } else { t.hp -= d; t.awake = true; if (a.leech) a.hp = Math.min(a.max, a.hp + d * a.leech); S.ev('hit', t, Math.max(1, Math.round(d))); }
      if (t.hp > 0) return; t.hp = 0;
      if (t.k === 'z') { t.ko = true; t.order = null; t.anim = 'sleep'; S.ev('ko', t); return; }
      t.dead = true; t.fade = 0; if (t.boss) { S.won = true; S.wonT = 1.3; } // nothing can take the win away now
      if (t.seat) t.seat.user = null; a.munch = t.k === 'cust' ? .8 : 1.15; a.food = t; S.ev('down', t);
    }
    // walk up to someone and swing at them
    function fight(a, t, dt, sp) {
      if (dist(a, t) > (t.boss || a.boss ? 1.2 : 1.05)) return go(a, t.x, t.y, dt, sp);
      a.wp = null; a.dir = dirOf(t.x - a.x, t.y - a.y); a.anim = 'fight'; if (a.cd > 0) return; a.cd = a.rate * rnd(.9, 1.1);
      if (a.boss && ++a.hits % 4 === 0) { S.ev('slam', a); S.zs.forEach(z => { if (inside(z) && dist(a, z) < 1.6) hit(a, z, .7); }); } else hit(a, t, a.order ? 1.2 : 1); // a direct order fires a zombie up
    }
    S.order = (z, o) => { if (!z.ko) { z.order = o; z.auto = null; z.steal = 0; z.wp = null; } };
    const valid = o => o.k === 'hit' ? !o.t.dead && !o.t.gone : o.k === 'steal' ? !!o.c.dish : true;
    function zombie(z, dt) {
      if (z.ko) return; if ((z.delay -= dt) > 0) { z.anim = 'idle'; return; }
      if (z.munch > 0) {
        z.anim = 'fight'; if ((z.munch -= dt) > 0) return; const f = z.food, pay = Math.round(base * (f.k === 'cust' ? .04 : f.boss ? .15 : .06)); S.eaten++; z.ate = (z.ate || 0) + 1; S.cash += pay; S.ev('cash', z, pay); heal(z, f.k === 'cust' ? .12 : .2); z.food = null; if (f.boss) S.finish(true); return;
      }
      if (z.order && !valid(z.order)) z.order = null; const o = z.order; z.prog = 0;
      if (o && o.k === 'steal') {
        if (dist(z, o.c) > 1.12) { z.steal = 0; return go(z, o.c.x, o.c.y, dt, z.spd); }
        z.dir = dirOf(o.c.x - z.x, o.c.y - z.y); z.anim = 'clean'; z.steal = (z.steal || 0) + dt; z.prog = z.steal / 1.2; if (z.steal < 1.2) return;
        const d = o.c.dish, had = S.stolen.find(s => s.r === d.r); if (had) had.n += d.n; else S.stolen.push({ r: d.r, n: d.n }); o.c.dish = null; z.order = null; z.steal = z.prog = 0; S.ev('steal', o.c, d); return;
      }
      if (o && o.k === 'go') { if (dist(z, o) > .2 && !o.hold) return go(z, o.x, o.y, dt, z.spd); o.hold = (o.hold || 0) + dt; z.anim = 'idle'; if (o.hold > 2 || z.hurt > 0) z.order = null; return; }
      if (o) return fight(z, o.t, dt, z.spd);
      if ((z.think -= dt) <= 0 || !z.auto || z.auto.dead || z.auto.gone) { z.think = .9; z.auto = near(z, S.foes.filter(up), f => f.boss && !f.awake ? 5 : 0); if (z.hp < z.max * .5) { const c = near(z, S.custs.filter(c => !c.dead && !c.gone)); if (c && dist(z, c) < 1.7) z.auto = c; } }
      if (z.auto) fight(z, z.auto, dt, z.spd); else z.anim = 'cheer';
    }
    function foe(f, i, dt) {
      if (f.dead) return; if (S.won) { go(f, W + 3.6, DY + .5, dt, 2); f.anim = 'flee'; return; } // no boss, no fight
      const ins = S.zs.filter(inside), down = cooks.filter(c => c.dead).length;
      if (!f.awake) { f.anim = f.boss || f.zed ? 'guard' : 'cook'; if (f.boss ? S.inT > 20 || down * 2 >= cooks.length || ins.some(z => dist(z, f) < 2.3) : S.inT > .8 + i * .7 || ins.some(z => dist(z, f) < 2)) { f.awake = true; S.ev('wake', f); } return; }
      if ((f.think = (f.think || 0) - dt) <= 0 || !f.tgt || !inside(f.tgt)) { f.think = 1; f.tgt = f.chef ? ins.reduce((a, b) => !a || b.hp < a.hp ? b : a, null) : near(f, ins); }
      if (f.tgt) fight(f, f.tgt, dt, f.spd); else if (dist(f, { x: f.hx, y: f.hy }) > .4) go(f, f.hx, f.hy, dt, f.spd); else f.anim = 'idle';
    }
    function cust(c, dt) {
      if (c.dead || c.gone) return; if (c.hurt > 0 && c.react > 0) c.react = 0;
      if (!S.inT || (c.react -= dt) > 0) { c.anim = S.inT ? 'sit' : 'eat'; return; }
      if (c.seat) { c.seat.user = null; c.seat = null; S.ev('panic', c); }
      if (c.brave && c.react > -9) { c.anim = 'infect'; return; } // cowers on the spot, then makes a run for it
      go(c, W + 3.6, DY + .5, dt, 1.75); c.anim = 'flee'; if (c.x > W + 3.2) c.gone = true;
    }
    S.finish = (win, retreated) => {
      if (S.over || S.won && !win) return; // once the boss is down only a win counts
      S.over = { win: !!win, retreated: !!retreated, team: S.zs.map(z => ({ id: z.id, e: z.ko ? 0 : clamp(Math.round(z.hp / z.max * 100), 1, 100), ko: !!z.ko, ate: z.ate || 0 })), stolen: S.stolen.map(s => ({ r: s.r, n: s.n })), eaten: S.eaten, cash: S.cash };
      S.ev('over', S.over);
    };
    const all = [...S.zs, ...S.foes, ...S.custs];
    S.step = dt => {
      S.t += dt; if (S.fury > 0) S.fury -= dt; all.forEach(a => { a.at = (a.at || 0) + dt; if (a.hurt > 0) a.hurt -= dt; if (a.cd > 0) a.cd -= dt; if (a.dead && !a.gone && (a.fade += dt / 1.15) >= 1) { a.gone = true; S.bones.push({ x: a.x, y: a.y, s: a.boss ? 1.6 : 1 }); } });
      if (S.over) { // everyone reacts while the banner is up
        const o = S.over; S.zs.forEach(z => { if (z.ko) return; if (o.retreated) go(z, W + 3.6, DY + .5, dt, z.spd * 1.5); else z.anim = 'cheer'; });
        S.foes.forEach(f => { if (!f.dead) { if (o.win) { go(f, W + 3.6, DY + .5, dt, 2); f.anim = 'flee'; } else f.anim = 'cheer'; } }); return;
      }
      if (S.inT || S.zs.some(inside)) S.inT += dt;
      S.zs.forEach(z => zombie(z, dt)); if (S.over) return; S.foes.forEach((f, i) => foe(f, i, dt)); S.custs.forEach(c => cust(c, dt));
      const L = [...S.zs.filter(z => !z.ko && z.delay <= 0), ...S.foes.filter(up)], m = Math.min(1, dt * 7);
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
        const a = L[i], b = L[j], r = a.boss || b.boss ? .8 : .56; let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d >= r) continue; if (d < .01) { dx = .01; dy = rnd(-.01, .01); d = .015; }
        const p = (r - d) / 2 * m / d; if (free(a, a.x - dx * p, a.y - dy * p)) { a.x -= dx * p; a.y -= dy * p; } if (free(b, b.x + dx * p, b.y + dy * p)) { b.x += dx * p; b.y += dy * p; }
      }
      if (S.won) { if ((S.wonT -= dt) <= 0) S.finish(true); } else if (S.zs.every(z => z.ko) || S.t > 180) S.finish(false);
    };
    if (opt.visit) S.step = dt => { // just looking: their zombies potter about and the customers eat
      S.t += dt; all.forEach(a => { a.at = (a.at || 0) + dt; }); S.custs.forEach(c => { c.anim = 'eat'; });
      S.foes.forEach(f => {
        if (!f.to || dist(f, f.to) < .2 || f.walk < 0) { const o = S.open[Math.floor(Math.random() * S.open.length)]; f.stay = f.to ? rnd(1.5, 6) : rnd(0, 3); f.to = { x: o.x + .5, y: o.y + .5 }; f.walk = 14; f.pose = Math.random() < .2 ? 'cheer' : 'idle'; if (f.stay > 1 && Math.random() < .6) f.dir = Math.floor(Math.random() * 2); }
        if ((f.stay -= dt) > 0) { f.anim = f.pose; return; } f.walk -= dt; go(f, f.to.x, f.to.y, dt, .9);
      });
    };
    return S;
  }

  /* headless run. smart = a player who focuses fire, leaves the boss for last and snacks when hurt */
  function simulate(opt, o) {
    const S = Sim(opt); let think = 0;
    while (!S.over) {
      if (o && o.smart && (think -= .05) <= 0) {
        think = .4; const act = S.zs.filter(z => !z.ko && z.x < S.W), live = S.foes.filter(f => !f.dead), cooks = live.filter(f => !f.boss), c = act.length ? { x: act.reduce((a, z) => a + z.x, 0) / act.length, y: act.reduce((a, z) => a + z.y, 0) / act.length } : { x: S.W, y: S.DY };
        const t = (cooks.length ? cooks : live).sort((a, b) => dist(a, c) + a.hp / a.max * 3 - dist(b, c) - b.hp / b.max * 3)[0];
        act.forEach(z => { if (z.munch > 0) return; const s = z.hp < z.max * .6 && S.custs.filter(k => !k.dead && !k.gone && k.x < S.W).sort((a, b) => dist(a, z) - dist(b, z))[0]; const g = s && dist(s, z) < 5 ? s : t; if (g && !(z.order && z.order.t === g)) S.order(z, { k: 'hit', t: g }); });
      }
      S.step(.05);
    }
    S.over.time = S.t; return S.over;
  }

  /* ---------- view ---------- */
  function start(cv, opt, onDone) {
    const S = Sim(opt), F = DH.Furn, C = DH.Chars, I = DH.Icons, cfg = S.cfg, W = S.W, H = S.H, ctx = cv.getContext('2d'), P = (x, y, z = 0) => [(x - y) * 48, (x + y) * 24 - z];
    const cam = { x: 0, y: 0, z: 1 }, fx = [], loot = [], btns = []; let vw = 0, vh = 0, sl = 0, dpr = 1, t = 0, last = 0, raf = 0, dead = false, sent = false, sel = null, shake = 0, fought = false, taught = 0, hint = 9, endT = 0, bg = null, bgBox = null, drag = null, panT = 0, cashShown = 0;
    const play = n => { if (DH.Audio) DH.Audio.play(n); }, guard = f => { ctx.save(); try { f(); } catch (e) { if (!guard.w) { guard.w = 1; console.warn('raid draw', e); } } ctx.restore(); };
    const toScreen = (x, y, z = 0) => { const [a, b] = P(x, y, z); return [(a - cam.x) * cam.z + vw / 2, (b - cam.y) * cam.z + vh / 2]; }, toWorld = (sx, sy) => [(sx - vw / 2) / cam.z + cam.x, (sy - vh / 2) / cam.z + cam.y];
    const float = (a, text, color, size = 15) => fx.push({ x: a.x, y: a.y, z: a.boss ? 120 : 84, dx: rnd(-10, 10), text, color, size, t: 0 });
    S.ev = (k, a, v) => {
      if (k === 'hit') { float(a, '-' + v, a.k === 'z' ? '#ff8a7a' : '#fff', a.k === 'z' ? 13 : 15); if (Math.random() < .4) play('bite'); }
      else if (k === 'bite') { float(a, 'CHOMP', '#ffe14a'); play('bite'); }
      else if (k === 'heal') { float(a, '+' + v, '#a6ff5a', 21); play('eat'); }
      else if (k === 'fury') { float(a, 'GRRR!', '#ff9a3a', 20); play('angry'); }
      else if (k === 'cash') { fx.push({ x: a.x, y: a.y, z: 112, dx: 0, text: '+$' + v, color: '#ffe14a', size: 14, t: 0 }); play('coin'); }
      else if (k === 'slam') { shake = .45; float(a, 'SLAM!', '#ff5a4a', 24); play('place'); }
      else if (k === 'ko') { float(a, 'K.O.', '#ff5a4a', 22); shake = .25; play('zombie'); if (sel === a) sel = null; }
      else if (k === 'down') { shake = a.boss ? .6 : .15; if (a.k !== 'cust') play('scream'); }
      else if (k === 'panic') { if (Math.random() < .5) play('scream'); }
      else if (k === 'wake' && a.boss) { float(a, 'GET OUT!', '#ffc23a', 22); shake = .3; play('angry'); }
      else if (k === 'steal') { const [x, y] = toScreen(a.x, a.y, 50); loot.push({ r: v.r, x, y, t: 0 }); play('whoosh'); }
      else if (k === 'over') { endT = 1.6; sel = null; play(a.win ? 'win' : a.retreated ? 'whoosh' : 'lose'); }
    };

    /* camera */
    const mid = P(W / 2 + .4, H / 2);
    function clampCam() { const s = (W + H); cam.x = clamp(cam.x, mid[0] - s * 30, mid[0] + s * 30); cam.y = clamp(cam.y, mid[1] - s * 18 - 40, mid[1] + s * 18); }
    function resize() {
      sl = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sl')) || 0; dpr = Math.min(2, window.devicePixelRatio || 1); vw = cv.clientWidth || window.innerWidth; vh = cv.clientHeight || window.innerHeight; cv.width = vw * dpr; cv.height = vh * dpr;
      cam.z = clamp(Math.min((vw - 16) / ((W + H) * 48 + 90), (vh - 210) / ((W + H) * 24 + 150)), opt.visit ? .27 : .5, 1.6); cam.x = mid[0]; cam.y = mid[1] - 50 + 20 / cam.z; if (!opt.visit && (W + H) * 48 * cam.z > vw) { const d = P(W - 1, S.DY + .5); cam.x = d[0]; }
    }
    function layer() {
      const sc = Math.min(1.5, dpr * 1.25), x0 = -(H + 11) * 48, x1 = (W + 13) * 48, y0 = -11 * 24 - 200, y1 = (W + H + 13) * 24; bg = document.createElement('canvas'); bg.width = (x1 - x0) * sc; bg.height = (y1 - y0) * sc; bgBox = [x0, y0, x1 - x0, y1 - y0];
      const g = bg.getContext('2d'); g.scale(sc, sc); g.translate(-x0, -y0); guard(() => F.drawGround(g, W, H, S.DY)); guard(() => F.drawRoom(g, W, H, cfg.floor, cfg.wall, S.DY, cfg.win, cfg.hung));
      // the rival's name on the left wall
      g.save(); g.transform(1, -.5, 0, 1, -H * 48, H * 24); g.translate(H * 24, -96); const n = opt.rival.name || '', bw = Math.min(H * 48 - 30, 250); g.beginPath(); g.roundRect(-bw / 2, -25, bw, 50, 12); g.fillStyle = cfg.sign; g.fill(); g.lineWidth = 3; g.strokeStyle = OUT; g.stroke(); g.beginPath(); g.roundRect(-bw / 2 + 6, -19, bw - 12, 38, 8); g.fillStyle = '#2b1440'; g.fill();
      let s = 26; g.textAlign = 'center'; g.textBaseline = 'middle'; do g.font = s + 'px ' + FONT; while (g.measureText(n).width > bw - 26 && --s > 9); g.fillStyle = cfg.sign; g.fillText(n, 0, 1); g.restore();
    }
    const cache = new Map(), cached = (k, w, h, f) => { let s = cache.get(k); if (!s) { s = document.createElement('canvas'); s.width = w * 2; s.height = h * 2; const g = s.getContext('2d'); g.scale(2, 2); guard(() => f(g)); cache.set(k, s); } return s; };
    const sprite = (i, front) => { const [x, y] = P(i.x, i.y); ctx.drawImage(cached(i.type + i.rot + (front ? 'f' : ''), 220, 240, g => { g.translate(110, 170); front ? F.drawChairFront(g, i.type, i.rot) : F.draw(g, i.type, i.rot); }), x - 110, y - 170, 220, 240); };
    const icon = (id, x, y, s) => ctx.drawImage(cached('i' + id, 64, 64, g => { g.translate(32, 32); I.draw(g, id, 60, 0); }), x - s / 2, y - s / 2, s, s);
    function text(s, x, y, size, fill, align = 'center', w) { ctx.font = size + 'px ' + FONT; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = w || Math.max(3, size * .26); ctx.strokeStyle = OUT; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); }
    const box = (x, y, w, h, r, fill, lw) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = OUT; ctx.stroke(); } };
    function bar(x, y, w, h, v, col) { v = clamp(v, 0, 1); box(x - w / 2 - 2, y - 2, w + 4, h + 4, h / 2 + 2, OUT); box(x - w / 2, y, w, h, h / 2, '#57406b'); if (v > .01) { box(x - w / 2, y, Math.max(h, w * v), h, h / 2, col); box(x - w / 2 + 2, y + 1, Math.max(1, w * v - 4), h * .35, h * .18, 'rgba(255,255,255,.4)'); } }
    const zcol = v => v > .5 ? '#6fe03a' : v > .25 ? '#c9dd3c' : '#ffb03a';

    /* Cap'n Crabby is an actual crab */
    function crab(a) {
      const p = a.at * 8, f = a.anim === 'fight', b = a.anim === 'walk' ? Math.abs(Math.sin(p)) * 3 : Math.sin(a.at * 2), e = (x, y, rx, ry, col, r = 0) => { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, r, 0, 7); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 2.2; ctx.strokeStyle = OUT; ctx.stroke(); };
      ctx.fillStyle = 'rgba(34,12,48,.3)'; ctx.beginPath(); ctx.ellipse(0, 0, 36, 13, 0, 0, 7); ctx.fill(); ctx.lineCap = 'round';
      [-1, 1].forEach(s => { for (let i = 0; i < 3; i++) { const l = Math.sin(p + i * 2 + s) * (a.anim === 'walk' ? 4 : .5); [[7, OUT], [3.6, '#c9382c']].forEach(([w, c]) => { ctx.beginPath(); ctx.moveTo(s * 18, -18 - b); ctx.lineTo(s * (32 + i * 3), -24 + i * 5 - b); ctx.lineTo(s * (34 + i * 3) + l, i * 4 - 3); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(); }); } });
      ctx.translate(0, -b); e(0, -24, 31, 20, '#e8503a'); e(0, -17, 20, 10, '#ffb27a'); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-12, -35, 9, 4, -.4, 0, 7); ctx.fill();
      [-1, 1].forEach(s => { const r = f ? Math.sin(p + s) * 12 : 0, x = s * 37, y = -44 - r; [[9, OUT], [5, '#e8503a']].forEach(([w, c]) => { ctx.beginPath(); ctx.moveTo(s * 25, -28); ctx.lineTo(x, y + 10); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(); }); e(x, y - 4, 13, 15, '#ff6a4a', s * .3); ctx.beginPath(); ctx.moveTo(x, y - 2); ctx.lineTo(x - 6, y - 22); ctx.lineTo(x + 6, y - 22); ctx.closePath(); ctx.fillStyle = OUT; ctx.fill(); });
      [-9, 9].forEach(x => { ctx.beginPath(); ctx.moveTo(x, -40); ctx.lineTo(x, -50); ctx.lineWidth = 5; ctx.strokeStyle = OUT; ctx.stroke(); e(x, -53, 6.5, 7, '#fff'); ctx.fillStyle = OUT; ctx.beginPath(); ctx.arc(x + (a.dir === 0 || a.dir === 3 ? 2 : -2), -52, 2.8, 0, 7); ctx.fill(); });
      ctx.beginPath(); ctx.arc(0, f ? -25 : -30, 8, .2, Math.PI - .2, f); ctx.lineWidth = 2.6; ctx.strokeStyle = OUT; ctx.stroke();
      e(0, -66, 17, 9, '#fffaf0'); box(-13, -64, 26, 7, 2, '#2f4f8f', 2); e(0, -57, 14, 3, '#22335f'); e(0, -67, 3.4, 3.4, '#ffd84a');
    }
    function actor(a) {
      const [x, y] = P(a.x, a.y); ctx.save(); ctx.translate(x, y);
      const o = sel && sel.order, mark = o && o.t === a; if (sel === a || mark) { ctx.save(); ctx.scale(1, .5); ctx.beginPath(); ctx.arc(0, 0, (a.boss ? 42 : 29) + Math.sin(t * 6) * 2, 0, 7); ctx.fillStyle = mark ? 'rgba(255,80,60,.35)' : 'rgba(150,255,90,.45)'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = mark ? '#ff5a4a' : '#d8ff8a'; ctx.stroke(); ctx.restore(); }
      if (a.zed && !a.dead && !mark && !opt.visit) { ctx.save(); ctx.scale(1, .5); ctx.beginPath(); ctx.arc(0, 0, a.boss ? 40 : 27, 0, 7); ctx.fillStyle = 'rgba(255,70,50,.28)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#ff5a4a'; ctx.stroke(); ctx.restore(); } // red ring: not one of yours
      if (a.hurt > 0 && !a.ko) ctx.translate(Math.sin(t * 60) * 3, 0); const s = a.boss && !opt.visit ? 1.35 : 1; ctx.scale(s, s); if (a.dead) ctx.globalAlpha = clamp(1.2 - a.fade, 0, 1);
      if (a.boss && cfg.crab) { if (a.dead) { ctx.translate(0, -30); ctx.rotate(Math.PI); ctx.translate(0, 10); } crab(a); }
      else guard(() => C.draw(ctx, { look: a.look, zombie: a.k === 'z' || !!a.zed && !a.human, dir: a.dir, anim: a.dead ? 'sleep' : a.anim, phase: a.at, mood: a.k === 'z' || opt.visit ? 'happy' : 'angry', role: null, skinTone: a.cls }, t));
      ctx.restore(); if (a.munch > 0) { const k = (t * 5) % 1; ctx.fillStyle = '#d8362e'; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(x + Math.cos(i * 1.9) * 26 * k, y - 30 - Math.sin(k * 3) * 16 + i * 3, 3.2 * (1 - k), 0, 7); ctx.fill(); } }
    }
    function over(a) {
      if (a.dead || a.gone) return; const [x, y0] = P(a.x, a.y), y = y0 - (a.boss && cfg.crab ? 0 : C.lift(a.look) * (a.boss && !opt.visit ? 1.35 : 1)); // clear of tall hats and hair
      if (opt.visit) { if (a.zed) text(a.name, x, y - 108, (sel === a ? 14 : 11) / clamp(cam.z, .4, 1), sel === a ? '#d8ff9a' : '#fff'); return; }
      if (a.k === 'z') { if (a.ko) return; bar(x, y - 106, 38, 6, a.hp / a.max, zcol(a.hp / a.max)); if (a.prog > 0) bar(x, y - 118, 38, 6, a.prog, '#6fe3ff'); if (sel === a) text(a.name || '', x, y - 128, 13, '#d8ff9a'); }
      else if (a.k !== 'cust') { const h = a.boss ? cfg.crab ? 112 : 146 : 106; if (a.awake || a.boss || a.zed) bar(x, y - h, a.boss ? 60 : 38, a.boss ? 8 : 6, a.hp / a.max, '#ff4a3a'); if (a.boss) icon('star', x, y - h - 17, 30); else if (a.chef) icon('role_cook', x, y - h - 13, 22); }
      else if (a.react < 0) icon('warning', x, y - 112 + Math.sin(t * 9) * 3, 20);
      const o = sel && sel.order; if (o && o.t === a) arrow(x, y - (a.boss ? 184 : 134));
    }
    function arrow(x, y) { y += Math.sin(t * 8) * 5; ctx.beginPath(); ctx.moveTo(x - 13, y - 14); ctx.lineTo(x + 13, y - 14); ctx.lineTo(x, y + 6); ctx.closePath(); ctx.fillStyle = '#ff5a4a'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke(); }
    function item(i) {
      sprite(i); const [x, y] = P(i.x, i.y); if (F.hasDynamic(i.type)) guard(() => { ctx.translate(x, y); F.drawDynamic(ctx, i.type, i.rot, t + i.x, { active: i.type === cfg.stove && !S.over, on: true }); });
      if (i.dish) { if (sel && !opt.visit) { ctx.globalAlpha = .4 + Math.sin(t * 5) * .2; ctx.fillStyle = '#fff3a0'; ctx.beginPath(); ctx.ellipse(x, y - 48, 28, 18, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; } icon(i.dish.r, x, y - 52, 44); text('' + i.dish.n, x + 16, y - 38, 13, '#fff'); }
    }
    function scene() {
      ctx.drawImage(bg, ...bgBox); S.items.forEach(i => { if (i.flat) item(i); });
      const o = sel && sel.order; if (o && o.k === 'go') { const [x, y] = P(o.x, o.y); ctx.lineWidth = 3; ctx.strokeStyle = '#d8ff8a'; ctx.beginPath(); ctx.ellipse(x, y, 20, 10, 0, 0, 7); ctx.stroke(); }
      const L = []; S.items.forEach(i => { if (i.flat) return; L.push([i.x + i.y, () => item(i)]); if (i.chair && i.rot > 1 && i.user) L.push([i.x + i.y + .03, () => sprite(i, true)]); });
      S.bones.forEach(b => L.push([b.x + b.y - .3, () => guard(() => { const [x, y] = P(b.x, b.y); ctx.translate(x, y); ctx.scale(b.s, b.s); ctx.fillStyle = 'rgba(150,30,40,.35)'; ctx.beginPath(); ctx.ellipse(0, 0, 24, 11, 0, 0, 7); ctx.fill(); F.bone(ctx, -17, 3, 9, -6, 4); F.bone(ctx, -9, -7, 17, 4, 4); F.skull(ctx, 2, -9, 1.05); })]));
      [...S.zs, ...S.foes, ...S.custs].forEach(a => { if (!a.gone) L.push([a.x + a.y + (a.ko || a.dead ? -.25 : .02) + (a.x >= W ? .3 : 0), () => actor(a)]); });
      L.sort((a, b) => a[0] - b[0]).forEach(e => e[1]());
      S.custs.forEach(over); S.foes.forEach(over); S.zs.forEach(over); if (o && o.k === 'steal') arrow(...P(o.c.x, o.c.y, 92)); const tip = lesson(); if (tip && tip.at) arrow(...P(tip.at.x, tip.at.y, tip.at.boss ? 184 : tip.at.dish ? 92 : 134));
      fx.forEach(f => { const k = f.t / 1.1, [x, y] = P(f.x, f.y, f.z + k * 34); ctx.globalAlpha = k > .65 ? (1 - k) / .35 : 1; text(f.text, x + f.dx, y, f.size * (1 + Math.max(0, .5 - f.t * 4)), f.color); ctx.globalAlpha = 1; });
    }
    function visitHud() {
      const r = opt.rival, but = (x, y, w, h, s, col, f) => { box(x, y, w, h, 13, col, 3); text(s, x + w / 2, y + h / 2 + 1, 17, '#fff'); btns.push({ x, y, w, h, f }); }, leave = o => { if (!sent) { sent = true; destroy(); onDone && onDone(o); } };
      but(10 + sl, 10, 84, 44, 'Back', '#7a4fa8', () => leave({}));
      const cx = vw < 560 ? vw / 2 + 44 : vw / 2; let fs = 23; do ctx.font = fs + 'px ' + FONT; while (ctx.measureText(r.name).width > vw - 210 + (vw < 560 ? 70 : 0) && --fs > 12); text(r.name, cx, 24, fs, '#ffe14a'); text('Level ' + r.level + '  Defence ' + r.def, cx, 46, 13, '#fff');
      if (sel) { const c = DH.Data.classes[sel.cls], w = Math.min(vw - 24, 330), x = vw / 2 - w / 2, y = vh - 138; box(x, y, w, 56, 14, 'rgba(58,32,84,.94)', 3); ctx.drawImage(cached('v' + sel.id, 64, 64, g => { g.translate(32, 32); C.portrait(g, Object.assign({}, sel.look, { skinTone: sel.cls }), true, 60, 0, 'happy'); }), x + 4, y + 2, 52, 52); text(sel.name, x + 64, y + 19, 16, '#d8ff9a', 'left'); text(c.name + '  Power ' + sel.pw, x + 64, y + 39, 13, '#fff', 'left'); } else text('Tap a zombie to meet them', vw / 2, vh - 92, 14, '#fff');
      const row = [opt.tip && ['TIPS $' + opt.tip.cash + (opt.tip.brains ? ' +brain' : ''), '#4f9a1c', () => { const t = opt.tip; opt.tip = null; opt.onTip && opt.onTip(t); }], opt.canRaid && ['RAID', '#c7342c', () => leave({ raid: true })]].filter(Boolean), bw = Math.min(180, (vw - 36) / 2);
      row.forEach(([s, col, f], i) => but(vw / 2 + (i - row.length / 2) * (bw + 12) + 6, vh - 68, bw, 50, s, col, f));
    }
    // the first raid explains itself: pick a zombie, attack, steal, then win or run
    const near = l => { const a = sel || S.zs.find(z => !z.ko); return a && l.sort((p, q) => dist(p, a) - dist(q, a))[0]; };
    function lesson() {
      const z = S.zs.find(z => !z.ko), foe = near(S.foes.filter(f => !f.dead && !f.boss)), c = near(S.counters.filter(c => c.dish));
      if (!z || !opt.teach || S.over) return null; if (!sel && !fought && !S.stolen.length) return { t: 'Tap one of your zombies', at: z };
      if (!fought && foe) return { t: 'Now tap a cook to attack', at: foe }; if (!S.stolen.length && c) return { t: 'Tap a dish on a counter to steal it', at: c };
      return taught < 8 ? { t: 'Beat the boss to win! The flag gets you out.', at: S.boss.dead ? null : S.boss, last: true } : null;
    }
    function hud(dt) {
      btns.length = 0; const boss = S.boss, narrow = vw < 560;
      if (opt.visit) return visitHud();
      ctx.save(); ctx.translate(sl, 0); box(10, 10, 62, 54, 12, '#7a4fa8', 3); btns.push({ x: 10 + sl, y: 10, w: 62, h: 54, f: () => S.finish(false, true) });
      ctx.lineCap = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.moveTo(28, 17); ctx.lineTo(28, 45); ctx.stroke(); ctx.beginPath(); ctx.moveTo(29, 18); for (let i = 0; i <= 8; i++) ctx.lineTo(29 + i * 3.4, 18 + Math.sin(i * .8 + t * 5) * 2); for (let i = 8; i >= 0; i--) ctx.lineTo(29 + i * 3.4, 34 + Math.sin(i * .8 + t * 5) * 2); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2.5; ctx.stroke(); text('RETREAT', 41, 54, 10, '#fff'); ctx.restore();
      const bw = Math.min(340, vw - (narrow ? 130 : 220)), bx = narrow ? 90 + bw / 2 + 10 : vw / 2; text(boss.name, bx, 21, narrow ? 15 : 19, '#ffe14a'); bar(bx, 36, bw, 15, boss.hp / boss.max, '#ff4a3a'); icon('star', bx - bw / 2 - 2, 43, 34);
      const left = S.foes.filter(f => !f.dead && !f.boss).length; text(S.won ? 'The boss is down!' : left ? left + (cfg.zeds ? ' zombie' : ' cook') + (left > 1 ? 's' : '') + ' standing' : 'Finish the boss!', bx, 64, 12, '#fff');
      // zombie portraits
      const n = S.zs.length, s = clamp((vw - 16) / n - 6, 30, 62), tot = n * (s + 6) - 6, py = vh - s - 24;
      S.zs.forEach((z, i) => {
        const x = vw / 2 - tot / 2 + i * (s + 6), on = sel === z; box(x, py - (on ? 6 : 0), s, s, 11, z.ko ? '#4a4156' : on ? '#d8ff8a' : z.order ? '#ffcf7a' : '#8f6cc0', on ? 4 : 3); ctx.globalAlpha = z.ko ? .4 : 1;
        ctx.drawImage(cached('p' + i, 64, 64, g => { g.translate(32, 32); C.portrait(g, Object.assign({}, z.look, { skinTone: z.cls }), true, 60, 0, 'happy'); }), x + 2, py - (on ? 6 : 0) + 2, s - 4, s - 4); ctx.globalAlpha = 1;
        if (z.ko) icon('zzz', x + s / 2, py + s / 2, s * .55); bar(x + s / 2, py + s + 6, s - 6, 7, z.hp / z.max, zcol(z.hp / z.max)); btns.push({ x: x - 3, y: py - 8, w: s + 6, h: s + 30, f: () => { if (!z.ko && !S.over) { sel = on ? null : z; play('click'); } } });
      });
      // tombstones, on the right edge
      if (opt.tomb) ['str', 'hp'].filter(k => opt.tomb(k).cap).forEach((k, i) => {
        const left = opt.tomb(k).left, x = vw - 68 - sl, y = Math.max(76, vh * .42 - 68) + i * 76, on = k === 'str' && S.fury > 0; box(x, y, 58, 66, 12, on ? '#ff9a3a' : left ? '#7a4fa8' : '#4a4156', 3); ctx.globalAlpha = left || on ? 1 : .45;
        ctx.drawImage(cached('tomb_' + k, 100, 100, g => { g.translate(50, 86); F.draw(g, 'tomb_' + k, 1); if (F.hasDynamic('tomb_' + k)) F.drawDynamic(g, 'tomb_' + k, 1, 1, { on: true }); }), x + 3, y - 1, 52, 52); ctx.globalAlpha = 1;
        text(on ? Math.ceil(S.fury) + 's' : k === 'str' ? 'RAGE' : 'HEAL', x + 29, y + 56, 12, '#fff'); box(x + 41, y - 7, 24, 20, 10, left ? '#6fe03a' : '#8a7f96', 2.5); text('' + left, x + 53, y + 4, 12, '#fff');
        btns.push({ x: x - 4, y: y - 5, w: 66, h: 74, f: () => { if (left && S.boost(k, sel)) opt.useTomb(k); else play('error'); } });
      });
      // loot tray
      cashShown += (S.cash - cashShown) * Math.min(1, dt * 6); const lw = 104 + S.stolen.length * 48, flat = vw > vh && vh <= 520, ly = flat ? 72 : py - 52, lx = flat ? 10 + sl : vw / 2 - lw / 2; box(lx, ly, lw, 38, 13, 'rgba(58,32,84,.92)', 3); icon('cash', lx + 21, ly + 19, 28); text('$' + Math.round(cashShown), lx + 40, ly + 20, 15, '#ffe14a', 'left');
      S.stolen.forEach((d, i) => { const x = lx + 116 + i * 48; if (loot.some(l => l.r === d.r)) return; icon(d.r, x, ly + 17, 34); text('' + d.n, x + 13, ly + 29, 12, '#fff'); });
      loot.forEach(l => { l.t += dt / .7; const i = S.stolen.findIndex(d => d.r === l.r), k = clamp(l.t, 0, 1), e = k * k; icon(l.r, l.x + (lx + 116 + i * 48 - l.x) * e, l.y + (ly + 17 - l.y) * e - Math.sin(k * Math.PI) * 60, 46 - 12 * k); if (l.t >= 1) play('coin'); }); for (let i = loot.length; i--;) if (loot[i].t >= 1) loot.splice(i, 1);
      const L = lesson(); if (L) { if (L.last) taught += dt; hint = 0; let fs = 23; do ctx.font = fs + 'px ' + FONT; while (ctx.measureText(L.t).width > vw - 40 && --fs > 12); const w = ctx.measureText(L.t).width + 26, y = narrow ? 98 : 100; box(vw / 2 - w / 2, y - 18, w, 36, 13, 'rgba(58,32,84,.92)', 3); text(L.t, vw / 2, y + 1, fs, '#ffe14a'); }
      if (hint > 0 && !S.over) { hint -= dt; ctx.globalAlpha = Math.min(1, hint); const h = 'Tap a zombie, then tap who to eat', fs = Math.min(21, vw / 21); text(h, vw / 2, narrow ? 92 : 96, fs, '#fff'); ctx.globalAlpha = 1; }
      if (S.over) { const o = S.over, k = clamp((1.6 - endT) * 5, 0, 1), sz = Math.min(84, vw / 8) * (1.6 - .6 * k); ctx.globalAlpha = k; ctx.fillStyle = 'rgba(28,10,44,.6)'; ctx.fillRect(0, vh / 2 - 70, vw, 140); text(o.win ? 'WON!' : o.retreated ? 'RETREATED' : 'DRIVEN OFF', vw / 2, vh / 2 + 2, sz, o.win ? '#a6ff5a' : o.retreated ? '#fff' : '#ff6a5a'); ctx.globalAlpha = 1; }
    }
    function frame(now) {
      if (dead) return; raf = requestAnimationFrame(frame); if (cv.clientWidth && (cv.clientWidth !== vw || cv.clientHeight !== vh)) resize(); const dt = clamp((now - last) / 1000 || 0, 0, .05); last = now; t += dt; S.step(dt); if (shake > 0) shake -= dt;
      for (let i = fx.length; i--;) if ((fx[i].t += dt) > 1.1) fx.splice(i, 1);
      if (sel && sel.ko) sel = null;
      // small screens cannot show the whole room: drift towards the action until the player pans
      if ((panT -= dt) < 0 && !drag && (W + H) * 48 * cam.z > vw + 20) { const l = sel ? [sel] : S.zs.filter(z => !z.ko); if (l.length) { const [a, b] = P(l.reduce((s, z) => s + z.x, 0) / l.length, l.reduce((s, z) => s + z.y, 0) / l.length); cam.x += (a - cam.x) * dt * .9; cam.y += (b - 30 - cam.y) * dt * .9; clampCam(); } }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#54644a'; ctx.fillRect(0, 0, vw, vh); const s = Math.max(0, shake) * 16;
      ctx.save(); ctx.translate(vw / 2 + Math.sin(t * 71) * s, vh / 2 + Math.cos(t * 63) * s); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y); scene(); ctx.restore(); hud(dt);
      if (S.over && (endT -= dt) <= 0 && !sent) { sent = true; const o = S.over; destroy(); onDone && onDone(o); }
    }

    /* input */
    function pick(sx, sy) {
      const [wx, wy] = toWorld(sx, sy), r = Math.max(1, .62 / cam.z); let b = null, m = 1;
      const test = (x, y, rx, ry, bias, o) => { const d = Math.hypot((wx - x) / (rx * r), (wy - y) / (ry * r)); if (d < 1 && d - bias < m) { m = d - bias; b = o; } };
      S.zs.forEach(z => { if (!z.ko) { const [x, y] = P(z.x, z.y); test(x, y - 38, 26, 54, sel ? 0 : .5, { z }); } });
      [...S.foes, ...S.custs].forEach(f => { if (!f.dead && !f.gone) { const [x, y] = P(f.x, f.y); test(x, y - (f.boss ? 52 : 38), f.boss ? 40 : 26, f.boss ? 74 : 54, sel ? .4 : 0, { f }); } });
      S.counters.forEach(c => { if (c.dish) { const [x, y] = P(c.x, c.y); test(x, y - 42, 28, 38, sel ? .2 : 0, { c }); } });
      return b || { x: (wy / 24 + wx / 48) / 2, y: (wy / 24 - wx / 48) / 2 };
    }
    function tap(sx, sy) {
      const b = btns.find(b => sx >= b.x && sx <= b.x + b.w && sy >= b.y && sy <= b.y + b.h); if (S.over) return; if (b) return b.f();
      const h = pick(sx, sy); if (opt.visit) { sel = h.f && h.f.zed && sel !== h.f ? h.f : null; if (sel) play('click'); return; } if (h.z) { sel = sel === h.z ? null : h.z; return play('click'); }
      const at = h.f || h.c; // nobody selected: the closest zombie without orders volunteers
      if (at && !sel) sel = S.zs.filter(z => !z.ko).sort((a, b) => dist(a, at) + (a.order ? 9 : 0) - dist(b, at) - (b.order ? 9 : 0))[0] || null;
      if (!sel) return; if (at) { if (h.f) fought = true; S.order(sel, h.f ? { k: 'hit', t: h.f } : { k: 'steal', c: h.c }); hint = Math.min(hint, .5); return play('zombie'); }
      const x = Math.floor(h.x), y = Math.floor(h.y), blocked = S.solid(x, y); if (x >= 0 && y >= 0 && x < W && y < H && !blocked) { S.order(sel, { k: 'go', x: x + .5, y: y + .5 }); play('step'); } else sel = null;
    }
    const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const down = e => { if (drag) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) { /* synthetic event */ } drag = { id: e.pointerId, p: pos(e), m: 0 }; };
    const move = e => { if (!drag || drag.id !== e.pointerId) return; const p = pos(e), dx = p[0] - drag.p[0], dy = p[1] - drag.p[1]; drag.m += Math.hypot(dx, dy); drag.p = p; if (drag.m > 9) { cam.x -= dx / cam.z; cam.y -= dy / cam.z; panT = 5; clampCam(); } };
    const upEv = e => { if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null; if (e.type === 'pointerup' && d.m <= 9) tap(...pos(e)); };
    const wheel = e => { e.preventDefault(); cam.z = clamp(cam.z * Math.exp(-e.deltaY * .0012), .4, 2.2); };
    const on = [[cv, 'pointerdown', down], [cv, 'pointermove', move], [cv, 'pointerup', upEv], [cv, 'pointercancel', upEv], [cv, 'wheel', wheel, { passive: false }]], touch = cv.style.touchAction;
    function destroy() { if (dead) return; dead = true; cancelAnimationFrame(raf); on.forEach(l => l[0].removeEventListener(l[1], l[2])); cv.style.touchAction = touch; cache.clear(); bg = null; }
    on.forEach(l => l[0].addEventListener(l[1], l[2], l[3])); cv.style.touchAction = 'none'; resize(); layer(); last = performance.now(); raf = requestAnimationFrame(frame);
    return { retreat: () => S.finish(false, true), destroy };
  }
  return { start, simulate, rivals: RIVALS, Sim };
})();
