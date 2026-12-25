/* Dead Hungry - all sound is synthesised with WebAudio. */
(function () {
  'use strict';
  var DH = window.DH = window.DH || {};
  var ac = null, master = null, sfxBus = null, noiseBuf = null, last = {}, R = Math.random;

  /* ---------- voices ---------- */
  // o: {f,to,d,type,v,at,a,vib,vr,lp,out}
  function tone(o) {
    var t = ac.currentTime + (o.at || 0), d = o.d || 0.15, v = o.v == null ? 0.25 : o.v, a = o.a || 0.005;
    var os = ac.createOscillator(), g = ac.createGain(), n = g;
    os.type = o.type || 'sine'; os.frequency.setValueAtTime(o.f, t);
    if (o.to) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(d, a + 0.01));
    if (o.lp) { n = ac.createBiquadFilter(); n.type = 'lowpass'; n.frequency.value = o.lp; n.Q.value = o.q || 1; os.connect(n); n.connect(g); } else os.connect(g);
    if (o.vib) { var l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = o.vr || 6; lg.gain.value = o.vib; l.connect(lg); lg.connect(os.frequency); l.start(t); l.stop(t + d + 0.05); }
    g.connect(o.out || sfxBus); os.start(t); os.stop(t + d + 0.05);
  }
  // o: {d,v,at,ft,f,to,q,a,out}
  function noise(o) {
    var t = ac.currentTime + (o.at || 0), d = o.d || 0.15, a = o.a || 0.004;
    var s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = o.ft || 'bandpass'; f.frequency.setValueAtTime(o.f || 2000, t); f.Q.value = o.q || 1;
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.v || 0.2, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(d, a + 0.01));
    s.connect(f); f.connect(g); g.connect(o.out || sfxBus); s.start(t, R()); s.stop(t + d + 0.05);
  }
  function arp(fs, step, o) { fs.forEach(function (f, i) { tone({ f: f, at: i * step, d: o.d || 0.2, type: o.type || 'triangle', v: o.v || 0.2, lp: o.lp }); }); }
  function groan(f, d, v) { tone({ f: f, to: f * 0.62, d: d, type: 'sawtooth', v: v, a: d * 0.3, vib: f * 0.07, vr: 7 + R() * 4, lp: 620, q: 5 }); tone({ f: f * 1.51, to: f * 0.8, d: d * 0.9, type: 'square', v: v * 0.25, a: d * 0.3, lp: 900, q: 6 }); }

  /* ---------- sound effects ---------- */
  var FX = {
    click: function () { tone({ f: 520, to: 780, d: 0.06, type: 'triangle', v: 0.22 }); noise({ f: 3500, d: 0.02, v: 0.08 }); },
    cash: function () { noise({ f: 5200, d: 0.07, v: 0.16 }); noise({ f: 4200, d: 0.06, v: 0.14, at: 0.07 }); arp([1319, 1976], 0.07, { d: 0.32, type: 'triangle', v: 0.17 }); tone({ f: 3951, at: 0.12, d: 0.3, v: 0.05 }); },
    coin: function () { tone({ f: 988, d: 0.07, type: 'square', v: 0.09 }); tone({ f: 1319, at: 0.07, d: 0.25, type: 'square', v: 0.09 }); },
    sizzle: function () { noise({ f: 6000, to: 3500, ft: 'highpass', d: 0.7, v: 0.12, a: 0.03 }); for (var i = 0; i < 6; i++) noise({ f: 3000 + R() * 3000, d: 0.03, v: 0.12, at: R() * 0.5, q: 4 }); },
    ding: function () { tone({ f: 1568, d: 0.7, v: 0.2 }); tone({ f: 3136, d: 0.45, v: 0.08 }); tone({ f: 4710, d: 0.2, v: 0.03 }); },
    plate: function () { tone({ f: 2100, d: 0.12, v: 0.1 }); tone({ f: 3170, d: 0.09, v: 0.07 }); noise({ f: 2600, d: 0.04, v: 0.12, q: 3 }); },
    order: function () { arp([659, 880], 0.09, { d: 0.14, type: 'triangle', v: 0.17 }); },
    eat: function () { for (var i = 0; i < 3; i++) { noise({ f: 900 + R() * 500, to: 400, d: 0.07, v: 0.22, at: i * 0.12, q: 2 }); tone({ f: 170, to: 90, d: 0.06, at: i * 0.12, v: 0.14 }); } },
    happy: function () { arp([523, 659, 784], 0.07, { d: 0.16, v: 0.17 }); },
    angry: function () { tone({ f: 210, to: 130, d: 0.28, type: 'sawtooth', v: 0.16, lp: 1200, vib: 14, vr: 22 }); tone({ f: 160, to: 100, d: 0.3, at: 0.16, type: 'sawtooth', v: 0.14, lp: 1000 }); },
    bite: function () { noise({ f: 1800, to: 350, d: 0.13, v: 0.4, q: 1.5 }); tone({ f: 260, to: 60, d: 0.16, type: 'square', v: 0.16, lp: 800 }); noise({ f: 700, to: 250, d: 0.2, v: 0.2, at: 0.13, q: 3 }); },
    zombie: function () { groan(105 + R() * 45, 0.75 + R() * 0.35, 0.2); },
    place: function () { tone({ f: 180, to: 65, d: 0.16, v: 0.4 }); noise({ f: 500, d: 0.07, v: 0.2 }); tone({ f: 640, at: 0.05, d: 0.08, type: 'triangle', v: 0.1 }); },
    error: function () { tone({ f: 200, d: 0.11, type: 'square', v: 0.11, lp: 1200 }); tone({ f: 150, at: 0.13, d: 0.2, type: 'square', v: 0.11, lp: 1000 }); },
    levelup: function () { arp([392, 523, 659, 784, 1047], 0.09, { d: 0.3, type: 'square', v: 0.09, lp: 3000 }); [523, 659, 784, 1047].forEach(function (f) { tone({ f: f, at: 0.48, d: 0.9, type: 'triangle', v: 0.12, vib: 4 }); }); noise({ f: 7000, ft: 'highpass', at: 0.48, d: 0.6, v: 0.07 }); },
    unlock: function () { noise({ f: 2500, d: 0.05, v: 0.2, q: 5 }); arp([587, 740, 880, 1175], 0.07, { d: 0.25, v: 0.16 }); },
    raid: function () { [0, 0.22, 0.44].forEach(function (a, i) { tone({ f: 95, to: 45, at: a, d: 0.2, v: 0.45 }); tone({ f: i === 2 ? 233 : 196, at: a, d: i === 2 ? 0.6 : 0.18, type: 'sawtooth', v: 0.13, lp: 1300 }); }); groan(95, 0.8, 0.12); },
    win: function () { arp([523, 523, 523, 698, 880, 1047], 0.11, { d: 0.26, type: 'square', v: 0.09, lp: 3200 }); tone({ f: 349, at: 0.55, d: 0.7, type: 'triangle', v: 0.16 }); },
    lose: function () { [392, 370, 349, 311].forEach(function (f, i) { tone({ f: f, to: i === 3 ? 260 : f * 0.97, at: i * 0.2, d: i === 3 ? 0.7 : 0.2, type: 'sawtooth', v: 0.13, lp: 1100, vib: i === 3 ? 9 : 0 }); }); },
    clean: function () { noise({ f: 1500, to: 4200, d: 0.16, v: 0.16, a: 0.05 }); noise({ f: 4200, to: 1500, d: 0.16, v: 0.16, a: 0.05, at: 0.18 }); tone({ f: 1760, at: 0.34, d: 0.18, v: 0.08 }); },
    spoil: function () { tone({ f: 240, to: 70, d: 0.45, type: 'sawtooth', v: 0.14, lp: 700, vib: 20, vr: 15 }); noise({ f: 400, to: 200, d: 0.3, v: 0.16, q: 4 }); },
    scream: function () { tone({ f: 700, to: 1250, d: 0.14, type: 'sawtooth', v: 0.1, lp: 3000 }); tone({ f: 1250, to: 600, at: 0.13, d: 0.42, type: 'sawtooth', v: 0.12, lp: 3000, vib: 60, vr: 16 }); },
    whoosh: function () { noise({ f: 400, to: 2800, d: 0.24, v: 0.2, a: 0.1, q: 1.4 }); },
    upgrade: function () { tone({ f: 300, to: 1200, d: 0.3, type: 'triangle', v: 0.17 }); arp([1047, 1319, 1568], 0.06, { d: 0.22, v: 0.12 }); },
    step: function () { tone({ f: 120 + R() * 30, to: 60, d: 0.05, v: 0.09 }); noise({ f: 800, d: 0.03, v: 0.04 }); },
    achievement: function () { arp([659, 784, 988, 1319], 0.1, { d: 0.35, v: 0.17 }); tone({ f: 1976, at: 0.42, d: 0.8, v: 0.09, vib: 10 }); tone({ f: 659, at: 0.42, d: 0.7, type: 'triangle', v: 0.13 }); }
  };

  /* ---------- music: swinging D-minor crypt jazz ---------- */
  var BPM = 126, B = 60 / BPM, mus = null;
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  // chord = [bass root midi, chord tones]
  var Dm = [38, [0, 3, 7, 9]], Gm = [43, [0, 3, 7, 10]], A7 = [45, [0, 4, 7, 10]], Bb = [46, [0, 4, 7, 9]], Eb = [39, [0, 4, 7, 10]];
  var FORMS = [[Dm, Dm, Gm, A7], [Dm, Bb, Eb, A7], [Gm, Gm, Dm, Dm], [Bb, A7, Dm, A7]];
  // melody cells: [beat, chord-tone index, octave offset, length]
  var CELLS = [
    [[0, 2, 0, 0.6], [0.66, 1, 0, 0.3], [1, 0, 0, 0.8], [2.66, 1, 0, 0.3], [3, 2, 0, 0.8]],
    [[0.66, 0, 0, 0.3], [1, 1, 0, 0.3], [1.66, 2, 0, 0.5], [2.66, 3, 0, 1]],
    [[0, 3, 0, 0.3], [0.66, 2, 0, 0.3], [1.66, 3, 0, 0.3], [2, 2, 0, 0.5], [3, 0, 0, 0.7]],
    [[1, 0, 1, 0.4], [1.66, 3, 0, 0.3], [2, 2, 0, 0.3], [2.66, 1, 0, 0.3], [3, 0, 0, 0.8]],
    [[0, 0, 0, 0.3], [0.66, 0, 0, 0.3], [2, 0, 1, 1.2]], []
  ];
  function bar(n, t0) {
    var out = mus.bus, at0 = t0 - ac.currentTime, form = FORMS[(n >> 2) % 4], ch = form[n % 4], nx = (n % 4 === 3 ? FORMS[((n >> 2) + 1) % 4][0] : form[n % 4 + 1]);
    function at(b) { return Math.max(0, at0 + b * B); }
    var r = ch[0], tn = ch[1], target = nx[0], walk = [r, r + tn[1 + (n % 2)], r + tn[2 + (R() < 0.4 ? 1 : 0)], target + (R() < 0.5 ? 1 : -1)];
    walk.forEach(function (m, i) {
      tone({ f: hz(m), to: hz(m) * 0.985, at: at(i), d: B * 0.95, type: 'triangle', v: 0.62, lp: 700, a: 0.012, out: out }); noise({ f: 900, d: 0.025, v: 0.07, at: at(i), out: out });
      noise({ f: 7500, ft: 'highpass', d: i % 2 ? 0.09 : 0.16, v: i % 2 ? 0.13 : 0.08, at: at(i), a: 0.012, out: out });
      if (i % 2) { noise({ f: 7500, ft: 'highpass', d: 0.05, v: 0.07, at: at(i + 0.66), out: out }); noise({ f: 1900, d: 0.06, v: 0.2, q: 3, at: at(i), out: out }); }
    });
    if (R() < 0.25) tone({ f: hz(r + 12), at: at(3.66), d: 0.12, type: 'triangle', v: 0.3, lp: 700, out: out });
    // off-beat organ stabs
    (n % 2 ? [1.66] : [0.66, 2.66]).forEach(function (b) { tn.slice(1).forEach(function (s) { tone({ f: hz(r + 12 + s), at: at(b), d: 0.13, type: 'square', v: 0.05, lp: 1300, out: out }); }); });
    var sec = (n >> 3) % 3;
    if (sec === 2) { // theremin wail
      if (n % 2 === 0) { var a = hz(r + 24 + tn[2]), z = hz(target + 24 + nx[1][1]); tone({ f: a, to: z, at: at(0), d: B * 5.5, v: 0.17, a: 0.35, vib: a * 0.018, vr: 5.6, out: out }); }
    } else { // vibraphone
      var cell = CELLS[n % 4 === 3 ? 4 : (R() < 0.12 ? 5 : (n % 2 ? 1 + ((n >> 1) % 3) : (n >> 2) % 4))];
      cell.forEach(function (c) { var m = r + 24 + tn[c[1]] + c[2] * 12; if (m > 82) m -= 12; tone({ f: hz(m), at: at(c[0]), d: 0.35 + c[3] * B, v: 0.22, vib: 3, vr: 5, out: out }); tone({ f: hz(m) * 4, at: at(c[0]), d: 0.12, v: 0.05, out: out }); });
    }
  }
  function tick() {
    try {
      if (!mus || !ac || ac.state !== 'running' || document.hidden) return;
      if (mus.next < ac.currentTime) mus.next = ac.currentTime + 0.08;
      while (mus.next < ac.currentTime + 0.6) { bar(mus.n++, mus.next); mus.next += B * 4; }
    } catch (e) { /* silent */ }
  }
  function startMusic() {
    if (mus || !ac || !A.music) return;
    var g = ac.createGain(); g.gain.setValueAtTime(0.0001, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.12, ac.currentTime + 1.2); g.connect(master);
    mus = { bus: g, n: 0, next: ac.currentTime + 0.1, id: 0 }; mus.id = setInterval(tick, 120); tick();
  }
  function stopMusic() {
    if (!mus) return;
    var m = mus; mus = null; clearInterval(m.id);
    try { var t = ac.currentTime; m.bus.gain.cancelScheduledValues(t); m.bus.gain.setTargetAtTime(0, t, 0.05); } catch (e) { /* silent */ }
    setTimeout(function () { try { m.bus.disconnect(); } catch (e) { /* silent */ } }, 350);
  }

  /* ---------- API ---------- */
  var A = DH.Audio = {
    sfx: true, music: true, names: Object.keys(FX),
    init: function () {
      try {
        if (!ac) {
          var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
          ac = new C(); master = ac.createDynamicsCompressor(); master.connect(ac.destination);
          sfxBus = ac.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(master);
          noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = R() * 2 - 1;
        }
        if (ac.state === 'suspended') { var p = ac.resume(); if (p && p.catch) p.catch(function () { }); }
        startMusic();
      } catch (e) { /* no audio available */ }
    },
    play: function (name) {
      try {
        if (!ac || !A.sfx || ac.state !== 'running' || !FX[name]) return;
        var n = Date.now(); if (n - (last[name] || 0) < 60) return; last[name] = n; FX[name]();
      } catch (e) { /* silent */ }
    },
    setSfx: function (b) { A.sfx = !!b; },
    setMusic: function (b) { A.music = !!b; try { if (A.music) startMusic(); else stopMusic(); } catch (e) { /* silent */ } }
  };
})();
