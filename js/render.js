/* DEAD HUNGRY - isometric renderer, camera and pointer input. */
window.DH = window.DH || {};
DH.Render = (() => {
  const G = DH.Game, D = DH.Data, F = DH.Furn, C = DH.Chars, I = DH.Icons, OUT = '#17130f', FONT = '"Segoe UI Black","Arial Black",Impact,sans-serif';
  const R = { cam: { x: 0, y: 0, z: 1 }, ghost: null, sel: null, hover: null, build: false, off: 0, offT: 0, t: 0, onTap: null, pointer: null };
  let cv, ctx, vw = 0, vh = 0, dpr = 1, bg = null, bgInfo = null, edge = ['#5b8c30', '#5b8c30'], lastErr = 0;
  const P = R.P = (x, y, z = 0) => [(x - y) * 48, (x + y) * 24 - z];
  const toScreen = R.toScreen = (x, y, z = 0) => { const [a, b] = P(x, y, z); return [(a - R.cam.x) * R.cam.z + vw / 2, (b - R.cam.y) * R.cam.z + vh / 2 + R.off]; };
  const toWorld = (sx, sy) => { const a = (sx - vw / 2) / R.cam.z + R.cam.x, b = (sy - R.off - vh / 2) / R.cam.z + R.cam.y; return [a, b]; };
  const toTile = R.toTile = (sx, sy) => { const [a, b] = toWorld(sx, sy); return [(b / 24 + a / 48) / 2, (b / 24 - a / 48) / 2]; };
  const guard = f => { try { f(); } catch (e) { if (performance.now() - lastErr > 3000) { lastErr = performance.now(); console.warn('draw', e); } } };

  R.fit = () => {
    if (!G.S) return; // no save picked yet
    const w = G.W(), h = G.H(), z = Math.min((vw - 20) / ((w + h) * 48 + 60), (vh - 150) / ((w + h) * 24 + 150));
    R.cam.z = Math.max(.45, Math.min(1.7, z)); const [a, b] = P(w / 2, h / 2); R.cam.x = a + 10; R.cam.y = b - 48;
  };
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1); vw = window.innerWidth; vh = window.innerHeight; cv.width = vw * dpr; cv.height = vh * dpr; cv.style.width = vw + 'px'; cv.style.height = vh + 'px';
  }
  // slide up to the back walls, so there is something to hang on
  R.showWalls = () => { R.fit(); if (R.cam.z < .8) { R.cam.z = .8; R.cam.x = 60; } /* small screens: big enough for a finger */ R.cam.y = -130 + (vh / 2 - Math.min(150, vh * .3)) / R.cam.z; clampCam(); };
  function clampCam() {
    const w = G.W(), h = G.H(), [a, b] = P(w / 2, h / 2), c = R.cam; c.x = Math.max(a - (w + h) * 34, Math.min(a + (w + h) * 34, c.x)); c.y = Math.max(b - (w + h) * 20, Math.min(b + (w + h) * 20, c.y));
  }

  /* cached layers */
  function drawBg() {
    const w = G.W(), h = G.H(), S = G.S, sc = Math.min(1.6, dpr * 1.25);
    const x0 = -(h + 11) * 48, x1 = (w + 13) * 48, y0 = -11 * 24 - 200, y1 = (w + h + 13) * 24;
    bg = document.createElement('canvas'); bg.width = (x1 - x0) * sc; bg.height = (y1 - y0) * sc; const g = bg.getContext('2d'); g.scale(sc, sc); g.translate(-x0, -y0);
    guard(() => { g.save(); F.drawGround(g, w, h, G.doorY); g.restore(); });
    guard(() => { g.save(); F.drawRoom(g, w, h, S.floor, S.wall, G.doorY, S.window, S.hung); g.restore(); });
    bgInfo = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; G.bgDirty = false;
  }
  const sprites = new Map(), SC = 2;
  // cut the empty space off a furniture picture, as every pixel of it costs time to draw. Adds its box: x, y, w, h around the feet
  function trim(s) {
    const t = document.createElement('canvas'), W = t.width = 110, H = t.height = 120, q = t.getContext('2d', { willReadFrequently: true }); q.drawImage(s, 0, 0, W, H);
    const d = q.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = 0, y1 = 0; for (let y = 0, i = 3; y < H; y++) for (let x = 0; x < W; x++, i += 4) if (d[i]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (x1 < x0) { x0 = y0 = x1 = y1 = 0; } x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); const w = Math.min(W, x1 + 2) - x0, h = Math.min(H, y1 + 2) - y0, c = document.createElement('canvas'), k = 2 * SC;
    c.width = w * k; c.height = h * k; c.getContext('2d').drawImage(s, -x0 * k, -y0 * k); s.width = s.height = 0; c.box = [x0 * 2 - 110, y0 * 2 - 170, w * 2, h * 2]; return c;
  }
  const sprite = R.sprite = (type, rot, front) => {
    const k = type + rot + (front ? 'f' : ''); let s = sprites.get(k);
    if (!s) { s = document.createElement('canvas'); s.width = 220 * SC; s.height = 240 * SC; const g = s.getContext('2d'); g.scale(SC, SC); g.translate(110, 170); guard(() => front ? F.drawChairFront && F.drawChairFront(g, type, rot) : F.draw(g, type, rot)); sprites.set(k, s = trim(s)); }
    return s;
  };
  const drawSprite = (type, rot, x, y, front, g = ctx) => { const s = sprite(type, rot, front), b = s.box; g.drawImage(s, x + b[0], y + b[1], b[2], b[3]); };
  /* a crowd is far too many lines to draw from scratch 60 times a second. So each person and each moving piece keeps a picture
     of itself, redrawn about 20 (people) or 12 (furniture) times a second, twice that in a quiet cafe. It still glides every frame. */
  const pics = new Map(); let pace = 1, lag = 1 / 60, sweepT = 0; // pace: stretches the time between redraws. lag: how long a frame takes lately
  // o: whose picture. key: redraw at once when this changes. box: x, y, w, h around the feet. paint(g): draws it at 0, 0
  function still(o, key, gap, box, paint) {
    const m = ctx.getTransform(), s = m.a, l = m.e + box[0] * s, t = m.f + box[1] * s; if (l > cv.width || t > cv.height || l + box[2] * s < 0 || t + box[3] * s < 0) return; // out of sight
    let p = pics.get(o); if (!p) pics.set(o, p = { c: document.createElement('canvas'), next: 0 });
    if (p.key !== key || p.next <= R.t) {
      const r = Math.min(3, s), c = p.c, w = Math.ceil(box[2] * r) + 1, h = Math.ceil(box[3] * r) + 1; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
      const g = c.getContext('2d', { willReadFrequently: true }); /* small and redrawn a lot: quicker off the graphics chip */ g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); p.x = Math.round(-box[0] * r); p.y = Math.round(-box[1] * r); g.setTransform(r, 0, 0, r, p.x, p.y); paint(g);
      p.r = r; p.key = key; p.next = R.t + gap * pace * (.75 + Math.random() * .5); // spread out, so they do not all redraw in the same frame
    }
    p.used = R.t; const k = s / p.r; ctx.save(); ctx.setTransform(k, 0, 0, k, Math.round(m.e - p.x * k), Math.round(m.f - p.y * k)); ctx.drawImage(p.c, 0, 0); ctx.restore(); // whole pixels keep it sharp
  }
  const room = b => { const x = Math.min(b[0], -52), y = Math.min(b[1], -134); return [x, y, Math.max(b[0] + b[2], 52) - x, Math.max(b[1] + b[3], 24) - y]; }; // the piece and its smoke, sparks and glow
  // let go of the pictures of whoever left. Phones only give the memory back once a canvas is emptied
  const sweep = () => { sweepT = R.t + 2; pics.forEach((p, o) => { if (p.used === undefined || p.used < R.t - 1.5) { p.c.width = p.c.height = 0; pics.delete(o); } }); };
  const iconCache = new Map();
  function icon(id, x, y, size) {
    const k = id; let s = iconCache.get(k); if (!s) { s = document.createElement('canvas'); s.width = s.height = 128; const g = s.getContext('2d'); g.translate(64, 64); guard(() => I.draw(g, id, 120, 0)); iconCache.set(k, s); }
    ctx.drawImage(s, x - size / 2, y - size / 2, size, size);
  }
  R.icon = icon;
  function text(s, x, y, size, fill, w = 4) { ctx.font = size + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = w; ctx.strokeStyle = OUT; ctx.strokeText(s, x, y); ctx.fillStyle = fill; ctx.fillText(s, x, y); }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
  function bar(x, y, w, h, v, col) { v = Math.max(0, Math.min(1, v)); ctx.fillStyle = OUT; rr(x - w / 2 - 2, y - 2, w + 4, h + 4, (h + 4) / 2); ctx.fill(); ctx.fillStyle = '#57406b'; rr(x - w / 2, y, w, h, h / 2); ctx.fill(); if (v > .02) { ctx.fillStyle = col; rr(x - w / 2, y, Math.max(h, w * v), h, h / 2); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.35)'; rr(x - w / 2 + 2, y + 1, Math.max(1, w * v - 4), h * .35, h * .18); ctx.fill(); } }
  function bubble(x, y, r, col = '#fffbe9') { ctx.fillStyle = col; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, r, Math.PI * .62, Math.PI * 2.38); ctx.lineTo(x, y + r + 8); ctx.closePath(); ctx.fill(); ctx.stroke(); }

  function drawActor(a) {
    const [x, y] = P(a.x, a.y), z = a.kind === 'staff', S = G.S, live = a.me && !D.chefs[a.av].cls; let up = 0;
    if (z && a.inBed) up = 24;
    ctx.save(); ctx.translate(x, y - up);
    if (R.hover === a || (R.selActor === a)) { ctx.save(); ctx.scale(1, .5); ctx.beginPath(); ctx.arc(0, 0, 30, 0, 7); ctx.fillStyle = z ? 'rgba(150,255,90,.45)' : 'rgba(255,220,90,.45)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = z ? '#b9ff6a' : '#ffe27a'; ctx.stroke(); ctx.restore(); }
    if (a.prime && !z) { ctx.save(); ctx.scale(1, .5); ctx.rotate(R.t); ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 3; ctx.setLineDash([9, 8]); ctx.beginPath(); ctx.arc(0, 0, 28, 0, 7); ctx.stroke(); ctx.restore(); }
    if (a.hurt > 0) ctx.translate(Math.sin(R.t * 60) * 3, 0);
    const o = { look: a.look, zombie: z && !live, dir: a.dir, anim: a.anim, phase: a.at, mood: a.mood || (z && a.e < 20 ? 'ok' : 'happy'), carry: a.carry || null, role: a.me ? 'cook' : z ? a.role : null, skinTone: a.me ? D.chefs[a.av].cls : a.cls, infect: a.inf };
    guard(() => still(a, [z, a.av, o.dir, o.anim, o.mood, o.carry, o.role, o.skinTone] + '', /^(sit|sleep|doze|rest|idle|guard)$/.test(o.anim) ? .08 : .05, o.anim === 'sleep' ? [-116, -80, 232, 126] : [-92, -158, 184, 172], g => C.draw(g, o, R.t)));
    ctx.restore();
  }
  function drawOver(a) { // bubbles + bars above heads, drawn after all sprites
    const [x, y0] = P(a.x, a.y), z = a.kind === 'staff', y = y0 - (a.inBed ? 0 : DH.Chars.lift(a.look, a.me ? 'cook' : a.role)); // clear of tall hats and hair
    if (a.kind === 'customer' && a.state === 'wait') {
      const by = y - 130 + Math.sin(R.t * 3 + a.id) * 2, hot = a.pat < .3;
      bubble(x + 20, by, 17, hot && Math.sin(R.t * 12) > 0 ? '#ffb1a0' : '#fffbe9'); icon(a.crave || 'role_serve', x + 20, by, 27); if (a.crave) icon('heart', x + 34, by - 13, 13);
      bar(x, y - 105, 34, 6, a.pat, a.pat > .55 ? '#7fe04a' : a.pat > .28 ? '#ffc23a' : '#ff5a4a');
    }
    if (a.kind === 'customer' && a.state === 'dash') icon('warning', x, y - 120 + Math.sin(R.t * 9) * 4, 30);
    if (a.kind === 'hunter' && a.state !== 'out') bar(x, y - 110, 44, 7, a.hp / a.maxhp, '#ff5a4a');
    if (a.me) { ctx.save(); ctx.translate(x, y - 116 + Math.sin(R.t * 2.5) * 2); ctx.beginPath(); ctx.moveTo(-8, -6); ctx.lineTo(8, -6); ctx.lineTo(0, 5); ctx.closePath(); ctx.fillStyle = '#ffe14a'; ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = OUT; ctx.stroke(); ctx.fill(); ctx.restore(); } // this one is you
    if (z) {
      const zz = R.cam.z > .62;
      if (a.anim === 'doze') { ctx.save(); ctx.translate(x + 22, y - 125 + Math.sin(R.t * 1.5 + a.id) * 1.5); ctx.fillStyle = '#f4fbff'; ctx.strokeStyle = OUT; ctx.lineWidth = 2; rr(-17, -10, 34, 20, 3); ctx.fill(); ctx.stroke(); text('Zzz', 0, 1, 13, '#3f86a8', 0.01); ctx.restore(); }
      if (a.rage) icon('drumstick', x, y - 122 + Math.sin(R.t * 9) * 4, 32);
      else if (a.prog > 0) bar(x, y - 115, 34, 6, a.prog, '#6fe3ff');
      else if (a.hunger > 78) icon('drumstick', x + 16, y - 120 + Math.sin(R.t * 4) * 2, 20);
      if (R.sel === null && zz && (a.e < 35 || (a.task && a.task.name === 'rest'))) bar(x, y - (a.inBed ? 86 : 105), 30, 5, a.e / 100, a.e < 20 ? '#ff7a5a' : '#ffe14a');
      if (R.hover === a || R.selActor === a) text(a.name, x, y - 128, 13, '#d8ff9a');
    } else if (R.hover === a && a.name) text(a.name, x - 10, y - 120, 12, '#fff1c9');
  }
  function drawItem(i) {
    const [cx, cy] = G.center(i), [x, y] = P(cx, cy), d = G.def(i); if (R.ghost && R.ghost.item === i) return;
    if (F.hasDynamic && F.hasDynamic(i.type)) {
      const paused = !!(i.cook && i.cook.phase === 'cook'), active = paused && !!(D.recipes[i.cook.r].slow || G.cookAt(i));
      ctx.save(); ctx.translate(x, y); guard(() => still(i, [i.type, i.rot, active, paused] + '', .08, room(sprite(i.type, i.rot).box), g => { drawSprite(i.type, i.rot, 0, 0, false, g); F.drawDynamic(g, i.type, i.rot, R.t + i.id, { active, paused, on: true }); })); ctx.restore();
    } else drawSprite(i.type, i.rot, x, y);
    if (i.dish) { icon(i.dish.bad ? 'spoiled' : i.dish.r, x, y - 52, 44); }
    if (i.cook && i.cook.phase !== 'cook') icon(i.cook.phase === 'spoiled' ? 'spoiled' : i.cook.r, x, y - 54, i.cook.phase === 'prep' ? 28 : 40);
    if (d.cat === 'table') G.VEC.forEach((v, r) => { const c = G.itemAt(i.x - v[0], i.y - v[1], 'chair'); if (c && c.rot === r && (c.food || c.dirty)) { const [px, py] = P(cx - v[0] * .22, cy - v[1] * .22, 38); icon(c.food || 'dirty_plate', px, py, 30); } });
  }
  function itemOver(i) {
    const [cx, cy] = G.center(i), [x, y] = P(cx, cy), c = i.cook;
    if (c) {
      if (c.phase === 'cook') { const idle = !i.claim && !D.recipes[c.r].slow; bar(x, y - 96, 52, 9, c.t / c.dur, idle ? '#a9a2b5' : '#ff9a2e'); icon(c.r, x - 34, y - 92, 24); if (idle) { const by = y - 128 + Math.sin(R.t * 3) * 3; bubble(x, by, 15); icon('role_cook', x, by, 22); } const s = Math.ceil(c.dur - c.t); text(s > 5940 ? Math.ceil(s / 3600) + 'h' : s > 99 ? Math.ceil(s / 60) + 'm' : s + 's', x + 2, y - 107, 11, '#fff'); }
      else { const b = Math.abs(Math.sin(R.t * 4)) * 7, by = y - 108 - (c.phase === 'ready' ? b : 0); bubble(x, by, 20, c.phase === 'spoiled' ? '#c9e79a' : c.phase === 'ready' ? '#fff3a8' : '#fffbe9'); icon(c.phase === 'ready' ? c.r : c.phase === 'spoiled' ? 'trash' : 'clock', x, by, 30); if (c.phase === 'ready') icon(G.findCounter(c.r, c.v) ? 'check' : 'warning', x + 15, by - 13, 18); }
    } else if (G.def(i).gift && !R.build && G.giftReady()) { const by = y - 126 + Math.sin(R.t * 3) * 4; bubble(x, by, 19, '#fff3a8'); icon('gift', x, by, 28);
    } else if (!R.build && G.def(i).income && i.till >= G.tillMax(i) * .2) { const full = i.till >= G.tillMax(i), by = y - 118 + Math.sin(R.t * (full ? 6 : 2.5) + i.id) * 3; bubble(x, by, full ? 18 : 14, full ? '#fff3a8' : '#fffbe9'); icon('cash', x, by, full ? 27 : 20);
    } else if (G.def(i).cat === 'stove' && !R.build) { const by = y - 92 + Math.sin(R.t * 2.5 + i.id) * 3; bubble(x, by, 15); icon('plus', x, by, 20); }
    if (i.dish) { const low = i.dish.t / i.dish.max; if (i.dish.bad) { bubble(x, y - 98, 16, '#c9e79a'); icon('trash', x, y - 98, 22); } else { text('' + i.dish.n, x + 15, y - 38, 14, '#fff'); if (i.dish.v) text(D.versions[i.dish.v].name, x, y - 24, 11, D.versions[i.dish.v].color); if (low < .4) bar(x, y - 80, 34, 5, low / .4, '#9bd14a'); } }
  }
  function tileDiamond(x, y, w = 1, h = 1) { const a = P(x, y), b = P(x + w, y), c = P(x + w, y + h), d = P(x, y + h); ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.lineTo(...c); ctx.lineTo(...d); ctx.closePath(); }

  R.draw = dt => {
    R.t += dt; const S = G.S; if (!S) return; if (vw !== innerWidth || vh !== innerHeight) { resize(); R.fit(); } /* a turning phone can report its old size when 'resize' fires */ if (G.bgDirty || !bg) drawBg();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = edge[0]; ctx.fillRect(0, 0, vw, vh / 2); ctx.fillStyle = edge[1]; ctx.fillRect(0, vh / 2, vw, vh / 2);
    const sh = G.shake > 0 ? G.shake * 14 : 0; R.off += (R.offT - R.off) * Math.min(1, dt * 9); ctx.translate(vw / 2 + Math.sin(R.t * 71) * sh, vh / 2 + R.off + Math.cos(R.t * 63) * sh); ctx.scale(R.cam.z, R.cam.z); ctx.translate(-R.cam.x, -R.cam.y);
    ctx.drawImage(bg, bgInfo.x, bgInfo.y, bgInfo.w, bgInfo.h);
    guard(() => still('sign', S.name + G.H(), .08, [-G.H() * 24 - 126, G.H() * 12 - 194, 252, 200], g => F.drawSign(g, G.W(), G.H(), R.t, true)));
    if (R.build) { ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(190,255,120,.45)'; ctx.beginPath(); for (let i = 0; i <= G.W(); i++) { ctx.moveTo(...P(i, 0)); ctx.lineTo(...P(i, G.H())); } for (let i = 0; i <= G.H(); i++) { ctx.moveTo(...P(0, i)); ctx.lineTo(...P(G.W(), i)); } ctx.stroke(); }
    if (R.hang || R.spot) slots().forEach(q => { if (!R.hang && R.spot.k !== q.k) return; ctx.beginPath(); [[-31, -122], [31, -122], [31, -48], [-31, -48]].forEach(p => ctx.lineTo(...onWall(q, q.x + p[0], p[1]))); ctx.closePath(); ctx.fillStyle = 'rgba(255,225,74,' + (.12 + .08 * Math.sin(R.t * 5)) + ')'; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = '#ffe14a'; ctx.setLineDash([9, 6]); ctx.lineDashOffset = -R.t * 26; ctx.stroke(); ctx.setLineDash([]); });
    S.items.forEach(i => { if (G.def(i).flat) drawItem(i); });
    S.messes.forEach(m => { const [x, y] = P(m.x + .5, m.y + .5); ctx.save(); ctx.translate(x, y); ctx.scale(1, .5); ctx.fillStyle = 'rgba(42,22,51,.55)'; blob(m.id, 19); ctx.fillStyle = m.id % 2 ? '#8fcf3f' : '#c9713f'; blob(m.id, 16.5); ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.ellipse(-5, -6, 5, 3, -.5, 0, 7); ctx.fill(); ctx.restore(); });
    // depth sorted entities
    const L = [];
    S.items.forEach(i => { if (G.def(i).flat) return; const [a, b] = G.center(i); L.push({ d: a + b, i }); if (G.def(i).cat === 'chair' && i.rot >= 2 && i.user) L.push({ d: a + b + .03, f: i }); });
    [...G.crew().filter(z => z.away <= 0), ...G.customers, ...G.hunters, ...G.walkers].forEach(a => L.push({ d: a.x + a.y + .02 + (a.x >= G.W() ? .3 : 0), a }));
    [0, 1].forEach(k => L.push({ d: G.W() + G.doorY + k, p: k + 1 }));
    L.push({ d: G.W() + G.doorY + 1.01, sign: 1 });
    lag += (Math.min(dt, .1) - lag) * .05; pace = Math.max(.5, Math.min(1, pics.size / 30)) * Math.max(1, Math.min(2, lag * 50)); if (R.t > sweepT) sweep(); // a slow phone redraws less often
    L.sort((p, q) => p.d - q.d);
    L.forEach(e => { if (e.sign) { const [x, y] = P(G.W(), G.doorY + .5); ctx.save(); ctx.translate(x, y); guard(() => F.drawOpenSign(ctx, S.open, R.t)); ctx.restore(); } else if (e.i) drawItem(e.i); else if (e.a) drawActor(e.a); else if (e.f) { const [x, y] = P(...G.center(e.f)); drawSprite(e.f.type, e.f.rot, x, y, true); } else { const [x, y] = P(G.W(), G.doorY + e.p - 1); ctx.save(); ctx.translate(x, y); guard(() => F.drawDoorPost(ctx, e.p - 1, R.t)); ctx.restore(); } });
    if (R.sel && S.items.includes(R.sel)) { const s = R.sel, [w, h] = G.foot(s.type, s.rot); tileDiamond(s.x, s.y, w, h); ctx.lineWidth = 4; ctx.strokeStyle = '#ffe14a'; ctx.setLineDash([10, 6]); ctx.lineDashOffset = -R.t * 30; ctx.stroke(); ctx.setLineDash([]); }
    if (R.ghost) {
      const g = R.ghost, [w, h] = G.foot(g.type, g.rot), key = [g.x, g.y, g.rot, G.rev] + ''; if (g.key !== key) { g.key = key; g.why = G.canPlace(g.type, g.x, g.y, g.rot, g.item); } const why = g.why, gl = Math.min(1, dt * 22); g.dx = g.dx === undefined ? g.x + w / 2 : g.dx + (g.x + w / 2 - g.dx) * gl; g.dy = g.dy === undefined ? g.y + h / 2 : g.dy + (g.y + h / 2 - g.dy) * gl; tileDiamond(g.x, g.y, w, h); ctx.fillStyle = why ? 'rgba(255,70,60,.5)' : 'rgba(130,255,90,.5)'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = why ? '#ff5a4a' : '#b9ff6a'; ctx.stroke();
      const [x, y] = P(g.dx, g.dy); ctx.globalAlpha = .85; drawSprite(g.type, g.rot, x, y - 5 - Math.sin(R.t * 5) * 3); ctx.globalAlpha = 1;
      const cat = D.furniture[g.type].cat; if (cat === 'chair') { const v = G.VEC[g.rot], ok = G.itemAt(g.x + v[0], g.y + v[1], 'table'), a = P(g.x + .5 + v[0] * .6, g.y + .5 + v[1] * .6), b = P(g.x + .5 + v[0] * 1.1, g.y + .5 + v[1] * 1.1); ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.strokeStyle = ok ? '#b9ff6a' : '#ffc23a'; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); ctx.beginPath(); ctx.arc(b[0], b[1], 7, 0, 7); ctx.fillStyle = ctx.strokeStyle; ctx.fill(); }
      if (why) text(why, x, y - 118, 14, '#ff9a8a');
    }
    // overlays
    if (!R.build) { S.items.forEach(itemOver); }
    [...G.customers, ...G.crew().filter(z => z.away <= 0), ...G.hunters].forEach(drawOver);
    G.fx.forEach(f => {
      const k = f.t / f.life, [x, y] = P(f.x, f.y, f.z);
      if (f.k === 'text') { const e = Math.min(1, f.t * 6), yy = y - k * 38; ctx.globalAlpha = k > .7 ? (1 - k) / .3 : 1; text(f.text, x + (f.icon ? 10 : 0), yy, 15 * (.6 + .4 * e) + (e < 1 ? 4 * e : 0), f.color || '#fff'); if (f.icon) { const w = ctx.measureText(f.text).width; icon(f.icon, x - w / 2 - 4, yy, 20); } ctx.globalAlpha = 1; }
      else { ctx.globalAlpha = (1 - k) * .85; ctx.fillStyle = f.color; ctx.beginPath(); ctx.arc(x + f.vx * f.t, y - f.vz * f.t, f.r * (1 + k * .6), 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    });
    // coins fly to the HUD in screen space
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); const el = R.cashEl && R.cashEl.getBoundingClientRect(); const tx = el ? el.left + 18 : 200, ty = el ? el.top + 18 : 20;
    G.coins.forEach(c => { c.t += dt; const [sx, sy] = toScreen(c.x, c.y, 60); for (let i = 0; i < c.n; i++) { const k = Math.max(0, Math.min(1, (c.t - i * .07) / .75)); if (k >= 1) continue; const e = k * k, bx = sx + (tx - sx) * e + Math.sin(i * 2.4) * 34 * (1 - k) * k * 4, by = sy + (ty - sy) * e - 60 * Math.sin(k * Math.PI) * (1 - k); icon('coin', bx, by, 22); } if (c.t > 1.4) c.gone = true; });
    if (G.coins.some(c => c.gone)) { G.coins = G.coins.filter(c => !c.gone); R.onCoin && R.onCoin(); }
  };
  function blob(seed, r) { ctx.beginPath(); for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI * 2, q = r * (1 + .28 * Math.sin(seed * 3 + (i % 10) * 2.3)); const x = Math.cos(a) * q, y = Math.sin(a) * q; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.fill(); }

  /* picking */
  // the place on a wall at this point of the screen. R.hang: the design being hung, R.spot: the place that was picked
  const slots = () => F.wallSlots(G.W(), G.H()), onWall = (q, x, y) => q.side === 'l' ? [x - G.H() * 48, G.H() * 24 - x / 2 + y] : [x, x / 2 + y];
  const wallAt = (wx, wy) => slots().find(q => { const x = q.side === 'l' ? wx + G.H() * 48 : wx, y = wy - onWall(q, x, 0)[1]; return Math.abs(x - q.x) < 34 && y > -128 && y < -42; });
  const pick = R.pick = (sx, sy) => {
    const [wx, wy] = toWorld(sx, sy), S = G.S, out = []; if (R.hang) return { wall: wallAt(wx, wy) };
    if (!R.build) [...G.crew().filter(z => z.away <= 0), ...G.customers, ...G.hunters].forEach(a => { const [x, y] = P(a.x, a.y), h = a.inBed ? 24 : 0; if (Math.abs(wx - x) < 22 && wy > y - 98 - h - DH.Chars.lift(a.look, a.me ? 'cook' : a.role) && wy < y + 8) out.push({ d: a.x + a.y + (a.kind === 'hunter' || a.state === 'dash' || a.rage ? 9 : .4), a }); });
    const [tx, ty] = toTile(sx, sy), fx = Math.floor(tx), fy = Math.floor(ty);
    if (!R.build) S.items.forEach(i => { if (!i.cook && !i.dish && !i.till && G.def(i).cat !== 'stove') return; const [x, y] = P(...G.center(i)); if (Math.abs(wx - x) < 27 && wy > y - 128 && wy < y + 12) out.push({ d: G.center(i)[0] + G.center(i)[1], i }); });
    if (out.length) { out.sort((p, q) => q.d - p.d); return out[0].a ? { actor: out[0].a } : { item: out[0].i }; }
    const m = S.messes.find(m => m.x === fx && m.y === fy); if (m && !R.build) return { mess: m };
    const hit = l => l.map(i => { const [w, h] = G.foot(i.type, i.rot), [cx, cy] = G.center(i), [x, y] = P(cx, cy); const on = tx >= i.x && ty >= i.y && tx < i.x + w && ty < i.y + h; const tall = Math.abs(wx - x) < 30 && wy > y - 66 && wy < y + 18; return on || tall ? { i, s: (on ? 3 : 0) + (cx + cy) * .5 } : null; }).filter(Boolean).sort((a, b) => b.s - a.s)[0];
    const it = hit(S.items.filter(i => !G.def(i).flat)) || S.items.filter(i => G.def(i).flat && i.x === fx && i.y === fy).map(i => ({ i }))[0];
    return { item: it && it.i, tile: [fx, fy], wall: R.build && !it ? wallAt(wx, wy) : null };
  };

  R.init = canvas => {
    cv = canvas; ctx = cv.getContext('2d'); resize();
    const ps = new Map(); let moved = 0, start = null, pinch = 0, dragGhost = false, grab = null, off = null;
    cv.addEventListener('pointerdown', e => {
      try { cv.setPointerCapture(e.pointerId); } catch (_) { /* synthetic events */ } ps.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; start = [e.clientX, e.clientY];
      if (ps.size === 2) { const [a, b] = [...ps.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); }
      if (R.ghost) { const g = R.ghost, [w, h] = G.foot(g.type, g.rot), [x, y] = toScreen(g.x + w / 2, g.y + h / 2, 20); dragGhost = Math.hypot(e.clientX - x, e.clientY - y) < Math.max(44, 66 * R.cam.z); if (dragGhost) holdAt(g, e.clientX, e.clientY); } else dragGhost = false;
      grab = R.build && !R.ghost && ps.size === 1 ? pick(e.clientX, e.clientY).item || null : null;
    });
    // remember where the piece was grabbed, so it does not jump under the finger
    const holdAt = (o, cx, cy) => { const [tx, ty] = toTile(cx, cy); off = [o.x - tx, o.y - ty]; };
    const dragTo = (cx, cy) => { const g = R.ghost, [w, h] = G.foot(g.type, g.rot), [tx, ty] = toTile(cx, cy); g.x = Math.max(0, Math.min(G.W() - w, Math.round(tx + off[0]))); g.y = Math.max(0, Math.min(G.H() - h, Math.round(ty + off[1]))); };
    const moveGhost = (cx, cy) => { const g = R.ghost, [w, h] = G.foot(g.type, g.rot), [tx, ty] = toTile(cx, cy); g.x = Math.max(0, Math.min(G.W() - w, Math.floor(tx - (w - 1) / 2))); g.y = Math.max(0, Math.min(G.H() - h, Math.floor(ty - (h - 1) / 2))); };
    cv.addEventListener('pointermove', e => {
      const p = ps.get(e.pointerId);
      if (!p) { if (e.pointerType === 'mouse') { const k = pick(e.clientX, e.clientY); R.hover = k.actor || null; cv.style.cursor = k.actor || k.mess || k.wall || (k.item && (R.build || k.item.cook || k.item.dish || k.item.dirty || k.item.till || G.def(k.item).cat === 'stove')) ? 'pointer' : 'grab'; if (R.ghost && !R.ghost.pinned) moveGhost(e.clientX, e.clientY); } return; }
      const dx = e.clientX - p[0], dy = e.clientY - p[1]; ps.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.hypot(dx, dy);
      if (ps.size === 2) { const [a, b] = [...ps.values()], n = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) R.zoom(n / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = n; return; }
      if (moved < 7) return;
      if (R.ghost && dragGhost) { R.ghost.pinned = true; dragTo(e.clientX, e.clientY); return; }
      if (grab && !R.ghost && R.onGrab) { const it = grab; grab = null; holdAt(it, start[0], start[1]); R.onGrab(it); if (R.ghost) { R.ghost.direct = dragGhost = true; dragTo(e.clientX, e.clientY); return; } }
      R.cam.x -= dx / R.cam.z; R.cam.y -= dy / R.cam.z; clampCam();
    });
    const up = e => { if (!ps.has(e.pointerId)) return; ps.delete(e.pointerId); grab = null; if (dragGhost && moved >= 7 && !ps.size && R.ghost && R.ghost.direct) { dragGhost = false; if (e.type === 'pointercancel') R.onDragCancel && R.onDragCancel(); else { dragTo(e.clientX, e.clientY); R.onDrop && R.onDrop(); } return; } if (e.type === 'pointerup' && moved < 7 && !ps.size) { if (R.ghost) { const g = R.ghost, ox = g.x, oy = g.y; moveGhost(e.clientX, e.clientY); g.pinned = true; if (e.pointerType === 'mouse' || (ox === g.x && oy === g.y)) R.onGhostTap && R.onGhostTap(); } else R.onTap && R.onTap(pick(e.clientX, e.clientY), e.clientX, e.clientY); } };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); R.zoom(Math.exp(-e.deltaY * .0012), e.clientX, e.clientY); }, { passive: false });
    cv.addEventListener('contextmenu', e => { e.preventDefault(); if (R.ghost) R.ghost.rot = (R.ghost.rot + 1) % 4; });
  };
  R.zoom = (f, sx = vw / 2, sy = vh / 2) => { const [a, b] = toWorld(sx, sy); R.cam.z = Math.max(.4, Math.min(2.4, R.cam.z * f)); R.cam.x = a - (sx - vw / 2) / R.cam.z; R.cam.y = b - (sy - R.off - vh / 2) / R.cam.z; clampCam(); };
  return R;
})();
