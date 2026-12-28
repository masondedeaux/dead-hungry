/* Dead Hungry - vector icon set + logo. Every icon is drawn in a -50..50 space. t = seconds. */
(function () {
  'use strict';
  var DH = window.DH = window.DH || {};
  var O = '#2a1633', LW = 5, PI = Math.PI;
  var FONT = '"Segoe UI Black","Arial Black",Impact,sans-serif';

  /* ---------- helpers ---------- */
  var pc = {}, pn = 0;
  function pp(d) {
    var p = pc[d];
    if (!p) { if (++pn > 1500) { pc = {}; pn = 0; } p = pc[d] = new Path2D(d); }
    return p;
  }
  function el(x, y, rx, ry) {
    if (ry == null) ry = rx;
    return 'M' + (x - rx) + ' ' + y + 'A' + rx + ' ' + ry + ' 0 1 1 ' + (x + rx) + ' ' + y + 'A' + rx + ' ' + ry + ' 0 1 1 ' + (x - rx) + ' ' + y + 'Z';
  }
  function rr(x, y, w, h, r) {
    return 'M' + (x + r) + ' ' + y + 'h' + (w - 2 * r) + 'q' + r + ' 0 ' + r + ' ' + r + 'v' + (h - 2 * r) + 'q0 ' + r + ' ' + (-r) + ' ' + r +
      'h' + (-(w - 2 * r)) + 'q' + (-r) + ' 0 ' + (-r) + ' ' + (-r) + 'v' + (-(h - 2 * r)) + 'q0 ' + (-r) + ' ' + r + ' ' + (-r) + 'Z';
  }
  // fill + outline (s===0 -> no outline)
  function P(c, d, f, s, w) {
    var p = pp(d);
    if (f) { c.fillStyle = f; c.fill(p); }
    if (s !== 0) { c.strokeStyle = s || O; c.lineWidth = w || LW; c.stroke(p); }
  }
  function L(c, d, col, w) { c.strokeStyle = col || O; c.lineWidth = w || LW; c.stroke(pp(d)); }
  // cel shaded: shade crescent bottom-right
  function K(c, d, base, shade, o, w) {
    var p = pp(d); if (o == null) o = 5;
    c.fillStyle = shade; c.fill(p);
    c.save(); c.clip(p); c.translate(-o * 0.7, -o); c.fillStyle = base; c.fill(p); c.restore();
    if (w !== 0) { c.strokeStyle = O; c.lineWidth = w || LW; c.stroke(p); }
  }
  function G(c, d, w, a) { c.save(); c.globalAlpha *= a || 0.8; L(c, d, '#fff', w || 4); c.restore(); }
  function clip(c, d, fn) { c.save(); c.clip(pp(d)); fn(); c.restore(); }
  function at(c, x, y, s, r, fn) { c.save(); c.translate(x, y); if (r) c.rotate(r); if (s !== 1) c.scale(s, s); fn(); c.restore(); }
  function TX(c, s, x, y, size, fill, w) {
    c.font = '900 ' + size + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (w !== 0) { c.strokeStyle = O; c.lineWidth = w || 8; c.strokeText(s, x, y); }
    c.fillStyle = fill; c.fillText(s, x, y);
  }
  function tw(c, x, y, r, a) { // twinkle
    c.save(); c.globalAlpha *= a == null ? 1 : a;
    P(c, 'M' + x + ' ' + (y - r) + 'Q' + x + ' ' + y + ' ' + (x + r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y + r) + 'Q' + x + ' ' + y + ' ' + (x - r) + ' ' + y + 'Q' + x + ' ' + y + ' ' + x + ' ' + (y - r) + 'Z', '#fff', 0);
    c.restore();
  }

  /* ---------- reusable parts ---------- */
  function plate(c, a, b, inner) {
    P(c, el(0, 22, 46, 23), b || '#b9a5d6');
    P(c, el(0, 17, 46, 23), a || '#fff8ec');
    P(c, el(0, 16, 33, 15), inner || '#e4d6ee', 0);
    G(c, 'M-40 14Q-34 2 -18 -2', 3);
  }
  function bowl(c, a, b, liq, liqHi) {
    P(c, el(0, 42, 20, 6), b);
    K(c, 'M-44 4Q-42 40 -14 44L14 44Q42 40 44 4Z', a, b, 9);
    P(c, el(0, 4, 44, 18), a);
    P(c, el(0, 5, 36, 13), liq, O, 3);
    P(c, 'M-32 3Q-20 -6 4 -5Q-16 0 -26 7Z', liqHi, 0);
    G(c, 'M-36 18Q-33 30 -24 36', 4.5);
  }
  function steam(c, t, x, y) {
    for (var i = 0; i < 2; i++) {
      var k = (t * 0.5 + i * 0.5) % 1;
      at(c, x + i * 16 - 8, y - k * 8, 1, 0, function () {
        c.globalAlpha *= 0.75 * Math.sin((0.15 + k * 0.8) * PI);
        L(c, 'M0 0q-6 -6 0 -11q6 -5 0 -11', '#fff', 4.5);
      });
    }
  }
  function eye(c, x, y, r, iris, dx, dy) {
    dx = dx || 0; dy = dy || 0;
    K(c, el(x, y, r), '#fffdf4', '#d8c6e2', r * 0.25, 4);
    P(c, el(x + dx, y + dy, r * 0.52), iris || '#58c322', O, 2);
    P(c, el(x + dx, y + dy, r * 0.25), O, 0);
    P(c, el(x + dx - r * 0.25, y + dy - r * 0.28, r * 0.18), '#fff', 0);
  }
  function fly(c, x, y, t, i) {
    at(c, x + Math.sin(t * 5 + i * 2) * 5, y + Math.cos(t * 7 + i) * 4, 1, 0, function () {
      P(c, el(-4, -4, 5, 3), '#dff6ff', O, 1.5); P(c, el(4, -4, 5, 3), '#dff6ff', O, 1.5);
      P(c, el(0, 0, 4.5, 3.6), O, 0);
    });
  }
  var BR = 'M-34 8C-46 2 -44 -16 -32 -18C-32 -32 -14 -38 -6 -30C2 -40 22 -36 24 -26C38 -26 44 -10 36 -2C42 10 30 20 20 16C14 26 -4 26 -8 18C-18 26 -34 20 -34 8Z';
  function brain(c, a, b, ln, w) {
    K(c, BR, a, b, 7, w || LW);
    L(c, 'M-6 -28Q2 -20 -4 -12Q-12 -4 -4 4Q2 12 -8 17', ln, 4);
    L(c, 'M-32 -16Q-24 -20 -20 -12M-34 6Q-26 0 -20 6Q-18 12 -22 14M-20 -4Q-14 -8 -12 -2M22 -25Q14 -24 14 -16M35 -2Q26 -8 20 -2Q14 4 20 14M6 -8Q12 -12 16 -8M4 6Q8 2 12 6', ln, 4);
    G(c, 'M-26 -23Q-20 -30 -12 -29M10 -30Q16 -30 19 -26', 4);
  }
  function skull(c, a, b, eyec) {
    K(c, 'M-34 -8C-34 -36 -16 -42 0 -42C16 -42 34 -36 34 -8C34 4 28 10 22 14L22 28Q22 34 16 34L-16 34Q-22 34 -22 28L-22 14C-28 10 -34 4 -34 -8Z', a || '#fff6e0', b || '#d3bfcf', 7);
    P(c, el(-14, -4, 10, 11), eyec || O, 0); P(c, el(14, -4, 10, 11), eyec || O, 0);
    P(c, 'M0 6L5 15L-5 15Z', O, 0);
    L(c, 'M-9 23V33M0 23V33M9 23V33', O, 3.5);
    G(c, 'M-24 -20Q-19 -32 -7 -34', 5);
  }
  function zhead(c, skin, shade) {
    K(c, el(-36, 4, 8, 10), skin, shade, 3); K(c, el(36, 4, 8, 10), skin, shade, 3);
    K(c, 'M-34 -8C-34 -34 -16 -40 0 -40C18 -40 34 -34 34 -8L31 20Q28 42 0 42Q-28 42 -31 20Z', skin, shade, 7);
    P(c, 'M-35 -10C-40 -36 -20 -48 -8 -42C-4 -50 6 -48 8 -42C26 -48 40 -30 35 -10Q28 -14 27 -22Q18 -18 14 -26Q6 -18 -2 -26Q-10 -18 -16 -25Q-22 -14 -35 -10Z', '#5b2f86');
    G(c, 'M-24 -32Q-18 -40 -10 -37', 3.5, 0.45);
    P(c, el(-13, -1, 12), '#fffbe0', O, 4); P(c, el(15, 1, 9), '#fffbe0', O, 4);
    P(c, el(-11, 1, 4), '#d7263d', 0); P(c, el(14, 2, 3.2), '#d7263d', 0);
    P(c, 'M-18 21Q0 15 19 20Q16 34 0 33Q-15 33 -18 21Z', '#5a1030', O, 4);
    P(c, 'M-10 18.500L-8 26L-3 25L-3 17.500ZM6 17.500L7 24L12 24L13 18.500Z', '#fff6d8', 0);
    L(c, 'M18 -17L30 -12M21 -20L19 -11M27 -17L25 -9', O, 2.5);
  }
  function badge(c, a, b) {
    P(c, el(0, 3, 44), O, 0);
    P(c, el(0, 0, 43), b); K(c, el(0, -1, 36), a, b, 6, 0);
    G(c, 'M-27 -17Q-19 -29 -5 -31', 5, 0.6);
  }
  function glyph(c, d, a, b, o) { K(c, d, a || '#ffffff', b || '#c9b8e4', o == null ? 4 : o, 6); }
  function speaker(c, a, b) {
    K(c, 'M-42 -14H-26L-4 -34V34L-26 14H-42Z', a || '#fff', b || '#bfa9de', 5);
  }
  function slash(c) { L(c, 'M-34 -34L34 34', O, 17); L(c, 'M-34 -34L34 34', '#ff4457', 9); G(c, 'M-33 -36L-10 -13', 2.5, 0.6); }
  function note(c, a, b) {
    K(c, 'M-16 26V-34L34 -42V16A13 10 0 1 1 24 7V-20L-6 -15V26A13 10 0 1 1 -16 17Z', a, b, 4);
    G(c, 'M-10 -28L26 -34', 3.5, 0.7);
  }
  function chev(c, n) {
    var w = 26, x0 = -(n - 1) * w / 2;
    for (var i = 0; i < n; i++) at(c, x0 + i * w - 2, 0, 1, 0, function () {
      glyph(c, 'M-15 -30L-3 -30L17 0L-3 30L-15 30L-1 0Z', ['#fff27a', '#ffc53a', '#ff8a3a'][n - 1], ['#e8a81c', '#e07a12', '#cc3f22'][n - 1], 4);
    });
  }
  function box(c, x, y, w, h, top, lf, rt) { // iso prism; (x,y) = centre of base
    var q = w / 2, Y = y - h;
    P(c, 'M' + (x - w) + ' ' + Y + 'L' + x + ' ' + (Y + q) + 'V' + (y + q) + 'L' + (x - w) + ' ' + y + 'Z', lf);
    P(c, 'M' + (x + w) + ' ' + Y + 'L' + x + ' ' + (Y + q) + 'V' + (y + q) + 'L' + (x + w) + ' ' + y + 'Z', rt);
    P(c, 'M' + (x - w) + ' ' + Y + 'L' + x + ' ' + (Y - q) + 'L' + (x + w) + ' ' + Y + 'L' + x + ' ' + (Y + q) + 'Z', top);
  }
  function star(c, a, b, s) {
    at(c, 0, 2, s || 1, 0, function () {
      K(c, 'M0 -46L13 -17L45 -14L21 8L28 40L0 23L-28 40L-21 8L-45 -14L-13 -17Z', a, b, 7, 6);
    });
  }
  function bone(c, x, y, len, r, a, b) {
    at(c, x, y, 1, r, function () {
      var h = len / 2;
      K(c, 'M' + (-h) + ' -5H' + h + 'C' + (h - 2) + ' -16 ' + (h + 14) + ' -14 ' + (h + 9) + ' 0C' + (h + 14) + ' 14 ' + (h - 2) + ' 16 ' + h + ' 5H' + (-h) + 'C' + (-h + 2) + ' 16 ' + (-h - 14) + ' 14 ' + (-h - 9) + ' 0C' + (-h - 14) + ' -14 ' + (-h + 2) + ' -16 ' + (-h) + ' -5Z', a || '#fff6e0', b || '#d9c4c4', 3, 4);
    });
  }
  function drum(c, a, b) {
    bone(c, 21, 21, 26, PI / 4);
    K(c, 'M20 12C34 -14 18 -44 -10 -44C-36 -44 -48 -20 -40 0C-32 20 -4 32 10 20Z', a, b, 8);
    G(c, 'M-32 -14Q-29 -30 -14 -34', 5);
  }
  function broom(c) {
    L(c, 'M34 -42L-6 8', O, 13); L(c, 'M34 -42L-6 8', '#c98444', 6);
    K(c, 'M-14 -2L6 14L-6 42Q-28 46 -44 26Q-34 10 -14 -2Z', '#ffd152', '#e08c22', 6);
    L(c, 'M-10 14L-24 38M-20 10L-36 28M0 20L-10 40', '#a85a14', 3);
    L(c, 'M-17 0L4 17', '#e0344e', 7);
  }
  function money(c, x, y) {
    at(c, x, y, 1, 0, function () {
      P(c, 'M-40 6L2 -14L40 4V12L-2 33L-40 14Z', '#2c8f3d');
      K(c, 'M-40 4L2 -16L40 2L-2 23Z', '#7fe06a', '#47b84d', 4);
      P(c, el(0, 3.5, 13, 8), '#d6ffb8', O, 3); TX(c, '$', 0, 4, 14, '#1f7a34', 0);
      P(c, 'M-27 4L-19 0L-14 3L-22 7ZM14 4L22 0L28 3L20 7Z', '#d6ffb8', 0);
    });
  }
  function coin(c, s) {
    at(c, 0, 0, s || 1, 0, function () {
      P(c, el(3, 3, 38), '#b0640f'); K(c, el(-2, -1, 37), '#ffd83a', '#f0a01c', 6);
      P(c, el(-2, -1, 26), '#ffbe26', '#c97a10', 3);
      at(c, -2, -2, 0.42, 0, function () { P(c, 'M-34 -8C-34 -36 -16 -42 0 -42C16 -42 34 -36 34 -8C34 4 28 10 22 14V34H-22V14C-28 10 -34 4 -34 -8Z', '#fff2a0', '#a85c08', 6); P(c, el(-14, -4, 9), '#a85c08', 0); P(c, el(14, -4, 9), '#a85c08', 0); L(c, 'M-7 22V34M7 22V34', '#a85c08', 5); });
      G(c, 'M-29 -12Q-23 -27 -8 -30', 5, 0.9);
    });
  }
  function toe(c, x, y, s, r) {
    at(c, x, y, s, r, function () {
      K(c, 'M-11 20V-8Q-12 -24 0 -24Q12 -24 11 -8V20Z', '#a4d65e', '#6fa53c', 4, 4.5);
      P(c, 'M-6 -10Q-6 -19 0 -19Q6 -19 6 -10Q0 -7 -6 -10Z', '#fff3c9', O, 2.5);
    });
  }

  /* ---------- FOOD ---------- */
  var I = {};
  I.brainburger = function (c, t) {
    plate(c);
    K(c, 'M-33 12H33Q34 30 18 30H-18Q-34 30 -33 12Z', '#f2a64a', '#c56e24', 5);
    K(c, rr(-36, 2, 72, 15, 7), '#8a4326', '#5a2418', 4);
    P(c, 'M-37 -2Q0 -10 37 -2Q40 8 33 9Q30 20 25 9Q16 6 12 10Q8 24 2 10Q-8 5 -14 9Q-19 17 -24 9Q-40 10 -37 -2Z', '#8be03a');
    K(c, 'M-34 -4C-40 -16 -26 -22 -20 -17C-14 -26 0 -24 3 -18C10 -26 24 -24 25 -16C36 -18 40 -6 32 -2Q0 6 -34 -4Z', '#ff9ec4', '#e0608f', 5);
    L(c, 'M-20 -16Q-16 -10 -20 -5M3 -17Q-2 -10 4 -4M25 -15Q18 -10 22 -5', '#b63c72', 3);
    K(c, 'M-33 -16Q-34 -45 0 -46Q34 -45 33 -16Q0 -8 -33 -16Z', '#ffbd5c', '#dd8430', 7);
    P(c, el(-12, -32, 3.5, 2.5) + el(4, -37, 3.5, 2.5) + el(17, -28, 3.5, 2.5) + el(1, -25, 3.5, 2.5), '#fff3cf', 0);
    G(c, 'M-26 -26Q-23 -37 -12 -40', 4);
  };
  I.eyeball_soup = function (c, t) {
    bowl(c, '#a35be0', '#6a2fa6', '#6fd43a', '#b8f56c');
    steam(c, t, 0, -26);
    eye(c, -18, -3, 13, '#ff8a1f', -2, -2); eye(c, 16, -5, 14, '#22b8c9', 3, -2); eye(c, 0, 5, 12, '#d7263d', 0, 1);
    clip(c, 'M-36 5A36 13 0 0 0 36 5V30H-36Z', function () { P(c, 'M-36 9Q-18 15 0 11Q18 17 36 9V20H-36Z', '#6fd43a', 0); });
    L(c, 'M-36 5A36 13 0 0 0 36 5', O, 3);
  };
  I.finger_fries = function (c) {
    plate(c);
    var f = [[-24, -10, -0.3], [-10, -20, -0.12], [6, -23, 0.06], [21, -12, 0.28], [-1, -10, 0], [13, -8, 0.16], [-15, -6, -0.18]];
    f.forEach(function (a) { toe(c, a[0], a[1], 0.85, a[2]); });
    K(c, 'M-32 -8Q0 8 32 -8L24 33Q0 40 -24 33Z', '#ff4d4d', '#b81f42', 6);
    P(c, 'M-20 0L-17 34M-6 3V36M8 3L7 36M21 0L18 34', null, '#ffd152', 5);
    P(c, 'M-32 -8Q0 8 32 -8L24 33Q0 40 -24 33Z', null);
    at(c, 0, 18, 0.32, 0, function () { skull(c); });
  };
  I.toe_jam = function (c) {
    plate(c, '#dff7f2', '#6fb7b4', '#b5e2df');
    toe(c, 2, -27, 0.95, 0.15); toe(c, -13, -24, 0.7, -0.25);
    K(c, 'M-29 -14Q-33 -10 -32 -2V22Q-30 32 0 33Q30 32 32 22V-2Q33 -10 29 -14Q0 -4 -29 -14Z', '#d9317a', '#8f1a5e', 7);
    P(c, 'M-33 -12Q-34 -20 -24 -20Q0 -13 24 -20Q34 -20 33 -12Q35 -2 28 -4Q24 -4 23 4Q19 12 15 3Q8 0 2 2Q-4 18 -10 2Q-22 2 -28 -4Q-35 -4 -33 -12Z', '#ff6aa6');
    P(c, rr(-17, 8, 34, 17, 4), '#fff3cf', O, 3.5); TX(c, 'TOE', 0, 17, 13, '#8f1a5e', 0);
    G(c, 'M-26 2V18', 4.5);
  };
  I.maggot_mac = function (c, t) {
    bowl(c, '#ff8a2b', '#c4481a', '#ffcf3d', '#fff0a0');
    var m = [[-22, 0], [-8, 6], [8, 6], [22, 0], [-14, -8], [2, -6], [15, -8], [-3, -17], [8, -17]];
    m.forEach(function (a, i) {
      at(c, a[0], a[1], 1, i * 1.3, function () { L(c, 'M-7 3Q0 -8 7 3', O, 12); L(c, 'M-7 3Q0 -8 7 3', i % 2 ? '#ffd23d' : '#ffb92e', 7); L(c, 'M-5 -1Q0 -6 4 -2', '#fff3a8', 2); });
    });
    [[-18, -13, -0.4], [15, -20, 0.3], [2, 2, 0]].forEach(function (a, i) {
      at(c, a[0], a[1], 1, a[2] + Math.sin(t * 4 + i) * 0.12, function () {
        K(c, 'M-12 6Q-14 -5 -4 -5Q0 -12 7 -10Q15 -8 13 1Q11 8 2 6Z', '#fffbe8', '#dccbb0', 3, 3.5);
        P(c, el(5, -3, 1.8) + el(10, -3, 1.8), O, 0); L(c, 'M-5 -4Q-3 1 -5 5', '#c9b090', 2);
      });
    });
  };
  I.spleen_pizza = function (c) {
    P(c, el(0, 16, 47, 25), '#8a5630');
    P(c, el(0, 11, 47, 25), '#c98448');
    K(c, 'M0 4L42 -5C46 20 26 30 0 30C-26 30 -42 18 -42 4C-42 -12 -24 -22 0 -22C8 -22 14 -21 20 -19Z', '#f5b04e', '#c8762a', 5);
    P(c, 'M0 4L35 -2C36 16 20 23 0 23C-20 23 -34 15 -34 4C-34 -8 -20 -15 0 -15C6 -15 11 -15 15 -13Z', '#a6e84a', O, 3);
    P(c, 'M34 0Q36 16 28 16L27 24Q24 30 21 23L20 18Z', '#a6e84a', O, 3);
    [[-20, 2, 0.3], [-4, -8, -0.4], [-6, 14, 0], [17, 11, 0.6]].forEach(function (a) {
      at(c, a[0], a[1], 0.9, a[2], function () { K(c, 'M-11 0C-11 -9 2 -9 6 -5C14 -4 13 7 6 7C0 8 0 3 -4 5C-9 7 -11 4 -11 0Z', '#c13a78', '#7c1c56', 3, 3.5); G(c, 'M-6 -3Q-2 -6 1 -4', 2); });
    });
    eye(c, 4, 3, 6.5, '#ff8a1f');
    at(c, 27, -26, 1, 0.1, function () { K(c, 'M-24 14L16 -8Q24 2 20 12Z', '#a6e84a', '#6fbf2c', 3, 4); K(c, 'M16 -10Q26 0 21 13', '#f5b04e', '#c8762a', 2, 4); P(c, el(6, 6, 5, 3.500), '#c13a78', O, 2.5); });
  };
  I.gut_spaghetti = function (c, t) {
    plate(c, '#fff8ec', '#b9a5d6', '#ffd9c0');
    P(c, 'M-34 16C-40 -8 -18 -26 2 -25C26 -25 40 -4 34 16Q20 30 0 29Q-22 29 -34 16Z', '#e0608f');
    var n = 'M-30 14C-28 -8 -8 -10 -6 6C-4 22 -26 22 -20 6M-26 -4C-14 -24 16 -22 14 -4C12 10 -8 8 -2 -8M30 14C30 -6 10 -10 8 8C8 22 28 20 24 4M-14 22C-4 28 12 26 18 20M4 -20C20 -22 30 -8 30 2';
    L(c, n, O, 11); L(c, n, '#ff9fbb', 6.5); L(c, n, '#ffd3de', 1.8);
    P(c, 'M-20 -10Q-18 -26 0 -27Q20 -26 20 -11Q16 -4 12 -10Q8 4 3 -8Q-4 -4 -8 -9Q-14 0 -20 -10Z', '#e8303a', O, 4);
    K(c, el(-6, -26, 11), '#9b5230', '#642a1e', 4, 4); K(c, el(11, -24, 10), '#9b5230', '#642a1e', 4, 4);
    G(c, 'M-12 -29Q-9 -33 -5 -33M6 -28Q9 -30 12 -30', 2.5);
  };
  I.slime_sushi = function (c) {
    P(c, 'M-46 14L4 -12L46 8L-4 36Z', '#6e3a20');
    P(c, 'M-46 8L4 -18L46 2L-4 30Z', '#d08a4c'); L(c, 'M-34 8L4 -11M-16 16L22 -4', '#b06c34', 2.5);
    [[-22, 2], [2, 12], [18, -10]].forEach(function (a, i) {
      at(c, a[0], a[1], i === 2 ? 0.95 : 1, 0, function () {
        K(c, 'M-18 -12V6A18 10 0 0 0 18 6V-12Z', '#2f4d46', '#172b30', 5, 4.5);
        P(c, el(0, -12, 18, 10), '#fffbf0', O, 4);
        P(c, el(0, -12, 10, 5.5), i === 1 ? '#ff8ab4' : '#83e034', O, 2.5);
        P(c, 'M2 -9Q10 -10 11 -5V4Q8 10 5 4V-3Z', i === 1 ? '#ff8ab4' : '#83e034', O, 2.5);
        G(c, 'M-13 -1V6', 2.5, 0.5);
      });
    });
    eye(c, -22, -16, 7, '#ff8a1f');
  };
  I.bone_ribs = function (c) {
    plate(c);
    [-26, -11, 4, 19].forEach(function (x, i) { bone(c, x + 6, -14 + i * 3, 34, -PI / 2 + 0.25); });
    K(c, 'M-38 -4C-36 -18 -22 -18 -20 -11C-14 -18 -4 -16 -3 -8C4 -14 14 -12 14 -4C22 -10 34 -6 34 6C36 24 24 30 14 26C8 30 0 28 -4 23C-12 26 -20 24 -22 17C-34 18 -40 8 -38 -4Z', '#c8472a', '#7c2020', 7);
    L(c, 'M-20 -9Q-18 4 -22 15M-3 -6Q0 8 -4 21M14 -2Q18 12 14 24', '#6b1a1c', 4);
    P(c, 'M-32 -4Q-26 -12 -22 -4M-14 -2Q-10 -9 -6 -2M3 1Q8 -5 11 2', null, '#ff9a5c', 4);
    P(c, 'M20 4Q26 -2 30 6Q32 18 27 18Q23 18 24 10Z', '#8be03a', O, 3);
  };
  I.tombstone_steak = function (c, t) {
    plate(c); steam(c, t, 2, -30);
    P(c, 'M-26 22V-14Q-25 -36 2 -37Q32 -36 32 -12V20Q4 32 -26 22Z', '#6b1f24');
    K(c, 'M-32 18V-16Q-31 -40 -2 -41Q27 -40 27 -14V17Q-2 28 -32 18Z', '#b9543a', '#8a3028', 6);
    P(c, 'M-26 14V-15Q-25 -34 -2 -35Q21 -34 21 -13V13Q-2 21 -26 14Z', null, '#ffd9b8', 3.5);
    TX(c, 'RIP', -2, -13, 19, '#fff0d8', 5);
    L(c, 'M-18 5L-6 1M-8 11L10 3M6 12L16 8', '#5a1a1c', 4);
    P(c, 'M-42 20Q-44 8 -34 12Q-30 2 -24 12Q-14 10 -18 22Q-30 30 -42 20Z', '#6fcf3a', O, 4);
    P(c, el(30, 22, 7), '#ff8a1f', O, 3.5); P(c, el(20, 28, 6), '#ff8a1f', O, 3.5);
  };
  I.rot_roast = function (c, t) {
    plate(c, '#ffe08a', '#c2841f', '#ffc94f'); steam(c, t, -4, -32);
    bone(c, 34, -12, 16, -0.6);
    K(c, 'M-38 12C-42 -16 -18 -32 4 -30C22 -28 34 -16 32 0C30 22 14 28 -6 28C-24 28 -36 24 -38 12Z', '#a9c648', '#63852c', 8);
    P(c, 'M-26 -16Q-8 -34 14 -26Q26 -20 24 -10Q14 -16 10 -8Q4 -16 -4 -8Q-12 -18 -26 -16Z', '#d9793a', O, 3.5);
    K(c, 'M-6 8C-8 -4 10 -10 20 -2C28 6 20 20 8 20C-2 20 -6 16 -6 8Z', '#bcd957', '#7a9a34', 4, 4);
    P(c, el(-22, 4, 5, 4) + el(-14, 16, 4, 3), '#4f6b22', 0); P(c, el(-27, 13, 2.5), '#4f6b22', 0);
    G(c, 'M-32 0Q-31 -10 -24 -15M2 2Q6 -2 12 -1', 4);
  };
  I.embalmed_cake = function (c, t) {
    plate(c, '#dff7f2', '#6fb7b4', '#b5e2df');
    K(c, 'M-32 -12V16A32 14 0 0 0 32 16V-12Z', '#f3e4bd', '#c9ab84', 7);
    L(c, 'M-32 0Q0 20 32 -4M-32 10Q-4 24 32 12M-32 -6Q10 10 32 4M-10 28L6 2', '#a9855f', 3);
    P(c, 'M-32 -12V16A32 14 0 0 0 32 16V-12Z', null);
    P(c, 'M-33 -14A33 14 0 0 1 33 -14Q35 -2 28 -2Q24 -2 22 6Q18 12 15 3Q6 0 1 3Q-3 13 -8 3Q-20 2 -24 -1Q-34 0 -33 -14Z', '#b36be8');
    P(c, 'M-24 -16Q-14 -23 2 -23Q-10 -19 -16 -12Z', '#e2b8ff', 0);
    P(c, rr(-4, -36, 8, 20, 2), '#ff7aa8', O, 3.5);
    var f = Math.sin(t * 9) * 1.5;
    at(c, 0, -37, 1, f * 0.05, function () { P(c, 'M0 -11Q7 -3 5 1Q0 5 -5 1Q-7 -3 0 -11Z', '#ffd23a', O, 3); });
    eye(c, -14, 14, 8, '#58c322', 1, 0); eye(c, 9, 16, 6.5, '#d7263d', 1, 0);
  };
  I.volcano_wings = function (c, t) {
    plate(c);
    [[-24, 14, -0.5], [25, 14, 1.9], [-12, 0, -1.2], [13, 1, 2.5], [0, 17, 0.5]].forEach(function (a) { at(c, a[0], a[1], 0.42, a[2], function () { drum(c, '#e0702c', '#9c3418'); }); });
    P(c, 'M-15 -8Q-18 -22 -4 -23Q8 -28 14 -19Q22 -12 13 -7Q12 6 7 5Q3 4 3 -6Q-2 -5 -3 4Q-5 15 -10 12Q-13 8 -9 -4Q-13 -3 -15 -8Z', '#ff3b23', O, 4);
    P(c, el(-2, -17, 9, 4), '#ffb02a', 0);
    for (var i = 0; i < 5; i++) {
      var k = (t * 0.8 + i / 5) % 1;
      P(c, el((i - 2) * 6 + (i - 2) * 16 * k, -22 - Math.sin(k * PI) * 24 + k * 8, 4.5 - k * 1.5), i % 2 ? '#ffb02a' : '#ff3b23', O, 2.5);
    }
    G(c, 'M-10 -16Q-6 -20 0 -20', 3);
  };
  I.circus_corndogs = function (c) {
    [[-17, -8, -0.32], [18, -8, 0.32], [1, -17, 0.02]].forEach(function (a) {
      at(c, a[0], a[1], 1, a[2], function () {
        L(c, 'M0 14V34', O, 9); L(c, 'M0 14V34', '#e8c48a', 4);
        K(c, 'M-10 18V-17Q-10 -29 0 -29Q10 -29 10 -17V18Q0 24 -10 18Z', '#f0a83c', '#b96a1c', 4, 4.5);
        P(c, 'M-5 -17Q-5 -26 0 -26Q5 -26 5 -17Q0 -14 -5 -17Z', '#cfe8a0', O, 2.5);
        L(c, 'M-6 -8Q0 -5 6 -8M-6 -2Q0 1 6 -2', '#a85a1a', 2.5);
        L(c, 'M-4 8L4 12', '#ffdf3d', 3);
      });
    });
    var cup = 'M-28 4H28L20 42Q0 48 -20 42Z';
    P(c, cup, '#fff6e8', 0);
    clip(c, cup, function () { P(c, 'M-28 4H-17L-13 48H-21ZM-6 4H6L4 48H-4ZM17 4H28L21 48H13Z', '#e2343f', 0); P(c, 'M10 4H32L20 48H8Z', 'rgba(60,10,70,.18)', 0); });
    P(c, cup, null);
    P(c, rr(-31, 0, 62, 9, 4), '#ffd23f', O, 4);
    G(c, 'M-22 14L-18 34', 3.5);
  };
  I.rocket_shake = function (c, t) {
    // rocket straw
    L(c, 'M4 2L18 -26', O, 9); L(c, 'M4 2L18 -26', '#f4f8ff', 4);
    at(c, 22, -33, 1, 0.46, function () {
      P(c, 'M-8 3L-15 13L-4 10ZM8 3L15 13L4 10Z', '#e2343f', O, 3);
      P(c, 'M0 -17Q11 -8 7 10H-7Q-11 -8 0 -17Z', '#f4f8ff', O, 3.5);
      P(c, 'M0 -17Q6 -12 7 -7H-7Q-6 -12 0 -17Z', '#e2343f', O, 2.5);
      P(c, el(0, 0, 3.5), '#4cc9f0', O, 2);
    });
    var glass = 'M-24 -10H24L14 38Q0 43 -14 38Z';
    P(c, el(0, 43, 18, 5), '#b9c8d9', O, 3.5);
    P(c, glass, '#d9fbff', 0);
    clip(c, glass, function () {
      P(c, 'M-26 -2Q-12 -8 0 -2Q12 4 26 -2V46H-26Z', '#6fd43a', 0); P(c, 'M7 -6H26V46H7Z', 'rgba(20,80,20,.25)', 0);
      for (var i = 0; i < 3; i++) { var k = (t * 0.4 + i / 3) % 1; P(c, el(-9 + i * 8, 34 - k * 34, 2.6), '#c4ff8a', O, 1.2); }
    });
    P(c, glass, null);
    P(c, 'M-27 -10Q-28 -22 -16 -20Q-13 -31 -1 -26Q10 -32 14 -21Q28 -22 27 -10Q22 -5 18 -8Q17 8 12 6Q8 4 10 -6Q0 -2 -8 -7Q-9 14 -14 11Q-18 8 -16 -6Q-24 -3 -27 -10Z', '#a8f562', O, 4);
    eye(c, -9, -17, 6, '#d7263d');
    G(c, 'M-16 2L-11 30', 3.5);
  };
  I.grave_banquet = function (c, t) {
    plate(c, '#e6edf8', '#8d9ab8', '#c5d0e4');
    [-33, 33].forEach(function (x, i) {
      P(c, rr(x - 4.5, -20, 9, 34, 3), '#fff6e0', O, 3.5);
      at(c, x, -21, 1, Math.sin(t * 8 + i * 2) * 0.1, function () { P(c, 'M0 -16Q9 -5 5 0Q0 4 -5 0Q-9 -5 0 -16Z', '#ffd23a', O, 3); P(c, el(0, -3, 2.5, 4), '#fff6c0', 0); });
    });
    at(c, 11, -6, 0.48, 0.1, function () { brain(c, '#ff9ec4', '#dc5a92', '#a93270', 8); });
    at(c, -10, 2, 0.6, -0.08, function () { skull(c, null, null, '#7ce63a'); });
    P(c, 'M-2 22Q6 12 18 19Q30 14 30 22Q20 30 8 27Z', '#6fcf3a', O, 3);
    P(c, el(20, 17, 6), '#e2343f', O, 3); P(c, el(-27, 20, 6), '#9b3fd0', O, 3);
    tw(c, 4, -35, 8, 0.5 + 0.5 * Math.sin(t * 3));
  };
  I.ghost_curry = function (c, t) {
    bowl(c, '#27b7b0', '#147080', '#ff9a24', '#ffd062');
    at(c, 4, Math.sin(t * 2.5) * 1.5, 1, 0, function () {
      K(c, 'M-18 10V-18Q-17 -42 2 -43Q21 -42 21 -18V8Q15 14 11 7Q6 15 1 9Q-5 16 -9 9Q-14 15 -18 10Z', '#fbf7ff', '#cdb9ea', 5, 4.5);
      P(c, el(-5, -20, 3.6, 5) + el(8, -20, 3.6, 5), O, 0); P(c, el(2, -9, 4, 5), O, 0);
      P(c, el(-10, -12, 3, 2) + el(14, -12, 3, 2), '#ffa9c8', 0); G(c, 'M-11 -26Q-9 -34 -2 -36', 3);
    });
    P(c, el(-25, 5, 7, 4), '#e8542a', O, 3); P(c, el(29, 4, 5, 3), '#7fd63a', O, 3); P(c, el(-12, 12, 5, 3), '#7fd63a', O, 3);
  };
  I.truffle_brain = function (c, t) {
    plate(c, '#ffe08a', '#c2841f', '#7a3f9a');
    P(c, 'M-40 14Q-44 2 -30 6Q-20 -4 -10 6H14Q24 -4 32 6Q44 4 40 14Q20 30 0 28Q-22 30 -40 14Z', '#59b63a', O, 4);
    at(c, 0, -10, 0.86, 0, function () { brain(c, '#ff9ec4', '#dc5a92', '#a93270'); });
    [[-24, 18], [0, 23], [23, 17]].forEach(function (a) { K(c, el(a[0], a[1], 9, 8), '#6a4038', '#3a1e2c', 3, 4); G(c, 'M' + (a[0] - 4) + ' ' + (a[1] - 3) + 'l3 -2', 2.5); });
    tw(c, 34, -30, 9, 0.6 + 0.4 * Math.sin(t * 4)); tw(c, -36, -26, 7, 0.6 + 0.4 * Math.cos(t * 4));
  };
  I.midnight_feast = function (c, t) {
    P(c, el(0, -6, 38), '#3b2a78'); P(c, 'M12 -38A26 26 0 1 0 28 0A22 22 0 0 1 12 -38Z', '#ffe98a', O, 3);
    tw(c, 24, -24, 7, 0.6 + 0.4 * Math.sin(t * 3));
    plate(c, '#ffd23a', '#b8720f', '#f2a61c');
    at(c, 17, 0, 0.5, 0.2, function () { drum(c, '#e08a3a', '#a84f20'); });
    at(c, -3, -3, 0.52, 0, function () { skull(c, null, null, '#7ce63a'); });
    P(c, rr(-34, -10, 9, 24, 3), '#fff6e0', O, 3.5); at(c, -29.5, -11, 1, Math.sin(t * 8) * 0.1, function () { P(c, 'M0 -13Q8 -4 5 1Q0 4 -5 1Q-8 -4 0 -13Z', '#7ce63a', O, 3); });
    P(c, el(-17, 24, 6) + el(-7, 27, 6), '#9b3fd0', O, 3.5); P(c, el(10, 25, 7, 5), '#ff4d6a', O, 3.5);
  };
  I.dirty_plate = function (c, t) {
    plate(c, '#e9e0d2', '#9c8aac', '#cdbfb8');
    P(c, 'M-24 14Q-20 4 -6 9Q8 0 18 10Q28 14 18 20Q4 22 -2 26Q-22 26 -24 14Z', '#8aa83a', 0);
    P(c, el(24, 8, 3, 2) + el(-28, 22, 3, 2), '#7a4a28', 0);
    bone(c, 2, 10, 26, -0.35); fly(c, -18, -18, t, 0); fly(c, 20, -22, t, 2);
  };
  I.spoiled = function (c, t) {
    plate(c, '#e9e0d2', '#9c8aac', '#cdbfb8');
    L(c, 'M-18 -22q-6 -6 0 -11q6 -5 0 -11M14 -24q-6 -6 0 -11q6 -5 0 -9', '#a8e83a', 5);
    K(c, 'M-36 16Q-38 4 -24 2Q-24 -14 -8 -14Q2 -24 14 -12Q28 -10 25 3Q40 6 35 18Q30 26 22 22Q18 34 12 25Q-6 30 -14 24Q-20 32 -24 23Q-34 24 -36 16Z', '#8fc22e', '#557a1e', 7);
    P(c, el(-10, 6, 5, 4) + el(10, 12, 4, 3) + el(14, -2, 3.5, 3), '#d6f56a', O, 2.5); G(c, 'M-18 -4Q-16 -9 -9 -9', 3.5);
    fly(c, -30, -16, t, 0); fly(c, 32, -18, t, 2); fly(c, 0, -30, t, 4);
  };

  /* ---------- INGREDIENTS ---------- */
  I.ghost_pepper = function (c, t) {
    at(c, 0, Math.sin(t * 2) * 1.5, 1, 0.12, function () {
      K(c, 'M-26 -20C-32 -34 -8 -36 0 -28C10 -36 32 -34 27 -16C24 8 12 20 -4 44C-10 46 -10 40 -10 34C-20 20 -26 0 -26 -20Z', '#ff5a3c', '#b81f42', 8);
      P(c, el(-9, -8, 5, 7) + el(9, -8, 5, 7), '#fff', O, 3); P(c, el(-8, -6, 2) + el(8, -6, 2), O, 0);
      P(c, el(0, 8, 5, 6), O, 0); G(c, 'M-20 -14Q-20 -26 -12 -27', 4.5);
      P(c, 'M-18 -28Q-8 -36 -2 -34Q-4 -44 6 -47L10 -42Q4 -40 5 -34Q14 -34 20 -27Q8 -20 0 -27Q-8 -20 -18 -28Z', '#5cc23a', O, 4);
    });
  };
  I.grave_truffle = function (c) {
    P(c, el(0, 30, 40, 13), '#6b4a8c');
    K(c, 'M-34 20C-44 4 -34 -12 -22 -14C-18 -30 6 -32 14 -20C32 -22 42 0 34 14C32 32 10 36 -2 32C-16 38 -30 32 -34 20Z', '#7a5148', '#432636', 8);
    P(c, el(-18, 4, 5, 4) + el(6, -8, 4, 3) + el(18, 10, 5, 4) + el(-4, 20, 4, 3), '#a87860', 0); G(c, 'M-28 -2Q-26 -9 -18 -10', 4.5);
    K(c, 'M-5 -14V-28H-15V-37H-5V-47H5V-37H15V-28H5V-14Z', '#e4dcf0', '#a897c0', 3, 4);
  };
  I.moon_salt = function (c, t) {
    K(c, 'M-24 -18Q-34 -10 -32 6V32Q-30 44 0 44Q30 44 32 32V6Q34 -10 24 -18Z', '#7fd8f0', '#3f86c8', 7);
    P(c, 'M-26 12Q-12 4 0 11Q14 4 26 12V30Q24 38 0 38Q-24 38 -26 30Z', '#ffffff', 0);
    P(c, 'M8 2A15 15 0 1 0 16 24A13 13 0 0 1 8 2Z', '#ffe04a', O, 3.5);
    K(c, 'M-24 -18Q-26 -42 0 -42Q26 -42 24 -18Q0 -10 -24 -18Z', '#b98af0', '#7646b8', 6);
    P(c, el(-10, -30, 2.5) + el(0, -34, 2.5) + el(10, -30, 2.5) + el(0, -25, 2.5), O, 0);
    G(c, 'M-25 0V18', 4); tw(c, 34, -26, 10, 0.6 + 0.4 * Math.sin(t * 4)); tw(c, -36, -30, 7, 0.6 + 0.4 * Math.cos(t * 4));
  };

  /* ---------- CURRENCY / HUD ---------- */
  I.cash = function (c) { money(c, -3, 14); money(c, -1, 2); money(c, 1, -14); at(c, 24, 24, 0.5, 0, function () { coin(c); }); };
  I.coin = function (c) { coin(c, 1.12); };
  I.brain = function (c, t) {
    P(c, 'M-20 14Q-24 32 -16 34Q-9 36 -10 24Q-4 28 -4 40Q2 48 7 38Q6 26 12 24Q16 32 21 28Q26 22 20 12Z', '#7ce63a');
    at(c, 0, -4, 1.12, 0, function () { brain(c, '#ff8fc0', '#d94a8c', '#a02a6c'); });
    P(c, 'M-30 -16Q-24 -30 -14 -26Q-16 -20 -10 -18Q-20 -8 -30 -16Z', '#a5f562', 0); tw(c, 32, -32, 10, 0.7 + 0.3 * Math.sin(t * 4));
  };
  I.star = function (c) { star(c, '#ffdf3d', '#f59a1a'); G(c, 'M-28 -9L-10 -11L-3 -27', 4.5); };
  I.star_empty = function (c) { star(c, '#6b5488', '#4b3768'); };
  I.xp = function (c) { star(c, '#58d8f0', '#2a7fc8', 1.06); G(c, 'M-30 -10L-12 -12L-5 -28', 4); TX(c, 'XP', 0, 5, 27, '#fff', 8); };
  I.heart = function (c) { K(c, 'M0 42C-26 22 -44 6 -44 -14C-44 -40 -10 -44 0 -20C10 -44 44 -40 44 -14C44 6 26 22 0 42Z', '#ff4f6d', '#c01f55', 8); G(c, 'M-33 -10Q-33 -25 -21 -27', 6); };
  I.clock = function (c, t) {
    K(c, el(-26, -34, 12), '#ffb02e', '#d9701a', 3); K(c, el(26, -34, 12), '#ffb02e', '#d9701a', 3);
    L(c, 'M-24 32L-32 44M24 32L32 44', O, 9); K(c, el(0, 2, 38), '#ff6a3c', '#c23a2c', 6); P(c, el(0, 2, 27), '#fffbe8', O, 4);
    L(c, 'M0 -16V2L13 10', O, 6); P(c, el(0, 2, 4), '#ff4457', 0); G(c, 'M-31 -8Q-26 -22 -13 -28', 4);
  };
  I.build = function (c) {
    at(c, 4, 4, 1, 0.75, function () {
      K(c, 'M-44 -8H16V10L-44 6L-40 12L-36 6Z', '#e8f0fa', '#9fb2cf', 4, 4.5);
      P(c, 'M-44 8L-38 15L-32 8L-26 15L-20 8L-14 15L-8 9L-2 16L4 9L10 16L16 10', '#cfdcec', O, 4);
      K(c, 'M14 -14H34Q42 -12 41 4Q40 18 30 18H14Z', '#ff7a2b', '#c4401a', 5); P(c, rr(22, -4, 11, 12, 4), O, 0);
    });
    at(c, -2, 2, 1, -0.75, function () {
      L(c, 'M-34 4H22', O, 17); L(c, 'M-34 4H22', '#d08a4c', 9); G(c, 'M-32 2H8', 2.5, 0.5);
      K(c, 'M18 -20H38L38 24Q30 28 20 24L18 14Z', '#b9a9dc', '#7a62ac', 5); G(c, 'M24 -13V10', 3.5);
    });
  };
  I.recipes = function (c) {
    P(c, 'M-34 -36H30Q38 -36 38 -28V40H-26Q-36 40 -36 30Z', '#5a2182');
    P(c, 'M-30 26H36V38H-28Q-34 36 -34 31Q-34 26 -30 26Z', '#fff6e0', O, 4); L(c, 'M-26 32H34', '#cbb59c', 2.5);
    K(c, 'M-36 30V-34Q-36 -44 -26 -44H30Q36 -44 36 -38V24H-28Q-36 24 -36 32Z', '#a84be0', '#6f28a8', 6);
    L(c, 'M-24 -42V22', '#5a2182', 4); at(c, 7, -10, 0.55, 0, function () { skull(c); });
    K(c, 'M18 22H28V46L23 40L18 46Z', '#ff4d6a', '#c01f55', 2, 3.5); G(c, 'M-30 -30V-6', 3.5, 0.6);
  };
  I.staff = function (c) { zhead(c, '#9bd84e', '#5f9e34'); };
  I.map = function (c) {
    K(c, 'M-44 -28L-16 -38L14 -26L44 -36V28L14 38L-16 26L-44 36Z', '#ffe6a6', '#e0b468', 5);
    P(c, 'M-16 -38L14 -26V38L-16 26Z', '#f2cb80', 0); P(c, 'M-44 10Q-30 0 -24 12Q-18 24 -30 32L-44 36Z', '#5cc8d8', 0);
    P(c, 'M20 -30L44 -36V-10Q28 -8 20 -30Z', '#8fd44a', 0);
    c.save(); c.setLineDash([6, 8]); L(c, 'M-34 -14Q-18 -22 -10 -6Q-2 8 10 6', '#8a4a28', 4.5); c.restore();
    L(c, 'M16 4L32 20M32 4L16 20', O, 11); L(c, 'M16 4L32 20M32 4L16 20', '#ff3b4e', 6);
    L(c, 'M-16 -38V26M14 -26V38', O, 3); P(c, 'M-44 -28L-16 -38L14 -26L44 -36V28L14 38L-16 26L-44 36Z', null);
  };
  I.shop = function (c) {
    P(c, rr(-36, -8, 72, 50, 5), '#7a3fa8'); P(c, 'M-28 12Q0 4 28 12V32Q0 40 -28 32Z', '#3a1238', O, 4);
    P(c, 'M-24 11L-18 24L-12 9ZM12 9L18 24L24 11ZM-6 8L-2 17L2 8ZM-14 36L-9 27L-4 37ZM4 37L9 27L14 36Z', '#fff6e0', 0);
    ['#ff4d6a', '#fff6e0', '#ff4d6a', '#fff6e0', '#ff4d6a'].forEach(function (k, i) {
      var x = -45 + i * 18, a = -32 + i * 12.8; P(c, 'M' + a + ' -42H' + (a + 12.8) + 'L' + (x + 18) + ' -12Q' + (x + 9) + ' 6 ' + x + ' -12Z', k, O, 4);
    });
    G(c, 'M-28 -34L-36 -16', 4, 0.6);
  };
  I.settings = function (c) {
    var d = '';
    for (var i = 0; i < 8; i++) {
      var a = i * PI / 4, q = [[-0.23, 33], [-0.17, 45], [0.17, 45], [0.23, 33]];
      q.forEach(function (v, j) { d += (i || j ? 'L' : 'M') + (Math.cos(a + v[0]) * v[1]).toFixed(1) + ' ' + (Math.sin(a + v[0]) * v[1]).toFixed(1); });
    }
    K(c, d + 'Z', '#d9cdf2', '#8f7bb8', 6); P(c, el(0, 0, 15), '#4b3768'); G(c, 'M-25 -8Q-21 -21 -8 -25', 4.5);
  };
  I.pause = function (c) { glyph(c, rr(-30, -34, 22, 68, 7)); glyph(c, rr(8, -34, 22, 68, 7)); };
  I.play = function (c) { glyph(c, 'M-24 -36Q-24 -42 -17 -39L34 -5Q40 0 34 5L-17 39Q-24 42 -24 36Z', '#a5f562', '#55b82c', 6); G(c, 'M-15 -26V6', 4.5); };
  I.speed1 = function (c) { chev(c, 1); };
  I.speed2 = function (c) { chev(c, 2); };
  I.speed3 = function (c) { chev(c, 3); };
  I.close = function (c) {
    K(c, 'M-38 -24L-24 -38L0 -14L24 -38L38 -24L14 0L38 24L24 38L0 14L-24 38L-38 24L-14 0Z', '#ff5468', '#bf1f48', 6, 6); G(c, 'M-29 -24L-23 -30L-8 -15', 4);
  };
  I.check = function (c) { K(c, 'M-42 4L-28 -10L-12 6L28 -34L42 -20L-12 34Z', '#8bec3a', '#3fa32c', 6, 6); G(c, 'M-32 3L-27 -2M-6 8L27 -25', 4); };
  I.plus = function (c) { K(c, 'M-12 -40H12V-12H40V12H12V40H-12V12H-40V-12H-12Z', '#8bec3a', '#3fa32c', 6, 6); G(c, 'M-5 -32V-5H-31', 4); };
  I.back = function (c) { glyph(c, 'M-42 0L-4 -36V-15H40V15H-4V36Z', '#ffcf3d', '#e08a1c', 6); G(c, 'M-28 -2L-11 -18', 4); };
  I.lock = function (c) {
    L(c, 'M-18 -4V-18A18 18 0 0 1 18 -18V-4', O, 18); L(c, 'M-18 -4V-18A18 18 0 0 1 18 -18V-4', '#c9d4ea', 8);
    K(c, rr(-32, -8, 64, 50, 10), '#ffc93a', '#d98a1a', 7); P(c, 'M0 6A8 8 0 0 1 5 20L8 32H-8L-5 20A8 8 0 0 1 0 6Z', O, 0); G(c, 'M-23 4V20', 5);
  };
  I.rotate = function (c) {
    glyph(c, 'M30 -30L38 -44L42 -8L8 -14L20 -22A25 25 0 1 0 26 10L40 16A40 40 0 1 1 30 -30Z', '#5fe0dc', '#2590a8', 5); G(c, 'M-29 6Q-32 -16 -15 -27', 4, 0.7);
  };
  I.move = function (c) {
    glyph(c, 'M0 -46L16 -28H7V-7H28V-16L46 0L28 16V7H7V28H16L0 46L-16 28H-7V7H-28V16L-46 0L-28 -16V-7H-7V-28H-16Z', '#5fe0dc', '#2590a8', 4);
  };
  I.sell = function (c) {
    K(c, 'M-6 -42H34Q42 -42 42 -34V6L4 42Q-2 46 -8 40L-40 8Q-46 2 -40 -4Z', '#7fe06a', '#3a9c44', 7); P(c, el(26, -26, 7), '#4b2a5c');
    at(c, -3, 3, 1, -0.75, function () { TX(c, '$', 0, 0, 42, '#fffbd0', 9); });
  };
  I.trash = function (c) {
    K(c, 'M-30 -20H30L24 38Q23 44 16 44H-16Q-23 44 -24 38Z', '#a48fd0', '#6a4f9c', 7); L(c, 'M-12 -6L-10 32M0 -6V32M12 -6L10 32', '#4b2f78', 5);
    P(c, 'M-10 -32V-42H10V-32', null, O, 6); K(c, rr(-38, -34, 76, 14, 6), '#c9b8ec', '#8a72bc', 4);
  };
  I.trophy = function (c) {
    L(c, 'M-24 -30H-40Q-42 -2 -18 -2M24 -30H40Q42 -2 18 -2', O, 14); L(c, 'M-24 -30H-40Q-42 -2 -18 -2M24 -30H40Q42 -2 18 -2', '#f5a81c', 6);
    P(c, rr(-22, 30, 44, 14, 4), '#7a3fa8'); P(c, 'M-7 8H7L10 31H-10Z', '#e08a1c');
    K(c, 'M-27 -42H27Q30 8 0 14Q-30 8 -27 -42Z', '#ffdc3a', '#ee981a', 7); at(c, 0, -18, 0.34, 0, function () { skull(c, '#fffbd0', '#ffe27a', '#a85c08'); }); G(c, 'M-20 -34Q-20 -16 -15 -7', 4);
  };
  I.goal = function (c) {
    K(c, rr(-34, -38, 68, 82, 8), '#c67a3c', '#8a4a24', 5); P(c, rr(-26, -28, 52, 64, 3), '#fffbe8', O, 3.5); K(c, rr(-16, -46, 32, 16, 6), '#b9a9dc', '#7a62ac', 3, 4);
    L(c, 'M0 -14H18M0 4H18M0 22H18', '#a58fbe', 5); L(c, 'M-20 -15L-15 -10L-7 -20M-20 3L-15 8L-7 -2', '#3fb82c', 5.5); P(c, rr(-20, 17, 11, 11, 2), '#fff', '#ff6a3c', 3.5);
  };
  I.chart = function (c) {
    K(c, rr(-40, 6, 20, 34, 4), '#ff6a5a', '#c0304a', 4); K(c, rr(-11, -12, 20, 52, 4), '#ffd23a', '#e0901a', 4); K(c, rr(18, -30, 20, 70, 4), '#7fe04a', '#3f9c34', 4);
    L(c, 'M-40 -12L-12 -32L4 -26L22 -44', O, 9); L(c, 'M-40 -12L-12 -32L4 -26L22 -44', '#5fe0f0', 4);
  };
  I.bolt = function (c) { K(c, 'M10 -46L-32 6H-6L-14 46L32 -10H6Z', '#ffe23a', '#f59a1a', 6, 6); G(c, 'M2 -28L-17 -4', 4.5); };
  I.muscle = function (c) {
    K(c, 'M-40 30C-44 8 -38 -18 -26 -34C-22 -44 -2 -44 0 -34C2 -26 -6 -22 -14 -20C-14 -12 -14 -8 -12 -4C-2 -16 18 -18 30 -4C42 8 42 26 34 34C18 44 -22 44 -40 30Z', '#9bd84e', '#5f9e34', 7);
    L(c, 'M-14 -4Q-16 8 -8 14M10 10Q22 8 26 20', '#3f7426', 4.5); L(c, 'M-20 -34Q-16 -28 -8 -30', '#3f7426', 3.5); G(c, 'M2 -4Q14 -10 24 -1M-31 4Q-32 -8 -27 -20', 4.5);
  };
  I.shoe = function (c) {
    L(c, 'M-46 -16H-34M-48 0H-36M-46 16H-36', '#c9f0ff', 5);
    K(c, 'M-26 -30Q-14 -22 0 -32L8 -34Q12 -14 30 -6Q46 0 44 18H-28Q-34 -8 -26 -30Z', '#ff5a4a', '#bf2648', 6); K(c, rr(-32, 14, 78, 15, 7), '#fffbe8', '#cdb9d6', 4);
    L(c, 'M8 -16L-1 -10M15 -9L6 -2M23 -3L15 4', '#fff', 5); P(c, 'M-22 0Q-6 10 10 8L6 14H-24Z', '#ffd23a', O, 3); G(c, 'M-20 -20V-8', 4);
  };
  I.drumstick = function (c) { drum(c, '#e88f3a', '#a84f20'); };

  /* ---------- ROLES ---------- */
  I.role_auto = function (c) {
    badge(c, '#a86be8', '#6a34ac');
    glyph(c, 'M-25 2A25 25 0 0 1 14 -21L19 -29L26 -7L3 -8L8 -13A15 15 0 0 0 -15 2Z', '#fff', '#dccdf5', 2); glyph(c, 'M25 -2A25 25 0 0 1 -14 21L-19 29L-26 7L-3 8L-8 13A15 15 0 0 0 15 -2Z', '#fff', '#dccdf5', 2);
  };
  I.role_cook = function (c) {
    badge(c, '#ff8a2b', '#c4481a');
    K(c, 'M-17 24V6C-34 4 -32 -18 -17 -16C-14 -30 14 -30 17 -16C32 -18 34 4 17 6V24Z', '#fff', '#dccdf5', 4, 5); L(c, 'M-16 13H16', O, 3.5);
  };
  I.role_serve = function (c) {
    badge(c, '#2fc0ba', '#167488');
    K(c, 'M-25 10Q-24 -18 0 -18Q24 -18 25 10Z', '#f4f0ff', '#b4a5d8', 4); P(c, el(0, -21, 5), '#ffd23a', O, 4); P(c, rr(-30, 9, 60, 9, 4), '#ffd23a', O, 4); G(c, 'M-16 2Q-14 -9 -5 -11', 3.5);
  };
  I.role_clean = function (c) { badge(c, '#5aa8f5', '#2a5cb0'); at(c, 1, 0, 0.66, 0, function () { broom(c); }); };
  I.role_guard = function (c) {
    badge(c, '#f2506a', '#a81f48');
    K(c, 'M0 -28Q12 -20 25 -20Q27 14 0 29Q-27 14 -25 -20Q-12 -20 0 -28Z', '#d9e2f5', '#8f9fc8', 5); at(c, 0, -1, 0.36, 0, function () { skull(c); });
  };
  I.role_rest = function (c) { badge(c, '#4f4aa8', '#2c2468'); P(c, 'M-2 -28A28 28 0 1 0 27 12A24 24 0 0 1 -2 -28Z', '#ffe98a', O, 5); TX(c, 'z', 14, -10, 24, '#fff', 6); };

  /* ---------- MISC UI ---------- */
  I.bite = function (c, t) {
    K(c, 'M-46 -14Q-24 -40 0 -26Q24 -40 46 -14Q44 34 0 38Q-44 34 -46 -14Z', '#e8305a', '#a01848', 6); P(c, 'M-36 -10Q0 -20 36 -10Q32 24 0 27Q-32 24 -36 -10Z', '#3a0c28', O, 4);
    P(c, 'M-31 -12L-22 14L-13 -14ZM13 -14L22 14L31 -12ZM-10 -15L-5 -4L0 -15ZM0 -15L5 -4L10 -15ZM-15 23L-10 12L-4 26ZM4 26L10 12L15 23Z', '#fffbe8', 0);
    P(c, 'M22 14Q28 22 22 25Q16 22 22 14Z', '#7ce63a', O, 2.5); G(c, 'M-34 -20Q-24 -29 -12 -25', 4);
  };
  I.broom = function (c) { broom(c); };
  I.sound_on = function (c) { speaker(c); L(c, 'M10 -14Q20 0 10 14M22 -26Q42 0 22 26', O, 13); L(c, 'M10 -14Q20 0 10 14M22 -26Q42 0 22 26', '#7ce63a', 6); };
  I.sound_off = function (c) { at(c, 14, 0, 1, 0, function () { speaker(c, '#a89bbd', '#75678e'); }); slash(c); };
  I.music_on = function (c) { note(c, '#ffcf3d', '#e08a1c'); };
  I.music_off = function (c) { note(c, '#a89bbd', '#75678e'); slash(c); };
  function tile(c, a, b) {
    P(c, 'M-46 2L0 26L46 2V10L0 36L-46 10Z', '#4b2a5c'); P(c, 'M-46 2L0 -22L46 2L0 26Z', a); P(c, 'M-23 -10L0 2L-23 14L-46 2ZM23 -10L46 2L23 14L0 2Z', b, 0); P(c, 'M-46 2L0 -22L46 2L0 26Z', null);
  }
  I.floor = function (c) { tile(c, '#f5e6c8', '#a85be0'); G(c, 'M-20 -8L0 -18L10 -13', 3, 0.7); };
  I.expand = function (c) {
    at(c, 0, 0, 0.72, 0, function () { tile(c, '#f5e6c8', '#a85be0'); });
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (v) { at(c, v[0] * 31, v[1] * 25, 0.62, Math.atan2(v[1] * 0.8, v[0]), function () { glyph(c, 'M-20 -8H0V-22L26 0L0 22V8H-20Z', '#8bec3a', '#3fa32c', 4); }); });
  };
  I.wall = function (c) {
    P(c, 'M-40 -20L30 -44L42 -38V24L-28 46L-40 40Z', '#5a3478'); K(c, 'M-40 -20L30 -44V20L-40 42Z', '#c46a8a', '#8f3f6c', 4);
    clip(c, 'M-40 -20L30 -44V20L-40 42Z', function () { L(c, 'M-40 -4L30 -28M-40 12L30 -12M-40 27L30 3M-18 -28V-12M10 -37V-21M-28 -8V8M-2 -17V0M20 -24V-8M-14 2V18M12 -6V10M-26 22V40M0 14V30M22 6V24', '#5e2450', 3.5); }); P(c, 'M-40 -20L30 -44V20L-40 42Z', null);
  };
  I.gift = function (c) {
    K(c, rr(-34, -8, 68, 50, 5), '#a85be0', '#6a2fa6', 6); K(c, rr(-40, -22, 80, 20, 5), '#c07af5', '#7f3cc0', 4); P(c, 'M-8 -22H8V42H-8Z', '#8bec3a', O, 4);
    K(c, 'M0 -22C-34 -20 -34 -48 -16 -44C-6 -42 0 -30 0 -22C0 -30 6 -42 16 -44C34 -48 34 -20 0 -22Z', '#8bec3a', '#3fa32c', 4); G(c, 'M-26 4V24', 4);
  };
  I.warning = function (c) { K(c, 'M-7 -40Q0 -48 7 -40L44 30Q47 40 38 41H-38Q-47 40 -44 30Z', '#ffd23a', '#ee8f1a', 7); P(c, 'M-7 -20H7L4 12H-4Z', O, 0); P(c, el(0, 24, 6), O, 0); G(c, 'M-6 -29L-28 13', 4); };
  I.zzz = function (c, t) {
    [[-24, 22, 32], [2, 0, 42], [28, -24, 30]].forEach(function (a, i) { at(c, a[0], a[1] + Math.sin(t * 3 + i) * 2.5, 1, -0.12, function () { TX(c, 'Z', 0, 0, a[2], ['#b8a5ff', '#8fd0ff', '#d9f4ff'][i], 9); }); });
  };
  I.skull = function (c) { at(c, 0, 4, 1.06, 0, function () { skull(c); }); };
  I.hand = function (c) {
    K(c, 'M-24 -20H26Q34 -8 32 8Q28 16 22 11Q18 18 11 13Q7 19 1 14V36Q0 46 -8 46Q-16 46 -16 36V8Q-22 14 -30 8Q-40 -2 -34 -10Q-30 -16 -24 -20Z', '#a9e05a', '#68a838', 5, 5.5);
    L(c, 'M1 14V-1M11 12V0M22 10V0M-16 10V-2', O, 4); P(c, 'M-12 36Q-8 33 -4 36V41Q-8 44 -12 41Z', '#fff3c9', O, 2.5);
    K(c, rr(-28, -44, 58, 25, 6), '#a85be0', '#6a2fa6', 5); L(c, 'M-18 -32H20', '#d9a8ff', 3.5);
  };
  function face(c, a, b) { K(c, el(0, 0, 43), a, b, 8); G(c, 'M-32 -12Q-26 -28 -10 -33', 5); }
  I.smile = function (c) { face(c, '#9bea3e', '#4fa82c'); P(c, el(-14, -9, 6, 9) + el(14, -9, 6, 9), O, 0); P(c, el(-16, -12, 2.4) + el(12, -12, 2.4), '#fff', 0); P(c, 'M-24 8Q0 16 24 8Q18 32 0 32Q-18 32 -24 8Z', '#5a1030', O, 4); P(c, 'M-10 12L-7 20L-3 13Z', '#fff', 0); };
  I.angry = function (c) { face(c, '#ff5a4a', '#b81f42'); L(c, 'M-28 -20L-8 -10M28 -20L8 -10', O, 7); P(c, el(-14, -3, 5.5, 7) + el(14, -3, 5.5, 7), O, 0); P(c, 'M-20 27Q0 6 20 27Q0 20 -20 27Z', '#5a1030', O, 4.5); };

  /* ---------- FURNITURE ---------- */
  I.table = function (c) {
    P(c, el(0, 38, 20, 8), '#5a3478'); P(c, 'M-6 0H6V38H-6Z', '#8a5630'); P(c, el(0, -4, 44, 23), '#7c3f20'); P(c, el(0, -11, 44, 23), '#d98c4a'); P(c, el(0, -12, 33, 16), '#eba864', 0);
    P(c, el(0, -13, 17, 8), '#fff8ec', O, 3.5); G(c, 'M-37 -14Q-30 -26 -14 -29', 3.5);
  };
  I.stove = function (c, t) {
    box(c, 0, 20, 40, 32, '#d9cdf2', '#a48fd0', '#7a62ac'); P(c, 'M-33 6L-7 19V33L-33 20Z', '#3a1238', O, 3.5); P(c, 'M-28 16L-12 24V28L-28 20Z', '#ff8a2b', 0);
    P(c, el(18, 17, 3) + el(29, 11, 3), '#ff4d6a', O, 2.5); P(c, el(-14, -12, 12, 6), '#4b2a5c', O, 3); P(c, el(16, -12, 12, 6), '#ff7a2b', O, 3);
    K(c, 'M-28 -32V-16Q-14 -6 0 -16V-32Z', '#59506e', '#332a48', 4, 4); P(c, el(-14, -32, 14, 6), '#7ce63a', O, 4); steam(c, t, -12, -34);
  };
  I.chair = function (c) {
    L(c, 'M-22 14V38M20 14V38M0 24V46', O, 11); L(c, 'M-22 14V38M20 14V38M0 24V46', '#a85c30', 5); K(c, 'M-26 -38Q-24 -46 -16 -43L18 -28Q24 -25 24 -18V14L-26 -6Z', '#d98c4a', '#a3592c', 5);
    P(c, 'M-17 -30L15 -16V0L-17 -13Z', '#8bdc3a', O, 3.5); P(c, 'M-26 2L-4 -8L26 6L2 20Z', '#8bdc3a'); P(c, 'M-26 2V10L2 28L26 14V6L2 20Z', '#4f9e30');
  };
  I.couch = function (c) {
    P(c, 'M-30 26V38M30 30V40M0 34V42', null, O, 8); K(c, 'M-38 -22Q-36 -36 -20 -34H22Q38 -34 38 -20V14H-38Z', '#c25be0', '#8433a8', 6); L(c, 'M0 -33V6', '#6a2590', 4);
    K(c, rr(-30, 2, 60, 18, 6), '#df8af5', '#a84fd0', 4); K(c, 'M-34 14H34V32H-34Z', '#b04bd0', '#74289a', 4); K(c, rr(-47, -10, 18, 42, 8), '#cf6cea', '#8433a8', 5); K(c, rr(29, -10, 18, 42, 8), '#cf6cea', '#8433a8', 5);
    G(c, 'M-28 -24Q-24 -28 -14 -28M-40 -2V14', 4); P(c, 'M12 -20L22 -18L20 -8L10 -10Z', '#7ce63a', O, 3);
  };
  I.plant = function (c) {
    L(c, 'M0 18Q-4 4 0 -8', O, 12); L(c, 'M0 18Q-4 4 0 -8', '#4fa82c', 6); K(c, 'M-2 12Q-34 14 -36 -8Q-14 -8 -2 12Z', '#7cd63a', '#3f9430', 4); K(c, 'M2 10Q30 14 36 -6Q14 -8 2 10Z', '#7cd63a', '#3f9430', 4);
    K(c, 'M-24 -22C-26 -40 -10 -46 2 -46C18 -46 28 -36 24 -20C18 -4 -16 -2 -24 -22Z', '#ff5a8a', '#b8265e', 6); P(c, 'M-22 -23Q0 -32 23 -22Q12 -8 0 -8Q-14 -8 -22 -23Z', '#3a0c28', O, 3.5);
    P(c, 'M-15 -26L-10 -16L-5 -28ZM5 -28L10 -16L15 -26ZM-6 -9L-2 -17L3 -9Z', '#fff', 0); P(c, el(-9, -37, 3.5) + el(8, -39, 3), '#ffd0e0', 0);
    K(c, 'M-22 18H22L17 42Q16 46 10 46H-10Q-16 46 -17 42Z', '#ff8a2b', '#c4481a', 5); P(c, rr(-26, 13, 52, 11, 4), '#ffa84a');
  };
  I.fridge = function (c) {
    box(c, 0, 28, 28, 60, '#c9f5f0', '#5fd0cc', '#2f8f9c'); L(c, 'M-28 -10L0 4L28 -10', O, 4); L(c, 'M-6 -8V-2M-6 12V26', '#fff', 5);
    at(c, -17, 14, 0.24, 0.2, function () { skull(c); }); G(c, 'M-22 -24V-14', 4); P(c, 'M10 2L18 -2V12L10 16Z', '#ffd23a', O, 2.5);
  };
  function unknown(c) { badge(c, '#a86be8', '#6a34ac'); TX(c, '?', 0, 2, 56, '#fff', 10); }

  /* ---------- API ---------- */
  var urls = {}, own = Object.prototype.hasOwnProperty;
  DH.Icons = {
    defs: I, // add more: DH.Icons.defs.my_icon = function(ctx,t){...}
    has: function (id) { return own.call(I, id); },
    draw: function (ctx, id, size, t) {
      ctx.save();
      try {
        var s = (size || 64) / 100; ctx.scale(s, s); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        ctx.save();
        try { (own.call(I, id) ? I[id] : unknown)(ctx, +t || 0); } finally { ctx.restore(); }
      } catch (e) { /* icons must never break the frame */ }
      ctx.restore();
    },
    url: function (id, px) {
      px = Math.max(8, Math.round(px || 96)); var k = id + '@' + px;
      if (urls[k]) return urls[k];
      try {
        var cv = document.createElement('canvas'); cv.width = cv.height = px;
        var c = cv.getContext('2d'); c.translate(px / 2, px / 2); this.draw(c, id, px * 0.97, 0.6);
        return (urls[k] = cv.toDataURL('image/png'));
      } catch (e) { return 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='; }
    }
  };

  /* ---------- LOGO (logical 500x270) ---------- */
  var DR = { D: [[0.25, 30], [0.5, 14]], E: [[0.3, 16], [0.72, 34]], A: [[0.14, 22], [0.86, 32]], H: [[0.2, 34], [0.8, 18]], U: [[0.5, 30]], N: [[0.18, 18], [0.84, 32]], G: [[0.5, 22], [0.76, 34]], R: [[0.2, 30], [0.86, 16]], Y: [[0.5, 34]] };
  var SC = 2, letters = null;
  function mk(w, h) { var v = document.createElement('canvas'); v.width = Math.ceil(w); v.height = Math.ceil(h); return v; }
  function tint(src, fill) { var v = mk(src.width, src.height), x = v.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = fill(x); x.fillRect(0, 0, v.width, v.height); return v; }
  function letter(ch, size, pal, bite) {
    var m = mk(4, 4).getContext('2d'); m.font = '900 ' + size + 'px ' + FONT;
    var tw0 = m.measureText(ch).width, pad = 26, W = (tw0 + pad * 2) * SC, H = (size + pad * 2 + 30) * SC;
    var mask = mk(W, H), x = mask.getContext('2d'), base = pad + size * 0.86;
    x.scale(SC, SC); x.font = '900 ' + size + 'px ' + FONT; x.textBaseline = 'alphabetic'; x.lineJoin = x.lineCap = 'round';
    x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 7; x.fillText(ch, pad, base); x.strokeText(ch, pad, base);
    (DR[ch] || []).forEach(function (d) {
      var dx = pad + tw0 * d[0], len = d[1] * size / 120;
      x.lineWidth = 9; x.beginPath(); x.moveTo(dx, base - 6); x.lineTo(dx, base + len - 4); x.stroke();
      x.beginPath(); x.arc(dx, base + len - 3, 6.5, 0, PI * 2); x.fill();
    });
    if (bite) {
      x.globalCompositeOperation = 'destination-out';
      [[1.02, 0.22, 15], [0.9, 0.16, 12], [0.86, 0.29, 11], [1.02, 0.38, 13]].forEach(function (b) { x.beginPath(); x.arc(pad + tw0 * b[0], pad + size * b[1], b[2], 0, PI * 2); x.fill(); });
    }
    var dark = tint(mask, function () { return O; }), rim = tint(mask, function () { return pal[3]; });
    var face = tint(mask, function (q) { var g = q.createLinearGradient(0, pad * SC, 0, (base + 20) * SC); g.addColorStop(0, pal[0]); g.addColorStop(0.5, pal[1]); g.addColorStop(1, pal[2]); return g; });
    var fx = face.getContext('2d'); fx.scale(SC, SC); fx.globalCompositeOperation = 'source-atop';
    fx.fillStyle = 'rgba(255,255,255,.38)'; fx.beginPath(); fx.ellipse(pad + tw0 * 0.35, pad + size * 0.18, tw0 * 0.75, size * 0.26, -0.12, 0, PI * 2); fx.fill();
    fx.fillStyle = 'rgba(30,70,20,.22)'; [[0.22, 0.62, 5], [0.8, 0.7, 4], [0.7, 0.5, 3]].forEach(function (s) { fx.beginPath(); fx.arc(pad + tw0 * s[0], pad + size * s[1], s[2], 0, PI * 2); fx.fill(); });
    var out = mk(W, H), o = out.getContext('2d'), i, a;
    for (i = 0; i < 24; i++) { a = i * PI / 12; o.drawImage(dark, Math.cos(a) * 7 * SC, Math.sin(a) * 7 * SC + 6 * SC); }
    for (i = 0; i < 24; i++) { a = i * PI / 12; o.drawImage(dark, Math.cos(a) * 7 * SC, Math.sin(a) * 7 * SC); }
    o.drawImage(rim, 0, 3 * SC); o.drawImage(face, 0, -1 * SC);
    return { cv: out, w: tw0, pw: W / SC, ph: H / SC, pad: pad, size: size, base: base };
  }
  function row(txt, size, target, pal, biteIdx) {
    var ls = txt.split('').map(function (ch, i) { return letter(ch, size, pal, i === biteIdx); }), gap = 3, tot = 0;
    ls.forEach(function (l) { tot += l.w + gap; });
    var k = Math.min(1.25, target / tot), x = -tot / 2;
    return { k: k, ls: ls.map(function (l) { var r = { l: l, x: x + l.w / 2 }; x += l.w + gap; return r; }), tot: tot };
  }
  function drawRow(c, r, cx, cy, t, arch, seed) {
    c.save(); c.translate(cx, cy); c.scale(r.k, r.k);
    r.ls.forEach(function (o, i) {
      var u = o.x / (r.tot / 2), l = o.l, b = Math.sin(t * 2 + i * 0.8 + seed);
      c.save(); c.translate(o.x, u * u * arch + b * 2); c.rotate(u * arch * 0.006 + b * 0.012 + (i % 2 ? 0.035 : -0.035)); c.scale(1, 1.06 - Math.abs(u) * 0.05 + b * 0.012);
      c.drawImage(l.cv, -l.w / 2 - l.pad, -l.pad - l.size / 2, l.pw, l.ph);
      var k = (t * 0.45 + i * 0.37 + seed) % 1.6; // falling slime drop
      if (k < 1 && (i + seed) % 2 === 0) { c.globalAlpha = 1 - k; P(c, el(0, l.base - l.pad - l.size / 2 + 34 + k * k * 34, 4, 5.5), '#8bec3a', O, 3); }
      c.restore();
    });
    c.restore();
  }
  DH.Logo = {
    draw: function (ctx, w, h, t) {
      t = +t || 0; ctx.save();
      try {
        if (!letters) letters = [row('DEAD', 122, 325, ['#e6ff8a', '#8bec3a', '#3f9e2c', '#2c6e2a'], 3), row('HUNGRY', 104, 455, ['#ffe27a', '#ff9a2b', '#e0452a', '#8f1f3a'], -1)];
        var s = Math.min(w / 500, h / 270); ctx.scale(s, s); ctx.lineJoin = ctx.lineCap = 'round';
        drawRow(ctx, letters[0], -38, -62, t, 9, 0);
        // brain stabbed by a fork
        at(ctx, 178, -62 + Math.sin(t * 2) * 3, 1.15, 0.08, function () {
          var k = Math.sin(t * 2.4) * 0.03;
          at(ctx, 6, -8, 1, 0.5 + k, function () {
            L(ctx, 'M0 -8V-58', O, 15); L(ctx, 'M0 -8V-58', '#dfe6f7', 7); G(ctx, 'M-1.500 -30V-56', 2, 0.9);
          });
          brain(ctx, '#ff9ec4', '#dc5a92', '#a93270', 6);
          at(ctx, 6, -8, 1, 0.5 + k, function () { K(ctx, 'M-15 -34H-9V-20H-3V-34H3V-20H9V-34H15V-14Q14 -4 4 -3V4H-4V-3Q-14 -4 -15 -14Z', '#eef2ff', '#a9b4d6', 3, 4); });
          P(ctx, 'M-14 16Q-18 34 -11 36Q-5 35 -7 20Z', '#ff7fb0', O, 4); P(ctx, 'M10 20Q8 30 13 31Q18 29 16 18Z', '#ff7fb0', O, 4);
        });
        drawRow(ctx, letters[1], 0, 52, t, 11, 1);
        // dangling eyeball + tiny second one
        var sw = Math.sin(t * 1.8) * 0.18, lx = Math.sin(t * 0.9) * 5, ly = Math.cos(t * 0.7) * 3;
        at(ctx, -212, -98, 1, sw, function () {
          L(ctx, 'M0 0Q-8 18 0 34Q6 44 0 50', O, 12); L(ctx, 'M0 0Q-8 18 0 34Q6 44 0 50', '#ff5a7a', 5.5);
          eye(ctx, 0, 68, 23, '#22c0c9', lx, ly); L(ctx, 'M-17 60q5 1 7 -3M-18 74q6 2 8 6M15 80q-4 -4 -8 -2', '#ff5a7a', 2.5);
        });
        tw(ctx, -150, -112, 12, 0.5 + 0.5 * Math.sin(t * 3)); tw(ctx, 96, -108, 10, 0.5 + 0.5 * Math.sin(t * 3 + 2)); tw(ctx, 206, 14, 11, 0.5 + 0.5 * Math.sin(t * 3 + 4));
      } catch (e) { /* never break the title screen */ }
      ctx.restore();
    }
  };
})();
