/* Dead Hungry - furniture, room and street art (pure canvas) */
window.DH = window.DH || {};
(function () {
  'use strict';
  var OUT = '#2a1633', TAU = Math.PI * 2, FONT = 'Impact, "Arial Black", sans-serif';

  /* ---------- helpers ---------- */
  function rng(s) {
    s = s >>> 0;
    return function () { s = (s + 0x6D2B79F5) >>> 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function P(x, y, z) { return [(x - y) * 48, (x + y) * 24 - (z || 0)]; }
  var shadeCache = {};
  function shade(hex, a) {
    var k = hex + a; if (shadeCache[k]) return shadeCache[k];
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255;
    function m(v, to) { return Math.round(v + (to - v) * Math.abs(a)); }
    if (a >= 0) { r = m(r, 255); g = m(g, 250); b = m(b, 225); } else { r = m(r, 30); g = m(g, 8); b = m(b, 50); }
    return shadeCache[k] = '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  function C(b) { return typeof b === 'string' ? { t: shade(b, .24), l: b, r: shade(b, -.28) } : b; }
  function fs(c, fill, stroke, lw) {
    c.lineJoin = 'round'; c.lineCap = 'round';
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke !== null && stroke !== false) { c.strokeStyle = stroke || OUT; c.lineWidth = lw || 2; c.stroke(); }
  }
  function poly(c, p, fill, stroke, lw) { c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); c.closePath(); fs(c, fill, stroke, lw); }
  function line(c, p, col, lw) { c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); fs(c, null, col, lw); }
  function ell(c, x, y, rx, ry, fill, stroke, lw) { c.beginPath(); c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, TAU); fs(c, fill, stroke, lw); }
  function rr(c, x, y, w, h, r, fill, stroke, lw) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); fs(c, fill, stroke, lw);
  }
  function text(c, s, x, y, size, fill, stroke, lw, maxW) {
    c.font = size + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 3; if (maxW) c.strokeText(s, x, y, maxW); else c.strokeText(s, x, y); }
    c.fillStyle = fill; if (maxW) c.fillText(s, x, y, maxW); else c.fillText(s, x, y);
  }
  function tf(c, a, b, d, e, x, y, fn) { c.save(); c.transform(a, b, d, e, x, y); fn(c); c.restore(); }
  function faceX(c, d, fn) { tf(c, 1, -.5, 0, 1, d * 48, d * 24, fn); }
  function faceY(c, d, fn) { tf(c, 1, .5, 0, 1, -d * 48, d * 24, fn); }
  function flat(c, z, fn) { tf(c, 1, .5, -1, .5, 0, -z, fn); }
  function plane(c, rot, d, fn) { (rot % 2 ? faceY : faceX)(c, d, fn); }
  function front(c, rot, d, fn) { if (rot < 2) plane(c, rot, d, fn); }
  function back(c, rot, d, fn) { if (rot > 1) plane(c, rot, d, fn); }
  function side(c, rot, d, fn) { plane(c, rot + 1, d, fn); }
  function w(rot, u, v) { return rot === 0 ? [u, v] : rot === 1 ? [-v, u] : rot === 2 ? [-u, -v] : [v, -u]; }
  function box(c, x0, y0, x1, y1, z0, z1, col, lw) {
    col = C(col);
    poly(c, [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], col.l, OUT, lw);
    poly(c, [P(x1, y1, z0), P(x1, y0, z0), P(x1, y0, z1), P(x1, y1, z1)], col.r, OUT, lw);
    poly(c, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], col.t, OUT, lw);
    if (x1 - x0 > .2 && y1 - y0 > .2) {
      var a = P(x0, y1, z1), b = P(x1, y1, z1), d = P(x1, y0, z1);
      line(c, [[a[0] + 3, a[1] + 3.5], [b[0], b[1] + 2.5], [d[0] - 3, d[1] + 3.5]], 'rgba(255,255,255,.35)', 1.3);
    }
  }
  function lbox(c, rot, u0, v0, u1, v1, z0, z1, col, lw) {
    var a = w(rot, u0, v0), b = w(rot, u1, v1);
    box(c, Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), z0, z1, col, lw);
  }
  function lboxes(c, rot, list) {
    list.map(function (b) { var a = w(rot, b[0] + b[2], b[1] + b[3]); return [a[0] + a[1] + b[4] * .002, b]; })
      .sort(function (a, b) { return a[0] - b[0]; }).forEach(function (o) { var b = o[1]; lbox(c, rot, b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7]); });
  }
  function legs(c, d, t, z, col) { [[-d, -d], [d, -d], [-d, d], [d, d]].forEach(function (p) { box(c, p[0] - t, p[1] - t, p[0] + t, p[1] + t, 0, z, col, 1.6); }); }
  function prism(c, pts, z0, z1, col) {
    col = C(col); var n = pts.length, i, area = 0;
    for (i = 0; i < n; i++) { var q = pts[(i + 1) % n]; area += pts[i][0] * q[1] - q[0] * pts[i][1]; }
    if (area < 0) pts = pts.slice().reverse();
    for (i = 0; i < n; i++) {
      var a = pts[i], b = pts[(i + 1) % n], nx = b[1] - a[1], ny = a[0] - b[0];
      if (nx + ny > 0.001) poly(c, [P(a[0], a[1], z0), P(b[0], b[1], z0), P(b[0], b[1], z1), P(a[0], a[1], z1)], nx > ny ? col.r : col.l);
    }
    poly(c, pts.map(function (p) { return P(p[0], p[1], z1); }), col.t);
  }
  function cel(c, x0, x1, b) {
    var g = c.createLinearGradient(x0, 0, x1, 0), L = shade(b, .3), D = shade(b, -.3);
    g.addColorStop(0, L); g.addColorStop(.24, L); g.addColorStop(.26, b); g.addColorStop(.66, b); g.addColorStop(.68, D); g.addColorStop(1, D); return g;
  }
  function cyl(c, x, y, r0, r1, h, b, top) {
    var m = Math.max(r0, r1);
    c.beginPath(); c.moveTo(x - r1, y - h); c.lineTo(x - r0, y); c.ellipse(x, y, r0, r0 / 2, 0, Math.PI, 0, true); c.lineTo(x + r1, y - h); c.closePath();
    fs(c, cel(c, x - m, x + m, b)); ell(c, x, y - h, r1, r1 / 2, top || shade(b, .24));
  }
  function extrude(c, rot, u0, u1, path, sideCol, faceFn, faceCol) {
    var d0 = rot < 2 ? u0 : -u1, d1 = rot < 2 ? u1 : -u0, n = Math.ceil((d1 - d0) * 48) + 1, i;
    for (i = 0; i <= n; i++) plane(c, rot, d0 + (d1 - d0) * i / n, function () { path(c); fs(c, null, OUT, 4); });
    for (i = 0; i <= n; i++) plane(c, rot, d0 + (d1 - d0) * i / n, function () { path(c); fs(c, i < 2 ? shade(sideCol, .3) : sideCol, null); });
    plane(c, rot, d1, function () { path(c); fs(c, faceCol || sideCol, OUT, 1.6); if (faceFn) faceFn(c, rot < 2); });
  }
  function archPath(hw, h, base) { return function (c) { base = base || 0; c.beginPath(); c.moveTo(-hw, -base); c.lineTo(-hw, -(h - hw)); c.arc(0, -(h - hw), hw, Math.PI, 0); c.lineTo(hw, -base); c.closePath(); }; }
  function shadow(c, r) { ell(c, 2, 3, r, r / 2, 'rgba(30,10,45,.32)', null); }
  function sqShadow(c, d) { poly(c, [P(-d, -d), P(d + .06, -d), P(d + .06, d + .06), P(-d, d + .06)], 'rgba(30,10,45,.3)', null); }
  function skull(c, x, y, s, col) {
    c.save(); c.translate(x, y); c.scale(s, s); col = col || '#f3ead0';
    rr(c, -5, 2, 10, 8, 2, col, OUT, 1.8); ell(c, 0, -2, 9, 8, col, OUT, 1.8); rr(c, -4, 2, 8, 5, 1, col, null);
    ell(c, -3.6, -1, 2.6, 3, OUT, null); ell(c, 3.6, -1, 2.6, 3, OUT, null); poly(c, [[0, 2], [-1.3, 4.2], [1.3, 4.2]], OUT, null);
    line(c, [[-1.6, 7], [-1.6, 9.5]], OUT, 1); line(c, [[1.6, 7], [1.6, 9.5]], OUT, 1); ell(c, -4, -6.5, 2.6, 1.3, 'rgba(255,255,255,.7)', null); c.restore();
  }
  function bone(c, x0, y0, x1, y1, wd, col) {
    col = col || '#f0e6c8'; var a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, dx = Math.cos(a) * wd * .55, dy = Math.sin(a) * wd * .55, r = wd * .72;
    var k = [[x0 + dx, y0 + dy], [x0 - dx, y0 - dy], [x1 + dx, y1 + dy], [x1 - dx, y1 - dy]];
    line(c, [[x0, y0], [x1, y1]], OUT, wd + 3); k.forEach(function (p) { ell(c, p[0], p[1], r + 1.4, r + 1.4, OUT, null); });
    line(c, [[x0, y0], [x1, y1]], col, wd); k.forEach(function (p) { ell(c, p[0], p[1], r, r, col, null); });
  }
  function brain(c, x, y, s, col) {
    c.save(); c.translate(x, y); c.scale(s, s); var D = shade(col, -.35);
    c.beginPath(); c.moveTo(-13, 4); c.bezierCurveTo(-19, -2, -14, -11, -8, -10); c.bezierCurveTo(-5, -16, 3, -15, 4, -12); c.bezierCurveTo(12, -14, 17, -6, 14, -1); c.bezierCurveTo(17, 5, 10, 9, 5, 7); c.bezierCurveTo(0, 11, -10, 10, -13, 4); fs(c, col);
    [[[-9, -8], [-6, -4], [-10, -1], [-6, 3]], [[-2, -13], [-1, -7], [3, -5], [0, 0], [2, 6]], [[6, -11], [8, -6], [5, -3]], [[13, -2], [8, 0], [9, 4]]].forEach(function (l) { line(c, l, D, 1.8); });
    ell(c, -6, -9, 3, 1.5, 'rgba(255,255,255,.7)', null); c.restore();
  }
  function glow(c, x, y, r, col, a) { c.save(); c.fillStyle = col; for (var i = 3; i > 0; i--) { c.globalAlpha = a / 3; c.beginPath(); c.arc(x, y, r * i / 3, 0, TAU); c.fill(); } c.restore(); }
  function halo(c, x, y, r, rgb, a) { var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function flame(c, x, y, s, t, a, b) {
    var k = Math.sin(t * 11 + x) * 2.2, h = 13 + Math.sin(t * 17 + x * 3) * 2.5;
    c.save(); c.translate(x, y); c.scale(s, s);
    c.beginPath(); c.moveTo(-5, 0); c.quadraticCurveTo(-7, -6, k, -h); c.quadraticCurveTo(7, -6, 5, 0); c.quadraticCurveTo(0, 3, -5, 0); fs(c, a || '#ff7a1a', '#7a1f1f', 1.2);
    c.beginPath(); c.moveTo(-2.6, 0); c.quadraticCurveTo(-3.4, -4, k * .5, -h * .6); c.quadraticCurveTo(3.4, -4, 2.6, 0); c.closePath(); fs(c, b || '#ffe25a', null); c.restore();
  }
  function steam(c, x, y, t, col) { c.save(); c.fillStyle = col || '#efe6ff'; for (var i = 0; i < 4; i++) { var p = (t * .45 + i / 4) % 1; c.globalAlpha = (1 - p) * .42; c.beginPath(); c.arc(x + Math.sin(p * 6 + i * 2) * 6, y - p * 44, 3.5 + p * 8, 0, TAU); c.fill(); } c.restore(); }
  function bubbles(c, x, y, rx, t, col, n) { for (var i = 0; i < (n || 4); i++) { var p = (t * .9 + i * .29) % 1, a = i * 2.4 + Math.floor(t * .9 + i * .29) * 1.7, r = 1.5 + p * 3; if (p < .9) ell(c, x + Math.cos(a) * rx * .6, y + Math.sin(a) * rx * .25 - p * 3, r, r, col, OUT, 1); } }
  function drip(c, x, y, len, wd, col) { c.beginPath(); c.moveTo(x - wd, y); c.lineTo(x - wd * .6, y + len * .7); c.arc(x, y + len - wd * .4, wd * .8, Math.PI, 0, true); c.lineTo(x + wd, y); c.closePath(); fs(c, col, OUT, 1.4); ell(c, x - wd * .2, y + len - wd * .6, wd * .25, wd * .4, 'rgba(255,255,255,.7)', null); }
  function crack(c, x, y, r, s, col) { var p = [[x, y]], a = r() * TAU; for (var i = 0; i < 4; i++) { a += (r() - .5) * 1.4; x += Math.cos(a) * s; y += Math.sin(a) * s; p.push([x, y]); } line(c, p, col || 'rgba(42,22,51,.55)', 1.2); }
  function slats(c, x, y, wd, h, n, col) { for (var i = 1; i < n; i++) line(c, [[x + wd * i / n, y], [x + wd * i / n, y + h]], col || 'rgba(42,22,51,.55)', 1.3); }
  function eye(c, x, y, r, iris) { ell(c, x, y, r, r, '#fdf6e6', OUT, 1.2); ell(c, x + r * .2, y, r * .5, r * .5, iris || '#6ad13b', null); ell(c, x + r * .2, y, r * .22, r * .22, OUT, null); }
  function flip(c, rot, fn) { c.save(); if (rot === 1 || rot === 2) c.scale(-1, 1); fn(c); c.restore(); }

  var S = {}, D = {};

  /* ---------- tables ---------- */
  S.table_crate = function (c) {
    sqShadow(c, .38); box(c, -.29, -.29, .29, .29, 0, 28, '#a8703c');
    function f(c) { rr(c, -12, -25, 24, 22, 1, '#7d4d2b', OUT, 1.4); line(c, [[-11, -4], [11, -24]], OUT, 6); line(c, [[-11, -4], [11, -24]], '#c98d50', 3.5); [[-11, -24], [11, -4]].forEach(function (p) { ell(c, p[0], p[1], 1, 1, OUT, null); }); }
    faceY(c, .29, f); faceX(c, .29, f);
    [[-.42, -.15, '#c08a4e'], [-.13, .13, '#d29c5c'], [.15, .42, '#b57f45']].forEach(function (b, i) { box(c, -.42 + i * .02, b[0], .43 - i * .025, b[1], 29, 34, b[2], 1.8); });
    flat(c, 34, function () { line(c, [[-16, -14], [-6, -13]], '#8a5a30', 1.2); line(c, [[4, 1], [16, 2]], '#8a5a30', 1.2); ell(c, 16, -13, 1.2, 1.2, OUT, null); ell(c, -16, 13, 1.2, 1.2, OUT, null); });
  };
  S.table_diner = function (c) {
    shadow(c, 32); cyl(c, 0, 0, 19, 16, 4, '#9fb0c4'); cyl(c, 0, -5, 6, 5, 22, '#c9d6e4'); cyl(c, 0, -26, 33, 33, 8, '#b9c8d9', '#e6eef5');
    line(c, [[-32, -29], [-26, -24]], '#fff', 2); ell(c, 0, -34, 29, 14.5, '#e23b4e', OUT, 1.6);
    c.beginPath(); c.ellipse(0, -34, 26, 12.6, 0, Math.PI * .9, Math.PI * 1.5); fs(c, null, '#ff97a0', 2.4); ell(c, 0, -34, 20, 10, null, '#2ec4b6', 2.2);
  };
  S.table_tomb = function (c) {
    sqShadow(c, .38); [[-.26, -.26], [.26, -.26], [-.26, .26], [.26, .26]].forEach(function (p) { var q = P(p[0], p[1]); bone(c, q[0], q[1] - 4, q[0], q[1] - 24, 5); });
    box(c, -.42, -.42, .42, .42, 25, 34, '#8d8aa6'); faceY(c, .42, function () { text(c, 'R.I.P', 0, -29.5, 8, '#4a4263'); }); faceX(c, .42, function () { line(c, [[-14, -31], [-8, -28], [-4, -31]], OUT, 1.1); });
    flat(c, 34, function () { rr(c, -17, -17, 34, 34, 5, null, '#77738f', 1.6); line(c, [[-20, 8], [-13, 12], [-11, 19]], OUT, 1.2); });
    [[-34, -17], [-22, -11]].forEach(function (p) { ell(c, p[0], p[1] - 14, 4, 2.6, '#7fc241', OUT, 1.2); });
  };
  S.table_neon = function (c) {
    sqShadow(c, .38); halo(c, 0, -6, 44, '120,255,60', .35); legs(c, .3, .045, 27, '#6d5a8c');
    box(c, -.42, -.42, .42, .42, 27, 34, { t: '#8dfb4e', l: '#4fd32c', r: '#2c9a35' });
    flat(c, 34, function () { rr(c, -17, -17, 34, 34, 6, '#b6ff7a', '#e9ffc9', 1.8); line(c, [[-13, 3], [3, -13]], '#f4ffe2', 3); line(c, [[-13, 9], [9, -13]], '#f4ffe2', 1.4); });
  };
  D.table_neon = function (c, rot, t) { c.save(); c.globalAlpha = .18 + .16 * Math.sin(t * 3); poly(c, [P(-.42, -.42, 34), P(.42, -.42, 34), P(.42, .42, 34), P(-.42, .42, 34)], '#eaff9a', null); c.restore(); };

  /* ---------- chairs ---------- */
  function chairBack(c, id, rot) {
    if (id === 'chair_crate') { lboxes(c, rot, [[-.31, -.25, -.24, -.1, 20, 48, '#b57a42', 1.7], [-.31, -.07, -.24, .08, 20, 54, '#c98d50', 1.7], [-.31, .11, -.24, .25, 20, 46, '#a76d38', 1.7]]); plane(c, rot, rot < 2 ? -.24 : .31, function () { line(c, [[-11, -36], [11, -34]], OUT, 6.5); line(c, [[-11, -36], [11, -34]], '#8a5a30', 4); }); }
    else if (id === 'chair_diner') extrude(c, rot, -.32, -.22, function () { rr(c, -13, -57, 26, 37, 8, null, null); }, '#c3d0de', function (c, f) { rr(c, -10, -54, 20, 31, 6, '#e23b4e', OUT, 1.2); if (f) { slats(c, -10, -52, 20, 27, 3, '#a81f3a'); line(c, [[-7, -50], [-7, -40]], '#ffa3ad', 2); } else { skull(c, 0, -40, .75); } }, '#e4edf5');
    else if (id === 'chair_bone') plane(c, rot, rot < 2 ? -.26 : .27, function () { bone(c, -10, -20, -11, -50, 4); bone(c, 10, -20, 11, -50, 4); [-29, -37, -45].forEach(function (y) { line(c, [[-9, y], [0, y - 3], [9, y]], OUT, 6); line(c, [[-9, y], [0, y - 3], [9, y]], '#f0e6c8', 3.4); }); skull(c, 0, -57, .85); });
    else extrude(c, rot, -.34, -.22, function (c) { c.beginPath(); c.moveTo(-14, -18); c.lineTo(-15, -62); c.lineTo(-8, -58); c.lineTo(0, -74); c.lineTo(8, -58); c.lineTo(15, -62); c.lineTo(14, -18); c.closePath(); }, '#d9962a', function (c, f) { if (f) { rr(c, -10, -54, 20, 34, 5, '#7d3fb8', OUT, 1.4);[[-5, -46], [5, -46], [0, -38], [-5, -30], [5, -30]].forEach(function (p) { ell(c, p[0], p[1], 1.4, 1.4, '#ffd95a', null); }); line(c, [[-8, -50], [-8, -36]], '#b57ce8', 2); } else { rr(c, -10, -52, 20, 30, 4, '#b8741c', OUT, 1.2); skull(c, 0, -38, .8, '#ffe08a'); } ell(c, 0, -62, 3.4, 3.4, '#e23b4e', OUT, 1.2); }, '#f7c23c');
  }
  function chairSeat(c, id, rot) {
    if (id === 'chair_crate') { legs(c, .21, .04, 18, '#8a5a30'); box(c, -.27, -.27, .27, .27, 17, 22, '#c08a4e'); flat(c, 22, function () { line(c, [[-12, -4], [12, -4]], '#7d4d2b', 1.3); line(c, [[-12, 4], [12, 4]], '#7d4d2b', 1.3); }); }
    else if (id === 'chair_diner') { cyl(c, 0, 0, 13, 11, 3, '#9fb0c4'); cyl(c, 0, -3, 4, 4, 12, '#dbe6f0'); cyl(c, 0, -14, 20, 20, 3, '#c3d0de'); cyl(c, 0, -17, 19, 18, 5, '#e23b4e', '#f4596a'); ell(c, -6, -24, 6, 2, '#ffb0b8', null); }
    else if (id === 'chair_bone') { [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]].forEach(function (p) { var q = P(p[0], p[1]); bone(c, q[0], q[1] - 3, q[0], q[1] - 17, 3.6); }); box(c, -.27, -.27, .27, .27, 17, 22, '#d9cba4'); flat(c, 22, function () { rr(c, -9, -9, 18, 18, 4, '#8e3f5c', OUT, 1.3); }); }
    else { box(c, -.28, -.28, .28, .28, 0, 17, '#e0a02e'); front(c, rot, .28, function () { skull(c, 0, -10, .65, '#ffe08a'); }); box(c, -.27, -.27, .27, .27, 16, 22, '#7d3fb8'); ell(c, -5, -24, 6, 2, '#b57ce8', null); }
  }
  ['chair_crate', 'chair_diner', 'chair_bone', 'chair_throne'].forEach(function (id) {
    S[id] = function (c, rot) { shadow(c, 24); if (rot < 2) { chairBack(c, id, rot); chairSeat(c, id, rot); } else { chairSeat(c, id, rot); chairBack(c, id, rot); } };
  });

  /* ---------- stoves ---------- */
  function burners(c, z, glowCol) { [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]].forEach(function (p) { var q = P(p[0], p[1], z); ell(c, q[0], q[1], 9, 4.5, '#3a2b45', OUT, 1.4); ell(c, q[0], q[1], 5, 2.5, null, glowCol, 1.6); }); }
  function oven(c, body, glass, knobs) {
    line(c, [[-19, -33], [19, -33]], OUT, 1.4); for (var i = 0; i < 4; i++) { ell(c, -13.5 + i * 9, -37.5, 2.8, 2.8, knobs, OUT, 1.2); line(c, [[-13.5 + i * 9, -37.5], [-12.5 + i * 9, -39.4]], OUT, 1); }
    rr(c, -16, -29, 32, 24, 3, body, OUT, 1.6); rr(c, -11, -21, 22, 13, 3, glass, OUT, 1.4); line(c, [[-8, -11], [-2, -19]], 'rgba(255,255,255,.4)', 2); line(c, [[-12, -25.5], [12, -25.5]], OUT, 4.4); line(c, [[-12, -25.5], [12, -25.5]], '#dfe6ee', 2.2);
  }
  function vents(c, col) { rr(c, -13, -32, 26, 17, 2, col, OUT, 1.4); for (var i = 0; i < 4; i++) line(c, [[-10, -28.5 + i * 3.5], [10, -28.5 + i * 3.5]], OUT, 1.3); }
  S.stove_rusty = function (c, rot) {
    sqShadow(c, .43); box(c, -.42, -.42, .42, .42, 3, 44, '#9a6b52'); burners(c, 44, '#d9622b'); front(c, rot, .42, function () { oven(c, '#b98062', '#3a2333', '#e9c46a'); }); back(c, rot, .42, function () { vents(c, '#7d5342'); });
    side(c, rot, .42, function () { [[-9, -30, 6, 4], [8, -12, 7, 5], [-2, -20, 3, 2.4]].forEach(function (b) { ell(c, b[0], b[1], b[2], b[3], '#c65f2a', null); ell(c, b[0] + 1, b[1] + 1, b[2] * .5, b[3] * .5, '#7a3520', null); }); line(c, [[12, -40], [9, -33], [13, -27]], OUT, 1.2); });
  };
  S.stove_gas = function (c, rot) {
    sqShadow(c, .43); box(c, -.42, -.42, .42, .42, 3, 40, '#d8e2ea'); box(c, -.44, -.44, .44, .44, 39, 44, '#7e8ea4'); burners(c, 44, '#4cc9f0');
    front(c, rot, .42, function () { oven(c, '#2ec4b6', '#1d3246', '#e23b4e'); }); back(c, rot, .42, function () { vents(c, '#a5b4c4'); line(c, [[14, -2], [14, -12]], '#e9c46a', 3); }); side(c, rot, .42, function () { rr(c, -15, -32, 30, 26, 3, null, '#a9b8c8', 1.6); skull(c, 0, -20, .7, '#a9b8c8'); });
  };
  S.stove_cauldron = function (c) {
    shadow(c, 36); var i, a; for (i = 0; i < 9; i++) { a = Math.PI + i / 8 * Math.PI; ell(c, Math.cos(a) * 30, Math.sin(a) * 14 - 3, 7, 5, '#77708f', OUT, 1.6); }
    line(c, [[-14, -2], [12, -8]], OUT, 8); line(c, [[-14, -2], [12, -8]], '#8a5a30', 5); line(c, [[14, -2], [-12, -8]], OUT, 8); line(c, [[14, -2], [-12, -8]], '#a76d38', 5);
    c.beginPath(); c.moveTo(-25, -42); c.bezierCurveTo(-40, -22, -28, -5, 0, -5); c.bezierCurveTo(28, -5, 40, -22, 25, -42); c.closePath(); fs(c, cel(c, -34, 34, '#4b4560'));
    c.beginPath(); c.ellipse(-20, -24, 4, 9, .3, 0, TAU); fs(c, 'rgba(255,255,255,.25)', null); ell(c, 0, -43, 30, 14, '#5d5675'); ell(c, 0, -44, 25, 11, '#5fd23a', OUT, 1.6); ell(c, -8, -47, 8, 2.6, '#b9ff7d', null);
    drip(c, 17, -36, 15, 4, '#5fd23a'); drip(c, -13, -33, 10, 3.2, '#5fd23a'); skull(c, 2, -19, .85);
    for (i = 0; i < 8; i++) { a = i / 7 * Math.PI; ell(c, Math.cos(a) * 31, Math.sin(a) * 14, 7, 5.4, i % 2 ? '#8d86a6' : '#a09ab8', OUT, 1.6); }
  };
  S.stove_inferno = function (c, rot) {
    sqShadow(c, .43); box(c, -.42, -.42, .42, .42, 2, 38, '#5a2340'); box(c, -.45, -.45, .45, .45, 37, 44, '#d6361f'); burners(c, 44, '#ffb52e');
    [[-.4, .4, -1], [.4, -.4, 1]].forEach(function (h) { var q = P(h[0], h[1], 42), s = h[2]; c.beginPath(); c.moveTo(q[0] - 5, q[1]); c.quadraticCurveTo(q[0] + s * 8, q[1] - 8, q[0] + s * 2, q[1] - 22); c.quadraticCurveTo(q[0] + s * 13, q[1] - 8, q[0] + 5, q[1] + 1); c.closePath(); fs(c, '#f0e6c8', OUT, 1.6); });
    front(c, rot, .42, function () { poly(c, [[-15, -32], [-4, -28], [-13, -25]], '#ffd23f', OUT, 1.4); poly(c, [[15, -32], [4, -28], [13, -25]], '#ffd23f', OUT, 1.4); rr(c, -16, -22, 32, 17, 6, '#ff7a1a', OUT, 1.8); for (var i = 0; i < 5; i++) { var x = -16 + i * 6.4; poly(c, [[x, -22], [x + 6.4, -22], [x + 3.2, -14]], '#f7edd2', OUT, 1); poly(c, [[x, -5], [x + 6.4, -5], [x + 3.2, -12]], '#f7edd2', OUT, 1); } });
    back(c, rot, .42, function () { vents(c, '#7a2f52'); }); side(c, rot, .42, function () { line(c, [[-14, -8], [-6, -18], [-8, -26], [2, -32]], '#ff7a1a', 2.4); line(c, [[-6, -18], [6, -14], [14, -20]], '#ff7a1a', 2); });
  };
  function stoveDyn(fa, fb, pot, goo, bub) {
    return function (c, rot, t, st) {
      if (!st || !(st.active || st.paused)) return;
      var on = st.active; // a paused pot stays on the stove with the fire out
      if (on) front(c, rot, .42, function () { c.save(); c.globalAlpha = .65 + .25 * Math.sin(t * 13); rr(c, -10, -20, 20, 11, 2, fa, null); c.restore(); });
      if (on) glow(c, 0, -48, 34, fa, .25); if (on) [-15, -7, 7, 15].forEach(function (x, i) { flame(c, x, -44 + (i % 3 ? 4 : 0), .75, t + i, fa, fb); });
      cyl(c, 0, -48, 16, 18, 15, pot, shade(pot, .3)); ell(c, 0, -63, 15, 7, goo, OUT, 1.4); line(c, [[-22, -57], [-18, -58]], OUT, 5); line(c, [[18, -58], [22, -57]], OUT, 5); if (on) { bubbles(c, 0, -64, 14, t, bub, 5); steam(c, 0, -68, t); }
    };
  }
  D.stove_rusty = stoveDyn('#ff7a1a', '#ffe25a', '#8a8398', '#b0562d', '#e08a4a');
  D.stove_gas = stoveDyn('#3aa9ff', '#c9f4ff', '#d5455a', '#f0a63a', '#ffd98a');
  D.stove_inferno = stoveDyn('#ff3d1a', '#ffd23f', '#3f3350', '#c42847', '#ff8a5a');
  D.stove_cauldron = function (c, rot, t, st) { if (!st || !st.active) { bubbles(c, 0, -44, 20, t * .4, '#9df56a', 2); return; } glow(c, 0, -10, 42, '#ff9a2e', .3); [-24, -13, 0, 13, 24].forEach(function (x, i) { flame(c, x, 4 - Math.abs(x) * .2, 1, t + i * .7); }); bubbles(c, 0, -45, 22, t * 1.4, '#c4ff8a', 7); steam(c, 0, -52, t, '#c9ff9a'); };

  /* ---------- counters ---------- */
  S.counter_wood = function (c, rot) {
    sqShadow(c, .44); box(c, -.42, -.42, .42, .42, 0, 37, '#a86a3a'); box(c, -.47, -.47, .47, .47, 36, 42, '#d29c5c');
    front(c, rot, .42, function () { [-10, 10].forEach(function (x) { rr(c, x - 8, -32, 16, 27, 2, '#c4834a', OUT, 1.5); rr(c, x - 5, -28, 10, 19, 1, null, '#8a5230', 1.2); }); skull(c, -4.5, -19, .32); skull(c, 4.5, -19, .32); });
    back(c, rot, .42, function () { slats(c, -20, -36, 40, 35, 5); }); side(c, rot, .42, function () { slats(c, -20, -36, 40, 35, 4); line(c, [[-6, -10], [-2, -18]], OUT, 1.2); }); flat(c, 42, function () { line(c, [[-21, -8], [21, -8]], '#a8733c', 1.2); line(c, [[-21, 8], [21, 8]], '#a8733c', 1.2); });
  };
  S.counter_steel = function (c, rot) {
    sqShadow(c, .44); box(c, -.42, -.42, .42, .42, 0, 37, '#8fa2b8'); box(c, -.47, -.47, .47, .47, 36, 42, '#c9d6e4');
    front(c, rot, .42, function () { rr(c, -16, -32, 32, 27, 2, '#4a4263', OUT, 1.5); line(c, [[-16, -18], [16, -18]], '#c9d6e4', 3); for (var i = 0; i < 3; i++) { ell(c, -9 + i * 9, -21, 4, 2, '#fff', OUT, 1); ell(c, -9 + i * 9, -23, 4, 2, '#fff', OUT, 1); } rr(c, -12, -14, 9, 9, 1, '#6ad13b', OUT, 1.2); rr(c, 2, -13, 10, 8, 1, '#ff8c2b', OUT, 1.2); });
    back(c, rot, .42, function () { [[-14, -30], [14, -30], [-14, -6], [14, -6]].forEach(function (p) { ell(c, p[0], p[1], 1.6, 1.6, '#dfe6ee', OUT, 1); }); }); side(c, rot, .42, function () { line(c, [[-12, -8], [6, -30]], 'rgba(255,255,255,.4)', 4); line(c, [[-3, -8], [12, -26]], 'rgba(255,255,255,.3)', 2); }); flat(c, 42, function () { line(c, [[-16, 6], [6, -16]], '#fff', 3); });
  };
  S.counter_marble = function (c, rot) {
    sqShadow(c, .44); box(c, -.42, -.42, .42, .42, 0, 37, '#6b3f8f'); box(c, -.45, -.45, .45, .45, 33, 37, '#f0b93a', 1.6); box(c, -.47, -.47, .47, .47, 36, 42, '#e9e2ee');
    function f(c) { rr(c, -15, -29, 30, 24, 3, '#8351ab', '#f0b93a', 2); } side(c, rot, .42, f); plane(c, rot, .42, f); front(c, rot, .42, function () { skull(c, 0, -18, .95, '#ffd95a'); });
    flat(c, 42, function () { line(c, [[-20, -9], [-8, -13], [-2, -5], [9, -9], [20, 2]], '#b7a8c8', 1.4); line(c, [[-12, 16], [-3, 8], [8, 14]], '#b7a8c8', 1.2); });
  };

  /* ---------- appliances ---------- */
  S.fridge = function (c, rot) {
    sqShadow(c, .41); box(c, -.39, -.39, .39, .39, 3, 104, '#5fc9bd');
    front(c, rot, .39, function () { rr(c, -17, -101, 34, 33, 5, '#83e0d4', OUT, 1.8); rr(c, -17, -65, 34, 58, 5, '#83e0d4', OUT, 1.8); [[-96, -84], [-58, -38]].forEach(function (h) { line(c, [[12, h[0]], [12, h[1]]], OUT, 5); line(c, [[12, h[0]], [12, h[1]]], '#eef5fa', 2.6); }); line(c, [[-13, -96], [-13, -78]], '#d4fff8', 2.4); rr(c, -10, -54, 14, 16, 1, '#ffe9a8', OUT, 1.2); line(c, [[-7, -49], [1, -49]], OUT, 1); line(c, [[-7, -45], [-1, -45]], OUT, 1); skull(c, -4, -85, .6); drip(c, -8, -7, 9, 3.4, '#6ad13b'); drip(c, 2, -7, 6, 2.8, '#6ad13b'); line(c, [[-14, -30], [-8, -26], [-10, -20]], OUT, 1.2); });
    back(c, rot, .39, function () { rr(c, -14, -92, 28, 58, 2, '#3c8f88', OUT, 1.5); for (var i = 0; i < 8; i++) line(c, [[-11, -87 + i * 7], [11, -87 + i * 7]], OUT, 1.5); rr(c, -14, -26, 28, 18, 2, '#4a4263', OUT, 1.5); });
    side(c, rot, .39, function () { ell(c, 6, -20, 6, 8, '#b5773f', null); ell(c, 5, -18, 3, 4, '#7a4526', null); line(c, [[-13, -96], [-13, -40]], 'rgba(255,255,255,.35)', 3); }); ell(c, 0, -106, 9, 5, '#a86a3a', OUT, 1.5); ell(c, 0, -108, 6, 3, '#6ad13b', OUT, 1.2);
  };
  S.sink = function (c, rot) {
    sqShadow(c, .44); box(c, -.42, -.42, .42, .42, 0, 37, '#4d9db0'); box(c, -.46, -.46, .46, .46, 35, 42, '#dfe8ee');
    front(c, rot, .42, function () { rr(c, -16, -31, 32, 26, 2, '#6cc0d0', OUT, 1.5); line(c, [[0, -31], [0, -5]], OUT, 1.4); ell(c, -4, -18, 1.8, 1.8, '#ffd95a', OUT, 1); ell(c, 4, -18, 1.8, 1.8, '#ffd95a', OUT, 1); });
    flat(c, 42, function () { rr(c, -15, -15, 30, 30, 7, '#8b9cb0', OUT, 1.6); rr(c, -12, -12, 26, 26, 6, '#5ec25a', OUT, 1.2); }); ell(c, 8, -44, 5, 2.4, '#d8ffc4', null);
    var q = w(rot, -.36, 0), p = P(q[0], q[1], 42), e = w(rot, -.02, 0), k = P(e[0], e[1], 58); c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[0], p[1] - 26, (p[0] + k[0]) / 2, (p[1] + k[1]) / 2 - 15); c.quadraticCurveTo(k[0], k[1] - 8, k[0], k[1]); fs(c, null, OUT, 7); fs(c, null, '#c9d6e4', 4);
    [0, 1, 2].forEach(function (i) { ell(c, -26, -42 - i * 3.4, 9 - i, 4.4 - i * .4, i % 2 ? '#ffd9c0' : '#fff', OUT, 1.3); });
  };
  D.sink = function (c, rot, t) { var e = w(rot, -.02, 0), k = P(e[0], e[1], 58), p = (t * 1.1) % 1; ell(c, k[0], k[1] + 2 + p * 14, 2, 3, '#8ef05a', OUT, 1); };
  S.jukebox = function (c, rot) {
    sqShadow(c, .4); extrude(c, rot, -.26, .3, archPath(19, 82), '#8a3b2a', function (c, f) {
      if (!f) { rr(c, -13, -56, 26, 44, 3, '#5a2a30', OUT, 1.5); for (var i = 0; i < 5; i++) line(c, [[-9, -50 + i * 8], [9, -50 + i * 8]], OUT, 1.5); return; }
      archPath(15, 77, 5)(c); fs(c, '#ffb52e', OUT, 1.5); archPath(11, 72, 38)(c); fs(c, '#42204f', OUT, 1.4); ell(c, 0, -53, 8, 8, '#1f1428', '#7a5a94', 1.4); ell(c, 0, -53, 2.6, 2.6, '#e23b4e', null); rr(c, -11, -36, 22, 6, 1, '#f3ead0', OUT, 1.2); slats(c, -11, -36, 22, 6, 5); rr(c, -11, -27, 22, 20, 3, '#c9d6e4', OUT, 1.4); skull(c, 0, -18, .85);
    }, '#b9502f');
  };
  D.jukebox = function (c, rot, t) {
    front(c, rot, .3, function () { for (var i = 0; i < 9; i++) { var a = Math.PI + i / 8 * Math.PI; ell(c, Math.cos(a) * 13, -62 + Math.sin(a) * 13, 2.2, 2.2, 'hsl(' + ((t * 120 + i * 40) % 360) + ',95%,65%)', null); } [-1, 1].forEach(function (s) { for (var j = 0; j < 5; j++) ell(c, s * 13, -54 + j * 11, 1.9, 1.9, 'hsl(' + ((t * 120 + j * 40 + 180) % 360) + ',95%,65%)', null); }); });
    var p = (t * .5) % 1; c.save(); c.globalAlpha = 1 - p; text(c, '\u266A', 10 + Math.sin(t * 3) * 5, -96 - p * 28, 17, '#ffe25a', OUT, 3); c.restore();
  };
  S.vending = function (c, rot) {
    sqShadow(c, .41); box(c, -.38, -.4, .38, .4, 3, 96, '#c4314b');
    front(c, rot, rot === 1 ? .4 : .38, function () { rr(c, -16, -92, 32, 11, 2, '#ffe25a', OUT, 1.5); text(c, 'BRAINZ', 0, -86, 9, '#c4314b'); rr(c, -16, -78, 23, 50, 2, '#2b3a63', OUT, 1.5); for (var j = 0; j < 4; j++) { for (var i = 0; i < 3; i++) { var x = -12 + i * 7.4, y = -72 + j * 12; if ((i + j) % 3 === 0) eye(c, x, y, 3); else if ((i + j) % 3 === 1) brain(c, x, y, .22, '#ff8fb1'); else rr(c, x - 2.4, y - 3.6, 5, 7.4, 1, '#6ad13b', OUT, 1); } line(c, [[-15, -66 + j * 12], [6, -66 + j * 12]], '#8ea2d8', 1.2); } rr(c, 9, -76, 6, 15, 1, '#4a4263', OUT, 1.2); ell(c, 12, -54, 2, 2, '#ffd95a', OUT, 1); rr(c, -13, -22, 26, 12, 2, '#2a1633', OUT, 1.5); });
    back(c, rot, .39, function () { vents(c, '#7d1f38'); }); side(c, rot, .39, function () { line(c, [[-12, -88], [-12, -20]], 'rgba(255,255,255,.3)', 3); skull(c, 2, -52, 1.1); });
  };
  D.vending = function (c, rot, t) { front(c, rot, .4, function () { c.save(); c.globalAlpha = .14 + .1 * Math.sin(t * 9) * Math.sin(t * 2.3); rr(c, -16, -78, 23, 50, 2, '#bff4ff', null); c.restore(); }); };
  S.arcade = function (c, rot) {
    sqShadow(c, .38); lbox(c, rot, -.34, -.3, .34, .3, 0, 40, '#4c3aa0'); lbox(c, rot, -.34, -.3, .1, .3, 40, 92, '#5d47c0'); lbox(c, rot, .1, -.28, .34, .28, 40, 43, '#2b2150', 1.6);
    front(c, rot, .1, function () { rr(c, -13, -90, 26, 12, 2, '#ffe25a', OUT, 1.5); text(c, 'ZOMB-MAN', 0, -83.5, 7, '#c4314b'); rr(c, -12, -74, 24, 24, 4, '#152a3a', OUT, 1.8); ell(c, -4, -62, 4, 4, '#6ad13b', null); ell(c, 5, -60, 2, 2, '#ff8fb1', null); });
    front(c, rot, .34, function () { rr(c, -7, -26, 14, 14, 2, '#2b2150', OUT, 1.5); line(c, [[-2, -20], [2, -20]], '#ffb52e', 2); }); if (rot < 2) { var q = w(rot, .22, .12), a = P(q[0], q[1], 43); line(c, [a, [a[0], a[1] - 7]], OUT, 3); ell(c, a[0], a[1] - 9, 3.4, 3.4, '#e23b4e', OUT, 1.3); [[.2, -.05], [.24, -.17]].forEach(function (k) { q = w(rot, k[0], k[1]); a = P(q[0], q[1], 43); ell(c, a[0], a[1], 3, 1.7, '#ffe25a', OUT, 1); }); }
    back(c, rot, .34, function () { vents(c, '#3a2c80'); }); side(c, rot, .3, function () { text(c, '!', 0, -20, 22, '#6ad13b', OUT, 4); });
  };
  D.arcade = function (c, rot, t) { front(c, rot, .1, function () { rr(c, -11, -73, 22, 22, 3, '#152a3a', null); var x = (t * 12) % 26 - 13, m = .15 + Math.abs(Math.sin(t * 8)) * .6; c.save(); c.beginPath(); c.rect(-11, -73, 22, 22); c.clip(); for (var i = 0; i < 4; i++) if (-9 + i * 6 > x) ell(c, -9 + i * 6, -62, 1.2, 1.2, '#ffe9a8', null); c.beginPath(); c.moveTo(x, -62); c.arc(x, -62, 4.5, m, TAU - m); c.closePath(); fs(c, '#6ad13b', null); ell(c, -x * .7, -55, 2.4, 2.4, '#ff6fa5', null); c.restore(); }); };
  S.coffin = function (c, rot) {
    function h(s) { return [[-.92 * s, -.22 * s], [-.45 * s, -.42 * s], [.92 * s, -.24 * s], [.92 * s, .24 * s], [-.45 * s, .42 * s], [-.92 * s, .22 * s]].map(function (p) { return w(rot, p[0], p[1]); }); }
    poly(c, h(1.05).map(function (p) { return P(p[0], p[1] + .04); }), 'rgba(30,10,45,.32)', null); prism(c, h(.96), 0, 5, '#5b3424'); prism(c, h(1), 4, 26, '#8f5433');
    function at(p) { return P(p[0], p[1], 26); } poly(c, h(.88).map(at), '#4d2170', OUT, 1.8); c.save(); c.beginPath(); h(.88).map(at).forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.clip();
    var pts = h(.86).map(function (p) { return P(p[0], p[1], 21); }); poly(c, pts, '#8d4fc7', OUT, 1.4);
    for (var u = -.7; u < .9; u += .27) for (var v = -.25; v < .3; v += .25) { var q = w(rot, u, v), a = P(q[0], q[1], 22); line(c, [[a[0] - 7, a[1]], a, [a[0] + 7, a[1]]], '#6c35a3', 1.2); ell(c, a[0], a[1], 1.8, 1.3, '#ffd95a', null); }
    c.restore(); var o = w(rot, -.6, 0), z = P(o[0], o[1], 26); ell(c, z[0], z[1], 16, 8, '#e9d9ff', OUT, 1.6); ell(c, z[0] - 4, z[1] - 3, 7, 2.4, '#fff', null);
    plane(c, rot + 1, .31, function () { line(c, [[-20, -14], [18, -14]], '#ffd95a', 2); skull(c, 0, -13, .7, '#ffe08a'); });
  };
  D.coffin = function (c, rot, t, st) { if (!st || !st.active) return; for (var i = 0; i < 3; i++) { var p = (t * .4 + i / 3) % 1; c.save(); c.globalAlpha = 1 - p; text(c, 'Z', 6 + p * 16 + i * 2, -44 - p * 34, 10 + p * 9, '#d9c2ff', OUT, 3); c.restore(); } };

  /* ---------- decor ---------- */
  function pot(c, col) { cyl(c, 0, -2, 13, 18, 20, col, '#4a2f2a'); line(c, [[-17, -18], [-11, -13], [0, -11], [11, -13], [17, -18]], shade(col, -.35), 2); }
  function stem(c, p, col, wd) { c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[2], p[3], p[4], p[5]); fs(c, null, OUT, wd + 3); fs(c, null, col, wd); }
  S.plant_dead = function (c) { shadow(c, 22); pot(c, '#d0703a'); stem(c, [0, -22, -4, -44, 3, -66], '#8a6a4a', 4); stem(c, [-1, -38, -10, -46, -18, -44], '#8a6a4a', 2.6); stem(c, [0, -48, 10, -56, 17, -52], '#8a6a4a', 2.6); stem(c, [1, -58, -6, -68, -11, -66], '#8a6a4a', 2); [[-20, -39, .4], [18, -46, -.4], [-12, -61, .3], [5, -68, -.3]].forEach(function (l) { c.beginPath(); c.ellipse(l[0], l[1], 4, 7.5, l[2], 0, TAU); fs(c, '#b98a3a', OUT, 1.5); line(c, [[l[0], l[1] - 5], [l[0], l[1] + 5]], '#7a5526', 1); }); c.beginPath(); c.ellipse(-16, 5, 6, 3, .3, 0, TAU); fs(c, '#b98a3a', OUT, 1.4); };
  function trap(c, x, y, s, open, dir) {
    c.save(); c.translate(x, y); c.scale(s * dir, s); [-1, 1].forEach(function (k) { c.save(); c.rotate(k * open); c.beginPath(); c.moveTo(-10, 0); c.quadraticCurveTo(-6, k * 17, 10, k * 12); c.quadraticCurveTo(18, k * 8, 18, 0); c.closePath(); fs(c, k < 0 ? '#7ed63e' : '#58ad34'); c.beginPath(); c.moveTo(-6, 0); c.quadraticCurveTo(0, k * 7, 16, k * 1); c.closePath(); fs(c, '#e8437a', null); for (var i = 0; i < 4; i++) poly(c, [[1 + i * 4.6, 0], [5 + i * 4.6, 0], [3 + i * 4.6, -k * 5]], '#fff6d8', OUT, .9); c.restore(); });
    ell(c, 2, -10, 2, 2, '#c9ff8a', null); c.restore();
  }
  S.plant_flytrap = function (c) { shadow(c, 24); pot(c, '#8a5ac4'); skull(c, 0, -10, .6); [[-24, -22], [24, -20], [-14, -14], [15, -13]].forEach(function (l) { c.beginPath(); c.moveTo(0, -23); c.quadraticCurveTo(l[0] * .7, l[1] - 16, l[0], l[1]); c.quadraticCurveTo(l[0] * .4, l[1] - 3, 0, -23); fs(c, '#4f9e37', OUT, 1.7); }); stem(c, [0, -23, -12, -46, 0, -66], '#4f9e37', 5); trap(c, 0, -74, 1.2, .38, 1); };
  D.plant_flytrap = function (c, rot, t) { [[-1, 0, -18, -47], [1, 1.4, 20, -42]].forEach(function (k) { var s = Math.sin(t * 1.6 + k[1]) * 3, sn = Math.max(0, Math.sin(t * 4 + k[1] * 2)); stem(c, [0, -24, k[2] * .8, -28, k[2] + s, k[3]], '#5cb53d', 3.4); trap(c, k[2] + s, k[3], .68, .1 + sn * .45, k[0]); }); };
  S.barrel_toxic = function (c) {
    shadow(c, 27); cyl(c, 0, -2, 21, 21, 46, '#e8b62c', '#8a6a20'); [-14, -34].forEach(function (y) { c.beginPath(); c.ellipse(0, y, 21, 10.5, 0, 0, Math.PI); fs(c, null, OUT, 4.6); fs(c, null, '#ffdf70', 1.8); }); ell(c, 0, -48, 17, 8, '#6fe03a', OUT, 1.6); ell(c, -5, -50, 6, 2, '#d3ff9d', null); drip(c, -13, -43, 20, 4.4, '#6fe03a'); drip(c, 8, -40, 13, 3.6, '#6fe03a');
    ell(c, 2, -18, 9, 9, '#2a1633', null); for (var i = 0; i < 3; i++) { c.beginPath(); c.moveTo(2, -18); c.arc(2, -18, 7.4, i * TAU / 3 - .5 - Math.PI / 2, i * TAU / 3 + .5 - Math.PI / 2); c.closePath(); fs(c, '#ffdf3f', null); } ell(c, 2, -18, 2.2, 2.2, '#2a1633', '#ffdf3f', 1); ell(c, -16, 6, 10, 4, '#6fe03a', OUT, 1.5); ell(c, -18, 5, 3, 1.2, '#d3ff9d', null);
  };
  D.barrel_toxic = function (c, rot, t) { glow(c, 0, -52, 26, '#9dff4a', .16 + .06 * Math.sin(t * 3)); bubbles(c, 0, -49, 16, t, '#b9ff7d', 5); var p = (t * .6) % 1; if (p < .8) ell(c, 8, -28 + p * 34, 2, 3, '#6fe03a', OUT, 1); };
  S.lamp_lantern = function (c) { shadow(c, 18); cyl(c, 0, 0, 14, 11, 5, '#5a4a72'); line(c, [[0, -5], [0, -92], [16, -98], [20, -88]], OUT, 7); line(c, [[0, -5], [0, -92], [16, -98], [20, -88]], '#7d6a9c', 4); line(c, [[-1, -10], [-1, -86]], '#b3a1cf', 1.2); halo(c, 20, -70, 34, '255,170,50', .45); ell(c, 20, -70, 15, 13, '#ff8c2b'); ell(c, 20, -70, 7, 13, null, '#c9581a', 1.6); line(c, [[20, -88], [20, -82]], '#4f9e37', 4); poly(c, [[11, -73], [17, -74], [15, -69]], '#ffe25a', OUT, 1); poly(c, [[29, -73], [23, -74], [25, -69]], '#ffe25a', OUT, 1); poly(c, [[11, -66], [16, -64], [20, -66], [24, -64], [29, -66], [20, -59]], '#ffe25a', OUT, 1); };
  D.lamp_lantern = function (c, rot, t) { glow(c, 20, -70, 34 + Math.sin(t * 7) * 2, '#ffc04a', .2 + .06 * Math.sin(t * 11)); };
  var CAND = [[-13, -4, 24], [0, -8, 38], [13, -3, 18], [2, 5, 13]];
  S.candles = function (c) { shadow(c, 25); ell(c, 0, 0, 24, 12, '#7d6a9c'); ell(c, 0, -2, 21, 10, '#a08cc0', OUT, 1.4); CAND.forEach(function (k, i) { cyl(c, k[0], k[1], 6, 5.5, k[2], i % 2 ? '#e8d9f4' : '#f2e3bb'); drip(c, k[0] - 3, k[1] - k[2] + 1, 9, 2, i % 2 ? '#e8d9f4' : '#f2e3bb'); line(c, [[k[0], k[1] - k[2]], [k[0], k[1] - k[2] - 4]], OUT, 1.6); }); skull(c, -9, 3, .7); };
  D.candles = function (c, rot, t) { glow(c, 0, -44, 36, '#ffc04a', .2 + .05 * Math.sin(t * 9)); CAND.forEach(function (k, i) { flame(c, k[0], k[1] - k[2] - 3, .6, t + i * 1.3); }); };
  S.skeleton = function (c, rot) {
    shadow(c, 24); cyl(c, 0, 0, 14, 16, 20, '#a86a3a'); flip(c, rot, function () {
      bone(c, 3, -23, 17, -20, 4); bone(c, 17, -20, 16, -3, 4); bone(c, -3, -22, 9, -15, 4); bone(c, 9, -15, 7, 3, 4); ell(c, 19, -1, 6, 3, '#f0e6c8', OUT, 1.5); ell(c, 10, 5, 6, 3, '#f0e6c8', OUT, 1.5);
      line(c, [[0, -24], [-1, -52]], OUT, 7); line(c, [[0, -24], [-1, -52]], '#f0e6c8', 4); [-32, -39, -46].forEach(function (y, i) { c.beginPath(); c.ellipse(0, y, 10 + i, 4, 0, 0, Math.PI); fs(c, null, OUT, 5.4); fs(c, null, '#f0e6c8', 2.8); });
      bone(c, -11, -48, -18, -34, 3.6); bone(c, -18, -34, -8, -25, 3.6); bone(c, 11, -48, 21, -56, 3.6); bone(c, 21, -56, 20, -72, 3.6); skull(c, 0, -65, 1.35); poly(c, [[-10, -74], [9, -76], [-3, -98]], '#ff6fa5'); line(c, [[-7, -81], [6, -82]], '#ffe25a', 3); ell(c, -3, -98, 3.4, 3.4, '#ffe25a', OUT, 1.4); rr(c, 14, -86, 12, 13, 2, '#e9b23a', OUT, 1.6); ell(c, 20, -87, 7, 3.4, '#fff', OUT, 1.3);
    });
  };
  S.statue_angel = function (c, rot) {
    sqShadow(c, .34); box(c, -.32, -.32, .32, .32, 0, 10, '#8d8aa6'); box(c, -.25, -.25, .25, .25, 10, 22, '#a5a2bd'); flip(c, rot, function () {
      [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(s * 6, -62); c.quadraticCurveTo(s * 24, -92, s * 34, -84); c.quadraticCurveTo(s * 34, -70, s * 29, -62); c.quadraticCurveTo(s * 28, -54, s * 22, -50); c.quadraticCurveTo(s * 17, -42, s * 6, -44); c.closePath(); fs(c, s < 0 ? '#c9c6dd' : '#8d8aa6'); line(c, [[s * 11, -60], [s * 27, -74]], '#6c6885', 1.6); line(c, [[s * 11, -53], [s * 23, -61]], '#6c6885', 1.6); });
      c.beginPath(); c.moveTo(-8, -66); c.quadraticCurveTo(-10, -42, -16, -22); c.quadraticCurveTo(0, -14, 16, -22); c.quadraticCurveTo(10, -42, 8, -66); c.closePath(); fs(c, cel(c, -16, 16, '#aeabc6')); [-6, 1, 7].forEach(function (x) { line(c, [[x * .6, -44], [x, -22]], '#6c6885', 1.5); }); ell(c, 0, -54, 7, 5, '#c9c6dd', OUT, 1.5); ell(c, 0, -74, 9, 10, '#b9b6d0'); ell(c, -3.6, -75, 2.2, 2.6, OUT, null); ell(c, 3.6, -75, 2.2, 2.6, OUT, null); line(c, [[-3.6, -72], [-3.6, -64]], '#4f9e37', 2); line(c, [[3.6, -72], [3.6, -66]], '#4f9e37', 2); ell(c, 0, -89, 9, 3, null, OUT, 4.6); ell(c, 0, -89, 9, 3, null, '#ffd95a', 2.2);
    }); ell(c, -13, -13, 6, 3, '#7fc241', OUT, 1.3); line(c, [[8, -5], [12, -9], [10, -13]], OUT, 1.2);
  };
  S.tv = function (c, rot) {
    sqShadow(c, .4); box(c, -.38, -.38, .38, .38, 4, 24, '#8a5230'); front(c, rot, .38, function () { [-9, 9].forEach(function (x) { rr(c, x - 8, -21, 16, 13, 2, '#a86a3a', OUT, 1.3); ell(c, x, -14, 1.6, 1.6, '#ffd95a', null); }); }); lbox(c, rot, -.3, -.34, .28, .34, 24, 62, '#ff8c2b');
    front(c, rot, .28, function () { rr(c, -14, -58, 21, 29, 6, '#c9e8d8', OUT, 2); skull(c, -3.5, -44, .8, '#6c8f8a'); ell(c, 11.5, -52, 2.6, 2.6, '#f3ead0', OUT, 1.1); ell(c, 11.5, -44, 2.6, 2.6, '#f3ead0', OUT, 1.1); [-37, -34, -31].forEach(function (y) { line(c, [[9.5, y], [13.5, y]], OUT, 1.2); }); }); back(c, rot, .3, function () { rr(c, -10, -56, 20, 22, 4, '#c9581a', OUT, 1.5); });
    line(c, [[0, -62], [-14, -86]], OUT, 2.6); line(c, [[0, -62], [13, -88]], OUT, 2.6); eye(c, -14, -87, 3.6); eye(c, 13, -89, 3.6, '#e23b4e');
  };
  D.tv = function (c, rot, t) { front(c, rot, .28, function () { c.save(); rr(c, -13, -57, 19, 27, 5, null, null); c.clip(); c.globalAlpha = .45; c.fillStyle = Math.sin(t * 23) > .2 ? '#d8fff0' : '#5fb8c0'; c.fillRect(-14, -58, 21, 29); c.globalAlpha = .8; c.fillStyle = '#fff'; for (var i = 0; i < 5; i++) c.fillRect(-14, -58 + ((t * 40 + i * 7.3) % 29), 21, 1); c.restore(); }); };
  S.aquarium = function (c) {
    sqShadow(c, .43); box(c, -.42, -.36, .42, .36, 0, 24, '#6b3f8f'); faceY(c, .36, function () { rr(c, -16, -20, 32, 15, 2, '#8351ab', OUT, 1.3); skull(c, 0, -13, .5); }); box(c, -.4, -.34, .4, .34, 24, 66, { t: '#a8ffd0', l: '#3fd0a4', r: '#27a08c' });
    faceY(c, .34, function () { c.fillStyle = '#e0c46a'; c.fillRect(-18, -30, 36, 5); line(c, [[-12, -29], [-14, -40], [-10, -48]], '#2a8a3f', 3); line(c, [[12, -29], [14, -38], [11, -44]], '#2a8a3f', 3); skull(c, 2, -33, .5); line(c, [[-14, -58], [-14, -46]], '#e9fff5', 2.6); }); faceX(c, .34, function () { c.fillStyle = '#b8963f'; c.fillRect(-15, -31, 32, 5); line(c, [[10, -60], [2, -46]], 'rgba(255,255,255,.4)', 3); }); box(c, -.43, -.37, .43, .37, 66, 70, '#4a4263');
  };
  D.aquarium = function (c, rot, t) { faceY(c, .34, function () { var x = Math.sin(t * .9) * 10, d = Math.cos(t * .9) > 0 ? 1 : -1, y = -48 + Math.sin(t * 2) * 3; c.save(); c.translate(x, y); c.scale(d, 1); poly(c, [[-5, 0], [-11, -4], [-11, 4]], '#ff8c2b', OUT, 1.2); ell(c, 0, 0, 6.5, 4.6, '#ffb03a', OUT, 1.3); eye(c, 2, -2, 2.4); eye(c, 5, 1, 1.8, '#e23b4e'); c.restore(); for (var i = 0; i < 3; i++) { var p = (t * .5 + i / 3) % 1; ell(c, -8 + i * 8, -32 - p * 30, 1.4, 1.4, null, '#eafff5', 1); } }); };
  S.fountain_slime = function (c) { shadow(c, 38); cyl(c, 0, 1, 34, 34, 13, '#8d8aa6'); ell(c, 0, -12, 28, 14, '#5fd23a', OUT, 1.6); ell(c, -12, -16, 8, 2.6, '#c4ff8a', null); cyl(c, 0, -11, 8, 6, 28, '#a5a2bd'); cyl(c, 0, -37, 7, 19, 9, '#8d8aa6'); ell(c, 0, -46, 15, 7, '#5fd23a', OUT, 1.5); [[-15, 24], [14, 26], [2, 18]].forEach(function (d) { drip(c, d[0], -43 + (d[0] === 2 ? 5 : 0), d[1], 3.6, '#5fd23a'); }); skull(c, 0, -57, 1.05); for (var i = 0; i < 5; i++) { var a = .4 + i * .58; line(c, [[Math.cos(a) * 34, Math.sin(a) * 17 - 11], [Math.cos(a) * 34, Math.sin(a) * 17]], 'rgba(42,22,51,.5)', 1.4); } };
  D.fountain_slime = function (c, rot, t) { var i, p; for (i = 0; i < 6; i++) { p = (t * .9 + i / 6) % 1; var s = i % 2 ? 1 : -1; ell(c, s * (3 + p * 13), -62 - Math.sin(p * Math.PI) * 15 + p * 16, 2.6, 3, '#8df05a', OUT, 1); } for (i = 0; i < 2; i++) { p = (t * .7 + i / 2) % 1; c.save(); c.globalAlpha = 1 - p; ell(c, i ? 14 : -15, -9, 3 + p * 9, 1.5 + p * 4, null, '#d9ffb0', 1.5); c.restore(); } bubbles(c, 0, -46, 13, t, '#c4ff8a', 3); };
  S.gargoyle = function (c, rot) {
    sqShadow(c, .36); box(c, -.34, -.34, .34, .34, 0, 8, '#6c6885'); box(c, -.27, -.27, .27, .27, 8, 28, '#7f7b9a'); box(c, -.32, -.32, .32, .32, 28, 33, '#8d8aa6'); flip(c, rot, function () {
      [-1, 1].forEach(function (s) { poly(c, [[s * 5, -56], [s * 20, -86], [s * 36, -72], [s * 28, -66], [s * 29, -56], [s * 20, -58], [s * 16, -48]], s < 0 ? '#9a96b5' : '#67637f'); line(c, [[s * 20, -84], [s * 20, -60]], OUT, 1.3); }); c.beginPath(); c.moveTo(-10, -58); c.quadraticCurveTo(-19, -42, -14, -32); c.quadraticCurveTo(0, -26, 14, -32); c.quadraticCurveTo(19, -42, 10, -58); c.closePath(); fs(c, cel(c, -16, 16, '#86829f')); [-9, 9].forEach(function (x) { ell(c, x, -32, 6, 4, '#9a96b5', OUT, 1.5); line(c, [[x - 2, -32], [x - 2, -29]], OUT, 1.1); line(c, [[x + 2, -32], [x + 2, -29]], OUT, 1.1); });
      poly(c, [[-9, -72], [-17, -88], [-3, -79]], '#c9c6dd', OUT, 1.7); poly(c, [[9, -72], [17, -88], [3, -79]], '#c9c6dd', OUT, 1.7); ell(c, 0, -68, 13, 11, '#9a96b5'); poly(c, [[-9, -73], [-2, -69], [-8, -67]], '#ffd23f', OUT, 1.2); poly(c, [[9, -73], [2, -69], [8, -67]], '#ffd23f', OUT, 1.2); line(c, [[-7, -62], [0, -60], [7, -62]], OUT, 1.8); poly(c, [[-5, -62], [-2, -61], [-4, -57]], '#fff', OUT, 1); poly(c, [[5, -62], [2, -61], [4, -57]], '#fff', OUT, 1);
    });
  };
  S.disco = function (c) {
    shadow(c, 24); cyl(c, 0, 0, 17, 14, 5, '#4a4263'); line(c, [[0, -5], [0, -58]], OUT, 7); line(c, [[0, -5], [0, -58]], '#c9d6e4', 4); ell(c, 0, -76, 21, 21, cel(c, -21, 21, '#a9b8d8')); c.save(); c.beginPath(); c.arc(0, -76, 20, 0, TAU); c.clip(); var cs = ['#ff8fd0', '#8ff0ff', '#fff3a0', '#c9b0ff']; for (var j = 0; j < 7; j++) for (var i = 0; i < 7; i++) if ((i * 3 + j * 5) % 4 === 0) { c.fillStyle = cs[(i + j) % 4]; c.fillRect(-21 + i * 6, -97 + j * 6, 6, 6); } for (i = -3; i < 4; i++) { c.beginPath(); c.ellipse(0, -76, Math.abs(i) * 6.6 + .1, 21, 0, 0, TAU); fs(c, null, 'rgba(42,22,51,.5)', 1); line(c, [[-21, -76 + i * 6], [21, -76 + i * 6]], 'rgba(42,22,51,.5)', 1); } c.restore(); ell(c, -8, -85, 5, 3.4, '#fff', null); skull(c, 0, -52, .55);
  };
  D.disco = function (c, rot, t) { for (var i = 0; i < 5; i++) { var a = t * 1.3 + i * TAU / 5, k = Math.abs(Math.sin(t * 5 + i * 2)), x = Math.cos(a) * 17, y = -76 + Math.sin(a * 1.3) * 15, s = 2 + k * 6; line(c, [[x - s, y], [x + s, y]], '#fff', 1.6); line(c, [[x, y - s], [x, y + s]], '#fff', 1.6); c.save(); c.globalAlpha = .45; ell(c, Math.cos(a) * 34, 2 + Math.sin(a) * 15, 6, 3, 'hsl(' + (i * 72 + t * 60) % 360 + ',95%,70%)', null); c.restore(); } };
  S.golden_brain = function (c) { sqShadow(c, .34); box(c, -.32, -.32, .32, .32, 0, 7, '#7d3fb8'); box(c, -.24, -.24, .24, .24, 7, 34, '#e9e2ee'); faceY(c, .24, function () { rr(c, -8, -26, 16, 10, 1, '#ffd23f', OUT, 1.3); text(c, '#1', 0, -20.5, 8, OUT); }); box(c, -.3, -.3, .3, .3, 34, 39, '#7d3fb8'); halo(c, 0, -56, 36, '255,220,80', .5); brain(c, 0, -52, 1.35, '#ffc62b'); };
  D.golden_brain = function (c, rot, t) { for (var i = 0; i < 3; i++) { var p = (t * .6 + i / 3) % 1, s = Math.sin(p * Math.PI) * 6, x = [-15, 12, 2][i], y = [-62, -54, -72][i]; line(c, [[x - s, y], [x + s, y]], '#fffbe0', 1.8); line(c, [[x, y - s], [x, y + s]], '#fffbe0', 1.8); } };
  S.rocket_statue = function (c) {
    sqShadow(c, .34); box(c, -.32, -.32, .32, .32, 0, 8, '#4a4263'); box(c, -.24, -.24, .24, .24, 8, 26, '#e9e2ee'); faceY(c, .24, function () { rr(c, -8, -22, 16, 10, 1, '#e23b4e', OUT, 1.3); }); box(c, -.3, -.3, .3, .3, 26, 31, '#4a4263');
    halo(c, 0, -60, 34, '150,220,255', .45);
    poly(c, [[-9, -52], [-23, -36], [-22, -29], [-6, -40]], '#e23b4e'); poly(c, [[9, -52], [23, -36], [22, -29], [6, -40]], '#b02a42');
    poly(c, [[-6, -41], [6, -41], [8, -34], [-8, -34]], '#8d8aa6', OUT, 1.6);
    function hull() { c.beginPath(); c.moveTo(0, -94); c.bezierCurveTo(15, -82, 15, -58, 8, -41); c.lineTo(-8, -41); c.bezierCurveTo(-15, -58, -15, -82, 0, -94); c.closePath(); }
    hull(); fs(c, cel(c, -13, 13, '#c3d2e6'));
    c.save(); hull(); c.clip(); c.fillStyle = '#e23b4e'; c.fillRect(-16, -96, 32, 15); c.restore(); hull(); fs(c, null);
    ell(c, 0, -68, 6.4, 6.4, '#ffd95a', OUT, 1.6); ell(c, 0, -68, 3.6, 3.6, '#8ff0ff', OUT, 1.1);
    poly(c, [[-2, -50], [2, -50], [1.5, -34], [-1.5, -34]], '#e23b4e', OUT, 1.3); line(c, [[-6, -78], [-8, -62]], '#fff', 2.4);
  };
  D.rocket_statue = function (c, rot, t) { halo(c, 0, -34, 13 + Math.sin(t * 6) * 2, '255,170,60', .55); var x = [-13, 14, 7][Math.floor(t * .8) % 3], y = [-62, -76, -88][Math.floor(t * .8) % 3], s = Math.sin((t * .8 % 1) * Math.PI) * 5; line(c, [[x - s, y], [x + s, y]], '#fff', 1.6); line(c, [[x, y - s], [x, y + s]], '#fff', 1.6); };
  function tikiEyes(c, col) { [-7.5, 7.5].forEach(function (x) { ell(c, x, -52, 5, 4, col, OUT, 1.6); }); }
  S.tiki_idol = function (c, rot) {
    sqShadow(c, .34); box(c, -.3, -.3, .3, .3, 0, 10, '#6c6885'); halo(c, 0, -44, 36, '255,140,40', .4); flip(c, rot, function () {
      [-1, 0, 1].forEach(function (s) { poly(c, [[s * 7 - 4, -74], [s * 17, -94 + Math.abs(s) * 7], [s * 7 + 4, -74]], ['#4fa62a', '#ffb03a', '#e23b4e'][s + 1], OUT, 1.6); });
      c.beginPath(); c.moveTo(-16, -74); c.quadraticCurveTo(0, -80, 16, -74); c.lineTo(19, -38); c.quadraticCurveTo(17, -8, 0, -8); c.quadraticCurveTo(-17, -8, -19, -38); c.closePath(); fs(c, cel(c, -19, 19, '#a5602e'));
      poly(c, [[-17, -61], [-2, -56], [0, -60], [2, -56], [17, -61], [15, -66], [0, -63], [-15, -66]], '#6d3c22', OUT, 1.5);
      tikiEyes(c, '#ffd23f'); poly(c, [[-3, -50], [3, -50], [7, -36], [-7, -36]], '#c07a40', OUT, 1.5);
      rr(c, -13, -32, 26, 15, 5, '#4a1c20', OUT, 1.8); [-9, -3, 3].forEach(function (x) { rr(c, x, -31, 6, 5, 1, '#fff3d0', OUT, 1); rr(c, x, -23, 6, 5, 1, '#fff3d0', OUT, 1); });
      line(c, [[-15, -43], [-9, -40]], '#6d3c22', 2); line(c, [[15, -43], [9, -40]], '#6d3c22', 2);
    });
  };
  D.tiki_idol = function (c, rot, t) { var k = .6 + .4 * Math.sin(t * 3); flip(c, rot, function () { [-7.5, 7.5].forEach(function (x) { halo(c, x, -52, 9 + k * 4, '255,210,60', .55 * k + .2); ell(c, x, -52, 2.4, 2.4, '#fff6b0', null); }); }); halo(c, 0, -44, 30, '255,130,40', .12 * k); };
  S.brain_jar = function (c) {
    sqShadow(c, .34); cyl(c, 0, 0, 21, 19, 9, '#8d93a8'); cyl(c, 0, -9, 16, 16, 5, '#c3cbdc'); halo(c, 0, -44, 38, '110,255,140', .45);
    cyl(c, 0, -14, 17, 17, 46, '#5fd88a', '#a8ffc4');
    brain(c, 0, -37, 1, '#ff8fb8'); line(c, [[0, -27], [3, -18], [0, -13]], '#ff8fb8', 2.4);
    line(c, [[-12, -54], [-12, -18]], 'rgba(255,255,255,.65)', 3);
    cyl(c, 0, -60, 19, 17, 7, '#8d93a8'); ell(c, 0, -68, 5, 3, '#e23b4e', OUT, 1.4); [-12, 12].forEach(function (x) { ell(c, x, -5, 1.6, 1.6, '#ffd95a', OUT, 1); });
  };
  D.brain_jar = function (c, rot, t) { halo(c, 0, -38, 26, '140,255,170', .14 + .1 * Math.sin(t * 2.5)); for (var i = 0; i < 4; i++) { var p = (t * .4 + i / 4) % 1; ell(c, [-9, 9, -3, 12][i], -18 - p * 36, 1.6, 1.6, null, '#eafff0', 1); } };
  S.rug_web = function (c) { flat(c, 0, function () { ell(c, 0, 0, 23, 23, '#5b2d86'); ell(c, 0, 0, 20, 20, '#7d3fb8', '#ff8c2b', 2); for (var i = 0; i < 8; i++) { var a = i * TAU / 8; line(c, [[0, 0], [Math.cos(a) * 19, Math.sin(a) * 19]], '#e9d9ff', 1.2); } [6, 11, 16].forEach(function (r) { c.beginPath(); for (var i = 0; i <= 8; i++) { var a = i * TAU / 8, b = a - TAU / 16; if (!i) c.moveTo(Math.cos(a) * r, Math.sin(a) * r); else c.quadraticCurveTo(Math.cos(b) * r * .78, Math.sin(b) * r * .78, Math.cos(a) * r, Math.sin(a) * r); } fs(c, null, '#e9d9ff', 1.2); }); }); ell(c, 8, 3, 4.4, 3.4, OUT, null); ell(c, 8, -1, 2.6, 2.2, OUT, null); [-1, 1].forEach(function (s) { for (var i = 0; i < 4; i++) line(c, [[8, 2], [8 + s * 7, -2 + i * 2.4], [8 + s * 10, 2 + i * 2.6]], OUT, 1.2); }); };
  S.rug_blood = function (c) { flat(c, 0, function () { c.beginPath(); for (var i = 0; i <= 40; i++) { var a = i / 40 * TAU, r = 17 + Math.sin(a * 5) * 3.6 + Math.sin(a * 3 + 1) * 2.4; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); fs(c, '#b81f3a'); ell(c, -2, -1, 11, 10, '#dc3a50', null); [[19, -15, 3], [-19, 15, 2.6], [-17, -18, 2], [18, 17, 2.4]].forEach(function (d) { ell(c, d[0], d[1], d[2], d[2], '#b81f3a', OUT, 1.3); }); }); ell(c, -9, -6, 7, 2.2, '#ff8f98', null); };
  S.gumball = function (c) { shadow(c, 22); cyl(c, 0, 0, 14, 11, 5, '#8f1f38'); cyl(c, 0, -5, 5, 5, 22, '#c4314b'); cyl(c, 0, -26, 12, 16, 16, '#e23b4e'); rr(c, -6, -37, 12, 10, 2, '#c9d6e4', OUT, 1.4); ell(c, 0, -32, 2.6, 2.6, '#ffd95a', OUT, 1.1); ell(c, 0, -62, 21, 21, '#c9f4ff'); c.save(); c.beginPath(); c.arc(0, -62, 19.6, 0, TAU); c.clip(); var ir = ['#6ad13b', '#e23b4e', '#4cc9f0', '#ff8c2b']; for (var j = 0; j < 4; j++) for (var i = 0; i < 6; i++) eye(c, -19 + i * 8 + (j % 2) * 4, -44 - j * 6.6, 4.4, ir[(i + j * 2) % 4]); c.restore(); ell(c, 0, -62, 21, 21, null); c.beginPath(); c.arc(0, -62, 16, Math.PI * 1.08, Math.PI * 1.4); fs(c, null, '#fff', 3.4); cyl(c, 0, -80, 11, 7, 6, '#e23b4e'); ell(c, 0, -89, 4, 4, '#ffd95a', OUT, 1.5); };

  /* ---------- floors ---------- */
  function dia(x, y, a, b) { return [P(x + a, y + a), P(x + b, y + a), P(x + b, y + b), P(x + a, y + b)]; }
  function floorTile(c, st, x, y, r) {
    var o = P(x + .5, y + .5), v = r(), i, j, k; function base(col, line_, lw) { poly(c, dia(x, y, 0, 1), col, line_, lw || 1.4); }
    if (st === 'checker') { for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) { k = (i + j) % 2; poly(c, [P(x + i / 2, y + j / 2), P(x + i / 2 + .5, y + j / 2), P(x + i / 2 + .5, y + j / 2 + .5), P(x + i / 2, y + j / 2 + .5)], k ? '#3c2f4d' : '#f1e8dc', '#8a7a94', .8); var q = P(x + i / 2 + .12, y + j / 2 + .2); line(c, [q, [q[0] + 8, q[1] - 4]], k ? '#6a5a80' : '#fff', 1.6); } }
    else if (st === 'teal') { base(v > .5 ? '#2f9e9a' : '#34aaa4', '#1c5f68'); poly(c, dia(x, y, .1, .9), null, '#5fd0c4', 1.4); poly(c, [P(x + .5, y + .22), P(x + .78, y + .5), P(x + .5, y + .78), P(x + .22, y + .5)], '#f3b04a', '#1c5f68', 1.2); if (v > .85) crack(c, o[0], o[1], r, 7); }
    else if (st === 'wood') { for (i = 0; i < 3; i++) { v = r(); poly(c, [P(x, y + i / 3), P(x + 1, y + i / 3), P(x + 1, y + (i + 1) / 3), P(x, y + (i + 1) / 3)], ['#a9683a', '#b97645', '#9c5d33', '#c08150'][Math.floor(v * 4)], '#5e3426', 1.2); var a = P(x + .15 + v * .2, y + i / 3 + .17), b = P(x + .5 + v * .3, y + i / 3 + .17); line(c, [a, b], '#8a4f2c', 1.1); if (v > .55) { k = P(x + v * .9, y + i / 3); line(c, [k, P(x + v * .9, y + (i + 1) / 3)], '#5e3426', 1.4); } } }
    else if (st === 'slime') { base(v > .5 ? '#4a3566' : '#533c72', '#7de03c', 1.8); poly(c, dia(x, y, .1, .9), null, '#6b5090', 1.2); if (v > .62) { ell(c, o[0], o[1], 16 + v * 10, 7 + v * 5, '#5fd23a', '#2f7a2c', 1.6); ell(c, o[0] - 6, o[1] - 3, 7, 2.2, '#c4ff8a', null); ell(c, o[0] + 26 * v, o[1] + 9, 4, 2, '#5fd23a', '#2f7a2c', 1.2); } }
    else if (st === 'marble') { base((x + y) % 2 ? '#efe8f2' : '#ddd2e6', '#c39a3a', 1.6); line(c, [P(x + .1, y + .2 + v * .3), P(x + .4, y + .4), P(x + .6, y + .3 + v * .3), P(x + .92, y + .7)], '#b9a8cb', 1.2); poly(c, [P(x, y - .1), P(x + .1, y), P(x, y + .1), P(x - .1, y)], '#f0b93a', '#8a6420', 1); line(c, [P(x + .12, y + .85), P(x + .3, y + .85)], '#fff', 2.4); }
    else { base(['#a89a86', '#9c8f80', '#b3a58e', '#948a80'][Math.floor(v * 4)], '#5a4a58'); line(c, [P(x + .06, y + .92), P(x + .06, y + .06), P(x + .92, y + .06)], 'rgba(255,245,215,.35)', 1.6); k = r(); if (k < .4) { crack(c, o[0], o[1], r, 9); if (k < .2) crack(c, o[0], o[1], r, 8); } else if (k < .55) ell(c, o[0] + 4, o[1], 20, 9, 'rgba(80,95,40,.3)', null); else if (k < .62) { poly(c, [P(x + .1, y + .15), P(x + .7, y + .1), P(x + .85, y + .6), P(x + .4, y + .85)], '#5d4a4c', '#3d2c3c', 1.6); ell(c, o[0] - 6, o[1] + 1, 5, 2.4, '#7d6a62', null); ell(c, o[0] + 8, o[1] - 2, 3, 1.6, '#7d6a62', null); } else if (k < .68) ell(c, o[0], o[1], 14, 6, 'rgba(140,30,50,.35)', null); }
  }

  /* ---------- walls (painted in wall plane: x right, y up is negative) ---------- */
  function bricks(c, x0, y0, L, h, bw, bh, cols, mortar, r) { c.save(); c.beginPath(); c.rect(x0, y0, L, h); c.clip(); c.fillStyle = mortar; c.fillRect(x0, y0, L, h); for (var j = 0; j * bh < h; j++) for (var i = -1; i * bw < L; i++) { var x = x0 + i * bw + (j % 2) * bw / 2, y = y0 + j * bh; rr(c, x + 1, y + 1, bw - 2, bh - 2, 2, cols[Math.floor(r() * cols.length)], null); c.fillStyle = 'rgba(255,240,210,.18)'; c.fillRect(x + 3, y + 2, bw - 7, 1.6); } c.restore(); }
  function wainscot(c, L, h, col, trim, pw) { c.fillStyle = col; c.fillRect(0, -h, L, h); for (var x = 0; x < L; x += pw) { var q = Math.min(pw, L - x); if (q > 10) rr(c, x + 4, -h + 7, q - 8, h - 17, 2, shade(col, .12), shade(col, -.4), 1.4); } c.fillStyle = trim; c.fillRect(0, -h - 3, L, 6); c.fillRect(0, -7, L, 7); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(0, -h - 3, L, 1.6); line(c, [[0, -h - 3.5], [L, -h - 3.5]], OUT, 1.3); line(c, [[0, -h + 3], [L, -h + 3]], OUT, 1.3); line(c, [[0, -7], [L, -7]], OUT, 1.3); }
  function wallPaint(c, st, L, h, r) {
    var x, y, i; c.save(); c.beginPath(); c.rect(0, -h, L, h); c.clip();
    if (st === 'diner') { c.fillStyle = '#f2e4c9'; c.fillRect(0, -h, L, h); c.fillStyle = '#58c4ba'; for (x = 0; x < L; x += 32) c.fillRect(x, -h, 16, h); c.fillStyle = '#e23b4e'; c.fillRect(0, -h, L, 10); wainscot(c, L, 38, '#d13a4c', '#dfe8f0', 24); }
    else if (st === 'purple') { c.fillStyle = '#6d3f97'; c.fillRect(0, -h, L, h); for (y = -h + 18, i = 0; y < -40; y += 22, i++) for (x = 12 + (i % 2) * 14; x < L; x += 28) { poly(c, [[x, y - 9], [x + 7, y], [x, y + 9], [x - 7, y]], '#7f4dac', null); skull(c, x, y - 1, .34, '#b98ae0'); } wainscot(c, L, 38, '#4a2a6b', '#ff9a3a', 30); }
    else if (st === 'brick') { bricks(c, 0, -h, L, h, 24, 11, ['#b9553a', '#c9643f', '#a84a35', '#c25a44'], '#6b3340', r); c.fillStyle = '#5a3a30'; c.fillRect(0, -10, L, 10); line(c, [[0, -10], [L, -10]], OUT, 1.4); }
    else if (st === 'crypt') { bricks(c, 0, -h, L, h, 40, 21, ['#7b7896', '#86839f', '#6e6b88'], '#3c3452', r); for (x = 10; x < L; x += 34 + r() * 40) { i = 8 + r() * 18; c.beginPath(); c.moveTo(x - 12, -h); c.quadraticCurveTo(x, -h + i * 1.6, x + 12, -h); fs(c, '#6aa83a', '#3f6a2a', 1.4); ell(c, x + 9, -6, 9, 6, '#6aa83a', '#3f6a2a', 1.3); } }
    else if (st === 'gold') { c.fillStyle = '#8c1f45'; c.fillRect(0, -h, L, h); for (x = 0; x < L; x += 24) { c.fillStyle = '#a32a54'; c.fillRect(x, -h, 12, h); poly(c, [[x + 6, -96], [x + 10, -88], [x + 6, -80], [x + 2, -88]], '#f0b93a', null); poly(c, [[x + 18, -72], [x + 21, -66], [x + 18, -60], [x + 15, -66]], '#f0b93a', null); } c.fillStyle = '#f0b93a'; c.fillRect(0, -h, L, 9); wainscot(c, L, 40, '#d9962a', '#ffe08a', 28); }
    else { c.fillStyle = '#93966a'; c.fillRect(0, -h, L, h); for (i = 0; i < L / 26; i++) { ell(c, r() * L, -45 - r() * (h - 45), 10 + r() * 22, 6 + r() * 14, r() > .5 ? 'rgba(90,100,55,.35)' : 'rgba(190,190,140,.35)', null); } for (x = 30 + r() * 30; x < L; x += 90 + r() * 50) { y = -58 - r() * 42; c.save(); c.beginPath(); for (i = 0; i < 9; i++) { var a = i / 9 * TAU, q = 11 + r() * 8; c.lineTo(x + Math.cos(a) * q * 1.3, y + Math.sin(a) * q * .8); } c.closePath(); fs(c, null, '#5c5a40', 3.5); c.clip(); bricks(c, x - 26, y - 18, 54, 36, 14, 8, ['#b0573f', '#9c4a38'], '#5d3340', r); c.restore(); } for (i = 0; i < L / 60; i++) { crack(c, r() * L, -60 - r() * 60, r, 9); x = r() * L; c.fillStyle = 'rgba(70,80,40,.35)'; c.fillRect(x, -h, 4, 20 + r() * 45); } wainscot(c, L, 36, '#7a5140', '#a8764e', 22); for (i = 0; i < L / 70; i++) crack(c, r() * L, -20, r, 6); }
    var g = c.createLinearGradient(0, -h, 0, 0); g.addColorStop(0, 'rgba(40,10,70,.32)'); g.addColorStop(.5, 'rgba(40,10,70,0)'); g.addColorStop(1, 'rgba(40,10,70,.22)'); c.fillStyle = g; c.fillRect(0, -h, L, h); c.restore();
  }
  // c is in wall space: x = centre, opening is 46 wide from y -109 to -58
  function wWindow(c, x, r, style) {
    if (style && style !== 'boarded') return fancyWindow(c, x, style);
    rr(c, x - 28, -114, 56, 62, 3, '#7a4c34', OUT, 2.2); c.save(); c.beginPath(); c.rect(x - 23, -109, 46, 51); c.clip(); var g = c.createLinearGradient(0, -109, 0, -58); g.addColorStop(0, '#2b1a5e'); g.addColorStop(.6, '#7a3a94'); g.addColorStop(1, '#e8709a'); c.fillStyle = g; c.fillRect(x - 23, -109, 46, 51); ell(c, x + 9, -95, 9, 9, '#fff3c4', null); ell(c, x + 12, -97, 2, 2, '#e3cf94', null); ell(c, x + 6, -92, 1.5, 1.5, '#e3cf94', null); [[-16, -103], [-7, -98], [-14, -88]].forEach(function (s) { ell(c, x + s[0], s[1], 1, 1, '#fff', null); }); c.beginPath(); c.moveTo(x - 24, -58); c.lineTo(x - 24, -68); c.quadraticCurveTo(x - 8, -76, x + 4, -66); c.quadraticCurveTo(x + 14, -72, x + 24, -66); c.lineTo(x + 24, -58); fs(c, '#2f1848', null); line(c, [[x - 12, -66], [x - 12, -84], [x - 18, -91]], '#2f1848', 3); line(c, [[x - 12, -78], [x - 5, -87]], '#2f1848', 2); c.restore();
    c.beginPath(); c.rect(x - 23, -109, 46, 51); fs(c, null, OUT, 1.8); line(c, [[x, -109], [x, -58]], OUT, 5); line(c, [[x, -109], [x, -58]], '#a06a45', 2.6); rr(c, x - 31, -55, 62, 7, 2, '#a06a45', OUT, 1.8);
    [[-98, 5], [-72, -6]].forEach(function (b) { var k = (r() - .5) * 6 + b[1]; poly(c, [[x - 32, b[0] - k], [x + 32, b[0] + k], [x + 31, b[0] + k + 10], [x - 31, b[0] - k + 10]], '#b9804a', OUT, 1.8); line(c, [[x - 18, b[0] - k * .5 + 5], [x + 14, b[0] + k * .5 + 5]], '#7d4d2b', 1.2); ell(c, x - 27, b[0] - k * .9 + 5, 1.4, 1.4, OUT, null); ell(c, x + 27, b[0] + k * .9 + 5, 1.4, 1.4, OUT, null); });
  }
  function fancyWindow(c, x, st) {
    var F = { gingham: ['#f4efe2', '#c9bfa8'], neon: ['#3a2456', '#ff5fb8'], stained: ['#4a4560', '#8d86a6'], gothic: ['#5d5876', '#a9a3c2'], golden: ['#c98d1e', '#ffe07a'] }[st] || ['#7a4c34', '#a06a45'], arch = st === 'gothic' || st === 'stained', i, j;
    function shape(g) { c.beginPath(); c.moveTo(x - 23 - g, -58 + g); c.lineTo(x - 23 - g, arch ? -88 : -109 - g); if (arch) { c.quadraticCurveTo(x - 20 - g, -106 - g, x, -118 - g); c.quadraticCurveTo(x + 20 + g, -106 - g, x + 23 + g, -88); } else c.lineTo(x + 23 + g, -109 - g); c.lineTo(x + 23 + g, -58 + g); c.closePath(); }
    if (st === 'neon') halo(c, x, -84, 52, '255,95,184', .45); if (st === 'golden') halo(c, x, -84, 50, '255,215,110', .4);
    shape(6); fs(c, F[0], OUT, 2.2); c.save(); shape(0); c.clip();
    var g = c.createLinearGradient(0, -118, 0, -58); g.addColorStop(0, '#2b1a5e'); g.addColorStop(.6, '#7a3a94'); g.addColorStop(1, '#e8709a'); c.fillStyle = g; c.fillRect(x - 24, -120, 48, 63); ell(c, x + 9, -96, 8, 8, '#fff3c4', null);
    if (st === 'gingham') { for (i = 0; i < 8; i++) for (j = 0; j < 3; j++) { c.fillStyle = (i + j) % 2 ? '#fff6ea' : '#e2434f'; c.fillRect(x - 24 + i * 6, -110 + j * 6, 6, 6); } [-1, 1].forEach(function (s) { poly(c, [[x + s * 24, -92], [x + s * 9, -92], [x + s * 17, -72], [x + s * 24, -58]], '#e2434f', OUT, 1.4); line(c, [[x + s * 19, -90], [x + s * 20, -74]], '#fff6ea', 2); }); line(c, [[x - 24, -92], [x + 24, -92]], OUT, 1.4); }
    if (st === 'stained') { ['#e2434f', '#ff9a3a', '#ffd84a', '#5fd23a', '#2ec4b6', '#4d7fe0', '#8d4fc7', '#ff7fb0'].forEach(function (col, k) { var a = k * Math.PI / 4, b = a + Math.PI / 4; poly(c, [[x, -84], [x + Math.cos(a) * 60, -84 + Math.sin(a) * 60], [x + Math.cos(b) * 60, -84 + Math.sin(b) * 60]], col, OUT, 1.6); }); ell(c, x, -84, 14, 14, '#fff3c4', OUT, 1.6); skull(c, x, -84, 1); }
    c.restore();
    if (st === 'gothic') { line(c, [[x, -117], [x, -58]], OUT, 4.4); line(c, [[x, -117], [x, -58]], F[1], 2.2); [-90, -74].forEach(function (y) { line(c, [[x - 23, y], [x + 23, y]], OUT, 4); line(c, [[x - 23, y], [x + 23, y]], F[1], 2); }); }
    else if (st !== 'stained') { line(c, [[x, -109], [x, -58]], OUT, 4.6); line(c, [[x, -109], [x, -58]], F[1], 2.4); }
    if (st === 'neon') { shape(3); fs(c, null, '#ff5fb8', 3); shape(3); fs(c, null, '#ffe3f4', 1); }
    if (st === 'golden') { shape(3); fs(c, null, F[1], 2); brain(c, x, -117, .55, '#ffd84a'); }
    line(c, [[x - 17, -72], [x - 6, -92]], 'rgba(255,255,255,.4)', 2.4); shape(0); fs(c, null, OUT, 1.8); rr(c, x - 31, -55, 62, 7, 2, F[1], OUT, 1.8);
  }
  function wPoster(c, x, k) { c.save(); c.translate(x, -82); c.rotate(k % 2 ? .06 : -.05); rr(c, -17, -24, 34, 48, 1, ['#f2dfae', '#ff9a3a', '#8fdc4e'][k % 3], OUT, 1.8); if (k % 3 === 0) { text(c, 'WANTED', 0, -16, 9, '#7a2a2a'); brain(c, 0, 0, .75, '#ff8fb1'); text(c, 'FRESH', 0, 16, 9, '#7a2a2a'); } else if (k % 3 === 1) { skull(c, 0, -5, 1.2); text(c, 'EAT!', 0, 15, 12, '#fff', OUT, 3); } else { text(c, 'BITE', 0, -15, 11, '#fff', OUT, 3); eye(c, 0, 0, 8, '#e23b4e'); text(c, 'ME', 0, 16, 11, '#fff', OUT, 3); } poly(c, [[17, 24], [9, 24], [17, 16]], '#cbb98a', OUT, 1.2); ell(c, 0, -22, 1.6, 1.6, '#e23b4e', OUT, .8); c.restore(); }
  function wChalk(c, x) { rr(c, x - 27, -116, 54, 66, 3, '#a06a45', OUT, 2); rr(c, x - 23, -112, 46, 58, 1, '#2c4a44', OUT, 1.4); text(c, 'MENU', x, -104, 11, '#fff3c4'); [['BRAIN', '5'], ['GOO', '8'], ['TOES', '12']].forEach(function (m, i) { c.font = '8px ' + FONT; c.textAlign = 'left'; c.fillStyle = ['#ff9fc0', '#b5f58a', '#ffcf7a'][i]; c.fillText(m[0], x - 19, -91 + i * 11); c.textAlign = 'right'; c.fillText('$' + m[1], x + 19, -91 + i * 11); }); line(c, [[x - 18, -60], [x + 6, -61]], '#cfe6dc', 1.4); skull(c, x + 14, -62, .4); }
  function wLamp(c, x) { halo(c, x, -88, 44, '255,190,80', .5); rr(c, x - 4, -80, 8, 14, 2, '#8a6420', OUT, 1.6); line(c, [[x, -74], [x, -84]], OUT, 5); poly(c, [[x - 10, -84], [x + 10, -84], [x + 7, -100], [x - 7, -100]], '#ffd36b', OUT, 1.8); poly(c, [[x - 4, -86], [x + 3, -86], [x + 2, -98], [x - 3, -98]], '#fff6cf', null); }
  function leftPlane(c, H, fn) { tf(c, 1, -.5, 0, 1, -H * 48, H * 24, fn); }
  function rightPlane(c, fn) { tf(c, 1, .5, 0, 1, 0, 0, fn); }
  var WALLCOL = { rundown: '#8a7a5c', diner: '#d9e4ec', purple: '#4a2a6b', brick: '#8a4638', crypt: '#6e6b88', gold: '#f0b93a' };

  function drawRoom(c, W, H, fst, wst, doorY, win) {
    var r = rng(77), x, y, i, T = 130, cap = C(WALLCOL[wst] || WALLCOL.rundown), k = .2; if (doorY === undefined || doorY === null) doorY = Math.floor(H / 2);
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) floorTile(c, fst, x, y, r);
    // ambient occlusion by the walls and a warm pool of light
    poly(c, [P(0, 0), P(W, 0), P(W, .5), P(.5, .5), P(.5, H), P(0, H)], 'rgba(40,10,70,.2)', null); poly(c, [P(0, 0), P(W, 0), P(W, .2), P(.2, .2), P(.2, H), P(0, H)], 'rgba(40,10,70,.22)', null);
    c.save(); c.beginPath(); [P(0, 0), P(W, 0), P(W, H), P(0, H)].forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.clip(); var m = P(W / 2, H / 2); c.translate(m[0], m[1]); c.scale(1, .5); halo(c, 0, 0, (W + H) * 26, '255,205,120', .22); c.restore();
    // left wall
    leftPlane(c, H, function () { wallPaint(c, wst, H * 48, T, rng(5)); c.fillStyle = 'rgba(35,8,65,.24)'; c.fillRect(0, -T, H * 48, T); if (H >= 9) { var e = (H * 48 - 250) / 4; wWindow(c, e, r, win); wWindow(c, H * 48 - e, r, win); } if (H >= 13) { wPoster(c, H * 24 - 125 - 26, 1); wPoster(c, H * 24 + 125 + 26, 2); } c.beginPath(); c.rect(0, -T, H * 48, T); fs(c, null); });
    // right wall
    rightPlane(c, function () { wallPaint(c, wst, W * 48, T, rng(9)); var n = Math.floor(W * 48 / 70), s = W * 48 / n, seq = ['window', 'chalk', 'lamp', 'window', 'poster', 'lamp', 'window', 'poster', 'lamp', 'window']; for (i = 0; i < n; i++) { var q = seq[i % seq.length], cx = (i + .5) * s; if (q === 'window') wWindow(c, cx, r, win); else if (q === 'chalk') wChalk(c, cx); else if (q === 'lamp') wLamp(c, cx); else wPoster(c, cx, i); } c.beginPath(); c.rect(0, -T, W * 48, T); fs(c, null); });
    // caps and wall ends
    poly(c, [P(-k, -k, T), P(W, -k, T), P(W, 0, T), P(0, 0, T), P(0, H, T), P(-k, H, T)], cap.t); poly(c, [P(-k, H, 0), P(0, H, 0), P(0, H, T), P(-k, H, T)], cap.l); poly(c, [P(W, -k, 0), P(W, 0, 0), P(W, 0, T), P(W, -k, T)], cap.r);
    line(c, [P(0, 0, T), P(0, 0, 0)], OUT, 2.2);
    // cobweb in the corner
    var web = [[-62, -99], [-38, -92], [0, -84], [38, -92], [62, -99]]; web.forEach(function (p) { line(c, [[0, -T + 2], p], 'rgba(255,255,255,.65)', 1.1); }); [.35, .62, .9].forEach(function (f) { c.beginPath(); web.forEach(function (p, i) { var a = [p[0] * f, -T + 2 + (p[1] + T - 2) * f]; if (!i) c.moveTo(a[0], a[1]); else { var b = web[i - 1]; c.quadraticCurveTo((p[0] + b[0]) / 2 * f * .9, -T + 2 + ((p[1] + b[1]) / 2 + T - 2) * f * .82, a[0], a[1]); } }); fs(c, null, 'rgba(255,255,255,.6)', 1); }); line(c, [[20, -96], [20, -80]], 'rgba(255,255,255,.7)', 1); ell(c, 20, -77, 3.6, 3.4, OUT, null); [-1, 1].forEach(function (s) { for (i = 0; i < 3; i++) line(c, [[20, -77], [20 + s * 6, -80 + i * 3], [20 + s * 7, -76 + i * 3]], OUT, 1.1); });
    // low cutaway walls and door gap
    box(c, 0, H, W + .15, H + .15, 0, 12, cap); if (doorY > 0) box(c, W, 0, W + .15, doorY, 0, 12, cap); if (doorY + 1 < H) box(c, W, doorY + 1, W + .15, H + .15, 0, 12, cap);
    poly(c, [P(W, doorY), P(W + .15, doorY), P(W + .15, doorY + 1), P(W, doorY + 1)], '#c9a24a', OUT, 1.6);
    // doormat
    poly(c, [P(W + .22, doorY + .08), P(W + .82, doorY + .08), P(W + .82, doorY + .92), P(W + .22, doorY + .92)], '#8f4a2e'); poly(c, [P(W + .27, doorY + .13), P(W + .77, doorY + .13), P(W + .77, doorY + .87), P(W + .27, doorY + .87)], null, '#e0a050', 1.4); var d = P(W + .52, doorY + .5); tf(c, 1, -.5, 1, .5, d[0], d[1], function () { text(c, 'WELCOME', 0, 0, 10, '#ffe9a8', null, 0, 33); });
  }

  function neon(c, s, x, y, size, col, on, maxW) { if (!on) { text(c, s, x, y, size, '#5a4a6b', '#2a1633', 4, maxW); return; } c.save(); c.globalAlpha = .16; text(c, s, x, y, size, col, col, 15, maxW); c.globalAlpha = .32; text(c, s, x, y, size, col, col, 8, maxW); c.globalAlpha = 1; text(c, s, x, y, size, '#fffbe6', col, 3.6, maxW); c.restore(); }
  function drawSign(c, W, H, t, on) {
    leftPlane(c, H, function () {
      var cx = H * 24, cy = -94, bw = 238, bh = 54, i, n = 24; c.translate(cx, cy); if (on) { c.save(); c.globalAlpha = .1 + .03 * Math.sin(t * 5); c.fillStyle = '#ff8c3a'; c.beginPath(); c.ellipse(0, 0, bw * .6, 58, 0, 0, TAU); c.fill(); c.restore(); }
      rr(c, -bw / 2 + 3, -bh / 2 + 4, bw, bh, 12, 'rgba(20,5,35,.5)', null); rr(c, -bw / 2, -bh / 2, bw, bh, 12, '#ff8c2b', OUT, 2.4); rr(c, -bw / 2 + 7, -bh / 2 + 7, bw - 14, bh - 14, 8, '#2b1440', OUT, 1.8);
      for (i = 0; i < n; i++) { var top = i < n / 2, f = (top ? i : i - n / 2) / (n / 2 - 1), x = (top ? 1 : -1) * (-bw / 2 + 12 + f * (bw - 24)), y = top ? -bh / 2 + 3.6 : bh / 2 - 3.6, lit = on && (i + Math.floor(t * 6)) % 3 !== 0; c.fillStyle = lit ? '#fff3a0' : '#9c4a1c'; c.beginPath(); c.arc(x, y, 2.4, 0, TAU); c.fill(); }
      var fl = Math.sin(t * 2.1) + Math.sin(t * 5.3) + Math.sin(t * 31) * .5, dead = on && fl > -1.75, name = ((window.DH.cafeName && window.DH.cafeName()) || 'Dead Hungry').toUpperCase(), bone = on ? '#fff6da' : '#8a7f96';
      if (name === 'DEAD HUNGRY') { neon(c, 'DEAD', -67, 1, 31, '#5fe83a', dead, 74); neon(c, 'HUNGRY', 53, 1, 31, '#ff4f8a', on, 106); skull(c, -15, 0, .95, bone); return; }
      // any other name: split at the space nearest the middle, with the skull in the gap
      var cut = -1, size = Math.max(21, Math.min(31, 330 / name.length)); for (i = 0; i < name.length; i++) if (name[i] === ' ' && (cut < 0 || Math.abs(i - name.length / 2) < Math.abs(cut - name.length / 2))) cut = i;
      if (cut < 0) { neon(c, name, 0, 1, size, '#5fe83a', dead, 150); skull(c, -92, 0, .85, bone); skull(c, 92, 0, .85, bone); return; }
      var one = name.slice(0, cut), two = name.slice(cut + 1), wa = Math.max(40, Math.min(142, 182 * one.length / (name.length - 1))), wb = 182 - wa;
      neon(c, one, -106 + wa / 2, 1, size, '#5fe83a', dead, wa); neon(c, two, 106 - wb / 2, 1, size, '#ff4f8a', on, wb); skull(c, -106 + wa + 15, 0, .85, bone);
    });
  }
  function drawDoorPost(c, which, t) {
    shadow(c, 14); cyl(c, 0, 0, 11, 9, 6, '#6c6885'); line(c, [[0, -6], [0, -76]], OUT, 12); line(c, [[0, -6], [0, -76]], '#8a5230', 8.6); line(c, [[-2, -8], [-2, -74]], '#c08a4e', 2); [-24, -50].forEach(function (y) { bone(c, -7, y + 3, 7, y - 3, 3.6); });
    var f = .28 + .08 * Math.sin(t * 8 + which * 2); glow(c, 0, -86, 32, which ? '#8dfb4e' : '#ffb03a', f); if (which) { skull(c, 0, -86, 1.25); c.fillStyle = '#7dff3a'; [-4.5, 4.5].forEach(function (x) { c.beginPath(); c.arc(x, -87, 2.2, 0, TAU); c.fill(); }); } else { rr(c, -9, -96, 18, 20, 3, '#5a4a72', OUT, 2); rr(c, -6, -93, 12, 14, 2, '#ffd36b', OUT, 1.2); flame(c, 0, -80, .7, t); poly(c, [[-11, -96], [11, -96], [0, -105]], '#5a4a72'); }
  }

  /* ---------- outside world ---------- */
  function tree(c, seed, s) { function go(pass) { var r = rng(seed); (function br(x, y, a, len, wd) { var x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; line(c, [[x, y], [x2, y2]], pass ? '#6d4a72' : OUT, wd + (pass ? 0 : 3.6)); if (pass && wd > 3) line(c, [[x - wd * .25, y], [x2 - wd * .25, y2]], '#9a739c', wd * .22); if (wd < 2) return; br(x2, y2, a - .3 - r() * .45, len * (.66 + r() * .16), wd * .62); br(x2, y2, a + .3 + r() * .45, len * (.62 + r() * .16), wd * .6); })(0, 0, -Math.PI / 2 + (r() - .5) * .3, 34 * s, 10 * s); } ell(c, 3, 2, 24 * s, 9 * s, 'rgba(20,8,35,.35)', null); [[-11, 3], [11, 3], [2, 6]].forEach(function (p) { line(c, [[0, -8], [p[0] * s, p[1] * s]], OUT, 8 * s); line(c, [[0, -8], [p[0] * s, p[1] * s]], '#6d4a72', 5 * s); }); go(0); go(1); ell(c, 0, -20 * s, 2.6 * s, 4 * s, OUT, null); }
  function tomb(c, k) { ell(c, 0, 3, 24, 10, 'rgba(20,8,35,.35)', null); if (k === 2) { extrude(c, 1, -.08, .08, function (c) { c.beginPath(); [[-4, 0], [-4, -20], [-13, -20], [-13, -28], [-4, -28], [-4, -40], [4, -40], [4, -28], [13, -28], [13, -20], [4, -20], [4, 0]].forEach(function (p) { c.lineTo(p[0], p[1]); }); c.closePath(); }, '#6c6885', null, '#9a96b5'); } else extrude(c, k, -.1, .1, archPath(13, 36 + k * 5), '#6c6885', function () { text(c, 'RIP', 0, -23, 10, '#4a4263'); line(c, [[-7, -14], [7, -14]], '#4a4263', 1.4); line(c, [[-13, -30], [-7, -26], [-9, -20]], OUT, 1.3); }, '#a09cba'); ell(c, -10, 5, 8, 3.6, '#6aa83a', OUT, 1.3); ell(c, 8, 7, 6, 3, '#5a9434', OUT, 1.2); }
  function pumpkin(c, s, face) { c.save(); c.scale(s, s); ell(c, 2, 1, 16, 6, 'rgba(20,8,35,.35)', null); ell(c, -6, -8, 8, 9, '#e8742a'); ell(c, 6, -8, 8, 9, '#c9581a'); ell(c, 0, -8, 7.5, 10, '#ff8c2b'); line(c, [[0, -17], [3, -22]], OUT, 5); line(c, [[0, -17], [3, -22]], '#5a9434', 2.6); if (face) { poly(c, [[-8, -11], [-3, -12], [-5, -8]], '#ffe25a', OUT, 1); poly(c, [[8, -11], [3, -12], [5, -8]], '#ffe25a', OUT, 1); poly(c, [[-8, -5], [-3, -4], [0, -6], [3, -4], [8, -5], [0, 0]], '#ffe25a', OUT, 1); } else ell(c, -3, -13, 2.6, 1.5, '#ffc98a', null); c.restore(); }
  function shroom(c, col) { [[-6, 0, .8], [5, 2, 1.1]].forEach(function (m) { c.save(); c.translate(m[0], m[1]); c.scale(m[2], m[2]); rr(c, -2.6, -9, 5.2, 10, 2, '#f0e6c8', OUT, 1.5); c.beginPath(); c.ellipse(0, -8, 8.5, 7.5, 0, Math.PI, 0); c.quadraticCurveTo(0, -4, -8.5, -8); fs(c, col, OUT, 1.6); ell(c, -3, -12, 1.8, 1.4, '#fff', null); ell(c, 3, -10.5, 1.3, 1, '#fff', null); c.restore(); }); }
  function streetLamp(c, dir) { ell(c, dir * 30, 6, 56, 27, 'rgba(255,200,90,.13)', null); ell(c, dir * 30, 6, 36, 17, 'rgba(255,210,110,.16)', null); cyl(c, 0, 0, 9, 7, 9, '#4a3d63'); var p = [[0, -9], [0, -104], [dir * 8, -114], [dir * 24, -112]]; line(c, p, OUT, 7.5); line(c, p, '#6b5b8a', 4.4); line(c, [[-1, -14], [-1, -100]], '#a896c8', 1.2); halo(c, dir * 26, -104, 48, '255,200,90', .6); c.beginPath(); c.moveTo(dir * 26 - 12, -106); c.quadraticCurveTo(dir * 26, -122, dir * 26 + 12, -106); c.closePath(); fs(c, '#4a3d63'); ell(c, dir * 26, -105, 9, 5, '#fff0b0', OUT, 1.5); }
  function trash(c) { ell(c, 3, 2, 17, 7, 'rgba(20,8,35,.35)', null); cyl(c, 0, 0, 11, 13, 24, '#7f8ea6'); [-6, 1, 7].forEach(function (x) { line(c, [[x, -17], [x * .9, 3]], '#56627a', 1.6); }); ell(c, 0, -26, 11, 6, '#5a9434', OUT, 1.5); bone(c, -3, -28, 5, -37, 3); c.save(); c.translate(15, 3); c.rotate(.3); ell(c, 0, 0, 12, 6, '#9fb0c4'); ell(c, 0, -2, 3, 1.6, '#56627a', OUT, 1.2); c.restore(); }
  function hydrant(c) { ell(c, 2, 1, 13, 5, 'rgba(20,8,35,.35)', null); cyl(c, 0, 0, 9, 8, 4, '#a8243c'); cyl(c, 0, -4, 6.4, 6.4, 15, '#e23b4e'); ell(c, -8, -14, 3.4, 3.4, '#ffd95a', OUT, 1.5); ell(c, 8, -14, 3.4, 3.4, '#d9962a', OUT, 1.5); c.beginPath(); c.ellipse(0, -19, 8, 8, 0, Math.PI, 0); c.closePath(); fs(c, '#f4596a'); ell(c, 0, -28, 2.4, 2.4, '#ffd95a', OUT, 1.3); }
  function car(c, col) {
    poly(c, [P(-.5, -1.05), P(.55, -1.05), P(.55, 1.08), P(-.5, 1.08)], 'rgba(20,8,35,.45)', null); box(c, -.42, -1, .42, 1, 7, 26, col); box(c, -.36, -.5, .36, .5, 26, 45, shade(col, .08)); [-.6, .62].forEach(function (y) { var p = P(.43, y, 7); c.save(); c.translate(p[0], p[1]); c.transform(1, -.5, 0, 1, 0, 0); ell(c, 0, 0, 10, 10, '#2b2136'); ell(c, 0, 0, 5, 5, '#9a96a8', OUT, 1.5); c.restore(); });
    faceX(c, .36, function () { rr(c, -21, -42, 19, 13, 2, '#3a5a72', OUT, 1.6); rr(c, 2, -42, 19, 13, 2, '#3a5a72', OUT, 1.6); line(c, [[6, -40], [11, -34], [8, -31]], '#dff', 1.2); line(c, [[11, -34], [18, -36]], '#dff', 1.2); }); faceY(c, .5, function () { rr(c, -14, -42, 28, 14, 3, '#4a7288', OUT, 1.6); line(c, [[0, -36], [-8, -40]], '#fff', 1); line(c, [[0, -36], [7, -30]], '#fff', 1); line(c, [[0, -36], [8, -40]], '#fff', 1); });
    faceX(c, .42, function () { line(c, [[0, -25], [0, -9]], OUT, 1.5); [[-20, -16, 9, 5], [24, -12, 8, 4], [36, -21, 6, 3]].forEach(function (q) { ell(c, q[0], q[1], q[2], q[3], '#b5602c', null); ell(c, q[0] + 1, q[1], q[2] * .5, q[3] * .5, '#6e3422', null); }); line(c, [[-6, -19], [-11, -19]], OUT, 2.4); }); faceY(c, 1, function () { ell(c, -13, -17, 4.6, 4.6, '#fff0b0', OUT, 1.6); ell(c, 13, -17, 4.6, 4.6, '#54465f', OUT, 1.6); rr(c, -7, -20, 14, 7, 2, '#54465f', OUT, 1.4); line(c, [[-17, -8], [17, -7]], OUT, 5.5); line(c, [[-17, -8], [17, -7]], '#b9c8d9', 3); }); ell(c, 4, -18, 9, 4, '#6aa83a', OUT, 1.3);
  }
  function fence(c) { [-20, -7, 6, 19].forEach(function (x, i) { var y = -x / 2, h = [26, 30, 22, 28][i]; line(c, [[x - 7, y - 10], [x + 7, y - 17]], OUT, 5); line(c, [[x - 7, y - 10], [x + 7, y - 17]], '#8a5a68', 2.6); poly(c, [[x - 4, y], [x - 4, y - h], [x, y - h - 6], [x + 4, y - h], [x + 4, y]], i % 2 ? '#a87a80' : '#94687a', OUT, 1.6); }); }

  function drawGround(c, W, H, doorY) {
    var r = rng(1337 + W * 31 + H), X0 = -13, Y0 = -13, X1 = W + 15, Y1 = H + 15, i, x, y, p, S0 = W, S1 = W + 2, R1 = W + 5.5; if (doorY === undefined || doorY === null) doorY = Math.floor(H / 2);
    function quad(a, b, d, e, f, s, lw) { poly(c, [P(a, b), P(d, b), P(d, e), P(a, e)], f, s === undefined ? null : s, lw); }
    quad(X0, Y0, X1, Y1, '#54644a');
    for (i = 0; i < 420; i++) { x = X0 + 1 + r() * (X1 - X0 - 2); y = Y0 + 1 + r() * (Y1 - Y0 - 2); p = P(x, y); ell(c, p[0], p[1], 20 + r() * 50, 9 + r() * 20, ['rgba(110,130,70,.3)', 'rgba(74,58,92,.32)', 'rgba(88,120,72,.32)', 'rgba(96,72,70,.28)'][i % 4], null); }
    for (i = 0; i < 1100; i++) { x = X0 + .5 + r() * (X1 - X0 - 1); y = Y0 + .5 + r() * (Y1 - Y0 - 1); p = P(x, y); var g = ['#7d9a52', '#8a7aa0', '#94a85a', '#3f5240'][i % 4]; line(c, [[p[0] - 4, p[1] - 5], [p[0] - 1, p[1]], [p[0], p[1] - 8]], g, 1.6); line(c, [[p[0] + 1, p[1]], [p[0] + 5, p[1] - 5]], g, 1.6); }
    // sidewalk
    quad(S0, Y0, S1, Y1, '#8d86a0');
    for (y = Y0; y < Y1; y++) for (i = 0; i < 2; i++) { var v = r(); quad(S0 + i, y, S0 + i + 1, y + 1, ['#a29bb4', '#978fab', '#aca5bc', '#8e87a3'][Math.floor(v * 4)], '#5d5272', 1.5); p = P(S0 + i + .06, y + .06); line(c, [P(S0 + i + .08, y + .9), p, P(S0 + i + .9, y + .06)], 'rgba(255,255,255,.28)', 1.4); p = P(S0 + i + .5, y + .5); if (v > .7) crack(c, p[0], p[1], r, 8); if (v < .1) ell(c, p[0], p[1], 14, 6, 'rgba(110,190,60,.45)', null); if (v > .3 && v < .36) line(c, [[p[0] - 20, p[1] - 10], [p[0] - 21, p[1] - 17]], '#7d9a52', 2); }
    // curbs and road
    quad(S1, Y0, R1, Y1, '#4b4359'); poly(c, [P(S1, Y0), P(S1, Y1), P(S1, Y1, -7), P(S1, Y0, -7)], '#6a6080', OUT, 1.6); quad(S1 - .13, Y0, S1, Y1, '#c9c2d6', OUT, 1.6); quad(R1, Y0, R1 + .15, Y1, '#aaa2ba', OUT, 1.6);
    for (i = 0; i < 90; i++) { p = P(S1 + .5 + r() * 2.6, Y0 + 1 + r() * (Y1 - Y0 - 2)); if (i % 3) ell(c, p[0], p[1], 8 + r() * 22, 4 + r() * 9, i % 2 ? 'rgba(30,18,48,.25)' : 'rgba(130,115,150,.18)', null); else { crack(c, p[0], p[1], r, 13, 'rgba(25,12,40,.75)'); crack(c, p[0], p[1], r, 10, 'rgba(25,12,40,.75)'); } }
    for (y = Y0 + .3; y < Y1 - 1; y += 1.6) { quad(W + 3.68, y, W + 3.84, y + .9, '#e8c85a'); p = P(W + 3.76, y + .3 + r() * .4); line(c, [[p[0] - 9, p[1] - 2], [p[0], p[1] + 1], [p[0] + 9, p[1] - 1]], '#4b4359', 2.4); }
    [[W + 2.8, H + 3.4], [W + 4.7, 1.5], [W + 3, -4.5]].forEach(function (q) { p = P(q[0], q[1]); ell(c, p[0], p[1], 34, 14, '#5a4a8a', '#362a52', 1.6); ell(c, p[0] + 14, p[1] + 7, 16, 7, '#5a4a8a', null); ell(c, p[0] - 8, p[1] - 4, 13, 3.4, '#a58fd8', null); }); p = P(W + 4.5, doorY + 2.6); ell(c, p[0], p[1], 24, 12, '#6d6480'); ell(c, p[0], p[1], 18, 9, '#857b9a', OUT, 1.4); for (i = -2; i < 3; i++) line(c, [[p[0] - 12, p[1] + i * 3], [p[0] + 12, p[1] + i * 3]], '#4b4359', 1.6); ell(c, p[0] + 6, p[1] - 2, 5, 2.4, '#6fe03a', OUT, 1.2);
    for (y = Y0 + 1; y < Y1; y += 3) { p = P(S1 + .16, y + r()); ell(c, p[0], p[1], 8, 4, '#b98a3a', OUT, 1.1); }
    // props, painter sorted. Anything in front of the room must be short enough not to poke into it.
    var L = []; function add(x, y, f) { L.push([x + y, x, y, f]); }
    for (i = 0; i < (X1 - X0) * (Y1 - Y0) * .26; i++) {
      x = X0 + 1 + r() * (X1 - X0 - 2); y = Y0 + 1 + r() * (Y1 - Y0 - 2); var k = r(), sd = Math.floor(r() * 1e6), h = k < .2 ? 130 : k < .48 ? 46 : 26;
      if (x > W - .5 && x < R1 + .5) continue; if (x > -.6 && x < W + .5 && y > -.6 && y < H + 2.3) continue; /* keeps the staff nap spot clear */ if (y > H && x < W && h > (y - H - .25) * 48) continue; if (L.some(function (o) { return Math.abs(o[1] - x) + Math.abs(o[2] - y) < .95; })) continue;
      (function (k, sd) { add(x, y, k < .2 ? function () { tree(c, sd, .8 + (sd % 40) / 100); } : k < .48 ? function () { tomb(c, sd % 3); } : k < .68 ? function () { pumpkin(c, .75 + (sd % 50) / 100, sd % 2); } : k < .88 ? function () { shroom(c, ['#e23b4e', '#8d4fc7', '#2ec4b6'][sd % 3]); } : sd % 2 ? function () { bone(c, -9, 0, 8, -5, 3.6); skull(c, 12, 2, .7); } : function () { ell(c, 0, 0, 14, 8, '#8d86a6'); ell(c, -4, -3, 5, 2, '#c9c2d6', null); ell(c, 11, 3, 6, 4, '#77708f', OUT, 1.6); }); })(k, sd);
    }
    for (y = Y0 + 1; y < Y1 - 1; y += 1) if (r() > .22) add(R1 + .55, y, fence.bind(null, c));
    add(W + 3, doorY - 5.5 < -2 ? -3 : doorY - 5.5, function () { car(c, '#4d8fa0'); }); add(W + 4.7, H + 2.6, function () { car(c, '#c9683a'); });
    for (y = -8; y < H + 10; y += 5) add(R1 + .3, y, function () { streetLamp(c, -1); }); [-1.6, H + 3.2].forEach(function (y) { add(S1 - .3, y, function () { streetLamp(c, 1); }); });
    add(W + .5, -.9, function () { trash(c); }); add(W + .6, H + 1.6, function () { trash(c); }); add(S1 - .35, doorY + 2.4 > H ? doorY - 2 : doorY + 2.4, function () { hydrant(c); });
    L.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (o) { var q = P(o[1], o[2]); c.save(); c.translate(q[0], q[1]); o[3](); c.restore(); });
  }

  /* ---------- public api ---------- */
  function norm(r) { return ((Math.round(r || 0) % 4) + 4) % 4; }
  DH.Furn = {
    P: P, ids: Object.keys(S), skull: skull, brain: brain, bone: bone,
    draw: function (c, id, rot) { var f = S[id]; if (!f) return; c.save(); f(c, norm(rot)); c.restore(); },
    drawDynamic: function (c, id, rot, t, state) { var f = D[id]; if (!f) return; c.save(); f(c, norm(rot), t || 0, state || {}); c.restore(); },
    hasDynamic: function (id) { return !!D[id]; },
    drawChairFront: function (c, id, rot) { rot = norm(rot); if (rot < 2 || id.indexOf('chair_') !== 0) return; c.save(); chairBack(c, id, rot); c.restore(); },
    drawGround: function (c, W, H, doorY) { c.save(); drawGround(c, W, H, doorY); c.restore(); },
    drawRoom: function (c, W, H, f, wl, doorY, win) { c.save(); drawRoom(c, W, H, f || 'cracked', wl || 'rundown', doorY, win); c.restore(); },
    drawWindowSwatch: function (c, st) { c.save(); c.scale(1.05, 1.05); c.translate(0, 86); wWindow(c, 0, rng(4), st); c.restore(); },
    // hanging sign by the entrance, origin on the ground at the middle of the doorway
    drawOpenSign: function (c, open, t) {
      c.save(); if (!open) { var a = P(0, -.5), b = P(0, .5); [-20, -38].forEach(function (z) { line(c, [[a[0], a[1] + z], [b[0], b[1] + z]], OUT, 8); line(c, [[a[0], a[1] + z], [b[0], b[1] + z]], '#ffcf3a', 4.6); }); }
      c.translate(0, -58 + Math.sin(t * 1.6)); line(c, [[-20, -12], [0, -26], [20, -12]], OUT, 2.4); rr(c, -33, -13, 66, 26, 6, open ? '#4fa62a' : '#d8362e', OUT, 2.6); text(c, open ? 'OPEN' : 'CLOSED', 0, 1, open ? 16 : 13, '#fff', OUT, 3.4); c.restore();
    },
    drawSign: function (c, W, H, t, on) { c.save(); drawSign(c, W, H, t || 0, on !== false); c.restore(); },
    drawDoorPost: function (c, which, t) { c.save(); drawDoorPost(c, which, t || 0); c.restore(); },
    floorStyles: ['cracked', 'checker', 'teal', 'wood', 'slime', 'marble'],
    wallStyles: ['rundown', 'diner', 'purple', 'brick', 'crypt', 'gold'],
    drawFloorSwatch: function (c, st) { c.save(); c.scale(.46, .46); var r = rng(12); for (var y = -1; y < 1; y++) for (var x = -1; x < 1; x++) floorTile(c, st, x, y, r); poly(c, [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], null, OUT, 5); c.restore(); },
    drawWallSwatch: function (c, st) { c.save(); c.translate(-42, 28); c.scale(.44, .44); wallPaint(c, st, 190, 128, rng(4)); c.beginPath(); c.rect(0, -128, 190, 128); fs(c, null, OUT, 5); c.restore(); }
  };
})();
