/* DEAD HUNGRY - HUD, panels, build mode, tutorial and boot. */
window.DH = window.DH || {};
DH.UI = (() => {
  const G = DH.Game, D = DH.Data, R = DH.Render, I = DH.Icons, C = DH.Chars, $ = s => document.querySelector(s), U = {};
  const ic = (id, s = 32) => `<img class="ic" draggable="false" alt="" style="width:${s}px;height:${s}px" src="${I.url(id, 96)}">`;
  const fmt = n => n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e5 ? Math.floor(n / 1000) + 'k' : Math.floor(n).toLocaleString('en-US');
  const mmss = s => { s = Math.max(0, Math.ceil(s)); if (s >= 3600) { const m = Math.ceil(s / 60); return Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + m % 60 + 'm' : ''); } return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const urls = {};
  const canvasUrl = (key, size, f) => { if (urls[key]) return urls[key]; const c = document.createElement('canvas'); c.width = c.height = size * 2; const g = c.getContext('2d'); g.scale(2, 2); g.translate(size / 2, size / 2); try { f(g); } catch (e) { console.warn(key, e); } return urls[key] = c.toDataURL(); };
  const furnUrl = (t, rot = 0) => canvasUrl('f' + t + rot, 100, g => { const d = D.furniture[t], s = d.w ? .72 : .82; g.translate(0, d.flat ? 0 : 26); g.scale(s, s); DH.Furn.draw(g, t, rot); if (DH.Furn.hasDynamic(t)) DH.Furn.drawDynamic(g, t, rot, 1, { active: false, on: true }); });
  const swatch = (k, id) => canvasUrl('s' + k + id, 100, g => ({ floor: DH.Furn.drawFloorSwatch, wall: DH.Furn.drawWallSwatch, window: DH.Furn.drawWindowSwatch })[k](g, id));
  const face = (z, s = 80) => canvasUrl('z' + z.id + (z.role || '') + (z.kind || ''), 100, g => { const l = Object.assign({}, z.look, z.kind === 'staff' ? { skinTone: z.cls, role: z.role } : {}); C.portrait(g, l, z.kind === 'staff', 98, .5, 'happy'); });
  const chefImg = av => canvasUrl('chef' + av, 100, g => { const c = D.chefs[av]; C.portrait(g, Object.assign({}, G.chefLook(av), { role: 'cook' }, c.cls ? { skinTone: c.cls } : {}), !!c.cls, 98, .5, 'happy'); });
  const furnImg = t => `<img class="fi" draggable="false" alt="" src="${furnUrl(t, D.furniture[t].cat === 'table' ? 0 : 1)}">`;
  const artImg = id => `<img class="fi" alt="" src="${canvasUrl('a' + id + (id === 'window' ? G.S.window : ''), 100, g => DH.Furn.drawArtSwatch(g, id, G.S.window))}">`;
  const lootImg = l => l.furn ? furnImg(l.furn) : l.art ? artImg(l.art) : l.look ? `<img class="fi" alt="" src="${canvasUrl('L' + l.look, 100, g => C.portrait(g, C.randomLook(l.look, () => .4), false, 96, .5, 'happy'))}">` : l.building ? `<img class="fi" alt="" src="${canvasUrl('B' + l.building, 100, g => DH.MapArt.drawBuilding(g, l.building, 98, 1, {}))}">` : ic(l.icon, 56);
  const btn = (a, label, cls = '', dis) => `<button class="btn ${cls}" data-a="${a}" ${dis ? 'aria-disabled="true"' : ''}>${label}</button>`;
  const cost = (n, cur = 'cash') => `${ic(cur === 'cash' ? 'cash' : 'brain', 20)}<b>${fmt(n)}</b>`;
  let signName = ''; const Net = DH.Net, longWait = s => s >= 3600 ? Math.ceil(s / 3600) + 'h' : mmss(s);
  const rivalOf = id => D.rivals.find(r => r.id === id) || (String(id).startsWith('f_') ? Net.cafes[id.slice(2)] : null) || null;
  const homeImg = (name, s) => canvasUrl('H' + name, s, g => { signName = name; DH.MapArt.drawBuilding(g, 'home', s - 2, 1, {}); signName = ''; }); // a friend's cafe with their name on the sign
  DH.cafeName = () => signName || G.S && G.S.name;
  // the people the player can be. In the first pop-up only those open right now
  const chefGrid = all => `<div class="grid chefs">${Object.entries(D.chefs).filter(([, c]) => all || c.lvl <= G.S.level).map(([k, c]) => { const on = G.S.chef && G.S.chef.av === k, lock = G.S.level < c.lvl; return `<button class="chef ${on ? 'on' : ''} ${lock ? 'locked' : ''}" data-a="chef:${k}" ${lock ? 'aria-disabled="true"' : ''}><img alt="" src="${chefImg(k)}"><b>${c.name}</b><small>${lock ? ic('lock', 15) + 'Level ' + c.lvl : 'Defence ' + c.def}</small></button>`; }).join('')}</div>`;
  let panel = null, panelArg = null, tab = {}, paused = false, map = null, scene = null;

  /* ---------- HUD ---------- */
  function hud() {
    $('#hud').innerHTML = `
      <div class="lvl" id="h-lvl"><div class="lvlnum"><span id="v-lvl"></span></div><div class="xpbar"><i id="v-xpb"></i><em id="v-xp"></em></div></div>
      <button class="pill" id="h-cash" data-a="open:shop">${ic('cash', 34)}<span id="v-cash"></span></button>
      <button class="pill pink" id="h-brain" data-a="open:shop:premium">${ic('brain', 34)}<span id="v-brain"></span></button>
      <button class="pill gold" id="h-rep" data-a="open:trophy:review" title="Reviews"><span id="v-stars"></span></button>
      <span class="grow"></span>
      <button class="rnd" data-a="pause" id="b-pause" title="Pause">${ic('pause', 30)}</button><button class="rnd" data-a="speed" id="b-speed" title="Game speed"></button>
      <button class="rnd" data-a="open:trophy" title="Achievements">${ic('trophy', 32)}</button><button class="rnd" data-a="open:settings" title="Settings">${ic('settings', 32)}</button>`;
    $('#bar').innerHTML = [['build', 'Build', 'build'], ['recipes', 'Recipes', 'recipes'], ['staff', 'Employees', 'staff'], ['map', 'Map', 'map'], ['shop', 'Shop', 'shop']].map(([k, n, i]) => `<button class="tool t-${k}" id="t-${k}" data-a="open:${k}">${ic(i, 58)}<span>${n}</span><i class="dot" id="d-${k}"></i></button>`).join('');
    R.cashEl = $('#h-cash'); R.onCoin = () => { const e = $('#h-cash'); e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); };
  }
  const set = (id, v) => { const e = $(id); if (e && e._v !== v) { e._v = v; e.innerHTML = v; } };
  const bonusRow = (n, s) => n ? `<span class="bonus">${ic('star', s).repeat(n)}</span>` : '';
  let shown = null; const stored = () => Object.values(G.S.inv).reduce((a, n) => a + (n > 0 ? n : 0), 0);
  function tickHud() {
    const S = G.S; shown = shown === null ? S.cash : Math.abs(S.cash - shown) < 2 ? S.cash : shown + (S.cash - shown) * .25;
    set('#v-cash', '$' + fmt(shown)); set('#v-brain', fmt(S.brains)); set('#v-lvl', '' + S.level); const need = D.xpNeed(S.level); const kx = n => need < 1e4 ? Math.floor(n) : (Math.floor(n / 100) / 10) + 'k'; set('#v-xp', kx(S.xp) + ' / ' + kx(need)); $('#v-xpb').style.width = S.xp / need * 100 + '%';
    const st = Math.round(S.rep / 10) / 2; set('#v-stars', [1, 2, 3, 4, 5].map(i => ic(st >= i - .25 ? 'star' : 'star_empty', 20)).join('') + (G.bonusStars() ? `<i class="bonus">${ic('star', 20)}</i><b>${G.bonusStars()}</b>` : ''));
    set('#b-pause', ic(paused ? 'play' : 'pause', 30)); set('#b-speed', ic('speed' + S.set.speed, 32));
    $('#d-map').hidden = !D.rivals.some(r => S.level >= r.lvl && !((S.rivals[r.id] || {}).cd > 0)) || S.staff.every(z => z.away > 0); if (S.poach.id) $('#d-map').hidden = false; if (Net.orders && Net.orders.todo.some(canFill)) $('#d-map').hidden = false; $('#d-staff').hidden = !S.staff.some(z => z.hunger > 78 || z.rage || z.e < 8);
    $('#d-build').hidden = stored() <= S.invSeen; $('#d-shop').hidden = true; $('#d-recipes').hidden = !(S.cater.order && G.portions(S.cater.order.r) > 0);
    const gs = G.activeGoals(); const ready = gs.filter(({ g, v }) => v >= g.n).length, tog = `<button class="gtog ${ready ? 'done' : ''}" data-a="tog:goals">${ic('goal', 22)}<b>Goals</b><small>${S.set.goals ? 'Hide' : ready ? ready + ' ready!' : 'Show'}</small></button>`; const V = S.level >= D.review.lvl && S.review.tasks.length ? S.review.tasks : null; set('#goals', S.tut < 90 || !gs.length && !V && !S.poach.id ? '' : (S.poach.id ? `<button class="goal poach" data-a="open:raid:${S.poach.id}">${ic('warning', 28)}<span><b>${G.poacher().name}</b><small>is stealing your customers! Raid them</small></span></button>` : '') + tog + (!S.set.goals ? '' : gs.map(({ i, g, v }) => `<button class="goal ${v >= g.n ? 'done' : ''}" data-a="goal:${i}">${ic(v >= g.n ? 'gift' : 'goal', 28)}<span><b>${g.t}</b><small>${v >= g.n ? 'Tap to claim!' : fmt(v) + ' / ' + fmt(g.n)}</small></span><em>${g.brains ? ic('brain', 17) + g.brains : ic('cash', 17) + g.cash}</em></button>`).join('') + (V ? `<button class="goal" data-a="open:trophy:review"><i class="bonus">${ic('star', 28)}</i><span><b>Critics</b><small>${V.filter(t => G.taskHave(t) >= t.n).length} / ${V.length} jobs</small></span></button>` : '')));
    $('#door').hidden = S.tut < 90 || !!panel && panel !== 'build'; $('#door').className = (S.open ? 'open' : 'shut') + (R.ghost || panel === 'build' ? ' up' : ''); set('#door', `<small>${S.open ? 'Tap to close' : 'Tap to open'}</small><b>${S.open ? 'OPEN' : 'CLOSED'}</b>`);
    $('#paused').hidden = !(paused && !panel); $('#rush').hidden = !(G.rush > 0); if (G.rush > 0) set('#rush', ic('speed3', 26) + ' RUSH HOUR ' + Math.ceil(G.rush) + 's');
  }

  /* ---------- toasts ---------- */
  U.toast = ({ msg, icon, kind }) => { const e = document.createElement('div'); e.className = 'toast ' + (kind || ''); e.innerHTML = (icon ? ic(icon, 28) : '') + `<span>${msg}</span>`; const box = $('#toasts'); [...box.children].filter(c => c.textContent === e.textContent).forEach(c => c.remove()); box.append(e); while (box.children.length > 3) box.firstChild.remove(); setTimeout(() => e.classList.add('out'), 2800); setTimeout(() => e.remove(), 3200); };

  /* ---------- panels ---------- */
  const stealable = new Set(D.rivals.flatMap(v => DH.Raid.rivals[v.id].dishes.map(d => d[0]).filter(k => v.lvl < D.recipes[k].lvl)));
  // mastery stars under a recipe
  const starRow = k => { const n = G.S.made[k] || 0, s = G.stars(k), t = D.mastery[s]; return `<div class="stars">${D.mastery.map((_, i) => ic(i < s ? 'star' : 'star_empty', 17)).join('')}<small>${t ? n + ' / ' + t + ' cooked' : 'Mastered!'}</small></div>`; };
  const jobPay = o => `<div class="need"><span>${ic('cash', 20)}$${fmt(o.cash)}</span><span>${ic('xp', 20)}${o.xp}</span>${o.brains ? `<span>${ic('brain', 20)}${o.brains}</span>` : ''}</div>`, until = t => longWait((t - Date.now()) / 1000);
  // the open cookbook, or none for every dish
  const book = () => G.S.tut >= 90 && D.books.find(b => b.id === tab.book);
  function bookBar() {
    if (G.S.tut < 90) return ''; const b = book(), n = b ? G.bookStars(b) : 0, max = D.mastery.length, st = b => { const s = G.bookStars(b); return s ? ' ' + ic('star', 15) + s : ''; };
    return `<div class="vers books">${btn('book:', 'All dishes', (b ? 'purple' : 'green') + ' sm')}${D.books.map(q => btn('book:' + q.id, q.name + st(q), (q === b ? 'green' : 'purple') + ' sm')).join('')}</div>${b ? `<p class="lead bookp">${n >= max ? 'You mastered this whole book!' : `${b.dishes.filter(r => G.stars(r) > n).length} of ${b.dishes.length} dishes have ${n + 1} star${n ? 's' : ''}. All of them pays ${D.bookPay[n]} ${ic('brain', 18)}`}</p>` : ''}`;
  }
  let caterSeen = ''; const caterKey = () => { const K = G.S.cater, o = K.order; return [K.next, K.offers.length, o ? o.have + ':' + G.portions(o.r) + until(o.until) : '', until(K.next)].join(); }; // redraw when food lands on a counter
  function cater(tabs) {
    const S = G.S, K = S.cater, lvl = D.catering.lvl; let b; if (S.level >= lvl) G.caterTick(); caterSeen = caterKey(); const o = K.order;
    if (S.level < lvl) b = `<p class="lead">Big orders for hungry crowds. The phone starts ringing at level ${lvl}.</p>`;
    else {
      const can = o ? Math.min(G.portions(o.r), o.n - o.have) : 0;
      b = (o ? `<div class="job on">${ic(o.r, 74)}<div><h3>${o.who}</h3><p>${o.n} portions of ${D.recipes[o.r].name}. ${until(o.until)} left.</p><div class="mb big y"><i style="width:${o.have / o.n * 100}%"></i></div><small>${o.have} / ${o.n} sent</small>${jobPay(o)}</div>${btn('catersend', can ? 'Send ' + can : 'None on the counters', 'green', !can)}${btn('cookany:' + o.r, 'Cook ' + cost(D.recipes[o.r].cost), 'orange', S.cash < D.recipes[o.r].cost)}</div>` : '')
        + (K.offers.length ? `<h4>${o ? 'After this one' : 'Pick a job'}</h4>` + K.offers.map((q, i) => `<div class="job">${ic(q.r, 58)}<div><h3>${q.who}</h3><p>${q.n} portions of ${D.recipes[q.r].name}</p>${jobPay(q)}</div>${o ? '' : btn('catertake:' + i, 'Take it', 'green')}</div>`).join('') : '') + `<p class="lead">${K.offers.length ? '' : 'No more jobs today. '}New jobs in ${until(K.next)}.</p>`;
    }
    return { title: 'Catering', icon: 'recipes', tabs, cur: 'cater', body: `<div class="jobs">${b}</div>`, foot: '<span>You have a day to finish a job. If time runs out, you are still paid for part of what you sent.</span>' };
  }
  const canFill = q => G.portions(q.r) >= D.favour.n;
  let ordersSeen = ''; const ordersKey = () => Net.orders ? Net.orders.todo.map(q => q.id + Math.min(D.favour.n, G.portions(q.r))).join() : '';
  function orderRows() {
    ordersSeen = ordersKey(); const o = Net.orders, n = D.favour.n; if (!o) return '';
    return (o.todo.length ? '<h4>Friends are hungry</h4><div class="jobs">' + o.todo.map(q => { const p = G.favourPay(q.r), h = Math.min(n, G.portions(q.r)); return `<div class="job">${ic(q.r, 58)}<div><h3>${q.name}</h3><p>Wants ${n} portions of ${D.recipes[q.r].name}</p>${jobPay({ cash: p.cash, xp: p.xp })}</div>${btn('ofill:' + q.id, canFill(q) ? 'Send ' + n : h + ' / ' + n + ' ready', 'green sm', !canFill(q) || Net.busy)}${btn('odrop:' + q.id, 'No thanks', 'purple sm', Net.busy)}</div>`; }).join('') + '</div>' : '')
      + (o.mine.length ? '<h4>You are waiting for</h4>' + o.mine.map(q => `<p class="rlog">${D.recipes[q.r].name} from <b>${q.name}</b></p>`).join('') : '');
  }
  // the version picked in the cook book, or none. It stays picked until the player changes it
  const verOn = () => G.S.tut >= 90 && D.versions[tab.ver] && D.versions[tab.ver].open(G.S) ? tab.ver : undefined;
  const verBar = () => { const on = verOn(), base = on && (D.versions[on].of || on), up = base && Object.keys(D.versions).find(k => D.versions[k].of === base), row = (k, n, lock, lit = k === (base || '')) => btn('ver:' + k, (lock ? ic('lock', 16) : '') + n, (lit ? 'green' : 'purple') + ' sm', lock); return G.S.tut < 90 || G.S.level < 5 ? '' : `<div class="vers">${row('', 'Plain')}${Object.entries(D.versions).filter(([, v]) => !v.of).map(([k, v]) => row(k, v.name, !v.open(G.S))).join('')}${up ? '<i class="or"></i>' + row(on === up ? base : up, 'Very!', !D.versions[up].open(G.S), on === up) : ''}<small>${on ? D.versions[on].desc : 'Pick a version, then a dish.'}</small></div>`; };
  let revSeen = ''; const revKey = () => { const S = G.S; return [S.level, S.review.stars, S.review.stars && until(S.review.until), S.review.tasks.map(t => t.k + G.taskHave(t)), G.cookedToday(), S.day.streak, S.day.paid].join(); };
  function reviews() {
    const S = G.S, c = D.review, V = S.review, d = D.daily, n = G.cookedToday(); revSeen = revKey();
    const job = (icon, h, have, need, right) => `<div class="job ${have >= need ? 'on' : ''}">${ic(icon, 44)}<div><h3>${h}</h3><div class="mb y"><i style="width:${have / need * 100}%"></i></div><small>${fmt(have)} / ${fmt(need)}</small></div>${right}</div>`, done = ic('check', 34);
    return `<h4>What the critics want</h4>` + (S.level < c.lvl ? `<p class="lead">Critics start visiting at level ${c.lvl}.</p>` : `<p class="lead">Finish all four jobs for a purple bonus star. Each one brings ${c.more * 100}% more customers, and you can hold ${c.max}.</p><p class="lead">${V.stars ? bonusRow(V.stars, 30) + ' Next one fades in ' + until(V.until) + '.' : 'You have no bonus stars right now.'}</p><div class="jobs">${V.tasks.map((t, i) => { const T = c.tasks[t.k], h = G.taskHave(t); return job(T.icon, T.t(t.n), h, t.n, h >= t.n ? done : btn('bribe:' + i, 'Bribe ' + cost(c.bribe, 'brains'), 'purple sm', S.brains < c.bribe)); }).join('')}</div>`)
      + `<h4>Every day</h4><div class="jobs">${job('stove', `Cook ${d.cook} dishes today`, S.day.paid ? d.cook : n, d.cook, S.day.paid ? done : jobPay({ cash: d.cash(S.level), xp: d.xp(S.level) }))}${job('brain', `Play ${d.days} days in a row`, S.day.streak, d.days, `<div class="need"><span>${ic('brain', 20)}${d.brains}</span></div>`)}</div>`;
  }
  const nameBar = z => tab.naming === z.id ? `<span class="zname"><input id="zname" aria-label="Name" maxlength="16" autocomplete="off" value="${z.name}">${btn('zname:' + z.id, 'Save', 'green sm')}</span>` : `${z.name}<button class="pen" data-a="znaming:${z.id}" aria-label="Rename ${z.name}">${ic('pencil', 26)}</button>`;
  const statList = l => `<div class="statl">${l.map(([k, v]) => `<div><span>${k}</span><b>${typeof v === 'number' ? fmt(v) : v || 0}</b></div>`).join('')}</div>`, jobs = (z, l) => `<h4>Assign a job</h4><div class="roles">${l.map(k => `<button class="role ${z.role === k ? 'on' : ''}" data-a="role:${z.id}:${k}">${ic(D.roles[k].icon, 44)}<b>${D.roles[k].name}</b></button>`).join('')}</div><p class="rd">${D.roles[z.role].desc}</p>`;
  const staffTabs = () => [['crew', 'Employees', 'staff'], ['locker', `Meat Locker ${G.S.locker.length} / ${D.locker.size}`, 'fridge']];
  function chefView() {
    const z = G.S.chef; if (!z) return { title: 'Choose Your Chef', icon: 'role_cook', back: 'staff', body: '<p class="lead">This is you. Your chef cooks, serves and cleans, never gets tired and takes no zombie slot.</p>' + chefGrid(true) };
    const L = z.log || {}, c = D.chefs[z.av]; return { title: nameBar(z), icon: 'role_cook', back: 'staff', body: `<div class="char"><div class="portrait" style="--c:${D.classes.chef.color}"><img alt="" src="${chefImg(z.av)}"><b>${c.name}</b><small>${D.classes.chef.perk}</small></div><div class="cs">${statList([['Customers served', L.served], ['Dishes cooked', L.cooked], ['Messes cleaned', L.cleaned], ['Defence', c.def]])}<p class="tc">Your chef helps guard the café when a friend raids it. Zombie chefs hit harder. Customers served by your chef pay ${Math.round(D.chefPay * 100)}% and give no experience, but they do count for your stars.</p></div></div>${jobs(z, G.chefJobs)}<h4>Change chef</h4>${chefGrid(true)}` };
  }
  const views = {
    give(c) {
      const f = Net.cafes[c]; if (!f) return views.friends(); const n = D.favour.n, l = Object.keys(D.recipes).filter(r => G.portions(r) >= n), gave = G.gaveTo(c);
      return { title: 'Food for ' + f.name, icon: 'gift', back: 'friends', small: true, body: `<p class="lead">Give ${n} portions from your counters. Your friend can serve them, or learn the recipe if it is new to them. You get experience, once a day for each friend.</p>${gave ? '<p class="lead"><b>You already gave them something today.</b></p>' : ''}<div class="jobs">${l.map(r => `<div class="job">${ic(r, 50)}<div><h3>${D.recipes[r].name}</h3><p>You have ${G.portions(r)}. +${G.favourPay(r).xp} XP</p></div>${btn('ogive:' + c + ':' + r, 'Give ' + n, 'green sm', Net.busy || gave)}</div>`).join('') || `<p class="lead">No dish has ${n} portions on your counters right now.</p>`}</div>` };
    },
    order(c) {
      const f = Net.cafes[c]; if (!f) return views.friends(); const l = Object.keys(D.recipes).filter(r => G.canAsk(r, f.level)).sort((a, b) => G.known(a) - G.known(b) || D.recipes[b].lvl - D.recipes[a].lvl);
      return { title: 'Ask ' + f.name, icon: 'recipes', back: 'friends', small: true, body: `<p class="lead">Pick a dish. If they cook it, you get ${D.favour.n} portions for free and they get paid. You can ask each friend once a day.</p>${G.asked(c) ? '<p class="lead"><b>You already asked them today.</b></p>' : ''}<div class="jobs">${l.map(r => `<div class="job">${ic(r, 50)}<div><h3>${D.recipes[r].name}</h3>${G.known(r) ? `<p>Worth $${fmt(G.price(r) * D.favour.n)}</p>` : '<p class="new">New! You can learn the recipe from it.</p>'}</div>${btn('oask:' + c + ':' + r, 'Ask', 'green sm', Net.busy || G.asked(c))}</div>`).join('')}</div>` };
    },
    recipes(stove) {
      const tabs = stove || G.S.tut < 90 ? null : [['book', 'Cook Book', 'recipes'], ['cater', 'Catering', G.S.level < D.catering.lvl ? 'lock' : 'gift']]; if (tabs && tab.recipes === 'cater') return cater(tabs);
      const S = G.S, bk = book(), l = Object.entries(D.recipes).filter(([k]) => !bk || bk.dishes.includes(k)).sort((a, b) => (!!a[1].ingr - !!b[1].ingr) || a[1].lvl - b[1].lvl);
      return { title: stove ? 'What\'s Cooking?' : 'Cook Book', icon: 'recipes', tabs, cur: tabs ? 'book' : '', body: `<div class="ingr">${Object.keys(D.ingredients).map(k => `<span>${ic(k, 28)}${S.ingr[k] || 0}</span>`).join('')}<small>Ingredients come from raids</small></div>${bookBar()}${verBar()}<div class="grid recipes">` + l.map(([k, r]) => {
        const lock = !G.known(k), v = verOn(), inf = G.cookInfo(stove, k, v), miss = r.ingr && Object.keys(r.ingr).some(g => (S.ingr[g] || 0) < r.ingr[g]), rev = inf.serv * G.price(k, v);
        return `<div class="card ${lock ? 'locked' : ''} ${r.ingr ? 'special' : ''}"><div class="dish">${ic(k, 74)}</div><h3>${G.dishName(k, v)}</h3><p>${lock ? 'Unlocks at level ' + r.lvl + (stealable.has(k) ? ', or steal the recipe' : '') : r.desc}</p>${S.learned[k] && S.level < r.lvl ? '<i class="own">Stolen</i>' : r.slow ? '<i class="own">Cooks by itself</i>' : ''}<div class="stats"><span>${ic('clock', 17)}${mmss(inf.time)}</span><span>${ic('drumstick', 17)}${inf.serv}</span><span>${ic('coin', 17)}$${G.price(k, v)} each</span><span>${ic('xp', 17)}${inf.xp}</span></div>${lock ? '' : starRow(k)}${r.ingr ? `<div class="need">${Object.entries(r.ingr).map(([g, n]) => `<span class="${(S.ingr[g] || 0) < n ? 'bad' : ''}">${ic(g, 20)}${n}</span>`).join('')}</div>` : ''}<div class="profit">Sells for $${fmt(rev)}</div>${lock ? `<div class="btn off">${ic('lock', 20)} Level ${r.lvl}</div>` : stove ? btn('cook:' + k, 'Cook ' + cost(inf.cost), 'green', S.cash < inf.cost || miss) : btn('cookany:' + k, 'Cook ' + cost(inf.cost), 'green', S.cash < inf.cost || miss)}</div>`;
      }).join('') + '</div>' };
    },
    build() {
      const S = G.S, cats = [['table', 'Tables', 'table'], ['chair', 'Chairs', 'chair'], ['stove', 'Stoves', 'stove'], ['counter', 'Counters', 'plate'], ['appliance', 'Appliances', 'fridge'], ['decor', 'Decor', 'plant'], ['style', 'Floor & Walls', 'floor'], ['window', 'Windows', 'wall'], ['wallart', 'Wall Art', 'smile'], ['sets', 'Sets', 'star'], ['expand', 'Expand', 'expand'], ['stored', 'Storage', 'gift']], cur = tab.build || 'table'; S.invSeen = stored(); if (stored()) cats.unshift(cats.pop()); // Storage comes first when there is something in it
      let b = '';
      if (cur === 'stored') b = Object.keys(S.inv).filter(k => S.inv[k] > 0 && D.furniture[k]).map(k => { const f = D.furniture[k], full = f.max && S.items.filter(i => i.type === k).length >= f.max; return `<div class="card slim">${furnImg(k)}<i class="own">x${S.inv[k]}</i><h3>${f.name}</h3><p>${f.desc}</p>${full ? '<div class="btn off">Max placed</div>' : btn('buy:' + k, 'Place', 'green')}${btn('sellinv:' + k, tab.sellinv === k ? 'Tap again to sell' : 'Sell $' + fmt(G.sellValue({ type: k })), 'red sm')}</div>`; }).join('') || '<div class="card wide"><h3>Nothing in storage</h3><p>Tap a piece of furniture and choose Store. It waits here for free.</p></div>';
      else if (cur === 'sets') b = D.sets.map(s => { const done = G.setDone(s); return `<div class="card set ${done ? 'special' : ''}">${done ? '<i class="own">Complete</i>' : ''}<h3>${s.name}</h3><div class="setp">${G.setParts(s).map(p => `<button data-a="setpart:${p.k}" title="${D.furniture[p.k].name}" aria-label="${D.furniture[p.k].name}">${furnImg(p.k)}<small class="${p.have >= p.n ? 'got' : ''}">${p.have} / ${p.n}</small></button>`).join('')}</div><b class="charm">Charm +${s.charm}</b></div>`; }).join('');
      else if (cur === 'style' || cur === 'window') b = (cur === 'window' ? ['window'] : ['floor', 'wall']).map(k => Object.entries(D[k + 's']).map(([id, s]) => `<div class="card slim"><img class="fi" alt="" src="${swatch(k, id)}"><h3>${s.name}</h3><p><b class="charm">Charm +${s.charm}</b></p>${S[k] === id ? '<div class="btn off">In use</div>' : btn('style:' + k + ':' + id, S.owned[id] || !s.cost ? 'Use' : cost(s.cost), 'green', !S.owned[id] && S.cash < s.cost)}</div>`).join('')).join('');
      else if (cur === 'wallart') { const up = new Set(DH.Furn.wallSlots(G.W(), G.H()).map(q => S.hung[q.k] || q.id)); b = Object.entries(D.wallarts).map(([id, a]) => { const own = S.owned[id] || !a.cost, lock = !own && S.level < a.lvl; return `<div class="card slim ${lock ? 'locked' : ''}">${artImg(id)}${up.has(id) ? '<i class="own">On the wall</i>' : ''}<h3>${a.name}</h3><p>${a.charm ? `<b class="charm">Charm +${a.charm}</b>` : 'Free'}</p>${lock ? `<div class="btn off">${ic('lock', 20)} Level ${a.lvl}</div>` : btn('hang:' + id, own ? 'Hang' : cost(a.cost), 'green', !own && S.cash < a.cost)}</div>`; }).join(''); }
      else if (cur === 'expand') { const n = D.expansions[S.exp + 1]; b = n ? `<div class="card wide">${ic('expand', 90)}<h3>${G.W()}x${G.H()} to ${n.w}x${n.h}</h3><p>More floor, more seats, more victims. Also adds 1 zombie slot.</p>${S.level < n.lvl ? `<div class="btn off">${ic('lock', 20)} Level ${n.lvl}</div>` : btn('expand', 'Expand ' + cost(n.cost), 'green', S.cash < n.cost)}</div>` : '<div class="card wide"><h3>Fully expanded!</h3><p>You own the whole block.</p></div>'; }
      else b = Object.entries(D.furniture).filter(([, f]) => f.cat === cur).map(([k, f]) => { const own = S.inv[k] || 0, p = G.priceOf(k), have = S.items.filter(i => i.type === k).length, lock = S.level < f.lvl && !own, full = f.max && have >= f.max; return `<div class="card slim ${lock ? 'locked' : ''} ${f.rare ? 'special' : ''}">${furnImg(k)}${own ? `<i class="own">x${own} free</i>` : ''}<h3>${f.name}</h3><p>${f.desc}${f.charm ? `<br><b class="charm">Charm +${f.charm}</b>` : ''}</p>${lock ? `<div class="btn off">${ic('lock', 20)} Level ${f.lvl}</div>` : full ? '<div class="btn off">Max owned</div>' : btn('buy:' + k, own ? 'Place' : cost(p.n, p.cur), 'green', !own && S[p.cur] < p.n)}</div>`; }).join('');
      return { title: 'Build', icon: 'build', dock: true, tabs: cats.map(([k, n, i]) => [k, n, i === 'plate' ? 'role_serve' : i]), cur, body: `<div class="row">${b}</div>`, foot: `<span>${cur === 'wallart' ? 'Buy a design once, hang it as often as you like. Its charm counts once.' : 'Drag furniture to move it. Tap it to rotate, store or sell.'}</span><b class="charm">Charm ${G.charm()} &middot; max reputation ${(G.repCap() / 20).toFixed(1)} stars</b>` };
    },
    staff(id) {
      const S = G.S, z = S.staff.find(z => z.id === id);
      if (S.chef && id === S.chef.id) return chefView();
      if (z) {
        const lv = G.zLevel(z), g = D.growth, lo = g.need(lv), hi = g.need(lv + 1), L = z.log || {}, was = z.look && D.customers[z.look.type];
        const st = (k, n, i) => `<div class="st">${ic(i, 26)}<span>${n}</span><div class="mb"><i style="width:${z[k] * 5}%"></i></div><b>${z[k]}</b>${btn('train:' + z.id + ':' + k, '+1', 'green sm', S.cash < G.trainCost(z))}</div>`;
        return { title: nameBar(z), icon: 'staff', back: 'staff', body: `<div class="char"><div class="portrait" style="--c:${D.classes[z.cls].color}"><img alt="" src="${face(z)}"><b>${D.classes[z.cls].name}</b><small>${D.classes[z.cls].perk}</small></div><div class="cs"><div class="st">${ic('bolt', 26)}<span>Energy</span><div class="mb y"><i data-live="e:${z.id}" style="width:${z.e}%"></i></div><b>${Math.round(G.vigor(z) * 100)}</b></div><div class="st">${ic('drumstick', 26)}<span>Hunger</span><div class="mb r"><i data-live="hunger:${z.id}" style="width:${z.hunger}%"></i></div></div>${st('spd', 'Speed', 'shoe')}${st('str', 'Strength', 'muscle')}${st('en', 'Stamina', 'heart')}<p class="tc">Training costs ${cost(G.trainCost(z))} &middot; Raid power <b>${Math.round(G.might(z))}</b></p>${z.e < 60 ? '<p class="tc">Tired. Let them rest before a raid, or they start it hurt.</p>' : ''}</div></div>
          ${jobs(z, Object.keys(D.roles))}
          <div class="acts">${btn('feed:' + z.id, 'Feed ' + cost(G.feedCost(z)), 'orange')}${z.away > 0 ? '<div class="btn off">Out on a raid</div>' : z.resting || (z.task && z.task.name === 'rest') ? btn('wake:' + z.id, 'Wake up', 'green') : btn('nap:' + z.id, 'Take a nap', 'purple')}${S.staff.length > 1 ? btn('fire:' + z.id, D.monsters[z.cls] ? 'Send home' : 'Bury', 'red') : ''}${S.staff.length > 1 && !D.monsters[z.cls] ? btn('freeze:' + z.id, 'Meat Locker', 'purple') : ''}</div>
          <h4>Level ${lv}${lv >= g.max ? ', the highest' : ''}</h4><div class="lvbar"><div class="mb y"><i style="width:${lv >= g.max ? 100 : (z.xp - lo) / (hi - lo) * 100}%"></i></div><small>${lv >= g.max ? 'Seen it all, eaten most of it.' : `${Math.floor(z.xp - lo)} / ${hi - lo} experience. Working and raiding teach a zombie. Each level adds ${g.energy} energy.`}</small></div>
          <h4>Life story</h4>${statList([['Used to be', was ? was.name : D.monsters[z.cls] ? 'Always like this' : 'Nobody knows'], ['On staff', L.on ? 'Day ' + (Math.max(0, Math.floor((Date.now() - L.on) / 864e5)) + 1) : 'Since the old days'], ['Customers served', L.served], ['Dishes cooked', L.cooked], ['Messes cleaned', L.cleaned], ['Raids', L.raids], ['People eaten', L.ate], ['Times knocked out', L.ko]])}` };
      }
      if (tab.staff === 'locker') return { title: 'Employees', icon: 'staff', tabs: staffTabs(), cur: 'locker', body: `<p class="lead">Put a zombie on ice to make room for a new one. They keep their level, training and name, and come back for free.</p>${S.locker.length ? `<div class="grid staffl">${S.locker.map(z => `<div class="scard cold" style="--c:#bfe6f5"><img alt="" src="${face(z)}"><div><h3>${z.name}</h3><small>${D.classes[z.cls].name} &middot; Level ${G.zLevel(z)}</small><p>${ic('shoe', 16)}${z.spd} ${ic('muscle', 16)}${z.str} ${ic('heart', 16)}${z.en}</p>${btn('thaw:' + z.id, 'Thaw out', 'green sm', G.staffCount() >= G.staffCap())}</div></div>`).join('')}</div>` : '<p class="lead">Nobody is on ice. Tap an employee and choose Meat Locker.</p>'}` };
      const you = S.chef; return { title: 'Employees', icon: 'staff', tabs: S.tut < 90 ? null : staffTabs(), cur: 'crew', body: (S.level < D.chefLvl ? '' : `<button class="scard you" data-a="${you ? 'open:staff:' + you.id : 'open:chef'}" style="--c:${D.classes.chef.color}">${you ? `<img alt="" src="${chefImg(you.av)}">` : ic('role_cook', 64)}<div><h3>${you ? you.name : 'Choose your chef'}</h3><small>${you ? 'You &middot; ' + D.roles[you.role].name : 'Play as your own chef. It takes no zombie slot.'}</small></div></button>`) + `<p class="lead">${S.staff.length} / ${G.staffCap()} zombies. Tap a customer in the restaurant to infect them. Gold rings mark prime specimens.</p><div class="grid staffl">` + S.staff.map(z => `<button class="scard" data-a="open:staff:${z.id}" style="--c:${D.classes[z.cls].color}"><img alt="" src="${face(z)}"><div><h3>${z.name}</h3><small>${D.classes[z.cls].name} &middot; Lv ${G.zLevel(z)} &middot; ${z.away > 0 ? 'Raiding' : z.rage ? 'RAGING!' : D.roles[z.role].name}</small><div class="mb y"><i data-live="e:${z.id}" style="width:${z.e}%"></i></div><div class="mb r"><i data-live="hunger:${z.id}" style="width:${z.hunger}%"></i></div><p>${ic('shoe', 16)}${z.spd} ${ic('muscle', 16)}${z.str} ${ic('heart', 16)}${z.en}</p></div></button>`).join('') + (S.staff.length < G.staffCap() ? `<div class="scard empty">${ic('bite', 54)}<div><h3>Open grave</h3><small>Infect a customer to fill this slot.</small></div></div>` : '') + '</div>' };
    },
    chef: () => chefView(),
    customer(a) {
      const c = D.customers[a.type], cl = D.classes[c.cls], b = (n, i, v) => `<div class="st">${ic(i, 26)}<span>${n}</span><div class="mb"><i style="width:${v * 10}%"></i></div><b>${v}</b></div>`;
      return { title: a.name, icon: 'bite', small: true, body: `<div class="char"><div class="portrait" style="--c:${a.prime ? '#ffd84a' : '#f3c89a'}"><img alt="" src="${face(a)}"><b>${a.prime ? 'Prime ' : ''}${c.name}</b><small>Becomes a ${cl.name}</small></div><div class="cs">${b('Speed', 'shoe', a.st[0])}${b('Strength', 'muscle', a.st[1])}${b('Stamina', 'heart', a.st[2])}<p class="tc">${cl.perk}</p></div></div><div class="acts">${btn('infect', ic('bite', 26) + ' Infect ' + cost(a.cost), 'green big', G.S.cash < a.cost)}${btn('close', 'Let them eat', 'purple')}</div><p class="rd">${G.staffCount()} / ${G.staffCap()} zombie slots used. Biting people upsets the neighbours.</p>` };
    },
    map() { const city = tab.map === 'city'; return { title: city ? 'Gravesend' : 'Rotwood', icon: 'map', full: true, tabs: [['town', 'Rotwood', 'map'], ['city', 'Gravesend', G.S.level < 16 ? 'lock' : 'map'], ['friends', 'Friends', 'staff']], cur: city ? 'city' : 'town', body: '<canvas id="mapc"></canvas><div class="mtip">Tap a rival restaurant to plan a raid</div>' }; },
    friends() {
      const S = G.S, foot = '<span>Raiders win copies of your food and some cash. You never lose anything.</span>', wait = Net.busy ? '<p class="lead">Connecting...</p>' : '';
      if (!S.online) return { title: 'Friends', icon: 'staff', back: 'map', small: true, body: `<p class="lead">Go online to raid your friends' cafés, and let them raid yours.</p><p class="lead">Anyone with your friend code can see your café's name, level, layout, food and best zombies, and can ask you to cook for them. Nothing else is shared, and no email is needed.</p>${wait || `<div class="acts">${btn('netjoin', 'Go online', 'green big')}</div>`}`, foot };
      const list = S.friends.map(f => { const r = Net.cafes[f.code], st = S.rivals['f_' + f.code] || { cd: 0, wins: 0 }; return `<div class="fcard"><img alt="" src="${homeImg(f.name, 84)}"><div><h3>${f.name}</h3><small>Level ${f.level}${r ? ' &middot; Defence ' + r.def : ''} &middot; Wins ${st.wins}</small>${r === null ? '<small>Not online. Ask for their new code.</small>' : r && G.visitTip(r) ? '<small class="new">Visit for tips!</small>' : ''}</div><button class="fx" data-a="fdel:${f.code}">${tab.fdel === f.code ? 'Sure?' : 'Remove'}</button><span>${r === null ? '' : !r ? '<div class="btn off sm">...</div>' : st.cd > 0 ? `<div class="btn off sm">${longWait(st.cd)}</div>` : btn('fraid:' + f.code, 'Raid', 'red sm')}${r ? btn('fvisit:' + f.code, 'Visit', 'green sm') : ''}${r && Net.orders ? btn('open:order:' + f.code, 'Order food', 'orange sm', G.asked(f.code)) : ''}${r && Net.orders && Net.orders.gifts ? btn('open:give:' + f.code, 'Give food', 'purple sm', G.gaveTo(f.code)) : ''}</span></div>`; }).join('');
      return { title: 'Friends', icon: 'staff', back: 'map', body: `<div class="mycode"><span>Your friend code<b>${Net.show(S.code)}</b></span>${btn('fcopy', 'Copy', 'green sm')}</div><div class="nameit"><label for="fcode">Add a friend</label><input id="fcode" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="1A2B-3C4D">${btn('fadd', 'Add', 'green sm', Net.busy)}</div>${wait}${orderRows()}${list ? `<div class="flist">${list}</div>` : '<p class="lead">No friends yet. Send someone your code and ask for theirs.</p>'}${S.raidLog.length ? '<h4>Raids on your café</h4>' + S.raidLog.map(l => `<p class="rlog">${raidLine(l)}</p>`).join('') : ''}<div class="acts">${btn('fnew', tab.fnew ? 'Tap again. Clears the old code and orders' : 'New code', 'purple sm')}${btn('netleave', 'Go offline', 'red sm')}</div>`, foot };
    },
    raid(id) {
      const S = G.S, r = rivalOf(id); if (!r) return views.friends();
      const st = S.rivals[id] || { cd: 0, wins: 0 }, av = S.staff.filter(z => z.away <= 0 && !z.rage), team = (tab.team || []).map(i => av.find(z => z.id === i)).filter(Boolean), ch = G.raidChance(r, team), lock = S.level < r.lvl; tab.team = team.map(z => z.id);
      return { title: r.name, icon: 'role_guard', back: r.friend ? 'friends' : 'map', body: `<div class="raidtop"><img alt="" src="${r.friend ? homeImg(r.name, 100) : canvasUrl('B' + id, 100, g => DH.MapArt.drawBuilding(g, id, 98, 1, {}))}"><div>${S.poach.id === id ? '<p class="new">They are stealing your customers! Win here to get them back.</p>' : ''}<p>${r.friend ? `Level ${r.level}. Guarded by ${r.room.staff.map(z => z.name).join(', ')}.` : r.desc}</p><p>Defence <b>${r.def}</b> &middot; Wins <b>${st.wins}</b></p><div class="need"><span>${ic('cash', 22)}$${r.cash[0]} to $${r.cash[1]}</span>${[...new Set(r.ingr)].map(g => `<span>${ic(g, 22)}</span>`).join('')}${r.friend ? '' : `<span class="rare">${furnImg(r.rare)} ${st.wins < 3 ? 'on win 3' : 'rare'}</span>`}</div>${lock ? '' : (r.friend ? r.room.items.filter(i => i.dish).map(i => [i.dish.r]).filter((d, i, l) => l.findIndex(q => q[0] === d[0]) === i) : DH.Raid.rivals[id].dishes).filter(d => G.canLearn(d[0])).map(d => `<div class="need"><span class="new">${ic(d[0], 22)}Steal it to learn ${D.recipes[d[0]].name}</span></div>`).join('')}</div></div>${lock ? `<div class="btn off big">${ic('lock', 24)} Unlocks at level ${r.lvl}</div>` : `<h4>Choose up to 6 raiders</h4><div class="team">${av.map(z => `<button class="tm ${tab.team.includes(z.id) ? 'on' : ''}" data-a="team:${id}:${z.id}"><img alt="" src="${face(z)}"><b>${z.name}</b><small>Power ${Math.round(G.might(z))}</small><div class="mb y" title="Energy"><i style="width:${z.e}%"></i></div>${z.e < 60 ? '<small class="tired">Tired</small>' : ''}</button>`).join('') || '<p>Everyone is out or out of control.</p>'}</div><div class="chance"><span>Your odds</span><div class="mb big ${ch > .65 ? '' : ch > .4 ? 'y' : 'r'}"><i style="width:${ch * 100}%"></i></div><b>${Math.round(ch * 100)}%</b></div><p class="rd">Beat the boss to win. Steal food off the counters, and pull out if it goes badly. Knocked out zombies take longer to come home.${[['str', 'Rage'], ['hp', 'Heal']].filter(([k]) => G.tomb(k).cap).map(([k, n]) => { const t = G.tomb(k); return ` <b>${n}: ${t.left} of ${t.cap} left.</b>`; }).join('')}</p><div class="acts">${st.cd > 0 ? `<div class="btn off big">${r.friend ? 'Raid again in ' + longWait(st.cd) : 'Recovering ' + mmss(st.cd)}</div>` : btn('raid:' + id, ic('role_guard', 26) + (Net.busy && r.friend ? ' Connecting...' : ' RAID!'), 'red big', !team.length || r.friend && Net.busy)}</div>`}` };
    },
    shop() {
      const S = G.S, cur = tab.shop || 'upgrades'; let b;
      if (cur === 'upgrades') b = Object.entries(D.perks).map(([k, p]) => { const l = S.perks[k] || 0; return `<div class="card">${ic(p.icon, 70)}<h3>${p.name}</h3><p>${p.desc}</p><div class="pips">${Array.from({ length: p.max }, (_, i) => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</div>${l >= p.max ? '<div class="btn off">Maxed</div>' : btn('perk:' + k, cost(G.perkCost(k)), 'green', S.cash < G.perkCost(k))}</div>`; }).join('');
      else if (cur === 'monsters') b = Object.entries(D.monsters).map(([k, m]) => { const o = G.monster(k), home = o && S.crypt.includes(o), lock = !o && S.level < m.lvl, st = o || { spd: m.st[0], str: m.st[1], en: m.st[2] }; return `<div class="card special monster ${lock ? 'locked' : ''}"><img class="mon" alt="" src="${canvasUrl('M' + k, 140, g => C.portrait(g, Object.assign(C.randomLook(k, () => .4), { skinTone: k }), true, 138, .5, 'happy'))}"><h3>${m.who}</h3><p>${D.classes[k].name}<br><b class="charm">${D.classes[k].perk}</b></p><p class="mst">${ic('shoe', 16)}${st.spd} ${ic('muscle', 16)}${st.str} ${ic('heart', 16)}${st.en}</p>${home ? btn('summon:' + k, 'Call back, free', 'green') : o ? '<div class="btn off">Works for you</div>' : lock ? `<div class="btn off">${ic('lock', 20)} Level ${m.lvl} &middot; ${ic('brain', 18)}${m.brains}</div>` : btn('summon:' + k, cost(m.brains, 'brains'), 'pinkb', S.brains < m.brains)}</div>`; }).join('');
      else b = Object.entries(D.premium).map(([k, p]) => `<div class="card special">${ic(p.icon, 70)}<h3>${p.name}</h3><p>${p.desc}</p>${btn('prem:' + k, cost(p.brains, 'brains'), 'pinkb', S.brains < p.brains)}</div>`).join('');
      return { title: 'Shop', icon: 'shop', tabs: [['upgrades', 'Upgrades', 'chart'], ['premium', 'Brain Bazaar', 'brain'], ['monsters', 'Monsters', 'skull']], cur, body: `<div class="grid">${b}</div>`, foot: '<span>Earn brains from levels, goals, achievements and raids. Nothing here costs real money.</span>' };
    },
    trophy() {
      const S = G.S, cur = tab.trophy || 'ach', s = S.stats; let b;
      if (cur === 'review') b = reviews();
      else if (cur === 'ach') b = '<div class="grid ach">' + D.achievements.map(a => { const n = S.ach[a.id] || 0, max = n >= a.tiers.length, t = a.tiers[Math.min(n, a.tiers.length - 1)], v = Math.min(t, a.v(S)); return `<div class="acard ${n ? 'got' : ''}">${ic(a.icon, 48)}<div><h3>${a.name}</h3><small>${a.d}: ${max ? 'complete!' : fmt(v) + ' / ' + fmt(t)}</small><div class="mb y"><i style="width:${v / t * 100}%"></i></div><div class="tiers">${a.tiers.map((_, i) => ic(i < n ? 'star' : 'star_empty', 17)).join('')}${max ? '' : `<em>${ic('brain', 15)}${1 + n * 2}</em>`}</div></div></div>`; }).join('') + '</div>';
      else b = `<div class="statl">${[['Customers served', s.served], ['Cravings satisfied', s.cravings], ['Customers lost', s.lost], ['Dishes cooked', s.cooked], ['Total earned', '$' + fmt(s.earned || 0)], ['Messes cleaned', s.cleaned], ['People infected', s.infected], ['Raids won', (s.raidsWon || 0) + ' of ' + (s.raids || 0)], ['Hunters beaten', s.hunters], ['Charm', G.charm()], ['Reputation', (S.rep / 20).toFixed(1) + ' of ' + (G.repCap() / 20).toFixed(1) + ' max'], ['Time played', mmss(S.time)]].map(([k, v]) => `<div><span>${k}</span><b>${v || 0}</b></div>`).join('')}</div><p class="rd">Reputation is capped by charm. Decorate to raise the ceiling.</p>`;
      return { title: 'Hall of Infamy', icon: 'trophy', tabs: [['review', 'Reviews', 'star'], ['ach', 'Achievements', 'trophy'], ['stats', 'Statistics', 'chart']], cur, body: b };
    },
    fridge() {
      fridgeSeen = fridgeKey();
      const l = G.S.fridge;
      const magic = G.S.items.some(i => G.def(i).gift) ? G.giftReady() ? `<p class="lead">${btn('gift', 'Take today\'s free dish', 'orange')}</p>` : '<p class="lead">The Magic Fridge makes a new free dish tomorrow.</p>' : '';
      return { title: 'Fridge', icon: 'fridge', small: true, body: `${magic}<p class="lead">${l.length} / ${G.fridgeSpace()} dishes. Food in here never spoils.${l.some(d => !G.findCounter(d.r)) ? ' You need a free counter to serve a grey one.' : ''}</p>${l.length ? `<div class="picks all">${l.map(d => pickRow(d, (q, can) => btn('fridgeserve:' + q.r, 'Serve', 'green sm', !G.findCounter(q.r)) + (can ? btn('fridgelearn:' + q.r, 'Learn', 'orange sm') : ''))).join('')}</div>` : '<p class="lead">Nothing in here yet. Steal dishes in a raid and choose Keep.</p>'}` };
    },
    settings() { const s = G.S.set; return { title: 'Settings', icon: 'settings', small: true, body: `<div class="nameit"><label for="cafe">Café name</label><input id="cafe" maxlength="16" autocomplete="off" value="${G.S.name}">${btn('rename', 'Save', 'green sm')}</div><div class="sets"><button data-a="tog:sfx">${ic(s.sfx ? 'sound_on' : 'sound_off', 46)}<b>Sound ${s.sfx ? 'on' : 'off'}</b></button><button data-a="tog:music">${ic(s.music ? 'music_on' : 'music_off', 46)}<b>Music ${s.music ? 'on' : 'off'}</b></button><button data-a="speed">${ic('speed' + s.speed, 46)}<b>Speed ${s.speed}x</b></button><button data-a="tog:goals">${ic('goal', 46)}<b>Goals ${s.goals ? 'shown' : 'hidden'}</b></button><button data-a="tog:pops">${ic('trophy', 46)}<b>Award pop-ups ${s.pops ? 'on' : 'off'}</b></button><button data-a="retut">${ic('hand', 46)}<b>Replay tutorial</b></button></div><p class="rd">Drag to look around, scroll or pinch to zoom. Space pauses, 1 to 3 set speed, R rotates, Esc closes.<br>You are playing Save ${G.slot} of ${G.SLOTS}. It saves itself every few seconds.</p><div class="acts">${btn('save', 'Save now', 'green')}${btn('menu', 'Switch save', 'purple')}${btn(tab.sure ? 'reset!' : 'reset', tab.sure ? 'Tap again to erase Save ' + G.slot : 'Erase this save', 'red')}</div>` }; }
  };
  U.open = (name, arg) => {
    if (scene) return; tab.naming = null; if (name !== panel) tab.sure = false; if (R.ghost) cancelGhost(); if (panel !== 'raid' && name === 'raid') tab.team = [];
    if (name === 'friends') { tab.fdel = null; tab.fnew = false; }
    panel = name; panelArg = arg; R.build = name === 'build'; if (!R.build) hideSel(); render(); G.sfx('click'); emitTut('open:' + name); $('#bar').classList.toggle('hide', name === 'build'); if (name === 'friends') Net.refresh().then(m => m && said(m));
  };
  U.close = () => { if (asking) return; panel = null; panelArg = null; map = null; R.build = false; R.selActor = null; hideSel(); $('#panel').innerHTML = ''; $('#panel').className = ''; $('#bar').classList.remove('hide'); emitTut('close'); };
  function render() {
    if (!panel) return; const old = $('#panel .pbody'), sc = old ? old.scrollTop : 0, r0 = $('#panel .row'), sl = r0 ? r0.scrollLeft : 0;
    const v = views[panel](panelArg), same = $('#panel').dataset.k === panel + (v.cur || '');
    $('#panel').className = 'on ' + (v.dock ? 'dock' : v.full ? 'full' : v.small ? 'small' : ''); $('#panel').dataset.k = panel + (v.cur || '');
    $('#panel').innerHTML = `<div class="win ${same ? '' : 'pop'}"><div class="phead">${v.back ? `<button class="rnd bk" data-a="open:${v.back}">${ic('back', 28)}</button>` : ic(v.icon, 44)}<h2>${v.title}</h2><button class="rnd x" data-a="close" aria-label="Close">${ic('close', 30)}</button></div>${v.tabs ? `<div class="tabs">${v.tabs.map(([k, n, i]) => `<button class="${k === v.cur ? 'on' : ''}" data-a="tab:${panel}:${k}">${ic(i, 26)}<span>${n}</span></button>`).join('')}</div>` : ''}<div class="pbody">${v.body}</div>${v.foot ? `<div class="pfoot">${v.foot}</div>` : ''}</div>`;
    if (same) { $('#panel .pbody').scrollTop = sc; const r = $('#panel .row'); if (r) r.scrollLeft = sl; }
    const row = $('#panel .row'); if (row) row.addEventListener('wheel', e => { if (e.deltaY) { row.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
    const bk = $('#panel .books .green'); if (bk) bk.parentNode.scrollLeft = bk.offsetLeft - bk.parentNode.offsetLeft - 70; // keep the open book in sight
    if (panel === 'map') initMap();
  }
  function initMap() {
    const c = $('#mapc'), g = c.getContext('2d'), city = tab.map === 'city', all = city ? D.rivals.filter(r => r.city) : [{ id: 'home', name: G.S.name, lvl: 0 }, ...D.rivals.filter(r => !r.city)]; map = { hover: null };
    const size = () => { const b = c.parentElement.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (c.width !== Math.round(b.width * d)) { c.width = Math.round(b.width * d); c.height = Math.round(b.height * d); } return [b.width, b.height, d]; };
    const hit = e => { const b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height; return all.map(r => [r, Math.hypot((DH.MapArt.spots[r.id][0] - x) * b.width, (DH.MapArt.spots[r.id][1] - y) * b.height)]).sort((p, q) => p[1] - q[1]).filter(q => q[1] < 80).map(q => q[0])[0]; };
    map.draw = () => { const [w, h, d] = size(), bs = Math.min(150, w * .24, h * .3); g.setTransform(d, 0, 0, d, 0, 0); DH.MapArt.drawTown(g, w, h, R.t, city); all.forEach(r => { const [x, y] = DH.MapArt.spots[r.id], st = G.S.rivals[r.id] || {}, lock = G.S.level < r.lvl; g.save(); g.translate(x * w, y * h); DH.MapArt.drawBuilding(g, r.id, bs * (map.hover === r ? 1.1 : 1), R.t, { locked: lock, cooldown: st.cd > 0, hover: map.hover === r }); g.font = (w < 480 ? 12 : 14) + 'px "Segoe UI Black","Arial Black",sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; const up = Math.min(0, h - y * h - bs * .5 - 32), l = (s, yy, f) => { yy += up; const m = g.measureText(s).width / 2 + 6, dx = Math.max(m, Math.min(w - m, x * w)) - x * w; g.lineWidth = 5; g.strokeStyle = '#2a1633'; g.strokeText(s, dx, yy); g.fillStyle = f; g.fillText(s, dx, yy); }; l(r.name, bs * .5 + 8, '#fff3d0'); if (r.id !== 'home') l(lock ? 'Level ' + r.lvl : G.S.poach.id === r.id ? 'Stealing customers!' : st.cd > 0 ? mmss(st.cd) : 'Defence ' + r.def, bs * .5 + 25, lock ? '#b9a6c9' : st.cd > 0 || G.S.poach.id === r.id ? '#ffb14a' : '#b9ff6a'); g.restore(); }); };
    c.onpointermove = e => { map.hover = hit(e) || null; c.style.cursor = map.hover ? 'pointer' : 'default'; }; c.onclick = e => { const r = hit(e); if (r) r.id === 'home' ? U.close() : U.open('raid', r.id); };
  }

  /* ---------- modal popups ---------- */
  const queue = []; let popped = false;
  U.popup = html => { queue.push(html); nextPop(); };
  function nextPop() { if (popped || !queue.length || scene) return; popped = true; const next = queue.shift(), html = typeof next === 'function' ? next() : next; if (!html) { popped = false; return nextPop(); } $('#modal').innerHTML = `<div class="rays"></div><div class="mwin">${html}</div>`; $('#modal').hidden = false; }
  const closePop = () => { popped = false; $('#modal').hidden = true; $('#modal').innerHTML = ''; nextPop(); };
  let fridgeSeen = '', lastTap = 0; const tapWait = () => { const t = performance.now(); if (t - lastTap < 600) return true; lastTap = t; return false; }; // rows move up after a choice, so ignore the second half of a double tap
  const fridgeKey = () => G.S.fridge.map(d => d.r + d.n + !!G.findCounter(d.r) + G.canLearn(d.r)).join(); // redraw the open fridge when a counter frees up
  // serve, learn or keep each stolen dish. Decided rows stay in place, so a double tap never hits the next dish
  let picks = [], pickTitle = '';
  const pickRow = (d, btns) => {
    const r = D.recipes[d.r], can = G.canLearn(d.r), note = d.done ? '' : can ? `New recipe! Normally level ${r.lvl}.` : G.known(d.r) ? 'You know this recipe.' : `Learn it from level ${G.learnLevel(d.r)}.`;
    return `<div class="pick ${d.done ? 'done' : ''}">${ic(d.r, 58)}<div><b>${r.name}</b><small>${d.n} portions at $${G.price(d.r)} each</small>${note ? `<small class="${can ? 'new' : ''}">${note}</small>` : ''}</div>${d.done ? `<em>${d.done}</em>` : `<span>${btns(d, can)}</span>`}</div>`;
  };
  const pickHtml = () => {
    const left = picks.filter(d => !d.done), space = G.fridgeSpace();
    const tips = [left.some(d => !G.findCounter(d.r)) && (left.some(d => !G.findCounter(d.r) && G.canStore(d.r)) ? 'No free counter for some dishes. Keep them for later, or sell them cheaply.' : 'No free counter for some dishes, so serving them means selling them cheaply.'), left.length && !space && (G.S.level >= D.furniture.fridge.lvl ? 'Buy a Morgue Fridge in Build to keep stolen dishes for later.' : `At level ${D.furniture.fridge.lvl} you can buy a Morgue Fridge to keep stolen dishes for later.`), space && left.some(d => !G.canStore(d.r)) && 'Your fridge is full.', picks.some(d => d.kept) && 'Tap your fridge any time to serve or learn what you kept.'].filter(Boolean);
    return `<h1>${pickTitle}</h1><p>Serve it to your customers${space ? ' or keep it for later' : ''}.${picks.some(d => G.canLearn(d.r)) ? ' You can also give up the portions to learn a new recipe for good.' : ''}</p><div class="picks">${picks.map(d => pickRow(d, (q, can) =>
      btn('lootserve:' + q.r, G.findCounter(q.r) ? 'Serve' : 'Sell $' + fmt(G.lootPrice(q)), 'green sm') + (can ? btn('lootlearn:' + q.r, 'Learn', 'orange sm') : '') + (G.canStore(q.r) ? btn('lootkeep:' + q.r, 'Keep', 'purple sm') : ''))).join('')}</div>${tips.map(t => `<p>${t}</p>`).join('')}${left.length ? '' : btn('pop', 'Done', 'green big')}`;
  };
  const takeGift = () => { if (!G.takeGift()) return false; U.close(); askLoot('Free dish of the day'); return true; };
  const askLoot = (title = 'Stolen food') => { if (G.S.loot.length) U.popup(() => { if (!G.S.loot.length) return ''; pickTitle = title; picks = G.S.loot.map(d => ({ r: d.r, n: d.n })); return pickHtml(); }); };
  const picking = () => popped && !!$('#modal .pick:not(.done)');
  function decide(r, how) {
    const d = picks.find(q => q.r === r && !q.done); if (!d) return;
    if (how === 'learn') { if (!G.learnLoot(r)) return; d.done = 'Learned!'; } else if (how === 'keep') { if (!G.storeLoot(r)) return; d.done = 'In the fridge'; d.kept = true; } else { const o = G.serveLoot(r); if (!o) return; d.done = o.n ? 'Served' : 'Sold $' + fmt(o.cash); }
    const top = $('#modal .picks').scrollTop; $('#modal .mwin').innerHTML = pickHtml(); $('#modal .picks').scrollTop = top;
  }
  const raidLine = l => l.won ? `<b>${l.name}</b> beat your zombies${l.n ? ` and copied ${l.n} portions` : ''}.` : `Your zombies chased off <b>${l.name}</b>${l.n ? `, who still copied ${l.n} portions` : ''}!`;
  const lootHtml = l => `<div class="loot">${l.map(o => `<div>${lootImg(o)}<span>${o.name}</span></div>`).join('')}</div>`;
  G.on('toast', U.toast);
  G.on('levelup', e => U.popup(`<h1>LEVEL ${e.level}!</h1><p>You are getting dangerously competent.</p>${lootHtml([{ icon: 'cash', name: '$' + e.cash }, { icon: 'brain', name: e.brains + ' Brains' }])}${e.unlocks.length ? '<h4>Unlocked</h4>' + lootHtml(e.unlocks) : ''}${btn('pop', 'Mmm, brains', 'green big')}`));
  G.on('review', e => U.popup(`<h1>FIVE BRAINS OUT OF FIVE!</h1><p>${e.note}</p><p><b>${e.who}</b></p><p class="bonusbig">${bonusRow(e.stars, 54)}</p><p>Bonus stars bring in more customers.</p>${btn('pop', 'Frame it', 'green big')}`));
  G.on('loot', e => U.popup(`<h1>${e.title}</h1>${lootHtml(e.loot)}${btn('pop', 'Grab it', 'green big')}`));
  $('#toasts').addEventListener('click', e => { const t = e.target.closest('.toast'); if (t) t.remove(); });
  G.on('achievement', e => G.S.set.pops && U.toast({ msg: `<b>${e.a.name}</b> ${['', 'I', 'II', 'III', 'IV', 'V'][e.tier] || e.tier} earned! +${e.brains} brain${e.brains > 1 ? 's' : ''}`, icon: 'trophy', kind: 'gold' }));
  G.on('infected', z => { U.toast({ msg: `<b>${z.name}</b> joined as a ${D.classes[z.cls].name}! Tap to give them a job.`, icon: 'bite', kind: 'gold' }); emitTut('infected'); });
  G.on('expanded', () => { R.fit(); U.toast({ msg: 'The restaurant got bigger!', icon: 'expand', kind: 'gold' }); });

  /* ---------- build mode ---------- */
  const hideSel = () => { R.sel = R.hang = R.spot = null; $('#ctl').hidden = true; };
  function ctl(html) { $('#ctl').innerHTML = html; $('#ctl').hidden = false; }
  const rb = (a, i, n, c = '') => `<button class="cbtn ${c}" data-a="${a}">${ic(i, 38)}<span>${n}</span></button>`;
  function startGhost(type, item) {
    let x = item ? item.x : Math.floor(G.W() / 2), y = item ? item.y : Math.floor(G.H() / 2), rot = item ? item.rot : (D.furniture[type].cat === 'stove' || D.furniture[type].cat === 'counter' || D.furniture[type].cat === 'appliance') ? 1 : 0;
    if (!item) { // suggest a sensible free spot, chairs next to a table
      const l = []; const cat = D.furniture[type].cat;
      for (let r = 0; r < (cat === 'chair' ? 4 : 1); r++) for (let a = 0; a < G.W(); a++) for (let b = 0; b < G.H(); b++) { const q = cat === 'chair' ? r : rot; let s = Math.hypot(a - G.W() / 2, b - G.H() / 2); if (cat === 'chair') { const v = G.VEC[r]; if (!G.itemAt(a + v[0], b + v[1], 'table')) s += 50; s += r * .3; if ([0, 1, 2, 3].some(k => k !== r && G.S.items.some(i => G.def(i).cat === 'chair' && i.x + G.VEC[i.rot][0] === a + v[0] && i.y + G.VEC[i.rot][1] === b + v[1]))) s += 6; } if (['stove', 'counter', 'appliance'].includes(cat)) s = b * 10 + a; if (cat === 'decor') s = -s; if (cat === 'table') s += (a % 2 ? 0 : 1) + (b % 2 ? 0 : 1); l.push([s, a, b, q]); }
      const o = l.sort((p, q) => p[0] - q[0]).find(p => !G.canPlace(type, p[1], p[2], p[3])), best = o && o.slice(1); // best places first, stop at the first free one
      if (best) [x, y, rot] = best;
    }
    R.ghost = { type, x, y, rot, item, pinned: true }; R.build = true; R.sel = null; $('#panel').className = ''; $('#panel').innerHTML = ''; $('#bar').classList.add('hide');
    const p = G.priceOf(type), own = G.S.inv[type]; ctl(`<div class="cname">${D.furniture[type].name}<small>${item ? 'Tap a tile to move it' : own ? own + ' free in storage' : cost(p.n, p.cur)}</small></div>` + rb('g-rot', 'rotate', 'Rotate') + rb('g-ok', 'check', item ? 'Done' : 'Place', 'ok') + rb('g-no', 'close', 'Cancel', 'no')); emitTut('ghost');
  }
  function cancelGhost() { R.ghost = null; $('#ctl').hidden = true; }
  function placeGhost() {
    const g = R.ghost; if (!g) return;
    if (g.item) { if (G.move(g.item, g.x, g.y, g.rot)) { cancelGhost(); U.open('build'); } return; }
    const owned = G.S.inv[g.type] > 0; // after the last stored piece, do not go on to buying new ones
    if (G.buy(g.type, g.x, g.y, g.rot)) { emitTut('placed:' + D.furniture[g.type].cat); const d = D.furniture[g.type], p = G.priceOf(g.type), n = G.S.items.filter(i => i.type === g.type).length, more = (owned ? G.S.inv[g.type] > 0 : G.S[p.cur] >= p.n) && !(d.max && n >= d.max) && G.S.tut >= 90; cancelGhost(); if (more && ['table', 'chair', 'decor'].includes(d.cat)) startGhost(g.type); else { tab.build = d.cat === 'table' && G.S.tut < 90 ? 'chair' : tab.build; U.open('build'); } }
  }
  function select(i) { R.sel = i; const d = G.def(i); ctl(`<div class="cname">${d.name}<small>${d.desc}</small></div>` + rb('s-move', 'move', 'Move') + rb('s-rot', 'rotate', 'Rotate') + rb('s-stow', 'gift', 'Store') + rb('s-sell', 'sell', 'Sell $' + fmt(G.sellValue(i)), 'no') + rb('s-x', 'close', 'Done')); }
  // wall art: pick a design, then tap places on the walls until done
  function startHang(id) {
    const a = D.wallarts[id], own = G.S.owned[id] || !a.cost; if (!own && G.S.cash < a.cost) { G.sfx('error'); return U.toast({ msg: `You need $${fmt(a.cost - G.S.cash)} more`, icon: 'cash', kind: 'bad' }); }
    if (!R.hang) R.showWalls(); hideSel(); R.hang = id; R.build = true; $('#panel').className = ''; $('#panel').innerHTML = ''; $('#bar').classList.add('hide'); G.sfx('click');
    ctl(`<div class="cname">${a.name}<small class="keep">Tap a place on the wall${own ? '' : ', ' + cost(a.cost)}</small></div>` + rb('h-done', 'check', 'Done', 'ok'));
  }
  function tapWall(q) {
    if (R.hang) { if (!q) return; if (!G.hang(q.k, R.hang)) return G.sfx('error'); return startHang(R.hang); }
    const id = G.S.hung[q.k] || q.id; hideSel(); if (id === 'bare') return; R.spot = q; G.sfx('click');
    ctl(`<div class="cname">${D.wallarts[id].name}<small>Build, Wall Art has more to hang</small></div>` + rb('w-off', 'close', 'Take down', 'no') + rb('s-x', 'check', 'Done'));
  }
  // drag a piece straight to its new place. Dropped where it cannot stand, it stays in hand
  R.onGrab = i => { hideSel(); startGhost(i.type, i); };
  R.onDragCancel = () => { cancelGhost(); U.open('build'); };
  R.onDrop = () => { const g = R.ghost, why = G.canPlace(g.type, g.x, g.y, g.rot, g.item); if (why) { g.direct = false; G.sfx('error'); return U.toast({ msg: why, icon: 'warning', kind: 'bad' }); } placeGhost(); };
  R.onGhostTap = () => { const g = R.ghost; if (g && g.lx === g.x && g.ly === g.y) placeGhost(); else if (g) { g.lx = g.x; g.ly = g.y; G.sfx('step'); } };

  /* ---------- world taps ---------- */
  R.onTap = (hit) => {
    const { actor: a, item: i, mess: m } = hit; DH.Audio && DH.Audio.init();
    if (R.build) { if (R.hang || hit.wall) tapWall(hit.wall); else if (i) { hideSel(); select(i); G.sfx('click'); } else hideSel(); return; }
    if (panel) return U.close();
    if (a) {
      if (a.kind === 'hunter') return G.hitHunter(a, 1.2 + G.S.level * .12);
      if (a.kind === 'staff') { if (a.rage) return G.feed(a); R.selActor = a; return U.open('staff', a.id); }
      if (a.state === 'dash') return G.catchDasher(a);
      if (G.canInfect(a)) { R.selActor = a; return U.open('customer', a); }
      return;
    }
    if (m) return G.tapClean(m);
    if (!i) { const q = hit.tile; if (q && G.S.tut >= 90 && q[1] === G.doorY && q[0] >= G.W() - 1 && q[0] <= G.W()) G.toggleOpen(); return; }
    const c = i.cook, cat = G.def(i).cat;
    if (c) { if (c.phase === 'ready') G.plate(i); else if (c.phase === 'spoiled') G.toss(i); else if (c.phase === 'prep') { G.beginStove(i); emitTut('prep'); } else { const z = G.cookAt(i); U.toast({ msg: `${G.dishName(c.r, c.v)}: ${mmss(c.dur - c.t)} left. ${D.recipes[c.r].slow ? 'It cooks by itself, even while the game is closed.' : z ? z.name + ' is cooking it.' : i.claim ? 'A cook is on the way.' : 'Paused until a zombie is free to cook.'}`, icon: z || D.recipes[c.r].slow ? 'clock' : 'role_cook' }); } return; }
    if (cat === 'stove') return U.open('recipes', i);
    if (i.dish) { if (i.dish.bad) G.toss(i); else U.toast({ msg: `${i.dish.n} servings of ${G.dishName(i.dish.r, i.dish.v)}, fresh for ${mmss(i.dish.t)}`, icon: i.dish.r }); return; }
    if (i.dirty) return G.tapClean(i);
    if (cat === 'table') { const ch = G.VEC.map((v, r) => G.itemAt(i.x - v[0], i.y - v[1], 'chair')).find((c, r) => c && c.rot === r && c.dirty); if (ch) return G.tapClean(ch); }
    if (G.def(i).gift && takeGift()) return;
    if (G.def(i).store) return U.open('fridge');
    if (G.def(i).boost) { const t = G.tomb(G.def(i).boost); return U.toast({ msg: `${G.def(i).name}. ${t.left} of ${t.cap} uses left${t.left < t.cap ? '. Full again in ' + until(t.until) : ''}`, icon: G.def(i).boost === 'str' ? 'muscle' : 'heart' }); }
    if (G.def(i).income) { const n = G.emptyTill(i); if (!n) U.toast({ msg: `${G.def(i).name} is empty. It holds up to $${fmt(G.tillMax(i))}`, icon: 'cash' }); return; }
    if (cat === 'appliance' || cat === 'decor') U.toast({ msg: `${G.def(i).name}. ${G.def(i).desc}`, icon: 'plant' });
  };

  /* ---------- buttons ---------- */
  const zById = id => G.crew().find(z => z.id === +id);
  function act(s, el) {
    const [a, b, c] = s.split(':'), S = G.S; DH.Audio && DH.Audio.init();
    switch (a) {
      case 'open': if (b === panel && !c && !['staff'].includes(b)) return U.close(); if (c && ['shop', 'trophy'].includes(b)) tab[b] = c; else if (b === 'trophy') tab.trophy = 'ach'; return U.open(b, b === 'staff' && c ? +c : ['order', 'give', 'raid'].includes(b) ? c : null);
      case 'close': G.sfx('click'); return U.close();
      case 'netjoin': Net.join().then(m => said(m, 'You are online! Share your friend code.')); return; case 'netleave': Net.leave().then(m => said(m, 'You are offline. Nobody can find your café.')); return;
      case 'fadd': Net.add($('#fcode').value).then(m => { said(m, 'Friend added!'); const e = $('#fcode'); if (!m && e) e.value = ''; }); return;
      case 'fcopy': { const t = Net.show(S.code); Promise.resolve().then(() => navigator.clipboard.writeText(t)).then(() => said('', 'Code copied'), () => said('Could not copy. Your code is ' + t)); return; }
      case 'fraid': return U.open('raid', 'f_' + b);
      case 'fvisit': { const r = Net.cafes[b]; if (!r || scene) return; U.close(); $('#raid').hidden = false; scene = {}; scene = DH.Raid.start($('#raidc'), { team: [], rival: r, visit: true, tip: G.visitTip(r), onTip: () => { const t = G.takeTip(r); if (t) U.toast({ msg: `${r.name} tipped you $${t.cash}${t.brains ? ' and a brain for your first visit today' : ''}`, icon: 'cash', kind: 'gold' }); }, canRaid: !((S.rivals[r.id] || {}).cd > 0) }, o => { $('#raid').hidden = true; scene = null; if (o.raid) U.open('raid', r.id); else U.open('friends'); nextPop(); }); return; }
      case 'oask': Net.ask(b, c).then(m => { said(m, 'Order sent! The food arrives when they cook it.'); if (!m && panel === 'order') U.open('friends'); }); return;
      case 'ogive': Net.gift(b, c).then(m => { said(m, D.favour.n + ' portions sent! They arrive the next time your friend plays.'); if (!m && panel === 'give') U.open('friends'); }); return;
      case 'chef': if (tapWait()) return; if (G.setChef(b)) { const first = popped && !!$('#modal .chefs'); if (first) closePop(); U.toast({ msg: `Say hello to <b>${S.chef.name}</b>. Tap your chef to pick a job.`, icon: 'role_cook', kind: 'gold' }); } if (panel === 'chef') return U.open('staff', S.chef && S.chef.id); return render();
      case 'freeze': if (G.freeze(zById(b))) { tab.staff = 'locker'; return U.open('staff'); } return render(); case 'thaw': if (!tapWait()) G.thaw(+b); return render();
      case 'ofill': Net.fill(b).then(({ error, paid }) => said(error, paid && `Delivered! You earned $${fmt(paid.cash)} and ${paid.xp} XP`)); return; case 'odrop': Net.decline(b).then(m => said(m, 'Order turned down')); return;
      case 'catertake': if (G.caterTake(+b)) U.toast({ msg: 'Job taken! Cook it, then send it from here.', icon: 'gift' }); return render();
      case 'catersend': { const o = G.caterSend(); if (!o) G.sfx('error'); else if (o.done) U.popup(`<h1>ORDER UP!</h1><p>${o.done.who} ${o.done.n > 200 ? 'fed the whole graveyard' : 'licked every plate'}.</p>${lootHtml([{ icon: 'cash', name: '$' + fmt(o.done.cash) }, { icon: 'xp', name: '+' + o.done.xp + ' XP' }, ...(o.done.brains ? [{ icon: 'brain', name: o.done.brains + (o.done.brains > 1 ? ' Brains' : ' Brain') }] : [])])}${btn('pop', 'Bone appetit', 'green big')}`); else U.toast({ msg: o.sent + ' portions sent', icon: 'gift' }); return render(); }
      case 'fdel': if (tab.fdel === b) { tab.fdel = null; Net.remove(b); } else { tab.fdel = b; render(); } return;
      case 'fnew': if (tab.fnew) { tab.fnew = false; Net.newCode().then(m => said(m, 'You have a new code')); } else { tab.fnew = true; render(); } return;
      case 'tab': if (c === 'friends') return U.open('friends'); tab[b] = c; G.sfx('click'); render(); emitTut('tab:' + c); return;
      case 'pause': paused = !paused; G.sfx('click'); return;
      case 'speed': S.set.speed = S.set.speed % 3 + 1; G.sfx('click'); if (panel === 'settings') render(); return;
      case 'goal': if (!G.claimGoal(+b)) U.toast({ msg: 'Not done yet: ' + D.goals[+b].t, icon: 'goal' }); else { const g = D.goals[+b]; U.toast({ msg: `Objective complete! ${g.cash ? '+$' + g.cash : ''} ${g.brains ? '+' + g.brains + ' brains' : ''} ${g.xp ? '+' + g.xp + ' XP' : ''}`, icon: 'gift', kind: 'gold' }); } return;
      case 'ver': { const v = D.versions[b]; if (v && !v.open(S)) return U.toast({ msg: `${v.name} dishes: ${v.how}.`, icon: 'lock' }); tab.ver = b; G.sfx('click'); return render(); }
      case 'cook': if (G.startCook(panelArg, b, verOn())) { U.close(); emitTut('cook'); } return;
      case 'cookany': { const st = G.itemsOf('stove').find(i => !i.cook); if (!st) { G.sfx('error'); return U.toast({ msg: 'Every stove is busy. Buy another in Build!', icon: 'stove', kind: 'bad' }); } const v = tab.recipes === 'cater' ? undefined : verOn(); if (G.startCook(st, b, v)) { U.toast({ msg: G.dishName(b, v) + ' is on the stove', icon: b }); render(); emitTut('cook'); } return; }
      case 'buy': { const p = G.priceOf(b); if (!S.inv[b] && S[p.cur] < p.n) { G.sfx('error'); return U.toast({ msg: 'You need ' + (p.cur === 'cash' ? '$' + fmt(p.n - S.cash) + ' more' : (p.n - S.brains) + ' more brains'), icon: p.cur === 'cash' ? 'cash' : 'brain', kind: 'bad' }); } G.sfx('click'); return startGhost(b); }
      case 'style': G.setStyle(b, c); return render(); case 'book': tab.book = b; G.sfx('click'); return render();
      case 'hang': return startHang(b); case 'h-done': hideSel(); return U.open('build'); case 'w-off': G.hang(R.spot.k, 'bare'); return hideSel();
      case 'expand': G.expand(); return render(); case 'setpart': tab.build = D.furniture[b].cat; G.sfx('click'); render(); { const e = [...document.querySelectorAll('#panel .card')].find(e => e.querySelector('h3').textContent === D.furniture[b].name); if (e) e.scrollIntoView({ inline: 'center', block: 'nearest' }); } return;
      case 'bribe': if (tapWait()) return; if (G.bribe(+b)) render(); return;
      case 'g-rot': { const g = R.ghost; g.rot = (g.rot + 1) % 4; const [w, h] = G.foot(g.type, g.rot); g.x = Math.min(g.x, G.W() - w); g.y = Math.min(g.y, G.H() - h); G.sfx('step'); return; }
      case 'g-ok': return placeGhost(); case 'g-no': cancelGhost(); return U.open('build');
      case 's-move': return startGhost(R.sel.type, R.sel);
      case 's-rot': { const i = R.sel; for (let k = 1; k < 4; k++) if (!G.canPlace(i.type, i.x, i.y, (i.rot + k) % 4, i)) { G.move(i, i.x, i.y, (i.rot + k) % 4); return; } G.sfx('error'); return; }
      case 's-sell': if (G.sell(R.sel)) { hideSel(); render(); } return; case 's-stow': if (G.stow(R.sel)) { U.toast({ msg: `${D.furniture[R.sel.type].name} is in Storage, under Build`, icon: 'gift' }); hideSel(); render(); } return; case 's-x': return hideSel();
      case 'sellinv': if (tab.sellinv === b) { tab.sellinv = null; G.sellStored(b); } else tab.sellinv = b; return render();
      case 'summon': G.summon(b); return render();
      case 'znaming': { const z = zById(b); if (!z) return; tab.naming = z.id; G.sfx('click'); render(); const e = $('#zname'); e.focus(); return e.select(); }
      case 'zname': { const z = zById(b), e = $('#zname'); if (!z || !e) return; G.renameZombie(z, e.value); tab.naming = null; return render(); }
      case 'rename': { const n = G.rename($('#cafe').value); U.toast({ msg: `Welcome to <b>${n}</b>!`, icon: 'build', kind: 'gold' }); return render(); }
      case 'train': G.train(zById(b), c); return render(); case 'role': { const z = zById(b); if (z.away > 0) return U.toast({ msg: z.name + ' is out on a raid', icon: 'staff' }); G.setRole(z, c); emitTut('role'); return render(); }
      case 'feed': G.feed(zById(b)); return render(); case 'nap': G.napNow(zById(b)); return render(); case 'wake': G.wake(zById(b)); return render();
      case 'fire': if (tab.fire === b) { G.fire(zById(b)); tab.fire = null; return U.open('staff'); } tab.fire = b; el.textContent = D.monsters[zById(b).cls] ? 'Tap again. Coming back is free' : 'Tap again to bury'; return;
      case 'infect': if (G.infect(panelArg)) { U.close(); emitTut('infect'); } else if (!G.canInfect(panelArg)) U.close(); return;
      case 'team': { const id = +c, t = tab.team || []; tab.team = t.includes(id) ? t.filter(x => x !== id) : t.length < 6 ? [...t, id] : t; G.sfx('click'); return render(); }
      case 'raid': return startRaid(b);
      case 'perk': G.buyPerk(b); return render(); case 'prem': if (tapWait()) return; if (G.buyPremium(b) && b === 'rush') U.close(); else render(); return;
      case 'tog': S.set[b] = !S.set[b]; applySet(); G.save(); return render();
      case 'save': if (G.save(true)) U.toast({ msg: 'Game saved', icon: 'check' }); return; case 'reset': tab.sure = true; return render(); case 'reset!': if (!S.online) return G.reset(); G.noSave = true; Net.forget(G.slot).then(G.reset); return;
      case 'retut': U.close(); S.tut = 0; S.open = true; tutShow(); return;
      case 'pop': G.sfx('click'); return closePop(); case 'lootserve': return decide(b); case 'lootlearn': return decide(b, 'learn'); case 'lootkeep': return decide(b, 'keep');
      case 'gift': if (!tapWait()) takeGift(); return;
      case 'fridgeserve': { if (tapWait()) return; const o = G.serveLoot(b, 'fridge'); if (!o && S.fridge.some(d => d.r === b)) { G.sfx('error'); U.toast({ msg: 'No free counter! Buy one in Build.', icon: 'warning', kind: 'bad' }); } else if (o) U.toast({ msg: `${o.n} portions of ${D.recipes[b].name} are on the counter`, icon: b }); return render(); }
      case 'fridgelearn': if (tapWait()) return; if (G.learnLoot(b, 'fridge')) U.toast({ msg: `You learned <b>${D.recipes[b].name}</b>!`, icon: b, kind: 'gold' }); return render(); case 'tut': return tutNext(); case 'tutskip': S.tut = 99; tutShow(); return; case 'lessonskip': S.lesson = 1; G.sfx('click'); return;
      case 'start': return start(+b);
      case 'del': if (delArm === +b) { if (G.slots()[b - 1].online) Net.forget(+b); G.deleteSlot(+b); delArm = 0; } else delArm = +b; return slotPicker();
      case 'door': G.toggleOpen(); return;
      case 'menu': if (G.save(true)) location.reload(); return; // stay in the game when it could not be saved
    }
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) act(b.dataset.a, b); });
  document.addEventListener('keydown', e => { if (!G.S || !$('#title').hidden) return; if (e.target.tagName === 'INPUT') { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); act({ fcode: 'fadd', zname: 'zname:' + tab.naming }[e.target.id] || 'rename'); } return; } if (e.repeat) return; const k = e.key.toLowerCase(); if (k === ' ') { e.preventDefault(); act('pause'); } else if ('123'.includes(k)) G.S.set.speed = +k; else if (k === 'r' && R.ghost) act('g-rot'); else if (k === 'enter' && R.ghost) placeGhost(); else if (k === 'escape') { if (popped) { if (!picking()) closePop(); } else if (R.ghost) act('g-no'); else if (R.hang) act('h-done'); else if (panel) U.close(); } else if (k === 'b') act('open:build'); else if (k === 'e') act('open:staff'); else if (k === 'm') act('open:map'); });
  const applySet = () => { try { DH.Audio.setSfx(G.S.set.sfx); DH.Audio.setMusic(G.S.set.music); } catch (e) { /* audio optional */ } };

  /* ---------- friends ---------- */
  const said = (bad, good) => { if (bad) { G.sfx('error'); U.toast({ msg: bad, icon: 'warning', kind: 'bad' }); } else { G.sfx('unlock'); U.toast({ msg: good, icon: 'staff', kind: 'gold' }); } };
  // redraw without losing a half-typed code
  Net.onchange = () => { if (!['friends', 'order', 'give'].includes(panel) && !(panel === 'raid' && String(panelArg).startsWith('f_'))) return; const e = $('#fcode'), v = e ? e.value : '', on = e && document.activeElement === e; render(); const n = $('#fcode'); if (n) { n.value = v; if (on) n.focus(); } };
  let greeted = false; Net.onraided = l => { if (greeted) l.slice(-3).forEach(r => U.toast({ msg: raidLine(r), icon: 'role_guard' })); else U.popup(`<h1>You were raided!</h1>${l.slice().reverse().slice(0, 6).map(r => `<p>${raidLine(r)}</p>`).join('')}<p>They only took copies, so you lost nothing.</p>${btn('pop', 'Good to know', 'green big')}`); if (panel === 'friends') Net.onchange(); };
  Net.onback = () => askLoot('Your food came back');
  Net.onorders = (asks, gifts) => { asks.slice(0, 3).forEach(q => U.toast({ msg: `<b>${q.name}</b> wants ${D.favour.n} portions of ${D.recipes[q.r].name}. Look in Friends.`, icon: q.r })); if (gifts.length) askLoot(gifts.length > 1 ? 'Gifts from friends!' : `A gift from ${gifts[0].name}!`); };
  setInterval(() => { if (running && !document.hidden) Net.sync(); }, 60000);

  /* ---------- raids ---------- */
  let asking = false;
  async function startRaid(id) {
    if (asking || scene) return; let r = rivalOf(id), ticket = null; const pick = () => (tab.team || []).map(zById).filter(z => z && z.away <= 0 && !z.rage);
    if (r && r.friend && pick().length && !((G.S.rivals[id] || {}).cd > 0)) { // the server keeps the once a day rule and sends the newest copy
      const chosen = tab.team; asking = true; scene = {}; // the game waits, and no other screen or popup can open meanwhile
      ticket = await Net.start(r.code); asking = false; scene = null; if (ticket.error) { said(ticket.error); render(); return nextPop(); } r = ticket.rival; tab.team = chosen;
    }
    if (!r) return; const team = (tab.team || []).map(zById).filter(z => z && z.away <= 0); if (!team.length) { G.sfx('error'); return U.toast({ msg: 'Pick at least one zombie', icon: 'staff', kind: 'bad' }); } if ((G.S.rivals[id] || {}).cd > 0) return;
    const info = team.map(z => ({ id: z.id, look: z.look, cls: z.cls, role: z.role, name: z.name, spd: z.spd, str: z.str, en: z.en, e: z.e, vigor: G.vigor(z), power: G.power(z) }));
    const teach = !r.friend && !G.S.stats.raids; G.raidStart(r, team); tab.team = []; U.close(); $('#raid').hidden = false; G.sfx('raid');
    const end = out => {
      $('#raid').hidden = true; scene = null; const res = G.raidEnd(r, team, out); if (ticket) Net.finish(ticket.id, out.win, out.stolen.reduce((a, d) => a + d.n, 0)); if (res.xp) G.addXP(res.xp);
      const loot = lootHtml(res.xp ? [...res.loot, { icon: 'xp', name: '+' + res.xp + ' XP' }] : res.loot);
      U.popup(res.win ? `<h1>RAID WON!</h1><p>${r.name} ${r.friend ? 'has been beaten. Expect revenge.' : 'will be finding bite marks for weeks.'}</p>${loot}${btn('pop', 'Feast!', 'green big')}` : `<h1 class="lose">${res.retreated ? 'RETREAT!' : 'DRIVEN OFF'}</h1><p>${res.retreated ? 'You got out with whatever you could carry.' : r.name + (r.friend ? ' was too well guarded.' : ' fought back with cutlery.') + ' Your raiders need time to recover.'}</p>${loot}${btn('pop', 'Regroup', 'purple big')}`); askLoot(); nextPop();
    };
    scene = {}; try { scene = DH.Raid.start($('#raidc'), { team: info, rival: r, teach, tomb: G.tomb, useTomb: G.useTomb }, end); } catch (e) { console.warn('raid', e); end({ win: false, retreated: true, cash: 0, eaten: 0, stolen: [], team: info.map(z => ({ id: z.id, e: z.e })) }); } // never leave the player stuck
  }

  /* ---------- tutorial ---------- */
  const tapTarget = (f, z = 60) => () => { const o = f(); if (!o) return null; const c = o.type && o.rot !== undefined ? G.center(o) : [o.x, o.y]; return R.toScreen(c[0], c[1], z); };
  const elT = s => () => { const e = $(s); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + 4]; };
  const stove = () => G.itemsOf('stove')[0];
  const steps = [
    { t: 'Welcome to <b>Dead Hungry</b>! I am Mortimer. I used to be the health inspector here. Then I ate the chicken.', b: 'Hello, Mortimer' },
    { t: 'People pay good money for bad food. <b>Tap the stove</b> to start cooking.', p: tapTarget(stove, 95), on: 'open:recipes' },
    { t: 'Brain Burgers are quick and cheap. <b>Cook some!</b>', p: elT('#panel .btn.green'), on: 'cook' },
    { t: 'I stay at the stove until it is done. When the bubble bounces, <b>tap the stove to plate it</b>, or let me do it.', p: () => { const s = stove(); return s.cook && s.cook.phase === 'ready' ? tapTarget(stove, 110)() : null; }, on: 'plated' },
    { t: 'Food waits on the <b>counter</b>. Customers wander in, sit down, and I serve them before their patience runs out.', on: 'served', p: () => null },
    { t: 'Cha-ching! Hearts show a <b>craving</b>: match it for 50% more pay. You can tap dirty plates to clean them yourself.', b: 'Got it' },
    { t: 'I cannot do this alone. <b>Tap a customer</b> and give them a career-ending bite.', p: tapTarget(() => G.customers.find(c => G.canInfect(c) && c.seat && c.state !== 'enter'), 95), on: 'infect' },
    { t: 'Welcome to the family! Now <b>more seats</b>. Open Build.', p: elT('#t-build'), on: 'open:build' },
    { t: 'Buy a <b>table</b> and place it on the green tile.', p: () => R.ghost ? elT('#ctl .ok')() : elT('#panel .card .btn.green')(), on: 'placed:table' },
    { t: 'And a <b>chair</b>. The arrow must point at a table, use Rotate if it does not.', p: () => R.ghost ? elT('#ctl .ok')() : elT('#panel .card .btn.green')(), on: 'placed:chair' },
    { t: 'You are a natural. Claim <b>objectives</b> on the left, keep us fed (hungry zombies go berserk!) and raid rivals from the <b>Map</b>.', b: 'Let\'s eat!' }
  ];
  function tutShow() {
    const S = G.S, e = $('#tut'); if (S.tut >= steps.length) { S.tut = 99; e.hidden = true; $('#hand').hidden = true; return; } const s = steps[S.tut]; e.hidden = false;
    e.innerHTML = `<img alt="" src="${face(G.S.staff[0])}"><div><p>${s.t}</p>${s.b ? btn('tut', s.b, 'green sm') : ''}<button class="skip" data-a="tutskip">Skip tutorial</button></div>`;
    if (s.on === 'open:build' && panel) U.close(); if (S.tut === 1 && stove().cook) { S.tut = 3; tutShow(); }
  }
  const tutNext = () => { G.S.tut++; tutShow(); };
  function emitTut(ev) {
    const S = G.S; if (!S || S.tut >= 90) return; const s = steps[S.tut]; if (!s) return;
    if (s.on === ev) return tutNext();
    if (S.tut === 2 && ev === 'close' && !stove().cook) { S.tut = 1; tutShow(); }
    if ((S.tut === 8 || S.tut === 9) && ev === 'close') U._re = setTimeout(() => { if (!panel && !R.ghost && [8, 9].includes(G.S.tut)) { tab.build = G.S.tut === 8 ? 'table' : 'chair'; U.open('build'); } }, 900);
  }
  G.on('plated', () => emitTut('plated')); G.on('served', () => emitTut('served'));
  // later, a new player's first raid: Mortimer points the way to the closest rival until they go or say no
  // it waits for two free zombies, since one alone nearly always loses
  let lessonAt = '', lessonN = -1;
  function raidLesson() {
    const S = G.S, h = $('#hand'), e = $('#tut'), r = D.rivals[0], at = !panel && !R.ghost ? 'home' : panel === 'map' && tab.map !== 'city' ? 'map' : panel === 'raid' && panelArg === r.id ? 'raid' : '';
    if (S.lesson || S.stats.raids || S.level < r.lvl || !at || popped || scene || S.staff.filter(z => z.away <= 0 && !z.rage).length < 2) { lessonAt = ''; h.hidden = e.hidden = true; return; }
    if (at !== lessonAt || e.hidden) { lessonAt = at; lessonN = -1; e.hidden = false; e.classList.toggle('top', at !== 'home'); e.innerHTML = `<img alt="" src="${face(S.staff[0])}"><div><p>${{ home: `${r.name} across the street is stealing our customers. <b>Open the Map</b> and let us steal their lunch.`, map: `There they are. <b>Tap ${r.name}</b>.`, raid: '<b>Pick your raiders</b>, as many as you can, then press RAID. I will explain the rest inside.' }[at]}</p><button class="skip" data-a="lessonskip">Not now</button></div>`; }
    let p = null; const n = (tab.team || []).length, sel = n > 1 ? '#panel .btn.red.big' : '#panel .tm:not(.on)'; if (at === 'map') { const c = $('#mapc'), b = c && c.getBoundingClientRect(), s = DH.MapArt.spots[r.id]; if (b) p = [b.left + s[0] * b.width, b.top + s[1] * b.height]; } else p = (at === 'home' ? elT('#t-map') : elT(sel))();
    if (at === 'raid' && p) { const b = $('#panel .pbody').getBoundingClientRect(); if (lessonN !== n) { lessonN = n; $(sel).scrollIntoView({ block: 'center' }); p = null; } else if (p[1] < b.top || p[1] > b.bottom - 20) p = null; }
    h.hidden = !p; if (p) h.style.transform = `translate(${p[0] - 28}px,${Math.max(0, p[1] - 62) + Math.sin(R.t * 6) * 7}px)`;
  }
  function tickTut() {
    const S = G.S, h = $('#hand'); if (S.tut >= 90) return raidLesson(); if (popped) { h.hidden = true; $('#tut').hidden = true; return; } if ($('#tut').hidden) tutShow(); const s = steps[S.tut]; const p = s && s.p && s.p(); h.hidden = !p; if (p) { h.style.transform = `translate(${p[0] - 28}px,${Math.max(0, p[1] - 62) + Math.sin(R.t * 6) * 7}px)`; }
    $('#tut').classList.toggle('top', !!panel || !!R.ghost); if (S.tut === 6 && (S.staff.length > 1 || S.cash < 50)) { S.tut = 7; tutShow(); }
    if (S.tut === 3 && !stove().cook && (S.stats.cooked || 0) > 0) { S.tut = 4; tutShow(); } if (S.tut === 4 && !G.customers.some(c => c.state === 'wait' || c.state === 'enter' || c.state === 'eat')) G.spawnT = Math.min(G.spawnT, .5);
  }

  /* ---------- boot + loop ---------- */
  let last = 0, hudT = 0, running = false, liveT = 0;
  function loop(now) {
    requestAnimationFrame(loop); const dt = Math.max(0, Math.min(.1, (now - last) / 1000 || 0)); last = now; if (!running) return title(now / 1000);
    const hold = paused || popped || scene || panel === 'map' || panel === 'raid' || panel === 'customer' && G.S.tut < 90;
    if (!hold) { let left = dt * G.S.set.speed; while (left > 0) { const s = Math.min(.05, left); G.update(s); left -= s; } }
    R.offT = panel === 'build' && !R.hang && (!R.ghost || R.ghost.direct) ? -Math.min(innerHeight * .24, 200) : 0; G.tickFx(dt); if (!scene) R.draw(dt); if (map && panel === 'map') map.draw();
    if ((hudT -= dt) <= 0) { hudT = .1; tickHud(); if (G.S.tut >= 90 && G.S.level >= D.chefLvl && !G.S.chef && !G.S.seen.chef && !panel && !popped && !scene && !R.ghost) { G.S.seen.chef = 1; U.popup(`<h1>Choose your chef</h1><p>Who are you in all this? Your chef cooks and serves next to your zombies. More chefs open up as you level.</p>${chefGrid(false)}${btn('pop', 'Later', 'purple')}`); } } tickTut();
    if ((liveT -= dt) <= 0) { liveT = .4; if (panel === 'trophy' && tab.trophy === 'review' && revKey() !== revSeen) render(); document.querySelectorAll('[data-live]').forEach(e => { const [k, id] = e.dataset.live.split(':'), z = zById(id); if (z) e.style.width = z[k] + '%'; }); if (panel === 'fridge' && fridgeKey() !== fridgeSeen || panel === 'recipes' && !panelArg && tab.recipes === 'cater' && caterKey() !== caterSeen) render(); if (panel === 'friends' && G.S.online && ordersKey() !== ordersSeen) Net.onchange(); if (panel === 'raid' && (G.S.rivals[panelArg] || {}).cd > 0) render(); if (panel === 'customer' && !G.canInfect(panelArg)) U.close(); if (panel === 'recipes' && panelArg && panelArg.cook) U.close(); }
    if (panel === 'map' || panel === 'raid') for (const k in G.S.rivals) if (G.S.rivals[k].cd > 0) G.S.rivals[k].cd -= dt;
  }
  function title(t) { const c = $('#titlec'); if (!c || $('#title').hidden) return; const w = innerWidth, h = innerHeight, d = Math.min(2, devicePixelRatio || 1); if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); DH.MapArt.drawTown(g, w, h, t); g.fillStyle = 'rgba(30,12,48,.62)'; g.fillRect(0, 0, w, h); const lw = Math.min(w * .92, 760), flat = w > h && h <= 520, lh = Math.min(h * (flat ? .4 : .46), 340); g.save(); g.translate(w / 2, h * (flat ? .23 : .31)); DH.Logo.draw(g, lw, lh, t); g.restore(); title.cast = title.cast || ['viking', 'granny', 'clown', 'pirate', 'punk', 'lucha'].map((k, i) => ({ look: C.randomLook(k, Math.random), skinTone: ['bruiser', 'shambler', 'gutbuster', 'embalmer', 'runner', 'star'][i], role: ['guard', 'serve', 'cook', 'clean', null, 'serve'][i], anim: ['guard', 'carry', 'cook', 'idle', 'cheer', 'idle'][i], carry: 'brainburger' })); const n = w < 620 ? 4 : 6, s = Math.min(1.9, h / 420, w / n / 95); title.cast.slice(0, n).forEach((q, i) => { g.save(); g.translate(w / 2 + (i - (n - 1) / 2) * Math.min(150, w / (n + .3)), h * .93); g.scale(s, s); C.draw(g, Object.assign({ zombie: true, dir: i < n / 2 ? 0 : 1, phase: t % 100, mood: 'happy' }, q), t + i); g.restore(); }); }
  let delArm = 0;
  const ago = t => { const m = Math.max(0, (Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? Math.floor(m) + 'm ago' : m < 1440 ? Math.floor(m / 60) + 'h ago' : Math.floor(m / 1440) + 'd ago'; };
  function slotPicker() {
    $('#startb').innerHTML = '<div class="slots">' + G.slots().map(s => `<div class="slot ${s.used ? '' : 'empty'}"><button class="slotgo" data-a="start:${s.n}"><small>Save ${s.n}</small>${s.used ? `<b>${s.name}</b><span>Level ${s.level}</span><span>${ic('cash', 20)}$${fmt(s.cash)}</span><span>${ic('staff', 20)}${s.staff}</span><small>${ago(s.last)}</small><em>Continue</em>` : `<b>Empty</b>${ic('plus', 40)}<em>New game</em>`}</button>${s.used ? `<button class="slotdel" data-a="del:${s.n}">${delArm === s.n ? 'Tap again to delete' : 'Delete'}</button>` : ''}</div>`).join('') + '</div>';
  }
  function start(slot) { if (running) return; G.load(slot); G.save(); DH.Audio && DH.Audio.init(); applySet(); $('#title').hidden = true; running = true; const move = G.offline && G.offline.stars; if (move) { const e = $('#h-rep'); e.classList.add(move > 0 ? 'up' : 'down'); setTimeout(() => e.classList.remove('up', 'down'), 20000); } document.body.classList.add('play'); G.sfx('zombie'); R.fit(); tutShow(); if (G.offline) { const o = G.offline; const why = o.sold ? `Your zombies sold ${fmt(o.sold)} dishes${o.left ? '.' : ' and ran out of food.'} They work much slower without you.` : o.cash ? 'Your zombies kept working, just much slower without you.' : !o.open ? 'The restaurant was closed, so nothing was sold.' : o.bad ? 'The food on the counters had gone bad, so nothing was sold.' : 'The counters were empty, so nothing was sold. Leave food out next time.'; U.popup(`<h1>Welcome back!</h1><p>You were gone ${o.mins} minutes. ${why}</p>${o.stars ? `<p class="move ${o.stars > 0 ? 'up' : 'down'}">${ic('star', 30)} ${o.stars > 0 ? 'Fed guests talk. Your rating went up' : 'Hungry guests complained. Your rating went down'} ${Math.max(.1, Math.abs(o.stars)).toFixed(1)}</p>` : ''}${o.cash ? lootHtml([{ icon: 'cash', name: '$' + fmt(o.cash) }]) : ''}${btn('pop', 'Good zombies', 'green big')}`); G.offline = null; } askLoot(); Net.sync().then(() => { greeted = true; }); }
  U.boot = () => {
    R.init($('#game')); hud(); slotPicker(); $('#hand').innerHTML = ic('hand', 60); 
    window.addEventListener('beforeunload', G.save); document.addEventListener('visibilitychange', () => { if (document.hidden && running) G.save(); }); requestAnimationFrame(loop);
  };
  U._ = { act, state: () => ({ panel, paused, popped, scene: !!scene }) };
  return U;
})();
DH.UI.boot();
