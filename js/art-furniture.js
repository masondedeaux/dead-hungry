/* Dead Hungry - furniture, room and street art (pure canvas) */
window.DH = window.DH || {};
(function () {
  'use strict';
  var OUT = '#17130f', TAU = Math.PI * 2, FONT = 'Impact, "Arial Black", sans-serif', BRASS = '#c8962e', IRON = '#4a4743', STEEL = '#aeb4b6', STONE = '#98968c', BONE = '#ece2c6', SLIME = '#74bd35';
  var LW = 1.8, gc = null; // LW: default ink width. gc: the real canvas while a sprite is being inked (ground shadows go straight there)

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
    if (a >= 0) { r = m(r, 255); g = m(g, 252); b = m(b, 236); } else { r = m(r, 24); g = m(g, 15); b = m(b, 14); }
    return shadeCache[k] = '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  function C(b) { return typeof b === 'string' ? { t: shade(b, .28), l: b, r: shade(b, -.3) } : b; }
  function O(w) { return w + LW * 1.5; } // ink width behind a coloured bar of width w
  function fs(c, fill, stroke, lw) {
    c.lineJoin = 'round'; c.lineCap = 'round';
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke !== null && stroke !== false) { c.strokeStyle = stroke || OUT; c.lineWidth = lw || LW; c.stroke(); }
  }
  function path(c, p) { c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); }
  function poly(c, p, fill, stroke, lw) { path(c, p); c.closePath(); fs(c, fill, stroke, lw); }
  function line(c, p, col, lw) { path(c, p); fs(c, null, col, lw); }
  function rod(c, p, col, wd) { line(c, p, OUT, O(wd)); line(c, p, col, wd); line(c, p.map(function (q) { return [q[0] - wd * .22, q[1] - wd * .22]; }), shade(col, .55), wd * .28); }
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
    col = C(col); var h = z1 - z0, big = x1 - x0 > .3 && y1 - y0 > .3;
    function face(a, b, d, e, f) { poly(c, [P(a, b, z0), P(d, e, z0), P(d, e, z1), P(a, b, z1)], f, null); if (big && h > 16) poly(c, [P(a, b, z0), P(d, e, z0), P(d, e, z0 + h * .13), P(a, b, z0 + h * .13)], 'rgba(20,14,10,.26)', null); poly(c, [P(a, b, z0), P(d, e, z0), P(d, e, z1), P(a, b, z1)], null, OUT, lw); }
    face(x0, y1, x1, y1, col.l); face(x1, y1, x1, y0, col.r);
    poly(c, [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], col.t, OUT, lw);
    if (big) {
      var a = P(x0, y1, z1), b = P(x1, y1, z1), d = P(x1, y0, z1);
      line(c, [[a[0] + 2, a[1] + 2.6], [b[0] - 1, b[1] + 1.4]], 'rgba(255,253,240,.6)', 1); line(c, [[b[0] + 2, b[1] + 1], [d[0] - 2, d[1] + 2.6]], 'rgba(255,253,240,.34)', .9);
      if (h > 9) line(c, [[b[0] + 1.1, b[1] + 3], [b[0] + 1.1, b[1] + h * .8]], 'rgba(255,253,240,.4)', .9);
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
  function corners(d, fn) { [[-d, -d], [d, -d], [-d, d], [d, d]].forEach(function (p) { fn(p[0], p[1]); }); }
  function legs(c, d, t, z, col) { corners(d, function (x, y) { box(c, x - t, y - t, x + t, y + t, 0, z, col); var p = P(x - t * .3, y + t, 0), q = P(x + t, y, 0); line(c, [[p[0] - 1, p[1] - z * .3], [p[0] - .6, p[1] - z * .75]], shade(typeof col === 'string' ? col : col.l, -.45), .8); line(c, [[q[0], q[1] - z * .2], [q[0], q[1] - z * .5]], shade(typeof col === 'string' ? col : col.l, -.6), .8); }); }
  // carved S-curve leg standing at screen point x,y; dir says which way the knee and toe push out
  function cabriole(c, x, y, h, dir, col, tip) {
    c.beginPath(); c.moveTo(x - 5, y - h); c.lineTo(x + 5, y - h); c.bezierCurveTo(x + 6 + dir * 5, y - h * .62, x + 1 - dir * 2, y - h * .42, x + 2.6 + dir * 3, y - 3); c.lineTo(x - 2.6 + dir * 3, y - 3); c.bezierCurveTo(x - 3 - dir * 3, y - h * .4, x - 6 + dir * 5, y - h * .62, x - 5, y - h); c.closePath(); fs(c, col);
    line(c, [[x - 2.4 + dir * 2, y - h + 3], [x - 2 + dir * 3, y - h * .66]], shade(col, .5), 1.2); ell(c, x + dir * 4, y - 2.4, 4, 2.8, tip || col, OUT); ell(c, x + dir * 4 - 1.2, y - 3.4, 1.3, .8, shade(tip || col, .7), null); if (tip) ell(c, x + dir * 1.5, y - h + 5, 2.4, 3, tip, OUT, .8);
  }
  function cabrioles(c, d, h, col, tip) { [[-d, -d, 0], [-d, d, -1], [d, -d, 1], [d, d, 0]].forEach(function (p) { var q = P(p[0], p[1]); cabriole(c, q[0], q[1], h, p[2], col, tip); }); }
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
  function cel(c, x0, x1, b) { // hard-stepped round shading with one bright streak and a reflected edge
    var g = c.createLinearGradient(x0, 0, x1, 0), L = shade(b, .3), D = shade(b, -.34), last = 0;
    [[.1, b], [.27, L], [.33, b], [.38, L], [.64, b], [.92, D], [1, shade(b, -.15)]].forEach(function (s) { g.addColorStop(last, s[1]); g.addColorStop(s[0], s[1]); last = s[0]; }); return g;
  }
  function cyl(c, x, y, r0, r1, h, b, top) {
    var m = Math.max(r0, r1);
    c.beginPath(); c.moveTo(x - r1, y - h); c.lineTo(x - r0, y); c.ellipse(x, y, r0, r0 / 2, 0, Math.PI, 0, true); c.lineTo(x + r1, y - h); c.closePath();
    fs(c, cel(c, x - m, x + m, b)); ell(c, x, y - h, r1, r1 / 2, top || shade(b, .24)); if (r1 > 8 && h > 4) { c.beginPath(); c.ellipse(x, y - h + 1.8, r1 - .8, r1 / 2, 0, .3, Math.PI - .5); fs(c, null, 'rgba(255,253,240,.5)', .9); }
  }
  function extrude(c, rot, u0, u1, path, sideCol, faceFn, faceCol) {
    var d0 = rot < 2 ? u0 : -u1, d1 = rot < 2 ? u1 : -u0, n = Math.ceil((d1 - d0) * 48) + 1, i;
    for (i = 0; i <= n; i++) plane(c, rot, d0 + (d1 - d0) * i / n, function () { path(c); fs(c, null, OUT, LW * 2); });
    for (i = 0; i <= n; i++) plane(c, rot, d0 + (d1 - d0) * i / n, function () { path(c); fs(c, i < 2 ? shade(sideCol, .3) : sideCol, null); });
    plane(c, rot, d1, function () { path(c); fs(c, faceCol || sideCol); if (faceFn) faceFn(c, rot < 2); });
  }
  function archPath(hw, h, base) { return function (c) { base = base || 0; c.beginPath(); c.moveTo(-hw, -base); c.lineTo(-hw, -(h - hw)); c.arc(0, -(h - hw), hw, Math.PI, 0); c.lineTo(hw, -base); c.closePath(); }; }
  function shadow(c, r) { ell(gc || c, 3, 2.5, r, r / 2, 'rgba(20,16,12,.3)', null); }
  function sqShadow(c, d) { poly(gc || c, [P(-d, -d), P(d + .08, -d + .02), P(d + .08, d + .06), P(-d, d + .06)], 'rgba(20,16,12,.32)', null); }

  /* ---------- material marks ---------- */
  function clipRect(c, x, y, wd, h, fn) { c.save(); c.beginPath(); c.rect(x, y, wd, h); c.clip(); fn(); c.restore(); }
  function gleam(c, x, y, wd, h, a) { clipRect(c, x, y, wd, h, function () { [[.12, .2], [.42, .07]].forEach(function (s) { var k = x + wd * s[0], q = wd * s[1], t = h * .55; poly(c, [[k + t, y], [k + t + q, y], [k + q, y + h], [k, y + h]], 'rgba(255,255,250,' + (a || .4) + ')', null); }); }); }
  function grain(c, x, y, wd, h, n, col, seed) { // long pen strokes along the longer side
    var r = rng(seed || 3), i, up = h > wd; for (i = 0; i < n; i++) { var a = r() * .6, b = a + .2 + r() * .4, q = (i + .3 + r() * .4) / n, k = (r() - .5) * 1.4; b = Math.min(.97, b); line(c, up ? [[x + wd * q, y + h * a], [x + wd * q + k, y + h * (a + b) / 2], [x + wd * q, y + h * b]] : [[x + wd * a, y + h * q], [x + wd * (a + b) / 2, y + h * q + k], [x + wd * b, y + h * q]], col, .8 + r() * .4); }
  }
  function hatch(c, x, y, n, dx, len, col) { for (var i = 0; i < n; i++) line(c, [[x + i * dx, y], [x + i * dx - len * .5, y + len * (1 - i / n * .5)]], col || OUT, .8); }
  function stud(c, x, y, r, col) { ell(c, x, y, r, r, col || BRASS, OUT, .8); ell(c, x - r * .3, y - r * .3, r * .35, r * .35, 'rgba(255,255,245,.9)', null); }
  function panel(c, x, y, wd, h, col, rad) { rr(c, x, y, wd, h, rad || .8, col, OUT, 1); var a = 1.5; line(c, [[x + a, y + h - a], [x + a, y + a], [x + wd - a, y + a]], shade(col, .42), 1); line(c, [[x + wd - a, y + a + 1], [x + wd - a, y + h - a], [x + a + 1, y + h - a]], shade(col, -.4), 1); }
  function blotch(c, x, y, rx, ry, col, seed, stroke) { var r = rng(seed), i, n = 9, p = []; for (i = 0; i < n; i++) { var a = i / n * TAU, q = .65 + r() * .5; p.push([x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q]); } c.beginPath(); for (i = 0; i <= n; i++) { var u = p[i % n], v = p[(i + 1) % n], m = [(u[0] + v[0]) / 2, (u[1] + v[1]) / 2]; if (i) c.quadraticCurveTo(u[0], u[1], m[0], m[1]); else c.moveTo(m[0], m[1]); } c.closePath(); fs(c, col, stroke || null, .8); }
  function grime(c, x0, x1, y, h, seed, col) { var r = rng(seed), x = x0, s; c.beginPath(); c.moveTo(x0, y); while (x < x1) { s = Math.min(x1 - x, 4 + r() * 9); c.quadraticCurveTo(x + s * .1, y - h * (.5 + r() * .9), x + s, y - h * (.15 + r() * .45)); x += s; } c.lineTo(x1, y); c.closePath(); fs(c, col, null); }
  function scroll(c, x, y, s, dir, col, a) { // brass curl with a leaf
    c.save(); c.translate(x, y); c.rotate(a || 0); c.scale(s * dir, s);
    function p() { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(3, -9, 13, -9, 14, -2); c.bezierCurveTo(14.5, 3.5, 7.5, 4, 8, 0); c.bezierCurveTo(8.2, -2, 10.4, -2, 10.4, -.8); c.moveTo(2.5, -4); c.quadraticCurveTo(0, -9, 3, -12); }
    p(); fs(c, null, OUT, 4.2); p(); fs(c, null, col, 2.4); c.translate(-.4, -.5); p(); fs(c, null, shade(col, .6), .7); c.restore();
  }
  function plank(c, x0, y0, x1, y1, wd, col, seed) { // nailed board between two points
    var a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0); c.save(); c.translate(x0, y0); c.rotate(a); poly(c, [[0, -wd / 2], [L - 1, -wd / 2], [L, -1], [L - 2, wd / 2], [1, wd / 2], [-1, 1]], col, OUT, 1.5); line(c, [[2, -wd / 2 + 1.4], [L - 3, -wd / 2 + 1.4]], shade(col, .45), 1.1); grain(c, 5, -wd / 2 + 2, L - 10, wd - 3, 3, shade(col, -.45), seed || 5); [4, L - 4].forEach(function (x) { ell(c, x, 0, 1.2, 1.2, OUT, null); }); c.restore();
  }
  function planks(c, d, z0, z1, n, cols, seed) { // boarded top; every board is its own box
    for (var i = 0; i < n; i++) { var a = -d + 2 * d * i / n, b = a + 2 * d / n - .008, k = ((i * 7 + seed) % 5) * .006; box(c, -d + k, a, d - ((i * 3) % 4) * .007, b, z0, z1, cols[i % cols.length]); (function (i, a, b) { flat(c, z1, function () { grain(c, -d * 46, a * 48 + 1.4, d * 92, (b - a) * 48 - 2.8, 3, shade(cols[i % cols.length], -.36), seed + i * 7); [-1, 1].forEach(function (s) { ell(c, s * (d * 48 - 3), (a + b) * 24, 1, 1, OUT, null); }); }); })(i, a, b); }
  }

  function skull(c, x, y, s, col) {
    c.save(); c.translate(x, y); c.scale(s, s); col = col || BONE; var L = 1.5;
    rr(c, -5, 2, 10, 8, 2, col, OUT, L); ell(c, 0, -2, 9, 8, col, OUT, L); rr(c, -4, 2, 8, 5, 1, col, null);
    c.beginPath(); c.arc(0, -2, 8.2, -.9, 1.1); c.quadraticCurveTo(8, -3, 5.1, -8.4); fs(c, shade(col, -.25), null);
    ell(c, -3.6, -1, 2.7, 3.1, OUT, null); ell(c, 3.6, -1, 2.7, 3.1, OUT, null); poly(c, [[0, 2], [-1.3, 4.2], [1.3, 4.2]], OUT, null);
    [-1.8, 0, 1.8].forEach(function (k) { line(c, [[k, 6.8], [k, 9.6]], OUT, .9); }); ell(c, -4, -6.6, 2.6, 1.2, 'rgba(255,255,250,.8)', null); c.restore();
  }
  function bone(c, x0, y0, x1, y1, wd, col) {
    col = col || BONE; var a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, dx = Math.cos(a) * wd * .55, dy = Math.sin(a) * wd * .55, r = wd * .72, o = LW * .75;
    var k = [[x0 + dx, y0 + dy], [x0 - dx, y0 - dy], [x1 + dx, y1 + dy], [x1 - dx, y1 - dy]];
    line(c, [[x0, y0], [x1, y1]], OUT, O(wd)); k.forEach(function (p) { ell(c, p[0], p[1], r + o, r + o, OUT, null); });
    line(c, [[x0, y0], [x1, y1]], col, wd); k.forEach(function (p) { ell(c, p[0], p[1], r, r, col, null); }); line(c, [[x0 + wd * .28, y0 + wd * .2], [x1 + wd * .28, y1 + wd * .2]], shade(col, -.3), wd * .3);
  }
  function brain(c, x, y, s, col) {
    c.save(); c.translate(x, y); c.scale(s, s); var D = shade(col, -.5);
    c.beginPath(); c.moveTo(-13, 4); c.bezierCurveTo(-19, -2, -14, -11, -8, -10); c.bezierCurveTo(-5, -16, 3, -15, 4, -12); c.bezierCurveTo(12, -14, 17, -6, 14, -1); c.bezierCurveTo(17, 5, 10, 9, 5, 7); c.bezierCurveTo(0, 11, -10, 10, -13, 4); fs(c, col, OUT, 1.5);
    c.save(); c.clip(); c.beginPath(); c.moveTo(-15, 6); c.quadraticCurveTo(4, 5, 15, -7); c.lineTo(18, 14); c.lineTo(-15, 14); fs(c, shade(col, -.22), null); c.restore();
    [[[-9, -8], [-6, -4], [-10, -1], [-6, 3]], [[-2, -13], [-1, -7], [3, -5], [0, 0], [2, 6]], [[6, -11], [8, -6], [5, -3]], [[13, -2], [8, 0], [9, 4]], [[-12, 1], [-8, 4], [-4, 6]]].forEach(function (l) { line(c, l, D, 1.4); });
    [[-7, -9.4, 3], [2, -12, 2], [9, -9.6, 2]].forEach(function (p) { ell(c, p[0], p[1], p[2], 1.1, 'rgba(255,255,250,.8)', null); }); c.restore();
  }
  function flame(c, x, y, s, t, a, b) {
    var k = Math.sin(t * 11 + x) * 2.2, h = 13 + Math.sin(t * 17 + x * 3) * 2.5;
    c.save(); c.translate(x, y); c.scale(s, s);
    c.beginPath(); c.moveTo(-5, 0); c.quadraticCurveTo(-7, -6, k, -h); c.quadraticCurveTo(7, -6, 5, 0); c.quadraticCurveTo(0, 3, -5, 0); fs(c, a || '#e8601c', OUT, 1.2);
    c.beginPath(); c.moveTo(-2.6, 0); c.quadraticCurveTo(-3.4, -4, k * .5, -h * .6); c.quadraticCurveTo(3.4, -4, 2.6, 0); c.closePath(); fs(c, b || '#ffd84a', null); c.restore();
  }
  function steam(c, x, y, t, col) { c.save(); c.fillStyle = col || '#f4f3ee'; for (var i = 0; i < 4; i++) { var p = (t * .45 + i / 4) % 1; c.globalAlpha = (1 - p) * .42; c.beginPath(); c.arc(x + Math.sin(p * 6 + i * 2) * 6, y - p * 44, 3.5 + p * 8, 0, TAU); c.fill(); } c.restore(); }
  function bubbles(c, x, y, rx, t, col, n) { for (var i = 0; i < (n || 4); i++) { var p = (t * .9 + i * .29) % 1, a = i * 2.4 + Math.floor(t * .9 + i * .29) * 1.7, r = 1.5 + p * 3; if (p < .9) ell(c, x + Math.cos(a) * rx * .6, y + Math.sin(a) * rx * .25 - p * 3, r, r, col, OUT, .9); } }
  function drip(c, x, y, len, wd, col) { c.beginPath(); c.moveTo(x - wd, y); c.lineTo(x - wd * .6, y + len * .7); c.arc(x, y + len - wd * .4, wd * .8, Math.PI, 0, true); c.lineTo(x + wd, y); c.closePath(); fs(c, col, OUT, 1); line(c, [[x + wd * .4, y + 1], [x + wd * .35, y + len * .7]], shade(col, -.3), wd * .35); ell(c, x - wd * .2, y + len - wd * .6, wd * .25, wd * .4, 'rgba(255,255,250,.85)', null); }
  function goo(c, x, y, rx, ry, col) { ell(c, x, y, rx, ry, col); c.beginPath(); c.ellipse(x, y, rx * .78, ry * .7, 0, Math.PI * .95, Math.PI * 1.6); fs(c, null, shade(col, .65), 1.6); c.beginPath(); c.ellipse(x, y, rx * .8, ry * .74, 0, .1, 1.5); fs(c, null, shade(col, -.3), 1.4); }
  function crack(c, x, y, r, s, col) { var p = [[x, y]], a = r() * TAU; for (var i = 0; i < 4; i++) { a += (r() - .5) * 1.4; x += Math.cos(a) * s; y += Math.sin(a) * s; p.push([x, y]); } line(c, p, col || 'rgba(23,19,15,.75)', 1.1); line(c, [p[2], [p[2][0] + Math.cos(a + 1.3) * s * .8, p[2][1] + Math.sin(a + 1.3) * s * .8]], col || 'rgba(23,19,15,.75)', .8); }
  function slats(c, x, y, wd, h, n, col) { for (var i = 1; i < n; i++) line(c, [[x + wd * i / n, y], [x + wd * i / n, y + h]], col || OUT, 1); }
  function eye(c, x, y, r, iris) { ell(c, x, y, r, r, '#f7f3e4', OUT, 1); ell(c, x + r * .2, y, r * .5, r * .5, iris || '#6fae36', null); ell(c, x + r * .2, y, r * .24, r * .24, OUT, null); ell(c, x - r * .3, y - r * .4, r * .2, r * .2, '#fff', null); }
  function flip(c, rot, fn) { c.save(); if (rot === 1 || rot === 2) c.scale(-1, 1); fn(c); c.restore(); }
  // Draws fn off-screen with thin lines, then stamps its silhouette in ink around it: bold contour, fine interior.
  var buf = null;
  function inked(c, fn) {
    if (gc || !c.getTransform) return fn(c);
    var m = c.getTransform(), s = Math.hypot(m.a, m.b) || 1, W = Math.ceil(220 * s), H = Math.ceil(240 * s), i, g = [], old = LW;
    buf = buf || [document.createElement('canvas'), document.createElement('canvas')];
    for (i = 0; i < 2; i++) { buf[i].width = W; buf[i].height = H; g[i] = buf[i].getContext('2d'); }
    g[0].scale(s, s); g[0].translate(110, 170); gc = c; LW = 1.1; c.save();
    try { fn(g[0]); } finally { gc = null; LW = old; c.restore(); }
    g[1].drawImage(buf[0], 0, 0); g[1].globalCompositeOperation = 'source-in'; g[1].fillStyle = OUT; g[1].fillRect(0, 0, W, H);
    for (i = 0; i < 12; i++) c.drawImage(buf[1], -110 + Math.cos(i * TAU / 12) * 1.35, -170 + Math.sin(i * TAU / 12) * 1.35, W / s, H / s);
    c.drawImage(buf[0], -110, -170, W / s, H / s);
  }

  var S = {}, D = {};

  /* ---------- tables ---------- */
  var CRATE = ['#d9ad68', '#cc9c55', '#dfb876', '#c4924d'];
  S.table_crate = function (c) {
    sqShadow(c, .42); legs(c, .34, .055, 29, '#b5813f'); box(c, -.36, -.36, .36, .36, 21, 29, '#a87538');
    planks(c, .43, 29, 34, 4, CRATE, 4);
    flat(c, 34, function () { text(c, 'THIS WAY UP', 0, 5.6, 6, 'rgba(150,40,26,.7)'); blotch(c, 11, -14, 5, 2.6, '#a87538', 8); line(c, [[-20, 8.6], [-13, 7.6], [-9, 9]], OUT, .8); });
  };
  S.table_diner = function (c) {
    shadow(c, 30); cyl(c, 0, 0, 20, 17, 4, STEEL); cyl(c, 0, -5, 6, 5, 22, '#c3c9ca'); [-10, -14, -18].forEach(function (y) { c.beginPath(); c.ellipse(0, y, 5.6, 2.4, 0, 0, Math.PI); fs(c, null, OUT, .8); });
    cyl(c, 0, -26, 33, 33, 8, '#b9bfc1', '#e4e7e5'); for (var i = 0; i < 2; i++) { c.beginPath(); c.ellipse(0, -28.5 - i * 2.6, 33, 16.5, 0, .02, Math.PI - .02); fs(c, null, OUT, .8); }
    ell(c, 0, -34, 29.5, 14.6, '#c22f2b', OUT, 1); c.save(); c.beginPath(); c.ellipse(0, -34, 29.5, 14.6, 0, 0, TAU); c.clip(); c.beginPath(); c.ellipse(5, -30, 29, 14, 0, 0, TAU); c.ellipse(0, -36, 31, 15, 0, 0, TAU, true); fs(c, '#96201f', null); poly(c, [[-22, -52], [-13, -52], [-27, -18], [-36, -18]], 'rgba(255,255,250,.5)', null); poly(c, [[-9, -52], [-6, -52], [-20, -18], [-23, -18]], 'rgba(255,255,250,.5)', null); c.restore();
    ell(c, 0, -34, 24, 11.6, null, '#f0ddb0', 1.2); ell(c, 0, -34, 29.5, 14.6, null, OUT, 1);
  };
  S.table_tomb = function (c) {
    sqShadow(c, .4); [[-.27, -.27], [.27, -.27], [-.27, .27], [.27, .27]].forEach(function (p) { var q = P(p[0], p[1]); bone(c, q[0], q[1] - 4, q[0], q[1] - 24, 6); });
    box(c, -.37, -.37, .37, .37, 23, 27, '#7e7c73'); box(c, -.43, -.43, .43, .43, 27, 34, STONE); faceY(c, .43, function () { text(c, 'R.I.P', 0, -30, 6.6, '#3b3933'); hatch(c, -17, -32, 3, 2.4, 3); }); faceX(c, .43, function () { line(c, [[-14, -32], [-9, -30], [-6, -32.6]], OUT, .9); hatch(c, 10, -32, 4, 2.4, 3); });
    flat(c, 34, function () { rr(c, -16.5, -16.5, 33, 33, 2, '#aeaca1', OUT, .9); line(c, [[-15, 15], [-15, -15], [15, -15]], '#74726a', 1.2); rr(c, -2.4, -11, 4.8, 22, .5, '#7e7c73', OUT, .8); rr(c, -8, -6, 16, 4.6, .5, '#7e7c73', OUT, .8); c.fillStyle = '#7e7c73'; c.fillRect(-2, -5.6, 4, 4); line(c, [[-20, 7], [-12, 10], [-9, 18], [-11, 20]], OUT, 1); line(c, [[20, -9], [12, -12]], OUT, .9); });
    [[-35, -16, 5], [-25, -10.5, 3.4], [30, -16, 3.6]].forEach(function (p, i) { blotch(c, p[0], p[1] - 14, p[2], p[2] * .6, '#74953d', 5 + i, OUT); });
  };
  S.table_neon = function (c) {
    sqShadow(c, .4); cabrioles(c, .35, 29, '#5b3219', BRASS); box(c, -.38, -.38, .38, .38, 25, 29, '#4b2813'); box(c, -.44, -.44, .44, .44, 28, 34, '#6b3a1c');
    [faceY, faceX].forEach(function (f) { f(c, .44, function () { for (var i = -3; i < 4; i++) stud(c, i * 5.8, -30.6, 1.3); scroll(c, -1, -25, .55, -1, BRASS, Math.PI); scroll(c, 1, -25, .55, 1, BRASS, Math.PI); stud(c, 0, -27, 2.4); }); });
    flat(c, 34, function () { rr(c, -18.4, -18.4, 36.8, 36.8, 3, BRASS, OUT, 1); rr(c, -17.4, -17.4, 34.8, 34.8, 2.4, null, '#f6dc86', .8); rr(c, -15.6, -15.6, 31.2, 31.2, 2, '#8fd63f', OUT, 1); clipRect(c, -15, -15, 30, 30, function () { poly(c, [[15, -15], [15, 15], [-15, 15], [-2, 6], [6, -2]], '#5fae2a', null); poly(c, [[-15, 1], [1, -15], [8, -15], [-15, 8]], 'rgba(255,255,245,.6)', null); poly(c, [[-15, 12], [12, -15], [14, -15], [-15, 14]], 'rgba(255,255,245,.6)', null); [[8, 8, 2.4], [3, 11, 1.4], [11, 1, 1.5]].forEach(function (b) { ell(c, b[0], b[1], b[2], b[2], '#c3f27a', '#2f6a18', .8); }); }); });
  };
  D.table_neon = function (c, rot, t) { c.save(); c.globalAlpha = .16 + .14 * Math.sin(t * 3); poly(c, [P(-.32, -.32, 34), P(.32, -.32, 34), P(.32, .32, 34), P(-.32, .32, 34)], '#e6ff9a', null); c.restore(); };

  /* ---------- pub, pirate and space tables ---------- */
  var PUBW = '#6b3618', PUBL = '#8a4a22', GREEN = '#1f6b4a', GOLD = '#e3b23a', CYAN = '#4fe0ea', WHITE = '#e4eaec', DARK = '#33404c', DRIFT = ['#a88a63', '#927450', '#b59a72', '#86694a'];
  function rope(c, x0, y0, x1, y1, wd) { // twisted rope between two points
    line(c, [[x0, y0], [x1, y1]], OUT, O(wd)); line(c, [[x0, y0], [x1, y1]], '#d6b272', wd); var n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 4)), i, dx = (x1 - x0) / n, dy = (y1 - y0) / n, L = Math.hypot(dx, dy) || 1, k = wd * .42;
    for (i = 0; i < n; i++) { var x = x0 + dx * (i + .5), y = y0 + dy * (i + .5); line(c, [[x - dy / L * k - dx * .3, y + dx / L * k - dy * .3], [x + dy / L * k + dx * .3, y - dx / L * k + dy * .3]], '#7d5a2a', .9); }
  }
  function coin(c, x, y, r) { ell(c, x, y + 1.3, r, r * .6, '#9a6a14', OUT, .9); ell(c, x, y, r, r * .6, '#f2c84a', OUT, .9); ell(c, x - r * .15, y - .1, r * .5, r * .28, null, '#a8761a', .7); }
  function bottle(c, x, y, h, wd, col, lab) { // y is the shelf the bottle stands on
    c.beginPath(); c.moveTo(x - wd / 2, y); c.lineTo(x - wd / 2, y - h * .58); c.quadraticCurveTo(x - wd / 2, y - h * .7, x - wd * .2, y - h * .74); c.lineTo(x - wd * .2, y - h); c.lineTo(x + wd * .2, y - h); c.lineTo(x + wd * .2, y - h * .74); c.quadraticCurveTo(x + wd / 2, y - h * .7, x + wd / 2, y - h * .58); c.lineTo(x + wd / 2, y); c.closePath(); fs(c, col, OUT, .9);
    line(c, [[x - wd * .26, y - h * .56], [x - wd * .26, y - 1.6]], shade(col, .6), .9); c.fillStyle = '#d9b36a'; c.fillRect(x - wd * .2, y - h, wd * .4, h * .1); if (lab) { rr(c, x - wd / 2, y - h * .48, wd, h * .26, .3, '#efe4c4', OUT, .6); ell(c, x, y - h * .35, wd * .16, wd * .16, OUT, null); }
  }
  S.table_pub = function (c) {
    shadow(c, 30); cyl(c, 0, 0, 23, 20, 4, PUBW); cyl(c, 0, -4, 17, 11, 4, PUBL); cyl(c, 0, -8, 7, 10, 7, PUBW); cyl(c, 0, -15, 10, 10, 2.4, BRASS); cyl(c, 0, -17, 9, 6, 9, PUBW); [[-20, 1], [20, 1], [0, 9]].forEach(function (p) { stud(c, p[0], p[1] - 3, 1.8); });
    cyl(c, 0, -25, 31, 33.5, 9, PUBW, PUBL); c.beginPath(); c.ellipse(0, -30.4, 33, 16.5, 0, .03, Math.PI - .03); fs(c, null, OUT, 4.6); fs(c, null, BRASS, 2.8); c.beginPath(); c.ellipse(0, -31.2, 33, 16.5, 0, 1.2, Math.PI - .4); fs(c, null, '#f6dc86', .9);
    for (var i = 0; i < 9; i++) { var a = .2 + i * .343; stud(c, Math.cos(a) * 33, -30.4 + Math.sin(a) * 16.5, 1.1, '#f0cc6a'); }
    c.save(); c.beginPath(); c.ellipse(0, -34, 30, 14.8, 0, 0, TAU); c.clip(); c.fillStyle = '#9c5727'; c.fillRect(-32, -52, 64, 36);
    flat(c, 34, function () { [-18, -9, 0, 9, 18].forEach(function (y, i) { if (i % 2) { c.fillStyle = '#8a4a20'; c.fillRect(-34, y, 68, 9); } line(c, [[-34, y], [34, y]], '#3f1d0c', 1); grain(c, -26, y + 1, 52, 7, 2, '#5d2f12', 30 + i); }); });
    poly(c, [[-24, -52], [-15, -52], [-30, -16], [-39, -16]], 'rgba(255,240,210,.42)', null); poly(c, [[-11, -52], [-8, -52], [-23, -16], [-26, -16]], 'rgba(255,240,210,.42)', null); c.restore(); ell(c, 0, -34, 30, 14.8, null, OUT, 1);
    flat(c, 34, function () { ell(c, 12, -5, 5.4, 5.4, null, 'rgba(50,20,6,.55)', 1.3); ell(c, 16, 0, 5, 5, null, 'rgba(50,20,6,.4)', 1); [[-9, 9, .5], [6, 14, -.3]].forEach(function (p, i) { c.save(); c.translate(p[0], p[1]); c.rotate(p[2]); rr(c, -6, -6, 12, 12, 2.4, i ? '#b3372c' : GREEN, OUT, .9); ell(c, 0, 0, 4.4, 4.4, '#efe4c4', OUT, .6); skull(c, 0, -.6, .34, '#efe4c4'); c.restore(); }); });
  };
  S.table_pirate = function (c) {
    sqShadow(c, .42); corners(.33, function (x, y) { box(c, x - .06, y - .06, x + .06, y + .06, 0, 27, '#7d6040'); var p = P(x, y); [11, 14, 17].forEach(function (z) { rope(c, p[0] - 5.6, p[1] - z + .6, p[0] + 5.6, p[1] - z + .6, 2.4); }); });
    box(c, -.38, -.38, .38, .38, 21, 28, '#6d5136'); planks(c, .45, 28, 34, 5, DRIFT, 3);
    [faceY, faceX].forEach(function (f) { f(c, .39, function () { rope(c, -17, -25, -6, -22.6, 2.6); rope(c, -6, -22.6, 6, -22.6, 2.6); rope(c, 6, -22.6, 17, -25, 2.6); }); f(c, .455, function () { [-17.5, 17.5].forEach(function (x) { rr(c, x - 3.6, -33.6, 7.2, 5.4, .6, GOLD, OUT, .9); ell(c, x, -31, 1, 1, OUT, null); }); }); });
    flat(c, 34, function () {
      c.save(); c.rotate(-.13); poly(c, [[-16, -12], [-6, -13.4], [2, -12], [15, -13], [14, -4], [15.6, 3], [14, 12], [4, 11], [-5, 13], [-15, 11.4], [-14, 2]], '#ecd9a2', OUT, 1.1); poly(c, [[14, -4], [15.6, 3], [14, 12], [4, 11], [9, 5]], '#cfae6c', null);
      blotch(c, -6, -4, 6, 4.4, '#a9bf7a', 4, OUT); blotch(c, 7, 5, 4.6, 3.6, '#a9bf7a', 9, OUT); c.save(); c.setLineDash([2, 1.8]); line(c, [[-9, -5], [-3, 3], [2, -2], [7, 4]], '#8e2a1c', 1.3); c.restore(); line(c, [[5, 2.4], [9, 6.6]], '#c22f2b', 1.9); line(c, [[9, 2.4], [5, 6.6]], '#c22f2b', 1.9); skull(c, 8.5, -8, .3); c.restore();
      [[-17, 14], [-13, 17], [17, -16]].forEach(function (p) { ell(c, p[0], p[1], 2.7, 2.7, '#f2c84a', OUT, .9); ell(c, p[0], p[1], 1.2, 1.2, null, '#a8761a', .7); });
    });
    var d = P(-.24, -.3, 34); poly(c, [[d[0] - 1.6, d[1] - 10], [d[0] + 1.6, d[1] - 10], [d[0] + .3, d[1]]], '#d3dadb', OUT, .9); rod(c, [[d[0] - 4.4, d[1] - 10.4], [d[0] + 4.4, d[1] - 10.4]], GOLD, 1.7); rod(c, [[d[0], d[1] - 11.8], [d[0], d[1] - 17]], '#7c1f1f', 2.2); stud(c, d[0], d[1] - 18.6, 1.7, GOLD);
  };
  var OCT = [[-.43, -.2], [-.2, -.43], [.2, -.43], [.43, -.2], [.43, .2], [.2, .43], [-.2, .43], [-.43, .2]];
  function oct(k) { return OCT.map(function (p) { return [p[0] * k, p[1] * k]; }); }
  S.table_space = function (c) {
    var q = gc || c; shadow(c, 26); ell(q, 0, 0, 24, 12, 'rgba(79,224,234,.32)', null); ell(q, 0, 0, 15, 7.5, 'rgba(190,255,255,.55)', null); poly(q, [[-9, -16], [9, -16], [17, 0], [-17, 0]], 'rgba(110,235,240,.4)', null);
    cyl(c, 0, -13, 9, 14, 4, DARK); ell(c, 0, -13.4, 8, 3.6, '#c9ffff', '#1f98a6', 1); cyl(c, 0, -17, 15, 24, 8, '#aebac0'); for (var i = 0; i < 5; i++) { var a = .45 + i * .56; line(c, [[Math.cos(a) * 15.6, -17.6 + Math.sin(a) * 7.6], [Math.cos(a) * 22, -23.4 + Math.sin(a) * 11]], OUT, 1); }
    prism(c, oct(.98), 23, 27, DARK); prism(c, oct(1.02), 27, 34, WHITE);
    [faceY, faceX].forEach(function (f) { f(c, .439, function () { rr(c, -8, -32.4, 16, 3.6, 1.6, CYAN, OUT, .9); line(c, [[-6, -31.4], [5, -31.4]], '#e9ffff', .9); }); });
    poly(c, oct(.86).map(function (p) { return P(p[0], p[1], 34); }), DARK, OUT, 1); poly(c, oct(.76).map(function (p) { return P(p[0], p[1], 34); }), '#1d5c74', OUT, .9);
    c.save(); path(c, oct(.76).map(function (p) { return P(p[0], p[1], 34); })); c.closePath(); c.clip(); flat(c, 34, function () { [-10, -5, 0, 5, 10].forEach(function (k) { line(c, [[-20, k], [20, k]], 'rgba(79,224,234,.35)', .7); line(c, [[k, -20], [k, 20]], 'rgba(79,224,234,.35)', .7); }); ell(c, 0, 0, 11, 11, null, CYAN, 1.2); ell(c, 0, 0, 5.4, 5.4, null, CYAN, 1); line(c, [[-14, 0], [14, 0]], CYAN, .8); line(c, [[0, -14], [0, 14]], CYAN, .8); [[7, -4], [-5, 8], [-8, -6]].forEach(function (p) { ell(c, p[0], p[1], 1.5, 1.5, '#baf26a', OUT, .6); }); });
    poly(c, [[-22, -54], [-14, -54], [-32, -14], [-40, -14]], 'rgba(255,255,255,.4)', null); poly(c, [[-9, -54], [-6, -54], [-24, -14], [-27, -14]], 'rgba(255,255,255,.4)', null); c.restore();
  };
  D.table_space = function (c, rot, t) { c.save(); c.globalAlpha = .22 + .16 * Math.sin(t * 3); flat(c, 34, function () { ell(c, 0, 0, 4 + (t * 5) % 11, 4 + (t * 5) % 11, null, '#c9ffff', 1.6); }); ell(c, 0, -13.4, 7, 3, '#ffffff', null); c.restore(); };

  /* ---------- chairs ---------- */
  function chairBack(c, id, rot) {
    if (id === 'chair_crate') { lboxes(c, rot, [[-.31, -.27, -.24, -.19, 20, 53, CRATE[1]], [-.3, -.19, -.25, .19, 27, 34, CRATE[0]], [-.3, -.19, -.25, .19, 38, 48, CRATE[2]], [-.31, .19, -.24, .27, 20, 50, CRATE[1]]]); plane(c, rot, rot < 2 ? -.25 : .3, function () { grain(c, -8, -46, 16, 7, 3, '#8f6229', 6); grain(c, -8, -33, 16, 5, 2, '#8f6229', 9);[-7, 7].forEach(function (x) { ell(c, x, -43, .9, .9, OUT, null); ell(c, x, -30.5, .9, .9, OUT, null); }); }); }
    else if (id === 'chair_diner') extrude(c, rot, -.32, -.22, function () { rr(c, -13, -57, 26, 37, 8, null, null); }, '#9aa1a3', function (c, f) { rr(c, -10, -54, 20, 31, 6, '#c22f2b', OUT, 1); c.save(); c.clip(); poly(c, [[2, -23], [11, -46], [11, -20]], '#96201f', null); if (f) { slats(c, -10, -54, 20, 31, 4, '#6f1515'); poly(c, [[-9, -26], [-9, -50], [-7, -53], [-6.4, -50], [-7, -26]], 'rgba(255,255,250,.55)', null); line(c, [[-3, -52], [-3, -44]], 'rgba(255,255,250,.55)', 1.2); } c.restore(); if (!f) { gleam(c, -9, -52, 18, 27, .35); skull(c, 0, -39, .7); } }, '#d3d8d8');
    else if (id === 'chair_bone') plane(c, rot, rot < 2 ? -.26 : .27, function () { bone(c, -10, -20, -11, -50, 4.6); bone(c, 10, -20, 11, -50, 4.6); [-27, -35, -43].forEach(function (y) { rod(c, [[-10, y], [-5, y - 2.6], [0, y - 3], [5, y - 2.6], [10, y]], BONE, 3.2); }); rod(c, [[0, -22], [0, -50]], '#d6c9a4', 3); skull(c, 0, -57, .95); });
    else if (id === 'chair_hippie') { plane(c, rot, rot < 2 ? -.27 : .27, function () { [-8, 8].forEach(function (x) { rod(c, [[x, -14], [x, -34]], '#8a5530', 3.6); }); }); extrude(c, rot, -.33, -.22, function (c) { c.beginPath(); c.arc(0, -47, 19, 0, TAU); c.closePath(); }, '#8a5530', function (c, f) {
      c.save(); c.beginPath(); c.arc(0, -47, 15.6, 0, TAU); c.closePath(); fs(c, '#fff', OUT, 1.2); c.clip(); swirl(c, 0, -47, 17, .1, f ? .26 : -.26); c.restore(); ell(c, 0, -47, 15.6, 15.6, null, OUT, 1.2); if (f) peace(c, 0, -47, 14.4, '#fbf6ea', 2.8); else daisy(c, 0, -47, 11, '#fbf8f0');
      c.beginPath(); c.arc(0, -47, 17.6, 3.3, 4.9); fs(c, null, '#dba468', 1.2);
    }, '#b0703c'); }
    else if (id === 'chair_fiesta') extrude(c, rot, -.33, -.23, function (c) { c.beginPath(); c.moveTo(-14, -14); c.lineTo(-14, -34); c.quadraticCurveTo(-20, -44, -16, -56); c.quadraticCurveTo(-11, -70, 0, -70); c.quadraticCurveTo(11, -70, 16, -56); c.quadraticCurveTo(20, -44, 14, -34); c.lineTo(14, -14); c.closePath(); }, '#1f6f86', function (c, f) {
      if (f) { sugar(c, 0, -48, 1.12); [-24, -18].forEach(function (y, i) { rod(c, [[-11, y], [11, y]], i ? '#f6d23c' : '#e0408a', 2.4); }); } else { panel(c, -10, -58, 20, 38, '#d8588a', 3); daisy(c, 0, -48, 8, '#f2952e', '#d8323c'); daisy(c, 0, -30, 6, '#f6d23c', '#d8323c'); }
      [[-15.4, -44], [15.4, -44], [-8, -65], [8, -65]].forEach(function (p) { ell(c, p[0], p[1], 1.5, 1.5, '#f6d23c', OUT, .8); });
    }, '#2f9ab4');
    else if (id === 'chair_beach') { extrude(c, rot, -.33, -.26, function (c) { rr(c, -13, -64, 26, 50, 3, null, null); }, '#b98a4a', function (c, f) {
      clipRect(c, -10, -61, 20, 46, function () { ['#e8573a', '#fbf6ea', '#38b0b0', '#fbf6ea', '#e8573a'].forEach(function (k, i) { c.fillStyle = k; c.fillRect(-10 + i * 4, -61, 4.2, 46); }); c.fillStyle = 'rgba(60,30,20,.16)'; c.fillRect(3, -61, 8, 46); }); rr(c, -10, -61, 20, 46, .6, null, OUT, 1.2); if (f) { rr(c, -9, -61, 18, 9, 3.4, '#f6d23c', OUT, 1.2); line(c, [[-6, -58], [4, -58]], '#fff3b0', 1.2); skull(c, 0, -40, .62, '#fbf6ea'); } else { line(c, [[-10, -44], [10, -44]], OUT, 1); line(c, [[-10, -28], [10, -28]], OUT, 1); }
      [[-11.6, -20], [11.6, -20], [-11.6, -60], [11.6, -60]].forEach(function (p) { stud(c, p[0], p[1], 1.2); });
    }, '#d9ae6a'); }
    else if (id === 'chair_movie') { plane(c, rot, rot < 2 ? -.27 : .27, function () { [-13, 13].forEach(function (x) { rod(c, [[x, -10], [x, -60]], '#2a2730', 3.6); ell(c, x, -61, 2.6, 2.6, '#e0ab3a', OUT, 1.1); }); }); extrude(c, rot, -.29, -.25, function (c) { c.beginPath(); c.moveTo(-15, -57); c.quadraticCurveTo(0, -54, 15, -57); c.lineTo(15, -37); c.quadraticCurveTo(0, -34, -15, -37); c.closePath(); }, '#7a1424', function (c, f) {
      line(c, [[-13, -54], [0, -51.6], [13, -54]], '#e8687a', 1.2); if (f) star5(c, 0, -45, 7.4, '#f0b93a'); else { text(c, 'DEAD', 0, -48.6, 7.4, '#fbf6ea', OUT, 1.8); text(c, 'RECTOR', 0, -41, 6, '#fbf6ea', OUT, 1.8); } line(c, [[-10.6, -55], [-10.6, -38]], '#6a1020', .9); line(c, [[10.6, -55], [10.6, -38]], '#6a1020', .9);
    }, VELV); }
    else if (id === 'chair_hero') { if (rot > 1) c.save(); extrude(c, rot, -.35, -.22, function (c) { path(c, [[-14, -14], [-15, -50], [-20, -68], [-8, -61], [8, -61], [20, -68], [15, -50], [14, -14]]); c.closePath(); }, '#1f4488', function (c, f) {
      if (f) { rr(c, -10.6, -44, 21.2, 27, 2, '#1f4488', OUT, 1.2); line(c, [[-8.6, -21], [-8.6, -41.6], [6, -41.6]], '#6fa2ea', 1.2); emblem(c, 0, -30.6, .72); poly(c, [[-14, -58], [-7, -56], [0, -53], [7, -56], [14, -58], [11, -47], [4, -47], [0, -50], [-4, -47], [-11, -47]], '#241c2a', OUT, 1.2); [-1, 1].forEach(function (s) { poly(c, [[s * 3, -51.6], [s * 10, -55], [s * 9, -50], [s * 5, -49.4]], '#fff', OUT, .9); }); }
      else { c.beginPath(); c.moveTo(-12, -58); c.quadraticCurveTo(-18, -34, -19, -9); c.quadraticCurveTo(-12, -14, -7, -8); c.quadraticCurveTo(0, -14, 6, -8); c.quadraticCurveTo(13, -14, 19, -9); c.quadraticCurveTo(18, -34, 12, -58); c.quadraticCurveTo(0, -52, -12, -58); c.closePath(); fs(c, HRED, OUT, 1.6); [[-6, -10], [5, 10]].forEach(function (k) { line(c, [[k[0], -50], [k[1], -15]], '#96202c', 1.8); }); line(c, [[-11, -52], [-15, -22]], '#ff8a84', 1.5); emblem(c, 0, -36, .66); }
    }, HBLUE); if (rot > 1) c.restore(); }
    else if (id === 'chair_dojo') extrude(c, rot, -.32, -.24, function (c) { path(c, [[-13, -14], [-13, -58], [-19, -66], [19, -66], [13, -58], [13, -14]]); c.closePath(); }, '#7a1a20', function (c, f) {
      line(c, [[-15, -63.400], [15, -63.4]], '#f08a80', 1.2); rr(c, -13, -60, 26, 3.6, .4, '#e0ab3a', OUT, 1); ell(c, 0, -41, 11, 11, '#e0ab3a', OUT, 1.3); ell(c, 0, -41, 8.8, 8.8, '#f7eed6', OUT, 1.1);
      if (f) { c.save(); c.beginPath(); c.arc(0, -41, 8.4, 0, TAU); c.clip(); ell(c, 2, -39, 5.4, 5.4, '#d8323c', null); line(c, [[-10, -34], [-2, -40], [3, -47]], DWOOD, 1.8); c.restore(); petal5(c, -3, -41, 3.4, '#f6b8c8'); petal5(c, 3, -46, 3, '#f6b8c8'); } else { c.save(); c.translate(0, -41); yinyang(c, 8); c.restore(); }
      [-23, -18].forEach(function (y) { line(c, [[-10, y], [10, y]], '#5a1218', 1.6); });
    }, LACQ);
    else if (id === 'chair_pub') { plane(c, rot, rot < 2 ? -.27 : .27, function () { [-6, 0, 6].forEach(function (x) { rod(c, [[x, -20], [x, -40]], PUBL, 2.4); ell(c, x, -30, 2.1, 2.8, PUBL, OUT, .9); }); [-12, 12].forEach(function (x) { rod(c, [[x, -18], [x, -50]], PUBW, 3.6); stud(c, x, -32, 2.6); }); }); extrude(c, rot, -.32, -.23, function (c) { c.beginPath(); c.moveTo(-15, -37); c.quadraticCurveTo(0, -34, 15, -37); c.lineTo(16, -51); c.quadraticCurveTo(0, -61, -16, -51); c.closePath(); }, '#4d2510', function (c, f) { c.beginPath(); c.moveTo(-12, -39); c.quadraticCurveTo(0, -36.6, 12, -39); c.lineTo(12.6, -49.4); c.quadraticCurveTo(0, -57, -12.6, -49.4); c.closePath(); fs(c, f ? GREEN : PUBW, OUT, 1); if (f) { [[-6, -46], [0, -47], [6, -46]].forEach(function (p) { line(c, [[p[0] - 3, p[1] + 5], p, [p[0] + 3, p[1] + 5]], '#0f3d2a', .8); stud(c, p[0], p[1], 1.2); }); line(c, [[-10, -49], [-4, -52]], '#7fd0a4', 1.4); } else skull(c, 0, -46.6, .56, '#f0cc6a'); }, PUBL); }
    else if (id === 'chair_castle') extrude(c, rot, -.35, -.21, function (c) { path(c, [[-16, -14], [-17, -66], [-9, -66], [-9, -60], [-5, -60], [-5, -72], [5, -72], [5, -60], [9, -60], [9, -66], [17, -66], [16, -14]]); c.closePath(); }, '#77756f', function (c, f) {
      [[-16, -56, 16], [-16, -44, 16], [-16, -32, 16]].forEach(function (l) { line(c, [[l[0], l[1]], [l[2], l[1]]], '#5d5b56', 1); }); [[-13, -50], [13, -50], [-13, -26], [13, -26], [-13, -62], [13, -62]].forEach(function (p) { line(c, [[p[0] - 1, p[1] - 2], [p[0] + 1.6, p[1] - 2]], '#c9c6ba', 1.1); });
      if (f) { rr(c, -10, -56, 20, 38, 1.4, '#7a4a28', OUT, 1.3); slats(c, -10, -56, 20, 38, 3, '#4c2c16'); rr(c, -7.6, -46, 15.2, 26, 2, '#9c2430', OUT, 1.1); line(c, [[-5.6, -23], [-5.6, -43.6], [4, -43.6]], '#e06a6c', 1.3); [[-3, -38], [3, -38], [0, -32], [-3, -26], [3, -26]].forEach(function (p) { stud(c, p[0], p[1], .9, GOLD); }); skull(c, 0, -63, .62); }
      else { crest(c, 0, -42, .95); line(c, [[-3, -66], [3, -66]], '#5d5b56', 1); }
    }, '#a3a096');
    else if (id === 'chair_steam') extrude(c, rot, -.36, -.2, function (c) { archPath(14, 62, 14)(c); }, '#8a4a26', function (c, f) {
      if (f) { archPath(10.6, 57, 18)(c); fs(c, '#4a2a1c', OUT, 1.2); c.save(); c.clip(); poly(c, [[3, -60], [12, -60], [12, -16], [-2, -16]], '#341b12', null); [[-4, -48], [4, -48], [0, -40], [-4, -32], [4, -32], [0, -24]].forEach(function (p) { line(c, [[p[0] - 4, p[1] - 4], p], '#23110b', .9); line(c, [[p[0] + 4, p[1] - 4], p], '#23110b', .9); stud(c, p[0], p[1], 1.1, '#e0ab3a'); }); line(c, [[-8.6, -22], [-8.6, -46], [-5, -53]], '#9a6248', 1.3); c.restore(); }
      else { line(c, [[-14, -46], [14, -46]], '#6b3418', 2.6); line(c, [[-14, -24], [14, -24]], '#6b3418', 2.6); ell(c, 0, -35, 7, 7, '#e0ab3a', OUT, 1.2); ell(c, 0, -35, 5, 5, '#fbfaf2', OUT, .9); line(c, [[0, -35], [2.8, -38]], '#c22f2b', 1.4); line(c, [[-10, -29], [-10, -41]], '#ffc890', 1.4); }
      [[-12, -22], [-12, -32], [-12, -42], [-9.4, -54], [0, -59.6], [9.4, -54], [12, -42], [12, -32], [12, -22]].forEach(function (p) { stud(c, p[0], p[1], 1.1, '#f0cc6a'); });
    }, '#c8703a');
    else if (id === 'chair_pirate') extrude(c, rot, -.33, -.23, function (c) { path(c, [[-15, -14], [-16, -50], [-12, -57], [-9, -54], [-6, -66], [-1, -62], [2, -71], [6, -64], [9, -67], [11, -56], [16, -53], [15, -14]]); c.closePath(); }, '#5e4630', function (c, f) {
      [[-15.4, -8, 0], [-7.8, 0, 1], [0, 7.8, 2], [7.8, 15.4, 3]].forEach(function (b) { c.save(); path(c, [[-15, -14], [-16, -50], [-12, -57], [-9, -54], [-6, -66], [-1, -62], [2, -71], [6, -64], [9, -67], [11, -56], [16, -53], [15, -14]]); c.closePath(); c.clip(); c.fillStyle = DRIFT[b[2]]; c.fillRect(b[0], -74, b[1] - b[0] + .4, 62); grain(c, b[0] + .6, -64, 6.4, 48, 3, '#5e4630', 40 + b[2]); if (b[2]) line(c, [[b[0], -14], [b[0], -72]], OUT, 1); c.restore(); });
      rope(c, -15.5, -24, 15.5, -24, 3); if (f) { line(c, [[-9, -34], [9, -50]], OUT, 4.8); line(c, [[9, -34], [-9, -50]], OUT, 4.8); bone(c, -9, -34, 9, -50, 2.6); bone(c, 9, -34, -9, -50, 2.6); skull(c, 0, -43, .92); rr(c, -8.6, -52, 17.2, 4.6, 1.6, '#b3271f', OUT, 1); [-4, 0, 4].forEach(function (x) { ell(c, x, -49.7, .8, .8, '#f7e8d0', null); }); } else { plank(c, -14, -32, 14, -46, 5.4, '#927450', 8); ell(c, 0, -55, 2.2, 2.2, '#231b17', null); }
    }, '#927450');
    else if (id === 'chair_west') extrude(c, rot, -.33, -.24, function (c) { c.beginPath(); c.moveTo(-14, -16); c.lineTo(-15, -46); c.quadraticCurveTo(-21, -58, -17, -66); c.quadraticCurveTo(-13, -57, 0, -57); c.quadraticCurveTo(13, -57, 17, -66); c.quadraticCurveTo(21, -58, 15, -46); c.lineTo(14, -16); c.closePath(); }, '#5a3018', function (c, f) {
      if (f) { rr(c, -11, -52, 22, 32, 4, '#efe4cc', OUT, 1); c.save(); c.clip(); blotch(c, -7, -45, 7, 6, '#4a2a18', 3); blotch(c, 7, -34, 6, 8, '#4a2a18', 11); blotch(c, -5, -26, 5, 4, '#4a2a18', 7); poly(c, [[11, -52], [11, -20], [2, -20], [8, -32]], 'rgba(60,30,14,.25)', null); c.restore(); [[-11, -50], [11, -50], [-11, -23], [11, -23]].forEach(function (p) { stud(c, p[0], p[1], 1.4); }); }
      else { grain(c, -12, -52, 24, 32, 5, '#35180a', 6); c.beginPath(); c.moveTo(-6.4, -28); c.bezierCurveTo(-13, -50, 13, -50, 6.4, -28); fs(c, null, OUT, 6.4); fs(c, null, '#b9bfc1', 4); [[-7.6, -34], [-6.4, -41], [0, -44.4], [6.4, -41], [7.6, -34]].forEach(function (p) { ell(c, p[0], p[1], .8, .8, OUT, null); }); }
      [-1, 1].forEach(function (s) { poly(c, [[s * 17, -66], [s * 13.6, -59], [s * 18.6, -59]], BONE, OUT, 1); });
    }, '#7d4524');
    else if (id === 'chair_lab') extrude(c, rot, -.34, -.24, function (c) { rr(c, -13, -62, 26, 48, 3, null, null); }, '#6f7c84', function (c, f) {
      if (f) { panel(c, -9.6, -56, 19.2, 36, '#8a4a2a', 2); [-47, -38, -29].forEach(function (y) { line(c, [[-9, y], [9, y]], '#4a2210', 1); }); [-42, -28].forEach(function (y) { rr(c, -13, y, 26, 4, .6, '#4a3324', OUT, 1); rr(c, -3, y - .8, 6, 5.6, .8, BRASS, OUT, .9); }); }
      else { panel(c, -10, -58, 20, 22, '#93a1a9'); poly(c, [[2, -56], [-5, -46], [-.6, -46], [-3, -38], [5, -49], [.6, -49], [4, -56]], '#f0cc4a', OUT, 1); panel(c, -8, -32, 16, 13, '#4b565e'); [-4, 0, 4].forEach(function (x, i) { ell(c, x, -26, 1.6, 1.6, ['#c22f2b', '#f0b52e', '#7ed04a'][i], OUT, .8); }); }
      // metal cap on its arm, with two coils
      line(c, [[0, -60], [0, -68]], OUT, 5); line(c, [[0, -60], [0, -68]], STEEL, 3); c.beginPath(); c.moveTo(-10, -67); c.quadraticCurveTo(-10, -79, 0, -79); c.quadraticCurveTo(10, -79, 10, -67); c.closePath(); fs(c, '#c3cbd0', OUT, 1.3); poly(c, [[4, -77], [9.4, -68], [2, -68]], '#87939b', null); line(c, [[-7, -70], [-4, -76]], '#fff', 1.4); rr(c, -11.6, -69, 23.2, 3.4, 1, BRASS, OUT, 1);
      [-1, 1].forEach(function (s) { rod(c, [[s * 11, -58], [s * 11, -66]], '#b8642a', 3); [-60, -62.6, -65].forEach(function (y) { line(c, [[s * 11 - 2.4, y], [s * 11 + 2.4, y]], OUT, .9); }); stud(c, s * 11, -70, 2.4, '#9fe9ff'); });
    }, '#aab5bb');
    else if (id === 'chair_love') { plane(c, rot, rot < 2 ? -.27 : .27, function () { [-9, 9].forEach(function (x) { rod(c, [[x * .8, -14], [x, -34], [x * 1.3, -44]], '#d9a63a', 3.6); }); }); extrude(c, rot, -.33, -.21, function (c) { heartP(c, 0, -45, 20, 25); }, '#a82850', function (c, f) {
      heartP(c, 0, -45, 15.6, 19.6); fs(c, f ? '#ec5b86' : '#c93a66', OUT, 1); c.save(); c.clip(); heartP(c, 6, -40, 17, 21); fs(c, f ? '#d23f6c' : '#a82850', null); heartP(c, -2.4, -46, 15, 19); fs(c, f ? '#f0688f' : '#cf4470', null); c.restore(); heartP(c, 0, -45, 15.6, 19.6); fs(c, null, OUT, 1);
      if (f) { [[-6, -49], [6, -49], [0, -41]].forEach(function (p) { line(c, [[p[0] - 3, p[1] + 3], p, [p[0] + 3, p[1] + 3]], '#8e1f42', .8); stud(c, p[0], p[1], 1.5, '#f0cc6a'); }); line(c, [[-11.6, -51], [-10, -56], [-6.4, -57.4]], '#ffd3df', 1.8); }
      else { path(c, [[1, -56], [-3, -48], [3, -43], [-2, -36], [0, -30]]); fs(c, null, OUT, 2); [[-1, -50, .3], [1, -39, -.3]].forEach(function (b) { c.save(); c.translate(b[0], b[1]); c.rotate(b[2]); rr(c, -7, -2, 14, 4, 1.8, '#f1cfa4', OUT, .9); rr(c, -2, -1.6, 4, 3.2, .4, '#f8e4c4', null); c.restore(); }); }
    }, '#d84a74'); }
    else if (id === 'chair_spook') extrude(c, rot, -.34, -.24, function (c) { c.beginPath(); c.moveTo(-13, -16); c.lineTo(-14, -42); c.quadraticCurveTo(-23, -43, -22, -48); c.quadraticCurveTo(-16, -49, -11, -52); c.quadraticCurveTo(-6, -66, -4, -77); c.quadraticCurveTo(3, -86, 14, -80); c.quadraticCurveTo(17, -76, 13, -74); c.quadraticCurveTo(7, -76, 6, -71); c.quadraticCurveTo(8, -60, 11, -52); c.quadraticCurveTo(16, -49, 22, -48); c.quadraticCurveTo(23, -43, 14, -42); c.lineTo(13, -16); c.closePath(); }, '#2a1c3c', function (c, f) {
      c.beginPath(); c.moveTo(-11.6, -52); c.quadraticCurveTo(0, -48, 11.6, -52); c.lineTo(10, -58); c.quadraticCurveTo(0, -54.600, -9.4, -58); c.closePath(); fs(c, '#e87a1e', OUT, 1.1); line(c, [[-4.6, -62], [-2.600, -74], [2, -79]], '#8f6cc0', 1.6); line(c, [[2, -68], [6, -66]], '#241634', 1); line(c, [[-20, -46.6], [-13, -48.6]], '#8f6cc0', 1.2);
      if (f) { rr(c, -3.600, -58, 7.2, 6.8, .8, null, OUT, 3.6); rr(c, -3.6, -58, 7.2, 6.8, .8, null, '#f2c84a', 1.8); rr(c, -10, -40, 20, 21, 2.4, '#e87a1e', OUT, 1.1); c.save(); c.clip(); poly(c, [[10, -40], [10, -19], [-6, -19], [6, -28]], '#bf5a10', null); c.restore(); cobweb(c, -10, -40, 15, 0, '#fbe6c8'); stud(c, 5, -25, 1.4, '#6a4694'); }
      else { panel(c, -10, -40, 20, 22, '#3f2b5a'); rod(c, [[-7, -20], [7, -38]], '#9a6a3a', 2.4); poly(c, [[-6, -24.6], [-1.6, -20], [-10, -15.6], [-12, -19]], '#e3b84e', OUT, 1); line(c, [[-6, -22], [-10, -18]], '#9a6f1e', .8); }
    }, '#4d3570');
    else if (id === 'chair_xmas') extrude(c, rot, -.34, -.22, function (c) { c.beginPath(); c.moveTo(-14, -16); c.lineTo(-15, -52); c.quadraticCurveTo(-15, -68, 0, -68); c.quadraticCurveTo(15, -68, 15, -52); c.lineTo(14, -16); c.closePath(); }, '#8c1a1c', function (c, f) {
      if (f) { [-34, -46].forEach(function (y, i) { [-6, 0, 6].forEach(function (x) { if (i || x) stud(c, x, y, 1.2, '#f2c84a'); }); }); poly(c, [[14, -52], [14, -17], [6, -17], [10, -34]], '#96191b', null); line(c, [[-10.4, -26], [-11, -48]], '#f79a8c', 1.6); }
      else { skull(c, 0, -46, .8); rr(c, -9, -57, 18, 3.4, 1.6, '#fbfaf2', OUT, .9); poly(c, [[-7.600, -57], [2, -66], [9, -58]], '#2f8a4a', OUT, 1); ell(c, 10, -57, 2, 2, '#fbfaf2', OUT, .9); poly(c, [[-9, -34], [9, -34], [8, -25], [-8, -25]], '#efe0bc', OUT, 1); text(c, 'NAUGHTY', 0, -29.400, 5, '#96191b', null, 0, 14); }
      fur(c, [[-14.4, -38], [-14.6, -45], [-14.4, -52], [-12.4, -58.6], [-8.4, -63.6], [-3, -66.4], [3, -66.4], [8.4, -63.6], [12.4, -58.6], [14.4, -52], [14.6, -45], [14.4, -38]], 3);
      if (f) bow(c, 0, -62, 1, '#2f8a4a');
    }, '#c4282a');
    else if (id === 'chair_space') extrude(c, rot, -.34, -.22, function (c) { c.beginPath(); c.moveTo(-10, -16); c.lineTo(-16, -30); c.lineTo(-16, -50); c.quadraticCurveTo(-15, -57, -9, -58); c.lineTo(-9, -64); c.quadraticCurveTo(-8, -70, 0, -70); c.quadraticCurveTo(8, -70, 9, -64); c.lineTo(9, -58); c.quadraticCurveTo(15, -57, 16, -50); c.lineTo(16, -30); c.lineTo(10, -16); c.closePath(); }, '#8d9aa2', function (c, f) {
      line(c, [[-13.6, -31], [-13.6, -50]], OUT, 3.6); line(c, [[13.6, -31], [13.6, -50]], OUT, 3.6); line(c, [[-13.6, -31], [-13.6, -50]], CYAN, 2); line(c, [[13.6, -31], [13.6, -50]], CYAN, 2);
      if (f) { rr(c, -10, -55, 20, 34, 4, DARK, OUT, 1); c.save(); c.clip(); poly(c, [[10, -55], [10, -21], [-4, -21], [6, -32]], '#1c2630', null); c.restore(); [-46, -38, -30].forEach(function (y) { line(c, [[-9, y], [9, y]], OUT, 1); line(c, [[-8, y + 1.4], [4, y + 1.4]], '#6c8494', .9); }); rr(c, -6.4, -67.6, 12.8, 8, 2.6, '#2ba7b5', OUT, 1); line(c, [[-4, -65.6], [2, -65.6]], '#c9ffff', 1.2); [-1, 1].forEach(function (s) { rod(c, [[s * 7, -54], [s * 2.4, -28]], '#e2872a', 2.4); }); }
      else { panel(c, -9, -52, 18, 24, '#c3ced3', 2); for (var i = 0; i < 3; i++) line(c, [[-6, -34 - i * 4], [6, -34 - i * 4]], OUT, 1.5); ell(c, 0, -63, 3.4, 3.4, CYAN, OUT, 1); ell(c, -1, -64, 1, 1, '#fff', null); }
    }, WHITE);
    else extrude(c, rot, -.34, -.22, function (c) { c.beginPath(); c.moveTo(-14, -18); c.lineTo(-15.5, -52); c.quadraticCurveTo(-18, -62, -10, -60); c.quadraticCurveTo(-8, -66, -4, -65); c.lineTo(0, -74); c.lineTo(4, -65); c.quadraticCurveTo(8, -66, 10, -60); c.quadraticCurveTo(18, -62, 15.5, -52); c.lineTo(14, -18); c.closePath(); }, '#7d5413', function (c, f) {
      line(c, [[-12.4, -20], [-13.6, -52]], '#f6dc86', 1.2); line(c, [[12, -20], [13.4, -52]], '#8a5f18', 1.4);
      if (f) { rr(c, -10, -53, 20, 34, 5, '#7c1f3a', OUT, 1); c.save(); c.clip(); poly(c, [[10, -53], [10, -19], [-4, -19], [6, -30]], '#54122a', null); c.restore(); [[-5, -46], [5, -46], [0, -38], [-5, -30], [5, -30]].forEach(function (p) { [[-5, -8], [5, -8]].forEach(function (d) { line(c, [p, [p[0] + d[0] * .7, p[1] + d[1] * .7]], '#4a0f24', .8); }); stud(c, p[0], p[1], 1.3); }); line(c, [[-8, -49], [-8, -37]], '#d8788f', 1.4); }
      else { panel(c, -10, -52, 20, 32, '#a87a22', 2); skull(c, 0, -38, .85, '#f0cc6a'); }
      scroll(c, -2, -56, .62, -1, BRASS); scroll(c, 2, -56, .62, 1, BRASS); ell(c, 0, -63, 3, 3.6, '#a8232c', OUT, 1); ell(c, -.8, -64.4, .9, 1, '#fff', null);
    }, BRASS);
  }
  function chairSeat(c, id, rot) {
    if (id === 'chair_crate') { legs(c, .22, .042, 18, CRATE[3]); lboxes(c, rot, [[-.2, -.24, .2, -.2, 7, 10, CRATE[3]], [-.2, .2, .2, .24, 7, 10, CRATE[3]]]); planks(c, .275, 17, 22, 3, CRATE, 2); }
    else if (id === 'chair_diner') { cyl(c, 0, 0, 14, 12, 3, STEEL); cyl(c, 0, -3, 4, 4, 12, '#c3c9ca'); cyl(c, 0, -14, 20, 20, 3, '#b9bfc1'); cyl(c, 0, -17, 19, 18, 5, '#c22f2b', '#d2453e'); c.beginPath(); c.ellipse(0, -22, 13, 6, 0, Math.PI, Math.PI * 1.5); fs(c, null, '#ffd9d2', 1.8); [0, 1.1, 2.1, 3.1, 4.2, 5.2].forEach(function (a) { line(c, [[Math.cos(a) * 4, -22 + Math.sin(a) * 2], [Math.cos(a) * 17, -22 + Math.sin(a) * 8]], '#7d1a1a', .8); }); stud(c, 0, -22, 1.8, '#c3c9ca'); }
    else if (id === 'chair_bone') { [[-.21, -.21], [.21, -.21], [-.21, .21], [.21, .21]].forEach(function (p) { var q = P(p[0], p[1]); bone(c, q[0], q[1] - 3, q[0], q[1] - 17, 4.4); }); box(c, -.27, -.27, .27, .27, 16, 20, '#c9bb92'); box(c, -.25, -.25, .25, .25, 19, 22, '#8c3b2a'); flat(c, 22, function () { grain(c, -10, -10, 20, 20, 5, '#5c2217', 7); line(c, [[-10, 6], [-10, -10], [6, -10]], '#d58c72', 1.2); }); }
    else if (id === 'chair_hippie') { [[-14, 1], [14, 1], [0, -6], [0, 8]].forEach(function (p) { rod(c, [[p[0] * .6, p[1] * .6 - 14], [p[0], p[1]]], '#8a5530', 3.6); }); cyl(c, 0, -13, 19, 19, 6, '#b0703c'); for (var h = 0; h < 13; h++) { var ha = .1 + h * .245; line(c, [[Math.cos(ha) * 19, -14 + Math.sin(ha) * 9.4], [Math.cos(ha) * 19, -8.4 + Math.sin(ha) * 9.4]], OUT, 2.4); line(c, [[Math.cos(ha) * 19, -14 + Math.sin(ha) * 9.4], [Math.cos(ha) * 19, -9 + Math.sin(ha) * 9.4]], DYE[h % 6], 1.3); } c.save(); c.beginPath(); c.ellipse(0, -20, 18.4, 9, 0, 0, TAU); c.closePath(); fs(c, '#fff', OUT, 1.5); c.clip(); c.translate(0, -20); c.scale(1, .5); swirl(c, 0, 0, 20, .4, .26); c.restore(); }
    else if (id === 'chair_fiesta') { legs(c, .23, .04, 17, '#2f9ab4'); lboxes(c, rot, [[-.2, -.25, .2, -.21, 6, 9, '#f6d23c'], [-.2, .21, .2, .25, 6, 9, '#f6d23c']]); box(c, -.28, -.28, .28, .28, 16, 21, '#2f9ab4'); flat(c, 21, function () { serape(c, -11.6, -11.6, 23.2, 23.2, true); rr(c, -11.6, -11.6, 23.2, 23.2, 1, null, OUT, 1.1); }); }
    else if (id === 'chair_beach') { [-.23, .23].forEach(function (v) { var a = w(rot, -.24, v), b = w(rot, .26, v), p = P(a[0], a[1], 0), q = P(b[0], b[1], 0); rod(c, [p, [q[0], q[1] - 19]], '#c99a58', 3.4); rod(c, [q, [p[0], p[1] - 19]], '#d9ae6a', 3.4); }); box(c, -.28, -.28, .28, .28, 17, 20, '#d9ae6a'); (rot % 2 ? function (g, z, fn) { tf(g, -1, .5, -1, -.5, 0, -z, fn); } : flat)(c, 20, function () { ['#e8573a', '#fbf6ea', '#38b0b0', '#fbf6ea', '#e8573a'].forEach(function (k, i) { c.fillStyle = k; c.fillRect(-11.6, -11.6 + i * 4.64, 23.2, 4.7); }); rr(c, -11.6, -11.6, 23.2, 23.2, .6, null, OUT, 1.1); }); }
    else if (id === 'chair_movie') { [-.23, .23].forEach(function (u) { var a = w(rot, u, -.26), b = w(rot, u, .26), p = P(a[0], a[1], 0), q = P(b[0], b[1], 0); rod(c, [p, [q[0], q[1] - 20]], '#2a2730', 3.2); rod(c, [q, [p[0], p[1] - 20]], '#3a3644', 3.2); }); box(c, -.28, -.28, .28, .28, 18, 21, VELV); flat(c, 21, function () { line(c, [[-11, -11], [-11, 11]], '#e8687a', 1.1); star5(c, 0, 0, 6, '#c9354a'); }); }
    else if (id === 'chair_hero') { prism(c, oct(.56), 0, 5, HRED); cyl(c, 0, -5, 6, 6, 8, '#aebac0'); box(c, -.29, -.29, .29, .29, 12, 17, HYEL); box(c, -.27, -.27, .27, .27, 17, 22, HRED); flat(c, 22, function () { rr(c, -10, -10, 20, 20, 2, null, '#ff8a84', 1.3); }); }
    else if (id === 'chair_dojo') { corners(.22, function (x, y) { box(c, x - .045, y - .045, x + .045, y + .045, 0, 13, DWOOD); }); box(c, -.28, -.28, .28, .28, 11, 16, LACQ); [faceY, faceX].forEach(function (f) { f(c, .28, function () { line(c, [[-11, -13.4], [11, -13.4]], '#e0ab3a', 1.4); }); }); box(c, -.25, -.25, .25, .25, 16, 22, '#2f5a6a'); flat(c, 22, function () { petal5(c, 0, 0, 6.4, '#8fc4c9'); }); [[-.25, .25], [.25, .25], [.25, -.25]].forEach(function (p) { var q = P(p[0], p[1], 18); rod(c, [q, [q[0], q[1] + 6]], '#e0ab3a', 1.8); }); }
    else if (id === 'chair_pub') { [[-17, 1], [17, 1], [0, -7], [0, 9]].forEach(function (p) { rod(c, [[p[0] * .55, p[1] * .55 - 17], [p[0], p[1]]], PUBW, 3.6); }); c.beginPath(); c.ellipse(0, -7, 13, 6.4, 0, 0, TAU); fs(c, null, OUT, 4.6); fs(c, null, BRASS, 2.6); c.beginPath(); c.ellipse(0, -7.7, 13, 6.4, 0, .6, 2.2); fs(c, null, '#f6dc86', .8); cyl(c, 0, -13, 15, 19, 5, PUBW); cyl(c, 0, -17.4, 19, 18, 5, GREEN, '#2b8a60'); for (var i = 0; i < 8; i++) { var a = .15 + i * .406; stud(c, Math.cos(a) * 19, -18.4 + Math.sin(a) * 9.4, 1.2, '#f0cc6a'); } [0, 1.05, 2.1, 3.14, 4.2, 5.24].forEach(function (a) { line(c, [[Math.cos(a) * 3, -22.4 + Math.sin(a) * 1.5], [Math.cos(a) * 14, -22.4 + Math.sin(a) * 6.6]], '#0f3d2a', .8); }); c.beginPath(); c.ellipse(0, -22.4, 13, 6, 0, Math.PI, Math.PI * 1.5); fs(c, null, '#9fe6bf', 1.6); stud(c, 0, -22.4, 1.8); }
    else if (id === 'chair_castle') { box(c, -.31, -.31, .31, .31, 0, 6, '#87847b'); box(c, -.26, -.26, .26, .26, 6, 14, STONE); [faceY, faceX].forEach(function (f) { f(c, .26, function () { line(c, [[-12, -10], [12, -10]], '#5d5b56', .9); line(c, [[-3, -14], [-3, -10]], '#5d5b56', .9); line(c, [[5, -10], [5, -6]], '#5d5b56', .9); }); }); box(c, -.31, -.31, .31, .31, 14, 19, '#7a4a28'); [faceY, faceX].forEach(function (f) { f(c, .31, function () { [-10, 10].forEach(function (x) { rr(c, x - 2, -19, 4, 5, .4, IRON, OUT, .9); }); }); }); box(c, -.26, -.26, .26, .26, 18, 22, '#9c2430'); flat(c, 22, function () { rr(c, -9.6, -9.6, 19.2, 19.2, 2, null, GOLD, 1.1); line(c, [[-7, 4], [-7, -7], [4, -7]], '#e06a6c', 1.2); }); }
    else if (id === 'chair_steam') { cyl(c, 0, 1, 17, 15, 4, '#4a4038'); cyl(c, 0, -3, 6, 6, 9, '#b8772e'); [[-12, 3], [12, 3]].forEach(function (p) { rod(c, [[p[0], p[1] - 1], [p[0], -10]], '#c8703a', 3.4); stud(c, p[0], -6, 2.4, '#e0ab3a'); }); cyl(c, 0, -10, 18, 19, 6, '#c8703a'); [.5, 1.05, 1.57, 2.1, 2.64].forEach(function (a) { stud(c, Math.cos(a) * 18.6, -13 + Math.sin(a) * 9.2, 1.1, '#f0cc6a'); }); cyl(c, 0, -16, 18, 17, 6, '#5a3222', '#7a4630'); c.beginPath(); c.ellipse(0, -22, 11, 5, 0, Math.PI, Math.PI * 1.5); fs(c, null, '#c08a6a', 1.6); stud(c, 0, -22, 1.4, '#e0ab3a'); }
    else if (id === 'chair_pirate') { cyl(c, 0, 0, 15, 19, 9, '#927450'); cyl(c, 0, -9, 19, 17, 9, '#a88a63'); [-13, -6.5, 0, 6.5, 13].forEach(function (x) { line(c, [[x * .85, 7.6 - Math.abs(x) * .28], [x * 1.1, -2 - Math.abs(x) * .26], [x, -10.6 - Math.abs(x) * .26]], '#4c3722', 1); }); [[0, -2, 16], [0, -14.4, 18]].forEach(function (h) { c.beginPath(); c.ellipse(h[0], h[1], h[2], h[2] / 2, 0, .02, Math.PI - .02); fs(c, null, OUT, 4.4); fs(c, null, '#6a6a6c', 2.6); [.6, 1.57, 2.5].forEach(function (a) { stud(c, Math.cos(a) * h[2], h[1] + Math.sin(a) * h[2] / 2, 1, '#b9bfc1'); }); }); cyl(c, 0, -18, 16, 15, 4, '#a32a22', '#c23a2e'); c.beginPath(); c.ellipse(0, -21, 15.4, 7.6, 0, .1, Math.PI - .1); fs(c, null, GOLD, 1.3); c.beginPath(); c.ellipse(0, -22, 11, 5, 0, Math.PI, Math.PI * 1.5); fs(c, null, '#ffc3b4', 1.5); }
    else if (id === 'chair_west') { [[-15, 1], [15, 1], [0, -6], [0, 9]].forEach(function (p) { rod(c, [[p[0] * .5, p[1] * .5 - 14], [p[0], p[1]]], '#7d4524', 4); }); rod(c, [[-11, -5], [0, 1], [11, -5]], '#5a3018', 2.4); c.beginPath(); c.moveTo(-19, -18); c.quadraticCurveTo(-21, -8, -15, -5); c.quadraticCurveTo(-8, -3, -7, -10); c.lineTo(7, -8); c.quadraticCurveTo(9, 0, 15, -4); c.quadraticCurveTo(21, -8, 19, -18); c.closePath(); fs(c, '#8a4a24', OUT, 1.3); [-13.4, 13.4].forEach(function (x) { stud(c, x, -9, 2, '#d8a23a'); }); cyl(c, 0, -15, 19, 18, 6, '#a35a2c', '#bd6e38'); c.beginPath(); c.ellipse(0, -21, 14.6, 7, 0, 0, TAU); c.setLineDash([2.4, 1.8]); fs(c, null, '#f0d29a', 1); c.setLineDash([]); c.beginPath(); c.ellipse(0, -22, 11, 5, 0, Math.PI, Math.PI * 1.5); fs(c, null, '#f3c79a', 1.6); }
    else if (id === 'chair_lab') { box(c, -.29, -.29, .29, .29, 0, 5, '#4b565e'); box(c, -.25, -.25, .25, .25, 5, 17, '#87939b'); [faceY, faceX].forEach(function (f, i) { f(c, .25, function () { if (i) { [-6, 0, 6].forEach(function (x) { line(c, [[x, -14.6], [x, -7]], OUT, 1.6); }); } else { ell(c, 0, -10.6, 4, 4, '#fbfaf2', OUT, 1); line(c, [[0, -10.6], [2.4, -13]], '#c22f2b', 1.2); } }); }); box(c, -.28, -.28, .28, .28, 16, 22, '#8a4a2a'); flat(c, 22, function () { line(c, [[-10, 9], [-10, -10], [9, -10]], '#cf8a5c', 1.3); [-4, 4].forEach(function (k) { line(c, [[-12, k], [12, k]], '#4a2210', .9); }); rr(c, -13.400, -2, 26.8, 4, .4, '#4a3324', OUT, .9); rr(c, -2.6, -3, 5.2, 6, .8, BRASS, OUT, .8); }); }
    else if (id === 'chair_love') { cabrioles(c, .24, 13, '#d9a63a', '#f0cc6a'); cyl(c, 0, -11, 19, 20, 5, '#d9a63a'); for (var i = 0; i < 9; i++) { var a = .2 + i * .343; ell(c, Math.cos(a) * 19.6, -11.4 + Math.sin(a) * 9.8, 2.6, 3, '#fbeef0', OUT, .9); } cyl(c, 0, -16, 20, 18.6, 6, '#e04a78', '#f0688f'); heartP(c, 0, -21.6, 9, 4.8); fs(c, '#d23f6c', '#8e1f42', 1); c.beginPath(); c.ellipse(0, -22, 14.6, 6.8, 0, Math.PI, Math.PI * 1.45); fs(c, null, '#ffd3df', 1.6); }
    else if (id === 'chair_spook') { corners(.23, function (x, y) { var p = P(x, y); rod(c, [[p[0] * .8, p[1] * .8 - 16], [p[0] * 1.02, p[1] * 1.02 - 7], [p[0], p[1]]], '#4d3570', 3.8); poly(c, [[p[0] - 3, p[1] - 1], [p[0] + 3, p[1] - 1], [p[0] + 5, p[1] + 2.4], [p[0] - 3, p[1] + 2.4]], '#e87a1e', OUT, 1); }); box(c, -.28, -.28, .28, .28, 13, 17, '#3b2856'); [faceY, faceX].forEach(function (f) { f(c, .28, function () { for (var i = -2; i < 3; i++) poly(c, [[i * 5.2 - 2.6, -14], [i * 5.2 + 2.6, -14], [i * 5.2, -8.4]], i % 2 ? '#e87a1e' : '#3b2856', OUT, .9); }); }); box(c, -.27, -.27, .27, .27, 16, 22, '#e87a1e'); flat(c, 22, function () { cobweb(c, -12, -12, 20, 0, '#fbe6c8'); stud(c, 6, 6, 1.5, '#6a4694'); }); }
    else if (id === 'chair_xmas') { corners(.23, function (x, y) { var p = P(x, y); cane(c, [[p[0], p[1] - 14], [p[0], p[1]]], 5); }); box(c, -.28, -.28, .28, .28, 11, 17, '#2f8a4a'); box(c, -.27, -.27, .27, .27, 16, 22, '#c4282a'); [faceY, faceX].forEach(function (f) { f(c, .28, function () { fur(c, [[-12, -15.6], [-7.4, -15], [-2.5, -15.6], [2.5, -15], [7.4, -15.6], [12, -15]], 2.8); }); }); flat(c, 22, function () { line(c, [[-10, 9], [-10, -10], [9, -10]], '#f79a8c', 1.4); stud(c, 0, 0, 1.6, '#f2c84a'); [[-8, -8], [8, -8], [-8, 8], [8, 8]].forEach(function (p) { line(c, [[p[0] * .3, p[1] * .3], p], '#8c1a1c', .9); }); }); }
    else if (id === 'chair_space') { cyl(c, 0, 1, 16, 12, 4, DARK); c.beginPath(); c.ellipse(0, 0, 14.4, 7, 0, .1, Math.PI - .1); fs(c, null, CYAN, 1.5); cyl(c, 0, -3, 5, 5, 9, '#aebac0'); [-7, -10].forEach(function (y) { c.beginPath(); c.ellipse(0, y, 5, 2.2, 0, 0, Math.PI); fs(c, null, OUT, .9); }); prism(c, [[-.18, -.28], [.18, -.28], [.28, -.18], [.28, .18], [.18, .28], [-.18, .28], [-.28, .18], [-.28, -.18]], 12, 18, WHITE); box(c, -.23, -.23, .23, .23, 17, 22, DARK); flat(c, 22, function () { line(c, [[-10, 0], [10, 0]], OUT, 1); line(c, [[-9, 9], [-9, -9], [8, -9]], '#7f98a8', 1.2); rr(c, -3, -3, 6, 6, 1, '#e2872a', OUT, .9); }); [faceY, faceX].forEach(function (f) { f(c, .28, function () { rr(c, -5, -16.4, 10, 2.8, 1.2, CYAN, OUT, .8); }); }); }
    else { cabrioles(c, .24, 13, BRASS, '#f0cc6a'); box(c, -.28, -.28, .28, .28, 10, 17, BRASS); front(c, rot, .28, function () { scroll(c, -1, -12, .5, -1, '#f0cc6a'); scroll(c, 1, -12, .5, 1, '#f0cc6a'); }); side(c, rot, .28, function () { for (var i = -2; i < 3; i++) stud(c, i * 5, -13.4, 1.3, '#f0cc6a'); }); box(c, -.27, -.27, .27, .27, 16, 22, '#8c2443'); flat(c, 22, function () { line(c, [[-10, 9], [-10, -10], [9, -10]], '#d8788f', 1.4); stud(c, 0, 0, 1.4); [[-8, -8], [8, -8], [-8, 8], [8, 8]].forEach(function (p) { line(c, [[p[0] * .25, p[1] * .25], p], '#54122a', .9); }); }); }
  }
  ['chair_hippie', 'chair_fiesta', 'chair_beach', 'chair_movie', 'chair_hero', 'chair_dojo', 'chair_castle', 'chair_steam', 'chair_crate', 'chair_diner', 'chair_bone', 'chair_throne', 'chair_pub', 'chair_pirate', 'chair_space', 'chair_west', 'chair_lab', 'chair_love', 'chair_spook', 'chair_xmas'].forEach(function (id) {
    S[id] = function (c, rot) { shadow(c, 24); if (rot < 2) { chairBack(c, id, rot); chairSeat(c, id, rot); } else { chairSeat(c, id, rot); chairBack(c, id, rot); } };
  });

  /* ---------- stoves ---------- */
  function vents(c, col) { panel(c, -14, -34, 28, 20, col); for (var i = 0; i < 4; i++) { line(c, [[-10, -30 + i * 4], [10, -30 + i * 4]], OUT, 1.8); line(c, [[-10, -28.7 + i * 4], [10, -28.7 + i * 4]], shade(col, .4), .7); } }
  function handle(c, x0, x1, y, col) { [x0 + 2, x1 - 2].forEach(function (x) { rod(c, [[x, y], [x, y + 2.6]], col, 1.6); }); rod(c, [[x0, y], [x1, y]], col, 2.4); }
  // parts that stand up behind the cooktop; from behind they must be redrawn over the pot
  var HOOD = {
    stove_rusty: function (c, rot) {
      lbox(c, rot, -.44, -.42, -.37, .42, 44, 50, '#6d6961'); lbox(c, rot, -.41, -.11, -.25, .11, 44, 68, '#6d6961'); lbox(c, rot, -.43, -.13, -.23, .13, 56, 59, '#827e74'); lbox(c, rot, -.45, -.15, -.21, .15, 67, 76, '#7a766c');
      var q = [[-.41, -.1], [-.25, -.1], [-.25, .1], [-.41, .1]].map(function (p) { var a = w(rot, p[0], p[1]); return P(a[0], a[1], 76); }); poly(c, q, OUT, OUT, .8); q = P(w(rot, -.33, 0)[0], w(rot, -.33, 0)[1], 0); blotch(c, q[0] + 4, q[1] - 60, 2.6, 5, '#a5612c', 3); line(c, [[q[0] - 5, q[1] - 70], [q[0] - 5, q[1] - 66]], '#c9c5b8', 1.2);
    },
    stove_gas: function (c, rot) { lbox(c, rot, -.45, -.44, -.37, .44, 44, 57, '#e6e3d6'); plane(c, rot, rot < 2 ? -.37 : .45, function (c) { if (rot > 1) { gleam(c, -20, -56, 40, 11, .5); return; } line(c, [[-19, -47], [19, -47]], '#2f8583', 1.6); ell(c, 0, -52, 3.8, 3.8, '#fbfaf2', OUT, 1); line(c, [[0, -54.4], [0, -52], [1.8, -51]], OUT, .8); }); },
    stove_inferno: function (c, rot) {
      extrude(c, rot, -.46, -.39, function (c) { c.beginPath(); c.moveTo(-21, -43); c.lineTo(-21, -57); c.quadraticCurveTo(-20, -64, -13, -62); c.quadraticCurveTo(-10, -76, 0, -77); c.quadraticCurveTo(10, -76, 13, -62); c.quadraticCurveTo(20, -64, 21, -57); c.lineTo(21, -43); c.closePath(); }, '#7d5413', function (c, f) {
        c.beginPath(); c.moveTo(-18, -44); c.lineTo(-18, -56); c.quadraticCurveTo(-16, -60, -11, -58); c.quadraticCurveTo(-8, -73, 0, -74); c.quadraticCurveTo(8, -73, 11, -58); c.quadraticCurveTo(16, -60, 18, -56); c.lineTo(18, -44); c.closePath(); fs(c, '#33302d', OUT, 1); line(c, [[-15, -46], [-15, -55]], '#8a857c', 1.2);
        if (f) { scroll(c, -5, -50, .8, -1, BRASS); scroll(c, 5, -50, .8, 1, BRASS); } else for (var i = 0; i < 3; i++) line(c, [[-12, -48 - i * 4], [12, -48 - i * 4]], OUT, 1.8);
        skull(c, 0, -64, .74, '#f0cc6a');
      }, BRASS);
    }
  };
  S.stove_rusty = function (c, rot) {
    sqShadow(c, .45); legs(c, .37, .055, 4, '#3b3834'); box(c, -.42, -.42, .42, .42, 3, 40, '#7d796f'); box(c, -.45, -.45, .45, .45, 39, 44, '#918d82');
    flat(c, 44, function () { for (var i = 0; i < 5; i++) { var y = -14 + i * 7; line(c, [[-12, y], [16, y]], OUT, 4.4); line(c, [[-12, y], [16, y]], '#b3200f', 2.6); line(c, [[-11, y - .3], [15, y - .3]], '#ff8a2a', 1.1); } blotch(c, -17, 13, 4, 5, '#a5612c', 4); blotch(c, 18, -16, 3, 4, '#5d5a30', 14); });
    front(c, rot, .42, function () {
      [-14, -5, 4].forEach(function (x) { ell(c, x, -36, 2.4, 2.4, '#33302d', OUT, .9); line(c, [[x - 1, -37.4], [x + .4, -36]], '#c9c5b8', .9); }); ell(c, 13.5, -36, 2.8, 2.8, '#e6dcb8', OUT, .9); line(c, [[13.5, -36], [15, -37.4]], '#a8232c', .9);
      panel(c, -17, -32, 34, 26, '#a9ad86'); [[13, -28, 5, 3], [-13, -9, 6, 4], [4, -8, 5, 2.4]].forEach(function (b, i) { blotch(c, b[0], b[1], b[2], b[3], '#8a4a20', 20 + i, OUT); blotch(c, b[0], b[1], b[2] * .5, b[3] * .5, '#c4762f', 30 + i); });
      rr(c, -10, -22, 20, 11, 1, '#231b17', OUT, 1); for (var i = 0; i < 4; i++) { line(c, [[-6 + i * 4.2, -20], [-6 + i * 4.2, -13]], '#d8401a', 2.2); line(c, [[-6 + i * 4.2, -19.6], [-6 + i * 4.2, -14]], '#ffb03a', .8); } handle(c, -11, 11, -27, '#b9b5a8'); gleam(c, -16, -31, 14, 24, .2);
      [-27, -12].forEach(function (y) { rr(c, -19.4, y, 5, 3.6, .6, '#5b5850', OUT, .8); }); grime(c, -20, 20, -3, 8, 6, 'rgba(66,58,24,.7)');
    });
    back(c, rot, .42, function () { vents(c, '#6d6961'); grime(c, -20, 20, -3, 10, 8, 'rgba(66,58,24,.7)'); });
    side(c, rot, .42, function () { panel(c, -16, -35, 32, 28, '#746f65'); blotch(c, -8, -27, 6, 5, '#a5612c', 5); blotch(c, -7, -26, 3, 2.6, '#6b3517', 7); blotch(c, 10, -13, 5, 4, '#a5612c', 9); line(c, [[10, -34], [7, -28], [11, -23]], OUT, 1); hatch(c, 0, -32, 4, 2.6, 5); grime(c, -20, 20, -3, 12, 12, 'rgba(66,58,24,.7)'); });
    HOOD.stove_rusty(c, rot);
  };
  S.stove_gas = function (c, rot) {
    sqShadow(c, .45); box(c, -.38, -.38, .38, .38, 0, 5, '#33302d'); box(c, -.42, -.42, .42, .42, 4, 40, '#e6e3d6'); box(c, -.45, -.45, .45, .45, 39, 44, '#b9bfc1');
    flat(c, 44, function () { rr(c, -18, -18, 37, 37, 2, '#3a3734', OUT, 1); line(c, [[-16, 16], [-16, -16], [16, -16]], '#7a766e', .9); [[-8, -8], [10, -8], [-8, 10], [10, 10]].forEach(function (p) { ell(c, p[0], p[1], 5.4, 5.4, '#1d1a18', '#8a857c', 1); ell(c, p[0], p[1], 2.6, 2.6, '#c9962e', OUT, .8); [0, 1, 2, 3].forEach(function (k) { var a = k * Math.PI / 2 + .785; line(c, [[p[0] + Math.cos(a) * 3, p[1] + Math.sin(a) * 3], [p[0] + Math.cos(a) * 8, p[1] + Math.sin(a) * 8]], '#8f8b82', 1.5); }); }); });
    front(c, rot, .42, function () {
      for (var i = 0; i < 4; i++) { ell(c, -13.5 + i * 9, -35.6, 2.9, 2.9, '#c22f2b', OUT, .9); line(c, [[-13.5 + i * 9, -37.6], [-13.5 + i * 9, -35]], '#fff', 1); }
      panel(c, -17, -31, 34, 21, '#36918e', 1.5); rr(c, -11, -23.4, 22, 11, 1.6, '#22302f', OUT, 1); gleam(c, -11, -23.4, 22, 11, .55); for (i = 0; i < 3; i++) line(c, [[-10, -15 - i * 3], [10, -15 - i * 3]], 'rgba(190,200,195,.35)', .7); handle(c, -13, 13, -27.6, '#d3d8d8'); panel(c, -17, -9, 34, 4.6, '#36918e');
    });
    back(c, rot, .42, function () { vents(c, '#c2bfb0'); rod(c, [[15, -5], [15, -20]], BRASS, 2); });
    side(c, rot, .42, function () { rr(c, -16, -35, 32, 27, 3, null, '#a19d8d', 1); line(c, [[-15, -10], [-15, -34], [15, -34]], '#fffef6', 1); gleam(c, -15, -34, 30, 25, .65); });
    HOOD.stove_gas(c, rot);
  };
  S.stove_cauldron = function (c) {
    var i, a; shadow(c, 37); for (i = 0; i < 9; i++) { a = Math.PI + i / 8 * Math.PI; ell(c, Math.cos(a) * 30, Math.sin(a) * 14 - 3, 7, 5, '#7e7c73'); }
    ell(c, 0, -2, 25, 11, '#2b2420', null); rod(c, [[-18, 0], [14, -8]], '#7a4a26', 6); rod(c, [[18, 0], [-14, -8]], '#8f5a2f', 6); [[-18, 0], [18, 0]].forEach(function (p) { ell(c, p[0], p[1], 3, 3.4, '#d9ad68', OUT, .9); ell(c, p[0], p[1], 1.3, 1.5, null, '#8f5a2f', .8); });
    rod(c, [[-20, -12], [-25, -1]], IRON, 4.4); rod(c, [[20, -12], [25, -1]], '#2f2c29', 4.4);
    c.beginPath(); c.moveTo(-25, -42); c.bezierCurveTo(-40, -22, -28, -5, 0, -5); c.bezierCurveTo(28, -5, 40, -22, 25, -42); c.closePath(); fs(c, cel(c, -34, 34, IRON)); c.save(); c.clip(); c.beginPath(); c.moveTo(-36, -14); c.quadraticCurveTo(0, -2, 36, -20); c.lineTo(36, 0); c.lineTo(-36, 0); fs(c, 'rgba(15,10,8,.45)', null); for (i = 0; i < 6; i++) line(c, [[18 + i * 2.6, -22 + i], [13 + i * 2.6, -12 + i]], OUT, .8); c.restore();
    [-1, 1].forEach(function (s) { ell(c, s * 31, -30, 3.6, 5.4, null, OUT, 3.6); ell(c, s * 31, -30, 3.6, 5.4, null, '#8a857c', 1.6); });
    ell(c, 0, -43, 30, 14, '#5f5b55'); c.beginPath(); c.ellipse(0, -43, 28.4, 12.8, 0, Math.PI * .62, Math.PI * 1.3); fs(c, null, '#a9a498', 1.4); goo(c, 0, -44, 25, 11, SLIME); drip(c, 17, -36, 14, 3.8, SLIME); drip(c, -14, -33, 9, 3, SLIME); skull(c, 2, -19, .95, '#8a857c'); [-20, 22].forEach(function (x) { stud(c, x, -24, 1.7, '#8a857c'); });
    for (i = 0; i < 8; i++) { a = i / 7 * Math.PI; var x = Math.cos(a) * 31, y = Math.sin(a) * 14; ell(c, x, y, 7, 5.4, i % 2 ? '#8b8980' : '#a3a196'); line(c, [[x - 4, y - 2], [x, y - 3.6]], '#d5d3c6', 1.1); line(c, [[x + 1, y + 3], [x + 5, y + 1]], '#5d5b54', 1.2); }
  };
  function grate(c) { // ornamental iron rosette over live coals, in cooktop space
    ell(c, 0, 0, 16.6, 16.6, BRASS, OUT, 1); ell(c, 0, 0, 14.6, 14.6, '#7d160a', OUT, 1); blotch(c, 0, 0, 13, 13, '#dc3d14', 3); blotch(c, 1, 1, 7.6, 7.6, '#ffb02e', 8); blotch(c, 1, 1, 3, 3, '#fff0a0', 9);
    for (var i = 0; i < 8; i++) { var a = i * TAU / 8, x = Math.cos(a), y = Math.sin(a); line(c, [[x * 3, y * 3], [x * 14.4, y * 14.4]], OUT, 1.7); ell(c, Math.cos(a + .39) * 10.6, Math.sin(a + .39) * 10.6, 2.9, 2.9, null, OUT, 1.6); } ell(c, 0, 0, 6.2, 6.2, null, OUT, 1.6); ell(c, 0, 0, 2.8, 2.8, '#33302d', OUT, 1); ell(c, 0, 0, 16.6, 16.6, null, '#f6dc86', .7);
  }
  S.stove_inferno = function (c, rot) {
    sqShadow(c, .45); cabrioles(c, .38, 12, BRASS, '#f0cc6a'); box(c, -.44, -.44, .44, .44, 7, 11, BRASS); box(c, -.42, -.42, .42, .42, 11, 38, '#3a3734'); box(c, -.46, -.46, .46, .46, 37, 41, BRASS); box(c, -.43, -.43, .43, .43, 41, 44, '#4a4743');
    flat(c, 44, function () { line(c, [[-18.6, 18], [-18.6, -18.6], [18, -18.6]], '#8a857c', .9); grate(c); }); corners(.41, function (x, y) { if (x === y && x < 0) return; var q = P(x, y, 43); ell(c, q[0], q[1] - 1, 3, 1.8, BRASS); ell(c, q[0], q[1] - 4.4, 2.3, 2.9, '#e3b64a'); ell(c, q[0] - .7, q[1] - 5.6, .7, .9, '#fffbe0', null); });
    front(c, rot, .42, function () {
      c.beginPath(); c.moveTo(-13.6, -12.4); c.lineTo(-13.6, -26.4); c.quadraticCurveTo(-12, -33, 0, -34); c.quadraticCurveTo(12, -33, 13.6, -26.4); c.lineTo(13.6, -12.4); c.closePath(); fs(c, BRASS, OUT, 1);
      c.beginPath(); c.moveTo(-11.6, -14); c.lineTo(-11.6, -25.6); c.quadraticCurveTo(-10, -31, 0, -32); c.quadraticCurveTo(10, -31, 11.6, -25.6); c.lineTo(11.6, -14); c.closePath(); fs(c, '#8e1c0b', OUT, 1); c.save(); c.clip(); [-9, -3, 3, 9].forEach(function (x, i) { c.beginPath(); c.moveTo(x - 4, -13); c.quadraticCurveTo(x - 4, -20, x + 1, -28 + (i % 2) * 5); c.quadraticCurveTo(x + 4, -19, x + 4, -13); fs(c, '#f0641c', null); c.beginPath(); c.moveTo(x - 2, -13); c.quadraticCurveTo(x - 1, -17, x, -21 + (i % 2) * 3); c.quadraticCurveTo(x + 2, -17, x + 2, -13); fs(c, '#ffd24a', null); }); c.restore();
      [-8, -4, 4, 8].forEach(function (x) { line(c, [[x, -31 + Math.abs(x) * .25], [x, -13]], OUT, 1.8); }); skull(c, 0, -21, .74, '#f0cc6a'); [-18.4, 18.4].forEach(function (x) { stud(c, x, -34, 1.2); stud(c, x, -14, 1.2); });
    });
    back(c, rot, .42, function () { vents(c, '#33302d'); });
    side(c, rot, .42, function () { rr(c, -16, -34, 32, 21, 2, '#33302d', BRASS, 1.2); gleam(c, -15, -33, 30, 19, .16); scroll(c, -2, -21, .78, -1, BRASS); scroll(c, 2, -21, .78, 1, BRASS); stud(c, 0, -21.6, 2.8); });
    HOOD.stove_inferno(c, rot);
  };
  // chunky cookware standing on the cooktop. s: side the long handle points to (away from the hood), grip: handle colour, or none for a pot with two ears
  function cookware(c, s, r, h, col, food, grip) {
    var z = -48, y = z - h, x = r * .8, k = shade(col, .45);
    if (grip) {
      line(c, [[s * x, y + 3], [s * (r + 17), y - 8]], OUT, 10); line(c, [[s * x, y + 3], [s * (r + 5), y - 1.6]], col, 5); line(c, [[s * (r + 6), y - 2], [s * (r + 17), y - 8]], grip, 6);
      line(c, [[s * (r + 7), y - 4], [s * (r + 15), y - 8.4]], shade(grip, .5), 1.4); ell(c, s * (r + 17), y - 8, 1.4, 1.4, OUT, null);
    } else [-1, 1].forEach(function (q) { ell(c, q * (r + 2), y + 7, 5, 4.4, null, OUT, 6.4); ell(c, q * (r + 2), y + 7, 5, 4.4, null, k, 2.6); });
    c.beginPath(); c.moveTo(-r, y); c.lineTo(-x, z); c.ellipse(0, z, x, x / 2, 0, Math.PI, 0, true); c.lineTo(r, y); c.ellipse(0, y, r, r / 2, 0, 0, Math.PI, true); c.closePath(); fs(c, null, OUT, 5);
    cyl(c, 0, z, x, r, h, col, k); ell(c, 0, y + .6, r - 3, r / 2 - 1.7, shade(col, -.55), OUT, 1.2); goo(c, 0, y + 1.6, r - 5, r / 2 - 3.2, food);
  }
  function stoveDyn(id, fa, fb, r, h, pot, food, bub, grip) {
    return function (c, rot, t, st) {
      if (!st || !(st.active || st.paused)) return;
      var on = st.active, y = -48 - h; // a paused pot stays on the stove with the fire out
      if (on && id !== 'stove_gas') front(c, rot, .42, function () { c.save(); c.globalAlpha = .28 + .2 * Math.sin(t * 13); rr(c, -10, -22, 20, 10, 2, fb, null); c.restore(); });
      if (on) [-18, -7, 7, 18].forEach(function (x, i) { flame(c, x, i % 3 ? -34 : -37, .75, t + i, fa, fb); });
      cookware(c, rot % 3 ? -1 : 1, r, h, pot, food, grip);
      if (on) { bubbles(c, 0, y, r - 6, t, bub, 6); steam(c, 0, y - 5, t); }
      if (rot > 1) { LW = 1.4; HOOD[id](c, rot); LW = 1.8; }
    };
  }
  D.stove_rusty = stoveDyn('stove_rusty', '#e8601c', '#ffd84a', 23, 8, '#57534d', '#a5562a', '#d8874a', '#9a5f30');
  D.stove_gas = stoveDyn('stove_gas', '#3a86c9', '#c9eef8', 20, 16, '#c22f2b', '#d9962e', '#f6d27a');
  D.stove_inferno = stoveDyn('stove_inferno', '#d8361a', '#ffd24a', 24, 11, '#c07434', '#a8242c', '#e8765a', '#4a4743');
  D.stove_cauldron = function (c, rot, t, st) { if (!st || !st.active) { bubbles(c, 0, -44, 20, t * .4, '#a4dc62', 2); return; } [-24, -13, 0, 13, 24].forEach(function (x, i) { flame(c, x, 4 - Math.abs(x) * .2, 1, t + i * .7); }); bubbles(c, 0, -45, 22, t * 1.4, '#c4ee8a', 7); steam(c, 0, -52, t, '#dcf0c0'); };

  /* ---------- counters ---------- */
  S.counter_wood = function (c, rot) {
    sqShadow(c, .46); box(c, -.42, -.42, .42, .42, 0, 37, '#a87538'); planks(c, .47, 36, 42, 5, CRATE, 9);
    function boards(c, cut) { slats(c, -20, -36, 40, 36, 5); for (var i = 0; i < 5; i++) grain(c, -19.4 + i * 8, -34, 7, 32, 2, '#6b4519', cut + i); }
    front(c, rot, .42, function () { [-10, 10].forEach(function (x, i) { panel(c, x - 8.4, -34, 16.8, 30, '#bd8844'); panel(c, x - 5.4, -30, 10.8, 22, '#a87538'); grain(c, x - 4, -28, 8, 18, 3, '#6b4519', 11 + i); stud(c, x + (i ? -6.6 : 6.6), -20, 1.5, '#33302d'); }); line(c, [[-20, -8], [-15, -5], [-16, -1]], OUT, .9); });
    back(c, rot, .42, function () { boards(c, 4); }); side(c, rot, .42, function () { boards(c, 14); plank(c, -19, -7, 19, -31, 5, '#c4924d', 6); });
  };
  S.counter_steel = function (c, rot) {
    sqShadow(c, .46); box(c, -.42, -.42, .42, .42, 0, 37, '#a4abad'); box(c, -.47, -.47, .47, .47, 36, 42, '#c6cccc');
    front(c, rot, .42, function () { rr(c, -17, -33, 34, 28, 1, '#33363a', OUT, 1); for (var i = 0; i < 4; i++) { ell(c, -11.5 + i * 7.6, -20.4, 3.6, 1.8, '#f2f0e8', OUT, .8); ell(c, -11.5 + i * 7.6, -22, 3.6, 1.8, '#f2f0e8', OUT, .8); } c.fillStyle = '#d3d8d8'; c.fillRect(-16.6, -19, 33.2, 2.6); line(c, [[-16.6, -16.2], [16.6, -16.2]], OUT, .9); panel(c, -13, -14.4, 10, 9, '#74953d'); panel(c, 2, -13, 11, 7.6, '#c8702a'); });
    back(c, rot, .42, function () { panel(c, -17, -33, 34, 28, '#949b9d'); gleam(c, -16, -32, 32, 26, .35); [[-14, -30], [14, -30], [-14, -8], [14, -8]].forEach(function (p) { stud(c, p[0], p[1], 1.4, '#d3d8d8'); }); });
    side(c, rot, .42, function () { panel(c, -17, -33, 34, 28, '#a4abad'); gleam(c, -16, -32, 32, 26, .5); [[-14, -30], [14, -30], [-14, -8], [14, -8]].forEach(function (p) { stud(c, p[0], p[1], 1.4, '#d3d8d8'); }); });
    flat(c, 42, function () { rr(c, -19, -19, 38, 38, 1, null, '#8b9294', .9); clipRect(c, -18, -18, 36, 36, function () { poly(c, [[-18, 6], [6, -18], [15, -18], [-18, 15]], 'rgba(255,255,250,.75)', null); poly(c, [[-14, 18], [18, -14], [18, -10], [-10, 18]], 'rgba(255,255,250,.75)', null); }); });
  };
  S.counter_marble = function (c, rot) {
    sqShadow(c, .46); box(c, -.45, -.45, .45, .45, 0, 6, '#5d5b54'); box(c, -.42, -.42, .42, .42, 5, 37, '#4a5a50'); box(c, -.44, -.44, .44, .44, 33, 37, BRASS); box(c, -.47, -.47, .47, .47, 36, 42, '#ece9e0');
    function f(c) { line(c, [[-13, -30], [-8, -22], [-12, -14]], '#7f9086', .9); line(c, [[14, -12], [8, -18], [12, -27]], '#7f9086', .9); [-17.4, 17.4].forEach(function (x) { rr(c, x - 2.6, -32, 5.2, 25, .6, '#dcd8cc', OUT, .9); line(c, [[x, -29], [x, -10]], '#8f8b7e', 1.1); stud(c, x, -31, 1.5); }); rr(c, -12.6, -30, 25.2, 21, 2, null, OUT, 2.6); rr(c, -12.6, -30, 25.2, 21, 2, null, '#e3b64a', 1.3); }
    side(c, rot, .42, function (c) { f(c); scroll(c, -1, -17, .6, -1, BRASS); scroll(c, 1, -17, .6, 1, BRASS); }); plane(c, rot, .42, f); front(c, rot, .42, function () { scroll(c, -5, -16, .5, -1, BRASS); scroll(c, 5, -16, .5, 1, BRASS); skull(c, 0, -20, .9, '#f0cc6a'); });
    flat(c, 42, function () { line(c, [[-21, -9], [-8, -13], [-2, -5], [9, -9], [21, 2]], '#9a968a', 1.1); line(c, [[-2, -5], [2, 6], [-3, 13]], '#b9b5a8', .9); line(c, [[-14, 18], [-4, 9], [8, 15]], '#9a968a', .9); line(c, [[9, -9], [13, -18]], '#b9b5a8', .8); poly(c, [[-21, 4], [4, -21], [9, -21], [-21, 9]], 'rgba(255,255,255,.75)', null); });
  };
  S.counter_pub = function (c, rot) {
    sqShadow(c, .46); box(c, -.44, -.44, .44, .44, 0, 5, '#3b1d0d'); box(c, -.42, -.42, .42, .42, 4, 37, PUBW); box(c, -.44, -.44, .44, .44, 34, 37, BRASS); box(c, -.47, -.47, .47, .47, 36, 42, PUBL);
    front(c, rot, .42, function () { [-10, 10].forEach(function (x) { panel(c, x - 8.6, -32, 17.2, 21, GREEN); rr(c, x - 6, -29.4, 12, 15.8, 2, null, OUT, 2.4); rr(c, x - 6, -29.4, 12, 15.8, 2, null, BRASS, 1.2); }); skull(c, -10, -22, .56, '#f0cc6a'); skull(c, 10, -22, .56, '#f0cc6a'); });
    front(c, rot, .47, function () { [-15, 0, 15].forEach(function (x) { rod(c, [[x, -3], [x, -8]], BRASS, 2); }); rod(c, [[-21, -8], [21, -8]], '#e0ab3a', 3.4); [-21, 21].forEach(function (x) { stud(c, x, -8, 2.5, '#f0cc6a'); }); });
    back(c, rot, .42, function () { rr(c, -18, -33, 36, 28, 1, '#24120a', OUT, 1); [[-14, 8, 5, GREEN, 1], [-7, 11, 5, '#c0641c', 0], [0, 9, 5, '#8e2430', 1], [7, 11, 5, GREEN, 0], [14, 9, 5, '#d8a23a', 1]].forEach(function (b) { bottle(c, b[0], -20, b[1] + 1, b[2], b[3], b[4]); }); [[-13, 0], [-5, 1], [4, 0], [12, 1]].forEach(function (g) { rr(c, g[0] - 3, -13, 6, 7.4, 1, '#c9d8d2', OUT, .9); ell(c, g[0], -13, 3, 1.1, '#eef6f2', OUT, .7); line(c, [[g[0] - 1.4, -11], [g[0] - 1.4, -7.4]], '#fff', .9); }); [-20, -5.6].forEach(function (y) { c.fillStyle = PUBL; c.fillRect(-18, y, 36, 2.6); line(c, [[-18, y], [18, y]], OUT, .8); }); });
    side(c, rot, .42, function () { panel(c, -16, -32, 32, 25, '#7d421f'); rr(c, -11, -28, 22, 17, 2, '#5a2c13', OUT, 1); grain(c, -9, -26, 18, 13, 4, '#35180a', 5); gleam(c, -11, -28, 20, 17, .18); [[-14, -30], [14, -30], [-14, -9], [14, -9]].forEach(function (p) { stud(c, p[0], p[1], 1.3); }); });
    flat(c, 42, function () { rr(c, -20, -20, 40, 40, 2, '#94501f', OUT, 1); rr(c, -18.4, -18.4, 36.8, 36.8, 2, null, BRASS, 1.2); grain(c, -17, -17, 34, 34, 8, '#5d2f12', 12); clipRect(c, -18, -18, 36, 36, function () { poly(c, [[-18, 2], [2, -18], [10, -18], [-18, 10]], 'rgba(255,238,205,.45)', null); poly(c, [[-18, 14], [14, -18], [17, -18], [-18, 17]], 'rgba(255,238,205,.45)', null); }); ell(c, 11, 10, 4.6, 4.6, null, 'rgba(50,20,6,.5)', 1.2); });
  };
  S.counter_pirate = function (c, rot) {
    sqShadow(c, .46); box(c, -.42, -.42, .42, .42, 0, 37, '#7f6345'); planks(c, .47, 36, 42, 4, DRIFT, 6);
    function crate(c, sd) { for (var i = 0; i < 4; i++) { c.fillStyle = DRIFT[(i + sd) % 4]; c.fillRect(-19.6, -35 + i * 8.6, 39.2, 8.6); line(c, [[-19.6, -35 + i * 8.6], [19.6, -35 + i * 8.6]], OUT, 1); grain(c, -14, -34 + i * 8.6, 28, 7, 2, '#5e4630', sd * 9 + i); } [-17.4, 17.4].forEach(function (x) { rr(c, x - 2.8, -35.6, 5.6, 35, .4, '#86694a', OUT, 1); [-32, -18, -4].forEach(function (y) { ell(c, x, y, 1.1, 1.1, OUT, null); }); }); }
    front(c, rot, .42, function () { crate(c, 0); ell(c, 0, -18, 12, 12, BRASS, OUT, 1.2); ell(c, 0, -18, 8.6, 8.6, '#14323c', OUT, 1); for (var i = 0; i < 8; i++) stud(c, Math.cos(i * TAU / 8) * 10.3, -18 + Math.sin(i * TAU / 8) * 10.3, 1.1, '#f6dc86'); eye(c, -3.2, -19, 2.9, '#c22f2b'); eye(c, 3.4, -18, 2.4, '#c22f2b'); c.beginPath(); c.arc(0, -18, 7, 3.4, 4.6); fs(c, null, 'rgba(210,250,255,.8)', 1.4); });
    back(c, rot, .42, function () { crate(c, 2); rr(c, -11, -30, 22, 23, 1, '#2a1d12', OUT, 1); [[-6, -8, 4.4], [4, -8.6, 5], [-1, -15, 4.4]].forEach(function (b) { ell(c, b[0], b[1] - 2, b[2], b[2], '#3a3d42', OUT, 1); ell(c, b[0] - 1.4, b[1] - 3.6, 1.2, 1, '#c9ced2', null); }); bottle(c, 7, -19, 9, 4.4, '#4c7d2a', 1); });
    side(c, rot, .42, function () { crate(c, 1); skull(c, 0, -20, 1.05, '#ded2ae'); line(c, [[-10, -9], [10, -5]], '#33241a', 3); line(c, [[10, -9], [-10, -5]], '#33241a', 3); });
    [faceY, faceX].forEach(function (f) { f(c, .475, function () { rope(c, -22, -34.6, 22, -34.6, 3.2); }); }); var k = P(.475, .475, 34.6); ell(c, k[0], k[1], 4, 4, '#d6b272', OUT, 1); line(c, [[k[0] - 2, k[1] - 1.4], [k[0] + 2, k[1] + 1.4]], '#7d5a2a', 1); rope(c, k[0] - 1.4, k[1] + 3, k[0] - 3, k[1] + 13, 2.4); rope(c, k[0] + 1.4, k[1] + 3, k[0] + 2.4, k[1] + 11, 2.4);
  };
  S.counter_space = function (c, rot) {
    sqShadow(c, .46); box(c, -.38, -.38, .38, .38, 0, 5, DARK); box(c, -.42, -.42, .42, .42, 5, 37, WHITE); box(c, -.44, -.44, .44, .44, 33, 37, DARK); box(c, -.47, -.47, .47, .47, 36, 42, '#f0f4f5');
    front(c, rot, .42, function () { rr(c, -17, -31, 34, 23, 4, DARK, OUT, 1); rr(c, -14.4, -28.6, 28.8, 18, 3, '#2c8ea0', OUT, 1); c.save(); c.clip(); poly(c, [[-15, -8], [-15, -14], [-9, -12], [-3, -15], [4, -11.6], [10, -15], [15, -12], [15, -8]], '#e9fdff', '#8fd6de', .8); c.restore(); brain(c, 0, -19, .5, '#a9c4d8'); [[-9, -24], [9, -22], [11, -26], [-11, -18]].forEach(function (p) { line(c, [[p[0] - 1.6, p[1]], [p[0] + 1.6, p[1]]], '#eaffff', .8); line(c, [[p[0], p[1] - 1.6], [p[0], p[1] + 1.6]], '#eaffff', .8); }); gleam(c, -13.6, -28, 26, 17, .35); });
    back(c, rot, .42, function () { panel(c, -17, -31, 34, 23, '#c3ced3', 2); rr(c, -14, -28, 15, 11, 1.4, '#123640', OUT, 1); line(c, [[-12.6, -21], [-9, -21], [-7, -25], [-5, -19], [-3, -21], [0, -21]], '#8df0a0', 1.2); [[6, -26, '#c22f2b'], [11, -26, '#f0b52e'], [6, -20.6, CYAN], [11, -20.6, '#7ed04a']].forEach(function (b) { ell(c, b[0], b[1], 1.9, 1.9, b[2], OUT, .9); }); for (var i = 0; i < 3; i++) line(c, [[-13, -14 + i * 2.4], [13, -14 + i * 2.4]], OUT, 1.1); });
    side(c, rot, .42, function () { panel(c, -16, -31, 32, 23, '#d3dcdf', 3); [-1, 1].forEach(function (s) { rod(c, [[s * 9, -29], [s * 9, -22], [s * 4, -17], [s * 4, -10]], '#5b6b76', 2.6); }); rr(c, -6, -26, 12, 7, 1.4, '#f0b52e', OUT, 1); [-3.4, 0, 3.4].forEach(function (x) { line(c, [[x - 1.4, -19.6], [x + 1.4, -25.4]], OUT, 1.4); }); });
    [faceY, faceX].forEach(function (f) { f(c, .44, function () { line(c, [[-19, -35], [19, -35]], CYAN, 1.7); }); });
    flat(c, 42, function () { rr(c, -18.6, -18.6, 37.2, 37.2, 5, DARK, OUT, 1); rr(c, -16.4, -16.4, 32.8, 32.8, 4, '#7fdbe4', OUT, .9); clipRect(c, -16, -16, 32, 32, function () { ell(c, 0, 0, 11, 11, null, '#e9fdff', 1.2); poly(c, [[-16, 2], [2, -16], [9, -16], [-16, 9]], 'rgba(255,255,255,.65)', null); poly(c, [[-16, 13], [13, -16], [15.4, -16], [-16, 15.4]], 'rgba(255,255,255,.65)', null); }); [[-15, -15, 4], [14, 15, 5], [15, 9, 3]].forEach(function (p, i) { blotch(c, p[0], p[1], p[2], p[2] * .8, '#f4feff', 60 + i, '#8fd6de'); }); });
  };

  /* ---------- appliances ---------- */
  S.fridge = function (c, rot) {
    sqShadow(c, .42); box(c, -.36, -.36, .36, .36, 0, 5, '#33302d'); box(c, -.39, -.39, .39, .39, 4, 104, '#cfd6d2');
    front(c, rot, .39, function () {
      panel(c, -17.4, -102, 34.8, 33, '#dfe5e0', 3); panel(c, -17.4, -67, 34.8, 60, '#dfe5e0', 3); gleam(c, -15, -100, 28, 29, .8); gleam(c, -15, -65, 24, 56, .8);
      [[-95, -80], [-60, -40]].forEach(function (h) { rod(c, [[12.4, h[0]], [12.4, h[1]]], '#aeb4b6', 3); [0, 1].forEach(function (i) { stud(c, 12.4, h[i], 2, '#d3d8d8'); }); }); skull(c, -4, -86, .78, '#aeb4b6');
      poly(c, [[-11, -54], [2, -55], [3, -40], [-10, -39]], '#ecdca6', OUT, 1); ell(c, -4, -53, 1.1, 1.1, '#a8232c', OUT, .7); text(c, 'TOE', -4, -48.4, 5, OUT); line(c, [[-8, -44], [0, -44.6]], OUT, .8); line(c, [[-8, -42], [-3, -42.4]], OUT, .8);
      [[14, -72, 3, 2], [-15, -12, 3.4, 5], [8, -9, 5, 2]].forEach(function (b, i) { blotch(c, b[0], b[1], b[2], b[3], '#a5612c', 40 + i, OUT); }); drip(c, -5, -7, 6, 2.4, SLIME);
    });
    back(c, rot, .39, function () { panel(c, -15, -94, 30, 60, '#8b9294'); for (var i = 0; i < 9; i++) rod(c, [[-11, -88 + i * 6], [11, -88 + i * 6]], '#33302d', 1.4); panel(c, -15, -29, 30, 20, '#4a4743'); });
    side(c, rot, .39, function () { line(c, [[-15, -98], [-15, -12]], '#fbfdf8', 1.6); gleam(c, -13, -98, 28, 84, .35); blotch(c, 8, -18, 6, 8, '#a5612c', 5, OUT); blotch(c, 8, -17, 3, 4, '#6b3517', 6); grime(c, -18.6, 18.6, -4, 7, 3, 'rgba(66,58,24,.5)'); hatch(c, 6, -98, 5, 2.6, 6); }); cyl(c, 0, -102, 9, 9, 4, '#a87538'); goo(c, 0, -108, 6, 3, SLIME);
  };
  S.sink = function (c, rot) {
    sqShadow(c, .46); box(c, -.42, -.42, .42, .42, 0, 37, '#5b8fa0'); box(c, -.46, -.46, .46, .46, 35, 42, '#e6e3d6');
    front(c, rot, .42, function () { [-8.6, 8.6].forEach(function (x, i) { panel(c, x - 7.6, -32, 15.2, 27, '#6fa3b3'); panel(c, x - 5, -28.6, 10, 20, '#5b8fa0'); stud(c, x + (i ? -5.6 : 5.6), -20, 1.5); }); blotch(c, 12, -9, 4, 3, '#a87538', 6, OUT); });
    side(c, rot, .42, function () { panel(c, -16, -32, 32, 27, '#6699aa'); gleam(c, -15, -31, 30, 25, .3); blotch(c, -11, -9, 5, 3, '#a87538', 9, OUT); }); back(c, rot, .42, function () { panel(c, -16, -32, 32, 27, '#5b8fa0'); });
    flat(c, 42, function () { rr(c, -15, -15, 31, 31, 6, '#8b9294', OUT, 1); rr(c, -12, -12, 27, 27, 5, '#6b9a3a', OUT, 1); line(c, [[-10, 8], [-10, -7], [-7, -10], [8, -10]], '#46691f', 2); ell(c, 4, 3, 5, 3, '#a4d062', null); ell(c, 9, 8, 1.8, 1.8, '#c9e88f', OUT, .7); });
    var q = w(rot, -.36, 0), p = P(q[0], q[1], 42), e = w(rot, -.02, 0), k = P(e[0], e[1], 58); [[OUT, O(4.4)], ['#aeb4b6', 4.4], ['#f4f6f2', 1.2]].forEach(function (s) { c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[0], p[1] - 26, (p[0] + k[0]) / 2, (p[1] + k[1]) / 2 - 15); c.quadraticCurveTo(k[0], k[1] - 8, k[0], k[1]); fs(c, null, s[0], s[1]); }); ell(c, p[0], p[1], 4.4, 2.2, '#aeb4b6');
    [0, 1, 2].forEach(function (i) { ell(c, -26, -42 - i * 3.4, 9 - i, 4.4 - i * .4, i % 2 ? '#d9c9a8' : '#f2f0e8'); }); ell(c, -26, -48.8, 4.4, 2, null, '#aeb4b6', .8);
  };
  D.sink = function (c, rot, t) { var e = w(rot, -.02, 0), k = P(e[0], e[1], 58), p = (t * 1.1) % 1; ell(c, k[0], k[1] + 2 + p * 14, 2, 3, '#9ad04a', OUT, 1); };
  S.jukebox = function (c, rot) {
    sqShadow(c, .42); extrude(c, rot, -.26, .3, archPath(19, 82), '#6b351a', function (c, f) {
      if (!f) { panel(c, -14, -60, 28, 50, '#7a4a26'); for (var i = 0; i < 6; i++) line(c, [[-9, -54 + i * 8], [9, -54 + i * 8]], OUT, 1.8); return; }
      archPath(16.6, 79.4, 3)(c); fs(c, null, '#d9a05a', 1); archPath(15, 77, 5)(c); fs(c, '#e8a02e', OUT, 1); line(c, [[-13.4, -8], [-13.4, -60]], '#ffe08a', 1.2); archPath(11, 72, 38)(c); fs(c, '#33251d', OUT, 1); ell(c, 0, -53, 8.4, 8.4, '#1d1a18', '#8a857c', .8); ell(c, 0, -53, 5, 5, null, '#5f5b55', .7); ell(c, 0, -53, 2.8, 2.8, '#c22f2b', OUT, .7); poly(c, [[-9, -46], [-2, -62], [1, -62], [-6, -46]], 'rgba(255,255,250,.35)', null);
      rr(c, -11, -36, 22, 6, .6, '#ece2c6', OUT, 1); slats(c, -11, -36, 22, 6, 6); rr(c, -11, -28, 22, 21, 2, '#aeb4b6', OUT, 1); for (i = 0; i < 6; i++) line(c, [[-9 + i * 3.6, -26], [-9 + i * 3.6, -9]], '#5f6466', .9); skull(c, 0, -18, .85);
    }, '#8f4a24'); side(c, rot, .396, function () { panel(c, -9, -58, 19, 48, '#7a3e1e'); grain(c, -7, -56, 15, 44, 5, '#4b2813', 3); });
  };
  D.jukebox = function (c, rot, t) {
    front(c, rot, .3, function () { for (var i = 0; i < 9; i++) { var a = Math.PI + i / 8 * Math.PI; ell(c, Math.cos(a) * 13, -62 + Math.sin(a) * 13, 1.9, 1.9, 'hsl(' + ((t * 90 + i * 40) % 360) + ',75%,62%)', null); } [-1, 1].forEach(function (s) { for (var j = 0; j < 5; j++) ell(c, s * 13, -54 + j * 11, 1.7, 1.7, 'hsl(' + ((t * 90 + j * 40 + 180) % 360) + ',75%,62%)', null); }); });
    var p = (t * .5) % 1; c.save(); c.globalAlpha = 1 - p; text(c, '\u266A', 10 + Math.sin(t * 3) * 5, -96 - p * 28, 17, '#f0cc6a', OUT, 3); c.restore();
  };
  S.vending = function (c, rot) {
    sqShadow(c, .42); box(c, -.38, -.4, .38, .4, 3, 96, '#a82c27');
    front(c, rot, rot === 1 ? .4 : .38, function () { rr(c, -16, -92, 32, 11, 1, '#f0cc4a', OUT, 1); text(c, 'BRAINZ', 0, -86, 9, '#8e1c18'); rr(c, -16, -78, 23, 50, 1, '#26303a', OUT, 1); for (var j = 0; j < 4; j++) { for (var i = 0; i < 3; i++) { var x = -12 + i * 7.4, y = -72 + j * 12; if ((i + j) % 3 === 0) eye(c, x, y, 3); else if ((i + j) % 3 === 1) brain(c, x, y, .22, '#e59aa0'); else rr(c, x - 2.4, y - 3.6, 5, 7.4, 1, '#74bd35', OUT, .8); } line(c, [[-15, -66 + j * 12], [6, -66 + j * 12]], '#aeb4b6', 1.2); } gleam(c, -15.4, -77, 21, 48, .3); rr(c, 9, -76, 6, 15, .6, '#33302d', OUT, 1); for (j = 0; j < 4; j++) line(c, [[10.6, -73.4 + j * 3], [13.4, -73.4 + j * 3]], '#d3d8d8', 1); stud(c, 12, -54, 1.8); rr(c, 10, -49, 4, 7, .5, '#aeb4b6', OUT, .8); rr(c, -13, -22, 26, 12, 1, '#1d1a18', OUT, 1); line(c, [[-11, -20], [11, -20]], '#7a766e', 1); });
    back(c, rot, .39, function () { vents(c, '#6f1c1a'); }); side(c, rot, .39, function () { rr(c, -15, -88, 30, 74, 2, null, '#5c1614', 1); gleam(c, -14, -87, 28, 72, .22); skull(c, 2, -52, 1.2); hatch(c, 8, -84, 4, 2.6, 7); });
  };
  // cash machine and slot machine
  S.atm = function (c, rot) {
    sqShadow(c, .4); box(c, -.36, -.34, .36, .34, 3, 88, '#4d6b58');
    front(c, rot, rot === 1 ? .34 : .36, function () { rr(c, -15, -85, 30, 12, 1.4, '#1d2a22', OUT, 1); text(c, 'A.T.M.', 0, -79, 8.4, '#ffe27a'); rr(c, -13, -70, 26, 19, 1.6, '#26303a', OUT, 1.2); rr(c, -11, -68, 22, 15, 1, '#2f7a4d', null); text(c, '$', 0, -60, 11, '#c8ff6a'); gleam(c, -11, -68, 22, 15, .28); rr(c, -13, -47, 15, 12, 1, '#aeb4b6', OUT, 1); for (var j = 0; j < 3; j++) for (var i = 0; i < 3; i++) rr(c, -11.4 + i * 4.2, -45.4 + j * 3.4, 3, 2.3, .5, '#f4efe2', null); rr(c, 5, -46, 8, 3, .8, '#1d1a18', OUT, .8); rr(c, -12, -30, 24, 8, 1.4, '#1d1a18', OUT, 1); rr(c, -8, -28, 16, 9, .6, '#8fd06a', OUT, .9); text(c, '$', 0, -23.4, 6, '#2f5a10'); skull(c, 0, -10, .7); });
    back(c, rot, .35, function () { vents(c, '#2c4034'); }); side(c, rot, .35, function () { rr(c, -13, -80, 26, 70, 2, null, '#2c4034', 1); gleam(c, -12, -79, 24, 68, .2); stud(c, -9, -76, 1.6); stud(c, 9, -76, 1.6); stud(c, -9, -14, 1.6); stud(c, 9, -14, 1.6); });
  };
  D.atm = function (c, rot, t) { front(c, rot, .37, function () { c.save(); c.globalAlpha = .12 + .1 * Math.sin(t * 3); rr(c, -11, -68, 22, 15, 1, '#d8ffb0', null); c.restore(); }); };
  S.slots = function (c, rot) {
    sqShadow(c, .4); box(c, -.36, -.34, .36, .34, 3, 84, '#7a3aa0'); 
    front(c, rot, rot === 1 ? .34 : .36, function () { rr(c, -15, -82, 30, 13, 3, '#f0cc4a', OUT, 1.2); text(c, 'LUCKY', 0, -75.4, 8.4, '#8e1c18'); rr(c, -14, -65, 28, 21, 2, '#d9a53a', OUT, 1.2); for (var i = 0; i < 3; i++) { var x = -12.4 + i * 8.4; rr(c, x, -63, 8, 17, .8, '#fffaf0', OUT, .9); if (i === 1) eye(c, x + 4, -54.5, 3.2); else brain(c, x + 4, -54.5, .24, '#e59aa0'); } [-8, 0, 8].forEach(function (x, i) { ell(c, x, -38, 2.7, 2.2, ['#e8483f', '#ffe14a', '#6fe03a'][i], OUT, 1); }); rr(c, -12, -28, 24, 13, 2, '#1d1a18', OUT, 1); [[-5, -18], [1, -17.4], [6, -18.4], [-1, -20]].forEach(function (p) { ell(c, p[0], p[1], 3, 2, '#ffd84a', OUT, .8); }); });
    back(c, rot, .35, function () { vents(c, '#4b2166'); }); side(c, rot, .35, function () { rr(c, -13, -76, 26, 66, 2, null, '#4b2166', 1); gleam(c, -12, -75, 24, 64, .2); rod(c, [[2, -44], [2, -60]], '#aebac0', 2.4); ell(c, 2, -63, 4, 4, '#e8483f', OUT, 1.2); });
  };
  D.slots = function (c, rot, t) { front(c, rot, .37, function () { for (var i = 0; i < 5; i++) { c.save(); c.globalAlpha = .35 + .5 * Math.abs(Math.sin(t * 3 + i)); ell(c, -12 + i * 6, -67.4, 1.3, 1.3, '#fff6c0', null); c.restore(); } }); };
  D.vending = function (c, rot, t) { front(c, rot, .4, function () { c.save(); c.globalAlpha = .12 + .08 * Math.sin(t * 9) * Math.sin(t * 2.3); rr(c, -16, -78, 23, 50, 1, '#e8f4f4', null); c.restore(); }); };
  S.arcade = function (c, rot) {
    sqShadow(c, .4); lbox(c, rot, -.34, -.3, .34, .3, 0, 40, '#2f5568'); lbox(c, rot, -.34, -.3, .1, .3, 40, 92, '#3a667a'); lbox(c, rot, .1, -.28, .34, .28, 40, 43, '#33302d');
    front(c, rot, .1, function () { rr(c, -13, -90, 26, 12, 1, '#f0cc4a', OUT, 1); text(c, 'ZOMB-MAN', 0, -83.5, 7, '#8e1c18', null, 0, 23); rr(c, -13, -75.4, 26, 27, 2, '#33302d', OUT, 1); rr(c, -11, -73, 22, 22, 3, '#18242a', OUT, 1); ell(c, -4, -62, 4, 4, '#74bd35', null); });
    front(c, rot, .34, function () { panel(c, -8, -29, 16, 18, '#33302d'); [-3.4, 3.4].forEach(function (x) { rr(c, x - 1.6, -25, 3.2, 6, .5, '#c22f2b', OUT, .8); line(c, [[x, -23.6], [x, -20.6]], '#ffd9a0', .8); }); }); if (rot < 2) { var q = w(rot, .22, .12), a = P(q[0], q[1], 43); rod(c, [a, [a[0], a[1] - 7]], '#aeb4b6', 1.8); stud(c, a[0], a[1] - 9, 3.2, '#c22f2b'); [[.2, -.05], [.24, -.17]].forEach(function (k) { q = w(rot, k[0], k[1]); a = P(q[0], q[1], 43); ell(c, a[0], a[1], 3, 1.7, '#f0cc4a', OUT, 1); }); }
    back(c, rot, .34, function () { vents(c, '#26455a'); }); side(c, rot, .3, function (c) { poly(c, [[2, -37], [-12, -19], [-3, -19], [-9, -4], [12, -26], [3, -26], [9, -37]], '#74bd35', OUT, 1); hatch(c, 6, -10, 4, 2.6, 6); }); side(c, rot, .3, function () { line(c, [[-15.4, -3], [-15.4, -38]], '#9cc0cc', 1.2); });
  };
  D.arcade = function (c, rot, t) { front(c, rot, .1, function () { rr(c, -10.4, -72.4, 20.8, 20.8, 3, '#18242a', null); var x = (t * 12) % 26 - 13, m = .15 + Math.abs(Math.sin(t * 8)) * .6; clipRect(c, -10, -72, 20, 20, function () { for (var i = 0; i < 4; i++) if (-9 + i * 6 > x) ell(c, -9 + i * 6, -62, 1.2, 1.2, '#ffe9a8', null); c.beginPath(); c.moveTo(x, -62); c.arc(x, -62, 4.5, m, TAU - m); c.closePath(); fs(c, '#74bd35', null); ell(c, -x * .7, -55, 2.4, 2.4, '#e8765a', null); poly(c, [[-10, -56], [-2, -72], [1, -72], [-7, -56]], 'rgba(255,255,250,.18)', null); }); }); };
  S.coffin = function (c, rot) {
    function h(s) { return [[-.92 * s, -.22 * s], [-.45 * s, -.42 * s], [.92 * s, -.24 * s], [.92 * s, .24 * s], [-.45 * s, .42 * s], [-.92 * s, .22 * s]].map(function (p) { return w(rot, p[0], p[1]); }); }
    poly(gc || c, h(1.05).map(function (p) { return P(p[0], p[1] + .04); }), 'rgba(20,16,12,.32)', null); prism(c, h(.96), 0, 5, '#4b2813'); prism(c, h(1), 4, 26, '#7a4120');
    function at(p) { return P(p[0], p[1], 26); } poly(c, h(.95).map(at), null, BRASS, 1); poly(c, h(.88).map(at), '#4a1020'); c.save(); path(c, h(.88).map(at)); c.closePath(); c.clip();
    poly(c, h(.86).map(function (p) { return P(p[0], p[1], 21); }), '#e2d3b4', OUT, 1);
    for (var u = -.7; u < .9; u += .27) for (var v = -.25; v < .3; v += .25) { var q = w(rot, u, v), a = P(q[0], q[1], 22); line(c, [[a[0] - 7, a[1] - 2], a, [a[0] + 7, a[1] - 2]], '#a08c66', 1); line(c, [a, [a[0], a[1] + 4]], '#b9a47c', .8); ell(c, a[0], a[1], 1.7, 1.2, BRASS, OUT, .6); }
    c.restore(); var o = w(rot, -.6, 0), z = P(o[0], o[1], 26); ell(c, z[0], z[1], 16, 8, '#f2ebda'); c.beginPath(); c.ellipse(z[0], z[1], 13, 6, 0, .2, 2.2); fs(c, null, '#b9a98a', 1.2); [-1, 1].forEach(function (s) { line(c, [[z[0] + s * 14, z[1]], [z[0] + s * 8, z[1] - 1]], OUT, .8); });
    plane(c, rot + 1, .31, function () { grain(c, -24, -22, 50, 16, 5, '#4b2813', 5); [-14, 14].forEach(function (x) { stud(c, x - 5, -14, 1.6); stud(c, x + 5, -14, 1.6); rod(c, [[x - 5, -13], [x, -10.6], [x + 5, -13]], BRASS, 1.8); }); skull(c, 0, -14, .7, '#f0cc6a'); });
  };
  D.coffin = function (c, rot, t, st) { if (!st || !st.active) return; for (var i = 0; i < 3; i++) { var p = (t * .4 + i / 3) % 1; c.save(); c.globalAlpha = 1 - p; text(c, 'Z', 6 + p * 16 + i * 2, -44 - p * 34, 10 + p * 9, '#f4f0e0', OUT, 3); c.restore(); } };

  /* ---------- decor ---------- */
  function pot(c, col) { cyl(c, 0, -2, 13, 17, 17, col, '#3a2a1e'); cyl(c, 0, -18, 18, 19, 4, shade(col, .1), '#3a2a1e'); ell(c, -5, -22.6, 4, 1.4, '#6b4c30', null); ell(c, 6, -21.4, 3, 1, '#6b4c30', null); hatch(c, 8, -12, 3, 2, 4); }
  function stem(c, p, col, wd) { function q() { c.beginPath(); c.moveTo(p[0], p[1]); c.quadraticCurveTo(p[2], p[3], p[4], p[5]); } q(); fs(c, null, OUT, O(wd)); q(); fs(c, null, col, wd); c.save(); c.translate(-wd * .2, 0); q(); fs(c, null, shade(col, .45), wd * .28); c.restore(); }
  S.plant_dead = function (c) { shadow(c, 21); pot(c, '#b5623a'); stem(c, [0, -22, -4, -44, 3, -66], '#8a6a44', 4); stem(c, [-1, -38, -10, -46, -18, -44], '#8a6a44', 2.6); stem(c, [0, -48, 10, -56, 17, -52], '#8a6a44', 2.6); stem(c, [1, -58, -6, -68, -11, -66], '#8a6a44', 2); [[-20, -39, .4], [18, -46, -.4], [-12, -61, .3], [5, -68, -.3], [-16, 5, 1.3]].forEach(function (l, i) { c.save(); c.translate(l[0], l[1]); c.rotate(l[2]); c.beginPath(); c.moveTo(0, -8); c.quadraticCurveTo(7, -1, 0, 9); c.quadraticCurveTo(-6, 0, 0, -8); fs(c, i % 2 ? '#a88a3c' : '#b89a4c'); c.beginPath(); c.moveTo(0, -8); c.quadraticCurveTo(7, -1, 0, 9); fs(c, '#7d6428', null); line(c, [[0, -6], [0, 8]], OUT, .8); c.restore(); }); };
  function trap(c, x, y, s, open, dir) {
    c.save(); c.translate(x, y); c.scale(s * dir, s); [-1, 1].forEach(function (k) { c.save(); c.rotate(k * open); c.beginPath(); c.moveTo(-10, 0); c.quadraticCurveTo(-6, k * 17, 10, k * 12); c.quadraticCurveTo(18, k * 8, 18, 0); c.closePath(); fs(c, k < 0 ? '#79b03c' : '#4c7d2a'); if (k < 0) { line(c, [[-4, -7], [3, -10.6], [9, -10.4]], '#b9de7a', 1.4); [[2, -6], [8, -8], [12, -5]].forEach(function (p) { ell(c, p[0], p[1], .9, .7, '#3a5f1e', null); }); } c.beginPath(); c.moveTo(-6, 0); c.quadraticCurveTo(0, k * 7, 16, k * 1); c.closePath(); fs(c, '#b8354a', null); for (var i = 0; i < 4; i++) poly(c, [[1 + i * 4.6, 0], [5 + i * 4.6, 0], [3 + i * 4.6, -k * 5]], '#f4ecd0', OUT, .8); c.restore(); }); c.restore();
  }
  S.plant_flytrap = function (c) { shadow(c, 23); pot(c, '#a08a5a'); skull(c, 0, -9, .6); [[-24, -22], [24, -20], [-14, -14], [15, -13]].forEach(function (l) { c.beginPath(); c.moveTo(0, -23); c.quadraticCurveTo(l[0] * .7, l[1] - 16, l[0], l[1]); c.quadraticCurveTo(l[0] * .4, l[1] - 3, 0, -23); fs(c, l[0] < 0 ? '#5f9433' : '#487526'); c.beginPath(); c.moveTo(0, -23); c.quadraticCurveTo(l[0] * .55, l[1] - 9, l[0] * .9, l[1] - 1); fs(c, null, OUT, .8); }); stem(c, [0, -23, -12, -46, 0, -66], '#5f9433', 5); trap(c, 0, -74, 1.2, .38, 1); };
  D.plant_flytrap = function (c, rot, t) { [[-1, 0, -18, -47], [1, 1.4, 20, -42]].forEach(function (k) { var s = Math.sin(t * 1.6 + k[1]) * 3, sn = Math.max(0, Math.sin(t * 4 + k[1] * 2)); stem(c, [0, -24, k[2] * .8, -28, k[2] + s, k[3]], '#5f9433', 3.4); trap(c, k[2] + s, k[3], .68, .1 + sn * .45, k[0]); }); };
  S.barrel_toxic = function (c) {
    shadow(c, 26); cyl(c, 0, -2, 21, 21, 46, '#d3a22a', '#8a6a20'); [-14, -34].forEach(function (y) { c.beginPath(); c.ellipse(0, y, 21, 10.5, 0, 0, Math.PI); fs(c, null, OUT, 4.4); fs(c, null, '#d3a22a', 2.4); c.beginPath(); c.ellipse(0, y - .8, 21, 10.5, 0, .5, Math.PI - .2); fs(c, null, '#f6dc86', .8); }); goo(c, 0, -48, 17, 8, SLIME); drip(c, -13, -43, 20, 4.2, SLIME); drip(c, 9, -40, 13, 3.4, SLIME);
    ell(c, 2, -17, 9, 9.4, OUT, null); for (var i = 0; i < 3; i++) { c.beginPath(); c.moveTo(2, -17); c.arc(2, -17, 7.4, i * TAU / 3 - .5 - Math.PI / 2, i * TAU / 3 + .5 - Math.PI / 2); c.closePath(); fs(c, '#f0cc4a', null); } ell(c, 2, -17, 2.2, 2.2, OUT, '#f0cc4a', .9); [[14, -26, 3, 5], [-16, -12, 3, 4], [15, -5, 3, 3]].forEach(function (b, i) { blotch(c, b[0], b[1], b[2], b[3], '#8a4a20', 6 + i, OUT); }); goo(c, -16, 6, 10, 4, SLIME);
  };
  D.barrel_toxic = function (c, rot, t) { bubbles(c, 0, -49, 16, t, '#b4e070', 5); var p = (t * .6) % 1; if (p < .8) ell(c, 9, -28 + p * 34, 2, 3, SLIME, OUT, 1); };
  S.lamp_lantern = function (c) { shadow(c, 17); cyl(c, 0, 0, 15, 12, 4, IRON); cyl(c, 0, -4, 8, 5, 5, IRON); rod(c, [[0, -8], [0, -92], [5, -98], [14, -98], [20, -88]], '#5f5b55', 4); [-30, -58].forEach(function (y) { ell(c, 0, y, 3.8, 2.4, '#8a857c'); }); scroll(c, 2, -80, .7, 1, '#8a857c'); ell(c, 14, -69, 8, 12, '#e08a2e'); ell(c, 26, -69, 8, 12, '#b05f18'); ell(c, 20, -69, 8.6, 13.4, '#ea9a38'); line(c, [[17, -80], [16, -76]], '#ffe0a0', 1.4); rod(c, [[20, -88], [20, -83]], '#5f7d30', 3); poly(c, [[11, -73], [17, -74], [15, -69]], '#ffe27a', OUT, .9); poly(c, [[29, -73], [23, -74], [25, -69]], '#ffe27a', OUT, .9); poly(c, [[11, -66], [16, -64], [20, -66], [24, -64], [29, -66], [20, -59]], '#ffe27a', OUT, .9); };
  D.lamp_lantern = function (c, rot, t) { c.save(); c.globalAlpha = .5 + .3 * Math.sin(t * 11); [[14.4, -71.6], [25.6, -71.6], [20, -62.6]].forEach(function (p) { ell(c, p[0], p[1], 1.8, 1.4, '#fffbe0', null); }); c.restore(); };
  var CAND = [[-13, -4, 24], [0, -8, 38], [13, -3, 18], [2, 5, 13]];
  S.candles = function (c) { shadow(c, 25); cyl(c, 0, 0, 23, 24, 3, BRASS, '#e0b85a'); ell(c, 0, -3, 20, 9.4, '#a87a22', OUT, 1); CAND.forEach(function (k, i) { var col = i % 2 ? '#e3dcc6' : '#ecdcae'; cyl(c, k[0], k[1], 6.4, 5.5, k[2], col); drip(c, k[0] - 3, k[1] - k[2] + 1, 9, 2, col); drip(c, k[0] + 2.4, k[1] - k[2] + 2, 6, 1.6, col); line(c, [[k[0], k[1] - k[2]], [k[0], k[1] - k[2] - 4]], OUT, 1.4); }); skull(c, -9, 3, .75); };
  D.candles = function (c, rot, t) { CAND.forEach(function (k, i) { flame(c, k[0], k[1] - k[2] - 3, .6, t + i * 1.3, '#f0922a'); }); };
  S.skeleton = function (c, rot) {
    shadow(c, 24); cyl(c, 0, 0, 14, 16, 20, '#8f5a2f'); ell(c, 0, -20, 12, 5.6, null, '#5c3316', 1); [-8, 0, 8].forEach(function (x) { line(c, [[x, -12], [x * .9, 4]], '#5c3316', 1); }); flip(c, rot, function () {
      bone(c, 3, -23, 17, -20, 4); bone(c, 17, -20, 16, -3, 4); bone(c, -3, -22, 9, -15, 4); bone(c, 9, -15, 7, 3, 4); ell(c, 19, -1, 6, 3, BONE); ell(c, 10, 5, 6, 3, BONE);
      rod(c, [[0, -24], [-1, -52]], '#d6c9a4', 4); [-31, -38, -45].forEach(function (y, i) { [[OUT, O(3)], [BONE, 3], ['#fffbe8', .8]].forEach(function (s, k) { c.beginPath(); c.ellipse(0, y - (k > 1 ? .7 : 0), 10 + i, 4.4, 0, 0, Math.PI); fs(c, null, s[0], s[1]); }); }); ell(c, 0, -22, 8, 4, BONE);
      poly(c, [[-1, -53], [-4, -40], [0, -34], [3, -40]], '#a8232c'); line(c, [[-1, -51], [-1.6, -40]], '#e0808a', .9); bone(c, -11, -48, -18, -34, 3.6); bone(c, -18, -34, -8, -25, 3.6); bone(c, 11, -48, 21, -56, 3.6); bone(c, 21, -56, 20, -72, 3.6); skull(c, 0, -65, 1.35); poly(c, [[-10, -74], [9, -76], [-3, -98]], '#c94f6a'); poly(c, [[4, -75.6], [9, -76], [-3, -98]], '#8f2f48', null); line(c, [[-7, -81], [6, -82]], '#f0cc4a', 2.4); ell(c, -3, -98, 3.2, 3.2, '#f0cc4a'); rr(c, 14, -86, 12, 13, 1.4, '#d9962e'); gleam(c, 14, -84, 12, 11, .5); ell(c, 20, -87, 7, 3.4, '#f7f3e4');
    });
  };
  S.statue_angel = function (c, rot) {
    sqShadow(c, .36); box(c, -.32, -.32, .32, .32, 0, 10, '#8a887e'); box(c, -.25, -.25, .25, .25, 10, 22, STONE); flip(c, rot, function () {
      [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(s * 6, -62); c.quadraticCurveTo(s * 24, -92, s * 34, -84); c.quadraticCurveTo(s * 34, -70, s * 29, -62); c.quadraticCurveTo(s * 28, -54, s * 22, -50); c.quadraticCurveTo(s * 17, -42, s * 6, -44); c.closePath(); fs(c, s < 0 ? '#c4c2b6' : '#8a887e'); [[-60, 28, -76], [-56, 27, -67], [-52, 23, -58], [-48, 18, -51]].forEach(function (l) { c.beginPath(); c.moveTo(s * 9, l[0]); c.quadraticCurveTo(s * l[1] * .7, l[0] - 3, s * l[1], l[2]); fs(c, null, OUT, .9); }); });
      c.beginPath(); c.moveTo(-8, -66); c.quadraticCurveTo(-10, -42, -16, -22); c.quadraticCurveTo(0, -14, 16, -22); c.quadraticCurveTo(10, -42, 8, -66); c.closePath(); fs(c, cel(c, -16, 16, '#aeaca1')); [-10, -5, 1, 7, 11].forEach(function (x) { line(c, [[x * .5, -46], [x, -21]], OUT, .8); }); bone(c, -7, -58, 0, -52, 4, '#c4c2b6'); bone(c, 7, -58, 1, -52, 4, '#aeaca1'); ell(c, 0, -74, 9, 10, '#bab8ac'); c.beginPath(); c.arc(0, -74, 9, -1, 1.4); c.quadraticCurveTo(6, -72, 4, -82); fs(c, '#8a887e', null); c.beginPath(); c.moveTo(-9, -72); c.quadraticCurveTo(-10, -86, 0, -85); c.quadraticCurveTo(10, -86, 9, -72); c.quadraticCurveTo(6, -80, 0, -80); c.quadraticCurveTo(-6, -80, -9, -72); fs(c, '#a3a196'); ell(c, -3.6, -75, 2, 2.4, OUT, null); ell(c, 3.6, -75, 2, 2.4, OUT, null); line(c, [[-3.6, -72], [-3.6, -64]], '#4f6b2a', 1.6); line(c, [[3.6, -72], [3.6, -67]], '#4f6b2a', 1.6); line(c, [[-1.6, -68.6], [1.6, -68.6]], OUT, .9); ell(c, 0, -89, 9, 3, null, OUT, 4); ell(c, 0, -89, 9, 3, null, BRASS, 2); ell(c, -1, -89.6, 8, 2.6, null, '#f6dc86', .6);
    }); blotch(c, -13, -13, 7, 3.6, '#74953d', 3, OUT); line(c, [[8, -5], [12, -9], [10, -13]], OUT, 1);
  };
  S.tv = function (c, rot) {
    sqShadow(c, .42); legs(c, .33, .03, 6, '#5c3316'); box(c, -.38, -.38, .38, .38, 5, 24, '#7a4a26'); front(c, rot, .38, function () { [-9, 9].forEach(function (x) { panel(c, x - 8, -21, 16, 13, '#8f5a2f'); stud(c, x, -14, 1.5); }); }); side(c, rot, .38, function () { grain(c, -17, -22, 34, 16, 4, '#4b2813', 5); }); lbox(c, rot, -.3, -.34, .28, .34, 24, 62, '#c8702a');
    front(c, rot, .28, function () { rr(c, -15, -59.4, 30, 32.4, 2, '#8f5a2f', OUT, 1); rr(c, -13.6, -57.4, 20.4, 28.4, 6, '#a9c4b6', OUT, 1); skull(c, -3.5, -44, .8, '#5f7a70'); [-52, -44.5].forEach(function (y) { ell(c, 11, y, 2.8, 2.8, '#d3d8d8', OUT, .9); line(c, [[11, y], [12.4, y - 1.8]], OUT, .9); }); [-38, -35, -32].forEach(function (y) { line(c, [[8.6, y], [13.4, y]], OUT, 1.1); }); }); back(c, rot, .3, function () { panel(c, -12, -57, 24, 26, '#7a4a26'); for (var i = 0; i < 4; i++) line(c, [[-8, -52 + i * 5], [8, -52 + i * 5]], OUT, 1.5); }); side(c, rot, .34, function () { grain(c, -12, -60, 24, 34, 5, '#7d4014', 8); });
    rod(c, [[0, -62], [-14, -86]], '#aeb4b6', 1.5); rod(c, [[0, -62], [13, -88]], '#aeb4b6', 1.5); ell(c, 0, -62, 5, 2.6, '#33302d'); eye(c, -14, -87, 3.8); eye(c, 13, -89, 3.8, '#c22f2b');
  };
  D.tv = function (c, rot, t) { front(c, rot, .28, function () { c.save(); rr(c, -13, -57, 19, 27, 5, null, null); c.clip(); c.globalAlpha = .4; c.fillStyle = Math.sin(t * 23) > .2 ? '#eaf4ea' : '#7fa89a'; c.fillRect(-14, -58, 21, 29); c.globalAlpha = .7; c.fillStyle = '#fff'; for (var i = 0; i < 5; i++) c.fillRect(-14, -58 + ((t * 40 + i * 7.3) % 29), 21, 1); c.restore(); }); };
  S.aquarium = function (c) {
    sqShadow(c, .45); box(c, -.42, -.36, .42, .36, 0, 24, '#6b3a1c'); faceY(c, .36, function () { [-10, 10].forEach(function (x) { panel(c, x - 8.6, -21, 17.2, 17, '#7d4826'); stud(c, x + (x < 0 ? 6 : -6), -12, 1.4); }); skull(c, 0, -13, .5, '#f0cc6a'); }); faceX(c, .36, function () { panel(c, -15, -21, 30, 17, '#5c3018'); }); box(c, -.43, -.37, .43, .37, 22, 25, BRASS); box(c, -.4, -.34, .4, .34, 25, 66, { t: '#bfe0cc', l: '#6db49a', r: '#46897a' });
    faceY(c, .34, function () { poly(c, [[-18, -25], [18, -25], [18, -29], [6, -32], [-4, -29], [-18, -31]], '#d0b56a', OUT, .8); [[-13, 0], [12, 1]].forEach(function (p) { c.beginPath(); c.moveTo(p[0], -29); c.quadraticCurveTo(p[0] - 5, -36, p[0], -41); c.quadraticCurveTo(p[0] + 4, -46, p[0] - 1, -52); fs(c, null, OUT, O(2.4)); fs(c, null, '#4c7d2a', 2.4); }); skull(c, 1, -34, .55); gleam(c, -18, -64, 34, 32, .42); }); faceX(c, .34, function () { poly(c, [[-15, -25], [17, -25], [17, -30], [-15, -29]], '#a08a4a', OUT, .8); gleam(c, -14, -63, 28, 30, .28); }); box(c, -.43, -.37, .43, .37, 65, 70, '#4b2813');
  };
  D.aquarium = function (c, rot, t) { faceY(c, .34, function () { var x = Math.sin(t * .9) * 10, d = Math.cos(t * .9) > 0 ? 1 : -1, y = -48 + Math.sin(t * 2) * 3; c.save(); c.translate(x, y); c.scale(d, 1); poly(c, [[-5, 0], [-11, -4], [-11, 4]], '#c8702a', OUT, 1.2); ell(c, 0, 0, 6.5, 4.6, '#e8953a', OUT, 1.3); eye(c, 2, -2, 2.4); eye(c, 5, 1, 1.8, '#c22f2b'); c.restore(); for (var i = 0; i < 3; i++) { var p = (t * .5 + i / 3) % 1; ell(c, -8 + i * 8, -34 - p * 28, 1.4, 1.4, null, '#eafff5', 1); } }); };
  S.fountain_slime = function (c) { shadow(c, 38); cyl(c, 0, 1, 35, 33, 5, '#8a887e'); cyl(c, 0, -3, 32, 34, 9, STONE); for (var i = 0; i < 6; i++) { var a = .35 + i * .49; line(c, [[Math.cos(a) * 34, Math.sin(a) * 17 - 10.6], [Math.cos(a) * 32, Math.sin(a) * 16 - 3]], OUT, .9); } goo(c, 0, -12, 28.6, 13.6, SLIME); cyl(c, 0, -11, 9, 6, 8, '#aeaca1'); cyl(c, 0, -19, 6, 5, 20, '#aeaca1'); [-3, 1].forEach(function (x) { line(c, [[x, -36], [x, -18]], OUT, .8); }); cyl(c, 0, -37, 7, 19, 9, STONE); goo(c, 0, -46, 15.6, 7, SLIME); [[-15, 24], [14, 26], [2, 18]].forEach(function (d) { drip(c, d[0], -43 + (d[0] === 2 ? 5 : 0), d[1], 3.4, SLIME); }); skull(c, 0, -57, 1.1, '#c4c2b6'); blotch(c, 24, -1, 6, 3, '#74953d', 8, OUT); };
  D.fountain_slime = function (c, rot, t) { var i, p; for (i = 0; i < 6; i++) { p = (t * .9 + i / 6) % 1; var s = i % 2 ? 1 : -1; ell(c, s * (3 + p * 13), -62 - Math.sin(p * Math.PI) * 15 + p * 16, 2.6, 3, '#97cf4e', OUT, 1); } for (i = 0; i < 2; i++) { p = (t * .7 + i / 2) % 1; c.save(); c.globalAlpha = 1 - p; ell(c, i ? 14 : -15, -9, 3 + p * 9, 1.5 + p * 4, null, '#d9f0a8', 1.5); c.restore(); } bubbles(c, 0, -46, 13, t, '#c4ee8a', 3); };
  /* ---------- pub, pirate and space decor ---------- */
  S.dartboard = function (c, rot) {
    shadow(c, 24); var b = w(rot, -.34, 0), q = P(b[0], b[1]), t = P(w(rot, -.06, 0)[0], w(rot, -.06, 0)[1], 86);
    function leg() { rod(c, [q, t], '#4d2510', 3.4); }
    function legs2() { plane(c, rot, rot < 2 ? -.02 : .02, function () { rod(c, [[-17, 4], [-4, -94]], PUBW, 4); rod(c, [[17, 4], [4, -94]], PUBW, 4); rod(c, [[-14, -18], [14, -18]], PUBW, 3); rod(c, [[-10, -42], [10, -42]], PUBL, 4.4); stud(c, 0, -92, 3); }); }
    function board() { extrude(c, rot, .02, .13, function (c) { c.beginPath(); c.arc(0, -64, 20.5, 0, TAU); c.closePath(); }, '#241a16', function (c, f) {
      if (!f) { ell(c, 0, -64, 18.5, 18.5, PUBL, OUT, 1); grain(c, -13, -76, 26, 24, 7, '#4d2510', 15); plank(c, -17, -64, 17, -64, 5, PUBW, 3); return; }
      for (var i = 0; i < 16; i++) { c.beginPath(); c.moveTo(0, -64); c.arc(0, -64, 17, i * TAU / 16, (i + 1) * TAU / 16); c.closePath(); fs(c, i % 2 ? '#efe3c0' : '#2a2523', OUT, .5); [[17, 14.4]].forEach(function (r) { c.beginPath(); c.arc(0, -64, r[0], i * TAU / 16, (i + 1) * TAU / 16); c.arc(0, -64, r[1], (i + 1) * TAU / 16, i * TAU / 16, true); c.closePath(); fs(c, i % 2 ? '#c22f2b' : '#2f8a4c', OUT, .5); }); }
      ell(c, 0, -64, 17, 17, null, '#d3dadb', .9); ell(c, 0, -64, 10.4, 10.4, '#f7f0dc', OUT, 1.4); [[-9, -68, -5, -66], [8, -69.6, 5, -67], [-6.6, -57, -4, -60], [7.6, -58.6, 5, -61]].forEach(function (v) { line(c, [[v[0], v[1]], [v[2], v[3]]], '#c22f2b', 1); }); ell(c, 0, -64, 5.4, 5.4, '#8fc23a', OUT, 1); ell(c, 0, -64, 2.7, 2.7, OUT, null); ell(c, -2.6, -66.8, 1.6, 1.6, '#fff', null);
      [[1, -63, 13, -56, '#c22f2b'], [-13, -58, -8, -48, '#e3b23a'], [10, -76, 18, -84, GREEN]].forEach(function (d) { rod(c, [[d[0], d[1]], [(d[0] + d[2]) / 2, (d[1] + d[3]) / 2]], '#c3c9ca', 1.4); var a = Math.atan2(d[3] - d[1], d[2] - d[0]); c.save(); c.translate(d[2], d[3]); c.rotate(a); poly(c, [[-5, 0], [-2, -3], [4, -3.4], [1.6, 0], [4, 3.4], [-2, 3]], d[4], OUT, .9); line(c, [[-5, 0], [1.6, 0]], OUT, .7); c.restore(); });
    }, '#241a16'); }
    function slate() { plane(c, rot, rot < 2 ? .07 : .1, function () { rr(c, -11, -36, 22, 16, 1, PUBL, OUT, 1.1); rr(c, -9, -34, 18, 12, .6, '#2c3a36', OUT, .9); if (rot < 2) { [-6, -4, -2, 0].forEach(function (x) { line(c, [[x, -31.6], [x, -25]], '#eef3ea', 1); }); line(c, [[-7.4, -26], [1.6, -30.6]], '#eef3ea', 1); skull(c, 5.4, -28.6, .34, '#eef3ea'); } }); }
    if (rot < 2) { leg(); legs2(); slate(); board(); } else { board(); slate(); legs2(); leg(); }
  };
  S.bar_cabinet = function (c, rot) {
    var hw = .42, dp = .29; poly(gc || c, [P(-hw, -hw), P(hw + .06, -hw), P(hw + .06, hw + .06), P(-hw, hw + .06)], 'rgba(20,16,12,.3)', null);
    lbox(c, rot, -dp - .02, -hw - .02, dp + .02, hw + .02, 0, 5, '#3b1d0d'); lbox(c, rot, -dp, -hw, dp, hw, 5, 92, PUBW); lbox(c, rot, -dp - .04, -hw - .04, dp + .04, hw + .04, 90, 94, BRASS); lbox(c, rot, -dp - .02, -hw - .02, dp + .02, hw + .02, 94, 99, PUBL);
    front(c, rot, dp, function () {
      rr(c, -18, -87, 36, 55, 1, '#26120a', OUT, 1.2);
      [[-70, [[-13.6, 13, GREEN, 1], [-6.6, 11, '#c0641c', 0], [.4, 14, '#8e2430', 1], [7.2, 12, '#d8a23a', 0], [13.8, 13, GREEN, 1]]], [-52, [[-13.4, 12, '#8e2430', 0], [-6, 14, '#d8a23a', 1], [7.6, 13, GREEN, 0], [14, 11, '#4a7f96', 1]]], [-34.6, [[-13.6, 13, '#d8a23a', 1], [-6.8, 13, GREEN, 0], [0, 12, '#4a7f96', 1], [7, 14, '#8e2430', 0], [13.8, 12, '#c0641c', 1]]]].forEach(function (s) { s[1].forEach(function (b) { bottle(c, b[0], s[0], b[1], 5.8, b[2], b[3]); }); c.fillStyle = PUBL; c.fillRect(-18, s[0], 36, 2.6); line(c, [[-18, s[0]], [18, s[0]]], OUT, .8); line(c, [[-18, s[0] + 2.6], [18, s[0] + 2.6]], OUT, .8); });
      rr(c, -2.6, -63, 8, 11, 2.4, '#cfe6dc', OUT, .9); eye(c, 1.4, -57, 2.9, '#c22f2b'); rr(c, -2.6, -65, 8, 2.8, .8, '#8a857c', OUT, .8);
      gleam(c, -18, -87, 34, 53, .2); rr(c, -18, -87, 36, 55, 1, null, OUT, 2.8); rr(c, -18, -87, 36, 55, 1, null, BRASS, 1.4); line(c, [[0, -87], [0, -81]], BRASS, 1.2);
      [-9.4, 9.4].forEach(function (x) { panel(c, x - 8.6, -28, 17.2, 20, GREEN); rr(c, x - 5.6, -25, 11.2, 14, 2, null, BRASS, 1.1); stud(c, x + (x < 0 ? 6.8 : -6.8), -18, 1.6, '#f0cc6a'); });
    });
    back(c, rot, dp, function () { slats(c, -20, -89, 40, 84, 5); for (var i = 0; i < 5; i++) grain(c, -19 + i * 8, -86, 6, 78, 2, '#3b1d0d', 21 + i); plank(c, -18, -74, 18, -70, 5, PUBL, 4); plank(c, -18, -24, 18, -27, 5, PUBL, 7); });
    side(c, rot, hw, function () { panel(c, -11, -86, 22, 50, '#7d421f'); rr(c, -7.6, -82, 15.2, 42, 7, '#5a2c13', OUT, 1); grain(c, -6, -76, 12, 32, 4, '#35180a', 5); panel(c, -11, -31, 22, 23, '#7d421f'); gleam(c, -7, -80, 13, 36, .16); });
    plane(c, rot, 0, function () { c.beginPath(); c.moveTo(-15, -99); c.bezierCurveTo(-12, -107, -8, -101, -6, -108); c.quadraticCurveTo(0, -116, 6, -108); c.bezierCurveTo(8, -101, 12, -107, 15, -99); c.closePath(); fs(c, PUBL, OUT, 1.4); skull(c, 0, -107, .62, '#f0cc6a'); });
  };
  function parrot(c, t) { // t: undefined for the still sprite
    var B = '#ece2c6';
    [[-9, -50, -17, -34, '#b3271f'], [-7, -49, -12, -30, '#2f8a4c'], [-5, -49, -8, -33, '#e3b23a']].forEach(function (f) { c.beginPath(); c.moveTo(f[0] - 1.6, f[1]); c.quadraticCurveTo(f[2] - 4, (f[1] + f[3]) / 2, f[2], f[3]); c.quadraticCurveTo(f[2] + 3, (f[1] + f[3]) / 2, f[0] + 1.6, f[1]); c.closePath(); fs(c, f[4], OUT, 1); line(c, [[f[0], f[1]], [f[2], f[3] - 2]], shade(f[4], .4), .7); });
    rod(c, [[-3, -58], [-2, -46]], B, 2.2); rod(c, [[3, -58], [4, -46]], B, 2.2); [-2, 4].forEach(function (x) { [-2, 0, 2].forEach(function (k) { rod(c, [[x, -47], [x + k, -43.6]], B, 1.3); }); });
    rod(c, [[-7, -54], [-3, -64], [1, -74], [4, -80]], B, 3); [[-59, 9], [-64, 11], [-69, 10]].forEach(function (r, i) { c.beginPath(); c.moveTo(-3 + i * 2, r[0] - 1); c.quadraticCurveTo(r[1] + 3, r[0] - 3, 6 + i, r[0] + 5); fs(c, null, OUT, 4); fs(c, null, B, 2); });
    c.beginPath(); c.moveTo(-1, -73); c.quadraticCurveTo(-16, -74, -17, -56); c.lineTo(-13, -60); c.lineTo(-12, -53); c.lineTo(-9, -59); c.lineTo(-6, -55); c.quadraticCurveTo(-3, -62, -1, -73); c.closePath(); fs(c, '#2f8a4c', OUT, 1.2); [[-13, -60, -6, -70], [-9, -59, -4, -69]].forEach(function (l) { line(c, [[l[0], l[1]], [l[2], l[3]]], '#174a28', .9); }); line(c, [[-14, -64], [-9, -70]], '#8be0a0', 1.2); bone(c, -2, -73, -9, -66, 2);
    c.beginPath(); c.moveTo(13, -88); c.quadraticCurveTo(26, -88, 23, -73); c.quadraticCurveTo(20, -79, 12, -80); c.closePath(); fs(c, '#e2a52a', OUT, 1.3); line(c, [[15, -86], [20, -84]], '#fff0b8', 1.3); poly(c, [[11, -79], [18, -77], [14, -74], [9, -76]], '#b87a18', OUT, 1);
    ell(c, 5, -86, 10, 9.4, B, OUT, 1.4); c.beginPath(); c.arc(5, -86, 9, .5, 2.2); c.quadraticCurveTo(5, -80, 12.8, -81.6); fs(c, '#c7b78e', null); ell(c, 8.4, -86, 3.6, 4, OUT, null); ell(c, 8.8, -86, 1.6, 1.6, '#ff5a3a', null);
    c.beginPath(); c.moveTo(-5.4, -88); c.quadraticCurveTo(-3, -99, 6, -97); c.quadraticCurveTo(13, -96, 14, -91); c.quadraticCurveTo(4, -93, -5.4, -88); c.closePath(); fs(c, '#b3271f', OUT, 1.2); [[0, -93], [5, -95], [10, -93.6]].forEach(function (p) { ell(c, p[0], p[1], .9, .9, '#f7e8d0', null); }); poly(c, [[-5, -89], [-12, -91], [-10, -86], [-13, -82], [-5, -86]], '#8f1c16', OUT, 1);
  }
  S.parrot_bones = function (c, rot) {
    shadow(c, 23); cyl(c, 0, 0, 19, 16, 5, '#86694a'); c.beginPath(); c.ellipse(0, -2, 18.4, 9.2, 0, 0, Math.PI); fs(c, null, OUT, 3.6); fs(c, null, '#6a6a6c', 2); cyl(c, 0, -5, 9, 5, 5, GOLD); rod(c, [[0, -9], [0, -42]], '#927450', 5); [-20, -23, -26].forEach(function (y) { rope(c, -3.4, y + 1, 3.4, y - 1, 2.4); });
    flip(c, rot, function () { rod(c, [[-20, -42], [20, -42]], '#927450', 5); [-20, 20].forEach(function (x) { stud(c, x, -42, 3.4, GOLD); }); line(c, [[15, -40], [15, -34]], OUT, 1.6); poly(c, [[9, -34], [21, -34], [19, -27], [11, -27]], GOLD, OUT, 1.1); eye(c, 13, -35, 2.6); eye(c, 17.4, -35.4, 2.4, '#c22f2b'); poly(c, [[9, -34], [21, -34], [19, -27], [11, -27]], GOLD, OUT, 1.1); line(c, [[11, -32.4], [17, -32.4]], '#fff0b8', 1); parrot(c); });
    skull(c, -9, 2, .5); coin(c, 9, 4, 3.4);
  };
  D.parrot_bones = function (c, rot, t) { flip(c, rot, function () { c.save(); c.globalAlpha = .35 + .35 * Math.sin(t * 4); ell(c, 8.8, -86, 3.1, 3.4, '#ff7a4a', null); ell(c, 8.8, -86, 1.4, 1.4, '#ffe9a0', null); c.restore(); var p = (t * .16) % 1; if (p < .6) { var q = p / .6; c.save(); c.globalAlpha = Math.min(1, (1 - q) * 3); c.translate(-14 + Math.sin(q * 11) * 6, -52 + q * 50); c.rotate(Math.sin(q * 11) * .7); c.beginPath(); c.moveTo(-5, 0); c.quadraticCurveTo(0, -3.6, 5, 0); c.quadraticCurveTo(0, 3, -5, 0); fs(c, '#2f8a4c', OUT, 1); line(c, [[-5, 0], [4, 0]], '#8be0a0', .7); c.restore(); } }); };
  S.treasure_chest = function (c, rot) {
    var W2 = '#8a5a2e', i; poly(gc || c, [P(-.42, -.42), P(.46, -.42), P(.46, .46), P(-.42, .46)], 'rgba(20,16,12,.3)', null);
    function lid() { extrude(c, rot, -.38, -.27, function (c) { c.beginPath(); c.moveTo(-21, -24); c.lineTo(-21, -46); c.quadraticCurveTo(-20, -60, 0, -61); c.quadraticCurveTo(20, -60, 21, -46); c.lineTo(21, -24); c.closePath(); }, '#5a371a', function (c, f) {
      if (f) { c.beginPath(); c.moveTo(-17, -24); c.lineTo(-17, -45); c.quadraticCurveTo(-16, -56, 0, -57); c.quadraticCurveTo(16, -56, 17, -45); c.lineTo(17, -24); c.closePath(); fs(c, '#7c1f2a', OUT, 1); c.save(); c.clip(); poly(c, [[17, -58], [17, -24], [2, -24], [11, -36]], '#4f101a', null); [[-9, -48], [0, -51], [9, -48], [-9, -38], [0, -41]].forEach(function (p) { stud(c, p[0], p[1], 1.1); }); line(c, [[-14, -34], [-14, -45], [-10, -51]], '#d8788f', 1.4); c.restore(); }
      else { [-38, -48].forEach(function (y) { line(c, [[-20.4, y], [20.4, y]], OUT, 1); }); grain(c, -19, -57, 38, 32, 7, '#4a2c12', 33); [-12, 12].forEach(function (x) { poly(c, [[x - 2.8, -24], [x - 2.8, -58], [x + 2.8, -58], [x + 2.8, -24]], GOLD, OUT, 1.1); [-52, -42, -30].forEach(function (y) { ell(c, x, y, 1.1, 1.1, '#7a5410', null); }); }); skull(c, 0, -42, .78, '#f0cc6a'); }
    }, W2); }
    function body() {
      lbox(c, rot, -.3, -.44, .36, .44, 0, 26, W2);
      front(c, rot, .36, function () { [-17, -8.6].forEach(function (y) { line(c, [[-21, y], [21, y]], OUT, 1); }); grain(c, -20, -25, 40, 24, 8, '#4a2c12', 23); rr(c, -21, -26, 42, 4, .6, GOLD, OUT, 1); [-14.6, 14.6].forEach(function (x) { rr(c, x - 2.8, -26, 5.6, 26, .4, GOLD, OUT, 1.1); [-20, -12, -4].forEach(function (y) { ell(c, x, y, 1.1, 1.1, '#7a5410', null); }); line(c, [[x - 1.6, -22], [x - 1.6, -4]], '#fff0b8', .8); }); skull(c, 0, -16, 1, '#f0cc6a'); rr(c, -2, -11, 4, 5, 1, OUT, null); });
      back(c, rot, .3, function () { [-17, -8.6].forEach(function (y) { line(c, [[-21, y], [21, y]], OUT, 1); }); grain(c, -20, -25, 40, 24, 8, '#4a2c12', 29); [-12, 12].forEach(function (x) { rr(c, x - 2.8, -26, 5.6, 26, .4, GOLD, OUT, 1.1); ell(c, x, -18, 1.1, 1.1, '#7a5410', null); ell(c, x, -6, 1.1, 1.1, '#7a5410', null); }); });
      side(c, rot, .44, function () { [-17, -8.6].forEach(function (y) { line(c, [[-15, y], [16, y]], OUT, 1); }); rod(c, [[-6, -17], [-5, -10], [5, -10], [6, -17]], '#6a6a6c', 2.4); stud(c, -6, -17, 1.8, GOLD); stud(c, 6, -17, 1.8, GOLD); });
    }
    function gold() {
      var q = P(w(rot, .03, 0)[0], w(rot, .03, 0)[1], 26), r = rng(8), l = []; c.save(); c.translate(q[0], q[1]); c.beginPath(); c.moveTo(-33, 0); c.quadraticCurveTo(-14, -16, 0, -18); c.quadraticCurveTo(16, -15, 33, 0); c.quadraticCurveTo(14, 17, 0, 16); c.quadraticCurveTo(-14, 16, -33, 0); c.closePath(); fs(c, '#c98f1e', OUT, 1.2);
      for (i = 0; i < 40; i++) { var x = (r() * 2 - 1) * 27, m = 13 * (1 - Math.abs(x) / 33); l.push([x, -m * 1.05 + r() * m * 2.05]); } l.sort(function (a, b) { return a[1] - b[1]; }).forEach(function (p) { coin(c, p[0], p[1], 3.7); });
      skull(c, 9, -11, 1.02); poly(c, [[3, -17], [2, -26], [6, -21.6], [9.6, -28], [13, -21.6], [17.4, -25], [15.6, -16.6]], '#f2c84a', OUT, 1.2); [[6, -19, '#c22f2b'], [9.6, -19.6, CYAN], [13, -19, '#c22f2b']].forEach(function (g) { ell(c, g[0], g[1], 1.4, 1.4, g[2], OUT, .7); });
      poly(c, [[-14, -10], [-10, -15], [-4, -15], [-1, -10], [-7.6, -2]], '#d2304a', OUT, 1.2); line(c, [[-14, -10], [-1, -10]], '#7c1228', .9); line(c, [[-10, -15], [-7.6, -10], [-7.6, -2]], '#ff9fb0', .9); poly(c, [[-22, 1], [-18, -3], [-14, 1], [-18, 6]], '#3fc06a', OUT, 1); line(c, [[-20, 0], [-18, -2]], '#d6ffe0', 1); line(c, [[2, 4], [8, 7], [15, 5], [21, 0]], OUT, 4.6); [[2, 4], [6, 6.2], [10, 6.8], [14, 5.4], [18, 3], [21, 0]].forEach(function (p) { ell(c, p[0], p[1], 2, 2, '#f4efe4', OUT, .8); }); c.restore();
    }
    if (rot < 2) { lid(); body(); gold(); } else { body(); gold(); lid(); }
  };
  S.cannon = function (c, rot) {
    sqShadow(c, .4); var i, n = 36, M = '#4b5058', near = rot < 2;
    function at(s) { var p = w(rot, -.4 + .84 * s, 0); return P(p[0], p[1], 31 + s * 13); }
    function rad(s) { return 13 - s * 4.4 + (s < .06 ? -3 + s * 50 : 0) + (s > .93 ? 2.6 : 0); }
    function balls() { [[-31, 1], [-23, 5], [-27, -5]].forEach(function (p) { ell(c, p[0], p[1] - 3.4, 4.8, 4.8, '#33363c', OUT, 1.1); ell(c, p[0] - 1.6, p[1] - 5.2, 1.5, 1.1, '#cfd5da', null); }); }
    function wheel(x) { [-2.4, -1.2, 0].forEach(function (k) { c.save(); c.translate(k, -k * .4); ell(c, x, -9, 9, 9, '#5e4630', OUT, 1.2); c.restore(); }); ell(c, x, -9, 9, 9, '#6a6a6c', OUT, 1.2); ell(c, x, -9, 7, 7, '#a88a63', OUT, 1); line(c, [[x - 6.6, -9], [x + 6.6, -9]], OUT, 1); line(c, [[x, -15.6], [x, -2.4]], OUT, 1); stud(c, x, -9, 2.3, GOLD); }
    lbox(c, rot, -.4, -.25, .32, .25, 9, 17, '#86694a');
    function cheek(v0, v1) { lbox(c, rot, -.4, v0, -.14, v1, 16, 23, '#927450'); lbox(c, rot, -.14, v0, .3, v1, 16, 31, '#a88a63'); }
    var far = rot === 0 || rot === 3 ? [[-.27, -.17], [.17, .27]] : [[.17, .27], [-.27, -.17]]; cheek(far[0][0], far[0][1]);
    var pts = []; for (i = 0; i <= n; i++) pts.push(near ? i / n : 1 - i / n);
    if (!near) plane(c, rot, .42, function () { ell(c, 0, -34, 5, 5, M, OUT, 1); });
    function pass(col, dr, dx, dy) { pts.forEach(function (s) { var p = at(s), r = rad(s) * (dr < 0 ? 1 + dr : 1) + (dr > 0 ? dr : 0); ell(c, p[0] + dx * rad(s), p[1] + dy * rad(s), r, r, col, null); }); }
    pass(OUT, 1.2, 0, 0); pass(shade(M, -.35), 0, 0, 0); pass(M, -.16, -.13, -.15); pass(shade(M, .22), -.62, -.3, -.42); pass(shade(M, .75), -.88, -.36, -.56);
    [.14, .5, .8].forEach(function (s) { var p = at(s), r = rad(s) + 1; var f = near ? 1 : -1, u = w(rot, 1, 0), dx = (u[0] - u[1]) * 1.6 * f, dy = (u[0] + u[1]) * .8 * f; var a = Math.atan2(dy, dx); [[OUT, 5.4], [GOLD, 3.2]].forEach(function (k) { c.beginPath(); c.ellipse(p[0], p[1], r * .5, r, a, -Math.PI / 2, Math.PI / 2); fs(c, null, k[0], k[1]); }); c.beginPath(); c.ellipse(p[0], p[1], r * .5, r, a, dx > 0 ? -1.2 : .5, dx > 0 ? -.5 : 1.2); fs(c, null, '#fff0b8', 1); });
    if (near) { plane(c, rot, .44, function () { ell(c, 0, -44, 11.4, 11.4, GOLD, OUT, 1.3); c.beginPath(); c.arc(0, -44, 10, 3.3, 4.7); fs(c, null, '#fff0b8', 1.2); ell(c, 0, -44, 7.4, 7.4, '#15110f', OUT, 1.1); eye(c, -2.6, -43, 1.9, '#ff8a3a'); eye(c, 2.8, -43, 1.9, '#ff8a3a'); }); }
    else { var b = at(0), u = w(rot, -1, 0), kx = (u[0] - u[1]) * 11, ky = (u[0] + u[1]) * 5.5; ell(c, b[0], b[1], 9.4, 10, GOLD, OUT, 1.2); rod(c, [[b[0], b[1]], [b[0] + kx * .8, b[1] + ky * .8]], GOLD, 4); stud(c, b[0] + kx, b[1] + ky, 4.2, GOLD); var z = at(.16); line(c, [[z[0], z[1] - 13], [z[0] + 3, z[1] - 19], [z[0] - 1, z[1] - 23]], OUT, 3.2); line(c, [[z[0], z[1] - 13], [z[0] + 3, z[1] - 19], [z[0] - 1, z[1] - 23]], '#d6b272', 1.7); }
    cheek(far[1][0], far[1][1]); side(c, rot, .27, function () { wheel(rot === 0 || rot === 3 ? -11 : 11); wheel(rot === 0 || rot === 3 ? 9 : -9); skull(c, rot === 0 || rot === 3 ? 4 : -4, -25, .42, '#f0cc6a'); });
    balls();
  };
  S.planet_globe = function (c) {
    shadow(c, 25); cyl(c, 0, 0, 23, 20, 6, DARK); c.beginPath(); c.ellipse(0, -3, 21.6, 10.6, 0, .06, Math.PI - .06); fs(c, null, OUT, 3.6); fs(c, null, CYAN, 1.9); cyl(c, 0, -6, 17, 11, 12, WHITE); [-8, 0, 8].forEach(function (x, i) { ell(c, x, -8.6 - Math.abs(x) * .2 + 5, 1.8, 1.8, ['#c22f2b', '#f0b52e', '#7ed04a'][i], OUT, .9); }); cyl(c, 0, -18, 11, 19, 7, '#aebac0', DARK); ell(c, 0, -25, 14, 6.4, '#2c8ea0', OUT, 1); ell(c, 0, -25, 9, 3.8, '#c9ffff', null);
    poly(c, [[-9, -26], [9, -26], [15, -46], [-15, -46]], 'rgba(120,236,242,.45)', null); [-1, 1].forEach(function (s) { line(c, [[s * 9, -26], [s * 15, -46]], '#c9ffff', 1); });
    var y = -66; c.save(); c.translate(0, y); c.rotate(-.22);
    function ring(a, b) { [[31, 8.6, OUT, 8.4], [31, 8.6, '#d9a043', 6.2], [32.4, 9.2, '#f3d58a', 1.4], [29.6, 8, '#8a5a1c', 1.1]].forEach(function (r) { c.beginPath(); c.ellipse(0, 0, r[0], r[1], 0, a, b); fs(c, null, r[2], r[3]); }); }
    ring(Math.PI, TAU); ell(c, 0, 0, 20, 20, '#7c9a52', OUT, 1.5); c.save(); c.beginPath(); c.arc(0, 0, 19.3, 0, TAU); c.clip(); c.beginPath(); c.arc(0, 0, 21, 0, TAU); c.arc(-6, -7, 21, 0, TAU, true); fs(c, '#4b6630', null); [[-12, -13, 7, 3], [13, -9, 6, 4], [-14, 9, 6, 4], [9, 14, 7, 3]].forEach(function (b, i) { blotch(c, b[0], b[1], b[2], b[3], i % 2 ? '#a3bf6c' : '#5d7a3a', 50 + i, '#3e5626'); });
    [[-7, -3], [7, -3]].forEach(function (p) { ell(c, p[0], p[1], 5, 5.4, '#26331a', OUT, 1); c.beginPath(); c.arc(p[0], p[1], 4.2, .3, 2); fs(c, null, '#8fae5c', 1); }); poly(c, [[0, 2], [-2, 5.6], [2, 5.6]], '#26331a', null); line(c, [[-4, -20], [-1, -14], [-4, -11], [0, -8]], OUT, 1.2); line(c, [[-1, -14], [3, -13]], OUT, 1); c.beginPath(); c.ellipse(-8, -11, 6, 3.4, -.6, 0, TAU); fs(c, 'rgba(255,255,235,.55)', null); c.restore(); ring(0, Math.PI); c.restore();
  };
  D.planet_globe = function (c, rot, t) {
    var a = t * 1.1, x = Math.cos(a) * 27, y = -66 + Math.sin(a) * 9 - x * .5; c.save(); c.globalAlpha = .3 + .25 * Math.sin(t * 5); ell(c, 0, -25, 7, 2.8, '#ffffff', null); c.restore();
    if (Math.sin(a) > -.25 || Math.hypot(x, y + 66) > 26) { ell(c, x, y, 3.8, 3.8, '#cfd4d6', OUT, 1.4); ell(c, x + 1, y + 1, 1.1, 1.1, '#8a9094', null); ell(c, x - 1.3, y - 1.4, .9, .9, '#fff', null); }
    for (var i = 0; i < 3; i++) { var p = (t * .5 + i / 3) % 1; c.save(); c.globalAlpha = 1 - p; ell(c, (i - 1) * 7, -27 - p * 18, 1.2, 1.2, '#eaffff', null); c.restore(); }
  };
  S.alien_tube = function (c, rot) {
    shadow(c, 27); cyl(c, 0, 1, 26, 24, 6, DARK); cyl(c, 0, -4, 23, 23, 13, WHITE); c.beginPath(); c.ellipse(0, -14, 23, 11.5, 0, .04, Math.PI - .04); fs(c, null, OUT, 3.8); fs(c, null, CYAN, 2);
    faceY(c, .34, function () { rr(c, -8, -13.4, 16, 8, 1.2, '#123640', OUT, 1); text(c, '51', 0, -9, 7, '#8df0a0'); }); faceX(c, .34, function () { [[-6, '#c22f2b'], [0, '#f0b52e'], [6, '#7ed04a']].forEach(function (b) { ell(c, b[0], -9, 2, 2, b[1], OUT, .9); }); });
    c.beginPath(); c.moveTo(-20, -18); c.lineTo(-20, -84); c.ellipse(0, -84, 20, 10, 0, Math.PI, TAU); c.lineTo(20, -18); c.ellipse(0, -18, 20, 10, 0, 0, Math.PI); c.closePath(); fs(c, '#56c98a', OUT, 1.4); c.save(); c.clip(); poly(c, [[8, -100], [22, -100], [22, 0], [8, 0]], '#2f9a68', null); ell(c, 0, -80, 20, 9, '#8ef0b8', '#1d6a48', 1); ell(c, 0, -18, 20, 10, null, '#1d6a48', 1); c.restore();
    flip(c, rot, function () {
      var G2 = '#b7c0b4', G3 = '#7d897c'; [[-4, -30, -6, -14], [4, -30, 5, -13]].forEach(function (l) { rod(c, [[l[0], l[1]], [l[0] * 1.3, -22], [l[2], l[3]]], G2, 3.2); }); rod(c, [[-6, -43], [-11, -35], [-9, -26]], G2, 2.8); [-11, -9, -7].forEach(function (x) { rod(c, [[-9, -26], [x, -22]], G2, 1.4); });
      c.beginPath(); c.moveTo(-6.6, -46); c.quadraticCurveTo(-8, -34, -5.4, -28); c.quadraticCurveTo(0, -25, 5.4, -28); c.quadraticCurveTo(8, -34, 6.6, -46); c.closePath(); fs(c, G2, OUT, 1.3); poly(c, [[2, -46], [6.4, -46], [6.6, -30], [1, -27]], G3, null); line(c, [[-3, -40], [3, -39]], '#4b564a', 1); line(c, [[-3, -36], [3, -35]], '#4b564a', 1); line(c, [[0, -43], [0, -31]], '#4b564a', 1); [-41, -37, -33].forEach(function (y) { line(c, [[-1.6, y], [1.6, y]], '#4b564a', .8); });
      c.beginPath(); c.moveTo(0, -44); c.bezierCurveTo(-6, -45, -15, -55, -15, -64); c.bezierCurveTo(-15, -75, -7, -79, 0, -79); c.bezierCurveTo(8, -79, 15, -74, 15, -64); c.bezierCurveTo(15, -55, 6, -45, 0, -44); c.closePath(); fs(c, G2, OUT, 1.5); c.save(); c.clip(); c.beginPath(); c.moveTo(15, -76); c.lineTo(16, -44); c.lineTo(-3, -43); c.quadraticCurveTo(10, -54, 9, -78); c.closePath(); fs(c, G3, null); blotch(c, 7, -75, 6, 4, '#d9788a', 6, OUT); c.restore(); line(c, [[3, -77], [6, -72], [10, -72]], '#7c2436', 1);
      [-1, 1].forEach(function (s) { c.save(); c.translate(s * 7, -60); c.rotate(s * .5); ell(c, 0, 0, 4.4, 6.6, '#17130f', OUT, 1); ell(c, -1.3, -2.8, 1.3, 1.9, '#fff', null); ell(c, 1, 3, .8, 1, '#7fe8c0', null); c.restore(); }); line(c, [[-3, -49], [0, -48], [3.4, -49.6]], OUT, 1.1); ell(c, -8, -73, 3.4, 1.8, 'rgba(255,255,245,.75)', null);
    });
    poly(c, [[-17, -24], [-17, -84], [-11.6, -82], [-11.6, -20]], 'rgba(255,255,255,.42)', null); poly(c, [[-9, -19], [-9, -81], [-7, -80.6], [-7, -18.600]], 'rgba(255,255,255,.36)', null);
    cyl(c, 0, -84, 23, 23, 5, WHITE); cyl(c, 0, -89, 20, 15, 6, DARK); ell(c, 0, -95, 6, 2.8, CYAN, OUT, 1); [[-16, -88], [16, -88], [0, -78.4]].forEach(function (p) { stud(c, p[0], p[1] + 1.6, 1.4, '#aebac0'); });
  };
  D.alien_tube = function (c, rot, t) {
    bubbles(c, 0, -76, 12, t, '#d8ffe8', 3); for (var i = 0; i < 4; i++) { var p = (t * .35 + i / 4) % 1; ell(c, (i % 2 ? 1 : -1) * (13 + i % 3), -22 - p * 54, 1.5, 1.5, null, '#e4ffef', 1); }
    flip(c, rot, function () { var k = (t * .13) % 1 < .5 ? Math.sin(t * 7) * 3 : 0, h = [15 + k * .6, -51]; rod(c, [[6, -43], [12, -40], h], '#a4aea2', 2.6); [-2.4, 0, 2.4].forEach(function (x) { rod(c, [h, [h[0] + x + k * .3, h[1] - 4.4]], '#a4aea2', 1.3); }); });
  };
  S.gargoyle = function (c, rot) {
    sqShadow(c, .38); box(c, -.34, -.34, .34, .34, 0, 8, '#6b6a62'); box(c, -.27, -.27, .27, .27, 8, 28, '#807e75'); faceY(c, .27, function () { panel(c, -9, -25, 18, 14, '#8f8d83'); line(c, [[8, -27], [4, -20], [7, -14]], OUT, .9); }); box(c, -.32, -.32, .32, .32, 28, 33, '#8a887e'); flip(c, rot, function () {
      [-1, 1].forEach(function (s) { poly(c, [[s * 5, -56], [s * 20, -86], [s * 36, -72], [s * 28, -66], [s * 29, -56], [s * 20, -58], [s * 16, -48]], s < 0 ? '#9a988e' : '#5f5e57'); line(c, [[s * 20, -84], [s * 28, -66]], OUT, 1); line(c, [[s * 20, -84], [s * 20, -59]], OUT, 1); line(c, [[s * 20, -84], [s * 8, -55]], s < 0 ? '#c9c7bb' : '#8a887e', 1.2); }); c.beginPath(); c.moveTo(-10, -58); c.quadraticCurveTo(-19, -42, -14, -32); c.quadraticCurveTo(0, -26, 14, -32); c.quadraticCurveTo(19, -42, 10, -58); c.closePath(); fs(c, cel(c, -16, 16, '#807e75')); [-46, -42, -38].forEach(function (y) { line(c, [[-4, y], [0, y + 1], [4, y]], OUT, .9); }); [-9, 9].forEach(function (x) { ell(c, x, -32, 6, 4, '#9a988e'); line(c, [[x - 2, -32], [x - 2, -29]], OUT, 1); line(c, [[x + 2, -32], [x + 2, -29]], OUT, 1); });
      poly(c, [[-9, -72], [-17, -88], [-3, -79]], '#c4c2b6'); poly(c, [[9, -72], [17, -88], [3, -79]], '#a3a196'); ell(c, 0, -68, 13, 11, '#989689'); c.beginPath(); c.arc(0, -68, 12, -.8, 1.5); c.quadraticCurveTo(9, -66, 8, -77); fs(c, '#6b6a62', null); poly(c, [[-10, -75], [-1, -70], [-9, -67]], '#f0b82e', OUT, 1); poly(c, [[10, -75], [1, -70], [9, -67]], '#f0b82e', OUT, 1); line(c, [[-11, -76], [-1, -71.4], [1, -71.4], [11, -76]], OUT, 1.8); line(c, [[-7, -62], [0, -60], [7, -62]], OUT, 1.6); poly(c, [[-5, -62], [-2, -61], [-4, -57]], '#f7f3e4', OUT, .8); poly(c, [[5, -62], [2, -61], [4, -57]], '#f7f3e4', OUT, .8);
    });
  };
  S.disco = function (c) {
    shadow(c, 24); cyl(c, 0, 0, 17, 14, 5, IRON); rod(c, [[0, -5], [0, -58]], '#aeb4b6', 4); ell(c, 0, -76, 21, 21, '#a9b0b3'); c.save(); c.beginPath(); c.arc(0, -76, 21, 0, TAU); c.clip(); var cs = ['#d99ab0', '#a6d3d8', '#efe0a0', '#e8ecea', '#6a7275', '#5a6265']; for (var j = 0; j < 7; j++) for (var i = 0; i < 7; i++) { var n = (i * 3 + j * 5) % 7, dark = i + j > 7; if (n < 4 || dark) { c.fillStyle = dark ? cs[4 + n % 2] : cs[n]; c.fillRect(-21 + i * 6, -97 + j * 6, 6, 6); } } for (i = -3; i < 4; i++) { c.beginPath(); c.ellipse(0, -76, Math.abs(i) * 6.6 + .1, 21, 0, 0, TAU); fs(c, null, OUT, .8); line(c, [[-21, -76 + i * 6], [21, -76 + i * 6]], OUT, .8); } c.restore(); ell(c, 0, -76, 21, 21, null); poly(c, [[-14, -86], [-7, -91], [-5, -87], [-12, -82]], '#fff', null); cyl(c, 0, -96, 4, 3, 4, BRASS); skull(c, 0, -50, .6);
  };
  D.disco = function (c, rot, t) { for (var i = 0; i < 5; i++) { var a = t * 1.3 + i * TAU / 5, k = Math.abs(Math.sin(t * 5 + i * 2)), x = Math.cos(a) * 17, y = -76 + Math.sin(a * 1.3) * 15, s = 2 + k * 5; line(c, [[x - s, y], [x + s, y]], '#fff', 1.4); line(c, [[x, y - s], [x, y + s]], '#fff', 1.4); c.save(); c.globalAlpha = .4; ell(c, Math.cos(a) * 34, 2 + Math.sin(a) * 15, 6, 3, ['#e59ab4', '#9ad8e0', '#f6e48a', '#f4f4ec', '#b4e08a'][i], null); c.restore(); } };
  function plinth(c, z, base, col, plate) { sqShadow(c, .36); box(c, -.32, -.32, .32, .32, 0, 7, base); box(c, -.24, -.24, .24, .24, 7, z, col); box(c, -.3, -.3, .3, .3, z, z + 5, base); faceX(c, .24, function () { line(c, [[-7, -z + 5], [-2, -z + 12], [-6, -12]], shade(col, -.55), .9); line(c, [[8, -12], [4, -z + 9]], shade(col, -.55), .8); }); faceY(c, .24, function () { rr(c, -8, -z + 5, 16, 10, 1, plate, OUT, 1); line(c, [[-6, -z + 6.6], [5, -z + 6.6]], '#fff3c0', .8); }); }
  S.golden_brain = function (c) { plinth(c, 34, '#33302d', '#e6e2d6', BRASS); faceY(c, .24, function () { text(c, '#1', 0, -23.6, 8, OUT); }); cyl(c, 0, -39, 12, 8, 4, BRASS); brain(c, 0, -53, 1.35, '#e0a428'); ell(c, -9, -65, 5, 1.8, '#fff6c8', null); };
  D.golden_brain = function (c, rot, t) { for (var i = 0; i < 3; i++) { var p = (t * .6 + i / 3) % 1, s = Math.sin(p * Math.PI) * 6, x = [-15, 12, 2][i], y = [-62, -54, -72][i]; line(c, [[x - s, y], [x + s, y]], '#fffbe0', 1.6); line(c, [[x, y - s], [x, y + s]], '#fffbe0', 1.6); } };
  S.rocket_statue = function (c) {
    plinth(c, 26, '#33302d', '#d9d5c8', '#c22f2b');
    poly(c, [[-9, -52], [-23, -36], [-22, -29], [-6, -40]], '#c22f2b'); line(c, [[-10, -50], [-21, -36]], '#f0a090', 1.2); poly(c, [[9, -52], [23, -36], [22, -29], [6, -40]], '#7d1a1a'); poly(c, [[-6, -41], [6, -41], [8, -34], [-8, -34]], '#7e8486');
    function hull() { c.beginPath(); c.moveTo(0, -94); c.bezierCurveTo(15, -82, 15, -58, 8, -41); c.lineTo(-8, -41); c.bezierCurveTo(-15, -58, -15, -82, 0, -94); c.closePath(); }
    hull(); fs(c, cel(c, -13, 13, '#c3c9ca')); c.save(); hull(); c.clip(); c.fillStyle = '#c22f2b'; c.fillRect(-16, -96, 32, 15); poly(c, [[3, -96], [16, -96], [16, -81], [6, -81]], '#7d1a1a', null); line(c, [[-16, -81], [16, -81]], OUT, 1); line(c, [[-16, -48], [16, -48]], OUT, .8); c.restore(); hull(); fs(c, null);
    ell(c, 0, -68, 6.4, 6.4, BRASS, OUT, 1); ell(c, 0, -68, 4, 4, '#7fb0bc', OUT, .9); line(c, [[-2, -67], [1, -71]], '#fff', 1.2); [-6, 0, 6].forEach(function (x) { ell(c, x, -77, .8, .8, OUT, null); ell(c, x, -52, .8, .8, OUT, null); });
    poly(c, [[-2, -50], [2, -50], [1.5, -34], [-1.5, -34]], '#c22f2b', OUT, 1);
  };
  D.rocket_statue = function (c, rot, t) { var x = [-13, 14, 7][Math.floor(t * .8) % 3], y = [-62, -76, -88][Math.floor(t * .8) % 3], s = Math.sin((t * .8 % 1) * Math.PI) * 5; line(c, [[x - s, y], [x + s, y]], '#fff', 1.6); line(c, [[x, y - s], [x, y + s]], '#fff', 1.6); };
  S.tiki_idol = function (c, rot) {
    sqShadow(c, .36); box(c, -.3, -.3, .3, .3, 0, 10, '#5f5b55'); flat(c, 10, function () { line(c, [[-12, 12], [-9, 6], [-13, -2]], '#e8601c', 1.6); }); flip(c, rot, function () {
      [-1, 0, 1].forEach(function (s) { poly(c, [[s * 7 - 4, -74], [s * 17, -94 + Math.abs(s) * 7], [s * 7 + 4, -74]], ['#5f9433', '#e0952e', '#b8302a'][s + 1]); line(c, [[s * 7, -75], [s * 15, -89 + Math.abs(s) * 6]], OUT, .8); });
      function body() { c.beginPath(); c.moveTo(-16, -74); c.quadraticCurveTo(0, -80, 16, -74); c.lineTo(19, -38); c.quadraticCurveTo(17, -8, 0, -8); c.quadraticCurveTo(-17, -8, -19, -38); c.closePath(); }
      body(); fs(c, cel(c, -19, 19, '#96562a')); c.save(); body(); c.clip(); grain(c, -17, -74, 34, 64, 9, '#5c3316', 4); c.restore();
      poly(c, [[-17, -61], [-2, -56], [0, -60], [2, -56], [17, -61], [15, -66], [0, -63], [-15, -66]], '#5c3316'); line(c, [[-14, -64.6], [0, -61.8], [14, -64.6]], '#b98050', .9);
      [-7.5, 7.5].forEach(function (x) { ell(c, x, -52, 6, 5, '#5c3316'); ell(c, x, -52, 4.4, 3.4, '#f0b82e', OUT, 1); }); poly(c, [[-3, -50], [3, -50], [7, -36], [-7, -36]], '#b0703a'); line(c, [[-2, -48], [-5, -38]], '#e0ac78', 1.1);
      rr(c, -13, -32, 26, 15, 4, '#2c1512'); [-9, -3, 3].forEach(function (x) { rr(c, x, -31, 6, 5, .6, '#ece2c6', OUT, .8); rr(c, x, -23, 6, 5, .6, '#ece2c6', OUT, .8); });
      [-1, 1].forEach(function (s) { line(c, [[s * 15, -44], [s * 10, -41]], '#b8302a', 2); line(c, [[s * 16, -40], [s * 11, -37]], '#e6e2d6', 1.4); });
    });
  };
  D.tiki_idol = function (c, rot, t) { var k = .6 + .4 * Math.sin(t * 3); flip(c, rot, function () { [-7.5, 7.5].forEach(function (x) { c.save(); c.globalAlpha = k; ell(c, x, -52, 2.8, 2.2, '#fff6b0', null); c.restore(); }); }); };
  S.brain_jar = function (c) {
    sqShadow(c, .36); cyl(c, 0, 0, 22, 20, 9, '#8b9294'); cyl(c, 0, -9, 17, 17, 5, BRASS); cyl(c, 0, -14, 17, 17, 46, '#7fbf8f', '#c9e8cc'); brain(c, 0, -37, 1, '#d98a96'); rod(c, [[0, -27], [3, -18], [0, -13]], '#d98a96', 2.2);
    poly(c, [[-14, -54], [-10, -52], [-10, -18], [-14, -20]], 'rgba(255,255,250,.6)', null); line(c, [[-7.6, -52], [-7.6, -36]], 'rgba(255,255,250,.6)', 1.3); line(c, [[14, -50], [14, -22]], 'rgba(255,255,250,.35)', 1.2); bubbles(c, 6, -20, 12, .4, '#d6f0d2', 3);
    cyl(c, 0, -60, 19, 17, 7, '#8b9294'); [-12, -4, 4, 12].forEach(function (x) { stud(c, x, -58 + (144 - x * x) * .02, 1.1, '#d3d8d8'); }); cyl(c, 0, -67, 6, 5, 3, BRASS); ell(c, 0, -71, 3.6, 2.4, '#c22f2b'); rr(c, -7, -6, 14, 7, .8, BRASS, OUT, .9); text(c, 'FOUNDER', 0, -2.2, 3.8, OUT); [-15, 15].forEach(function (x) { ell(c, x, -2, 1.8, 1.8, x < 0 ? '#74bd35' : '#c22f2b', OUT, .8); }); rod(c, [[17, -8], [24, -20], [22, -50], [17, -60]], '#c22f2b', 1.8);
  };
  D.brain_jar = function (c, rot, t) { for (var i = 0; i < 4; i++) { var p = (t * .4 + i / 4) % 1; ell(c, [-9, 9, -3, 12][i], -18 - p * 36, 1.6, 1.6, null, '#f2fff0', 1); } };
  S.rug_web = function (c) { flat(c, 0, function () { for (var i = 0; i < 40; i++) { var a = i * TAU / 40; line(c, [[Math.cos(a) * 22, Math.sin(a) * 22], [Math.cos(a) * 24, Math.sin(a) * 24]], '#d9c28a', 1.2); } ell(c, 0, 0, 22.6, 22.6, '#33251d', OUT, 1); ell(c, 0, 0, 20.6, 20.6, null, BRASS, 1.6); ell(c, 0, 0, 18.4, 18.4, '#7a2320', OUT, .8); for (i = 0; i < 8; i++) { a = i * TAU / 8; line(c, [[0, 0], [Math.cos(a) * 18, Math.sin(a) * 18]], '#e8dfc4', 1); } [6, 11, 16].forEach(function (r) { c.beginPath(); for (var i = 0; i <= 8; i++) { var a = i * TAU / 8, b = a - TAU / 16; if (!i) c.moveTo(Math.cos(a) * r, Math.sin(a) * r); else c.quadraticCurveTo(Math.cos(b) * r * .78, Math.sin(b) * r * .78, Math.cos(a) * r, Math.sin(a) * r); } fs(c, null, '#e8dfc4', 1); }); }); ell(c, 8, 3, 4.4, 3.4, OUT, null); ell(c, 8, -1, 2.6, 2.2, OUT, null); ell(c, 6.8, 2, 1.4, .8, '#7a766e', null); [-1, 1].forEach(function (s) { for (var i = 0; i < 4; i++) line(c, [[8, 2], [8 + s * 7, -2 + i * 2.4], [8 + s * 10, 2 + i * 2.6]], OUT, 1.1); }); };
  S.rug_blood = function (c) { flat(c, 0, function () { c.beginPath(); for (var i = 0; i <= 40; i++) { var a = i / 40 * TAU, r = 17 + Math.sin(a * 5) * 3.6 + Math.sin(a * 3 + 1) * 2.4; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); fs(c, '#8c1a1c'); blotch(c, -2, -1, 13, 12, '#b3282a', 5); [[19, -15, 3], [-19, 15, 2.6], [-17, -18, 2], [18, 17, 2.4], [22, -4, 1.3]].forEach(function (d) { ell(c, d[0], d[1], d[2], d[2], '#a02022', OUT, 1); }); }); line(c, [[-16, -5], [-8, -8], [0, -8]], '#f0a49a', 1.6); line(c, [[5, -7], [8, -6.4]], '#f0a49a', 1.4); };
  S.gumball = function (c) { shadow(c, 22); cyl(c, 0, 0, 15, 12, 4, '#8e1c18'); cyl(c, 0, -4, 5, 5, 23, '#a82c27'); cyl(c, 0, -26, 12, 16, 16, '#c22f2b'); rr(c, -6.4, -37, 12.8, 11, 1, '#d3d8d8', OUT, 1); ell(c, 0, -32.4, 2.8, 2.8, BRASS, OUT, .9); line(c, [[-2, -32.4], [2, -32.4]], OUT, 1); ell(c, 0, -62, 21, 21, '#cfe0dc'); c.save(); c.beginPath(); c.arc(0, -62, 20, 0, TAU); c.clip(); var ir = ['#6fae36', '#c22f2b', '#3a86a0', '#c8702a']; for (var j = 0; j < 4; j++) for (var i = 0; i < 6; i++) eye(c, -19 + i * 8 + (j % 2) * 4, -44 - j * 6.6, 4.4, ir[(i + j * 2) % 4]); c.beginPath(); c.arc(0, -62, 22, -.7, 2); c.quadraticCurveTo(16, -52, 13, -76); fs(c, 'rgba(20,14,10,.26)', null); poly(c, [[-17, -58], [-11, -78], [-7, -80], [-13, -56]], 'rgba(255,255,250,.7)', null); c.restore(); ell(c, 0, -62, 21, 21, null); cyl(c, 0, -80, 12, 7, 6, '#c22f2b'); stud(c, 0, -89, 3.6); };

  /* ---------- floors ---------- */
  function dia(x, y, a, b) { return [P(x + a, y + a), P(x + b, y + a), P(x + b, y + b), P(x + a, y + b)]; }
  function cell(x, y, a, b, d, e) { return [P(x + a, y + b), P(x + d, y + b), P(x + d, y + e), P(x + a, y + e)]; }
  function quarters(c, x, y, q, col, stroke) { [[0, 0, 1, 1], [1, 0, -1, 1], [1, 1, -1, -1], [0, 1, 1, -1]].forEach(function (k) { var a = P(x + k[0] + k[2] * q, y + k[1]), b = P(x + k[0], y + k[1] + k[3] * q); poly(c, [P(x + k[0], y + k[1]), a, b], col, col, .5); line(c, [a, b], stroke, 1.1); }); }
  // small motifs shared by the themed floors, walls and windows
  function rHeart(c, x, y, s, fill, stroke, lw) { c.beginPath(); c.moveTo(x, y + 8 * s); c.bezierCurveTo(x - 12 * s, y, x - 9 * s, y - 9 * s, x, y - 3 * s); c.bezierCurveTo(x + 9 * s, y - 9 * s, x + 12 * s, y, x, y + 8 * s); c.closePath(); fs(c, fill, stroke, lw); }
  function rGear(c, x, y, R, n, col, hole) { c.beginPath(); for (var i = 0; i < n * 4; i++) { var a = (i - .5) * TAU / n / 4, q = i % 4 < 2 ? R : R * .78; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); fs(c, col, OUT, 1.2); ell(c, x, y, R * .52, R * .52, null, shade(col, -.4), 1.1); ell(c, x, y, R * .24, R * .24, hole || OUT, OUT, .8); }
  function rBat(c, x, y, s, col) { c.beginPath(); c.moveTo(x, y - 2 * s); c.lineTo(x + 2 * s, y - 5 * s); c.lineTo(x + 3 * s, y - 2 * s); c.quadraticCurveTo(x + 8 * s, y - 7 * s, x + 14 * s, y - 3 * s); c.quadraticCurveTo(x + 9 * s, y - 1 * s, x + 8 * s, y + 3 * s); c.quadraticCurveTo(x + 4 * s, y, x, y + 5 * s); c.quadraticCurveTo(x - 4 * s, y, x - 8 * s, y + 3 * s); c.quadraticCurveTo(x - 9 * s, y - 1 * s, x - 14 * s, y - 3 * s); c.quadraticCurveTo(x - 8 * s, y - 7 * s, x - 3 * s, y - 2 * s); c.lineTo(x - 2 * s, y - 5 * s); c.closePath(); fs(c, col, null); }
  function rPumpkin(c, x, y, s, face) { [[-5, '#c8641e'], [5, '#b4541a'], [0, '#e07f2a']].forEach(function (p) { ell(c, x + p[0] * s, y - 6 * s, 6 * s, 7 * s, p[1], OUT, 1.1); }); line(c, [[x - 6.5 * s, y - 10 * s], [x - 8 * s, y - 6 * s]], '#f6b26a', 1.2); rod(c, [[x, y - 13 * s], [x + 2 * s, y - 16.5 * s]], '#5f7d30', 2 * s); if (face) { [-1, 1].forEach(function (k) { poly(c, [[x + k * 4 * s, y - 10 * s], [x + k * 6 * s, y - 6.6 * s], [x + k * 2 * s, y - 6.6 * s]], '#ffd84a', OUT, .7); }); poly(c, [[x - 6 * s, y - 5 * s], [x - 2 * s, y - 4 * s], [x, y - 5 * s], [x + 2 * s, y - 4 * s], [x + 6 * s, y - 5 * s], [x + 3 * s, y - 1.4 * s], [x - 3 * s, y - 1.4 * s]], '#ffd84a', OUT, .7); } }
  function edges(W, H, q, fn) { [[0, 0, 1, W], [0, 0, 0, H], [0, 1, 1, W], [1, 0, 0, H]].forEach(function (e, n) { fn(function (t) { return P(e[2] ? t : e[0] ? W - q : q, e[2] ? (e[1] ? H - q : q) : t); }, e[3], n); }); }
  function floorTile(c, st, x, y, r) {
    var o = P(x + .5, y + .5), v = r(), i, j, k; function base(col, line_, lw) { poly(c, dia(x, y, 0, 1), col, line_, lw || 1); }
    if (st === 'checker') { for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) { k = (i + j) % 2; poly(c, cell(x, y, i / 2, j / 2, i / 2 + .5, j / 2 + .5), k ? '#3d3a37' : '#ebe8df', '#57534d', .8); var q = P(x + i / 2 + .1, y + j / 2 + .2); line(c, [q, [q[0] + 9, q[1] - 4.5]], k ? '#77736b' : '#fff', 1.3); } if (v > .86) hatch(c, o[0], o[1], 3, 3, 5, '#8f8b82'); }
    else if (st === 'teal') {
      base('#e6efea', '#7fa8a2'); poly(c, dia(x, y, .1, .9), null, '#3f9490', 1.4); poly(c, dia(x, y, .16, .84), null, '#a9cfc9', .8); quarters(c, x, y, .2, '#2f8380', '#1f5a5a');
      flatAt(c, x, y, function () { for (i = 0; i < 4; i++) { c.save(); c.rotate(i * Math.PI / 2 + Math.PI / 4); c.beginPath(); c.moveTo(2, 0); c.quadraticCurveTo(7, -6, 14, 0); c.quadraticCurveTo(7, 6, 2, 0); fs(c, i % 2 ? '#3f9490' : '#54aaa4', '#1f5a5a', .8); c.rotate(Math.PI / 4); ell(c, 9, 0, 1.6, 1.6, '#d9a03a', null); c.restore(); } ell(c, 0, 0, 2.8, 2.8, '#d9a03a', '#1f5a5a', .8); }); if (v > .9) crack(c, o[0], o[1], r, 7, '#6f8a86');
    }
    else if (st === 'wood') { for (i = 0; i < 4; i++) { v = r(); k = ['#8a5530', '#97603a', '#7f4c2a', '#a06a40'][Math.floor(v * 4)]; poly(c, cell(x, y, 0, i / 4, 1, (i + 1) / 4), k, '#3d2413', 1); for (j = 0; j < 2; j++) { var a = P(x + .06 + r() * .3, y + i / 4 + .08 + j * .09), b = .3 + r() * .3; line(c, [a, [a[0] + 48 * b, a[1] + 24 * b]], shade(k, -.35), .9); } a = P(x + .04, y + i / 4 + .03); line(c, [a, [a[0] + 40, a[1] + 20]], shade(k, .22), .8); if ((x + i + y * 3) % 3 === 0) { line(c, [P(x + v * .2 + .4, y + i / 4), P(x + v * .2 + .4, y + (i + 1) / 4)], OUT, 1.2); [-.06, .06].forEach(function (d) { var n = P(x + v * .2 + .4 + d, y + i / 4 + .125); ell(c, n[0], n[1], 1.2, .9, '#d9a94a', null); }); } } }
    else if (st === 'slime') { base('#3f4a34', '#22281c', 1.2); [[.03, .03, .6, .47], [.65, .03, .97, .47], [.03, .53, .35, .97], [.4, .53, .97, .97]].forEach(function (q) { k = ['#646b60', '#6f766a', '#5a6157', '#777d70'][Math.floor(r() * 4)]; poly(c, cell(x, y, q[0], q[1], q[2], q[3]), k, OUT, .9); line(c, [P(x + q[0] + .03, y + q[3] - .04), P(x + q[0] + .03, y + q[1] + .03), P(x + q[2] - .04, y + q[1] + .03)], shade(k, .3), .9); }); line(c, [P(x, y + .5), P(x + 1, y + .5)], SLIME, 1.8); line(c, [P(x + .625, y), P(x + .625, y + .5)], SLIME, 1.4); if (v > .55) { c.save(); c.translate(o[0], o[1]); c.scale(1, .5); blotch(c, 0, 0, 16 + v * 14, 14 + v * 12, SLIME, 100 + x * 9 + y, OUT); blotch(c, 3, 4, 10 + v * 8, 7 + v * 7, '#5a9a28', 90 + x + y * 7); line(c, [[-14, -4], [-8, -11], [2, -12]], '#d6f0a0', 2.4); c.restore(); ell(c, o[0] + 30 * v, o[1] + 8, 3.6, 1.8, SLIME, OUT, .9); } }
    else if (st === 'marble') {
      base((x + y) % 2 ? '#efece3' : '#e2ded2', '#8f8a7c'); line(c, [P(x + .1, y + .2 + v * .3), P(x + .3, y + .3), P(x + .42, y + .16 + v * .2)], '#b5b0a2', .9); line(c, [P(x + .6, y + .85), P(x + .75, y + .7), P(x + .92, y + .76)], '#b5b0a2', .9); quarters(c, x, y, .15, '#26302b', BRASS);
      if ((x + y) % 2) flatAt(c, x, y, function () { for (i = 0; i < 8; i++) { c.save(); c.rotate(i * Math.PI / 4); poly(c, [[0, 0], [5, -3], [i % 2 ? 10 : 16, 0]], '#3d5a4e', '#5c4a24', .5); poly(c, [[0, 0], [5, 3], [i % 2 ? 10 : 16, 0]], '#d0ab58', '#5c4a24', .5); c.restore(); } ell(c, 0, 0, 2.6, 2.6, '#8e2a24', OUT, .7); }); else poly(c, dia(x, y, .24, .76), null, '#c8a048', 1.1); line(c, [P(x + .2, y + .06), P(x + .5, y + .06)], '#fff', 1.4);
    }
    else if (st === 'tavern') { // basket weave parquet, sticky with old drinks
      for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) for (k = 0; k < 3; k++) { var up = (i + j) % 2, u = i / 2, w0 = j / 2, e = k / 6, col = ['#6e3a1e', '#7d4524', '#5f3119', '#8a4f2a'][Math.floor(r() * 4)]; poly(c, up ? cell(x, y, u + e, w0, u + e + 1 / 6, w0 + .5) : cell(x, y, u, w0 + e, u + .5, w0 + e + 1 / 6), col, '#2c150b', .9); line(c, up ? [P(x + u + e + .04, y + w0 + .06), P(x + u + e + .04, y + w0 + .4)] : [P(x + u + .06, y + w0 + e + .04), P(x + u + .4, y + w0 + e + .04)], shade(col, .28), 1); if (r() > .6) line(c, up ? [P(x + u + e + .1, y + w0 + .2), P(x + u + e + .1, y + w0 + .44)] : [P(x + u + .2, y + w0 + e + .1), P(x + u + .44, y + w0 + e + .1)], shade(col, -.35), .8); }
      [[0, 0], [.5, .5]].forEach(function (q) { poly(c, [P(x + q[0] - .06, y + q[1]), P(x + q[0], y + q[1] - .06), P(x + q[0] + .06, y + q[1]), P(x + q[0], y + q[1] + .06)], BRASS, '#2c150b', .8); });
      if (v > .86) { ell(c, o[0] + 8, o[1] + 5, 8, 4, null, 'rgba(240,206,130,.55)', 1.5); ell(c, o[0] + 2, o[1] + 2, 8, 4, null, 'rgba(240,206,130,.35)', 1.2); }
    }
    else if (st === 'deck') { // tarred ship planks with a trapdoor-dark gap here and there
      for (i = 0; i < 4; i++) { v = r(); k = ['#9a8668', '#8b785c', '#a5916f', '#7f6d54'][Math.floor(v * 4)]; poly(c, cell(x, y, 0, i / 4, 1, (i + 1) / 4), k, k, .5); line(c, [P(x, y + i / 4), P(x + 1, y + i / 4)], OUT, 2.2); line(c, [P(x, y + i / 4 + .035), P(x + 1, y + i / 4 + .035)], shade(k, .32), .9); for (j = 0; j < 2; j++) { var g = r() * .5, gy = y + i / 4 + .1 + j * .07; line(c, [P(x + g, gy), P(x + g + .22, gy + .012), P(x + g + .25 + r() * .22, gy)], shade(k, -.38), .9); } if ((x * 2 + i + y * 3) % 4 === 0) { var cut = .3 + v * .4; line(c, [P(x + cut, y + i / 4), P(x + cut, y + (i + 1) / 4)], OUT, 1.6); [-.07, .07].forEach(function (d) { var n = P(x + cut + d, y + i / 4 + .125); ell(c, n[0], n[1], 2, 1.3, '#4a4743', OUT, .7); ell(c, n[0] - .5, n[1] - .4, .7, .4, '#c9c5b8', null); }); } else if (v > .9) { var kn = P(x + .6, y + i / 4 + .13); ell(c, kn[0], kn[1], 4, 2, shade(k, -.3), shade(k, -.55), .9); ell(c, kn[0], kn[1], 1.6, .8, OUT, null); } }
      if ((x * 7 + y * 5) % 23 === 11) flatAt(c, x, y, function () { c.globalAlpha = .75; bone(c, -10, 9, 10, -1, 2.4, '#4d3f2e'); bone(c, 10, 9, -10, -1, 2.4, '#4d3f2e'); skull(c, 0, -4, .95, '#4d3f2e'); c.globalAlpha = 1; });
      else if ((x * 5 + y * 3) % 17 === 6) { c.save(); c.translate(o[0], o[1]); c.scale(1, .5); blotch(c, 0, 0, 17, 14, 'rgba(120,190,190,.5)', 60 + x * 7 + y, 'rgba(40,80,84,.7)'); line(c, [[-9, -4], [-3, -9], [5, -9]], '#e6fbf6', 1.8); c.restore(); }
    }
    else if (st === 'petals') { // rose carpet with woven hearts and a few dropped petals
      base((x + y) % 2 ? '#8f3450' : '#96395a', (x + y) % 2 ? '#8f3450' : '#96395a', .6); flatAt(c, x, y, function () { c.rotate(-Math.PI / 4); rHeart(c, 0, 0, 1.15, null, '#b0567a', 1.6); if ((x + y) % 2) rHeart(c, 0, 0, .55, '#b0567a', null); });
      [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (q) { var p = P(x + q[0], y + q[1]); ell(c, p[0], p[1], 2.4, 1.3, '#c97a96', null); });
      if (v > .72) for (i = 0; i < 3; i++) { var pt = P(x + .15 + r() * .7, y + .15 + r() * .7); c.save(); c.translate(pt[0], pt[1]); c.rotate(r() * 3); ell(c, 0, 0, 4.6, 2.5, i % 2 ? '#e2566e' : '#f08ca0', OUT, .9); line(c, [[-2.4, -.6], [1.6, -.8]], '#ffc6d0', .8); c.restore(); } if ((x * 7 + y * 5) % 29 === 11) flatAt(c, x, y, function () { c.rotate(-Math.PI / 4); rHeart(c, 0, 0, 1.6, '#c22f4a', OUT, 1.2); line(c, [[0, -5], [-3, 0], [2.4, 3], [0, 11]], OUT, 1.5); });
    }
    else if (st === 'patch') { // turned soil under autumn leaves
      base('#5e432b', '#5e432b', .8); for (i = 0; i < 2; i++) { poly(c, cell(x, y, 0, .12 + i * .5, 1, .34 + i * .5), '#6b4e34', null); line(c, [P(x, y + .12 + i * .5), P(x + 1, y + .12 + i * .5)], '#7f6141', 1.2); line(c, [P(x, y + .36 + i * .5), P(x + 1, y + .36 + i * .5)], '#45311f', 2.4); } for (i = 0; i < 5; i++) { var cl = P(x + r(), y + r()); ell(c, cl[0], cl[1], 1.5 + r() * 2, 1 + r(), i % 2 ? '#7f6141' : '#45311f', null); }
      for (i = 0; i < (v > .45 ? 3 : 1); i++) { var lf = P(x + .1 + r() * .8, y + .1 + r() * .8), lc = ['#d9822e', '#c2452a', '#e3b03a', '#a8582a'][Math.floor(r() * 4)]; c.save(); c.translate(lf[0], lf[1]); c.scale(1, .6); c.rotate(r() * 6); poly(c, [[-7, 0], [-3, -2], [-4, -6], [1, -3.4], [4, -5.4], [4, -1.6], [8, 0], [4, 1.6], [4, 5.4], [1, 3.4], [-4, 6], [-3, 2]], lc, OUT, 1); line(c, [[-10, 0], [4, 0]], shade(lc, -.4), 1); c.restore(); }
      if ((x * 7 + y * 5) % 19 === 6) { c.beginPath(); c.moveTo(o[0] - 26, o[1] + 2); c.bezierCurveTo(o[0] - 12, o[1] - 12, o[0] + 2, o[1] + 12, o[0] + 24, o[1] - 2); fs(c, null, OUT, 3.6); fs(c, null, '#5f7d30', 1.8); [[-14, -3], [4, 4]].forEach(function (d) { ell(c, o[0] + d[0], o[1] + d[1], 5, 2.8, '#6f9436', OUT, 1); }); } else if ((x * 5 + y * 3) % 23 === 9) tuft(c, o[0], o[1] + 4, .55, '#8a7a34', '#b39a48');
    }
    else if (st === 'snowfloor') { // trodden snow
      base('#cfdbe4', '#cad7e1', .8); c.save(); c.translate(o[0], o[1]); c.scale(1, .5); if (v > .35) blotch(c, (r() - .5) * 22, (r() - .5) * 14, 14 + v * 8, 11, v > .7 ? '#e2ebf0' : '#bfcfdb', 30 + x * 9 + y); c.restore();
      if ((x * 7 + y * 5) % 17 === 8) { c.save(); c.translate(o[0], o[1]); c.scale(1, .5); blotch(c, 0, 0, 25, 19, '#a9cfdf', 70 + x * 5 + y, '#7da9bd'); line(c, [[-13, -3], [-5, -11], [5, -12]], '#f2fbff', 2.4); line(c, [[-2, 6], [6, 0], [13, 3]], '#e0f3fa', 1.4); c.restore(); }
      else if ((x + y * 2) % 5 === 1) [[.25, .3], [.45, .52], [.65, .3], [.85, .52]].forEach(function (q) { var p = P(x + q[0], y + q[1]); ell(c, p[0], p[1], 4.4, 2.3, '#b3c6d3', null); ell(c, p[0] + 5, p[1] + 2.4, 2, 1.1, '#b3c6d3', null); });
      else if (v > .8) [[-8, 2], [6, -5], [12, 5]].forEach(function (d) { var X = o[0] + d[0], Y = o[1] + d[1]; line(c, [[X - 2.6, Y], [X + 2.6, Y]], '#fff', 1.2); line(c, [[X, Y - 2], [X, Y + 2]], '#fff', 1.2); });
    }
    else if (st === 'shag') { // long-haired carpet with seventies rounded squares
      k = (x + y) % 2; base(k ? '#c8622a' : '#b85424', k ? '#c8622a' : '#b85424', .6); flatAt(c, x, y, function () { rr(c, -19, -19, 38, 38, 11, k ? '#e8923a' : '#d9782e', null); rr(c, -12.6, -12.6, 25.2, 25.2, 8, k ? '#7a3a5a' : '#f2c04a', null); rr(c, -6.4, -6.4, 12.8, 12.8, 4.6, k ? '#f2c04a' : '#c8482a', null); });
      for (i = 0; i < 26; i++) { var sg = P(x + r(), y + r()); line(c, [sg, [sg[0] + (r() - .5) * 5, sg[1] - 3.4 - r() * 1.6]], ['#8e3a1c', '#f2b056', '#ffd98a', '#a84a20'][i % 4], 1.1); } if (v > .93) daisy(c, o[0], o[1], 7, '#fbf8f0');
    }
    else if (st === 'talavera') { // hand painted tiles
      base('#b05a30', '#8a4020', 1.2); k = (x + y) % 2; poly(c, dia(x, y, .05, .95), k ? '#fbf3e0' : '#2f74b0', '#5a2412', 1); flatAt(c, x, y, function () {
        if (k) { for (i = 0; i < 4; i++) { c.save(); c.rotate(i * Math.PI / 2); ell(c, 9.6, 0, 7, 4, '#2f7fc0', OUT, .9); c.rotate(Math.PI / 4); ell(c, 14.4, 0, 6, 2.800, '#2f9a6a', OUT, .8); ell(c, 22.4, 0, 2.2, 2.2, '#d8323c', null); c.restore(); } ell(c, 0, 0, 4.8, 4.8, '#f2952e', OUT, 1); }
        else { poly(c, [[0, -18], [18, 0], [0, 18], [-18, 0]], '#f6cf4a', OUT, 1.1); poly(c, [[0, -12], [12, 0], [0, 12], [-12, 0]], '#d8483a', OUT, 1); ell(c, 0, 0, 5, 5, '#fbf3e0', OUT, .9); [[-16, -16], [16, 16], [16, -16], [-16, 16]].forEach(function (p) { ell(c, p[0], p[1], 3.2, 3.2, '#fbf3e0', OUT, .8); }); } });
    }
    else if (st === 'sand') { // warm sand with ripples and things the tide left
      base('#ead29a', '#ead29a', .8); for (i = 0; i < 4; i++) { var sa = P(x + .1 + r() * .6, y + .1 + i * .22), sl = 12 + r() * 14; c.beginPath(); c.moveTo(sa[0], sa[1]); c.quadraticCurveTo(sa[0] + sl / 2, sa[1] + 1 + sl / 4 - 3, sa[0] + sl, sa[1] + sl / 2); fs(c, null, i % 2 ? '#d6b878' : '#f6e6bc', 1.6); } for (i = 0; i < 5; i++) { var sd = P(x + r(), y + r()); ell(c, sd[0], sd[1], .9, .7, '#b8965a', null); }
      k = (x * 7 + y * 5) % 23; if (k === 9) { c.save(); c.translate(o[0], o[1]); c.scale(1, .6); starfish(c, 0, 0, 10, '#e8703a'); c.restore(); } else if (k === 3) { c.beginPath(); c.moveTo(o[0] - 7, o[1] + 3); c.quadraticCurveTo(o[0] - 8, o[1] - 6, o[0], o[1] - 6); c.quadraticCurveTo(o[0] + 8, o[1] - 6, o[0] + 7, o[1] + 3); c.closePath(); fs(c, '#f6d8c8', OUT, 1.2); [-3.4, 0, 3.4].forEach(function (d) { line(c, [[o[0] + d, o[1] - 4], [o[0] + d * .4, o[1] + 2]], '#c98a78', 1); }); }
      else if (k === 15) { bone(c, o[0] - 8, o[1] + 3, o[0] + 8, o[1] - 3, 2.6); } else if ((x + y * 2) % 6 === 1) [[.25, .3], [.45, .52], [.65, .3], [.85, .52]].forEach(function (q) { var p = P(x + q[0], y + q[1]); ell(c, p[0], p[1], 4.4, 2.3, '#d0b070', null); [3, 5, 6].forEach(function (d, n) { ell(c, p[0] + d, p[1] + 2 - n * 1.4, 1, .7, '#d0b070', null); }); });
    }
    else if (st === 'starwalk') { // polished black with brass stars nobody wanted
      k = (x + y) % 2; base(k ? '#34303c' : '#3c3744', '#1c1a22', 1); for (i = 0; i < 9; i++) { var tz = P(x + r(), y + r()); ell(c, tz[0], tz[1], .9 + r() * .7, .7, ['#6a6478', '#8a8296', '#574f66'][i % 3], null); } line(c, [P(x + .06, y + .94), P(x + .06, y + .06), P(x + .94, y + .06)], '#57506a', 1);
      if ((x + y * 2) % 4 === 0) flatAt(c, x, y, function () { c.rotate(-Math.PI / 4); star5(c, 0, 0, 20, '#e0ab3a'); star5(c, 0, 0, 16.4, '#d8586a'); c.scale(1, 1.1); if ((x + y) % 3 === 0) brain(c, 0, -.6, .4, '#f6d98a'); else if ((x + y) % 3 === 1) skull(c, 0, -1, .56, '#f6d98a'); else { rr(c, -4, -2, 8, 6, 1, '#f6d98a', OUT, .8); [-2.6, 0, 2.6].forEach(function (d) { line(c, [[d, -2], [d, -5.4]], '#f6d98a', 1.7); }); } });
    }
    else if (st === 'comicfloor') { // pages of a comic
      k = ['#8fd0ea', '#f6dc6a', '#f2a08a', '#b8dc8a'][(x + y * 2) % 4]; base('#fbf6ea', OUT, 1.6); poly(c, dia(x, y, .06, .94), k, OUT, 1.4); c.save(); path(c, dia(x, y, .06, .94)); c.closePath(); c.clip(); flatAt(c, x, y, function () { c.save(); c.globalAlpha = .5; dots(c, -22, -22, 46, 46, 5.4, shade(k, -.25)); c.restore(); });
      if ((x * 7 + y * 5) % 11 === 3) { burst(c, o[0], o[1], 21, 10, '#fff', .2); c.save(); c.translate(o[0], o[1]); c.scale(1, .7); text(c, ['POW', 'ZAP', 'URGH', 'BAM'][(x * 3 + y) % 4], 0, 0, 15, HRED, OUT, 3); c.restore(); } else if (v > .72) { line(c, [P(x + .1, y + .7), P(x + .9, y + .3)], '#fff', 2.4); line(c, [P(x + .1, y + .85), P(x + .7, y + .55)], '#fff', 1.4); } c.restore();
    }
    else if (st === 'tatami') { // each mat covers two tiles
      k = (x + y) % 2; var tl = Math.floor((x + (y % 2)) / 2) % 2, tc = ['#c9c07a', '#d3ca86', '#bfb76e', '#cdc47e'][Math.floor(v * 4)]; base(tc, tc, .6); for (i = 1; i < 12; i++) line(c, [P(x + i / 12, y + .06), P(x + i / 12, y + .94)], i % 2 ? '#aca45e' : '#e2da9e', .8);
      [[0, .09], [.91, 1]].forEach(function (q) { poly(c, cell(x, y, 0, q[0], 1, q[1]), '#33523a', OUT, .8); for (i = 0; i < 4; i++) { var tb = P(x + .12 + i * .25, y + (q[0] + q[1]) / 2); ell(c, tb[0], tb[1], 1.5, .9, '#c9a84a', null); } }); if ((x + y % 2) % 2 === 0) line(c, [P(x, y), P(x, y + 1)], OUT, 1.6); if (v > .9) petal5(c, o[0], o[1], 5, '#f6b8c8');
    }
    else if (st === 'flagstone') { // worn castle slabs: the split points slide along each tile edge, so neighbours line up
      var fh = function (a, b) { var q = Math.sin(a * 91.7 + b * 257.3) * 43758.5; return .28 + (q - Math.floor(q)) * .44; }, fm = [x + .32 + v * .36, y + .32 + r() * .36], fe = [[x + fh(x, y), y], [x + 1, y + fh(x + 1.5, y)], [x + fh(x, y + 1), y + 1], [x, y + fh(x + .5, y)]], fk = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]];
      base('#3b3e44', '#3b3e44', 1); fk.forEach(function (q, n) { var g = [q, fe[n], fm, fe[(n + 3) % 4]], mx = 0, my = 0, col = ['#7f848c', '#8b8f94', '#747a84', '#979a9b', '#868072'][Math.floor(r() * 5)]; g.forEach(function (p) { mx += p[0] / 4; my += p[1] / 4; }); g = g.map(function (p) { var d = Math.hypot(p[0] - mx, p[1] - my); return P(p[0] + (mx - p[0]) * .035 / d, p[1] + (my - p[1]) * .035 / d); }); poly(c, g, col, OUT, 1.3); line(c, [[g[3][0] + 3, g[3][1] - .4], [g[0][0], g[0][1] + 2.4], [g[1][0] - 3, g[1][1] + .4]], shade(col, .34), 1.2); if (r() > .8) crack(c, (g[0][0] + g[2][0]) / 2, (g[0][1] + g[2][1]) / 2, r, 5, '#4a4d54'); });
      if (v > .74) { var ms = P(fm[0], fm[1]); c.save(); c.translate(ms[0], ms[1]); c.scale(1, .5); blotch(c, 0, 0, 10, 8, '#6c8f3a', 20 + x * 7 + y, OUT); c.restore(); line(c, [[ms[0] - 4, ms[1] - 1.6], [ms[0] + 1, ms[1] - 2.4]], '#a4c262', 1.2); }
    }
    else if (st === 'brassfloor') { // riveted plate with a few openings onto the works below
      k = (x + y) % 2 ? '#a97437' : '#b98343'; base(k, '#4a2c14', 1.8); line(c, [P(x + .06, y + .94), P(x + .06, y + .06), P(x + .94, y + .06)], shade(k, .4), 1.3); line(c, [P(x + .95, y + .1), P(x + .95, y + .95), P(x + .1, y + .95)], shade(k, -.3), 1.2);
      if ((x * 7 + y * 5) % 13 === 5) { poly(c, dia(x, y, .2, .8), '#2a211b', OUT, 1.6); for (i = 0; i < 5; i++) line(c, [P(x + .26 + i * .12, y + .22), P(x + .26 + i * .12, y + .78)], '#8a5a2a', 2.6); }
      else if ((x * 5 + y * 3) % 19 === 7) flatAt(c, x, y, function () { ell(c, 0, 0, 17, 17, '#2a211b', OUT, 1.6); rGear(c, -4, -3, 10.5, 8, '#d9a84a'); rGear(c, 8, 8, 6, 6, '#b0683e'); });
      else if ((x + y * 3) % 4 === 0) for (i = 0; i < 4; i++) { var tr = P(x + .3 + (i % 2) * .4, y + .3 + (i >> 1) * .4); line(c, [[tr[0] - 5, tr[1]], [tr[0] + 5, tr[1]]], shade(k, .22), 2); } else if (v > .86) { c.save(); c.translate(o[0], o[1]); c.scale(1, .5); blotch(c, 0, 0, 14, 10, '#6f9a86', 12 + x * 3 + y); c.restore(); }
      [[.13, .13], [.87, .13], [.13, .87], [.87, .87]].forEach(function (q) { var b = P(x + q[0], y + q[1]); ell(c, b[0], b[1], 2.2, 1.4, '#e8c47a', '#4a2c14', .9); });
    }
    else if (st === 'gulch') { // baked mud: the cracks meet at the same point on both sides of every tile edge
      var hs = function (a, b) { var q = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return .25 + (q - Math.floor(q)) * .5; }, ed = [P(x + hs(x, y), y), P(x + 1, y + hs(x + 1, y + .5)), P(x + hs(x, y + 1), y + 1), P(x, y + hs(x, y + .5))], ce = P(x + .3 + v * .4, y + .3 + r() * .4), corn = [P(x + 1, y), P(x + 1, y + 1), P(x, y + 1), P(x, y)];
      for (i = 0; i < 4; i++) { k = ['#d39a5e', '#cb9054', '#d9a368', '#c4884d'][Math.floor(r() * 4)]; poly(c, [ce, ed[i], corn[i], ed[(i + 1) % 4]], k, k, .6); }
      ed.forEach(function (p, q) { var m = [(p[0] + ce[0]) / 2 + (r() - .5) * 7, (p[1] + ce[1]) / 2 + (r() - .5) * 4]; line(c, [[ce[0], ce[1] + 1.4], [m[0], m[1] + 1.4], [p[0], p[1] + 1.4]], '#eec48c', 1.2); line(c, [ce, m, p], '#7a4a26', 1.8); if (q % 2 && r() > .4) line(c, [m, [m[0] + (r() - .5) * 16, m[1] + (r() - .5) * 9]], '#7a4a26', 1.1); });
      for (i = 0; i < 3; i++) { var pb = P(x + .1 + r() * .8, y + .1 + r() * .8); ell(c, pb[0], pb[1], 1.8 + r() * 1.6, 1.2 + r() * .7, i ? '#a8703c' : '#b9aa92', i ? null : '#5c3a1e', .8); }
      if ((x * 7 + y * 5) % 23 === 9) { bone(c, o[0] - 9, o[1] + 4, o[0] + 8, o[1] - 3, 2.6); if (x % 2) skull(c, o[0] + 2, o[1] - 2, .7); } else if ((x * 5 + y * 3) % 13 === 4) tuft(c, o[0] + 8, o[1] + 4, .55, '#8a7a34', '#c2ac52');
    }
    else if (st === 'labfloor') {
      base('#4b6662', '#4b6662'); for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) { k = (x * 3 + i + y * 3 + j) % 2 ? '#a9d6c4' : ['#eef5ef', '#e4eee7'][Math.floor(r() * 2)]; poly(c, cell(x, y, i / 3 + .02, j / 3 + .02, (i + 1) / 3 - .02, (j + 1) / 3 - .02), k, '#4b6662', .7); line(c, [P(x + i / 3 + .05, y + (j + 1) / 3 - .08), P(x + i / 3 + .05, y + j / 3 + .06), P(x + (i + 1) / 3 - .1, y + j / 3 + .06)], '#fff', 1); }
      if ((x * 3 + y * 7) % 19 === 8) { ell(c, o[0], o[1], 13, 6.5, '#8f9da0', OUT, 1.3); ell(c, o[0], o[1], 10, 5, '#3a4548', OUT, .9); for (i = -2; i < 3; i++) line(c, [[o[0] - 8 + Math.abs(i), o[1] + i * 1.7], [o[0] + 8 - Math.abs(i), o[1] + i * 1.7]], '#8f9da0', .9); }
      else if ((x * 5 + y * 3) % 21 === 10) { c.save(); c.translate(o[0], o[1]); c.scale(1, .5); blotch(c, 0, 0, 20, 16, SLIME, 40 + x * 5 + y, OUT); line(c, [[-10, -4], [-5, -10], [3, -11]], '#e2f7b4', 2.2); c.restore(); ell(c, o[0] + 23, o[1] + 4, 3, 1.5, SLIME, OUT, .9); }
      else if (v > .9) crack(c, o[0], o[1], r, 7, '#5f7a75');
    }
    else if (st === 'station') { // hull plates, vents and light strips
      var vent = (x * 3 + y * 5) % 11 === 4, lit = (x + y) % 4 === 0; base('#39444d', '#1f272d', 1.2); poly(c, dia(x, y, .04, .96), vent ? '#59666f' : (x + y) % 2 ? '#d5dde0' : '#c3ccd1', '#1f272d', 1); line(c, [P(x + .09, y + .88), P(x + .09, y + .09), P(x + .88, y + .09)], vent ? '#93a1a9' : '#fbffff', 1.4); line(c, [P(x + .12, y + .92), P(x + .92, y + .92), P(x + .92, y + .12)], vent ? '#36414a' : '#93a1a9', 1.2);
      if (vent) { for (i = 0; i < 5; i++) { line(c, [P(x + .2 + i * .15, y + .18), P(x + .2 + i * .15, y + .82)], OUT, 3.6); line(c, [P(x + .2 + i * .15, y + .18), P(x + .2 + i * .15, y + .82)], '#2f7f8a', 1.5); } }
      else { if (lit) { poly(c, cell(x, y, .24, .44, .76, .56), '#27323a', OUT, 1); poly(c, cell(x, y, .28, .47, .72, .53), '#62e4ee', '#c9fbff', .8); } else { line(c, [P(x + .5, y + .1), P(x + .5, y + .36), P(x + .64, y + .5), P(x + .9, y + .5)], '#8d9aa2', 1.1); if (v > .8) crack(c, o[0], o[1] + 5, r, 7, '#56636c'); else if (v < .04) { ell(c, o[0] - 6, o[1] + 5, 9, 4.4, SLIME, OUT, 1); ell(c, o[0] - 9, o[1] + 4, 3, 1, '#d6f0a0', null); } } }
      [[.15, .15], [.85, .15], [.15, .85], [.85, .85]].forEach(function (q) { var b = P(x + q[0], y + q[1]); ell(c, b[0], b[1], 2, 1.2, '#7d8a92', '#1f272d', .8); });
    }
    else {
      for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) { poly(c, cell(x, y, i / 2, j / 2, i / 2 + .5, j / 2 + .5), ['#dbdad3', '#d3d2ca', '#e1e0da', '#cbcac2'][Math.floor(r() * 4)], '#9b9990', .9); if (r() > .5) line(c, [P(x + i / 2 + .04, y + j / 2 + .3), P(x + i / 2 + .04, y + j / 2 + .04), P(x + i / 2 + .3, y + j / 2 + .04)], '#f2f1ec', 1); }
      k = r(); if (k < .2) { crack(c, o[0], o[1], r, 8, '#57534d'); if (k < .08) crack(c, o[0] + 6, o[1] - 4, r, 7, '#57534d'); } else if (k < .32) { c.save(); c.translate(o[0], o[1]); c.scale(1, .5); blotch(c, 0, 0, 13, 12, '#a89468', Math.floor(k * 999)); blotch(c, 2, 1, 7, 6, '#7d6a42', Math.floor(k * 777)); c.restore(); ell(c, o[0] + 16, o[1] - 3, 1.8, 1, '#7d6a42', null); } else if (k < .37) { poly(c, [P(x + .5, y + .5), P(x + .72, y + .5), P(x + .68, y + .62), P(x + .82, y + .7), P(x + .5, y + .84)], '#7a6a55', OUT, .9); hatch(c, o[0] - 8, o[1] + 6, 3, 2.6, 4); }
    }
  }
  function flatAt(c, x, y, fn) { var o = P(x + .5, y + .5); tf(c, 1, .5, -1, .5, o[0], o[1], fn); }
  function border(c, W, H, a, b, col, trim) { // inlaid band that follows the four walls
    function ring(q) { return [P(q, q), P(W - q, q), P(W - q, H - q), P(q, H - q)]; } var A = ring(a), B = ring(b), i; for (i = 0; i < 4; i++) poly(c, [A[i], A[(i + 1) % 4], B[(i + 1) % 4], B[i]], col, col, .6); poly(c, A, null, trim, 1.4); poly(c, B, null, trim, 1.4);
  }

  /* ---------- walls (painted in wall plane: x right, y up is negative) ---------- */
  function bricks(c, x0, y0, L, h, bw, bh, cols, mortar, r) { clipRect(c, x0, y0, L, h, function () { c.fillStyle = mortar; c.fillRect(x0, y0, L, h); for (var j = 0; j * bh < h; j++) for (var i = -1; i * bw < L; i++) { var x = x0 + i * bw + (j % 2) * bw / 2, y = y0 + j * bh, k = cols[Math.floor(r() * cols.length)]; rr(c, x + .8, y + .8, bw - 1.6, bh - 1.6, 1, k, OUT, .7); line(c, [[x + 2.6, y + 2.4], [x + bw * (.4 + r() * .5), y + 2.4]], shade(k, .32), 1.1); if (r() > .7) line(c, [[x + bw * .5, y + bh - 3], [x + bw - 3, y + bh - 3]], shade(k, -.35), 1); if (r() > .93) crack(c, x + bw / 2, y + bh / 2, r, bh * .2); } }); }
  function fillW(c, col, y, L, h) { c.fillStyle = col; c.fillRect(0, y, L, h); }
  function rail(c, y, L, h, col) { fillW(c, col, y, L, h); fillW(c, shade(col, .4), y + .8, L, h * .28); fillW(c, shade(col, -.35), y + h * .72, L, h * .28); line(c, [[0, y], [L, y]], OUT, 1.2); line(c, [[0, y + h], [L, y + h]], OUT, 1.2); }
  function wainscot(c, L, h, col, trim, pw) { // framed wood panels between a dado rail and a skirting board
    var n = Math.max(1, Math.round(L / pw)), i; pw = L / n; fillW(c, col, -h, L, h); grain(c, 0, -h, L, h, 7, shade(col, -.35), 5);
    for (i = 0; i < n; i++) { var x = i * pw + 3.4, a = pw - 6.8, y = -h + 6, b = h - 17; panel(c, x, y, a, b, shade(col, -.16)); panel(c, x + 3.4, y + 3.4, a - 6.8, b - 6.8, shade(col, .1)); grain(c, x + 5, y + 5, a - 10, b - 10, 3, shade(col, -.3), 8 + i); }
    rail(c, -h - 5, L, 7, trim); rail(c, -8, L, 8, trim);
  }
  function stripes(c, L, y, h, a, b, wd, thin) { fillW(c, a, y, L, h); for (var x = 0; x < L; x += wd * 2) { c.fillStyle = b; c.fillRect(x, y, wd, h); if (thin) { c.fillStyle = thin; c.fillRect(x + wd * 1.44, y, 1.2, h); c.fillRect(x + wd * .44, y, 1.2, h); } } }
  function damask(c, x, y, s, col) { c.save(); c.translate(x, y); c.scale(s, s); c.beginPath(); c.moveTo(0, -11); c.quadraticCurveTo(5, -4, 0, 3); c.quadraticCurveTo(-5, -4, 0, -11); fs(c, col, null); [-1, 1].forEach(function (k) { c.beginPath(); c.moveTo(0, 5); c.bezierCurveTo(k * 11, 4, k * 11, -7, k * 5.4, -6); c.bezierCurveTo(k * 2.8, -5, k * 4.6, -2, k * 6, -3); fs(c, null, col, 1.8); }); poly(c, [[0, 4], [2.6, 7.4], [0, 11], [-2.6, 7.4]], col, null); c.restore(); }
  function wallPaint(c, st, L, h, r) {
    var x, y, i, n; c.save(); c.beginPath(); c.rect(0, -h, L, h); c.clip();
    if (st === 'diner') { stripes(c, L, -h, h, '#f1e9d2', '#d6e6dc', 9, '#b9d2c6'); rail(c, -h, L, 6, '#c9cecd'); fillW(c, '#a82c27', -42, L, 42); for (y = 0; y < 4; y++) for (x = -1; x < L / 14; x++) { i = x * 14 + (y % 2) * 7; rr(c, i + .6, -41 + y * 8.6, 12.8, 7.4, .6, r() > .75 ? '#9a2521' : '#b8342e', '#5c1614', .7); line(c, [[i + 2.4, -39 + y * 8.6], [i + 7, -39 + y * 8.6]], '#eaa39a', 1); } for (x = 0; x < L; x += 6) { c.fillStyle = (x / 6) % 2 ? '#2f2c2a' : '#f4f1e6'; c.fillRect(x, -51, 6, 5); c.fillStyle = (x / 6) % 2 ? '#f4f1e6' : '#2f2c2a'; c.fillRect(x, -46, 6, 5); } line(c, [[0, -51], [L, -51]], OUT, 1); rail(c, -41, L, 3, '#c9cecd'); rail(c, -7, L, 7, '#c9cecd'); }
    else if (st === 'purple') { stripes(c, L, -h, h, '#7f668c', '#8c749a', 13, '#a58fb0'); for (y = -h + 18, i = 0; y < -46; y += 24, i++) for (x = 6.5 + (i % 2) * 26; x < L; x += 52) damask(c, x, y, .82, '#665073'); rail(c, -h, L, 6, '#6b3a1c'); wainscot(c, L, 38, '#7a4a28', '#6b3a1c', 34); }
    else if (st === 'brick') { bricks(c, 0, -h, L, h, 25, 11.4, ['#a8523a', '#b56044', '#974632', '#b0593c', '#9f5a48'], '#cbbda4', r); for (i = 0; i < L / 80; i++) { x = r() * L; blotch(c, x, -60 - r() * 50, 16, 9, 'rgba(226,212,186,.55)', 50 + i); } rail(c, -34, L, 6, '#6b3a1c'); fillW(c, '#7a4a28', -28, L, 28); slats(c, 0, -28, L, 22, Math.round(L / 11), '#4b2813'); rail(c, -8, L, 8, '#6b3a1c'); }
    else if (st === 'crypt') { bricks(c, 0, -h, L, h, 42, 21, ['#96958c', '#a3a298', '#8a8980', '#9d9c90'], '#55534c', r); rail(c, -h, L, 8, '#7a7970'); fillW(c, '#6f6e66', -h + 8, L, 15); for (x = 14; x < L; x += 28) { skull(c, x, -h + 14, .62, '#b9b7ab'); line(c, [[x + 10, -h + 12], [x + 18, -h + 18]], '#a3a298', 2); line(c, [[x + 18, -h + 12], [x + 10, -h + 18]], '#a3a298', 2); } rail(c, -h + 23, L, 4, '#8a8980'); fillW(c, '#7a7970', -24, L, 24); rail(c, -26, L, 6, '#aaa99e'); slats(c, 0, -20, L, 20, Math.round(L / 56)); for (x = 20; x < L; x += 50 + r() * 60) { blotch(c, x, -3, 13, 7, '#74953d', Math.floor(x), OUT); blotch(c, x + 34, -28, 9, 4, '#5f7d30', Math.floor(x) + 1, OUT); } }
    else if (st === 'gold') { stripes(c, L, -h, h, '#7c1c28', '#8c2430', 14, '#b98a3a'); for (y = -h + 30, i = 0; y < -52; y += 25, i++) for (x = 7 + (i % 2) * 28; x < L; x += 56) damask(c, x, y, .95, '#d9ac4c'); rail(c, -h, L, 5, '#5c3018'); rail(c, -h + 5, L, 8, BRASS); for (x = 5; x < L; x += 10) { ell(c, x, -h + 9, 2, 1.8, '#f6dc86', OUT, .7); } wainscot(c, L, 42, '#6b3418', '#5c2a14', 42); n = Math.round(L / 42); for (i = 0; i < n; i++) { var pw = L / n, X = i * pw; rr(c, X + 7.4, -31.6, pw - 14.8, 16.6, 1, null, OUT, 2.2); rr(c, X + 7.4, -31.6, pw - 14.8, 16.6, 1, null, '#e3b64a', 1.1); damask(c, X + pw / 2, -23.4, .56, '#e3b64a'); } fillW(c, BRASS, -46, L, 2); line(c, [[0, -44], [L, -44]], OUT, .8); }
    else if (st === 'snug') { // pub: bottle-green paper over varnished panels
      stripes(c, L, -h, h, '#2f5a44', '#295039', 14, '#3f6f54'); for (y = -h + 34, i = 0; y < -54; y += 25, i++) for (x = 7 + (i % 2) * 28; x < L; x += 56) damask(c, x, y, .85, '#40725a');
      rail(c, -h, L, 7, '#4b2110'); rail(c, -h + 12, L, 4, BRASS); for (x = 21; x < L; x += 42) { poly(c, [[x - 3, -h + 7], [x + 3, -h + 7], [x, -h + 13]], '#e3b64a', OUT, .8); }
      wainscot(c, L, 44, '#6e3216', '#4b2110', 46); n = Math.max(1, Math.round(L / 46));
      for (i = 0; i < n; i++) { var sw = L / n, sx = (i + .5) * sw; rr(c, sx - 9.5, -33.6, 19, 19.6, 2, '#1f4735', OUT, 2.6); rr(c, sx - 9.5, -33.6, 19, 19.6, 2, null, '#e3b64a', 1.3); if (i % 2) skull(c, sx, -24.6, .72, '#f0cc6a'); else { c.beginPath(); c.ellipse(sx + 5, -22.6, 3.2, 4, 0, 0, TAU); fs(c, null, OUT, 3); c.beginPath(); c.ellipse(sx + 5, -22.6, 3.2, 4, 0, 0, TAU); fs(c, null, '#e3b64a', 1.4); rr(c, sx - 5.6, -28.6, 10, 12, 1, '#d99a2e', OUT, 1); line(c, [[sx - 3.4, -25], [sx - 3.4, -18.6]], '#ffe08a', 1.2); [-4.4, -.6, 3].forEach(function (d) { ell(c, sx + d, -29, 2.5, 2.2, '#fbf6e2', OUT, .7); }); rr(c, sx - 5, -29, 8.8, 2.4, .8, '#fbf6e2', null); } }
      fillW(c, BRASS, -48.6, L, 2); line(c, [[0, -46.4], [L, -46.4]], OUT, .8); gleam(c, 0, -h + 7, L, 5, .2);
    }
    else if (st === 'hull') { // pirate: the inside of a ship
      var HP = ['#8d7a62', '#96836a', '#84715a', '#9b8a72', '#8a765c']; fillW(c, '#3a2c20', -h, L, h);
      for (y = -h, i = 0; y < 0; y += 13, i++) { x = -r() * 90; while (x < L) { n = 80 + r() * 60; var hk = HP[Math.floor(r() * 5)]; rr(c, x + .5, y + .5, n - 1, 12, .8, hk, OUT, .9); line(c, [[x + 3, y + 2.3], [x + n - 4, y + 2.3]], shade(hk, .3), 1); grain(c, x + 6, y + 3.6, n - 12, 7.4, 3, shade(hk, -.32), 11 + i * 3 + Math.floor(n)); [x + 4, x + n - 4].forEach(function (q) { ell(c, q, y + 6.5, 1.2, 1.2, OUT, null); }); x += n; } }
      n = Math.max(1, Math.round(L / 116)); for (i = 0; i <= n; i++) { x = i * L / n; rr(c, x - 5.5, -h, 11, h, .8, '#6a523a', OUT, 1.4); line(c, [[x - 3.4, -h + 2], [x - 3.4, -2]], shade('#6a523a', .32), 1.2); grain(c, x - 3, -h + 4, 7, h - 8, 3, '#3f2e1e', 31 + i); [-98, -66, -38, -12].forEach(function (b) { stud(c, x, b, 2, '#8a857c'); }); }
      rail(c, -h, L, 7, '#5a4430'); rail(c, -8, L, 8, '#5a4430');
      // rope that hangs from bolt to bolt
      var rope = function (col, wd) { c.beginPath(); for (var j = 0; j < n * 2; j++) { var a = j * L / n / 2, b = a + L / n / 2; c.moveTo(a, -h + 11); c.quadraticCurveTo((a + b) / 2, -h + 23, b, -h + 11); } fs(c, null, col, wd); };
      rope(OUT, 6.4); rope('#cfa869', 4); c.save(); c.setLineDash([1.4, 3.4]); c.lineCap = 'butt'; rope('#8f6c38', 4); c.restore(); for (i = 0; i <= n * 2; i++) stud(c, i * L / n / 2, -h + 11, 3, BRASS);
      for (i = 0; i < n; i++) { x = (i + .5) * L / n; if (i % 2) { plank(c, x - 21, -31, x + 20, -25, 8, '#b5966a', 7 + i); plank(c, x - 18, -20, x + 22, -22, 8, '#a8875c', 9 + i); } else { rr(c, x - 15, -38, 30, 26, 1.4, '#26232a', OUT, 1.5); rr(c, x - 13, -36, 26, 22, 1, null, '#5d5866', .9); [-1, 1].forEach(function (s) { bone(c, x - s * 9, -30, x + s * 9, -18, 2.4); }); skull(c, x, -25.4, .78); [[-13, -36], [13, -36], [-13, -14], [13, -14]].forEach(function (p) { stud(c, x + p[0], p[1], 1.2); }); } }
      for (x = 16 + r() * 20; x < L; x += 34 + r() * 40) { [[0, 0, 4.6], [7, 1.4, 3.6], [-6.4, 1.6, 3.2], [2.6, -5.4, 3]].forEach(function (b) { var X = x + b[0], Y = -9 + b[1]; poly(c, [[X - b[2], Y + b[2]], [X - b[2] * .45, Y - b[2] * .7], [X + b[2] * .45, Y - b[2] * .7], [X + b[2], Y + b[2]]], '#d6d2bf', OUT, .9); ell(c, X, Y - b[2] * .7, b[2] * .45, b[2] * .26, OUT, null); line(c, [[X, Y], [X, Y + b[2] * .8]], '#8f8b7a', .8); }); if (r() > .5) blotch(c, x + 17, -5, 9, 5, '#5f7d30', Math.floor(x), OUT); }
    }
    else if (st === 'hearts') { // rose wallpaper over wine panels with a lace edge
      stripes(c, L, -h, h, '#c98495', '#d08f9f', 13, '#dba3b0'); for (y = -h + 24, i = 0; y < -52; y += 22, i++) for (x = 6.5 + (i % 2) * 26; x < L; x += 52) { rHeart(c, x, y, .72, '#b8687d', null); if ((x + i) % 3 < 1) line(c, [[x, y - 2], [x - 2, y + .4], [x + 1.6, y + 2], [x, y + 5]], '#d99fae', 1.1); }
      rail(c, -h, L, 6, '#6b2238'); wainscot(c, L, 40, '#7d2c44', '#5e1f34', 38); for (x = 4; x < L + 4; x += 8) { ell(c, x, -39, 4.6, 5, '#f4e4dc', OUT, .8); ell(c, x, -38, 1.3, 1.5, '#b8687d', null); } rail(c, -45, L, 5, '#f4e4dc');
      n = Math.round(L / 38); for (i = 0; i < n; i++) { x = (i + .5) * L / n; rHeart(c, x, -18.6, 1.05, i % 2 ? '#8f98a0' : '#e0546c', OUT, 1.3); line(c, [[x - 6, -21], [x - 4, -23.4]], '#fff0ee', 1.2); if (i % 2) line(c, [[x, -22], [x - 3, -18.6], [x + 2.4, -16.6], [x, -11]], OUT, 1.4); }
    }
    else if (st === 'webbed') { // haunted purple paper, black bat frieze, pumpkin panels
      stripes(c, L, -h, h, '#5c4472', '#644b7c', 14, '#75598e'); for (y = -h + 32, i = 0; y < -52; y += 24, i++) for (x = 7 + (i % 2) * 28; x < L; x += 56) rBat(c, x, y, .62, '#4b3660');
      fillW(c, '#e0812e', -h, L, 14); for (x = 16; x < L; x += 32) rBat(c, x, -h + 7.4, .84, '#231a2b'); rail(c, -h + 14, L, 3.4, '#33233f');
      fillW(c, '#3a2947', -42, L, 42); n = Math.round(L / 44); var ww = L / n; for (i = 0; i < n; i++) { x = i * ww; rr(c, x + 3, -35, ww - 6, 26, 1.4, i % 2 ? '#4a3559' : '#d9762a', OUT, 1.4); if (i % 2) { var wx = x + ww - 4, wy = -34; [0, .4, .8, 1.2, 1.57].forEach(function (a) { line(c, [[wx, wy], [wx - Math.cos(a) * 25, wy + Math.sin(a) * 24]], '#c9bfd6', .9); }); [9, 16, 23].forEach(function (q) { path(c, [0, .4, .8, 1.2, 1.57].map(function (a) { return [wx - Math.cos(a) * q, wy + Math.sin(a) * q]; })); fs(c, null, '#c9bfd6', .9); }); ell(c, x + 13, -19, 3, 3.4, '#1d1522', OUT, .8); line(c, [[x + 13, -34], [x + 13, -22]], '#c9bfd6', .8); [-1, 1].forEach(function (s) { [-2, 0, 2].forEach(function (d) { line(c, [[x + 13 + s * 2, -19 + d], [x + 13 + s * 6, -20 + d * 1.9]], '#1d1522', 1); }); }); } else rPumpkin(c, x + ww / 2, -12.6, 1.12, true); }
      rail(c, -44, L, 6, '#231a2b'); rail(c, -7, L, 7, '#231a2b');
    }
    else if (st === 'giftwrap') { // log cabin dressed for the holidays
      for (y = -h, i = 0; y < 0; y += 15, i++) { k = ['#9a6238', '#a46a3e', '#905a32'][i % 3]; fillW(c, k, y, L, 15); fillW(c, shade(k, .2), y + 2, L, 2.6); fillW(c, shade(k, -.28), y + 11, L, 4); line(c, [[0, y + 15], [L, y + 15]], '#3d2413', 1.4); for (x = r() * 60; x < L; x += 90 + r() * 80) line(c, [[x, y + 7.6], [x + 20 + r() * 22, y + 7.6]], shade(k, -.24), 1); }
      var cane = function (y, q) { clipRect(c, 0, y, L, q, function () { fillW(c, '#f3ede0', y, L, q); for (x = -10; x < L + 10; x += 16) poly(c, [[x, y + q], [x + 7, y + q], [x + 7 + q, y], [x + q, y]], '#c9342f', null); }); line(c, [[0, y], [L, y]], OUT, 1.3); line(c, [[0, y + q], [L, y + q]], OUT, 1.3); }; cane(-h, 7); cane(-46, 6); cane(-7, 7);
      n = Math.max(1, Math.round(L / 54)); [[OUT, 8], ['#33692f', 5.4], ['#57944a', 1.6]].forEach(function (p) { c.beginPath(); for (i = 0; i < n; i++) { c.moveTo(i * L / n, -h + 9); c.quadraticCurveTo((i + .5) * L / n, -h + 21, (i + 1) * L / n, -h + 9); } fs(c, null, p[0], p[1]); }); for (i = 0; i < n * 4; i++) { var lt = (i % 4 + .5) / 4, lx = (i + .5) * L / n / 4, ly = -h + 9 + 24 * lt * (1 - lt); ell(c, lx, ly + 3.6, 2.4, 3, ['#f2453a', '#ffd84a', '#5ad0f0', '#8be05a'][i % 4], OUT, .8); }
      n = Math.round(L / 56); for (i = 0; i < n; i++) { x = (i + .5) * L / n; if (i % 2) { poly(c, [[x - 6, -38], [x + 5, -38], [x + 5, -22], [x + 12, -17], [x + 10, -11], [x, -11.6], [x - 6, -18]], '#c9342f', OUT, 1.4); rr(c, x - 8, -40, 15, 7, 2, '#f7f2e8', OUT, 1.2); bone(c, x + 1, -39, x + 5, -46, 2.2); line(c, [[x - 3.6, -31], [x - 3.6, -20]], '#f0847a', 1.2); } else { ell(c, x, -25, 11, 11, '#33692f', OUT, 1.5); ell(c, x, -25, 5, 5, '#7d4c2a', OUT, 1.2); for (var wi = 0; wi < 7; wi++) { var wa = wi * TAU / 7; ell(c, x + Math.cos(wa) * 8, -25 + Math.sin(wa) * 8, 1.6, 1.6, wi % 2 ? '#f2453a' : '#ffd84a', OUT, .6); } poly(c, [[x, -15], [x - 7, -19], [x - 7, -11]], '#e0483e', OUT, 1); poly(c, [[x, -15], [x + 7, -19], [x + 7, -11]], '#e0483e', OUT, 1); } }
    }
    else if (st === 'groovy') { // seventies wave stripes over a daisy dado
      fillW(c, '#f6d98a', -h, L, h); ['#e0483a', '#f2852e', '#f6c23c', '#5f9a4a', '#2f8a94'].forEach(function (k, q) { c.beginPath(); c.moveTo(0, -48); for (x = 0; x <= L + 6; x += 6) c.lineTo(x, -h + 22 + q * 11 + Math.sin(x / 26) * 12); c.lineTo(L, -46); c.lineTo(0, -46); c.closePath(); fs(c, k, '#4a2a2e', 1.4); });
      fillW(c, '#8a4a24', -46, L, 46); rail(c, -49, L, 6, '#c9803a'); rail(c, -8, L, 8, '#6a3418'); rail(c, -h, L, 7, '#c9803a'); for (x = 22, i = 0; x < L; x += 36, i++) { rr(c, x - 15, -40, 30, 29, 6, i % 2 ? '#a85e30' : '#b56a36', OUT, 1.2); if (i % 3 === 1) peace(c, x, -25.4, 8.4, '#f6d23c', 2); else daisy(c, x, -25.4, 11, i % 3 ? '#f6a8c4' : '#fbf8f0'); }
    }
    else if (st === 'adobe') { // sun-baked plaster under paper banners
      fillW(c, '#e59a5a', -h, L, h); for (i = 0; i < L / 26; i++) blotch(c, r() * L, -56 - r() * (h - 64), 16 + r() * 16, 7 + r() * 9, r() > .5 ? '#eba968' : '#d98a4c', 300 + i); for (x = 40; x < L; x += 96) { c.save(); bricks(c, x, -66, 30, 14, 15, 7, ['#b8582e', '#a84c28'], '#6a2c18', r); rr(c, x, -66, 30, 14, 1, null, OUT, 1.2); c.restore(); }
      rail(c, -h, L, 7, '#8a4a24'); line(c, [[0, -h + 9], [L, -h + 9]], OUT, 1.4); for (x = 1, i = 0; x < L; x += 19, i++) { poly(c, [[x, -h + 9], [x + 17, -h + 9], [x + 17, -h + 23], [x + 12.8, -h + 20], [x + 8.500, -h + 24], [x + 4.2, -h + 20], [x, -h + 23]], SERAPE[i * 5 % 6], OUT, 1.1); ell(c, x + 8.5, -h + 15, 3, 2.8, '#fff3d8', null); ell(c, x + 7.4, -h + 14.800, .8, .9, OUT, null); ell(c, x + 9.6, -h + 14.8, .8, .9, OUT, null); [3, 14].forEach(function (d) { ell(c, x + d, -h + 13, 1, 1, '#fff3d8', null); }); }
      fillW(c, '#a84e24', -46, L, 46); rail(c, -49, L, 6, '#2f7fa0'); rail(c, -8, L, 8, '#7a3418'); for (x = 0, i = 0; x < L; x += 16, i++) [-41, -25].forEach(function (y, j) { var q = (i + j) % 2; rr(c, x + .6, y + .6, 14.8, 14.8, .6, q ? '#fbf6ea' : '#2f7fc0', '#5a2412', 1); if (q) daisy(c, x + 8, y + 8, 6.2, '#2f7fc0', '#f2952e'); else { poly(c, [[x + 8, y + 2.4], [x + 13.6, y + 8], [x + 8, y + 13.6], [x + 2.4, y + 8]], '#f6d23c', OUT, .9); ell(c, x + 8, y + 8, 2.4, 2.4, '#d8323c', OUT, .7); } });
    }
    else if (st === 'shack') { // salty boards, a net and lost swimmers' things
      for (y = -h, i = 0; y < -46; y += 13, i++) { var sk = ['#7fc8c4', '#8fd2cc', '#74bdba'][i % 3]; fillW(c, sk, y, L, 13); line(c, [[0, y + 1.6], [L, y + 1.6]], '#c4ece6', 1); line(c, [[0, y + 13], [L, y + 13]], '#2f6a70', 1.5); for (x = (i % 2) * 40 + 30; x < L; x += 84) line(c, [[x, y], [x, y + 13]], '#2f6a70', 1.2); for (x = 14 + i * 9; x < L; x += 60) blotch(c, x, y + 7, 7, 2.4, '#e6f4ec', 80 + i); }
      rail(c, -h, L, 7, '#f7ecd2'); for (x = 0; x < L; x += 50) { c.beginPath(); c.moveTo(x, -h + 8); c.quadraticCurveTo(x + 25, -h + 24, x + 50, -h + 8); fs(c, null, OUT, 4); c.beginPath(); c.moveTo(x, -h + 8); c.quadraticCurveTo(x + 25, -h + 24, x + 50, -h + 8); fs(c, null, '#e0c48a', 2.4); ell(c, x + 25, -h + 17, 3.6, 3.6, x % 100 ? '#f2952e' : '#e0483a', OUT, 1.1); }
      fillW(c, '#f2e6c8', -46, L, 46); for (x = 0; x < L; x += 13) line(c, [[x, -44], [x, -7]], '#a8946a', 1.2); rail(c, -49, L, 6, '#d9ae6a'); rail(c, -8, L, 8, '#b98a4a');
      for (x = 28, i = 0; x < L - 8; x += 54, i++) { if (i % 3 === 0) { ell(c, x, -26, 14, 14, '#fbf6ea', OUT, 1.6); for (var lb = 0; lb < 4; lb++) { c.beginPath(); c.arc(x, -26, 10.6, lb * Math.PI / 2 + .4, lb * Math.PI / 2 + 1.17); fs(c, null, '#e0483a', 6.4); } ell(c, x, -26, 14, 14, null, OUT, 1.6); ell(c, x, -26, 7, 7, '#e6d8b4', OUT, 1.4); } else if (i % 3 === 1) starfish(c, x, -26, 11, '#e8703a'); else { poly(c, [[x - 15, -34], [x + 12, -34], [x + 17, -28], [x + 12, -22], [x - 15, -22]], '#d9ae6a', OUT, 1.4); text(c, 'BRAINS', x - 1, -27.8, 8, '#7a3418'); } }
    }
    else if (st === 'velvet') { // the big red curtain
      for (x = 0, i = 0; x < L; x += 9, i++) { c.fillStyle = ['#8e1626', '#a81f34', '#bf2f42', '#a81f34'][i % 4]; c.fillRect(x, -h, 9.4, h); if (i % 4 === 2) line(c, [[x + 3, -h + 24], [x + 2, -48]], '#e0586a', 1.4); if (i % 4 === 0) line(c, [[x + 4, -h + 20], [x + 5, -48]], '#5a0c18', 2.4); }
      for (x = -20; x < L; x += 58) { c.beginPath(); c.moveTo(x, -h); c.lineTo(x + 58, -h); c.lineTo(x + 58, -h + 8); c.quadraticCurveTo(x + 29, -h + 40, x, -h + 8); c.closePath(); fs(c, '#b8283c', OUT, 1.5); [6, 13].forEach(function (d) { c.beginPath(); c.moveTo(x + d, -h + 2); c.quadraticCurveTo(x + 29, -h + 32 - d * 1.4, x + 58 - d, -h + 2); fs(c, null, '#7a1424', 1.4); }); c.beginPath(); c.moveTo(x, -h + 9); c.quadraticCurveTo(x + 29, -h + 41, x + 58, -h + 9); fs(c, null, OUT, 4.6); c.beginPath(); c.moveTo(x, -h + 9); c.quadraticCurveTo(x + 29, -h + 41, x + 58, -h + 9); fs(c, null, '#e8b84a', 2.8); poly(c, [[x - 3, -h + 8], [x + 3, -h + 8], [x + 4.4, -h + 22], [x - 4.4, -h + 22]], '#e8b84a', OUT, 1.2); }
      rail(c, -h, L, 6, '#e0ab3a'); fillW(c, '#2a2030', -46, L, 46); rail(c, -49, L, 6, '#e0ab3a'); rail(c, -8, L, 8, '#8a5a1e'); fillW(c, '#17141c', -40, L, 29); line(c, [[0, -40], [L, -40]], OUT, 1.2); line(c, [[0, -11], [L, -11]], OUT, 1.2); for (x = 3; x < L; x += 7) [-38.4, -15.6].forEach(function (y) { rr(c, x, y, 3.6, 3, .5, '#f2ead6', null, 0); });
      for (x = 3, i = 0; x < L; x += 36, i++) { rr(c, x, -33.6, 32, 16, 1, ['#d8c9a0', '#a8c4c0', '#d8b0a8'][i % 3], OUT, 1.1); if (i % 3 === 0) skull(c, x + 16, -26.4, .64); else if (i % 3 === 1) eye(c, x + 16, -25.6, 6, '#c22f2b'); else { line(c, [[x + 9, -20], [x + 15, -29]], OUT, 1.8); line(c, [[x + 15, -20], [x + 21, -29]], OUT, 1.8); line(c, [[x + 21, -20], [x + 26, -27]], '#c22f2b', 1.8); } }
    }
    else if (st === 'skyline') { // comic book city at night
      fillW(c, '#2a2f6a', -h, L, h); fillW(c, '#4a3f8a', -h + 34, L, 24); fillW(c, '#8a4a94', -h + 56, L, 30); c.save(); c.globalAlpha = .35; dots(c, 0, -h + 4, L, 34, 6, '#6f86d8'); c.restore();
      for (x = 26; x < L; x += 150) { poly(c, [[x, -50], [x + 24, -h + 4], [x + 48, -h + 4]], 'rgba(255,240,150,.25)', null); } for (x = -6, i = 0; x < L; i++) { var bw = 20 + r() * 18, bh2 = 26 + r() * 42, bc2 = ['#1f2350', '#262a5c', '#1a1d44'][i % 3]; rr(c, x, -48 - bh2, bw, bh2 + 4, .4, bc2, OUT, 1.5); if (r() > .6) line(c, [[x + bw / 2, -48 - bh2], [x + bw / 2, -58 - bh2]], OUT, 2); for (var wy = -44 - bh2; wy < -52; wy += 7) for (var wx = x + 3.4; wx < x + bw - 4; wx += 6) if (r() > .4) { c.fillStyle = r() > .2 ? '#ffe27a' : '#8ff4ff'; c.fillRect(wx, wy, 3, 3.6); } x += bw - 1; }
      rail(c, -h, L, 6, HYEL); fillW(c, HRED, -46, L, 46); c.save(); c.globalAlpha = .5; dots(c, 0, -42, L, 34, 5, '#8e1c28'); c.restore(); rail(c, -49, L, 6, HYEL); rail(c, -8, L, 8, HBLUE); for (x = 28, i = 0; x < L - 10; x += 62, i++) { if (i % 2) emblem(c, x, -26, 1.02); else { burst(c, x, -25.4, 16, 10, i % 4 ? '#8ff4ff' : HYEL, .2); text(c, i % 4 ? 'BAM' : 'POW', x, -25, 11.4, '#fff', OUT, 3); } }
    }
    else if (st === 'shoji') { // paper screens with ink bamboo behind them
      fillW(c, '#f3e8cc', -h, L, h); for (x = 34, i = 0; x < L; x += 72, i++) { for (var sb = 0; sb < 3; sb++) { var sx = x + sb * 9 - 9, lean = (sb - 1) * 3; line(c, [[sx, -48], [sx + lean, -h + 24 + sb * 6]], '#a9b78a', 3); [-62, -78, -92].forEach(function (y, q) { line(c, [[sx - 2.6 + lean * q / 3, y - sb * 3], [sx + 2.6 + lean * q / 3, y - sb * 3]], '#f3e8cc', 1.3); poly(c, [[sx + lean * q / 3, y - sb * 3], [sx + 12, y - 5], [sx + 4, y + 1]], '#8fa272', null); }); } if (i % 2) ell(c, x + 26, -84, 9, 9, '#e8887a', null); }
      for (x = 0; x < L; x += 18) line(c, [[x, -h], [x, -47]], '#5d3f34', x % 72 ? 1.8 : 5); for (y = -h + 34; y < -50; y += 17) line(c, [[0, y], [L, y]], '#5d3f34', 1.8); rail(c, -h, L, 9, DWOOD); fillW(c, '#8e1c22', -h + 9, L, 5); line(c, [[0, -h + 14], [L, -h + 14]], OUT, 1.2);
      fillW(c, '#4a3028', -46, L, 46); rail(c, -49, L, 6, LACQ); rail(c, -8, L, 8, '#2a1d1a'); for (x = 2, i = 0; x < L; x += 54, i++) { panel(c, x, -39, 50, 28, '#5d3f34', 1); if (i % 2) { c.save(); c.translate(x + 25, -25); yinyang(c, 8.6); c.restore(); } else { rod(c, [[x + 8, -21], [x + 42, -29]], '#c3cbce', 2); rod(c, [[x + 8, -21], [x + 15, -22.600]], LACQ, 3); petal5(c, x + 26, -19, 5, '#f6b8c8'); } }
    }
    else if (st === 'keep') { // dressed castle blocks with low hanging banners
      bricks(c, 0, -h, L, h, 54, 26, ['#7c838f', '#868d98', '#737a87', '#8c9199'], '#494e59', r); rail(c, -h, L, 7, '#5d6470'); for (x = 4; x < L; x += 18) rr(c, x, -h + 7, 10, 7, .8, '#5d6470', OUT, 1);
      rail(c, -48, L, 6, '#5d6470'); rail(c, -8, L, 8, '#565c68'); for (x = 30, i = 0; x < L - 14; x += 58, i++) { var bc = i % 2 ? '#2f4f8a' : '#a02c30'; rod(c, [[x - 14, -42], [x + 14, -42]], BRASS, 2.4); poly(c, [[x - 11, -41], [x + 11, -41], [x + 11, -14], [x, -20], [x - 11, -14]], bc, OUT, 1.5); line(c, [[x - 8.4, -39], [x - 8.4, -18.6]], '#e3b64a', 1.4); line(c, [[x + 8.4, -39], [x + 8.4, -18.6]], '#e3b64a', 1.4); if (i % 2) { rod(c, [[x, -37], [x, -24]], '#d5d9dc', 2); line(c, [[x - 4, -28], [x + 4, -28]], '#e3b64a', 2); } else skull(c, x, -30, .66); }
      for (x = 58; x < L; x += 116) { blotch(c, x, -12, 11, 5, '#6c8f3a', Math.floor(x), OUT); }
    }
    else if (st === 'boilerwall') { // iron plate, copper pipework and pressure gauges
      n = Math.round(L / 58); for (i = 0; i < n; i++) { x = i * L / n; k = i % 2 ? '#554a44' : '#5e524b'; rr(c, x + .6, -h, L / n - 1.2, h, 1, k, OUT, 1.2); line(c, [[x + 3, -50], [x + 3, -h + 24], [x + L / n - 5, -h + 24]], shade(k, .26), 1.1); for (y = -h + 28; y < -52; y += 19) [x + 6, x + L / n - 6].forEach(function (q) { ell(c, q, y, 1.7, 1.7, '#8f7f74', OUT, .7); }); }
      fillW(c, '#33291f', -h, L, 22); [['#c87a42', 2.4], ['#d9a84a', 11.6]].forEach(function (p, m) { rail(c, -h + p[1], L, 7.4, p[0]); for (x = 24 + m * 30; x < L; x += 82) { rr(c, x - 4, -h + p[1] - 1.4, 8, 10.2, 1, shade(p[0], -.2), OUT, 1.1); line(c, [[x - 2, -h + p[1] + .8], [x - 2, -h + p[1] + 6.6]], shade(p[0], .55), 1); } });
      fillW(c, '#6b4022', -46, L, 46); rail(c, -48, L, 5, '#d9a84a'); rail(c, -7, L, 7, '#3f2a1c'); for (x = 27, i = 0; x < L + 10; x += 54, i++) { panel(c, x - 24, -40, 48, 30, '#7d4c2a', 1); [[-20, -36.6], [20, -36.6], [-20, -13.4], [20, -13.4]].forEach(function (p) { ell(c, x + p[0], p[1], 1.4, 1.4, '#e8c47a', OUT, .7); }); if (i % 3 === 0) { ell(c, x, -25, 11.4, 11.4, '#d9a84a', OUT, 1.4); ell(c, x, -25, 8.6, 8.6, '#f7efd6', OUT, 1); for (var ga = 0; ga < 7; ga++) { var gb = 2.5 + ga * .72; line(c, [[x + Math.cos(gb) * 6, -25 + Math.sin(gb) * 6], [x + Math.cos(gb) * 7.6, -25 + Math.sin(gb) * 7.6]], ga > 4 ? '#c22f2b' : OUT, 1.1); } line(c, [[x, -25], [x + 4.6, -29]], '#c22f2b', 1.6); ell(c, x, -25, 1.5, 1.5, OUT, null); } else if (i % 3 === 1) { rGear(c, x - 7, -27, 9.4, 8, '#c8962e'); rGear(c, x + 8.4, -20.6, 7.2, 7, '#b0683e'); } else { rod(c, [[x - 17, -25], [x + 17, -25]], '#c87a42', 5); ell(c, x, -25, 9, 9, null, OUT, 5); ell(c, x, -25, 9, 9, null, '#c22f2b', 2.8); for (var sp = 0; sp < 4; sp++) line(c, [[x, -25], [x + Math.cos(sp * 1.571 + .5) * 8, -25 + Math.sin(sp * 1.571 + .5) * 8]], '#c22f2b', 2); stud(c, x, -25, 2.4, '#e8c47a'); } }
    }
    else if (st === 'saloon') { // upright boards over a kicked-in dado
      for (x = 0, i = 0; x < L; x += 15, i++) { y = ['#a4532f', '#96482a', '#ae5c36', '#8e4326'][Math.floor(r() * 4)]; c.fillStyle = y; c.fillRect(x, -h, 15, h); grain(c, x + 2, -h + 14, 11, h - 60, 3, shade(y, -.28), 11 + i); line(c, [[x + 1.8, -h], [x + 1.8, -46]], shade(y, .26), 1); line(c, [[x, -h], [x, -46]], '#3f1c10', 1.4); if (i % 3 === 1) { rr(c, x - 2.4, -h, 4.8, h, .4, '#7a3820', '#3f1c10', 1); line(c, [[x - 1, -h], [x - 1, -46]], '#c47a4e', .9); } }
      fillW(c, '#e6d3a4', -h, L, 9); for (x = 0; x < L; x += 12) { c.beginPath(); c.arc(x + 6, -h + 9, 6, 0, Math.PI); fs(c, '#e6d3a4', OUT, 1); ell(c, x + 6, -h + 9.4, 1.6, 1.6, '#96482a', null); } line(c, [[0, -h + 2], [L, -h + 2]], '#fff6d8', 1.2);
      fillW(c, '#6e341d', -44, L, 44); for (x = 0; x < L; x += 11) { line(c, [[x, -40], [x, -7]], '#35170c', 1.1); line(c, [[x + 1.4, -40], [x + 1.4, -7]], '#96532f', .8); } rail(c, -47, L, 7, '#8a5530'); rail(c, -8, L, 8, '#8a5530');
      for (x = 27, i = 0; x < L - 10; x += 46, i++) { if (i % 3 === 1) { c.save(); c.translate(x, -24); c.rotate(i % 2 ? .08 : -.07); rr(c, -9, -13, 18, 25, .5, '#ecd9a6', OUT, 1.2); text(c, 'DEAD', 0, -8.6, 5.4, '#5c2217'); skull(c, 0, -.6, .55); text(c, '$5', 0, 8.6, 5.6, '#5c2217'); stud(c, 0, -12, 1, '#c22f2b'); c.restore(); } else { var hw = function (col, w) { c.beginPath(); c.moveTo(x - 6.4, -34); c.bezierCurveTo(x - 13, -10, x + 13, -10, x + 6.4, -34); fs(c, null, col, w); }; hw(OUT, 7.4); hw('#a9a6a0', 4.8); hw('#dcd8ce', 1); [[-7.8, -27], [-5.6, -20.4], [5.6, -20.4], [7.8, -27]].forEach(function (p) { ell(c, x + p[0], p[1], .9, .9, OUT, null); }); } }
    }
    else if (st === 'labwall') { // glazed tiles, pipework above and instruments below
      var k; fillW(c, '#6f9c8e', -h, L, h); for (y = -h + 22; y < -48; y += 11) for (x = -8 + ((y + h) / 11 % 2 | 0) * 8; x < L; x += 16) { k = r(); i = k > .93 ? '#8fc4b1' : k > .5 ? '#bfe0d2' : '#c9e7da'; rr(c, x + .5, y + .5, 15, 10, .8, i, '#6f9c8e', .7); line(c, [[x + 2.4, y + 2.4], [x + 10, y + 2.4]], '#f2fff9', 1); if (k > .985) crack(c, x + 8, y + 5, r, 4, '#4f7a6d'); }
      fillW(c, '#40504f', -h, L, 22); [['#b9c4c6', 3.4], ['#6fae36', 11.6]].forEach(function (p, n) { rail(c, -h + p[1], L, 6.6, p[0]); for (x = 30 + n * 26; x < L; x += 76) { rr(c, x - 3.4, -h + p[1] - 1.4, 6.8, 9.4, 1, shade(p[0], -.18), OUT, 1.1); line(c, [[x - 1.6, -h + p[1] + .6], [x - 1.6, -h + p[1] + 6]], shade(p[0], .6), .9); } });
      fillW(c, '#5a6a6c', -44, L, 44); rail(c, -48, L, 6, '#c3ccce'); rail(c, -7, L, 7, '#39464a');
      for (x = 25, i = 0; x < L + 10; x += 50, i++) { panel(c, x - 22, -39, 44, 29, i % 2 ? '#6a7b7d' : '#728486', 1); [[-19, -36], [19, -36], [-19, -13], [19, -13]].forEach(function (p) { ell(c, x + p[0], p[1], 1.1, 1.1, '#c3ccce', OUT, .6); }); k = i % 3;
        if (k === 0) [-8.6, 8.6].forEach(function (d, n) { ell(c, x + d, -24.5, 7.4, 7.4, BRASS, OUT, 1.1); ell(c, x + d, -24.5, 5.6, 5.6, '#fbf7e6', OUT, .8); c.beginPath(); c.arc(x + d, -24.5, 4.2, -.7, .5); fs(c, null, '#c22f2b', 1.4); line(c, [[x + d, -24.5], [x + d + (n ? 3 : -2.4), -27.6]], OUT, 1.1); });
        else if (k === 1) { poly(c, [[x, -35], [x + 12, -14.5], [x - 12, -14.5]], '#f0c630', OUT, 1.4); skull(c, x, -20.6, .5, OUT); ell(c, x - 1.9, -21.2, 1.1, 1.3, '#f0c630', null); ell(c, x + 1.9, -21.2, 1.1, 1.3, '#f0c630', null); }
        else { rr(c, x - 14, -34, 17, 18, 1, '#17231c', OUT, 1.1); line(c, [[x - 12, -25], [x - 9, -25], [x - 7.4, -30], [x - 5, -20], [x - 3.4, -25], [x + 1, -25]], '#8ff05a', 1.2); [['#d8402e', -31], ['#f0c630', -25], ['#6fcf3c', -19]].forEach(function (q) { ell(c, x + 10, q[1], 2.4, 2.4, q[0], OUT, .8); ell(c, x + 9.3, q[1] - .8, .7, .7, '#fff', null); }); } }
    }
    else if (st === 'airlock') { // space: riveted station panels
      n = Math.max(1, Math.round(L / 58)); var pw2 = L / n; fillW(c, '#5a6470', -h, L, h);
      for (i = 0; i < n; i++) { x = i * pw2; [[-h + 21, 38], [-h + 59, 26]].forEach(function (q, j) { var k = (i + j) % 2 ? '#e3e8ea' : '#d3dadd'; rr(c, x + 1, q[0] + 1, pw2 - 2, q[1] - 2, 3, k, OUT, 1); line(c, [[x + 3.4, q[0] + q[1] - 5], [x + 3.4, q[0] + 3.6], [x + pw2 - 6, q[0] + 3.6]], '#ffffff', 1.3); line(c, [[x + pw2 - 3.2, q[0] + 6], [x + pw2 - 3.2, q[0] + q[1] - 3.4], [x + 6, q[0] + q[1] - 3.4]], '#a3aeb4', 1.3); [[6.5, 6.5], [pw2 - 6.5, 6.5], [6.5, q[1] - 6.5], [pw2 - 6.5, q[1] - 6.5]].forEach(function (p) { ell(c, x + p[0], q[0] + p[1], 1.4, 1.4, '#8b979e', OUT, .6); }); }); }
      // light strip along the ceiling
      rail(c, -h, L, 8, '#c3ccd0'); fillW(c, '#2b323c', -h + 8, L, 13); for (i = 0; i < n * 2; i++) { x = i * pw2 / 2; rr(c, x + 3, -h + 11, pw2 / 2 - 6, 6.4, 3, '#4fd8e8', OUT, 1); line(c, [[x + 6, -h + 13], [x + pw2 / 2 - 8, -h + 13]], '#e6ffff', 1.6); } line(c, [[0, -h + 21], [L, -h + 21]], OUT, 1.2);
      // lower machinery
      fillW(c, '#3b434e', -45, L, 45); clipRect(c, 0, -45, L, 7, function () { fillW(c, '#efb92e', -45, L, 7); for (x = -8; x < L + 8; x += 14) poly(c, [[x, -38], [x + 7, -38], [x + 14, -45], [x + 7, -45]], '#2a2a2e', null); }); line(c, [[0, -45], [L, -45]], OUT, 1.4); line(c, [[0, -38], [L, -38]], OUT, 1.4);
      for (i = 0; i < n; i++) { x = i * pw2; panel(c, x + 3, -35, pw2 - 6, 26, i % 3 === 1 ? '#aeb8be' : '#8996a0', 2); if (i % 3 === 0) for (y = 0; y < 4; y++) { rr(c, x + 9, -31 + y * 5, pw2 - 18, 3, 1.4, '#20262e', OUT, .6); line(c, [[x + 10.4, -27.4 + y * 5], [x + pw2 - 10, -27.4 + y * 5]], '#c9d3d8', .8); } else if (i % 3 === 1) { rr(c, x + 8, -31, pw2 * .42, 18, 1.6, '#17303a', OUT, 1); line(c, [[x + 10, -21], [x + 14, -21], [x + 17, -27], [x + 20, -16], [x + 23, -21], [x + 6 + pw2 * .42, -21]], '#6ff2c4', 1.4); [['#e8523e', -28], ['#f0cc4a', -22], ['#8ccc46', -16]].forEach(function (b) { ell(c, x + pw2 - 16, b[1], 2.2, 2.2, b[0], OUT, .8); ell(c, x + pw2 - 9.5, b[1], 2.2, 2.2, '#4fd8e8', OUT, .8); }); } else { [-28, -17].forEach(function (Y, j) { rod(c, [[x + 4, Y], [x + pw2 - 4, Y]], j ? '#d98a3a' : '#c3ccd0', 5); [.25, .75].forEach(function (f) { rr(c, x + pw2 * f - 2.4, Y - 4.4, 4.8, 8.8, 1, '#5a6470', OUT, .9); }); }); } }
      rail(c, -8, L, 8, '#c3ccd0'); for (x = 12; x < L; x += 24) ell(c, x, -4, 1.4, 1.4, '#6b767e', OUT, .6);
    }
    else {
      fillW(c, '#e6cb72', -h, L, h); for (i = 0; i < L / 34; i++) blotch(c, r() * L, -30 - r() * (h - 34), 18 + r() * 22, 8 + r() * 12, r() > .45 ? '#dfc266' : '#ecd684', 200 + i); grime(c, 0, L, 0, 30, 4, '#c9a552'); grime(c, 0, L, 0, 18, 9, '#a3803e'); grime(c, 0, L, 0, 9, 13, '#7a5c2c');
      for (x = 26; x < L; x += 90 + r() * 40) { c.save(); c.translate(x, -h); c.scale(1, -1); grime(c, -14, 14, 0, 16, Math.floor(x), '#cfae58'); c.restore(); }
      for (i = 0; i < L / 42; i++) { x = r() * L; crack(c, x, -24 - r() * 90, r, 8 + r() * 5, OUT); if (r() > .5) crack(c, x + 5, -40 - r() * 60, r, 5, '#8a6c34'); }
      for (x = 84 + r() * 24; x < L - 20; x += 118 + r() * 40) { y = -29 - r() * 5; c.save(); c.beginPath(); for (i = 0; i < 10; i++) { var a = i / 10 * TAU, q = 11 + r() * 6; c.lineTo(x + Math.cos(a) * q * 1.25, y + Math.sin(a) * q); } c.closePath(); fs(c, '#f4e6b0', OUT, 2.4); c.clip(); bricks(c, x - 24, y - 18, 50, 36, 15, 7.4, ['#8a4634', '#7a3c2c'], '#3d2c22', r); fillW(c, 'rgba(20,14,10,.3)', y - 18, L, 9); c.restore(); plank(c, x - 21, y - 13, x + 21, y + 11, 7.4, '#bd8a4a', 7); plank(c, x - 20, y + 12, x + 21, y - 12, 7.4, '#cf9d5a', 8); }
      rail(c, -5, L, 5, '#8a6236');
    }
    c.restore();
  }
  // c is in wall space: x = centre, opening is 46 wide from y -109 to -58
  function glass(c, x, a, b, y0) { c.fillStyle = a; c.fillRect(x - 24, -122, 48, 66); c.fillStyle = b; c.fillRect(x - 24, -80, 48, 24); c.beginPath(); c.moveTo(x - 24, -66); c.quadraticCurveTo(x - 10, -78, x + 2, -68); c.quadraticCurveTo(x + 14, -76, x + 24, -68); c.lineTo(x + 24, -56); c.lineTo(x - 24, -56); fs(c, '#6d8a55', null); [[-20, 7], [-8, 2.6], [8, 5]].forEach(function (s) { poly(c, [[x + s[0] + 16, y0 || -109], [x + s[0] + 16 + s[1], y0 || -109], [x + s[0] - 4 + s[1], -58], [x + s[0] - 4, -58]], 'rgba(255,255,250,.42)', null); }); }
  function wWindow(c, x, r, style) {
    if (style && style !== 'boarded') return fancyWindow(c, x, style);
    rr(c, x - 28, -114, 56, 62, 1, '#8a6236', OUT, 1.8); line(c, [[x - 25.6, -54], [x - 25.6, -111.6], [x + 25, -111.6]], '#c49a5c', 1.4); clipRect(c, x - 23, -109, 46, 51, function () { glass(c, x, '#7f9aa0', '#94abab'); poly(c, [[x + 2, -109], [x + 23, -109], [x + 23, -90], [x + 12, -96], [x + 8, -88], [x + 4, -99]], '#2f2a24', OUT, 1.2); [[-20, -60], [-14, -70], [-6, -58]].forEach(function (p, i) { if (i) line(c, [[x - 20, -60], [x + p[0], p[1]]], OUT, .8); }); });
    c.beginPath(); c.rect(x - 23, -109, 46, 51); fs(c, null, OUT, 1.6); line(c, [[x, -109], [x, -58]], OUT, 5); line(c, [[x, -109], [x, -58]], '#a87a48', 2.8); rr(c, x - 31, -55, 62, 7, 1, '#a87a48', OUT, 1.6); line(c, [[x - 29, -53], [x + 28, -53]], '#dcb67a', 1.2);
    [[-93, 5], [-68, -6]].forEach(function (b, i) { var k = (r() - .5) * 6 + b[1]; plank(c, x - 32, b[0] - k, x + 32, b[0] + k, 10.5, i ? '#bd8a4a' : '#cf9d5a', 4 + i); });
  }
  function fancyWindow(c, x, st) {
    var F = { beads: ['#a8602c', '#d9964a'], papel: ['#2f7fa0', '#6fbcd0'], wave: ['#d9ae6a', '#f2dca8'], marquee: ['#8e1c2c', '#e0ab3a'], signal: ['#2f62b8', '#f6cf3a'], moongate: ['#b3262a', '#e8686a'], gingham: ['#ece6d6', '#cfc8b4'], neon: ['#3a3d42', '#e0568c'], stained: ['#6b6a62', '#a3a298'], gothic: ['#5c3018', '#8a5530'], golden: ['#a8741e', '#f0cc6a'], pubglass: ['#4b2813', '#7a4a28'], shutters: ['#7a3820', '#b0683e'], porthole: ['#a8741e', '#e3b64a'], labglass: ['#8d9aa0', '#c3ccce'], starglass: ['#dfe6ea', '#ffffff'], loveglass: ['#a83250', '#f08ca0'], haunted: ['#3a2947', '#6d5484'], frosted: ['#a8322c', '#e0685c'], arrowslit: ['#8d939e', '#b9bec6'], gearglass: ['#b0762e', '#e8c47a'] }[st] || ['#8a6236', '#a87a48'], arch = st === 'gothic' || st === 'stained' || st === 'golden' || st === 'arrowslit', i, j;
    function fillPort(col, y, q) { c.fillStyle = col; c.fillRect(x - 27, y, 54, q); }
    function shape(g) { c.beginPath(); if (st === 'porthole' || st === 'moongate') { c.arc(x, -84, 24 + g, 0, TAU); return; } if (st === 'starglass' || st === 'gearglass') { rr(c, x - 23 - g, -109 - g, 46 + g * 2, 51 + g * 2, 11 + g, null, false); return; } if (st === 'loveglass') { c.moveTo(x, -56 + g * 1.35); [-1, 1].forEach(function (s, n) { var p = [[x + s * (17 + g * .7), -70 + g * .5, x + s * (26 + g), -82, x + s * (26 + g), -95], [x + s * (26 + g), -114 - g, x + s * 4, -116 - g, x, -101 - g * .5]]; if (n) { c.bezierCurveTo(p[1][2], p[1][3], p[1][0], p[1][1], p[0][4], p[0][5]); c.bezierCurveTo(p[0][2], p[0][3], p[0][0], p[0][1], x, -56 + g * 1.35); } else p.forEach(function (b) { c.bezierCurveTo.apply(c, b); }); }); c.closePath(); return; } if (st === 'haunted') { c.moveTo(x - 24 - g, -57 + g); c.lineTo(x - 20 - g, -112 - g); c.lineTo(x + 25 + g, -106 - g); c.lineTo(x + 21 + g, -58 + g); c.closePath(); return; } c.moveTo(x - 23 - g, -58 + g); c.lineTo(x - 23 - g, arch ? -88 : -109 - g); if (arch) { c.quadraticCurveTo(x - 20 - g, -106 - g, x, -118 - g); c.quadraticCurveTo(x + 20 + g, -106 - g, x + 23 + g, -88); } else c.lineTo(x + 23 + g, -109 - g); c.lineTo(x + 23 + g, -58 + g); c.closePath(); }
    shape(6); fs(c, F[0], OUT, 1.8); shape(4); fs(c, null, shade(F[0], .4), 1.1); shape(1.6); fs(c, null, shade(F[0], -.4), 1.4); c.save(); shape(0); c.clip(); glass(c, x, '#8fb4c0', '#bcd3d2', -120);
    if (st === 'gothic') { for (i = -3; i < 4; i++) line(c, [[x + i * 7.6, -120], [x + i * 7.6, -56]], OUT, 1); for (j = 0; j < 6; j++) line(c, [[x - 24, -64 - j * 9.4], [x + 24, -64 - j * 9.4]], OUT, 1); }
    if (st === 'golden') { for (i = -7; i < 8; i++) { line(c, [[x + i * 9 - 34, -120], [x + i * 9 + 34, -56]], OUT, 1); line(c, [[x + i * 9 + 34, -120], [x + i * 9 - 34, -56]], OUT, 1); } [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(x + s * 25, -112); c.quadraticCurveTo(x + s * 2, -104, x + s * 11, -84); c.quadraticCurveTo(x + s * 15, -78, x + s * 19, -56); c.lineTo(x + s * 25, -56); fs(c, '#8c2430', OUT, 1.2); line(c, [[x + s * 11, -98], [x + s * 17, -80], [x + s * 21, -58]], '#54121c', 1.2); line(c, [[x + s * 16, -104], [x + s * 21, -80]], '#cf6a72', 1.1); rod(c, [[x + s * 12, -83], [x + s * 24, -80]], '#e3b64a', 2); }); }
    if (st === 'gingham') { [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(x + s * 24, -96); c.lineTo(x + s * 7, -96); c.quadraticCurveTo(x + s * 11, -80, x + s * 18, -76); c.quadraticCurveTo(x + s * 15, -66, x + s * 13, -57); c.lineTo(x + s * 24, -57); fs(c, '#c23a34', OUT, 1.2); [12, 16, 20].forEach(function (k) { line(c, [[x + s * k, -95], [x + s * (k + 3), -78]], '#f1e9d2', 1.4); }); line(c, [[x + s * 19, -75], [x + s * 18, -58]], '#f1e9d2', 1.4); line(c, [[x + s * 23, -77], [x + s * 15, -75]], '#f0cc4a', 2.4); }); for (i = 0; i < 8; i++) for (j = 0; j < 3; j++) { c.fillStyle = (i + j) % 2 ? '#f6f0e0' : '#c23a34'; c.fillRect(x - 24 + i * 6, -110 + j * 5.4, 6, 5.4); } line(c, [[x - 24, -93.6], [x + 24, -93.6]], OUT, 1.2); }
    if (st === 'stained') { ['#b8342e', '#d9822e', '#e8c048', '#6fa83a', '#36918e', '#3f68a8', '#75508f', '#c96a84'].forEach(function (col, k) { var a = k * Math.PI / 4, b = a + Math.PI / 4, m = a + Math.PI / 8; poly(c, [[x, -84], [x + Math.cos(a) * 60, -84 + Math.sin(a) * 60], [x + Math.cos(b) * 60, -84 + Math.sin(b) * 60]], col, OUT, 1.4); poly(c, [[x, -84], [x + Math.cos(a) * 24, -84 + Math.sin(a) * 24], [x + Math.cos(m) * 24, -84 + Math.sin(m) * 24]], shade(col, .4), null); }); ell(c, x, -84, 21, 21, null, OUT, 1.2); ell(c, x, -84, 14, 14, '#f2e4ae', OUT, 1.6); skull(c, x, -84, 1); poly(c, [[x - 2, -120], [x + 5, -120], [x - 17, -56], [x - 24, -56]], 'rgba(255,255,250,.25)', null); }
    if (st === 'loveglass') { fillPort('#e8788c', -124, 72); for (i = 0; i < 5; i++) for (j = 0; j < 6; j++) poly(c, [[x - 30 + i * 14 + (j % 2) * 7, -118 + j * 11], [x - 23 + i * 14 + (j % 2) * 7, -107 + j * 11], [x - 30 + i * 14 + (j % 2) * 7, -96 + j * 11], [x - 37 + i * 14 + (j % 2) * 7, -107 + j * 11]], ['#f2a0ac', '#d8566e', '#f7c4c4', '#e0687e'][(i + j * 2) % 4], '#7d2038', 1.1); rHeart(c, x, -88, 1.35, '#c22f4a', OUT, 1.6); line(c, [[x - 7, -92], [x - 4, -95]], '#ffd0d6', 1.5); rod(c, [[x - 19, -78], [x + 18, -97]], '#e3b64a', 1.8); poly(c, [[x + 23, -100], [x + 15, -99.6], [x + 18, -93.4]], '#e4e8ea', OUT, 1); rHeart(c, x, -88, .7, '#d8405a', null); poly(c, [[x - 10, -116], [x - 4, -116], [x - 18, -70], [x - 24, -78]], 'rgba(255,255,250,.28)', null); }
    if (st === 'haunted') { fillPort('#2f2350', -124, 72); fillPort('#4d3570', -86, 34); ell(c, x + 6, -91, 13, 13, '#ffe08a', OUT, 1.2); ell(c, x + 2, -95, 2.6, 2.2, '#e8b85a', null); ell(c, x + 11, -87, 3.4, 2.8, '#e8b85a', null); rBat(c, x + 2, -88, .8, '#1a1420'); rBat(c, x - 13, -102, .5, '#1a1420'); poly(c, [[x - 27, -54], [x - 27, -66], [x - 14, -70], [x + 4, -64], [x + 27, -68], [x + 27, -54]], '#1d2a20', OUT, 1); line(c, [[x - 15, -62], [x - 14, -80], [x - 20, -90]], '#1a1420', 2.6); line(c, [[x - 14, -78], [x - 6, -84]], '#1a1420', 1.8); [[11, -66], [17, -67]].forEach(function (p) { ell(c, x + p[0], p[1], 1.5, 1.8, '#b8f04a', null); }); poly(c, [[x - 4, -112], [x + 3, -112], [x - 12, -56], [x - 19, -56]], 'rgba(255,255,250,.13)', null); }
    if (st === 'frosted') { fillPort('#24406a', -124, 72); fillPort('#3f6a94', -84, 32); [[-15, -101], [3, -104], [15, -94], [-4, -90], [-18, -84], [12, -79], [4, -97]].forEach(function (p) { ell(c, x + p[0], p[1], 1.4, 1.4, '#fff', null); }); c.beginPath(); c.moveTo(x - 27, -54); c.lineTo(x - 27, -68); c.quadraticCurveTo(x - 6, -76, x + 27, -65); c.lineTo(x + 27, -54); fs(c, '#eef4f7', OUT, 1.1); rr(c, x + 3, -70, 4, 7, .5, '#6b4022', OUT, 1); [[13, -68, 12], [10, -76, 11], [7, -84, 10]].forEach(function (t) { poly(c, [[x + 5 - t[0], t[1]], [x + 5 + t[0], t[1]], [x + 5, t[1] - t[2] - 3]], '#3a7a42', OUT, 1.2); line(c, [[x + 5 - t[0] * .5, t[1] - t[2] * .6], [x + 5, t[1] - t[2] - 1.6]], '#f2f8fa', 2); }); [-1, 1].forEach(function (s) { poly(c, [[x + s * 27, -112], [x + s * 5, -112], [x + s * 13, -106], [x + s * 17, -99], [x + s * 27, -91]], 'rgba(240,250,255,.85)', null); poly(c, [[x + s * 27, -56], [x + s * 10, -56], [x + s * 18, -62], [x + s * 27, -74]], 'rgba(240,250,255,.85)', null); }); }
    if (st === 'beads') { fillPort('#f2852e', -124, 72); fillPort('#f6b84a', -92, 14); fillPort('#f9dc7a', -78, 26); ell(c, x, -74, 13, 13, '#fff0b0', '#e8703a', 1.4); poly(c, [[x - 27, -54], [x - 27, -64], [x - 10, -70], [x + 8, -63], [x + 27, -69], [x + 27, -54]], '#6a9a3a', OUT, 1.1); daisy(c, x - 13, -62, 5, '#fbf8f0'); daisy(c, x + 14, -61, 5, '#f6a8c4'); for (i = -5; i < 6; i++) { var bl = 14 + Math.abs(i) * 5.4; line(c, [[x + i * 4.6, -110], [x + i * 4.6, -110 + bl]], OUT, 1); for (j = 0; j * 4.8 < bl; j++) ell(c, x + i * 4.6, -107 + j * 4.8, 2.1, 2.1, DYE[(j + i + 6) % 6], OUT, .8); } }
    if (st === 'papel') { fillPort('#58b0d0', -124, 72); fillPort('#f6d28a', -80, 30); poly(c, [[x - 27, -54], [x - 27, -72], [x - 14, -72], [x - 10, -64], [x + 10, -64], [x + 14, -78], [x + 27, -78], [x + 27, -54]], '#c9622e', OUT, 1.2); line(c, [[x - 1, -57], [x - 1, -84]], OUT, 7); line(c, [[x - 1, -57], [x - 1, -84]], '#4f9a4a', 4.8); [[-1, -70, -9, -78], [-1, -66, 8, -76]].forEach(function (p) { [[OUT, 5.6], ['#4f9a4a', 3.4]].forEach(function (k) { line(c, [[x + p[0], p[1]], [x + p[2], p[1]], [x + p[2], p[3]]], k[0], k[1]); }); }); for (i = 0; i < 4; i++) { poly(c, [[x - 24 + i * 12.4, -111], [x - 13 + i * 12.4, -111], [x - 13 + i * 12.4, -99], [x - 18.500 + i * 12.4, -95], [x - 24 + i * 12.4, -99]], SERAPE[[0, 2, 5, 3][i]], OUT, 1.1); ell(c, x - 18.5 + i * 12.4, -104, 2.6, 2.4, '#fff3d8', null); } }
    if (st === 'wave') { fillPort('#8fd8ee', -124, 72); ell(c, x + 12, -100, 7, 7, '#ffe98a', OUT, 1.2); fillPort('#2f94b0', -82, 32); c.beginPath(); c.moveTo(x - 28, -54); c.lineTo(x - 28, -84); c.quadraticCurveTo(x - 18, -104, x - 3, -98); c.quadraticCurveTo(x + 5, -92, x - 1, -87); c.quadraticCurveTo(x - 6, -91, x - 9, -86); c.quadraticCurveTo(x - 6, -70, x + 28, -68); c.lineTo(x + 28, -54); c.closePath(); fs(c, '#3fb0c4', OUT, 1.4); c.beginPath(); c.moveTo(x - 25, -84); c.quadraticCurveTo(x - 15, -99, x - 4, -95); fs(c, null, '#f4fdff', 3); [[-20, -70], [-6, -63], [10, -61]].forEach(function (p) { line(c, [[x + p[0], p[1]], [x + p[0] + 7, p[1] + 1.4]], '#bdf0f4', 1.5); }); c.beginPath(); c.moveTo(x + 6, -68); c.quadraticCurveTo(x + 9, -82, x + 17, -85); c.quadraticCurveTo(x + 15, -76, x + 19, -67.600); c.closePath(); fs(c, '#5d7a92', OUT, 1.4); }
    if (st === 'marquee') { fillPort('#1f1838', -124, 72); poly(c, [[x - 18, -54], [x - 26, -114], [x - 12, -114]], 'rgba(255,244,170,.5)', null); poly(c, [[x + 16, -54], [x + 10, -114], [x + 24, -114]], 'rgba(255,244,170,.4)', null); poly(c, [[x - 27, -54], [x - 27, -72], [x - 8, -80], [x + 10, -72], [x + 27, -78], [x + 27, -54]], '#3a2c54', OUT, 1.2); text(c, 'HORRORWOOD', x, -75, 9.4, '#fbf6ea', OUT, 2.4, 44); rr(c, x - 12, -68, 24, 12, 1, '#e8b84a', OUT, 1.2); text(c, 'EXIT?', x, -61.6, 7.4, '#8e1c2c'); [[-6, -104], [2, -98], [6, -106]].forEach(function (p) { ell(c, x + p[0], p[1], 1, 1, '#fff', null); }); }
    if (st === 'signal') { fillPort('#1f2658', -124, 72); fillPort('#3f3a84', -88, 34); poly(c, [[x + 14, -54], [x - 17, -98], [x + 9, -106]], 'rgba(255,240,140,.45)', null); ell(c, x - 4, -98, 14, 9.6, '#ffe98a', OUT, 1.3); brain(c, x - 4, -96.4, .56, '#5a3f6a'); [[-27, 13, 20], [-14, 11, 12], [-3, 10, 18], [16, 12, 24]].forEach(function (b, n) { rr(c, x + b[0], -54 - b[2], b[1], b[2] + 3, .3, n % 2 ? '#161a40' : '#1d2250', OUT, 1.2); for (i = 0; i < 3; i++) for (j = 0; j < 2; j++) if ((i + j + n) % 3) { c.fillStyle = '#ffe27a'; c.fillRect(x + b[0] + 2.4 + j * 4.4, -51 - b[2] + i * 5, 2.4, 2.800); } }); }
    if (st === 'moongate') { fillPort('#f6c4a8', -124, 72); fillPort('#f9e0bc', -92, 20); ell(c, x + 9, -96, 6.4, 6.4, '#d8483a', null); poly(c, [[x - 26, -64], [x - 6, -92], [x - 2, -89], [x + 20, -64]], '#6a86a8', OUT, 1.3); poly(c, [[x - 6, -92], [x - 2, -89], [x + 3, -82], [x - 2, -84], [x - 5, -80], [x - 9, -84], [x - 13, -82]], '#fbf8f0', OUT, 1); fillPort('#7fae6a', -68, 16); line(c, [[x - 27, -68], [x + 27, -68]], OUT, 1.1); line(c, [[x + 26, -84], [x + 12, -90], [x - 2, -104]], OUT, 4.6); line(c, [[x + 26, -84], [x + 12, -90], [x - 2, -104]], '#5d3a2e', 2.6); [[-2, -104], [5, -97], [13, -91], [14, -98], [20, -86]].forEach(function (p) { petal5(c, x + p[0], p[1], 4.6, '#f6b4c6'); }); }
    if (st === 'arrowslit') { fillPort('#e09a5a', -124, 72); fillPort('#f2c888', -86, 34); poly(c, [[x - 27, -54], [x - 27, -68], [x - 8, -74], [x + 10, -68], [x + 27, -72], [x + 27, -54]], '#6c7f46', OUT, 1.1); [[-12, 15, 30], [9, 12, 22]].forEach(function (t) { var X = x + t[0], Y = -62 - t[2]; rr(c, X - t[1] / 2, Y, t[1], t[2], .4, '#6b7080', OUT, 1.3); for (i = 0; i < 3; i++) rr(c, X - t[1] / 2 - 1.6 + i * (t[1] + 3.2) / 2.7, Y - 4, 4, 5, .3, '#7d8292', OUT, 1); rr(c, X - 1.4, Y + 8, 2.8, 6, 1.2, '#ffd84a', OUT, .8); }); line(c, [[x - 12, -96], [x - 12, -108]], OUT, 1.6); poly(c, [[x - 12, -108], [x - 1, -104.6], [x - 12, -101]], '#a02c30', OUT, 1); poly(c, [[x + 4, -120], [x + 9, -120], [x - 9, -56], [x - 14, -56]], 'rgba(255,255,250,.2)', null); }
    if (st === 'gearglass') { fillPort('#e8993a', -124, 72); fillPort('#f6c45e', -90, 38); poly(c, [[x - 27, -54], [x - 27, -66], [x - 19, -66], [x - 19, -76], [x - 12, -76], [x - 12, -64], [x + 6, -64], [x + 6, -72], [x + 12, -72], [x + 12, -63], [x + 27, -63], [x + 27, -54]], '#8a4a22', null); rGear(c, x - 8, -92, 15.4, 10, '#7a5230', '#f0b050'); rGear(c, x + 13, -74, 11.4, 8, '#a87434', '#f6c45e'); rGear(c, x + 14, -102, 7, 7, '#5f4630', '#e8993a'); poly(c, [[x + 1, -112], [x + 7, -112], [x - 12, -56], [x - 18, -56]], 'rgba(255,255,250,.24)', null); }
    if (st === 'pubglass') { for (j = 0; j < 5; j++) for (i = 0; i < 5; i++) { var gx = x - 24 + i * 9.6, gy = -110 + j * 10.6, gc2 = ['#4f8a4a', '#d9962e', '#3f7440', '#e6b14a', '#5f9c56'][(i * 2 + j * 3) % 5]; rr(c, gx, gy, 9.6, 10.6, 0, gc2, OUT, 1.3); line(c, [[gx + 2, gy + 7], [gx + 2, gy + 2.2], [gx + 6, gy + 2.2]], shade(gc2, .45), 1.1); } ell(c, x, -84, 14.4, 14.4, '#2f5a38', OUT, 1.8); ell(c, x, -84, 11.6, 11.6, '#f0c868', OUT, 1.2); rr(c, x + 3, -87.6, 6.4, 7, 2.4, null, OUT, 3.4); rr(c, x + 3, -87.6, 6.4, 7, 2.4, null, '#f7f0da', 1.4); rr(c, x - 6, -90, 10.6, 13, 1, '#b5641c', OUT, 1.3); ell(c, x - 3.6, -90.4, 3, 2.6, '#fff8e4', OUT, 1); ell(c, x + 2, -90.6, 3.4, 2.8, '#fff8e4', OUT, 1); rr(c, x - 5, -90.4, 8.6, 2.6, .4, '#fff8e4', null); line(c, [[x - 3.6, -86], [x - 3.6, -79.6]], '#f0b050', 1.2); }
    if (st === 'shutters') { [['#5d3a6e', -110, 15], ['#b0506a', -95, 12], ['#e88a4a', -83, 12], ['#f6c25e', -71, 16]].forEach(function (b) { c.fillStyle = b[0]; c.fillRect(x - 24, b[1], 48, b[2]); }); ell(c, x + 2, -72, 7.6, 7.6, '#fff0b4', null); poly(c, [[x - 24, -56], [x - 24, -72], [x - 12, -72], [x - 9, -63], [x + 8, -64], [x + 13, -76], [x + 24, -76], [x + 24, -56]], '#6b2f2a', OUT, 1.1); rod(c, [[x - 1, -57], [x - 1, -74]], '#4c7a3a', 3); rod(c, [[x - 1, -64], [x - 6, -64], [x - 6, -69]], '#4c7a3a', 2.2); [-1, 1].forEach(function (q) { var a = x + q * 24, b = x + q * 9; poly(c, [[a, -110], [b, -106], [b, -61], [a, -57]], '#b0683e', OUT, 1.6); for (j = 0; j < 7; j++) { var t = j / 7, y0 = -103 + j * 6, y1 = y0 + 3.4; poly(c, [[a - q * 3, y0 - 1.6 + t * 2.6], [b + q * 2.4, y0], [b + q * 2.4, y1], [a - q * 3, y1 - 1 + t * 2.4]], j % 2 ? '#8e4a2a' : '#9a5230', OUT, .9); } ell(c, b + q * 1.6, -83, 1.1, 1.1, '#f0cc6a', OUT, .7); }); }
    if (st === 'porthole') { fillPort('#1f5a66', -122, 70); fillPort('#2f7f86', -122, 30); poly(c, [[x - 12, -110], [x - 4, -110], [x - 14, -58], [x - 26, -58]], 'rgba(210,250,240,.18)', null); poly(c, [[x - 24, -56], [x - 24, -68], [x - 12, -64], [x + 4, -69], [x + 14, -65], [x + 25, -70], [x + 25, -56]], '#7d6a42', OUT, 1.1); [[-15, 13], [16, 17]].forEach(function (p) { c.beginPath(); c.moveTo(x + p[0], -64); c.bezierCurveTo(x + p[0] - 5, -70, x + p[0] + 5, -76, x + p[0], -64 - p[1]); fs(c, null, OUT, 4); fs(c, null, '#6fa83a', 2.2); }); line(c, [[x - 9, -88], [x + 9, -88]], OUT, 4); line(c, [[x - 9, -88], [x + 9, -88]], BONE, 2); [-5, 0, 5].forEach(function (d, n) { line(c, [[x + d, -92.6 + n * .8], [x + d, -83.4 - n * .8]], OUT, 3.4); line(c, [[x + d, -92.6 + n * .8], [x + d, -83.4 - n * .8]], BONE, 1.7); }); poly(c, [[x + 9, -88], [x + 16, -93], [x + 14, -88], [x + 16, -83]], BONE, OUT, 1.1); poly(c, [[x - 8, -94], [x - 18, -87], [x - 13, -86], [x - 17, -83], [x - 8, -82]], BONE, OUT, 1.2); ell(c, x - 11.4, -89, 1.7, 1.9, OUT, null); [[8, -100, 2], [12, -105, 1.3], [-3, -101, 1.5]].forEach(function (b) { ell(c, x + b[0], b[1], b[2], b[2], null, '#d9fbf4', 1); }); poly(c, [[x + 6, -110], [x + 11, -110], [x - 7, -58], [x - 12, -58]], 'rgba(255,255,250,.2)', null); }
    if (st === 'labglass') { fillPort('#1f4a24', -122, 70); fillPort('#3f8a2c', -96, 44); fillPort('#7ccf3a', -78, 26); ell(c, x, -80, 17, 15, 'rgba(214,255,130,.45)', null); [[-13, 11, 17, '#d9482e'], [11, 12, 22, '#5fc4d8']].forEach(function (b) { var X = x + b[0]; poly(c, [[X - 2.6, -66 - b[2]], [X + 2.6, -66 - b[2]], [X + 2.6, -78], [X + b[1] * .7, -66], [X - b[1] * .7, -66], [X - 2.6, -78]], 'rgba(235,255,240,.85)', OUT, 1.3); poly(c, [[X - 3.6, -75], [X + 3.6, -75], [X + b[1] * .62, -67], [X - b[1] * .62, -67]], b[3], null); }); ell(c, x + 11, -92, 2, 2, null, '#eaffc0', 1.1); ell(c, x + 14, -98, 1.4, 1.4, null, '#eaffc0', 1); c.fillStyle = '#e2b530'; c.fillRect(x - 24, -66, 48, 9); for (i = -4; i < 5; i++) poly(c, [[x + i * 8, -66], [x + i * 8 + 4, -66], [x + i * 8, -57], [x + i * 8 - 4, -57]], '#2b2f31', null); line(c, [[x - 24, -66], [x + 24, -66]], OUT, 1.3); poly(c, [[x - 8, -110], [x + 1, -110], [x - 12, -66], [x - 21, -66]], 'rgba(255,255,250,.22)', null); }
    if (st === 'starglass') { fillPort('#151a38', -124, 72); blotch(c, x - 9, -98, 17, 9, '#3a2a62', 21); blotch(c, x + 13, -68, 15, 8, '#24467a', 33); [[-17, -104, 1.1], [-9, -92, .8], [15, -104, 1.3], [19, -88, .8], [-19, -78, 1], [-6, -65, .9], [4, -103, .7], [17, -64, 1.1], [-14, -67, .7]].forEach(function (p) { ell(c, x + p[0], p[1], p[2], p[2], '#fff', null); }); [[-14, -84], [12, -97]].forEach(function (p) { line(c, [[x + p[0] - 3, p[1]], [x + p[0] + 3, p[1]]], '#fff6c4', 1); line(c, [[x + p[0], p[1] - 3], [x + p[0], p[1] + 3]], '#fff6c4', 1); }); c.save(); c.translate(x + 3, -80); c.rotate(-.35); c.beginPath(); c.ellipse(0, 0, 17, 5, 0, Math.PI, TAU); fs(c, null, OUT, 4.4); fs(c, null, '#e8c060', 2.6); ell(c, 0, 0, 9.4, 9.4, '#d8683e', OUT, 1.4); c.beginPath(); c.arc(0, 0, 8.6, -.9, 1.9); c.quadraticCurveTo(5, 3, 5.3, -6.7); fs(c, '#94382a', null); line(c, [[-7, -3.4], [3, -3.8]], '#f0a070', 1.4); c.beginPath(); c.ellipse(0, 0, 17, 5, 0, 0, Math.PI); fs(c, null, OUT, 4.4); fs(c, null, '#e8c060', 2.6); c.restore(); poly(c, [[x + 8, -112], [x + 14, -112], [x - 6, -56], [x - 12, -56]], 'rgba(200,235,255,.16)', null); }
    c.restore();
    if (st === 'gothic') { line(c, [[x, -117], [x, -58]], OUT, 4.4); line(c, [[x, -117], [x, -58]], F[1], 2.4); line(c, [[x - 23, -88], [x + 23, -88]], OUT, 4); line(c, [[x - 23, -88], [x + 23, -88]], F[1], 2); }
    else if (st === 'gingham' || st === 'neon') { line(c, [[x, -109], [x, -58]], OUT, 4.4); line(c, [[x, -109], [x, -58]], shade(F[0], .15), 2.4); }
    if (st === 'neon') { shape(3.8); fs(c, null, OUT, 6); shape(3.8); fs(c, null, F[1], 4.2); shape(3.8); fs(c, null, '#ffe3ec', .9); }
    shape(0); fs(c, null, OUT, 1.4); if (st === 'golden') { shape(3); fs(c, null, F[1], 1.4); brain(c, x, -120, .5, '#e0a428'); [-1, 1].forEach(function (s) { scroll(c, x + s * 5, -113, .8, s, BRASS, s * .5); }); }
    if (st === 'moongate') { for (i = 0; i < 4; i++) { var mg = i * Math.PI / 2 + Math.PI / 4; c.save(); c.translate(x + Math.cos(mg) * 27, -84 + Math.sin(mg) * 27); c.rotate(mg); rr(c, -3.6, -4, 7.2, 8, .6, '#e0ab3a', OUT, 1.2); c.restore(); } return; }
    if (st === 'marquee') for (i = 0; i < 16; i++) { var mq = i < 5 ? [-24 + i * 12, -112] : i < 10 ? [-24 + (i - 5) * 12, -55.4] : [i < 13 ? -26 : 26, -100 + (i - 10) % 3 * 16]; ell(c, x + mq[0], mq[1], 2, 2, i % 2 ? '#fff3b8' : '#ffd84a', OUT, .9); }
    if (st === 'porthole') { for (i = 0; i < 8; i++) stud(c, x + Math.cos(i * Math.PI / 4 + .39) * 27.4, -84 + Math.sin(i * Math.PI / 4 + .39) * 27.4, 1.7, '#f6dc86'); return; }
    if (st === 'loveglass') return;
    if (st === 'haunted') { line(c, [[x + 1, -109], [x - 1, -58]], OUT, 4); line(c, [[x + 1, -109], [x - 1, -58]], F[1], 2); line(c, [[x - 22, -82], [x + 23, -86]], OUT, 4); line(c, [[x - 22, -82], [x + 23, -86]], F[1], 2); }
    if (st === 'arrowslit') { [[-26, -97], [-26, -78], [26, -97], [26, -78]].forEach(function (p) { line(c, [[x + p[0] - 3, p[1]], [x + p[0] + 3, p[1]]], OUT, 1.2); }); line(c, [[x, -118], [x, -124]], OUT, 1.2); }
    if (st === 'gearglass') for (i = 0; i < 8; i++) { var gp = [[-26, -96], [-26, -71], [26, -96], [26, -71], [-12, -112], [12, -112], [-12, -55], [12, -55]][i]; stud(c, x + gp[0], gp[1], 1.5, '#f6dc86'); }
    if (st === 'starglass') { shape(3); fs(c, null, '#62e4ee', 1.3); }
    if (st === 'labglass') [[-26, -112], [26, -112], [-26, -84], [26, -84], [-26, -60], [26, -60]].forEach(function (p) { stud(c, x + p[0], p[1], 1.4, '#e4eaec'); });
    rr(c, x - 31, -55, 62, 7, 1, st === 'neon' ? '#5a5e64' : F[st === 'stained' ? 1 : 0], OUT, 1.6); line(c, [[x - 29, -53], [x + 28, -53]], 'rgba(255,253,240,.6)', 1.1);
    if (st === 'frosted') { c.beginPath(); c.moveTo(x - 32, -53); c.quadraticCurveTo(x - 30, -60, x - 17, -58); c.quadraticCurveTo(x, -62, x + 14, -58); c.quadraticCurveTo(x + 30, -60, x + 32, -53); c.quadraticCurveTo(x + 24, -49, x + 18, -53); c.quadraticCurveTo(x + 4, -50, x - 6, -53); c.quadraticCurveTo(x - 18, -47, x - 24, -53); c.closePath(); fs(c, '#f4f8fa', OUT, 1.4); }
  }
  function wPoster(c, x, k) { c.save(); c.translate(x, -82); c.rotate(k % 2 ? .06 : -.05); rr(c, -17, -24, 34, 48, .6, ['#e8d6a4', '#c8702a', '#7d9c4a'][k % 3], OUT, 1.4); line(c, [[-15, 20], [-15, -22], [13, -22]], 'rgba(255,253,240,.6)', 1.1); if (k % 3 === 0) { text(c, 'WANTED', 0, -15, 9, '#5c2217'); brain(c, 0, 0, .75, '#d98a96'); text(c, 'FRESH', 0, 16, 9, '#5c2217'); } else if (k % 3 === 1) { skull(c, 0, -5, 1.2); text(c, 'EAT!', 0, 15, 12, '#f7f0da', OUT, 3); } else { text(c, 'BITE', 0, -15, 11, '#f7f0da', OUT, 3); eye(c, 0, 0, 8, '#c22f2b'); text(c, 'ME', 0, 16, 11, '#f7f0da', OUT, 3); } poly(c, [[17, 24], [9, 24], [17, 16]], '#b9a478', OUT, 1); stud(c, 0, -21.6, 1.5, '#c22f2b'); c.restore(); }
  function wChalk(c, x) { rr(c, x - 27, -116, 54, 66, 1, '#7a4a28', OUT, 1.8); line(c, [[x - 25, -52], [x - 25, -114], [x + 24, -114]], '#b9804a', 1.2); rr(c, x - 23, -112, 46, 58, .6, '#2b3330', OUT, 1.2); blotch(c, x + 4, -80, 18, 12, '#36403c', 4); text(c, 'MENU', x, -104, 11, '#f4efdc'); [['BRAIN', '5'], ['GOO', '8'], ['TOES', '12']].forEach(function (m, i) { c.font = '8px ' + FONT; c.textAlign = 'left'; c.fillStyle = ['#e8a8b0', '#bcd890', '#ecc98a'][i]; c.fillText(m[0], x - 19, -91 + i * 11); c.textAlign = 'right'; c.fillText('$' + m[1], x + 19, -91 + i * 11); }); line(c, [[x - 18, -60], [x + 6, -61]], '#cfd6cc', 1.1); skull(c, x + 14, -62, .4); }
  function wLamp(c, x) { scroll(c, x - 1, -72, .8, -1, BRASS); scroll(c, x + 1, -72, .8, 1, BRASS); rr(c, x - 4, -82, 8, 15, 1.6, BRASS, OUT, 1.2); rod(c, [[x, -76], [x, -86]], BRASS, 2); poly(c, [[x - 11, -85], [x + 11, -85], [x + 7, -101], [x - 7, -101]], '#f2dd9a', OUT, 1.5); poly(c, [[x + 3, -85], [x + 11, -85], [x + 7, -101], [x + 3, -101]], '#cfa650', null); line(c, [[x - 7, -87], [x - 4.6, -99]], '#fffbe8', 1.8); poly(c, [[x - 11, -85], [x + 11, -85], [x + 7, -101], [x - 7, -101]], null, OUT, 1.5); line(c, [[x - 10, -87.4], [x + 10, -87.4]], '#a8742e', 1); }
  /* wall art: W.<id>(c) draws one picture in wall space, centred on x = 0, between y -120 and -50, at most 58 wide */
  var W = {};
  function artArc(c, x, y, r, a, b, col, lw) { c.beginPath(); c.arc(x, y, r, a, b); fs(c, null, col, lw); }
  function artGlow(c, x, y, r, rgb, a) { var g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); ell(c, x, y, r, r, g, null); }
  function artTube(c, lines, col) { [[7.5, .22], [5, .35]].forEach(function (g) { c.save(); c.globalAlpha = g[1]; lines.forEach(function (l) { line(c, l, col, g[0]); }); c.restore(); }); lines.forEach(function (l) { line(c, l, col, 2.9); }); lines.forEach(function (l) { line(c, l, shade(col, .8), 1.1); }); }
  function artFrame(c, x, y, wd, h, k, col) { // moulded picture frame with mitred corners, k wide
    rr(c, x, y, wd, h, 1, col, OUT, 1.8); poly(c, [[x + wd, y], [x + wd, y + h], [x, y + h], [x + k, y + h - k], [x + wd - k, y + h - k], [x + wd - k, y + k]], shade(col, -.25), null);
    rr(c, x + k * .5, y + k * .5, wd - k, h - k, .6, null, shade(col, .5), 1.2); [[x, y, 1, 1], [x + wd, y, -1, 1], [x, y + h, 1, -1], [x + wd, y + h, -1, -1]].forEach(function (p) { line(c, [[p[0], p[1]], [p[0] + p[2] * k, p[1] + p[3] * k]], shade(col, -.55), .9); });
    rr(c, x, y, wd, h, 1, null, OUT, 1.8); rr(c, x + k, y + k, wd - k * 2, h - k * 2, .4, null, OUT, 1.4);
  }
  W.art_clock = function (c) {
    var i, a, y = -85;
    [-1, 1].forEach(function (s) { for (i = -1; i < 2; i++) rr(c, s > 0 ? 18 : -28.6, y - 2.6 + i * 8, 10.6, 5.2, 1.6, '#c23a34', OUT, 1.3); });
    ell(c, 0, y, 25.6, 25.6, '#8e9aa0', OUT, 1.8); artArc(c, 0, y, 23.4, 2.6, 5.4, '#f4f8f8', 3); artArc(c, 0, y, 23.4, -.5, .5, '#dfe7e8', 2); artArc(c, 0, y, 23.6, .8, 2.2, '#59656b', 2.4);
    ell(c, 0, y, 20.6, 20.6, '#c23a34', OUT, 1.3); ell(c, 0, y, 18, 18, '#f3ead0', OUT, 1.2); c.beginPath(); c.arc(0, y, 17.4, -.7, 2.2); c.quadraticCurveTo(12, y + 5, 13.3, y - 11.2); fs(c, '#dccfa8', null);
    for (i = 0; i < 12; i++) if (i % 3) { a = i * TAU / 12; line(c, [[Math.cos(a) * 14, y + Math.sin(a) * 14], [Math.cos(a) * 16, y + Math.sin(a) * 16]], OUT, 1.5); }
    [['12', 0, -12.4], ['3', 13, .4], ['6', 0, 13], ['9', -13, .4]].forEach(function (n) { text(c, n[0], n[1], y + n[2], 8.5, '#7d2420'); });
    bone(c, 0, y, -7.5, y - 6.5, 2.6); bone(c, 0, y, 7, y - 11.5, 2); skull(c, 0, y, .42);
    line(c, [[5, y + 17], [6.5, y + 10], [3.6, y + 6.4], [9, y + 3], [17, y + 5]], OUT, 1.1); line(c, [[6.5, y + 10], [12, y + 13]], OUT, 1); line(c, [[3.6, y + 6.4], [-3, y + 8], [-6, y + 5.4]], OUT, .9); poly(c, [[6.5, y + 10], [3.6, y + 6.4], [9, y + 3], [11, y + 12]], 'rgba(255,255,255,.75)', null);
    poly(c, [[-12, y - 12.6], [-6, y - 16.6], [-15.6, y + 7], [-17, y - 1]], 'rgba(255,255,255,.4)', null);
  };
  W.art_candles = function (c) {
    var I = '#5d5a58'; artGlow(c, 0, -96, 30, '255,206,96', .55);
    [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(s * 5, -66); c.bezierCurveTo(s * 12, -54, s * 21, -60, s * 20, -76); fs(c, null, OUT, 6); fs(c, null, I, 3.4); c.translate(-.6, -.6); fs(c, null, shade(I, .5), .9); c.translate(.6, .6); scroll(c, s * 7, -61, .75, s, I, s * 1.9); });
    poly(c, [[0, -50.5], [-9, -61], [-9, -84], [0, -92], [9, -84], [9, -61]], I, OUT, 1.8); poly(c, [[2, -53], [9, -61], [9, -84], [5, -87], [5, -62]], shade(I, -.35), null); line(c, [[-7, -62], [-7, -83], [-1, -89]], shade(I, .5), 1.2); poly(c, [[0, -50.5], [-9, -61], [-9, -84], [0, -92], [9, -84], [9, -61]], null, OUT, 1.8);
    [[-20, -76, 14], [20, -76, 11], [0, -88, 15]].forEach(function (p, i) {
      var x = p[0], y = p[1], h = p[2], w = 4.6;
      artGlow(c, x, y - h - 7, 12, '255,236,150', .8); rr(c, x - w, y - h, w * 2, h + 1, 1.2, '#efe3c2', OUT, 1.5); c.fillStyle = '#c9b487'; c.fillRect(x + 1.6, y - h + 1, 2.3, h - 1);
      c.beginPath(); c.moveTo(x - w - .8, y - h); c.lineTo(x - w - .6, y - h + 7); c.quadraticCurveTo(x - 3, y - h + 9.5, x - 2, y - h + 4); c.quadraticCurveTo(x - .4, y - h + 3, x + .4, y - h + 9 - i); c.quadraticCurveTo(x + 2, y - h + 11 - i, x + 2.6, y - h + 3.4); c.lineTo(x + w + .8, y - h + 4.6); c.lineTo(x + w + .8, y - h); c.closePath(); fs(c, '#fffaf0', OUT, 1.1);
      line(c, [[x, y - h], [x, y - h - 3]], OUT, 1.4); flame(c, x, y - h - 2.6, .82, 0, '#f0862a', '#fff0a0');
      poly(c, [[x - 8.4, y - .6], [x + 8.4, y - .6], [x + 5, y + 4.6], [x - 5, y + 4.6]], I, OUT, 1.5); line(c, [[x - 6.6, y + .8], [x + 5, y + .8]], shade(I, .5), 1.1);
    });
    skull(c, 0, -72, .82);
  };
  W.art_neon = function (c) {
    function board(g) { var r = 5.5 + g, d = Math.atan2(7, 8), k = Math.acos(Math.hypot(8, 7) / 2 / r); c.beginPath(); c.moveTo(-28 + g, -112 + g); c.arc(14, -112, r, Math.PI - Math.asin(g / r), d + k, true); c.arc(22, -105, r, Math.PI + d - k, d + k, true); c.arc(30, -98, r, Math.PI + d - k, Math.acos(-(2 + g) / r), true); c.lineTo(28 - g, -54 - g); c.lineTo(-28 + g, -54 - g); c.closePath(); } // three bites
    artGlow(c, -2, -84, 38, '255,80,130', .4); [-20, 3].forEach(function (x) { line(c, [[x, -119], [x, -111]], OUT, 3); line(c, [[x, -119], [x, -111]], STEEL, 1.2); ell(c, x, -118.6, 2, 1.4, '#6b7074', OUT, .9); });
    board(0); fs(c, '#2c2436', OUT, 2); board(2.4); fs(c, '#3a2d47', null); board(2.4); fs(c, null, '#e8408a', 2.2); board(2.4); fs(c, null, '#ffc6de', .8);
    artTube(c, [[[-11, -103], [-20, -103], [-20, -82], [-11, -82]], [[-20, -92.6], [-12.6, -92.6]], [[-6.4, -82], [-.6, -103], [5.2, -82]], [[-4, -89], [2.8, -89]], [[7, -100], [18.4, -94.4]], [[13, -97], [13, -82]]], '#ff4a5e');
    artTube(c, [[[-20, -67.6], [6, -67.6]], [[21, -73.4], [11, -73.4], [6, -70.4], [6, -64.8], [11, -61.8], [21, -61.8]], [[6, -67.6], [21, -67.6]]], '#3fd8e4');
    [[-24.6, -76], [24.4, -80]].forEach(function (p) { stud(c, p[0], p[1], 1.2, STEEL); });
  };
  W.art_moaner = function (c) {
    var G = '#8fb45a', D = '#5f8038'; artFrame(c, -27, -119.4, 54, 68.6, 6, '#c8962e'); clipRect(c, -21, -113.4, 42, 56.6, function () {
      c.fillStyle = '#d9b25e'; c.fillRect(-21, -114, 42, 58); c.fillStyle = '#b8a45a'; c.fillRect(-21, -98, 42, 40); poly(c, [[-21, -96], [-15, -104], [-10, -97], [-4, -102], [8, -96], [14, -106], [21, -98], [21, -80], [-21, -80]], '#7d8a5a', null); c.fillStyle = '#6b6b3c'; c.fillRect(-21, -86, 42, 34);
      line(c, [[-20, -76], [-13, -80], [-18, -85], [-12, -90]], '#d8c07a', 2.2); [[15, -86, 4], [19, -84, 3.4]].forEach(function (t) { poly(c, [[t[0] - 2, t[1]], [t[0] - 2, t[1] - 5], [t[0], t[1] - 7], [t[0] + 2, t[1] - 5], [t[0] + 2, t[1]]], '#a9a68e', OUT, .8); });
      c.beginPath(); c.moveTo(-13, -76); c.bezierCurveTo(-15, -106, -10, -113, 0, -113); c.bezierCurveTo(10, -113, 15, -106, 13, -76); c.closePath(); fs(c, '#2e2018', OUT, 1.4); line(c, [[-10.6, -80], [-11.4, -96], [-8, -107]], '#6b4a30', 1.2); line(c, [[10.8, -82], [11, -98]], '#54382a', 1);
      c.beginPath(); c.moveTo(-21, -54); c.lineTo(-20, -68); c.quadraticCurveTo(-17, -78, -6, -80); c.lineTo(6, -80); c.quadraticCurveTo(17, -78, 20, -68); c.lineTo(21, -54); c.closePath(); fs(c, '#4a2a3e', OUT, 1.5); line(c, [[-16, -70], [-13, -75]], '#8c5a78', 1.3); line(c, [[15, -66], [12, -73]], '#2c1626', 1.3);
      poly(c, [[-3.6, -88], [3.6, -88], [4.2, -80], [8, -78], [0, -70], [-8, -78], [-4.2, -80]], G, OUT, 1.1); poly(c, [[-3.4, -86], [3.4, -86], [2, -82]], D, null);
      c.beginPath(); c.moveTo(-8, -101); c.bezierCurveTo(-8, -111, 8, -111, 8, -101); c.bezierCurveTo(8, -91, 4, -85, 0, -85); c.bezierCurveTo(-4, -85, -8, -91, -8, -101); fs(c, G, OUT, 1.3); c.beginPath(); c.moveTo(6.2, -106); c.quadraticCurveTo(4.6, -96, 0, -85.6); c.bezierCurveTo(4, -85.6, 7.5, -91, 7.4, -101); fs(c, '#739744', null);
    });
    [-3.6, 3.6].forEach(function (x) { ell(c, x, -99, 2.6, 2.2, '#fbf6d8', OUT, .9); ell(c, x + .7, -98.4, 1.1, 1.2, OUT, null); c.beginPath(); c.arc(x, -99, 2.8, Math.PI, TAU); c.closePath(); fs(c, D, OUT, .9); line(c, [[x - 2, -95.6], [x + 1.8, -95.6]], D, 1.1); });
    line(c, [[.4, -98], [-.8, -94.4], [.8, -94]], D, 1); c.beginPath(); c.moveTo(-3.2, -90.8); c.quadraticCurveTo(1, -89, 4, -92.4); fs(c, null, '#3c1c22', 1.4); poly(c, [[1, -90.4], [2.6, -90.9], [2.1, -88.9]], '#fff8e0', null); line(c, [[-5.6, -106], [-1.6, -104.6]], '#4a2b2b', 1); [-4.8, -2.8].forEach(function (x) { line(c, [[x, -106.8], [x - .5, -104]], '#4a2b2b', .8); });
    [[-1, '#7da24c'], [1, G]].forEach(function (h) { var s = h[0]; c.beginPath(); c.moveTo(s * 15, -67); c.quadraticCurveTo(s * 5, -69, s * -5, -64); c.lineTo(s * -6, -60.6); c.quadraticCurveTo(s * 4, -58.4, s * 15, -60); c.closePath(); fs(c, h[1], OUT, 1.2); rr(c, s > 0 ? 12.6 : -18, -68.6, 5.4, 10, 1.4, '#6b4058', OUT, 1.1); [0, 1].forEach(function (k) { line(c, [[s * -4.6, -63 + k * 1.6], [s * .6, -64.4 + k * 1.8]], D, .8); }); });
    rr(c, -21, -113.4, 42, 56.6, .4, null, OUT, 1.5); [[-24, -116.4], [24, -116.4], [-24, -54], [24, -54]].forEach(function (p) { stud(c, p[0], p[1], 2.6, '#f0cc6a'); }); rr(c, -9, -56.4, 18, 5, .8, '#f0dc9a', OUT, 1); line(c, [[-5.6, -53.9], [5.6, -53.9]], '#7a5420', 1.1);
  };
  W.art_beer = function (c) {
    var y = -90, i; ell(c, 0, y, 27, 27, '#2f5a38', OUT, 1.8); artArc(c, 0, y, 25, 2.7, 5.2, '#7fae6e', 1.5); ell(c, 0, y, 22, 22, '#e3b64a', OUT, 1.2); ell(c, 0, y, 19.4, 19.4, '#f4e2ac', OUT, 1);
    for (i = 0; i < 12; i++) poly(c, [[0, y], [Math.cos(i * TAU / 12) * 19, y + Math.sin(i * TAU / 12) * 19], [Math.cos((i + .5) * TAU / 12) * 19, y + Math.sin((i + .5) * TAU / 12) * 19]], '#ecca78', null);
    for (i = 0; i < 8; i++) stud(c, Math.cos((i + .5) * TAU / 8) * 24.6, y + Math.sin((i + .5) * TAU / 8) * 24.6, 1.2, '#f0cc6a');
    rr(c, 7, y - 7, 9, 13, 4, null, OUT, 5.4); rr(c, 7, y - 7, 9, 13, 4, null, '#cfe4b8', 2.6); rr(c, -10, y - 10, 19, 24, 2, '#6fb52e', OUT, 1.7); c.fillStyle = '#4c8a22'; c.fillRect(4, y - 8, 4, 21); [-5.4, .4].forEach(function (x) { line(c, [[x, y - 3], [x, y + 10]], '#b6e468', 2); });
    [[-10, -9, 4.4], [9, -9.6, 4.2], [-4.6, -13, 5.4], [4, -13.4, 5.2]].forEach(function (b) { ell(c, b[0], y + b[1], b[2], b[2] * .92, '#fffbe8', OUT, 1.4); }); rr(c, -11, y - 12, 20, 6.6, 3, '#fffbe8', null); c.beginPath(); c.moveTo(-12, y - 6); c.quadraticCurveTo(-11, y + 3, -8, y + 2); c.quadraticCurveTo(-5.6, y + 1, -6, y - 5); c.lineTo(9, y - 5.6); fs(c, '#fffbe8', null); c.beginPath(); c.moveTo(-13.6, y - 7.6); c.quadraticCurveTo(-12, y + 3, -8.6, y + 2.4); c.quadraticCurveTo(-5.6, y + 1.6, -5.8, y - 4.6); c.quadraticCurveTo(2, y - 3.8, 11.6, y - 6.6); fs(c, null, OUT, 1.3); ell(c, -5, y - 14.6, 2, 1.1, '#fff', null); eye(c, 3.4, y - 13.6, 3.4);
    [-1, 1].forEach(function (s) { poly(c, [[s * 17, -69], [s * 29, -72], [s * 25.6, -65], [s * 29, -58.6], [s * 17, -57]], '#8c2430', OUT, 1.4); }); c.beginPath(); c.moveTo(-23, -70); c.quadraticCurveTo(0, -64, 23, -70); c.lineTo(23, -56.6); c.quadraticCurveTo(0, -50.6, -23, -56.6); c.closePath(); fs(c, '#c23a34', OUT, 1.6); c.beginPath(); c.moveTo(-21, -68); c.quadraticCurveTo(0, -62.4, 21, -68); fs(c, null, '#f08a7a', 1.1); text(c, 'ZOMBREW', 0, -60, 11, '#fff3cf', OUT, 2.6, 41);
  };
  W.art_hearts = function (c) {
    c.beginPath(); c.moveTo(-28, -115); c.quadraticCurveTo(0, -98, 28, -115); fs(c, null, OUT, 3); fs(c, null, '#e8c9a0', 1.3);
    [[-18, -109, -92], [18, -109, -94], [0, -106, -86], [-9, -107, -101], [9, -107, -101]].forEach(function (s) { line(c, [[s[0], s[1]], [s[0], s[2]]], OUT, 1.3); });
    [[-28, 1], [28, -1]].forEach(function (p) { c.save(); c.translate(p[0] + p[1] * 4, -113.4); [[-1, -.4], [1, .4]].forEach(function (q) { ell(c, q[0] * 2.4, q[1], 2.6, 1.9, '#e0566e', OUT, 1); }); ell(c, 0, 0, 1.2, 1.2, '#ffd0d6', OUT, .7); c.restore(); });
    [[-9, '#f7c4c4'], [9, '#fff3e4']].forEach(function (p) { rHeart(c, p[0], -98, .62, p[1], OUT, 1.2); });
    c.save(); c.translate(-18, -82); c.rotate(-.08); rHeart(c, 0, 0, 1.36, '#ef8ea2', OUT, 1.8); rHeart(c, 0, 0, 1.02, null, '#ffd9de', 1); line(c, [[2.4, -5], [-1.4, -1.6], [2, 2.6], [-.4, 9]], '#6b1f34', 1.4); [[.4, -4], [.4, 0], [1, 4]].forEach(function (p) { line(c, [[p[0] - 2.8, p[1] - 1], [p[0] + 2.8, p[1] + 1]], OUT, 1.2); }); c.restore();
    c.save(); c.translate(18, -84); c.rotate(.1); for (var i = 0; i < 14; i++) { var a = i * TAU / 14; ell(c, Math.cos(a) * 9.4, Math.sin(a) * 9 + .4, 2.5, 2.5, '#fff6ea', OUT, 1); } ell(c, 0, .4, 9.4, 9, '#fff6ea', null); rHeart(c, 0, 0, 1.05, '#c22f4a', OUT, 1.5); line(c, [[-5.4, -1.6], [-4.4, -4]], '#ffb0ba', 1.6); c.restore();
    [[[-4, -82], [-6, -89]], [[4, -83], [6, -90], [10, -90]]].forEach(function (l, i) { line(c, l, OUT, 7); line(c, l, i ? '#4f79b8' : '#8c2a3e', 4.2); line(c, [l[0], l[1]], i ? '#9cc0e8' : '#d8687a', 1.1); }); c.beginPath(); c.moveTo(-1, -80); c.quadraticCurveTo(-1, -91, 5, -89); fs(c, null, OUT, 7.4); fs(c, null, '#e0705e', 4.6);
    c.beginPath(); c.moveTo(-9, -80); c.bezierCurveTo(-13, -70, -5, -57, 4, -52); c.bezierCurveTo(11, -57, 13, -70, 9, -80); c.bezierCurveTo(5, -86, -5, -86, -9, -80); fs(c, '#c8354a', OUT, 1.8); c.beginPath(); c.moveTo(8.4, -79); c.bezierCurveTo(6, -68, 6, -60, 3.6, -53); c.bezierCurveTo(10, -58, 12, -70, 8.4, -79); fs(c, '#8f2036', null); line(c, [[-7.6, -76], [-7, -69], [-4.4, -64]], '#f59a9c', 1.7); line(c, [[2, -82], [.6, -74], [3, -67], [1.6, -61]], '#5b88c8', 1.6); line(c, [[.6, -74], [-3.6, -69]], '#5b88c8', 1.3); line(c, [[3, -67], [6, -64]], '#5b88c8', 1.2);
  };
  W.art_shoe = function (c) {
    var R = '#a85a30'; [-1, 1].forEach(function (s) { rod(c, [[s * 17, -110], [0, -118.4]], '#b99a5e', 1.4); }); stud(c, 0, -118, 1.8, IRON);
    rr(c, -26, -111, 52, 59, 5, '#7a4a28', OUT, 1.8); rr(c, -23, -108, 46, 53, 3.4, '#9c6638', OUT, 1); grain(c, -22, -106, 44, 49, 7, '#6f4422', 8); line(c, [[-24.4, -58], [-24.4, -107], [-21, -109.6], [19, -109.6]], '#c08a54', 1.2); line(c, [[-22, -90], [22, -90]], '#54331a', 1.3); line(c, [[-22, -73], [22, -73]], '#54331a', 1.3);
    bone(c, -19, -61, 19, -88, 4.4); bone(c, 19, -61, -19, -88, 4.4);
    function shoe(g) { c.beginPath(); c.moveTo(-8 + g * .2, -62); c.bezierCurveTo(-16, -78, -12, -99, 0, -99); c.bezierCurveTo(12, -99, 16, -78, 8 - g * .2, -62); }
    shoe(0); c.lineCap = 'butt'; c.strokeStyle = OUT; c.lineWidth = 11.6; c.stroke(); c.strokeStyle = R; c.lineWidth = 8.2; c.stroke(); [-1, 1].forEach(function (s) { rr(c, s * 8 - 5.6, -64.6, 11.2, 5.6, 1, shade(R, -.2), OUT, 1.5); });
    c.beginPath(); c.moveTo(-14.6, -72); c.bezierCurveTo(-18, -86, -12, -102, 0, -101.8); fs(c, null, '#e8a068', 1.4); c.beginPath(); c.moveTo(14.4, -72); c.bezierCurveTo(17.6, -86, 11, -101, 2, -101.6); fs(c, null, '#6b3018', 1.5); [[-11.6, -88, 3, 2], [9, -94, 3, 1.6], [12, -76, 2, 3]].forEach(function (b, i) { blotch(c, b[0], b[1], b[2], b[3], '#cf7c3e', i + 4); });
    [[-11.4, -73], [-12, -82], [-8.4, -92.6], [11.4, -73], [12, -82], [8.4, -92.6]].forEach(function (p) { rr(c, p[0] - 1.2, p[1] - 1.9, 2.4, 3.8, .5, OUT, null); });
    [[0, -78], [Math.PI / 2, 0], [Math.PI, 0], [-Math.PI / 2, 0]].forEach(function (q) { c.save(); c.translate(1, -66); c.rotate(.5 + q[0]); c.translate(0, -3.6); c.rotate(0); rHeart(c, 0, -.6, .42, '#8cb84a', OUT, 1); c.restore(); }); line(c, [[1, -66], [-1.6, -59.6]], '#4c6a26', 1.4);
  };
  W.art_bats = function (c) {
    var i, t, B = '#6a4a94'; function g(x) { return -116 + 12 * (1 - x * x / 784); }
    for (i = 0; i < 7; i++) { t = -24 + i * 8; poly(c, [[t - 3.9, g(t - 3.9)], [t + 3.9, g(t + 3.9)], [t, g(t) + 9]], i % 2 ? '#7fb23a' : '#ef8a2a', OUT, 1.2); }
    c.beginPath(); c.moveTo(-28, -116); c.quadraticCurveTo(0, -92, 28, -116); fs(c, null, OUT, 3); fs(c, null, '#c9a6dc', 1.2);
    [[-19, -93], [19, -93], [0, -86], [-10, -69], [11, -67]].forEach(function (p) { line(c, [[p[0], g(p[0])], p], OUT, 1.2); });
    function bat(x, y, s, a) { c.save(); c.translate(x, y); c.rotate(a); rBat(c, 0, 0, s, B); fs(c, null, OUT, 1.8); rBat(c, 0, 0, s, B); [-1, 1].forEach(function (k) { line(c, [[k * 3 * s, -.6 * s], [k * 10.6 * s, -3.8 * s]], '#a88ad0', 1); ell(c, k * 1.5 * s, -.8 * s, .95 * s, 1.05 * s, '#ffe14a', OUT, .5); }); poly(c, [[-1.3 * s, 1.2 * s], [-.2 * s, 1.2 * s], [-.8 * s, 2.8 * s]], '#fff', null); poly(c, [[1.3 * s, 1.2 * s], [.2 * s, 1.2 * s], [.8 * s, 2.8 * s]], '#fff', null); c.restore(); }
    function pump(x, y, r) { rod(c, [[x, y - r * .7], [x + 1.4, y - r * 1.25]], '#6d8a3c', 2); [[-.5, '#f39a35'], [.5, '#c8641a'], [0, '#ee8426']].forEach(function (k) { ell(c, x + k[0] * r, y, r * .62, r * .82, k[1], OUT, 1.4); }); [-1, 1].forEach(function (s) { poly(c, [[x + s * r * .2, y - r * .02], [x + s * r * .7, y - r * .06], [x + s * r * .42, y - r * .46]], '#ffe35a', OUT, .8); }); poly(c, [[x - r * .7, y + r * .2], [x - r * .2, y + r * .3], [x, y + r * .16], [x + r * .2, y + r * .3], [x + r * .7, y + r * .2], [x + r * .3, y + r * .62], [x - r * .3, y + r * .62]], '#ffe35a', OUT, .8); }
    pump(-19, -87, 8.4); pump(19, -87, 8.4); bat(0, -82, 1.15, 0); bat(-15, -63, .92, -.14); bat(15, -61, .92, .12);
  };
  W.art_wreath = function (c) {
    var i, a, r = rng(12), y = -89, G = ['#2f6b38', '#3f8a44', '#24552e', '#58a34e'];
    ell(c, 0, y, 19.4, 19.4, null, OUT, 14.6); ell(c, 0, y, 19.4, 19.4, null, '#24552e', 11.6);
    for (i = 0; i < 44; i++) { a = i * TAU / 44; var q = i % 2 ? 23 : 16, k = a + (i % 2 ? .75 : 2.2) + r() * .3; c.save(); c.translate(Math.cos(a) * q, y + Math.sin(a) * q); c.rotate(k); c.beginPath(); c.moveTo(-3.6, 0); c.quadraticCurveTo(0, -4, 5.6, 0); c.quadraticCurveTo(0, 4, -3.6, 0); fs(c, G[Math.floor(r() * 4)], OUT, .9); line(c, [[-2, 0], [3.6, 0]], '#8cc470', .7); c.restore(); }
    for (i = 0; i < 9; i++) { a = i * TAU / 9 + .15; ell(c, Math.cos(a) * 20, y + Math.sin(a) * 20, 1.8, 1.8, '#d8382e', OUT, .9); }
    [[-2.75, '#4f8fc8'], [-1.95, '#c22f2b'], [-1.1, '#6fae36'], [-.3, '#d9962e'], [2.75, '#8a5ab0'], [.45, '#4f8fc8']].forEach(function (e) { eye(c, Math.cos(e[0]) * 20, y + Math.sin(e[0]) * 20, 4.8, e[1]); });
    skull(c, 0, y + 1, 1); c.beginPath(); c.moveTo(-9, y - 5.6); c.quadraticCurveTo(-6, y - 17, 5, y - 15); c.quadraticCurveTo(12, y - 13, 12, y - 5); c.quadraticCurveTo(9, y - 9, 7.6, y - 5.6); c.closePath(); fs(c, '#d03a32', OUT, 1.4); rr(c, -10, y - 7.6, 19.4, 4.4, 2, '#fbf6ea', OUT, 1.2); ell(c, 12, y - 4, 2.6, 2.6, '#fbf6ea', OUT, 1.1);
    [-1, 1].forEach(function (s) { poly(c, [[s * 1, -68], [s * 6, -67], [s * 12, -53], [s * 7.4, -54.6], [s * 4.6, -50.6]], '#b02a28', OUT, 1.5); c.beginPath(); c.moveTo(0, -68); c.bezierCurveTo(s * 5, -78, s * 16, -79, s * 16, -69); c.bezierCurveTo(s * 16, -59, s * 5, -61, 0, -68); fs(c, '#d8382e', OUT, 1.6); line(c, [[s * 4, -68.4], [s * 10, -70]], '#8c1f20', 1.4); line(c, [[s * 7, -73.6], [s * 12, -74]], '#ff9a86', 1.3); }); rr(c, -3.6, -72, 7.2, 7.6, 2, '#e8483a', OUT, 1.5); line(c, [[-1.6, -70], [1, -70]], '#ffb0a0', 1.1);
  };
  W.art_wheel = function (c) {
    var y = -88, W1 = '#9a5c2e', i, a; function at(r) { return [Math.cos(a) * r, y + Math.sin(a) * r]; }
    for (i = 0; i < 8; i++) { a = i * TAU / 8 + TAU / 16; line(c, [at(6), at(28)], OUT, 5.6); line(c, [at(6), at(24)], W1, 2.8); line(c, [at(23.6), at(26.8)], OUT, 7.6); line(c, [at(23.6), at(27)], shade(W1, .12), 4.6); }
    ell(c, 0, y, 18, 18, null, OUT, 9.8); ell(c, 0, y, 18, 18, null, W1, 6.6); artArc(c, 0, y, 19.8, 2.5, 5.2, '#d8965a', 1.5); artArc(c, 0, y, 19.4, -.5, 1.9, '#6b3c1c', 2.6); ell(c, 0, y, 16.2, 16.2, null, BRASS, 1.5); for (i = 0; i < 8; i++) { a = i * TAU / 8; stud(c, at(18.4)[0], at(18.4)[1], 1.5, '#f0cc6a'); line(c, [[Math.cos(a + .2) * 15, y + Math.sin(a + .2) * 15], [Math.cos(a + .2) * 21, y + Math.sin(a + .2) * 21]], '#4a2812', .9); }
    ell(c, 0, y, 10.6, 10.6, BRASS, OUT, 1.6); artArc(c, 0, y, 9, 2.7, 5.2, '#f6e0a0', 1.4); skull(c, 0, y - .6, .84); rr(c, -7.4, y - 6.8, 14.4, 3, 1, '#b02a28', null); line(c, [[-7.6, y - 3.8], [7.4, y - 3.8]], OUT, 1); poly(c, [[7, y - 5.6], [12, y - 8.6], [11.6, y - 3]], '#b02a28', OUT, 1);
    [[8.4, 12], [12.4, 9.4], [15.6, 5.4]].forEach(function (p) { a = Math.atan2(p[1], p[0]); var u = at(13), v = at(23); rope(c, u[0], u[1], v[0], v[1], 3.2); }); rope(c, 13, -72, 15, -58, 3); c.beginPath(); c.ellipse(15, -56.4, 3.8, 4.2, 0, 0, TAU); fs(c, null, OUT, 5.4); fs(c, null, '#d6b272', 2.8);
  };
  W.art_shield = function (c) {
    [-1, 1].forEach(function (s) { c.save(); c.translate(s * -21, -58); c.rotate(s * .62); poly(c, [[-2.9, -8], [-2.9, -66], [0, -71], [2.9, -66], [2.9, -8]], '#c6ced4', OUT, 1.6); poly(c, [[.3, -8], [.3, -69], [2.3, -65.6], [2.3, -8]], '#8b979f', null); line(c, [[-1.6, -12], [-1.6, -64]], '#fff', .9); poly(c, [[2.9, -60], [1, -58.6], [2.9, -57]], OUT, null); rr(c, -8, -10.6, 16, 4, 1.6, BRASS, OUT, 1.4); rr(c, -2, -6.8, 4, 8, .8, '#6b3a1c', OUT, 1.3); ell(c, 0, 3, 2.9, 2.9, '#c23a34', OUT, 1.3); c.restore(); });
    function sh(g) { c.beginPath(); c.moveTo(-19 + g, -109 + g); c.quadraticCurveTo(-9, -106 + g, 0, -112 + g); c.quadraticCurveTo(9, -106 + g, 19 - g, -109 + g); c.lineTo(19 - g, -84); c.bezierCurveTo(19 - g, -70, 8, -61 - g, 0, -55 - g * 1.3); c.bezierCurveTo(-8, -61 - g, -19 + g, -70, -19 + g, -84); c.closePath(); }
    sh(0); fs(c, '#a9b1b8', OUT, 2); sh(1.5); fs(c, null, '#eef2f4', 1); c.save(); sh(3.6); c.clip(); c.fillStyle = '#a02c30'; c.fillRect(-20, -114, 40, 62); c.fillStyle = '#e8d8a8'; c.fillRect(0, -114, 20, 29); c.fillRect(-20, -85, 20, 34); c.fillStyle = 'rgba(20,10,20,.22)'; c.fillRect(8, -114, 12, 62); line(c, [[0, -114], [0, -52]], OUT, 1.4); line(c, [[-20, -85], [20, -85]], OUT, 1.4); poly(c, [[-15, -114], [-9, -114], [-18, -80], [-18, -98]], 'rgba(255,255,250,.28)', null); c.restore(); sh(3.6); fs(c, null, OUT, 1.3);
    [[-17, -106], [17, -106], [-16.4, -80], [16.4, -80], [0, -58.6]].forEach(function (p) { stud(c, p[0], p[1], 1.4, '#f0cc6a'); }); skull(c, 0, -87, 1.24); poly(c, [[-7, -98.4], [-8, -106], [-3.8, -102.6], [0, -108], [3.8, -102.6], [8, -106], [7, -98.4]], '#f0c040', OUT, 1.3); line(c, [[10, -73], [7.6, -70], [10, -67.6]], OUT, 1);
  };
  W.art_night = function (c) {
    function swirl(x, y, r, col) { c.beginPath(); for (var a = 0; a < 11; a += .4) c.lineTo(x + Math.cos(a) * r * a / 11, y + Math.sin(a) * r * .72 * a / 11); fs(c, null, col, 1.9); }
    artFrame(c, -29, -119, 58, 66, 5.4, '#8a5a2a'); clipRect(c, -23.6, -113.6, 47.2, 55.2, function () {
      c.fillStyle = '#1f3a78'; c.fillRect(-24, -114, 48, 56); c.fillStyle = '#2f5a9c'; c.fillRect(-24, -84, 48, 12);
      [[-112, 3, '#3f74b8'], [-105, -4, '#16285a'], [-98, 4, '#4a86c4'], [-90, -4, '#16285a'], [-83, 3, '#6aa6d4'], [-78, -3, '#e8d27a']].forEach(function (b) { for (var k = 0; k < 2; k++) { c.beginPath(); c.moveTo(-25, b[0] + k * 2.6); c.bezierCurveTo(-8, b[0] - b[1] * 2 + k * 2.6, 6, b[0] + b[1] * 2.4 + k * 2.6, 25, b[0] - b[1] + k * 2.6); c.setLineDash([7, 2.6]); c.lineDashOffset = k * 4; fs(c, null, b[2], 1.6); c.setLineDash([]); } });
      swirl(1, -97, 11, '#9cc8e4'); swirl(1.6, -96.4, 6.4, '#1f3a78');
      [[-17, -106, 3], [-14, -88, 2.4], [15, -86, 2.4], [-3, -110, 1.8]].forEach(function (s) { ell(c, s[0], s[1], s[2] * 2, s[2] * 2, 'rgba(255,226,110,.4)', null); c.setLineDash([2.4, 1.6]); ell(c, s[0], s[1], s[2] * 1.6, s[2] * 1.6, null, '#ffe07a', 1.1); c.setLineDash([]); ell(c, s[0], s[1], s[2] * .8, s[2] * .8, '#fff6c0', null); });
      ell(c, 16, -105, 8.4, 8.4, 'rgba(255,214,90,.5)', null); ell(c, 16, -105, 6, 6, '#ffd95a', OUT, 1.1); ell(c, 14, -105.6, 1.4, 1.8, '#8a5a1a', null); ell(c, 18.4, -105.6, 1.4, 1.8, '#8a5a1a', null); line(c, [[13.4, -101.8], [15, -102.6], [16.6, -101.6], [18.6, -102.4]], '#8a5a1a', 1);
      c.beginPath(); c.moveTo(-25, -57); c.lineTo(-25, -69); c.quadraticCurveTo(-10, -77, 4, -70); c.quadraticCurveTo(14, -76, 25, -70); c.lineTo(25, -57); fs(c, '#2c5a48', OUT, 1.3); line(c, [[-6, -70], [4, -66], [16, -70]], '#6aa66a', 1.3); line(c, [[-10, -62], [4, -60.6]], '#4a8258', 1.3);
      [[4, -63, 7, 12, -.2], [18, -63, 6.6, 10, .18]].forEach(function (t) { c.save(); c.translate(t[0], t[1]); c.rotate(t[4]); c.beginPath(); c.moveTo(-t[2] / 2, 0); c.lineTo(-t[2] / 2, -t[3] + 3); c.arc(0, -t[3] + 3, t[2] / 2, Math.PI, 0); c.lineTo(t[2] / 2, 0); c.closePath(); fs(c, '#a3acb8', OUT, 1.2); line(c, [[-1.6, -t[3] + 4], [1.6, -t[3] + 4]], '#4a5262', 1); line(c, [[0, -t[3] + 2], [0, -t[3] + 8]], '#4a5262', 1); c.restore(); });
      c.save(); c.translate(11, -62); c.rotate(.16); line(c, [[0, 0], [0, -11]], OUT, 3.4); line(c, [[-3.4, -7.6], [3.4, -7.6]], OUT, 3.4); line(c, [[0, 0], [0, -11]], '#c98a4a', 1.5); line(c, [[-3.4, -7.6], [3.4, -7.6]], '#c98a4a', 1.5); c.restore();
      line(c, [[-17, -57], [-16, -72], [-18.6, -82], [-16, -92]], '#141a24', 4); line(c, [[-16, -73], [-9, -80], [-9, -87]], '#141a24', 2.4); line(c, [[-17.6, -78], [-23, -86]], '#141a24', 2); line(c, [[-10, -80], [-5, -82]], '#141a24', 1.5);
    });
    [[-3, -91, 1, .5], [8, -82, .8, -.5]].forEach(function (g) { c.save(); c.translate(g[0], g[1]); c.scale(g[2], g[2]); c.rotate(g[3]); c.beginPath(); c.moveTo(-5, 3); c.bezierCurveTo(-6, -8, 6, -8, 5, 2); c.quadraticCurveTo(5, 8, 11, 8); c.quadraticCurveTo(4, 13, -.6, 8); c.quadraticCurveTo(-4, 9, -5, 3); fs(c, '#f2f8f8', OUT, 1.3); ell(c, -1.8, -1.4, 1.1, 1.6, OUT, null); ell(c, 2, -1.4, 1.1, 1.6, OUT, null); ell(c, .2, 2.4, 1.2, 1.5, OUT, null); c.restore(); });
    rr(c, -23.6, -113.6, 47.2, 55.2, .4, null, OUT, 1.5);
  };
  W.art_table = function (c) {
    var rows = ['1000001', '1100011', '1111111', '1111111', '0111110'], cols = ['#e2725a', '#efa23e', '#f0d04a', '#8cc84a', '#4ab8a0', '#5a9ad8', '#a478c8'], sy = 'BrSlToEyGuOzMuFlYuRoBlDrIkSnViWaXx', n = 0;
    line(c, [[-12, -113], [0, -119.4], [12, -113]], OUT, 1.4); rr(c, -26, -114, 52, 58, .6, '#f3ecd2', OUT, 1.7); c.fillStyle = '#d9cda4'; c.fillRect(22.6, -112, 2.6, 55); [-114, -56].forEach(function (y) { rod(c, [[-27, y], [27, y]], '#4a5a62', 3); });
    text(c, 'GOO', 0, -102, 11, '#5fb52a', OUT, 2.4);
    rows.forEach(function (r, j) { for (var i = 0; i < 7; i++) if (r.charAt(i) === '1') { var x = -24.5 + i * 7, y = -110 + j * 9.6 + (j > 3 ? 1.8 : 0), col = cols[(i + (j > 3 ? 4 : 0)) % 7]; rr(c, x, y, 7, 9.2, .4, col, OUT, 1.1); line(c, [[x + 1.4, y + 7.6], [x + 1.4, y + 1.5], [x + 5.4, y + 1.5]], shade(col, .5), .8); text(c, sy.substr(n % 17 * 2, 2), x + 3.7, y + 5.2, 4.6, OUT); n++; } });
    rr(c, 1.8, -92.6, 11.4, 13.4, .8, '#a8e84a', OUT, 1.7); [[3.8, 6, 1.5], [7.6, 13, 2], [11.2, 8, 1.4]].forEach(function (d) { drip(c, d[0], -80.4, d[1], d[2], '#a8e84a'); }); rr(c, 2.7, -91.6, 9.6, 12.4, .4, '#a8e84a', null); text(c, 'Go', 7.5, -85.6, 9, OUT); line(c, [[3.6, -83], [3.6, -90.6], [10, -90.6]], '#e8ffc0', 1);
  };
  W.art_gauges = function (c) {
    var B = '#b9822e'; function pipe(p) { line(c, p, OUT, 9.4); line(c, p, B, 6.4); line(c, p.map(function (q) { return [q[0] + 1.6, q[1] + 1.6]; }), '#85561c', 2.2); line(c, p.map(function (q) { return [q[0] - 1.5, q[1] - 1.5]; }), '#f2d088', 1.2); }
    function nut(x, y, v) { rr(c, x - (v ? 6.4 : 2.4), y - (v ? 2.4 : 6.4), v ? 12.8 : 4.8, v ? 4.8 : 12.8, 1, '#d9a548', OUT, 1.4); line(c, v ? [[x - 4.4, y - 1], [x + 3, y - 1]] : [[x - 1, y - 4.4], [x - 1, y + 3]], '#fbe8b0', 1); }
    pipe([[-12, -94], [-12, -62], [24, -62]]); pipe([[16, -100], [16, -62]]); pipe([[-25, -62], [-12, -62]]); pipe([[16, -90], [16, -115]]); nut(-24, -62); nut(25, -62); nut(16, -115, 1); nut(-12, -73, 1); nut(16, -73, 1);
    function gauge(x, y, R, a) { ell(c, x, y, R, R, '#d9a548', OUT, 1.8); artArc(c, x, y, R - 1.8, 2.7, 5.2, '#fbe8b0', 1.6); ell(c, x, y, R * .77, R * .77, '#f6eed6', OUT, 1.2); [[2.3, 4, '#6fae36'], [4, 5.5, '#f0c040'], [5.5, 7.1, '#d8382e']].forEach(function (s) { artArc(c, x, y, R * .6, s[0], s[1], s[2], R * .17); }); line(c, [[x, y], [x + Math.cos(a) * R * .6, y + Math.sin(a) * R * .6]], OUT, 2); ell(c, x, y, 2.2, 2.2, '#c23a34', OUT, 1); line(c, [[x - R * .5, y - R * .1], [x - R * .1, y - R * .6]], 'rgba(255,255,255,.85)', 1.6); }
    gauge(-12, -99, 16.4, 6.6); skull(c, -12, -90.8, .42); gauge(16.6, -93, 12, 3.6);
    [[23, -108, 4], [27, -112.6, 2.4], [20.6, -113, 2.6]].forEach(function (s) { ell(c, s[0], s[1] + 1, s[2], s[2], '#f4f3ee', OUT, 1); });
    line(c, [[2, -62], [2, -66]], OUT, 6); rGear(c, 2, -63.4, 10.6, 6, '#c8332c', '#7a1c18'); ell(c, 2, -63.4, 6.6, 6.6, '#5e1a16', OUT, 1.1); for (var i = 0; i < 3; i++) line(c, [[2 + Math.cos(i * TAU / 6 + .3) * 6.4, -63.4 + Math.sin(i * TAU / 6 + .3) * 6.4], [2 - Math.cos(i * TAU / 6 + .3) * 6.4, -63.4 - Math.sin(i * TAU / 6 + .3) * 6.4]], '#e8584a', 2); ell(c, 2, -63.4, 2.6, 2.6, BRASS, OUT, 1.1); drip(c, -20, -57.6, 6, 1.4, SLIME);
  };
  W.art_king = function (c) {
    var y = -84, G = '#c8962e', i, a; for (i = 0; i < 4; i++) { var s = i % 2 ? 1 : -1, v = i < 2 ? -1 : 1; scroll(c, s * (v < 0 ? 15 : 18), y + (v < 0 ? -24 : 20), v < 0 ? .85 : .75, s, G, s * (v < 0 ? .35 : 1.5)); }
    ell(c, 0, y, 26.6, 31.6, G, OUT, 1.9); c.beginPath(); c.ellipse(0, y, 24.6, 29.6, 0, 2.7, 5.2); fs(c, null, '#fbe8b0', 1.6); c.beginPath(); c.ellipse(0, y, 24.6, 29.6, 0, -.3, 2); fs(c, null, '#7d5416', 2); for (i = 0; i < 20; i++) { a = i * TAU / 20; ell(c, Math.cos(a) * 23.2, y + Math.sin(a) * 28.2, 1.3, 1.3, '#f6dc86', '#7d5416', .8); }
    c.save(); c.beginPath(); c.ellipse(0, y, 20.4, 25.4, 0, 0, TAU); fs(c, '#6a1f3c', OUT, 1.6); c.clip(); artGlow(c, 0, y - 8, 22, '224,110,120', .6); [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(s * 22, y - 26); c.quadraticCurveTo(s * 8, y - 20, s * 16, y + 2); c.lineTo(s * 24, y + 12); fs(c, '#9a2c48', OUT, 1.2); line(c, [[s * 17, y - 18], [s * 17.6, y - 4]], '#d85a70', 1.2); });
    c.beginPath(); c.moveTo(-21, y + 28); c.lineTo(-19, y + 14); c.quadraticCurveTo(0, y + 2, 19, y + 14); c.lineTo(21, y + 28); fs(c, '#5a3a8c', OUT, 1.5); c.beginPath(); c.moveTo(-15, y + 9.6); c.quadraticCurveTo(-9, y + 20, 0, y + 21); c.quadraticCurveTo(9, y + 20, 15, y + 9.6); c.quadraticCurveTo(0, y + 2, -15, y + 9.6); fs(c, '#fbf6ea', OUT, 1.4); [[-9.6, 12.6], [-5, 17], [5, 17], [9.6, 12.6]].forEach(function (p) { line(c, [[p[0], y + p[1] - 1], [p[0], y + p[1] + 1]], OUT, 1.6); }); c.restore();
    skull(c, 0, y - 2, 1.38); ell(c, -5, y - 3, 1.3, 1.3, '#ff5a3a', null); ell(c, 5, y - 3, 1.3, 1.3, '#ff5a3a', null); stud(c, 0, y + 18.6, 2.6, '#4ab87a');
    poly(c, [[-11.6, y - 10], [-14, y - 21], [-7, y - 16], [0, y - 24], [7, y - 16], [14, y - 21], [11.6, y - 10]], '#f2c43e', OUT, 1.6); poly(c, [[5, y - 11], [8, y - 15.6], [12.8, y - 19], [11, y - 11]], '#c08a1e', null); rr(c, -12.4, y - 12.4, 24.8, 4.6, 1.2, '#e0a82e', OUT, 1.3); [[-7.6, '#4a90d8'], [0, '#d8382e'], [7.6, '#4a90d8']].forEach(function (g) { ell(c, g[0], y - 10, 1.6, 1.6, g[1], OUT, .8); }); [[-14, -21], [0, -24], [14, -21]].forEach(function (p) { ell(c, p[0], y + p[1], 2, 2, '#fff0b0', OUT, 1); });
    rr(c, -10, -57, 20, 6.4, 1.2, '#f0dc9a', OUT, 1.3); line(c, [[-6, -53.8], [6, -53.8]], '#7a5420', 1.2);
  };
  W.art_nebula = function (c) {
    var y = -85, i, a; ell(c, 0, y, 28.4, 28.4, '#aab6be', OUT, 1.9); artArc(c, 0, y, 26.2, 2.6, 5.3, '#fff', 2.2); artArc(c, 0, y, 26.2, -.3, 2, '#6d7a84', 2.6); for (i = 0; i < 8; i++) { a = (i + .5) * TAU / 8; stud(c, Math.cos(a) * 25.4, y + Math.sin(a) * 25.4, 1.6, '#e4eaec'); }
    c.save(); ell(c, 0, y, 22, 22, '#171238', OUT, 1.6); c.clip(); blotch(c, -4, y + 2, 25, 13, '#46267a', 7); blotch(c, -7, y + 4, 17, 9, '#8a3aa8', 9); blotch(c, -10, y + 5, 10, 5.6, '#d85ab8', 11); blotch(c, -12, y + 5, 4.6, 2.8, '#ffc0e0', 5); blotch(c, 11, y - 14, 10, 5, '#3a4aa8', 15);
    [[-14, -11, 1], [-6, -17, 1.2], [3, -7, .9], [17, -3, 1.1], [-17, -3, .8], [1, 17, 1.1], [-8, 14, .9], [17, 11, .9], [-1, 3, .8]].forEach(function (s) { ell(c, s[0], y + s[1], s[2], s[2], '#fff', null); }); line(c, [[-10, y - 8], [-4, y - 8]], '#fff6c4', 1); line(c, [[-7, y - 11], [-7, y - 5]], '#fff6c4', 1);
    c.save(); c.translate(8, y + 7); c.rotate(-.4); c.beginPath(); c.ellipse(0, 0, 15, 4.4, 0, Math.PI, TAU); fs(c, null, OUT, 4.6); fs(c, null, '#f0c860', 2.6); ell(c, 0, 0, 8.4, 8.4, '#3fb8a8', OUT, 1.5); c.beginPath(); c.arc(0, 0, 7.6, -.8, 2); c.quadraticCurveTo(4, 3, 5.4, -5.4); fs(c, '#1f7a80', null); line(c, [[-6, -3.6], [2, -4]], '#a8f0dc', 1.6); line(c, [[-6.6, 4], [0, 4.6]], '#2a9490', 1.4); c.beginPath(); c.ellipse(0, 0, 15, 4.4, 0, 0, Math.PI); fs(c, null, OUT, 4.6); fs(c, null, '#f0c860', 2.6); c.restore();
    c.restore(); c.save(); c.translate(9, y - 12); c.rotate(.2); poly(c, [[-2.4, 2], [2.4, 2], [5, 9.6], [-5, 9.6]], 'rgba(190,255,120,.55)', null); c.beginPath(); c.arc(0, -1.4, 4, Math.PI, 0); c.closePath(); fs(c, '#a8f07a', OUT, 1.2); ell(c, 0, .4, 8, 2.8, '#c8d2d8', OUT, 1.3); [-4.4, 0, 4.4].forEach(function (x) { ell(c, x, .8, .9, .9, '#ff5a6a', null); }); c.restore();
    poly(c, [[-15, y - 15], [-10, y - 19], [-19, y + 9], [-21, y + 3]], 'rgba(255,255,255,.26)', null); ell(c, 0, y, 22, 22, null, OUT, 1.6);
  };
  /* wall art end */
  // places on the walls. id: what hangs there until the player picks something. x: middle of the place, in the space of its wall
  function wallSlots(wide, H) {
    var l = [], n = Math.floor(wide * 48 / 70), s = wide * 48 / n, seq = ['window', 'chalk', 'lamp', 'window', 'poster', 'lamp', 'window', 'poster', 'lamp', 'window'], i, e = (H * 48 - 250) / 4;
    for (i = 0; i < n; i++) l.push({ k: 'r' + i, side: 'r', x: (i + .5) * s, id: seq[i % seq.length], n: i });
    if (H >= 9) l.push({ k: 'l0', side: 'l', x: e, id: 'window', n: 0 }, { k: 'l1', side: 'l', x: H * 48 - e, id: 'window', n: 0 });
    if (H >= 13) l.push({ k: 'l2', side: 'l', x: H * 24 - 151, id: 'poster', n: 1 }, { k: 'l3', side: 'l', x: H * 24 + 151, id: 'poster', n: 2 });
    return l;
  }
  function hang(c, q, id, r, win) {
    if (id === 'window') wWindow(c, q.x, r, win); else if (id === 'chalk') wChalk(c, q.x); else if (id === 'lamp') wLamp(c, q.x); else if (id === 'poster') wPoster(c, q.x, q.n);
    else if (Object.prototype.hasOwnProperty.call(W, id)) { c.save(); c.translate(q.x, 0); W[id](c); c.restore(); }
  }
  function leftPlane(c, H, fn) { tf(c, 1, -.5, 0, 1, -H * 48, H * 24, fn); }
  function rightPlane(c, fn) { tf(c, 1, .5, 0, 1, 0, 0, fn); }
  var WALLCOL = { rundown: '#a87f45', diner: '#b9bfc1', purple: '#6b3a1c', brick: '#7a4a28', crypt: '#8a8980', gold: '#6b3418', snug: '#4b2813', hull: '#6f5f4a', airlock: '#c3cbd0', saloon: '#7a3820', labwall: '#7f9094', hearts: '#7d2c44', webbed: '#3a2947', giftwrap: '#8a5530', keep: '#6b7280', boilerwall: '#8a5a2a' };

  function drawRoom(c, W, H, fst, wst, doorY, win, hung) {
    var spots = wallSlots(W, H), put = function (side, r) { spots.forEach(function (q) { if (q.side === side) hang(c, q, hung && hung[q.k] || q.id, r, win); }); };
    var r = rng(77), x, y, i, T = 130, cap = C(WALLCOL[wst] || WALLCOL.rundown), k = .2; if (doorY === undefined || doorY === null) doorY = Math.floor(H / 2);
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) floorTile(c, fst, x, y, r);
    if (fst === 'marble') { border(c, W, H, .08, .4, '#26302b', '#d9ac4c'); [[1, 0], [0, 1]].forEach(function (d) { for (i = .5; i < (d[0] ? W : H); i += .5) [.24, (d[0] ? H : W) - .24].forEach(function (q) { var a = d[0] ? [i, q] : [q, i]; poly(c, [P(a[0] - .08, a[1]), P(a[0], a[1] - .08), P(a[0] + .08, a[1]), P(a[0], a[1] + .08)], '#d9ac4c', null); }); }); }
    if (fst === 'wood') border(c, W, H, .1, .22, '#4b2813', '#c49050'); if (fst === 'teal') border(c, W, H, .03, .14, '#2f8380', '#1f5a5a');
    if (fst === 'tavern') border(c, W, H, .08, .3, '#1f4a38', BRASS); if (fst === 'station') border(c, W, H, .04, .16, '#27323a', '#62e4ee');
    if (fst === 'labfloor') { border(c, W, H, .05, .2, '#e2b530', OUT); [[0, 0, 1, 0, W], [0, 0, 0, 1, H], [0, H, 1, 0, W], [W, 0, 0, 1, H]].forEach(function (e) { for (var t = .3; t < e[4] - .3; t += .24) { var a = e[0] ? W - .2 : .05, b = e[1] ? H - .2 : .05, m = function (u, q) { return e[2] ? P(u, b + q) : P(a + q, u); }; poly(c, [m(t, .01), m(t + .12, .01), m(t + .2, .14), m(t + .08, .14)], '#2b2f31', null); } }); }
    if (fst === 'gulch') [[0, 0, 1, 0, W], [0, 0, 0, 1, H], [0, H, 1, 0, W], [W, 0, 0, 1, H]].forEach(function (e, n) { for (var t = .16; t < e[4] - .1; t += .3 + r() * .1) { var a = e[2] ? P(t, e[1] ? H - .13 : .13) : P(e[0] ? W - .13 : .13, t), z = 5 + r() * 2.6, g = ['#a89a86', '#8f8371', '#bcae98'][Math.floor(r() * 3)]; ell(c, a[0], a[1], z, z * .62, g, OUT, 1.2); ell(c, a[0] - 1.4, a[1] - 1.3, z * .45, z * .22, shade(g, .4), null); } });
    if (fst === 'deck') { border(c, W, H, .1, .24, '#5c4c38', OUT); [[0, 0, 1, 0, W], [0, 0, 0, 1, H], [0, H, 1, 0, W], [W, 0, 0, 1, H]].forEach(function (e) { var q = .17, p = function (t) { return P(e[2] ? t : e[0] ? W - q : q, e[3] ? t : e[1] ? H - q : q); }, a = q, b = e[4] - q; line(c, [p(a), p(b)], OUT, 6.4); line(c, [p(a), p(b)], '#c9a366', 4); for (i = a; i < b - .06; i += .09) { var m = p(i), n = p(i + .06); line(c, [[m[0], m[1] - 1.6], [n[0], n[1] + 1.6]], '#7d5f30', 1); } }); }
    if (fst === 'petals') { border(c, W, H, .07, .2, '#f0dcd6', '#6b2238'); edges(W, H, .135, function (p, n) { for (var t = .3; t < n - .2; t += .5) { var a = p(t); ell(c, a[0], a[1], 3, 1.7, '#c22f4a', null); } }); }
    if (fst === 'brassfloor') { border(c, W, H, .05, .17, '#5a3a20', '#e8c47a'); edges(W, H, .11, function (p, n) { for (var t = .25; t < n - .1; t += .25) { var a = p(t); ell(c, a[0], a[1], 1.7, 1.1, '#e8c47a', OUT, .7); } }); }
    if (fst === 'snowfloor') edges(W, H, .12, function (p, n) { for (var t = .1; t < n; t += .34) { var a = p(t), z = 9 + r() * 4; ell(c, a[0], a[1], z, z * .5, '#f3f7f8', '#a9bccb', 1); } for (t = 0; t < n; t += .3) { a = p(t); ell(c, a[0], a[1] + 1, 9, 4, '#f3f7f8', null); } });
    if (fst === 'patch') edges(W, H, .16, function (p, n, e) { for (var t = .3; t < n - .2; t += .28) { var a = p(t); ell(c, a[0], a[1], 5.4, 3, r() > .5 ? '#6f9436' : '#587a2c', OUT, 1); } if (e < 2) for (t = .9; t < n - .3; t += 1.5 + r() * .7) { a = p(t); rPumpkin(c, a[0] + (e ? 5 : -5), a[1] + 9, .95 + r() * .35, false); } });
    poly(c, [P(0, 0), P(W, 0), P(W, .16), P(.28, .16), P(.28, H), P(0, H)], 'rgba(23,19,15,.26)', null); // hard contact shadow under the walls
    // left wall
    leftPlane(c, H, function () { wallPaint(c, wst, H * 48, T, rng(5)); put('l', r); c.fillStyle = 'rgba(30,16,10,.16)'; c.fillRect(0, -T, H * 48, T); c.beginPath(); c.rect(0, -T, H * 48, T); fs(c, null); });
    // right wall
    rightPlane(c, function () { wallPaint(c, wst, W * 48, T, rng(9)); put('r', r); c.beginPath(); c.rect(0, -T, W * 48, T); fs(c, null); });
    // caps and wall ends
    poly(c, [P(-k, -k, T), P(W, -k, T), P(W, 0, T), P(0, 0, T), P(0, H, T), P(-k, H, T)], cap.t, OUT, 2.4); poly(c, [P(-k, H, 0), P(0, H, 0), P(0, H, T), P(-k, H, T)], cap.l, OUT, 2.4); poly(c, [P(W, -k, 0), P(W, 0, 0), P(W, 0, T), P(W, -k, T)], cap.r, OUT, 2.4);
    line(c, [P(-k + .05, H, T), P(-k + .05, -k + .05, T), P(W, -k + .05, T)], 'rgba(255,253,240,.5)', 1.1); line(c, [P(0, 0, T), P(0, 0, 0)], OUT, 2);
    if (wst === 'gold') line(c, [P(-.06, H, T), P(-.06, -.06, T), P(W, -.06, T)], '#e3b64a', 2);
    // cobweb in the corner of the neglected rooms
    if (!wst || wst === 'rundown' || wst === 'crypt') { var web = [[-62, -99], [-38, -92], [0, -84], [38, -92], [62, -99]]; web.forEach(function (p) { line(c, [[0, -T + 2], p], 'rgba(250,250,244,.85)', 1); }); [.35, .62, .9].forEach(function (f) { c.beginPath(); web.forEach(function (p, i) { var a = [p[0] * f, -T + 2 + (p[1] + T - 2) * f]; if (!i) c.moveTo(a[0], a[1]); else { var b = web[i - 1]; c.quadraticCurveTo((p[0] + b[0]) / 2 * f * .9, -T + 2 + ((p[1] + b[1]) / 2 + T - 2) * f * .82, a[0], a[1]); } }); fs(c, null, 'rgba(250,250,244,.8)', .9); }); }
    // low cutaway walls and door gap
    box(c, 0, H, W + .15, H + .15, 0, 12, cap, 1.8); if (doorY > 0) box(c, W, 0, W + .15, doorY, 0, 12, cap, 1.8); if (doorY + 1 < H) box(c, W, doorY + 1, W + .15, H + .15, 0, 12, cap, 1.8);
    poly(c, [P(W, doorY), P(W + .15, doorY), P(W + .15, doorY + 1), P(W, doorY + 1)], BRASS, OUT, 1.4); line(c, [P(W + .05, doorY + .95), P(W + .05, doorY + .05)], '#f6dc86', 1);
    // doormat
    poly(c, [P(W + .22, doorY + .08), P(W + .82, doorY + .08), P(W + .82, doorY + .92), P(W + .22, doorY + .92)], '#7a4a26', OUT, 2); poly(c, [P(W + .27, doorY + .13), P(W + .77, doorY + .13), P(W + .77, doorY + .87), P(W + .27, doorY + .87)], null, '#c49050', 1.2); var d = P(W + .52, doorY + .5); tf(c, 1, -.5, 1, .5, d[0], d[1], function () { text(c, 'WELCOME', 0, 0, 10, '#ecdca6', null, 0, 33); }); for (i = 0; i < 12; i++) line(c, [P(W + .22 + i * .052, doorY + .92), P(W + .22 + i * .052, doorY + .97)], '#7a4a26', 1.2);
  }

  function letters(c, s, x, y, size, col, on, maxW) { text(c, s, x + 1.4, y + 2, size, OUT, OUT, 4, maxW); text(c, s, x, y, size, on ? col : '#6b675e', OUT, 3.4, maxW); }
  function drawSign(c, W, H, t, on) {
    leftPlane(c, H, function () {
      var cx = H * 24, cy = -94, bw = 238, bh = 54, i, n = 24; c.translate(cx, cy);
      rr(c, -bw / 2 + 3, -bh / 2 + 4, bw, bh, 5, 'rgba(23,19,15,.4)', null); rr(c, -bw / 2, -bh / 2, bw, bh, 5, '#8a4a22', OUT, 2.4); line(c, [[-bw / 2 + 4, bh / 2 - 4], [-bw / 2 + 2.6, -bh / 2 + 2.4], [bw / 2 - 5, -bh / 2 + 2.4]], '#cf8a4c', 1.4); rr(c, -bw / 2 + 7, -bh / 2 + 7, bw - 14, bh - 14, 2, '#26302b', OUT, 1.6); line(c, [[-bw / 2 + 12, bh / 2 - 11], [bw / 2 - 12, bh / 2 - 11]], '#3f4c45', 1.4); line(c, [[-bw / 2 + 12, -bh / 2 + 11], [bw / 2 - 12, -bh / 2 + 11]], '#3f4c45', 1.4);
      for (i = 0; i < n; i++) { var top = i < n / 2, f = (top ? i : i - n / 2) / (n / 2 - 1), x = (top ? 1 : -1) * (-bw / 2 + 12 + f * (bw - 24)), y = top ? -bh / 2 + 3.6 : bh / 2 - 3.6, lit = on && (i + Math.floor(t * 6)) % 3 !== 0; ell(c, x, y, 2.3, 2.3, lit ? '#fff0a8' : '#a8742e', OUT, .9); }
      var fl = Math.sin(t * 2.1) + Math.sin(t * 5.3) + Math.sin(t * 31) * .5, dead = on && fl > -1.75, name = ((window.DH.cafeName && window.DH.cafeName()) || 'Dead Hungry').toUpperCase(), bone = on ? '#f2e9d0' : '#8a857c', G = '#8ccc46', R = '#e8523e';
      if (name === 'DEAD HUNGRY') { letters(c, 'DEAD', -67, 1, 31, G, dead, 74); letters(c, 'HUNGRY', 53, 1, 31, R, on, 106); skull(c, -15, 0, .95, bone); return; }
      // any other name: split at the space nearest the middle, with the skull in the gap
      var cut = -1, size = Math.max(21, Math.min(31, 330 / name.length)); for (i = 0; i < name.length; i++) if (name[i] === ' ' && (cut < 0 || Math.abs(i - name.length / 2) < Math.abs(cut - name.length / 2))) cut = i;
      if (cut < 0) { letters(c, name, 0, 1, size, G, dead, 150); skull(c, -92, 0, .85, bone); skull(c, 92, 0, .85, bone); return; }
      var one = name.slice(0, cut), two = name.slice(cut + 1), wa = Math.max(40, Math.min(142, 182 * one.length / (name.length - 1))), wb = 182 - wa;
      letters(c, one, -106 + wa / 2, 1, size, G, dead, wa); letters(c, two, 106 - wb / 2, 1, size, R, on, wb); skull(c, -106 + wa + 15, 0, .85, bone);
    });
  }
  function drawDoorPost(c, which, t) {
    shadow(c, 14); cyl(c, 0, 0, 11, 9, 6, '#8a887e'); rod(c, [[0, -6], [0, -76]], '#7a4a26', 8); [-24, -50].forEach(function (y) { bone(c, -7, y + 3, 7, y - 3, 3.6); });
    if (which) { skull(c, 0, -86, 1.25); [-4.5, 4.5].forEach(function (x) { ell(c, x, -87, 2, 2, '#8ccc46', null); }); } else { rr(c, -9, -96, 18, 20, 2, IRON); rr(c, -6, -93, 12, 14, 1, '#f2dd9a', OUT, 1.2); flame(c, 0, -80, .7, t); poly(c, [[-11, -96], [11, -96], [0, -105]], IRON); }
  }

  /* ---------- outside world ---------- */
  function tree(c, seed, s) { function go(pass) { var r = rng(seed); (function br(x, y, a, len, wd) { var x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len; line(c, [[x, y], [x2, y2]], pass ? '#86765c' : OUT, wd + (pass ? 0 : 1.6)); if (pass && wd > 3) { line(c, [[x - wd * .25, y], [x2 - wd * .25, y2]], '#b3a384', wd * .22); line(c, [[x + wd * .3, y], [x2 + wd * .3, y2]], '#5c4e3a', wd * .3); } if (wd < 2) return; br(x2, y2, a - .3 - r() * .45, len * (.66 + r() * .16), wd * .62); br(x2, y2, a + .3 + r() * .45, len * (.62 + r() * .16), wd * .6); })(0, 0, -Math.PI / 2 + (r() - .5) * .3, 34 * s, 10 * s); } shadow(c, 22 * s); [[-11, 3], [11, 3], [2, 6]].forEach(function (p) { rod(c, [[0, -8], [p[0] * s, p[1] * s]], '#86765c', 5 * s); }); go(0); go(1); ell(c, 0, -20 * s, 2.4 * s, 4 * s, OUT, null); }
  function tuft(c, x, y, s, a, b) { [[-6, -5], [-3, -9], [1, -11], [4, -8], [7, -4]].forEach(function (p, i) { line(c, [[x + p[0] * .4 * s, y], [x + p[0] * s, y + p[1] * s]], i % 2 ? a : b, 1.6 * s); }); }
  function tomb(c, k) { shadow(c, 20); if (k === 2) extrude(c, 1, -.08, .08, function (c) { c.beginPath(); [[-4, 0], [-4, -20], [-13, -20], [-13, -28], [-4, -28], [-4, -40], [4, -40], [4, -28], [13, -28], [13, -20], [4, -20], [4, 0]].forEach(function (p) { c.lineTo(p[0], p[1]); }); c.closePath(); }, '#7e7c73', function () { line(c, [[-2.4, -2], [-2.4, -38]], '#c4c2b6', 1); }, '#a3a196'); else extrude(c, k, -.1, .1, archPath(13, 36 + k * 5), '#7e7c73', function () { line(c, [[-10.6, -4], [-10.6, -26]], '#c4c2b6', 1.2); text(c, 'RIP', 0, -23, 10, '#4a4841'); line(c, [[-7, -14], [7, -14]], '#4a4841', 1.1); line(c, [[13, -30], [7, -26], [9, -20]], OUT, .9); }, '#a3a196'); tuft(c, -11, 6, .9, '#6d9a3c', '#48732a'); tuft(c, 10, 8, .8, '#6d9a3c', '#48732a'); }
  function lawnPumpkin(c, s) { c.save(); c.scale(s, s); shadow(c, 14); ell(c, -6, -8, 8, 9, '#c27a38'); ell(c, 6, -8, 8, 9, '#96561f'); ell(c, 0, -8, 7.5, 10, '#cc8640'); line(c, [[-3, -14], [-4, -8]], '#ecc08a', 1.3); rod(c, [[0, -17], [3, -22]], '#6d7d3c', 2.4); c.restore(); }
  function rock(c) { shadow(c, 15); poly(c, [[-14, 3], [-12, -6], [-3, -12], [8, -8], [14, 1], [6, 7], [-6, 7]], '#a3a196'); poly(c, [[4, -9], [8, -8], [14, 1], [6, 7], [2, 2]], '#7e7c73', null); line(c, [[-10, -5], [-3, -10]], '#d5d3c6', 1.4); hatch(c, 2, -2, 3, 2.6, 5); }
  function streetLamp(c, dir) { shadow(c, 10); cyl(c, 0, 0, 9, 7, 9, IRON); rod(c, [[0, -9], [0, -104], [dir * 8, -114], [dir * 24, -112]], '#6d6961', 4); ell(c, 0, -30, 4, 2.4, '#6d6961'); c.beginPath(); c.moveTo(dir * 26 - 12, -106); c.quadraticCurveTo(dir * 26, -122, dir * 26 + 12, -106); c.closePath(); fs(c, '#5f5b55'); ell(c, dir * 26, -105, 9, 4.4, '#e6e2d0', OUT, 1); }
  function trash(c) { shadow(c, 16); cyl(c, 0, 0, 11, 13, 24, '#8b9294'); [-6, 1, 7].forEach(function (x) { line(c, [[x, -17], [x * .9, 3]], '#4c5254', 1.1); }); ell(c, 0, -26, 11, 6, '#33302d', OUT, 1); ell(c, -3, -28, 6, 3.6, '#5b6b3a'); bone(c, 1, -28, 7, -37, 3); c.save(); c.translate(15, 3); c.rotate(.3); ell(c, 0, 0, 12, 6, '#aeb4b6'); ell(c, 0, -.4, 8, 3.6, null, '#5f6466', .9); ell(c, 0, -2, 3, 1.6, '#8b9294'); c.restore(); }
  function hydrant(c) { shadow(c, 12); cyl(c, 0, 0, 9, 8, 4, '#8e1c18'); cyl(c, 0, -4, 6.4, 6.4, 15, '#b8302a'); stud(c, -8, -14, 3.2, '#c9b05a'); stud(c, 8, -14, 3.2, '#a8903f'); c.beginPath(); c.ellipse(0, -19, 8, 8, 0, Math.PI, 0); c.closePath(); fs(c, '#c8433a'); line(c, [[-5, -21], [-2, -25]], '#f4b0a4', 1.4); stud(c, 0, -28, 2.2, '#c9b05a'); }
  function car(c, col) {
    poly(gc || c, [P(-.5, -1.05), P(.58, -1.05), P(.58, 1.1), P(-.5, 1.1)], 'rgba(20,16,12,.36)', null); box(c, -.42, -1, .42, 1, 7, 26, col); box(c, -.36, -.5, .36, .5, 26, 45, shade(col, .08)); [-.6, .62].forEach(function (y) { var p = P(.43, y, 7); tf(c, 1, -.5, 0, 1, p[0], p[1], function () { ell(c, 0, 0, 10, 10, '#2b2825'); ell(c, 0, 0, 5.4, 5.4, '#aeb4b6', OUT, 1); ell(c, 0, 0, 2, 2, '#5f6466', OUT, .8); }); });
    faceX(c, .36, function () { [-21, 2].forEach(function (x) { rr(c, x, -42, 19, 13, 1.6, '#4f6a74', OUT, 1); gleam(c, x, -42, 19, 13, .4); }); }); faceY(c, .5, function () { rr(c, -14, -42, 28, 14, 2, '#6d8a94', OUT, 1); gleam(c, -14, -42, 28, 14, .5); });
    faceX(c, .42, function () { line(c, [[0, -25], [0, -9]], OUT, 1); line(c, [[-44, -22], [44, -22]], 'rgba(255,253,240,.4)', 1.1); [[-20, -14, 8, 4], [30, -12, 8, 4]].forEach(function (q, i) { blotch(c, q[0], q[1], q[2], q[3], '#8a4a20', 3 + i, OUT); }); line(c, [[-6, -18], [-11, -18]], '#d3d8d8', 1.8); }); faceY(c, 1, function () { ell(c, -13, -17, 4.6, 4.6, '#f4ecc8', OUT, 1); ell(c, 13, -17, 4.6, 4.6, '#c9c5b8', OUT, 1); rr(c, -7, -20, 14, 7, 1, '#33302d', OUT, 1); slats(c, -7, -20, 14, 7, 6, '#aeb4b6'); rod(c, [[-17, -8], [17, -7]], '#c3c9ca', 3); });
  }

  function drawGround(c, W, H, doorY) {
    var r = rng(1337 + W * 31 + H), X0 = -13, Y0 = -13, X1 = W + 15, Y1 = H + 15, i, x, y, p, S0 = W, S1 = W + 2, R1 = W + 5.5; if (doorY === undefined || doorY === null) doorY = Math.floor(H / 2);
    function quad(a, b, d, e, f, s, lw) { poly(c, [P(a, b), P(d, b), P(d, e), P(a, e)], f, s === undefined ? null : s, lw); }
    quad(X0, Y0, X1, Y1, '#5b8c30'); var G = [['#466f24', []], ['#70a23e', []], ['#4f7c29', []]]; // blades are batched per colour to keep this fast
    for (i = 0; i < 15000; i++) { x = X0 + .3 + r() * (X1 - X0 - .6); y = Y0 + .3 + r() * (Y1 - Y0 - .6); if (x > S0 && x < R1 || x > 0 && x < W && y > 0 && y < H) { r(); r(); continue; } p = P(x, y); G[i % 3][1].push([p[0], p[1], (r() - .5) * 5, 3 + r() * 4]); }
    G.forEach(function (g) { c.beginPath(); g[1].forEach(function (b) { c.moveTo(b[0], b[1]); c.lineTo(b[0] + b[2], b[1] - b[3]); }); fs(c, null, g[0], 1.3); });
    // sidewalk
    for (y = Y0; y < Y1; y++) for (i = 0; i < 2; i++) { var v = r(); quad(S0 + i, y, S0 + i + 1, y + 1, ['#c9c8c2', '#c1c0ba', '#d0cfc9', '#bbbab4'][Math.floor(v * 4)], '#77756f', 1.2); line(c, [P(S0 + i + .06, y + .9), P(S0 + i + .06, y + .06), P(S0 + i + .9, y + .06)], '#e6e5df', 1.1); p = P(S0 + i + .5, y + .5); for (var j = 0; j < 7; j++) { x = P(S0 + i + .12 + r() * .76, y + .12 + r() * .76); ell(c, x[0], x[1], 1.1, .7, j % 2 ? '#a3a29b' : '#dedcd6', null); } if (v > .84) crack(c, p[0], p[1], r, 8, '#6b6963'); }
    line(c, [P(S0, Y0), P(S0, Y1)], '#5f5d57', 1.6); for (y = Y0 + .4; y < Y1; y += .5 + r() * .5) { if (y > -.2 && y < H + .4) continue; p = P(S0 - .02, y); tuft(c, p[0], p[1] + 2, .6, '#4d7f28', '#6da53b'); }
    // curbs and road
    quad(S1, Y0, R1, Y1, '#8d8c88'); poly(c, [P(S1, Y0), P(S1, Y1), P(S1, Y1, -6), P(S1, Y0, -6)], '#8f8e88', OUT, 1.2); quad(S1 - .13, Y0, S1, Y1, '#dad9d3', '#5f5d57', 1.2); quad(R1, Y0, R1 + .15, Y1, '#c1c0ba', '#5f5d57', 1.2); for (y = Y0 + 1; y < Y1; y += 2) line(c, [P(S1 - .13, y), P(S1, y), P(S1, y, -6)], '#5f5d57', 1);
    for (i = 0; i < 1500; i++) { p = P(S1 + .2 + r() * 3.1, Y0 + .2 + r() * (Y1 - Y0 - .4)); c.fillStyle = i % 3 ? '#7f7e7a' : '#a09f9a'; c.fillRect(p[0], p[1], 1.6, 1.1); } for (i = 0; i < 9; i++) { p = P(S1 + .6 + r() * 2.4, Y0 + 1 + r() * (Y1 - Y0 - 2)); crack(c, p[0], p[1], r, 11, '#5b5a56'); }
    quad(W + 3.68, Y0, W + 3.82, Y1, '#e2b530'); for (i = 0; i < 60; i++) { p = P(W + 3.7 + r() * .1, Y0 + 1 + r() * (Y1 - Y0 - 2)); line(c, [p, [p[0] - 3, p[1] + 1.5]], '#8d8c88', 1); }
    p = P(W + 4.5, doorY + 2.6); ell(c, p[0], p[1], 23, 11.5, '#77756f', OUT, 1.6); ell(c, p[0], p[1], 18, 9, '#96948d', OUT, 1); for (i = -2; i < 3; i++) line(c, [[p[0] - 12, p[1] + i * 3], [p[0] + 12, p[1] + i * 3]], OUT, 1.1);
    // props, painter sorted, kept to the far edges so the cafe stands alone on its lawn
    var L = []; function add(x, y, f) { L.push([x + y, x, y, f]); }
    for (i = 0; i < 70 && L.length < 16; i++) {
      x = X0 + 2 + r() * (X1 - X0 - 4); y = Y0 + 2 + r() * (Y1 - Y0 - 4); var k = r(), sd = Math.floor(r() * 1e6); if (Math.max(-x, -y, y - H, x > R1 ? x - R1 + 3 : -9) < 4.5 || x > W - 1 && x < R1 + 1) continue; if (L.some(function (o) { return Math.abs(o[1] - x) + Math.abs(o[2] - y) < 3.4; })) continue;
      (function (k, sd) { add(x, y, k < .4 ? function (c) { tree(c, sd, .8 + (sd % 40) / 100); } : k < .75 ? function (c) { tomb(c, sd % 3); } : k < .85 ? function (c) { lawnPumpkin(c, .8 + (sd % 40) / 100); } : rock); })(k, sd);
    }
    add(W + 3, doorY - 5.5 < -2 ? -3 : doorY - 5.5, function (c) { car(c, '#7a8f96'); }); add(W + 4.7, H + 5, function (c) { car(c, '#a87a4c'); });
    for (y = -6; y < H + 10; y += 8) add(R1 + .4, y, function (c) { streetLamp(c, -1); });
    add(W + .5, -.9, trash); add(S1 - .35, doorY + 2.4 > H ? doorY - 2 : doorY + 2.4, hydrant);
    L.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (o) { var q = P(o[1], o[2]); c.save(); c.translate(q[0], q[1]); inked(c, o[3]); c.restore(); });
  }

  /* ---------- wild west, mad lab and extras ---------- */
  var RED = '#8f3a22', OAK = '#8a4f28', LAB = '#aab5bb', GLOW = '#8df06a';
  function jar(c, x, y, h, col, fn) { rr(c, x - 4.4, y - h, 8.8, h, 1.6, '#d6efe6', OUT, 1); rr(c, x - 3.4, y - h * .78, 6.8, h * .78 - 1, 1, col, null); if (fn) fn(x, y - h * .4); line(c, [[x - 2.6, y - h + 2], [x - 2.6, y - 2.6]], 'rgba(255,255,255,.85)', 1.1); rr(c, x - 5, y - h - 2.4, 10, 3, .6, '#4b565e', OUT, .9); }
  S.table_west = function (c) {
    shadow(c, 31); [[-20, 2], [20, 2], [0, -8], [0, 12]].forEach(function (p) { rod(c, [[p[0] * .25, p[1] * .25 - 25], [p[0], p[1]]], OAK, 5); }); cyl(c, 0, -7, 9, 9, 5, '#6b3a1c'); cyl(c, 0, -26, 34, 34, 8, OAK, '#5a3018'); c.beginPath(); c.ellipse(0, -30, 34, 17, 0, .02, Math.PI - .02); fs(c, null, OUT, 4); fs(c, null, '#7d8084', 2.4); [.5, 1.1, 1.57, 2.05, 2.65].forEach(function (a) { stud(c, Math.cos(a) * 34, -30 + Math.sin(a) * 17, 1.2, '#c9c5b8'); });
    ell(c, 0, -34, 33, 16.4, '#b5773f', OUT, 1.2); ell(c, 0, -34, 26, 12.8, '#4a2a16', OUT, 1.2);
    for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4 + .2; rod(c, [[Math.cos(a) * 5, -34 + Math.sin(a) * 2.5], [Math.cos(a) * 26, -34 + Math.sin(a) * 12.8]], '#c98a4c', 3.2); line(c, [[Math.cos(a + .39) * 27, -34 + Math.sin(a + .39) * 13.4], [Math.cos(a + .39) * 32.4, -34 + Math.sin(a + .39) * 16]], '#5a3018', 1.1); }
    ell(c, 0, -34, 7.4, 3.8, '#8a8d90', OUT, 1.1); ell(c, 0, -34.6, 3.6, 1.8, '#d3d8d8', OUT, .9); c.save(); c.beginPath(); c.ellipse(0, -34, 31.6, 15.6, 0, 0, TAU); c.clip(); c.fillStyle = 'rgba(190,226,232,.16)'; c.fillRect(-34, -52, 68, 36); poly(c, [[-20, -54], [-11, -54], [-27, -16], [-36, -16]], 'rgba(255,255,250,.42)', null); poly(c, [[-7, -54], [-4, -54], [-20, -16], [-23, -16]], 'rgba(255,255,250,.42)', null); c.restore();
  };
  S.table_lab = function (c) {
    sqShadow(c, .4); box(c, -.27, -.27, .27, .27, 0, 5, '#4b565e'); box(c, -.12, -.12, .12, .12, 5, 26, LAB); faceY(c, .12, function () { [-10, -14, -18].forEach(function (y) { line(c, [[-5, y], [5, y]], OUT, 1); }); }); [[-.27, .27], [.27, .27], [.27, -.27]].forEach(function (p) { var q = P(p[0], p[1]); ell(c, q[0], q[1] + 1, 3, 2.4, '#33302d', OUT, 1); });
    box(c, -.4, -.4, .4, .4, 25, 28, '#6f7c84'); box(c, -.44, -.44, .44, .44, 28, 34, '#c6d0d4'); [faceY, faceX].forEach(function (f) { f(c, .44, function () { [-16, 16].forEach(function (x) { stud(c, x, -31, 1.3, '#87939b'); }); rr(c, -5, -32.6, 10, 9, .8, '#5a3a24', OUT, 1); rr(c, -3, -27.6, 6, 4.4, .6, BRASS, OUT, .9); }); });
    flat(c, 34, function () { rr(c, -18, -18, 36, 36, 3, '#93a1a9', OUT, 1); rr(c, -16, -16, 32, 32, 2.4, '#dbe3e6', '#5f6b72', .9); clipRect(c, -16, -16, 32, 32, function () { poly(c, [[-16, 0], [0, -16], [8, -16], [-16, 8]], 'rgba(255,255,255,.9)', null); poly(c, [[-14, 16], [16, -14], [16, -10], [-10, 16]], 'rgba(255,255,255,.7)', null); }); blotch(c, 9, 9, 5, 4, SLIME, 12, OUT); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (d) { line(c, [[d[0] * 4, d[1] * 4], [d[0] * 13, d[1] * 13]], '#87939b', 1); }); ell(c, 0, 0, 3.6, 3.6, '#33302d', OUT, .9); [-1.4, 0, 1.4].forEach(function (k) { line(c, [[-2.4, k], [2.4, k]], '#c6d0d4', .6); }); [-11, 11].forEach(function (k) { rr(c, k - 2.2, -21, 4.4, 42, .3, '#7a4a2c', OUT, .9); rr(c, k - 3.2, -5 + k * .2, 6.4, 5, .6, BRASS, OUT, .8); }); });
  };
  S.counter_west = function (c, rot) {
    sqShadow(c, .46); box(c, -.44, -.44, .44, .44, 0, 5, '#4a2412'); box(c, -.42, -.42, .42, .42, 4, 37, RED); planks(c, .47, 36, 42, 4, ['#b5773f', '#a86a35', '#c0834a', '#9c6030'], 5);
    front(c, rot, .42, function () { rr(c, -15.6, -33, 31.2, 28, 1, '#24120a', OUT, 1.2); [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(s * .7, -9); c.lineTo(s * .7, -26); c.quadraticCurveTo(s * 5, -32, s * 14.4, -30); c.lineTo(s * 14.4, -9); c.closePath(); fs(c, '#c98a4c', OUT, 1.2); [-13, -16, -19, -22].forEach(function (y) { line(c, [[s * 3.4, y], [s * 12, y]], '#6b3a1c', 1.3); }); line(c, [[s * 3, -26.4], [s * 12.6, -27.6]], '#f0c890', 1); stud(c, s * 13.6, -26, 1, '#6a6a6c'); stud(c, s * 13.6, -12, 1, '#6a6a6c'); }); });
    front(c, rot, .47, function () { [-17, 17].forEach(function (x) { rod(c, [[x, -2], [x, -7]], BRASS, 2); }); rod(c, [[-21, -7], [21, -7]], '#e0ab3a', 3); [-21, 21].forEach(function (x) { stud(c, x, -7, 2.3, '#f0cc6a'); }); });
    back(c, rot, .42, function () { rr(c, -18, -33, 36, 28, 1, '#24120a', OUT, 1); [[-12, 9, 5, '#c0641c', 1], [-4, 8, 5, GREEN, 0], [4, 9, 5, '#d8a23a', 1], [12, 8, 5, '#c0641c', 0]].forEach(function (b) { bottle(c, b[0], -20, b[1] + 1, b[2], b[3], b[4]); }); [-20, -5.6].forEach(function (y) { c.fillStyle = '#b5773f'; c.fillRect(-18, y, 36, 2.6); line(c, [[-18, y], [18, y]], OUT, .8); }); ell(c, -8, -10, 5, 4.4, '#8a4a24', OUT, 1); line(c, [[-12, -9], [-4, -9]], '#f0d29a', .9); });
    side(c, rot, .42, function () { slats(c, -20, -34, 40, 29, 6, '#4a1a0e'); grain(c, -19, -33, 38, 26, 7, '#5c2012', 9); c.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 3.8 : 9; c.lineTo(Math.cos(a) * r, -20 + Math.sin(a) * r); } c.closePath(); fs(c, '#e3b64a', OUT, 1.3); skull(c, 0, -19.6, .34); });
  };
  S.counter_lab = function (c, rot) {
    sqShadow(c, .46); box(c, -.42, -.42, .42, .42, 0, 6, '#4b565e'); box(c, -.42, -.42, .42, .42, 5, 37, LAB); box(c, -.47, -.47, .47, .47, 36, 42, '#d3dbde');
    front(c, rot, .42, function () { rr(c, -18, -33, 36, 26, 1.4, '#22403a', OUT, 1.2); clipRect(c, -17.4, -32.4, 34.8, 24.8, function () { ell(c, 0, -20, 20, 12, 'rgba(141,240,106,.28)', null); }); jar(c, -11.6, -9, 17, '#8fd66a', function (x, y) { eye(c, x, y, 2.8, '#c22f2b'); }); jar(c, 0, -9, 19, '#7fd0c8', function (x, y) { brain(c, x, y, .2, '#e0909e'); }); jar(c, 11.6, -9, 16, '#d8b04a', function (x, y) { bone(c, x, y - 2.6, x, y + 3, 1.6); }); gleam(c, -18, -33, 36, 26, .22); });
    back(c, rot, .42, function () { panel(c, -17, -33, 15, 26, '#93a1a9'); panel(c, 1, -33, 16, 12, '#93a1a9'); panel(c, 1, -19, 16, 12, '#93a1a9'); handle(c, -13, -6, -20, '#e6ecee'); handle(c, 5, 13, -29, '#e6ecee'); handle(c, 5, 13, -15, '#e6ecee'); });
    side(c, rot, .42, function () { panel(c, -16, -33, 32, 26, '#9caab1'); c.beginPath(); c.moveTo(0, -30); c.lineTo(11, -11); c.lineTo(-11, -11); c.closePath(); fs(c, '#f0cc4a', OUT, 1.5); skull(c, 0, -18, .5); [[-14, -31], [14, -31], [-14, -9], [14, -9]].forEach(function (p) { stud(c, p[0], p[1], 1.2, '#6f7c84'); }); });
    flat(c, 42, function () { rr(c, -19.6, -19.6, 39.2, 39.2, 2, null, '#7d8a92', 1); [-12, -6, 0, 6, 12].forEach(function (k) { line(c, [[-18, k], [18, k]], 'rgba(95,107,114,.35)', .7); }); clipRect(c, -18, -18, 36, 36, function () { poly(c, [[-18, 4], [4, -18], [13, -18], [-18, 13]], 'rgba(255,255,255,.85)', null); }); blotch(c, 12, 12, 4, 3, SLIME, 5, OUT); });
  };
  function invader(c, x, y, s, col, k) { c.fillStyle = col; ['.x..x.', 'xxxxxx', 'x.xx.x', 'xxxxxx', k ? 'x.xx.x' : '.x..x.'].forEach(function (r, j) { for (var i = 0; i < 6; i++) if (r[i] === 'x') c.fillRect(x + (i - 3) * s, y + j * s, s + .1, s + .1); }); }
  S.arcade_space = function (c, rot) {
    sqShadow(c, .4); lbox(c, rot, -.34, -.3, .34, .3, 0, 40, '#34265a'); if (rot > 1) lbox(c, rot, .1, -.28, .34, .28, 40, 43, DARK); lbox(c, rot, -.34, -.3, .1, .3, 40, 98, '#443274'); if (rot < 2) lbox(c, rot, .1, -.28, .34, .28, 40, 43, DARK);
    front(c, rot, .1, function () { rr(c, -13.4, -96.6, 26.8, 16.4, 2, '#17233a', OUT, 1.2); rr(c, -12.4, -95.6, 24.8, 14.4, 1.4, null, CYAN, .9); text(c, 'BRAIN', 0, -91.4, 6.6, '#ffe27a', null, 0, 21); text(c, 'INVADERS', 0, -85, 6.2, GLOW, null, 0, 22); rr(c, -13, -78.4, 26, 30, 2, DARK, OUT, 1); rr(c, -11, -76, 22, 25, 2.6, '#0d1526', OUT, 1); [-6, 0, 6].forEach(function (x) { invader(c, x, -72, .9, GLOW, 0); invader(c, x, -66, .9, '#ff7ab0', 1); }); poly(c, [[-3, -53], [0, -57], [3, -53]], CYAN, null); });
    front(c, rot, .34, function () { panel(c, -9, -30, 18, 20, '#221a3c'); [-4, 4].forEach(function (x) { rr(c, x - 1.8, -26, 3.6, 7, .5, '#e2872a', OUT, .9); line(c, [[x, -24.6], [x, -21]], '#fff0c0', .9); }); line(c, [[-13, -4], [13, -4]], OUT, 3); line(c, [[-13, -4], [13, -4]], CYAN, 1.5); });
    if (rot < 2) { var q = w(rot, .22, .14), a = P(q[0], q[1], 43); rod(c, [a, [a[0], a[1] - 7]], '#aebac0', 1.8); ell(c, a[0], a[1] - 9, 3.2, 3.2, GLOW, OUT, 1); ell(c, a[0] - 1, a[1] - 10, .9, .9, '#fff', null); [['#ff7ab0', .2, -.03], ['#ffe27a', .24, -.15]].forEach(function (k) { q = w(rot, k[1], k[2]); a = P(q[0], q[1], 43); ell(c, a[0], a[1], 3, 1.7, k[0], OUT, 1); }); }
    back(c, rot, .34, function () { vents(c, '#2b2050'); });
    side(c, rot, .3, function () { [[-9, -32], [4, -7], [10, -30], [-12, -12]].forEach(function (s) { ell(c, s[0], s[1], .9, .9, '#fff', null); }); ell(c, 0, -22, 8, 8, '#e2872a', OUT, 1.2); ell(c, -2.4, -24.6, 2.4, 1.6, '#ffd9a0', null); c.beginPath(); c.ellipse(0, -21.6, 13.4, 3.6, -.3, 0, TAU); fs(c, null, OUT, 3.4); fs(c, null, CYAN, 1.8); line(c, [[-15, -3], [-15, -38]], '#8d78c8', 1.2); });
  };
  D.arcade_space = function (c, rot, t) { front(c, rot, .1, function () { rr(c, -10.4, -75.4, 20.8, 23.8, 2.4, '#0d1526', null); clipRect(c, -10, -75, 20, 23, function () { var k = Math.floor(t * 2) % 2, o = Math.sin(t * 1.4) * 2.4, x = Math.sin(t * 2.1) * 6, p = (t * 1.6) % 1; [-6, 0, 6].forEach(function (i) { invader(c, i + o, -73, .9, GLOW, k); invader(c, i + o, -67, .9, '#ff7ab0', 1 - k); }); poly(c, [[x - 3, -53], [x, -57], [x + 3, -53]], CYAN, null); line(c, [[x, -58 - p * 14], [x, -60 - p * 14]], '#fff', 1); poly(c, [[-10, -58], [-2, -76], [1, -76], [-7, -58]], 'rgba(255,255,250,.16)', null); }); }); };
  S.cactus_grave = function (c, rot) {
    shadow(c, 27); ell(c, 0, 1, 27, 12.6, '#d9b070', OUT, 1.6); ell(c, -4, -1.6, 19, 7.6, '#e8c88c', null); hatch(c, 14, 4, 3, 3, 4, '#9a7238'); ell(c, 19, 5, 3.4, 2.2, '#a39a88', OUT, 1); ell(c, -21, 3, 2.6, 1.8, '#b9b0a0', OUT, 1);
    flip(c, rot, function () {
      var G1 = '#4f9a48', G3 = '#2f6a34';
      function limb(p, wd) { path(c, p); fs(c, null, OUT, wd + 3); path(c, p); fs(c, null, G3, wd); path(c, p.map(function (q) { return [q[0] - wd * .12, q[1]]; })); fs(c, null, G1, wd * .7); path(c, p.map(function (q) { return [q[0] - wd * .26, q[1] - .6]; })); fs(c, null, '#8fd07a', wd * .12); }
      limb([[-8, -34], [-21, -36], [-22, -52]], 9); limb([[-4, -46], [11, -48], [12, -62]], 8); limb([[-6, -2], [-6, -78]], 17); [-10, -5.6, -1.4].forEach(function (x) { line(c, [[x, -82 + Math.abs(x + 6) * .5], [x, -4]], G3, .9); });
      [[-13, -66], [1, -60], [-13, -48], [1, -34], [-12, -26], [0, -18], [-12, -12], [-25, -48], [-18, -40], [9, -56], [15, -58]].forEach(function (p, i) { line(c, [[p[0], p[1]], [p[0] + (i % 2 ? 4 : -4), p[1] - 2]], '#f6f0d6', 1.2); });
      [[-10, -86], [-6, -89], [-2, -86]].forEach(function (p) { ell(c, p[0], p[1], 3.6, 3, '#e8568c', OUT, 1.1); }); ell(c, -6, -86, 1.8, 1.4, '#ffd84a', null); ell(c, 12, -67, 3, 2.4, '#e8568c', OUT, 1);
      poly(c, [[-9.6, -68], [-6, -69.4], [-6.600, -63], [-10, -63]], OUT, null); poly(c, [[-1.600, -69], [-4.6, -69.4], [-4.400, -63], [-1, -63]], OUT, null); line(c, [[-9.6, -56], [-7, -58], [-5, -56], [-3, -58], [-1, -56]], OUT, 1.6);
      // grave marker with the hat of the last guest
      c.save(); c.translate(15, 2); c.rotate(.1); plank(c, 0, 4, 0, -30, 6, '#a5784a', 4); plank(c, -11, -20, 11, -20, 7.4, '#bd8a55', 6); text(c, 'RIP', 0, -19.6, 6, '#3a1c0c'); ell(c, 0, -30.6, 12, 4, '#6b3a1c', OUT, 1.3); c.beginPath(); c.moveTo(-6.4, -31); c.quadraticCurveTo(-7, -41, -3, -40); c.quadraticCurveTo(0, -37.6, 3, -40); c.quadraticCurveTo(7, -41, 6.4, -31); c.closePath(); fs(c, '#8a4f28', OUT, 1.3); line(c, [[-6, -32.6], [6, -32.6]], '#c22f2b', 2); c.restore();
      skull(c, 0, 6, .62);
    });
  };
  S.steer_skull = function (c, rot) {
    shadow(c, 24); cyl(c, 0, 1, 20, 18, 5, '#a39a88', '#bdb4a2'); [[-12, 0], [11, 1], [0, 6]].forEach(function (p) { ell(c, p[0], p[1] - 3, 5, 3.4, '#8f8778', OUT, 1); }); cyl(c, 0, -4, 10, 9.4, 48, '#8a4f28', '#c98a4c');
    [[-12, '#c8402f'], [-20, '#e3b64a'], [-28, '#36918e'], [-36, '#c8402f']].forEach(function (b) { c.beginPath(); c.ellipse(0, b[0], 9.8, 4.6, 0, 0, Math.PI); fs(c, null, OUT, 5.4); fs(c, null, b[1], 3.4); }); [-6, -2, 2, 6].forEach(function (x, i) { line(c, [[x, -21 + Math.abs(x) * -.3], [x + 2, -17 - Math.abs(x) * .3]], OUT, .9); });
    flip(c, rot, function () {
      [[-10, -44, -18, -28, '#e8e0cc', '#c8402f'], [10, -44, 17, -26, '#e8e0cc', '#36918e'], [-6, -42, -10, -22, '#d8cfb8', '#e3b64a']].forEach(function (f) { line(c, [[f[0], f[1]], [f[2], f[3]]], OUT, 6); line(c, [[f[0], f[1]], [f[2], f[3]]], f[4], 3.6); line(c, [[f[0] + (f[2] - f[0]) * .7, f[1] + (f[3] - f[1]) * .7], [f[2], f[3]]], f[5], 3.6); });
      [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(s * 8, -76); c.bezierCurveTo(s * 24, -72, s * 38, -78, s * 37, -98); c.bezierCurveTo(s * 32, -88, s * 22, -85, s * 8, -86); c.closePath(); fs(c, s > 0 ? '#cfc29c' : '#efe4c4', OUT, 1.5); c.beginPath(); c.moveTo(s * 37, -98); c.quadraticCurveTo(s * 37.4, -90, s * 34.6, -85.6); c.quadraticCurveTo(s * 34, -90, s * 34.4, -92); c.closePath(); fs(c, '#4a3a2c', OUT, 1); [12, 16].forEach(function (x) { line(c, [[s * x, -85], [s * x, -76]], '#8f8362', 1); }); });
      c.beginPath(); c.moveTo(-12, -84); c.quadraticCurveTo(0, -92, 12, -84); c.quadraticCurveTo(15, -74, 9, -66); c.lineTo(7, -50); c.quadraticCurveTo(0, -44, -7, -50); c.lineTo(-9, -66); c.quadraticCurveTo(-15, -74, -12, -84); c.closePath(); fs(c, BONE, OUT, 1.6); c.save(); c.clip(); poly(c, [[6, -94], [16, -94], [16, -44], [1, -44], [4, -62]], '#c2b48c', null); c.restore();
      [-1, 1].forEach(function (s) { c.save(); c.translate(s * 7, -73); c.rotate(s * .35); ell(c, 0, 0, 3.6, 4.6, OUT, null); ell(c, 0, .4, 1.4, 1.8, '#e8401c', null); c.restore(); poly(c, [[s * 1.4, -57], [s * 4.4, -58], [s * 3.4, -51]], OUT, null); }); line(c, [[4, -87], [5.4, -83], [3.6, -80.6], [5.4, -78]], OUT, 1); line(c, [[-7, -83], [-3, -86]], '#fff', 1.6); poly(c, [[0, -82], [2.600, -77.6], [0, -73], [-2.6, -77.6]], '#c8402f', OUT, .9);
    });
  };
  S.ship_wheel = function (c, rot) {
    sqShadow(c, .34); box(c, -.3, -.3, .3, .3, 0, 7, '#6e563c'); box(c, -.17, -.17, .17, .17, 7, 34, '#927450'); faceY(c, .17, function () { grain(c, -8, -32, 16, 24, 3, '#4c3722', 5); skull(c, 0, -20, .5, GOLD); }); faceX(c, .17, function () { grain(c, -8, -32, 16, 24, 3, '#4c3722', 8); }); box(c, -.22, -.22, .22, .22, 33, 38, '#a88a63');
    plane(c, rot, .04, function () {
      var y = -64, i, a; for (i = 0; i < 8; i++) { a = i * Math.PI / 4 + .2; rod(c, [[Math.cos(a) * 5, y + Math.sin(a) * 5], [Math.cos(a) * 28, y + Math.sin(a) * 28]], '#a5683a', 3.2); rod(c, [[Math.cos(a) * 23, y + Math.sin(a) * 23], [Math.cos(a) * 29, y + Math.sin(a) * 29]], '#7d4826', 5); }
      ell(c, 0, y, 19, 19, null, OUT, 8.6); ell(c, 0, y, 19, 19, null, '#8a5230', 6); ell(c, -.6, y - .8, 20.6, 20.6, null, '#c98a55', 1); ell(c, 0, y, 16.4, 16.4, null, GOLD, 1.1); for (i = 0; i < 8; i++) { a = i * Math.PI / 4 + .6; stud(c, Math.cos(a) * 19, y + Math.sin(a) * 19, 1.3, GOLD); }
      ell(c, 0, y, 8, 8, GOLD, OUT, 1.4); if (rot < 2) skull(c, 0, y, .66); else stud(c, 0, y, 3, '#8a5f18');
      // weed that came up with it
      c.beginPath(); c.moveTo(-15, y - 13); c.quadraticCurveTo(-22, y - 2, -17, y + 10); c.quadraticCurveTo(-14, y + 18, -18, y + 25); fs(c, null, OUT, 5); fs(c, null, '#4c8a4a', 3); [[-19, y + 2], [-16, y + 14]].forEach(function (p) { ell(c, p[0], p[1], 2.6, 1.6, '#6fb05a', OUT, .8); });
    });
  };
  S.tesla_coil = function (c) {
    shadow(c, 27); prism(c, oct(.9), 0, 9, '#4b565e'); prism(c, oct(.74), 9, 14, BRASS); faceY(c, .39, function () { rr(c, -7, -7.6, 14, 5.6, 1, '#f0cc4a', OUT, .9); [-4, 0, 4].forEach(function (x) { line(c, [[x + 1.4, -7.2], [x - 1.4, -2.4]], OUT, 1.6); }); }); faceX(c, .39, function () { ell(c, 0, -5, 2.8, 2.8, '#fbfaf2', OUT, 1); line(c, [[0, -5], [1.6, -6.4]], '#c22f2b', 1); });
    cyl(c, 0, -13, 15, 9, 60, '#b8642a', '#d8864a'); for (var y = 0; y < 13; y++) { var r = 14.7 - y * .42, k = -16 - y * 4.4; c.beginPath(); c.ellipse(0, k, r, r / 2, 0, .02, Math.PI - .02); fs(c, null, OUT, 1.1); c.beginPath(); c.ellipse(0, k - 1.5, r - .6, r / 2, 0, 1.4, 2.6); fs(c, null, '#ffc890', 1); }
    cyl(c, 0, -73, 5, 5, 7, '#33302d'); ell(c, 0, -86, 23, 10.4, '#aebac0', OUT, 1.8); c.save(); c.beginPath(); c.ellipse(0, -86, 23, 10.4, 0, 0, TAU); c.clip(); c.beginPath(); c.ellipse(-3, -91, 25, 10, 0, 0, TAU); c.rect(-30, -110, 60, 60); fs(c, null, null); ell(c, 6, -80, 24, 7, '#76848c', null); ell(c, -4, -90, 17, 4.6, '#dfe8eb', null); c.restore(); ell(c, 0, -86, 23, 10.4, null, OUT, 1.6); ell(c, 0, -89, 9, 3.6, '#87939b', OUT, 1); ell(c, 0, -97, 6.4, 6.4, '#9fe9ff', OUT, 1.4); ell(c, -2, -99.4, 2, 1.6, '#fff', null);
    [[-20, -92, -31, -101, -27, -106, -36, -114], [19, -91, 27, -97, 25, -103, 35, -107]].forEach(function (b) { var p = [[b[0], b[1]], [b[2], b[3]], [b[4], b[5]], [b[6], b[7]]]; line(c, p, OUT, 4); line(c, p, '#9fe9ff', 2.2); });
  };
  D.tesla_coil = function (c, rot, t) {
    var k = Math.floor(t * 9), r = rng(k * 31 + 5), i, j; c.save(); c.globalAlpha = .25 + .2 * Math.sin(t * 13); ell(c, 0, -97, 12, 12, '#bff4ff', null); c.restore();
    for (i = 0; i < 2; i++) { if (r() < .3) continue; var a = -Math.PI * (.08 + r() * .84), x = Math.cos(a) * 22, y = -88 + Math.sin(a) * 9, p = [[x, y]]; for (j = 0; j < 4; j++) { x += Math.cos(a) * 6 + (r() - .5) * 8; y += Math.sin(a) * 6 + (r() - .5) * 6; p.push([x, y]); } line(c, p, 'rgba(60,150,220,.75)', 3.6); line(c, p, '#eafcff', 1.4); }
  };
  S.brain_vat = function (c, rot) {
    shadow(c, 29); cyl(c, 0, 1, 28, 26, 7, '#4b565e'); cyl(c, 0, -5, 25, 25, 15, LAB); [-8, -17].forEach(function (y) { c.beginPath(); c.ellipse(0, y, 25, 12.5, 0, .03, Math.PI - .03); fs(c, null, OUT, 1.2); });
    faceY(c, .36, function () { rr(c, -9, -16, 18, 10, 1.4, '#143024', OUT, 1.1); line(c, [[-7, -11], [-4, -11], [-2.4, -14], [0, -8], [2, -11], [7, -11]], GLOW, 1.2); }); faceX(c, .36, function () { ell(c, -4, -11, 3.6, 3.6, '#fbfaf2', OUT, 1); line(c, [[-4, -11], [-2, -13]], '#c22f2b', 1.1); [['#c22f2b', 4], ['#f0b52e', 9]].forEach(function (b) { ell(c, b[1], -11, 1.9, 1.9, b[0], OUT, .9); }); });
    c.beginPath(); c.moveTo(-22, -20); c.lineTo(-22, -66); c.bezierCurveTo(-22, -92, 22, -92, 22, -66); c.lineTo(22, -20); c.ellipse(0, -20, 22, 11, 0, 0, Math.PI); c.closePath(); fs(c, '#9fe07a', OUT, 1.5); c.save(); c.clip(); poly(c, [[10, -96], [24, -96], [24, 0], [6, 0]], '#66b24e', null); c.fillStyle = '#e2f7d8'; c.fillRect(-24, -96, 48, 24); ell(c, 0, -71, 21.4, 7, '#c8f5a8', '#3d7a2c', 1); ell(c, 0, -20, 21, 10, '#6fbf52', '#3d7a2c', 1); c.restore();
    flip(c, rot, function () {
      c.beginPath(); c.moveTo(1, -40); c.quadraticCurveTo(5, -32, 0, -26); c.quadraticCurveTo(-3, -22, 1, -16); fs(c, null, OUT, 6); fs(c, null, '#e8a0ac', 3.8); [-34, -29, -24].forEach(function (y) { line(c, [[-1, y], [4, y - 1]], '#8c3f58', 1); }); [[-9, -40, -13, -26], [10, -40, 13, -28]].forEach(function (l) { line(c, [[l[0], l[1]], [l[2], l[3]]], OUT, 2.6); line(c, [[l[0], l[1]], [l[2], l[3]]], '#e8a0ac', 1.2); });
      brain(c, 0, -52, 1.12, '#ea93a2'); [-1, 1].forEach(function (s) { eye(c, s * 6.4 + 1, -46, 5, '#36918e'); }); line(c, [[-10, -53], [-3, -50.4]], OUT, 2); line(c, [[12, -53], [5, -50.4]], OUT, 2);
    });
    poly(c, [[-19, -26], [-19, -68], [-13, -76], [-13, -21]], 'rgba(255,255,255,.42)', null); poly(c, [[-10.6, -20], [-10.6, -78], [-8.6, -79], [-8.6, -19]], 'rgba(255,255,255,.34)', null); cyl(c, 0, -80, 13, 11, 6, '#6f7c84'); ell(c, 0, -87, 4.6, 4, '#c22f2b', OUT, 1.2); ell(c, -1.2, -88.4, 1.3, 1, '#ffc3b4', null); c.beginPath(); c.moveTo(11, -83); c.bezierCurveTo(32, -86, 31, -50, 25, -14); fs(c, null, OUT, 5); fs(c, null, '#e2872a', 3);
  };
  D.brain_vat = function (c, rot, t) { for (var i = 0; i < 5; i++) { var p = (t * .4 + i / 5) % 1; ell(c, (i % 2 ? 1 : -1) * (15 + i % 3 * 1.6), -24 - p * 46, 1.5 + i % 2 * .7, 1.5 + i % 2 * .7, null, '#f0ffe4', 1); } bubbles(c, 0, -71, 14, t, '#e6fbd6', 3); if (Math.sin(t * 4) > 0) ell(c, 0, -87, 4, 3.4, '#ff7a5a', null); };

  /* ---------- castle and steam sets ---------- */
  var COPPER = '#c8703a', WAL = '#5a3222';
  function crest(c, x, y, s) { // quartered shield with a skull
    function p() { c.beginPath(); c.moveTo(-9, -10); c.quadraticCurveTo(0, -7.6, 9, -10); c.quadraticCurveTo(10, 5, 0, 12); c.quadraticCurveTo(-10, 5, -9, -10); c.closePath(); }
    c.save(); c.translate(x, y); c.scale(s, s); p(); fs(c, '#9c2430', null); c.save(); c.clip(); c.fillStyle = '#e3b64a'; c.fillRect(0, -12, 12, 12); c.fillRect(-12, 0, 12, 14); c.restore(); p(); fs(c, null, OUT, 3.6); p(); fs(c, null, '#c6c9c4', 1.7); skull(c, 0, -.6, .56); c.restore();
  }
  function cog(c, x, y, r, n, col, a) {
    c.beginPath(); for (var i = 0; i < n * 4; i++) { var q = a + (i - .5) / (n * 4) * TAU, k = i % 4 < 2 ? r : r * .8; c.lineTo(x + Math.cos(q) * k, y + Math.sin(q) * k); } c.closePath(); fs(c, col, OUT, 1.1); ell(c, x, y, r * .56, r * .56, shade(col, .3), OUT, .8);
    for (i = 0; i < 4; i++) { var b = a + i * TAU / 4; line(c, [[x, y], [x + Math.cos(b) * r * .54, y + Math.sin(b) * r * .54]], shade(col, -.5), 1.2); } ell(c, x, y, r * .2, r * .2, OUT, null);
  }
  function dial(c, x, y, r, a) { ell(c, x, y, r, r, '#e0ab3a', OUT, 1.1); ell(c, x, y, r * .72, r * .72, '#fbfaf2', OUT, .8); line(c, [[x, y], [x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .55]], '#c22f2b', 1.2); }
  function puff(c, x, y, r, a) { c.save(); c.globalAlpha = a; ell(c, x, y, r, r * .85, '#f4f0e6', '#8f8a80', 1); ell(c, x - r * .3, y - r * .3, r * .4, r * .3, '#fff', null); c.restore(); }
  S.table_castle = function (c) {
    sqShadow(c, .42); box(c, -.36, -.36, .36, .36, 0, 5, '#5f3a1f'); corners(.25, function (x, y) { box(c, x - .1, y - .1, x + .1, y + .1, 4, 28, OAK); }); [faceY, faceX].forEach(function (f) { f(c, .35, function () { [-12, 12].forEach(function (x) { line(c, [[x - 4.6, -12], [x + 4.6, -12]], OUT, 4.4); line(c, [[x - 4.6, -12], [x + 4.6, -12]], '#77736b', 2.4); }); }); });
    planks(c, .46, 27, 34, 4, ['#a56a3a', '#97602f', '#b07544', '#8f5a2e'], 4);
    [faceY, faceX].forEach(function (f) { f(c, .46, function () { [-15, 15].forEach(function (x) { rr(c, x - 3, -34, 6, 7, .4, IRON, OUT, 1); stud(c, x, -30.6, 1.2, '#aeb4b6'); }); }); });
    flat(c, 34, function () { [-15, 15].forEach(function (k) { rr(c, k - 3, -22, 6, 44, .3, IRON, OUT, 1); line(c, [[k - 1.6, -20.6], [k - 1.6, 20.6]], '#85817a', .9); [-18, 0, 18].forEach(function (y) { stud(c, k, y, 1.4, '#aeb4b6'); }); }); });
    c.save(); c.translate(0, -34); c.scale(1.25, .7); crest(c, 0, 0, 1.15); c.restore();
  };
  S.counter_castle = function (c, rot) {
    function stones(c, sd) { [-29, -21, -13].forEach(function (y) { line(c, [[-20, y], [20, y]], '#5d5b56', 1); }); [[-9, -37, -29], [8, -37, -29], [0, -29, -21], [14, -29, -21], [-13, -29, -21], [-7, -21, -13], [10, -21, -13], [1, -13, -5], [-14, -13, -5]].forEach(function (l, i) { line(c, [[l[0], l[1]], [l[0], l[2]]], '#5d5b56', 1); if ((i + sd) % 2) line(c, [[l[0] + 2, l[1] + 2], [l[0] + 6, l[1] + 2]], 'rgba(255,253,240,.55)', 1); }); }
    sqShadow(c, .46); box(c, -.45, -.45, .45, .45, 0, 5, '#77756f'); box(c, -.42, -.42, .42, .42, 5, 37, STONE); planks(c, .47, 36, 42, 4, ['#a56a3a', '#97602f', '#b07544', '#8f5a2e'], 7);
    front(c, rot, .42, function () { stones(c, 0); poly(c, [[-11, -36], [11, -36], [11, -9], [5.5, -13.6], [0, -7], [-5.5, -13.6], [-11, -9]], '#9c2430', OUT, 1.4); poly(c, [[5, -36], [11, -36], [11, -9], [5.5, -13.6]], '#741824', null); line(c, [[-9, -35], [-9, -12.6], [-5.5, -15.8], [0, -9.6], [5.5, -15.8], [9, -12.6], [9, -35]], GOLD, 1.2); skull(c, 0, -24, .8, '#f0dca0'); });
    back(c, rot, .42, function () { stones(c, 1); rr(c, -13, -32, 26, 24, .8, '#2a1a10', OUT, 1.4); rr(c, -13, -21, 26, 2.6, .2, OAK, OUT, .9); [-7, 0, 7].forEach(function (x, i) { rr(c, x - 2.6, -28, 5.2, 7, 1, ['#d8a23a', '#aeb4b6', '#d8a23a'][i], OUT, .9); }); ell(c, -5, -11.6, 5, 3.6, '#c98a4c', OUT, 1); ell(c, 6, -11.6, 5, 3.6, '#e0ab3a', OUT, 1); });
    side(c, rot, .42, function () { stones(c, 1); crest(c, 0, -21, 1); });
    faceY(c, .47, function () { [-17, 17].forEach(function (x) { rr(c, x - 2.6, -42, 5.2, 6, .4, IRON, OUT, .9); }); }); faceX(c, .47, function () { [-17, 17].forEach(function (x) { rr(c, x - 2.6, -42, 5.2, 6, .4, IRON, OUT, .9); }); });
  };
  S.knight_armor = function (c, rot) {
    var A = '#a9b2b8', A2 = '#6f7a82', HI = '#eef3f4'; shadow(c, 25); prism(c, oct(.8), 0, 8, '#77756f'); prism(c, oct(.66), 8, 12, STONE);
    function plate(p, dk) { c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); c.closePath(); fs(c, dk ? A2 : A, OUT, 1.5); }
    flip(c, rot, function () {
      var bk = rot > 1;
      rod(c, [[20, -10], [20, -108]], '#8a5630', 3.2);
      c.beginPath(); c.moveTo(21.6, -101); c.quadraticCurveTo(30, -103, 34, -109); c.quadraticCurveTo(38, -95, 32, -82); c.quadraticCurveTo(29, -88, 21.6, -89); c.closePath(); fs(c, '#c6ced2', OUT, 1.5); line(c, [[34, -106], [35.4, -95], [32, -85]], '#fff', 1.3); poly(c, [[18.4, -99], [10, -95], [18.4, -91]], A, OUT, 1.3); poly(c, [[17, -107], [20, -121], [23, -107]], '#dfe6e8', OUT, 1.4); stud(c, 20, -95, 1.8, GOLD);
      [-1, 1].forEach(function (s) { plate([[s * 2, -46], [s * 12, -46], [s * 11, -30], [s * 3, -30]], s > 0); plate([[s * 3.4, -30], [s * 11, -30], [s * 10, -15], [s * 4, -15]], s > 0); ell(c, s * 7, -30, 4.8, 4, s > 0 ? '#8b959c' : '#c6ced2', OUT, 1.3); c.beginPath(); c.moveTo(s * 2, -11); c.lineTo(s * 3, -17); c.lineTo(s * 10, -17); c.quadraticCurveTo(s * 16, -13, s * 15, -10); c.closePath(); fs(c, s > 0 ? A2 : A, OUT, 1.4); line(c, [[s * 7 - 2, -26], [s * 7 - 2, -19]], HI, 1.2); });
      plate([[-13, -54], [13, -54], [15, -41], [0, -36], [-15, -41]]); line(c, [[-14, -47], [0, -43], [14, -47]], OUT, 1.1); poly(c, [[-4, -52], [4, -52], [4, -35], [0, -30], [-4, -35]], '#9c2430', OUT, 1.2);
      c.beginPath(); c.moveTo(-14, -76); c.quadraticCurveTo(0, -82, 14, -76); c.quadraticCurveTo(17, -64, 11, -53); c.lineTo(-11, -53); c.quadraticCurveTo(-17, -64, -14, -76); c.closePath(); fs(c, A, OUT, 1.6); c.save(); c.clip(); poly(c, [[5, -84], [20, -84], [20, -50], [2, -50], [7, -64]], A2, null); line(c, [[-10, -74], [-11, -64], [-8, -56]], HI, 2.2); c.restore(); if (!bk) crest(c, 0, -65, .72); else line(c, [[0, -78], [0, -54]], OUT, 1.1); rr(c, -11.6, -55.4, 23.2, 4, 1, '#5a3222', OUT, 1.1); rr(c, -2.6, -56, 5.2, 5, .8, GOLD, OUT, .9);
      rod(c, [[-15, -72], [-20, -59], [-15, -47]], A, 6); ell(c, -14.4, -45, 4, 4.2, '#8b959c', OUT, 1.3); rod(c, [[15, -72], [21, -63], [20, -56]], '#8b959c', 6); ell(c, 20, -54, 4.4, 4.2, A, OUT, 1.3); [-55.6, -53.4].forEach(function (y) { line(c, [[17.4, y], [22, y]], OUT, .8); });
      [-1, 1].forEach(function (s) { ell(c, s * 15, -75, 7.2, 6.2, s > 0 ? '#8b959c' : '#c6ced2', OUT, 1.5); c.beginPath(); c.ellipse(s * 15, -73, 5.6, 3.6, 0, .2, Math.PI - .2); fs(c, null, OUT, .9); });
      // plume, then the helm
      c.beginPath(); c.moveTo(-1, -99); c.bezierCurveTo(-2, -116, -20, -116, -23, -100); c.bezierCurveTo(-18, -104, -15, -99, -17, -92); c.quadraticCurveTo(-10, -98, -4, -96); c.closePath(); fs(c, '#c22f3a', OUT, 1.5); line(c, [[-6, -106], [-13, -107.4], [-18, -103]], '#f08a80', 1.3);
      rr(c, -8, -82, 16, 5, 1.6, A2, OUT, 1.3); c.beginPath(); c.moveTo(-11, -84); c.lineTo(-11.6, -94); c.bezierCurveTo(-11, -106, 11, -106, 11.6, -94); c.lineTo(11, -84); c.lineTo(0, -77.6); c.closePath(); fs(c, A, OUT, 1.6); c.save(); c.clip(); poly(c, [[4, -106], [14, -106], [14, -76], [1, -76], [6, -90]], A2, null); c.restore();
      if (!bk) { poly(c, [[-10.4, -95], [0, -92], [10.4, -95], [10, -89.4], [0, -87], [-10, -89.4]], '#17130f', OUT, 1); [-1, 1].forEach(function (s) { ell(c, s * 4.8, -91.4, 2.4, 1.8, '#7be04a', null); ell(c, s * 4.8, -91.7, 1, .8, '#f2ffd8', null); }); [-3, 0, 3].forEach(function (x) { line(c, [[x, -85], [x, -81.6]], OUT, 1.1); }); }
      line(c, [[0, -101.6], [0, bk ? -80 : -93]], GOLD, 1.5); line(c, [[-8, -97.4], [-5, -100.6]], HI, 1.6);
    });
  };
  S.sword_stone = function (c, rot) {
    shadow(c, 29); ell(c, 0, 1, 29, 14, '#77756f', OUT, 1.7); ell(c, -2, -2.6, 25, 11, '#a3a096', null); [[-22, 3, 6], [20, 5, 5.4], [6, 10, 5]].forEach(function (p) { ell(c, p[0], p[1], p[2], p[2] * .66, '#8b887e', OUT, 1.2); ell(c, p[0] - 1.4, p[1] - 1.2, p[2] * .4, p[2] * .2, '#d3d0c4', null); });
    flip(c, rot, function () {
      var bk = rot > 1;
      if (!bk) { rr(c, -13, -20, 26, 20, 4, '#d6cba8', OUT, 1.6); [-8, -3, 3, 8].forEach(function (x) { line(c, [[x, -13], [x, -1.4]], OUT, 1.2); }); }
      c.beginPath(); c.moveTo(-18, -14); c.bezierCurveTo(-31, -22, -29, -56, 0, -56); c.bezierCurveTo(29, -56, 31, -22, 18, -14); c.quadraticCurveTo(0, bk ? 2 : -8, -18, -14); c.closePath(); fs(c, BONE, OUT, 1.8); c.save(); c.clip(); c.beginPath(); c.moveTo(12, -58); c.quadraticCurveTo(22, -34, 6, -6); c.lineTo(34, -6); c.lineTo(34, -58); c.closePath(); fs(c, '#c2b48c', null); ell(c, -13, -46, 7, 3.4, '#fffdf2', null); c.restore();
      if (!bk) { [-1, 1].forEach(function (s) { ell(c, s * 11, -30, 7.2, 8, OUT, null); ell(c, s * 11 + 1, -28, 5, 5.4, '#3a2418', null); }); poly(c, [[0, -24], [-3.6, -16.6], [0, -18], [3.6, -16.6]], OUT, null); line(c, [[-19, -40], [-5, -37]], '#8f8362', 1.4); line(c, [[19, -40], [5, -37]], '#8f8362', 1.4); }
      else { c.beginPath(); c.moveTo(-16, -20); c.quadraticCurveTo(-4, -26, 0, -20); c.quadraticCurveTo(8, -27, 17, -21); fs(c, null, '#8f8362', 1.3); }
      line(c, [[1, -53], [-4, -47], [0, -44], [-3, -39]], OUT, 1.5); line(c, [[5, -53], [10, -48], [9, -44]], OUT, 1.3);
      c.save(); c.translate(3, -50); c.rotate(.12); poly(c, [[-4, 1], [-4, -34], [4, -34], [4, 1], [0, 3]], '#dfe6e8', OUT, 1.6); poly(c, [[0, 2], [0, -34], [4, -34], [4, 1]], '#9aa6ae', null); line(c, [[-2, -31], [-2, -4]], '#fff', 1.2); rod(c, [[-13, -36], [13, -36]], GOLD, 4.6); [-13, 13].forEach(function (x) { stud(c, x, -36, 3, '#f0cc6a'); }); rod(c, [[0, -39], [0, -50]], '#7a2a2a', 4.4); [-42, -45.4, -48.6].forEach(function (y) { line(c, [[-2.4, y], [2.4, y - 1.2]], GOLD, .9); }); ell(c, 0, -54, 4.4, 4.4, '#c22f3a', OUT, 1.5); ell(c, -1.3, -55.6, 1.4, 1.1, '#ffd0c8', null); ell(c, 0, -36, 2.4, 2.4, '#c22f3a', OUT, .9); c.restore();
    });
  };
  function works(c, t) { // the turning gears under the glass
    flat(c, 34, function () { rr(c, -17.4, -17.4, 34.8, 34.8, 2, '#2a1a12', OUT, 1.1); clipRect(c, -17, -17, 34, 34, function () { cog(c, -5, -5, 10.6, 10, '#e0ab3a', t * .5); cog(c, 9.4, 4.6, 7.4, 7, COPPER, -t * .72 + .2); cog(c, -6.6, 11.6, 6.6, 6, '#aeb4b6', -t * .84); cog(c, 11, -11, 6, 6, '#8b959c', t * .9); poly(c, [[-17, 2], [2, -17], [8, -17], [-17, 8]], 'rgba(255,255,255,.34)', null); poly(c, [[-6, 17], [17, -6], [17, -3], [-3, 17]], 'rgba(255,255,255,.24)', null); }); });
  }
  S.table_steam = function (c) {
    sqShadow(c, .36); prism(c, oct(.62), 0, 5, WAL); cyl(c, 0, -5, 8, 6, 22, COPPER); [-10, -21].forEach(function (y) { c.beginPath(); c.ellipse(0, y, 7.4, 3.7, 0, .05, Math.PI - .05); fs(c, null, OUT, 4); fs(c, null, '#e0ab3a', 2.4); }); [[-.27, .27], [.27, -.27], [.27, .27]].forEach(function (p) { var q = P(p[0], p[1]); rod(c, [[q[0] * .9, q[1] * .9 - 3], [q[0], q[1] - 14], [q[0], q[1] - 28]], '#b8772e', 3.2); });
    box(c, -.4, -.4, .4, .4, 25, 28, WAL); box(c, -.45, -.45, .45, .45, 28, 34, '#d09a3a'); [faceY, faceX].forEach(function (f) { f(c, .45, function () { [-18, -9, 0, 9, 18].forEach(function (x) { stud(c, x, -31, 1.3, '#f6dc8a'); }); }); }); works(c, .6);
  };
  D.table_steam = function (c, rot, t) { works(c, t + .6); };
  S.counter_steam = function (c, rot) {
    sqShadow(c, .46); box(c, -.45, -.45, .45, .45, 0, 6, '#b8772e'); box(c, -.42, -.42, .42, .42, 6, 37, WAL); box(c, -.47, -.47, .47, .47, 36, 42, '#7a4630');
    [faceY, faceX].forEach(function (f) { f(c, .47, function () { line(c, [[-22, -37.4], [22, -37.4]], '#e0ab3a', 2); }); });
    front(c, rot, .42, function () { panel(c, -18, -33, 36, 24, '#6f3f2a'); rod(c, [[-15, -8], [-15, -27], [15, -27], [15, -8]], COPPER, 3.6); [[-15, -27], [15, -27], [-15, -13], [15, -13]].forEach(function (p) { stud(c, p[0], p[1], 2.8, '#e0ab3a'); }); dial(c, 0, -20, 7.4, -.8); ell(c, -9.4, -13, 2.6, 2.6, '#c22f2b', OUT, 1); ell(c, 9.4, -13, 2.6, 2.6, '#7be04a', OUT, 1); });
    back(c, rot, .42, function () { panel(c, -18, -33, 17, 24, '#6f3f2a'); panel(c, 1, -33, 17, 24, '#6f3f2a'); ell(c, -4, -21, 1.8, 1.8, '#e0ab3a', OUT, .9); ell(c, 4, -21, 1.8, 1.8, '#e0ab3a', OUT, .9); cog(c, -11, -21, 4.6, 8, '#b8772e', .2); cog(c, 11, -21, 4.6, 8, '#b8772e', .2); });
    side(c, rot, .42, function () { panel(c, -17, -33, 34, 24, '#6f3f2a'); cog(c, -4, -21.4, 9.4, 10, '#e0ab3a', .1); cog(c, 9.4, -15.6, 5.4, 7, COPPER, .3); [[-14.6, -30.6], [14.6, -30.6], [-14.6, -11.400], [14.6, -30.6]].forEach(function (p) { stud(c, p[0], p[1], 1.1, '#f0cc6a'); }); });
    flat(c, 42, function () { rr(c, -20, -20, 40, 40, 1.6, null, '#e0ab3a', 1.7); grain(c, -17, -17, 34, 34, 6, '#4c2818', 8); [[-20, -20], [20, -20], [-20, 20], [20, 20]].forEach(function (p) { stud(c, p[0], p[1], 1.8, '#f0cc6a'); }); poly(c, [[-18, 2], [2, -18], [8, -18], [-18, 8]], 'rgba(255,240,215,.3)', null); });
  };
  S.phonograph = function (c, rot) {
    sqShadow(c, .36); box(c, -.34, -.34, .34, .34, 0, 5, '#3f2216'); box(c, -.3, -.3, .3, .3, 5, 38, '#7a4630');
    front(c, rot, .3, function () { panel(c, -11.6, -34, 23.2, 25, '#5a3222'); c.save(); rr(c, -9, -31.4, 18, 19.6, 1, '#24120c', OUT, 1); c.clip(); [-6, -2, 2, 6].forEach(function (x) { line(c, [[x, -32], [x, -11]], '#b8772e', 1.5); }); c.restore(); skull(c, 0, -21.6, .72, '#e8cf8a'); });
    side(c, rot, .3, function () { panel(c, -11.6, -34, 23.2, 25, '#6a3a26'); cog(c, 0, -22, 6, 8, '#b8772e', .2); }); back(c, rot, .3, function () { slats(c, -12, -34, 24, 25, 4, '#4a2618'); });
    box(c, -.36, -.36, .36, .36, 38, 43, '#8f5638'); ell(c, 0, -44, 16, 8, '#4a4038', OUT, 1.2); ell(c, 0, -46, 14.4, 7.2, '#23201d', OUT, 1.2); [11, 8].forEach(function (r) { ell(c, 0, -46, r, r / 2, null, '#5a554e', .7); }); ell(c, 0, -46, 4.4, 2.2, '#c22f2b', OUT, .8);
    flip(c, rot, function () {
      var bk = rot > 1; rod(c, [[-14, -45], [-15, -58], [-6, -63]], '#e0ab3a', 4); rod(c, [[-14, -55], [-5, -48]], '#aeb4b6', 2);
      if (bk) { c.beginPath(); c.moveTo(-9, -60); c.quadraticCurveTo(-1, -70, -9, -96); c.lineTo(27, -70); c.quadraticCurveTo(8, -66, -5, -57); c.closePath(); c.save(); c.translate(10, -84); c.rotate(.62); ell(c, 0, 0, 24, 15, '#a8741e', OUT, 1.8); c.restore(); c.beginPath(); c.moveTo(-9, -62); c.quadraticCurveTo(-4, -76, -11, -92); c.quadraticCurveTo(4, -90, 27, -68); c.quadraticCurveTo(8, -68, -4, -57); c.closePath(); fs(c, '#d09a3a', OUT, 1.6); line(c, [[-6, -64], [-2, -76], [-3, -86]], '#ffe9a8', 1.4); line(c, [[-3, -61], [10, -70], [16, -72]], '#8a5f18', 1.2); }
      else {
        c.beginPath(); c.moveTo(-10, -62); c.quadraticCurveTo(-13, -72, -13, -88); c.lineTo(24, -66); c.quadraticCurveTo(6, -62, -5, -57); c.closePath(); fs(c, '#b8812a', OUT, 1.6);
        c.save(); c.translate(7, -82); c.rotate(.5); var i, a; c.beginPath(); for (i = 0; i <= 48; i++) { a = i / 48 * TAU; var k = 1 + .07 * Math.abs(Math.sin(a * 4)); c.lineTo(Math.cos(a) * 24 * k, Math.sin(a) * 19 * k); } c.closePath(); fs(c, '#e8b544', OUT, 1.8); for (i = 0; i < 8; i++) { a = i / 8 * TAU; line(c, [[Math.cos(a) * 8, Math.sin(a) * 6], [Math.cos(a) * 23.4, Math.sin(a) * 18.4]], '#a8741e', 1.2); } c.beginPath(); c.ellipse(0, 0, 21, 16, 0, Math.PI * 1.05, Math.PI * 1.45); fs(c, null, '#fff2bc', 2.4); ell(c, 0, 1, 12, 9, '#a8741e', '#7a5014', 1); ell(c, 0, 1.6, 8, 6, '#2a170c', OUT, 1); c.restore();
      }
    });
  };
  D.phonograph = function (c, rot, t) {
    var a = t * 3; [0, Math.PI].forEach(function (o) { line(c, [[Math.cos(a + o) * 6, -46 + Math.sin(a + o) * 3], [Math.cos(a + o) * 12.6, -46 + Math.sin(a + o) * 6.3]], 'rgba(255,255,245,.55)', 1.3); });
    if (rot > 1) return; flip(c, rot, function () { for (var i = 0; i < 2; i++) { var p = (t * .35 + i / 2) % 1, x = 14 + p * 16 + Math.sin(p * 9 + i) * 3, y = -92 - p * 24; c.save(); c.globalAlpha = Math.min(1, p * 5, (1 - p) * 2.4); line(c, [[x + 2.6, y], [x + 2.6, y - 10], [x + 7, y - 8]], OUT, 1.9); ell(c, x, y, 3.2, 2.5, '#8d5ac8', OUT, 1); c.restore(); } });
  };
  function wheel(c, rot, t, still) { // flywheel, crank and piston on the front of the engine; still: no piston, the moving one is drawn on top
    plane(c, rot, .32, function () {
      var y = -26, a = t * 2.4, i, q, px = Math.cos(a) * 7, py = y + Math.sin(a) * 7, k = -56 + Math.sin(a) * 4;
      ell(c, 0, y, 13, 13, '#3a2418', null);
      for (i = 0; i < 6; i++) { q = a + i * TAU / 6; line(c, [[0, y], [Math.cos(q) * 14, y + Math.sin(q) * 14]], OUT, 3.6); line(c, [[0, y], [Math.cos(q) * 14, y + Math.sin(q) * 14]], '#c22f3a', 1.8); }
      ell(c, 0, y, 14.6, 14.6, null, OUT, 6.6); ell(c, 0, y, 14.6, 14.6, null, '#c22f3a', 4); ell(c, -.4, y - .4, 15.8, 15.8, null, '#f08a80', .8); stud(c, 0, y, 3.4, '#e0ab3a'); if (still) return; rod(c, [[px, py], [0, k]], '#c6ced2', 2.8); stud(c, px, py, 2.4, '#e0ab3a'); rr(c, -4.6, k - 4, 9.2, 5.4, 1, '#8b959c', OUT, 1.1);
    });
  }
  S.steam_engine = function (c, rot) {
    sqShadow(c, .42); box(c, -.4, -.4, .4, .4, 0, 7, '#4a4038'); [faceY, faceX].forEach(function (f) { f(c, .4, function () { [-14, 0, 14].forEach(function (x) { stud(c, x, -3.6, 1.2, '#e0ab3a'); }); }); });
    if (rot > 1) wheel(c, rot, .5);
    cyl(c, 0, -7, 18, 18, 52, COPPER); [-12, -32, -54].forEach(function (y) { c.beginPath(); c.ellipse(0, y, 18.2, 9, 0, 0, Math.PI); fs(c, null, OUT, 5); fs(c, null, '#e0ab3a', 3.2); [.35, .85, 1.57, 2.3, 2.8].forEach(function (a) { stud(c, Math.cos(a) * 18, y + Math.sin(a) * 9, 1, '#fff0b8'); }); });
    c.beginPath(); c.moveTo(-18, -59); c.bezierCurveTo(-17, -76, 17, -76, 18, -59); c.ellipse(0, -59, 18, 9, 0, 0, Math.PI); c.closePath(); fs(c, cel(c, -18, 18, '#e0ab3a'), OUT, 1.7); cyl(c, 0, -69, 5, 5, 18, '#4a4743'); cyl(c, 0, -86, 7, 8, 6, '#6a6660', '#23201d');
    (rot % 2 ? faceX : faceY)(c, .23, function () { rr(c, -6.4, -27, 12.8, 12, 3, '#33302d', OUT, 1.3); rr(c, -4.2, -24.6, 8.4, 7.4, 1.6, '#ff8a2a', OUT, .9); [-1.5, 1.5].forEach(function (x) { line(c, [[x, -24], [x, -18]], OUT, 1); }); dial(c, 0, -41, 5.2, -.6); });
    if (rot < 2) { plane(c, rot, .32, function () { rr(c, -6.4, -66, 12.8, 15, 2, '#d09a3a', OUT, 1.3); line(c, [[-4, -63.6], [-4, -54]], '#fff0b8', 1.2); }); wheel(c, rot, .5, true); }
  };
  D.steam_engine = function (c, rot, t) {
    if (rot < 2) wheel(c, rot, t); for (var i = 0; i < 3; i++) { var p = (t * .45 + i / 3) % 1; puff(c, Math.sin(p * 5 + i) * 4 + p * 6, -94 - p * 26, 3 + p * 6, Math.min(1, p * 6) * (1 - p) * .85); }
  };

  /* ---------- holiday bits ---------- */
  function heartP(c, x, y, a, b) { b = b || a; c.beginPath(); c.moveTo(x, y + b * .9); c.bezierCurveTo(x - a * .35, y + b * .5, x - a, y + b * .25, x - a, y - b * .3); c.bezierCurveTo(x - a, y - b * .95, x - a * .25, y - b, x, y - b * .45); c.bezierCurveTo(x + a * .25, y - b, x + a, y - b * .95, x + a, y - b * .3); c.bezierCurveTo(x + a, y + b * .25, x + a * .35, y + b * .5, x, y + b * .9); c.closePath(); }
  function cobweb(c, x, y, r, a, col) { c.save(); c.translate(x, y); c.rotate(a); [0, .39, .785, 1.18, 1.57].forEach(function (k) { line(c, [[0, 0], [Math.cos(k) * r, Math.sin(k) * r]], col, .8); }); [.35, .62, .9].forEach(function (q) { c.beginPath(); for (var i = 0; i < 5; i++) { var k = i * .3927, m = k - .196, u = r * q; if (i) c.quadraticCurveTo(Math.cos(m) * u * .86, Math.sin(m) * u * .86, Math.cos(k) * u, Math.sin(k) * u); else c.moveTo(u, 0); } fs(c, null, col, .8); }); c.restore(); }
  function fur(c, pts, r) { pts.forEach(function (p) { ell(c, p[0], p[1], r + 1.2, r + 1.2, OUT, null); }); pts.forEach(function (p) { ell(c, p[0], p[1], r, r, '#d9dde0', null); }); pts.forEach(function (p) { ell(c, p[0] - .5, p[1] - .6, r * .78, r * .74, '#fffdf6', null); }); }
  function cane(c, p, wd) { line(c, p, OUT, O(wd)); line(c, p, '#fbfaf2', wd); c.save(); c.setLineDash([wd * .7, wd * .8]); path(c, p); c.lineCap = 'butt'; c.strokeStyle = '#cc2b2b'; c.lineWidth = wd; c.stroke(); c.restore(); line(c, p.map(function (q) { return [q[0] - wd * .25, q[1]]; }), 'rgba(255,255,255,.7)', wd * .2); }
  function bow(c, x, y, s, col) { c.save(); c.translate(x, y); c.scale(s, s); [-1, 1].forEach(function (k) { poly(c, [[0, 0], [k * 8, 10], [k * 4.6, 9.400], [k * 3, 12]], shade(col, -.25), OUT, 1.2); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(k * 4, -8, k * 13, -8, k * 11, 0); c.bezierCurveTo(k * 12, 6, k * 4, 5, 0, 0); c.closePath(); fs(c, col, OUT, 1.3); ell(c, k * 7.4, -.6, 2.4, 1.6, shade(col, -.5), null); line(c, [[k * 3, -3.4], [k * 7, -4.8]], shade(col, .55), 1); }); rr(c, -2.6, -2.8, 5.2, 5.4, 1.6, shade(col, .15), OUT, 1.2); c.restore(); }
  function holly(c, x, y, s) { [-1, 1].forEach(function (k) { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + k * 2 * s, y - 4 * s, x + k * 4 * s, y - 2.600 * s); c.quadraticCurveTo(x + k * 6 * s, y - 4.4 * s, x + k * 9 * s, y - 1 * s); c.quadraticCurveTo(x + k * 6 * s, y, x + k * 5.6 * s, y + 2 * s); c.quadraticCurveTo(x + k * 3 * s, y + .6 * s, x, y); c.closePath(); fs(c, '#2f8a4a', OUT, 1); }); [[-1.4, .6], [1.4, .6], [0, -1.6]].forEach(function (p) { ell(c, x + p[0] * s, y + p[1] * s, 1.5 * s, 1.5 * s, '#d8322e', OUT, .8); }); }
  function jackFace(c, x, y, r, col, core, rim) { [col, core].forEach(function (q, i) { if (!q) return; c.save(); c.translate(x, y); c.scale(r, r); if (i) c.globalAlpha *= .85; var k = i ? .78 : 1;
    [-1, 1].forEach(function (s) { c.save(); c.translate(s * .4, -.2); c.scale(k, k); path(c, [[-s * .2, .12], [s * .24, .12], [s * .16, -.28]]); c.closePath(); c.fillStyle = q; c.fill(); if (!i && rim) { c.lineJoin = 'round'; c.strokeStyle = q; c.lineWidth = .13; c.stroke(); } c.restore(); }); c.save(); c.translate(0, .32); c.scale(i ? .9 : 1, k); path(c, [[-.62, -.12], [-.4, 0], [-.3, -.1], [-.18, .06], [0, .08], [.1, -.04], [.22, .06], [.36, 0], [.62, -.12], [.4, .26], [.24, .34], [.16, .22], [.02, .24], [-.04, .38], [-.3, .3]]); c.closePath(); c.fillStyle = q; c.fill(); if (!i && rim) { c.lineJoin = 'round'; c.strokeStyle = q; c.lineWidth = .13; c.stroke(); } c.restore(); c.restore(); }); }
  function pumpkin(c, x, y, r, stem) { var ry = r * .8; ell(c, x, y, r, ry, '#e87a1e', OUT, 1.8); c.save(); c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, TAU); c.clip(); ell(c, x - r * .18, y - r * .16, r, ry, '#f39a35', null); c.beginPath(); c.rect(x - r, y - r, r * 2, r * 2); c.ellipse(x - r * .1, y - r * .1, r * .98, ry * .98, 0, 0, TAU, true); c.fillStyle = '#c25d12'; c.fill(); [.32, .7].forEach(function (q) { c.beginPath(); c.ellipse(x, y, r * q, ry, 0, 0, TAU); fs(c, null, '#b5520e', 1.2); }); ell(c, x - r * .5, y - ry * .55, r * .16, ry * .13, '#ffe0a8', null); c.restore();
    if (stem) { c.beginPath(); c.moveTo(x - r * .16, y - ry + 2); c.quadraticCurveTo(x - 1, y - ry - r * .2, x + r * .1, y - ry - r * .36); c.lineTo(x + r * .3, y - ry - r * .26); c.quadraticCurveTo(x + r * .12, y - ry - r * .1, x + r * .16, y - ry + 2); c.closePath(); fs(c, '#5f7a2c', OUT, 1.3); } }
  function snowball(c, x, y, rx, ry) { ell(c, x, y, rx, ry, '#c3d6e4', OUT, 1.7); c.save(); c.beginPath(); c.ellipse(x, y, rx - .8, ry - .8, 0, 0, TAU); c.clip(); ell(c, x - rx * .16, y - ry * .16, rx, ry, '#f4f8fa', null); ell(c, x - rx * .45, y - ry * .5, rx * .26, ry * .16, '#fff', null); c.restore(); }
  /* holiday furniture */
  S.table_love = function (c) {
    var k; shadow(c, 30); cabrioles(c, .2, 26, '#d9a63a', '#f0cc6a'); cyl(c, 0, -20, 8, 14, 7, '#d9a63a');
    for (k = 0; k < 8; k++) { heartP(c, 0, -26 - k, 42, 21); fs(c, null, OUT, 3.4); } for (k = 0; k < 8; k++) { heartP(c, 0, -26 - k, 42, 21); fs(c, k > 5 ? '#f2a9bd' : '#b52c55', null); }
    // lace scallops hang from the two front edges
    [[-39, -29.4], [-34, -25], [-28, -21.4], [-21.4, -18.2], [-14.6, -15.2], [-7.4, -11.8], [0, -8.4], [7.4, -11.8], [14.6, -15.2], [21.4, -18.2], [28, -21.4], [34, -25], [39, -29.4]].forEach(function (p) { ell(c, p[0], p[1] + 1, 4.2, 4.4, '#fbeef0', OUT, 1); ell(c, p[0], p[1] + 2, 1.1, 1.2, '#b52c55', null); });
    heartP(c, 0, -34, 42, 21); fs(c, '#e8557f', OUT, 1.6); c.save(); c.clip(); heartP(c, -3, -35.4, 41, 20.4); fs(c, '#f27a9c', null); poly(c, [[-26, -56], [-16, -56], [-36, -16], [-46, -16]], 'rgba(255,255,255,.35)', null); c.restore(); heartP(c, 0, -34, 35.4, 17); c.setLineDash([3, 2.4]); fs(c, null, '#ffe3ea', 1.2); c.setLineDash([]);
    path(c, [[0, -43], [-5, -38], [4, -34], [-4, -28], [3, -23.400], [0, -16]]); fs(c, null, OUT, 4); path(c, [[0, -43], [-5, -38], [4, -34], [-4, -28], [3, -23.4], [0, -16]]); fs(c, null, '#8e1f42', 2);
    [[-1, -36.4, .2], [0, -26, -.25]].forEach(function (b) { c.save(); c.translate(b[0], b[1]); c.rotate(b[2]); rr(c, -9, -2.2, 18, 4.4, 2, '#f1cfa4', OUT, 1); rr(c, -2.6, -1.700, 5.2, 3.4, .4, '#f8e4c4', null); c.restore(); });
    [[-24, -39, .3], [22, -32, -.6], [27, -41, .8]].forEach(function (p) { c.save(); c.translate(p[0], p[1]); c.rotate(p[2]); ell(c, 0, 0, 3.4, 1.9, '#b3162f', OUT, .9); ell(c, -.8, -.5, 1.2, .5, '#ff8a9a', null); c.restore(); });
  };
  S.counter_love = function (c, rot) {
    sqShadow(c, .46); box(c, -.44, -.44, .44, .44, 0, 5, '#b52c55'); box(c, -.42, -.42, .42, .42, 4, 37, '#f29ab4');
    front(c, rot, .42, function () { rr(c, -17.6, -31, 35.2, 25, 2, '#5a1c34', OUT, 1.2); [-19, -6.6].forEach(function (y) { c.fillStyle = '#fbeef0'; c.fillRect(-17, y, 34, 1.8); }); [[-11, -23.4, '#d8322e'], [0, -23.4, '#f0688f'], [11, -23.4, '#8a4a24']].forEach(function (h) { heartP(c, h[0], h[1], 5, 4.6); fs(c, h[2], OUT, 1); line(c, [[h[0] - 3, h[1] - 1.6], [h[0] - 2, h[1] - 2.8]], '#fff', .9); }); rr(c, -14, -15, 12, 8, 1, '#c22f4a', OUT, 1); line(c, [[-8, -15], [-8, -7]], '#f2c84a', 1.4); line(c, [[-14, -11], [-2, -11]], '#f2c84a', 1.4); [2, 7, 12].forEach(function (x, i) { ell(c, x + 1, -9.4, 2.7, 2.6, ['#6b3a1c', '#8a4a24', '#f7e6d0'][i], OUT, .9); line(c, [[x - .6, -10], [x + 2.4, -9.6]], i === 2 ? '#8a4a24' : '#f7e6d0', .8); }); ell(c, 7, -13.6, 2.4, 2.2, '#fbfaf2', OUT, .8); ell(c, 7, -13.6, 1, 1, '#c22f2b', null); gleam(c, -17.6, -31, 35.2, 25, .22); });
    back(c, rot, .42, function () { [[-17, -31], [1, -31], [-17, -18], [1, -18]].forEach(function (p) { panel(c, p[0], p[1], 16, 11, '#e07a9a'); heartP(c, p[0] + 8, p[1] + 5.6, 2.4, 2.4); fs(c, '#f2c84a', OUT, .9); }); });
    side(c, rot, .42, function () { [-15, -9, -3, 3, 9, 15].forEach(function (x, i) { if (i % 2) { c.fillStyle = '#fbeef0'; c.fillRect(x - 3, -36, 6, 31); } }); heartP(c, 0, -18, 11, 10.6); fs(c, '#d8325c', OUT, 1.5); line(c, [[-7, -21], [-5, -24.400]], '#ffd3df', 1.6); line(c, [[-14, -12], [14, -25]], OUT, 3.4); line(c, [[-14, -12], [14, -25]], '#f2c84a', 1.8); poly(c, [[14, -28.4], [18, -27], [15.4, -22.6]], '#dfe4e6', OUT, 1); heartP(c, 0, -18, 6, 5.6); fs(c, '#e8557f', null); skull(c, 0, -18.4, .44); });
    box(c, -.47, -.47, .47, .47, 36, 42, '#fbf0f2'); [faceY, faceX].forEach(function (f) { f(c, .47, function () { for (var i = 0; i < 8; i++) { ell(c, -19.6 + i * 5.6, -35.4, 2.9, 3.6, '#fbf0f2', OUT, .9); ell(c, -19.600 + i * 5.6, -34.6, .9, 1, '#d8325c', null); } c.fillStyle = '#fbf0f2'; c.fillRect(-21.6, -40.4, 43.2, 3.6); line(c, [[-21, -38], [21, -38]], '#e8557f', 1.3); }); });
    flat(c, 42, function () { rr(c, -19.4, -19.4, 38.8, 38.8, 4, null, '#e8557f', 1.4); [[-15, -15], [15, 15], [15, -15], [-15, 15]].forEach(function (p) { c.save(); c.translate(p[0], p[1]); c.rotate(-Math.PI / 4); heartP(c, 0, 0, 3.2, 3.2); fs(c, '#e8557f', null); c.restore(); }); });
  };
  function beatHeart(c, s) { // a real one: lobes, pipes and veins
    c.save(); c.translate(0, -47); c.scale(s, s); rod(c, [[-3, -9], [-4, -17], [-9, -19]], '#4f78b8', 4.600); rod(c, [[3, -9], [3, -18], [9, -20]], '#d8424a', 5); rod(c, [[8, -6], [13, -10]], '#d8424a', 3.4);
    c.beginPath(); c.moveTo(4, 17); c.bezierCurveTo(-8, 13, -16, 3, -14, -5); c.bezierCurveTo(-13, -13, -4, -13, -1, -8); c.bezierCurveTo(3, -14, 14, -12, 14, -2); c.bezierCurveTo(14, 7, 10, 14, 4, 17); c.closePath(); fs(c, '#d62c3c', OUT, 1.6); c.save(); c.clip(); c.beginPath(); c.moveTo(-14, 6); c.quadraticCurveTo(4, 12, 11, -12); c.lineTo(20, -10); c.lineTo(14, 20); c.lineTo(-10, 20); fs(c, '#a81c30', null); [[[-1, -8], [-2, 0], [-7, 5]], [[-2, 0], [3, 6], [3, 12]], [[8, -8], [6, -2], [9, 4]]].forEach(function (l) { line(c, l, '#6d1022', 1.4); }); [[[-10, 0], [-7, 1], [-6, 7]]].forEach(function (l) { line(c, l, '#7a9ad8', 1.1); }); c.restore(); ell(c, -8.4, -6, 2.8, 1.8, '#ffc0c0', null); c.restore();
  }
  function heartGlass(c) { c.beginPath(); c.moveTo(-17, -24); c.lineTo(-18, -56); c.quadraticCurveTo(-17, -75, 0, -75); c.quadraticCurveTo(17, -75, 18, -56); c.lineTo(17, -24); c.closePath(); }
  function heartShine(c) { poly(c, [[-14.400, -30], [-15, -56], [-12, -64], [-10, -62], [-11, -30]], 'rgba(255,255,255,.55)', null); line(c, [[13.600, -34], [14, -52]], 'rgba(255,255,255,.5)', 1.6); }
  S.heart_lamp = function (c) {
    shadow(c, 22); cyl(c, 0, 0, 21, 19, 6, '#8a2342'); cyl(c, 0, -6, 13, 11, 8, BRASS); cyl(c, 0, -14, 14, 20, 9, BRASS, '#5a1c34'); [.5, 1.1, 1.57, 2.05, 2.65].forEach(function (a) { stud(c, Math.cos(a) * 19.4, -20 + Math.sin(a) * 9.4, 1.3, '#f0cc6a'); });
    heartGlass(c); fs(c, 'rgba(255,190,205,.45)', OUT, 1.6); [-1, 1].forEach(function (k) { rod(c, [[k * 6, -22], [k * 9, -30], [k * 4, -36]], k > 0 ? '#d8424a' : '#4f78b8', 2.6); }); beatHeart(c, .9); heartShine(c); cyl(c, 0, -71, 11, 7, 6, BRASS); heartP(c, 0, -81, 4.6, 4.6); fs(c, '#f0cc6a', OUT, 1.2);
  };
  D.heart_lamp = function (c, rot, t) { var p = t * 1.15 % 1, b = Math.exp(-p * 9) + .7 * Math.exp(-Math.pow((p - .26) * 13, 2)); c.save(); heartGlass(c); c.clip(); ell(c, 0, -47, 15 + b * 3, 20 + b * 4, 'rgba(255,90,110,' + (.18 + b * .22) + ')', null); beatHeart(c, .9 + b * .1); heartShine(c); c.restore(); };
  S.cupid = function (c, rot) {
    var G = '#8fbf5a', GD = '#5f8c38'; shadow(c, 22); cyl(c, 0, 0, 21, 20, 6, STONE); cyl(c, 0, -6, 15, 14, 18, STONE, '#b9b7ad'); heartP(c, 0, -13, 5.4, 5); fs(c, '#c22f4a', OUT, 1.1); cyl(c, 0, -23, 17, 19, 5, STONE, '#b9b7ad'); if (rot % 2) c.scale(-1, 1);
    [-1, 1].forEach(function (k) { c.beginPath(); c.moveTo(k * 5, -52); c.bezierCurveTo(k * 12, -68, k * 26, -70, k * 27, -60); c.quadraticCurveTo(k * 27, -56, k * 23, -55); c.quadraticCurveTo(k * 23, -50, k * 18, -50); c.quadraticCurveTo(k * 16, -45, k * 6, -46); c.closePath(); fs(c, '#f2ead8', OUT, 1.6); line(c, [[k * 10, -54], [k * 20, -62]], '#b9ad92', 1.1); line(c, [[k * 11, -50], [k * 19, -55]], '#b9ad92', 1.1); });
    rod(c, [[-4, -38], [-5, -29]], G, 6); rod(c, [[4, -38], [7, -31], [12, -31]], G, 6); ell(c, -6, -28, 4.4, 2.6, G, OUT, 1.2); ell(c, 14, -30.400, 3.6, 2.8, G, OUT, 1.2);
    ell(c, 0, -46, 10.4, 10.6, G, OUT, 1.6); c.beginPath(); c.moveTo(-10.6, -45); c.quadraticCurveTo(0, -40, 7, -55); c.lineTo(10.6, -50); c.quadraticCurveTo(12, -42, 10, -36); c.quadraticCurveTo(0, -31, -10, -36); c.closePath(); fs(c, '#fbeef0', OUT, 1.4); line(c, [[-5, -36], [-3, -41]], '#d4a3b0', 1); line(c, [[2, -35], [5, -46]], '#d4a3b0', 1); stud(c, 7.600, -52, 2, '#f2c84a');
    // big head
    ell(c, 0, -65, 14, 12.6, G, OUT, 1.8); c.save(); c.beginPath(); c.ellipse(0, -65, 13.2, 11.8, 0, 0, TAU); c.clip(); c.beginPath(); c.moveTo(14, -78); c.quadraticCurveTo(12, -58, -8, -54); c.lineTo(16, -50); fs(c, GD, null); c.restore(); [-13.6, 13.6].forEach(function (x) { ell(c, x, -64, 3, 3.6, G, OUT, 1.3); }); ell(c, -5, -66, 3.8, 4.4, '#ffe27a', OUT, 1.2); ell(c, 5.400, -66, 3.2, 3.6, '#ffe27a', OUT, 1.2); ell(c, -4.4, -65.6, 1.2, 1.4, OUT, null); ell(c, 5, -65.6, 1.1, 1.2, OUT, null); [-8, 8].forEach(function (x) { ell(c, x, -60.600, 2.4, 1.5, '#e08a8a', null); }); c.beginPath(); c.moveTo(-5, -59); c.quadraticCurveTo(0, -55.4, 5, -59.400); fs(c, null, OUT, 1.5); poly(c, [[-2.4, -57.600], [0, -57], [-1.2, -54.6]], '#fbfaf2', OUT, .7); line(c, [[5, -74], [9, -70]], OUT, 1.2); line(c, [[6, -71], [8.4, -74]], OUT, .9);
    [[-6, -76, 4], [0, -78.6, 4.6], [6, -76.4, 3.8]].forEach(function (q) { ell(c, q[0], q[1], q[2], q[2] * .85, '#d9a63a', OUT, 1.3); ell(c, q[0] - 1, q[1] - 1, 1.3, .9, '#ffe6a0', null); });
    // bow, arrow and the two hands holding them
    c.beginPath(); c.moveTo(18, -66); c.bezierCurveTo(27, -62, 24, -52, 26, -49); c.bezierCurveTo(24, -45, 27, -37, 17, -33); fs(c, null, OUT, 4.8); fs(c, null, '#b5773f', 2.6); line(c, [[18, -66], [8, -48.6], [17, -33]], '#efe9da', 1.1); rod(c, [[6, -48.600], [30, -49.4]], '#8a5a2c', 1.7); heartP(c, 33, -49.4, 4, 4); fs(c, '#e23a56', OUT, 1.2); poly(c, [[6, -48.4], [1, -52], [2.6, -48.4], [1, -45]], '#e23a56', OUT, 1); rod(c, [[-8, -50], [-2, -45], [6, -48]], G, 4.6); rod(c, [[9, -52], [17, -52], [24.4, -49.4]], G, 4.4); [[7, -48.4], [25, -49.2]].forEach(function (p) { ell(c, p[0], p[1], 3, 2.8, G, OUT, 1.2); });
  };
  S.table_spook = function (c) {
    shadow(c, 30); pumpkin(c, 0, -11, 28, 0); jackFace(c, 0, -3, 19, '#3a1606', '#ffc23a', 1); line(c, [[-25, -4], [-30, -1], [-29, 3], [-33, 4]], OUT, 3.6); line(c, [[-25, -4], [-30, -1], [-29, 3], [-33, 4]], '#6f8f34', 1.8); cyl(c, 0, -26, 35, 35, 8, '#3b2856', '#e87a1e');
    [-1.05, -.62, -.2, .2, .62, 1.05].forEach(function (a, i) { var x = Math.sin(a) * 35, y = -30 + Math.cos(a) * 17.4; line(c, [[x, y - 1], [x, y + 2 + i % 3 * 1.4]], OUT, 5.6); }); [-1.05, -.62, -.2, .2, .62, 1.05].forEach(function (a, i) { var x = Math.sin(a) * 35, y = -30 + Math.cos(a) * 17.4; line(c, [[x, y - 2], [x, y + 2 + i % 3 * 1.4]], '#e87a1e', 3); });
    c.beginPath(); c.ellipse(0, -32.600, 34.4, 17.2, 0, .02, Math.PI - .02); fs(c, null, '#e87a1e', 3); ell(c, 0, -34, 35, 17.5, '#f08a2a', OUT, 1.6); ell(c, 0, -34, 29, 14.4, '#3b2856', OUT, 1.1);
    c.save(); c.translate(0, -34); c.scale(1, .5); for (var i = 0; i < 10; i++) { var a = i * TAU / 10; line(c, [[0, 0], [Math.cos(a) * 28.4, Math.sin(a) * 28.4]], '#c9b6e4', 1.1); } [9, 17, 25].forEach(function (r) { c.beginPath(); for (var i = 0; i <= 10; i++) { var a = i * TAU / 10, m = a - Math.PI / 10; if (i) c.quadraticCurveTo(Math.cos(m) * r * .86, Math.sin(m) * r * .86, Math.cos(a) * r, Math.sin(a) * r); else c.moveTo(r, 0); } fs(c, null, '#c9b6e4', 1.1); }); c.restore();
    [[-19, -39], [-20, -30]].forEach(function (p, i) { if (i) return; [-1, 1].forEach(function (k) { [0, 1, 2].forEach(function (j) { line(c, [[p[0], p[1]], [p[0] + k * (4 + j * .6), p[1] - 3 + j * 1.6], [p[0] + k * (6 + j * .4), p[1] + j * 1.800]], OUT, 1); }); }); ell(c, p[0], p[1], 3.4, 2.8, '#17130f', OUT, 1); ell(c, p[0] - 1, p[1] + .6, .7, .7, '#ff5a3a', null); ell(c, p[0] + 1.2, p[1] + .6, .7, .7, '#ff5a3a', null); });
    [[22, -34, '#f2c84a'], [17, -28, '#7ed04a']].forEach(function (p) { [-1, 1].forEach(function (k) { poly(c, [[p[0], p[1]], [p[0] + k * 5.4, p[1] - 2.2], [p[0] + k * 5.4, p[1] + 2.2]], p[2], OUT, .8); }); ell(c, p[0], p[1], 3, 2.2, p[2], OUT, 1); });
  };
  S.counter_spook = function (c, rot) {
    sqShadow(c, .46); box(c, -.44, -.44, .44, .44, 0, 5, '#241634'); box(c, -.42, -.42, .42, .42, 4, 37, '#4d3570'); box(c, -.47, -.47, .47, .47, 36, 42, '#e87a1e');
    [faceY, faceX].forEach(function (f, n) { f(c, .425, function () { c.beginPath(); c.moveTo(-20, -36); [[-20, 7], [-14, 3], [-8, 9], [-2, 4], [4, 7], [10, 3], [16, 10]].forEach(function (d) { c.lineTo(d[0], -36 + d[1] - 2); c.quadraticCurveTo(d[0] + 2, -36 + d[1] + 2, d[0] + 4, -36 + d[1] - 2); c.lineTo(d[0] + 4.4, -34.6); }); c.lineTo(20, -36); c.closePath(); if (n === rot % 2) return; fs(c, '#e87a1e', OUT, 1.1); }); });
    front(c, rot, .42, function () { rr(c, -17.6, -32, 35.2, 26, 1.4, '#170e22', OUT, 1.2); cobweb(c, 17, -31.6, 13, Math.PI / 2, '#b7a4d0'); [[-8.6, '#6a4694'], [8.6, '#2f7a3a']].forEach(function (b, i) { [[-4, -19, '#f2c84a'], [0, -21.4, '#e8557f'], [4, -19, '#7ed04a'], [-2, -18, '#5ad8ff'], [2, -18, '#e87a1e']].forEach(function (k) { ell(c, b[0] + k[0], k[1] + 2, 2.6, 2.4, k[2], OUT, .9); }); c.beginPath(); c.moveTo(b[0] - 7.6, -16); c.lineTo(b[0] + 7.600, -16); c.quadraticCurveTo(b[0] + 6.6, -7, b[0] + 3.4, -7); c.lineTo(b[0] - 3.4, -7); c.quadraticCurveTo(b[0] - 6.6, -7, b[0] - 7.6, -16); c.closePath(); fs(c, b[1], OUT, 1.2); if (i) { [-2.4, 2.4].forEach(function (x) { ell(c, b[0] + x, -12.4, 1.2, 1.4, '#ffe27a', null); }); } else skull(c, b[0], -12, .36); }); });
    back(c, rot, .42, function () { panel(c, -17, -32, 34, 12, '#3b2856'); panel(c, -17, -18, 16, 12, '#3b2856'); panel(c, 1, -18, 16, 12, '#3b2856'); [[0, -26], [-9, -12], [9, -12]].forEach(function (p) { skull(c, p[0], p[1], .4, '#f2c84a'); }); });
    side(c, rot, .42, function () { pumpkin(c, 0, -17, 14, 0); jackFace(c, 0, -16, 12, '#3a1606', '#ffc23a', 1); [[-1, -14], [1, 14]].forEach(function (k) { poly(c, [[k[1], -9], [k[1] - 3, -5.4], [k[1] + 3, -5.4]], '#6f8f34', OUT, .9); }); });
    flat(c, 42, function () { rr(c, -19.4, -19.4, 38.8, 38.8, 2, '#33224a', OUT, 1.1); cobweb(c, -19, -19, 17, 0, '#b7a4d0'); cobweb(c, 19, 19, 13, Math.PI, '#b7a4d0'); });
  };
  var JACKS = [[0, -17, 25], [-2, -49, 19], [2, -74, 14]];
  S.jack_pile = function (c, rot) { shadow(c, 27); if (rot % 2) c.scale(-1, 1); JACKS.forEach(function (j, i) { pumpkin(c, j[0], j[1], j[2], i === 2); jackFace(c, j[0], j[1], j[2] * .92, '#3a1606', '#ffc23a', 1); }); line(c, [[3, -88], [11, -92], [13, -86], [17, -88]], OUT, 3); line(c, [[3, -88], [11, -92], [13, -86], [17, -88]], '#6f8f34', 1.5); [[-24, 4], [23, 5]].forEach(function (p) { c.beginPath(); c.moveTo(p[0], p[1] - 5); c.quadraticCurveTo(p[0] + 9, p[1] - 8, p[0] + 7, p[1]); c.quadraticCurveTo(p[0], p[1] + 5, p[0] - 7, p[1]); c.quadraticCurveTo(p[0] - 8, p[1] - 6, p[0], p[1] - 5); fs(c, '#6f8f34', OUT, 1.3); line(c, [[p[0], p[1] - 4], [p[0], p[1] + 1]], '#3f5a1a', 1); }); };
  D.jack_pile = function (c, rot, t) { c.save(); if (rot % 2) c.scale(-1, 1); JACKS.forEach(function (j, i) { var f = .55 + .25 * Math.sin(t * 7 + i * 2) + .2 * Math.sin(t * 17 + i * 5); c.globalAlpha = Math.max(.1, f); jackFace(c, j[0], j[1], j[2] * .92, null, '#fff3b0'); }); c.restore(); };
  S.scarecrow = function (c, rot) {
    shadow(c, 20); if (rot % 2) c.scale(-1, 1); ell(c, 0, 0, 18, 8, '#7a5a34', OUT, 1.5); [-10, -4, 5, 11].forEach(function (x) { line(c, [[x, 1], [x - 2, -5]], '#e3b84e', 1.6); }); rod(c, [[0, 0], [0, -40]], '#7d5a34', 5); rod(c, [[-31, -58], [31, -58]], '#7d5a34', 4.4);
    [-1, 1].forEach(function (k) { [[30, -64], [33, -60], [34, -56], [31, -52]].forEach(function (p) { line(c, [[k * 24, -58], [k * p[0], p[1]]], OUT, 3); }); [[30, -64], [33, -60], [34, -56], [31, -52]].forEach(function (p) { line(c, [[k * 24, -58], [k * p[0], p[1]]], '#e3b84e', 1.5); }); poly(c, [[k * 7, -65], [k * 25, -62.6], [k * 26, -51], [k * 21, -53], [k * 18, -48], [k * 9, -52]], '#a83a2a', OUT, 1.5); line(c, [[k * 14, -64], [k * 14.600, -51]], '#e8a04a', 1.2); line(c, [[k * 20, -63], [k * 20, -53]], '#e8a04a', 1.2); });
    poly(c, [[-10, -66], [10, -66], [12, -34], [8, -37], [5, -30], [1, -35], [-4, -29], [-7, -36], [-12, -33]], '#a83a2a', OUT, 1.7); [-5, 5].forEach(function (x) { line(c, [[x, -65], [x * 1.2, -36]], '#e8a04a', 1.3); }); [-58, -49, -41].forEach(function (y) { line(c, [[-10.4, y], [10.4, y]], '#7a2418', 1.3); }); poly(c, [[2, -52], [9, -51], [8.4, -43], [2.4, -44]], '#5a78a8', OUT, 1.1); [[3.6, -53], [8, -44]].forEach(function (p) { line(c, [p, [p[0], p[1] + 2.4]], '#fbe6c8', .9); }); rod(c, [[-11, -38], [11, -38]], '#c9a25c', 1.8); [[-7, -29], [6, -29], [0, -31]].forEach(function (p) { line(c, [[p[0], p[1] - 4], [p[0] - 1, p[1] + 3]], '#e3b84e', 1.5); });
    // sack head with the skull showing through
    c.beginPath(); c.moveTo(-8, -66); c.quadraticCurveTo(-14, -70, -13, -80); c.quadraticCurveTo(-10, -92, 0, -92); c.quadraticCurveTo(12, -91, 13, -80); c.quadraticCurveTo(14, -70, 8, -66); c.closePath(); fs(c, '#cfa565', OUT, 1.7); poly(c, [[8, -67], [12, -72], [12.4, -82], [8, -88], [9, -76]], '#a37a3e', null); skull(c, -1, -77, 1.02); [[-11, -84], [-11, -72], [9.6, -84], [9.6, -72]].forEach(function (p) { line(c, [[p[0] - 1.8, p[1] - 1], [p[0] + 1.8, p[1] + 1]], OUT, 1.1); }); [-4.700, 2.6].forEach(function (x) { ell(c, x, -78, 1.1, 1.3, '#ff9a1e', null); }); rod(c, [[-8, -66], [8, -66]], '#c9a25c', 2.4);
    ell(c, 0, -88, 21, 5.6, '#7d5a34', OUT, 1.7); c.beginPath(); c.moveTo(-11, -89); c.quadraticCurveTo(-9, -103, -3, -106); c.quadraticCurveTo(6, -110, 8, -101); c.lineTo(11, -89); c.quadraticCurveTo(0, -84.600, -11, -89); c.closePath(); fs(c, '#8f6a40', OUT, 1.6); c.beginPath(); c.moveTo(-10.6, -91); c.quadraticCurveTo(0, -87, 10.600, -91); fs(c, null, '#e87a1e', 3); line(c, [[-6, -96], [-4, -102]], '#c9a06a', 1.4); line(c, [[3, -99], [7, -97]], '#4a3018', 1.2);
    // the crow
    c.save(); c.translate(24, -68); poly(c, [[6, -1], [14, 4], [12, 7], [3, 4]], '#17130f', OUT, 1.2); ell(c, 1, -1, 7.4, 5.4, '#2c2a3a', OUT, 1.4); ell(c, -5, -7, 4.6, 4.4, '#2c2a3a', OUT, 1.4); poly(c, [[-9, -8], [-15, -5.6], [-8.6, -4.600]], '#e8a02a', OUT, 1); ell(c, -6, -8, 1.4, 1.4, '#ff5a3a', null); poly(c, [[-1, -3], [8, 0], [3, 3]], '#4a4860', OUT, 1); line(c, [[-1, 4], [-1, 8]], '#e8a02a', 1.2); line(c, [[2, 4], [2, 8]], '#e8a02a', 1.2); c.restore();
  };
  S.table_xmas = function (c) {
    sqShadow(c, .42); corners(.32, function (x, y) { var p = P(x, y); cane(c, [[p[0], p[1] - 24], [p[0], p[1]]], 6); }); box(c, -.44, -.44, .44, .44, 25, 34, '#c4282a');
    [faceY, faceX].forEach(function (f) { f(c, .445, function () { poly(c, [[-21.4, -33], [21.4, -33], [21.4, -22], [17, -15], [12.8, -22], [8.6, -15], [4.2, -22], [0, -15], [-4.2, -22], [-8.6, -15], [-12.8, -22], [-17, -15], [-21.4, -22]], '#c4282a', OUT, 1.3); [-17, -8.6, 0, 8.6, 17].forEach(function (x) { stud(c, x, -14.4, 1.8, '#f2c84a'); }); fur(c, [[-19, -31.4], [-14.2, -31], [-9.500, -31.4], [-4.8, -31], [0, -31.4], [4.8, -31], [9.5, -31.4], [14.2, -31], [19, -31.4]], 2.5); }); });
    flat(c, 34, function () { rr(c, -21, -21, 42, 42, 1, '#d23a38', OUT, 1.2); rr(c, -8, -21, 16, 42, .5, '#2f8a4a', OUT, 1); [-5, 5].forEach(function (x) { line(c, [[x, -20], [x, 20]], '#f2c84a', 1.2); }); [[-14, -13], [14, 12]].forEach(function (p) { holly(c, p[0], p[1], .75); }); [[-14, 13], [14, -12]].forEach(function (p) { [0, 1.047, 2.094].forEach(function (a) { line(c, [[p[0] - Math.cos(a) * 5, p[1] - Math.sin(a) * 5], [p[0] + Math.cos(a) * 5, p[1] + Math.sin(a) * 5]], '#fbeee0', 1.4); }); skull(c, p[0], p[1], .3); }); });
  };
  S.counter_xmas = function (c, rot) {
    sqShadow(c, .46); box(c, -.42, -.42, .42, .42, 0, 37, '#2f8a4a'); box(c, -.47, -.47, .47, .47, 33, 42, '#c4282a');
    [faceY, faceX].forEach(function (f, i) { f(c, .42, function () { [[-14, -26], [13, -25], [-11, -14], [14, -13], [-15, -5], [10, -4]].forEach(function (p, j) { if (j % 2) skull(c, p[0], p[1] - 1, .34); else [0, 1.047, 2.094].forEach(function (a) { line(c, [[p[0] - Math.cos(a) * 3.4, p[1] - Math.sin(a) * 3.4], [p[0] + Math.cos(a) * 3.4, p[1] + Math.sin(a) * 3.4]], '#c9f0d2', 1.1); }); }); rr(c, -4, -33, 8, 33, 0, '#f2c84a', OUT, 1.1); line(c, [[-2, -32], [-2, -1]], '#ffeeb0', 1.1); }); f(c, .47, function () { rr(c, -4.4, -41.4, 8.8, 8.4, 0, '#f2c84a', OUT, 1); line(c, [[-21, -34.600], [-5, -34.6]], '#7f1618', 1); }); });
    front(c, rot, .47, function () { bow(c, 0, -30, 1.35, '#f2c84a'); }); side(c, rot, .43, function () { rr(c, -15, -20, 13, 9, 1, '#fbf3dc', OUT, 1); line(c, [[-15, -20], [-12, -23]], '#c4282a', 1); text(c, 'EAT ME', -8.500, -15.2, 4.4, '#c4282a', null, 0, 10); });
    back(c, rot, .42, function () { rr(c, -9, -17, 18, 9, 1, 'rgba(255,255,255,.55)', '#b9d8c2', .8); });
    flat(c, 42, function () { rr(c, -4.4, -22, 8.8, 44, 0, '#f2c84a', OUT, 1); rr(c, -22, -4.4, 44, 8.8, 0, '#f2c84a', OUT, 1); line(c, [[-2.4, -21], [-2.4, 21]], '#ffeeb0', 1.1); line(c, [[-21, -2.4], [21, -2.4]], '#ffeeb0', 1.1); [[-13, -13], [13, 13], [-13, 13], [13, -13]].forEach(function (p) { ell(c, p[0], p[1], 2, 2, '#ef8a80', null); }); });
  };
  var BULBS = [[-19, -24], [-6, -20], [9, -20], [20, -27], [-13, -47], [2, -43], [15, -48], [-8, -68], [6, -66]], BCOL = ['#ff5a4a', '#ffe27a', '#7ed04a', '#5ad8ff', '#ff7ad0'];
  S.xmas_tree = function (c, rot) {
    shadow(c, 25); if (rot % 2) c.scale(-1, 1); cyl(c, 0, 1, 11, 14, 11, '#a83a2a', '#5a3a20'); c.beginPath(); c.ellipse(0, -5, 12.6, 5.6, 0, .1, Math.PI - .1); fs(c, null, '#f2c84a', 2); rod(c, [[0, -9], [0, -24]], '#6b4526', 6);
    // three ragged tiers, bottom first
    [[-17, 27, -46, 0], [-39, 22, -68, 1], [-60, 15, -92, 2]].forEach(function (q) { var y = q[0], r = q[1], p = [[0, q[2]]], i, n = 6; p.push([r * .42, y - (y - q[2]) * .45], [r * .3, y - (y - q[2]) * .42]); for (i = 0; i <= n; i++) { var x = r - 2 * r * i / n; p.push([x, y + (i === 0 || i === n ? -4 : 0) + (i % 2 ? 5 : -1)]); if (i < n) p.push([x - r / n, y - 4]); } p.push([-r * .3, y - (y - q[2]) * .42], [-r * .42, y - (y - q[2]) * .45]); poly(c, p, '#2c6b3a', OUT, 1.8); c.save(); path(c, p); c.closePath(); c.clip(); poly(c, [[0, q[2]], [r * .5, y + 6], [r + 4, y + 6], [r + 4, q[2]]], '#1d4a2a', null); [-.7, -.4, -.12, .2, .55].forEach(function (k, j) { line(c, [[k * r, y - 5], [k * r * .7, y - 11 - j % 2 * 3]], '#5fa860', 1.3); }); c.restore(); });
    // gut garland
    [[[-21, -31], [-8, -24], [8, -26], [21, -34]], [[-15, -53], [-4, -47], [8, -49], [15, -55]]].forEach(function (g) { c.beginPath(); c.moveTo(g[0][0], g[0][1]); c.bezierCurveTo(g[1][0], g[1][1], g[2][0], g[2][1], g[3][0], g[3][1]); fs(c, null, OUT, 5); fs(c, null, '#e08a98', 3); c.setLineDash([1, 3]); fs(c, null, '#a84a60', 2.6); c.setLineDash([]); });
    [[-14, -17, 4.4, '#c22f2b'], [13, -18, 4.4, '#3f8ad0'], [1, -33, 4.6, '#6f9a2a'], [-9, -39, 3.8, '#3f8ad0'], [11, -39, 3.8, '#c22f2b'], [0, -59, 3.8, '#8a4ac0']].forEach(function (b) { line(c, [[b[0], b[1] - b[2] - 2.4], [b[0], b[1] - b[2]]], '#f2c84a', 1.6); eye(c, b[0], b[1], b[2], b[3]); });
    BULBS.forEach(function (b, i) { ell(c, b[0], b[1], 2, 2.4, BCOL[i % 5], OUT, .9); }); c.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 6 : 13; c.lineTo(Math.cos(a) * r, -95 + Math.sin(a) * r); } c.closePath(); fs(c, '#f2c84a', OUT, 1.6); skull(c, 0, -95, .56);
    [[-19, 0, 13, 10, '#6a4694', '#7ed04a'], [16, 3, 12, 9, '#c4282a', '#fbfaf2']].forEach(function (g) { rr(c, g[0] - g[2] / 2, g[1] - g[3], g[2], g[3], 1, g[4], OUT, 1.4); c.fillStyle = g[5]; c.fillRect(g[0] - 1.2, g[1] - g[3] + .8, 2.4, g[3] - 1.6); bow(c, g[0], g[1] - g[3], .5, g[5]); });
  };
  D.xmas_tree = function (c, rot, t) { c.save(); if (rot % 2) c.scale(-1, 1); BULBS.forEach(function (b, i) { var k = Math.max(0, Math.sin(t * 3 + i * 2.1)); c.globalAlpha = k * .35; ell(c, b[0], b[1], 5.4, 5.8, BCOL[i % 5], null); c.globalAlpha = k; ell(c, b[0], b[1], 1.700, 2.1, '#fffbe0', null); }); c.restore(); };
  S.snowman = function (c, rot) {
    shadow(c, 25); if (rot % 2) c.scale(-1, 1); bone(c, -11, -47, -29, -59, 3.4); bone(c, 11, -47, 28, -38, 3.4); [[-34, -67], [-37, -61], [-29, -68]].forEach(function (p) { rod(c, [[-30, -60], p], BONE, 1.9); }); [[34, -39], [33, -33], [28, -31]].forEach(function (p) { rod(c, [[29, -37], p], BONE, 1.9); });
    snowball(c, 0, -16, 24, 19); snowball(c, 0, -45, 17, 14.6);
    // ribs where the snow fell off
    blotch(c, 1, -44, 9, 9.4, '#33222c', 8, OUT); rod(c, [[1, -51.4], [1, -37]], '#d6c9a4', 2.2); [-49, -44.6, -40.2].forEach(function (y, i) { [-1, 1].forEach(function (k) { rod(c, [[1, y], [1 + k * (6 - i * .8), y - 1], [1 + k * (6.4 - i), y + 2]], BONE, 1.7); }); });
    [[2, -23], [3, -13]].forEach(function (p) { ell(c, p[0], p[1], 2.6, 2.6, '#26221f', OUT, 1); ell(c, p[0] - .8, p[1] - .8, .8, .8, '#8d8a88', null); }); blotch(c, -11, -9, 4.4, 2.6, '#c22f2b', 6, null);
    snowball(c, 0, -69, 15.4, 14); c.save(); c.beginPath(); path(c, [[2, -84], [-1, -78], [3, -73], [-1, -68], [2, -62], [-1, -54], [18, -52], [20, -84]]); c.closePath(); c.clip(); ell(c, 0, -69, 14.6, 13.2, '#6f8290', null); ell(c, 1, -70.6, 11.6, 10.6, BONE, OUT, 1.5); rr(c, -6, -63, 14, 7.4, 2, BONE, OUT, 1.2); ell(c, 6, -70.4, 4, 4.4, OUT, null); ell(c, 6.4, -70, 1.4, 1.6, '#ff5a3a', null); [2, 4.6, 7].forEach(function (x) { line(c, [[x, -60.600], [x, -56.4]], OUT, 1); }); c.restore(); path(c, [[2, -83], [-1, -78], [3, -73], [-1, -68], [2, -62], [-1, -55]]); fs(c, null, OUT, 1.7);
    ell(c, -6.4, -71, 2.6, 3, '#26221f', OUT, 1); ell(c, -7.2, -72, .9, .9, '#fff', null); [[-10, -63], [-7, -60.600], [-3.4, -59.4]].forEach(function (p) { ell(c, p[0], p[1], 1.3, 1.3, '#26221f', null); }); poly(c, [[-2, -69], [-1, -64.600], [-17, -63]], '#ee8226', OUT, 1.4); line(c, [[-6, -66.4], [-5.600, -64.8]], '#a8520e', 1);
    c.beginPath(); c.moveTo(-14, -57); c.quadraticCurveTo(0, -50, 14, -57); c.lineTo(14.600, -52); c.quadraticCurveTo(0, -45, -14.6, -52); c.closePath(); fs(c, '#c4282a', OUT, 1.5); poly(c, [[-10, -51], [-4, -49.4], [-6, -34], [-13, -36]], '#c4282a', OUT, 1.4); [[-9.600, -45, -4.600, -44], [-11, -40, -5.4, -39]].forEach(function (l) { line(c, [[l[0], l[1]], [l[2], l[3]]], '#7ed07a', 1.8); }); [-6, 2, 9].forEach(function (x) { line(c, [[x, -54 + Math.abs(x) * -.1], [x + .6, -49.6 - Math.abs(x) * .1]], '#7ed07a', 1.8); });
    c.save(); c.translate(1, -81); c.rotate(.12); ell(c, 0, 0, 16, 4.6, '#2c2a30', OUT, 1.6); poly(c, [[-9.600, -1], [-10.6, -17], [10.6, -17], [9.6, -1]], '#2c2a30', OUT, 1.6); ell(c, 0, -17, 10.6, 3, '#46434c', OUT, 1.4); poly(c, [[-9.8, -5.600], [9.8, -5.6], [9.600, -1.400], [-9.6, -1.4]], '#2f8a4a', OUT, 1); line(c, [[-7.4, -8], [-8, -14]], '#8a8792', 1.5); holly(c, -4, -4, .62); c.restore();
  };

  /* themed stoves */
  // one shared dynamic layer: o.under = glow, needles and embers (always), then the cookware, then o.over on top of it (always)
  function themeStove(id, o) {
    return function (c, rot, t, st) {
      var on = !!(st && st.active), pot = on || !!(st && st.paused), y = -48 - o.h;
      if (o.under) o.under(c, rot, t, on);
      if (pot) {
        if (on && o.fa) [-18, -7, 7, 18].forEach(function (x, i) { flame(c, x * (o.fw || 1), i % 3 ? -34 : -37, .75, t + i, o.fa, o.fb); });
        cookware(c, rot % 3 ? -1 : 1, o.r, o.h, o.pot, o.food, o.grip);
        if (on) { bubbles(c, 0, y, o.r - 6, t, o.bub, 6); steam(c, 0, y - 5, t, o.steam); }
        if (rot > 1 && HOOD[id]) { LW = 1.4; HOOD[id](c, rot); LW = 1.8; }
      }
      if (o.over) o.over(c, rot, t, on);
    };
  }
  function blaze(c, hw, y, h, t) { // row of fire tongues standing on y; the caller clips it to its oven mouth
    [['#f0641c', 1], ['#ffd24a', .56]].forEach(function (q) { for (var i = 0; i < 4; i++) { var x = (-.75 + i * .5) * hw, k = h * q[1] * (.8 + (i % 2) * .16 + .2 * Math.sin(t * 9 + i * 2.1)), r = hw * .36 * q[1], b = Math.sin(t * 7 + i * 1.7) * hw * .1; c.beginPath(); c.moveTo(x - r, y); c.quadraticCurveTo(x - r, y - k * .5, x + b, y - k); c.quadraticCurveTo(x + r, y - k * .5, x + r, y); c.closePath(); fs(c, q[0], null); } });
  }
  function askew(c, rot, x, y, fn) { var m = rot % 2 ? -1 : 1; tf(c, .95, -.32 * m, 0, 1, x * m, y, fn); } // a face on a round body; x > 0 is the front (or back) half, x < 0 the side
  function hotPlate(c, r) { ell(c, 0, -44, r, r / 2, '#231d1a', OUT, 1.2); c.save(); c.translate(0, -44); c.scale(1, .5); blotch(c, 0, 0, r * .84, r * .84, '#b3200f', 3); blotch(c, 1, 1, r * .5, r * .5, '#ff8a2a', 8); c.restore(); }

  /* potbelly stove */
  function cowSkull(c, x, y, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    [-1, 1].forEach(function (k) { c.beginPath(); c.moveTo(k * 3, -5.6); c.quadraticCurveTo(k * 12, -5, k * 14.6, -14); c.quadraticCurveTo(k * 18.6, -2.4, k * 4, 0); c.closePath(); fs(c, '#c9b98e', OUT, 1.5); c.beginPath(); c.moveTo(k * 14.6, -14); c.quadraticCurveTo(k * 16.6, -8, k * 14, -4.8); c.lineTo(k * 12.6, -8.6); c.closePath(); fs(c, '#5a4632', null); });
    c.beginPath(); c.moveTo(-6, -6); c.quadraticCurveTo(0, -8.4, 6, -6); c.quadraticCurveTo(7, 0, 3.6, 4); c.lineTo(3.4, 11); c.quadraticCurveTo(0, 13.4, -3.4, 11); c.lineTo(-3.6, 4); c.quadraticCurveTo(-7, 0, -6, -6); c.closePath(); fs(c, BONE, OUT, 1.5);
    [-1, 1].forEach(function (k) { ell(c, k * 3.5, -1, 1.9, 2.3, OUT, null); ell(c, k * 1.4, 9.4, .8, 1.3, OUT, null); }); line(c, [[0, -5], [-.8, -2.4], [.4, 0]], '#8f8362', 1); c.restore();
  }
  function horseshoe(c, x, y, r) { function p() { c.beginPath(); c.moveTo(x - r * .62, y - r); c.bezierCurveTo(x - r * 1.5, y + r * .4, x - r * .5, y + r * 1.05, x, y + r); c.bezierCurveTo(x + r * .5, y + r * 1.05, x + r * 1.5, y + r * .4, x + r * .62, y - r); } p(); fs(c, null, OUT, 6.4); p(); fs(c, null, '#c3c9ca', 4); p(); fs(c, null, '#6f7478', 1.1); [[-.98, -.1], [.98, -.1], [-.7, .62], [.7, .62]].forEach(function (q) { ell(c, x + q[0] * r, y + q[1] * r, .8, .8, OUT, null); }); }
  function bellyDoor(c, t, on) {
    rr(c, -7.6, -36, 15.2, 13, 3, on ? '#a8260c' : '#5e140a', OUT, 1.2); c.save(); c.clip(); if (on) ell(c, 0, -25, 9, 7, '#e8481a', null); blaze(c, 8, -22.6, on ? 13 : 6, on ? t : t * .3); c.restore();
    [-4, 0, 4].forEach(function (x) { line(c, [[x, -35.4], [x, -23.6]], OUT, 1.9); }); line(c, [[-7, -29.4], [7, -29.4]], OUT, 1.5);
  }
  HOOD.stove_west = function (c, rot) {
    var q = w(rot, -.31, 0), p = P(q[0], q[1], 43), x = p[0], y = p[1]; cyl(c, x, y, 8, 7, 3, IRON); cyl(c, x, y - 3, 4.8, 4.8, 25, '#5a5650'); [-10, -20].forEach(function (k) { c.beginPath(); c.ellipse(x, y + k, 5, 2.4, 0, 0, Math.PI); fs(c, null, OUT, 3); fs(c, null, '#c99a3c', 1.5); }); cyl(c, x, y - 27, 5, 8.6, 5, '#7d796f', '#3a3532');
    if (rot < 2) cowSkull(c, x, y - 21, .86);
  };
  S.stove_west = function (c, rot) {
    sqShadow(c, .46); box(c, -.45, -.45, .45, .45, 0, 6, RED);
    [faceY, faceX].forEach(function (f) { f(c, .45, function () { [-14, -5, 4, 13].forEach(function (x) { line(c, [[x, -6], [x, 0]], '#4a1a0e', 1); }); }); });
    flat(c, 6, function () { [-13, -4.4, 4.4, 13].forEach(function (k, i) { line(c, [[-21, k], [21, k]], '#5c2012', .9); [-12, 2, 14].forEach(function (x) { line(c, [[x + (i % 2) * 6, k], [x + (i % 2) * 6, k + 8.6]], '#5c2012', .9); }); }); ell(c, 0, 0, 19, 19, 'rgba(20,12,8,.45)', null); });
    [[-.27, -.27, 0], [-.27, .27, -1], [.27, -.27, 1], [.27, .27, 0]].forEach(function (p) { var q = P(p[0], p[1], 5); cabriole(c, q[0], q[1], 11, p[2], '#5a5650', '#c99a3c'); });
    c.beginPath(); c.moveTo(-20, -39); c.bezierCurveTo(-37, -36, -37, -16, -21, -11); c.ellipse(0, -11, 21, 9, 0, Math.PI, 0, true); c.bezierCurveTo(37, -16, 37, -36, 20, -39); c.closePath(); fs(c, cel(c, -33, 33, IRON));
    c.save(); c.clip(); c.beginPath(); c.moveTo(-36, -14); c.quadraticCurveTo(0, 2, 36, -18); c.lineTo(36, 4); c.lineTo(-36, 4); fs(c, 'rgba(15,10,8,.42)', null); c.restore();
    [[-13.6, 23.6], [-37.4, 23]].forEach(function (b) { c.beginPath(); c.ellipse(0, b[0], b[1], b[1] * .46, 0, .06, Math.PI - .06); fs(c, null, OUT, 4); fs(c, null, '#c99a3c', 2.2); });
    cyl(c, 0, -39, 25, 29, 3, '#55514b'); cyl(c, 0, -42, 29, 29, 2, '#6d6961', '#4f4b46'); c.beginPath(); c.ellipse(0, -44, 27, 12.6, 0, Math.PI * .7, Math.PI * 1.35); fs(c, null, '#a9a498', 1.3);
    hotPlate(c, 17); c.save(); c.translate(0, -44); c.scale(1, .5); for (var i = 0; i < 4; i++) { var a = i * TAU / 8 + .39; line(c, [[-Math.cos(a) * 17, -Math.sin(a) * 17], [Math.cos(a) * 17, Math.sin(a) * 17]], OUT, 2); } ell(c, 0, 0, 6, 6, '#6d6961', OUT, 1.4); c.restore();
    if (rot < 2) askew(c, rot, 16, 9, function () { rr(c, -11, -39.4, 22, 20, 4.6, '#5f5b55', OUT, 1.3); line(c, [[-9, -23], [-9, -36], [-7, -37.6], [7, -37.6]], '#a9a498', 1.1); bellyDoor(c, 0, false); [-35, -25].forEach(function (y) { rr(c, 9, y, 4.6, 3.4, .8, '#c99a3c', OUT, .9); }); rod(c, [[-12.4, -31], [-12.4, -26]], '#c99a3c', 2); });
    else askew(c, rot, 16, 9, function () { ell(c, 0, -29, 10.6, 10.6, '#3d3a36', OUT, 1.2); c.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 3.7 : 8.8; c.lineTo(Math.cos(a) * r, -29 + Math.sin(a) * r); } c.closePath(); fs(c, '#e3b64a', OUT, 1.2); ell(c, 0, -29, 2, 2, '#fbe6a0', OUT, .8); });
    askew(c, rot, -16, 9, function () { horseshoe(c, 0, -29, 7); });
    HOOD.stove_west(c, rot);
  };
  D.stove_west = themeStove('stove_west', { fa: '#e8601c', fb: '#ffd84a', r: 20, h: 13, pot: '#3c6e98', food: '#8e3d1c', bub: '#c8703a',
    under: function (c, rot, t, on) { if (rot < 2) askew(c, rot, 16, 9, function () { bellyDoor(c, t, on); }); },
    over: function (c, rot, t, on) { if (!on) return; var q = w(rot, -.31, 0), p = P(q[0], q[1], 77); for (var i = 0; i < 3; i++) { var k = (t * .5 + i / 3) % 1; puff(c, p[0] + Math.sin(k * 5 + i) * 3, p[1] - k * 20, 2.4 + k * 4, (1 - k) * .6); } } });

  /* pumpkin oven */
  function ovenGrin(c, t, on) {
    var g = on ? .85 + .15 * Math.sin(t * 13) : .5 + .1 * Math.sin(t * 2.4);
    [-1, 1].forEach(function (s) { [[1, '#3a1606'], [.68, on ? '#ffd23a' : '#d8761a'], [.36, on ? '#fffbd8' : '#f2a83a']].forEach(function (q, i) { var k = q[0]; c.save(); if (i) c.globalAlpha = g; path(c, [[s * (8.8 - 7 * k), -7.6 + 5 * k], [s * (8.8 + 6.6 * k), -7.6 + 2.6 * k], [s * (8.8 + 4 * k), -7.6 - 8 * k]]); c.closePath(); fs(c, q[1], i ? null : OUT, 1.4); c.restore(); }); });
    path(c, [[-1.8, 1], [1.8, 1], [0, -2.6]]); c.closePath(); fs(c, '#3a1606', OUT, 1);
    c.beginPath(); c.moveTo(-15.4, 1); c.quadraticCurveTo(0, 6.4, 15.4, 1); c.quadraticCurveTo(14, 18.6, 0, 19); c.quadraticCurveTo(-14, 18.6, -15.4, 1); c.closePath(); fs(c, on ? '#a8260c' : '#3a1206', OUT, 1.6); c.save(); c.clip(); if (on) ell(c, 0, 17, 15, 11, '#e8481a', null); blaze(c, 13, 19, on ? 18 : 7, on ? t : t * .3);
    [[-8, 1.6, 1], [4.6, 2.4, 1], [-2.4, 19, -1]].forEach(function (q) { poly(c, [[q[0] - 2.8, q[1]], [q[0] + 2.8, q[1]], [q[0] + 2.2, q[1] + q[2] * 5], [q[0] - 2.2, q[1] + q[2] * 5]], '#f39a35', OUT, 1.1); }); c.restore();
    c.beginPath(); c.moveTo(-15.4, 1); c.quadraticCurveTo(0, 6.4, 15.4, 1); c.quadraticCurveTo(14, 18.6, 0, 19); c.quadraticCurveTo(-14, 18.6, -15.4, 1); c.closePath(); fs(c, null, OUT, 1.6);
  }
  HOOD.stove_spook = function (c, rot) { // the cut-off lid, tipped up on its hinges
    plane(c, rot, rot < 2 ? -.33 : .33, function () {
      [-9, 9].forEach(function (x) { rr(c, x - 2, -50, 4, 8, .8, '#6a4694', OUT, 1.1); });
      if (rot < 2) {
        c.save(); c.translate(6, -76); c.rotate(.3); rr(c, -2.6, -5, 5.2, 8, 1.4, '#5f7a2c', OUT, 1.4); c.restore(); ell(c, 0, -61, 18.4, 14.4, '#c25d12', OUT, 1.8); ell(c, 0, -61, 15.6, 11.8, '#ffcf7a', OUT, 1.1); ell(c, 1, -60, 11, 7.8, '#f0a43c', null);
        [[-10, -64, -4, -61], [-7, -55, -2, -59], [8, -67, 3, -62], [11, -58, 4, -59], [0, -70, 0, -63]].forEach(function (l) { line(c, [[l[0], l[1]], [l[2], l[3]]], '#c9741c', 1.1); }); [[-5, -65], [6, -57], [-1, -55], [5, -64]].forEach(function (p) { ell(c, p[0], p[1], 1.9, 1.3, '#fbf0d0', OUT, .8); });
      } else { pumpkin(c, 0, -61, 18, 0); c.save(); c.translate(0, -61); c.rotate(-.5); ell(c, 0, 0, 4.8, 4, '#4c6322', OUT, 1.2); rr(c, -2.4, -9, 4.8, 9.6, 1.6, '#5f7a2c', OUT, 1.3); ell(c, 0, -9, 2.6, 1.6, '#9cb35a', OUT, 1); c.restore(); }
    });
  };
  S.stove_spook = function (c, rot) {
    shadow(c, 37); cyl(c, 0, 5, 29, 27, 6, '#3b2856'); c.beginPath(); c.ellipse(0, 3.6, 28.6, 14, 0, .1, Math.PI - .1); fs(c, null, '#e87a1e', 1.6);
    pumpkin(c, 0, -20, 37, 0);
    [-1.3, -.85, -.42, 0, .42, .85, 1.3].forEach(function (a, i) { var x = Math.sin(a) * 27.4, y = -42 + Math.cos(a) * 13.4, k = 3 + (i * 5 % 4) * 1.5; line(c, [[x, y - 1], [x, y + k]], OUT, 6.4); }); [-1.3, -.85, -.42, 0, .42, .85, 1.3].forEach(function (a, i) { var x = Math.sin(a) * 27.4, y = -42 + Math.cos(a) * 13.4, k = 3 + (i * 5 % 4) * 1.5; line(c, [[x, y - 1], [x, y + k]], '#4d3570', 3.8); });
    cyl(c, 0, -40, 28, 29, 4, '#4d3570', '#5d4186'); c.beginPath(); c.ellipse(0, -44, 26.6, 12.4, 0, Math.PI * .7, Math.PI * 1.35); fs(c, null, '#b7a4d0', 1.3); hotPlate(c, 19);
    c.save(); c.translate(0, -44); c.scale(1, .5); for (var i = 0; i < 4; i++) { var a = i * TAU / 8 + .39; line(c, [[-Math.cos(a) * 19, -Math.sin(a) * 19], [Math.cos(a) * 19, Math.sin(a) * 19]], OUT, 1.7); } [7, 13.6].forEach(function (r) { c.beginPath(); for (var i = 0; i <= 8; i++) { var a = i * TAU / 8 + .39, m = a - TAU / 16; if (i) c.quadraticCurveTo(Math.cos(m) * r * .8, Math.sin(m) * r * .8, Math.cos(a) * r, Math.sin(a) * r); else c.moveTo(Math.cos(a) * r, Math.sin(a) * r); } fs(c, null, OUT, 1.6); }); c.restore();
    if (rot < 2) askew(c, rot, 14, -14, function () { ovenGrin(c, 0, false); });
    else askew(c, rot, 14, -14, function () { rr(c, -11, -7, 22, 18, 2, '#6a4694', OUT, 1.3); for (var i = 0; i < 3; i++) line(c, [[-7, -2.4 + i * 4.4], [7, -2.4 + i * 4.4]], OUT, 2); [[-11, -3], [-11, 6], [11, -3], [11, 6]].forEach(function (p) { line(c, [[p[0] - 2.6, p[1] - 1], [p[0] + 2.6, p[1] + 1]], '#fbe6c8', 1.3); }); [-5, 5].forEach(function (x) { [-7, 11].forEach(function (y) { line(c, [[x, y - 2.4], [x, y + 2.4]], '#fbe6c8', 1.3); }); }); });
    askew(c, rot, -19, -16, function () { if (rot % 2) c.scale(-1, 1); function v() { c.beginPath(); c.moveTo(9, 17); c.bezierCurveTo(-2, 16, 6, 4, -2, 2); c.bezierCurveTo(-9, 0, -7, -8, -2, -6); } v(); fs(c, null, OUT, 4); v(); fs(c, null, '#6f8f34', 2); [[2, 6, 1], [-4, 4, -1]].forEach(function (l) { c.save(); c.translate(l[0], l[1]); c.scale(l[2], 1); poly(c, [[0, 0], [2, -5], [5, -4.4], [8, -7], [9, -2.6], [12, 0], [8, 2], [6, 4.4], [4, 2]], '#6f8f34', OUT, 1.2); line(c, [[1, 0], [8, -1.6]], '#3f5a1a', .9); c.restore(); }); });
    HOOD.stove_spook(c, rot);
  };
  D.stove_spook = themeStove('stove_spook', { fa: '#8a4fc4', fb: '#f2b8ff', r: 21, h: 12, pot: '#3f3a4a', food: '#7ed04a', bub: '#c4ee8a', steam: '#dcf0c0',
    under: function (c, rot, t, on) { if (rot < 2) askew(c, rot, 14, -14, function () { ovenGrin(c, t, on); }); } });

  /* dragon hearth */
  function dragonFire(c, rot, t, on) { front(c, rot, .42, function () { c.save(); c.beginPath(); c.rect(-15, -28, 30, 19); fs(c, on ? '#8e1c0b' : '#33100a', null); c.clip(); if (on) ell(c, 0, -9, 15, 10, '#d8401a', null); blaze(c, 15, -8.6, on ? 19 : 7, on ? t : t * .3); c.restore(); }); }
  function dragonTeeth(c, rot) { front(c, rot, .5, function () { [[-13, 9, 2.6], [-7.6, 5.4, 2], [-2.6, 4, 1.8], [2.6, 4, 1.8], [7.6, 5.4, 2], [13, 9, 2.6]].forEach(function (q) { poly(c, [[q[0] - q[2], -29], [q[0] + q[2], -29], [q[0], -29 + q[1]]], '#c3c9ca', OUT, 1.1); }); [-10.4, -5, 0, 5, 10.4].forEach(function (x) { poly(c, [[x - 2, -9], [x + 2, -9], [x, -14]], '#aeb4b6', OUT, 1.1); }); }); }
  function dragonMuzzle(c, rot) {
    var q; dragonFire(c, rot, 0, false); [-1, 1].forEach(function (s) { lbox(c, rot, .42, s > 0 ? .29 : -.36, .47, s > 0 ? .36 : -.29, 8, 30, '#8b887e'); });
    lbox(c, rot, .42, -.36, .5, .36, 4, 9, '#b9b7ab'); lbox(c, rot, .42, -.36, .5, .36, 29, 39, '#c0beb1'); dragonTeeth(c, rot);
    front(c, rot, .5, function () { [-1, 1].forEach(function (s) { ell(c, s * 8.4, -36.6, 5.6, 4.4, '#c0beb1', OUT, 1.2); c.beginPath(); c.moveTo(s * 5, -34.6); c.quadraticCurveTo(s * 9, -40, s * 12, -35.6); c.quadraticCurveTo(s * 8.6, -36, s * 5, -34.6); c.closePath(); fs(c, OUT, OUT, 1.2); line(c, [[s * 13, -36.4], [s * 15.6, -32]], '#5d5b56', 1.2); ell(c, s * 15, -2.6, 6, 4.2, '#a3a096', OUT, 1.3); [-3.4, 0, 3.4].forEach(function (k) { poly(c, [[s * 15 + k - 1.5, -2.4], [s * 15 + k + 1.5, -2.4], [s * 15 + k, 2.2]], '#4a4743', OUT, .9); }); }); line(c, [[0, -37], [0, -31]], '#5d5b56', 1.1); });
  }
  HOOD.stove_castle = function (c, rot) {
    extrude(c, rot, -.46, -.38, function (c) { c.beginPath(); c.moveTo(-20, -43); c.lineTo(-20, -56); c.quadraticCurveTo(-19, -64, -10, -65); c.lineTo(-4, -65); c.lineTo(0, -71); c.lineTo(4, -65); c.lineTo(10, -65); c.quadraticCurveTo(19, -64, 20, -56); c.lineTo(20, -43); c.closePath(); }, '#6c6a63', function (c, f) {
      if (f) [-1, 1].forEach(function (s) {
        ell(c, s * 9.4, -51.4, 6.4, 5, '#ffb02e', OUT, 1.4); ell(c, s * 8.8, -51, 1.3, 4, OUT, null); poly(c, [[s * 2.4, -51], [s * 3.4, -55.6], [s * 15.6, -60], [s * 17, -54.6]], '#c6c3b6', OUT, 1.2); line(c, [[s * 5, -46.6], [s * 15, -47.6]], '#5d5b56', 1.1);
      }); else [-46, -53].forEach(function (y, i) { line(c, [[-18, y], [18, y]], '#5d5b56', 1); [-11, 0, 11].forEach(function (x) { line(c, [[x + i * 5, y], [x + i * 5, y - 6]], '#5d5b56', 1); }); });
      [[0, -66, 4], [0, -58, 3.4], [0, -50.6, 3]].forEach(function (p) { poly(c, [[p[0] - p[2], p[1] + 3], [p[0], p[1] - 4], [p[0] + p[2], p[1] + 3], [p[0], p[1] + 5]], '#9c2430', OUT, 1.1); });
    }, STONE);
    plane(c, rot, rot < 2 ? -.38 : .46, function () { [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(s * 12, -63); c.quadraticCurveTo(s * 19, -62, s * 23.6, -70); c.quadraticCurveTo(s * 28, -56, s * 18.4, -55.4); c.closePath(); fs(c, '#dccfa8', OUT, 1.6); line(c, [[s * 15.4, -62.4], [s * 18.6, -57]], '#8f8362', 1.1); line(c, [[s * 18.4, -63], [s * 22, -58.6]], '#8f8362', 1.1); line(c, [[s * 21, -65.6], [s * 24.4, -62.4]], '#8f8362', 1); }); });
  };
  S.stove_castle = function (c, rot) {
    function joints(c) { [-31, -22, -13].forEach(function (y) { line(c, [[-20, y], [20, y]], '#5d5b56', 1); }); [[-9, -39, -31], [8, -39, -31], [0, -31, -22], [14, -31, -22], [-13, -31, -22], [-7, -22, -13], [10, -22, -13], [1, -13, -5], [-14, -13, -5]].forEach(function (l) { line(c, [[l[0], l[1]], [l[0], l[2]]], '#5d5b56', 1); }); }
    sqShadow(c, .46); if (rot > 1) dragonMuzzle(c, rot); box(c, -.45, -.45, .45, .45, 0, 5, '#77756f'); box(c, -.42, -.42, .42, .42, 5, 40, STONE);
    side(c, rot, .42, function () { clipRect(c, -20, -39, 40, 34, function () { for (var j = 0; j < 6; j++) for (var i = -3; i < 4; i++) { var x = i * 8 + (j % 2) * 4, y = -8.6 - j * 6; c.beginPath(); c.moveTo(x - 4, y - 7); c.lineTo(x - 4, y - 1); c.quadraticCurveTo(x - 3.4, y + 3, x, y + 5); c.quadraticCurveTo(x + 3.4, y + 3, x + 4, y - 1); c.lineTo(x + 4, y - 7); c.closePath(); fs(c, ['#98968c', '#aaa89d', '#8b887e', '#a3a096'][(i * 3 + j * 5 + 30) % 4], OUT, 1); line(c, [[x - 2.4, y - 3], [x - 2, y]], 'rgba(255,253,240,.6)', 1); } }); });
    back(c, rot, .42, function () { joints(c); archPath(13, 27, 6)(c); fs(c, '#2a1a10', OUT, 1.5); [[-8, -10], [0, -10], [8, -10], [-4, -17], [4, -17], [0, -24]].forEach(function (p, i) { ell(c, p[0], p[1], 4.2, 4, i % 2 ? '#d9ad68' : '#c98a4c', OUT, 1.2); ell(c, p[0], p[1], 2.2, 2, null, '#8a4f28', .9); }); });
    box(c, -.46, -.46, .46, .46, 39, 44, '#a3a096'); if (rot < 2) dragonMuzzle(c, rot);
    flat(c, 44, function () { rr(c, -16, -16, 33, 33, 2, '#231d1a', OUT, 1.2); blotch(c, 0, 0, 15, 15, '#b3200f', 3); blotch(c, 1, 1, 9, 9, '#ff8a2a', 8); [-10, -3.4, 3.4, 10].forEach(function (k) { line(c, [[-15.4, k], [16, k]], OUT, 3.2); line(c, [[-15, k - .5], [15.6, k - .5]], '#85817a', 1.1); }); [-7, 7].forEach(function (k) { line(c, [[k, -15.4], [k, 16]], OUT, 2.4); }); [[-18.6, -18.6], [18.8, -18.6], [-18.6, 18.8], [18.8, 18.8]].forEach(function (p) { stud(c, p[0], p[1], 1.5, '#aeb4b6'); }); });
    HOOD.stove_castle(c, rot);
  };
  D.stove_castle = themeStove('stove_castle', { fa: '#e8501c', fb: '#ffd84a', r: 20, h: 10, pot: '#5b5f66', food: '#a8242c', bub: '#e8765a',
    under: function (c, rot, t, on) {
      dragonFire(c, rot, t, on); dragonTeeth(c, rot); if (rot > 1) return;
      if (on) plane(c, rot, -.38, function () { c.save(); c.globalAlpha = .5 + .3 * Math.sin(t * 9); [-1, 1].forEach(function (s) { ell(c, s * 9.4, -50, 4.8, 3, '#fff08a', null); ell(c, s * 8.8, -50.4, 1.2, 3.2, OUT, null); }); c.restore(); });
    },
    over: function (c, rot, t, on) {
      if (rot > 1 || !on) return;
      for (var i = 0; i < 4; i++) { var k = (t * .9 + i / 4) % 1; c.save(); c.globalAlpha = Math.min(1, (1 - k) * 2); front(c, rot, .5 + k * .16, function () { flame(c, [-7, 6, -2, 9][i], -10 - k * 5, .72 - k * .4, t + i); }); c.restore(); }
      front(c, rot, .52, function () { [-7.4, 7.4].forEach(function (x, i) { var k = (t * .6 + i * .5) % 1; puff(c, x + Math.sin(k * 5) * 2, -35 - k * 12, 1.6 + k * 2.6, (1 - k) * .7); }); });
    } });

  /* steam range */
  function boilerAt(rot, z) { var q = w(rot, -.29, rot % 2 ? -.25 : .25); return P(q[0], q[1], z); }
  function firePort(c, t, on) { ell(c, 0, -19, 8.6, 8.6, on ? '#8e1c0b' : '#33140a', OUT, 1.2); c.save(); c.clip(); if (on) ell(c, 0, -13, 8, 6, '#e8481a', null); blaze(c, 8, -10.6, on ? 14 : 6, on ? t : t * .3); c.restore(); [-1, 1].forEach(function (s) { line(c, [[s * 3, -27], [s * 3, -11]], OUT, 1.6); }); line(c, [[-8, -19], [8, -19]], OUT, 1.6); c.beginPath(); c.arc(0, -19, 6.6, 3.5, 4.5); fs(c, null, 'rgba(255,240,215,.75)', 1.3); }
  HOOD.stove_steam = function (c, rot) {
    var p = boilerAt(rot, 44), x = p[0], y = p[1], m = rot % 2 ? -1 : 1, a = w(rot, -.38, m * .1), b = w(rot, -.38, -m * .36), e = P(a[0], a[1], 53), f = P(b[0], b[1], 53);
    function pipes() { rod(c, [e, f, [f[0], f[1] + 8]], '#e0ab3a', 4); ell(c, f[0], f[1] + 8.6, 4.4, 2.4, '#b8772e', OUT, 1.1); var g = [(e[0] + f[0]) / 2, (e[1] + f[1]) / 2]; rod(c, [g, [g[0], g[1] - 8]], '#e0ab3a', 2.4); rr(c, g[0] - 2.6, g[1] - 15, 5.2, 8, 1.6, COPPER, OUT, 1.2); line(c, [[g[0] - 1.6, g[1] - 10.4], [g[0] + 1.6, g[1] - 10.4]], OUT, 1.3); stud(c, g[0], g[1] - 16.4, 1.7, '#f0cc6a'); }
    if (rot < 2) pipes();
    cyl(c, x, y, 11, 11, 3, '#e0ab3a'); cyl(c, x, y - 3, 10, 10, 17, COPPER); c.beginPath(); c.moveTo(x - 10, y - 20); c.bezierCurveTo(x - 9, y - 32, x + 9, y - 32, x + 10, y - 20); c.ellipse(x, y - 20, 10, 5, 0, 0, Math.PI); c.closePath(); fs(c, cel(c, x - 10, x + 10, COPPER));
    c.beginPath(); c.ellipse(x, y - 20, 10.4, 5, 0, .02, Math.PI - .02); fs(c, null, OUT, 3.8); fs(c, null, '#e0ab3a', 2.1); cyl(c, x, y - 27, 4.2, 4.2, 9, '#b8772e'); cyl(c, x, y - 36, 4.4, 6.6, 4, '#e0ab3a', OUT);
    if (rot < 2) dial(c, x - m * 1.4, y - 8, 7, 2.6); else { [-6, 0, 6].forEach(function (k) { stud(c, x + k, y - 5 + Math.abs(k) * -.3, 1.1, '#f0cc6a'); }); pipes(); }
  };
  S.stove_steam = function (c, rot) {
    sqShadow(c, .46); corners(.38, function (x, y) { var p = P(x, y); ell(c, p[0], p[1] - 1.4, 5, 4, '#b8772e', OUT, 1.2); }); box(c, -.45, -.45, .45, .45, 3, 8, '#b8772e'); box(c, -.42, -.42, .42, .42, 8, 40, COPPER); box(c, -.46, -.46, .46, .46, 39, 44, '#d09a3a');
    [faceY, faceX].forEach(function (f) { f(c, .46, function () { [-18, -9, 0, 9, 18].forEach(function (x) { stud(c, x, -41.4, 1.2, '#f6dc8a'); }); }); });
    front(c, rot, .42, function () { panel(c, -18, -36, 36, 27, '#6f3f2a'); ell(c, 0, -19, 11.6, 11.6, '#e0ab3a', OUT, 1.3); for (var i = 0; i < 8; i++) stud(c, Math.cos(i * TAU / 8 + .39) * 10.1, -19 + Math.sin(i * TAU / 8 + .39) * 10.1, 1, '#f6dc8a'); firePort(c, 0, false); rod(c, [[-15.6, -10], [-15.6, -33], [15.6, -33], [15.6, -10]], '#d9843f', 3); [[-15.6, -33], [15.6, -33]].forEach(function (p) { stud(c, p[0], p[1], 2.5, '#e0ab3a'); }); });
    back(c, rot, .42, function () { panel(c, -18, -36, 36, 27, '#6f3f2a'); rod(c, [[-12, -9], [-12, -28], [4, -28], [4, -16], [13, -16], [13, -36]], '#e0ab3a', 3.4); [[-12, -28], [4, -28], [4, -16], [13, -16]].forEach(function (p) { stud(c, p[0], p[1], 2.7, '#f0cc6a'); }); ell(c, -4, -28, 5.4, 5.4, null, OUT, 4.4); ell(c, -4, -28, 5.4, 5.4, null, '#c22f2b', 2.2); line(c, [[-9, -28], [1, -28]], '#c22f2b', 1.6); line(c, [[-4, -33], [-4, -23]], '#c22f2b', 1.6); });
    side(c, rot, .42, function () { panel(c, -18, -36, 36, 27, '#6f3f2a'); cog(c, -5, -23, 10, 10, '#e0ab3a', .1); cog(c, 9.6, -16.6, 6.4, 8, '#aeb4b6', .3); cog(c, 10.4, -29.4, 5, 7, COPPER, .1); [[-15.6, -33.6], [-15.6, -11.4]].forEach(function (p) { stud(c, p[0], p[1], 1.2, '#f0cc6a'); }); });
    flat(c, 44, function () { rr(c, -18, -18, 37, 37, 2, '#4a3026', OUT, 1.1); line(c, [[-16.4, 17], [-16.4, -16.4], [17, -16.4]], '#9a6a4a', .9); grate(c); });
    HOOD.stove_steam(c, rot);
  };
  D.stove_steam = themeStove('stove_steam', { fa: '#e8601c', fb: '#ffd84a', r: 18, h: 13, pot: '#d8a03a', food: '#a8431c', bub: '#e8955a', grip: '#5a3222',
    under: function (c, rot, t, on) {
      if (rot > 1) return; front(c, rot, .42, function () { firePort(c, t, on); });
      var p = boilerAt(rot, 52); dial(c, p[0] - (rot ? -1.4 : 1.4), p[1], 7, on ? -.5 + .22 * Math.sin(t * 19) + .2 * Math.sin(t * 7) : 2.6 + .05 * Math.sin(t * 3));
    },
    over: function (c, rot, t, on) {
      var p = boilerAt(rot, 86), i, k; if (!on) { k = t * .22 % 1; puff(c, p[0], p[1] - k * 12, 1.6 + k * 2, (1 - k) * .4); return; }
      for (i = 0; i < 4; i++) { k = (t * .7 + i / 4) % 1; puff(c, p[0] + Math.sin(k * 4 + i) * 4, p[1] - k * 26, 3 + k * 6, (1 - k) * .85); }
    } });

  /* laser oven */
  function laserPort(c, t, on) {
    rr(c, -14, -32, 28, 15, 3, on ? '#7a1430' : '#1d5c74', OUT, 1.2); c.save(); c.clip(); for (var i = -2; i < 3; i++) line(c, [[i * 6, -32], [i * 6, -17]], on ? 'rgba(255,120,140,.5)' : 'rgba(79,224,234,.4)', .8); line(c, [[-14, -24.5], [14, -24.5]], on ? 'rgba(255,120,140,.5)' : 'rgba(79,224,234,.4)', .8);
    var x = Math.sin(t * (on ? 4 : 1)) * 10; line(c, [[x, -33], [x, -16]], on ? 'rgba(255,90,110,.5)' : 'rgba(79,224,234,.4)', 5); line(c, [[x, -33], [x, -16]], on ? '#ffe0e4' : '#c9ffff', 1.4); c.restore(); gleam(c, -13.4, -31.4, 26, 14, .28);
  }
  function domePath(c) { c.beginPath(); c.moveTo(-28, -45); c.bezierCurveTo(-29, -72, -17, -86, 0, -86); c.bezierCurveTo(17, -86, 29, -72, 28, -45); c.ellipse(0, -45, 28, 14, 0, 0, Math.PI); c.closePath(); }
  S.stove_space = function (c, rot) {
    sqShadow(c, .46); box(c, -.38, -.38, .38, .38, 0, 5, DARK); box(c, -.42, -.42, .42, .42, 5, 38, WHITE); box(c, -.44, -.44, .44, .44, 34, 38, DARK); box(c, -.46, -.46, .46, .46, 38, 44, '#f0f4f5');
    [faceY, faceX].forEach(function (f) { f(c, .44, function () { line(c, [[-19, -36], [19, -36]], CYAN, 1.6); }); });
    front(c, rot, .42, function () { rr(c, -17.4, -33.4, 34.8, 26, 4, DARK, OUT, 1.2); laserPort(c, .4, false); ['#c22f2b', '#f0b52e', '#7ed04a'].forEach(function (k, i) { ell(c, -11 + i * 5.4, -12, 2, 2, k, OUT, 1); }); rr(c, 4, -14, 10, 4, 1, '#123640', OUT, .9); line(c, [[5.6, -12], [11.6, -12]], CYAN, 1.3); });
    side(c, rot, .42, function () { panel(c, -16.6, -32.6, 33.2, 24, '#d3dcdf', 3); poly(c, [[0, -31], [12.4, -11], [-12.4, -11]], '#f0b52e', OUT, 1.6); for (var i = 0; i < 8; i++) { var a = i * TAU / 8; line(c, [[-2, -17], [-2 + Math.cos(a) * 4, -17 + Math.sin(a) * 4]], OUT, 1.2); } line(c, [[-2, -17], [7, -17]], OUT, 1.8); ell(c, -2, -17, 1.6, 1.6, OUT, null); });
    back(c, rot, .42, function () { panel(c, -17, -32.6, 34, 24, '#c3ced3', 2); for (var i = 0; i < 4; i++) line(c, [[-13, -28.6 + i * 3.4], [1, -28.6 + i * 3.4]], OUT, 1.6); rr(c, 4, -30, 10, 9, 1.4, '#33404c', OUT, 1.1); poly(c, [[10, -29], [6.6, -25], [9, -25], [7.6, -21.6], [12, -26.4], [9.4, -26.4]], '#f0b52e', OUT, .7); rod(c, [[-10, -9], [-10, -14], [9, -14], [9, -20]], '#c22f2b', 2.4); });
    flat(c, 44, function () { [[-19, -19], [19, 19]].forEach(function (p) { stud(c, p[0], p[1], 1.6, '#aebac0'); }); });
    ell(c, 0, -44, 29.4, 14.7, '#aebac0', OUT, 1.4); ell(c, 0, -45, 27, 13.2, DARK, OUT, 1.2); ell(c, 0, -45, 20, 9.8, null, CYAN, 1.3); ell(c, 0, -45, 11, 5.4, '#1d5c74', CYAN, 1.2); [-1, 1].forEach(function (s) { line(c, [[s * 13, -45], [s * 23, -45]], CYAN, 1.1); });
    [-1, 1].forEach(function (s) { // laser arms stand on the two outer corners, so they look the same from every side
      cyl(c, s * 37, -43, 5, 4.4, 4, DARK); rod(c, [[s * 37, -47], [s * 40, -59], [s * 36, -67]], '#aebac0', 3.6); stud(c, s * 40, -59, 2.6, '#e2872a');
      c.save(); c.translate(s * 33, -69); c.scale(s, 1); c.rotate(-.6); rr(c, -7.6, -4.6, 15, 9.2, 3.6, WHITE, OUT, 1.6); rr(c, -3, -4.6, 3.4, 9.2, .4, DARK, OUT, 1); rr(c, 6.4, -2.6, 3.6, 5.2, 1, '#e2872a', OUT, 1.1); line(c, [[1.6, -2.6], [5, -2.6]], '#fff', 1.2); ell(c, -8, 0, 2.2, 3.2, '#ff5a72', OUT, 1.2); c.restore();
    });
  };
  D.stove_space = themeStove('stove_space', { r: 14, h: 10, pot: '#8fa3b0', food: '#7ed04a', bub: '#d8ff9a', steam: '#d8ffff',
    under: function (c, rot, t, on) { front(c, rot, .42, function () { laserPort(c, t, on); }); c.save(); c.globalAlpha = on ? .6 + .3 * Math.sin(t * 11) : .25 + .2 * Math.sin(t * 2.4); ell(c, 0, -45, 20, 9.8, on ? 'rgba(255,90,110,.5)' : null, on ? '#ff9aa8' : '#e9ffff', 1.6); c.restore(); },
    over: function (c, rot, t, on) {
      if (on) [-1, 1].forEach(function (s) { var a = [s * 25.6, -64], b = [s * 12.4, -53 + Math.sin(t * 5 + s) * 1.6], g = .75 + .25 * Math.sin(t * 31 + s); line(c, [a, b], 'rgba(255,60,90,.35)', 6.4 * g); line(c, [a, b], '#ff3a5c', 3.2); line(c, [a, b], '#fff0f0', 1.2); for (var i = 0; i < 5; i++) { var q = (t * 2.6 + i / 5) % 1, k = i * 1.26 + s; line(c, [[b[0] + Math.cos(k) * q * 6, b[1] + Math.sin(k) * q * 6], [b[0] + Math.cos(k) * (q * 6 + 2.4), b[1] + Math.sin(k) * (q * 6 + 2.4)]], '#ffe27a', 1.3 * (1 - q) + .3); } ell(c, b[0], b[1], 2.6 * g, 2.6 * g, '#fff6d8', null); });
      domePath(c); fs(c, on ? 'rgba(255,170,190,.07)' : 'rgba(150,240,250,.2)', OUT, 1.7); c.save(); domePath(c); c.clip(); c.beginPath(); c.moveTo(-23, -48); c.bezierCurveTo(-24, -66, -17, -78, -8, -81); c.bezierCurveTo(-15, -74, -18, -64, -17, -46); c.closePath(); fs(c, 'rgba(255,255,255,.55)', null); line(c, [[22, -52], [21, -64], [17, -72]], 'rgba(255,255,255,.6)', 1.8); c.restore(); cyl(c, 0, -84, 5, 4, 3, DARK); ell(c, 0, -88, 2.6, 2.6, on ? '#ff5a72' : CYAN, OUT, 1.1);
    } });
  /* themed stoves end */
  /* themed fridges, sinks and tombstones */
  function cryst(c, x, y, r, col) { [0, 1.047, 2.094].forEach(function (a) { line(c, [[x - Math.cos(a) * r, y - Math.sin(a) * r], [x + Math.cos(a) * r, y + Math.sin(a) * r]], col, 1); }); }
  function icicle(c, x, y, len, wd) { poly(c, [[x - wd, y], [x + wd, y], [x + wd * .2, y + len]], '#cfeefa', OUT, 1); line(c, [[x - wd * .3, y + 1], [x, y + len * .6]], '#ffffff', 1); }
  function haloG(c, x, y, r, rgb, a) { var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)'); ell(c, x, y, r, r, g, null); }
  function drop(c, x, y, r, col) { c.beginPath(); c.moveTo(x, y - r * 2); c.quadraticCurveTo(x + r * 1.5, y, x, y + r); c.quadraticCurveTo(x - r * 1.5, y, x, y - r * 2); c.closePath(); fs(c, col, OUT, 1); }
  S.fridge_xmas = function (c, rot) {
    var ICE = ['#a9d9ee', '#bfe6f5', '#98cde6', '#b4e0f2'];
    sqShadow(c, .44); box(c, -.42, -.42, .42, .42, 0, 6, '#eef4f6'); box(c, -.38, -.38, .38, .38, 5, 90, '#a9d9ee');
    [faceY, faceX].forEach(function (f, k) { f(c, .38, function () {
      for (var j = 0; j < 7; j++) { var y = -89 + j * 11.9, o = j % 2 ? 0 : -6, x; for (x = -18 + o; x < 18; x += 12) { var a = Math.max(-18, x), b = Math.min(18, x + 12); rr(c, a + .4, y, b - a - .8, 11.3, 1.6, shade(ICE[(j * 3 + Math.round(x / 6) + 40) % 4], k ? -.16 : 0), '#4f8cab', 1); line(c, [[a + 2, y + 2.4], [b - 3, y + 2.4]], 'rgba(255,255,255,.8)', 1.1); } }
    }); });
    front(c, rot, .385, function () {
      archPath(15.6, 80, 6)(c); fs(c, '#eaf7fc', OUT, 1.4); [-13, -24, -35, -46, -57].forEach(function (y) { [-1, 1].forEach(function (s) { line(c, [[s * 15.2, y], [s * 11.6, y]], '#4f8cab', 1); }); }); [-2.6, -2.1, -1.57, -1.04, -.54].forEach(function (a) { line(c, [[Math.cos(a) * 11.6, -64.4 + Math.sin(a) * 11.6], [Math.cos(a) * 15.2, -64.4 + Math.sin(a) * 15.2]], '#4f8cab', 1); });
      archPath(11.6, 76, 9)(c); fs(c, '#2f7ea6', OUT, 1.2); c.save(); c.clip(); poly(c, [[-12, -80], [4, -80], [-12, -40]], '#4a9cc2', null);
      // frozen dinner: a fish and somebody's foot
      c.save(); c.translate(-1, -60); c.rotate(-.35); poly(c, [[5, 0], [10, -4.6], [9, 0], [10, 4.6]], '#8fa9b8', OUT, 1); ell(c, 0, 0, 7, 4.2, '#a9c3cf', OUT, 1.1); ell(c, 0, 1.4, 5, 2, '#dcebf0', null); [[-4.8, -2.2], [-3, -.4]].forEach(function (p, i) { line(c, [[p[0], p[1]], [p[0] + 1.8, p[1] + 1.8]], OUT, .9); line(c, [[p[0] + 1.8, p[1]], [p[0], p[1] + 1.8]], OUT, .9); }); c.restore();
      rr(c, -5, -43, 8, 17, 2, '#8fb865', OUT, 1.2); ell(c, -1, -43, 4, 1.8, '#c9485a', OUT, 1); ell(c, -1, -43, 1.6, .9, BONE, null); c.beginPath(); c.moveTo(-5, -30); c.quadraticCurveTo(-8, -20, -4, -19); c.lineTo(7, -19); c.quadraticCurveTo(9, -24, 3, -28); c.closePath(); fs(c, '#8fb865', OUT, 1.2); [0, 2.8, 5.4].forEach(function (x) { ell(c, x + 1.6, -20.4, 1.6, 1.5, '#a9cf7e', OUT, .8); }); line(c, [[-4.4, -33], [2.4, -33]], '#5f8c38', 1);
      poly(c, [[-12, -34], [12, -62], [12, -52], [-12, -24]], 'rgba(235,250,255,.38)', null); poly(c, [[-12, -20], [12, -48], [12, -45], [-12, -17]], 'rgba(235,250,255,.38)', null); [[7, -40], [-7, -50], [6, -70]].forEach(function (p) { ell(c, p[0], p[1], 1.2, 1.2, null, '#d5f2fb', .8); }); c.restore();
      cane(c, [[13.4, -30], [13.4, -50], [12.4, -53.6], [9.4, -54.4], [7, -52]], 3.4);
    });
    back(c, rot, .385, function () { rr(c, -12, -72, 24, 15, 1.4, '#c4282a', OUT, 1.2); text(c, 'NORTH', 0, -67.6, 6, '#fbf3dc', null, 0, 20); text(c, 'POLE', 0, -61.4, 6, '#fbf3dc', null, 0, 20); [[-8, -40], [8, -30], [-4, -18]].forEach(function (p) { cryst(c, p[0], p[1], 4, '#f4fcff'); }); });
    side(c, rot, .385, function () { holly(c, 0, -66, 1.1); cryst(c, -9, -44, 4.4, '#f4fcff'); cryst(c, 8, -32, 3.6, '#f4fcff'); poly(c, [[-4, -24], [1, -20], [-1, -15], [4, -10]], null, '#4f8cab', 1); });
    // snow cap with scallops and icicles over both faces
    box(c, -.41, -.41, .41, .41, 89, 95, '#eef5f8'); [faceY, faceX].forEach(function (f) { f(c, .415, function () { [[-14, 11], [-5, 15], [5, 9], [15, 13]].forEach(function (p) { icicle(c, p[0], -88, p[1], 2); }); fur(c, [[-17, -89], [-11.6, -87.6], [-6, -89], [0, -87.4], [6, -89], [11.6, -87.6], [17, -89]], 3.4); }); });
    ell(c, 0, -97, 27, 12.6, '#c9dbe6', OUT); c.save(); c.clip(); ell(c, -3, -99.4, 26, 11.4, '#fafdfe', null); c.restore(); [[-9, -102, 8], [8, -97, 9], [-4, -94, 6]].forEach(function (p) { c.beginPath(); c.ellipse(p[0], p[1], p[2], p[2] * .4, 0, .2, 2.6); fs(c, null, '#c9dbe6', 1.6); }); cryst(c, 12, -103, 2.6, '#a9d9ee');
  };
  S.fridge_lab = function (c, rot) {
    sqShadow(c, .42); box(c, -.36, -.36, .36, .36, 0, 6, '#4b565e'); box(c, -.39, -.39, .39, .39, 5, 102, LAB);
    front(c, rot, .39, function () {
      panel(c, -17.4, -100, 34.8, 12, '#93a1a9'); rr(c, -15, -98, 17, 8, 1, '#12261c', OUT, 1); text(c, '-13\u00b0', -6.6, -93.6, 7, GLOW); [[6, '#d8322e'], [10, '#f0cc4a'], [14, GLOW]].forEach(function (b) { ell(c, b[0], -94, 1.6, 1.6, b[1], OUT, .9); });
      rr(c, -17.4, -87, 34.8, 69, 2, '#d3dbde', OUT, 1.2); rr(c, -14.6, -84, 27, 63, 1.6, '#1d3a33', OUT, 1.1);
      clipRect(c, -14, -83.4, 25.8, 61.8, function () {
        [-73, -53, -32].forEach(function (y) { haloG(c, -1, y, 15, '141,240,106', .55); });
        [-64, -43.6].forEach(function (y) { c.fillStyle = '#93a1a9'; c.fillRect(-15, y, 28, 2.2); line(c, [[-15, y + 2.6], [13, y + 2.6]], OUT, .9); });
        jar(c, -1, -64, 15.4, '#a6e87a'); brain(c, -1, -70, .27, '#f09aae'); jar(c, 8, -64, 9, '#d8b04a');
        jar(c, -8, -43.8, 14, '#7fd0c8', function (x, y) { eye(c, x, y - 1.6, 2.5, '#c22f2b'); eye(c, x + .4, y + 3, 2.2, '#3f8ad0'); }); jar(c, 4.4, -43.8, 15, '#d5a0e0', function (x, y) { ell(c, x, y, 2.4, 3, '#f4c9a0', OUT, .9); line(c, [[x - 1, y - 1], [x + 1, y + 1]], '#a85a3a', .9); });
        // the hand, waving
        rr(c, -10, -38, 18, 16, 2, '#d6efe6', OUT, 1); rr(c, -8.8, -35, 15.6, 12.4, 1.4, '#8df06a', null); [[-5, -30, -7, -34], [-2.4, -30, -3, -36], [.4, -30, 1, -36], [2.6, -28.6, 5, -32.6]].forEach(function (f) { line(c, [[f[0], f[1]], [f[2], f[3]]], OUT, 3.8); line(c, [[f[0], f[1]], [f[2], f[3]]], '#7f9c62', 2.2); }); rr(c, -6, -31, 9, 8, 2.4, '#7f9c62', OUT, 1); line(c, [[-5, -31], [2, -31]], '#7f9c62', 1.6); line(c, [[-4, -25.4], [1.6, -25.4]], '#c9485a', 1.4); rr(c, -11, -40.4, 20, 3, .6, '#4b565e', OUT, .9);
        gleam(c, -14, -83, 26, 62, .2);
      });
      rod(c, [[15, -66], [15, -42]], '#e6ecee', 2.4); [-66, -42].forEach(function (y) { stud(c, 15, y, 1.7, '#87939b'); });
      panel(c, -17.4, -16.6, 34.8, 10.6, '#93a1a9'); text(c, 'NOT LUNCH', 0, -11.2, 6, '#8e1c18', null, 0, 30);
    });
    back(c, rot, .39, function () { panel(c, -15, -95, 30, 58, '#87939b'); for (var i = 0; i < 8; i++) rod(c, [[-11, -89 + i * 6.6], [11, -89 + i * 6.6]], '#c98a4c', 1.6); vents(c, '#5f6b72'); });
    side(c, rot, .39, function () { panel(c, -15.6, -97, 31.2, 88, '#9caab1', 2); gleam(c, -14, -96, 28, 86, .2); poly(c, [[-2, -92], [9.6, -72], [-13.6, -72]], '#f0cc4a', OUT, 1.5); skull(c, -2, -78.6, .5); rr(c, 9.6, -60, 4.4, 27, 2.2, '#f7f3e4', OUT, 1); line(c, [[11.8, -56], [11.8, -36]], '#c9d0d2', 1.6); line(c, [[11.8, -42], [11.8, -34]], '#d8322e', 1.8); ell(c, 11.8, -33.6, 3, 3, '#d8322e', OUT, 1); [-54, -50, -46, -42].forEach(function (y) { line(c, [[7.6, y], [9.4, y]], OUT, .8); }); poly(c, [[-11, -54], [4, -55], [5, -38], [-10, -37]], '#fbf3dc', OUT, 1); text(c, 'WHO ATE', -3, -49.6, 4.4, OUT, null, 0, 12); text(c, 'BOB?', -3, -43.4, 6, '#c22f2b', null, 0, 12); });
    box(c, -.22, -.22, .22, .22, 102, 106, '#6f7c84'); drip(c, -14, -92, 8, 2, SLIME); goo(c, -13, -95, 5, 2.6, SLIME);
  };
  var PODL = ['#ff5a4a', '#ffe27a', '#8df0a0', CYAN];
  S.fridge_space = function (c, rot) {
    var q = gc || c, i; sqShadow(c, .44); ell(q, 0, 2, 32, 15, 'rgba(79,224,234,.3)', null); box(c, -.42, -.42, .42, .42, 0, 9, DARK); [faceY, faceX].forEach(function (f) { f(c, .42, function () { line(c, [[-17, -4.4], [17, -4.4]], OUT, 3.6); line(c, [[-17, -4.4], [17, -4.4]], CYAN, 2); }); });
    extrude(c, rot, -.34, .34, archPath(17.4, 105, 8), '#d3dcdf', function (c, f) {
      archPath(15, 102.4, 11)(c); fs(c, '#f4f8f9', '#8fa0a8', 1);
      if (!f) { panel(c, -11, -80, 22, 26, '#c3ced3', 2); for (i = 0; i < 4; i++) line(c, [[-7.6, -74 + i * 5], [7.6, -74 + i * 5]], OUT, 1.4); [-7, 7].forEach(function (x) { rod(c, [[x, -52], [x, -34], [x * .4, -28], [x * .4, -14]], '#5b6b76', 3); }); rr(c, -6, -44, 12, 9, 1.4, '#f0b52e', OUT, 1); text(c, 'N2', 0, -39.4, 6.4, OUT); return; }
      ell(c, 0, -76, 14, 15, DARK, OUT, 1.2); ell(c, 0, -76, 11.8, 12.8, '#2c9fb2', OUT, 1); c.save(); c.clip();
      ell(c, 0, -73, 13, 10, '#6fdbe6', null); // the passenger, slept in for 300 years
      rr(c, -9, -64, 18, 10, 4, '#e6ecee', OUT, 1); ell(c, 0, -74, 8, 9, '#8fbf6a', OUT, 1.2); ell(c, 2.6, -73, 5, 7.6, '#78a856', null); eye(c, -3, -76, 2.7, '#c22f2b'); line(c, [[1.4, -77.6], [5, -74.6]], OUT, 1.3); line(c, [[5, -77.6], [1.4, -74.6]], OUT, 1.3); rr(c, -4, -70.4, 8, 3.4, 1, '#3a1c22', OUT, .9); [-2, .6].forEach(function (x) { c.fillStyle = BONE; c.fillRect(x, -70, 1.7, 1.8); }); line(c, [[-4, -82], [-1, -80.6], [2, -82]], '#4f7a34', 1.1);
      [-1, 1].forEach(function (s) { poly(c, [[s * 13, -58], [s * 13, -72], [s * 8.6, -66], [s * 6, -60], [s * 2, -61]], '#f0fdff', '#8fd6de', .8); }); cryst(c, -8, -84, 2.4, '#f4ffff'); cryst(c, 8, -81, 2, '#f4ffff'); poly(c, [[-12, -72], [2, -90], [6, -90], [-12, -66]], 'rgba(255,255,255,.5)', null); c.restore();
      for (i = 0; i < 8; i++) stud(c, Math.cos(i * TAU / 8 + .39) * 12.9, -76 + Math.sin(i * TAU / 8 + .39) * 13.9, 1, '#c9d3d8');
      rr(c, -12, -56, 24, 15, 2, DARK, OUT, 1.1); rr(c, -10, -54, 12.4, 11, 1.2, '#123640', OUT, .9); line(c, [[-9, -48], [-6.4, -48], [-5, -52], [-3, -45], [-1.6, -48], [1.6, -48]], '#8df0a0', 1.1); PODL.forEach(function (k, j) { ell(c, 5.4 + (j % 2) * 4, -51 + (j > 1 ? 5 : 0), 1.5, 1.5, shade(k, -.35), OUT, .8); });
      panel(c, -12, -38, 24, 23, '#dfe6e8', 3); text(c, 'DO NOT', 0, -31.6, 5, '#c22f2b', null, 0, 19); text(c, 'THAW', 0, -24.6, 7.4, '#c22f2b', null, 0, 19); line(c, [[-8, -19], [8, -19]], CYAN, 1.6);
    }, '#e4eaec'); side(c, rot, .3625, function () { line(c, [[-16.3, -8.2], [16.3, -8.2]], OUT, 2); });
    side(c, rot, .372, function () { rr(c, -11, -78, 22, 56, 3, '#b9c6cc', OUT, 1.1); rr(c, -4, -73, 8, 46, 4, DARK, OUT, 1); rr(c, -2.4, -60, 4.8, 31.4, 2.4, CYAN, null); line(c, [[-1, -56], [-1, -34]], '#e9ffff', 1.2); [-68, -52, -36].forEach(function (y) { [-1, 1].forEach(function (s) { line(c, [[s * 9, y], [s * 6, y]], OUT, 1.2); }); }); });
  };
  D.fridge_space = function (c, rot, t) {
    front(c, rot, .34, function () { PODL.forEach(function (k, j) { if (Math.sin(t * (2.2 + j * .7) + j * 2) < -.1) return; var x = 5.4 + (j % 2) * 4, y = -51 + (j > 1 ? 5 : 0); haloG(c, x, y, 4, '255,255,255', .4); ell(c, x, y, 1.4, 1.4, k, null); }); });
    c.save(); c.globalAlpha = .25 + .2 * Math.sin(t * 2.4); side(c, rot, .372, function () { rr(c, -2.4, -60, 4.8, 31.4, 2.4, '#ffffff', null); }); c.restore();
  };

  // one swan facing right, chest at 0,0; its neck is the left half of a heart
  function swan(c) {
    c.beginPath(); c.moveTo(0, 1); c.quadraticCurveTo(-3, 5, -12, 4); c.quadraticCurveTo(-19, 2, -20.4, -8); c.quadraticCurveTo(-16, -5, -13, -6.4); c.quadraticCurveTo(-5, -8, 0, -3); c.closePath(); fs(c, '#fbfaf6', OUT, 1.5); c.beginPath(); c.moveTo(-3, 0); c.quadraticCurveTo(-9, 3.4, -16.4, -3.4); c.moveTo(-4, -2.4); c.quadraticCurveTo(-9, 0, -14, -4); fs(c, null, '#a9b6c4', 1.2);
    function neck() { c.beginPath(); c.moveTo(-2, -1); c.bezierCurveTo(-7, -8, -14.4, -13, -14, -21); c.bezierCurveTo(-13.4, -29, -5, -29.6, -3, -23.4); }
    neck(); fs(c, null, OUT, 7.2); neck(); fs(c, null, '#fbfaf6', 4.8); c.save(); c.translate(1, .6); neck(); fs(c, null, 'rgba(150,166,186,.55)', 1.2); c.restore();
    poly(c, [[-4, -20], [-.4, -21.4], [-.6, -14.6]], '#f08a2a', OUT, 1.1); ell(c, -3.4, -23, 3.5, 3.3, '#fbfaf6', OUT, 1.2); poly(c, [[-4.6, -20.4], [-.4, -22.6], [-1.2, -19.6]], OUT, null); ell(c, -3.6, -23.6, .9, .9, OUT, null);
  }
  S.sink_love = function (c, rot) {
    var d = rot < 2 ? -.25 : .25; // the swans stand on the wall side of the bowl
    sqShadow(c, .46); box(c, -.44, -.44, .44, .44, 0, 5, '#b52c55'); box(c, -.42, -.42, .42, .42, 4, 37, '#f29ab4');
    front(c, rot, .42, function () { [-8.8, 8.8].forEach(function (x) { panel(c, x - 7.8, -31, 15.6, 25, '#f6b4c8', 2); heartP(c, x, -19, 5.6, 5.4); fs(c, '#e8557f', OUT, 1.1); line(c, [[x - 3.4, -20.6], [x - 2.2, -22]], '#ffe3ea', 1.1); }); });
    back(c, rot, .42, function () { panel(c, -16, -31, 32, 25, '#e88aa8'); rod(c, [[-5, -6], [-5, -16], [5, -16], [5, -30]], '#d9a63a', 3); });
    side(c, rot, .42, function () { panel(c, -16, -31, 32, 25, '#f29ab4'); heartP(c, 0, -18, 9, 8.6); fs(c, '#fbeef0', OUT, 1.2); skull(c, 0, -18.6, .56); });
    box(c, -.47, -.47, .47, .47, 36, 42, '#fbf0f2'); [faceY, faceX].forEach(function (f) { f(c, .47, function () { for (var i = 0; i < 8; i++) ell(c, -19.6 + i * 5.6, -35.4, 2.9, 3.4, '#fbf0f2', OUT, .9); c.fillStyle = '#fbf0f2'; c.fillRect(-21.6, -40.4, 43.2, 3.4); line(c, [[-21, -38], [21, -38]], '#e8557f', 1.3); }); });
    var o = w(rot, .06, 0); flat(c, 42, function () { c.translate(o[0] * 48, o[1] * 48); rr(c, -15.4, -15.4, 30.8, 30.8, 9, '#e8557f', OUT, 1.1); rr(c, -12.8, -12.8, 25.6, 25.6, 8, '#8fd6e6', OUT, 1); c.save(); c.clip(); rr(c, -12.8, -9.4, 30, 30, 8, '#b4e8f2', null); ell(c, 1, 3, 6, 6, null, '#eefcff', 1.1); c.restore(); });
    [[-1, 4], [8, 2], [3, 6.6]].forEach(function (p) { ell(c, p[0], p[1] - 42, 2.6, 1.6, '#d8325c', OUT, .8); });
    plane(c, rot, d, function () { c.translate(0, -44); c.save(); c.scale(-1, 1); swan(c); c.restore(); swan(c); });
  };
  D.sink_love = function (c, rot, t) { var a = w(rot, -.25, 0), k = P(a[0], a[1], 57); [0, .5].forEach(function (o) { var p = (t * .9 + o) % 1; if (p < .85) drop(c, k[0], k[1] + p * p * (rot < 2 ? 21 : 9), 1.7, '#9fe0f0'); }); };
  S.sink_pirate = function (c, rot) {
    var i, e, q = w(rot, -.33, 0), p = P(q[0], q[1], 42), n = w(rot, -.02, 0), k = P(n[0], n[1], 61); shadow(c, 30);
    cyl(c, 0, 0, 24, 30, 40, DRIFT[0]);
    for (i = 1; i < 10; i++) { e = Math.PI * i / 10; line(c, [[Math.cos(e) * 24, Math.sin(e) * 12], [Math.cos(e) * 30, Math.sin(e) * 15 - 40]], '#4a3422', 1.2); if (i % 2) line(c, [[Math.cos(e) * 27 + 2, Math.sin(e) * 13.4 - 24], [Math.cos(e) * 28 + 2, Math.sin(e) * 13.8 - 15]], '#6d5136', 1); }
    [[-6, 25], [-31, 28.8]].forEach(function (h) { [[OUT, 6.4], ['#6a6e72', 4], ['#aab0b2', 1]].forEach(function (s, j) { c.beginPath(); c.ellipse(0, h[0] - (j === 2 ? 1 : 0), h[1], h[1] / 2, 0, 0, Math.PI); fs(c, null, s[0], s[1]); }); });
    // rope belt
    for (i = 0; i < 8; i++) { var a0 = Math.PI * i / 8, a1 = Math.PI * (i + 1) / 8; rope(c, Math.cos(a0) * 27.6, Math.sin(a0) * 13.8 - 19, Math.cos(a1) * 27.6, Math.sin(a1) * 13.8 - 19, 3); }
    front(c, rot, .42, function () { rr(c, -8, -29, 16, 18, 2, BRASS, OUT, 1.2); rr(c, -6.4, -27.4, 12.8, 14.8, 1.4, '#24323a', OUT, .8); skull(c, 0, -20.4, .66); });
    ell(c, 0, -41, 31, 15.5, '#b59a72'); ell(c, 0, -41, 27, 13, '#17464f', OUT, 1.2); c.save(); c.clip(); ell(c, 0, -37.6, 27, 13, '#2f8f96', null); ell(c, 2, -36, 21, 9, '#46aeb0', null); [[-10, -38, 6], [9, -34, 7], [4, -43, 5]].forEach(function (l) { c.beginPath(); c.arc(l[0], l[1] + 3, l[2], 3.7, 5.7); fs(c, null, '#d9f6ee', 1.3); }); c.restore();
    // hand pump on the wall side
    function pump() { rr(c, p[0] - 6, p[1] - 3, 12, 5, 1.4, IRON, OUT, 1.2); rod(c, [[p[0], p[1] - 2], [p[0], p[1] - 27]], '#a8402e', 8); [-6, -22].forEach(function (y) { rod(c, [[p[0] - 4.6, p[1] + y], [p[0] + 4.6, p[1] + y]], BRASS, 2); }); [[OUT, 7.6], ['#a8402e', 5], ['#e08a6a', 1.2]].forEach(function (s) { c.beginPath(); c.moveTo(p[0], p[1] - 19); c.quadraticCurveTo(k[0], p[1] - 19 + (k[1] - p[1] + 19) * .4, k[0], k[1]); fs(c, null, s[0], s[1]); }); ell(c, p[0], p[1] - 29, 5.4, 3.4, '#a8402e', OUT, 1.2); var h = p[0] < 0 ? -1 : 1; rod(c, [[p[0], p[1] - 31], [p[0] + h * 9, p[1] - 36], [p[0] + h * 14, p[1] - 27]], IRON, 2.8); stud(c, p[0] + h * 14, p[1] - 26, 2.6); }
    function beasts() { var m = p[0] < 0 ? 1 : -1; // tentacle and crab keep to the side away from the pump
      c.save(); c.translate(m * 13, 0); c.scale(m, 1); function ten() { c.beginPath(); c.moveTo(0, -38); c.bezierCurveTo(-4, -50, 9, -52, 6, -61); c.bezierCurveTo(4, -67, -3, -64, -.6, -60); } [[OUT, 8], ['#8a4a8e', 5.4], ['#b978b8', 1.6]].forEach(function (s) { ten(); fs(c, null, s[0], s[1]); }); [[2.4, -47], [5.4, -51.6], [7.4, -56.4]].forEach(function (z) { ell(c, z[0], z[1], 1.2, 1.2, '#f2d3ea', OUT, .7); }); ell(c, 0, -37, 6, 2, null, '#d9f6ee', 1.3); c.restore();
      c.save(); c.translate(m * (rot < 2 ? -9 : 5), rot < 2 ? -27.4 : -26); [-1, 1].forEach(function (s) { [0, 1, 2].forEach(function (j) { line(c, [[s * 5, 0], [s * (9.4 - j), -1 + j * 2.4], [s * (10 - j * 1.4), 3 + j * 1.6]], OUT, 1.6); }); rod(c, [[s * 5, -2], [s * 9, -6]], '#d8482e', 2.2); ell(c, s * 9.6, -9, 3.2, 3.6, '#d8482e', OUT, 1.1); poly(c, [[s * 9.6, -9], [s * 8.4, -13.4], [s * 11.6, -13]], OUT, null); line(c, [[s * 2.2, -4], [s * 2.6, -8]], OUT, 1.4); eye(c, s * 2.6, -8.6, 1.9, '#33302d'); }); ell(c, 0, 0, 7, 4.8, '#d8482e', OUT, 1.3); ell(c, -2, -1.8, 2.8, 1.2, '#f59a7a', null); line(c, [[-2, 1.8], [0, 2.6], [2, 1.8]], OUT, 1); c.restore(); }
    if (rot < 2) { pump(); beasts(); } else { beasts(); pump(); }
  };
  D.sink_pirate = function (c, rot, t) { var n = w(rot, -.02, 0), k = P(n[0], n[1], 61), p = (t * .8) % 1; drop(c, k[0], k[1] + 4 + p * p * 16, 1.9, '#7fd0cc'); };
  S.sink_space = function (c, rot) {
    sqShadow(c, .46); box(c, -.36, -.36, .36, .36, 0, 6, DARK); box(c, -.42, -.42, .42, .42, 6, 37, WHITE); box(c, -.44, -.44, .44, .44, 33, 37, DARK); box(c, -.47, -.47, .47, .47, 36, 42, '#f0f4f5');
    front(c, rot, .42, function () { panel(c, -16, -31, 32, 22, '#d3dcdf', 3); ell(c, -6, -20, 7.6, 7.6, DARK, OUT, 1.1); ell(c, -6, -20, 5.4, 5.4, '#2c8ea0', OUT, .9); poly(c, [[-12, -19], [-6, -21], [0, -18], [0, -13], [-11, -13]], '#7fdbe4', null); ell(c, -6, -20, 5.4, 5.4, null, OUT, .9); rr(c, 5, -28, 8, 5, 1, '#123640', OUT, .9); text(c, '0 G', 9, -25.2, 4.4, '#8df0a0'); [[7, -18, '#c22f2b'], [11.6, -18, '#f0b52e'], [7, -13.4, CYAN], [11.6, -13.4, '#7ed04a']].forEach(function (b) { ell(c, b[0], b[1], 1.6, 1.6, b[2], OUT, .8); }); });
    back(c, rot, .42, function () { panel(c, -16, -31, 32, 22, '#c3ced3', 2); [-9, 9].forEach(function (x) { rod(c, [[x, -10], [x, -20], [x * .3, -20], [x * .3, -30]], '#5b6b76', 2.6); }); });
    side(c, rot, .42, function () { panel(c, -16, -31, 32, 22, '#d3dcdf', 3); poly(c, [[-9, -13], [-1, -28], [7, -13]], '#f0b52e', OUT, 1.2); drop(c, -1, -17.4, 2.2, '#2c8ea0'); });
    [faceY, faceX].forEach(function (f) { f(c, .44, function () { line(c, [[-19, -35], [19, -35]], CYAN, 1.7); }); });
    function arm() { var q = w(rot, -.38, 0), a = P(q[0], q[1], 42), n = w(rot, -.1, 0), k = P(n[0], n[1], 76); ell(c, a[0], a[1], 6, 3, DARK, OUT, 1.1); [[OUT, 7.4], ['#e4eaec', 5], ['#ffffff', 1.4]].forEach(function (s) { c.beginPath(); c.moveTo(a[0], a[1] - 1); c.bezierCurveTo(a[0], a[1] - 26, a[0], k[1] - 3, k[0], k[1] - 1); fs(c, null, s[0], s[1]); }); ell(c, k[0], k[1], 6, 4.2, DARK, OUT, 1.2); ell(c, k[0], k[1] + 1.4, 4, 2.2, CYAN, OUT, .8); }
    flat(c, 42, function () { ell(c, 0, 0, 17.6, 17.6, DARK, OUT, 1.1); ell(c, 0, 0, 14.6, 14.6, '#c3ced3', OUT, 1); c.save(); c.clip(); ell(c, 3, 3, 14.6, 14.6, '#e9f0f2', null); c.restore(); ell(c, 0, 0, 5.4, 5.4, '#1d5c74', OUT, .9); ell(c, 0, 0, 2.6, 2.6, CYAN, null); for (var i = 0; i < 8; i++) ell(c, Math.cos(i * TAU / 8) * 16, Math.sin(i * TAU / 8) * 16, .9, .9, CYAN, null); });
    arm();
  };
  D.sink_space = function (c, rot, t) {
    c.save(); c.globalAlpha = .3 + .1 * Math.sin(t * 3); poly(c, [[-6, -42], [6, -42], [15, -66], [-15, -66]], 'rgba(110,235,240,.55)', null); c.restore();
    [[0, -57, 8, 0], [-14, -53, 4, 1.7], [13, -61, 4.6, 3.1], [6, -72, 2.8, 4.4], [-9, -70, 3, 5.6]].forEach(function (b, j) {
      var x = b[0] + Math.sin(t * .9 + b[3]) * 2, y = b[1] + Math.sin(t * 1.3 + b[3] * 2) * 2.6, r = b[2], i, a, g; c.beginPath(); for (i = 0; i <= 20; i++) { a = i / 20 * TAU; g = r * (1 + .1 * Math.sin(a * 2 + t * 3.1 + j) + .07 * Math.sin(a * 3 - t * 2.3 + j)); c.lineTo(x + Math.cos(a) * g, y + Math.sin(a) * g); } c.closePath(); fs(c, '#4fc3dc', OUT, 1.6); c.save(); c.clip(); ell(c, x - r * .2, y - r * .24, r * .92, r * .88, '#8fe6f2', null); ell(c, x + r * .3, y + r * .5, r * .34, r * .16, '#d9fbff', null); c.restore(); ell(c, x - r * .4, y - r * .45, r * .26, r * .18, '#fff', null);
      if (!j) { c.save(); c.translate(x, y + .6); c.rotate(t * .5); eye(c, 0, 0, 3, '#c22f2b'); c.restore(); }
    });
  };

  // raid tombstones: st strength or health, lv 2 is the grand one. b: foot of the slab, h: its top
  var TOMBS = {
    str: { stone: '#8d8178', hot: '#ff6a2a', rgb: '255,96,32', core: '#ffd27a', cracks: [[[3, -60], [.6, -56], [4, -53], [1.4, -48]], [[-16, -25], [-12.4, -22.6], [-13.4, -18.6], [-9.6, -17.4]], [[16, -43], [12.8, -40], [14.4, -35], [12.4, -32]], [[-16, -46], [-12.6, -44.6], [-11, -41]]] },
    hp: { stone: '#87958a', hot: '#5fe04a', rgb: '96,236,90', core: '#e2ffc0', cracks: [[[-9, -61], [-6, -56], [-9, -52], [-5.4, -47.6]], [[16, -26], [12.6, -23], [13.8, -18.6], [10, -17.4]], [[-16, -36], [-13, -32], [-14.4, -27]]] }
  };
  function tombSlab(st, lv) { var b = lv > 1 ? 13 : 7, h = lv > 1 ? 74 : 62; return function (c) {
    c.beginPath(); c.moveTo(-16, -b); if (st === 'str') { [[-16, -h + 13], [-12, -h + 13], [-12, -h + 6], [-6, -h + 6], [0, -h], [6, -h + 6], [12, -h + 6], [12, -h + 13], [16, -h + 13]].forEach(function (p) { c.lineTo(p[0], p[1]); }); } else { c.lineTo(-16, -h + 10); c.bezierCurveTo(-16, -h - 3, -2, -h - 3, 0, -h + 5); c.bezierCurveTo(2, -h - 3, 16, -h - 3, 16, -h + 10); } c.lineTo(16, -b); c.closePath(); }; }
  function tombCracks(c, T, lift, col, wd) { T.cracks.forEach(function (p) { line(c, p.map(function (q) { return [q[0], q[1] - lift]; }), col, wd); }); }
  function tombArm(c, x, y, s) { // flexed arm bone with one proud scrap of muscle
    c.save(); c.translate(x, y); c.scale(s, s); c.beginPath(); c.moveTo(-9, 5); c.bezierCurveTo(-8, -5, 3, -7, 6, 4); c.closePath(); fs(c, '#c8402a', OUT, 1.2); line(c, [[-5.6, 1], [-2, -1.6], [2, 0]], '#ff9a6a', 1.2);
    bone(c, -9.6, 7, 7, 7, 4.2); [[8, 5, 5.4, -9], [4.6, 4, 2.4, -8.6]].forEach(function (b) { bone(c, b[0], b[1], b[2], b[3], 2.2); }); rr(c, -3.4, -18.4, 10.4, 9, 2.6, BONE, OUT, 1.2); [-.8, 1.8, 4.4].forEach(function (k) { line(c, [[k, -18], [k, -14]], OUT, 1); }); rod(c, [[6, -12.4], [.4, -12.6]], BONE, 2.2); c.restore();
  }
  function tombHeart(c, x, y, s) { heartP(c, x, y, 10 * s, 9.6 * s); fs(c, '#2f8a3a', OUT, 1.4); c.save(); c.clip(); heartP(c, x - 1.4 * s, y - 1.4 * s, 9 * s, 8.4 * s); fs(c, '#6fdf4e', null); c.restore(); path(c, [[x - 9 * s, y], [x - 3.6 * s, y], [x - 1.6 * s, y - 4.6 * s], [x + 1.4 * s, y + 4.4 * s], [x + 3 * s, y], [x + 9 * s, y]]); fs(c, null, '#f4ffe0', 1.6); line(c, [[x - 6.6 * s, y - 4 * s], [x - 4.6 * s, y - 6 * s]], '#fff', 1.4); }
  function tombWing(c) { // right wing, root at 0,0, folded upright to stay in the tile
    [[8, -23, 2.8], [10, -16, 2.8], [10.4, -9, 2.6], [8.6, -3, 2.4]].reverse().forEach(function (f) { c.beginPath(); c.moveTo(-1, 2); c.quadraticCurveTo(f[0] + 1, f[1] + 9, f[0], f[1]); c.quadraticCurveTo(f[0] - 6, f[1] + 3, -2, -4); c.closePath(); fs(c, GOLD, OUT, 1.2); line(c, [[1, -2], [f[0] - 1.4, f[1] + 4]], '#fbe6a0', 1); });
  }
  function drawTomb(c, rot, st, lv) {
    var T = TOMBS[st], big = lv > 1, b = big ? 13 : 7, h = big ? 74 : 62, lift = big ? 8 : 0, slab = tombSlab(st, lv), i;
    sqShadow(c, big ? .46 : .4); ell(gc || c, 0, 2, big ? 40 : 32, big ? 20 : 16, 'rgba(' + T.rgb + ',' + (big ? .32 : .22) + ')', null);
    if (big) { box(c, -.46, -.46, .46, .46, 0, 7, shade(T.stone, -.2)); [faceY, faceX].forEach(function (f) { f(c, .46, function () { line(c, [[-20.6, -3.6], [20.6, -3.6]], OUT, 3.4); line(c, [[-20.6, -3.6], [20.6, -3.6]], GOLD, 1.9); }); }); box(c, -.37, -.37, .37, .37, 7, 13, T.stone); }
    else lbox(c, rot, -.3, -.4, .3, .4, 0, 7, shade(T.stone, -.15));
    extrude(c, rot, -.11, .11, slab, shade(T.stone, -.2), function (c, f) {
      c.save(); slab(c); c.clip(); grime(c, -16, 16, -b, 8, 7, 'rgba(70,96,40,.55)'); [[-10, -h + 18, 3, 1.6], [9, -22 - lift, 3.4, 2]].forEach(function (p, i) { blotch(c, p[0], p[1], p[2], p[3], shade(T.stone, -.22), 20 + i); }); c.restore();
      c.save(); c.translate(0, -(h + b) / 2); c.scale(.86, .9); c.translate(0, (h + b) / 2); slab(c); fs(c, null, big ? OUT : shade(T.stone, -.4), big ? 3.2 : 1.2); if (big) { slab(c); fs(c, null, GOLD, 1.8); } c.restore();
      if (f) { var y = -33 - lift; ell(c, 0, y, 12.6, 14, shade(T.stone, -.55), OUT, 1.2); if (big) ell(c, 0, y, 12.6, 14, null, GOLD, 1.4); if (st === 'str') tombArm(c, .4, y + 3.6, .86); else tombHeart(c, 0, y + .6, .92); rr(c, -11, -b - 9.4, 22, 7, 1, big ? GOLD : shade(T.stone, .25), OUT, 1); text(c, st === 'str' ? 'FLEX' : 'HEAL', 0, -b - 5.6, 5.6, '#2a1c14', null, 0, 19); }
      else { skull(c, 0, -34 - lift, 1.1, shade(T.stone, .3)); }
      c.save(); slab(c); c.clip(); tombCracks(c, T, lift, OUT, 3.4); tombCracks(c, T, lift, T.hot, 2); tombCracks(c, T, lift, T.core, .7); c.restore(); slab(c); fs(c, null);
    }, T.stone); side(c, rot, 1 / 3, function () { line(c, [[-5.4, -b], [5.4, -b]], OUT, 2); });
    if (big && st === 'str') plane(c, rot, .12, function () { [-1, 1].forEach(function (s) { stud(c, s * 14, -h + 11, 2.4, GOLD); }); c.beginPath(); c.moveTo(-9, -h + 6); [[-11, -h - 8], [-5, -h - 2], [0, -h - 11], [5, -h - 2], [11, -h - 8], [9, -h + 6]].forEach(function (p) { c.lineTo(p[0], p[1]); }); c.closePath(); fs(c, GOLD, OUT, 1.5); line(c, [[-8.4, -h + 3], [8.4, -h + 3]], '#8a5a14', 1.6); [[-11, -8], [0, -11], [11, -8]].forEach(function (p) { stud(c, p[0], -h + p[1], 1.9, '#fbe6a0'); }); ell(c, 0, -h - 1, 2.4, 2.8, T.hot, OUT, 1); });
    if (big && st === 'hp') plane(c, rot, .12, function () { [-1, 1].forEach(function (s) { c.save(); c.translate(s * 14, -h + 22); c.scale(s, 1); tombWing(c); c.restore(); stud(c, s * 14, -h + 22, 2.2, '#fbe6a0'); }); ell(c, 0, -h - 1, 4.4, 4.4, GOLD, OUT, 1.3); heartP(c, 0, -h - 1, 2.8, 2.8); fs(c, T.hot, OUT, .8); });
    if (rot > 1) return; // the offerings lie on the step in front
    var o = w(rot, big ? .27 : .22, rot ? .26 : -.26), z = P(o[0], o[1], b); if (st === 'str') { rod(c, [[z[0] - 6, z[1] - 3], [z[0] + 6, z[1] - 3]], STEEL, 2); [-6, 6].forEach(function (x) { rr(c, z[0] + x - 2, z[1] - 7.4, 4, 9, 1.4, '#33302d', OUT, 1.1); }); } else { rr(c, z[0] - 5.4, z[1] - 7, 10.8, 8, 1.4, '#f4efe2', OUT, 1.2); rod(c, [[z[0] - 2, z[1] - 8.4], [z[0] + 2, z[1] - 8.4]], '#a8402e', 1.6); c.fillStyle = '#3aa832'; c.fillRect(z[0] - 1, z[1] - 6, 2, 6); c.fillRect(z[0] - 3, z[1] - 4, 6, 2); }
  }
  function glowTomb(c, rot, t, st, lv) {
    var T = TOMBS[st], big = lv > 1, lift = big ? 8 : 0, k = .5 + .5 * Math.sin(t * 2.2), i;
    c.save(); c.globalCompositeOperation = 'lighter'; haloG(c, 0, -34 - lift, big ? 46 : 36, T.rgb, (big ? .12 : .08) + k * (big ? .2 : .13));
    plane(c, rot, .11, function () { tombSlab(st, lv)(c); c.clip(); c.globalAlpha = .15 + k * .4; tombCracks(c, T, lift, T.hot, big ? 4.6 : 3.6); c.globalAlpha = .2 + k * .7; tombCracks(c, T, lift, T.core, .9); }); c.restore();
    for (i = 0; i < (big ? 5 : 3); i++) { var p = (t * .32 + i * .37) % 1, x = Math.sin(i * 2.6 + 1) * 20 + Math.sin(t * 2 + i) * 2, y = -10 - p * (big ? 72 : 54); c.globalAlpha = Math.sin(p * Math.PI); if (st === 'str') ell(c, x, y, 1.7 - p * .7, 2 - p * .8, T.core, T.hot, 1.2); else { c.fillStyle = T.hot; c.fillRect(x - 1, y - 3, 2, 6); c.fillRect(x - 3, y - 1, 6, 2); } } c.globalAlpha = 1;
  }
  [['tomb_str', 'str', 1], ['tomb_hp', 'hp', 1], ['tomb_str2', 'str', 2], ['tomb_hp2', 'hp', 2]].forEach(function (d) { S[d[0]] = function (c, rot) { drawTomb(c, rot, d[1], d[2]); }; D[d[0]] = function (c, rot, t) { glowTomb(c, rot, t, d[1], d[2]); }; });
  /* themed fridges, sinks and tombstones end */

  /* ---------- public api ---------- */
  function norm(r) { return ((Math.round(r || 0) % 4) + 4) % 4; }
  /* ---------- hippie, fiesta and beach sets, and the Magic Fridge ---------- */
  var DYE = ['#e0483a', '#f2952e', '#f6d23c', '#5fb04a', '#3f8fd0', '#8a55b8'], BAMB = '#d9b45e', SERAPE = ['#d8323c', '#f2952e', '#f6d23c', '#2f9a6a', '#2f7fc0', '#c23a8a', '#f7efe0'];
  function swirl(c, x, y, R, a, tw) { // tie-dye spiral; clip it first
    for (var i = 0; i < 12; i++) { var j, q = []; for (j = 0; j <= 7; j++) q.push([x + Math.cos(a + i * TAU / 12 + j * tw) * R * j / 7, y + Math.sin(a + i * TAU / 12 + j * tw) * R * j / 7]); for (j = 7; j >= 0; j--) q.push([x + Math.cos(a + (i + 1.08) * TAU / 12 + j * tw) * R * j / 7, y + Math.sin(a + (i + 1.08) * TAU / 12 + j * tw) * R * j / 7]); poly(c, q, DYE[i % 6], null); }
  }
  function peace(c, x, y, r, col, wd) { [[OUT, wd + 2.6], [col, wd]].forEach(function (k) { ell(c, x, y, r, r, null, k[0], k[1]); line(c, [[x, y - r], [x, y + r]], k[0], k[1]); line(c, [[x - r * .7, y + r * .7], [x, y], [x + r * .7, y + r * .7]], k[0], k[1]); }); }
  function daisy(c, x, y, r, col, mid) { for (var i = 0; i < 7; i++) { c.save(); c.translate(x, y); c.rotate(i * TAU / 7); ell(c, r * .62, 0, r * .42, r * .27, col, OUT, .9); c.restore(); } ell(c, x, y, r * .3, r * .3, mid || '#f6c63a', OUT, .9); }
  function sugar(c, x, y, s) { // painted sugar skull
    c.save(); c.translate(x, y); c.scale(s, s); rr(c, -7, 4, 14, 10, 3, '#fbf6ea', OUT, 1.5); ell(c, 0, -2, 13, 12, '#fbf6ea', OUT, 1.5); rr(c, -6, 4, 12, 7, 1, '#fbf6ea', null); c.beginPath(); c.arc(0, -2, 12, -.8, 1.1); c.quadraticCurveTo(12, -4, 8, -11); fs(c, '#dccfb8', null);
    [-5.4, 5.4].forEach(function (k, n) { for (var i = 0; i < 8; i++) ell(c, k + Math.cos(i * TAU / 8) * 4.2, -1 + Math.sin(i * TAU / 8) * 4.4, 1.5, 1.5, n ? '#2f9ac0' : '#e0408a', OUT, .5); ell(c, k, -1, 3.4, 3.7, OUT, null); ell(c, k - .8, -2, 1, 1, '#f6d23c', null); });
    poly(c, [[0, 3], [-2, 6.4], [0, 5.6], [2, 6.4]], OUT, null); line(c, [[-6, 9.4], [6, 9.4]], OUT, 1); [-4, -1.4, 1.4, 4].forEach(function (k) { line(c, [[k, 7.6], [k, 11.4]], OUT, .9); }); daisy(c, 0, -9.4, 3.6, '#f2952e', '#d8323c'); [-6, 6].forEach(function (k) { ell(c, k, -9, 1.1, 1.1, '#2f9a6a', null); ell(c, k * 1.6, 4, 1, 1, '#d8323c', null); }); c.restore();
  }
  function serape(c, x, y, wd, h, up) { var w0 = [3, 1.4, 4, 1.4, 2.4, 1.4, 5, 1.4, 2.4, 1.4, 4, 1.4], a = 0, i = 0; clipRect(c, x, y, wd, h, function () { while (a < (up ? wd : h)) { var k = w0[i % 12]; c.fillStyle = SERAPE[i * 3 % 7]; if (up) c.fillRect(x + a, y, k + .3, h); else c.fillRect(x, y + a, wd, k + .3); a += k; i++; } }); }
  function bamboo(c, x0, y0, x1, y1, wd) { rod(c, [[x0, y0], [x1, y1]], BAMB, wd); for (var i = 1; i < 4; i++) { var x = x0 + (x1 - x0) * i / 4, y = y0 + (y1 - y0) * i / 4, a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, k = wd * .62; line(c, [[x - Math.cos(a) * k, y - Math.sin(a) * k], [x + Math.cos(a) * k, y + Math.sin(a) * k]], '#7d5a22', 1.3); } }
  function thatch(c, x0, x1, y, h, seed) { var r = rng(seed), x = x0, q = [[x0, y]]; while (x < x1) { q.push([Math.min(x1, x + 1.2), y + h * (.75 + r() * .35)]); x += 2.6; q.push([Math.min(x1, x), y + h * .55]); } q.push([x1, y]); poly(c, q, '#d2a648', OUT, 1.2); for (x = x0 + 2; x < x1 - 1; x += 2.6) line(c, [[x, y + 1.6], [x + (r() - .5) * 1.6, y + h * .7]], r() > .5 ? '#f0cf7a' : '#94692a', 1); }
  function starfish(c, x, y, r, col) { c.beginPath(); for (var i = 0; i < 10; i++) { var a = i * TAU / 10 - .3, k = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } c.closePath(); fs(c, col, OUT, 1.1); for (i = 0; i < 5; i++) ell(c, x + Math.cos(i * TAU / 5 - .3) * r * .45, y + Math.sin(i * TAU / 5 - .3) * r * .45, .8, .8, shade(col, .6), null); }
  S.table_hippie = function (c) {
    shadow(c, 29); cyl(c, 0, 0, 18, 14, 4, '#7a4a26'); cyl(c, 0, -4, 5, 6, 23, '#5f9a3c'); [[-1, -9], [1, -15]].forEach(function (p) { c.beginPath(); c.moveTo(p[0] * 4, p[1]); c.quadraticCurveTo(p[0] * 12, p[1] - 12, p[0] * 22, p[1] - 5); c.quadraticCurveTo(p[0] * 14, p[1] + 5, p[0] * 4, p[1]); fs(c, '#6fae44', OUT, 1.4); line(c, [[p[0] * 6, p[1] - 1], [p[0] * 17, p[1] - 4.6]], '#3f7428', 1); });
    function petals(z, fill, st, lw) { flat(c, z, function () { for (var i = 0; i < 9; i++) { c.save(); c.rotate(i * TAU / 9 + .2); ell(c, 15, 0, 9, 5.6, fill, st, lw); c.restore(); } }); }
    var k; for (k = 0; k < 7; k++) petals(27 + k, null, OUT, 3.4); for (k = 0; k < 7; k++) petals(27 + k, k > 4 ? '#e9e2f0' : '#b9a9c9', null); petals(34, '#fbf8f0', OUT, 1.3);
    flat(c, 34, function () { for (var i = 0; i < 9; i++) { c.save(); c.rotate(i * TAU / 9 + .2); line(c, [[10, -1.4], [19, -1.2]], '#d5c6df', 1); line(c, [[10, 1.4], [18, 1.6]], '#d5c6df', 1); c.restore(); } ell(c, 0, 0, 10.6, 10.6, '#f2b52e', OUT, 1.5); ell(c, -.8, -.8, 9, 9, '#f9d24a', null); });
    c.save(); c.translate(0, -34); [-3.6, 3.6].forEach(function (x) { line(c, [[x - 1.6, -2.6], [x + 1.6, .4]], OUT, 1.5); line(c, [[x + 1.6, -2.6], [x - 1.6, .4]], OUT, 1.5); }); c.beginPath(); c.arc(0, .6, 5, .3, Math.PI - .3); fs(c, null, OUT, 1.5); poly(c, [[1, 5], [4, 4.2], [3.6, 8], [1.6, 8]], '#e0567a', OUT, .9); c.restore();
  };
  S.counter_hippie = function (c, rot) { // the front end of an old camper van
    sqShadow(c, .46); corners(.33, function (x, y) { var p = P(x, y); ell(c, p[0], p[1] - 4, 6, 5.4, '#2a2724', OUT, 1.3); }); box(c, -.42, -.42, .42, .42, 5, 37, '#38a39a');
    function lower(c) { rr(c, -20, -13, 40, 5, 1, '#dfe4e2', OUT, 1.1); line(c, [[-18, -11.6], [18, -11.6]], '#fff', 1.2); }
    front(c, rot, .42, function () { poly(c, [[-19.4, -36], [19.4, -36], [19.4, -31], [0, -12], [-19.4, -31]], '#f7ecd2', OUT, 1.3); lower(c); [-13, 13].forEach(function (x) { ell(c, x, -20, 5, 5, '#dfe4e2', OUT, 1.2); ell(c, x, -20, 3.4, 3.4, '#fff3a8', OUT, .8); ell(c, x - 1, -21, 1, 1, '#fff', null); }); peace(c, 0, -26, 5.4, '#e0483a', 1.8); });
    back(c, rot, .42, function () { rr(c, -15, -34, 30, 10, 2, '#2c4650', OUT, 1.2); poly(c, [[-12, -25], [-5, -33], [-1, -33], [-8, -25]], 'rgba(255,255,255,.35)', null); lower(c); daisy(c, -9, -18.6, 4.6, '#fbf8f0'); daisy(c, 9, -18.6, 4.6, '#f2a0c0'); });
    side(c, rot, .42, function () { c.fillStyle = '#f7ecd2'; c.fillRect(-19.6, -36, 39.2, 11); line(c, [[-19.6, -25], [19.6, -25]], OUT, 1.2); [-13, 0, 13].forEach(function (x) { rr(c, x - 5, -34, 10, 7, 1.4, '#2c4650', OUT, 1); line(c, [[x - 3, -29], [x, -32.6]], '#8fc6d0', 1.2); }); daisy(c, -11, -16.6, 5.4, '#fbf8f0'); daisy(c, 2, -15, 4.4, '#f2c23a', '#e0483a'); daisy(c, 13, -17.4, 4.8, '#f2a0c0'); });
    box(c, -.47, -.47, .47, .47, 36, 42, '#f7ecd2'); flat(c, 42, function () { c.save(); rr(c, -19.6, -19.6, 39.2, 39.2, 3, '#fff', OUT, 1.1); c.clip(); swirl(c, 0, 0, 30, .3, .28); poly(c, [[-20, 4], [4, -20], [11, -20], [-20, 11]], 'rgba(255,255,255,.3)', null); c.restore(); });
  };
  S.guitar = function (c, rot) {
    shadow(c, 18); [[-13, 3], [13, 3], [0, -6]].forEach(function (p) { rod(c, [[0, -22], p], '#4a4038', 2.6); }); flip(c, rot, function () {
      var bk = rot > 1; c.save(); c.translate(0, -26); c.rotate(.1); function body(k) { c.beginPath(); c.moveTo(0, -22 * k); c.bezierCurveTo(14 * k, -24 * k, 14 * k, -9 * k, 10 * k, -6 * k); c.bezierCurveTo(24 * k, 0, 19 * k, 20 * k, 0, 20 * k); c.bezierCurveTo(-19 * k, 20 * k, -24 * k, 0, -10 * k, -6 * k); c.bezierCurveTo(-14 * k, -9 * k, -14 * k, -24 * k, 0, -22 * k); c.closePath(); }
      c.save(); c.translate(3, 1); body(1); fs(c, '#6b3a1c', OUT, 1.8); c.restore(); body(1); fs(c, bk ? '#8a4f28' : '#e39a3c', OUT, 1.8);
      if (!bk) { c.save(); body(.9); c.clip(); swirl(c, 0, 2, 30, 0, .24); c.restore(); body(.9); fs(c, null, '#fff3d0', 1); ell(c, 0, -3, 6.4, 6.4, '#2a1810', OUT, 1.3); ell(c, 0, -3, 7.6, 7.6, null, '#f7ecd2', 1.2); rr(c, -7, 9, 14, 4, 1, '#4a2614', OUT, 1); }
      else { line(c, [[0, -20], [0, 19]], '#5d3216', 1.4); peace(c, 0, 3, 8, '#f6d23c', 1.8); }
      rr(c, -3, -62, 6, bk ? 44 : 56, 1, bk ? '#8a4f28' : '#4a2614', OUT, 1.4); if (!bk) for (var i = 0; i < 9; i++) line(c, [[-2.4, -58 + i * 5.2], [2.4, -58 + i * 5.2]], '#c9a24a', .9);
      poly(c, [[-5, -61], [-6, -76], [0, -79], [6, -76], [5, -61]], '#8a4f28', OUT, 1.5); [-65, -70, -75].forEach(function (y) { [-1, 1].forEach(function (s) { ell(c, s * 8, y, 2, 1.5, '#e4e0d0', OUT, .9); }); }); if (!bk) { [-1.4, 0, 1.4].forEach(function (x) { line(c, [[x, -62], [x, 10]], '#fbeedd', .6); }); line(c, [[1.4, -20], [8, -30], [6, -38]], '#e0708a', 1); }
      c.save(); c.translate(-6, -58); line(c, [[0, 0], [-5, 14], [-9, 26]], OUT, 3.6); line(c, [[0, 0], [-5, 14], [-9, 26]], '#e0483a', 2); poly(c, [[-9, 24], [-15, 34], [-9, 32], [-6, 36]], '#f6d23c', OUT, 1); c.restore(); c.restore();
    });
  };
  S.lava_lamp = function (c) {
    shadow(c, 20); cyl(c, 0, 0, 18, 9, 15, '#c78a2e'); cyl(c, 0, -15, 9, 14, 11, '#e0ab3a'); [-1, 0, 1].forEach(function (x) { daisy(c, x * 9, -4.6 + (x ? -1.4 : 0), 3.6, '#fbf8f0', '#e0483a'); });
    lampGlass(c); fs(c, '#5a2a8a', OUT, 1.8); c.save(); c.clip(); haloG(c, 0, -28, 30, '255,120,200', .8); c.restore(); cyl(c, 0, -83, 8, 5, 10, '#e0ab3a'); peace(c, 0, -99, 5, '#e0ab3a', 1.8);
  };
  function lampGlass(c) { c.beginPath(); c.moveTo(-13, -26); c.lineTo(-17, -42); c.quadraticCurveTo(-13, -68, -8, -83); c.lineTo(8, -83); c.quadraticCurveTo(13, -68, 17, -42); c.lineTo(13, -26); c.quadraticCurveTo(0, -20, -13, -26); c.closePath(); }
  D.lava_lamp = function (c, rot, t) { // fat maggots drift up and down in the goo
    c.save(); lampGlass(c); c.clip(); ell(c, 0, -26, 15, 6 + Math.sin(t * 1.3), '#ff7ab8', null);
    for (var i = 0; i < 4; i++) { var y = -52 + Math.sin(t * (.5 + i * .13) + i * 1.9) * 23, x = Math.sin(t * .7 + i * 2.2) * (4 + i), r = 5.6 - i * .7, k = 1 + .2 * Math.sin(t * 1.7 + i); [2, 1, 0].forEach(function (j) { ell(c, x + Math.sin(t + j) * 1.4, y + (j - 1) * r * .9 * k, r * (1 - j * .1), r * .8, j ? '#ff8cc0' : '#ffb0d4', '#a82a78', 1); }); [-1.7, 1.7].forEach(function (e) { ell(c, x + e, y - r * .95, .8, 1, OUT, null); }); }
    c.restore(); poly(c, [[-13.4, -44], [-7, -78], [-4.6, -78], [-9.6, -42]], 'rgba(255,255,255,.4)', null);
  };

  function clothEdge(c, d, seed) { [faceY, faceX].forEach(function (f) { f(c, d, function () { serape(c, -d * 48, -34, d * 96, 15, true); line(c, [[-d * 48, -34], [-d * 48, -19], [d * 48, -19], [d * 48, -34]], OUT, 1.2); for (var x = -d * 48 + 2; x < d * 48; x += 3.4) { line(c, [[x, -19], [x + Math.sin(x + seed) * .8, -14]], OUT, 2.2); line(c, [[x, -19], [x + Math.sin(x + seed) * .8, -14.4]], '#f7efe0', 1); } }); }); }
  S.table_fiesta = function (c) {
    sqShadow(c, .42); legs(c, .33, .06, 30, '#2f7f9a'); [faceY, faceX].forEach(function (f) { f(c, .39, function () { [-15.8, 15.8].forEach(function (x) { ell(c, x, -8, 2.2, 2.2, '#f6d23c', OUT, .9); }); }); });
    box(c, -.44, -.44, .44, .44, 28, 34, '#c9622e'); clothEdge(c, .445, 1); flat(c, 34, function () { serape(c, -21.3, -21.3, 42.6, 42.6, true); rr(c, -21.3, -21.3, 42.6, 42.6, .4, null, OUT, 1.3); });
    c.save(); c.translate(0, -34); ell(c, 0, 0, 19, 9.6, '#fbf6ea', OUT, 1.4); ell(c, 0, 0, 15.6, 7.8, null, '#2f7fc0', 1.6); c.scale(1, .62); sugar(c, 0, -.4, .78); c.restore();
    [[-26, -36], [26, -36]].forEach(function (p, i) { daisy(c, p[0], p[1], 5, i ? '#f2952e' : '#e0408a', '#f6d23c'); });
  };
  S.counter_fiesta = function (c, rot) {
    function tiles(c, sd) { for (var i = 0; i < 4; i++) for (var j = 0; j < 3; j++) { var x = -20 + i * 10, y = -36 + j * 10, q = (i + j + sd) % 2; rr(c, x + .4, y + .4, 9.2, 9.2, .4, q ? '#fbf6ea' : '#2f7fc0', '#7a3a1c', .9); if (q) { daisy(c, x + 5, y + 5, 4, '#2f7fc0', '#f2952e'); } else { poly(c, [[x + 5, y + 1.6], [x + 8.4, y + 5], [x + 5, y + 8.400], [x + 1.6, y + 5]], '#f6d23c', OUT, .7); ell(c, x + 5, y + 5, 1.4, 1.4, '#d8323c', null); } } }
    sqShadow(c, .46); box(c, -.45, -.45, .45, .45, 0, 6, '#a84e24'); box(c, -.42, -.42, .42, .42, 6, 37, '#dd7a3e');
    front(c, rot, .42, function () { tiles(c, 0); archPath(9.4, 29, 7)(c); fs(c, '#5a2412', OUT, 1.5); sugar(c, 0, -18, .66); });
    back(c, rot, .42, function () { tiles(c, 1); [[-17, -33], [1, -33]].forEach(function (p) { panel(c, p[0], p[1], 16, 25, '#2f9a6a'); ell(c, p[0] + 8, p[1] + 12, 2, 2, '#f6d23c', OUT, .9); }); }); side(c, rot, .42, function () { tiles(c, 1); });
    box(c, -.47, -.47, .47, .47, 36, 42, '#c9622e'); flat(c, 42, function () { serape(c, -9, -22, 18, 44, false); line(c, [[-9, -22], [-9, 22]], OUT, 1); line(c, [[9, -22], [9, 22]], OUT, 1); [-16, 16].forEach(function (x) { [-14, 0, 14].forEach(function (y) { poly(c, [[x, y - 3.4], [x + 3.4, y], [x, y + 3.4], [x - 3.4, y]], '#f6d23c', OUT, .8); }); }); });
  };
  S.pinata = function (c, rot) { shadow(c, 20); flip(c, rot, function () { cyl(c, -16, 2, 9, 8, 5, '#a84e24'); rod(c, [[-16, -3], [-16, -108], [4, -112]], '#8a5530', 3.6); for (var i = 0; i < 9; i++) line(c, [[-17.8, -10 - i * 11], [-14.200, -14 - i * 11]], SERAPE[i % 5], 2.2); [[-8, 4, '#e0408a'], [6, 5, '#f6d23c'], [13, 0, '#2f9a6a'], [2, -1, '#2f7fc0']].forEach(function (p) { poly(c, [[p[0] - 5, p[1] - 2], [p[0] - 2, p[1]], [p[0] - 5, p[1] + 2]], p[2], OUT, .8); poly(c, [[p[0] + 5, p[1] - 2], [p[0] + 2, p[1]], [p[0] + 5, p[1] + 2]], p[2], OUT, .8); ell(c, p[0], p[1], 2.6, 2.2, p[2], OUT, .9); }); }); };
  D.pinata = function (c, rot, t) { // stitched donkey swinging on its rope, one leg already gone
    flip(c, rot, function () {
      c.save(); c.translate(4, -112); c.rotate(Math.sin(t * 1.8) * .1); line(c, [[0, 0], [2, 43]], OUT, 3); line(c, [[0, 0], [2, 43]], '#e6d3a4', 1.4); c.translate(2, 52);
      function fringe(x, y, wd, h, k) { c.save(); rr(c, x, y, wd, h, 3, '#fff', OUT, 1.7); c.clip(); for (var j = 0; j * 4.4 < h; j++) { c.fillStyle = SERAPE[(j + k) % 6]; c.fillRect(x, y + j * 4.4, wd, 4.6); for (var q = x + 1.6; q < x + wd; q += 2.6) line(c, [[q, y + j * 4.4 + 1.4], [q, y + j * 4.4 + 4.2]], shade(SERAPE[(j + k) % 6], -.28), .8); } c.restore(); rr(c, x, y, wd, h, 3, null, OUT, 1.7); }
      fringe(-14, 8, 6.4, 20, 2); fringe(8, 8, 6.4, 20, 4); fringe(1, 8, 6, 11, 0); ell(c, 4, 20, 3.2, 1.8, '#c9485a', OUT, 1); ell(c, 4, 20, 1.2, .8, BONE, null); fringe(-16, -10, 32, 21, 0); line(c, [[-16, -6], [-24, 2], [-22, 10]], OUT, 4.4); line(c, [[-16, -6], [-24, 2], [-22, 10]], '#f6d23c', 2.6);
      c.save(); c.translate(15, -12); c.rotate(-.35); fringe(-5, -16, 11, 20, 3); poly(c, [[-4, -15], [-7, -29], [0, -17]], '#e0408a', OUT, 1.4); poly(c, [[3, -16], [5, -30], [8, -15]], '#e0408a', OUT, 1.4); fringe(-3, -18, 21, 12, 1); ell(c, 14, -12, 4.6, 5, '#f7efe0', OUT, 1.3); ell(c, 15.4, -13, .9, 1.2, OUT, null); line(c, [[11, -9], [17, -9.4]], OUT, 1.1); eye(c, 3.4, -13.6, 3.2, '#c22f2b'); c.restore();
      [-5, -1, 3].forEach(function (y) { line(c, [[-6, y], [-1, y + 1]], OUT, 1.2); }); line(c, [[-3.600, -8], [-3.4, 7]], OUT, 1.2); c.restore();
    });
  };
  S.altar = function (c, rot) {
    var steps = [[.42, 0, '#8a3a8a'], [.16, 16, '#b8408a'], [-.12, 32, '#d8588a']], bk = rot > 1; function step(s) { lbox(c, rot, -.42, -.42, s[0], .42, s[1], s[1] + 16, s[2]); } sqShadow(c, .44); if (!bk) steps.forEach(step); // from behind, each step covers what stands on the one below
    if (rot < 2) {
      [[.42, -4], [.16, -20], [-.12, -36]].forEach(function (s, k) { plane(c, rot, s[0], function () { for (var i = 0; i < 5; i++) { poly(c, [[-19 + i * 7.8, s[1] - 11.400], [-12 + i * 7.8, s[1] - 11.4], [-12 + i * 7.8, s[1] - 4], [-15.5 + i * 7.8, s[1] - 1.6], [-19 + i * 7.8, s[1] - 4]], SERAPE[(i + k * 2) % 6], OUT, .9); ell(c, -15.5 + i * 7.8, s[1] - 7, 1.4, 1.4, 'rgba(255,255,255,.75)', null); } }); });
    }
    function at3(u, v, z) { var a = w(rot, u, v); return P(a[0], a[1], z); }
    function top() { var p = at3(-.27, 0, 48), a; if (bk) { c.beginPath(); c.moveTo(p[0] - 15, p[1]); c.lineTo(p[0] - 15, p[1] - 26); c.arc(p[0], p[1] - 26, 15, Math.PI, 0); c.lineTo(p[0] + 15, p[1]); c.closePath(); fs(c, '#a8741e', OUT, 1.8); line(c, [[p[0], p[1] - 38], [p[0], p[1] - 3]], '#6b4a12', 1.6); line(c, [[p[0] - 13, p[1] - 18], [p[0] + 13, p[1] - 18]], '#6b4a12', 1.6); } else archPic(c, p[0], p[1]); [[-.27, -.32, 48], [-.27, .32, 48]].forEach(function (q) { var a = at3(q[0], q[1], q[2]); for (var i = 0; i < 3; i++) daisy(c, a[0] + [-3, 3, 0][i], a[1] - 3 - i * 3, 4.4, '#f2952e', '#d8323c'); }); }
    function candle(q) { var b = at3(q[0], q[1], q[2]); cyl(c, b[0], b[1], 3.2, 3, 9, '#f7efe0'); }
    if (bk) { step(steps[0]); candle([.29, .02, 16]); step(steps[1]); candle([.02, -.3, 32]); candle([.02, .3, 32]); step(steps[2]); top(); return; }
    top(); var a = at3(.02, 0, 32); sugar(c, a[0], a[1] - 6.4, .6); [[.02, -.3, 32], [.02, .3, 32], [.29, .02, 16]].forEach(candle); a = at3(.29, -.28, 16); ell(c, a[0], a[1] - 3, 6, 4, '#c98a4c', OUT, 1.2); [-2.6, 0, 2.6].forEach(function (x) { line(c, [[a[0] + x - 1, a[1] - 5], [a[0] + x + 1, a[1] - 2]], '#fbf6ea', 1.4); }); a = at3(.29, .29, 16); daisy(c, a[0], a[1] - 3, 5, '#f2952e', '#d8323c');
  };
  function archPic(c, x, y) { // the dear departed, framed in marigolds
    c.save(); c.translate(x, y); c.beginPath(); c.moveTo(-15, 0); c.lineTo(-15, -26); c.arc(0, -26, 15, Math.PI, 0); c.lineTo(15, 0); c.closePath(); fs(c, '#e0ab3a', OUT, 1.8); c.beginPath(); c.moveTo(-10.6, -4); c.lineTo(-10.6, -26); c.arc(0, -26, 10.6, Math.PI, 0); c.lineTo(10.6, -4); c.closePath(); fs(c, '#4a86a0', OUT, 1.2);
    ell(c, 0, -9, 9, 5.4, '#7a2a4a', OUT, 1.1); ell(c, 0, -21, 7, 8, '#8fbf6a', OUT, 1.2); eye(c, -2.6, -22, 2.2, '#c22f2b'); eye(c, 3, -22, 2.2, '#c22f2b'); line(c, [[-3, -16.4], [3, -16.4]], OUT, 1.2); poly(c, [[-12, -27], [12, -27], [6, -30], [5, -37], [-5, -37], [-6, -30]], '#d9b45e', OUT, 1.2); line(c, [[-5.4, -31], [5.4, -31]], '#d8323c', 2);
    for (var i = 0; i < 9; i++) { var q = Math.PI + i * Math.PI / 8; daisy(c, Math.cos(q) * 14.600, -26 + Math.sin(q) * 14.6, 3.8, i % 2 ? '#f2952e' : '#f6d23c', '#d8323c'); } c.restore();
  }
  D.altar = function (c, rot, t) { if (rot < 2) [[.02, -.3, 41], [.02, .3, 41], [.29, .02, 25]].forEach(function (q, i) { var a = w(rot, q[0], q[1]), b = P(a[0], a[1], q[2]); haloG(c, b[0], b[1] - 5, 11, '255,220,120', .45); flame(c, b[0], b[1] - 1, .5, t + i * 1.7); }); };

  S.table_beach = function (c) {
    shadow(c, 29); [[-13, 3], [13, 3], [0, -7], [0, 10]].forEach(function (p) { bamboo(c, p[0] * 1.25, p[1] * 1.1, -p[0] * .7, p[1] * .5 - 26, 3.6); }); rope(c, -7, -13, 7, -11, 3); rope(c, -7, -10, 7, -8, 3);
    cyl(c, 0, -27, 32, 33, 6, '#c99a4a'); for (var i = 0; i < 26; i++) { var a = .06 + i * .117, x = Math.cos(a) * 32.4, y = -28 + Math.sin(a) * 16; poly(c, [[x - 2.4, y - 1], [x + 2.4, y - 1], [x + .6, y + 9 + (i % 3) * 1.6]], i % 2 ? '#d9b45e' : '#c0913c', OUT, .8); }
    ell(c, 0, -33.4, 33, 16.4, '#e8c67c', OUT, 1.6); [27, 20, 13].forEach(function (r, k) { ell(c, 0, -33.4, r, r / 2, null, '#a87a34', 1); for (var j = 0; j < 18; j++) { var q = j * TAU / 18 + k * .17; line(c, [[Math.cos(q) * r, -33.4 + Math.sin(q) * r / 2], [Math.cos(q) * (r + 5), -33.4 + Math.sin(q) * (r + 5) / 2]], '#b98a3e', .8); } });
    c.save(); c.translate(0, -33.4); c.scale(1, .55); starfish(c, -17, 3, 7.4, '#e8703a'); starfish(c, 18, -7, 5.4, '#e0567a'); c.restore(); c.beginPath(); c.moveTo(13, -28); c.quadraticCurveTo(12, -36, 18, -34); c.quadraticCurveTo(24, -33, 20, -27); c.closePath(); fs(c, '#fbe6d8', OUT, 1.2); [15, 17.4].forEach(function (x) { line(c, [[x, -33], [16.4, -28]], '#d99a86', .9); });
  };
  S.counter_beach = function (c, rot) {
    sqShadow(c, .46); box(c, -.42, -.42, .42, .42, 0, 37, '#a8742e');
    [faceY, faceX].forEach(function (f) { f(c, .42, function () { for (var i = 0; i < 8; i++) { var x = -17.6 + i * 5; line(c, [[x, -1.6], [x, -35]], OUT, 5.2); line(c, [[x, -1.6], [x, -35]], i % 2 ? '#d9b45e' : '#cfa650', 3.9); line(c, [[x - 1, -3], [x - 1, -34]], '#f4dc98', .9); [-10 - i % 3 * 3, -23 - i % 2 * 3].forEach(function (y) { line(c, [[x - 1.9, y], [x + 1.9, y]], '#7d5a22', 1.1); }); } rope(c, -20, -5, 20, -5, 2.6); }); });
    front(c, rot, .42, function () { ell(c, 0, -17, 9.6, 12, '#7a4420', OUT, 1.6); [-4, 4].forEach(function (x) { ell(c, x, -21, 3.2, 2.8, '#f6d23c', OUT, 1.1); ell(c, x, -21, 1.1, 1.1, OUT, null); }); line(c, [[-8, -26], [-1, -23.6]], '#d8323c', 1.8); line(c, [[8, -26], [1, -23.6]], '#d8323c', 1.8); rr(c, -6.4, -14, 12.8, 6.4, 2, '#2c1512', OUT, 1.1); [-4.6, -1.4, 1.8].forEach(function (x) { rr(c, x, -13.4, 2.8, 2.8, .4, BONE, null); }); });
    back(c, rot, .42, function () { rr(c, -14, -31, 28, 21, 1, '#3a2412', OUT, 1.4); [-9, 0, 9].forEach(function (x, i) { bottle(c, x, -11, 16, 6, ['#38a39a', '#d8323c', '#6fae44'][i], true); }); }); side(c, rot, .42, function () { starfish(c, 0, -19, 9, '#e8703a'); });
    [faceY, faceX].forEach(function (f, i) { f(c, .47, function () { thatch(c, -22.4, 22.4, -40, 13, 5 + i); }); }); box(c, -.47, -.47, .47, .47, 38, 42, '#c0793a'); flat(c, 42, function () { grain(c, -19, -19, 38, 38, 7, '#8a5020', 3); ell(c, 14, -13, 4.6, 4.6, null, 'rgba(90,40,10,.4)', 1.1); });
  };
  S.surfboard = function (c, rot) {
    shadow(c, 22); ell(c, 0, 0, 23, 10, '#d9bd80', OUT, 1.6); ell(c, -2, -2, 19, 7, '#ecd6a0', null); [[-13, 3], [9, 4], [15, -2]].forEach(function (p) { ell(c, p[0], p[1], 1.2, .8, '#a8874a', null); }); flip(c, rot, function () {
      var bk = rot > 1; c.save(); c.translate(0, -2); c.rotate(.07);
      function b(k) { c.beginPath(); c.moveTo(-9 * k, 0); c.bezierCurveTo(-17 * k, -34, -15 * k, -82, 0, -106 + (1 - k) * 30); c.bezierCurveTo(6 * k, -98, 10 * k, -88, 12 * k, -78); [[8, -75], [10, -70], [5, -67], [7.4, -61], [4, -57], [8, -53], [7, -48], [13.8, -45]].forEach(function (p) { c.lineTo(p[0] * k - (1 - k) * 10, p[1]); }); c.bezierCurveTo(14 * k, -26, 12 * k, -10, 9 * k, 0); c.closePath(); }
      c.save(); c.translate(3, .6); b(1); fs(c, '#b8b09c', OUT, 1.8); c.restore(); b(1); fs(c, bk ? '#f2ead6' : '#38b0b0', OUT, 1.8); c.save(); b(1); c.clip();
      if (bk) { line(c, [[0, 0], [0, -110]], '#c9b98f', 1.4); [-5, 0, 5].forEach(function (x) { poly(c, [[x, -8], [x - 3, -20], [x + 2, -18]], '#e0483a', OUT, 1); }); }
      else { poly(c, [[-20, -30], [20, -46], [20, -34], [-20, -18]], '#f6d23c', null); poly(c, [[-20, -18], [20, -34], [20, -27], [-20, -11]], '#e8573a', null); line(c, [[0, 0], [0, -110]], '#f7efe0', 1.8); for (var i = 0; i < 5; i++) { c.save(); c.translate(-3, -82); c.rotate(i * TAU / 5); ell(c, 5, 0, 5, 2.8, '#fbf6ea', OUT, .9); c.restore(); } ell(c, -3, -82, 2.2, 2.2, '#f2952e', OUT, .8); }
      poly(c, [[-13, -30], [-9, -92], [-6, -96], [-10, -30]], 'rgba(255,255,255,.35)', null); c.restore(); b(1); fs(c, null, OUT, 1.8); poly(c, [[7.4, -61], [11, -59.6], [4, -57]], '#fff', OUT, .9); c.restore();
      c.beginPath(); c.ellipse(0, 1, 13, 4.6, 0, 0, Math.PI); c.closePath(); fs(c, '#ecd6a0', null);
    });
  };
  S.sand_shark = function (c) { shadow(c, 30); ell(c, 0, 1, 31, 14.6, '#d2b476', OUT, 1.7); ell(c, -2, -2, 27, 11.4, '#ecd6a0', null); [[-22, 4], [-12, 9], [17, 6], [24, -1]].forEach(function (p) { ell(c, p[0], p[1], 1.5, 1, '#a8874a', null); }); starfish(c, 20, 5, 4.4, '#e0567a'); };
  D.sand_shark = function (c, rot, t) { flip(c, rot, function () {
    var up = Math.sin(t * 1.6) * 3, bk = rot > 1, j = 3 + 3 * Math.abs(Math.sin(t * 2.2)); c.save(); c.beginPath(); c.rect(-50, -110, 100, 109); c.clip(); c.translate(0, up);
    poly(c, [[-15, -26], [-30, -40], [-26, -16]], '#5d7a92', OUT, 1.7); poly(c, [[15, -22], [32, -26], [22, -8]], '#7f9db4', OUT, 1.7);
    c.beginPath(); c.moveTo(-19, 10); c.bezierCurveTo(-24, -30, -16, -58, 4, -70); c.bezierCurveTo(18, -58, 23, -30, 19, 10); c.closePath(); fs(c, '#7f9db4', OUT, 1.8); c.save(); c.clip(); c.beginPath(); c.moveTo(-9, 12); c.bezierCurveTo(-9, -20, -4, -34, 9, -46); c.lineTo(30, -40); c.lineTo(26, 12); fs(c, bk ? '#6a879e' : '#e9eef0', null); line(c, [[-13, -20], [-10, -46], [2, -62]], '#b9d0de', 2.4); c.restore();
    if (!bk) { c.beginPath(); c.moveTo(-6, -36); c.quadraticCurveTo(6, -52, 17, -38); c.quadraticCurveTo(16, -30 + j, 5, -27 + j); c.quadraticCurveTo(-5, -28 + j, -6, -36); c.closePath(); fs(c, '#6a1420', OUT, 1.5); c.save(); c.clip(); ell(c, 6, -28 + j, 7, 4, '#d8586a', null); c.restore(); [-3, 1, 5, 9, 13].forEach(function (x, i) { var y = [-39, -43, -44.4, -43.4, -40][i]; poly(c, [[x - 2, y], [x + 2.2, y], [x, y + 5]], '#fff', OUT, .8); }); [0, 4, 8, 12].forEach(function (x) { poly(c, [[x - 1.8, -27.6 + j], [x + 1.8, -27.6 + j], [x, -32 + j]], '#fff', OUT, .8); }); eye(c, -7, -47, 3.4, '#f6d23c'); eye(c, 14, -51, 3, '#f6d23c'); line(c, [[-11, -52], [-3.600, -49.6]], OUT, 1.8); [-14, -11.4, -8.8].forEach(function (x) { line(c, [[x, -24], [x + 1, -16]], '#4a6478', 1.4); }); }
    else { poly(c, [[-7, -34], [4, -62], [11, -30]], '#5d7a92', OUT, 1.7); [[-12, -18], [12, -16]].forEach(function (p) { line(c, [[p[0] - 3, p[1]], [p[0] + 3, p[1] + 3]], '#4a6478', 1.3); }); }
    c.restore(); c.beginPath(); c.moveTo(-24, 2); c.quadraticCurveTo(-18, -7, -11, -2); c.quadraticCurveTo(-4, -8, 3, -2); c.quadraticCurveTo(11, -8, 17, -2); c.quadraticCurveTo(24, -5, 25, 2); c.quadraticCurveTo(0, 11, -24, 2); fs(c, '#ecd6a0', OUT, 1.5);
  }); };
  S.fridge_magic = function (c, rot) {
    var q = gc || c; sqShadow(c, .42); ell(q, 0, 2, 32, 15, 'rgba(200,120,255,.3)', null); corners(.28, function (x, y) { var p = P(x, y); cyl(c, p[0], p[1], 4, 4.6, 7, '#e0ab3a'); });
    extrude(c, rot, -.34, .34, function (c) { rr(c, -17, -96, 34, 90, 9, null, null); }, '#5a2f9a', function (c, f) {
      rr(c, -14.6, -93.4, 29.2, 85, 7, '#8a4fd0', '#c9a2f4', 1.2); if (!f) { panel(c, -10, -60, 20, 40, '#5a2f9a', 2); for (var i = 0; i < 6; i++) line(c, [[-7, -55 + i * 6], [7, -55 + i * 6]], OUT, 1.6); star5(c, 0, -76, 8, '#f6d23c'); return; }
      ell(c, 0, -67, 12.6, 14.6, '#e0ab3a', OUT, 1.4); c.save(); c.beginPath(); c.ellipse(0, -67, 10, 12, 0, 0, TAU); c.closePath(); fs(c, '#2a1450', OUT, 1.2); c.clip(); swirl(c, 0, -67, 17, .2, .34); c.restore(); ell(c, 0, -67, 10, 12, null, OUT, 1.2); text(c, '?', 0, -66, 17, '#fff', OUT, 3.4);
      line(c, [[-15, -45], [15, -45]], OUT, 2.2); rod(c, [[11, -40], [11, -24]], '#e0ab3a', 2.6); star5(c, -3, -30, 7.4, '#f6d23c'); [[-9, -18, 2.6], [5, -15, 3], [-10, -40, 2.4], [-11, -87, 2.6], [11, -87, 2.6]].forEach(function (p) { star5(c, p[0], p[1], p[2], '#ffe9a0'); });
    }, '#7a42c0');
    side(c, rot, .357, function () { star5(c, -6, -72, 6, '#f6d23c'); star5(c, 7, -48, 4.4, '#ffe9a0'); c.beginPath(); c.arc(-3, -28, 8, .7, 5.2); c.arc(1, -30, 6, 4.8, .9, true); c.closePath(); fs(c, '#f6d23c', OUT, 1.3); });
    // the hat it came out of
    ell(c, 0, -99, 21, 9, '#3a1f6a', OUT, 1.7); c.beginPath(); c.moveTo(-13, -101); c.quadraticCurveTo(-6, -118, -5, -132); c.quadraticCurveTo(2, -140, 13, -133); c.quadraticCurveTo(4, -130, 6, -122); c.quadraticCurveTo(9, -110, 13, -101); c.quadraticCurveTo(0, -94, -13, -101); c.closePath(); fs(c, '#4d2a8a', OUT, 1.7); c.beginPath(); c.moveTo(-12, -103.4); c.quadraticCurveTo(0, -96.6, 12, -103.4); fs(c, null, OUT, 5.6); c.beginPath(); c.moveTo(-12, -103.4); c.quadraticCurveTo(0, -96.6, 12, -103.4); fs(c, null, '#f6d23c', 3.4); star5(c, 0, -115, 4.6, '#f6d23c'); line(c, [[-8, -109], [-3, -124]], '#8a5fd0', 1.6);
  };
  function star5(c, x, y, r, col) { c.beginPath(); for (var i = 0; i < 10; i++) { var a = i * TAU / 10 - Math.PI / 2, k = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } c.closePath(); fs(c, col, OUT, 1.1); }
  D.fridge_magic = function (c, rot, t) { for (var i = 0; i < 6; i++) { var p = (t * .32 + i / 6) % 1, a = i * 2.4 + t * .6, x = Math.cos(a) * (24 + p * 6), y = -20 - p * 104, s = Math.sin(p * Math.PI) * 4.6; line(c, [[x - s, y], [x + s, y]], DYE[i], 1.8); line(c, [[x, y - s], [x, y + s]], DYE[i], 1.8); ell(c, x, y, s * .3, s * .3, '#fff', null); } };

  /* ---------- movie, superhero and dojo sets ---------- */
  var VELV = '#a81f34', LACQ = '#b3262a', DWOOD = '#3d2a24', HBLUE = '#2f62b8', HRED = '#d8323c', HYEL = '#f6cf3a';
  function reel(c, r, a) { ell(c, 0, 0, r, r, '#c3cbce', OUT, 1.5); ell(c, 0, 0, r * .92, r * .92, null, '#eef3f4', 1.2); for (var i = 0; i < 5; i++) { var q = a + i * TAU / 5; ell(c, Math.cos(q) * r * .58, Math.sin(q) * r * .58, r * .24, r * .24, '#2a2730', OUT, 1.2); c.beginPath(); c.arc(Math.cos(q) * r * .58, Math.sin(q) * r * .58, r * .2, .3, 1.9); fs(c, null, '#6f6a80', 1.1); } ell(c, 0, 0, r * .2, r * .2, '#e0ab3a', OUT, 1.2); ell(c, 0, 0, r * .07, r * .07, OUT, null); }
  function strip(c, x, y, wd, h) { c.fillStyle = '#23202a'; c.fillRect(x, y, wd, h); for (var i = 1.6; i < wd - 1; i += 4.4) { c.fillStyle = '#f2ead6'; c.fillRect(x + i, y + 1, 2, 1.7); c.fillRect(x + i, y + h - 2.7, 2, 1.7); } }
  function popcorn(c, x, y, r) { ell(c, x - r * .5, y, r * .62, r * .55, '#f6dc8a', OUT, .9); ell(c, x + r * .5, y, r * .62, r * .55, '#f9e6a8', OUT, .9); ell(c, x, y - r * .4, r * .66, r * .6, '#fff6d8', OUT, .9); ell(c, x, y, r * .3, r * .2, '#d99a2e', null); }
  function burst(c, x, y, r, n, col, a) { c.beginPath(); for (var i = 0; i < n * 2; i++) { var q = (a || 0) + i * Math.PI / n, k = i % 2 ? r * .62 : r * (1 + (i % 4 ? .12 : -.06)); c.lineTo(x + Math.cos(q) * k, y + Math.sin(q) * k); } c.closePath(); fs(c, col, OUT, 1.5); }
  function emblem(c, x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); poly(c, [[-14, -10], [0, -14], [14, -10], [12, 4], [0, 15], [-12, 4]], HYEL, OUT, 1.8); poly(c, [[-11, -8], [0, -11], [11, -8], [9.400, 3], [0, 11.4], [-9.4, 3]], HRED, OUT, 1.1); text(c, 'Z', 0, -.4, 15, HYEL, OUT, 2.6); c.restore(); }
  function dots(c, x, y, wd, h, k, col) { c.fillStyle = col; for (var j = 0; j * k < h; j++) for (var i = 0; i * k < wd; i++) { c.beginPath(); c.arc(x + i * k + (j % 2) * k / 2, y + j * k, k * .26, 0, TAU); c.fill(); } }
  function yinyang(c, r) { ell(c, 0, 0, r, r, '#f7f3e4', OUT, 1.5); c.beginPath(); c.arc(0, 0, r, Math.PI / 2, -Math.PI / 2); c.arc(0, -r / 2, r / 2, -Math.PI / 2, Math.PI / 2); c.arc(0, r / 2, r / 2, -Math.PI / 2, Math.PI / 2, true); c.closePath(); fs(c, '#241c22', OUT, .8); }
  function petal5(c, x, y, r, col) { for (var i = 0; i < 5; i++) { var a = i * TAU / 5 + .3; ell(c, x + Math.cos(a) * r * .55, y + Math.sin(a) * r * .55, r * .45, r * .42, col, OUT, .7); } ell(c, x, y, r * .24, r * .24, '#d8486a', null); }
  function shojiP(c, x, y, wd, h, nx, ny, art) { rr(c, x, y, wd, h, .6, '#f7eed6', OUT, 1.3); if (art) art(); for (var i = 0; i <= nx; i++) line(c, [[x + wd * i / nx, y], [x + wd * i / nx, y + h]], DWOOD, 1.5); for (i = 0; i <= ny; i++) line(c, [[x, y + h * i / ny], [x + wd, y + h * i / ny]], DWOOD, 1.5); }
  S.table_movie = function (c) {
    shadow(c, 29); cyl(c, 0, 0, 22, 22, 7, '#8e999e'); cyl(c, 0, -7, 20, 20, 6, '#c22f3a'); cyl(c, 0, -13, 21, 21, 6, '#aeb8bc'); cyl(c, 0, -19, 7, 9, 8, '#4a4a54'); [-3, -10, -16].forEach(function (y, i) { rr(c, -9, y + 5, 18, 4.6, .4, '#f2ead6', OUT, .8); line(c, [[-6, y + 7.4], [5, y + 7.4]], ['#8a8474', '#c22f3a', '#8a8474'][i], 1.2); });
    cyl(c, 0, -27, 33, 33, 7, '#9aa5aa'); for (var i = 0; i < 15; i++) { var a = .1 + i * .21; line(c, [[Math.cos(a) * 33, -28 + Math.sin(a) * 16.4], [Math.cos(a) * 33, -33 + Math.sin(a) * 16.4]], '#4c565c', 1.2); }
    c.save(); c.translate(0, -34); c.scale(1, .5); reel(c, 32.4, .5); c.restore(); poly(c, [[-22, -45], [-14, -48], [-24, -22], [-29, -26]], 'rgba(255,255,255,.35)', null);
    c.beginPath(); c.moveTo(24, -25); c.bezierCurveTo(34, -18, 26, -10, 33, -2); fs(c, null, OUT, 6.6); c.beginPath(); c.moveTo(24, -25); c.bezierCurveTo(34, -18, 26, -10, 33, -2); fs(c, null, '#3b3644', 4.6); c.save(); c.setLineDash([1.6, 2.2]); c.beginPath(); c.moveTo(24, -25); c.bezierCurveTo(34, -18, 26, -10, 33, -2); c.lineCap = 'butt'; c.strokeStyle = '#f2ead6'; c.lineWidth = 2.6; c.stroke(); c.restore();
  };
  S.counter_movie = function (c, rot) {
    sqShadow(c, .46); box(c, -.44, -.44, .44, .44, 0, 5, '#8e1c2c'); box(c, -.42, -.42, .42, .42, 5, 37, '#f7ecd6');
    [faceY, faceX].forEach(function (f, k) { f(c, .42, function () { for (var i = 0; i < 4; i++) { c.fillStyle = k ? '#a81f2c' : '#d8323c'; c.fillRect(-20 + i * 10.2, -36.6, 5.1, 31); } }); });
    front(c, rot, .42, function () { rr(c, -15, -31, 30, 22, 2, '#fff3b8', OUT, 1.5); c.save(); rr(c, -13.4, -29.4, 26.8, 18.8, 1.2, '#7a4a1a', OUT, 1); c.clip(); for (var i = 0; i < 17; i++) popcorn(c, -12 + (i * 7) % 26, -10 - (i % 3) * 4.6, 3.6); eye(c, -5, -20, 3, '#c22f2b'); eye(c, 5, -17.6, 2.6, '#3f8ad0'); poly(c, [[-14, -14], [2, -30], [7, -30], [-14, -9]], 'rgba(255,255,255,.4)', null); c.restore(); });
    back(c, rot, .42, function () { rr(c, -13, -32, 26, 24, 1.4, '#8e1c2c', OUT, 1.4); [-7, 1.6].forEach(function (x) { rr(c, x - 2, -27, 8, 14, 1, '#f7ecd6', OUT, 1); line(c, [[x + 2, -26], [x + 2, -14]], HRED, 2); }); }); side(c, rot, .42, function () { ell(c, 0, -21, 11, 9, HYEL, OUT, 1.5); text(c, 'POP', 0, -20.6, 9.6, HRED, OUT, 2.2); });
    box(c, -.47, -.47, .47, .47, 36, 42, '#c22f3a'); [faceY, faceX].forEach(function (f) { f(c, .47, function () { for (var i = 0; i < 7; i++) ell(c, -19 + i * 6.4, -39, 1.7, 1.7, '#fff3b8', OUT, .8); }); }); flat(c, 42, function () { rr(c, -19.6, -19.6, 39.2, 39.2, 2, null, HYEL, 1.6); strip(c, -19, 11, 38, 7); });
  };
  D.counter_movie = function (c, rot, t) { [faceY, faceX].forEach(function (f, k) { f(c, .47, function () { for (var i = 0; i < 7; i++) if ((i + k + Math.floor(t * 3)) % 3 === 0) { haloG(c, -19 + i * 6.4, -39, 5, '255,240,160', .8); ell(c, -19 + i * 6.4, -39, 1.4, 1.4, '#fff', null); } }); }); };
  S.film_light = function (c, rot) {
    shadow(c, 22); [[-17, 4], [17, 4], [0, -9]].forEach(function (p) { rod(c, [[0, -34], p], '#5b5d66', 3); ell(c, p[0], p[1], 2.6, 1.8, '#26242c', OUT, 1); }); rod(c, [[0, -28], [0, -66]], '#aeb4b6', 3.6); stud(c, 0, -46, 3, HRED);
    flip(c, rot, function () {
      var bk = rot > 1; c.beginPath(); c.arc(0, -82, 19, .5, Math.PI - .5); fs(c, null, OUT, 5.4); c.beginPath(); c.arc(0, -82, 19, .5, Math.PI - .5); fs(c, null, '#8e979c', 3); c.save(); c.translate(0, -84); c.rotate(bk ? -.2 : .2);
      if (bk) { poly(c, [[-13, -14], [-18, -25], [18, -25], [13, -14]], '#2a2a32', OUT, 1.5); [-1, 1].forEach(function (s) { poly(c, [[s * 14, -13], [s * 24, -18], [s * 24, 18], [s * 14, 13]], '#2a2a32', OUT, 1.5); }); ell(c, 0, 0, 16, 16, '#3a3a44', OUT, 1.8); [-8, -3, 2, 7].forEach(function (y) { line(c, [[-9, y], [9, y]], OUT, 2); line(c, [[-9, y + 1.3], [9, y + 1.3]], '#6a6a78', .8); }); }
      else { poly(c, [[-14, -13], [-22, -18], [-22, 18], [-14, 13]], '#2a2a32', OUT, 1.5); poly(c, [[14, -13], [25, -19], [25, 19], [14, 13]], '#4a4a56', OUT, 1.5); poly(c, [[-13, -14], [-18, -25], [18, -25], [13, -14]], '#4a4a56', OUT, 1.5); poly(c, [[-13, 14], [-17, 23], [17, 23], [13, 14]], '#23232b', OUT, 1.5); ell(c, 0, 0, 16, 16, '#3a3a44', OUT, 1.8); ell(c, 0, 0, 12.6, 12.6, '#ffe98a', OUT, 1.3); ell(c, -1, -1, 8, 8, '#fff8d0', null); [5, 9].forEach(function (r) { ell(c, 0, 0, r, r, null, '#e8b84a', .9); }); }
      c.restore();
    }); c.beginPath(); c.moveTo(3, -40); c.bezierCurveTo(12, -20, 10, 0, 24, 7); fs(c, null, OUT, 2.6);
  };
  D.film_light = function (c, rot, t) { if (rot > 1) return; flip(c, rot, function () { var k = .3 + .1 * Math.sin(t * 5); c.save(); var g = c.createLinearGradient(0, -82, 26, 6); g.addColorStop(0, 'rgba(255,244,170,' + k * 1.5 + ')'); g.addColorStop(1, 'rgba(255,244,170,0)'); poly(c, [[-9, -76], [10, -92], [50, -10], [10, 8]], g, null); c.restore(); haloG(c, 0, -84, 22, '255,248,200', k * 1.8); }); };
  S.golden_ghoul = function (c, rot) {
    plinth(c, 30, '#2a2730', '#4a3a5a', '#e0ab3a'); front(c, rot, .24, function () { star5(c, 0, -19, 8, '#e0ab3a'); }); flip(c, rot, function () {
      var bk = rot > 1, G1 = '#f0b93a', G2 = '#b87a1a', HI = '#fff0a8'; cyl(c, 0, -35, 13, 11, 6, '#e0ab3a');
      poly(c, [[-7, -41], [-8, -62], [0, -64], [8, -62], [7, -41], [1.6, -41], [0, -56], [-1.6, -41]], G1, OUT, 1.6); poly(c, [[3, -61], [8, -62], [7, -41], [2.6, -41]], G2, null);
      c.beginPath(); c.moveTo(-7, -61); c.lineTo(-10, -78); c.quadraticCurveTo(0, -85, 10, -78); c.lineTo(7, -61); c.closePath(); fs(c, G1, OUT, 1.6); poly(c, [[4, -80], [9.6, -78], [6.8, -62], [2, -62]], G2, null); if (!bk) [-74, -70, -66].forEach(function (y) { line(c, [[-6, y - 1], [0, y + 1], [6, y - 1]], G2, 1.3); });
      // both arms up, holding a brain
      rod(c, [[-9, -77], [-17, -88], [-9, -106]], G1, 4.4); rod(c, [[9, -77], [17, -88], [9, -106]], G2, 4.4); ell(c, 0, -90, 8.4, 9, G1, OUT, 1.6); ell(c, 3, -89, 5, 7.4, '#d0952a', null);
      if (!bk) { [-3, 3.4].forEach(function (x) { ell(c, x, -91, 2.2, 2.6, OUT, null); }); rr(c, -4.6, -86, 9.2, 3.6, 1, OUT, null); [-3, 0, 3].forEach(function (x) { c.fillStyle = HI; c.fillRect(x - .8, -86, 1.6, 1.8); }); } line(c, [[-6, -94], [-3, -97.4]], HI, 1.7); line(c, [[-8, -76], [-6, -64]], HI, 1.6); brain(c, 0, -110, .84, '#f0b93a');
    });
  };
  D.golden_ghoul = function (c, rot, t) { for (var i = 0; i < 3; i++) { var p = (t * .5 + i / 3) % 1, s = Math.sin(p * Math.PI) * 6, x = [-12, 13, 3][i], y = [-104, -86, -120][i]; line(c, [[x - s, y], [x + s, y]], '#fffbe0', 1.6); line(c, [[x, y - s], [x, y + s]], '#fffbe0', 1.6); } };

  S.table_hero = function (c) {
    sqShadow(c, .4); prism(c, oct(.8), 0, 6, HRED); prism(c, oct(.44), 6, 24, HBLUE); [faceY, faceX].forEach(function (f) { f(c, .19, function () { poly(c, [[1, -22], [-4, -14], [-.6, -14], [-2, -7], [4, -16], [.6, -16], [2, -22]], HYEL, OUT, .9); }); });
    prism(c, oct(1), 23, 28, '#1f4488'); prism(c, oct(1.06), 28, 34, HYEL); poly(c, oct(.94).map(function (p) { return P(p[0], p[1], 34); }), HBLUE, OUT, 1.2); poly(c, oct(.8).map(function (p) { return P(p[0], p[1], 34); }), '#3f7ad8', OUT, .9);
    c.save(); path(c, oct(.8).map(function (p) { return P(p[0], p[1], 34); })); c.closePath(); c.clip(); for (var i = 0; i < 12; i += 2) { var a = i * TAU / 12, b = a + TAU / 12; poly(c, [[0, -34], [Math.cos(a) * 60, -34 + Math.sin(a) * 30], [Math.cos(b) * 60, -34 + Math.sin(b) * 30]], '#6fa2ea', null); } c.restore();
    c.save(); c.translate(0, -34); c.scale(1.15, .62); emblem(c, 0, 0, 1.15); c.restore(); poly(c, [[-25, -40], [-14, -46], [-10, -46], [-24, -36]], 'rgba(255,255,255,.5)', null);
  };
  S.counter_hero = function (c, rot) {
    function cover(c, x, y, wd, h, k) { rr(c, x, y, wd, h, .5, [HYEL, HRED, '#38b0b0', '#8a55b8', '#f2952e', '#6fae44'][k], OUT, 1); c.fillStyle = '#fbf6ea'; c.fillRect(x + .8, y + .8, wd - 1.6, 2.8); line(c, [[x + 1.8, y + 2.2], [x + wd - 2.4, y + 2.2]], OUT, 1.2); if (k % 3 === 0) burst(c, x + wd / 2, y + h * .62, wd * .32, 7, HRED); else if (k % 3 === 1) skull(c, x + wd / 2, y + h * .56, .36); else emblem(c, x + wd / 2, y + h * .64, .28); }
    sqShadow(c, .46); box(c, -.44, -.44, .44, .44, 0, 5, HRED); box(c, -.42, -.42, .42, .42, 5, 37, HBLUE);
    front(c, rot, .42, function () { for (var j = 0; j < 2; j++) { for (var i = 0; i < 3; i++) cover(c, -17.6 + i * 12, -35 + j * 14.6, 11, 13, j * 3 + i); rr(c, -19, -25 + j * 14.6, 38, 3.4, .6, '#dfe4e2', OUT, 1); } });
    back(c, rot, .42, function () { dots(c, -18, -34, 38, 28, 4, '#1f4488'); burst(c, 0, -20, 13, 9, HYEL, .2); text(c, 'POW', 0, -19.6, 10, HRED, OUT, 2.4); }); side(c, rot, .42, function () { dots(c, -18, -34, 38, 28, 4, '#1f4488'); emblem(c, 0, -20.4, .92); });
    box(c, -.47, -.47, .47, .47, 36, 42, HYEL); flat(c, 42, function () { rr(c, -19.6, -19.6, 39.2, 39.2, 1.4, '#fbf6ea', OUT, 1.1); clipRect(c, -19, -19, 38, 38, function () { dots(c, -19, -19, 40, 40, 5, '#f2c0b8'); }); poly(c, [[-18, 2], [2, -18], [8, -18], [-18, 8]], 'rgba(255,255,255,.6)', null); });
  };
  S.phone_booth = function (c, rot) {
    sqShadow(c, .42); box(c, -.4, -.4, .4, .4, 0, 6, '#7a1420'); box(c, -.36, -.36, .36, .36, 6, 96, '#c9222e');
    function win(c, fn) { rr(c, -12.6, -82, 25.2, 66, 1, '#8fd0dc', OUT, 1.4); c.save(); c.beginPath(); c.rect(-12.6, -82, 25.2, 66); c.clip(); if (fn) fn(); poly(c, [[-13, -44], [6, -83], [12, -83], [-13, -32]], 'rgba(255,255,255,.45)', null); c.restore(); [-4.2, 4.2].forEach(function (x) { line(c, [[x, -82], [x, -16]], OUT, 2.8); line(c, [[x, -82], [x, -16]], '#e0484a', 1.4); }); [-68, -55, -42, -29].forEach(function (y) { line(c, [[-12.6, y], [12.6, y]], OUT, 2.8); line(c, [[-12.6, y], [12.6, y]], '#e0484a', 1.4); }); }
    function hero() { ell(c, 1, -30, 10, 20, HBLUE, OUT, 1.4); poly(c, [[-7, -46], [-13, -14], [-5, -14]], HRED, OUT, 1.2); emblem(c, 1, -36, .5); ell(c, 1, -58, 7, 8, '#8fbf6a', OUT, 1.3); poly(c, [[-6.4, -61], [8.4, -61], [7.6, -56], [-5.6, -56]], HRED, OUT, 1); [-2, 4].forEach(function (x) { ell(c, x, -58.6, 1.6, 1.3, '#fff', OUT, .6); }); }
    front(c, rot, .36, function () { win(c, hero); stud(c, 14.6, -48, 1.6, '#e0ab3a'); }); side(c, rot, .36, function () { win(c, function () { ell(c, 0, -34, 9, 20, 'rgba(47,98,184,.55)', null); }); }); back(c, rot, .36, function () { panel(c, -12.6, -82, 25.2, 66, '#a81a26', 1); burst(c, 0, -50, 9, 8, HYEL); });
    [faceY, faceX].forEach(function (f) { f(c, .365, function () { rr(c, -16, -95, 32, 9.4, .8, '#fbf6ea', OUT, 1.2); text(c, 'TELEFOAM', 0, -90, 6.4, '#7a1420', null, 0, 29); }); });
    box(c, -.4, -.4, .4, .4, 96, 101, '#a81a26'); box(c, -.3, -.3, .3, .3, 101, 106, '#c9222e'); front(c, rot, .37, function () { c.beginPath(); c.moveTo(6, -16); c.quadraticCurveTo(10, -8, 5, -2); c.lineTo(15, -1); c.quadraticCurveTo(17, -9, 12, -16); c.closePath(); fs(c, HRED, OUT, 1.4); });
  };
  S.power_suit = function (c, rot) {
    shadow(c, 27); prism(c, oct(.84), 0, 7, '#33404c'); prism(c, oct(.66), 7, 11, '#8e9ca6'); poly(c, oct(.5).map(function (p) { return P(p[0], p[1], 11); }), '#4fe0ea', OUT, 1);
    flip(c, rot, function () {
      var bk = rot > 1, R1 = '#5fa83c', R2 = '#37702a', Y1 = '#8a4fd0', HI = '#c4ee90'; function pl(p, col) { poly(c, p, col, OUT, 1.5); }
      if (bk) { c.beginPath(); c.moveTo(-14, -80); c.quadraticCurveTo(-26, -40, -22, -14); c.quadraticCurveTo(-12, -20, -4, -12); c.quadraticCurveTo(6, -20, 14, -12); c.quadraticCurveTo(20, -18, 23, -15); c.quadraticCurveTo(24, -46, 14, -80); c.closePath(); }
      [-1, 1].forEach(function (s) { pl([[s * 2, -46], [s * 13, -46], [s * 12, -31], [s * 3.6, -31]], s > 0 ? R2 : R1); pl([[s * 3, -30], [s * 13, -30], [s * 15, -14], [s * 3.6, -14]], s > 0 ? R2 : R1); ell(c, s * 8, -30.6, 5, 3.6, Y1, OUT, 1.3); pl([[s * 2.6, -10], [s * 3.6, -16], [s * 14.6, -16], [s * 18, -10]], Y1); line(c, [[s * 6, -44], [s * 5.6, -34]], s > 0 ? R1 : HI, 1.4); });
      pl([[-12, -54], [12, -54], [14, -43], [0, -38], [-14, -43]], Y1); c.beginPath(); c.moveTo(-17, -80); c.quadraticCurveTo(0, -87, 17, -80); c.lineTo(12, -52); c.lineTo(-12, -52); c.closePath(); fs(c, R1, OUT, 1.7); poly(c, [[7, -83], [16.4, -80], [11.6, -53], [4, -53]], R2, null); line(c, [[-13, -78], [-10, -57]], HI, 1.8);
      if (!bk) { emblem(c, 0, -69, .62); [-60, -56.4].forEach(function (y) { line(c, [[-6, y], [6, y]], OUT, 1.2); }); } else { rr(c, -8, -78, 16, 21, 2, '#8e9ca6', OUT, 1.4); [-74, -69, -64].forEach(function (y) { line(c, [[-5, y], [5, y]], OUT, 1.4); }); }
      rod(c, [[-17, -76], [-23, -62], [-18, -48]], R1, 7); rod(c, [[17, -76], [24, -64], [21, -50]], R2, 7); [[-18, -46], [21, -48]].forEach(function (p) { ell(c, p[0], p[1], 5.6, 5.6, Y1, OUT, 1.4); ell(c, p[0], p[1] + 1, 2.4, 2.4, '#8ff4ff', OUT, .8); });
      [-1, 1].forEach(function (s) { ell(c, s * 17.4, -80, 8, 7, s > 0 ? '#6a35b0' : '#a873e8', OUT, 1.5); c.beginPath(); c.ellipse(s * 17.4, -78, 6, 4, 0, .2, Math.PI - .2); fs(c, null, OUT, .9); });
      c.beginPath(); c.moveTo(-10, -84); c.lineTo(-11.4, -95); c.bezierCurveTo(-11, -109, 11, -109, 11.4, -95); c.lineTo(10, -84); c.lineTo(4, -79); c.lineTo(-4, -79); c.closePath(); fs(c, R1, OUT, 1.7); [-1, 1].forEach(function (s) { poly(c, [[s * 8, -100], [s * 18, -112], [s * 11.6, -92]], Y1, OUT, 1.4); });
      if (!bk) { c.beginPath(); c.moveTo(-8, -98); c.lineTo(8, -98); c.lineTo(8.4, -88); c.lineTo(4, -81); c.lineTo(-4, -81); c.lineTo(-8.4, -88); c.closePath(); fs(c, BONE, OUT, 1.3); [-1, 1].forEach(function (s) { ell(c, s * 4, -92, 2.8, 3, OUT, null); ell(c, s * 4, -92, 1.6, 1.7, '#8ff4ff', null); }); poly(c, [[0, -90], [-1.3, -87.4], [1.3, -87.4]], OUT, null); [-2, 0, 2].forEach(function (x) { line(c, [[x, -86], [x, -83]], OUT, .9); }); } line(c, [[-8.4, -97], [-5, -103]], HI, 1.8);
    });
  };
  D.power_suit = function (c, rot, t) { var k = .45 + .35 * Math.sin(t * 3); if (rot < 2) { flip(c, rot, function () { haloG(c, -4.4, -91, 5, '143,244,255', k); haloG(c, 4.4, -91, 5, '143,244,255', k); }); } var p = (t * .5) % 1; c.save(); c.globalAlpha = 1 - p; ell(c, 0, -11 - p * 16, 20, 10, null, '#8ff4ff', 1.6); c.restore(); };

  S.table_dojo = function (c) {
    sqShadow(c, .42); corners(.33, function (x, y) { box(c, x - .06, y - .06, x + .06, y + .06, 0, 24, DWOOD); }); box(c, -.38, -.38, .38, .38, 20, 27, '#7a1a20'); [faceY, faceX].forEach(function (f) { f(c, .38, function () { for (var i = 0; i < 5; i++) { rr(c, -17 + i * 7.2, -26, 5, 4.6, .4, '#e0ab3a', OUT, .8); } }); });
    box(c, -.47, -.47, .47, .47, 27, 34, LACQ); [faceY, faceX].forEach(function (f) { f(c, .47, function () { [-19, 19].forEach(function (x) { rr(c, x - 3.4, -34, 6.8, 7, .4, '#e0ab3a', OUT, 1); }); line(c, [[-15, -30.6], [15, -30.6]], '#e0ab3a', 1.2); }); });
    flat(c, 34, function () { rr(c, -19.8, -19.8, 39.6, 39.6, 1, '#8e1c22', '#e0ab3a', 1.5); yinyang(c, 13.6); skull(c, 0, -6.6, .4, '#f7f3e4'); ell(c, 0, 6.8, 2.2, 2.2, '#241c22', null); [[-15, -15], [15, 15], [15, -15], [-15, 15]].forEach(function (p) { petal5(c, p[0], p[1], 4.2, '#f6b8c8'); }); });
  };
  S.counter_dojo = function (c, rot) {
    function bam() { [[-7, -34, -5], [-1, -30, 0], [6, -36, 5]].forEach(function (b) { line(c, [[b[2], -8], [b[0], b[1]]], '#5f8a4a', 2); [0, 1].forEach(function (i) { poly(c, [[b[0], b[1] + 5 + i * 8], [b[0] + 6, b[1] + 1 + i * 8], [b[0] + 2, b[1] + 6 + i * 8]], '#7fae5a', '#3f6a30', .6); }); }); }
    sqShadow(c, .46); box(c, -.45, -.45, .45, .45, 0, 5, '#2a1d1a'); box(c, -.42, -.42, .42, .42, 5, 37, DWOOD);
    front(c, rot, .42, function () { shojiP(c, -17.6, -33, 17, 25, 2, 3, bam); shojiP(c, .6, -33, 17, 25, 2, 3); ell(c, 9, -21, 6, 6, 'rgba(216,50,60,.85)', null); }); side(c, rot, .42, function () { shojiP(c, -17, -33, 34, 25, 4, 3, function () { c.save(); c.translate(-8, 0); bam(); c.restore(); }); });
    back(c, rot, .42, function () { [[-17, -33], [1, -33], [-17, -20], [1, -20]].forEach(function (p) { panel(c, p[0], p[1], 16, 11.4, '#5d3a2e'); ell(c, p[0] + 8, p[1] + 5.6, 2, 2, null, '#e0ab3a', 1.3); }); });
    box(c, -.47, -.47, .47, .47, 36, 42, LACQ); flat(c, 42, function () { rr(c, -19.6, -19.6, 39.2, 39.2, 1, null, '#e0ab3a', 1.6); rr(c, -11, -17, 22, 34, 1, '#e8d9a4', OUT, 1.1); for (var i = 0; i < 9; i++) line(c, [[-10.4, -14 + i * 3.6], [10.4, -14 + i * 3.6]], '#b3a05c', 1); line(c, [[-6, -17], [-6, 17]], '#6b8a3a', 1.2); line(c, [[6, -17], [6, 17]], '#6b8a3a', 1.2); });
  };
  S.katana_rack = function (c, rot) {
    sqShadow(c, .4); lbox(c, rot, -.22, -.42, .22, .42, 0, 8, DWOOD); plane(c, rot, rot < 2 ? .02 : -.02, function () {
      var bk = rot > 1; [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(s * 13, -7); c.lineTo(s * 13, -88); c.lineTo(s * 18, -94); c.lineTo(s * 18, -7); c.closePath(); fs(c, LACQ, OUT, 1.6); line(c, [[s * 14.4, -10], [s * 14.4, -86]], '#e8686a', 1.1); });
      rr(c, -22, -92, 44, 5.4, 1, LACQ, OUT, 1.5); poly(c, [[-26, -100], [-22, -94], [22, -94], [26, -100], [20, -98], [-20, -98]], '#7a1a20', OUT, 1.5); if (!bk) { rr(c, -10, -88, 20, 12, .8, '#f7eed6', OUT, 1.2); skull(c, 0, -82.6, .46); }
      [[-68, '#2a2430', '#d8323c'], [-50, '#1f5a6a', '#e0ab3a'], [-32, '#6a2a5a', '#f7eed6']].forEach(function (k, i) { var y = k[0]; [-15.6, 15.6].forEach(function (x) { poly(c, [[x - 3, y - 3], [x + 3, y - 3], [x + 2, y + 5], [x - 2, y + 5]], '#e0ab3a', OUT, 1.1); }); c.beginPath(); c.moveTo(-27, y + 1); c.quadraticCurveTo(0, y - 6, 15, y - 1.4); fs(c, null, OUT, 6.6); c.beginPath(); c.moveTo(-27, y + 1); c.quadraticCurveTo(0, y - 6, 15, y - 1.4); fs(c, null, k[1], 4.2); c.beginPath(); c.moveTo(-25, y - .4); c.quadraticCurveTo(0, y - 7, 13, y - 2.600); fs(c, null, 'rgba(255,255,255,.55)', 1); rr(c, 14, y - 6, 2.8, 9.4, 1, '#e0ab3a', OUT, 1.1); rod(c, [[17.4, y - 1], [29, y + 2]], k[2], 3.6); [20, 23, 26].forEach(function (x) { line(c, [[x - 1, y - 1.600], [x + 1, y + 2.6]], OUT, 1); }); });
      [[-7, -18], [7, -16]].forEach(function (p) { c.beginPath(); for (var i = 0; i < 8; i++) { var a = i * TAU / 8 + .3, r = i % 2 ? 2.2 : 6; c.lineTo(p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r); } c.closePath(); fs(c, '#c3cbce', OUT, 1.2); ell(c, p[0], p[1], 1.2, 1.2, OUT, null); });
    });
  };
  S.blossom_tree = function (c, rot) {
    shadow(c, 27); prism(c, oct(.86), 3, 14, '#2f5a8a'); poly(c, oct(.74).map(function (p) { return P(p[0], p[1], 14); }), '#4a3426', OUT, 1.2); [faceY, faceX].forEach(function (f) { f(c, .37, function () { line(c, [[-7, -6], [7, -6]], '#f7f3e4', 1.4); ell(c, 0, -9.4, 2, 2, '#f7f3e4', OUT, .7); }); }); [[-9, -15], [8, -13]].forEach(function (p) { ell(c, p[0], p[1], 6, 3, '#6f9a3a', OUT, 1.1); });
    flip(c, rot, function () {
      function limb(p, w0) { c.beginPath(); c.moveTo(p[0], p[1]); c.bezierCurveTo(p[2], p[3], p[4], p[5], p[6], p[7]); fs(c, null, OUT, w0 + 3); c.beginPath(); c.moveTo(p[0], p[1]); c.bezierCurveTo(p[2], p[3], p[4], p[5], p[6], p[7]); fs(c, null, '#5d3a2e', w0); c.beginPath(); c.moveTo(p[0] - w0 * .2, p[1]); c.bezierCurveTo(p[2] - w0 * .2, p[3], p[4] - w0 * .2, p[5], p[6], p[7]); fs(c, null, '#96684e', w0 * .24); }
      limb([0, -14, -13, -28, 13, -38, 1, -58], 9); limb([4, -42, 14, -46, 18, -54, 24, -62], 5); limb([-2, -52, -12, -56, -16, -62, -24, -66], 5);
      [[-24, -66, 15], [24, -63, 14], [-12, -80, 16], [13, -82, 17], [0, -92, 13], [2, -68, 13]].forEach(function (p, i) { blotch(c, p[0], p[1], p[2], p[2] * .72, i % 2 ? '#e88aa6' : '#dc7494', 40 + i, OUT); }); [[-26, -70, 10], [22, -67, 9], [-13, -85, 11], [11, -88, 12], [0, -72, 8]].forEach(function (p, i) { blotch(c, p[0], p[1], p[2], p[2] * .56, '#f6b4c6', 50 + i); });
      [[-30, -64], [-20, -72], [-8, -88], [4, -96], [16, -90], [26, -68], [18, -60], [-12, -70], [6, -76], [-2, -64], [22, -80]].forEach(function (p, i) { petal5(c, p[0], p[1], 4.4, i % 3 ? '#fde0e8' : '#fff6f8'); });
    });
  };
  D.blossom_tree = function (c, rot, t) { for (var i = 0; i < 5; i++) { var p = (t * .16 + i / 5) % 1, x = -24 + i * 12 + Math.sin(t * 1.6 + i * 2) * 5, y = -58 + p * 60; c.save(); c.globalAlpha = Math.min(1, p * 8, (1 - p) * 5); c.translate(x, y); c.rotate(t * 1.4 + i); ell(c, 0, 0, 3, 1.7, '#fbc6d4', OUT, .8); c.restore(); } };

  DH.Furn = {
    P: P, ids: Object.keys(S), skull: skull, brain: brain, bone: bone,
    draw: function (c, id, rot) { var f = S[id]; if (!f) return; c.save(); inked(c, function (g) { f(g, norm(rot)); }); c.restore(); },
    drawDynamic: function (c, id, rot, t, state) { var f = D[id]; if (!f) return; c.save(); f(c, norm(rot), t || 0, state || {}); c.restore(); },
    hasDynamic: function (id) { return !!D[id]; },
    drawChairFront: function (c, id, rot) { rot = norm(rot); if (rot < 2 || id.indexOf('chair_') !== 0) return; c.save(); inked(c, function (g) { chairBack(g, id, rot); }); c.restore(); },
    drawGround: function (c, W, H, doorY) { c.save(); drawGround(c, W, H, doorY); c.restore(); },
    drawRoom: function (c, W, H, f, wl, doorY, win, hung) { c.save(); drawRoom(c, W, H, f || 'cracked', wl || 'rundown', doorY, win, hung); c.restore(); },
    wallSlots: wallSlots, artIds: Object.keys(W),
    drawArtSwatch: function (c, id, win) { c.save(); c.scale(1.05, 1.05); c.translate(0, 86); hang(c, { x: 0, n: 0 }, id, rng(4), win); c.restore(); },
    drawWindowSwatch: function (c, st) { c.save(); c.scale(1.05, 1.05); c.translate(0, 86); wWindow(c, 0, rng(4), st); c.restore(); },
    // hanging sign by the entrance, origin on the ground at the middle of the doorway
    drawOpenSign: function (c, open, t) {
      c.save(); if (!open) { var a = P(0, -.5), b = P(0, .5); [-20, -38].forEach(function (z) { rod(c, [[a[0], a[1] + z], [b[0], b[1] + z]], '#e2b530', 4.4); }); }
      c.translate(0, -58 + Math.sin(t * 1.6)); line(c, [[-20, -12], [0, -26], [20, -12]], OUT, 2); rr(c, -33, -13, 66, 26, 3, open ? '#4c7d2a' : '#a82c27', OUT, 2.4); rr(c, -30, -10, 60, 20, 1.6, null, 'rgba(255,253,240,.55)', 1.2); text(c, open ? 'OPEN' : 'CLOSED', 0, 1, open ? 16 : 13, '#f7f3e4', OUT, 3.2); c.restore();
    },
    drawSign: function (c, W, H, t, on) { c.save(); drawSign(c, W, H, t || 0, on !== false); c.restore(); },
    drawDoorPost: function (c, which, t) { c.save(); drawDoorPost(c, which, t || 0); c.restore(); },
    floorStyles: ['cracked', 'checker', 'teal', 'wood', 'slime', 'marble', 'tavern', 'deck', 'station', 'gulch', 'labfloor', 'petals', 'patch', 'snowfloor', 'flagstone', 'brassfloor', 'shag', 'talavera', 'sand', 'starwalk', 'comicfloor', 'tatami'],
    wallStyles: ['rundown', 'diner', 'purple', 'brick', 'crypt', 'gold', 'snug', 'hull', 'airlock', 'saloon', 'labwall', 'hearts', 'webbed', 'giftwrap', 'keep', 'boilerwall', 'groovy', 'adobe', 'shack', 'velvet', 'skyline', 'shoji'],
    drawFloorSwatch: function (c, st) { c.save(); c.scale(.46, .46); var r = rng(12); for (var y = -1; y < 1; y++) for (var x = -1; x < 1; x++) floorTile(c, st, x, y, r); poly(c, [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], null, OUT, 5); c.restore(); },
    drawWallSwatch: function (c, st) { c.save(); c.translate(-42, 28); c.scale(.44, .44); wallPaint(c, st, 190, 128, rng(4)); c.beginPath(); c.rect(0, -128, 190, 128); fs(c, null, OUT, 5); c.restore(); }
  };
})();
