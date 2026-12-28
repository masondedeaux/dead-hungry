/* Dead Hungry - town map, rival buildings and raid battle scene */
window.DH = window.DH || {};
(function () {
  'use strict';
  var DH = window.DH, OUT = '#2a1633', TAU = Math.PI * 2;
  var K = 0.87, Q = 0.45;

  /* ---------- helpers ---------- */
  function rng(seed) {
    return function () { seed = (seed * 16807) % 2147483647; return (seed & 0xfffffff) / 0x10000000; };
  }
  function paint(c, fill, lw, stroke) {
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (lw) { c.lineWidth = lw; c.strokeStyle = stroke || OUT; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
  }
  function poly(c, pts, fill, lw, stroke) {
    c.beginPath();
    for (var i = 0; i < pts.length; i++) { if (i) c.lineTo(pts[i][0], pts[i][1]); else c.moveTo(pts[i][0], pts[i][1]); }
    c.closePath(); paint(c, fill, lw, stroke);
  }
  function line(c, pts, col, lw) {
    c.beginPath();
    for (var i = 0; i < pts.length; i++) { if (i) c.lineTo(pts[i][0], pts[i][1]); else c.moveTo(pts[i][0], pts[i][1]); }
    paint(c, null, lw, col);
  }
  function ell(c, x, y, rx, ry, fill, lw, stroke, rot) {
    c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot || 0, 0, TAU); paint(c, fill, lw, stroke);
  }
  function box(c, x, y, w, h, r, fill, lw, stroke) {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    c.beginPath(); c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
    paint(c, fill, lw, stroke);
  }
  function glow(c, x, y, r, rgb, a) {
    var g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function text(c, s, x, y, px, fill, lw, stroke) {
    c.font = '900 ' + px + 'px "Lilita One","Bangers","Arial Black",Impact,sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    if (lw) { c.lineWidth = lw; c.strokeStyle = stroke || OUT; c.strokeText(s, x, y); }
    c.fillStyle = fill; c.fillText(s, x, y);
  }
  function mk(w, h) {
    var cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h)); return cv;
  }
  function iso(x, y, z) { return [(x - y) * K, 50 + (x + y) * Q - z]; }
  function block(c, x0, y0, x1, y1, z0, z1, cL, cR, cT) {
    poly(c, [iso(x0, y1, z0), iso(x1, y1, z0), iso(x1, y1, z1), iso(x0, y1, z1)], cL, 3);
    poly(c, [iso(x1, y1, z0), iso(x1, y0, z0), iso(x1, y0, z1), iso(x1, y1, z1)], cR, 3);
    poly(c, [iso(x0, y1, z1), iso(x1, y1, z1), iso(x1, y0, z1), iso(x0, y0, z1)], cT, 3);
  }
  // draw flat art on a wall: u runs left to right, y goes up as negative
  function face(c, side, x, y, z, fn) {
    var p = iso(x, y, z); c.save(); c.translate(p[0], p[1]);
    c.transform(K, side === 'L' ? Q : -Q, 0, 1, 0, 0); fn(c); c.restore();
  }
  function win(c, u, y, w, h, lit, frame) {
    box(c, u, y, w, h, 2, lit ? '#ffb43a' : '#3b2c4d', 2.5, frame || OUT);
    if (lit) { c.fillStyle = 'rgba(255,244,170,.75)'; c.fillRect(u + 2, y + 2, w * 0.4, h * 0.45); }
    line(c, [[u + w / 2, y], [u + w / 2, y + h]], frame || OUT, 1.6);
  }
  function door(c, u, w, h, col, boards) {
    box(c, u, -h, w, h, 3, col, 2.5);
    c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(u + 3, -h + 3, w - 6, h * 0.35);
    ell(c, u + w - 5, -h * 0.42, 1.8, 1.8, '#ffd84a', 1);
    if (boards) {
      [[-0.8, 5], [-0.35, -4]].forEach(function (b) {
        poly(c, [[u - 5, h * b[0]], [u + w + 5, h * b[0] + b[1]], [u + w + 5, h * b[0] + b[1] + 7], [u - 5, h * b[0] + 7]], '#b98046', 2);
      });
    }
  }
  function awning(c, u0, u1, y, a, b) {
    var n = 6, w = (u1 - u0) / n;
    for (var i = 0; i < n; i++) {
      var x = u0 + i * w;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + w, y); c.lineTo(x + w, y + 9);
      c.arc(x + w / 2, y + 9, w / 2, 0, Math.PI); c.closePath(); paint(c, i % 2 ? a : b, 1.8);
    }
  }
  function smoke(c, x, y, t, col, n, rise) {
    for (var i = 0; i < n; i++) {
      var p = (t * 0.35 + i / n) % 1;
      c.globalAlpha *= 1; c.save(); c.globalAlpha = c.globalAlpha * (1 - p) * 0.65;
      ell(c, x + Math.sin(p * 5 + i) * 6 + p * 8, y - p * rise, 4 + p * 9, 4 + p * 8, col); c.restore();
    }
  }

  /* ---------- restaurant buildings (200 x 200 design box) ---------- */
  var B = {};
  B.home = function (c, t, lit, cd) {
    var S = 44;
    block(c, -S, -S, S, S, 0, 48, '#8d49b8', '#5f2c86', '#3d8f4b');
    face(c, 'L', -S, S, 0, function () {
      c.fillStyle = '#4a2070'; c.fillRect(2, -9, 84, 8);
      win(c, 7, -34, 24, 20, lit); door(c, 37, 18, 34, '#6fd24a', cd); win(c, 61, -34, 21, 20, lit);
      awning(c, 3, 85, -47, '#62d14a', '#3c1c5c');
    });
    face(c, 'R', S, S, 0, function () {
      c.fillStyle = '#3b195a'; c.fillRect(2, -9, 84, 8);
      win(c, 12, -36, 26, 20, lit); win(c, 50, -36, 26, 20, lit);
      poly(c, [[42, -14], [45, -2], [40, -8], [38, -1]], '#7dff5a');
    });
    block(c, -S + 7, -S + 7, S - 7, S - 7, 46, 51, '#54b85a', '#2f7440', '#2f7440');
    var on = lit && Math.sin(t * 9) + Math.sin(t * 23) > -1.7;
    if (on) glow(c, 0, -38, 62, '120,255,90', 0.42);
    line(c, [[-24, 5], [-24, -20]], OUT, 6); line(c, [[24, 5], [24, -20]], OUT, 6);
    box(c, -46, -28, 92, 25, 7, '#3a1657', 3.5);
    box(c, -42, -24, 84, 17, 5, null, 2, on ? '#8dff5c' : '#557a4a');
    text(c, ((window.DH.cafeName && window.DH.cafeName()) || 'Dead Hungry').toUpperCase(), 0, -15, Math.min(11, 135 / Math.max(11, ((window.DH.cafeName && window.DH.cafeName()) || '').length)), on ? '#d8ff9a' : '#8b9f7a');
    // skull with a fork through it
    c.save(); c.translate(0, -56); c.rotate(Math.sin(t * 1.5) * 0.04);
    c.save(); c.rotate(0.7); line(c, [[0, 34], [0, -26]], OUT, 8); line(c, [[0, 33], [0, -26]], '#dfe6f2', 4);
    [-6, 0, 6].forEach(function (x) { line(c, [[x, -24], [x, -38]], OUT, 6); line(c, [[x, -24], [x, -37]], '#dfe6f2', 2.6); });
    line(c, [[-6, -24], [6, -24]], '#dfe6f2', 3); c.restore();
    box(c, -11, 8, 22, 15, 4, '#efe9d2', 3); ell(c, 0, -2, 22, 19, '#fffbe6', 3.5);
    c.fillStyle = '#efe9d2'; c.fillRect(-9, 9, 18, 8);
    ell(c, -8, 0, 6, 7, on ? '#59e03a' : OUT, 2.5); ell(c, 8, 0, 6, 7, on ? '#59e03a' : OUT, 2.5);
    poly(c, [[0, 6], [-3, 11], [3, 11]], OUT);
    line(c, [[-4, 16], [-4, 22]], OUT, 1.8); line(c, [[4, 16], [4, 22]], OUT, 1.8); c.restore();
  };
  B.sunny = function (c, t, lit, cd) {
    var S = 44;
    block(c, -S, -S, S, S, 0, 44, '#ffd23f', '#e09a1e', '#fff0b8');
    face(c, 'L', -S, S, 0, function () {
      c.fillStyle = '#fff6d8'; c.fillRect(2, -10, 84, 9);
      win(c, 7, -32, 24, 19, lit, '#a35312'); door(c, 37, 18, 32, '#ff7d3b', cd); win(c, 61, -32, 21, 19, lit, '#a35312');
      awning(c, 3, 85, -44, '#ff8a3c', '#fffdf0');
    });
    face(c, 'R', S, S, 0, function () {
      ell(c, 44, -22, 15, 15, '#fff3a6', 3);
      for (var i = 0; i < 8; i++) { var a = i * TAU / 8; line(c, [[44 + Math.cos(a) * 18, -22 + Math.sin(a) * 17], [44 + Math.cos(a) * 23, -22 + Math.sin(a) * 20]], '#fff3a6', 3); }
      ell(c, 39, -24, 2, 3, OUT); ell(c, 49, -24, 2, 3, OUT);
      c.beginPath(); c.arc(44, -20, 7, 0.2, Math.PI - 0.2); paint(c, null, 2);
    });
    ell(c, 0, 6, 62, 23, '#fffdf4', 3.5);
    for (var i = 0; i < 5; i++) {
      var y = 0 - i * 12, x = [0, 4, -3, 3, 0][i], r = 50 - i * 1.5;
      ell(c, x, y + 5, r, 18, '#b5661f', 3); ell(c, x, y, r, 17, '#f0a94a', 2.5); ell(c, x, y - 1, r - 8, 12, '#ffc66b');
    }
    c.beginPath(); c.moveTo(-34, -50); c.quadraticCurveTo(0, -66, 34, -50); c.quadraticCurveTo(42, -44, 37, -20);
    c.quadraticCurveTo(32, -14, 29, -24); c.quadraticCurveTo(26, -38, 14, -36); c.quadraticCurveTo(10, -6, 3, -10);
    c.quadraticCurveTo(-2, -34, -14, -36); c.quadraticCurveTo(-24, -16, -30, -26); c.closePath(); paint(c, '#8a3a12', 3);
    line(c, [[-22, -50], [-6, -54]], 'rgba(255,220,170,.75)', 4);
    poly(c, [[-14, -58], [2, -51], [2, -62], [-14, -69]], '#ffe25e', 2.5); poly(c, [[2, -51], [16, -58], [16, -69], [2, -62]], '#f2bd2e', 2.5);
    poly(c, [[-14, -69], [2, -62], [16, -69], [0, -76]], '#fff6a8', 2.5);
    smoke(c, 0, -76, t, '#fff4d6', 3, 20);
  };
  B.bbq = function (c, t, lit, cd) {
    var S = 44, z = 40, r = 74;
    // smokestack behind the roof
    box(c, -52, -78, 19, 74, 3, '#55496a', 3.5); box(c, -56, -84, 27, 10, 3, '#74668c', 3);
    c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(-48, -72, 4, 50);
    smoke(c, -42, -84, t, '#b9a9c9', 4, 26);
    block(c, -S, -S, S, S, 0, z, '#d8372f', '#a3221f', '#7c1b1b');
    poly(c, [iso(S, S, z), iso(S, -S, z), iso(S, 0, r)], '#b92a25', 3);
    poly(c, [iso(-S - 5, S + 7, z - 5), iso(S + 5, S + 7, z - 5), iso(S + 5, 0, r + 3), iso(-S - 5, 0, r + 3)], '#6b4a5e', 3.5);
    for (var i = 1; i < 5; i++) { var f = i / 5; line(c, [iso(-S - 5, (S + 7) * (1 - f), z - 5 + (r + 8 - z) * f), iso(S + 5, (S + 7) * (1 - f), z - 5 + (r + 8 - z) * f)], '#4b3047', 2); }
    line(c, [iso(S + 3, S + 6, z - 4), iso(S + 3, 0, r + 1), iso(S + 3, -S - 6, z - 4)], OUT, 8);
    line(c, [iso(S + 3, S + 6, z - 4), iso(S + 3, 0, r + 1), iso(S + 3, -S - 6, z - 4)], '#fff1dc', 4);
    face(c, 'L', -S, S, 0, function () {
      for (var i = 1; i < 8; i++) line(c, [[i * 11, -1], [i * 11, -30]], 'rgba(60,10,20,.4)', 1.5);
      win(c, 8, -27, 22, 16, lit, '#fff1dc'); win(c, 58, -27, 22, 16, lit, '#fff1dc'); door(c, 35, 18, 28, '#7a3b22', cd);
    });
    face(c, 'R', S, S, 0, function () {
      box(c, 24, -34, 40, 33, 1, '#8f1d1d', 3, '#fff1dc'); line(c, [[24, -34], [64, -1]], '#fff1dc', 3); line(c, [[64, -34], [24, -1]], '#fff1dc', 3);
      win(c, 36, -55, 16, 13, lit, '#fff1dc');
    });
    // pig sign
    c.save(); c.translate(-10, -50 + Math.sin(t * 2) * 1.2); line(c, [[0, 14], [0, 40]], OUT, 6);
    ell(c, 0, 0, 27, 23, '#ff9fb4', 3.5);
    poly(c, [[-22, -12], [-26, -30], [-8, -21]], '#f27a97', 3); poly(c, [[22, -12], [26, -30], [8, -21]], '#f27a97', 3);
    ell(c, 0, 6, 12, 9, '#f27a97', 2.5); ell(c, -4, 6, 2, 3, OUT); ell(c, 4, 6, 2, 3, OUT);
    ell(c, -10, -6, 4, 5, '#fff', 2); ell(c, 10, -6, 4, 5, '#fff', 2); ell(c, -9, -5, 2, 2.5, OUT); ell(c, 9, -5, 2, 2.5, OUT);
    box(c, -17, -34, 34, 13, 4, '#fff', 2.5); c.restore();
  };
  function pagoda(c, s, z, top, h) {
    var o = s + 12, a = iso(-o, o, z + 5), b = iso(o, o, z), d = iso(o, -o, z + 5);
    var m1 = iso(0, o, z - 4), m2 = iso(o, 0, z - 4), p = iso(-top, top, z + h), q = iso(top, top, z + h), r = iso(top, -top, z + h);
    c.beginPath(); c.moveTo(a[0], a[1] - 5); c.quadraticCurveTo(m1[0], m1[1] + 3, b[0], b[1]); c.lineTo(q[0], q[1]); c.lineTo(p[0], p[1]);
    c.quadraticCurveTo((a[0] + p[0]) / 2 + 6, (a[1] + p[1]) / 2 + 7, a[0], a[1] - 5); c.closePath(); paint(c, '#2f8f96', 3.5);
    c.beginPath(); c.moveTo(d[0], d[1] - 5); c.quadraticCurveTo(m2[0], m2[1] + 3, b[0], b[1]); c.lineTo(q[0], q[1]); c.lineTo(r[0], r[1]);
    c.quadraticCurveTo((d[0] + r[0]) / 2 - 6, (d[1] + r[1]) / 2 + 7, d[0], d[1] - 5); c.closePath(); paint(c, '#1f6673', 3.5);
    poly(c, [p, q, r, iso(-top, -top, z + h)], '#3fb0b0', 3);
  }
  B.sushi = function (c, t, lit, cd) {
    var S = 38;
    block(c, -S, -S, S, S, 0, 34, '#fff0dc', '#d9b9a8', '#d9b9a8');
    face(c, 'L', -S, S, 0, function () {
      line(c, [[3, 0], [3, -32]], '#c0282f', 5); line(c, [[73, 0], [73, -32]], '#c0282f', 5);
      win(c, 9, -26, 17, 17, lit, '#7a2430'); door(c, 30, 17, 27, '#c0282f', cd); win(c, 51, -26, 17, 17, lit, '#7a2430');
    });
    face(c, 'R', S, S, 0, function () { win(c, 10, -26, 22, 17, lit, '#7a2430'); win(c, 44, -26, 22, 17, lit, '#7a2430'); });
    pagoda(c, S, 33, 24, 17);
    block(c, -22, -22, 22, 22, 50, 62, '#fff0dc', '#d9b9a8', '#d9b9a8');
    pagoda(c, 21, 61, 13, 12);
    [-1, 1].forEach(function (s) {
      var x = s * 66, y = 18 + Math.sin(t * 2 + s) * 2; if (lit) glow(c, x, y + 8, 20, '255,120,60', 0.5);
      line(c, [[x, y - 8], [x, y]], OUT, 2); ell(c, x, y + 7, 8, 9, lit ? '#ff5a3c' : '#6b3340', 2.5); line(c, [[x - 6, y + 7], [x + 6, y + 7]], '#ffd070', 2);
    });
    // giant salmon nigiri
    c.save(); c.translate(0, -52 + Math.sin(t * 1.6) * 1.5); c.rotate(-0.08);
    box(c, -36, -6, 72, 24, 12, '#fffdf2', 3.5);
    for (var i = 0; i < 9; i++) ell(c, -28 + i * 7, 9 + (i % 3) * 2, 3, 1.6, '#e3dcc8');
    c.beginPath(); c.moveTo(-44, 3); c.quadraticCurveTo(-38, -28, 0, -27); c.quadraticCurveTo(38, -28, 44, 3); c.quadraticCurveTo(20, -8, 0, -5); c.quadraticCurveTo(-22, -8, -44, 3); c.closePath(); paint(c, '#ff7b45', 3.5);
    [-24, -10, 5, 20].forEach(function (x) { line(c, [[x, -8], [x + 7, -22]], '#ffd0ae', 3.5); });
    poly(c, [[-7, -27], [7, -27], [8, 18], [-8, 18]], '#23402f', 3); c.restore();
  };
  B.french = function (c, t, lit, cd) {
    var S = 42;
    block(c, -S, -S, S, S, 0, 46, '#f3e3ee', '#bfa0c4', '#bfa0c4');
    face(c, 'L', -S, S, 0, function () {
      win(c, 7, -30, 22, 22, lit, '#3a4a86'); door(c, 34, 17, 31, '#3a4a86', cd); win(c, 57, -30, 21, 22, lit, '#3a4a86'); awning(c, 2, 82, -44, '#e0405a', '#fffaf5');
    });
    face(c, 'R', S, S, 0, function () { win(c, 10, -32, 24, 22, lit, '#3a4a86'); win(c, 48, -32, 24, 22, lit, '#3a4a86'); awning(c, 2, 82, -44, '#b52c49', '#dccbd8'); });
    var o = S + 3, i = 28, z = 46, h = 26;
    poly(c, [iso(-o, o, z), iso(o, o, z), iso(i, i, z + h), iso(-i, i, z + h)], '#5a6bb0', 3.5);
    poly(c, [iso(o, o, z), iso(o, -o, z), iso(i, -i, z + h), iso(i, i, z + h)], '#3d4785', 3.5);
    poly(c, [iso(-i, i, z + h), iso(i, i, z + h), iso(i, -i, z + h), iso(-i, -i, z + h)], '#7383c6', 3);
    [-18, 18].forEach(function (u) {
      var a = iso(u, 38, z + 4), b = iso(38, u, z + 4);
      box(c, a[0] - 7, a[1] - 16, 14, 16, 6, lit ? '#ffc04a' : '#3b2c4d', 3, '#fff3e6'); box(c, b[0] - 7, b[1] - 16, 14, 16, 6, lit ? '#ffb03a' : '#3b2c4d', 3, '#d9c4da');
    });
    // tiny Eiffel tower
    c.save(); c.translate(0, -24);
    c.beginPath(); c.moveTo(-24, 6); c.quadraticCurveTo(-7, -20, -2, -64); c.lineTo(2, -64); c.quadraticCurveTo(7, -20, 24, 6); c.lineTo(13, 6); c.quadraticCurveTo(0, -18, -13, 6); c.closePath(); paint(c, '#e0a24a', 3.5);
    box(c, -14, -16, 28, 5, 1, '#ffcf70', 2); box(c, -8, -36, 16, 4, 1, '#ffcf70', 2);
    line(c, [[-7, -20], [5, -32]], '#8a5524', 1.8); line(c, [[7, -20], [-5, -32]], '#8a5524', 1.8);
    if (lit) for (var k = 0; k < 6; k++) if (Math.sin(t * 6 + k * 2.1) > 0) ell(c, (k % 2 ? 1 : -1) * (13 - k * 2), -4 - k * 9, 2, 2, '#fffbd0');
    ell(c, 0, -66, 3, 3, Math.sin(t * 4) > 0 && lit ? '#ff5a5a' : '#8f2b3a', 2); c.restore();
  };
  B.crab = function (c, t, lit, cd) {
    ell(c, 0, 72, 86, 20, 'rgba(90,230,90,.28)');
    // hull
    c.beginPath(); c.moveTo(-88, 16); c.quadraticCurveTo(-50, 42, 10, 40); c.quadraticCurveTo(60, 36, 92, 2); c.quadraticCurveTo(86, 58, 50, 82);
    c.quadraticCurveTo(0, 94, -52, 80); c.quadraticCurveTo(-82, 60, -88, 16); c.closePath(); paint(c, '#2f8fc4', 4);
    c.save(); c.clip(); c.fillStyle = '#c23b34'; c.fillRect(-100, 70, 200, 40); c.fillStyle = 'rgba(20,20,70,.28)'; c.fillRect(30, 0, 90, 100);
    [50, 61].forEach(function (y) { c.beginPath(); c.moveTo(-90, y - 18); c.quadraticCurveTo(0, y + 12, 95, y - 30); paint(c, null, 2, '#1d5f8d'); }); c.restore();
    c.beginPath(); c.moveTo(-88, 16); c.quadraticCurveTo(-50, 42, 10, 40); c.quadraticCurveTo(60, 36, 92, 2); paint(c, null, 9); paint(c, null, 4.5, '#ffe9b8');
    door(c, -16, 1, 1, OUT); box(c, -18, 44, 25, 40, 11, '#8a5a34', 3);
    if (cd) { line(c, [[-24, 54], [13, 60]], OUT, 10); line(c, [[-24, 54], [13, 60]], '#b98046', 6); line(c, [[-24, 74], [13, 68]], OUT, 10); line(c, [[-24, 74], [13, 68]], '#b98046', 6); }
    [-58, 30, 58].forEach(function (x) { ell(c, x, x > 50 ? 45 : 53, 9, 9, lit ? '#ffb43a' : '#3b2c4d', 4, '#ffe9b8'); });
    // cabin
    poly(c, [[-48, 32], [6, 39], [6, -4], [-48, -10]], '#d9a066', 3.5); poly(c, [[6, 39], [48, 28], [48, -12], [6, -4]], '#a86f42', 3.5);
    [2, 14, 26].forEach(function (y) { line(c, [[-47, y - 6], [6, y], [47, y - 9]], '#7c4c2e', 1.6); });
    box(c, -38, 0, 19, 18, 2, lit ? '#ffb43a' : '#3b2c4d', 3); box(c, 19, 0, 18, 17, 2, lit ? '#ff9f2e' : '#3b2c4d', 3);
    poly(c, [[-56, -8], [6, 2], [56, -10], [0, -24]], '#e8564a', 3.5);
    line(c, [[62, 14], [66, -70]], OUT, 7); line(c, [[62, 14], [66, -70]], '#c68a52', 3.5);
    var f = Math.sin(t * 4) * 4; poly(c, [[66, -70], [92, -64 + f], [66, -52]], '#fff', 3); ell(c, 74, -62 + f * 0.4, 3, 3, OUT);
    // giant crab
    c.save(); c.translate(-4, -38 + Math.sin(t * 2) * 1.5);
    [-1, 1].forEach(function (s) {
      for (var i = 0; i < 3; i++) { var p = [[s * 24, 6 + i * 4], [s * (40 + i * 2), 4 + i * 8], [s * (44 - i * 3), 16 + i * 6]]; line(c, p, OUT, 7); line(c, p, '#ff6a3c', 3.5); }
      var w = Math.sin(t * 3 + s) * 0.15; c.save(); c.translate(s * 30, -8); c.rotate(s * (0.5 + w)); line(c, [[0, 4], [0, -16]], OUT, 10); line(c, [[0, 4], [0, -16]], '#ff6a3c', 5.5);
      c.beginPath(); c.arc(0, -28, 14, -1.1, Math.PI + 1.1 + 1); c.lineTo(0, -28); c.closePath(); paint(c, '#ff5030', 3.5); c.restore();
      line(c, [[s * 9, -14], [s * 10, -26]], OUT, 5); ell(c, s * 10, -28, 6, 6.5, '#fff', 2.5); ell(c, s * 9, -27, 2.6, 3, OUT);
    });
    ell(c, 0, 2, 32, 20, '#ff5030', 3.5); ell(c, -6, -5, 17, 7, '#ff9068');
    c.beginPath(); c.arc(0, 4, 10, 0.15, Math.PI - 0.15); paint(c, '#7a1626', 2.5); c.restore();
  };
  B.gold = function (c, t, lit, cd) {
    [[44, 0, 36], [32, 36, 64], [20, 64, 86]].forEach(function (b, n) {
      var s = b[0], h = b[2] - b[1];
      block(c, -s, -s, s, s, b[1], b[2], '#ffcf3d', '#c98718', '#fff0a0');
      ['L', 'R'].forEach(function (sd) {
        face(c, sd, sd === 'L' ? -s : s, s, b[1], function () {
          for (var u = 5; u < s * 2 - 6; u += 13) {
            if (!n && sd === 'L' && u > 28 && u < 52) continue;
            box(c, u, -h + 6, 7, h - 11, 3, lit ? (Math.sin(t * 1.3 + u + n * 4) > -0.6 ? '#fff3b0' : '#b06a24') : '#3b2c4d', 1.8, '#7c4a14');
          }
          line(c, [[1, -h + 2], [s * 2 - 1, -h + 2]], '#fff6c8', 2.5); if (!n && sd === 'L') door(c, 34, 20, 27, '#5b2a7a', cd);
        });
      });
    });
    if (lit) glow(c, 0, -62, 46, '255,220,90', 0.4 + Math.sin(t * 2) * 0.1);
    c.save(); c.translate(0, -34); line(c, [[0, 0], [0, -32]], OUT, 12); line(c, [[0, 0], [0, -32]], '#ffd94d', 6.5);
    c.beginPath(); c.moveTo(-17, -62); c.lineTo(-17, -42); c.quadraticCurveTo(-15, -28, 0, -28); c.quadraticCurveTo(15, -28, 17, -42); c.lineTo(17, -62);
    c.lineTo(10, -62); c.lineTo(10, -45); c.lineTo(4, -45); c.lineTo(4, -62); c.lineTo(-4, -62); c.lineTo(-4, -45); c.lineTo(-10, -45); c.lineTo(-10, -62); c.closePath(); paint(c, '#ffd94d', 3.5);
    line(c, [[-13, -58], [-13, -42]], '#fffbd8', 2.5); c.restore();
    var p = (t * 0.6) % 1; c.save(); c.translate(14, -84); c.rotate(p * 2); var r = Math.sin(p * Math.PI) * 9;
    if (lit) poly(c, [[0, -r], [r * 0.2, -r * 0.2], [r, 0], [r * 0.2, r * 0.2], [0, r], [-r * 0.2, r * 0.2], [-r, 0], [-r * 0.2, -r * 0.2]], '#fff'); c.restore();
  };

  /* ---------- Gravesend restaurants ---------- */
  B.pizza = function (c, t, lit, cd) {
    var S = 44;
    // domed oven and chimney rising behind the roof
    box(c, -54, -86, 17, 50, 2, '#a5503c', 3.5); box(c, -58, -92, 25, 9, 2, '#d27a54', 3);
    smoke(c, -45, -94, t, '#cbbbd8', 4, 18);
    block(c, -S, -S, S, S, 0, 44, '#c2593c', '#93382e', '#6f2c2c');
    ['L', 'R'].forEach(function (sd) {
      face(c, sd, sd === 'L' ? -S : S, S, 0, function () {
        for (var j = 1; j < 6; j++) {
          line(c, [[2, -j * 7.5], [86, -j * 7.5]], 'rgba(255,220,190,.35)', 1.3);
          for (var u = (j % 2) * 7 + 7; u < 86; u += 14) line(c, [[u, -j * 7.5], [u, -j * 7.5 + 7.5]], 'rgba(255,220,190,.3)', 1.3);
        }
      });
    });
    face(c, 'L', -S, S, 0, function () {
      win(c, 7, -30, 22, 19, lit, '#f5e3bd'); door(c, 36, 19, 32, '#2f8a4a', cd); win(c, 62, -30, 20, 19, lit, '#f5e3bd');
      awning(c, 3, 85, -44, '#3aa35a', '#fff3dc');
    });
    face(c, 'R', S, S, 0, function () {
      box(c, 22, -34, 44, 34, 18, '#5a2430', 3);
      ell(c, 44, -9, 15, 9, lit ? '#ff8a1f' : '#3b2c4d', 2.5);
      if (lit) ell(c, 44, -7 + Math.sin(t * 9), 8, 5, '#ffe25a');
    });
    // brick oven dome
    c.beginPath(); c.arc(-30, -34, 25, Math.PI, 0); c.closePath(); paint(c, '#d8764c', 3.5);
    c.beginPath(); c.arc(-30, -34, 17, Math.PI, 0); paint(c, null, 1.8, '#8a3a2a');
    c.beginPath(); c.arc(-30, -34, 9, Math.PI, 0); c.closePath(); paint(c, lit ? '#ffb02a' : '#3b2c4d', 2.5);
    if (lit) glow(c, -30, -38, 24, '255,150,40', 0.55);
    // giant pizza slice sign
    line(c, [[18, -18], [18, -36]], OUT, 7);
    c.save(); c.translate(18, -56); c.rotate(0.14 + Math.sin(t * 1.6) * 0.04);
    poly(c, [[-33, -27], [33, -27], [0, 36]], '#ffd23f', 4);
    c.beginPath(); c.moveTo(-36, -26); c.quadraticCurveTo(0, -50, 36, -26); c.quadraticCurveTo(0, -33, -36, -26); c.closePath(); paint(c, '#e0963c', 4);
    [[-13, -17, 8], [13, -13, 7], [-1, 6, 7]].forEach(function (p) { ell(c, p[0], p[1], p[2], p[2], '#d8362e', 2.5); ell(c, p[0] - 2, p[1] - 2, 2, 2, '#ff8a70'); });
    ell(c, 8, 4, 2.6, 2, '#6fd24a', 1.5); ell(c, -10, -2, 2.6, 2, '#6fd24a', 1.5);
    c.restore();
  };
  B.rocket = function (c, t, lit, cd) {
    var S = 46;
    block(c, -S, -S, S, S, 0, 34, '#e8f1f4', '#a9bccb', '#c9d8e2');
    face(c, 'L', -S, S, 0, function () {
      for (var i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#2a1633' : '#fff'; c.fillRect(2 + i * 7.4, -8, 7.4, 7); }
      win(c, 7, -29, 25, 18, lit, '#e2434f'); door(c, 37, 18, 29, '#35b7c4', cd); win(c, 61, -29, 23, 18, lit, '#e2434f');
    });
    face(c, 'R', S, S, 0, function () {
      for (var i = 0; i < 12; i++) { c.fillStyle = i % 2 ? '#fff' : '#2a1633'; c.fillRect(2 + i * 7.4, -8, 7.4, 7); }
      win(c, 9, -29, 70, 18, lit, '#e2434f'); line(c, [[32, -29], [32, -11]], '#e2434f', 2); line(c, [[56, -29], [56, -11]], '#e2434f', 2);
    });
    // swooping drive-in canopy
    block(c, -S - 9, -S - 9, S + 9, S + 9, 35, 43, '#e2434f', '#b22a42', '#ff7b6b');
    var i, p;
    for (i = 0; i < 9; i++) {
      p = i < 5 ? iso(-S - 9 + i * 22, S + 9, 37) : iso(S + 9, S + 9 - (i - 4) * 22, 37);
      ell(c, p[0], p[1] + 2, 3.4, 3.4, lit && (i + Math.floor(t * 5)) % 3 ? '#fff6a0' : '#8a6a5a', 1.6);
    }
    // rocket on the roof
    c.save(); c.translate(0, -50);
    if (lit) {
      var f = 9 + Math.sin(t * 19) * 3;
      glow(c, 0, 12, 24, '255,160,50', 0.6);
      poly(c, [[-9, 5], [0, 8 + f * 1.6], [9, 5]], '#ff8a1f', 2.5); poly(c, [[-4, 6], [0, 6 + f], [4, 6]], '#ffe25a');
    }
    poly(c, [[-13, -20], [-31, 9], [-30, 15], [-10, 2]], '#e2434f', 3.5); poly(c, [[13, -20], [31, 9], [30, 15], [10, 2]], '#b22a42', 3.5);
    c.beginPath(); c.moveTo(0, -58); c.bezierCurveTo(20, -42, 19, -14, 11, 6); c.lineTo(-11, 6); c.bezierCurveTo(-19, -14, -20, -42, 0, -58); c.closePath(); paint(c, '#f4f8ff', 4);
    c.save(); c.clip(); c.fillStyle = '#e2434f'; c.fillRect(-22, -62, 44, 21); c.fillStyle = 'rgba(60,70,130,.22)'; c.fillRect(5, -62, 18, 70); c.restore();
    c.beginPath(); c.moveTo(0, -58); c.bezierCurveTo(20, -42, 19, -14, 11, 6); c.lineTo(-11, 6); c.bezierCurveTo(-19, -14, -20, -42, 0, -58); c.closePath(); paint(c, null, 4);
    ell(c, 0, -28, 9, 9, '#ffd23f', 3); ell(c, 0, -28, 5, 5, lit ? '#8ff0ff' : '#3b2c4d', 1.8);
    poly(c, [[-3, -10], [3, -10], [2, 12], [-2, 12]], '#e2434f', 2.5);
    c.restore();
  };
  B.tiki = function (c, t, lit, cd) {
    // volcano behind, to the right
    poly(c, [[18, 46], [46, -44], [66, -44], [95, 40], [60, 58]], '#6d4358', 3.5);
    poly(c, [[57, -44], [66, -44], [95, 40], [66, 54]], '#4f2f48', 2.5);
    if (lit) glow(c, 56, -48, 34, '255,120,30', 0.7 + Math.sin(t * 3) * 0.15);
    ell(c, 56, -44, 11, 4.5, lit ? '#ffb02a' : '#5a2c30', 3);
    c.beginPath(); c.moveTo(47, -43); c.quadraticCurveTo(52, -38, 49, -22); c.quadraticCurveTo(48, -15, 54, -18); c.quadraticCurveTo(55, -36, 60, -34); c.quadraticCurveTo(66, -12, 71, -18); c.quadraticCurveTo(66, -30, 66, -43); c.quadraticCurveTo(56, -36, 47, -43); c.closePath(); paint(c, lit ? '#ff6a1f' : '#7a3830', 2.5);
    smoke(c, 56, -50, t, '#8d6f86', 4, 40);
    if (lit) for (var k = 0; k < 4; k++) { var p = (t * 0.7 + k / 4) % 1; ell(c, 56 + (k - 1.5) * 16 * p, -46 - Math.sin(p * Math.PI) * 26, 2.8, 2.8, '#ffd23f', 1.2); }
    // bamboo hut
    c.save(); c.translate(-14, 2);
    var S = 36;
    block(c, -S, -S, S, S, 0, 34, '#c99450', '#93662f', '#93662f');
    ['L', 'R'].forEach(function (sd) {
      face(c, sd, sd === 'L' ? -S : S, S, 0, function () { for (var u = 7; u < 70; u += 9) line(c, [[u, -1], [u, -33]], '#6d4426', 2); line(c, [[1, -18], [71, -18]], '#6d4426', 2); });
    });
    face(c, 'L', -S, S, 0, function () { win(c, 6, -28, 16, 16, lit, '#4f8a3a'); door(c, 27, 19, 29, '#6b3a24', cd); win(c, 51, -28, 15, 16, lit, '#4f8a3a'); });
    face(c, 'R', S, S, 0, function () { win(c, 12, -28, 20, 17, lit, '#4f8a3a'); win(c, 42, -28, 20, 17, lit, '#4f8a3a'); });
    // shaggy thatched roof
    var edge = [[-72, 8], [-48, 24], [-24, 32], [0, 38], [24, 32], [48, 24], [72, 8]];
    c.beginPath(); c.moveTo(0, -66);
    c.quadraticCurveTo(-30, -26, edge[0][0], edge[0][1] - 10);
    for (var i = 1; i < edge.length; i++) { var a = edge[i - 1], b = edge[i]; c.lineTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 1); c.lineTo(b[0], b[1] - 10); }
    c.quadraticCurveTo(30, -26, 0, -66); c.closePath(); paint(c, '#e6b84e', 3.5);
    [-48, -24, 0, 24, 48].forEach(function (x) { line(c, [[x * 0.15, -54], [x * 0.85, 14 - Math.abs(x) * 0.3]], '#a97c2a', 2); });
    c.beginPath(); c.moveTo(-30, -26); c.quadraticCurveTo(0, -10, 30, -26); paint(c, null, 3, '#a97c2a');
    ell(c, 0, -66, 6, 5, '#93662f', 3);
    // tiki mask over the door
    box(c, -26, -24, 24, 30, 8, '#a5602e', 3);
    ell(c, -19, -15, 3.6, 3, lit ? '#8dff5c' : OUT, 2); ell(c, -9, -15, 3.6, 3, lit ? '#8dff5c' : OUT, 2);
    box(c, -21, -6, 14, 7, 2, '#fff3d0', 2); line(c, [[-14, -6], [-14, 1]], OUT, 1.4);
    c.restore();
    [-80, 24].forEach(function (x, n) {
      var y = n ? 66 : 42; line(c, [[x, y], [x, y - 30]], OUT, 7); line(c, [[x, y], [x, y - 30]], '#c99450', 3);
      if (lit) { glow(c, x, y - 36, 17, '255,150,40', 0.6); ell(c, x + Math.sin(t * 11 + n) * 1.2, y - 37, 5, 8 + Math.sin(t * 15 + n) * 1.5, '#ff8a1f', 2); ell(c, x, y - 35, 2.2, 4, '#ffe25a'); }
    });
  };
  B.circus = function (c, t, lit, cd) {
    function flag(x, y, col, ph) {
      line(c, [[x, y], [x, y - 18]], OUT, 4); var f = Math.sin(t * 4 + ph) * 3;
      poly(c, [[x, y - 18], [x + 19, y - 13 + f], [x, y - 7]], col, 2.5);
    }
    // wall drum with stripes
    function drum() { c.beginPath(); c.moveTo(-66, -4); c.lineTo(-66, 38); c.quadraticCurveTo(0, 78, 66, 38); c.lineTo(66, -4); c.closePath(); }
    drum(); paint(c, '#fff3dc');
    c.save(); drum(); c.clip(); c.fillStyle = '#e2343f';
    [-66, -40, -10, 22, 50].forEach(function (x) { c.fillRect(x, -10, 15, 90); });
    c.fillStyle = 'rgba(50,10,70,.22)'; c.fillRect(28, -10, 40, 90); c.restore();
    drum(); paint(c, null, 3.5);
    // entrance flaps
    c.beginPath(); c.moveTo(-22, 56); c.quadraticCurveTo(-14, 14, 0, 6); c.quadraticCurveTo(14, 14, 22, 56); c.quadraticCurveTo(0, 61, -22, 56); c.closePath(); paint(c, lit ? '#ffb43a' : '#3b2c4d', 3.5);
    poly(c, [[0, 6], [-22, 56], [-30, 52], [-15, 20]], '#b8243a', 3); poly(c, [[0, 6], [22, 56], [30, 52], [15, 20]], '#9a1c34', 3);
    if (cd) { line(c, [[-22, 28], [22, 38]], OUT, 10); line(c, [[-22, 28], [22, 38]], '#b98046', 6); line(c, [[-22, 48], [22, 38]], OUT, 10); line(c, [[-22, 48], [22, 38]], '#b98046', 6); }
    // cone roof
    var ex = [-80, -54, -27, 0, 27, 54, 80], ey = [-4, 6, 11, 13, 11, 6, -4];
    for (var i = 0; i < 6; i++) {
      c.beginPath(); c.moveTo(0, -70); c.quadraticCurveTo(ex[i] * 0.3, -28, ex[i], ey[i]);
      c.quadraticCurveTo((ex[i] + ex[i + 1]) / 2, (ey[i] + ey[i + 1]) / 2 + 13, ex[i + 1], ey[i + 1]);
      c.quadraticCurveTo(ex[i + 1] * 0.3, -28, 0, -70); c.closePath();
      paint(c, i % 2 ? (i > 3 ? '#d9c4d4' : '#fff3dc') : (i > 2 ? '#b8243a' : '#ef4049'), 3);
    }
    flag(0, -70, '#ffd23f', 0); flag(-80, -4, '#62d14a', 2); flag(68, -4, '#4cc9f0', 4);
    // round sign with a grinning skull
    ell(c, 0, -14, 19, 17, '#ffd23f', 3.5); ell(c, 0, -16, 11, 10, '#fffbe6', 2.5); ell(c, -4, -17, 2.8, 3.2, OUT); ell(c, 4, -17, 2.8, 3.2, OUT); ell(c, 0, -12, 3, 3, '#e2343f', 1.5);
    for (var k = 0; k < 8; k++) { var a = k * TAU / 8; ell(c, Math.cos(a) * 16, -14 + Math.sin(a) * 14, 2, 2, lit && (k + Math.floor(t * 4)) % 2 ? '#fff' : '#c4761c', 1); }
  };
  function puffs(c, list, col) {
    list.forEach(function (p) { ell(c, p[0], p[1], p[2], p[2] * 0.75, col, 6); });
    list.forEach(function (p) { ell(c, p[0], p[1], p[2], p[2] * 0.75, col); });
  }
  B.cloud = function (c, t, lit, cd) {
    var S = 27, d = Math.sin(t * 0.8) * 3;
    puffs(c, [[-28 + d, -66, 17], [-4 + d, -74, 19], [26 + d, -68, 18]], '#d9d2f0');
    block(c, -S, -S, S, S, 0, 128, '#7fd4ee', '#3f8fc4', '#c4f4ff');
    ['L', 'R'].forEach(function (sd) {
      face(c, sd, sd === 'L' ? -S : S, S, 0, function () {
        for (var j = 0; j < 9; j++) for (var i = 0; i < 3; i++) {
          c.fillStyle = lit && Math.sin(j * 7 + i * 13 + (sd === 'L' ? 1 : 4) + Math.floor(t * 0.5)) > 0.35 ? '#fff2a0' : 'rgba(30,50,110,.28)';
          c.fillRect(5 + i * 16, -40 - j * 9.5, 12, 6);
        }
        line(c, [[8, -36], [26, -118]], 'rgba(255,255,255,.5)', 3);
      });
    });
    // needle and beacon
    line(c, [[0, -78], [0, -100]], OUT, 6); line(c, [[0, -78], [0, -99]], '#dfe6f2', 2.6);
    if (lit && Math.sin(t * 4) > 0) glow(c, 0, -100, 14, '255,80,80', 0.9);
    ell(c, 0, -100, 3.6, 3.6, '#ff5a5a', 2);
    // cloud hugging the top, in front
    puffs(c, [[-34 - d, -44, 14], [-16 - d, -38, 17], [8 - d, -37, 15], [28 - d, -43, 17], [42 - d, -50, 11]], '#fffaff');
    // restaurant podium
    block(c, -40, -40, 40, 40, 0, 27, '#f4e4ff', '#b9a0d8', '#d8c6ee');
    face(c, 'L', -40, 40, 0, function () { win(c, 6, -21, 20, 15, lit, '#5a3f86'); door(c, 30, 20, 23, '#5a3f86', cd); win(c, 54, -21, 20, 15, lit, '#5a3f86'); });
    face(c, 'R', 40, 40, 0, function () { win(c, 8, -21, 64, 15, lit, '#5a3f86'); line(c, [[29, -21], [29, -6]], '#5a3f86', 2); line(c, [[51, -21], [51, -6]], '#5a3f86', 2); });
    // 9 sign
    ell(c, -44, -2, 15, 15, '#ffd23f', 3.5); text(c, '9', -44, -1, 22, '#fffbe6', 4);
  };
  B.corp = function (c, t, lit, cd) {
    var S = 46;
    // tall slab behind
    block(c, -40, -40, 8, 2, 0, 92, '#8b90a2', '#5d6178', '#a9aebd');
    face(c, 'L', -40, 2, 0, function () { for (var j = 0; j < 4; j++) box(c, 5, -86 + j * 11, 38, 6, 1, lit ? '#9dffc0' : '#3b2c4d', 1.8); });
    line(c, [[-44, -76], [-44, -98]], OUT, 5); line(c, [[-44, -76], [-44, -97]], '#c9cede', 2);
    if (lit && Math.sin(t * 3) > 0) glow(c, -44, -99, 13, '255,60,60', 0.95);
    ell(c, -44, -99, 3.4, 3.4, '#ff4a4a', 1.8);
    block(c, -S, -S, S, S, 0, 40, '#b4b7c2', '#7c8094', '#666a80');
    ['L', 'R'].forEach(function (sd) {
      face(c, sd, sd === 'L' ? -S : S, S, 0, function () {
        box(c, 4, -34, 84, 17, 1, '#2f5f68', 2.5);
        for (var u = 16; u < 88; u += 12) line(c, [[u, -34], [u, -17]], OUT, 1.6);
        if (lit) { c.fillStyle = 'rgba(130,255,180,.45)'; c.fillRect(6 + ((t * 14) % 68), -32, 12, 13); }
        line(c, [[2, -38], [90, -38]], '#d4d7e0', 2.5);
      });
    });
    face(c, 'L', -S, S, 0, function () { door(c, 34, 24, 28, '#2b2440', cd); line(c, [[46, -28], [46, 0]], '#6a6f88', 2); });
    // brain in a jar sign
    c.save(); c.translate(20, -44);
    if (lit) glow(c, 0, -20, 48, '110,255,140', 0.55 + Math.sin(t * 2) * 0.12);
    box(c, -26, 2, 52, 10, 3, '#565b72', 3.5);
    box(c, -22, -44, 44, 48, 15, lit ? '#6fe88a' : '#47705c', 4);
    var y = -19 + Math.sin(t * 1.7) * 2;
    ell(c, -6, y, 13, 12, '#ff9ec4', 3); ell(c, 7, y - 1, 12, 12, '#ff9ec4', 3); ell(c, 0, y - 6, 11, 8, '#ff9ec4');
    line(c, [[0, y - 12], [-2, y - 4], [2, y + 2], [0, y + 10]], '#b63c72', 2.5);
    line(c, [[-14, y - 2], [-8, y], [-9, y + 6]], '#b63c72', 2); line(c, [[14, y - 4], [8, y - 1], [11, y + 5]], '#b63c72', 2);
    line(c, [[-16, -36], [-16, -6]], 'rgba(255,255,255,.7)', 4);
    for (var i = 0; i < 3; i++) { var p = (t * 0.5 + i / 3) % 1; ell(c, 14 - i * 3, -2 - p * 34, 2, 2, null, 1.4, '#eaffee'); }
    box(c, -26, -52, 52, 10, 3, '#8a90a8', 3.5);
    c.restore();
  };

  var lockCache = {};
  function drawBuilding(ctx, style, size, t, opts) {
    opts = opts || {}; t = t || 0; size = size || 100;
    var id = B[style] ? style : 'home', s = size / 200;
    ctx.save();
    try {
      ctx.save(); ctx.scale(s, s); ell(ctx, 0, 54, 88, 42, 'rgba(20,8,34,.42)');
      if (opts.hover) { glow(ctx, 0, 0, 125, '255,240,150', 0.55); ctx.scale(1.04, 1.04); }
      if (!opts.locked) {
        B[id](ctx, t, true, !!opts.cooldown);
        if (opts.cooldown) { smoke(ctx, -26, 0, t, '#5c4b6b', 4, 74); smoke(ctx, 30, -6, t + 1.7, '#776488', 4, 70); }
      }
      ctx.restore();
      if (opts.locked) {
        var dpr = Math.min(2, window.devicePixelRatio || 1), px = Math.ceil(size * dpr), key = id + px;
        if (!lockCache[key]) {
          var cv = mk(px, px), c = cv.getContext('2d'); c.save(); c.scale(px / 200, px / 200); c.translate(100, 100); B[id](c, 0, false, false); c.restore();
          c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(62,48,82,.66)'; c.fillRect(0, 0, px, px); lockCache[key] = cv;
        }
        ctx.drawImage(lockCache[key], -size / 2, -size / 2, size, size);
      }
    } catch (e) { /* art must never break the game */ }
    ctx.restore();
  }

  /* ---------- town map (900 x 560 design space) ---------- */
  var spots = { home: [.47, .52], sunny: [.17, .30], bbq: [.20, .76], sushi: [.46, .17], french: [.76, .26], crab: [.80, .74], gold: [.52, .79],
    pizza: [.18, .28], rocket: [.17, .65], tiki: [.49, .80], circus: [.50, .42], cloud: [.80, .24], corp: [.81, .70] };
  var CITY_IDS = ['pizza', 'rocket', 'tiki', 'circus', 'cloud', 'corp'];
  var TOWN_IDS = ['home', 'sunny', 'bbq', 'sushi', 'french', 'crab', 'gold'];
  function sp(id) { return [spots[id][0] * 900, spots[id][1] * 560]; }
  // from, to, control point
  var ROADS = [['home', 'sunny', 300, 200], ['home', 'bbq', 320, 400], ['home', 'sushi', 450, 190], ['home', 'french', 600, 270], ['home', 'crab', 570, 350], ['home', 'gold', 400, 400], ['sunny', 'bbq', 105, 300], ['sunny', 'sushi', 270, 90], ['sushi', 'french', 560, 60], ['french', 'crab', 790, 280], ['bbq', 'gold', 320, 540]];
  function roadPt(r, p) {
    var a = sp(r[0]), b = sp(r[1]), q = 1 - p;
    return [q * q * a[0] + 2 * q * p * r[2] + p * p * b[0], q * q * a[1] + 2 * q * p * r[3] + p * p * b[1]];
  }
  function roadPath(c, r) { var a = sp(r[0]), b = sp(r[1]); c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(r[2], r[3], b[0], b[1]); }
  function riverPath(c) { c.beginPath(); c.moveTo(568, -30); c.bezierCurveTo(520, 90, 640, 150, 588, 240); c.bezierCurveTo(545, 330, 600, 400, 612, 460); c.bezierCurveTo(630, 540, 760, 520, 930, 530); }
  function tree(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s); ell(c, 0, 1, 14, 5, 'rgba(20,8,34,.4)');
    var br = [[[0, 0], [1, -18], [-2, -34], [2, -48]], [[1, -18], [12, -28], [13, -40]], [[-1, -26], [-12, -36], [-11, -46]], [[12, -28], [20, -31]]];
    br.forEach(function (b, i) { line(c, b, OUT, i ? 6 : 10); }); br.forEach(function (b, i) { line(c, b, '#6d5270', i ? 2.5 : 5); }); c.restore();
  }
  function house(c, x, y, s, wall, dark, roof, lit) {
    c.save(); c.translate(x, y); c.scale(s, s); ell(c, 0, 6, 32, 13, 'rgba(20,8,34,.4)');
    poly(c, [[-26, -6], [0, 8], [0, -16], [-26, -28]], wall, 3); poly(c, [[0, 8], [26, -6], [26, -28], [0, -16]], dark, 3);
    poly(c, [[0, -16], [26, -28], [13, -44]], dark, 3); poly(c, [[-30, -26], [-1, -12], [13, -46], [-15, -57]], roof, 3);
    line(c, [[-22, -36], [5, -24]], 'rgba(30,10,40,.35)', 2); line(c, [[-18, -46], [9, -35]], 'rgba(30,10,40,.35)', 2);
    var w = lit ? '#ffb43a' : '#3b2c4d'; if (lit) glow(c, -12, -9, 22, '255,160,50', 0.45);
    poly(c, [[-20, -9], [-12, -5], [-12, -14], [-20, -18]], w, 2); poly(c, [[9, -6], [18, -11], [18, -21], [9, -16]], w, 2);
    poly(c, [[-9, 3], [-3, 6], [-3, -8], [-9, -11]], '#5b2f45', 2); c.restore();
  }
  function grave(c, x, y, k) {
    ell(c, x, y + 2, 11, 4, 'rgba(20,8,34,.4)');
    if (k) { line(c, [[x, y], [x, y - 20]], OUT, 8); line(c, [[x - 7, y - 13], [x + 7, y - 13]], OUT, 8); line(c, [[x, y], [x, y - 20]], '#a99bb8', 4); line(c, [[x - 7, y - 13], [x + 7, y - 13]], '#a99bb8', 4); }
    else { c.beginPath(); c.moveTo(x - 8, y + 1); c.lineTo(x - 8, y - 11); c.arc(x, y - 11, 8, Math.PI, 0); c.lineTo(x + 8, y + 1); c.closePath(); paint(c, '#9385a5', 2.8); line(c, [[x - 3, y - 10], [x + 3, y - 10]], '#5a4b6d', 2); }
  }
  function tower(c, x, y) {
    ell(c, x, y + 2, 30, 10, 'rgba(20,8,34,.4)');
    [[-20, -13], [20, 13], [-7, -5], [7, 5]].forEach(function (l) { line(c, [[x + l[0], y], [x + l[1], y - 48]], OUT, 6); line(c, [[x + l[0], y], [x + l[1], y - 48]], '#8d7a9c', 2.6); });
    line(c, [[x - 17, y - 14], [x + 15, y - 34]], OUT, 2.5); line(c, [[x + 17, y - 14], [x - 15, y - 34]], OUT, 2.5);
    c.beginPath(); c.moveTo(x - 24, y - 80); c.lineTo(x - 24, y - 50); c.quadraticCurveTo(x, y - 38, x + 24, y - 50); c.lineTo(x + 24, y - 80); c.closePath(); paint(c, '#b8707a', 3.5);
    c.fillStyle = 'rgba(40,10,50,.28)'; c.fillRect(x + 8, y - 78, 14, 28);
    poly(c, [[x - 28, y - 78], [x, y - 98], [x + 28, y - 78], [x, y - 71]], '#7d4560', 3.5); text(c, 'ROT', x - 2, y - 61, 13, '#d9ff9a', 3);
  }
  function drawStatic(c) {
    var R = rng(4242), i, g = c.createLinearGradient(0, 0, 0, 560);
    g.addColorStop(0, '#3a2862'); g.addColorStop(0.5, '#54407a'); g.addColorStop(1, '#3f3160'); c.fillStyle = g; c.fillRect(0, 0, 900, 560);
    for (i = 0; i < 46; i++) ell(c, R() * 900, R() * 560, 40 + R() * 80, 16 + R() * 30, ['rgba(72,118,88,.34)', 'rgba(44,30,82,.32)', 'rgba(96,130,84,.24)', 'rgba(120,84,140,.2)'][i % 4]);
    for (i = 0; i < 170; i++) { var x = R() * 900, y = R() * 560; line(c, [[x - 3, y - 4], [x, y], [x + 3, y - 5]], i % 3 ? '#5f8a62' : '#2f2150', 1.8); }
    // slime river
    riverPath(c); paint(c, null, 66, OUT); riverPath(c); paint(c, null, 59, '#6a4c56'); riverPath(c); paint(c, null, 49, '#3aa53a'); riverPath(c); paint(c, null, 37, '#6fdc3f'); riverPath(c); paint(c, null, 14, '#a4f562');
    glow(c, 590, 230, 130, '130,255,80', 0.22); glow(c, 760, 520, 150, '130,255,80', 0.25);
    c.save(); c.globalAlpha = 0.8; ell(c, 820, 524, 24, 11, '#fff8c9'); c.restore();
    // roads
    c.setLineDash([]); ROADS.forEach(function (r) { roadPath(c, r); paint(c, null, 33, OUT); });
    ROADS.forEach(function (r) { roadPath(c, r); paint(c, null, 26, '#7a6a90'); });
    ROADS.forEach(function (r) { c.save(); c.setLineDash([10, 12]); roadPath(c, r); paint(c, null, 2.6, '#f2c94e'); c.restore(); });
    ROADS.forEach(function (r) {
      for (var k = 0; k < 4; k++) { var p = roadPt(r, 0.2 + k * 0.19), a = R() * 8 - 4; line(c, [[p[0] - 9, p[1] + a], [p[0] - 3, p[1] - 3 + a], [p[0] + 2, p[1] + 3 + a], [p[0] + 9, p[1] - 1 + a]], '#4a3b60', 1.8); }
    });
    // bridges where roads cross the river
    [[ROADS[3], 0.55], [ROADS[4], 0.5], [ROADS[8], 0.46]].forEach(function (b) {
      var p = roadPt(b[0], b[1]), q = roadPt(b[0], b[1] + 0.03); c.save(); c.translate(p[0], p[1]); c.rotate(Math.atan2(q[1] - p[1], q[0] - p[0]));
      box(c, -42, -19, 84, 38, 5, '#8f5f3d', 3.5); for (var k = -35; k < 40; k += 9) line(c, [[k, -17], [k, 17]], '#5e3a30', 2);
      [-19, 19].forEach(function (y) { line(c, [[-42, y], [42, y]], OUT, 8); line(c, [[-42, y], [42, y]], '#d09a5e', 4); [-40, 0, 40].forEach(function (x) { box(c, x - 4, y - 9, 8, 13, 2, '#d09a5e', 2.5); }); }); c.restore();
    });
    // pads
    TOWN_IDS.forEach(function (id) {
      var p = sp(id), y = p[1] + 18; if (id === 'home') glow(c, p[0], y, 115, '130,255,90', 0.35);
      ell(c, p[0], y + 5, 68, 33, OUT); ell(c, p[0], y, 67, 32, '#8f7ea6', 3.5); ell(c, p[0], y - 1, 56, 25, id === 'home' ? '#7cae78' : '#a898bd', 2, '#6d5c86');
    });
    // graveyard
    poly(c, [[258, 476], [322, 446], [386, 478], [320, 512]], '#4a6a54', 3);
    [[322, 466, 1], [298, 478, 0], [345, 479, 0], [321, 492, 0], [277, 480, 1], [364, 482, 1]].forEach(function (v) { grave(c, v[0], v[1], v[2]); });
    var props = [];
    [[22, 250], [50, 275], [30, 310], [68, 322], [18, 350], [54, 362], [840, 60], [872, 84], [812, 88], [885, 40], [500, 215], [640, 60], [660, 300], [250, 300], [870, 440], [20, 200], [530, 470], [240, 545]].forEach(function (v, k) { props.push([v[1], function () { tree(c, v[0], v[1], 0.85 + (k % 4) * 0.13); }]); });
    var W = [['#9a6fa8', '#6d4884', '#4c3f7d'], ['#7a8fb8', '#54628f', '#8a4660'], ['#c08a7c', '#8c5a64', '#4f3d70'], ['#88a884', '#5c7a6a', '#6a3d64']];
    [[45, 70], [105, 52], [330, 45], [235, 205], [40, 450], [85, 520], [30, 540], [680, 235], [845, 200], [875, 270], [845, 330], [690, 330], [340, 330], [510, 370], [770, 60], [350, 150]].forEach(function (v, k) { props.push([v[1], function () { var w = W[k % 4]; house(c, v[0], v[1], 0.8 + (k % 3) * 0.1, w[0], w[1], w[2], k % 5 !== 3); }]); });
    props.push([262, function () { tower(c, 215, 262); }]);
    props.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (p) { p[1](); });
    // town name sign
    line(c, [[590, 38], [590, 4]], OUT, 1); g = c.createRadialGradient(450, 280, 230, 450, 280, 560);
    g.addColorStop(0, 'rgba(24,8,44,0)'); g.addColorStop(1, 'rgba(24,8,44,.62)'); c.fillStyle = g; c.fillRect(0, 0, 900, 560);
  }
  /* ---------- Gravesend, the night city (same 900 x 560 space) ---------- */
  var CITY_ROADS = [['pizza', 'circus', 300, 230], ['circus', 'cloud', 590, 160], ['pizza', 'rocket', 100, 290], ['rocket', 'tiki', 300, 390], ['tiki', 'circus', 390, 340], ['tiki', 'corp', 590, 500], ['corp', 'cloud', 800, 270], ['circus', 'corp', 590, 290], ['pizza', 'cloud', 420, 10]];
  var TOWERS = [[34, 112, 34, 70], [36, 246, 30, 56], [40, 372, 32, 84], [34, 530, 36, 60], [112, 50, 30, 36], [262, 92, 30, 66], [318, 128, 34, 88], [286, 268, 32, 62], [338, 318, 26, 80], [262, 322, 28, 46], [276, 528, 36, 70], [330, 552, 28, 52], [520, 112, 30, 62], [602, 96, 28, 54], [566, 256, 34, 90], [622, 350, 26, 48], [562, 396, 32, 68], [556, 536, 34, 60], [618, 548, 30, 80], [852, 108, 34, 80], [874, 214, 30, 96], [846, 306, 36, 58], [870, 400, 32, 70], [240, 556, 28, 28]];
  var beacons = [];
  function skyscraper(c, x, y, w, h, R) {
    var q = w / 2, k = q * 0.5, col = [['#4a5a9a', '#31407a', '#6f82c4'], ['#5d4a92', '#41316e', '#8570bd'], ['#3f6f8a', '#2b5068', '#5f9ab2']][Math.floor(R() * 3)];
    ell(c, x, y + 2, w * 0.8, w * 0.3, 'rgba(8,4,24,.5)');
    poly(c, [[x - q, y - k], [x, y], [x, y - h], [x - q, y - h - k]], col[0], 2.8);
    poly(c, [[x, y], [x + q, y - k], [x + q, y - h - k], [x, y - h]], col[1], 2.8);
    poly(c, [[x, y - h], [x + q, y - h - k], [x, y - h - k * 2], [x - q, y - h - k]], col[2], 2.8);
    for (var j = 9; j < h - 3; j += 10) for (var i = 0; i < 2; i++) {
      [-1, 1].forEach(function (s) {
        var u = s * (4 + i * (q - 7) * 0.6), v = y - j - Math.abs(u) * 0.5;
        c.fillStyle = R() < 0.42 ? '#ffe27a' : 'rgba(14,10,44,.55)'; c.fillRect(x + u - 1.8, v - 2, 3.6, 5);
      });
    }
    if (h > 58) { line(c, [[x, y - h - k], [x, y - h - k - 12]], OUT, 3); beacons.push([x, y - h - k - 13]); }
  }
  function nearRoad(x, y) {
    return CITY_ROADS.some(function (r) { for (var p = 0; p <= 1; p += 0.04) { var q = roadPt(r, p); if (Math.abs(q[0] - x) < 32 && Math.abs(q[1] - y) < 24) return true; } return false; });
  }
  function harbourPath(c) { c.beginPath(); c.moveTo(930, 432); c.quadraticCurveTo(826, 450, 818, 505); c.quadraticCurveTo(786, 520, 784, 590); c.lineTo(930, 590); c.closePath(); }
  function drawCityStatic(c) {
    var R = rng(9091), i, g = c.createLinearGradient(0, 0, 0, 560);
    g.addColorStop(0, '#16123a'); g.addColorStop(0.5, '#2a2158'); g.addColorStop(1, '#1d1844'); c.fillStyle = g; c.fillRect(0, 0, 900, 560);
    // city blocks
    for (var y = -10; y < 560; y += 58) for (var x = -20 + ((y + 10) / 58 % 2) * 22; x < 900; x += 82) {
      box(c, x + 4, y + 4, 72, 48, 7, ['#342a68', '#2c2d62', '#3b2a62', '#28285a'][Math.floor(R() * 4)], 2, '#4b3f86');
      for (i = 0; i < 4; i++) { var bx = x + 12 + R() * 48, by = y + 12 + R() * 26; box(c, bx, by, 8 + R() * 10, 6 + R() * 8, 1, 'rgba(14,10,40,.45)'); if (R() < 0.6) { c.fillStyle = R() < 0.7 ? '#ffd86a' : '#7ff0ff'; c.fillRect(bx + 2, by + 2, 2.4, 2.4); } }
    }
    // harbour
    harbourPath(c); paint(c, '#1f4f82', 9);
    harbourPath(c); paint(c, null, 3, '#8f86b8');
    for (i = 0; i < 16; i++) { var wx = 800 + R() * 100, wy = 470 + R() * 90; if (wx + wy > 1330) line(c, [[wx, wy], [wx + 6, wy - 3], [wx + 12, wy]], '#5f9ad0', 2); }
    poly(c, [[856, 508], [896, 504], [888, 522], [864, 522]], '#c2504a', 3); box(c, 868, 492, 14, 13, 2, '#e8e2f0', 2.5);
    // park
    box(c, 244, 398, 100, 74, 22, '#2f6a58', 3.5);
    ell(c, 294, 440, 25, 13, '#2f78a8', 3); ell(c, 288, 437, 9, 3, '#8fd0f0');
    [[260, 418], [326, 414], [258, 462], [330, 460], [298, 410]].forEach(function (v) { line(c, [[v[0], v[1] + 6], [v[0], v[1] - 4]], OUT, 5); ell(c, v[0], v[1] - 9, 11, 10, '#3f9a68', 2.8); ell(c, v[0] - 3, v[1] - 12, 4, 3, '#6fd08a'); });
    // roads
    c.setLineDash([]); CITY_ROADS.forEach(function (r) { roadPath(c, r); paint(c, null, 31, OUT); });
    CITY_ROADS.forEach(function (r) { roadPath(c, r); paint(c, null, 25, '#6b6590'); });
    CITY_ROADS.forEach(function (r) { roadPath(c, r); paint(c, null, 20, '#454066'); });
    CITY_ROADS.forEach(function (r) { c.save(); c.setLineDash([10, 12]); roadPath(c, r); paint(c, null, 2.4, '#ffd95a'); c.restore(); });
    // pads
    CITY_IDS.forEach(function (id) {
      var p = sp(id), y = p[1] + 18; glow(c, p[0], y, 105, id === 'corp' ? '110,255,140' : '150,120,255', 0.3);
      ell(c, p[0], y + 5, 68, 33, OUT); ell(c, p[0], y, 67, 32, '#7a72a8', 3.5); ell(c, p[0], y - 1, 56, 25, '#9d96c4', 2, '#57507f');
    });
    // towers and street lamps, back to front
    beacons = [];
    var props = TOWERS.filter(function (v) { return !nearRoad(v[0], v[1]); }).map(function (v) { return [v[1], function () { skyscraper(c, v[0], v[1], v[2], v[3], R); }]; });
    CITY_ROADS.forEach(function (r) {
      var q = roadPt(r, 0.5), x = q[0] + 17, y = q[1] - 9;
      props.push([y, function () { glow(c, x, y - 24, 30, '255,210,110', 0.5); line(c, [[x, y], [x, y - 24]], OUT, 5); line(c, [[x, y], [x, y - 24]], '#8a84b4', 2); ell(c, x, y - 26, 5, 4, '#fff0b0', 2); }]);
    });
    props.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (p) { p[1](); });
    g = c.createRadialGradient(450, 280, 230, 450, 280, 560);
    g.addColorStop(0, 'rgba(10,4,32,0)'); g.addColorStop(1, 'rgba(10,4,32,.62)'); c.fillStyle = g; c.fillRect(0, 0, 900, 560);
  }
  function car(ctx, r, v, col) {
    if (v < 0.12 || v > 0.86) return;
    var a = roadPt(r, v), b = roadPt(r, Math.min(1, v + 0.02)), an = Math.atan2(b[1] - a[1], b[0] - a[0]);
    ctx.save(); ctx.translate(a[0], a[1]); ctx.rotate(an);
    poly(ctx, [[11, -3], [38, -11], [38, 11], [11, 3]], 'rgba(255,240,150,.25)'); box(ctx, -13, -7, 26, 14, 5, col, 2.5); box(ctx, -6, -5, 11, 10, 3, '#cfeaff', 1.8); ell(ctx, 12, -4, 1.8, 1.8, '#fffbc0'); ell(ctx, 12, 4, 1.8, 1.8, '#fffbc0'); ctx.restore();
  }
  function fog(ctx, t, alpha) {
    ctx.globalAlpha = alpha;
    for (var i = 0; i < 6; i++) { var fx = ((i * 211 + t * (7 + i * 2)) % 1300) - 300; ctx.drawImage(fogSprite, fx, 30 + i * 88 + Math.sin(t * 0.4 + i) * 10, 330, 90); }
    ctx.globalAlpha = 1;
  }
  function bats(ctx, t, rim) {
    for (var i = 0; i < 5; i++) {
      var bx = ((i * 230 + t * (34 + i * 7)) % 1000) - 50, by = 60 + i * 88 + Math.sin(t * 1.4 + i * 2) * 28, fl = Math.sin(t * 13 + i) * 6;
      ctx.save(); ctx.translate(bx, by); ctx.beginPath(); ctx.moveTo(0, -3); ctx.quadraticCurveTo(7, -9 - fl, 16, -3 - fl); ctx.quadraticCurveTo(10, -1, 8, 3); ctx.quadraticCurveTo(4, 0, 0, 5); ctx.quadraticCurveTo(-4, 0, -8, 3); ctx.quadraticCurveTo(-10, -1, -16, -3 - fl); ctx.quadraticCurveTo(-7, -9 - fl, 0, -3); ctx.closePath(); paint(ctx, '#1d0d2b', rim, '#8a78c8'); ell(ctx, -1.5, -1, 0.9, 0.9, '#ff5a5a'); ell(ctx, 1.5, -1, 0.9, 0.9, '#ff5a5a'); ctx.restore();
    }
  }
  function animateCity(ctx, t) {
    var i;
    for (i = 0; i < 6; i++) car(ctx, CITY_ROADS[(i * 4) % CITY_ROADS.length], (t * 0.07 + i * 0.37) % 1, ['#e2554f', '#4aa3d8', '#ffd23f'][i % 3]);
    for (i = 0; i < beacons.length; i++) if (Math.sin(t * 3 + i * 1.7) > 0.2) { var b = beacons[i]; glow(ctx, b[0], b[1], 11, '255,80,80', 0.9); ell(ctx, b[0], b[1], 2.2, 2.2, '#ff6a6a'); }
    for (i = 0; i < 4; i++) { var x = 838 + i * 13 + Math.sin(t * 2 + i) * 5, y = 540 - i * 9; line(ctx, [[x, y], [x + 14, y]], 'rgba(190,230,255,.55)', 2); }
    fog(ctx, t, 0.35);
    bats(ctx, t, 1.2);
  }
  var layers = {}, fogSprite = null;
  function drawTown(ctx, w, h, t, city) {
    if (!(w > 0 && h > 0)) return; t = t || 0; var i;
    ctx.save();
    try {
      var d = Math.min(2, window.devicePixelRatio || 1), key = Math.round(w * d) + 'x' + Math.round(h * d), name = city ? 'city' : 'town', layer = layers[name];
      if (!layer || layer.key !== key) { var cv = mk(w * d, h * d), c = cv.getContext('2d'); c.scale(cv.width / 900, cv.height / 560); (city ? drawCityStatic : drawStatic)(c); layer = layers[name] = { key: key, cv: cv }; }
      if (!fogSprite) { fogSprite = mk(256, 96); var f = fogSprite.getContext('2d'); f.scale(1, 0.375); glow(f, 128, 128, 128, '205,180,240', 0.5); }
      ctx.drawImage(layer.cv, 0, 0, w, h); ctx.scale(w / 900, h / 560);
      if (city) { animateCity(ctx, t); ctx.restore(); return; }
      // slime: flowing highlights, bubbles, moon shimmer
      ctx.save(); ctx.setLineDash([22, 46]); ctx.lineDashOffset = -t * 24; riverPath(ctx); ctx.globalAlpha = 0.5; paint(ctx, null, 4, '#e2ffb0'); ctx.restore();
      for (i = 0; i < 6; i++) { var p = (t * 0.5 + i * 0.37) % 1; ctx.save(); ctx.globalAlpha = 1 - p; ell(ctx, [575, 598, 580, 625, 720, 860][i], [35, 190, 290, 480, 515, 535][i], 2 + p * 6, 1.5 + p * 4, null, 2, '#e8ffc0'); ctx.restore(); }
      for (i = 0; i < 3; i++) line(ctx, [[804 + i * 7 + Math.sin(t * 2 + i) * 5, 518 + i * 6], [830 - i * 4 + Math.sin(t * 2 + i) * 5, 518 + i * 6]], 'rgba(255,255,255,.75)', 2);
      // wandering zombies
      for (i = 0; i < 6; i++) {
        var rd = ROADS[(i * 2 + 1) % ROADS.length], u = (t * 0.022 + i * 0.29) % 2, dir = u < 1 ? 1 : -1, q = roadPt(rd, 0.15 + 0.7 * (u < 1 ? u : 2 - u)), st = Math.sin(t * 6 + i);
        ctx.save(); ctx.translate(q[0], q[1] + 6); ctx.scale(roadPt(rd, 1)[0] > roadPt(rd, 0)[0] ? dir : -dir, 1); ctx.rotate(st * 0.08);
        ell(ctx, 0, 1, 6, 2.5, 'rgba(20,8,34,.45)'); line(ctx, [[-2, -4], [-2 - st * 2, 0]], OUT, 3); line(ctx, [[2, -4], [2 + st * 2, 0]], OUT, 3);
        box(ctx, -4, -12, 8, 9, 2, ['#d95763', '#4f8fd0', '#e8a33d'][i % 3], 1.8); line(ctx, [[2, -10], [8, -11]], '#8fd46a', 2.6); ell(ctx, 0, -15, 5, 5, '#8fd46a', 1.8); ell(ctx, 2.5, -15.5, 1.3, 1.3, '#fff'); ctx.restore();
      }
      // cars with headlights
      for (i = 0; i < 2; i++) car(ctx, ROADS[i ? 0 : 9], (t * 0.07 + i * 0.5) % 1, i ? '#e2554f' : '#4aa3d8');
      if (Math.sin(t * 3) > 0) { glow(ctx, 215, 162, 14, '255,80,80', 0.9); ell(ctx, 215, 162, 2.5, 2.5, '#ff6a6a'); }
      fog(ctx, t, 0.6);
      // bats
      bats(ctx, t, 0);
    } catch (e) { /* ignore */ }
    ctx.restore();
  }
  DH.MapArt = { drawTown: drawTown, spots: spots, drawBuilding: drawBuilding };

})();
