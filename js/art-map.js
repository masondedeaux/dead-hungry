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
    text(c, 'DEAD HUNGRY', 0, -15, 11, on ? '#d8ff9a' : '#8b9f7a');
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
  var spots = { home: [.47, .52], sunny: [.17, .30], bbq: [.20, .76], sushi: [.46, .17], french: [.76, .26], crab: [.80, .74], gold: [.52, .79] };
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
    Object.keys(spots).forEach(function (id) {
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
  var town = null, fogSprite = null;
  function drawTown(ctx, w, h, t) {
    if (!(w > 0 && h > 0)) return; t = t || 0; var i;
    ctx.save();
    try {
      var d = Math.min(2, window.devicePixelRatio || 1), key = Math.round(w * d) + 'x' + Math.round(h * d);
      if (!town || town.key !== key) { var cv = mk(w * d, h * d), c = cv.getContext('2d'); c.scale(cv.width / 900, cv.height / 560); drawStatic(c); town = { key: key, cv: cv }; }
      if (!fogSprite) { fogSprite = mk(256, 96); var f = fogSprite.getContext('2d'); f.scale(1, 0.375); glow(f, 128, 128, 128, '205,180,240', 0.5); }
      ctx.drawImage(town.cv, 0, 0, w, h); ctx.scale(w / 900, h / 560);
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
      for (i = 0; i < 2; i++) {
        var r2 = ROADS[i ? 0 : 9], v = (t * 0.07 + i * 0.5) % 1, a = roadPt(r2, v), b = roadPt(r2, Math.min(1, v + 0.02)), an = Math.atan2(b[1] - a[1], b[0] - a[0]);
        if (v < 0.12 || v > 0.86) continue; ctx.save(); ctx.translate(a[0], a[1]); ctx.rotate(an);
        poly(ctx, [[11, -3], [38, -11], [38, 11], [11, 3]], 'rgba(255,240,150,.25)'); box(ctx, -13, -7, 26, 14, 5, i ? '#e2554f' : '#4aa3d8', 2.5); box(ctx, -6, -5, 11, 10, 3, '#cfeaff', 1.8); ell(ctx, 12, -4, 1.8, 1.8, '#fffbc0'); ell(ctx, 12, 4, 1.8, 1.8, '#fffbc0'); ctx.restore();
      }
      if (Math.sin(t * 3) > 0) { glow(ctx, 215, 162, 14, '255,80,80', 0.9); ell(ctx, 215, 162, 2.5, 2.5, '#ff6a6a'); }
      for (i = 0; i < 6; i++) { var fx = ((i * 211 + t * (7 + i * 2)) % 1300) - 300; ctx.globalAlpha = 0.6; ctx.drawImage(fogSprite, fx, 30 + i * 88 + Math.sin(t * 0.4 + i) * 10, 330, 90); }
      ctx.globalAlpha = 1;
      // bats
      for (i = 0; i < 5; i++) {
        var bx = ((i * 230 + t * (34 + i * 7)) % 1000) - 50, by = 60 + i * 88 + Math.sin(t * 1.4 + i * 2) * 28, fl = Math.sin(t * 13 + i) * 6;
        ctx.save(); ctx.translate(bx, by); ctx.beginPath(); ctx.moveTo(0, -3); ctx.quadraticCurveTo(7, -9 - fl, 16, -3 - fl); ctx.quadraticCurveTo(10, -1, 8, 3); ctx.quadraticCurveTo(4, 0, 0, 5); ctx.quadraticCurveTo(-4, 0, -8, 3); ctx.quadraticCurveTo(-10, -1, -16, -3 - fl); ctx.quadraticCurveTo(-7, -9 - fl, 0, -3); ctx.closePath(); paint(ctx, '#1d0d2b'); ell(ctx, -1.5, -1, 0.9, 0.9, '#ff5a5a'); ell(ctx, 1.5, -1, 0.9, 0.9, '#ff5a5a'); ctx.restore();
      }
    } catch (e) { /* ignore */ }
    ctx.restore();
  }
  DH.MapArt = { drawTown: drawTown, spots: spots, drawBuilding: drawBuilding };

  /* ---------- raid scene ---------- */
  var THEME = {
    home: ['#6b3a92', '#7d48a6', '#4a8a52', '#3d7345', '#62d14a', 'DEAD HUNGRY'], sunny: ['#ffd65a', '#ffe48c', '#f7efe0', '#f0a94a', '#ff8a3c', "SUNNY'S PANCAKES"],
    bbq: ['#a8322c', '#bd4238', '#9a6a45', '#83563a', '#7a3b22', "BIG BUBBA'S BBQ"], sushi: ['#f2dfc4', '#e6cda8', '#c79a62', '#b38650', '#c0282f', 'SUSHI SAMURAI'],
    french: ['#8fa0dc', '#a3b2e8', '#f1e8f4', '#54487a', '#3a4a86', 'CHEZ SNOOT'], crab: ['#3f93b8', '#55a8c8', '#b98a5a', '#a07448', '#2f6f9c', "CAP'N CRABBY'S"], gold: ['#6a2a5c', '#7d376c', '#f0d27a', '#2f1d3f', '#d99a22', 'THE GOLDEN FORK']
  };
  function icon(c, id, s, t) {
    try { if (DH.Icons && typeof DH.Icons.draw === 'function') { DH.Icons.draw(c, id, s, t); return; } } catch (e) { /* fall through */ }
    if (id === 'cash') { box(c, -s * 0.45, -s * 0.28, s * 0.9, s * 0.56, 3, '#6fd24a', 2.5); ell(c, 0, 0, s * 0.15, s * 0.15, '#e9ffd0', 2); }
    else { ell(c, 0, 0, s * 0.42, s * 0.34, '#e88a4a', 2.5); ell(c, -s * 0.1, -s * 0.1, s * 0.16, s * 0.08, '#ffc58a'); }
  }
  function sfx(n) { try { if (DH.Audio && typeof DH.Audio.play === 'function') DH.Audio.play(n); } catch (e) { /* ignore */ } }
  function actor(c, a, t) {
    c.save(); c.translate(a.x, a.y); ell(c, 0, 0, 30, 9, 'rgba(20,8,34,.35)'); if (a.rot) { c.translate(0, -12); c.rotate(a.rot); } c.scale(1.5, 1.5);
    var ok = false;
    if (DH.Chars && typeof DH.Chars.draw === 'function') {
      c.save(); try { DH.Chars.draw(c, { look: a.look, zombie: a.z, dir: a.dir, anim: a.anim, phase: t + a.off, mood: a.mood, role: a.z ? 'guard' : 'chef' }, t); ok = true; } catch (e) { /* fallback */ } c.restore();
    }
    if (!ok) {
      var s = Math.sin((t + a.off) * 9), up = a.anim === 'cheer' ? -Math.abs(s) * 8 : 0, skin = a.z ? '#8fd46a' : '#ffc9a0'; c.scale(a.dir ? -1 : 1, 1); c.translate(0, up);
      line(c, [[-6, -20], [-6 - s * 6, 0]], OUT, 9); line(c, [[6, -20], [6 + s * 6, 0]], OUT, 9); box(c, -14, -46, 28, 30, 8, a.z ? '#7a55b0' : '#fff', 3);
      var hy = a.anim === 'cheer' ? -66 : -38 + s * 4; line(c, [[8, -40], [22, hy]], OUT, 9); line(c, [[8, -40], [22, hy]], skin, 5); ell(c, 0, -58, 17, 16, skin, 3); ell(c, 5, -60, 4, 5, '#fff', 2); ell(c, 6, -59, 2, 2, OUT); ell(c, -5, -60, 4, 5, '#fff', 2);
      if (!a.z) { box(c, -13, -84, 26, 14, 6, '#fff', 3); box(c, -11, -75, 22, 8, 1, '#fff', 2.5); }
    }
    if (!a.z && a.anim !== 'flee' && !a.rot) { // weapon
      var sw = a.anim === 'fight' ? Math.sin(t * 14 + a.off) * 0.8 : 0.2; c.save(); c.scale(a.dir ? -1 : 1, 1); c.translate(20, -36); c.rotate(0.4 + sw);
      if (a.w) { line(c, [[0, 0], [0, -18]], OUT, 7); line(c, [[0, 0], [0, -18]], '#7c4c2e', 3.5); ell(c, 0, -28, 12, 11, '#5a5470', 3); ell(c, -2, -30, 7, 6, '#7f7898'); }
      else { line(c, [[0, 2], [0, -36]], OUT, 6); box(c, -5, -30, 10, 24, 4, '#d99b5c', 3); } c.restore();
    }
    c.restore();
  }
  function burst(c, x, y, r, n, fill, rot) {
    var pts = []; for (var i = 0; i < n * 2; i++) { var a = i * Math.PI / n + rot, q = i % 2 ? r * 0.62 : r; pts.push([x + Math.cos(a) * q * 1.25, y + Math.sin(a) * q]); } poly(c, pts, fill, 4);
  }
  function room(c, W, H, fl, th, style, name) {
    var x, y, i; c.fillStyle = th[0]; c.fillRect(0, 0, W, fl); c.fillStyle = th[1]; for (x = 0; x < W; x += 56) c.fillRect(x, 0, 28, fl);
    var g = c.createLinearGradient(0, 0, 0, fl); g.addColorStop(0, 'rgba(30,8,50,.5)'); g.addColorStop(1, 'rgba(30,8,50,0)'); c.fillStyle = g; c.fillRect(0, 0, W, fl);
    c.save(); c.beginPath(); c.rect(0, fl, W, H - fl); c.clip(); c.fillStyle = th[2]; c.fillRect(0, fl, W, H - fl); var n = 5, rh = (H - fl) / n;
    for (y = 0; y < n; y++) for (i = -14; i < 14; i++) if ((i + y) & 1) { var k0 = 62 + y * 16, k1 = k0 + 16, y0 = fl + y * rh; poly(c, [[W / 2 + i * k0, y0], [W / 2 + (i + 1) * k0, y0], [W / 2 + (i + 1) * k1, y0 + rh], [W / 2 + i * k1, y0 + rh]], th[3]); } c.restore();
    c.fillStyle = th[4]; c.fillRect(0, fl - 16, W, 16); line(c, [[0, fl - 16], [W, fl - 16]], OUT, 3.5); line(c, [[0, fl], [W, fl]], OUT, 4);
    [W * 0.16, W * 0.84].forEach(function (wx) { box(c, wx - 42, fl - 180, 84, 78, 8, '#2c1c55', 5); ell(c, wx + 16, fl - 156, 12, 12, '#fff4bd'); poly(c, [[wx - 39, fl - 105], [wx - 39, fl - 124], [wx - 18, fl - 134], [wx - 6, fl - 118], [wx + 16, fl - 128], [wx + 39, fl - 114], [wx + 39, fl - 105]], '#1b1038'); line(c, [[wx, fl - 180], [wx, fl - 102]], OUT, 4); awning(c, wx - 48, wx + 48, fl - 190, th[4], '#fff8ec'); });
    // sign and mascot building
    var label = String(name || th[5]).toUpperCase(), sw = Math.min(W * 0.46, 60 + label.length * 13); box(c, W / 2 - sw / 2, fl - 212, sw, 38, 10, th[4], 5); box(c, W / 2 - sw / 2 + 5, fl - 207, sw - 10, 28, 7, null, 2.5, '#fff2c0'); text(c, label, W / 2, fl - 192, Math.min(20, (sw - 24) / label.length * 1.45), '#fffbe0', 5);
    c.save(); c.translate(W / 2, fl - 116); box(c, -52, -50, 104, 96, 8, '#fff2d8', 5); c.restore(); drawBuildingInto(c, style, W / 2, fl - 118, 84);
    // counter with food
    var cx = W * 0.68, cw = W * 0.34; box(c, cx, fl - 48, cw, 66, 5, th[4], 4.5); for (x = cx + 16; x < cx + cw - 20; x += 38) box(c, x, fl - 32, 26, 40, 4, 'rgba(255,255,255,.16)', 2.5); box(c, cx - 9, fl - 60, cw + 18, 15, 5, '#fff2d8', 4.5);
    ['brainburger', 'spleen_pizza', 'bone_ribs'].forEach(function (id, k) { c.save(); c.translate(cx + 34 + k * cw * 0.32, fl - 76); icon(c, id, 34, 0); c.restore(); });
    // table and hanging lamps
    var tx = W * 0.15; line(c, [[tx, fl + 28], [tx, fl - 16]], OUT, 13); line(c, [[tx, fl + 28], [tx, fl - 16]], '#8d7a9c', 7); ell(c, tx, fl + 30, 24, 7, '#8d7a9c', 4); ell(c, tx, fl - 16, 60, 15, '#fff8ec', 4.5); ell(c, tx - 14, fl - 20, 15, 5, '#d7e4f5', 2.5);
    [0.32, 0.68].forEach(function (f) { var lx = W * f; line(c, [[lx, 0], [lx, 44]], OUT, 4); glow(c, lx, 74, 100, '255,200,90', 0.4); poly(c, [[lx - 9, 42], [lx + 9, 42], [lx + 24, 64], [lx - 24, 64]], th[4], 4); ell(c, lx, 66, 9, 6, '#fff6b8', 2.5); });
  }
  function drawBuildingInto(c, style, x, y, s) { c.save(); c.translate(x, y); drawBuilding(c, style, s, 0.4, {}); c.restore(); }

  function start(canvas, o, onDone) {
    o = o || {}; var rival = o.rival || {}, winr = !!o.win, spd = Math.min(4, Math.max(0.5, +o.speed || 1)), done = false, raf = 0, T0 = 0.95, T1 = 4.0, END = 5.5;
    function finish() { if (done) return; done = true; cancelAnimationFrame(raf); try { if (typeof onDone === 'function') onDone(); } catch (e) { if (window.console) console.warn('RaidScene onDone', e); } }
    var api = { skip: finish }, ctx = canvas && canvas.getContext && canvas.getContext('2d');
    if (!ctx) { setTimeout(finish, 0); return api; }
    var style = B[rival.style] ? rival.style : (B[rival.id] ? rival.id : 'sunny'), th = THEME[style], R = Math.random, S = 1, VW = 800, VH = 450, fl = 300, bg = null, sizeKey = '', dpr = 1;
    var team = (Array.isArray(o.team) && o.team.length ? o.team : [{}]).slice(0, 6), Z = [], C = [], parts = [], words = [], t = 0, last = 0, shake = 0, nextHit = T0, ended = false;
    team.forEach(function (m, i) { m = m || {}; Z.push({ z: true, look: m.look, name: m.name, off: i * 0.37, row: i % 3, i: i }); });
    var nc = 3 + (R() < 0.5 ? 1 : 0);
    for (var i = 0; i < nc; i++) { var lk = null; try { if (DH.Chars && typeof DH.Chars.randomLook === 'function') lk = DH.Chars.randomLook('chef', Math.random); } catch (e) { /* ignore */ } C.push({ z: false, look: lk, off: i * 0.53, row: i % 3, i: i, w: i % 2 }); }
    function resize() {
      dpr = Math.min(2, window.devicePixelRatio || 1); var cw = canvas.clientWidth || canvas.width || 640, ch = canvas.clientHeight || canvas.height || 360, k = cw + 'x' + ch + '@' + dpr; if (k === sizeKey) return; sizeKey = k;
      canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr); S = Math.min(ch / 450, cw / 660); VW = cw / S; VH = ch / S; fl = VH * 0.66;
      bg = mk(canvas.width, canvas.height); var b = bg.getContext('2d'); b.scale(S * dpr, S * dpr); room(b, VW, VH, fl, th, style, rival.name);
    }
    function bar(x, y, w, hp, col, name, flip) {
      box(ctx, x, y, w, 22, 11, '#2a1633', 4); if (hp > 0.02) { box(ctx, flip ? x + (w - 4) * (1 - hp) + 2 : x + 2, y + 2, (w - 4) * hp, 18, 9, col); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect((flip ? x + (w - 4) * (1 - hp) : x) + 9, y + 5, Math.max(0, (w - 4) * hp - 16), 4); }
      text(ctx, name, x + w / 2, y + 34, 15, '#fff', 5);
    }
    function frame(now) {
      if (done) return;
      try {
        resize(); var dt = Math.min(0.1, last ? (now - last) / 1000 : 0.016) * spd; last = now; t += dt; var cx = VW / 2, gy = fl + (VH - fl) * 0.5, fight = t >= T0 && t < T1, k, p, a;
        if (fight && t >= nextHit) {
          nextHit = t + 0.3 + R() * 0.12; shake = 9; sfx(R() < 0.5 ? 'bite' : 'whoosh'); words.push({ s: ['POW!', 'CHOMP!', 'BONK!', 'SPLAT!', 'CRUNCH!'][(R() * 5) | 0], x: cx + (R() - 0.5) * 250, y: gy - 90 - R() * 85, l: 0, c: ['#ffe14a', '#8dff5c', '#ff8a3c', '#ff6f91'][(R() * 4) | 0], r: (R() - 0.5) * 0.5 });
          for (k = 0; k < 5; k++) parts.push({ x: cx, y: gy - 60, vx: (R() - 0.5) * 620, vy: -200 - R() * 330, k: k === 0 ? 'plate' : k === 1 ? ['brainburger', 'spleen_pizza', 'bone_ribs'][(R() * 3) | 0] : k === 2 ? 'fist' : 'star', a: R() * 6, l: 0 });
        }
        if (t >= T1 && !ended) { ended = true; shake = 14; sfx(winr ? 'win' : 'lose'); if (winr) for (k = 0; k < 24; k++) parts.push({ x: VW * (0.12 + R() * 0.66), y: -30 - R() * 380, vx: 0, vy: 90 + R() * 80, k: ['cash', 'bone_ribs', 'cash', 'brainburger'][k % 4], a: R() * 6, l: -2 }); }
        shake *= Math.pow(0.02, dt);
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(bg, 0, 0); ctx.setTransform(S * dpr, 0, 0, S * dpr, 0, 0); ctx.save(); ctx.translate(Math.sin(t * 71) * shake, Math.cos(t * 57) * shake * 0.6);
        var q = Math.min(1, t / T0), e = q * q * (3 - 2 * q), r = Math.max(0, t - T1);
        Z.forEach(function (z) {
          var slot = cx - 74 - z.i * Math.min(48, (cx - 110) / Math.max(1, Z.length)); z.rot = 0; z.dir = 0; z.x = -90 - z.i * 60 + (slot + 90 + z.i * 60) * e; z.anim = 'walk'; z.mood = 'angry'; z.y = gy - 22 + z.row * 24;
          if (fight) { z.anim = 'fight'; z.x += Math.sin(t * 9 + z.i * 2) * 22 + 16; z.y -= Math.abs(Math.sin(t * 7 + z.i)) * 9; }
          if (r > 0) { if (winr) { z.anim = 'cheer'; z.mood = 'happy'; z.x += Math.min(1, r * 2) * 50; } else { z.anim = 'walk'; z.mood = 'sad'; z.dir = 1; z.x -= r * 190; z.rot = Math.sin(t * 6 + z.i) * 0.13; } }
        });
        C.forEach(function (m) {
          var home = VW - 70 - m.i * 58, slot = cx + 78 + m.i * 48; m.rot = 0; m.dir = 1; m.anim = q < 0.35 ? 'idle' : 'walk'; m.mood = 'angry'; m.x = home + (slot - home) * e; m.y = gy - 18 + m.row * 24;
          if (fight) { m.anim = 'fight'; m.x += Math.sin(t * 8 + m.i * 3) * 22 - 16; m.y -= Math.abs(Math.sin(t * 8 + m.i)) * 9; }
          if (r > 0) { if (!winr) { m.anim = 'cheer'; m.mood = 'happy'; } else if (m.i === 0) { m.anim = 'idle'; m.mood = 'sad'; m.rot = Math.min(1, r * 4) * 1.5; m.x += Math.min(1, r * 3) * 46; } else { m.anim = 'flee'; m.mood = 'scared'; m.dir = 0; m.x += r * 330; } }
        });
        Z.concat(C).sort(function (m, n) { return m.y - n.y; }).forEach(function (m) { actor(ctx, m, t); });
        // cartoon dust cloud
        var cl = fight ? Math.min(1, (t - T0) * 5) : r > 0 && r < 0.45 ? 1 - r / 0.45 : 0;
        if (cl > 0) {
          ctx.save(); ctx.translate(cx, gy - 52); ctx.scale(cl, cl); if (r > 0) ctx.globalAlpha = cl;
          for (var pass = 0; pass < 3; pass++) for (k = 0; k < 11; k++) { a = k * TAU / 11 + t * 1.6; var rr = 30 + Math.sin(t * 11 + k * 2) * 7, px = Math.cos(a) * 80, py = Math.sin(a) * 42; if (pass === 0) ell(ctx, px, py, rr + 4, rr + 4, OUT); else if (pass === 1) ell(ctx, px, py, rr, rr, '#d9c8e2'); else ell(ctx, px - 5, py - 7, rr * 0.7, rr * 0.62, '#fbf4ff'); }
          ell(ctx, 0, 0, 82, 44, '#f1e6f7'); for (k = 0; k < 3; k++) { a = t * 4 + k * 2.1; ctx.beginPath(); ctx.arc(Math.cos(a) * 40, Math.sin(a) * 20, 14, a, a + 4); paint(ctx, null, 3.5, '#a78fb8'); }
          for (k = 0; k < 4; k++) { a = k * TAU / 4 + 0.5 + Math.sin(t * 3 + k) * 0.5; var ex = 88 + Math.abs(Math.sin(t * 12 + k * 2)) * 34; ctx.save(); ctx.rotate(a); line(ctx, [[60, 0], [ex, 0]], OUT, 19); line(ctx, [[60, 0], [ex, 0]], k % 2 ? '#8fd46a' : '#fff', 12); ell(ctx, ex + 6, 0, 14, 13, k % 2 ? '#8fd46a' : '#ffc9a0', 4); line(ctx, [[ex + 9, -4], [ex + 17, -4]], OUT, 2.5); line(ctx, [[ex + 9, 3], [ex + 17, 3]], OUT, 2.5); ctx.restore(); } ctx.restore();
        }
        parts = parts.filter(function (m) { return m.l < 1.6 && m.y < VH + 60; });
        parts.forEach(function (m) {
          m.l += dt; if (m.l > 0 && m.vx) m.vy += 720 * dt; m.x += m.vx * dt; m.y += m.vy * dt * (m.vx ? 1 : 2.4); m.a += dt * 5; ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(m.vx ? m.a : Math.sin(m.a) * 0.4);
          if (m.k === 'plate') { ell(ctx, 0, 0, 17, 11, '#fff', 3.5); ell(ctx, 0, 0, 10, 6, '#dbe6f5', 1.5, '#a9b8d0'); } else if (m.k === 'star') burst(ctx, 0, 0, 11, 5, '#ffe14a', 0); else if (m.k === 'fist') { line(ctx, [[-12, 0], [12, 0]], OUT, 9); line(ctx, [[-12, 0], [12, 0]], '#dfe6f2', 5); ell(ctx, 13, 0, 7, 5, '#dfe6f2', 3); } else icon(ctx, m.k, 38, t); ctx.restore();
        });
        words = words.filter(function (m) { return m.l < 0.7; });
        words.forEach(function (m) { m.l += dt; var s = m.l < 0.12 ? 0.4 + m.l * 6.5 : 1.18 - Math.min(0.18, (m.l - 0.12)); ctx.save(); ctx.globalAlpha = m.l > 0.5 ? Math.max(0, (0.7 - m.l) / 0.2) : 1; ctx.translate(m.x, m.y); ctx.rotate(m.r); ctx.scale(s, s); burst(ctx, 0, 0, 56, 11, '#fff', 0.1); burst(ctx, 0, 0, 47, 11, m.c, 0.1); text(ctx, m.s, 0, 1, 25, '#fff', 7); ctx.restore(); });
        ctx.restore();
        // health bars
        p = Math.max(0, Math.min(1, (t - T0) / (T1 - T0))); var st = Math.min(1, (Math.floor(p * 9) + Math.min(1, (p * 9 % 1) * 3)) / 9), bw = Math.min(270, VW * 0.37), hw = 1 - st * 0.62, hl = 1 - st;
        bar(18, 16, bw, winr ? hw : hl, '#7be04a', 'YOUR HORDE', false); bar(VW - 18 - bw, 16, bw, winr ? hl : hw, '#ff6a4a', rival.name || th[5], true);
        burst(ctx, cx, 30, 27, 9, '#ffe14a', t * 0.5); text(ctx, 'VS', cx, 31, 20, '#fff', 6);
        if (r > 0.2) { p = Math.min(1, (r - 0.2) * 4); a = p < 1 ? p * 1.15 : 1 + Math.sin(t * 6) * 0.02; ctx.save(); ctx.translate(cx, VH * 0.34); ctx.rotate(-0.04); ctx.scale(a, a); poly(ctx, [[-215, -36], [215, -36], [190, 0], [215, 36], [-215, 36], [-190, 0]], winr ? '#5cc23a' : '#8a3a6a', 5); text(ctx, winr ? 'RAID SUCCESS!' : 'CHASED OUT!', 0, 2, 42, winr ? '#fff6b0' : '#ffd0dc', 10); ctx.restore(); }
        if (t < 0.35) { ctx.fillStyle = 'rgba(20,6,34,' + (1 - t / 0.35) + ')'; ctx.fillRect(0, 0, VW, VH); }
      } catch (e) { t = Math.max(t, 0) + 0.02; }
      if (t >= END) finish(); else raf = requestAnimationFrame(frame);
    }
    sfx('raid'); raf = requestAnimationFrame(frame); return api;
  }
  DH.RaidScene = { start: start };
})();
