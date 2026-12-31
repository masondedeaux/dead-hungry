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
    else if (id === 'chair_pub') { plane(c, rot, rot < 2 ? -.27 : .27, function () { [-6, 0, 6].forEach(function (x) { rod(c, [[x, -20], [x, -40]], PUBL, 2.4); ell(c, x, -30, 2.1, 2.8, PUBL, OUT, .9); }); [-12, 12].forEach(function (x) { rod(c, [[x, -18], [x, -50]], PUBW, 3.6); stud(c, x, -32, 2.6); }); }); extrude(c, rot, -.32, -.23, function (c) { c.beginPath(); c.moveTo(-15, -37); c.quadraticCurveTo(0, -34, 15, -37); c.lineTo(16, -51); c.quadraticCurveTo(0, -61, -16, -51); c.closePath(); }, '#4d2510', function (c, f) { c.beginPath(); c.moveTo(-12, -39); c.quadraticCurveTo(0, -36.6, 12, -39); c.lineTo(12.6, -49.4); c.quadraticCurveTo(0, -57, -12.6, -49.4); c.closePath(); fs(c, f ? GREEN : PUBW, OUT, 1); if (f) { [[-6, -46], [0, -47], [6, -46]].forEach(function (p) { line(c, [[p[0] - 3, p[1] + 5], p, [p[0] + 3, p[1] + 5]], '#0f3d2a', .8); stud(c, p[0], p[1], 1.2); }); line(c, [[-10, -49], [-4, -52]], '#7fd0a4', 1.4); } else skull(c, 0, -46.6, .56, '#f0cc6a'); }, PUBL); }
    else if (id === 'chair_pirate') extrude(c, rot, -.33, -.23, function (c) { path(c, [[-15, -14], [-16, -50], [-12, -57], [-9, -54], [-6, -66], [-1, -62], [2, -71], [6, -64], [9, -67], [11, -56], [16, -53], [15, -14]]); c.closePath(); }, '#5e4630', function (c, f) {
      [[-15.4, -8, 0], [-7.8, 0, 1], [0, 7.8, 2], [7.8, 15.4, 3]].forEach(function (b) { c.save(); path(c, [[-15, -14], [-16, -50], [-12, -57], [-9, -54], [-6, -66], [-1, -62], [2, -71], [6, -64], [9, -67], [11, -56], [16, -53], [15, -14]]); c.closePath(); c.clip(); c.fillStyle = DRIFT[b[2]]; c.fillRect(b[0], -74, b[1] - b[0] + .4, 62); grain(c, b[0] + .6, -64, 6.4, 48, 3, '#5e4630', 40 + b[2]); if (b[2]) line(c, [[b[0], -14], [b[0], -72]], OUT, 1); c.restore(); });
      rope(c, -15.5, -24, 15.5, -24, 3); if (f) { line(c, [[-9, -34], [9, -50]], OUT, 4.8); line(c, [[9, -34], [-9, -50]], OUT, 4.8); bone(c, -9, -34, 9, -50, 2.6); bone(c, 9, -34, -9, -50, 2.6); skull(c, 0, -43, .92); rr(c, -8.6, -52, 17.2, 4.6, 1.6, '#b3271f', OUT, 1); [-4, 0, 4].forEach(function (x) { ell(c, x, -49.7, .8, .8, '#f7e8d0', null); }); } else { plank(c, -14, -32, 14, -46, 5.4, '#927450', 8); ell(c, 0, -55, 2.2, 2.2, '#231b17', null); }
    }, '#927450');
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
    else if (id === 'chair_pub') { [[-17, 1], [17, 1], [0, -7], [0, 9]].forEach(function (p) { rod(c, [[p[0] * .55, p[1] * .55 - 17], [p[0], p[1]]], PUBW, 3.6); }); c.beginPath(); c.ellipse(0, -7, 13, 6.4, 0, 0, TAU); fs(c, null, OUT, 4.6); fs(c, null, BRASS, 2.6); c.beginPath(); c.ellipse(0, -7.7, 13, 6.4, 0, .6, 2.2); fs(c, null, '#f6dc86', .8); cyl(c, 0, -13, 15, 19, 5, PUBW); cyl(c, 0, -17.4, 19, 18, 5, GREEN, '#2b8a60'); for (var i = 0; i < 8; i++) { var a = .15 + i * .406; stud(c, Math.cos(a) * 19, -18.4 + Math.sin(a) * 9.4, 1.2, '#f0cc6a'); } [0, 1.05, 2.1, 3.14, 4.2, 5.24].forEach(function (a) { line(c, [[Math.cos(a) * 3, -22.4 + Math.sin(a) * 1.5], [Math.cos(a) * 14, -22.4 + Math.sin(a) * 6.6]], '#0f3d2a', .8); }); c.beginPath(); c.ellipse(0, -22.4, 13, 6, 0, Math.PI, Math.PI * 1.5); fs(c, null, '#9fe6bf', 1.6); stud(c, 0, -22.4, 1.8); }
    else if (id === 'chair_pirate') { cyl(c, 0, 0, 15, 19, 9, '#927450'); cyl(c, 0, -9, 19, 17, 9, '#a88a63'); [-13, -6.5, 0, 6.5, 13].forEach(function (x) { line(c, [[x * .85, 7.6 - Math.abs(x) * .28], [x * 1.1, -2 - Math.abs(x) * .26], [x, -10.6 - Math.abs(x) * .26]], '#4c3722', 1); }); [[0, -2, 16], [0, -14.4, 18]].forEach(function (h) { c.beginPath(); c.ellipse(h[0], h[1], h[2], h[2] / 2, 0, .02, Math.PI - .02); fs(c, null, OUT, 4.4); fs(c, null, '#6a6a6c', 2.6); [.6, 1.57, 2.5].forEach(function (a) { stud(c, Math.cos(a) * h[2], h[1] + Math.sin(a) * h[2] / 2, 1, '#b9bfc1'); }); }); cyl(c, 0, -18, 16, 15, 4, '#a32a22', '#c23a2e'); c.beginPath(); c.ellipse(0, -21, 15.4, 7.6, 0, .1, Math.PI - .1); fs(c, null, GOLD, 1.3); c.beginPath(); c.ellipse(0, -22, 11, 5, 0, Math.PI, Math.PI * 1.5); fs(c, null, '#ffc3b4', 1.5); }
    else if (id === 'chair_space') { cyl(c, 0, 1, 16, 12, 4, DARK); c.beginPath(); c.ellipse(0, 0, 14.4, 7, 0, .1, Math.PI - .1); fs(c, null, CYAN, 1.5); cyl(c, 0, -3, 5, 5, 9, '#aebac0'); [-7, -10].forEach(function (y) { c.beginPath(); c.ellipse(0, y, 5, 2.2, 0, 0, Math.PI); fs(c, null, OUT, .9); }); prism(c, [[-.18, -.28], [.18, -.28], [.28, -.18], [.28, .18], [.18, .28], [-.18, .28], [-.28, .18], [-.28, -.18]], 12, 18, WHITE); box(c, -.23, -.23, .23, .23, 17, 22, DARK); flat(c, 22, function () { line(c, [[-10, 0], [10, 0]], OUT, 1); line(c, [[-9, 9], [-9, -9], [8, -9]], '#7f98a8', 1.2); rr(c, -3, -3, 6, 6, 1, '#e2872a', OUT, .9); }); [faceY, faceX].forEach(function (f) { f(c, .28, function () { rr(c, -5, -16.4, 10, 2.8, 1.2, CYAN, OUT, .8); }); }); }
    else { cabrioles(c, .24, 13, BRASS, '#f0cc6a'); box(c, -.28, -.28, .28, .28, 10, 17, BRASS); front(c, rot, .28, function () { scroll(c, -1, -12, .5, -1, '#f0cc6a'); scroll(c, 1, -12, .5, 1, '#f0cc6a'); }); side(c, rot, .28, function () { for (var i = -2; i < 3; i++) stud(c, i * 5, -13.4, 1.3, '#f0cc6a'); }); box(c, -.27, -.27, .27, .27, 16, 22, '#8c2443'); flat(c, 22, function () { line(c, [[-10, 9], [-10, -10], [9, -10]], '#d8788f', 1.4); stud(c, 0, 0, 1.4); [[-8, -8], [8, -8], [-8, 8], [8, 8]].forEach(function (p) { line(c, [[p[0] * .25, p[1] * .25], p], '#54122a', .9); }); }); }
  }
  ['chair_crate', 'chair_diner', 'chair_bone', 'chair_throne', 'chair_pub', 'chair_pirate', 'chair_space'].forEach(function (id) {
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
    var F = { gingham: ['#ece6d6', '#cfc8b4'], neon: ['#3a3d42', '#e0568c'], stained: ['#6b6a62', '#a3a298'], gothic: ['#5c3018', '#8a5530'], golden: ['#a8741e', '#f0cc6a'] }[st] || ['#8a6236', '#a87a48'], arch = st === 'gothic' || st === 'stained' || st === 'golden', i, j;
    function shape(g) { c.beginPath(); c.moveTo(x - 23 - g, -58 + g); c.lineTo(x - 23 - g, arch ? -88 : -109 - g); if (arch) { c.quadraticCurveTo(x - 20 - g, -106 - g, x, -118 - g); c.quadraticCurveTo(x + 20 + g, -106 - g, x + 23 + g, -88); } else c.lineTo(x + 23 + g, -109 - g); c.lineTo(x + 23 + g, -58 + g); c.closePath(); }
    shape(6); fs(c, F[0], OUT, 1.8); shape(4); fs(c, null, shade(F[0], .4), 1.1); shape(1.6); fs(c, null, shade(F[0], -.4), 1.4); c.save(); shape(0); c.clip(); glass(c, x, '#8fb4c0', '#bcd3d2', -120);
    if (st === 'gothic') { for (i = -3; i < 4; i++) line(c, [[x + i * 7.6, -120], [x + i * 7.6, -56]], OUT, 1); for (j = 0; j < 6; j++) line(c, [[x - 24, -64 - j * 9.4], [x + 24, -64 - j * 9.4]], OUT, 1); }
    if (st === 'golden') { for (i = -7; i < 8; i++) { line(c, [[x + i * 9 - 34, -120], [x + i * 9 + 34, -56]], OUT, 1); line(c, [[x + i * 9 + 34, -120], [x + i * 9 - 34, -56]], OUT, 1); } [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(x + s * 25, -112); c.quadraticCurveTo(x + s * 2, -104, x + s * 11, -84); c.quadraticCurveTo(x + s * 15, -78, x + s * 19, -56); c.lineTo(x + s * 25, -56); fs(c, '#8c2430', OUT, 1.2); line(c, [[x + s * 11, -98], [x + s * 17, -80], [x + s * 21, -58]], '#54121c', 1.2); line(c, [[x + s * 16, -104], [x + s * 21, -80]], '#cf6a72', 1.1); rod(c, [[x + s * 12, -83], [x + s * 24, -80]], '#e3b64a', 2); }); }
    if (st === 'gingham') { [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(x + s * 24, -96); c.lineTo(x + s * 7, -96); c.quadraticCurveTo(x + s * 11, -80, x + s * 18, -76); c.quadraticCurveTo(x + s * 15, -66, x + s * 13, -57); c.lineTo(x + s * 24, -57); fs(c, '#c23a34', OUT, 1.2); [12, 16, 20].forEach(function (k) { line(c, [[x + s * k, -95], [x + s * (k + 3), -78]], '#f1e9d2', 1.4); }); line(c, [[x + s * 19, -75], [x + s * 18, -58]], '#f1e9d2', 1.4); line(c, [[x + s * 23, -77], [x + s * 15, -75]], '#f0cc4a', 2.4); }); for (i = 0; i < 8; i++) for (j = 0; j < 3; j++) { c.fillStyle = (i + j) % 2 ? '#f6f0e0' : '#c23a34'; c.fillRect(x - 24 + i * 6, -110 + j * 5.4, 6, 5.4); } line(c, [[x - 24, -93.6], [x + 24, -93.6]], OUT, 1.2); }
    if (st === 'stained') { ['#b8342e', '#d9822e', '#e8c048', '#6fa83a', '#36918e', '#3f68a8', '#75508f', '#c96a84'].forEach(function (col, k) { var a = k * Math.PI / 4, b = a + Math.PI / 4, m = a + Math.PI / 8; poly(c, [[x, -84], [x + Math.cos(a) * 60, -84 + Math.sin(a) * 60], [x + Math.cos(b) * 60, -84 + Math.sin(b) * 60]], col, OUT, 1.4); poly(c, [[x, -84], [x + Math.cos(a) * 24, -84 + Math.sin(a) * 24], [x + Math.cos(m) * 24, -84 + Math.sin(m) * 24]], shade(col, .4), null); }); ell(c, x, -84, 21, 21, null, OUT, 1.2); ell(c, x, -84, 14, 14, '#f2e4ae', OUT, 1.6); skull(c, x, -84, 1); poly(c, [[x - 2, -120], [x + 5, -120], [x - 17, -56], [x - 24, -56]], 'rgba(255,255,250,.25)', null); }
    c.restore();
    if (st === 'gothic') { line(c, [[x, -117], [x, -58]], OUT, 4.4); line(c, [[x, -117], [x, -58]], F[1], 2.4); line(c, [[x - 23, -88], [x + 23, -88]], OUT, 4); line(c, [[x - 23, -88], [x + 23, -88]], F[1], 2); }
    else if (!arch) { line(c, [[x, -109], [x, -58]], OUT, 4.4); line(c, [[x, -109], [x, -58]], shade(F[0], .15), 2.4); }
    if (st === 'neon') { shape(3.8); fs(c, null, OUT, 6); shape(3.8); fs(c, null, F[1], 4.2); shape(3.8); fs(c, null, '#ffe3ec', .9); }
    shape(0); fs(c, null, OUT, 1.4); if (st === 'golden') { shape(3); fs(c, null, F[1], 1.4); brain(c, x, -120, .5, '#e0a428'); [-1, 1].forEach(function (s) { scroll(c, x + s * 5, -113, .8, s, BRASS, s * .5); }); }
    rr(c, x - 31, -55, 62, 7, 1, st === 'neon' ? '#5a5e64' : F[st === 'stained' ? 1 : 0], OUT, 1.6); line(c, [[x - 29, -53], [x + 28, -53]], 'rgba(255,253,240,.6)', 1.1);
  }
  function wPoster(c, x, k) { c.save(); c.translate(x, -82); c.rotate(k % 2 ? .06 : -.05); rr(c, -17, -24, 34, 48, .6, ['#e8d6a4', '#c8702a', '#7d9c4a'][k % 3], OUT, 1.4); line(c, [[-15, 20], [-15, -22], [13, -22]], 'rgba(255,253,240,.6)', 1.1); if (k % 3 === 0) { text(c, 'WANTED', 0, -15, 9, '#5c2217'); brain(c, 0, 0, .75, '#d98a96'); text(c, 'FRESH', 0, 16, 9, '#5c2217'); } else if (k % 3 === 1) { skull(c, 0, -5, 1.2); text(c, 'EAT!', 0, 15, 12, '#f7f0da', OUT, 3); } else { text(c, 'BITE', 0, -15, 11, '#f7f0da', OUT, 3); eye(c, 0, 0, 8, '#c22f2b'); text(c, 'ME', 0, 16, 11, '#f7f0da', OUT, 3); } poly(c, [[17, 24], [9, 24], [17, 16]], '#b9a478', OUT, 1); stud(c, 0, -21.6, 1.5, '#c22f2b'); c.restore(); }
  function wChalk(c, x) { rr(c, x - 27, -116, 54, 66, 1, '#7a4a28', OUT, 1.8); line(c, [[x - 25, -52], [x - 25, -114], [x + 24, -114]], '#b9804a', 1.2); rr(c, x - 23, -112, 46, 58, .6, '#2b3330', OUT, 1.2); blotch(c, x + 4, -80, 18, 12, '#36403c', 4); text(c, 'MENU', x, -104, 11, '#f4efdc'); [['BRAIN', '5'], ['GOO', '8'], ['TOES', '12']].forEach(function (m, i) { c.font = '8px ' + FONT; c.textAlign = 'left'; c.fillStyle = ['#e8a8b0', '#bcd890', '#ecc98a'][i]; c.fillText(m[0], x - 19, -91 + i * 11); c.textAlign = 'right'; c.fillText('$' + m[1], x + 19, -91 + i * 11); }); line(c, [[x - 18, -60], [x + 6, -61]], '#cfd6cc', 1.1); skull(c, x + 14, -62, .4); }
  function wLamp(c, x) { scroll(c, x - 1, -72, .8, -1, BRASS); scroll(c, x + 1, -72, .8, 1, BRASS); rr(c, x - 4, -82, 8, 15, 1.6, BRASS, OUT, 1.2); rod(c, [[x, -76], [x, -86]], BRASS, 2); poly(c, [[x - 11, -85], [x + 11, -85], [x + 7, -101], [x - 7, -101]], '#f2dd9a', OUT, 1.5); poly(c, [[x + 3, -85], [x + 11, -85], [x + 7, -101], [x + 3, -101]], '#cfa650', null); line(c, [[x - 7, -87], [x - 4.6, -99]], '#fffbe8', 1.8); poly(c, [[x - 11, -85], [x + 11, -85], [x + 7, -101], [x - 7, -101]], null, OUT, 1.5); line(c, [[x - 10, -87.4], [x + 10, -87.4]], '#a8742e', 1); }
  function leftPlane(c, H, fn) { tf(c, 1, -.5, 0, 1, -H * 48, H * 24, fn); }
  function rightPlane(c, fn) { tf(c, 1, .5, 0, 1, 0, 0, fn); }
  var WALLCOL = { rundown: '#a87f45', diner: '#b9bfc1', purple: '#6b3a1c', brick: '#7a4a28', crypt: '#8a8980', gold: '#6b3418', snug: '#4b2813', hull: '#6f5f4a', airlock: '#c3cbd0' };

  function drawRoom(c, W, H, fst, wst, doorY, win) {
    var r = rng(77), x, y, i, T = 130, cap = C(WALLCOL[wst] || WALLCOL.rundown), k = .2; if (doorY === undefined || doorY === null) doorY = Math.floor(H / 2);
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) floorTile(c, fst, x, y, r);
    if (fst === 'marble') { border(c, W, H, .08, .4, '#26302b', '#d9ac4c'); [[1, 0], [0, 1]].forEach(function (d) { for (i = .5; i < (d[0] ? W : H); i += .5) [.24, (d[0] ? H : W) - .24].forEach(function (q) { var a = d[0] ? [i, q] : [q, i]; poly(c, [P(a[0] - .08, a[1]), P(a[0], a[1] - .08), P(a[0] + .08, a[1]), P(a[0], a[1] + .08)], '#d9ac4c', null); }); }); }
    if (fst === 'wood') border(c, W, H, .1, .22, '#4b2813', '#c49050'); if (fst === 'teal') border(c, W, H, .03, .14, '#2f8380', '#1f5a5a');
    if (fst === 'tavern') border(c, W, H, .08, .3, '#1f4a38', BRASS); if (fst === 'station') border(c, W, H, .04, .16, '#27323a', '#62e4ee');
    if (fst === 'deck') { border(c, W, H, .1, .24, '#5c4c38', OUT); [[0, 0, 1, 0, W], [0, 0, 0, 1, H], [0, H, 1, 0, W], [W, 0, 0, 1, H]].forEach(function (e) { var q = .17, p = function (t) { return P(e[2] ? t : e[0] ? W - q : q, e[3] ? t : e[1] ? H - q : q); }, a = q, b = e[4] - q; line(c, [p(a), p(b)], OUT, 6.4); line(c, [p(a), p(b)], '#c9a366', 4); for (i = a; i < b - .06; i += .09) { var m = p(i), n = p(i + .06); line(c, [[m[0], m[1] - 1.6], [n[0], n[1] + 1.6]], '#7d5f30', 1); } }); }
    poly(c, [P(0, 0), P(W, 0), P(W, .16), P(.28, .16), P(.28, H), P(0, H)], 'rgba(23,19,15,.26)', null); // hard contact shadow under the walls
    // left wall
    leftPlane(c, H, function () { wallPaint(c, wst, H * 48, T, rng(5)); if (H >= 9) { var e = (H * 48 - 250) / 4; wWindow(c, e, r, win); wWindow(c, H * 48 - e, r, win); } if (H >= 13) { wPoster(c, H * 24 - 125 - 26, 1); wPoster(c, H * 24 + 125 + 26, 2); } c.fillStyle = 'rgba(30,16,10,.16)'; c.fillRect(0, -T, H * 48, T); c.beginPath(); c.rect(0, -T, H * 48, T); fs(c, null); });
    // right wall
    rightPlane(c, function () { wallPaint(c, wst, W * 48, T, rng(9)); var n = Math.floor(W * 48 / 70), s = W * 48 / n, seq = ['window', 'chalk', 'lamp', 'window', 'poster', 'lamp', 'window', 'poster', 'lamp', 'window']; for (i = 0; i < n; i++) { var q = seq[i % seq.length], cx = (i + .5) * s; if (q === 'window') wWindow(c, cx, r, win); else if (q === 'chalk') wChalk(c, cx); else if (q === 'lamp') wLamp(c, cx); else wPoster(c, cx, i); } c.beginPath(); c.rect(0, -T, W * 48, T); fs(c, null); });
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
  function pumpkin(c, s) { c.save(); c.scale(s, s); shadow(c, 14); ell(c, -6, -8, 8, 9, '#c27a38'); ell(c, 6, -8, 8, 9, '#96561f'); ell(c, 0, -8, 7.5, 10, '#cc8640'); line(c, [[-3, -14], [-4, -8]], '#ecc08a', 1.3); rod(c, [[0, -17], [3, -22]], '#6d7d3c', 2.4); c.restore(); }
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
      (function (k, sd) { add(x, y, k < .4 ? function (c) { tree(c, sd, .8 + (sd % 40) / 100); } : k < .75 ? function (c) { tomb(c, sd % 3); } : k < .85 ? function (c) { pumpkin(c, .8 + (sd % 40) / 100); } : rock); })(k, sd);
    }
    add(W + 3, doorY - 5.5 < -2 ? -3 : doorY - 5.5, function (c) { car(c, '#7a8f96'); }); add(W + 4.7, H + 5, function (c) { car(c, '#a87a4c'); });
    for (y = -6; y < H + 10; y += 8) add(R1 + .4, y, function (c) { streetLamp(c, -1); });
    add(W + .5, -.9, trash); add(S1 - .35, doorY + 2.4 > H ? doorY - 2 : doorY + 2.4, hydrant);
    L.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (o) { var q = P(o[1], o[2]); c.save(); c.translate(q[0], q[1]); inked(c, o[3]); c.restore(); });
  }

  /* ---------- public api ---------- */
  function norm(r) { return ((Math.round(r || 0) % 4) + 4) % 4; }
  DH.Furn = {
    P: P, ids: Object.keys(S), skull: skull, brain: brain, bone: bone,
    draw: function (c, id, rot) { var f = S[id]; if (!f) return; c.save(); inked(c, function (g) { f(g, norm(rot)); }); c.restore(); },
    drawDynamic: function (c, id, rot, t, state) { var f = D[id]; if (!f) return; c.save(); f(c, norm(rot), t || 0, state || {}); c.restore(); },
    hasDynamic: function (id) { return !!D[id]; },
    drawChairFront: function (c, id, rot) { rot = norm(rot); if (rot < 2 || id.indexOf('chair_') !== 0) return; c.save(); inked(c, function (g) { chairBack(g, id, rot); }); c.restore(); },
    drawGround: function (c, W, H, doorY) { c.save(); drawGround(c, W, H, doorY); c.restore(); },
    drawRoom: function (c, W, H, f, wl, doorY, win) { c.save(); drawRoom(c, W, H, f || 'cracked', wl || 'rundown', doorY, win); c.restore(); },
    drawWindowSwatch: function (c, st) { c.save(); c.scale(1.05, 1.05); c.translate(0, 86); wWindow(c, 0, rng(4), st); c.restore(); },
    // hanging sign by the entrance, origin on the ground at the middle of the doorway
    drawOpenSign: function (c, open, t) {
      c.save(); if (!open) { var a = P(0, -.5), b = P(0, .5); [-20, -38].forEach(function (z) { rod(c, [[a[0], a[1] + z], [b[0], b[1] + z]], '#e2b530', 4.4); }); }
      c.translate(0, -58 + Math.sin(t * 1.6)); line(c, [[-20, -12], [0, -26], [20, -12]], OUT, 2); rr(c, -33, -13, 66, 26, 3, open ? '#4c7d2a' : '#a82c27', OUT, 2.4); rr(c, -30, -10, 60, 20, 1.6, null, 'rgba(255,253,240,.55)', 1.2); text(c, open ? 'OPEN' : 'CLOSED', 0, 1, open ? 16 : 13, '#f7f3e4', OUT, 3.2); c.restore();
    },
    drawSign: function (c, W, H, t, on) { c.save(); drawSign(c, W, H, t || 0, on !== false); c.restore(); },
    drawDoorPost: function (c, which, t) { c.save(); drawDoorPost(c, which, t || 0); c.restore(); },
    floorStyles: ['cracked', 'checker', 'teal', 'wood', 'slime', 'marble', 'tavern', 'deck', 'station'],
    wallStyles: ['rundown', 'diner', 'purple', 'brick', 'crypt', 'gold', 'snug', 'hull', 'airlock'],
    drawFloorSwatch: function (c, st) { c.save(); c.scale(.46, .46); var r = rng(12); for (var y = -1; y < 1; y++) for (var x = -1; x < 1; x++) floorTile(c, st, x, y, r); poly(c, [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], null, OUT, 5); c.restore(); },
    drawWallSwatch: function (c, st) { c.save(); c.translate(-42, 28); c.scale(.44, .44); wallPaint(c, st, 190, 128, rng(4)); c.beginPath(); c.rect(0, -128, 190, 128); fs(c, null, OUT, 5); c.restore(); }
  };
})();
