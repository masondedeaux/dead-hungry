/* Dead Hungry - character art. All figures are drawn facing +x and mirrored for dir 1/2. */
window.DH = window.DH || {};
(function () {
  'use strict';
  var OUT = '#2a1633', PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs;

  // ---------- colour helpers (cached) ----------
  var toneCache = {}, mixCache = {};
  function hex2(n) { n = n < 0 ? 0 : n > 255 ? 255 : Math.round(n); return (n < 16 ? '0' : '') + n.toString(16); }
  function mixHex(a, b, k) {
    var A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16);
    return '#' + hex2((A >> 16) + ((B >> 16) - (A >> 16)) * k) +
      hex2((A >> 8 & 255) + ((B >> 8 & 255) - (A >> 8 & 255)) * k) + hex2((A & 255) + ((B & 255) - (A & 255)) * k);
  }
  function tone(c) {
    if (typeof c !== 'string' || c.charAt(0) !== '#' || c.length !== 7) c = '#8a7f9c';
    return toneCache[c] || (toneCache[c] = { b: c, d: mixHex(c, '#3a1850', 0.3), l: mixHex(c, '#fff6d8', 0.38) });
  }
  function mixTone(a, b, k) {
    k = Math.round((k < 0 ? 0 : k > 1 ? 1 : k) * 12);
    var key = a + b + k;
    return mixCache[key] || (mixCache[key] = tone(mixHex(a, b, k / 12)));
  }

  // ---------- content tables ----------
  var SKINS = ['#ffd9b8', '#f7c49a', '#eab083', '#d6935f', '#b87445', '#94582f', '#6f3f24', '#ffcfc0'];
  var HAIRC = ['#2b1d2e', '#4a2c1d', '#7a4522', '#b5652a', '#e2a93b', '#f5d67a', '#c8402f', '#8d8794', '#3f6fd1', '#e25a9b', '#3aa07a'];
  var SHIRTS = ['#e8483f', '#f28c28', '#f6c62f', '#58b947', '#2fa7a0', '#3d7fe0', '#7a55d6', '#e25a9b', '#f4efe2', '#4b4f73'];
  var PANTS = ['#3c4f86', '#5a4a6e', '#7b5a3c', '#3f3a4d', '#5c7a48', '#a8804f', '#2f5d73'];
  var SHOES = ['#f4efe2', '#d8423c', '#3b2c3f', '#7a4522', '#3d7fe0', '#f6c62f'];
  var HAIRS = ['bald', 'mohawk', 'afro', 'bob', 'ponytail', 'quiff', 'buzz', 'long', 'bun', 'curly', 'messy', 'spiky', 'pigtails', 'mullet', 'sidepart'];
  var EYES = ['#4a2c1d', '#2f6fb0', '#3b8a4a', '#6a4a9c', '#2b1d2e'];
  // zombie classes: skin plus silhouette
  var ZC = {
    shambler: { c: '#8fc95a', sx: 1, sy: 1 },
    bruiser: { c: '#6d8a3e', sx: 1.2, sy: 1.06 },
    runner: { c: '#c3dc4a', sx: 0.9, sy: 1.02 },
    embalmer: { c: '#a9cfe2', sx: 0.96, sy: 1.04 },
    gutbuster: { c: '#b5b04a', sx: 1.28, sy: 1 },
    star: { c: '#b48be0', sx: 1, sy: 1.03 },
    skeleton: { c: '#f2ead6', sx: 0.95, sy: 1.03 },
    witch: { c: '#8fd05c', sx: 0.96, sy: 1.02 },
    werewolf: { c: '#957a66', sx: 1.12, sy: 1.04 },
    pumpkin: { c: '#6f9a3c', sx: 1.02, sy: 1.02 },
    frank: { c: '#9fb894', sx: 1.24, sy: 1.08 },
    wizard: { c: '#f7c49a', sx: 1, sy: 1.02 },
    dracula: { c: '#e9e4f2', sx: 0.98, sy: 1.06 }
  };

  var MON = {
    skeleton: { skin: '#f2ead6', hair: 'bald', hairColor: '#d8cfb8', shirt: '#332b48', pants: '#332b48', shoes: '#f2ead6', sleeve: 'none' },
    witch: { skin: '#8fd05c', hair: 'long', shirt: '#3b2a55', pants: '#2b2140', shoes: '#2a2036', sleeve: 'long', lash: true, eye: '#8a3fd0' },
    werewolf: { skin: '#957a66', hair: 'bald', hairColor: '#5e4a41', pants: '#4a5f8f', shoes: '#957a66', sleeve: 'short', shorts: true, eye: '#f2b01e', lash: false },
    pumpkin: { skin: '#6f9a3c', hair: 'bald', hairColor: '#2f5a2c', shirt: '#2f5a34', pants: '#263f2a', shoes: '#4a3526', sleeve: 'long' },
    frank: { skin: '#9fb894', hair: 'buzz', hairColor: '#221a28', shirt: '#3a3548', pants: '#2e2b3a', shoes: '#221a28', sleeve: 'long', lash: false, build: 1.04, eye: '#4a2c1d' },
    wizard: { skin: '#f7c49a', hair: 'long', hairColor: '#f4f1fa', shirt: '#2f55c4', pants: '#26408f', shoes: '#7a4522', sleeve: 'long', lash: false, eye: '#2f6fb0' },
    dracula: { skin: '#e9e4f2', hair: 'sidepart', hairColor: '#1c1424', shirt: '#2b2238', pants: '#221b2e', shoes: '#171020', sleeve: 'long', lash: false, eye: '#e0182c' }
  };
  function randomLook(type, rng) {
    rng = rng || Math.random; type = type || 'local';
    function pick(a) { return a[Math.min(a.length - 1, Math.floor(rng() * a.length))]; }
    var L = {
      type: type, skin: pick(SKINS), hair: pick(HAIRS), hairColor: pick(HAIRC), shirt: pick(SHIRTS), shirt2: pick(SHIRTS),
      shirtStyle: pick(['tee', 'stripes', 'hoodie', 'flannel', 'hawaii', 'logo', 'dots', 'overalls']),
      pants: pick(PANTS), shorts: rng() < 0.2, shoes: pick(SHOES), sleeve: rng() < 0.45 ? 'long' : 'short',
      glasses: rng() < 0.2 ? pick(['round', 'square']) : null, hat: rng() < 0.16 ? pick(['cap', 'beanie']) : null,
      beard: rng() < 0.22 ? pick(['full', 'goatee', 'stache']) : null, eye: pick(EYES), lash: rng() < 0.45,
      noseStyle: pick(['button', 'long', 'wide', 'pointy']), freckles: rng() < 0.2, build: 0.93 + rng() * 0.17,
      seed: Math.round(rng() * 1000) / 10, scar: Math.round(rng() * 100) / 100
    };
    if (L.shirt2 === L.shirt) L.shirt2 = '#f4efe2';
    function set(o) { for (var k in o) L[k] = o[k]; }
    if (type === 'jogger') set({ hat: 'headband', hatColor: pick(['#e8483f', '#f6c62f', '#2fd0c0']), shirtStyle: 'tank', sleeve: 'none', shorts: true, shoes: '#f4efe2', glasses: null, hair: pick(['ponytail', 'buzz', 'curly', 'spiky', 'mohawk']) });
    else if (type === 'builder') set({ hat: 'hardhat', shirtStyle: 'vest', shirt: '#f28c28', sleeve: 'short', shorts: false, pants: '#3c4f86', shoes: '#a8703a', beard: pick(['full', 'stache', 'stache', null]), hair: pick(['buzz', 'messy', 'mullet', 'ponytail']) });
    else if (type === 'nurse') set({ hat: 'nursecap', shirtStyle: 'scrubs', shirt: pick(['#5fcfd0', '#f49ab8', '#7fb6f0']), pants: '#5fb0c4', sleeve: 'short', shorts: false, shoes: '#f4efe2', beard: null, hair: pick(['bun', 'bob', 'ponytail', 'curly', 'sidepart']) });
    else if (type === 'hipster') set({ hat: 'beanie', hatColor: pick(['#2fa7a0', '#c8402f', '#e2a93b']), shirtStyle: 'flannel', shirt: pick(['#c8402f', '#3d7f5a', '#3d6fc0']), sleeve: 'long', beard: 'full', glasses: 'square', pants: '#3f3a4d', shorts: false, hair: pick(['messy', 'bun', 'long']), hairColor: pick(['#7a4522', '#b5652a', '#4a2c1d']) });
    else if (type === 'granny') set({ hat: null, hair: 'bun', hairColor: pick(['#c9c4d4', '#e8e2ee', '#b9a8d8']), shirtStyle: 'shawl', shirt: pick(['#a46cc8', '#e2799b', '#5c9c8a']), sleeve: 'long', glasses: 'big', beard: null, lash: true, shorts: false, noseStyle: 'long', build: 1.04 });
    else if (type === 'goth') set({ hat: null, hair: pick(['long', 'bob', 'spiky', 'pigtails', 'mohawk']), hairColor: pick(['#8a3fd0', '#b03fd8', '#5a2f9c']), shirtStyle: 'goth', shirt: '#3a3148', pants: '#2f2740', shoes: '#3b2c3f', sleeve: 'long', skin: '#fbe6e0', beard: null, lash: true, shorts: false, choker: true });
    else if (type === 'chef') set({ hat: 'toque', shirtStyle: 'chef', shirt: '#fbf6ea', sleeve: 'long', pants: '#4b4f73', shoes: '#3b2c3f', shorts: false, beard: pick(['stache', 'goatee', null]) });
    else if (type === 'celeb') set({ hat: null, glasses: 'sun', shirtStyle: 'sequin', shirt: pick(['#ff4fa3', '#ffc93c', '#36d0e8']), sleeve: 'short', shoes: '#f6c62f', shorts: false, pants: '#5a2f7c', hair: pick(['quiff', 'long', 'afro', 'bob']), hairColor: pick(['#f5d67a', '#e25a9b', '#fdf3d8']) });
    else if (type === 'inspector') set({ hat: null, shirtStyle: 'suit', shirt: '#4a5578', sleeve: 'long', pants: '#3b4462', shoes: '#3b2c3f', shorts: false, glasses: 'square', hair: pick(['sidepart', 'bald', 'bun', 'sidepart']), beard: pick(['stache', null]) });
    else if (type === 'hunter') set({ hat: 'camocap', shirtStyle: 'camo', shirt: '#6f8544', pants: '#6b5a3a', shoes: '#4a2c1d', sleeve: 'short', shorts: false, beard: pick(['full', 'stache', null]), hair: pick(['mullet', 'buzz', 'ponytail', 'messy']), scar: 0.9 });
    else if (MON.hasOwnProperty(type)) {
      set({ hat: null, glasses: null, beard: null, freckles: false, shorts: false, skinTone: type });
      set(MON[type]);
      if (type === 'witch') L.hairColor = pick(['#f28c28', '#9a45e0']);
      else if (type === 'werewolf') L.shirt = pick(['#b8433c', '#3f6fb0', '#c98a2e']);
    }
    return L;
  }
  var DEFLOOK = randomLook('local', function () { return 0.35; });

  // ---------- primitives ----------
  function el(ctx, x, y, rx, ry, col, lw, rot) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU);
    if (col) { ctx.fillStyle = col; ctx.fill(); }
    if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = OUT; ctx.stroke(); }
  }
  function poly(ctx, p, col, lw) {
    ctx.beginPath(); ctx.moveTo(p[0], p[1]);
    for (var i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
    ctx.closePath();
    if (col) { ctx.fillStyle = col; ctx.fill(); }
    if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = OUT; ctx.stroke(); }
  }
  function line(ctx, x0, y0, x1, y1, col, w) {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke();
  }
  function blobs(ctx, a, T, noLight) { // overlapping circles with one shared outline
    var i; ctx.fillStyle = OUT; ctx.beginPath();
    for (i = 0; i < a.length; i += 3) { ctx.moveTo(a[i] + a[i + 2] + 2, a[i + 1]); ctx.arc(a[i], a[i + 1], a[i + 2] + 2, 0, TAU); }
    ctx.fill(); ctx.fillStyle = T.b; ctx.beginPath();
    for (i = 0; i < a.length; i += 3) { ctx.moveTo(a[i] + a[i + 2], a[i + 1]); ctx.arc(a[i], a[i + 1], a[i + 2], 0, TAU); }
    ctx.fill();
    if (noLight) return;
    ctx.fillStyle = T.l; ctx.beginPath();
    for (i = 0; i < a.length; i += 6) { ctx.moveTo(a[i] + 1, a[i + 1] - 2); ctx.arc(a[i] - 1, a[i + 1] - 2, a[i + 2] * 0.3, 0, TAU); }
    ctx.fill();
  }
  function seg(ctx, x0, y0, xm, ym, x1, y1, w, col) {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(xm, ym); ctx.lineTo(x1, y1);
    ctx.lineWidth = w + 3.8; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke();
  }

  // ---------- pose (one shared scratch object, no allocation per frame) ----------
  var P = {};
  function resetPose() {
    P.x = 0; P.y = 0; P.jump = 0; P.lean = 0; P.hr = 0; P.hx = 0; P.hy = 0;
    P.nx = -14; P.ny = -22; P.fx = 13; P.fy = -23; P.nb = -3; P.fb = 3;
    P.sit = false; P.lnx = -5; P.lny = 0; P.lfx = 5; P.lfy = -1; P.knee = 1;
    P.shut = false; P.look = 0; P.mouth = null; P.over = 0; P.held = null; P.ha = 0; P.held2 = null;
    P.mon = null; P.red = false; P.drool = false; P.sweat = false; P.zzz = false; P.wide = false; P.chew = 0; P.front = false; P.sleep = false;
  }
  function stepLegs(p, amp, lift, f) {
    var a = sin(p) * amp, b = -a;
    P.lnx = -4 + a; P.lny = a * 0.35 * f - Math.max(0, cos(p)) * lift;
    P.lfx = 4 + b; P.lfy = -1 + b * 0.35 * f - Math.max(0, -cos(p)) * lift;
  }
  function sitLegs(f, sw) {
    P.sit = true; P.y = 2;
    if (f > 0) { P.lnx = 7 + sw; P.lny = -3; P.lfx = 16 - sw; P.lfy = -5; }
    else { P.lnx = 8 + sw; P.lny = -9; P.lfx = 16 - sw; P.lfy = -11; }
  }
  function pose(a, ph, t, z, sd, f, c) {
    resetPose();
    var p, s, k, tt = t + sd, role = c.role, type = c.look && c.look.type;
    P.shut = (tt % 3.7) < 0.13;
    P.y = sin(tt * 2.3) * 0.7; P.look = sin(tt * 0.7) * 0.8;
    switch (a) {
      case 'walk':
        if (z) {
          p = ph * 6; stepLegs(p, 6.5, 3, f); P.y = -abs(sin(p)) * 1.6; P.lean = 0.07 + sin(p) * 0.06; P.hr = -0.1 + sin(p * 0.5) * 0.14;
          P.nx = 13 + sin(p) * 2; P.ny = -35 + cos(p) * 2; P.fx = 22 - sin(p) * 2; P.fy = -37 + sin(p) * 2; P.nb = 4; P.fb = 3; P.front = true;
        } else {
          p = ph * 9; stepLegs(p, 8.5, 5, f); P.y = -abs(cos(p)) * 2.4; P.lean = 0.04; P.hr = sin(p) * 0.03;
          P.nx = -12 - sin(p) * 8; P.ny = -24 - abs(sin(p)) * 3; P.fx = 12 + sin(p) * 7; P.fy = -25 - abs(sin(p)) * 2;
          if (type === 'inspector' || type === 'hunter') { P.held = type === 'hunter' ? 'launcher' : 'clip'; P.nx = 8; P.ny = -29 + sin(p); P.nb = 5; P.front = true; }
        }
        break;
      case 'carry':
        p = ph * (z ? 6 : 8.5); stepLegs(p, z ? 6 : 7.5, 4, f); P.y = -abs(cos(p)) * 1.8; P.hr = z ? sin(p * 0.5) * 0.1 : 0; P.lean = -0.03;
        P.nx = 16; P.ny = -27; P.fx = 26; P.fy = -29; P.nb = 5; P.fb = 3; P.over = 1; P.held = 'tray'; P.front = true;
        break;
      case 'sit':
        sitLegs(f, sin(tt * 2.4) * 1.6); P.look = sin(tt * 0.9) * 1.6; P.hr = sin(tt * 0.9) * 0.06; P.hx = sin(tt * 0.9);
        P.nx = 15; P.ny = -27 - abs(sin(tt * 9)) * 2.2; P.fx = 19; P.fy = -29; P.nb = 5; P.over = 1; P.front = true;
        break;
      case 'eat':
        sitLegs(f, 0); s = (ph * 0.9) % 1; k = s < 0.3 ? s / 0.3 : s < 0.45 ? 1 : s < 0.7 ? 1 - (s - 0.45) / 0.25 : 0;
        k = k * k * (3 - 2 * k); P.nx = 18 - k * 5; P.ny = -29 - k * 18; P.nb = 5; P.fx = 21; P.fy = -29; P.over = 1; P.front = true;
        P.held = 'fork'; P.ha = 0.9 - k * 1.7; P.mouth = k > 0.6 ? 'open' : 'chew'; P.chew = sin(ph * 14); P.look = 1; P.hr = 0.05 - k * 0.04; P.hy = P.chew * 0.5;
        break;
      case 'cook':
        p = ph * 6; P.lean = 0.05; P.hr = 0.08; P.fx = 21; P.fy = -31 - Math.max(0, sin(ph * 2)) * 3; P.nx = 17 + cos(p) * 4; P.ny = -38 + sin(p) * 2;
        P.nb = 5; P.over = 1; P.held = 'spatula'; P.ha = 2.6 + cos(p) * 0.25; P.held2 = 'pan'; P.look = 1; P.front = true;
        break;
      case 'clean':
        p = ph * 7; P.lean = 0.12 + sin(p) * 0.03; P.nx = 18 + cos(p) * 7; P.ny = -27 + sin(p) * 3; P.nb = 5; P.fx = 13; P.fy = -26; P.fb = 6;
        P.held = 'cloth'; P.look = 1; P.hr = 0.08; P.front = true;
        break;
      case 'mop':
        p = ph * 4.5; s = sin(p); P.lean = 0.06 + s * 0.05; P.nx = 11 + s * 3; P.ny = -30; P.nb = 5; P.fx = 13 + s * 2; P.fy = -39; P.over = 1; P.held = 'mop'; P.ha = -0.32 - s * 0.32; P.look = 1; P.front = true;
        break;
      case 'guard':
        P.nx = -10; P.ny = -29; P.nb = -6; P.fx = -3; P.fy = -31; P.fb = 6; P.over = 1; P.held = 'bat'; P.ha = -0.42; s = sin(tt * 0.9); s = s > 0.35 ? 1 : s < -0.35 ? -1 : s / 0.35; P.look = s * 2.2; P.hx = s * 1.4; P.hr = s * 0.04; P.lnx = -7; P.lfx = 7;
        break;
      case 'sleep':
        P.sleep = P.shut = P.zzz = true; P.y = 0; P.nx = -6; P.ny = -30 + sin(tt * 1.8); P.fx = 5; P.fy = -31 + sin(tt * 1.8); P.nb = -5; P.fb = 5; P.over = 1; P.mouth = sin(tt * 1.8) > 0 ? 'o' : 'flat';
        break;
      case 'doze': // asleep on their feet outside the restaurant
        s = sin(tt * 1.5); P.shut = true; P.lean = 0.05 + s * 0.04; P.hr = 0.2 + s * 0.05; P.hy = 2 + s; P.hx = 2; P.nx = -9; P.ny = -22; P.fx = 9; P.fy = -22; P.mouth = s > 0 ? 'o' : 'flat'; P.drool = z;
        break;
      case 'rest':
        sitLegs(f, 0); P.shut = P.zzz = true; P.lean = 0.14; P.hr = 0.24 + sin(tt * 1.6) * 0.04; P.hy = 3 + sin(tt * 1.6); P.hx = 3; P.nx = 5; P.ny = -19; P.fx = 15; P.fy = -20; P.mouth = 'o'; P.drool = z;
        break;
      case 'rage':
        p = ph * 13; P.x = sin(ph * 47) * 1.6; P.y = -abs(sin(p)) * 2; P.nx = -20 + sin(p) * 5; P.ny = -62 + cos(p * 1.3) * 6; P.fx = 24 + cos(p) * 5; P.fy = -62 + sin(p * 1.2) * 6; P.nb = -5; P.fb = 5;
        P.red = P.drool = P.wide = true; P.shut = false; P.mouth = 'roar'; P.hr = sin(p * 0.7) * 0.16; stepLegs(p * 0.6, 4, 5, f);
        break;
      case 'flee':
        p = ph * 15; stepLegs(p, 11, 8, f); P.y = -abs(cos(p)) * 4; P.lean = 0.14; P.nx = -15 + sin(p) * 4; P.ny = -63 + cos(p) * 4; P.fx = 23 - sin(p) * 4; P.fy = -64 - cos(p) * 4; P.nb = -5; P.fb = 5;
        P.wide = P.sweat = true; P.shut = false; P.mouth = 'scream';
        break;
      case 'infect':
        p = ph * 11; P.x = sin(ph * 39) * 1.7; P.lean = sin(p * 0.6) * 0.16; P.hr = sin(p) * 0.22; P.nx = -4 + sin(p) * 5; P.ny = -40 + cos(p * 1.4) * 5; P.fx = 13 + cos(p) * 5; P.fy = -42 + sin(p * 1.7) * 6; P.nb = -7; P.fb = 7; P.over = 2;
        P.wide = P.sweat = true; P.mouth = sin(p * 0.5) > 0 ? 'roar' : 'wavy'; P.lnx = -7; P.lfx = 7; P.shut = sin(p * 0.8) > 0.8;
        break;
      case 'fight':
        p = ph * 8; s = sin(p); P.lean = 0.06 + s * 0.14; P.mouth = 'roar'; P.shut = false; P.lnx = -8; P.lfx = 9; P.front = true;
        if (type === 'hunter' && !z) { P.held = 'launcher'; P.nx = 12 - Math.max(0, s) * 5; P.ny = -34; P.nb = 5; P.fx = 22; P.fy = -34; P.over = 1; }
        else if (!z || role === 'guard') { P.held = 'bat'; P.nx = 9 + s * 11; P.ny = -47 + s * 11; P.nb = -5; P.ha = 0.3 + s * 1.3; P.fx = 14; P.fy = -34; }
        else { P.nx = 14 + s * 9; P.ny = -42 + s * 8; P.fx = 19 - s * 7; P.fy = -44 - s * 8; P.over = 1; P.held = 'claw'; P.drool = true; }
        break;
      case 'cheer':
        s = abs(sin(ph * 5)); P.jump = -s * 12; P.nx = -19 + sin(ph * 12) * 2; P.ny = -64; P.fx = 22 - sin(ph * 12) * 2; P.fy = -65; P.nb = -4; P.fb = 4; P.mouth = 'grin'; P.lny = -s * 3; P.lfy = -1 - s * 5; P.hr = sin(ph * 5) * 0.08;
        break;
      default:
        if (z) { P.lean = sin(tt * 1.3) * 0.07; P.hr = 0.06 + sin(tt * 1.3 + 1) * 0.12; P.nx = -13 + sin(tt * 1.3) * 3; P.ny = -20; P.fx = 14 + sin(tt * 1.3) * 3; P.fy = -20; }
        else if (type === 'inspector') { P.held = 'clip'; P.nx = 9; P.ny = -29; P.nb = 5; P.look = 1; }
        else if (type === 'hunter') { P.held = 'launcher'; P.nx = 7; P.ny = -28; P.nb = 5; P.fx = 17; P.fy = -29; P.over = 1; }
        if (role === 'guard') { P.held = 'bat'; P.ha = -0.42; P.nx = -11; P.ny = -28; P.nb = -5; }
    }
  }

  // ---------- held items (origin at hand) ----------
  function held(ctx, kind, x, y, a, t, carry) {
    ctx.save(); ctx.translate(x, y);
    if (kind === 'tray') {
      ctx.translate(5, -2);
      el(ctx, 0, 0, 15, 5.5, '#8f9bb8', 2); el(ctx, 0, -1.2, 12.5, 4, '#dfe7f5');
      if (carry && DH.Icons && DH.Icons.draw) {
        ctx.translate(0, -10); ctx.save();
        try { DH.Icons.draw(ctx, carry, 26, t); } catch (e) { /* unknown icon: tray stays empty */ }
        ctx.restore();
      } else { el(ctx, 0, -3, 9, 3.6, '#fffaf0', 1.6); el(ctx, 0, -6, 6, 4.2, '#e25a4a', 1.6); el(ctx, -2, -8, 2, 1.2, '#ffb09a'); }
    } else if (kind === 'fork') {
      ctx.rotate(a); line(ctx, 0, 3, 0, -9, OUT, 4); line(ctx, 0, 3, 0, -9, '#e6ecf7', 1.8);
      line(ctx, -2.4, -13, -2.4, -9, '#e6ecf7', 1.4); line(ctx, 2.4, -13, 2.4, -9, '#e6ecf7', 1.4); el(ctx, 0, -12, 3.4, 3, '#e2574c', 1.4);
    } else if (kind === 'spatula') {
      ctx.rotate(a); line(ctx, 0, 3, 0, -9, OUT, 4.6); line(ctx, 0, 3, 0, -9, '#c98a4b', 2.2);
      poly(ctx, SPAT, '#d9e0ee', 1.6);
    } else if (kind === 'pan') {
      line(ctx, 0, 0, 7, 0, OUT, 5); el(ctx, 14, 0, 10, 4.6, '#4d4660', 2); el(ctx, 14, -1.2, 7.6, 2.8, '#8bd14f');
      el(ctx, 12 + sin(t * 7) * 3, -2 - abs(sin(t * 5)) * 2, 1.8, 1.6, '#e8ff9a', 0.8);
      ctx.globalAlpha *= 0.45; el(ctx, 13 + sin(t * 3) * 2, -10 - (t * 12 % 12), 3.4, 3, '#fff'); el(ctx, 17 - sin(t * 3) * 2, -8 - ((t * 12 + 6) % 12), 2.4, 2.2, '#fff');
    } else if (kind === 'cloth') {
      ctx.beginPath(); ctx.moveTo(-7, 0); ctx.quadraticCurveTo(-3, -5, 4, -3); ctx.quadraticCurveTo(10, 0, 7 + sin(t * 9) * 2, 5); ctx.quadraticCurveTo(0, 3, -6, 6); ctx.closePath();
      ctx.fillStyle = '#ffe27a'; ctx.fill(); ctx.lineWidth = 1.8; ctx.strokeStyle = OUT; ctx.stroke();
    } else if (kind === 'mop') {
      ctx.rotate(a); line(ctx, 0, -20, 0, 24, OUT, 5); line(ctx, 0, -20, 0, 24, '#d99a55', 2.4); poly(ctx, MOP, '#e9f3ff', 1.8); line(ctx, -2, 28, -3, 34, '#a9bcd8', 1.2); line(ctx, 3, 28, 4, 34, '#a9bcd8', 1.2);
    } else if (kind === 'bat') {
      ctx.rotate(a); poly(ctx, BAT, '#d08c4a', 2); line(ctx, -1.6, -14, -2.6, -32, '#f0bd7c', 1.5); line(ctx, 0, 3, 0, -4, '#e8483f', 3);
      line(ctx, -7, -29, -3, -28, '#cfd6e6', 1.6); line(ctx, 7, -25, 3, -24, '#cfd6e6', 1.6);
    } else if (kind === 'clip') {
      ctx.rotate(-0.15); ctx.beginPath(); ctx.rect(-2, -14, 14, 18); ctx.fillStyle = '#b5743c'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
      ctx.fillStyle = '#fffaf0'; ctx.fillRect(0.4, -11, 9.4, 13); line(ctx, 2, -7, 8, -7, '#8b93b5', 1.2); line(ctx, 2, -4, 8, -4, '#8b93b5', 1.2); line(ctx, 2, -1, 6, -1, '#e8483f', 1.4); el(ctx, 5, -14, 3, 1.8, '#cfd6e6', 1.2);
    } else if (kind === 'launcher') {
      ctx.rotate(-0.12); poly(ctx, GUN, '#9a5f33', 2); line(ctx, 4, -3, 24, -3, OUT, 5.4); line(ctx, 4, -3, 24, -3, '#8a94ad', 2.6);
      poly(ctx, STAKE, '#f0cf96', 1.6); ctx.beginPath(); ctx.moveTo(15, -11); ctx.quadraticCurveTo(22, -3, 15, 6); ctx.lineWidth = 3.6; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 1.5; ctx.strokeStyle = '#e8483f'; ctx.stroke();
    }
    ctx.restore();
  }
  var SPAT = [-3.4, -9, 3.4, -9, 4.2, -17, -4.2, -17], MOP = [-3, 23, 3, 23, 9, 34, 5, 33, 3, 36, 0, 33, -3, 36, -5, 33, -9, 34];
  var BAT = [-1.8, 5, 1.8, 5, 1.8, -8, 4.6, -22, 4.4, -34, 0, -37, -4.4, -34, -4.6, -22, -1.8, -8], GUN = [-10, 0, -9, 6, -3, 3, 8, 1, 16, 0, 16, -5, 0, -5];
  var STAKE = [22, -5.5, 32, -3, 22, -0.5];

  // ---------- limbs ----------
  function leg(ctx, hx, hy, fx, fy, L, S, z, f) {
    var kx, ky, pt = tone(L.pants);
    if (P.sit) { kx = fx - 1; ky = f > 0 ? hy + 4 : hy - 3; } else { kx = (hx + fx) / 2 + 2.2; ky = (hy + fy) / 2 - 1; }
    var ax = fx, ay = fy - 4;
    if (P.mon === 'skeleton') {
      seg(ctx, hx, hy, kx, ky, ax, ay, 2.8, BONE); el(ctx, kx, ky, 2.8, 2.8, BONE, 1.4); el(ctx, fx + 2, fy - 2.4, 5.6, 2.8, BONE, 1.8);
      return;
    }
    if (L.shorts || (z && !P.mon)) {
      seg(ctx, hx, hy, kx, ky, ax, ay, 5, S.b);
      var k = L.shorts ? 0.1 : 0.5;
      seg(ctx, hx, hy, kx, ky, kx + (ax - kx) * k, ky + (ay - ky) * k, 7.4, pt.b);
    } else seg(ctx, hx, hy, kx, ky, ax, ay, 7, pt.b);
    var sh = tone(L.shoes);
    el(ctx, fx + 2, fy - 2.6, 6.2, 3.8, sh.b, 2); el(ctx, fx + 3.4, fy - 3.8, 2.4, 1.2, sh.l);
  }
  function arm(ctx, sx, sy, hx, hy, bend, L, S, z, c, t, item, itemA) {
    var dx = hx - sx, dy = hy - sy, d = Math.sqrt(dx * dx + dy * dy) || 1, b = bend * (d < 17 ? 1.5 : 0.8);
    var ex = (sx + hx) / 2 - dy / d * -b, ey = (sy + hy) / 2 + dx / d * b + 1, sl = tone(L.shirtStyle === 'vest' ? '#4b4f73' : L.shirtStyle === 'overalls' ? (L.shirt2 || '#f4efe2') : L.shirt);
    if (item === 'pan' || item === 'bat' || item === 'mop' || item === 'launcher' || item === 'clip') held(ctx, item, hx, hy, itemA, t, null);
    if (P.mon === 'skeleton') { seg(ctx, sx, sy, ex, ey, hx, hy, 2.6, BONE); el(ctx, ex, ey, 2.6, 2.6, BONE, 1.4); }
    else seg(ctx, sx, sy, ex, ey, hx, hy, P.mon === 'werewolf' ? 7 : 5.2, S.b);
    if (P.mon === 'werewolf') poly(ctx, [ex - 3, ey - 3, ex - 8, ey + 1, ex - 3, ey + 1, ex - 5, ey + 6, ex + 2, ey + 3], S.b, 1.5);
    if (L.sleeve !== 'none') {
      var k = L.sleeve === 'long' ? (P.mon ? 0.84 : z ? 0.45 : 0.72) : 0; // zombies have ripped cuffs
      if (k) seg(ctx, sx, sy, ex, ey, ex + (hx - ex) * k, ey + (hy - ey) * k, 6.6, sl.b);
      else seg(ctx, sx, sy, (sx + ex) / 2, (sy + ey) / 2, ex, ey, 6.8, sl.b);
      line(ctx, sx - 1, sy, (sx + ex) / 2 - 1, (sy + ey) / 2, sl.l, 1.5);
    }
    el(ctx, hx, hy, 4.1, 3.9, S.b, 1.9);
    if (z) { // bite mark + claws
      if (item === 'claw') { line(ctx, hx + 2, hy - 3, hx + 6, hy - 6, '#fff8dc', 1.8); line(ctx, hx + 4, hy, hx + 8, hy - 1, '#fff8dc', 1.8); line(ctx, hx + 3, hy + 2, hx + 7, hy + 4, '#fff8dc', 1.8); }
      else if (bend < 0 && !P.mon) el(ctx, (ex + hx) / 2, (ey + hy) / 2, 1.7, 1.4, '#a8325a');
    }
    if (item === 'tray' || item === 'fork' || item === 'spatula' || item === 'cloth') held(ctx, item, hx, hy, itemA, t, c.carry);
  }

  // ---------- torso ----------
  function torsoPath(ctx) {
    ctx.beginPath(); ctx.moveTo(-10.5, -19); ctx.lineTo(-12.5, -34); ctx.quadraticCurveTo(-12.5, -42, -6, -43); ctx.lineTo(6, -43);
    ctx.quadraticCurveTo(12.5, -42, 12, -34); ctx.lineTo(10.5, -19); ctx.quadraticCurveTo(0, -15.5, -10.5, -19); ctx.closePath();
  }
  var HOLE = [-7, -29, -4, -31, -1, -28.5, 1, -26, -3, -24, -6, -25], HEM = [-11, -20, -8, -13.5, -5, -18, -2, -13, 2, -18, 5, -14, 8, -18, 11, -19];
  var COLL = [-6, -43, 3, -35, 9, -43], LAP = [-5, -43, 3, -29, 10, -43], TIE = [1, -40, 5, -40, 6, -29, 3, -25, 0.5, -29], VEE = [-2, -43, 3.5, -36, 8, -43];
  function star5(ctx, x, y, r, col, lw) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) { var a = -PI / 2 + i * PI / 5, q = i & 1 ? r * 0.45 : r; ctx.lineTo(x + cos(a) * q, y + sin(a) * q); }
    ctx.closePath(); ctx.fillStyle = col; ctx.fill(); if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = OUT; ctx.stroke(); }
  }
  function torso(ctx, L, S, z, back, role, t, cls) {
    var T = tone(L.shirt), U = tone(L.shirt2 || '#f4efe2'), st = L.shirtStyle, i, x;
    if (P.mon) { monTorso(ctx, L, S, back, t); trim(ctx, L, back, role); return; }
    if (z) poly(ctx, HEM, T.b, 2);
    torsoPath(ctx); ctx.fillStyle = T.b; ctx.fill();
    ctx.save(); ctx.clip();
    if (st === 'stripes') { for (i = 0; i < 4; i++) { ctx.fillStyle = U.b; ctx.fillRect(-14, -39 + i * 6, 28, 3); } }
    else if (st === 'flannel') {
      ctx.fillStyle = T.d; for (i = 0; i < 4; i++) { ctx.fillRect(-11 + i * 6.5, -45, 2.6, 30); ctx.fillRect(-14, -39 + i * 6.5, 28, 2.4); }
      ctx.fillStyle = T.l; for (i = 0; i < 4; i++) ctx.fillRect(-8.6 + i * 6.5, -45, 0.9, 30);
      if (!back) line(ctx, 4, -43, 4, -15, OUT, 1.2);
    } else if (st === 'camo') {
      el(ctx, -7, -35, 5, 3, '#47592e'); el(ctx, 4, -28, 5, 3, '#47592e'); el(ctx, -4, -22, 4, 2.4, '#a29a5c'); el(ctx, 8, -38, 4, 3, '#a29a5c');
      line(ctx, -12, -40, 11, -20, OUT, 7); line(ctx, -12, -40, 11, -20, '#8a5530', 4.4);
      for (i = 0; i < 5; i++) el(ctx, -8 + i * 4.4, -36.5 + i * 3.9, 1.3, 2.2, '#ffd257', 0.8, -0.8);
    } else if (st === 'hawaii' || st === 'dots') {
      for (i = 0; i < 8; i++) { x = -10 + (i * 7.3) % 21; el(ctx, x, -39 + (i * 5.7) % 21, st === 'dots' ? 1.8 : 2.8, st === 'dots' ? 1.8 : 2, st === 'dots' ? U.b : (i & 1 ? '#fff3c9' : U.b)); }
    } else if (st === 'sequin') {
      for (i = 0; i < 14; i++) el(ctx, -11 + (i * 6.1) % 23, -40 + (i * 4.3) % 23, 1.4, 1.4, (Math.floor(t * 5) + i) % 4 === 0 ? '#ffffff' : T.l);
    } else if (st === 'vest') {
      ctx.fillStyle = '#e6ff5a'; ctx.fillRect(-9, -45, 4, 30); ctx.fillRect(6, -45, 4, 30); ctx.fillRect(-14, -28, 28, 4);
    } else if (st === 'overalls') {
      ctx.fillStyle = U.b; ctx.fillRect(-14, -45, 28, 13); ctx.fillStyle = T.d; ctx.fillRect(-8, -45, 3.6, 14); ctx.fillRect(6, -45, 3.6, 14); if (!back) { el(ctx, -6.2, -31, 1.4, 1.4, '#ffd257'); el(ctx, 7.8, -31, 1.4, 1.4, '#ffd257'); }
    } else if (st === 'tank') { ctx.fillStyle = S.b; ctx.fillRect(-14, -45, 5, 10); ctx.fillRect(9, -45, 5, 10); ctx.fillStyle = U.b; ctx.fillRect(-14, -26, 28, 3); }
    else if (st === 'goth') { ctx.fillStyle = '#8a3fd0'; for (i = 0; i < 3; i++) ctx.fillRect(-1, -36 + i * 5, 9, 1.4); ctx.fillStyle = '#cfd6e6'; ctx.fillRect(-14, -21, 28, 2.6); }
    ctx.fillStyle = 'rgba(58,24,80,.24)'; ctx.beginPath(); ctx.moveTo(-14, -46); ctx.lineTo(-7.5, -46); ctx.quadraticCurveTo(-9, -26, 2, -20); ctx.lineTo(13, -21); ctx.lineTo(13, -12); ctx.lineTo(-14, -12); ctx.closePath(); ctx.fill();
    ctx.restore();
    if (!back) {
      if (st === 'suit') { poly(ctx, LAP, '#fffaf0', 1.4); poly(ctx, TIE, '#d8423c', 1.2); el(ctx, 3, -23, 1.1, 1.1, '#ffd257'); }
      else if (st === 'chef') { line(ctx, 1, -42, 1, -18, '#c9bfd2', 1.2); for (i = 0; i < 3; i++) { el(ctx, -3, -35 + i * 5.5, 1.3, 1.3, OUT); el(ctx, 5, -35 + i * 5.5, 1.3, 1.3, OUT); } poly(ctx, COLL, '#e8483f', 1.4); }
      else if (st === 'scrubs') { poly(ctx, VEE, S.d, 1.4); ctx.fillStyle = '#fff'; ctx.fillRect(-8, -33, 7, 7); ctx.fillStyle = '#e8483f'; ctx.fillRect(-5.4, -32, 1.8, 5); ctx.fillRect(-7, -30.4, 5, 1.8); }
      else if (st === 'hoodie') { poly(ctx, VEE, T.d, 1.4); line(ctx, 1, -38, 0, -32, '#fff', 1.4); line(ctx, 6, -38, 6.5, -32, '#fff', 1.4); el(ctx, 2, -23, 6, 3, T.d, 1.2); }
      else if (st === 'logo') star5(ctx, 2, -30, 5.5, U.b, 1.2);
      else if (st === 'sequin') star5(ctx, 3, -30, 5, '#fff6c9', 1.4);
      else if (st === 'goth') el(ctx, 3.5, -39, 2, 2.4, '#e8483f', 1);
    }
    if (st === 'shawl') {
      ctx.beginPath(); ctx.moveTo(-14, -34); ctx.quadraticCurveTo(-11, -44, 0, -44); ctx.quadraticCurveTo(12, -44, 14, -34); ctx.lineTo(9, -31); ctx.lineTo(3, -25); ctx.lineTo(-4, -28); ctx.lineTo(-9, -27); ctx.closePath();
      ctx.fillStyle = '#f7ead0'; ctx.fill(); ctx.lineWidth = 1.8; ctx.strokeStyle = OUT; ctx.stroke(); if (!back) el(ctx, 3, -34, 2.2, 2.2, '#ffd257', 1.2);
    }
    torsoPath(ctx); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
    if (z && role !== 'cook' && role !== 'serve') { poly(ctx, HOLE, S.d, 1.3); line(ctx, -5.5, -27.6, -0.5, -27, '#fff3d6', 1.3); if (cls === 'gutbuster') { line(ctx, 4, -31, 4, -20, OUT, 1.3); for (i = 0; i < 4; i++) line(ctx, 2, -30 + i * 3, 6, -30 + i * 3, OUT, 1.1); } }
    trim(ctx, L, back, role);
  }
  function trim(ctx, L, back, role) {
    if (role === 'cook' || role === 'serve') {
      var ac = role === 'cook' ? '#fffaf0' : '#d8423c';
      if (back) { line(ctx, -11, -27, 11, -27, OUT, 4); line(ctx, -11, -27, 11, -27, ac, 2); el(ctx, -3, -27, 3.4, 2, ac, 1.2, 0.4); el(ctx, 3, -27, 3.4, 2, ac, 1.2, -0.4); }
      else {
        ctx.beginPath(); ctx.moveTo(-5, -38); ctx.lineTo(9, -38); ctx.lineTo(11, -28); ctx.lineTo(10.5, -14); ctx.quadraticCurveTo(1, -11, -8, -14); ctx.lineTo(-9, -28); ctx.closePath();
        ctx.fillStyle = ac; ctx.fill(); ctx.lineWidth = 1.8; ctx.strokeStyle = OUT; ctx.stroke();
        el(ctx, 5, -19, 2.6, 1.8, '#8bd14f'); el(ctx, -4, -24, 1.7, 1.3, '#a8325a');
        if (role === 'serve') { poly(ctx, BOWL, '#2f2740', 1.2); poly(ctx, BOWR, '#2f2740', 1.2); el(ctx, 3, -41, 1.7, 1.7, '#ffd257', 1); }
      }
    } else if (role === 'guard' && !back) star5(ctx, 6, -34, 5, '#ffd257', 1.5);
    if (L.choker) line(ctx, -6, -43, 9, -43, '#1d1426', 3);
  }
  var BOWL = [3, -41, -4, -45, -4, -37], BOWR = [3, -41, 10, -45, 10, -37];

  // ---------- hair ----------
  var AFRO = [-17, 0, 7, -19, -10, 8, -12, -20, 9, 0, -24, 10, 12, -20, 9, 19, -10, 7, 18, -2, 4], CURL = [-17, -2, 5.5, -17, -10, 6, -11, -17, 6.5, -2, -20, 7, 7, -19, 6.5, 14, -13, 5.5, 18, -7, 4], CURLB = [-17, 5, 5, -9, 9, 5, 0, 10, 5, 9, 8, 5, 16, 3, 5, -10, -4, 9, 4, -5, 10, 11, -7, 7];
  var MOHAWK = [-15, -11, -21, -19, -12, -18, -14, -28, -5, -22, -3, -33, 3, -23, 9, -31, 10, -20, 17, -23, 14, -12, 4, -16, -6, -15];
  var SPIKY = [-18, 2, -26, -4, -19, -8, -25, -17, -14, -16, -14, -28, -5, -20, 0, -31, 6, -20, 14, -27, 14, -15, 23, -15, 17, -5, 11, -10, 7, -6, 2, -11, -3, -6, -8, -10, -13, -3];
  var MESSY = [-18, 4, -22, -5, -18, -9, -21, -16, -12, -16, -9, -23, -2, -19, 5, -24, 9, -18, 17, -18, 16, -11, 21, -6, 17, -3, 13, -9, 10, -2, 5, -9, 1, -3, -4, -9, -8, -2, -13, -4, -14, 4];
  var NAPE = [-17, 6, -12, 14, -8, 10, -3, 15, 2, 11, 7, 15, 11, 10, 16, 5];
  function cap(ctx, T, back, low) {
    ctx.beginPath(); ctx.moveTo(-18.6, 3); ctx.bezierCurveTo(-21.5, -12, -12, -21.5, 1, -20.5); ctx.bezierCurveTo(14, -21, 21, -11, 18.6, back ? 3 : -4);
    if (back) { ctx.quadraticCurveTo(17, 11 + low, 9, 12 + low); ctx.quadraticCurveTo(0, 15 + low, -9, 12 + low); ctx.quadraticCurveTo(-17, 11 + low, -18.6, 3); }
    else { ctx.quadraticCurveTo(13, -9, 7, -10.5); ctx.quadraticCurveTo(-2, -7.5, -9, -9); ctx.quadraticCurveTo(-13, -4, -14, 4); }
    ctx.closePath(); ctx.fillStyle = T.b; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-10, -14); ctx.quadraticCurveTo(-3, -18, 6, -17); ctx.lineWidth = 2.4; ctx.strokeStyle = T.l; ctx.stroke();
  }
  function drape(ctx, T, y, w) {
    ctx.beginPath(); ctx.moveTo(-17, -10); ctx.quadraticCurveTo(-24, 4, -w, y); ctx.quadraticCurveTo(-8, y + 4, 0, y - 1); ctx.quadraticCurveTo(9, y + 4, w - 1, y - 2); ctx.quadraticCurveTo(23, 2, 17, -10); ctx.quadraticCurveTo(0, -30, -17, -10); ctx.closePath();
    ctx.fillStyle = T.b; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
    line(ctx, -14, 0, -15, y - 5, T.d, 1.8); line(ctx, -8, 4, -9, y - 3, T.d, 1.6); line(ctx, 14, 0, 14, y - 5, T.d, 1.8);
  }
  function tail(ctx, T, x, y, s, sw) {
    ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.quadraticCurveTo(x + 14 * s, y - 4, x + (10 + sw) * s, y + 20); ctx.quadraticCurveTo(x + 4 * s, y + 14, x, y + 4); ctx.closePath();
    ctx.fillStyle = T.b; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke(); el(ctx, x + s, y, 2.4, 3.4, '#e8483f', 1.2);
  }
  function hairBack(ctx, h, T, t) {
    var sw = sin(t * 3.1) * 2;
    if (h === 'long') drape(ctx, T, 27, 19); else if (h === 'bob') drape(ctx, T, 15, 21);
    else if (h === 'mullet') drape(ctx, T, 21, 13); else if (h === 'ponytail') tail(ctx, T, -16, -8, -1, sw);
    else if (h === 'pigtails') { tail(ctx, T, -17, -2, -1, sw); tail(ctx, T, 17, -2, 1, -sw); } else if (h === 'afro') el(ctx, 0, -7, 23, 20, T.b, 2.2);
  }
  function hairFront(ctx, h, T, t, back, hat, S) {
    if (hat) { if (h === 'bald') return; if (back) cap(ctx, T, true, -1); else { ctx.beginPath(); ctx.moveTo(-18, -9); ctx.lineTo(-18.5, 5); ctx.lineTo(-14, 6); ctx.lineTo(-12.5, -9); ctx.closePath(); ctx.fillStyle = T.b; ctx.fill(); ctx.lineWidth = 1.8; ctx.strokeStyle = OUT; ctx.stroke(); } return; }
    switch (h) {
      case 'bald': el(ctx, 3, -13, 5, 2, S.l, 0, -0.1); if (back) { el(ctx, -14, 4, 4, 5, T.b, 1.6); el(ctx, 14, 4, 4, 5, T.b, 1.6); } else el(ctx, -16, 1, 3.4, 5, T.b, 1.6); break;
      case 'buzz': cap(ctx, tone(T.d), back, -3); break;
      case 'mohawk': cap(ctx, mixTone(S.b, T.d, 0.45), back, -4); poly(ctx, MOHAWK, T.b, 2); line(ctx, -10, -17, -12, -24, T.l, 1.8); line(ctx, -1, -19, -2, -28, T.l, 1.8); line(ctx, 8, -19, 9, -27, T.l, 1.8); break;
      case 'afro': blobs(ctx, AFRO, T); if (back) { el(ctx, 0, -4, 19, 17, T.b); el(ctx, -5, -9, 4, 3, T.l); el(ctx, 6, 0, 4, 3, T.d); } else el(ctx, 0, -15, 13, 5, T.b); break;
      case 'curly': if (back) blobs(ctx, CURLB, T, true); blobs(ctx, CURL, T); el(ctx, 0, -14, 12, 4, T.b); break;
      case 'bob': cap(ctx, T, back, 3); if (!back) { ctx.beginPath(); ctx.moveTo(-14, -8); ctx.quadraticCurveTo(0, -1, 17, -6); ctx.quadraticCurveTo(12, -15, 0, -15); ctx.closePath(); ctx.fillStyle = T.b; ctx.fill(); ctx.beginPath(); ctx.moveTo(-14, -8); ctx.quadraticCurveTo(0, -1, 17, -6); ctx.lineWidth = 1.8; ctx.strokeStyle = OUT; ctx.stroke(); } break;
      case 'quiff':
        cap(ctx, T, back, -2); ctx.beginPath(); ctx.moveTo(-9, -17); ctx.quadraticCurveTo(-2, -34, 17, -29); ctx.quadraticCurveTo(24, -24, 17, -21); ctx.quadraticCurveTo(21, -14, 14, -10); ctx.quadraticCurveTo(4, -10, -9, -17); ctx.closePath();
        ctx.fillStyle = T.b; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke(); ctx.beginPath(); ctx.moveTo(-2, -20); ctx.quadraticCurveTo(4, -28, 14, -25); ctx.lineWidth = 2.2; ctx.strokeStyle = T.l; ctx.stroke(); break;
      case 'bun': el(ctx, -5, -24, 8.5, 7.5, T.b, 2); ctx.beginPath(); ctx.arc(-5, -24, 4, 2.6, 5.6); ctx.lineWidth = 1.8; ctx.strokeStyle = T.l; ctx.stroke(); cap(ctx, T, back, -2); break;
      case 'messy': poly(ctx, MESSY, T.b, 2); if (back) { cap(ctx, T, true, 0); poly(ctx, NAPE, T.b); } line(ctx, -8, -15, -3, -16, T.l, 2.2); break;
      case 'spiky': poly(ctx, SPIKY, T.b, 2); if (back) cap(ctx, T, true, -2); line(ctx, -12, -17, -13, -23, T.l, 1.8); line(ctx, 0, -20, 0, -26, T.l, 1.8); line(ctx, 11, -18, 13, -23, T.l, 1.8); break;
      case 'sidepart': cap(ctx, T, back, -2); if (!back) { ctx.beginPath(); ctx.moveTo(-7, -20); ctx.quadraticCurveTo(-4, -9, 18, -5); ctx.quadraticCurveTo(21, -20, 3, -23); ctx.closePath(); ctx.fillStyle = T.b; ctx.fill(); ctx.lineWidth = 1.8; ctx.strokeStyle = OUT; ctx.stroke(); line(ctx, 0, -18, 10, -14, T.l, 2); } break;
      default: cap(ctx, T, back, 0); if (back) hairBack(ctx, h, T, t);
    }
    if (back && (h === 'long' || h === 'bob')) { hairBack(ctx, h, T, t); line(ctx, -7, -15, 5, -16, T.l, 2.4); }
  }

  // ---------- hats ----------
  function dome(ctx, col, y, h) {
    ctx.beginPath(); ctx.moveTo(-19.5, y); ctx.bezierCurveTo(-21, y - h * 1.15, 21, y - h * 1.15, 19.5, y - 1); ctx.quadraticCurveTo(0, y + 4, -19.5, y); ctx.closePath();
    ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
  }
  var TOQUE = [-13, -29, 8, -10, -35, 7, 0, -37, 9, 10, -34, 7.5, 13, -28, 7, 0, -28, 10], NURSE = [-11, -17, -13, -27, 1, -30, 14, -26, 12, -17, 1, -19], KNOT = [-17, -9, -27, -13, -24, -7, -27, -1];
  function hatDraw(ctx, hat, L, back) {
    var T = tone(L.hatColor || L.shirt2 || '#e8483f');
    if (hat === 'headband') { ctx.beginPath(); ctx.moveTo(-18.5, -5); ctx.quadraticCurveTo(0, -11, 18, -7); ctx.lineWidth = 7.6; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 4.4; ctx.strokeStyle = T.b; ctx.stroke(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#fff'; ctx.stroke(); }
    else if (hat === 'hardhat') { dome(ctx, '#ffc928', -7, 22); line(ctx, -8, -19, -9, -10, '#ffe88a', 3); ctx.beginPath(); ctx.moveTo(0, -23); ctx.quadraticCurveTo(4, -16, 3, -8); ctx.lineWidth = 3; ctx.strokeStyle = '#d99710'; ctx.stroke(); if (!back) { el(ctx, 9, -6, 14, 3.6, '#ffc928', 2, 0.04); el(ctx, 8, -14, 3.4, 3, '#e8483f', 1.3); } else el(ctx, 0, -6, 20, 3, '#ffc928', 2); }
    else if (hat === 'nursecap') { poly(ctx, NURSE, '#fffaf0', 2); if (!back) { ctx.fillStyle = '#e8483f'; ctx.fillRect(1, -27.5, 3, 8); ctx.fillRect(-1.5, -25, 8, 3); } }
    else if (hat === 'beanie') { dome(ctx, T.b, -7, 25); line(ctx, -9, -12, -7, -22, T.l, 2); line(ctx, 0, -12, 0, -24, T.d, 1.6); line(ctx, 9, -12, 7, -22, T.d, 1.6); ctx.beginPath(); ctx.moveTo(-18, -7); ctx.quadraticCurveTo(0, -3, 18, -8); ctx.lineWidth = 9; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 5.6; ctx.strokeStyle = T.d; ctx.stroke(); el(ctx, 0, -27, 4, 4, '#fffaf0', 1.8); }
    else if (hat === 'toque') { blobs(ctx, TOQUE, WHITE, true); ctx.beginPath(); ctx.moveTo(-14.5, -11); ctx.lineTo(-13, -26); ctx.lineTo(13, -27); ctx.lineTo(15, -12); ctx.quadraticCurveTo(0, -8, -14.5, -11); ctx.closePath(); ctx.fillStyle = '#fffaf0'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke(); line(ctx, -7, -15, -7, -24, '#d5cbe0', 1.6); line(ctx, 0, -14, 0, -24, '#d5cbe0', 1.6); line(ctx, 7, -15, 7, -24, '#d5cbe0', 1.6); }
    else if (hat === 'camocap' || hat === 'cap') { var cc = hat === 'cap' ? T.b : '#6f8544'; dome(ctx, cc, -7, 21); if (hat === 'camocap') { el(ctx, -8, -15, 5, 3, '#47592e'); el(ctx, 6, -18, 4.6, 2.6, '#a29a5c'); el(ctx, 5, -11, 4, 2, '#47592e'); } else if (!back) el(ctx, 5, -14, 4, 4, '#fffaf0', 1.3); if (!back) el(ctx, 16, -6, 10.5, 3.4, hat === 'cap' ? T.d : '#566a35', 2, 0.12); }
    else if (hat === 'bandana') { dome(ctx, '#3d9fe0', -6, 21); poly(ctx, KNOT, '#3d9fe0', 1.8); el(ctx, -6, -13, 1.6, 1.6, '#fff'); el(ctx, 3, -17, 1.6, 1.6, '#fff'); el(ctx, 10, -11, 1.6, 1.6, '#fff'); el(ctx, 1, -10, 1.6, 1.6, '#fff'); }
  }
  var WHITE = { b: '#fffaf0', d: '#d5cbe0', l: '#ffffff' };
  var FULLHATS = { hardhat: 1, beanie: 1, toque: 1, camocap: 1, cap: 1, bandana: 1 };

  // ---------- head ----------
  function headPath(ctx) {
    ctx.beginPath(); ctx.moveTo(0, -18); ctx.bezierCurveTo(12, -18, 19, -10, 18, 1); ctx.bezierCurveTo(17.5, 11, 12, 17, 3, 17); ctx.bezierCurveTo(-9, 17, -17, 12, -18, 1); ctx.bezierCurveTo(-19, -10, -12, -18, 0, -18); ctx.closePath();
  }
  function eye(ctx, x, y, rx, ry, L, S, z, lid, mood, side) {
    if (P.shut) { ctx.beginPath(); ctx.moveTo(x - rx, y); ctx.quadraticCurveTo(x, y + 4, x + rx, y); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke(); return; }
    var wide = P.wide || mood === 'scared', pr = wide ? 1.5 : z ? 2 : 2.8;
    if (wide) { rx += 0.8; ry += 1.2; }
    el(ctx, x, y, rx, ry, P.red ? '#ff5a4a' : z ? '#fbf6c4' : '#ffffff', 1.8);
    var px = x + 1 + P.look * 0.9, py = y + 0.8;
    if (!z) el(ctx, px, py, pr + 0.7, pr + 1, L.eye || '#4a2c1d');
    el(ctx, px, py, pr, pr + 0.2, P.red ? '#5a0a14' : '#1d1024'); el(ctx, px - 0.9, py - 1.3, 0.95, 0.95, '#fff');
    if (lid > 0 && !wide) { // droopy upper lid
      ctx.beginPath(); ctx.ellipse(x, y, rx + 0.2, ry + 0.2, 0, PI + 0.2 - lid * 0.35, TAU - 0.2 + lid * 0.35); ctx.closePath(); ctx.fillStyle = S.d; ctx.fill(); ctx.lineWidth = 1.7; ctx.strokeStyle = OUT; ctx.stroke();
    }
    if (L.lash) line(ctx, x + rx * side * 0.8, y - ry * 0.6, x + (rx + 2.6) * side, y - ry - 0.4, OUT, 1.7);
  }
  function mouth(ctx, m, x, y, z) {
    ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.beginPath();
    if (m === 'smile') { ctx.moveTo(x - 5, y - 1); ctx.quadraticCurveTo(x, y + 4.5, x + 5, y - 1.5); ctx.stroke(); }
    else if (m === 'grin') { ctx.moveTo(x - 6, y - 2); ctx.quadraticCurveTo(x, y - 0.5, x + 6, y - 2.4); ctx.quadraticCurveTo(x + 4, y + 5.5, x, y + 5.5); ctx.quadraticCurveTo(x - 5, y + 5, x - 6, y - 2); ctx.closePath(); ctx.fillStyle = '#7a1f3d'; ctx.fill(); ctx.stroke(); el(ctx, x, y + 3.2, 2.8, 1.5, '#ff7b8a'); }
    else if (m === 'frown') { ctx.moveTo(x - 4.5, y + 2); ctx.quadraticCurveTo(x, y - 3, x + 4.5, y + 1.6); ctx.stroke(); }
    else if (m === 'wavy') { ctx.moveTo(x - 5, y); ctx.quadraticCurveTo(x - 3, y - 3, x - 1, y); ctx.quadraticCurveTo(x + 1, y + 3, x + 5, y - 1); ctx.stroke(); }
    else if (m === 'chew') { var q = P.chew; ctx.moveTo(x - 3.5, y + q * 0.6); ctx.quadraticCurveTo(x, y + 1.4 + q, x + 3.5, y - q * 0.4); ctx.stroke(); }
    else if (m === 'o' || m === 'open') el(ctx, x, y + 0.8, m === 'o' ? 2.4 : 4, m === 'o' ? 2.6 : 3.8, '#7a1f3d', 1.8);
    else if (m === 'roar' || m === 'scream') {
      el(ctx, x, y + 0.6, 5.6, 5.4, '#6a1532', 2); el(ctx, x, y + 3.4, 3.2, 1.8, '#ff7b8a');
      if (m === 'roar') { ctx.fillStyle = '#fff8dc'; ctx.fillRect(x - 3.6, y - 3.8, 2.4, 2.6); ctx.fillRect(x + 0.6, y - 4, 2.4, 2.6); ctx.fillRect(x - 1, y + 3, 2.2, 2.2); } else { ctx.fillStyle = '#fff'; ctx.fillRect(x - 3.2, y - 4, 6.4, 1.8); }
    } else if (m === 'zed') { ctx.moveTo(x - 6, y - 0.4); ctx.quadraticCurveTo(x, y + 2.8, x + 5.5, y + 0.6); ctx.stroke(); ctx.fillStyle = '#fff8dc'; ctx.fillRect(x - 3.6, y + 0.8, 2.4, 3); ctx.fillRect(x + 1.8, y - 1.2, 2.2, 2.6); }
    else { ctx.moveTo(x - 4, y); ctx.lineTo(x + 4, y - 0.4); ctx.stroke(); }
  }
  function head(ctx, L, S, z, back, mood, role, t, cls) {
    if (P.mon) { monHead(ctx, L, S, back, mood, role, t); return; }
    var H = tone(L.hairColor), hat = role === 'cook' ? 'toque' : role === 'clean' ? 'bandana' : L.hat, full = !!FULLHATS[hat], i;
    if (!back && !(full && (L.hair === 'afro' || L.hair === 'bun'))) hairBack(ctx, L.hair, H, t);
    if (back) el(ctx, 17, 3, 3.6, 4.6, S.b, 1.9);
    headPath(ctx); ctx.fillStyle = S.b; ctx.fill();
    ctx.beginPath(); ctx.moveTo(-18, 0); ctx.bezierCurveTo(-17, 12, -9, 17, 3, 17); ctx.quadraticCurveTo(9, 17, 13, 13); ctx.quadraticCurveTo(-7, 14, -12, -4); ctx.closePath(); ctx.fillStyle = S.d; ctx.fill();
    headPath(ctx); ctx.lineWidth = 2.2; ctx.strokeStyle = OUT; ctx.stroke();
    if (back) { hairFront(ctx, L.hair, H, t, true, full, S); if (L.hair === 'ponytail' && !full) tail(ctx, H, 0, -8, -1, sin(t * 3) * 2); }
    else {
      if (!full) el(ctx, 7, -10, 5, 2.4, S.l);
      // beard sits under the mouth
      if (L.beard === 'full') {
        ctx.beginPath(); ctx.moveTo(-17, 2); ctx.quadraticCurveTo(-10, 8, -3, 7); ctx.quadraticCurveTo(5, 4.5, 11, 7); ctx.quadraticCurveTo(15, 7, 18, 3); ctx.quadraticCurveTo(19, 17, 9, 22); ctx.quadraticCurveTo(3, 25, -4, 21); ctx.quadraticCurveTo(-16, 17, -17, 2); ctx.closePath();
        ctx.fillStyle = H.b; ctx.fill(); ctx.lineWidth = 1.8; ctx.strokeStyle = OUT; ctx.stroke(); line(ctx, -4, 14, -3, 18, H.d, 1.6); line(ctx, 8, 15, 7, 19, H.d, 1.6);
      } else if (L.beard === 'goatee') el(ctx, 6, 16.5, 4.4, 4, H.b, 1.6);
      hairFront(ctx, L.hair, H, t, false, full, S);
      el(ctx, -16, 3, 3.8, 5, S.b, 1.9); el(ctx, -16, 3.4, 1.7, 2.6, S.d); // ear
      if (L.type === 'granny' || L.type === 'celeb') el(ctx, -16, 9.4, 1.8, 1.8, '#ffd257', 1);
      if (!z && mood !== 'angry') { ctx.globalAlpha *= 0.45; el(ctx, -7, 8.5, 3.4, 2, '#ff6f7d'); el(ctx, 14, 8, 2.4, 1.8, '#ff6f7d'); ctx.globalAlpha /= 0.45; }
      if (L.freckles && !z) { el(ctx, -5, 7, 0.7, 0.7, S.d); el(ctx, -8, 8, 0.7, 0.7, S.d); el(ctx, 13, 7, 0.7, 0.7, S.d); }
      // eyes
      if (L.glasses !== 'sun') {
        if (z) { el(ctx, -1, 6, 6, 3.6, '#6a4a78'); el(ctx, 11, 5, 4.6, 3, '#6a4a78'); }
        eye(ctx, -2, 0, z ? 6.4 : 5.2, z ? 7 : 6.2, L, S, z, z ? 0.9 : mood === 'angry' ? 0.7 : 0, mood, -1);
        eye(ctx, 11, 0, z ? 4.2 : 4.6, z ? 4.8 : 6, L, S, z, z ? 0.4 : mood === 'angry' ? 0.7 : 0, mood, 1);
      }
      // brows
      var by = P.wide || mood === 'scared' ? -11 : -9, tilt = mood === 'angry' || P.red ? 2.6 : mood === 'scared' || P.sweat ? -2.4 : z ? -1 : 0;
      if (!full || by > -10) { line(ctx, -7, by - tilt * 0.7, 2, by + tilt * 0.7, H.d === '#000000' ? OUT : mixTone(H.d, OUT, 0.4).b, 2.6); line(ctx, 8, by + tilt * 0.7, 15, by - tilt * 0.7, mixTone(H.d, OUT, 0.4).b, 2.6); }
      // nose
      if (z && L.scar > 0.7) { el(ctx, 5, 6, 1.1, 1.6, OUT); el(ctx, 8, 6, 1, 1.5, OUT); }
      else {
        ctx.beginPath(); var n = L.noseStyle;
        if (n === 'long') { ctx.moveTo(6, 0); ctx.quadraticCurveTo(12, 7, 9, 8); ctx.quadraticCurveTo(6, 9, 4.5, 7); } else if (n === 'wide') ctx.ellipse(6.5, 6, 4, 2.6, 0, 0, TAU); else if (n === 'pointy') { ctx.moveTo(5.5, 2); ctx.lineTo(11, 6.6); ctx.lineTo(5, 7.6); } else ctx.ellipse(7, 5.6, 2.6, 2.3, 0, 0, TAU);
        ctx.fillStyle = S.l; ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = OUT; ctx.stroke();
      }
      var m = P.mouth || (mood === 'angry' ? 'frown' : mood === 'scared' ? 'wavy' : mood === 'happy' ? 'grin' : z ? 'zed' : 'smile');
      mouth(ctx, m, 5.5, 11.5, z);
      if (m === 'chew') { el(ctx, -4, 10 + P.chew * 0.5, 3.6, 3 + P.chew * 0.5, S.l); el(ctx, 13, 9.6 - P.chew * 0.5, 2.8, 2.6 - P.chew * 0.4, S.l); }
      if (L.beard === 'stache') { el(ctx, 2, 8.8, 4.6, 2.2, H.b, 1.4, -0.25); el(ctx, 10, 8.6, 4.2, 2.1, H.b, 1.4, 0.25); }
      // glasses
      var g = L.glasses;
      if (g) {
        ctx.lineWidth = 2.2; ctx.strokeStyle = g === 'big' ? '#c2407a' : OUT; ctx.beginPath();
        if (g === 'square') { ctx.rect(-9, -6.4, 13, 12); ctx.rect(6.6, -6.2, 10.6, 11.4); } else { var r = g === 'big' ? 8.4 : 6.8; ctx.ellipse(-2.2, 0, r, r, 0, 0, TAU); ctx.moveTo(11.4 + r * 0.8, 0); ctx.ellipse(11.4, 0, r * 0.8, r, 0, 0, TAU); }
        if (g === 'sun') { ctx.fillStyle = '#33204a'; ctx.fill(); } ctx.stroke();
        line(ctx, -9, -1, -16, 0, g === 'big' ? '#c2407a' : OUT, 2);
        if (g === 'sun') { line(ctx, -6, -2, -2, -5, '#b58cff', 2); line(ctx, 9, -2, 12, -5, '#b58cff', 1.8); }
      }
      if (z) {
        line(ctx, -13, 7, -6, 12, OUT, 1.4); for (i = 0; i < 3; i++) line(ctx, -12.6 + i * 2.6, 9.6 + i * 1.6, -10.4 + i * 2.6, 6.6 + i * 1.6, OUT, 1.2); // cheek stitches
        if (cls === 'bruiser') { ctx.fillStyle = '#fff8dc'; ctx.fillRect(0, 8.4, 2.4, 4); ctx.fillRect(9, 8, 2.4, 4); }
      }
      if (mood === 'angry' && !z) { line(ctx, -13, -12, -9, -14, '#d8324a', 2); line(ctx, -12, -15, -10, -10, '#d8324a', 2); }
    }
    if (z && !full && hat !== 'nursecap' && L.scar < 0.62) { // exposed brain
      var bx = back ? 8 : -9; el(ctx, bx, -14.5, 7, 5.6, '#fff3d6', 2, -0.4); el(ctx, bx - 0.4, -15.6, 5.2, 4.2, '#f07fa0', 1.4, -0.4);
      ctx.beginPath(); ctx.moveTo(bx - 4, -15); ctx.quadraticCurveTo(bx - 1, -19, bx, -15); ctx.quadraticCurveTo(bx + 1, -12, bx + 3.6, -17); ctx.lineWidth = 1.2; ctx.strokeStyle = '#a8325a'; ctx.stroke();
    }
    if (cls === 'embalmer' && z) { ctx.beginPath(); ctx.moveTo(-18, -4); ctx.quadraticCurveTo(0, -15, 17, -9); ctx.lineWidth = 7; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = '#f7ead0'; ctx.stroke(); }
    if (hat) hatDraw(ctx, hat, L, back);
    if (!back) {
      if (P.drool) { el(ctx, 9.5, 17 + sin(t * 6), 1.7, 3.6 + sin(t * 6), '#b8f06a', 1); }
      if (P.sweat || mood === 'scared') { i = (t * 1.6) % 1; el(ctx, -20 - i * 4, -8 + i * 9, 1.9, 2.8, '#7fd4ff', 1.1); i = (t * 1.6 + 0.5) % 1; el(ctx, 21 + i * 4, -9 + i * 9, 1.9, 2.8, '#7fd4ff', 1.1); }
    }
    if (cls === 'star' && z) for (i = 0; i < 3; i++) { var q = (t * 0.8 + i * 0.33) % 1, s = sin(q * PI) * 5; twinkle(ctx, -20 + i * 20, -18 + (i & 1) * -9 + q * 4, s); }
  }
  function twinkle(ctx, x, y, s) {
    if (s < 0.4) return; ctx.beginPath(); ctx.moveTo(x, y - s); ctx.quadraticCurveTo(x, y, x + s, y); ctx.quadraticCurveTo(x, y, x, y + s); ctx.quadraticCurveTo(x, y, x - s, y); ctx.quadraticCurveTo(x, y, x, y - s); ctx.fillStyle = '#fff6b0'; ctx.fill();
  }
  function zzz(ctx, x, y, t) {
    for (var i = 0; i < 3; i++) {
      var q = (t * 0.45 + i / 3) % 1, s = 2.5 + q * 4, X = x + q * 14 + sin(q * 7) * 2, Y = y - q * 26;
      ctx.globalAlpha = sin(q * PI); ctx.beginPath(); ctx.moveTo(X - s, Y - s); ctx.lineTo(X + s, Y - s); ctx.lineTo(X - s, Y + s); ctx.lineTo(X + s, Y + s);
      ctx.lineWidth = 4.6; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 2.2; ctx.strokeStyle = '#d8f0ff'; ctx.stroke();
    }
  }

  // ---------- Halloween staff ----------
  var BONE = '#f2ead6';
  var SKIRT = [-10, -25, 10, -25, 16, -7, 11, -10, 8, -5, 3, -9, -1, -5, -5, -9, -9, -5, -12, -10, -16, -7];
  var ROBE = [-10, -25, 10, -25, 15, -6, 0, -4, -15, -6];
  var CAPE = [-11, -43, 11, -43, 22, -3, 15, -7, 9, -2, 0, -6, -9, -2, -15, -7, -22, -3];
  var LINING = [-10, -42, 10, -42, 18, -8, 9, -6, 0, -10, -9, -6, -18, -8];
  function cape(ctx, back) {
    poly(ctx, CAPE, '#1f1730', 2);
    if (back) { line(ctx, -5, -37, -10, -9, '#4a3a68', 2.2); line(ctx, 1, -36, 1, -11, '#4a3a68', 2); line(ctx, 6, -37, 11, -9, '#4a3a68', 2.2); line(ctx, -20, -4, -15, -8, '#d8243c', 2); line(ctx, 20, -4, 15, -8, '#d8243c', 2); }
    else poly(ctx, LINING, '#c01f38', 1.2);
  }
  function wolfTail(ctx, t) {
    var s = sin(t * 4) * 2;
    ctx.beginPath(); ctx.moveTo(-4, -22); ctx.quadraticCurveTo(-23, -24, -25 + s, -7); ctx.lineTo(-19 + s, -11); ctx.lineTo(-18 + s, -5); ctx.quadraticCurveTo(-13, -16, -3, -15); ctx.closePath();
    ctx.fillStyle = '#957a66'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke(); line(ctx, -22 + s, -10, -19 + s, -15, '#d8c8b6', 2.4);
  }
  function leaf(ctx, x, y, rot) { el(ctx, x, y, 4.6, 2.4, '#72b845', 1.3, rot); }
  function monTorso(ctx, L, S, back, t) {
    var m = P.mon, T = tone(L.shirt), i, y;
    if (m === 'witch') poly(ctx, SKIRT, T.b, 2);
    else if (m === 'wizard') { poly(ctx, ROBE, T.b, 2); line(ctx, -13, -7.5, 13, -7.5, '#ffd257', 2.4); }
    torsoPath(ctx); ctx.fillStyle = T.b; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
    if (m === 'skeleton') {
      line(ctx, back ? 0 : 2, -40, 0, -19, BONE, 3);
      for (i = 0; i < 3; i++) {
        y = -37 + i * 5.6;
        ctx.beginPath(); ctx.moveTo(-9, y + 2.5); ctx.quadraticCurveTo(-6, y - 2, 1, y); ctx.quadraticCurveTo(8, y - 2, 10, y + 2.5); ctx.lineWidth = 2.6; ctx.strokeStyle = BONE; ctx.stroke();
      }
      if (back) for (i = 0; i < 5; i++) el(ctx, 0, -39 + i * 4.6, 2.4, 1.6, BONE, 1);
      el(ctx, 0, -19.5, 7, 3, BONE, 1.3);
    } else if (m === 'witch') {
      line(ctx, -10.5, -23, 10.5, -23, '#8a3fd0', 3.6); if (!back) el(ctx, 3, -23, 2.6, 2.2, '#ffd257', 1.2);
      line(ctx, -5, -18, -8, -9, T.d, 1.8); line(ctx, 5, -18, 8, -9, T.d, 1.8);
    } else if (m === 'werewolf') {
      if (!back) { poly(ctx, [-5, -43, 8, -43, 5, -37, 3, -39, 1, -33, -2, -38], S.b, 1.4); line(ctx, -9, -31, -3, -26, S.b, 2.4); line(ctx, -8, -34, -2, -29, S.b, 2); }
      else { line(ctx, -5, -36, 2, -26, S.b, 2.4); line(ctx, 0, -38, 6, -29, S.b, 2); }
      poly(ctx, [-10.5, -20, -8, -15, -5, -19, -2, -14, 2, -19, 5, -15, 8, -19, 10.5, -20], T.b, 1.6);
    } else if (m === 'pumpkin') {
      ctx.beginPath(); ctx.moveTo(-8, -41); ctx.bezierCurveTo(12, -36, -13, -26, 7, -18); ctx.lineWidth = 2.4; ctx.strokeStyle = '#72b845'; ctx.stroke();
      leaf(ctx, -5, -30, 0.6); leaf(ctx, 6, -36, -0.5); leaf(ctx, 3, -22, -0.7); leaf(ctx, -8, -19, 0.9); leaf(ctx, 9, -19, -0.9);
    } else if (m === 'frank') {
      if (!back) { poly(ctx, [-3, -43, 3, -28, 9, -43], '#6b5a70', 1.4); line(ctx, -4, -42, 2, -27, OUT, 1.4); line(ctx, 10, -42, 4, -27, OUT, 1.4); el(ctx, 3, -23, 1.3, 1.3, '#cfd6e6', 0.8); }
      else line(ctx, 0, -40, 0, -19, T.d, 1.8);
      poly(ctx, [-9, -27, -4, -28, -3, -23, -8, -22], '#5c5270', 1.2);
    } else if (m === 'wizard') {
      line(ctx, -11, -24, 11, -24, '#ffd257', 3); star5(ctx, -6, -33, 3.4, '#ffe680'); star5(ctx, 6, -15, 3, '#ffe680'); star5(ctx, -8, -12, 2.4, '#ffe680');
      if (back) star5(ctx, 4, -34, 4, '#ffe680');
    } else if (m === 'dracula' && !back) {
      poly(ctx, [-4, -43, 3, -26, 10, -43], '#fffaf0', 1.4); poly(ctx, [-7, -27, -1, -34, 3, -27, 7, -34, 12, -27, 10, -20, -9, -20], '#8f1c34', 1.4); el(ctx, 3, -37, 2.2, 2.6, '#ff3b52', 1.2);
    }
  }
  function strokeFill(ctx, col, lw) { ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = lw; ctx.strokeStyle = OUT; ctx.stroke(); }
  function collar(ctx, back) {
    var s, k;
    for (k = 0; k < 2; k++) {
      s = k ? 1 : -1;
      poly(ctx, [s * 3, 21, s * 25, -5, s * 21, 17, s * 11, 23], '#1f1730', 2);
      if (!back) poly(ctx, [s * 7, 19, s * 22, 0, s * 19, 15, s * 11, 20], '#d8243c', 0);
    }
    if (back) {
      ctx.beginPath(); ctx.moveTo(-23, -3); ctx.quadraticCurveTo(0, 18, 23, -3); ctx.lineTo(19, 19); ctx.quadraticCurveTo(0, 27, -19, 19); ctx.closePath(); strokeFill(ctx, '#1f1730', 2);
      ctx.beginPath(); ctx.moveTo(-22, -2); ctx.quadraticCurveTo(0, 18, 22, -2); ctx.lineWidth = 2.6; ctx.strokeStyle = '#d8243c'; ctx.stroke();
    }
  }
  function monEyes(ctx, L, S, mood) {
    var lid = mood === 'angry' ? 0.7 : 0;
    eye(ctx, -2, 0, 5, 6, L, S, false, lid, mood, -1); eye(ctx, 11, 0, 4.4, 5.8, L, S, false, lid, mood, 1);
  }
  function brows(ctx, col, w, mood) {
    var tilt = mood === 'angry' || P.red ? 2.8 : mood === 'scared' || P.sweat ? -2.4 : 0;
    line(ctx, -8, -9 - tilt * 0.7, 2, -9 + tilt * 0.7, col, w); line(ctx, 8, -9 + tilt * 0.7, 16, -9 - tilt * 0.7, col, w);
  }
  function monMouth(mood, def) { return P.mouth || (mood === 'angry' ? 'frown' : mood === 'scared' ? 'wavy' : mood === 'happy' ? 'grin' : def); }
  function fangs(ctx, x, y) { poly(ctx, [x - 4.6, y, x - 1.8, y, x - 3.2, y + 5], '#ffffff', 1); poly(ctx, [x + 1.8, y - 0.4, x + 4.6, y - 0.4, x + 3.2, y + 4.6], '#ffffff', 1); }
  function skullHead(ctx, back, mood) {
    var i, open = P.mouth === 'roar' || P.mouth === 'scream' || P.mouth === 'open' ? 4 : P.mouth === 'chew' ? 1 + P.chew : 0;
    ctx.beginPath(); ctx.moveTo(-10, 8); ctx.lineTo(-9, 16 + open); ctx.quadraticCurveTo(3, 21 + open, 13, 16 + open); ctx.lineTo(14, 8); ctx.closePath(); strokeFill(ctx, BONE, 2);
    ctx.beginPath(); ctx.moveTo(-12, 11); ctx.bezierCurveTo(-24, -6, -14, -20, 1, -20); ctx.bezierCurveTo(17, -20, 24, -5, 16, 10); ctx.quadraticCurveTo(2, 14, -12, 11); ctx.closePath(); strokeFill(ctx, BONE, 2.2);
    if (back) { line(ctx, -2, -19, 2, -12, OUT, 1.4); line(ctx, 2, -12, -2, -7, OUT, 1.4); line(ctx, -2, -7, 1, -2, OUT, 1.4); line(ctx, -10, 8, 12, 8, '#b9ad93', 2); return; }
    el(ctx, -3, -1, 6.2, 6.8, '#24142e', 1.4); el(ctx, 11, -1, 4.8, 6, '#24142e', 1.4);
    var g = P.red ? '#ff3b3b' : '#7ff0ff';
    if (P.shut) { line(ctx, -6, 0, 0, 0, g, 1.8); line(ctx, 9, 0, 13, 0, g, 1.8); }
    else { el(ctx, -2 + P.look, 0, 2.2, 2.2, g); el(ctx, 11.5 + P.look, 0, 1.9, 1.9, g); }
    if (mood === 'angry' || P.red) { line(ctx, -10, -11, 2, -6, OUT, 2.4); line(ctx, 7, -6, 16, -11, OUT, 2.4); }
    poly(ctx, [5, 4, 8, 9, 2.5, 9], '#24142e', 0);
    if (open > 2) el(ctx, 3, 14, 7, 3.4, '#24142e', 1.4);
    line(ctx, -5, 12, 12, 12, OUT, 1.4); for (i = 0; i < 6; i++) line(ctx, -4 + i * 3, 10, -4 + i * 3, 14, OUT, 1.2);
  }
  function pumpkinHead(ctx, back, mood, t) {
    var f = 0.85 + sin(t * 5) * 0.15, i, glow = P.red ? '#ff7a3c' : '#ffe45c';
    ctx.save(); ctx.globalAlpha *= 0.22 * f; el(ctx, 0, -1, 29, 26, '#ffb52e'); ctx.restore();
    el(ctx, -11, 0, 11, 17, '#ee7a18', 2.2); el(ctx, 11, 0, 11, 17, '#ee7a18', 2.2); el(ctx, 0, 0, 14, 19, '#ff931f', 2.2);
    ctx.beginPath(); ctx.moveTo(-3, -17); ctx.quadraticCurveTo(-4, -28, 5, -29); ctx.lineTo(7, -24); ctx.quadraticCurveTo(2, -23, 3, -17); ctx.closePath(); strokeFill(ctx, '#5f8a34', 2);
    leaf(ctx, -8, -18, 0.3);
    if (back) {
      ctx.beginPath(); ctx.moveTo(-5, -16); ctx.quadraticCurveTo(-11, 0, -5, 16); ctx.moveTo(5, -16); ctx.quadraticCurveTo(11, 0, 5, 16); ctx.lineWidth = 2; ctx.strokeStyle = '#b9540f'; ctx.stroke();
      line(ctx, -15, -9, -18, 0, '#ffc15a', 2.2); return;
    }
    if (P.shut) { line(ctx, -10, -2, -1, -2, glow, 3); line(ctx, 8, -2, 15, -2, glow, 3); }
    else {
      var d = mood === 'angry' || P.red ? 4 : 0;
      poly(ctx, [-11, 1, -5.5, -9 + d, 0, 1], glow, 1.8); poly(ctx, [7, 1, 11.5, -8 + d, 16, 1], glow, 1.8);
    }
    poly(ctx, [2, 2, 5.5, 6, -1, 6], glow, 1.2);
    var o = P.mouth === 'roar' || P.mouth === 'scream' || P.mouth === 'open' ? 4 : P.mouth === 'chew' ? P.chew * 1.5 : 0;
    var sad = mood === 'angry' || mood === 'scared' ? -5 : 0;
    poly(ctx, [-11, 8, -6, 10 + sad / 2, -3, 8 + sad, 0, 11 + sad, 4, 8.5 + sad, 8, 11 + sad, 10, 8 + sad, 16, 8, 12, 14 + o, 8, 13 + o, 5, 16 + o, 1, 13 + o, -3, 15 + o, -6, 12 + o], glow, 1.8);
  }
  function monHead(ctx, L, S, back, mood, role, t) {
    var m = P.mon, H = tone(L.hairColor), hat = role === 'cook' ? 'toque' : role === 'clean' ? 'bandana' : null, i, s;
    if (m === 'skeleton') skullHead(ctx, back, mood);
    else if (m === 'pumpkin') { pumpkinHead(ctx, back, mood, t); hat = null; }
    else if (m === 'werewolf') {
      for (i = 0; i < 2; i++) { s = i ? 1 : -1; poly(ctx, [s * 5, -13, s * 18, -31, s * 19, -6], S.b, 2); if (!back) poly(ctx, [s * 10, -15, s * 16, -25, s * 16, -11], '#e2929a', 0); }
      poly(ctx, [-15, -9, -24, -3, -18, 0, -25, 8, -17, 8, -20, 16, -9, 14, 0, 21, 9, 14, 20, 16, 17, 8, 25, 8, 18, 0, 24, -3, 15, -9], S.b, 2);
      headPath(ctx); ctx.fillStyle = S.b; ctx.fill();
      if (back) { poly(ctx, [-9, -5, -5, 4, -2, -2, 0, 9, 3, -2, 6, 4, 9, -5, 0, -15], H.b, 0); line(ctx, -11, -12, -6, -15, S.l, 2.2); }
      else {
        poly(ctx, [-7, -17, -1, -10, 3, -17, 7, -10, 10, -16], H.b, 0);
        monEyes(ctx, L, S, mood); brows(ctx, H.d, 3.2, mood);
        el(ctx, 7, 10, 11, 7.6, '#d8c8b6', 2); el(ctx, 10, 5.6, 4.4, 3, '#2a1a28', 1.2); el(ctx, 9, 4.8, 1.4, 0.8, '#fff');
        var mw = monMouth(mood, 'smile'); mouth(ctx, mw, 8, 13, false); if (mw !== 'o') fangs(ctx, 8, 13);
      }
    } else if (m === 'frank') {
      for (i = 0; i < 2; i++) { s = i ? 1 : -1; line(ctx, s * 15, 9, s * 23, 9, OUT, 8); line(ctx, s * 15, 9, s * 23, 9, '#b9c2d6', 4.4); line(ctx, s * 23, 5, s * 23, 13, OUT, 6); line(ctx, s * 23, 5, s * 23, 13, '#dfe7f5', 2.6); }
      poly(ctx, [-18, -18, 19, -18, 19, 10, 13, 18, -12, 18, -18, 10], S.b, 2.2);
      if (back) {
        poly(ctx, [-19, -20, 20, -20, 20, 2, 14, -1, 9, 5, 3, 0, -3, 5, -9, 0, -15, 4, -19, 1], H.b, 2);
        line(ctx, -11, 11, 12, 11, OUT, 1.6); for (i = 0; i < 6; i++) line(ctx, -10 + i * 4, 8.5, -10 + i * 4, 13.5, OUT, 1.3);
      } else {
        monEyes(ctx, L, S, mood); brows(ctx, H.b, 4, mood);
        poly(ctx, [-19, -20, 20, -20, 20, -9, 15, -13, 11, -10, 6, -14, 1, -10, -4, -14, -9, -9, -13, -12, -13, 0, -19, 0], H.b, 2);
        line(ctx, -10, -17, 8, -17, '#4d4264', 2);
        el(ctx, 7, 6, 3, 2.6, S.l, 1.6);
        mouth(ctx, monMouth(mood, 'flat'), 4, 12.5, false);
        line(ctx, -15, 4, -8, 10, OUT, 1.4); for (i = 0; i < 3; i++) line(ctx, -14.6 + i * 2.6, 6.6 + i * 2.2, -12 + i * 2.6, 3.8 + i * 2.2, OUT, 1.2);
      }
    } else if (m === 'dracula') {
      if (!back) collar(ctx, false);
      for (i = 0; i < (back ? 2 : 1); i++) { s = i ? 1 : -1; poly(ctx, [s * 14, -2, s * 24, -8, s * 17, 9], S.b, 1.8); }
      headPath(ctx); strokeFill(ctx, S.b, 2.2);
      if (back) { cap(ctx, H, true, -1); line(ctx, -6, -15, -9, 6, '#4d3a68', 2); line(ctx, 3, -16, 2, 8, '#4d3a68', 2); }
      else {
        monEyes(ctx, L, S, mood);
        if (!P.shut) { el(ctx, -1 + P.look * 0.9, 0.8, 2.4, 2.6, '#ff2038'); el(ctx, 12 + P.look * 0.9, 0.8, 2.2, 2.6, '#ff2038'); }
        brows(ctx, H.b, 2.8, mood);
        poly(ctx, [-18, 6, -20, -12, -9, -21, 4, -22, 17, -17, 19, -3, 14, -11, 8, -13, 5, -6, 1, -13, -8, -12, -13, -6, -14, 6], H.b, 2);
        line(ctx, -9, -17, 4, -18, '#6a5590', 2);
        poly(ctx, [5.5, 1, 10, 7, 5, 7.6], S.l, 1.4);
        var md = monMouth(mood, 'smile'); mouth(ctx, md, 5.5, 11.5, false); if (md !== 'o') fangs(ctx, 5.5, 12);
      }
    } else { // witch and wizard
      var wz = m === 'wizard';
      if (!back) drape(ctx, H, wz ? 20 : 30, wz ? 18 : 22);
      headPath(ctx); strokeFill(ctx, S.b, 2.2);
      if (back) {
        drape(ctx, H, wz ? 28 : 31, wz ? 19 : 22); line(ctx, -6, -8, -8, 20, H.d, 1.8); line(ctx, 6, -8, 8, 20, H.d, 1.8);
      } else {
        monEyes(ctx, L, S, mood); brows(ctx, wz ? '#ffffff' : OUT, wz ? 4 : 2.4, mood);
        if (wz) {
          ctx.beginPath(); ctx.moveTo(-16, 3); ctx.quadraticCurveTo(-3, 12, 6, 8); ctx.quadraticCurveTo(14, 11, 18, 3); ctx.quadraticCurveTo(21, 22, 10, 28); ctx.lineTo(5, 39); ctx.lineTo(1, 30); ctx.quadraticCurveTo(-18, 26, -16, 3); ctx.closePath(); strokeFill(ctx, H.b, 2);
          line(ctx, -5, 18, -1, 27, H.d, 1.6); line(ctx, 10, 18, 7, 29, H.d, 1.6);
          mouth(ctx, monMouth(mood, 'flat'), 6, 13.5, false);
          el(ctx, 1, 9.6, 6, 2.8, H.b, 1.4, -0.25); el(ctx, 12, 9.2, 5, 2.6, H.b, 1.4, 0.25); el(ctx, 7, 5.6, 3.4, 3, S.l, 1.6);
        } else {
          poly(ctx, [-14, -12, 2, -13, -8, -7, -13, 4], H.b, 1.6);
          poly(ctx, [6, -1, 15, 8, 5, 7.6], S.b, 1.6); el(ctx, 11, 6, 1.1, 1.1, '#4f8a30');
          mouth(ctx, monMouth(mood, 'grin'), 4.5, 12, false);
        }
      }
      // signature hat
      var hc = wz ? '#2f55c4' : '#2c2140';
      ctx.beginPath(); ctx.moveTo(-15, -11);
      if (wz) { ctx.quadraticCurveTo(-8, -24, 2, -38); ctx.quadraticCurveTo(7, -25, 16, -12); }
      else { ctx.lineTo(-7, -30); ctx.lineTo(-18, -37); ctx.lineTo(5, -34); ctx.lineTo(15, -12); }
      ctx.closePath(); strokeFill(ctx, hc, 2);
      el(ctx, 0, -11, 26, 5.6, hc, 2);
      line(ctx, -13, -15, 14, -16, wz ? '#ffd257' : '#9a4fe0', 4.4);
      if (wz) { star5(ctx, 1, -25, 4.6, '#ffe680', 1); star5(ctx, -6, -19, 2.4, '#ffe680'); star5(ctx, 8, -19, 2, '#ffe680'); }
      else if (!back) { ctx.beginPath(); ctx.rect(1, -19, 7, 6); ctx.lineWidth = 2; ctx.strokeStyle = '#ffd257'; ctx.stroke(); }
      hat = null;
    }
    if (hat) hatDraw(ctx, hat, L, back);
    if (m === 'werewolf' && hat) for (i = 0; i < 2; i++) { s = i ? 1 : -1; poly(ctx, [s * 11, -15, s * 19, -31, s * 20, -10], S.b, 2); }
    if (m === 'dracula' && back) collar(ctx, true);
    if (!back) {
      if (P.drool) el(ctx, 9.5, 19 + sin(t * 6), 1.7, 3.6 + sin(t * 6), '#b8f06a', 1);
      if (P.sweat || mood === 'scared') { i = (t * 1.6) % 1; el(ctx, -23 - i * 4, -8 + i * 9, 1.9, 2.8, '#7fd4ff', 1.1); i = (t * 1.6 + 0.5) % 1; el(ctx, 24 + i * 4, -9 + i * 9, 1.9, 2.8, '#7fd4ff', 1.1); }
    }
  }

  // ---------- public: draw ----------
  function draw(ctx, c, t) {
    c = c || {}; t = t || 0;
    var L = c.look || DEFLOOK, z = !!c.zombie, dir = c.dir | 0, back = dir === 2 || dir === 3, flip = dir === 1 || dir === 2;
    var a = c.anim || 'idle', ph = typeof c.phase === 'number' ? c.phase : t, sd = L.seed || 0, cls = z ? (c.skinTone || L.skinTone || 'shambler') : null, mon = MON.hasOwnProperty(L.type) ? L.type : MON.hasOwnProperty(cls) ? cls : null;
    if (mon) cls = mon;
    var Z = ZC[cls] || ZC.shambler;
    var base = tone(L.skin).b, S = z || mon ? tone(Z.c) : c.infect > 0 ? mixTone(base, ZC.shambler.c, c.infect) : tone(base);
    if (a === 'sleep') back = false;
    var f = back ? -1 : 1, sx = (z ? Z.sx : 1) * (L.build || 1), sy = z ? Z.sy : 1, mood = c.mood || 'ok', role = c.role;
    pose(a, ph, t, z, sd, f, c);
    P.mon = mon;
    ctx.save();
    if (typeof c.alpha === 'number') ctx.globalAlpha *= c.alpha < 0 ? 0 : c.alpha > 1 ? 1 : c.alpha;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    var sh = 1 + P.jump * 0.02, wide = P.sleep ? 2.3 : 1;
    el(ctx, 0, 0, 18 * sx * sh * wide, 7.5 * sh, 'rgba(34,12,48,.14)'); el(ctx, 0, 0, 14 * sx * sh * wide, 5.4 * sh, 'rgba(34,12,48,.24)');
    ctx.save();
    if (flip) ctx.scale(-1, 1);
    ctx.scale(sx, sy);
    if (P.sleep) { ctx.translate(44, -10); ctx.rotate(-PI / 2); }
    ctx.translate(P.x, P.jump);
    var hy = -19 + P.y;
    if (mon === 'dracula' && !back) { ctx.save(); ctx.translate(0, P.y); cape(ctx, false); ctx.restore(); }
    leg(ctx, 5, hy, P.lfx, P.lfy, L, S, z, f); leg(ctx, -5, hy, P.lnx, P.lny, L, S, z, f);
    ctx.translate(0, -20 + P.y); ctx.rotate(P.lean); ctx.translate(0, 20);
    var h1 = P.held === 'claw' ? 'claw' : null;
    if (back) {
      if (P.front) { arm(ctx, 9, -37, P.fx, P.fy, P.fb, L, S, z, c, t, P.held2 || h1, 0); arm(ctx, -9, -37, P.nx, P.ny, P.nb, L, S, z, c, t, P.held, P.ha); }
      torso(ctx, L, S, z, true, role, t, cls);
      if (mon === 'dracula') cape(ctx, true); else if (mon === 'werewolf') wolfTail(ctx, t);
      if (!P.front) { arm(ctx, -10.5, -37, P.nx, P.ny, P.nb, L, S, z, c, t, P.held, P.ha); arm(ctx, 10.5, -37, P.fx, P.fy, P.fb, L, S, z, c, t, null, 0); }
    } else {
      if (!P.over) arm(ctx, 10, -37, P.fx, P.fy, P.fb, L, S, z, c, t, P.held2 || h1, 0);
      torso(ctx, L, S, z, false, role, t, cls);
      if (P.over === 1) arm(ctx, 10, -37, P.fx, P.fy, P.fb, L, S, z, c, t, P.held2 || h1, 0);
      if (P.held === 'bat' && a !== 'fight') { arm(ctx, -10.5, -37, P.nx, P.ny, P.nb, L, S, z, c, t, P.held, P.ha); }
    }
    ctx.save(); ctx.translate(1 + P.hx, -45 + P.hy); ctx.rotate(P.hr); ctx.translate(0, -15);
    head(ctx, L, S, z, back, mood, role, t, cls); ctx.restore();
    if (!back) {
      if (!(P.held === 'bat' && a !== 'fight')) arm(ctx, -10.5, -37, P.nx, P.ny, P.nb, L, S, z, c, t, P.held, P.ha);
      if (P.over === 2) arm(ctx, 10, -37, P.fx, P.fy, P.fb, L, S, z, c, t, h1, 0);
    }
    ctx.restore();
    if (c.infect > 0 && a === 'infect') for (var i = 0; i < 5; i++) { // toxic bubbles
      var q = (t * 1.1 + i * 0.2) % 1; el(ctx, sin(i * 2.4 + t) * 20, -14 - q * 70, 2 + (i % 3), 2 + (i % 3), '#a6ef4f', 1.3);
    }
    if (P.zzz) { if (P.sleep) zzz(ctx, flip ? 24 : -26, -30, t); else zzz(ctx, flip ? -14 : 12, -82, t); }
    ctx.restore();
  }

  // ---------- public: portrait ----------
  function portrait(ctx, look, zombie, size, t, mood) {
    var L = look || DEFLOOK, z = !!zombie; t = t || 0; size = size || 64;
    var cls = z ? (L.skinTone || 'shambler') : null, mon = MON.hasOwnProperty(L.type) ? L.type : MON.hasOwnProperty(cls) ? cls : null;
    if (mon) cls = mon;
    var Z = ZC[cls] || ZC.shambler, S = z || mon ? tone(ZC[cls] ? Z.c : L.skin) : tone(L.skin), k = size / 68, tt = t + (L.seed || 0);
    resetPose(); P.shut = (tt % 3.7) < 0.13; P.look = sin(tt * 0.7) * 0.8; P.drool = z && mood === 'angry'; P.mon = mon;
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.rect(-size / 2, -size / 2, size, size); ctx.clip();
    ctx.scale(k, k); ctx.translate(-1, 63.5);
    ctx.save(); ctx.translate(0, sin(tt * 2.2) * 0.5); if (z) ctx.scale(1 + (Z.sx - 1) * 0.4, 1);
    if (mon === 'dracula') cape(ctx, false);
    seg(ctx, 11, -36, 14, -28, 14, -18, 7, tone(L.shirt).b); seg(ctx, -11, -36, -14, -28, -14, -18, 7, tone(L.shirt).b);
    torso(ctx, L, S, z, false, L.role || null, t, cls);
    ctx.translate(1, -45); ctx.rotate(sin(tt * 1.1) * (z ? 0.06 : 0.025)); ctx.translate(0, -15);
    head(ctx, L, S, z, false, mood || 'ok', L.role || null, t, cls);
    ctx.restore(); ctx.restore();
  }

  DH.Chars = { randomLook: randomLook, draw: draw, portrait: portrait, hairStyles: HAIRS, zombieClasses: ZC };
})();
