/* Dead Hungry - character art. All figures are drawn facing +x and mirrored for dir 1/2. */
window.DH = window.DH || {};
(function () {
  'use strict';
  var OUT = '#17130f', PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs;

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
    return toneCache[c] || (toneCache[c] = { b: c, d: mixHex(c, '#1c1430', 0.36), l: mixHex(c, '#fffbe6', 0.42) });
  }
  function mixTone(a, b, k) {
    k = Math.round((k < 0 ? 0 : k > 1 ? 1 : k) * 12);
    var key = a + b + k;
    return mixCache[key] || (mixCache[key] = tone(mixHex(a, b, k / 12)));
  }

  // ---------- content tables ----------
  var SKINS = ['#ffd9b8', '#f7c49a', '#eab083', '#d6935f', '#b87445', '#94582f', '#6f3f24', '#ffcfc0'];
  var HAIRC = ['#2b1d2e', '#1a1718', '#4a2c1d', '#7a4522', '#8a5a3a', '#b5652a', '#e2a93b', '#f5d67a', '#c8402f', '#8d8794', '#3f6fd1', '#e25a9b', '#3aa07a'];
  var SHIRTS = ['#e8483f', '#f28c28', '#f6c62f', '#58b947', '#2fa7a0', '#3d7fe0', '#7a55d6', '#e25a9b', '#f4efe2', '#4b4f73', '#8c2f39', '#2c3e66', '#c9b48a'];
  var PANTS = ['#3c4f86', '#5a4a6e', '#7b5a3c', '#3f3a4d', '#5c7a48', '#a8804f', '#2f5d73', '#23252f', '#c2b280'];
  var SHOES = ['#f4efe2', '#d8423c', '#3b2c3f', '#7a4522', '#3d7fe0', '#f6c62f'];
  var HAIRS = ['bald', 'mohawk', 'afro', 'bob', 'ponytail', 'quiff', 'buzz', 'long', 'bun', 'curly', 'messy', 'spiky', 'pigtails', 'mullet', 'sidepart', 'pompadour', 'beehive', 'topknot', 'balding', 'combover', 'slick', 'flattop', 'dreads', 'bowl', 'waves', 'wild'];
  var EYES = ['#4a2c1d', '#2f6fb0', '#3b8a4a', '#6a4a9c', '#2b1d2e'];
  // zombie classes: skin plus silhouette
  var ZC = {
    shambler: { c: '#6cb52e', sx: 1, sy: 1 },
    bruiser: { c: '#6d8a3e', sx: 1.2, sy: 1.06 },
    runner: { c: '#c3dc4a', sx: 0.9, sy: 1.02 },
    embalmer: { c: '#a9cfe2', sx: 0.96, sy: 1.04 },
    gutbuster: { c: '#b5b04a', sx: 1.28, sy: 1 },
    star: { c: '#b48be0', sx: 1, sy: 1.03 },
    skeleton: { c: '#f2ead6', sx: 1, sy: 1.03 },
    witch: { c: '#8fd05c', sx: 0.96, sy: 1.02 },
    werewolf: { c: '#957a66', sx: 1.06, sy: 1.06 },
    pumpkin: { c: '#6f9a3c', sx: 1.02, sy: 1.02 },
    frank: { c: '#9fb894', sx: 1.08, sy: 1.1 },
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
  // plain passers-by draw from these, so that no two locals need to look alike. First women, then men
  // what the drawing adds to that. None of it is saved, so workers from old saves get it too
  var OUTFIT = {
    dracula: { body: 'count', head: 'vamp', pants: '#2a2136', shoes: '#1c1624' },
    witch: { body: 'hag', head: 'hag', hair: 'waves', shirt: '#4a2f78', pants: '#38245c', skirt: true, hem: 9, shoes: '#2a2036' },
    pumpkin: { body: 'stalk', head: 'gourd', shirt: '#3c4a30', pants: '#5a4030', shoes: '#4a3526' },
    skeleton: { body: 'bones', head: 'skull', shirt: '#2b2733', pants: '#38415c', shoes: '#2b2733' },
    werewolf: { body: 'wolf', head: 'wolf', pants: '#46608f' },
    frank: { body: 'giant', head: 'block', shirt: '#3e4a5c', pants: '#4a3c48', shoes: '#2c2530' },
    wizard: { body: 'sage', head: 'sage', hair: 'long', shirt: '#2f55c4', pants: '#2f55c4', skirt: true, hem: 13.4, shoes: '#8a3fb0' }
  };
  var ALOFT = { witch: 19, wizard: 22, pumpkin: 9, skeleton: 11, werewolf: 11, frank: 2, dracula: 4 }; // how far hats, ears and flames stick out above a head
  var UPRIGHT = { dracula: 1, witch: 1, wizard: 1, pumpkin: 1, skeleton: 1 }; // these stride like the living, the other two lurch
  var costumes = typeof WeakMap === 'function' ? new WeakMap() : null;
  function special(L, m) {
    var o = costumes && costumes.get(L), k; if (o && o.type === m) { o.role = L.role; return o; } o = {};
    for (k in MON[m]) o[k] = MON[m][k]; for (k in OUTFIT[m]) o[k] = OUTFIT[m][k];
    if (m === 'witch' && L.hairColor) o.hairColor = L.hairColor; else if (m === 'werewolf' && L.shirt) o.shirt = L.shirt; // the two picked at random when hired
    o.type = o.shirtStyle = m; o.seed = L.seed || 0; o.build = L.build; o.role = L.role; if (costumes) costumes.set(L, o); return o;
  }
  var MIX = {
    hair: [['afro', 'bob', 'ponytail', 'long', 'bun', 'curly', 'messy', 'pigtails', 'waves', 'waves', 'dreads', 'bowl', 'topknot', 'beehive', 'buzz'], ['bald', 'afro', 'quiff', 'buzz', 'long', 'curly', 'messy', 'spiky', 'mullet', 'sidepart', 'sidepart', 'pompadour', 'balding', 'combover', 'slick', 'flattop', 'dreads', 'bowl', 'topknot']],
    style: [['tee', 'stripes', 'hoodie', 'flannel', 'logo', 'dots', 'overalls', 'dress', 'dress', 'blouse', 'jacket', 'cardigan', 'crop', 'varsity'], ['tee', 'stripes', 'hoodie', 'flannel', 'hawaii', 'logo', 'dots', 'overalls', 'shirttie', 'jacket', 'sweatervest', 'varsity', 'tank']],
    head: [['round', 'egg', 'long', 'heart', 'heart', 'bulb', 'pear'], ['round', 'egg', 'long', 'square', 'pear', 'bulb', 'flat', 'lantern']],
    body: [['slim', 'normal', 'curvy', 'curvy', 'big'], ['slim', 'normal', 'normal', 'big', 'strong']]
  };
  function randomLook(type, rng) {
    rng = rng || Math.random; type = type || 'local';
    function pick(a) { return a[Math.min(a.length - 1, Math.floor(rng() * a.length))]; }
    var L = {
      type: type, skin: pick(SKINS), hair: pick(HAIRS), hairColor: pick(HAIRC), shirt: pick(SHIRTS), shirt2: pick(SHIRTS),
      shirtStyle: pick(['tee', 'stripes', 'hoodie', 'flannel', 'hawaii', 'logo', 'dots', 'overalls']),
      pants: pick(PANTS), shorts: rng() < 0.2, shoes: pick(SHOES), sleeve: rng() < 0.45 ? 'long' : 'short',
      glasses: rng() < 0.2 ? pick(['round', 'square', 'thick']) : null, hat: rng() < 0.16 ? pick(['cap', 'beanie', 'cowboy', 'beret', 'fedora']) : null,
      beard: rng() < 0.3 ? pick(['full', 'goatee', 'stache', 'handlebar']) : null, eye: pick(EYES), lash: rng() < 0.45,
      noseStyle: pick(['button', 'long', 'wide', 'pointy', 'hook', 'bulb', 'flat', 'snub']), freckles: rng() < 0.2, build: 0.93 + rng() * 0.17,
      seed: Math.round(rng() * 1000) / 10, scar: Math.round(rng() * 100) / 100,
      head: 'round', body: 'normal', skirt: false, gear: null, face: null, hatColor: null, choker: false
    };
    if (L.shirt2 === L.shirt) L.shirt2 = '#f4efe2';
    function set(o) { for (var k in o) L[k] = o[k]; }
    function some(p, a) { return rng() < p ? pick(a) : null; }
    // women = how often this type is a woman. Then what she has and what he has: hair, head and body, each a list to pick from
    function who(women, hers, his) { L.lash = rng() < women; var a = L.lash ? hers : his; L.hair = pick(a[0]); L.head = pick(a[1]); L.body = pick(a[2]); return L.lash; }
    var W;
    if (type === 'local') {
      W = L.lash; var g = W ? 0 : 1; set({ hair: pick(MIX.hair[g]), shirtStyle: pick(MIX.style[g]), head: pick(MIX.head[g]), body: pick(MIX.body[g]), gear: some(0.12, ['scarf', 'backpack', 'chain']), face: some(0.12, ['headphones', 'toothpick', 'bandaid']) });
      L.skirt = W && (L.shirtStyle === 'dress' || (L.shirtStyle === 'blouse' || L.shirtStyle === 'cardigan') && rng() < 0.6);
      if (L.shirtStyle === 'tank') L.sleeve = 'none'; else if (/^(shirttie|jacket|varsity|cardigan|hoodie)$/.test(L.shirtStyle)) L.sleeve = 'long'; else if (L.shirtStyle === 'dress' || L.shirtStyle === 'crop') L.sleeve = 'short';
    } else if (type === 'jogger') { W = who(0.5, [['ponytail', 'bun', 'curly'], ['egg', 'heart'], ['slim']], [['buzz', 'curly', 'spiky', 'mohawk', 'flattop'], ['long', 'egg'], ['slim', 'strong']]); set({ hat: 'headband', hatColor: pick(['#e8483f', '#f6c62f', '#2fd0c0']), shirtStyle: 'tank', sleeve: 'none', shorts: true, shoes: '#f4efe2', glasses: null, face: some(0.35, ['headphones']) }); }
    else if (type === 'builder') { W = who(0.25, [['ponytail', 'messy'], ['square', 'round'], ['strong']], [['buzz', 'messy', 'mullet'], ['square', 'lantern', 'flat'], ['strong', 'big']]); set({ hat: 'hardhat', shirtStyle: 'vest', shirt: '#f28c28', sleeve: 'short', shorts: false, pants: '#3c4f86', shoes: '#a8703a', beard: pick(['full', 'stache', 'handlebar', null]), face: some(0.4, ['toothpick']) }); }
    else if (type === 'nurse') { W = who(0.65, [['bun', 'bob', 'ponytail', 'curly', 'waves'], ['heart', 'egg', 'round'], ['curvy', 'slim']], [['sidepart', 'buzz', 'flattop'], ['long', 'square'], ['normal', 'strong']]); set({ hat: 'nursecap', shirtStyle: 'scrubs', shirt: pick(['#5fcfd0', '#f49ab8', '#7fb6f0']), pants: '#5fb0c4', sleeve: 'short', shorts: false, shoes: '#f4efe2', beard: null }); }
    else if (type === 'hipster') { W = who(0.35, [['bun', 'long', 'bowl'], ['long', 'heart'], ['slim']], [['messy', 'topknot', 'long'], ['long', 'egg'], ['slim']]); set({ hat: 'beanie', hatColor: pick(['#2fa7a0', '#c8402f', '#e2a93b']), shirtStyle: 'flannel', shirt: pick(['#c8402f', '#3d7f5a', '#3d6fc0']), sleeve: 'long', beard: pick(['full', 'full', 'handlebar']), glasses: pick(['square', 'round']), pants: '#3f3a4d', shorts: false, hairColor: pick(['#7a4522', '#b5652a', '#4a2c1d']), gear: some(0.6, ['scarf', 'backpack']) }); }
    else if (type === 'granny') set({ hat: null, hair: pick(['bun', 'curly', 'beehive']), hairColor: pick(['#c9c4d4', '#e8e2ee', '#b9a8d8']), shirtStyle: 'shawl', shirt: pick(['#a46cc8', '#e2799b', '#5c9c8a']), sleeve: 'long', glasses: 'big', beard: null, lash: true, shorts: false, noseStyle: pick(['long', 'hook', 'bulb']), build: 1.04, head: pick(['old', 'pear']), body: 'old', skirt: true, pants: pick(['#5a4a6e', '#7b5a3c', '#3c4f86']) });
    else if (type === 'goth') { W = who(0.6, [['long', 'bob', 'pigtails', 'beehive'], ['heart', 'long'], ['slim', 'curvy']], [['long', 'spiky', 'mohawk', 'slick'], ['long', 'lantern'], ['slim']]); set({ hat: null, hairColor: pick(['#8a3fd0', '#b03fd8', '#1a1718']), shirtStyle: 'goth', shirt: '#3a3148', pants: '#2f2740', shoes: '#3b2c3f', sleeve: 'long', skin: '#fbe6e0', beard: null, shorts: false, choker: true, skirt: W && rng() < 0.7, gear: W ? null : some(0.5, ['chain']) }); }
    else if (type === 'chef') { W = who(0.3, [['bun', 'bob'], ['round', 'pear'], ['big', 'curvy']], [['slick', 'balding', 'curly'], ['pear', 'round', 'long'], ['big', 'big', 'slim']]); set({ hat: 'toque', shirtStyle: 'chef', shirt: '#fbf6ea', sleeve: 'long', pants: '#4b4f73', shoes: '#3b2c3f', shorts: false, beard: pick(['handlebar', 'stache', 'goatee', null]), noseStyle: pick(['bulb', 'hook', 'long']), gear: some(0.4, ['scarf']) }); }
    else if (type === 'celeb') { W = who(0.5, [['long', 'afro', 'waves', 'beehive'], ['heart', 'egg'], ['slim', 'curvy']], [['quiff', 'afro', 'pompadour'], ['lantern', 'long'], ['slim', 'strong']]); set({ hat: null, glasses: 'sun', shirtStyle: 'sequin', shirt: pick(['#ff4fa3', '#ffc93c', '#36d0e8']), sleeve: 'short', shoes: '#f6c62f', shorts: false, pants: '#5a2f7c', hairColor: pick(['#f5d67a', '#e25a9b', '#fdf3d8']), beard: some(0.3, ['goatee']), skirt: W && rng() < 0.5, gear: some(0.6, ['chain']) }); }
    else if (type === 'inspector') { W = who(0.4, [['bun', 'bob'], ['long', 'egg'], ['slim']], [['sidepart', 'combover', 'slick'], ['long', 'egg'], ['slim', 'normal']]); set({ hat: null, shirtStyle: 'suit', shirt: '#4a5578', sleeve: 'long', pants: '#3b4462', shoes: '#3b2c3f', shorts: false, glasses: 'square', beard: pick(['stache', null]), noseStyle: pick(['hook', 'pointy']), skirt: W }); }
    else if (type === 'hunter') { W = who(0.2, [['ponytail', 'messy'], ['square', 'long'], ['strong']], [['mullet', 'buzz', 'messy'], ['square', 'lantern', 'flat'], ['strong', 'big']]); set({ hat: 'camocap', shirtStyle: 'camo', shirt: '#6f8544', pants: '#6b5a3a', shoes: '#4a2c1d', sleeve: 'short', shorts: false, beard: pick(['full', 'stache', null]), scar: 0.9, face: some(0.4, ['toothpick', 'bandaid']) }); }
    else if (type === 'teen') { W = who(0.5, [['ponytail', 'pigtails', 'long', 'bowl'], ['egg', 'bulb', 'heart'], ['slim']], [['bowl', 'messy', 'spiky', 'mullet'], ['bulb', 'egg', 'long'], ['slim']]); set({ hat: some(0.35, ['cap']), hatColor: pick(['#e8483f', '#3d7fe0', '#58b947']), shirtStyle: pick(['varsity', 'hoodie', 'logo']), sleeve: 'long', beard: null, freckles: rng() < 0.6, glasses: null, noseStyle: pick(['button', 'snub']), build: 0.92, shoes: '#f4efe2', face: some(0.5, ['headphones']), gear: some(0.5, ['backpack']) }); }
    else if (type === 'nerd') { W = who(0.4, [['bob', 'pigtails', 'bowl'], ['bulb', 'egg'], ['slim']], [['bowl', 'sidepart', 'curly'], ['bulb', 'bulb', 'long'], ['slim']]); set({ hat: null, glasses: 'thick', shirtStyle: 'sweatervest', shirt: pick(['#8c2f39', '#3d7f5a', '#2c3e66']), shirt2: '#f4efe2', sleeve: 'short', shorts: false, pants: '#c2b280', shoes: '#3b2c3f', beard: null, freckles: rng() < 0.5, noseStyle: pick(['pointy', 'long']), hairColor: pick(['#7a4522', '#b5652a', '#1a1718']), gear: some(0.5, ['backpack']) }); }
    else if (type === 'bizman') { who(0, [], [['slick', 'sidepart', 'balding', 'combover'], ['square', 'long', 'pear'], ['normal', 'big']]); set({ hat: null, shirtStyle: 'shirttie', shirt: '#f4efe2', shirt2: pick(['#d8423c', '#3d7fe0', '#3d7f5a']), sleeve: 'long', shorts: false, pants: '#23252f', shoes: '#3b2c3f', beard: some(0.4, ['stache']), hairColor: pick(['#1a1718', '#4a2c1d', '#7a4522', '#8d8794']) }); }
    else if (type === 'bizwoman') { who(1, [['bob', 'waves', 'bun'], ['heart', 'egg', 'long'], ['curvy', 'slim']], []); set({ hat: null, shirtStyle: 'jacket', shirt: pick(['#23252f', '#8c2f39', '#2c3e66']), shirt2: '#f4efe2', sleeve: 'long', skirt: true, shorts: false, pants: '#23252f', shoes: '#d8423c', noseStyle: pick(['snub', 'pointy']), hairColor: pick(['#1a1718', '#4a2c1d', '#7a4522', '#c8402f']) }); }
    else if (type === 'grandpa') { W = who(0.25, [['curly', 'waves'], ['old'], ['old']], [['balding', 'bald', 'combover'], ['old', 'old', 'pear'], ['old']]); set({ hat: some(0.4, ['beret', 'fedora']), hatColor: '#7b5a3c', hairColor: pick(['#e8e2ee', '#c9c4d4']), shirtStyle: 'cardigan', shirt: pick(['#7b5a3c', '#5c7a48', '#8c2f39']), shirt2: '#f4efe2', sleeve: 'long', shorts: false, pants: '#a8804f', shoes: '#7a4522', glasses: pick(['round', 'thick', null]), beard: pick(['stache', 'full', null]), noseStyle: pick(['bulb', 'hook']), eye: '#2f6fb0', face: some(0.25, ['pipe']) }); }
    else if (type === 'couch') { W = who(0.4, [['messy', 'long'], ['pear', 'round'], ['big']], [['messy', 'balding', 'mullet'], ['pear', 'round'], ['big']]); set({ hat: null, shirtStyle: pick(['stripes', 'tank', 'dots']), sleeve: 'short', shorts: true, beard: some(0.4, ['full']), glasses: null, build: 1.12, noseStyle: pick(['bulb', 'button']) }); if (L.shirtStyle === 'tank') { L.sleeve = 'none'; L.shirt = '#f4efe2'; } }
    else if (type === 'teacher') { W = who(0.7, [['bun', 'beehive', 'bob'], ['egg', 'long'], ['normal', 'slim', 'curvy']], [['combover', 'curly', 'sidepart'], ['egg', 'long'], ['slim', 'normal']]); set({ hat: null, glasses: 'round', shirtStyle: 'cardigan', shirt: pick(['#2fa7a0', '#f28c28', '#7a55d6']), shirt2: '#f4efe2', sleeve: 'long', skirt: W, shorts: false, pants: pick(['#7b5a3c', '#3c4f86']), beard: some(0.6, ['goatee', 'stache']) }); }
    else if (type === 'punk') { W = who(0.45, [['mohawk', 'spiky', 'buzz'], ['heart', 'long'], ['slim']], [['mohawk', 'mohawk', 'spiky'], ['lantern', 'long'], ['slim', 'strong']]); set({ hat: null, hairColor: pick(['#3aa07a', '#e25a9b', '#3f6fd1', '#c6dd3c', '#c8402f']), shirtStyle: 'jacket', shirt: '#23252f', shirt2: pick(['#e8483f', '#f4efe2']), sleeve: 'long', shorts: false, pants: pick(['#8c2f39', '#3f3a4d']), shoes: '#3b2c3f', beard: null, glasses: null, choker: true, gear: some(0.6, ['chain']), face: some(0.4, ['bandaid', 'toothpick']) }); }
    else if (type === 'yoga') { W = who(0.7, [['topknot', 'ponytail'], ['heart', 'egg'], ['slim']], [['topknot', 'bald'], ['egg', 'long'], ['slim']]); set({ hat: null, glasses: null, shirtStyle: W ? 'crop' : 'tank', shirt: pick(['#e25a9b', '#2fa7a0', '#7a55d6']), sleeve: 'none', shorts: false, pants: pick(['#5a4a6e', '#2f5d73', '#23252f']), beard: some(0.6, ['full']) }); }
    else if (type === 'cop') { W = who(0.4, [['bun', 'ponytail'], ['square', 'egg'], ['strong', 'curvy']], [['buzz', 'flattop'], ['square', 'lantern'], ['big', 'strong']]); set({ hat: 'policecap', hatColor: '#2c3e66', shirtStyle: 'police', shirt: '#2c3e66', sleeve: 'short', shorts: false, pants: '#23252f', shoes: '#3b2c3f', glasses: some(0.5, ['sun']), beard: pick(['stache', 'handlebar', null]) }); }
    else if (type === 'firefighter') { W = who(0.4, [['ponytail', 'bob'], ['round', 'square'], ['strong']], [['buzz', 'sidepart'], ['square', 'flat'], ['strong']]); set({ hat: 'firehat', hatColor: '#c8402f', shirtStyle: 'turnout', shirt: '#d9a03a', shirt2: '#e6ff5a', sleeve: 'long', shorts: false, pants: '#a8804f', shoes: '#23252f', glasses: null, beard: pick(['handlebar', 'stache', null]) }); }
    else if (type === 'football') { W = who(0.25, [['ponytail'], ['square'], ['strong']], [['buzz', 'dreads'], ['square', 'lantern', 'flat'], ['strong']]); set({ hat: 'football', hatColor: pick(['#2c3e66', '#8c2f39', '#3d7f5a']), shirtStyle: 'jersey', shirt2: '#f4efe2', sleeve: 'short', shorts: false, pants: '#f4efe2', shoes: '#23252f', glasses: null, beard: some(0.3, ['full']), noseStyle: pick(['flat', 'wide']), build: 1.1 }); L.shirt = L.hatColor; }
    else if (type === 'boxer') { who(0, [], [['flattop', 'bald', 'buzz', 'dreads'], ['lantern', 'flat', 'square'], ['strong']]); set({ hat: null, glasses: null, shirtStyle: 'bare', sleeve: 'none', shorts: true, pants: pick(['#e8483f', '#3d7fe0', '#f6c62f']), shoes: '#f4efe2', beard: some(0.3, ['goatee']), noseStyle: 'flat', face: some(0.7, ['bandaid']), gear: some(0.3, ['medal']) }); }
    else if (type === 'clown') { who(0.35, [['afro', 'pigtails', 'curly'], ['pear', 'round'], ['normal', 'big']], [['afro', 'curly', 'balding'], ['pear', 'bulb'], ['big', 'slim']]); set({ hat: some(0.3, ['tophat']), hatColor: '#f6c62f', hairColor: pick(['#e8483f', '#7a55d6', '#f28c28', '#58b947']), skin: '#fbe6e0', shirtStyle: 'clown', shirt: pick(['#f6c62f', '#2fa7a0', '#e25a9b']), shirt2: pick(['#e8483f', '#3d7fe0']), sleeve: 'long', shorts: false, pants: pick(['#c8402f', '#7a55d6', '#3d7fe0']), shoes: '#e8483f', glasses: null, beard: null, noseStyle: 'bulb' }); }
    else if (type === 'sumo') { who(0, [], [['topknot'], ['round', 'pear'], ['big']]); set({ hat: null, glasses: null, hairColor: '#1a1718', shirtStyle: 'bare', sleeve: 'none', shorts: true, pants: pick(['#2c3e66', '#8c2f39', '#5a4a6e']), beard: null, noseStyle: pick(['wide', 'flat']), build: 1.16 }); L.shoes = L.skin; }
    else if (type === 'rocker') { W = who(0.4, [['waves', 'beehive', 'dreads'], ['heart', 'long'], ['slim']], [['pompadour', 'long', 'mullet'], ['long', 'lantern'], ['slim']]); set({ hat: null, shirtStyle: 'jacket', shirt: pick(['#8c2f39', '#7a55d6', '#23252f']), shirt2: '#f4efe2', sleeve: 'long', shorts: false, pants: '#23252f', shoes: '#c8402f', glasses: some(0.5, ['sun']), beard: some(0.5, ['goatee', 'handlebar']), gear: 'guitar' }); }
    else if (type === 'diva') { who(1, [['waves', 'long', 'beehive'], ['heart', 'egg'], ['curvy', 'slim']], []); set({ hat: null, shirtStyle: 'dress', shirt: pick(['#c8402f', '#7a55d6', '#2fa7a0', '#23252f']), sleeve: 'none', skirt: true, shorts: false, shoes: '#f6c62f', glasses: some(0.4, ['sun']), hairColor: pick(['#f5d67a', '#c8402f', '#1a1718']), noseStyle: pick(['snub', 'pointy']), build: 0.96 }); L.pants = L.shirt; }
    else if (type === 'ceo') { W = who(0.4, [['beehive', 'waves'], ['square', 'long'], ['curvy']], [['balding', 'slick'], ['pear', 'square'], ['big']]); set({ hat: null, shirtStyle: 'suit', shirt: pick(['#23252f', '#4a3a5e']), sleeve: 'long', shorts: false, pants: '#23252f', shoes: '#1a1718', hairColor: pick(['#e8e2ee', '#8d8794', '#c9c4d4']), beard: pick(['handlebar', 'stache']), skirt: W, glasses: some(0.3, ['round']), face: W ? null : 'cigar', gear: some(0.4, ['chain']) }); }
    // rare showpieces
    else if (type === 'pirate') { who(0.35, [['waves', 'dreads', 'curly'], ['heart', 'long'], ['curvy', 'slim']], [['long', 'dreads', 'messy'], ['lantern', 'long'], ['normal', 'strong']]); set({ hat: 'pirate', hatColor: '#23252f', shirtStyle: 'pirate', shirt: pick(['#8c2f39', '#2c3e66', '#5a4a6e']), shirt2: '#f4efe2', sleeve: 'long', shorts: false, pants: '#7b5a3c', shoes: '#3b2c3f', glasses: null, beard: pick(['full', 'handlebar']), noseStyle: pick(['hook', 'bulb']), face: 'eyepatch' }); }
    else if (type === 'lucha') { who(0.25, [['long'], ['egg'], ['strong']], [['bald'], ['square', 'round'], ['strong', 'big']]); set({ hat: 'luchamask', hatColor: pick(['#3d7fe0', '#e8483f', '#58b947', '#7a55d6']), shirtStyle: 'lucha', shirt2: '#f6c62f', sleeve: 'none', shorts: false, shoes: '#f6c62f', glasses: null, beard: null, gear: 'cape' }); L.shirt = L.pants = L.hatColor; }
    else if (type === 'viking') { who(0.35, [['pigtails', 'long'], ['square', 'round'], ['strong']], [['long', 'messy'], ['square', 'flat'], ['strong', 'big']]); set({ hat: 'viking', hatColor: '#8d8794', hairColor: pick(['#c8402f', '#e2a93b', '#b5652a']), shirtStyle: 'viking', shirt: '#7b5a3c', shirt2: '#c9b48a', sleeve: 'short', shorts: false, pants: '#4a2c1d', shoes: '#7a4522', glasses: null, beard: 'full', noseStyle: pick(['wide', 'bulb']), build: 1.12 }); }
    else if (type === 'scientist') { who(0.4, [['wild'], ['bulb', 'heart'], ['slim']], [['wild'], ['bulb', 'egg'], ['slim']]); set({ hat: null, hairColor: pick(['#e8e2ee', '#c9c4d4', '#3aa07a']), shirtStyle: 'labcoat', shirt: '#f4efe2', shirt2: pick(['#58b947', '#7a55d6']), sleeve: 'long', shorts: false, pants: '#4b4f73', shoes: '#3b2c3f', glasses: null, beard: some(0.4, ['goatee']), noseStyle: pick(['hook', 'pointy']), face: 'goggles' }); }
    else if (type === 'magician') { who(0.35, [['long', 'waves'], ['heart'], ['slim', 'curvy']], [['slick'], ['long', 'lantern'], ['slim']]); set({ hat: 'tophat', hatColor: '#23252f', hairColor: '#1a1718', shirtStyle: 'tux', shirt: '#23252f', shirt2: pick(['#c8402f', '#7a55d6']), sleeve: 'long', shorts: false, pants: '#23252f', shoes: '#1a1718', glasses: null, beard: pick(['handlebar', 'goatee']), noseStyle: 'pointy', gear: 'cape' }); }
    else if (type === 'stunt') { who(0.4, [['ponytail', 'long'], ['heart', 'egg'], ['slim']], [['quiff', 'mullet'], ['lantern', 'square'], ['strong', 'slim']]); set({ hat: 'crashhelmet', hatColor: pick(['#f4efe2', '#e8483f']), shirtStyle: 'stunt', shirt: pick(['#f4efe2', '#3d7fe0']), shirt2: '#e8483f', sleeve: 'long', shorts: false, shoes: '#f4efe2', glasses: null, beard: some(0.5, ['stache', 'handlebar']), gear: 'jetpack' }); L.pants = L.shirt; }
    else if (type === 'commando') { who(0.35, [['ponytail', 'buzz'], ['square', 'egg'], ['strong']], [['flattop', 'buzz'], ['lantern', 'square'], ['strong']]); set({ hat: some(0.4, ['beret', 'headband']), hatColor: '#c8402f', shirtStyle: 'commando', shirt: '#5c7a48', shirt2: '#c9b48a', sleeve: 'none', shorts: false, pants: '#6b5a3a', shoes: '#23252f', glasses: null, beard: null, scar: 0.9, gear: 'bandolier', face: some(0.6, ['cigar', 'bandaid', 'toothpick']) }); }
    else if (type === 'detective') { who(0.35, [['bob', 'waves'], ['long', 'heart'], ['slim', 'curvy']], [['slick', 'sidepart'], ['long', 'square'], ['normal', 'slim']]); set({ hat: 'fedora', hatColor: '#7b5a3c', shirtStyle: 'trench', shirt: '#c9b48a', shirt2: '#8c2f39', sleeve: 'long', shorts: false, pants: '#3f3a4d', shoes: '#3b2c3f', glasses: null, beard: some(0.4, ['stache']), noseStyle: pick(['hook', 'long']), face: 'pipe' }); }
    else if (MON.hasOwnProperty(type)) {
      set({ hat: null, glasses: null, beard: null, freckles: false, shorts: false, skinTone: type });
      set(MON[type]);
      if (type === 'witch') L.hairColor = pick(['#f28c28', '#9a45e0']);
      else if (type === 'werewolf') L.shirt = pick(['#b8433c', '#3f6fb0', '#c98a2e']);
    }
    if (L.lash) L.beard = null;
    if (L.skirt) L.shorts = false;
    return L;
  }
  var DEFLOOK = randomLook('local', function () { return 0.35; });

  // ---------- primitives ----------
  var K = 1; // ink weight: people use a thin comic line, see draw()
  function el(ctx, x, y, rx, ry, col, lw, rot) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, TAU);
    if (col) { ctx.fillStyle = col; ctx.fill(); }
    if (lw) { ctx.lineWidth = lw * K; ctx.strokeStyle = OUT; ctx.stroke(); }
  }
  function poly(ctx, p, col, lw) {
    ctx.beginPath(); ctx.moveTo(p[0], p[1]);
    for (var i = 2; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]);
    ctx.closePath();
    if (col) { ctx.fillStyle = col; ctx.fill(); }
    if (lw) { ctx.lineWidth = lw * K; ctx.strokeStyle = OUT; ctx.stroke(); }
  }
  function line(ctx, x0, y0, x1, y1, col, w) {
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineWidth = col === OUT ? w * K : w; ctx.strokeStyle = col; ctx.stroke();
  }
  // ---------- pose (one shared scratch object, no allocation per frame) ----------
  var P = {};
  function resetPose() {
    P.x = 0; P.y = 0; P.jump = 0; P.lean = 0; P.hr = 0; P.hx = 0; P.hy = 0;
    P.nx = -7.6; P.ny = -19.2; P.fx = 8.4; P.fy = -20.4; P.nb = -3; P.fb = 3;
    P.sit = false; P.lnx = -5; P.lny = 0; P.lfx = 5; P.lfy = -1; P.knee = 1;
    P.shut = false; P.look = 0; P.mouth = null; P.over = 0; P.held = null; P.ha = 0; P.held2 = null;
    P.mon = null; P.red = false; P.drool = false; P.sweat = false; P.zzz = false; P.wide = false; P.chew = 0; P.front = false; P.sleep = false; P.toeN = 0; P.toeF = 0; P.toe = 0; P.swish = 0; P.tilt = 0;
  }
  function stepLegs(p, amp, lift, f) {
    var a = sin(p) * amp, b = -a;
    P.lnx = -4 + a; P.lny = (f > 0 ? 0 : -2.2) + a * 0.35 * f - Math.max(0, cos(p)) * lift;
    P.lfx = 4 + b; P.lfy = (f > 0 ? -2.2 : 0) + b * 0.35 * f - Math.max(0, -cos(p)) * lift;
  }
  function limpLegs(p, f, L) { // zombies: one leg steps, the other trails behind with its heel up and its toe on the floor
    var s = sin(p), step = s * (5.6 + rnd(L, 41) * 1.6), up = Math.max(0, cos(p)) * 4, drag = -2.6 - s * 4.2, toe = 0.2 + s * 0.14, nearY = f > 0 ? 0 : -2.2, farY = -2.2 - nearY;
    if (rnd(L, 42) < 0.5) { P.lnx = -4 + drag; P.lny = nearY + drag * 0.35 * f - toe * 6; P.toeN = toe; P.lfx = 4 + step; P.lfy = farY + step * 0.35 * f - up; }
    else { P.lfx = 4 + drag; P.lfy = farY + drag * 0.35 * f - toe * 6; P.toeF = toe; P.lnx = -4 + step; P.lny = nearY + step * 0.35 * f - up; }
    P.y = 0.4 + cos(p) * 1.4; // sinks while the bad leg carries the weight
  }
  function sitLegs(f, sw) {
    P.sit = true; P.y = 2;
    if (f > 0) { P.lnx = 7 + sw; P.lny = -3; P.lfx = 16 - sw; P.lfy = -5; }
    else { P.lnx = 8 + sw; P.lny = -9; P.lfx = 16 - sw; P.lfy = -11; }
  }
  function pose(a, ph, t, z, sd, f, c) {
    resetPose(); P.lny = f > 0 ? 0 : -2.2; P.lfy = f > 0 ? -2.2 : 0;
    var p, s, k, L = c.look || DEFLOOK, tt = t + sd, role = c.role, type = c.look && c.look.type;
    P.shut = (tt % 3.7) < 0.13;
    P.y = sin(tt * 2.3) * 0.7; P.look = sin(tt * 0.7) * 0.8;
    switch (a) {
      case 'walk':
        if (z) {
          p = ph * (5.5 + rnd(L, 43)); limpLegs(p, f, L); s = sin(p - 0.7); k = rnd(L, 44); P.lean = 0.12 + k * 0.05 + s * 0.06;
          P.hr = (rnd(L, 45) < 0.5 ? -0.13 : 0.11) + sin(p - 1.5) * 0.11; P.hx = 2 + s; P.hy = 1.5 + cos(p - 0.7) * 0.8; // the head lags behind the body
          P.nx = 12 + s * 2.4; P.ny = -26 - k * 7 + cos(p - 1.2) * 2; P.fx = 21 - s * 2; P.fy = -36 + k * 6 + sin(p - 1.2) * 2; P.nb = 4; P.fb = 3; P.front = true;
        } else {
          p = ph * 9; stepLegs(p, 8.5, 5, f); P.y = -abs(cos(p)) * 2.4; P.lean = 0.04; P.hr = sin(p) * 0.03;
          P.nx = -7.4 - sin(p) * 5.4; P.ny = -19.6 - abs(sin(p)) * 1.6; P.fx = 8 + sin(p) * 5.4; P.fy = -20.4 - abs(sin(p)) * 1.6;
          if (type === 'inspector' || type === 'hunter') { P.held = type === 'hunter' ? 'launcher' : 'clip'; P.nx = 8; P.ny = -29 + sin(p); P.nb = 5; P.front = true; }
        }
        break;
      case 'carry':
        if (z) { p = ph * (5.5 + rnd(L, 43)); limpLegs(p, f, L); P.lean = 0.04 + sin(p - 0.7) * 0.035; P.hr = (rnd(L, 45) < 0.5 ? -0.08 : 0.07) + sin(p - 1.5) * 0.07; P.hx = 1; P.hy = 1; }
        else { p = ph * 8.5; stepLegs(p, 7.5, 4, f); P.y = -abs(cos(p)) * 1.8; P.lean = -0.03; }
        P.nx = 16; P.ny = -27; P.fx = 26; P.fy = -29; P.nb = 5; P.fb = 3; P.over = 1; P.held = 'tray'; P.front = true;
        break;
      case 'sit':
        sitLegs(f, sin(tt * 2.4) * 1.6); P.look = sin(tt * 0.9) * 1.6; P.hr = sin(tt * 0.9) * 0.06; P.hx = sin(tt * 0.9);
        P.nx = 15; P.ny = -27 - abs(sin(tt * 9)) * 2.2; P.fx = 19; P.fy = -29; P.nb = 5; P.over = 1; P.front = true;
        break;
      case 'eat':
        sitLegs(f, 0); s = (ph * 0.9) % 1; k = s < 0.3 ? s / 0.3 : s < 0.45 ? 1 : s < 0.7 ? 1 - (s - 0.45) / 0.25 : 0;
        k = k * k * (3 - 2 * k); P.nx = 18 + k * 4; P.ny = -29 - k * 7; P.nb = 5; P.fx = 21; P.fy = -29; P.over = 1; P.front = true;
        P.held = 'fork'; P.ha = 0.9 - k * 1.7; P.mouth = k > 0.6 ? 'open' : 'chew'; P.chew = sin(ph * 14); P.look = 1; P.hr = 0.05 - k * 0.04; P.hy = P.chew * 0.5;
        break;
      case 'cook':
        p = ph * 6; P.lean = 0.05; P.hr = 0.08; P.fx = 21; P.fy = -28 - Math.max(0, sin(ph * 2)) * 2; P.nx = 16 + cos(p) * 3; P.ny = -36 + sin(p) * 1.5;
        P.nb = 5; P.over = 1; P.held = 'spatula'; P.ha = 1.65 + cos(p) * 0.2; P.held2 = 'pan'; P.look = 1; P.front = true;
        break;
      case 'clean':
        p = ph * 7; P.lean = 0.12 + sin(p) * 0.03; P.nx = 18 + cos(p) * 7; P.ny = -27 + sin(p) * 3; P.nb = 5; P.fx = 13; P.fy = -26; P.fb = 6;
        P.held = 'cloth'; P.look = 1; P.hr = 0.08; P.front = true;
        break;
      case 'mop':
        p = ph * 4.5; s = sin(p); P.lean = 0.06 + s * 0.05; P.nx = 11 + s * 3; P.ny = -30; P.nb = 5; P.fx = 13 + s * 2; P.fy = -22; P.over = 1; P.held = 'mop'; P.ha = -0.32 - s * 0.32; P.swish = cos(p) * 0.3; P.look = 1; P.front = true;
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
        if (z) { P.lean = sin(tt * 1.3) * 0.07; P.hr = 0.06 + sin(tt * 1.3 + 1) * 0.12; P.nx = -7 + sin(tt * 1.3) * 2; P.ny = -20; P.fx = 10 + sin(tt * 1.3) * 2; P.fy = -20.4; }
        else if (type === 'inspector') { P.held = 'clip'; P.nx = 9; P.ny = -29; P.nb = 5; P.look = 1; }
        else if (type === 'hunter') { P.held = 'launcher'; P.nx = 7; P.ny = -28; P.nb = 5; P.fx = 17; P.fy = -29; P.over = 1; }
        if (role === 'guard') { P.held = 'bat'; P.ha = -0.42; P.nx = -11; P.ny = -28; P.nb = -5; }
    }
  }

  // ---------- held items (origin at hand) ----------
  function held(ctx, kind, x, y, a, t, carry) {
    ctx.save(); ctx.translate(x, y);
    if (kind === 'tray') {
      ctx.rotate(-P.tilt); ctx.translate(5, -2); // stays level however the body leans
      el(ctx, 0, 1.8, 17, 6, '#7683a3', 2 / K); el(ctx, 0, -0.8, 17, 6, '#c3cde0', 1.2 / K); el(ctx, 0, -0.6, 13.4, 4.2, '#8f9bb8'); el(ctx, 0.4, 0, 12.6, 3.6, '#eaf0fa');
      if (carry && DH.Icons && DH.Icons.draw) {
        ctx.translate(0, -10); ctx.save();
        try { DH.Icons.draw(ctx, carry, 26, t); } catch (e) { /* unknown icon: tray stays empty */ }
        ctx.restore();
      } else { el(ctx, 0, -3, 9, 3.6, '#fffaf0', 1.6); el(ctx, 0, -6, 6, 4.2, '#e25a4a', 1.6); el(ctx, -2, -8, 2, 1.2, '#ffb09a'); }
    } else if (kind === 'fork') {
      ctx.rotate(a); line(ctx, 0, 3, 0, -9, OUT, 4); line(ctx, 0, 3, 0, -9, '#e6ecf7', 1.8);
      line(ctx, -2.4, -13, -2.4, -9, '#e6ecf7', 1.4); line(ctx, 2.4, -13, 2.4, -9, '#e6ecf7', 1.4); el(ctx, 0, -12, 3.4, 3, '#e2574c', 1.4);
    } else if (kind === 'spatula') {
      ctx.rotate(a); rod(ctx, -6, -12, 1.6, '#9aa5bd'); rod(ctx, 6, -6, 3.2, '#d8453a');
      shape(ctx, SPAT, '#dfe6f2', 2 / K); hatch(ctx, [-2.4, -14.4, -2.7, -19, 0, -14.4, 0, -19, 2.4, -14.4, 2.7, -19], 1.3, '#6d7893');
    } else if (kind === 'pan') {
      line(ctx, 0, 0, 7, 0, OUT, 5); el(ctx, 14, 0, 10, 4.6, '#4d4660', 2); el(ctx, 14, -1.2, 7.6, 2.8, '#8bd14f');
      el(ctx, 12 + sin(t * 7) * 3, -2 - abs(sin(t * 5)) * 2, 1.8, 1.6, '#e8ff9a', 0.8);
      ctx.globalAlpha *= 0.45; el(ctx, 13 + sin(t * 3) * 2, -10 - (t * 12 % 12), 3.4, 3, '#fff'); el(ctx, 17 - sin(t * 3) * 2, -8 - ((t * 12 + 6) % 12), 2.4, 2.2, '#fff');
    } else if (kind === 'cloth') {
      ctx.beginPath(); ctx.moveTo(-7, 0); ctx.quadraticCurveTo(-3, -5, 4, -3); ctx.quadraticCurveTo(10, 0, 7 + sin(t * 9) * 2, 5); ctx.quadraticCurveTo(0, 3, -6, 6); ctx.closePath();
      ctx.fillStyle = '#ffe27a'; ctx.fill(); ctx.lineWidth = 1.8; ctx.strokeStyle = OUT; ctx.stroke();
    } else if (kind === 'mop') {
      ctx.rotate(a); var me = P.back ? 14 : 19; rod(ctx, -5, me, 3.2, '#d99a55');
      ctx.translate(0, me); ctx.rotate(-a * 0.8); ctx.transform(1, 0, P.swish, 1, 0, 0); // the strings lie flat and trail behind the stroke
      cords(ctx, MOPB, '#b9c8de'); cords(ctx, MOPF, '#f1f5fb'); poly(ctx, MOPC, '#3d7fe0', 1.8 / K);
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
  function rod(ctx, y0, y1, w, col) { line(ctx, 0, y0, 0, y1, OUT, (w + 2.4) / K); line(ctx, 0, y0, 0, y1, col, w); }
  var SPAT = [-3, -11, 0, -12, 3, -11, 4.6, -13, 5.4, -21, 5, -22.6, 0, -22.4, -5, -22.6, -5.4, -21, -4.6, -13, -3, -11];
  function cords(ctx, a, col) { // mop strings: x, y, then cx, cy, x, y for each
    ctx.beginPath(); for (var i = 0; i < a.length; i += 6) { ctx.moveTo(a[i], a[i + 1]); ctx.quadraticCurveTo(a[i + 2], a[i + 3], a[i + 4], a[i + 5]); }
    ctx.lineWidth = 6; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 3.8; ctx.strokeStyle = col; ctx.stroke();
  }
  var MOPB = [-3, 0, -12, 1, -14, 11, -1, 0, -7, 7, -5, 15, 1, 0, 6, 7, 4.6, 15.4, 3, 0, 12, 1, 14, 11], MOPF = [-3, 0, -9, 5, -9.6, 14, 0, 0, 1.6, 9, -0.4, 16.6, 3, 0, 9, 5, 9.6, 13.6];
  var MOPC = [-5.6, -2.6, 5.6, -2.6, 6.6, 2.4, -6.6, 2.4];
  var BAT = [-1.8, 5, 1.8, 5, 1.8, -8, 4.6, -22, 4.4, -34, 0, -37, -4.4, -34, -4.6, -22, -1.8, -8], GUN = [-10, 0, -9, 6, -3, 3, 8, 1, 16, 0, 16, -5, 0, -5];
  var STAKE = [22, -5.5, 32, -3, 22, -0.5];

  // ---------- limbs ----------
  // ---------- comic limbs: two tapered bones with a real joint, thin ink, one hard shadow ----------
  var J = { x: 0, y: 0 };
  function joint(x0, y0, x1, y1, len, px, py) { // elbow or knee, on the side that (px, py) points to
    var dx = x1 - x0, dy = y1 - y0, d = Math.sqrt(dx * dx + dy * dy) || 1, u = Math.max(len, d * 0.506), h = Math.sqrt(u * u - d * d / 4), nx = -dy / d, ny = dx / d;
    if (nx * px + ny * py < 0) { nx = -nx; ny = -ny; }
    J.x = (x0 + x1) / 2 + nx * h; J.y = (y0 + y1) / 2 + ny * h;
  }
  // w: half widths at the top, above the joint, below the joint, the end. k: how much of the limb to draw, for sleeves and trouser legs
  // join: it grows out of the shoulder, so no ink is drawn across the top and arm and body read as one
  function bones(ctx, x0, y0, xm, ym, x1, y1, w, T, k, join, deco) {
    var ax = xm - x0, ay = ym - y0, bx = x1 - xm, by = y1 - ym, a = Math.sqrt(ax * ax + ay * ay) || 1, b = Math.sqrt(bx * bx + by * by) || 1, e = 1;
    ax /= a; ay /= a; bx /= b; by /= b; var side = ax * by - ay * bx > 0 ? -1 : 1; // outside of the bend
    if (k < 0.5) { e = k * 2; xm = x0 + ax * a * e; ym = y0 + ay * a * e; } else { x1 = xm + bx * b * (k - 0.5) * 2; y1 = ym + by * b * (k - 0.5) * 2; b *= (k - 0.5) * 2; }
    var n1x = -ay * -side, n1y = ax * -side, n2x = -by * -side, n2y = bx * -side; // point to the outside
    ctx.beginPath(); ctx.moveTo(x0 - n1x * w[0], y0 - n1y * w[0]);
    ctx.quadraticCurveTo(x0 - ax * w[0] * 1.5, y0 - ay * w[0] * 1.5, x0 + n1x * w[0], y0 + n1y * w[0]);
    if (k < 0.5) { ctx.lineTo(xm + n1x * w[1], ym + n1y * w[1]); ctx.quadraticCurveTo(xm + ax * 1.2, ym + ay * 1.2, xm - n1x * w[1], ym - n1y * w[1]); }
    else {
      ctx.quadraticCurveTo(x0 + ax * a * 0.5 + n1x * w[0], y0 + ay * a * 0.5 + n1y * w[0], xm + n1x * w[1] - ax, ym + n1y * w[1] - ay);
      ctx.lineTo(xm + (n1x + n2x) * w[1] * 0.62, ym + (n1y + n2y) * w[1] * 0.62); // the bony point
      ctx.quadraticCurveTo(xm + bx * b * 0.35 + n2x * w[2] * 1.15, ym + by * b * 0.35 + n2y * w[2] * 1.15, x1 + n2x * w[3], y1 + n2y * w[3]);
      ctx.lineTo(x1 - n2x * w[3], y1 - n2y * w[3]);
      ctx.quadraticCurveTo(xm + bx * b * 0.4 - n2x * w[2] * 1.3, ym + by * b * 0.4 - n2y * w[2] * 1.3, xm - (n1x + n2x) * w[1] * 0.42, ym - (n1y + n2y) * w[1] * 0.42);
    }
    ctx.closePath(); ctx.lineWidth = 3.4 * K; ctx.strokeStyle = OUT; if (!join) ctx.stroke(); ctx.fillStyle = T.b; ctx.fill(); ctx.save(); ctx.clip(); if (deco) deco(); // shadow runs down the back of the limb
    ctx.beginPath(); ctx.moveTo(x0 - w[0] * 0.75, y0 - 3); ctx.lineTo(xm - w[1] * 0.75, ym); if (k >= 0.5) ctx.lineTo(x1 - w[3] * 0.75, y1 + 1); ctx.lineWidth = w[0] * 1.05; ctx.strokeStyle = deco ? 'rgba(24,14,40,.34)' : T.d; ctx.lineJoin = 'miter'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x0 + w[0] * 0.8, y0 - 1); ctx.lineTo(xm + w[1] * 0.86, ym); if (k >= 0.5) ctx.lineTo(x1 + w[3] * 0.86, y1 - 1); ctx.lineWidth = 1; ctx.strokeStyle = T.l; ctx.stroke(); // rim light
    ctx.restore();
    if (join) {
      var o = y1 < y0 ? 0.1 : 0.42, w1 = w[1], ix = x0 - n1x * w[0], iy = y0 - n1y * w[0], jx = k < 0.5 ? xm - n1x * w1 : xm - (n1x + n2x) * w1 * 0.42, jy = k < 0.5 ? ym - n1y * w1 : ym - (n1y + n2y) * w1 * 0.42; // the inside line stops short: that is the armpit
      var px = x0 + n1x * w[0], py = y0 + n1y * w[0], cx = px + ax * a * 0.5, cy = py + ay * a * 0.5, qx = xm + n1x * w1 - (k < 0.5 ? 0 : ax), qy = ym + n1y * w1 - (k < 0.5 ? 0 : ay), u = 1 - o;
      ctx.beginPath(); ctx.moveTo(u * u * px + 2 * u * o * cx + o * o * qx, u * u * py + 2 * u * o * cy + o * o * qy); cx = u * cx + o * qx; cy = u * cy + o * qy;
      if (k < 0.5) { ctx.lineTo(xm + n1x * w1, ym + n1y * w1); ctx.quadraticCurveTo(xm + ax * 1.2, ym + ay * 1.2, jx, jy); }
      else {
        ctx.quadraticCurveTo(cx, cy, qx, qy); ctx.lineTo(xm + (n1x + n2x) * w1 * 0.62, ym + (n1y + n2y) * w1 * 0.62);
        ctx.quadraticCurveTo(xm + bx * b * 0.35 + n2x * w[2] * 1.15, ym + by * b * 0.35 + n2y * w[2] * 1.15, x1 + n2x * w[3], y1 + n2y * w[3]); ctx.lineTo(x1 - n2x * w[3], y1 - n2y * w[3]);
        ctx.quadraticCurveTo(xm + bx * b * 0.4 - n2x * w[2] * 1.3, ym + by * b * 0.4 - n2y * w[2] * 1.3, jx, jy);
      }
      ctx.lineTo(ix, iy); ctx.lineWidth = 1.7 * K; ctx.strokeStyle = OUT; ctx.stroke();
      // both ends fade out into the cloth: over the shoulder, and up from the armpit
      var gx = ix - ax * w[0] * 1.5 + n1x * w[0], gy = iy - ay * w[0] * 1.5 + n1y * w[0], v = o - 0.14; u = 1 - v; cx = px + ax * a * 0.5; cy = py + ay * a * 0.5;
      ctx.beginPath(); ctx.moveTo(ix, iy); ctx.quadraticCurveTo(ix * 0.7 + gx * 0.3, iy * 0.7 + gy * 0.3, ix * 0.49 + gx * 0.42 + px * 0.09, iy * 0.49 + gy * 0.42 + py * 0.09);
      if (v > 0) { ctx.moveTo(u * u * px + 2 * u * v * cx + v * v * qx, u * u * py + 2 * u * v * cy + v * v * qy); u = 1 - o; ctx.lineTo(u * u * px + 2 * u * o * cx + o * o * qx, u * u * py + 2 * u * o * cy + o * o * qy); }
      ctx.lineWidth = 0.9 * K; ctx.stroke();
    }
    B.x = xm; B.y = ym; B.ex = x1; B.ey = y1; B.nx = n2x; B.ny = n2y; B.bx = bx; B.by = by; B.ax = ax; B.ay = ay; B.mx = n1x; B.my = n1y;
  }
  var B = {};
  var GRIP = [2.4, -1.6, 4.4, 0.4, 2.9, 3, 0, 4.4, -2.6, 2.9, -3.8, 0, -1.9, -1.6];
  // open outlines, wrist to wrist. NEAR: thumb curls forward with a gap. INNER: far hand, thumb across the palm. BACK: seen from behind, knuckles and four fingers
  var NEAR = [-1.8, -1.4, -3.3, 0.6, -3.5, 2.8, -3.9, 4.8, -3.3, 6.4, -2.9, 7.7, -1.9, 7.3, -1.4, 8.6, -0.5, 8, 0.1, 9, 1, 8.2, 1.9, 8.8, 2.4, 7.5, 2.8, 6, 2, 4.7, 2.2, 3.7, 2.9, 4.1, 3.1, 4.6, 3, 5.4, 3.7, 6.6, 4.5, 5.4, 5, 3.4, 3.8, 1.6, 2.9, 0.4, 1.8, -1.4];
  var INNER = [-1.7, -1.4, -2.7, 0.8, -2.7, 2.6, -3.3, 4.4, -2.7, 5.8, -2.2, 7, -1.3, 6.5, -0.9, 7.9, 0.1, 7.4, 0.8, 8.4, 1.7, 7.5, 2.9, 7.7, 3.1, 5.8, 3.6, 3.4, 3, 1.4, 2.6, 0, 1.7, -1.4];
  var BACK = [-1.8, -1.4, -2.9, 0.8, -3.1, 2.8, -3.9, 4.6, -3.7, 6, -3.2, 7.3, -2.3, 6.5, -2, 8.3, -0.8, 7.6, 0, 9, 1.1, 7.9, 2.3, 8.6, 2.8, 7, 3.7, 5.4, 3.4, 4, 4.7, 4, 4.5, 2.6, 3.6, 0.8, 1.8, -1.4];
  function hand(ctx, x, y, ang, S, z, grip, L, sx) {
    var v = grip ? 0 : P.back ? 3 : sx < 0 ? 1 : 2, k;
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang - PI / 2); k = form(L).hand; if (k) ctx.scale(k, k); if (v === 3 && sx < 0) ctx.scale(-0.88, 1);
    bake(ctx, L, ['hand', S.b, z, v].join(), -6, -5, 14, 18, function (g) { if (P.mon) paw(g, L, S, v); else fist(g, S, z, v); }); ctx.restore();
  }
  function fist(ctx, S, z, v) {
    var a = [GRIP, NEAR, INNER, BACK][v], i, q, soft = mixTone(S.b, S.d, 0.6).b;
    curve(ctx, a); ctx.fillStyle = S.b; ctx.fill(); ctx.save(); ctx.clip();
    if (v === 1) shape(ctx, [-5, -2, -1.6, -1, -2, 3, -2.2, 6, -1.4, 9, -5, 9, -5, -2], S.d);
    else if (v === 2) { shape(ctx, [-5, 3.4, -1, 5, 0.4, 5.8, 2.4, 5.6, 4, 9, -5, 10, -5, 3.4], S.d); shape(ctx, [-3, -2, -1, 0, -1, 3, -2, 4, -4, 4, -4, 0, -3, -2], soft); }
    else if (v === 3) { shape(ctx, [-5, -2, -1.9, 0, -2, 3.4, -2.6, 6, -2.2, 9, -5, 9, -5, -2], S.d); shape(ctx, [0.6, 1, 2.4, 0.6, 3, 2.6, 2, 3, 0.6, 1], mixTone(S.b, S.l, 0.6).b); }
    ctx.restore(); ink(ctx, a, 1.6);
    if (!v) { ink(ctx, [0.3, -0.8, 2.1, -1.2, 3.4, -0.5], 0.9); ink(ctx, [0.1, 0.8, 2.1, 0.6, 3.6, 1], 0.9); ink(ctx, [0, 2.2, 1.6, 2.3, 2.7, 2.5], 0.9); return; }
    if (v === 2) { // fingers curl in, the thumb lies over them
      ink(ctx, [-1.3, 6.5, -1.3, 5.6, -1, 5.2], 1); ink(ctx, [0.1, 7.4, 0.1, 6.4, 0.3, 5.9], 1); ink(ctx, [1.7, 7.5, 1.8, 6, 1.5, 4.8], 1);
      shape(ctx, [-0.6, 1.2, -1.2, 3, -0.7, 4.8, -0.2, 6, 0.7, 5.1, 1.5, 3.8, 1.3, 1.6], S.b); ink(ctx, [-0.8, 1.6, -1.2, 3, -0.7, 4.8, -0.2, 6, 0.7, 5.1, 1.5, 3.8, 1.3, 1.8], 1);
      if (z) el(ctx, 0, 5, 0.5, 0.4, '#33291d'); return;
    }
    q = v === 1 ? [-1.9, 7.3, -2, 5.6, -0.5, 8, -0.5, 5.4, 1, 8.2, 0.9, 5.6] : [-2.3, 6.5, -2, 4.6, -0.8, 7.6, -0.6, 4.6, 1.1, 7.9, 1, 4.6];
    for (i = 0; i < 12; i += 4) ink(ctx, [q[i], q[i + 1], (q[i] + q[i + 2]) / 2 - 0.15, (q[i + 1] + q[i + 3]) / 2, q[i + 2], q[i + 3]], 1); // gaps between the fingers
    q = v === 1 ? [-2.7, 4.6, -1.2, 4.3, 0.2, 4.3, 1.5, 4.5] : [-2.7, 3.7, -1.3, 3.5, 0.2, 3.5, 1.8, 3.7];
    for (i = 0; i < 8; i += 2) ink(ctx, [q[i] - 0.35, q[i + 1], q[i], q[i + 1] - 0.5, q[i] + 0.35, q[i + 1]], 0.5, S.d); // knuckles
    if (!z) return;
    q = v === 1 ? [-2.7, 6.9, -1.2, 7.7, 0.3, 8.1, 1.7, 7.7] : [-3.1, 6.2, -1.6, 7.3, 0.1, 7.9, 1.9, 7.5];
    for (i = 0; i < 8; i += 2) el(ctx, q[i], q[i + 1], 0.42, 0.5, '#33291d'); // dirty nails
  }
  // which shoe goes with which outfit; anything not listed wears sneakers
  var SHOES2 = { flannel: 'work', vest: 'work', overalls: 'work', turnout: 'boot', camo: 'boot', goth: 'boot', police: 'boot', jacket: 'boot', bare: 'boot', pirate: 'boot', lucha: 'boot', viking: 'boot', stunt: 'boot', commando: 'boot', suit: 'two', trench: 'two', sweatervest: 'two', varsity: 'two', shirttie: 'smart', chef: 'smart', blouse: 'smart', sequin: 'smart', cardigan: 'smart', dress: 'smart', labcoat: 'smart', tux: 'smart', clown: 'clown', shawl: 'slipper', crop: 'sandal' };
  var FORMAL = { suit: 1, shirttie: 1, police: 1, sweatervest: 1, chef: 1, blouse: 1, sequin: 1, cardigan: 1, dress: 1, tux: 1, labcoat: 1, trench: 1, goth: 1, scrubs: 1, tank: 1, jersey: 1, turnout: 1, pirate: 1, lucha: 1, stunt: 1, commando: 1, viking: 1, bare: 1, clown: 1, dracula: 1, witch: 1, wizard: 1, frank: 1 }; // trousers without jeans stitching
  function shoeKind(L) {
    var st = L.shirtStyle; if (own(FEET, st)) return FEET[st]; if (st === 'bare' && L.type === 'sumo') return 'foot'; if (st === 'cardigan' && L.body === 'old') return 'slipper'; if (st === 'hawaii' && L.shorts) return 'sandal';
    if (L.lash && (st === 'dress' || st === 'sequin' || ((L.skirt || st === 'suit') && FORMAL[st] === 1))) return 'heels';
    return SHOES2.hasOwnProperty(st) ? SHOES2[st] : 'sneaker';
  }
  function shoe(ctx, x, y, T, f, L, S, k) {
    ctx.save(); ctx.translate(x, y); if (P.toe) { ctx.translate(0, -5); ctx.rotate(P.toe); ctx.translate(0, 5); } ctx.transform(0.88, f > 0 ? 0.2 : -0.16, 0, 1.06, 0, f > 0 ? -0.5 : 0.3); bake(ctx, L, 'shoe' + T.b + S.b, -6, -13, 22, 16, function (g) { if (k === 'work') boot(g, T); else footwear(g, k, T, S, L); }); ctx.restore();
  }
  function footwear(ctx, k, T, S, L) {
    var i, dk = mixTone(T.d, OUT, 0.45).b, shine = mixTone(T.b, '#e8f6ff', 0.6).b; if (k === 'curl' || k === 'claws' || k === 'slab') { monShoe(ctx, k, T, S, L, dk, shine); return; }
    if (k === 'boot') { // tall, laced, round toe
      ctx.save(); ctx.scale(1, 0.9);
      shape(ctx, [-3.6, -1, -4.2, -5, -3.7, -10.4, 0, -11.6, 3.5, -10.4, 3.4, -8, 3.8, -6.6, 6, -7.4, 8.6, -6, 11, -4.6, 10.6, -1.2, 3, 0, -3.6, -1], T.b, 1.7);
      shape(ctx, [-3.6, -1, -3.8, -5, -3.6, -10.4, -2, -10.8, -1, -10.6, -1.6, -6, 0.4, -4, 4, -2.4, 10.4, -2.4, 10.4, -1.4, 3, -0.2, -3.6, -1], T.d); el(ctx, 7.8, -5, 1.8, 1, shine, 0, 0.5); ink(ctx, [2.7, -10, 2.8, -8, 3.2, -6.6], 0.8, T.l);
      hatch(ctx, [0.2, -9.6, 3, -8.6, 3, -9.8, 0.4, -8.2, 0.4, -7.8, 3.4, -6.9, 3.2, -8.2, 0.8, -6.4, 1.2, -6.2, 4.6, -5.6, 4, -6.8, 2, -4.8], 0.6, L.shirtStyle === 'lucha' || L.shirtStyle === 'stunt' || L.shirtStyle === 'bare' ? '#fffaf0' : dk); ink(ctx, [5.6, -7, 4.6, -4.6, 5.6, -2], 0.8);
      shape(ctx, [-3.9, -1.7, 3, -0.6, 10.8, -1.8, 11.4, -0.2, 10.4, 0.6, 4, 1.6, 0, 0.8, -0.4, 1.4, -3.9, 1, -4.4, -0.4, -3.9, -1.7], dk, 1.3); hatch(ctx, [-3, 0.2, -3, 1, -1.8, 0.3, -1.8, 1.1, 2.4, 0.3, 2.4, 1.1, 4, 0.4, 4, 1.2, 5.6, 0.3, 5.6, 1.1, 7.2, 0.1, 7.2, 0.9, 8.8, -0.1, 8.8, 0.7], 0.5, OUT);
      shape(ctx, [-4, -10.6, 0, -9.6, 3.8, -10.6, 4, -11.8, 3.6, -12.2, 0, -11.4, -3.8, -12.2, -4.2, -11.4, -4, -10.6], L.shirtStyle === 'viking' ? '#cdb592' : mixTone(T.b, T.l, 0.5).b, 1.1); if (L.shirtStyle === 'viking') hatch(ctx, [-3.4, -11, -4.4, -8.8, -1.8, -10.6, -2, -8.4, 0, -10.4, 0.2, -8.2, 1.8, -10.6, 2.4, -8.4], 1, '#cdb592');
      if (L.shirtStyle === 'pirate') { poly(ctx, [4.4, -7.4, 7.2, -6.8, 6.8, -3.6, 4, -4.2], '#ffd257', 1); poly(ctx, [5.2, -6.4, 6.4, -6, 6.2, -4.6, 5, -5], dk); }
      ctx.restore(); return;
    }
    if (k === 'heels' || k === 'sandal' || k === 'foot') {
      var up = k === 'heels' ? 1.4 : 0; // the bare foot
      shape(ctx, [-2.4, -7.4, -3.4, -4, -3.2 + up * 0.3, -1 - up, 0, -0.2 - up * 0.4, 4, 0.2, 8.6, 0.6, 9.6, -1, 9.2, -2.8, 6, -3.4, 3.6, -4.2, 2.4, -7.4], S.b, 1.5);
      shape(ctx, [-2.4, -7.4, -3.4, -4, -3.2, -1 - up, 0, -0.6, 4, -0.2, 1, -2, -0.6, -3.4, -1.2, -5, -1, -7.4], S.d);
      if (k === 'heels') {
        shape(ctx, [-3.6, -4.6, -4.2, -2.4, -3.4, -1.4, -3.6, 0, -3.2, 0.9, -2.6, 1.1, -2.2, 0.9, -2, -0.6, -1.4, -1.2, 2, 0.2, 5, 0.8, 9, 1, 10.4, 0, 9.6, -2, 7.4, -2.6, 6, -0.8, 3, -1, -0.6, -1.4, -2, -4, -3.6, -4.6], T.b, 1.3);
        el(ctx, 8.2, -0.9, 1.4, 0.6, shine, 0, 0.2); return;
      }
      for (i = 0; i < 3; i++) ink(ctx, [9.2 - i * 1.3, -1.4 + i * 0.3, 8.2 - i * 1.3, -1.6 + i * 0.2, 7.8 - i * 1.3, -2.2], 0.8); // toes
      if (k === 'foot') return;
      shape(ctx, [-3.8, -0.8, 3, 0.4, 9.8, 0, 10.2, 1.2, 9, 1.4, 3, 1.6, -3.4, 0.8, -4.2, 0.2, -3.8, -0.8], dk, 1.1);
      shape(ctx, [3.4, -4.3, 4.6, -4.2, 5.4, -3.6, 6.4, -1.6, 6.2, 0.4, 5, 0.4, 4, 0.3, 4.4, -2, 3.4, -4.3], T.b, 1); shape(ctx, [-3.2, -4.8, 0, -3.6, 3.2, -5, 3.6, -4, 3.4, -3.4, 0, -2, -3.4, -3.4, -3.5, -4, -3.2, -4.8], T.b, 1); return;
    }
    if (k === 'clown') {
      shape(ctx, [-3.4, -1, -4, -4, -2.8, -6.2, 0, -7, 2.4, -6, 5, -5, 7, -6.8, 10, -9, 14, -7, 15.4, -4, 14.4, -0.6, 6, 0.4, -3.4, -1], T.b, 1.6); shape(ctx, [-3.4, -1, -3.6, -4, 0, -3, 6, -2, 13, -2, 14.4, -2.4, 14, -0.8, 6, 0.2, -3.4, -1], T.d);
      shape(ctx, [-3.6, -1.4, 5, 0, 14.4, -1.2, 14.8, 0.2, 13.6, 0.8, 5, 1.4, -3.6, 0.8, -4, -0.4, -3.6, -1.4], '#fff6d8', 1.2); el(ctx, 11, -6, 2, 1.1, shine, 0, 0.2); poly(ctx, [3.6, -5.4, 1.4, -7, 1.6, -4.2], '#ffd257', 1); poly(ctx, [3.6, -5.4, 6, -7.2, 6, -4.4], '#ffd257', 1); return;
    }
    if (k === 'slipper') {
      shape(ctx, [-3.4, -1, -3.8, -3.4, -2.8, -4.4, 0, -3.6, 2.6, -4.8, 5, -6.6, 8, -5.4, 10.4, -3.4, 9.2, -0.6, 3, 0.2, -3.4, -1], T.b, 1.5); shape(ctx, [-3.4, -1, -3, -2.6, 2, -2, 6, -1.6, 9.4, -1.6, 9, -0.4, 3, 0, -3.4, -1], T.d); shape(ctx, [-3.5, -1, 3, 0.2, 9.4, -1, 9.8, 0.4, 3, 1.4, 0, 0.8, -3.6, 0.6, -4, -0.2, -3.5, -1], '#e6d6b8', 1.1);
      for (i = 0; i < 4; i++) el(ctx, 2.4 + i * 1.1, -4.8 - sin(i) * 0.8, 1.2, 1.1, '#fbf3e2', 0.8); return;
    }
    if (k === 'smart' || k === 'two') { // two: pale body, dark toe and heel
      var pale = k === 'two' ? tone('#cdbda6') : T;
      shape(ctx, [-3.4, -1.2, -4, -4, -3, -6.4, 0, -5.6, 2.6, -6.4, 4.4, -5.2, 7, -5.4, 10.8, -4.4, 11, -1.2, 4, 0, -3.4, -1.2], pale.b, 1.6); shape(ctx, [-3.4, -1.2, -3, -3.6, 1, -2.6, 6, -2.2, 10.6, -2.2, 10.4, -0.9, 4, -0.2, -3.4, -1.2], pale.d);
      if (k === 'two') { shape(ctx, [6, -5.4, 10.8, -4.6, 11, -1.4, 8, -0.4, 5, -0.4, 6.4, -2.6, 6, -5.4], T.b, 1.1); shape(ctx, [-3.6, -5.4, -1.2, -4, -1.6, -1, -3.4, -1.2, -3.6, -5.4], T.b, 1); }
      shape(ctx, [-3.7, -1.5, 3, -0.4, 11, -1.4, 11.3, -0.1, 4, 0.8, -0.4, 0.2, -0.6, 1.1, -3.8, 0.9, -4, -0.4, -3.7, -1.5], '#1d1716', 1.1); el(ctx, 8.4, -3.7, 1.7, 0.8, k === 'two' ? mixTone(T.b, '#e8f6ff', 0.6).b : shine, 0, 0.3); if (k !== 'two') ink(ctx, [6, -5.2, 5, -3.4, 5.8, -1], 0.8); ink(ctx, [0.6, -5.8, 2.6, -4, 4.8, -5], 0.8); hatch(ctx, [2, -5.8, 3.4, -4.9, 2.8, -6.1, 4.2, -5.1], 0.55, k === 'two' ? '#4a3d33' : '#e9dfc4'); return;
    }
    shape(ctx, [-3.4, -1.6, -4.1, -4.4, -3.2, -6.4, 0, -5.6, 2.2, -7, 4, -5.8, 6.4, -5.6, 10.6, -4.8, 10.4, -1.6, 3, -0.8, -3.4, -1.6], T.b, 1.6); // sneaker
    shape(ctx, [-3.4, -1.6, -3, -3.8, 1, -3, 5, -2.6, 9, -2.4, 10, -2, 3, -1, -3.4, -1.6], T.d); shape(ctx, [7.2, -5.2, 10.8, -4.6, 10.4, -1.6, 7.4, -1.2, 5.8, -1.4, 6.2, -3.4, 7.2, -5.2], '#f6f2e6', 1.1);
    shape(ctx, [-3.8, -2, 3, -1, 10.6, -2, 11.2, -0.4, 10, 0.5, 3, 1.5, -3.6, 0.9, -4.5, -0.6, -3.8, -2], '#f6f2e6', 1.2); ink(ctx, [-3.8, -0.4, 3, 0.6, 10.4, -0.5], 0.7, T.b); shape(ctx, [-1.6, -2, -0.2, -3.4, 1.4, -5, 2.6, -4.6, 2.6, -4.4, 1.6, -2.8, 0.6, -1.7, -1.6, -2], T.l); hatch(ctx, [1.8, -6.6, 3.6, -5.4, 2.8, -6.2, 4.8, -5, 4, -5.8, 5.8, -4.7, 3.4, -6.5, 2.4, -5.2, 4.9, -5.8, 3.7, -4.6], 0.6, '#ffffff'); ink(ctx, [-3.6, -5, -2.4, -4.4, -2, -6], 0.7); shape(ctx, [-4, -4.6, -3.2, -6.8, -2.2, -6.6, -2, -5, -2.6, -4, -4, -4.6], '#f6f2e6', 0.8);
  }
  function boot(ctx, T) {
    shape(ctx, [-3.4, -1.2, -4, -4, -2.8, -6.2, 0, -7, 2.4, -6, 4, -5.6, 5.8, -5.7, 9.7, -5.6, 9.7, -1.4, 3, 0, -3.4, -1.2], T.b, 1.6);
    shape(ctx, [-3.5, -1.5, 3, -0.3, 9.5, -1.4, 9.9, 0, 9.2, 0.3, 4, 1, -0.4, 0.5, -0.6, 0.9, -3.6, 0.6, -3.8, -0.6, -3.5, -1.5], mixTone(T.d, OUT, 0.45).b, 1.2); // sole and heel
    ink(ctx, [5.4, -5.6, 4.6, -3.4, 5.4, -1.2], 0.9); ink(ctx, [2.2, -5.6, 3.2, -4.8, 4, -5], 0.9); shape(ctx, [-3.4, -2.6, 0, -1.6, 5, -1.4, 4.6, -2.4, 0, -2.6, -3.4, -4, -3.4, -2.6], T.d); hatch(ctx, [1.4, -6, 3, -5, 2.4, -5.4, 3.9, -4.4, 3.4, -4.8, 4.9, -3.9, 2.8, -6, 2, -4.8, 3.9, -5.2, 3.1, -4.2], 0.5, '#e9dfc4');  stitch(ctx, [-3.2, -1.9, 2, -0.9, 5.4, -1.3], T.l); hatch(ctx, [-2.6, 0.2, -2.6, 0.7, -1.6, 0.2, -1.6, 0.7, 2, 0.1, 2, 0.8, 3.4, 0.2, 3.4, 0.9, 4.8, 0.1, 4.8, 0.8, 6.2, 0, 6.2, 0.6, 7.6, -0.2, 7.6, 0.4], 0.45, OUT); ink(ctx, [-3.6, -4.6, -2, -4.2, -1.6, -5.6], 0.7); el(ctx, 7.4, -4.3, 1.2, 0.7, T.l, 0, 0.2);
  }
  var LEGW = [3.1, 2.5, 2.3, 1.7], PANTW = [3.7, 3.4, 3.3, 3.2], ARMW = [3, 2.4, 2.6, 1.75], SLEEVEW = [3.2, 2.85, 2.9, 2.6], TEEW = [3.3, 3.4, 3.4, 3.4];
  var KNEES = [0, 0, 0, 0]; // where human() left the near and far knee: skirts hang over them
  var COATS = { dracula: 8.4, pumpkin: 9.6, pirate: 9.6, labcoat: 8.4, trench: 8.6, tux: 8 }; // how far a long coat hangs below the hips
  function hips(ctx, hy, L, under, z) { // one seat of trousers: its ink goes under the legs and its cloth over them, so only the outside line is left
    var F = form(L), st = L.shirtStyle, sumo = st === 'bare' && L.type === 'sumo'; if (L.skirt) { if (!under) skirt(ctx, hy, L, F, z); return; }
    var T = tone(L.pants), b = P.sit ? 3 : 6.6, a = [-7.2, hy - 3, -7.4, hy + 1, -7, hy + b - 1.4, -3.6, hy + b - 0.6, 0.2, hy + b, 3.8, hy + b - 0.6, 7, hy + b - 1.4, 7.4, hy + 1, 7.2, hy - 3];
    if (under && COATS.hasOwnProperty(st) && !P.back) coat(ctx, hy, L, F, z, true);
    ctx.save(); ctx.scale(F.hip, 1);
    if (under) { shape(ctx, a, null, 3.4); ctx.restore(); return; }
    shape(ctx, a, T.b); shape(ctx, [-7.2, hy - 3, 0, hy - 3, 7.2, hy - 3, 7.2, hy + 1, 7, hy + b - 2.6, 0, hy + b - 1, -7, hy + b - 2.6, -7.2, hy + 1, -7.2, hy - 3], T.d); // the shirt's shadow
    if (!P.sit) ink(ctx, [0.8, hy + 1, 1, hy + b - 2, 0.2, hy + b + 0.4], 1.1);
    if (sumo && !P.sit) { shape(ctx, [-2, hy, -1.6, hy + 4, -1.4, hy + 9, 1, hy + 10, 3.2, hy + 9, 3.6, hy + 4, 4, hy, 1, hy - 1, -2, hy], T.b, 1.4); ink(ctx, [0.6, hy + 1, 0.4, hy + 5, 0.6, hy + 8.4], 0.7); }
    ctx.restore();
    if (COATS.hasOwnProperty(st) && (P.back || st !== 'tux')) coat(ctx, hy, L, F, z, false);
  }
  var PIPING = { pirate: '#ffd257', dracula: '#d8243c', pumpkin: '#e8851e' };
  function coat(ctx, hy, L, F, z, lining) { // the part of a long coat below the waist
    var T = tone(L.shirt), w = 8.2 * F.hip, h = COATS[L.shirtStyle], tux = L.shirtStyle === 'tux', y = hy + h, sw = P.sit ? 0 : (P.lnx + 5) * 0.35, i, e = z || L.type === 'pumpkin' ? 1.6 : 0, a, gold = own(PIPING, L.shirtStyle);
    if (P.sit) { if (lining) return; a = [-w, hy - 4, -w - 2.4, hy, -w - 2, hy + 6, -w + 2, hy + 7.6 + e, -1, hy + 6 - e, -1, hy, 0, hy - 4]; shape(ctx, a, T.d, 1.6); return; }
    if (lining) { a = tux ? [-w, hy - 3, -w - 1, hy + 4, -w + 1.6, y + 1.6, -2, hy + 6, 0, hy - 3] : [-w - 0.6, hy - 3, -w - 3, hy + 4, -w - 2.4 + sw, y - 1, 0, y - 1.6, w + 2.4, y - 1, w + 2, hy + 2, w, hy - 3]; shape(ctx, a, P.mon ? tone(gold).d : mixTone(T.d, OUT, 0.5).b, 1.6); return; }
    if (P.back) {
      if (tux) { shape(ctx, [-w, hy - 4, -w - 0.6, hy + 3, -4.6, y + 1.4 - e, -1, hy + 6, 0.2, hy - 4], T.b, 1.6); shape(ctx, [w, hy - 4, w + 0.6, hy + 3, 5, y + 1.4 + e, 1.2, hy + 6, 0.2, hy - 4], T.b, 1.6); shape(ctx, [-w + 0.6, hy - 4, -w + 0.6, hy + 2, -5, y, -5.4, hy + 2, -4.6, hy - 4], T.d); return; }
      a = [-w, hy - 4, -w - 1.4, hy + 3, -w - 2.4 + sw, y - 0.6, -w * 0.5, y + 1.6 + e, 0, y + 0.6 - e, w * 0.5, y + 1.6 + e, w + 2 + sw, y - 0.6, w + 1.2, hy + 3, w, hy - 4]; shape(ctx, a, T.b, 1.7);
      ctx.save(); curve(ctx, a); ctx.clip(); shape(ctx, [-w - 4, hy - 4, -w * 0.4, hy - 4, -w * 0.6, hy + 4, -w * 0.3, y + 3, -w - 5, y + 3, -w - 6, hy, -w - 4, hy - 4], T.d); if (gold) ink(ctx, [-w - 3, y - 1.4, 0, y + 0.4, w + 3, y - 1.4], 1.2, gold); ink(ctx, [w + 0.4, hy - 3, w + 0.8, hy + 3, w + 1.4, y], 1.2, T.l); ctx.restore();
      ink(ctx, [0.6, hy - 1, 1, hy + 4, 0.2, y + 0.8], 1.2); ink(ctx, [-w * 0.55, y + 0.6, -w * 0.5, hy + 4, -w * 0.4, hy + 1], 0.8); ink(ctx, [w * 0.55, y + 0.6, w * 0.55, hy + 4, w * 0.45, hy + 1], 0.8); return;
    }
    a = [-w, hy - 4, -w - 1.6, hy + 2, -w - 3 + sw, y, -w * 0.5, y + 1.8 + e, -0.6 + sw * 0.6, y + 0.4 - e, 0.6, hy + 2, 0.4, hy - 4]; shape(ctx, a, T.b, 1.7); // near panel, then the far one
    ctx.save(); curve(ctx, a); ctx.clip(); shape(ctx, [-w - 4, hy - 4, -w * 0.4, hy - 4, -w * 0.7, hy + 3, -w * 0.6, y + 3, -w - 6, y + 3, -w - 6, hy, -w - 4, hy - 4], T.d); if (gold) { ink(ctx, [-w - 4, y - 1, -w * 0.5, y + 0.4, 0, y - 1.2], 1.2, gold); ink(ctx, [-0.4, hy - 4, -0.2, hy + 2, -1.6 + sw * 0.6, y], 1.2, gold); } ctx.restore(); ink(ctx, [-w * 0.45, y + 0.6, -w * 0.5, hy + 4, -w * 0.4, hy + 0.6], 0.9);
    a = [w * 0.62, hy - 4, w * 0.7, hy + 2, w * 0.9, y - 1.4 + e, w + 1.4, y - 0.6, w + 2.6, y - 1.6, w + 1.4, hy + 2, w, hy - 4]; shape(ctx, a, T.b, 1.7); ink(ctx, [w * 0.98, hy - 3, w + 0.6, hy + 2, w + 1.6, y - 1.8], 1, T.l); if (gold) ink(ctx, [w * 0.74, hy - 3, w * 0.8, hy + 2, w, y - 1.8], 0.9, gold);
  }
  function skirt(ctx, hy, L, F, z) {
    var T = tone(L.shirtStyle === 'dress' ? L.shirt : L.pants), w = 7.6 * F.hip, i, q, a, top = hy - 4, hem = [], n = (z = z || L.type === 'witch') ? 8 : 5, x0, y0, x1, y1, px, py;
    if (P.sit) { x0 = -w; y0 = hy + 4; x1 = Math.max(KNEES[0], KNEES[2]) + 2; y1 = Math.max(KNEES[1], KNEES[3]) + 4.4; }
    else { x0 = -w - 2.4 + Math.min(0, Math.min(P.lnx, P.lfx) + 4) * 0.55; x1 = w + 2.4 + Math.max(0, Math.max(P.lnx, P.lfx) - 4) * 0.55; y0 = y1 = hy + (L.hem || 7); }
    a = [-w, top, -w - 0.4, hy, x0, y0]; for (i = 1; i <= n; i++) { q = i / n; hem.push(x0 + (x1 - x0) * q, y0 + (y1 - y0) * q + (z && i < n ? (i % 2 ? 1.8 : -1.8) : 0)); px = x0 + (x1 - x0) * (q - 0.5 / n); py = y0 + (y1 - y0) * (q - 0.5 / n) + (z ? 0.4 : 1.8); a.push(px, py, hem[i * 2 - 2], hem[i * 2 - 1]); }
    if (P.sit) a.push(x1 + 2, y1 - 4, x1 - 1.4, y1 - 7.4, (w + x1) / 2, Math.min(hy - 2.6, y1 - 7), w, top); else a.push(w + 0.4, hy, w, top);
    shape(ctx, a, T.b, 1.7); ctx.save(); curve(ctx, a); ctx.clip();
    if (P.sit) shape(ctx, [x0 - 3, y0 - 5, (x0 + x1) / 2, (y0 + y1) / 2 - 3, x1 + 3, y1 - 2.6, x1, y1 + 6, x0 - 3, y0 + 6, x0 - 5, y0, x0 - 3, y0 - 5], T.d);
    else { shape(ctx, [x0 - 3, top, -w * 0.4, top, -w * 0.45, hy + 2, x0 * 0.4, y0 + 4, x0 - 3, y0 + 4, x0 - 5, hy, x0 - 3, top], T.d); shape(ctx, [-w, hy - 4, 0, hy - 4, w, hy - 4, w, hy, 0, hy + 1.6, -w, hy, -w, hy - 4], T.d); ink(ctx, [w - 0.6, hy, w + 0.4, hy + 3, x1 - 0.6, y1], 1.6, T.l); }
    if (P.mon) monHem(ctx, L, T, x0, y0, x1, y1, top); else if (L.shirtStyle === 'dress' && L.shirt2) ink(ctx, [x0, y0 - 1.4, (x0 + x1) / 2, (y0 + y1) / 2 + 0.6, x1, y1 - 1.4], 1.2, L.shirt2);
    ctx.restore();
    for (i = 1; i < n; i += z ? 2 : 1) ink(ctx, [hem[i * 2 - 2], hem[i * 2 - 1], hem[i * 2 - 2] * 0.92, hem[i * 2 - 1] - 3, hem[i * 2 - 2] * 0.8, hem[i * 2 - 1] - (i % 2 ? 5 : 7)], 0.9); // pleats
  }
  function leg(ctx, hx, hy, fx, fy, L, S, z, f) {
    P.toe = hx < 0 ? P.toeN : P.toeF; var pt = tone(L.pants), ax = fx - 0.5, ay = fy - 5, k, F = form(L), st = L.shirtStyle, bare = L.skirt || (st === 'bare' && L.type === 'sumo'), smart = FORMAL[st] === 1, sk = shoeKind(L), tall = sk === 'boot' || sk === 'curl' || sk === 'slab', torn = own(TORN, st);
    joint(hx, hy, ax, ay, P.sit ? 8.4 : 7.05, 1, P.sit ? (f > 0 ? -0.6 : -1) : 0); var kx = J.x, ky = J.y; k = hx < 0 ? 0 : 2; KNEES[k] = kx; KNEES[k + 1] = ky;
    if (!tall) shoe(ctx, fx, fy, tone(L.shoes), f, L, S, sk);
    if (st === 'skeleton') bonelimb(ctx, hx, hy, kx, ky, ax, ay + 1, S, 1); else if (L.shorts || z || bare || torn) bones(ctx, hx, hy, kx, ky, ax, ay + 1, F.leg, S, 1, false, P.mon && bare ? function () { stockings(ctx, L, hx, hy, kx, ky, ax, ay); } : null);
    if (st === 'werewolf') shag(ctx, B.x, B.y, ax, ay, S);
    if (bare) { ink(ctx, [B.x - 1.8, B.y + 0.8, B.x - 0.4, B.y + 1.8, B.x + 1, B.y + 0.9], 0.8); if (tall) shoe(ctx, fx, fy, tone(L.shoes), f, L, S, sk); return; }
    k = L.shorts ? 0.56 : torn || (z ? 0.86 : 1);
    bones(ctx, hx, hy, kx, ky, ax, ay + 1.6, F.pant, pt, k);
    ink(ctx, [hx + 1.4, hy + 1, (hx + B.x) / 2 + 1.8, (hy + B.y) / 2, B.x + 1.2, B.y - 1], 1, mixTone(pt.b, pt.l, 0.5).b);
    if (!smart) stitch(ctx, [hx - 1.2, hy + 1, (hx + B.x) / 2 - 0.8, (hy + B.y) / 2, B.x - 1, B.y], '#d9a04a');
    if (torn && k < 0.9) { ragged(ctx, pt, F.pant[2]); if (tall) shoe(ctx, fx, fy, tone(L.shoes), f, L, S, sk); return; }
    if (!L.shorts) {
      if (!smart) stitch(ctx, [B.x - 1, B.y, (B.x + B.ex) / 2 - 1.2, (B.y + B.ey) / 2, B.ex - 1.2, B.ey - 1.6], '#d9a04a'); ink(ctx, [B.x + 0.8, B.y + 2.6, B.x + 1.4, B.y + 3.6, B.ex + 1, B.ey - 2], 0.7, mixTone(pt.b, pt.l, 0.5).b);
      if (!P.sit) hatch(ctx, [hx - 2.4, hy + 3, hx - 0.8, hy + 4, hx - 2.4, hy + 4.4, hx - 1, hy + 5.2, B.x - 2.4, B.y + 3, B.x - 1, B.y + 3.8], 0.45, mixTone(pt.d, OUT, 0.4).b);
      ink(ctx, [B.x - 2.6, B.y - 0.8, B.x - 1.6, B.y + 0.2, B.x - 0.4, B.y + 0.1], 0.8); ink(ctx, [B.x - 2.5, B.y + 1, B.x - 1.8, B.y + 1.5, B.x - 1, B.y + 1.4], 0.7); // knee folds
      if (st === 'commando' && !P.sit) { poly(ctx, [B.x - 2.8, B.y - 4.4, B.x + 1.2, B.y - 4, B.x + 1, B.y - 0.4, B.x - 2.8, B.y - 0.8], mixTone(pt.b, pt.l, 0.35).b, 1); ink(ctx, [B.x - 2.8, B.y - 3, B.x - 0.8, B.y - 2.4, B.x + 1.2, B.y - 2.7], 0.8); }
      if (tall) { if (st === 'lucha' || st === 'stunt') ink(ctx, [hx + 1.4, hy + 1, B.x + 1.6, B.y - 2, B.x + 1.4, B.y + 1], 1.8, st === 'lucha' ? L.shirt2 || '#ffd257' : '#ffd257'); shoe(ctx, fx, fy, tone(L.shoes), f, L, S, sk); return; }
      if (z) { ink(ctx, [B.ex - 2.4, B.ey, B.ex - 1.6, B.ey - 2.4, B.ex - 0.8, B.ey, B.ex + 0.4, B.ey - 2, B.ex + 1.4, B.ey], 1); shape(ctx, [B.x - 0.8, B.y - 2.4, B.x + 0.4, B.y - 1.6, B.x + 2, B.y - 2, B.x + 1.4, B.y - 0.4, B.x + 1.6, B.y + 0.9, B.x, B.y + 0.2, B.x - 1, B.y + 0.6], S.b, 1); }
      else if (smart && sk !== 'two') ink(ctx, [B.ex - 2.6, B.ey - 1.4, B.ex, B.ey - 0.6, B.ex + 2.6, B.ey - 1.4], 0.8);
      else { shape(ctx, [B.ex - 2.9, B.ey - 1.9, B.ex, B.ey - 1.3, B.ex + 2.9, B.ey - 1.9, B.ex + 3, B.ey - 0.6, B.ex + 2.8, B.ey + 0.3, B.ex, B.ey + 0.8, B.ex - 2.8, B.ey + 0.3, B.ex - 3, B.ey - 0.6, B.ex - 2.9, B.ey - 1.9], mixTone(pt.b, pt.l, 0.55).b, 1.2); if (!smart) stitch(ctx, [B.ex - 2.4, B.ey - 0.2, B.ex, B.ey + 0.2, B.ex + 2.4, B.ey - 0.2], pt.d); } // turned-up hem
    } else if (tall) shoe(ctx, fx, fy, tone(L.shoes), f, L, S, sk);
  }
  function arm(ctx, sx, sy, hx, hy, bend, L, S, z, c, t, item, itemA) {
    var sl = tone(SLEEVEC.hasOwnProperty(L.shirtStyle) ? SLEEVEC[L.shirtStyle] || L.shirt2 || '#f4efe2' : L.shirt);
    joint(sx, sy, hx, hy, 8.9, sx < 0 ? -0.6 : 0.6, 1); var ex = J.x, ey = J.y, F = form(L), st = L.shirtStyle, sv = sleeveOf(L), long = sv === 'long', k = long ? own(SHORTCUT, st) || (z ? 0.8 : 0.96) : 0.33, skin = !long || z || k < 0.9;
    if (item === 'pan' || item === 'spatula' || item === 'bat' || item === 'mop' || item === 'launcher' || item === 'clip') held(ctx, item, hx, hy, itemA, t, null);
    if (st === 'skeleton') bonelimb(ctx, sx, sy, ex, ey, hx, hy, S, 0.92); else if (skin) bones(ctx, sx, sy, ex, ey, hx, hy, F.arm, S, 1, !P.behind);
    if (st === 'werewolf') shag(ctx, B.x, B.y, hx, hy, S);
    if (st === 'bare' && L.type === 'boxer') glove(ctx, hx, hy, Math.atan2(hy - ey, hx - ex)); else hand(ctx, hx, hy, Math.atan2(hy - ey, hx - ex), S, z, !!item && item !== 'claw' && item !== 'tray', L, sx);
    if (skin && st !== 'skeleton') { ink(ctx, [B.x + B.nx * 0.9 - B.bx, B.y + B.ny * 0.9 - B.by, B.x + B.nx * 0.3, B.y + B.ny * 0.3, B.x + B.nx * 1.1 + B.bx * 1.1, B.y + B.ny * 1.1 + B.by * 1.1], 0.9); ink(ctx, [B.x - B.nx * 1.3, B.y - B.ny * 1.3, B.x - B.nx * 0.4, B.y - B.ny * 0.4 + 0.3, B.x, B.y + 0.5], 0.8); } // elbow bone and crease
    if (st === 'skeleton') monCuff(ctx, L, sl, hx, hy); else if (sv === 'none') bareArm(ctx, L, st, S, hx, hy);
    else {
      bones(ctx, sx, sy, ex, ey, hx, hy, long ? F.long : F.tee, sl, k, !P.behind, PRINTS[st] === 1 ? function () { ctx.save(); ctx.translate(sx, sy); ctx.rotate(Math.atan2(hy - sy, hx - sx) - PI / 2); bake(ctx, L, 'cloth' + sl.b, -8, -7, 16, 32, function (g) { g.translate(-sx, -sy); print(g, L, st, sl, sx); }); ctx.restore(); } : null);
      if (long) {
        ink(ctx, [B.x - B.mx * 1.7 - B.ax * 1.6, B.y - B.my * 1.7 - B.ay * 1.6, B.x - B.mx * 0.9 - B.ax * 0.7, B.y - B.my * 0.9 - B.ay * 0.7, B.x - B.mx * 0.1 - B.ax * 0.8, B.y - B.my * 0.1 - B.ay * 0.8], 0.8); // elbow folds
        ink(ctx, [B.x - B.nx * 1.6 + B.bx * 0.4, B.y - B.ny * 1.6 + B.by * 0.4, B.x - B.nx * 0.8 + B.bx * 0.3, B.y - B.ny * 0.8 + B.by * 0.3, B.x + B.nx * 0.2 + B.bx * 0.9, B.y + B.ny * 0.2 + B.by * 0.9], 0.8);
        if (z) shape(ctx, [B.ex - B.nx * 2.1, B.ey - B.ny * 2.1, B.ex + B.bx * 1.6, B.ey + B.by * 1.6, B.ex - B.nx * 0.6, B.ey - B.ny * 0.6, B.ex + B.bx * 2, B.ey + B.by * 2, B.ex + B.nx * 0.8, B.ey + B.ny * 0.8, B.ex + B.bx + B.nx, B.ey + B.by + B.ny, B.ex + B.nx * 2.1, B.ey + B.ny * 2.1], sl.b, 1);
        else ink(ctx, [B.ex - B.nx * 2 - B.bx * 2, B.ey - B.ny * 2 - B.by * 2, B.ex - B.bx * 1.4, B.ey - B.by * 1.4, B.ex + B.nx * 2 - B.bx * 2, B.ey + B.ny * 2 - B.by * 2], 1); // cuff
      } else ink(ctx, [B.x - B.mx * 2.6 - B.ax, B.y - B.my * 2.6 - B.ay, B.x + B.ax * 0.2, B.y + B.ay * 0.2, B.x + B.mx * 2.6 - B.ax, B.y + B.my * 2.6 - B.ay], 0.8);
      if (P.mon) monCuff(ctx, L, sl, hx, hy); else cuffs(ctx, L, st, sl, long, z);
    }
    if (z && item === 'claw') { line(ctx, hx + 2, hy - 3, hx + 6, hy - 6, '#fff8dc', 1.4); line(ctx, hx + 4, hy, hx + 8, hy - 1, '#fff8dc', 1.4); line(ctx, hx + 3, hy + 2, hx + 7, hy + 4, '#fff8dc', 1.4); }
    if (item === 'tray' || item === 'fork' || item === 'cloth') held(ctx, item, hx, hy, itemA, t, c.carry);
  }

  var SLEEVEC = { vest: '#4b4f73', overalls: 0, varsity: 0, clown: 0, stunt: 0, shirttie: '#f6f2e6', sweatervest: '#f6f2e6' }; // sleeves in another colour than the body, 0: shirt2
  var SLEEVELESS = { tank: 1, bare: 1, crop: 1, lucha: 1, viking: 1, commando: 1 }, LONGS = { jacket: 1, turnout: 1, suit: 1, hoodie: 1, varsity: 1, cardigan: 1, chef: 1, goth: 1, clown: 1, pirate: 1, labcoat: 1, tux: 1, stunt: 1, trench: 1 };
  var FOLDED = { jacket: 1, pirate: 1, trench: 1 }; // wide turned-back cuffs
  function sleeveOf(L) { var st = L.shirtStyle; return SLEEVELESS[st] === 1 ? 'none' : LONGS[st] === 1 ? 'long' : L.sleeve; }
  function band(ctx, x, y, dx, dy, w, h, col) { // a strip across a limb that runs along (dx, dy)
    var nx = -dy * w, ny = dx * w; dx *= h; dy *= h; poly(ctx, [x + nx, y + ny, x - nx, y - ny, x - nx - dx, y - ny - dy, x + nx - dx, y + ny - dy], col, 1);
  }
  function bareArm(ctx, L, st, S, hx, hy) { // muscle lines, wrist wraps and arm bands, on the last arm drawn by bones()
    var nx = B.nx, ny = B.ny, U = L.shirt2 || '#f4efe2', w = form(L).arm[3] + 0.5;
    if (form(L) === FORMS.strong) { ink(ctx, [B.x - B.ax * 6 - B.mx * 2.6, B.y - B.ay * 6 - B.my * 2.6, B.x - B.ax * 4 - B.mx * 0.6, B.y - B.ay * 4 - B.my * 0.6, B.x - B.ax * 1.6 - B.mx * 1.4, B.y - B.ay * 1.6 - B.my * 1.4], 0.9); el(ctx, B.x - B.ax * 5 + 1.6, B.y - B.ay * 5, 0.9, 1.7, S.l); }
    if (P.behind) return;
    if (st === 'tank' || st === 'crop') band(ctx, hx - B.bx * 1.2, hy - B.by * 1.2, B.bx, B.by, w, 2.2, U);
    else if (st === 'lucha') { band(ctx, hx - B.bx, hy - B.by, B.bx, B.by, w + 0.2, 4.4, L.shirt); hatch(ctx, [hx - B.bx * 2 - nx * 1.6, hy - B.by * 2 - ny * 1.6, hx - B.bx * 3.4 + nx * 1.6, hy - B.by * 3.4 + ny * 1.6, hx - B.bx * 2 + nx * 1.6, hy - B.by * 2 + ny * 1.6, hx - B.bx * 3.4 - nx * 1.6, hy - B.by * 3.4 - ny * 1.6], 0.6, '#fffaf0'); }
    else if (st === 'viking') for (var i = 0; i < 3; i++) band(ctx, hx - B.bx * (1 + i * 1.7), hy - B.by * (1 + i * 1.7), B.bx, B.by, w + 0.3, 1.5, i % 2 ? '#a8794a' : '#7a5230');
    else if (st === 'commando') band(ctx, hx - B.bx * 1.2, hy - B.by * 1.2, B.bx, B.by, w, 1.8, '#2c2a26');
  }
  function cuffs(ctx, L, st, sl, long, z) {
    var U = L.shirt2 || '#f4efe2', w = form(L).long[3] + 0.25, x = long ? B.ex : B.x, y = long ? B.ey : B.y, dx = long ? B.bx : B.ax, dy = long ? B.by : B.ay, big = form(L).tee[1] + 0.2;
    if (!long) { if (st === 'jersey' || st === 'sweatervest') band(ctx, x - dx * 0.4, y - dy * 0.4, dx, dy, big, 1.5, st === 'jersey' ? U : sl.b); else if (st !== 'flannel') band(ctx, x + dx * 0.4, y + dy * 0.4, dx, dy, big, 1.6, mixTone(sl.b, sl.l, 0.4).b); if (st === 'police' && !P.behind) shape(ctx, [x - dx * 6 - 1.6, y - dy * 6, x - dx * 6, y - dy * 6 - 1.4, x - dx * 6 + 1.6, y - dy * 6, x - dx * 3.6 + 1.4, y - dy * 3.6, x - dx * 3, y - dy * 3 + 0.4, x - dx * 3.6 - 1.4, y - dy * 3.6, x - dx * 6 - 1.6, y - dy * 6], '#ffd257', 0.9); return; }
    if (FOLDED[st] === 1) { band(ctx, x - dx * 0.4, y - dy * 0.4, dx, dy, w + 1, 3.8, mixTone(sl.b, sl.l, 0.3).b); band(ctx, x - dx * 3.8, y - dy * 3.8, dx, dy, w + 1, 0.7, st === 'pirate' ? '#ffd257' : sl.d); el(ctx, x - dx * 2.2 + 0.6, y - dy * 2.2, 0.8, 0.8, st === 'trench' ? '#3a2a1c' : '#ffd257', 0.8); return; }
    if (st === 'turnout') { band(ctx, x - dx * 2, y - dy * 2, dx, dy, w + 0.3, 2.4, '#e6ff5a'); return; }
    if (st === 'stunt') { band(ctx, x, y, dx, dy, w, 2.2, L.shirt); return; }
    if (z) return;
    if (st === 'suit' || st === 'tux') { band(ctx, x + dx * 1.2, y + dy * 1.2, dx, dy, w - 0.4, 1.7, '#fffaf0'); el(ctx, x - dx * 1.6 - 0.8, y - dy * 1.6, 0.5, 0.5, '#ffd257', 0.6); el(ctx, x - dx * 3.2 - 0.8, y - dy * 3.2, 0.5, 0.5, '#ffd257', 0.6); }
    else if (st === 'varsity' || st === 'hoodie' || st === 'cardigan') { band(ctx, x, y, dx, dy, w, 2.4, st === 'varsity' ? L.shirt : sl.d); if (st === 'varsity') band(ctx, x - dx * 0.9, y - dy * 0.9, dx, dy, w - 0.1, 0.6, sl.b); }
    else if (st === 'chef' || st === 'clown' || st === 'goth') band(ctx, x, y, dx, dy, w + (st === 'clown' ? 1 : 0.2), 2.4, st === 'clown' ? '#fffaf0' : st === 'goth' ? '#8a3fd0' : mixTone(sl.b, sl.l, 0.5).b);
  }
  function glove(ctx, x, y, ang) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang - PI / 2); ctx.scale(1.12, 1.12);
    shape(ctx, [-2.6, -2.4, -5.4, 1, -4.6, 5, -3.6, 8.8, 0.4, 8.8, 4.8, 8.4, 4.8, 4.4, 4.6, 0.6, 2.6, -2.4, 0, -3, -2.6, -2.4], '#d8322c', 1.6); shape(ctx, [-2.6, -1.4, -5, 1.4, -4.2, 5, -3.4, 8.2, 0, 8.4, -2.4, 6, -2, 2, -1.8, 0, -2.6, -1.4], '#9c1f22');
    shape(ctx, [1.4, 0.6, 5.4, 0, 5.6, 3, 5.2, 5.4, 3, 5, 1.6, 4, 1.4, 0.6], '#e8483f', 1); el(ctx, 0.6, 5.6, 1.4, 0.8, '#ff9a86', 0, 0.4); shape(ctx, [-2.8, -3.6, 0, -3, 2.8, -3.6, 3, -1.8, 2.8, -1, 0, -0.4, -2.8, -1, -3, -2, -2.8, -3.6], '#fffaf0', 1); ctx.restore();
  }

  // ---------- torso ----------
  function torsoPath(ctx) {
    curve(ctx, P.form || BODY);
  }
  var BODY = [-4.6, -44, -8.6, -43, -9.9, -38.6, -10, -33, -9.1, -27, -8.5, -22, -8.3, -17.4, 0, -14.9, 8.2, -17, 9.8, -25, 8.8, -31, 8.7, -38, 8.2, -41, 7, -43.4, 4.6, -44, 0, -45.2, -4.6, -44];
  // b outline, sw shoulder, hw hip joint, hip seat width, out how far the hands hang from the body, a and l limb thickness, by belt drop
  var FORMS = {
    normal: { b: BODY, sw: 7, hw: 3.8, hip: 1, out: 0, a: 1, l: 1, stoop: 0, by: 0 },
    slim: { b: [-4.2, -44, -7.2, -43, -7.9, -38.6, -8, -33, -6.9, -27, -6.4, -22, -6.6, -17.4, 0, -15.2, 6.2, -17, 6.8, -25, 6.4, -31, 7, -38, 6.8, -41, 6, -43.4, 4.4, -44, 0, -45.2, -4.2, -44], sw: 5.4, hw: 3, hip: 0.82, out: -1.4, a: 0.8, l: 0.84, stoop: 0, by: 0, hand: 0.92 },
    big: { b: [-4.8, -44, -9.6, -43, -11.4, -38.6, -14, -30, -13.4, -24, -13, -16.6, -9.6, -14.4, 2, -9.6, 12, -13.6, 18.6, -18.6, 16.6, -27, 14, -35, 9.8, -41, 7.6, -43.6, 4.8, -44, 0, -45.2, -4.8, -44], sw: 8.8, hw: 4.8, hip: 1.32, out: 4.4, a: 1.24, l: 1.12, stoop: -0.05, by: 3, hand: 1.12 },
    strong: { b: [-5, -44.6, -11.6, -45, -13.8, -38.6, -13.6, -32, -9.8, -26, -7.8, -22, -7.6, -17.4, 0, -14.9, 7.4, -17, 7.8, -24, 11, -30, 14.4, -36, 11.8, -41.4, 9, -45, 5, -44.6, 0, -45.6, -5, -44.6], sw: 10.2, hw: 3.5, hip: 0.92, out: 4.4, a: 1.72, l: 0.94, stoop: 0.02, by: 0, hand: 1.25 },
    curvy: { b: [-4.2, -44, -7.2, -43, -8, -38.6, -8.4, -33, -5.9, -28, -5.2, -23.6, -9.2, -17.4, 0, -14.6, 9, -17, 7.4, -23, 5.6, -27, 7, -30, 10.8, -33, 10.8, -38.4, 7.1, -41.6, 6.2, -43.6, 4.2, -44, 0, -45.2, -4.2, -44], sw: 5.7, hw: 4, hip: 1.16, out: 0, a: 0.8, l: 1, stoop: 0, by: 0, hand: 0.88 },
    // Halloween staff
    count: { b: [-4.4, -44.6, -9.4, -44.6, -10, -38.6, -9, -32, -7.2, -27, -6.6, -22, -7, -17.4, 0, -14.9, 6.8, -17, 7, -25, 7.6, -31, 9, -37, 8.6, -41, 7.4, -44.4, 4.6, -44.6, 0, -45.6, -4.4, -44.6], sw: 7.6, hw: 3.2, hip: 0.86, out: 0.4, a: 0.88, l: 0.88, stoop: -0.02, by: 0, hand: 1.02 },
    hag: { b: [-4.2, -44, -7.8, -43.4, -8.6, -38.6, -8.6, -33, -5.4, -27.6, -4.8, -23.6, -9, -17.4, 0, -14.6, 9, -17, 6.8, -23, 5.4, -27, 7.4, -30.6, 10.4, -33.4, 10.2, -38.4, 7.4, -41.6, 6.2, -43.6, 4.2, -44, 0, -45.2, -4.2, -44], sw: 6.4, hw: 3.8, hip: 1.14, out: 1.4, a: 0.84, l: 0.92, stoop: 0.03, by: 0, hand: 1.02 },
    stalk: { b: [-4.6, -44, -10.4, -43.6, -11, -38.6, -10, -32, -8, -27, -7.4, -22, -8, -17.4, 0, -14.9, 7.8, -17, 7.8, -25, 8.4, -31, 9.8, -37, 9.4, -41, 7.8, -43.8, 4.6, -44, 0, -45.2, -4.6, -44], sw: 8.4, hw: 3.6, hip: 0.96, out: 1.8, a: 0.96, l: 0.9, stoop: 0.03, by: 0, hand: 1.3 },
    sage: { b: [-4.6, -44, -9.4, -43, -10.8, -38.6, -11, -32, -10.6, -26, -10.4, -21, -10, -17, 0, -14, 10.4, -16.6, 11.4, -24, 10.2, -31, 9.6, -37, 8.8, -41, 7.2, -43.6, 4.6, -44, 0, -45.2, -4.6, -44], sw: 7.8, hw: 3.8, hip: 1.2, out: 2, a: 1, l: 1, stoop: 0.05, by: 0.6, hand: 1.04 },
    bones: { b: [-4, -44, -8.4, -43.4, -9.6, -38, -10, -32, -8.6, -28, -7, -24, -6.6, -17.4, 0, -15, 6.8, -17, 7.4, -24, 9.4, -28, 10.2, -33, 9.2, -39, 8.4, -43, 4.4, -44, 0, -45, -4, -44], sw: 8.4, hw: 3.6, hip: 0.86, out: 1, a: 0.7, l: 0.7, stoop: 0.02, by: 0, hand: 1.12 },
    wolf: { b: [-5, -45, -13.4, -46.4, -16, -39, -16, -31, -11, -25, -8.4, -21.6, -8, -17.4, 0, -14.9, 7.8, -17, 8.4, -23.6, 13, -29, 17, -35.4, 14, -41.6, 10, -46, 5, -45, 0, -46.4, -5, -45], sw: 12, hw: 4, hip: 0.98, out: 5.4, a: 1.9, l: 1.12, stoop: 0.13, by: 0, hand: 1.46 },
    giant: { b: [-5, -45, -13, -46, -15, -39.6, -15, -32, -13, -25, -12, -21, -11.6, -16.6, 0, -13.4, 11.6, -16.4, 13, -24, 13, -31, 15, -36, 13.4, -42, 10, -45.6, 5, -45, 0, -46, -5, -45], sw: 11.6, hw: 5, hip: 1.36, out: 5, a: 1.66, l: 1.36, stoop: 0.03, by: 1, hand: 1.5 },
    old: { b: [-3.6, -43, -11, -43.4, -13.2, -36, -13.2, -30, -10, -25, -8.4, -21, -8.4, -17.4, 0, -14.7, 8.2, -17, 11.8, -20.6, 9.6, -26, 7, -31, 6.4, -37, 6.8, -42.4, 4.6, -43.6, 0, -44.8, -3.6, -43], sw: 6.6, hw: 3.8, hip: 1.02, out: 0.4, a: 0.82, l: 0.86, stoop: 0.12, by: 0 }
  };
  (function () {
    function fat(w, k) { return w.map(function (v, i) { return v * (i === 3 && k > 1.3 ? 1.3 : k); }); }
    for (var n in FORMS) { var F = FORMS[n]; F.arm = fat(ARMW, F.a); F.long = fat(SLEEVEW, F.a > 1 ? F.a * 0.94 : (F.a + 1) / 2); F.tee = fat(TEEW, F.a > 1 ? F.a : (F.a + 1) / 2); F.leg = fat(LEGW, F.l); F.pant = fat(PANTW, F.l); }
  })();
  var BUILDS = { granny: 'old', chef: 'big', sumo: 'big', builder: 'strong', hunter: 'strong', boxer: 'strong' };
  function form(L) { // looks saved before bodies existed get one from their type and seed
    if (FORMS.hasOwnProperty(L.body)) return FORMS[L.body]; if (BUILDS.hasOwnProperty(L.type)) return FORMS[BUILDS[L.type]];
    var n = Math.floor((L.seed || 0) * 10 + 0.5) % 10; return L.lash ? n < 6 ? FORMS.curvy : FORMS.slim : n < 7 ? FORMS.normal : n < 8 ? FORMS.slim : n < 9 ? FORMS.big : FORMS.strong;
  }
  var HEAD = 1.15, HEADY = -43; // people: big head, no neck, chin over the collar
  var COLLARED = { flannel: 1, hawaii: 1, suit: 1, chef: 1, shirttie: 1, blouse: 1, jacket: 1, police: 1, turnout: 1, camo: 1, sweatervest: 1, pirate: 1, labcoat: 1, tux: 1, stunt: 1, trench: 1 };
  function nape(ctx, L, S) { // back collar: folded over, same cloth, resting on the shoulders
    var st = L.shirtStyle, T = tone(st === 'sweatervest' || st === 'shirttie' ? '#f6f2e6' : st === 'overalls' ? L.shirt2 || '#f4efe2' : L.shirt), a = [-8.6, -41.6, -7.8, -43.6, -6.8, -45, 0, -47, 6, -45, 7.4, -43.6, 8.4, -41.6, 4, -39.6, 0, -40.4, -4.4, -39.6, -8.6, -41.6];
    if (L.gear === 'scarf' || L.gear === 'cape' || st === 'hoodie' || st === 'clown') return; // those cover the neck themselves
    if (COLLARED[st] !== 1) { // round neckline with a strip of skin above it
      shape(ctx, [-6.4, -45, 0, -47, 6, -45, 6.4, -43, 5.6, -42.4, 0, -40, -5.8, -42.4, -6.6, -43, -6.4, -45], S.d); if (st === 'bare' || st === 'lucha' || st === 'viking') return;
      ink(ctx, [-6.6, -43.4, -6, -42.4, 0, -39.8, 5.8, -42.4, 6.4, -43.4], 2.2, st === 'crop' ? S.d : mixTone(T.b, T.l, 0.35).b); ink(ctx, [-6.6, -44, -5.6, -42.8, 0, -40.8, 5.4, -42.8, 6.2, -44], 0.9); if (st !== 'crop') ink(ctx, [-6.8, -42.6, -5, -41, 0, -38.8, 5, -41, 6.6, -42.6], 0.8); return;
    }
    if (st === 'trench' || st === 'jacket') a = [-9.2, -39.6, -9, -43, -7.4, -47, 0, -48.6, 6.8, -47, 8.4, -43, 8.8, -39.6, 4, -37.6, 0, -38.4, -4.4, -37.6, -9.2, -39.6]; // turned up
    shape(ctx, a, T.b, st === 'flannel' ? 0 : 1.3); if (st === 'flannel') cloth(ctx, a, T, 0.2); shape(ctx, [-6.8, -45, 0, -47, 6, -45, 0, -44.6, -6.8, -45], mixTone(T.d, OUT, 0.35).b); if (st === 'trench' || st === 'jacket') return; ink(ctx, [-6.8, -45, -7.8, -43.6, -8.6, -41.6, -4.4, -39.6, 0, -40.4, 4, -39.6, 8.4, -41.6, 7.4, -43.6, 6, -45], 1.2);
  }
  function cloth(ctx, a, T, rot) { curve(ctx, a); ctx.save(); ctx.clip(); ctx.rotate(rot); plaid(ctx, T); ctx.restore(); }
  function plaid(ctx, T) { // same cloth for body and sleeves
    var i, dd = mixTone(T.d, OUT, 0.35).b;
    function bars(x, y, w, h, col) { ctx.beginPath(); for (i = -2; i < 6; i++) { if (w) ctx.rect(x + i * 6.5, -70, w, 80); if (h) ctx.rect(-30, y + i * 6.5, 60, h); } ctx.fillStyle = col; ctx.fill(); }
    bars(-11, -41, 2.6, 2.4, T.d); ctx.fillStyle = dd;
    ctx.beginPath(); for (i = 0; i < 48; i++) ctx.rect(-24 + (i % 6) * 6.5, -54 + Math.floor(i / 6) * 6.5, 2.6, 2.4); ctx.fill();
    bars(-7.7, -37.4, 0.5, 0.45, T.l); bars(-6.5, -36.4, 0.35, 0.35, '#e8b84a');
  }
  var HOLE = [-7, -31, -4.4, -29.6, -2.6, -31.4, -1.2, -28.8, 0.4, -27.6, -1.6, -25.6, -1.8, -23, -4.2, -24.6, -6.6, -23.4, -6.2, -26.4, -7.6, -28.4], HEM = [-8.3, -20, -7, -13.5, -4.6, -17, -2, -13, 1.6, -17, 4.4, -13.6, 7, -17, 8.2, -19];
  function star5(ctx, x, y, r, col, lw) {
    ctx.beginPath();
    for (var i = 0; i < 10; i++) { var a = -PI / 2 + i * PI / 5, q = i & 1 ? r * 0.45 : r; ctx.lineTo(x + cos(a) * q, y + sin(a) * q); }
    ctx.closePath(); ctx.fillStyle = col; ctx.fill(); if (lw) { ctx.lineWidth = lw * K; ctx.strokeStyle = OUT; ctx.stroke(); }
  }
  var PRINTS = { flannel: 1, stripes: 1, hawaii: 1, dots: 1, camo: 1, sequin: 1, clown: 1, stunt: 1 }; // cloth with a pattern, shared by body and sleeves
  var CAMO = [-20, -40, -9, -37, 3, -41, -15, -30, -3, -32, 9, -30, 15, -37, -9, -23, 5, -23, 14, -22, -18, -21, 0, -15];
  function print(ctx, L, st, T, sx) {
    var i, j, x, y, U = tone(L.shirt2 || '#f4efe2');
    if (st === 'flannel') { plaid(ctx, T); return; }
    if (st === 'stripes') { for (i = -3; i < 8; i++) { y = -40 + i * 5.4; shape(ctx, [-24, y, 0, y + 1.6, 24, y, 24, y + 1.4, 24, y + 2.9, 0, y + 4.5, -24, y + 2.9, -24, y + 1.4, -24, y], U.b); ink(ctx, [-24, y + 2.9, 0, y + 4.5, 24, y + 2.9], 0.5, T.d); } }
    else if (st === 'hawaii') {
      for (i = 0; i < 26; i++) { x = -21 + (i % 6) * 7.6 + (Math.floor(i / 6) & 1) * 3.8; y = -46 + Math.floor(i / 6) * 6.6; if (i % 3 === 2) { el(ctx, x, y, 3.4, 1.1, '#2f8f5a', 0.5, 0.6); el(ctx, x + 1, y, 3, 1, '#3fae6c', 0.5, -0.5); continue; } var pc = i % 3 ? '#fff3c9' : U.b; for (j = 0; j < 5; j++) el(ctx, x + cos(j * 1.257) * 1.7, y + sin(j * 1.257) * 1.6, 1.5, 1.2, pc, 0.5, j * 1.257); el(ctx, x, y, 0.9, 0.9, '#ffb52e', 0.5); }
    } else if (st === 'dots' || st === 'clown') { for (i = 0; i < 48; i++) { x = -22 + (i % 8) * 6 + (Math.floor(i / 8) & 1) * 3; y = -47 + Math.floor(i / 8) * 5.8; el(ctx, x, y, st === 'clown' ? 2 : 1.5, st === 'clown' ? 2 : 1.5, st === 'clown' ? ['#e8483f', '#3d7fe0', '#f6c62f', '#58b947'][i % 4] : U.b); } }
    else if (st === 'camo') { for (i = 0; i < CAMO.length; i += 2) { x = CAMO[i]; y = CAMO[i + 1]; shape(ctx, [x - 4, y, x - 3, y - 3, x, y - 1.8, x + 3, y - 3.4, x + 4.4, y, x + 2, y + 1, x + 1.6, y + 2.6, x - 1, y + 1.4, x - 4, y], i % 4 ? '#a29a5c' : '#3f5028'); el(ctx, x + 4.6, y + 3, 1.8, 1, i % 4 ? '#3f5028' : '#2f3a20', 0, 0.4); } }
    else if (st === 'sequin') { var fr = sx || 0; for (i = 0; i < 150; i++) { x = -20 + (i % 15) * 2.8 + (Math.floor(i / 15) & 1) * 1.4; y = -46 + Math.floor(i / 15) * 3.1; j = (i * 7 + fr * 3) % 11; el(ctx, x, y, 1.3, 1.3, j === 0 ? '#ffffff' : j < 4 ? T.l : j < 8 ? T.b : T.d, 0.4); } }
    else if (st === 'stunt' && sx) { ctx.fillStyle = L.shirt; ctx.fillRect(sx - 1.6, -50, 3.6, 50); for (i = 0; i < 4; i++) star5(ctx, sx + 0.2, -39 + i * 5, 1.6, '#fffaf0'); }
  }
  var LAPL = [-4.6, -45, -7.4, -40, -6.6, -36.8, -5, -36.4, -4, -34.6, -1, -31, 3.6, -25.6, 1.6, -33, -0.6, -43, -2.4, -45, -4.6, -45], LAPR = [8, -45, 11.4, -40, 11, -36.8, 9.8, -36.4, 9, -34.6, 7, -31, 4, -25.6, 6.2, -33, 7.2, -43, 7.8, -45, 8, -45];
  var WINGL = [-3, -43.6, 0, -40, 3.6, -38.4, 2.2, -35.6, 0, -35.2, -5, -38.4, -5.8, -42.6, -4, -44, -3, -43.6], WINGR = [7.4, -43.6, 6, -40, 4.4, -38.4, 6.6, -35.4, 8.4, -36, 10.2, -39.6, 9, -43, 8, -44, 7.4, -43.6], TIE2 = [1.6, -39.6, 5.6, -39.6, 5, -36, 6.8, -28.6, 4, -25, 1.6, -28.6, 2.6, -36];
  function wings(ctx, T) { shape(ctx, WINGL, T.b, 1.2); shape(ctx, WINGR, T.b, 1.2); ink(ctx, [-4.8, -39, -1, -36.4, 1.6, -36.4], 0.5, T.l); ink(ctx, [6.8, -36.4, 8.2, -37, 9.4, -39.4], 0.5, T.l); }
  function lapels(ctx, T, C) { shape(ctx, LAPL, T.b, 1.3); shape(ctx, LAPR, T.b, 1.3); ink(ctx, [-6, -38, -3, -33.6, 2, -28], 0.7, C || T.l); ink(ctx, [10.2, -38, 8.2, -33, 5, -28], 0.7, C || T.l); }
  function buttons(ctx, x, y, n, dy, r, col) { for (var i = 0; i < n; i++) { el(ctx, x + i * 0.12, y + i * dy, r, r, col, 0.9); el(ctx, x - r * 0.3 + i * 0.12, y - r * 0.35 + i * dy, r * 0.3, r * 0.25, '#ffffff'); } }
  function belt(ctx, F, y, h, col, buckle, w) { // y: height of the belt at the sides
    y += F.by; var T = tone(col); shape(ctx, [-20, y, 0, y + 3, 20, y, 20, y + h / 2, 20, y + h, 0, y + h + 3, -20, y + h, -20, y + h / 2, -20, y], T.b, 1.3); ink(ctx, [-20, y + 0.7, 0, y + 3.7, 20, y + 0.7], 0.5, T.l); if (!buckle || P.back) return;
    w = w || 2.6; var cx = 3.4 + (F.by ? 1.6 : 0), cy = y + 1.4 + h / 2; poly(ctx, [cx - w, cy - h * 0.72, cx + w, cy - h * 0.8, cx + w, cy + h * 0.66, cx - w, cy + h * 0.74], buckle, 1.2); poly(ctx, [cx - w * 0.55, cy - h * 0.34, cx + w * 0.55, cy - h * 0.38, cx + w * 0.55, cy + h * 0.28, cx - w * 0.55, cy + h * 0.32], T.d, 0.8); ink(ctx, [cx - w + 0.5, cy + h * 0.4, cx - w + 0.4, cy, cx - w + 0.5, cy - h * 0.4], 0.5, '#ffffff');
  }
  function ribs(ctx, F, T) { // knitted hem
    var y = -20 + F.by, i, a = []; shape(ctx, [-20, y, 0, y + 2.6, 20, y, 20, y + 4, 20, y + 9, 0, y + 12, -20, y + 9, -20, y + 4, -20, y], T.b, 1.1); for (i = -9; i < 10; i++) a.push(i * 1.9, y + 1.6 - abs(i) * 0.08, i * 1.9, y + 6); hatch(ctx, a, 0.5, T.d);
  }
  function inside(ctx, col, x0, x1) { shape(ctx, [x0, -47, x0 + 0.8, -32, x0 - 1.4, -8, 3, -6, x1 + 1.6, -8, x1 - 0.6, -32, x1, -47], col, 1.4); } // what an open coat shows
  function chest(ctx, F, S, back) { // bare skin: muscles or belly
    var dk = mixTone(S.b, S.d, 0.6).b;
    if (back) { ink(ctx, [0.6, -39, 1.2, -30, 0.4, -18], 1); ink(ctx, [-6, -36, -3, -33.6, -3.6, -29], 0.9); ink(ctx, [7, -36, 4.6, -33.6, 5, -29], 0.9); shape(ctx, [-1.4, -36, 0.4, -28, 0, -18, -2.4, -24, -1.4, -36], S.d); return; }
    if (F === FORMS.big || F === FORMS.old) { shape(ctx, [-4, -30.6, 1, -28, 4, -30, 9, -27.6, 12.6, -31, 9, -29, 4.4, -32, 1, -30.4, -4, -30.6], S.d); ink(ctx, [-4, -31, 0.6, -27.6, 4, -30.4], 1.1); ink(ctx, [4.6, -30.4, 9, -27.4, 12.4, -31], 1.1); el(ctx, 5.6, -19.6, 0.9, 1.3, mixTone(S.d, OUT, 0.5).b, 0.8); ink(ctx, [3.4, -21, 5.6, -22, 7.6, -20.8], 0.7); el(ctx, 9, -24, 3.4, 2.4, S.l, 0, 0.5); ink(ctx, [-6, -15.4, 3, -12, 11, -15], 0.8, S.d); }
    else {
      shape(ctx, [-6, -33.4, -1, -29.4, 3.6, -31.4, 8, -29.4, 11.6, -33, 9, -28, 7.4, -22, 8, -17, 3, -16, 4.4, -24, 3.4, -30, -2, -28, -6, -33.4], dk); ink(ctx, [-5, -33.4, -1, -29.2, 3.4, -31.4], 1.2); ink(ctx, [3.8, -31.4, 8, -29.2, 11, -33], 1.2); ink(ctx, [3.6, -37, 3.9, -34, 3.6, -31.4], 0.9); ink(ctx, [3.8, -28.4, 4.2, -23, 4, -18], 0.9);
      ink(ctx, [0, -26.4, 2, -25.6, 3.8, -26.4], 0.8); ink(ctx, [4.4, -26.4, 6.4, -25.8, 8, -26.8], 0.8); ink(ctx, [0, -22.8, 2, -22, 3.8, -22.8], 0.8); ink(ctx, [4.4, -22.8, 6, -22.2, 7.4, -23], 0.8); el(ctx, 0.4, -34, 2.2, 1.2, S.l, 0, 0.3); el(ctx, 8, -34, 1.8, 1.1, S.l, 0, -0.3);
    }
    el(ctx, -0.6, -31.4, 0.8, 0.6, mixTone(S.d, '#a03a3a', 0.4).b); el(ctx, 9, -31.6, 0.7, 0.6, mixTone(S.d, '#a03a3a', 0.4).b);
  }
  function fur(ctx, a, T) { // ragged edge along points x, y ...
    for (var i = 0; i < a.length; i += 2) { var x = a[i], y = a[i + 1]; shape(ctx, [x - 2.4, y - 2, x - 2, y + 1.6, x - 1.6, y + 3, x - 0.6, y + 1.4, x + 0.2, y + 3.6, x + 0.8, y + 1.2, x + 2.2, y + 2.4, x + 2.2, y, x + 2.2, y - 2.2, x, y - 3.4, x - 2.4, y - 2], i % 4 ? T.b : T.l, 0.9); }
  }
  // everything drawn on the cloth, inside the body outline and under the big shadow
  function wear(ctx, L, F, st, T, U, S, z, back) {
    var i, y, C = tone(L.shirt), W = tone('#f6f2e6'), dk = mixTone(T.d, OUT, 0.4).b, sd = L.seed || 0;
    if (st === 'bare' || st === 'crop' || st === 'lucha' || st === 'viking') chest(ctx, F, S, back);
    if (st === 'tee' || st === 'logo' || st === 'stripes' || st === 'dots') {
      if (back) ink(ctx, [-8, -36.6, 0, -35, 8, -36.6], 0.8, T.d); else { ink(ctx, [-4.4, -42, 1.6, -34.8, 9, -42], 3, mixTone(T.b, T.l, 0.4).b); ink(ctx, [-5, -41, 1.6, -33.4, 10, -41.4], 1); ink(ctx, [-3.4, -42, 2, -36.4, 8, -42], 0.8); }
      stitch(ctx, [-20, -18.6 + F.by, 0, -15.8 + F.by, 20, -18.6 + F.by], T.l);
      if (st === 'logo' && !back) { i = Math.floor(sd) % 4; ctx.save(); ctx.translate(3.6, -27.4); if (i === 0) star5(ctx, 0, 0, 5.4, U.b, 1.2); else if (i === 1) poly(ctx, [1.6, -5.6, -3.4, 0.8, -0.4, 0.8, -1.8, 5.4, 3.8, -1.4, 0.6, -1.4, 3, -5.6], U.b, 1.2); else if (i === 2) { el(ctx, 0, -0.8, 4.4, 3.9, U.b, 1.2); poly(ctx, [-2.4, 2, 2.4, 2, 2, 5, -2, 5], U.b, 1.1); el(ctx, -1.7, -0.6, 1.2, 1.4, OUT); el(ctx, 1.7, -0.6, 1.2, 1.4, OUT); hatch(ctx, [-0.7, 2.6, -0.7, 4.8, 0.7, 2.6, 0.7, 4.8], 0.6, OUT); } else { el(ctx, 0, 0, 5, 4.6, U.b, 1.2); hatch(ctx, [-2.8, -2, -1, 0, -1, -2, -2.8, 0, 1, -2, 2.8, 0, 2.8, -2, 1, 0], 0.9, OUT); ink(ctx, [-2.6, 2, 0, 3.6, 2.8, 1.8], 1.3); } ctx.restore(); }
    } else if (st === 'tank' || st === 'commando') {
      ctx.save(); shape(ctx, back ? [-7.4, -46, -6, -36, -20, -30, -20, -10, 0, -8, 20, -10, 20, -30, 6.6, -36, 7, -46, 5, -46, 4.6, -46, 1, -36, -4, -46, -6, -46, -7.4, -46] : [-6.6, -46, -4.6, -36, -20, -31, -20, -10, 0, -8, 20, -10, 20, -30, 10, -36, 8.6, -46, 7, -46, 6.8, -46, 4, -31, -2, -46, -4, -46, -6.6, -46], C.b, 1.4); ctx.restore();
      if (st === 'tank') { if (!back) { poly(ctx, [-1.4, -29.6, 8, -29, 7.6, -22, -1.4, -22.4], '#fffaf0', 1); hatch(ctx, [2, -27.8, 2, -24, 4.8, -27.8, 4.8, -24], 1.4, OUT); } ink(ctx, [-20, -20 + F.by, 0, -17.4 + F.by, 20, -20 + F.by], 2, U.b); }
      else { hatch(ctx, [-1, -30, 0, -20, 2, -31, 2.6, -20, 5, -31, 5.4, -20, 8, -31, 7.8, -20], 0.5, C.d); belt(ctx, F, -20.4, 3.4, '#1f3a22', '#cfe6ea'); }
    } else if (st === 'hoodie') {
      ribs(ctx, F, T);
      if (back) shape(ctx, [-9, -45, -10, -36, 0, -28.6, 10, -36, 9, -45, 0, -50, -9, -45], T.b, 1.5), shape(ctx, [-9, -44, -9.4, -36, 0, -29.6, -5, -36, -4, -44, -7, -45, -9, -44], T.d), ink(ctx, [-5, -42, 0, -36, 6, -42], 1), ink(ctx, [-0.4, -30, 0.4, -34, 0, -38], 0.8);
      else { shape(ctx, [-3.4, -26.6, 3.4, -28, 9.6, -26.8, 11, -22, 11.4, -18.4, 3, -16, -5, -18.6, -4.4, -22, -3.4, -26.6], mixTone(T.b, T.d, 0.45).b, 1.2); ink(ctx, [-3, -25.6, -1, -23, -4.4, -20], 0.8, T.l); ink(ctx, [3.8, -34, 4.2, -30, 3.9, -27.4], 0.9); }
    } else if (st === 'overalls') {
      ctx.fillStyle = U.b; ctx.fillRect(-20, -48, 40, 48); ink(ctx, [-4.4, -42, 1.6, -34.8, 9, -42], 1);
      if (back) { shape(ctx, [-20, -24, -4, -25, 0, -29, 4, -25, 20, -24, 20, -8, 20, -4, 0, -4, -20, -4, -20, -10, -20, -24], T.b, 1.4); poly(ctx, [-8.6, -46, -5, -46, 2.6, -27, 0, -25.6], T.b, 1.2); poly(ctx, [8.4, -46, 5, -46, -2.4, -27, 0.2, -25.6], T.b, 1.2); poly(ctx, [-6.6, -21.6, -1.4, -20.6, -1.8, -15, -6.4, -16], T.b, 1); stitch(ctx, [-6.2, -20.4, -4, -19.6, -1.8, -19.6], '#e8b84a'); }
      else { shape(ctx, [-20, -22, -7, -22.6, -4, -31.6, 3, -30, 9.4, -31.6, 10.6, -23, 20, -22, 20, -8, 20, -4, 0, -4, -20, -4, -20, -10, -20, -22], T.b, 1.4); poly(ctx, [-6.6, -46, -3.6, -46, -1.6, -30.6, -4.4, -31.4], T.b, 1.2); poly(ctx, [10.4, -46, 7.6, -46, 6.6, -30.6, 9.4, -31.4], T.b, 1.2); el(ctx, -2.8, -30, 1.5, 1.5, '#ffd257', 1); el(ctx, 8, -30, 1.5, 1.5, '#ffd257', 1); shape(ctx, [-0.6, -27.4, 2.8, -26.6, 6.4, -27.4, 6.6, -24, 6, -21.4, 2.8, -20.4, -0.4, -21.4, -0.9, -24, -0.6, -27.4], mixTone(T.b, T.l, 0.3).b, 1); stitch(ctx, [-3.4, -29, -5, -24, -8, -21], '#e8b84a'); stitch(ctx, [8.8, -28.6, 9.6, -24, 11, -21], '#e8b84a'); stitch(ctx, [-0.2, -26, 2.8, -25.2, 6, -26], '#e8b84a'); }
    } else if (st === 'vest') {
      if (!back) { shape(ctx, [-4, -47, 0.6, -38, 3.6, -30, 7, -38, 9, -47, 2, -48, -4, -47], '#4b4f73', 1.2); ink(ctx, [-2.4, -42, 2, -36, 7.6, -42], 1); line(ctx, 3.7, -30, 4.4, -10, OUT, 2.6); stitch(ctx, [3.7, -30, 4.2, -20, 4.4, -12], '#d8dfe6'); }
      else { ink(ctx, [-8, -46, -1, -34, 0, -28], 3.6, '#e6ff5a'); ink(ctx, [8, -46, 1, -34, 0, -28], 3.6, '#e6ff5a'); }
      [-27, -21.4].forEach(function (y) { y += F.by * 0.6; shape(ctx, [-20, y, 0, y + 2.6, 20, y, 20, y + 1.6, 20, y + 3.6, 0, y + 6.2, -20, y + 3.6, -20, y + 1.6, -20, y], '#e6ff5a', 0.8); ink(ctx, [-20, y + 1.8, 0, y + 4.4, 20, y + 1.8], 1.3, '#dfe8ee'); }); if (!back) { line(ctx, 3.7, -30, 4.4, -10, OUT, 1.8); ink(ctx, [-2.6, -46, 0, -38, 3.4, -30], 1.6, '#e6ff5a'); ink(ctx, [8.6, -46, 7, -38, 4, -30], 1.6, '#e6ff5a'); }
    } else if (st === 'scrubs') {
      if (back) ink(ctx, [0.4, -40, 1, -30, 0.4, -16], 0.8);
      else { shape(ctx, [-3.4, -46, 0, -40, 3.6, -33.6, 7, -40, 9, -46, 2, -48, -3.4, -46], S.b, 1); shape(ctx, [-3.4, -46, 0, -40, 3.6, -33.6, 3.4, -38, 7, -42, 2, -46, -3.4, -46], S.d); ink(ctx, [-4.4, -44, -0.8, -38, 3.6, -31.8, 7.6, -38, 10, -44], 1.8, mixTone(T.b, T.l, 0.5).b); ink(ctx, [-5, -43, -1.4, -37, 3.6, -30.6, 8.4, -37, 10.8, -43], 0.8); poly(ctx, [4.8, -28.4, 9.6, -29, 9.4, -23, 5, -22.4], mixTone(T.b, T.l, 0.25).b, 1); line(ctx, 6, -31, 6.1, -27.6, '#e8483f', 1.2); line(ctx, 7.8, -31.2, 7.8, -27.8, '#3d7fe0', 1.2); poly(ctx, [-2.6, -29, 1.8, -28.4, 1.6, -23.4, -2.6, -24], '#fffaf0', 0.9); el(ctx, -1, -26.8, 0.9, 1.1, S.b); hatch(ctx, [0.2, -27, 1.4, -26.9, 0.2, -25.8, 1.4, -25.7], 0.5, OUT); }
    } else if (st === 'goth') {
      for (i = -4; i < 5; i++) ink(ctx, [i * 3 - 1, -46, i * 3 + 0.4, -40, i * 3.4, -35], 0.5, '#8d84a6');
      shape(ctx, [-20, -34, -4, -36, 3, -33, 10, -36, 20, -34, 20, -6, 0, -4, -20, -6, -20, -20, -20, -34], back ? '#241b30' : '#5a2f7c', 1.2);
      if (back) for (i = 0; i < 5; i++) hatch(ctx, [-2.2, -33 + i * 3.4, 3, -30.6 + i * 3.4, 3, -33 + i * 3.4, -2.2, -30.6 + i * 3.4], 0.9, '#c9a6f0'); else { shape(ctx, [-1, -33.6, 3, -32.4, 7, -33.6, 7, -24, 6.4, -10, 3, -9, -0.6, -10, -1.4, -24, -1, -33.6], '#241b30', 1); for (i = 0; i < 5; i++) hatch(ctx, [0, -31.4 + i * 3.2, 6, -29 + i * 3.2, 6, -31.4 + i * 3.2, 0, -29 + i * 3.2], 0.9, '#c9a6f0'); ink(ctx, [-4.4, -34, -5, -24, -4, -14], 0.8); ink(ctx, [9.6, -34, 9, -24, 9, -14], 0.8); }
      belt(ctx, F, -21, 2.6, '#17131c', '#d6dce8', 2.2); for (i = -4; i < 4; i++) el(ctx, i * 3.6 - 1.4 + (i > 0 ? 2 : 0), -19 + F.by - abs(i) * 0.3 + 1.2, 0.8, 0.8, '#d6dce8', 0.5);
    } else if (st === 'chef') {
      if (back) { ink(ctx, [0.4, -40, 1, -30, 0.4, -14], 0.8); belt(ctx, F, -24, 2, '#e2dccb'); }
      else { shape(ctx, [-2, -47, -3.6, -36, -2.6, -10, 4, -6, 10, -10, 10.6, -30, 9, -47, 3, -48, -2, -47], mixTone(T.b, '#ffffff', 0.5).b, 1.1); buttons(ctx, -0.6, -32.4, 4, 4.8, 1.05, '#33303a'); buttons(ctx, 7.6, -32.8, 4, 4.8, 1.05, '#33303a'); el(ctx, 3, -21, 1.4, 0.9, '#c8742e'); el(ctx, 5, -18, 0.8, 0.8, '#a8325a'); }
    } else if (st === 'suit' || st === 'tux') {
      if (back) { ink(ctx, [0.6, -40, 1.2, -30, 0.4, -14], 1); ink(ctx, [-6, -37, -4, -28, -5.6, -18], 0.8); ink(ctx, [7.4, -37, 5.8, -28, 7, -18], 0.8); }
      else {
        shape(ctx, [-3, -47, 1, -36, 3.8, -24.6, 7, -36, 9, -47, 3, -48, -3, -47], W.b, 1);
        if (st === 'tux') { for (i = 0; i < 3; i++) { ink(ctx, [-0.4 + i * 0.5, -36 + i * 3, 2, -34.6 + i * 3, 3.6, -36 + i * 3], 0.8, '#b9b2a2'); ink(ctx, [4, -36 + i * 3, 5.6, -34.6 + i * 3, 7.6 - i * 0.6, -36 + i * 3], 0.8, '#b9b2a2'); } buttons(ctx, 3.8, -34, 3, 2.7, 0.6, OUT); shape(ctx, [-3, -24, 3.8, -20.6, 11, -24.4, 11, -22, 10.6, -18, 3.8, -15, -3, -18, -4, -21, -3, -24], tone(L.shirt2 || '#8f1f2c').b, 1.1); ink(ctx, [-3, -22, 3.8, -18.8, 11, -22.2], 0.6); ink(ctx, [-3, -20, 3.8, -16.8, 11, -20.2], 0.6); shape(ctx, [-20, -30, -4, -26, -3, -18, -2, -12, -8, -8, -20, -8, -20, -14, -20, -30], T.b, 1.2); }
        else if (L.lash) { shape(ctx, [-2, -46, 1, -40, 3.8, -34, 6.6, -40, 8, -46, 3, -47, -2, -46], S.b, 0.9); el(ctx, 3.8, -35.6, 1, 1.2, '#ffd257', 0.8); } else { poly(ctx, TIE2, L.shirt2 && L.shirt2 !== '#f4efe2' ? L.shirt2 : '#d8423c', 1.1); hatch(ctx, [2.4, -33, 5.4, -34.4, 2, -30, 6, -32], 0.8, 'rgba(255,255,255,.55)'); }
        lapels(ctx, T, st === 'tux' ? '#8d93a6' : null); if (st === 'suit') { ink(ctx, [3.8, -25.6, 3.2, -20, 5.4, -10], 1.2); buttons(ctx, 5.2, -23, 2, 4, 0.9, '#ffd257'); ink(ctx, [6.6, -21, 9, -20.8, 11.4, -22], 1); ink(ctx, [-4, -20.4, -1.6, -19.8, 0.6, -20.4], 1); }
        poly(ctx, [8.2, -33.4, 9.2, -35.4, 10, -33.8, 11, -35, 11.2, -32.4, 8.6, -31.8], '#fffaf0', 0.8);
      }
    } else if (st === 'camo') {
      if (back) ink(ctx, [-9, -36, 0, -34, 9, -36], 1); else { line(ctx, 3.6, -40, 4.4, -10, OUT, 1.6); buttons(ctx, 5, -34, 4, 4.6, 0.75, '#4a4327'); poly(ctx, [5.8, -30, 10.6, -30.6, 10.4, -25, 6, -24.4], '#7f9150', 1.1); ink(ctx, [5.8, -28.4, 8.2, -27.2, 10.5, -28.8], 0.8); }
      if (!L.gear) bandolier(ctx, back, z); belt(ctx, F, -20.4, 3, '#5a3a20', '#cfc8a8');
    } else if (st === 'shirttie') {
      if (back) { ink(ctx, [-9, -36.6, 0, -35, 9, -36.6], 0.9); ink(ctx, [0.2, -35, 1, -28, 0.4, -18], 0.8); }
      else { line(ctx, 3.8, -40, 4.2, -10, OUT, 1); buttons(ctx, 4, -23, 2, 3, 0.55, '#d8d0bc'); poly(ctx, TIE2, C.b, 1.2); hatch(ctx, [2.6, -32.4, 5.6, -34.4, 2, -29.4, 6.4, -32], 1, C.l); poly(ctx, [6.6, -32.4, 10.6, -33, 10.4, -28, 6.8, -27.4], '#ffffff', 1); line(ctx, 7.8, -34.8, 7.9, -31.6, '#3d7fe0', 1.2); line(ctx, 9.2, -34.6, 9.2, -31.8, '#d8423c', 1.2); }
      belt(ctx, F, -19.8, 2.6, '#4a2c1d', '#ffd257', 2.2);
    } else if (st === 'dress') {
      if (back) { ink(ctx, [0.4, -38, 0.8, -30, 0.4, -24], 1); el(ctx, 0.4, -38, 0.7, 0.9, '#ffd257', 0.6); } else { shape(ctx, [-4, -47, -1, -38, 3.6, -35, 8.4, -38, 9.4, -47, 2, -48, -4, -47], S.b, 1.2); shape(ctx, [-4, -47, -2, -40, 2, -37.4, 6, -40, 8, -46, 2, -48, -4, -47], S.d); for (i = 0; i < 6; i++) el(ctx, -1.6 + i * 1.8, -37.8 + sin(i * 0.62) * 1.6, 0.9, 0.9, '#fffaf0', 0.6); ink(ctx, [-2, -30, 1, -29, 3.6, -31], 0.9); ink(ctx, [4.4, -31, 7.4, -29, 10, -30.4], 0.9); }
      belt(ctx, F, -25.4 - F.by, 2.6, L.shirt2 || '#f4efe2', '#ffd257', 1.8); hatch(ctx, [-4, -20.4, -5, -16, 0, -19.4, -0.4, -15, 3.6, -19.4, 4, -15, 6.6, -20, 7.6, -16], 0.6, OUT);
    } else if (st === 'blouse') {
      if (back) ink(ctx, [-8, -36, 0, -34.4, 8, -36], 0.8); else { line(ctx, 3.8, -38, 4, -10, OUT, 1); buttons(ctx, 4.8, -31, 4, 3.6, 0.65, U.b); ink(ctx, [-2, -29.6, 0.6, -28.6, 2.6, -30.4], 0.9); ink(ctx, [5.6, -30.4, 7.8, -28.6, 10, -30], 0.9); hatch(ctx, [-5, -36, -3.4, -31.6, -3, -37, -1.8, -33, 9.6, -36.6, 8.8, -32.6], 0.5, OUT); }
      belt(ctx, F, -21.4, 2.2, mixHex(L.pants, '#17130f', 0.4), '#ffd257', 1.7);
    } else if (st === 'jacket') {
      ribs(ctx, F, T); if (back) { ink(ctx, [-10, -35.6, 0, -33, 10, -35.6], 1.1); star5(ctx, 0.4, -27, 5, U.b, 1.2); hatch(ctx, [-1.6, -28.6, -0.4, -26.8, -0.4, -28.6, -1.6, -26.8, 1.2, -28.6, 2.4, -26.8, 2.4, -28.6, 1.2, -26.8], 0.8, OUT); }
      else { inside(ctx, U.b, -1.4, 8.4); ink(ctx, [-1, -41, 2.6, -35.4, 7.4, -41], 1); lapels(ctx, T, T.l); stitch(ctx, [-1.4, -24, -1.8, -18, -2.4, -12], '#e4e9f0'); stitch(ctx, [8.6, -24, 9, -18, 9.6, -12], '#e4e9f0'); [[-5, -38.4], [-3.4, -36], [9.8, -38.4], [9, -35.8]].forEach(function (p) { el(ctx, p[0], p[1], 0.6, 0.6, '#e4e9f0', 0.5); }); }
    } else if (st === 'police') {
      if (back) { ink(ctx, [-9, -36.6, 0, -35, 9, -36.6], 0.9); ink(ctx, [0.2, -35, 1, -28, 0.4, -18], 0.8); }
      else { line(ctx, 3.8, -40, 4.2, -10, OUT, 1.2); poly(ctx, TIE2, '#1a1d2b', 1.1); shape(ctx, [5.8, -33.2, 8.4, -32.4, 11, -33.2, 11, -29, 8.4, -26.4, 5.8, -29, 5.8, -33.2], '#ffd257', 1.1); el(ctx, 8.4, -30.2, 1.1, 1.1, '#fff3b8', 0.7); poly(ctx, [-3.6, -31, 1, -30.4, 1, -28.8, -3.6, -29.4], '#ffd257', 0.8); }
      belt(ctx, F, -21, 3.8, '#15131a', '#ffd257', 2.4); poly(ctx, [-4.6, -19.6 + F.by, -1, -18.8 + F.by, -1, -13 + F.by, -4.6, -14 + F.by], '#2b2933', 1.1); poly(ctx, [7.6, -19 + F.by, 10, -19.6 + F.by, 10, -15 + F.by, 7.6, -14.6 + F.by], '#2b2933', 1);
    } else if (st === 'turnout') {
      if (back) ink(ctx, [-10, -36, 0, -34, 10, -36], 1); else { line(ctx, 3.8, -44, 4.4, -8, OUT, 2.2); for (i = 0; i < 3; i++) { poly(ctx, [2, -34.6 + i * 6.4, 6.8, -34.8 + i * 6.4, 6.8, -32.8 + i * 6.4, 2, -32.6 + i * 6.4], '#cfd6de', 1); el(ctx, 5.8, -33.7 + i * 6.4, 0.6, 0.6, OUT); } }
      [-30.4, -21.6].forEach(function (y) { y += F.by * 0.6; shape(ctx, [-20, y, 0, y + 2.6, 20, y, 20, y + 1.8, 20, y + 3.8, 0, y + 6.4, -20, y + 3.8, -20, y + 1.8, -20, y], '#e6ff5a', 1); ink(ctx, [-20, y + 1.9, 0, y + 4.5, 20, y + 1.9], 1.2, '#eef4f7'); }); if (!back) { line(ctx, 3.8, -44, 4.4, -8, OUT, 1.4); poly(ctx, [2, -28.2, 6.8, -28.4, 6.8, -26.2, 2, -26], '#cfd6de', 1); }
    } else if (st === 'jersey') {
      if (!back) { ink(ctx, [-4, -44, 0, -39, 3.6, -34.4, 7, -39, 9.4, -44], 2, U.b); ink(ctx, [-4.8, -43, -0.6, -37.8, 3.6, -33, 7.8, -37.8, 10.4, -43], 0.8); }
      ctx.save(); ctx.font = '900 ' + (back ? 17 : 13) + 'px Impact, "Arial Black", sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 1.6; ctx.strokeStyle = OUT; ctx.fillStyle = U.b; i = ['8', '11', '0', '88'][Math.floor(sd) % 4]; ctx.strokeText(i, back ? 0.4 : 3.8, back ? -20 : -20.4); ctx.fillText(i, back ? 0.4 : 3.8, back ? -20 : -20.4); ctx.restore(); // these numbers read the same when the figure is mirrored
      ink(ctx, [-9, -36, -7.6, -27, -8, -16], 1.8, U.b); ink(ctx, [9.6, -36, 8.8, -27, 9.4, -16], 1.6, U.b); stitch(ctx, [-20, -18.4 + F.by, 0, -15.6 + F.by, 20, -18.4 + F.by], T.l);
    } else if (st === 'sweatervest') {
      for (i = -2; i < 4; i++) { poly(ctx, [i * 6 - 2, -33, i * 6 + 1, -28, i * 6 - 2, -23, i * 6 - 5, -28], i & 1 ? U.b : T.l, 0.7); } for (i = -3; i < 5; i++) { stitch(ctx, [i * 6 - 5, -33, i * 6 - 2, -28, i * 6 + 1, -23], '#fffaf0'); stitch(ctx, [i * 6 + 1, -33, i * 6 - 2, -28, i * 6 - 5, -23], '#fffaf0'); }
      if (!back) { shape(ctx, [-4, -47, 0, -39, 3.7, -31, 7, -39, 9.6, -47, 2, -48, -4, -47], W.b, 1); poly(ctx, TIE2, U.b === W.b ? '#d8423c' : U.b, 1); ink(ctx, [-4.8, -45, -0.6, -37, 3.7, -29.6, 7.8, -37, 10.4, -45], 2.2, mixTone(T.b, T.l, 0.4).b); ink(ctx, [-5.6, -44, -1.4, -36, 3.7, -28.2, 8.6, -36, 11.2, -44], 0.9); } ribs(ctx, F, T);
    } else if (st === 'cardigan') {
      if (back) for (i = -3; i < 4; i++) ink(ctx, [i * 3, -38, i * 3 + 0.4, -28, i * 3, -18], 0.5, T.d);
      else { inside(ctx, U.b, -1, 8); ink(ctx, [-0.4, -41, 3, -36, 7, -41], 0.9); ink(ctx, [-1.6, -45, -0.6, -32, -2.4, -10], 2.4, mixTone(T.b, T.l, 0.45).b); ink(ctx, [8.6, -45, 7.8, -32, 9.6, -10], 2.4, mixTone(T.b, T.l, 0.45).b); ink(ctx, [-2.8, -44, -1.8, -32, -3.6, -10], 0.8); buttons(ctx, -1.4, -30, 3, 4.6, 0.9, '#7a4522'); poly(ctx, [-8, -25, -3.6, -24.2, -3.8, -19.6, -8, -20.4], mixTone(T.b, T.d, 0.3).b, 0.9); } ribs(ctx, F, T);
    } else if (st === 'bare') {
      if (L.type === 'sumo') belt(ctx, F, -21, 6, L.pants); else { belt(ctx, F, -22.6, 4.8, '#ffc83a', back ? null : '#fff3b8', 3.4); if (!back) { star5(ctx, 3.4, -18.4 + F.by, 2, '#d8423c', 0.7); el(ctx, -2.8, -18.6 + F.by, 1.1, 1.3, '#fff3b8', 0.7); el(ctx, 8.6, -19 + F.by, 1, 1.3, '#fff3b8', 0.7); } }
    } else if (st === 'crop') {
      ctx.save(); shape(ctx, [-20, -48, -20, -30, -8, -30, 1, -27, 12, -30, 20, -30, 20, -48, 8, -48, 7.6, -44, 4, -34.6, -1.6, -44, -3, -48, -20, -48], C.b, 1.4); ctx.restore(); shape(ctx, [-20, -48, -20, -30, -8, -30, -3, -28.6, -6, -36, -5, -44, -6, -48, -20, -48], C.d); if (!back) { ink(ctx, [3.8, -34.6, 4.2, -31, 3.6, -28.4], 0.9); ink(ctx, [-1.6, -32.4, 1, -30.6, 3.4, -32.6], 0.8); el(ctx, 8, -34.6, 1.6, 1, C.l, 0, -0.4); el(ctx, 3.8, -22.4, 0.6, 1, mixTone(S.d, OUT, 0.5).b); }
      belt(ctx, F, -19.6, 2.4, mixHex(L.pants, '#17130f', 0.35), '#ffd257', 1.8);
    } else if (st === 'clown') {
      if (back) { poly(ctx, [-8.4, -46, -5, -46, 2.4, -24, -0.4, -22], C.b, 1.2); poly(ctx, [8.4, -46, 5, -46, -2, -24, 0.8, -22], C.b, 1.2); } else { poly(ctx, [-5.6, -46, -2, -46, -1.4, -18, -5, -18], C.b, 1.2); poly(ctx, [11, -46, 7.8, -46, 8, -18, 11, -18], C.b, 1.2); [-30.6, -23.6].forEach(function (y, n) { for (i = 0; i < 6; i++) el(ctx, 3.2 + cos(i * 1.05) * 1.7, y + sin(i * 1.05) * 1.6, 1.2, 1.2, n ? '#58b947' : '#e8483f', 0.7); el(ctx, 3.2, y, 1.6, 1.5, n ? '#7fd46a' : '#ff7a6a'); }); }
      belt(ctx, F, -20, 4, L.pants);
    } else if (st === 'varsity') {
      if (back) { ctx.save(); ctx.translate(0.4, -27); star5(ctx, 0, 0, 6, U.b, 1.2); star5(ctx, 0, 0, 3, T.b, 0.8); ctx.restore(); }
      else { line(ctx, 3.8, -42, 4.2, -8, OUT, 1.4); buttons(ctx, 5, -34, 4, 4, 0.9, '#f4efe2'); ctx.save(); ctx.font = '900 9px Impact, "Arial Black", sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 1.5; ctx.strokeStyle = OUT; ctx.fillStyle = U.b; i = 'AHMTUWVX'.charAt(Math.floor(sd) % 8); ctx.strokeText(i, 8.8, -27.4); ctx.fillText(i, 8.8, -27.4); ctx.restore(); poly(ctx, [6.4, -23, 10.8, -25, 11, -23.4, 6.6, -21.4], T.d, 0.8); }
      ribs(ctx, F, T); ink(ctx, [-20, -18.2 + F.by, 0, -15.6 + F.by, 20, -18.2 + F.by], 0.9, U.b);
    } else if (st === 'sequin') { if (!back) { shape(ctx, [-3.4, -47, 0, -40, 3.6, -31, 7, -40, 9, -47, 2, -48, -3.4, -47], S.b, 1.2); shape(ctx, [-3.4, -47, 0, -40, 3.4, -36, 5, -41, 8, -46, 2, -48, -3.4, -47], S.d); } belt(ctx, F, -20.2, 2.8, '#2f2740', '#ffd257', 2.8); }
    else if (st === 'hawaii') { if (!back) { shape(ctx, [-3, -47, 1, -39, 3.8, -33, 6.6, -39, 8.6, -47, 2, -48, -3, -47], S.d, 1); line(ctx, 3.9, -33, 4.4, -10, OUT, 1.4); buttons(ctx, 5.2, -29, 3, 4.6, 0.75, '#fffaf0'); } stitch(ctx, [-20, -18.4 + F.by, 0, -15.6 + F.by, 20, -18.4 + F.by], T.l); }
    else if (st === 'shawl') { for (i = 0; i < 14; i++) { el(ctx, -9 + (i * 5.3) % 20, -27 + (i * 3.7) % 12, 0.9, 0.9, i & 1 ? '#fff3c9' : U.b); } if (!back) { line(ctx, 3.8, -30, 4.2, -8, OUT, 1); } }
    else if (st === 'pirate') {
      if (back) { ink(ctx, [0.6, -40, 1.2, -30, 0.4, -14], 1.1); ink(ctx, [-6, -37, -3.6, -28, -5.4, -18], 1.2, '#ffd257'); ink(ctx, [7.4, -37, 5.4, -28, 6.8, -18], 1.2, '#ffd257'); belt(ctx, F, -21.6, 2.2, L.shirt2 || '#d8423c'); }
      else { inside(ctx, W.b, -1.8, 9); shape(ctx, [0, -47, 2, -38, 3.8, -29.6, 5.6, -38, 7.4, -47, 3, -48, 0, -47], S.d, 0.9); hatch(ctx, [1.6, -36, 5.8, -34.6, 5.8, -36, 1.8, -34.6, 2.4, -33.4, 5.2, -32, 5.2, -33.4, 2.6, -32], 0.7, '#8a6a42'); for (i = 0; i < 3; i++) { y = -32 + i * 3; shape(ctx, [3.8, y, 1, y - 2, -0.6, y + 0.6, 0, y + 2.4, 1.6, y + 1.4, 2.6, y + 3, 3.8, y + 1.4, 5.2, y + 3, 6, y + 1.4, 8, y + 2.4, 8, y + 0.4, 6.4, y - 2, 3.8, y], '#ffffff', 0.8); }
        belt(ctx, F, -24.6, 5.4, L.shirt2 && L.shirt2 !== L.shirt ? L.shirt2 : '#d8423c'); ink(ctx, [-20, -21.6 + F.by, 0, -18.6 + F.by, 20, -21.8 + F.by], 0.7); belt(ctx, F, -22.8, 2.4, '#3a2417', '#ffd257', 3.2); lapels(ctx, T, '#ffd257'); ink(ctx, [-3.2, -26, -2.8, -20, -3.4, -8], 1.3, '#ffd257'); ink(ctx, [9.8, -26, 9.4, -20, 10, -8], 1.3, '#ffd257'); buttons(ctx, -4.8, -30, 3, 4.4, 1, '#ffd257'); }
    } else if (st === 'lucha') { belt(ctx, F, -23.6, 6, C.b); if (!back) { el(ctx, 3.6, -18.2 + F.by, 5, 4, '#ffc83a', 1.4); el(ctx, 3.6, -18.2 + F.by, 3.6, 2.8, '#fff0a8', 0.9); star5(ctx, 3.6, -18.2 + F.by, 2.6, U.b === '#fffaf0' ? '#d8423c' : U.b, 0.8); poly(ctx, [-5, -21 + F.by, -2.4, -20 + F.by, -2.4, -15.6 + F.by, -5, -16.6 + F.by], '#ffc83a', 1); poly(ctx, [12, -21 + F.by, 9.6, -20 + F.by, 9.6, -15.6 + F.by, 12, -16.6 + F.by], '#ffc83a', 1); } else hatch(ctx, [-2, -20.6, 2.6, -17, 2.6, -20.6, -2, -17], 1.1, '#fffaf0'); }
    else if (st === 'viking') {
      var H = tone(L.shirt); if (back) { shape(ctx, [-20, -48, 20, -48, 20, -30, 20, -8, 0, -4, -20, -8, -20, -30, -20, -48], H.b); fur(ctx, [-8, -40, -3, -37, 2, -39, 7, -36, -9, -32, -4, -30, 1, -32, 6, -29, -6, -25, -1, -24, 4, -25, 9, -24], H); }
      else { shape(ctx, [-20, -48, -3, -48, -2.4, -34, -5, -8, -20, -8, -20, -30, -20, -48], H.b, 1.2); shape(ctx, [20, -48, 9, -48, 8.4, -34, 10, -8, 20, -8, 20, -30, 20, -48], H.b, 1.2); fur(ctx, [-6, -40, -8, -36, -5, -32.6, -8, -28, -5, -24, 10.6, -40, 11.4, -34, 10.8, -28, 11.4, -23], H); hatch(ctx, [-2, -31, 8, -28.4, 8, -31, -2, -28.4], 1, '#6b4a2c'); }
      belt(ctx, F, -22.4, 4.8, '#5a3a20', back ? null : '#c9ced6', 3.4); for (i = -4; i < 5; i++) if (back || i < -0 || i > 1) el(ctx, i * 3.4 + 0.6, -18.2 + F.by - abs(i) * 0.36, 1, 1, '#ffd257', 0.7);
    } else if (st === 'labcoat') {
      if (back) { ink(ctx, [0.6, -40, 1.2, -30, 0.4, -14], 0.9); belt(ctx, F, -25, 2.4, '#e4e0d2'); el(ctx, -4, -22.4, 0.8, 0.8, '#b9b2a2', 0.7); el(ctx, 5, -22.4, 0.8, 0.8, '#b9b2a2', 0.7); }
      else { inside(ctx, U.b, -1.4, 8.4); line(ctx, 3.6, -40, 3.8, -8, OUT, 0.9); poly(ctx, TIE2, '#3a3f58', 1.1); belt(ctx, F, -19.6, 2.4, '#3a2a1c', '#ffd257', 1.8); shape(ctx, [-20, -48, -1.4, -48, -0.6, -32, -2.8, -8, -20, -6, -20, -30, -20, -48], T.b, 1.3); shape(ctx, [20, -48, 8.4, -48, 7.8, -32, 10, -8, 20, -6, 20, -30, 20, -48], T.b, 1.3); lapels(ctx, T, '#c9c3b2'); poly(ctx, [8.8, -29.4, 12, -29.8, 12, -25, 9, -24.6], '#ffffff', 1); line(ctx, 9.8, -32, 9.8, -28.4, '#e8483f', 1.4); line(ctx, 11.2, -32.2, 11.2, -28.6, '#3d7fe0', 1.4); }
      shape(ctx, [-5, -24, -3, -26, -1.6, -23.4, 0, -22.6, -2, -20, -5, -19, -5, -21.6, -7, -22.4, -5, -24], '#9bd63f'); el(ctx, -0.6, -18.6, 0.9, 1.1, '#9bd63f'); el(ctx, back ? 5 : 10, -20, 2, 1.4, 'rgba(150,90,40,.5)', 0, 0.4); el(ctx, back ? 3 : 9.4, -34.6, 1.2, 1, '#b06ad8');
    } else if (st === 'stunt') { // cream racing suit with a chevron, a star yoke and side stripes
      shape(ctx, [-20, -48, 20, -48, 20, -40, 20, -33, 3.6, -25, -20, -33, -20, -40, -20, -48], C.b, 1.1); for (i = -3; i < 5; i++) star5(ctx, i * 4 + (back ? 0 : 1.6), -35.4 + abs(i - 0.7) * -0.9 + (i & 1) * 2.2, 1.5, '#fffaf0'); ink(ctx, [-20, -30, 3.6, -21.4, 20, -30], 2.6, '#ffc83a'); ink(ctx, [-20, -31.4, 3.6, -22.8, 20, -31.4], 0.7); ink(ctx, [-20, -28.6, 3.6, -20, 20, -28.6], 0.7); ink(ctx, [-20, -26, 3.6, -17.4, 20, -26], 2.2, C.b);
      if (!back) { line(ctx, 3.8, -46, 4.2, -8, OUT, 2); stitch(ctx, [3.8, -46, 4, -28, 4.2, -12], '#e4e9f0'); el(ctx, 3.8, -33, 0.9, 1.4, '#e4e9f0', 0.8); } belt(ctx, F, -20, 3, '#2b2f55', '#ffc83a', 3);
    } else if (st === 'trench') {
      if (back) { ink(ctx, [-10, -33, 0, -29, 10, -33], 1.3); ink(ctx, [0.6, -26, 1, -20, 0.6, -14], 1); }
      else { shape(ctx, [-2, -47, 1, -40, 3.8, -33, 6.6, -40, 8.4, -47, 3, -48, -2, -47], W.b, 1); poly(ctx, [2, -40, 5.6, -40, 5, -36, 4.6, -33, 3.2, -33, 2.8, -36], '#2f3a55', 1); ink(ctx, [-20, -34, -3, -31, 0, -29], 1); lapels(ctx, T, T.l); ink(ctx, [6, -28, 6.8, -20, 6.4, -8], 1.3); buttons(ctx, 0.8, -28.6, 1, 1, 1, '#3a2a1c'); buttons(ctx, 9.2, -29.6, 1, 1, 1, '#3a2a1c'); }
      belt(ctx, F, -24.6, 3.6, mixHex(L.shirt, '#17130f', 0.3), back ? null : '#e8b84a', 3); if (!back) poly(ctx, [6.6, -20 + F.by, 9.4, -20.6 + F.by, 10.4, -12 + F.by, 7.8, -11.4 + F.by], tone(L.shirt).d, 1.1);
    }
  }
  var SKINNY = { bare: 1, crop: 1, lucha: 1, viking: 1, tank: 1, commando: 1 }; // styles painted onto bare skin
  function folds(ctx, F) { // the big shadow and the creases on any body
    ctx.fillStyle = 'rgba(24,14,40,.34)'; ctx.beginPath(); ctx.moveTo(-20, -46); ctx.lineTo(12, -46); ctx.quadraticCurveTo(6, -38, -4, -37.6); ctx.quadraticCurveTo(-6, -27, -1, -20.6 + F.by); ctx.lineTo(20, -20.6 + F.by); ctx.lineTo(20, -6); ctx.lineTo(-20, -6); ctx.closePath(); ctx.fill();
    ink(ctx, [-7.6, -22, -4, -22.4, -1.6, -20.4], 0.9); ink(ctx, [9.4, -24, 7.8, -23.4, 6.8, -21.6], 0.9);
    ink(ctx, [-7.4, -35.6, -5.4, -34.8, -4, -32.8], 0.8); ink(ctx, [8.4, -35, 7.4, -33.6, 7.2, -31.6], 0.8); ink(ctx, [-7.8, -19.6, -5, -20, -3, -18.4], 0.7); ink(ctx, [8.8, -20.6, 7.8, -20, 7, -18.6], 0.7);
    hatch(ctx, [-7.6, -29, -5.6, -27, -7.8, -27, -5.4, -24.6, -7.8, -25, -5.8, -23, -3.6, -38, -2, -36.2, -5, -38.2, -3.2, -36, -6.4, -38.2, -4.6, -36], 0.45, 'rgba(20,12,24,.55)');
  }
  function torso(ctx, L, S, z, back, role, t, cls) {
    var st = L.shirtStyle, T = SKINNY[st] === 1 ? S : tone(st === 'shirttie' ? '#f6f2e6' : st === 'clown' || st === 'stunt' ? L.shirt2 || '#f4efe2' : L.shirt), U = tone(L.shirt2 || '#f4efe2'), i, CL, CR;
    if (P.mon) { monTorso(ctx, L, S, back); trim(ctx, L, back, role); return; }
    var F = form(L), a = F.b, open = L.skirt && st === 'dress' || COATS.hasOwnProperty(st) && st !== 'tux'; P.form = a;
    if (z && !L.skirt && SKINNY[st] !== 1 && !COATS.hasOwnProperty(st)) { ctx.save(); ctx.translate(0, F.by); ctx.scale(F.hip, 1); poly(ctx, HEM, T.b, 2); ctx.restore(); }
    torsoPath(ctx); ctx.fillStyle = T.b; ctx.fill();
    ctx.save(); ctx.clip();
    if (st === 'flannel') {
      plaid(ctx, T);
      if (back) { ink(ctx, [-9, -36.6, 0, -35, 9, -36.6], 0.9); stitch(ctx, [-9, -35.8, 0, -34.2, 9, -35.8], T.l); ink(ctx, [0, -35.4, 0.8, -28, 0, -19], 0.8); }
      else { line(ctx, 3.4, -43, 4, -9, OUT, 1.2); line(ctx, 5.9, -41, 6.3, -9, OUT, 0.9); stitch(ctx, [3, -38, 3.3, -28, 3.5, -17], T.l); stitch(ctx, [6.5, -37, 6.7, -28, 6.8, -17], T.l); for (i = 0; i < 5; i++) { el(ctx, 4.9 + i * 0.05, -36 + i * 4.4, 0.7, 0.7, '#f4efe2', 0.7); el(ctx, 4.9 + i * 0.05, -36 + i * 4.4, 0.22, 0.22, '#8a7c62'); } }
    } else { if (PRINTS[st] === 1) print(ctx, L, st, T, st === 'sequin' ? Math.floor(t * 5) % 4 : 0); wear(ctx, L, F, st, T, U, S, z, back); }
    folds(ctx, F);
    if (F === FORMS.big && SKINNY[st] !== 1) { ink(ctx, [15.6, -24, 11, -22, 7.6, -23.6], 0.9); ink(ctx, [16, -20, 12, -19, 9, -20.4], 0.8); ink(ctx, [13, -31, 9.6, -28.6, 6.6, -29], 0.8); shape(ctx, [-13, -17, 2, -11.6, 15, -17, 14, -11, 2, -7, -12, -11, -13, -17], 'rgba(24,14,40,.3)'); }
    if (F === FORMS.curvy) shape(ctx, [-1, -31, 5, -27.6, 11, -32, 8, -28, 5.6, -26, 2, -27.6, -1, -31], 'rgba(24,14,40,.3)');
    curve(ctx, a.slice(16), true); ctx.lineWidth = 2.6; ctx.strokeStyle = T.l; ctx.globalAlpha *= 0.8; ctx.stroke(); ctx.globalAlpha /= 0.8; // rim light down the front
    if (z) { el(ctx, 7.4, -23, 1.6, 2, 'rgba(60,14,26,.5)'); el(ctx, 5.4, -20, 0.8, 1, 'rgba(60,14,26,.55)'); el(ctx, 1.6, -31, 2, 1.2, 'rgba(70,60,20,.4)', 0, 0.4); shape(ctx, [6.4, -30.6, 8.4, -29.6, 10.6, -31, 9.8, -28.8, 10.6, -26.6, 8.4, -27.6, 6.6, -26.4, 7.4, -28.4, 6.4, -30.6], SKINNY[st] === 1 && st !== 'tank' && st !== 'commando' ? '#6d1f33' : S.b, 1); }
    if (L.gear === 'bandolier') bandolier(ctx, back, z);
    ctx.restore();
    if (!back) {
      if (st === 'flannel') { if (!z) shape(ctx, [-7, -33, -4, -32.4, -1, -33, -1, -29, -1.4, -26.6, -4, -25.4, -6.6, -26.6, -7, -29, -7, -33], null, 0.8); if (!z) { ink(ctx, [-7, -31.2, -4, -30.4, -1, -31.2], 0.9); el(ctx, -4, -30.2, 0.55, 0.55, '#f4efe2', 0.6); stitch(ctx, [-6.5, -29.6, -6.2, -26.4, -4, -26], T.l); stitch(ctx, [-4, -26, -1.8, -26.4, -1.5, -29.6], T.l); shape(ctx, [-1, -43, 2, -39.6, 4.4, -39, 6, -40.6, 6.6, -43, 3, -45, -1, -43], '#e9e4d6', 1); ink(ctx, [0.6, -41, 3, -39.4, 5.6, -41.4], 0.5, '#a9a294'); } shape(ctx, CL = [-3, -43.6, 0, -40, 3.6, -38.4, 2.4, -36.6, 0.4, -36.4, -4.6, -39, -5.4, -42.6, -4, -44, -3, -43.6], T.b); cloth(ctx, CL, T, -0.5); shape(ctx, CL, null, 1.1); shape(ctx, CR = [7.4, -43.6, 6, -40, 4.2, -38.4, 6.4, -36.6, 8, -37, 9.6, -40, 8.8, -43, 8, -44, 7.4, -43.6], T.b); cloth(ctx, CR, T, 0.5); shape(ctx, CR, null, 1.1); }
      else if (st === 'shirttie' || st === 'police' || st === 'hawaii' || st === 'camo' || st === 'blouse' || st === 'sweatervest' || st === 'labcoat') wings(ctx, st === 'sweatervest' || st === 'labcoat' ? tone('#f6f2e6') : T);
      else if (st === 'trench' || st === 'jacket' || st === 'turnout' || st === 'stunt') { CL = st === 'stunt' ? tone(L.shirt) : T; shape(ctx, [-6.6, -47, -8.4, -42, -6.2, -36.6, -3, -36, 0.4, -34.6, -1, -40, -2, -47], CL.b, 1.4); shape(ctx, [9.4, -47, 12, -42, 10.6, -36.8, 8.4, -36, 6.8, -34.6, 7, -40, 7.4, -47], CL.b, 1.4); ink(ctx, [10.4, -46, 11.4, -42, 10, -37.6], 0.9, CL.l); }
      else if (st === 'chef') { shape(ctx, [-5.4, -43, -2, -36, 3, -34.6, 8, -36, 10, -43, 6, -39, 3, -39, -1, -39.4, -5.4, -43], '#e8483f', 1.2); poly(ctx, [2, -36, 5, -36, 7.4, -30.4, 4.4, -31.6, 2, -29.6], '#e8483f', 1.2); }
      else if (st === 'hoodie') { shape(ctx, [-9.4, -44, -9, -37, -2, -34.6, 1.6, -33.4, 3.8, -33.8, 6, -33.4, 9.4, -35, 12.4, -38, 11, -44, 6, -40, 3.8, -38, 0, -40, -5, -45, -9.4, -44], T.b, 1.5); ink(ctx, [-7.4, -40, -3, -36.4, 2.4, -35.4], 0.8, T.l); line(ctx, 1.2, -34.6, 0.6, -28, '#fffaf0', 1.3); line(ctx, 6.6, -34.6, 7.2, -28.6, '#fffaf0', 1.3); el(ctx, 0.6, -27.6, 0.8, 1.1, '#fffaf0', 0.6); el(ctx, 7.2, -28.2, 0.8, 1.1, '#fffaf0', 0.6); }
      else if (st === 'tux') { poly(ctx, [3.8, -37.4, -1.4, -40, -1.4, -34.8], '#17131c', 1.1); poly(ctx, [3.8, -37.4, 9, -40, 9, -34.8], '#17131c', 1.1); el(ctx, 3.8, -37.4, 1.4, 1.5, '#3a3446', 0.9); }
      if (st === 'sequin') star5(ctx, 3.6, -32, 3, '#fff6c9', 1.1);
    } else if (st === 'police') { ink(ctx, [-9.4, -41, -7.4, -40, -5.6, -41.4], 1.6, '#ffd257'); }
    if (st === 'shawl') {
      shape(ctx, [-13, -33, -13, -44, 0, -45, 12, -45, 11.4, -33, 8, -29, 3, -23, -3, -27, -9, -25.6, -12, -29, -13, -33], '#f7ead0', 1.7); shape(ctx, [-13, -33, -13, -43, -5, -44, -6, -33, -5, -27, -9, -25.6, -12, -29, -13, -33], '#cdb99a'); for (i = 0; i < 4; i++) ink(ctx, [-11 + i, -40 + i * 3.4, 0, -36 + i * 3, 10.6 - i, -40 + i * 3.4], 0.6, '#b59b76'); hatch(ctx, [-9, -26, -9.6, -22.6, -6.4, -26.2, -6.6, -22.8, -3.4, -27, -3.2, -23.6, 0, -25.4, 0.4, -21.8, 3, -23.4, 3.4, -19.6, 5.6, -26.4, 6.6, -22.8, 8.4, -29.4, 9.8, -25.8], 1, '#f7ead0'); if (!back) { el(ctx, 3.4, -34, 2, 2.4, '#c2407a', 1.2); el(ctx, 2.9, -34.8, 0.7, 0.8, '#ffb3d2'); }
    }
    if (st === 'clown') for (i = 0; i < 7; i++) shape(ctx, [-9 + i * 3, -43, -11.6 + i * 3.1, -38, -9.4 + i * 3.1, -35.4 + sin(i * 0.52) * 2, -7.4 + i * 3.1, -34 + sin(i * 0.52) * 2, -6 + i * 3.1, -36 + sin(i * 0.52) * 2, -5 + i * 3, -39, -6 + i * 3, -43], i & 1 ? '#ffd257' : '#fffaf0', 1.2);
    if (open) { curve(ctx, a.slice(0, 14), true); ctx.lineWidth = 1.7 * K; ctx.strokeStyle = OUT; ctx.stroke(); curve(ctx, a.slice(16), true); ctx.stroke(); } // the skirt or coat carries on below
    else { torsoPath(ctx); ctx.lineWidth = 1.7 * K; ctx.strokeStyle = OUT; ctx.stroke(); }
    if (z && role !== 'cook' && role !== 'serve') { if (!back) { poly(ctx, HOLE, '#4a1538', 1.6); ctx.save(); ctx.clip(); ink(ctx, [-8, -29, -4, -27.6, 1, -28.8], 1.3, '#e9e0b0'); ink(ctx, [-8, -26, -4, -24.8, 1, -26], 1.3, '#e9e0b0'); ink(ctx, [-8, -28.3, -4, -26.9, 1, -28.1], 0.4, '#8f8358'); ctx.restore(); ink(ctx, [-7.6, -28.4, -9, -27.6, -9, -26], 0.6); ink(ctx, [-1.8, -23, -1.2, -21.6, -1.8, -20.6], 0.6); } if (cls === 'gutbuster') { line(ctx, 4, -31, 4, -20, OUT, 1.3); for (i = 0; i < 4; i++) line(ctx, 2, -30 + i * 3, 6, -30 + i * 3, OUT, 1.1); } }
    P.form = null; trim(ctx, L, back, role); gearOn(ctx, L, z, back);
  }
  // ---------- gear: things worn over the clothes. bandolier, medal, scarf and chain lie on the chest, the rest hangs on the back ----------
  function bandolier(ctx, back, z) {
    var i, x, y, n = 9, x0 = back ? 11 : -11, x1 = back ? -10 : 11, y0 = -42, y1 = -21, an = Math.atan2(y1 - y0, x1 - x0); line(ctx, x0, y0, x1, y1, OUT, 8.6); line(ctx, x0, y0, x1, y1, '#7a4a24', 4);
    for (i = 0; i < n; i++) { if (z && (i === 3 || i === 7)) continue; x = x0 + (x1 - x0) * (i + 0.5) / n; y = y0 + (y1 - y0) * (i + 0.5) / n; ctx.save(); ctx.translate(x, y); ctx.rotate(an); shape(ctx, [-1.1, 2.8, -1.1, -1.6, -0.7, -2.4, 0, -4.4, 0.7, -2.4, 1.1, -1.6, 1.1, 2.8, 0, 3.4, -1.1, 2.8], '#f2bd34', 1); ink(ctx, [0.5, 2.2, 0.5, 0, 0.4, -2], 0.6, '#fff0a8'); ink(ctx, [-1.1, -1.4, 0, -1, 1.1, -1.4], 0.6, '#a8741a'); ctx.restore(); }
  }
  function gearOn(ctx, L, z, back) {
    var g = L.gear, i, T;
    if (g === 'medal' && !back) { poly(ctx, [-3.4, -40, -0.8, -40.6, 4.8, -29, 3.2, -28], '#d8423c', 1); poly(ctx, [9.6, -40, 7.4, -40.6, 3, -29, 5, -28], '#3d7fe0', 1); el(ctx, 4, -25.6, 3.7, 3.7, '#ffc83a', 1.3); el(ctx, 4, -25.6, 2.6, 2.6, '#ffe27a', 0.7); star5(ctx, 4, -25.5, 1.9, '#d99a1a'); if (z) ink(ctx, [5.8, -28.6, 4, -26, 5, -22.6], 0.9); }
    else if (g === 'chain' && !back) { for (i = 0; i < 11; i++) if (!z || i !== 7) el(ctx, -4.4 + i * 1.6, -38 + sin((i + 0.5) / 11 * PI) * 9.4, 1.2, 1, '#ffc83a', 0.9, i * 0.4); el(ctx, 3.8, -25.6, 2.8, 3, '#ffc83a', 1.2); poly(ctx, [3.8, -27.6, 5.4, -25.8, 3.8, -23.6, 2.2, -25.8], '#8fe6f4', 0.8); el(ctx, 3.3, -26.3, 0.5, 0.5, '#ffffff'); }
    else if (g === 'scarf') {
      T = tone(L.shirt2 && L.shirt2 !== L.shirt ? L.shirt2 : '#c8402f'); var a = back ? [2, -40, 1, -32, 2.4, -24 + (z ? 2 : 0), 5, -23, 7.4, -24.6, 6.4, -32, 7, -40] : [5.4, -38, 7.6, -31, 6, -23, 8.6, -21.8, 11.4, -23.4, 12, -31, 9.6, -38];
      shape(ctx, a, T.b, 1.5); for (i = 0; i < 3; i++) ink(ctx, back ? [1.4, -34 + i * 3.6, 4, -33 + i * 3.6, 6.8, -34.4 + i * 3.6] : [6.8, -33.6 + i * 3.6, 9, -32.4 + i * 3.6, 11.6, -34 + i * 3.6], 1.3, i & 1 ? '#fffaf0' : T.d); hatch(ctx, back ? [2.6, -24, 2.4, -21, 4.4, -23.4, 4.4, -20.4, 6.4, -24, 6.8, -21] : [6.6, -22.8, 6.2, -20, 8.4, -22, 8.4, -19.2, 10.6, -23, 11, -20.4], 0.9, T.b);
      shape(ctx, [-9.6, -42, -10.4, -37, -6, -35, 1, -32.6, 8, -34.6, 12, -37, 10.4, -42, 6, -47, 0, -47, -7, -47, -9.6, -42], T.b, 1.6); shape(ctx, [-9.6, -42, -10, -37.4, -6, -35.4, -3, -34, -5, -38, -4, -43, -7, -46, -9.6, -42], T.d); ink(ctx, [-8, -39.6, 0, -35.6, 10, -39.4], 1); for (i = 0; i < 4; i++) ink(ctx, [-6 + i * 4.4, -40.4 + sin(i) * 1.4, -5.4 + i * 4.4, -38, -6.6 + i * 4.6, -35.4 + sin(i) * 0.8], 1.3, '#fffaf0');
    } else if ((g === 'jetpack' || g === 'backpack') && !back) { poly(ctx, [-7.6, -43, -5, -43.6, -2.6, -30, -4.6, -20, -7, -20.4, -5.4, -30], g === 'jetpack' ? '#8a5a2c' : tone(gearCol(L)).d, 1.2); poly(ctx, [9.4, -43, 11.4, -41, 11.6, -30, 11, -21, 9.2, -21, 9.6, -30], g === 'jetpack' ? '#8a5a2c' : tone(gearCol(L)).d, 1.2); if (g === 'jetpack') { line(ctx, -4, -27, 10, -26.4, OUT, 4.4); line(ctx, -4, -27, 10, -26.4, '#8a5a2c', 1.8); el(ctx, 3.8, -26.6, 2.1, 2.1, '#d6dce2', 1.1); el(ctx, 3.8, -26.6, 1, 1, '#e8483f', 0.7); } }
    else if (g === 'guitar') { if (!back) { line(ctx, -9, -42, 11, -22, OUT, 5); line(ctx, -9, -42, 11, -22, '#d8423c', 2.2); stitch(ctx, [-9, -42, 1, -32, 11, -22], '#fffaf0'); } }
    else if (g === 'cape' && !back) { T = tone(gearCol(L)); shape(ctx, [-11.6, -42, -11, -37, -6, -36, 0, -33.4, 3.8, -35.4, 7.6, -33.4, 10.4, -36, 13, -38, 12, -43, 8, -40, 3.8, -38.6, -2, -40, -7, -46, -11.6, -42], T.b, 1.5); el(ctx, 3.8, -35.8, 1.9, 1.9, '#ffc83a', 1.1); el(ctx, 3.4, -36.3, 0.6, 0.6, '#ffffff'); }
  }
  function gearCol(L) { return L.shirt2 && L.shirt2 !== L.shirt && L.shirt2 !== '#f4efe2' ? L.shirt2 : '#c22f3a'; }
  var ONBACK = { cape: 1, jetpack: 1, backpack: 1, guitar: 1 };
  function gearBack(ctx, L, S, z, back) {
    var g = L.gear; if (ONBACK[g] !== 1) return; var F = form(L), d = back ? 0 : -F.sw + 7, flap = g === 'cape' ? P.lnx * 0.03 : 0; // a cape swings with the steps
    ctx.save(); ctx.translate(d, back ? 0 : P.y); if (flap) ctx.transform(1, 0, flap, 1, flap * 40, 0);
    bake(ctx, L, ['gear', z, back].join(), -34, -60, 68, 60, function (c) { hung(c, L, F, g, z, back); }); ctx.restore();
  }
  function hung(ctx, L, F, g, z, back) {
    var T = tone(gearCol(L)), i, w = F.sw - 7, a, hem = z ? [2.6, -2.4, 3, -2, 2.6, -1.6] : [1, 0.4, 1, 0.4, 1, 0];
    if (g === 'cape') {
      if (back) { a = [-6, -45, -11 - w, -43, -12 - w, -34, -13 - w, -20, -15 - w, -9]; for (i = 0; i < 6; i++) a.push(-13 + i * 5 - w * (1 - i / 3), -6 + hem[i], -10 + i * 5 - w * (1 - i / 3), -8.4 + hem[5 - i] * 0.8); a.push(13 + w, -20, 11 + w, -34, 10 + w, -43, 6, -45, 0, -47, -6, -45); }
      else a = [-6, -46, -13 - w, -44, -14.6 - w, -34, -17 - w, -20, -19 - w, -8 + hem[0], -15 - w, -5 - hem[1], -11, -7.6 + hem[3], -6, -5 + hem[2], -2, -8, 5, -5 - hem[1], 11 + w, -8 + hem[0], 12 + w, -20, 9 + w, -34, 6, -46];
      shape(ctx, a, back ? T.b : T.d, 1.8); ctx.save(); curve(ctx, a); ctx.clip();
      if (back) { shape(ctx, [-30, -48, -7, -46, -9, -30, -8, -2, -30, -2, -30, -20, -30, -48], T.d); for (i = 0; i < 3; i++) shape(ctx, [-4 + i * 6, -8, -3 + i * 5, -24, -1.6 + i * 3.4, -38, -0.8 + i * 5, -22, -1 + i * 6.4, -4, -3 + i * 6, -2, -4 + i * 6, -8], T.d); ink(ctx, [11.4 + w, -40, 11 + w, -26, 14 + w, -10], 1.6, T.l); star5(ctx, 1, -29, 5.6, '#ffc83a', 1.3); } else { shape(ctx, [-30, -48, -11 - w, -46, -13 - w, -26, -15 - w, -2, -30, -2, -30, -20, -30, -48], T.b); ink(ctx, [-13 - w, -40, -15 - w, -24, -16 - w, -8], 0.9); }
      if (z) { el(ctx, back ? -5 : -14 - w, -16, 1.5, 2, '#2a1a22', 0.8); el(ctx, back ? 7 : -16 - w, -12, 1.1, 1.4, '#2a1a22', 0.8); } ctx.restore(); curve(ctx, a); ctx.lineWidth = 1.8 * K; ctx.strokeStyle = OUT; ctx.stroke();
      if (back) shape(ctx, [-8, -45, -9, -41, -4, -39.6, 0, -38, 5, -39.6, 9, -41, 7.6, -45, 0, -48, -8, -45], T.l, 1.4);
    } else if (g === 'jetpack') {
      var M = tone('#b9bfc7'); (back ? [-5.4, 5.8] : [-10.6]).forEach(function (x, n) {
        shape(ctx, [x - 3, -20, x - 3.4, -14.6, x - 1.8, -13, x, -11, x + 1.8, -13, x + 3.4, -14.6, x + 3, -20], '#ff9a2e', 1.1); shape(ctx, [x - 1.6, -18, x - 1.4, -15, x, -13.6, x + 1.4, -15, x + 1.6, -18], '#fff0a8'); poly(ctx, [x - 2.8, -22, x + 2.8, -22, x + 4, -17.4, x - 4, -17.4], '#5a5f68', 1.3);
        shape(ctx, [x - 4.6, -23, x - 5.2, -34, x - 4.4, -40, x - 3, -46, x, -47, x + 3, -46, x + 4.4, -40, x + 5.2, -34, x + 4.6, -23, x, -20.6, x - 4.6, -23], M.b, 1.6); shape(ctx, [x - 4.4, -23, x - 5, -34, x - 4.2, -40, x - 3, -45, x - 1.4, -45.6, x - 2.6, -36, x - 1.6, -21.6, x - 4.4, -23], M.d); ink(ctx, [x + 2.6, -42, x + 3.6, -34, x + 3, -26], 1.4, '#ffffff'); shape(ctx, [x - 4.4, -40, x - 3, -46, x, -47, x + 3, -46, x + 4.4, -40, x, -38, x - 4.4, -40], '#d8322c', 1.2); el(ctx, x + 1.4, -43.4, 1.2, 0.9, '#ff9a86');
        ink(ctx, [x - 4.9, -27.4, x, -25, x + 4.9, -27.4], 2.4, '#ffc83a'); ink(ctx, [x - 4.9, -28.8, x, -26.4, x + 4.9, -28.8], 0.8); ink(ctx, [x - 4.9, -26, x, -23.6, x + 4.9, -26], 0.8); [-34].forEach(function (y) { el(ctx, x - 2.6, y, 0.6, 0.6, OUT); el(ctx, x + 2.6, y, 0.6, 0.6, OUT); }); if (z) { ink(ctx, [x - 1, -37, x + 1.6, -34, x - 0.6, -32, x + 1, -29.6, x + 0.4, -29], 1.2); el(ctx, x + 2, -31, 1.5, 1, '#8a5a30'); }
      }); if (back) { poly(ctx, [-2.4, -36, 3, -36, 3, -26, -2.4, -26], '#8a5a2c', 1.3); el(ctx, 0.3, -31, 1.7, 1.7, '#fffaf0', 1); line(ctx, 0.3, -31, 1.2, -32, '#d8322c', 0.7); }
    } else if (g === 'backpack') {
      if (back) { shape(ctx, [-9.4, -22, -10.6, -34, -8, -41, 0, -46, 8.6, -41, 11, -34, 10, -22, 0, -17, -9.4, -22], T.b, 1.7); shape(ctx, [-9.2, -22, -10.2, -34, -8, -41, -5.6, -42.4, -7, -34, -4.6, -20.4, -7, -20, -9.2, -22], T.d); shape(ctx, [-6, -22, -7, -28, -5.6, -30.4, 0.4, -28.6, 6.6, -30.4, 8, -28, 7, -22, 0, -18.8, -6, -22], mixTone(T.b, T.l, 0.35).b, 1.3); stitch(ctx, [-5.4, -28.6, 0.4, -26.8, 6.6, -28.6], '#fffaf0'); ink(ctx, [-9, -36, 0, -32.6, 9.6, -36], 1.1); el(ctx, 0.6, -33.6, 1, 1.6, '#ffc83a', 0.8); ink(ctx, [-2.4, -43.6, 0, -47, 2.8, -43.6], 1.6); shape(ctx, [-9.6, -42.6, -11, -45, -9, -47, 0, -49, 9, -47, 11.4, -45, 9.8, -42.6, 0, -40, -9.6, -42.6], '#6d8f4a', 1.4); ink(ctx, [-5, -47, -6, -44.6, -5, -42], 1.2, '#5a3a20'); ink(ctx, [5.4, -47, 6.6, -44.6, 5.6, -42], 1.2, '#5a3a20'); if (z) { ink(ctx, [2, -40, 4, -37, 2.6, -35.6], 1); el(ctx, 5, -38, 1.8, 1.2, '#e9e0b0', 1); } }
      else { shape(ctx, [-5, -21, -13, -19.6, -16.4, -24, -18, -32, -15.4, -39, -12, -43.6, -5, -43], T.b, 1.7); shape(ctx, [-8, -20.4, -13, -20, -16, -24, -17.4, -31, -15.6, -37, -13.6, -30, -12, -24, -8, -20.4], T.d); shape(ctx, [-14, -23, -18.4, -23, -18.6, -27, -18, -30.6, -14, -30.4, -13, -27, -14, -23], mixTone(T.b, T.l, 0.35).b, 1.2); el(ctx, -11, -44.6, 4.6, 2.7, '#6d8f4a', 1.4); el(ctx, -14, -44.6, 1.6, 2.1, '#567539', 0.9); }
    } else {
      ctx.save(); if (back) { ctx.translate(2.6, -26); ctx.rotate(-0.95); } else { ctx.translate(-9, -24); ctx.rotate(-0.5); }
      var G = tone(L.shirt2 && L.shirt2 !== '#f4efe2' ? L.shirt2 : '#d8322c'); poly(ctx, [-1.3, -8, 1.3, -8, 1, -25, -1, -25], '#7a4a24', 1.2); hatch(ctx, [-1.2, -12, 1.2, -12, -1.2, -15, 1.2, -15, -1.1, -18, 1.1, -18, -1.1, -21, 1.1, -21], 0.6, '#e9dfc4'); shape(ctx, [-1.6, -24.6, -3, -28, -1.4, -30.6, 1, -31, 2.6, -29.4, 2.2, -27, 1.6, -24.6], G.b, 1.2); hatch(ctx, [-2.4, -27, -4, -27.4, -2.2, -29, -3.8, -29.6, 2.4, -26.6, 4, -26.4, 2.4, -28.8, 4, -28.8], 1.2, '#d6dce2');
      shape(ctx, [0, -9, 3, -6, 6.6, -9, 7, -4, 4.8, -1.4, 5, 0.6, 9.4, 5, 7, 9.6, 3, 12.4, 0, 10.6, -3, 12.4, -7, 9.6, -9.4, 5, -5, 0.6, -4.8, -1.4, -7, -4, -6.6, -9, -3, -6, 0, -9], G.b, 1.7); shape(ctx, [-6, -7, -5, -2, -3.6, 0, -6, 4, -3, 11, -7, 10, -8.8, 5, -5, 0.6, -5, -2, -7.4, -5, -6, -7], G.d); if (!back) { el(ctx, 0, 1.4, 2.2, 2.2, '#2a1a22', 1); poly(ctx, [-2.6, 6, 2.6, 6, 2.6, 7.6, -2.6, 7.6], '#d6dce2', 0.9); } else { el(ctx, 4.4, 5, 1.6, 2.6, G.l, 0, 0.3); poly(ctx, [-1.8, 1, 1.8, 1, 1.6, 6, -1.6, 6], G.d, 0.8); } if (z) { poly(ctx, [7, 8, 3.6, 7, 5, 9, 2.4, 9.4, 4.4, 12], '#5a3a20', 1); ink(ctx, [0, -30, 4, -33, 7, -31], 0.8, '#d6dce2'); } ctx.restore();
      if (back) { line(ctx, 10, -42, 7, -33, OUT, 4.6); line(ctx, 10, -42, 7, -33, '#d8423c', 2); }
    }
  }
  function trim(ctx, L, back, role) {
    if (role === 'cook' || role === 'serve') {
      var ac = role === 'cook' ? '#fffaf0' : '#d8423c';
      ctx.save(); ctx.scale(form(L).hip, 1);
      if (back) { line(ctx, -11, -27, 11, -27, OUT, 4); line(ctx, -11, -27, 11, -27, ac, 2); el(ctx, -3, -27, 3.4, 2, ac, 1.2, 0.4); el(ctx, 3, -27, 3.4, 2, ac, 1.2, -0.4); }
      else {
        ctx.beginPath(); ctx.moveTo(-5, -38); ctx.lineTo(9, -38); ctx.lineTo(11, -28); ctx.lineTo(10.5, -14); ctx.quadraticCurveTo(1, -11, -8, -14); ctx.lineTo(-9, -28); ctx.closePath();
        ctx.fillStyle = ac; ctx.fill(); ctx.lineWidth = 1.8 * K; ctx.strokeStyle = OUT; ctx.stroke();
        el(ctx, 5, -19, 2.6, 1.8, '#8bd14f'); el(ctx, -4, -24, 1.7, 1.3, '#a8325a');
        if (role === 'serve') { poly(ctx, BOWL, '#2f2740', 1.2); poly(ctx, BOWR, '#2f2740', 1.2); el(ctx, 3, -41, 1.7, 1.7, '#ffd257', 1); }
        { ink(ctx, [-3, -23, 2, -21.8, 8, -23], 1); ink(ctx, [-3, -23, -3.4, -18.6, 1.6, -17.6, 8, -18.4, 8, -23], 0.9); ink(ctx, [-6.4, -30, -5.6, -24, -6, -16], 0.8, 'rgba(24,14,40,.35)'); stitch(ctx, [-7.4, -15.6, 1, -13.4, 9.6, -15.6], 'rgba(24,14,40,.5)'); }
      }
      ctx.restore();
    } else if (role === 'guard' && !back) star5(ctx, 6, -34, 5, '#ffd257', 1.5);
    if (L.choker) line(ctx, -6, -43, 9, -43, '#1d1426', 3);
  }
  var BOWL = [3, -41, -4, -45, -4, -37], BOWR = [3, -41, 10, -45, 10, -37];

  // ---------- hair ----------
  function cap(ctx, T, back, low) {
    ctx.beginPath(); ctx.moveTo(-18.6, 3); ctx.bezierCurveTo(-21.5, -12, -12, -21.5, 1, -20.5); ctx.bezierCurveTo(14, -21, 21, -11, 18.6, back ? 3 : -4);
    if (back) { ctx.quadraticCurveTo(17, 11 + low, 9, 12 + low); ctx.quadraticCurveTo(0, 15 + low, -9, 12 + low); ctx.quadraticCurveTo(-17, 11 + low, -18.6, 3); }
    else { ctx.quadraticCurveTo(13, -9, 7, -10.5); ctx.quadraticCurveTo(-2, -7.5, -9, -9); ctx.quadraticCurveTo(-13, -4, -14, 4); }
    ctx.closePath(); ctx.fillStyle = T.b; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-10, -14); ctx.quadraticCurveTo(-3, -18, 6, -17); ctx.lineWidth = 2.4; ctx.strokeStyle = T.l; ctx.stroke();
  }

  // ---------- hats ----------

  // ---------- head ----------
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
    ctx.save(); face(ctx, L, S, z, back, mood, t, role === 'cook' ? 'toque' : role === 'clean' ? 'bandana' : L.hat, cls); ctx.restore();
  }
  function zzz(ctx, x, y, t) {
    for (var i = 0; i < 3; i++) {
      var q = (t * 0.45 + i / 3) % 1, s = 2.5 + q * 4, X = x + q * 14 + sin(q * 7) * 2, Y = y - q * 26;
      ctx.globalAlpha = sin(q * PI); ctx.beginPath(); ctx.moveTo(X - s, Y - s); ctx.lineTo(X + s, Y - s); ctx.lineTo(X - s, Y + s); ctx.lineTo(X + s, Y + s);
      ctx.lineWidth = 4.6; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 2.2; ctx.strokeStyle = '#d8f0ff'; ctx.stroke();
    }
  }

  // ---------- comic heads: three-quarter profile facing +x, one shape per type, nudged by the look's seed ----------
  // j jaw width, c chin length, f forehead height, k cheekbone, w head width, t crown width, p chin forward, q square crown
  var HEADS = {
    round: { j: 3, c: -3, f: -2, k: 3, w: 1.12, t: 0.04, p: 0, q: 0 }, egg: { j: -5, c: 1, f: 7, k: -1, w: 0.97, t: 0.06, p: 0, q: 0 }, long: { j: -1, c: 8, f: 4, k: 0, w: 0.86, t: 0, p: 1, q: 1 },
    square: { j: 7, c: 1.5, f: -1, k: 0.5, w: 1.04, t: 0.06, p: 1, q: 3 }, pear: { j: 10, c: 0.5, f: -1, k: 4.4, w: 1.04, t: -0.2, p: -1, q: 0 }, bulb: { j: -4, c: -2, f: 9, k: 0, w: 1.02, t: 0.22, p: 0, q: 0 },
    heart: { j: -6, c: 3, f: 2, k: 3.4, w: 1.02, t: 0.12, p: 0, q: 0 }, flat: { j: 5, c: -0.5, f: -6, k: 2.4, w: 1.14, t: 0.08, p: 0, q: 4 }, lantern: { j: 7, c: 7, f: -2, k: 0, w: 0.98, t: -0.08, p: 3.4, q: 1 },
    old: { j: 2, c: 3.4, f: 3, k: 3.6, w: 0.94, t: 0.1, p: 1.4, q: 0 },
    vamp: { j: -4, c: 5, f: 2.4, k: 3.4, w: 0.95, t: 0.03, p: 1.6, q: 0 }, hag: { j: -5, c: 5, f: 0, k: 2.6, w: 0.97, t: 0.02, p: 2.4, q: 0 }, sage: { j: 0, c: 3, f: 1, k: 3, w: 1, t: 0.03, p: 0, q: 0 },
    gourd: { j: 0, c: 0, f: 0, k: 0, w: 1, t: 0, p: 0, q: 0 }, skull: { j: 0, c: 0, f: 0, k: 0, w: 1, t: 0, p: 0, q: 0 }, wolf: { j: 0, c: 0, f: 0, k: 0, w: 1, t: 0, p: 0, q: 0 }, block: { j: 0, c: 0, f: 0, k: 0, w: 1.02, t: 0, p: 0, q: 0 }
  };
  var ANY = ['round', 'egg', 'long', 'square', 'pear', 'bulb', 'heart', 'flat', 'lantern'];
  var HEADOF = { granny: ['old', 'round'], jogger: ['long', 'heart'], hipster: ['long', 'egg'], builder: ['square', 'lantern'], goth: ['heart', 'egg'], nurse: ['heart', 'round'], inspector: ['long', 'bulb'], chef: ['pear', 'round'], celeb: ['heart', 'lantern'], hunter: ['lantern', 'square'] }; // for people saved before heads had names
  function rnd(L, n) { var v = sin(((L.seed || 0) + 1.7) * n * 12.9898) * 43758.5453; return v - Math.floor(v); }
  function one(L, n, a) { return a[Math.floor(rnd(L, n) * a.length)]; }
  function headName(L) { return typeof L.head === 'string' && own(HEADS, L.head) ? L.head : one(L, 3, own(HEADOF, L.type) || ANY); }
  function shapeOf(L) {
    var b = HEADS[headName(L)], s = L.seed || 0;
    return { j: b.j + sin(s * 3.1) * 0.8, c: b.c + sin(s * 5.3) * 0.8, f: b.f + sin(s * 7.7) * 0.8, k: b.k + sin(s * 2.3) * 0.5, w: b.w + sin(s * 4.1) * 0.02, t: b.t, p: b.p, q: b.q };
  }
  function curve(ctx, a, open) { // [x, y, then cx, cy, x, y ...]
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); for (var i = 2; i + 3 < a.length; i += 4) ctx.quadraticCurveTo(a[i], a[i + 1], a[i + 2], a[i + 3]); if (!open) ctx.closePath();
  }
  function shape(ctx, a, col, lw) { curve(ctx, a); if (col) { ctx.fillStyle = col; ctx.fill(); } if (lw) { ctx.lineWidth = lw * K; ctx.strokeStyle = OUT; ctx.stroke(); } }
  function ink(ctx, a, w, col) { curve(ctx, a, true); ctx.lineWidth = col ? w : w * K; ctx.strokeStyle = col || OUT; ctx.stroke(); }
  function stitch(ctx, a, col) { ctx.setLineDash(DASH); ink(ctx, a, 0.45, col); ctx.setLineDash(NODASH); }
  var DASH = [0.9, 1.3], NODASH = [];
  function hatch(ctx, a, w, col) { // many short straight strokes in one go: x0, y0, x1, y1 ...
    ctx.beginPath(); for (var i = 0; i < a.length; i += 4) { ctx.moveTo(a[i], a[i + 1]); ctx.lineTo(a[i + 2], a[i + 3]); } ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke();
  }
  var STUB = [], SIDE = [-9.4, 6, -5.8, 9.6, -8.8, 8, -4.6, 12, -8, 10.2, -3.4, 14.4, -6.6, 12.2, -2, 16.2, -4.6, 14.4, -0.4, 17.8];
  (function () { for (var i = 0; i < 80; i++) { var x = -8 + (i * 0.7549 % 1) * 21, y = 11 + (i * 0.5698 % 1) * 8.6; if (y > 12 + (x + 8) * 0.9) continue; STUB.push(x, y, x + 0.2, y + 0.6); } })();
  function skull(ctx, h) {
    var j = h.j, c = h.c, f = h.f, k = h.k, t = 1 + h.t, m = 1 + h.t * 0.4, p = h.p, q = h.q;
    ctx.beginPath(); ctx.moveTo(-2, -21 - f); ctx.bezierCurveTo((9 + q) * t, -22 - f, (16.5 + q * 0.6) * t, -17 - f - q * 0.6, 15.6 * m, -8);
    ctx.quadraticCurveTo(15.6 * m, -5, 14.4, -3.4); ctx.quadraticCurveTo(17.4 + k, 0, 16 + k * 0.8, 5); ctx.quadraticCurveTo(15.4 + k * 0.6, 9.6, 13 + j * 0.2 + p, 13.4 + c * 0.6);
    ctx.quadraticCurveTo(13.6 + j * 0.3 + p * 1.5, 19 + c, 8 + p, 19.6 + c); ctx.quadraticCurveTo(2 + p * 0.5, 20.4 + c, -3 - j * 0.6, 16.4 + c * 0.5); ctx.quadraticCurveTo(-9.4 - j * 0.7, 12.6, -11 - j * 0.35, 4);
    ctx.lineTo(-13 * m, -2); ctx.bezierCurveTo(-19 * t, -4, (-18 - q * 0.6) * t, -20 - f - q * 0.4, -2, -21 - f); ctx.closePath();
  }
  // hair: o outer contour from the forehead over the top to behind the ear, h hairline from the ear to the forehead,
  // u locks behind the head, top locks over it, len back length, e ear covered, k kind, n lines, bu bend, sw sweep to the back
  function at(a, q) { // point on a [x, y, cx, cy, x, y ...] line
    var n = (a.length - 2) / 4, s = Math.max(0, Math.min(n - 1, Math.floor(q * n))), u = q * n - s, v = 1 - u, i = s * 4;
    return [v * v * a[i] + 2 * u * v * a[i + 2] + u * u * a[i + 4], v * v * a[i + 1] + 2 * u * v * a[i + 3] + u * u * a[i + 5]];
  }
  function flip2(a) { var o = [], i; for (i = a.length - 2; i >= 0; i -= 2) o.push(a[i], a[i + 1]); return o; }
  function lobes(x, y, rx, ry, a0, a1, n, d) { // cloud edge for curls
    var o = [x + cos(a0) * rx, y + sin(a0) * ry], i, a, m; for (i = 1; i <= n; i++) { a = a0 + (a1 - a0) * i / n; m = a - (a1 - a0) / n / 2; o.push(x + cos(m) * (rx + d * 2), y + sin(m) * (ry + d * 2), x + cos(a) * rx, y + sin(a) * ry); } return o;
  }
  var HL = [-13.5, 6, -11.4, 1, -10.6, -5, -10.4, -10, -6, -12.6, -2, -12.2, 3, -13, 9, -14, 15.4, -10], LOW = [-13, 10, -12, 3, -10.6, -6, -4, -4.6, 3, -7.4, 10, -7.6, 16.6, -6.6];
  var SIDEP = [-16.6, 14, -8.6, 14, -7.4, 4, -8.4, -6, -4, -11, 3, -13.4, 9, -13.6, 12, -12.6, 15.4, -10], LONGP = [-13, 30, -6.4, 20, -8, 5, -8.4, -6, -4, -11, 3, -13.4, 9, -13.6, 12, -12.6, 15.4, -10];
  var FARL = [12, -14, 21, -10, 19.6, 4, 20, 10, 16, 15, 17, 6, 14, -2], TAILU = [-13, -20, -29, -29, -34, -13, -39, 5, -29, 24, -30, 10, -25, 0, -23, -9, -14, -13];
  var STYLES = {
    sidepart: { o: [15.4, -10, 25, -16, 19, -25, 11, -33, 0, -29.6, -9, -37, -16, -26, -23, -20, -21, -8, -23, -2, -20.6, 4], n: 8, bu: -5, sw: 0.12 },
    quiff: { o: [15.4, -10, 30, -11, 31, -24, 29, -37, 14, -35, 4, -36, -5, -31, -19, -32, -22, -17, -23, -6, -20.6, 4], n: 9, bu: 7, sw: 0.24 },
    pompadour: { o: [15.4, -10, 34, -7, 37, -24, 34, -43, 13, -43, -2, -43, -10, -34, -21, -32, -23, -17, -24, -6, -20.6, 4], n: 10, bu: 11, sw: 0.26 },
    slick: { o: [15.4, -10, 18, -22, 6, -26, -6, -30, -17, -25, -26, -18, -23, -7, -25, 1, -23, 7], n: 11, bu: 4, sw: 0.34 },
    flattop: { o: [15.4, -10, 19, -20, 20, -37, 10, -39, 0, -38, -10, -38, -20, -36, -21, -20, -20, -9, -21, -3, -19, 3], n: 11, bu: 0, sw: 0 },
    spiky: { o: [15.4, -10, 21, -15, 29, -18, 22, -21, 16, -23, 20, -30, 23, -40, 13, -34, 6, -28, 3, -36, -2, -44, -5, -34, -10, -28, -17, -34, -25, -37, -21, -28, -19, -20, -27, -20, -34, -18, -27, -12, -22, -7, -27, -3, -29, 2, -23, 3, -19, 5], n: 13, bu: 0, sw: 0 },
    messy: { o: [15.4, -10, 21, -10, 25, -13, 21, -18, 18, -21, 21, -26, 20, -31, 13, -30, 7, -28, 5, -35, -1, -36, -2, -31, -8, -29, -14, -33, -20, -31, -18, -25, -20, -18, -26, -16, -28, -10, -23, -9, -21, -4, -25, 0, -24, 6, -21, 4, -19, 5], h: LOW, n: 11, bu: -4, sw: 0.08 },
    bowl: { o: [16.6, -6.6, 21, -22, 6, -29, -14, -33, -21, -16, -26, 0, -22, 11], h: [-15, 12, -11, 11, -10, 4, -10, -2, -9.6, -6.4, -3, -7, 4, -7, 11, -7.6, 16.6, -6.6], n: 11, bu: -3, sw: 0.05, e: 1 },
    bob: { o: [15.4, -10, 21, -25, 4, -31, -15, -34, -22, -16, -31, 2, -27, 15, -22, 21, -16.6, 14], h: SIDEP, u: [FARL], n: 11, bu: -5, sw: 0.06, e: 1, len: 14 },
    long: { o: [15.4, -10, 20, -25, 3, -30, -15, -33, -22, -15, -30, 6, -27, 24, -25, 33, -20, 35, -17, 31, -13, 30], h: LONGP, u: [[12, -14, 21, -10, 19, 6, 21, 18, 15, 24, 17, 10, 13, -2]], n: 11, bu: -6, sw: 0.05, e: 1, len: 29 },
    waves: { o: [15.4, -10, 26, -18, 18, -28, 8, -38, -6, -34, -22, -36, -25, -18, -36, -10, -30, 2, -38, 12, -29, 21, -28, 31, -20, 29, -15, 30, -14, 25], h: [-14, 25, -5, 18, -9, 9, -4, 2, -8, -5, -5, -12, 4, -14.6, 10, -14.6, 15.4, -10], u: [[12, -16, 26, -12, 21, 0, 27, 10, 20, 17, 16, 21, 15, 14, 17, 4, 13, -2]], n: 12, bu: -9, sw: 0.06, e: 1, len: 26 },
    mullet: { o: [15.4, -10, 22, -21, 15, -29, 6, -36, -5, -31, -19, -33, -20, -17, -24, -6, -20.6, 4], u: [[-10, 0, -9, 12, -9, 24, -14, 27, -17, 22, -20, 28, -25, 25, -23, 18, -25, 8, -25, -6, -18, -10, -12, -8, -10, 0]], n: 9, bu: -5, sw: 0.14, len: 24 },
    bun: { o: [15.4, -10, 16, -21, 5, -24.6, -6, -28, -15, -22, -21, -17, -20, -6, -21, 0, -19, 4], top: [[-9, -24, -12, -34, -20, -35, -29, -35, -29, -26, -29, -18, -20, -17, -12, -17, -9, -24]], n: 10, bu: 3, sw: 0.36 },
    topknot: { o: [9, -17, 9, -22, 4, -24, -5, -27, -12, -24, -18, -21, -20, -13, -14, -13, -12, -13], h: [-12, -13, -7, -17, -2, -16, 4, -17, 9, -17], top: [[-6, -25, -10, -31, -7, -38, -3, -42, -10, -42, -17, -42, -14, -36, -10, -30, -12, -24]], n: 7, bu: 1, sw: 0.1, hb: [9, -15, 4, -10, -3, -6, -14, -5, -20, -13] },
    beehive: { o: [15.4, -10, 23, -15, 21, -23, 29, -34, 21, -44, 11, -55, -3, -53, -19, -52, -23, -36, -29, -27, -24, -19, -28, -6, -22, 5], h: [-13.5, 9, -9, 2, -9, -4, -7, -11, 0, -14, 7, -17, 11, -14, 13, -13, 15.4, -10], u: [[-13, -20, -30, -22, -30, -4, -36, 14, -31, 34, -26, 28, -22, 34, -23, 24, -17, 20, -14, 8, -14, -8]], band: 1, n: 11, bu: 9, sw: 0.1, len: 12 },
    ponytail: { o: [15.4, -10, 16, -21, 5, -25, -6, -28.6, -15, -22, -21.6, -17, -20.6, -6, -21, 0, -19, 4], u: [TAILU], n: 11, bu: 3, sw: 0.36, tie: [-14, -17] },
    pigtails: { o: [15.4, -10, 17, -22, 5, -26, -6, -30, -15, -23, -22, -17, -20.6, -6, -21, 0, -19, 4], h: LOW, u: [[-14, -8, -27, -16, -31, -4, -37, 8, -30, 21, -25, 19, -22, 24, -21, 12, -13, 0]], u2: [[14, -10, 24, -16, 27, -5, 31, 6, 25, 17, 22, 13, 19, 16, 20, 4, 14, -2]], n: 9, bu: -4, sw: 0.1, tie: [-17, -6] },
    afro: { o: lobes(-1, -15, 25, 23, 0.25, -PI - 0.75, 13, 2.2), h: [-15, 9, -10.6, 3, -11, -5, -8, -11, -2, -12, 6, -14.6, 10, -13.6, 17, -12, 23, -10], k: 'curl', n: 30, len: 9, e: 1 },
    curly: { o: lobes(-2, -11, 20, 18.6, 0.05, -PI - 0.85, 10, 2.8), h: [-15, 9, -10, 4, -10.6, -4, -8, -10, -2, -10.6, 5, -14, 10, -11.4, 14, -12, 18, -10], k: 'curl', n: 20, len: 8 },
    dreads: { o: [15.4, -10, 21, -22, 8, -28, -8, -36, -19, -24, -26, -14, -22, 2], u: [[-6, -10, -6, 10, -9, 25, -12, 29, -14, 24, -14, 8, -12, -8], [-11, -12, -12, 8, -16, 29, -19, 33, -21, 28, -19, 8, -17, -10], [-15, -14, -20, 4, -24, 25, -27, 29, -29, 24, -26, 4, -22, -14], [-17, -20, -28, -6, -31, 16, -34, 19, -35, 14, -34, -8, -22, -24]], u2: [[12, -14, 21, -6, 19, 10, 18, 14, 16, 10, 16, 0, 12, -4]], n: 9, bu: -3, sw: 0.1, len: 16, rope: 1 },
    wild: { o: [-3, -19, -7, -27, -17, -36, -17, -28, -20, -24, -29, -30, -36, -28, -30, -20, -26, -16, -35, -12, -41, -5, -31, -5, -26, -3, -33, 4, -36, 12, -26, 9, -21, 8], h: [-13, 9, -10, 3, -10.6, -5, -9, -12, -3, -19], u2: [[9, -18, 16, -30, 24, -30, 20, -23, 22, -19, 29, -22, 34, -18, 26, -13, 22, -10, 27, -8, 29, -2, 21, -3, 15, -5]], n: 9, bu: -2, sw: 0, hb: [10, -12, 0, -14, -5, -4, -6, 8, -14, 12, -20, 13, -24, 4], skin: 1 },
    balding: { o: [-8, -9, -9, -15, -16, -15, -23, -13, -22, -3, -23, 3, -20, 8], h: [-13, 9, -10, 4, -10, -2, -10, -6, -8, -9], n: 6, bu: -1, sw: 0.1, hb: [8, -3, 5, 0, 5, 6, 0, 12, -8, 11, -18, 9, -21, -3], ob: [-21, -3, -22, -12, -14, -11, -4, -8, 8, -3], skin: 1 },
    combover: { o: [13, -15, 12, -22, 4, -23.6, -5, -27, -13, -21, -23, -16, -22, -4, -23, 2, -20, 7], h: [-13, 9, -10, 4, -10.4, -4, -9, -9, -5, -11, 0, -19, 6, -19, 10, -19, 13, -15], n: 7, bu: 3, sw: 0.02 },
    buzz: { o: [15, -11, 16, -20, 5, -23, -7, -26, -14, -19, -20, -13, -18.6, -4, -18, 0, -16, 3], k: 'buzz' },
    mohawk: { o: [15, -11, 16, -20, 5, -23, -7, -26, -14, -19, -20, -13, -18.6, -4, -18, 0, -16, 3], k: 'buzz', top: [[12, -17, 17, -24, 25, -29, 18, -30, 15, -31, 19, -38, 18, -45, 11, -39, 6, -34, 4, -42, -2, -48, -5, -40, -7, -33, -13, -39, -21, -41, -18, -33, -17, -27, -24, -28, -31, -25, -25, -20, -21, -15, -26, -13, -29, -8, -22, -7, -17, -6, -13, -17, -2, -20, 6, -21, 12, -17]] },
    bald: { k: 'bald' }
  };
  function soft(a) { // round off: every inner point only pulls the line
    var o = [a[0], a[1]], i; for (i = 2; i < a.length - 4; i += 2) o.push(a[i], a[i + 1], (a[i] + a[i + 2]) / 2, (a[i + 1] + a[i + 3]) / 2); return o.concat(a.slice(-4));
  }
  ['sidepart', 'quiff', 'pompadour', 'slick', 'mullet', 'bun', 'ponytail', 'pigtails', 'dreads', 'buzz', 'mohawk', 'topknot', 'balding'].forEach(function (k) { STYLES[k].o = soft(STYLES[k].o); });
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k) ? o[k] : null; } // names in a friend's save are not to be trusted
  function fit(a, h) { // hair and hats follow the shape of the skull under them
    var o = [], i, q; for (i = 0; i < a.length; i += 2) { q = a[i + 1] < -4 ? Math.min(1, (-4 - a[i + 1]) / 14) : 0; o.push(a[i] * (1 + h.t * q), a[i + 1] - h.f * q); } return o;
  }
  function glint(ctx, a, w, col) { shape(ctx, [a[0], a[1], a[2], a[3], a[4], a[5], a[2] + w, a[3] + w * 1.3, a[0], a[1]], col); }
  function part(s, a, b) { // the piece of a curved line between two points on it
    var p = at(s, a), q = at(s, b), m = at(s, (a + b) / 2); return [p[0], p[1], m[0] * 2 - (p[0] + q[0]) / 2, m[1] * 2 - (p[1] + q[1]) / 2, q[0], q[1]];
  }
  function mass(ctx, a, st, T, z, streak, deep) { // one lump of hair: flat colour, dark and bright ribbons, ink lines, outline
    var dk = mixTone(T.d, OUT, 0.35).b, g = mixTone(T.l, '#dff0ff', 0.5).b, i, s, Q = streak ? tone(streak) : null;
    shape(ctx, a, T.b); ctx.save(); ctx.clip();
    if (deep) shape(ctx, [-26, -22, -13, -9, -8, 14, -10, 34, -40, 34], T.d);
    for (i = 0; i < st.length; i++) glint(ctx, st[i], i % 2 ? 3 : 4.6, i % 3 ? T.d : dk);
    if (Q) for (i = 1; i < st.length; i += 4) { glint(ctx, st[i], 6, Q.b); glint(ctx, part(st[i], 0.3, 0.9), 2, Q.l); }
    for (i = 0; i < st.length; i++) if (i % 3 !== 2) { s = part(st[i], 0.42, i % 2 ? 0.78 : 0.9); glint(ctx, [s[0] + 1.6, s[1] + 0.6, s[2] + 1.8, s[3] + 0.8, s[4] + 1.2, s[5] + 1], i % 2 ? 2.4 : 4.4, Q && i % 4 === 1 ? Q.l : g); }
    for (i = 0; i < st.length; i++) ink(ctx, [st[i][0] - 1, st[i][1], st[i][2] - 1.2, st[i][3], st[i][4] - 0.8, st[i][5]], 0.45, T.l);
    ctx.restore(); shape(ctx, a, null, 2);
    for (i = 0; i < st.length; i++) ink(ctx, st[i], i % 3 ? 0.9 : 1.7);
  }
  function lock(ctx, a, n, T, z, streak, rope) { // a hanging piece: lines run between its two long edges
    var st = [], i, r; function p(q) { var u = at(a, q / 2), v = at(a, 1 - q / 2); return [u[0] + (v[0] - u[0]) * r, u[1] + (v[1] - u[1]) * r]; }
    if (rope) { for (i = 1; i < 8; i++) { r = 0; var c = p(i / 8), d; r = 1; d = p(i / 8 + 0.06); st.push([c[0], c[1], (c[0] + d[0]) / 2, (c[1] + d[1]) / 2 + 1.6, d[0], d[1]]); } }
    else for (i = 1; i <= n; i++) { r = i / (n + 1); var x = p(0.06), y = p(0.5), w = p(0.93); st.push([x[0], x[1], y[0] * 2 - (x[0] + w[0]) / 2, y[1] * 2 - (x[1] + w[1]) / 2, w[0], w[1]]); }
    mass(ctx, a, st, T, z, streak);
  }
  function hairTone(L, z) { return tone(z ? mixHex(tone(L.hairColor).b, '#26301f', 0.42) : L.hairColor); }
  function hairStreak(L) { return /^(goth|punk|diva|rocker|teen|pirate)$/.test(L.type) && one(L, 8, [1, 1, 0]) ? one(L, 9, ['#f6e27a', '#e25a9b', '#5fd0c8', '#f4efe2', '#a05ae0']) : null; }
  function hairUnder(ctx, L, z, h) { // seen from the front: what hangs behind the head
    var s = own(STYLES, L.hair) || STYLES.sidepart, T = hairTone(L, z), i; T = { b: mixTone(T.b, T.d, 0.45).b, d: mixTone(T.d, OUT, 0.2).b, l: T.b };
    var a = (s.u || []).concat(s.u2 || []); for (i = 0; i < a.length; i++) lock(ctx, fit(a[i], h), 3, T, z, hairStreak(L), s.rope);
  }
  function hairDo(ctx, L, z, back, h, rim) { // rim: a hat sits on it, only what is below shows
    var s = own(STYLES, L.hair) || STYLES.sidepart, T = hairTone(L, z), sk = hairStreak(L), i, q, p, e, a, st = [], base, out;
    if (s.k === 'bald') return;
    ctx.save(); if (rim) { ctx.beginPath(); ctx.moveTo(-46, rim[0]); ctx.quadraticCurveTo(0, rim[1], 14.6, rim[2]); ctx.lineTo(14.6, 60); ctx.lineTo(-46, 60); ctx.closePath(); ctx.clip(); }
    var n = s.len; out = fit(back && s.ob || s.o, h);
    if (back) { base = s.hb || (n ? [9, -6, 9, n * 0.3, 7.6, n * 0.75, 6, n + 4, -2, n, -8, n + 5, -13, n, -20, n + 4, -23, n * 0.7, -27, n * 0.2, s.ob ? s.ob[0] : -21, -5] : [9, -6, 5.6, 0, 5.4, 6, 0, 12.6, -8, 11, -18, 9, -21, -4]); if (!s.ob) { var o2 = flip2(s.o).slice(0); out = fit(o2, h); } }
    else base = fit(s.h || HL, h);
    a = back ? base.concat([base[base.length - 2], base[base.length - 1], out[0], out[1]]).concat(out.slice(2)) : base.concat([base[base.length - 2], base[base.length - 1], out[0], out[1]]).concat(out.slice(2));
    if (s.k === 'buzz') {
      shape(ctx, a, mixTone(T.b, tone(L.skin).b, z ? 0.2 : 0.35).b); ctx.save(); ctx.clip(); ctx.beginPath(); for (i = 0; i < 150; i++) { q = -20 + (i * 0.7549 % 1) * 37; p = -30 - h.f + (i * 0.5698 % 1) * (44 + h.f); ctx.moveTo(q, p); ctx.lineTo(q - 0.5, p - 1.4); } ctx.lineWidth = 0.7; ctx.strokeStyle = T.d; ctx.stroke(); ctx.restore(); shape(ctx, a, null, 1.1);
    } else if (s.k === 'curl') {
      shape(ctx, a, T.b); ctx.save(); ctx.clip(); shape(ctx, [-30, -28, -12, -12, -9, 12, -30, 20, -30, -28], T.d);
      for (i = 0; i < s.n; i++) { q = (i * 0.618 + 0.05) % 1; e = 0.12 + (i * 0.755) % 1 * 0.8; p = at(base, q); var o = at(out, 1 - q); p = [p[0] + (o[0] - p[0]) * e, p[1] + (o[1] - p[1]) * e]; el(ctx, p[0], p[1], 4.2, 4, i % 3 ? T.b : mixTone(T.b, T.l, 0.5).b); st.push(p); }
      ctx.beginPath(); for (i = 0; i < st.length; i++) { p = st[i]; ctx.moveTo(p[0] + cos(i) * 3.4, p[1] + sin(i) * 3.4); ctx.arc(p[0], p[1], 3.4, i, i + 3.9); } ctx.lineWidth = 1.5 * K; ctx.strokeStyle = OUT; ctx.stroke();
      ctx.beginPath(); for (i = 0; i < st.length; i++) { p = st[i]; ctx.moveTo(p[0] - 1.6, p[1] - 0.8); ctx.arc(p[0], p[1], 1.9, PI * 1.12, PI * 1.72); } ctx.lineWidth = 1; ctx.strokeStyle = T.l; ctx.stroke(); ctx.restore(); shape(ctx, a, null, 2);
    } else {
      for (i = 0; i < s.n; i++) {
        q = (i + 0.5) / s.n; p = at(base, q); e = at(out, Math.min(0.98, Math.max(0.03, back ? 1 - q : 1 - q + s.sw * (0.4 + q)))); e = [p[0] + (e[0] - p[0]) * (i % 2 ? 0.95 : 0.8), p[1] + (e[1] - p[1]) * (i % 2 ? 0.95 : 0.8)];
        var dx = e[0] - p[0], dy = e[1] - p[1], d = Math.sqrt(dx * dx + dy * dy) || 1, b = s.bu * (back ? 0.7 : 1) * Math.min(1, d / 16); st.push([p[0], p[1], (p[0] + e[0]) / 2 - dy / d * b, (p[1] + e[1]) / 2 + dx / d * b, e[0], e[1]]);
      }
      mass(ctx, a, st, T, z, sk, true);
      if (s.band) { var y = -22 - h.f, w = 1 + h.t; ink(ctx, [-24 * w, y + 1, 0, y + 6, 22 * w, y - 1], 5.6 + 2, OUT); ink(ctx, [-24 * w, y + 1, 0, y + 6, 22 * w, y - 1], 5.6, sk || T.d); ink(ctx, [-20 * w, y + 1, 0, y + 4.6, 18 * w, y - 1], 1.2, T.l); }
    }
    if (z && s.k !== 'curl' && s.k !== 'buzz' && !rim) for (i = 0; i < 8; i++) { // loose strands after the bite
      q = 0.08 + i * 0.12 + sin(i * 9 + (L.seed || 0)) * 0.03; e = at(out, q); dx = e[0] + 2; dy = e[1] + 6; d = Math.sqrt(dx * dx + dy * dy) || 1; dx /= d; dy /= d; b = sin(i * 5 + (L.seed || 0)) > 0 ? 1 : -1; p = 5 + i % 3 * 2.4;
      shape(ctx, [e[0] - dy - dx * 2, e[1] + dx - dy * 2, e[0] + dx * p * 0.7 - dy * 2, e[1] + dy * p * 0.7 + dx * 2, e[0] + dx * p + dy * 7 * b, e[1] + dy * p - dx * 7 * b, e[0] + dx * p * 0.5 + dy * 2, e[1] + dy * p * 0.5 - dx * 2, e[0] + dy - dx * 2, e[1] - dx - dy * 2], T.b, 1.5);
    }
    if (back) { e = (s.u || []); for (i = e.length - 1; i >= 0; i--) lock(ctx, fit(e[i], h), 3, T, z, sk, s.rope); }
    if (s.tie) { p = fit(s.tie, h); el(ctx, p[0], p[1], 3, 4.4, one(L, 10, ['#e8483f', '#f6c62f', '#3d7fe0', '#e25a9b']), 1.6, 0.5); }
    ctx.restore();
    if (!rim && s.top) for (i = 0; i < s.top.length; i++) lock(ctx, fit(s.top[i], h), s.k === 'buzz' ? 0 : 4, T, z, sk);
    if (!rim && s.k === 'buzz' && s.top) { ctx.save(); e = [[-14, -10, -20, -17, -27, -23], [-9, -19, -13, -29, -18, -37], [-2, -21, -3, -31, -2, -42], [5, -21, 9, -30, 15, -39], [10, -19, 14, -24, 20, -28]]; for (i = 0; i < 5; i++) { p = fit(e[i], h); glint(ctx, part(p, 0.3, 0.95), 2.6, i % 2 ? T.d : sk || mixTone(T.l, '#dff0ff', 0.4).b); ink(ctx, p, 1.5); } ctx.restore(); }
  }
  function eye2(ctx, x, y, rx, ry, S, z, lid, slant, far, lash, wide) {
    if (z) el(ctx, x + (far ? 0.6 : -0.4), y + 1, rx + 2.4, ry + 2.6, P.red ? '#7a1420' : '#5b2f63');
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fillStyle = P.red ? '#ff5a2e' : z ? '#ffe51c' : '#fdfdf6'; ctx.fill();
    ctx.save(); ctx.clip();
    if (z) { ctx.fillStyle = P.red ? '#c81f1a' : '#e39a0c'; ctx.beginPath(); ctx.ellipse(x - 1, y - 1.6, rx + 1, ry, 0, 0, TAU); ctx.rect(x + 20, y + 20, -40, -40); ctx.fill('evenodd'); }
    var s = far ? -slant : slant, top = y - ry - 1, yl = y - ry + lid * ry * 2 - s, yr = y - ry + lid * ry * 2 + s;
    if (!z && lid < 1) { var px = x + (far ? 0.4 : 1) + P.look * 0.8, r = wide ? 1 : 1.35; el(ctx, px, Math.max(y + 0.2, (yl + yr) / 2 + r * 0.7), r, r * 1.1, '#0e0b09'); }
    ctx.beginPath(); ctx.moveTo(x - rx - 1, top); ctx.lineTo(x - rx - 1, yl); ctx.lineTo(x + rx + 1, yr); ctx.lineTo(x + rx + 1, top); ctx.closePath(); ctx.fillStyle = lash && !z ? mixTone(S.d, '#7a4f8f', 0.45).b : S.d; ctx.fill();
    if (!z) { line(ctx, x - rx, yl + 1.1, x + rx, yr + 1.1, 'rgba(50,55,90,.28)', 1.1); ink(ctx, [x - rx, y + ry * 0.55, x, y + ry * 1.35, x + rx, y + ry * 0.45], 0.7, mixTone(S.b, '#d8553f', 0.4).b); } else el(ctx, x + 1, y + ry * 0.55, rx * 0.45, ry * 0.22, '#fff7a8');
    ink(ctx, [x - rx * 0.8, yl - 1.1, x, (yl + yr) / 2 - 1.7, x + rx * 0.8, yr - 1.1], 0.45, S.b);
    line(ctx, x - rx - 1, yl, x + rx + 1, yr, OUT, 1.9); ctx.restore();
    if (!wide) ink(ctx, [x - rx * 0.9, y - ry - 0.2, x, y - ry - 1.7, x + rx * 0.8, y - ry - 0.3], 0.7);
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.lineWidth = 0.8; ctx.strokeStyle = OUT; ctx.stroke();
    if (lash) { var q = far ? 1 : -1; ink(ctx, [x + q * rx * 0.86, y - 1.2, x + q * (rx + 1.6), y - 2, x + q * (rx + 2.6), y - 4], 1.5); ink(ctx, [x + q * rx * 0.6, y - 2.4, x + q * (rx + 0.4), y - 3.8, x + q * (rx + 0.8), y - 5.6], 1.3); }
    if (!lash || z) ink(ctx, [x - rx * 0.7, y + ry + 1.4, x + 0.4, y + ry + 2.8, x + rx * 0.8, y + ry + 1.1], 0.8, z ? OUT : S.d);
  }
  var NOSES = {
    'long': [7, -4, 9, 1, 14, 5.4, 15.6, 8.6, 12, 9, 8, 9.6, 6.8, 7.4], button: [8, -2, 9, 2.4, 12.4, 4.6, 14.2, 7.8, 11, 8.2, 7.8, 8.6, 7.2, 6.4],
    wide: [7, -3.4, 8.8, 1, 13.4, 4, 17, 8.4, 12.4, 9.4, 5, 11, 3.6, 7.6], pointy: [7, -4, 11, 0, 20, 5.6, 14, 7.6, 11.4, 8.4, 8.4, 9.2, 7, 7.2],
    hook: [7, -5, 14, -5, 16.6, 2, 19, 8, 15.4, 11, 13, 8.6, 7.6, 9.6, 6, 7], bulb: [7.4, -3, 9, 0, 12, 1.4, 20, 2, 19, 7.4, 17.6, 12, 11.6, 10.4, 6, 11.6, 4.8, 7.4, 5.4, 4.6, 8, 4.4],
    flat: [6.6, -2, 7.6, 3, 11.4, 4.4, 17, 6, 16, 9, 10, 10.4, 4, 9.6, 3.4, 6.4, 5.4, 5], snub: [8, -2, 10, 1, 15.4, 1.6, 17, 5, 13.4, 7.4, 10, 9, 7.6, 7.4]
  };
  function nose(ctx, L, S, clown) {
    if (clown) { el(ctx, 13, 5, 6, 5.8, '#e8383f', 1.8); el(ctx, 14.6, 2.8, 1.9, 1.4, '#ffc4b8'); return; }
    var n = L.noseStyle, a = own(NOSES, n) || NOSES.long;
    curve(ctx, a); ctx.fillStyle = S.b; ctx.fill(); ctx.save(); ctx.clip(); el(ctx, 7, 10, 6, 2.8, S.d); el(ctx, n === 'bulb' ? 15 : 12.4, 4.6, 2, 1.5, S.l); ctx.restore();
    ink(ctx, a, 1.8); if (n === 'snub') { el(ctx, 13.4, 6.6, 0.9, 0.7, OUT); el(ctx, 10.4, 7.2, 0.9, 0.7, OUT); } else ink(ctx, [9.4, 8.4, 10.6, 7, 11.6, 8.4], 1.1); if (n === 'hook') ink(ctx, [11, -1, 13.4, 0.4, 13.8, 2.6], 0.9);
  }
  function lips(ctx, a, col) { shape(ctx, a, col, 1); }
  function mouth2(ctx, m, L, S, z, ms) {
    var lash = L.lash, q, i, rose = z ? '#6b3a6e' : one(L, 24, ['#d8303f', '#c2407a', mixTone(S.d, '#c23a52', 0.62).b, '#8a2f4a']);
    if (z && (m === 'rot' || m === 'flat' || m === 'grin' || m === 'frown')) { // slack jaw, lips gone, uneven teeth
      shape(ctx, [2, 12, 5, 9.8, 8.6, 11, 12, 9.8, 14, 11.4, 14.4, 15, 11, 17.2, 6, 18.4, 3, 16, 1.4, 14, 2, 12], '#431340', 1.4);
      ctx.save(); ctx.clip(); el(ctx, 8.6, 17, 4, 2.2, '#93478f');
      poly(ctx, [3, 9, 5.6, 9.4, 5, 13.6, 3.4, 13], '#efe7b4', 0.8); poly(ctx, [6.2, 9.4, 8.6, 9.8, 8.4, 12.4, 6.4, 12.8], '#d9cd8a', 0.8); poly(ctx, [10.4, 9.2, 12.8, 9, 12, 13.4], '#efe7b4', 0.8);
      poly(ctx, [4.6, 18.6, 5.4, 15, 7, 15.4, 7, 19], '#efe7b4', 0.8); poly(ctx, [10.6, 18, 10.8, 14.6, 12.4, 14.6, 12.8, 17.6], '#d9cd8a', 0.8); ctx.restore();
      ink(ctx, [1.4, 9.6, 0, 12, 0.8, 15], 1); return;
    }
    if (m === 'roar' || m === 'scream' || m === 'open') {
      q = m === 'open' ? 0 : 1.6; shape(ctx, [2.6, 11.4, 8, 9, 13.8, 10.8, 15, 15 + q, 11, 18 + q, 6, 19.4 + q, 3, 16.4 + q, 1.4, 14, 2.6, 11.4], z ? '#431340' : '#5c1420', 1.5);
      ctx.save(); ctx.clip(); el(ctx, 8.4, 18 + q, 4.4, 2.6, z ? '#93478f' : '#d2606a');
      if (z) { poly(ctx, [3.4, 9.6, 6, 9.6, 5, 14.4], '#efe7b4', 0.8); poly(ctx, [7, 9, 9.4, 9, 9, 12.4, 7.4, 12.8], '#d9cd8a', 0.8); poly(ctx, [10.6, 9, 13.2, 9.6, 12.2, 14], '#efe7b4', 0.8); poly(ctx, [5, 20 + q, 6, 15.6 + q, 7.6, 20 + q], '#efe7b4', 0.8); poly(ctx, [10, 20 + q, 11, 15 + q, 12.6, 18 + q], '#efe7b4', 0.8); }
      else { ctx.fillStyle = '#f7f3e2'; ctx.fillRect(2, 9, 13, 3.4); line(ctx, 6, 9, 6, 12.4, OUT, 0.6); line(ctx, 9.4, 9, 9.4, 12.4, OUT, 0.6); }
      ctx.restore(); return;
    }
    if (m === 'o') { shape(ctx, [6, 13, 8.4, 10.8, 10.8, 13, 10.8, 16.4, 8.4, 16.4, 5.8, 16.2, 6, 13], '#5c1420', 1.4); return; }
    i = m === 'grin' ? -1.6 : m === 'frown' ? 1.8 : m === 'chew' ? P.chew * 0.7 : 0.5; // how far the corners sit from the middle
    if (!z && (ms === 'grit' || ms === 'gold' || ms === 'buck' || ms === 'smirk' && m === 'grin')) {
      if (ms === 'buck') { ink(ctx, [2.6, 13 + i, 8, 14 - i * 0.6, 13.6, 12.4 + i], 1.7); shape(ctx, [6.6, 13.4, 9, 13, 11.6, 13, 11.8, 17.6, 9.4, 17.6, 7, 17.8, 6.6, 13.4], '#fffbe8', 1.3); line(ctx, 9.3, 13.6, 9.4, 17.4, OUT, 1); ink(ctx, [5, 18.6, 8.6, 20, 12, 18.4], 1, S.d); return; }
      shape(ctx, [1, 13 + i * 0.6, 6, 10.8, 15, 9.6 + i * 0.5, 16, 14, 13.6, 17, 7, 18.4, 2, 17, 0.6, 15, 1, 13 + i * 0.6], '#fffbe8'); ctx.save(); ctx.clip(); ctx.fillStyle = '#d8d0b0'; ctx.fillRect(0, 15.4, 5, 5); if (ms === 'gold') { ctx.fillStyle = '#ffcf3a'; ctx.fillRect(7.6, 9, 3, 5.4); }
      ink(ctx, [0, 14.8, 7, 14.8, 16, 12.8], 1.2); for (q = 0; q < 5; q++) line(ctx, 3 + q * 2.5, 9.6, 3 + q * 2.4, 18.6, OUT, 0.9); ctx.restore(); shape(ctx, [1, 13 + i * 0.6, 6, 10.8, 15, 9.6 + i * 0.5, 16, 14, 13.6, 17, 7, 18.4, 2, 17, 0.6, 15, 1, 13 + i * 0.6], null, 1.7); ink(ctx, [-0.6, 11, -1.8, 14, 0, 17], 1.2); return;
    }
    if (lash && ms === 'pout') { // full painted lips
      shape(ctx, [2.6, 13.6 + i * 0.6, 4.6, 9.4, 7.8, 10.6, 9.4, 11.6, 10.8, 10, 14.6, 9, 15.4, 12.8 + i * 0.6, 9.4, 15.4 - i * 0.3, 2.6, 13.6 + i * 0.6], rose, 1.5); shape(ctx, [3.4, 14 + i * 0.4, 9.4, 15 - i * 0.3, 14.6, 13.2 + i * 0.4, 14, 19.4, 9, 19.4, 4.4, 19.2, 3.4, 14 + i * 0.4], mixTone(rose, '#ffffff', 0.14).b, 1.5); shape(ctx, [6.6, 16.6, 8.6, 15.8, 10.6, 16.2, 9, 17.8, 6.6, 16.6], '#ffffff'); return;
    }
    if (lash) {
      lips(ctx, [4.4, 13.4 + i * 0.6, 6.6, 10.8, 8.8, 12, 10.6, 10.6, 13, 12.8 + i * 0.6, 9, 14.4 - i * 0.3, 4.4, 13.4 + i * 0.6], rose);
      lips(ctx, [5, 13.6 + i * 0.4, 9, 14.2 - i * 0.3, 12.6, 13 + i * 0.4, 11.6, 16.8, 8.8, 16.8, 6, 16.8, 5, 13.6 + i * 0.4], mixTone(rose, '#ffffff', 0.16).b);
    } else {
      if (ms === 'smirk') { ink(ctx, [2, 11.6, 5, 15.4, 9, 14.6, 12, 14.2, 13.6, 13], 1.8); ink(ctx, [1, 9.8, 0, 11.8, 1.6, 13.4], 1.2); ink(ctx, [6.4, 17.4, 9, 18.2, 11.4, 16.8], 1, S.d); return; }
      if (ms === 'jowl') { shape(ctx, [2.4, 14.4 + i, 8, 11.8 - i * 0.6, 14, 13.4 + i, 13.6, 18.4, 8.8, 18, 3.6, 18.6, 2.4, 14.4 + i], mixTone(S.b, '#b84a4a', 0.32).b, 1.2); ink(ctx, [1.4, 14 + i, 8, 11.6 - i * 0.6, 14.6, 13 + i], 1.9); ink(ctx, [0.8, 13, -0.6, 16, 1, 19], 1.2); return; }
      ink(ctx, [3, 13.4 + i, 8, 13.6 - i * 0.8, 13, 12.6 + i * 0.7], 1.6); ink(ctx, [2.2, 12.2 + i, 2.6, 13.6 + i, 3.4, 14 + i], 1.1); ink(ctx, [6.4, 16.2, 8.8, 17, 11, 15.8], 0.9, S.d);
      if (m === 'grin') ink(ctx, [1.4, 9.4, -0.4, 11.6, 0.8, 14], 0.9);
    }
  }
  function brow(ctx, x0, y0, x1, y1, w, col) { // tapers to the outside
    var up = (y0 + y1) / 2 - 2.2; shape(ctx, [x0, y0, (x0 + x1) / 2, up - w * 0.5, x1, y1 - w * 0.6, x1 + 0.6, y1, x1, y1 + w * 0.5, (x0 + x1) / 2, up + w * 0.9, x0, y0], col, 0.8);
    if (w < 2) return; var hl = mixTone(col, '#c9a58a', 0.22).b, i, q, ym; ctx.beginPath(); for (i = 1; i < 6; i++) { q = i / 6; ym = (1 - q) * (1 - q) * y0 + 2 * q * (1 - q) * (up + w * 0.3) + q * q * y1; ctx.moveTo(x0 + (x1 - x0) * q, ym + w * 0.25); ctx.lineTo(x0 + (x1 - x0) * q - (x1 - x0) * 0.09, ym - w * 0.35); } ctx.lineWidth = 0.4; ctx.strokeStyle = hl; ctx.stroke();
  }
  function ear(ctx, x, y, S, z) {
    var o = [x + 2.4, y - 4.4, x - 1, y - 8, x - 4, y - 4.6, x - 5.4, y, x - 2.6, y + 3.6, x - 0.6, y + 7, x + 2, y + 4.4]; shape(ctx, o, S.b); ink(ctx, o, 1.4); // open where it meets the face
    shape(ctx, [x + 1, y - 4, x - 1.6, y - 6, x - 3, y - 3, x - 3.4, y, x - 1.4, y + 2, x, y, x + 1, y - 4], S.d); ink(ctx, [x - 1, y - 7, x - 4.2, y - 5.4, x - 4.4, y - 1], 0.6, S.l); el(ctx, x - 0.4, y + 4.4, 1, 1, S.l);
    ink(ctx, [x + 0.6, y - 4, x - 2.6, y - 5, x - 2.6, y - 0.6], 0.9); ink(ctx, [x + 0.6, y - 1, x - 1.6, y + 0.6, x, y + 2.6], 0.9);
    if (z) poly(ctx, [x - 5.6, y - 4, x - 2.8, y - 2.4, x - 5.6, y - 1], mixTone(S.d, OUT, 0.35).b, 0.9); // bitten edge
  }
  var WART = [12.8, -11.6, 1.1, -3.4, 10.8, 1.2, 14.6, 6.8, 0.8, 5.6, -15.6, 0.9, -1.2, 14.4, 0.8, 3.6, 7.6, 0.7];
  // how each kind of person looks at the world: eyes, brows, mouth
  var EYEW = { sleepy: [5.2, 4.6, 0.45, 3.4, 4.1], round: [5.8, 6, 0.2, 4, 5.4], squint: [5.2, 3.5, 0.44, 3.6, 3.2], bulgy: [6.6, 6.8, 0.32, 4.7, 6.2], tired: [5.5, 4.9, 0.6, 3.6, 4.3], sharp: [5.8, 4.9, 0.34, 4, 4.4] };
  var ATT = {
    local: ['sleepy round squint bulgy tired sharp', 'flat bushy thin angry sad arch', 'line smirk pout buck jowl'], granny: ['tired squint', 'thin', 'pout line'], grandpa: ['tired squint bulgy', 'bushy', 'jowl line'],
    builder: ['squint sleepy', 'bushy', 'jowl line'], goth: ['tired sharp', 'arch thin', 'pout line'], hipster: ['sleepy', 'arch bushy', 'smirk'], jogger: ['round sharp', 'flat thin', 'smirk line'], nurse: ['tired round', 'arch thin', 'pout line'], inspector: ['squint', 'angry', 'line jowl'],
    chef: ['bulgy squint', 'angry bushy', 'jowl'], celeb: ['sharp', 'arch', 'smirk pout'], nerd: ['bulgy round', 'sad thin', 'buck'], punk: ['squint sharp', 'angry', 'grit smirk'], couch: ['tired', 'flat sad', 'jowl'], cop: ['squint', 'bushy angry', 'line jowl'], firefighter: ['sleepy sharp', 'bushy', 'line'],
    football: ['squint', 'mono angry', 'grit'], boxer: ['squint', 'angry', 'grit jowl'], sumo: ['squint', 'arch', 'jowl line'], clown: ['bulgy', 'arch', 'smirk'], rocker: ['sleepy squint', 'flat', 'smirk'], diva: ['sharp', 'arch', 'pout'], ceo: ['squint', 'angry bushy', 'smirk line'], teen: ['tired sleepy', 'flat', 'line buck'],
    pirate: ['squint', 'bushy angry', 'gold'], lucha: ['sharp', 'angry', 'grit'], viking: ['squint', 'mono bushy', 'grit'], scientist: ['bulgy', 'arch', 'grit'], magician: ['sharp', 'arch', 'smirk'], stunt: ['sharp', 'flat', 'smirk'], commando: ['squint', 'angry', 'grit'], detective: ['squint tired', 'bushy arch', 'line smirk'], hunter: ['squint', 'bushy', 'grit jowl']
  };
  Object.keys(ATT).forEach(function (k) { ATT[k] = ATT[k].map(function (s) { return s.split(' '); }); });
  var MASKC = [['#d8324a', '#ffd257'], ['#3563c9', '#f4efe2'], ['#2fa06a', '#ffd257'], ['#7a3fc0', '#5fe0d0'], ['#23232b', '#ff5a3a']];
  function skinPatch(ctx, a, col) { shape(ctx, a, col, 0); }
  function face(ctx, L, S, z, back, mood, t, hat, cls) {
    var h = shapeOf(L), hc = tone(L.hairColor), male = !L.lash, beard = male ? L.beard : null, stub = male && !beard && rnd(L, 5) < 0.55 && !/^(granny|teen|nerd|clown|lucha|sumo|magician)$/.test(L.type), i, a, at0 = own(ATT, L.type) || ATT.local;
    var es = EYEW[one(L, 11, at0[0])], bs = one(L, 12, at0[1]), ms = one(L, 13, at0[2]), aged = headName(L) === 'old', lucha = hat === 'luchamask', clown = L.type === 'clown', rim = own(RIM, hat), R = S, mk = MASKC[Math.floor(rnd(L, 14) * 5)];
    if (lucha) { S = tone(mk[0]); if (z) S = mixTone(S.b, '#3a4a2a', 0.25); stub = false; } else if (clown && !z) S = mixTone(S.b, '#ffffff', 0.72); else if (clown) S = mixTone(S.b, '#ffffff', 0.35);
    if (L.lash && !lucha && !clown && !z && rnd(L, 15) < 0.7) S = mixTone(S.b, '#ffe9dc', 0.12);
    ctx.scale(h.w, 1); ctx.translate(0, -h.c * 0.85); var pit = rim ? [rim[0] - h.f, rim[1] - h.f, rim[2] - h.f] : null; // long faces grow up, not into the chest
    if (!back) hairUnder(ctx, L, z, h); else { if (beard === 'full') beard2(ctx, L, beard, h, z, true); if (L.face === 'pipe') faceGear(ctx, L, h, true, z); } // the head hides most of these from behind
    if (hat && !lucha) hat2(ctx, hat, L, back, h, z, true);
    skull(ctx, h); ctx.fillStyle = S.b; ctx.fill(); ctx.save(); ctx.clip();
    if (back) { ctx.fillStyle = mixTone(S.b, S.d, 0.5).b; ctx.fillRect(-20, 3, 29, 36); shape(ctx, [-20, 2, 0, 4, 5, 8, 6, 14, 4, 36, -10, 38, -20, 26, -22, 12, -20, 2], S.d); hatch(ctx, [-4, 12, 1, 16, -1.6, 12, 3, 15.6, 1, 11.6, 4.6, 14.6], 0.45, mixTone(S.d, OUT, 0.25).b); ink(ctx, [14.8, 0, 16, 4, 13.6, 10], 0.8, S.l); if (L.hair === 'bald' || L.hair === 'topknot') el(ctx, 1, -14 - h.f, 6, 3, S.l, 0, 0.3); if (z) { el(ctx, 13, 8, 0.9, 0.8, S.d, 0.8); el(ctx, 2, 15, 1.1, 0.9, S.b, 0.8); }
      if (lucha) { ink(ctx, [2, -26 - h.f, 0, 0, 2, 24], 1.8); for (i = 0; i < 7; i++) line(ctx, -2, -17 + i * 5, 4, -14.6 + i * 5, '#f4efe2', 1.6); } }
    else {
      var c = h.c, mid = mixTone(S.b, S.d, 0.5).b, deep = mixTone(S.d, OUT, 0.22).b, sb = mixTone(S.b, z ? '#2b3a20' : '#4a4a52', 0.24).b;
      if (stub) shape(ctx, [-13, 3, -4, 8, 2, 8.6, 8, 10, 18, 7.4, 24, 36, 4, 36, -20, 36, -13, 3], sb);
      if (!z && !lucha) el(ctx, 3.4, 7, 4.4, 2.3, mixTone(S.b, '#e0503a', L.lash ? 0.4 : 0.26).b, 0, 0.15);
      shape(ctx, [-24, -12, -6, -12, -5.4, -3, -4, 5, 1.6, 8.4, 3.4, 14, 9, 25 + c, -10, 36, -26, 16, -28, 0, -24, -12], stub ? mixTone(sb, S.d, 0.45).b : mid);
      shape(ctx, [-24, -12 - h.f, -9, -10, -7.6, -2, -6.6, 5, -1.6, 9, 0.4, 14, 5, 24 + c, -10, 36, -26, 16, -28, 0, -24, -12 - h.f], stub ? mixTone(S.d, '#3a3a44', 0.22).b : S.d);
      shape(ctx, [-14, 9, -7, 15 + c * 0.5, 0, 17 + c * 0.75, 6, 18.6 + c, 13 + h.p, 18.4 + c, 14, 36, -20, 36], deep); // under the jaw
      hatch(ctx, SIDE, 0.45, deep);
      if (!lucha) shape(ctx, [-5, -6.6, 1, -9, 7, -5.4, 10, -8, 17, -6, 15, -1, 8, -0.4, 2, 0, -5, -6.6], S.d); // brow shadow
      shape(ctx, [7, -4, 5.8, 1, 4, 6.4, 4.4, 9, 7, 9.6, 8.6, 6, 7, -4], mid); shape(ctx, [6.6, 9.4, 10, 10.8, 13.4, 9, 12, 11.8, 9, 11.8, 7, 11.6, 6.6, 9.4], mid); // beside and below the nose
      shape(ctx, [3, -13 - h.f * 0.8, 9, -19 - h.f * 0.9, 14.6, -11 - h.f * 0.4, 10, -13.6 - h.f * 0.5, 3, -13 - h.f * 0.8], S.l); el(ctx, 13.8 + h.k * 0.6, 4.2, 1.7, 2.6, S.l); shape(ctx, [-0.6, 4.8, 3, 6, 6, 4.2, 3, 7.4, -0.6, 4.8], S.l);
      el(ctx, 8.8 + h.p, 17.4 + c, 3, 1.3, S.l); ink(ctx, [16.4 + h.k * 0.4, 0, 16 + h.k * 0.5, 6, 13 + h.p, 12.4 + c * 0.5], 0.9, S.l);
      if (h.j > 4 && !lucha) { ink(ctx, [6.6 + h.p, 19 + c, 7.4 + h.p, 17.4 + c, 7 + h.p, 16.4 + c], 0.9, S.d); } // dimple in a big chin
      if (stub) { ctx.save(); ctx.translate(0, c * 0.5); hatch(ctx, STUB, 0.42, mixTone(S.d, OUT, 0.55).b); ctx.restore(); }
      if (aged) { ink(ctx, [2, -13 - h.f * 0.5, 7, -14.6 - h.f * 0.5, 13, -13 - h.f * 0.5], 0.8, S.d); ink(ctx, [3, -16 - h.f * 0.5, 8, -17.6 - h.f * 0.5, 12, -16 - h.f * 0.5], 0.8, S.d); el(ctx, 9, -18 - h.f * 0.6, 1.3, 1, S.d); el(ctx, 5.6, -19 - h.f * 0.6, 0.8, 0.7, S.d); ink(ctx, [-5, 1.6, -7, 2.4, -8.4, 5], 0.8); ink(ctx, [-4.4, 4, -6, 5.6, -6.6, 8], 0.7); ink(ctx, [0, 13, -1.6, 17, 1, 19 + c * 0.5], 0.9); }
      if (lucha) { var sk2 = z ? '#ffe680' : mk[1]; // flames round the eyes, open mouth
        shape(ctx, [-6.6, -2, -7, -9, -13, -11, -5, -11, 0, -8.6, 3, -14, 1, -18, 7, -13, 7.4, -7, 9, -13, 14, -15, 12, -10, 17, -7, 19, -1, 16, 4, 12, 4.4, 8, 3, 4, 7, -1, 5.4, -6, 4.4, -6.6, -2], tone(sk2).b, 1.2); skinPatch(ctx, [1, 13.4, 3, 9.6, 8, 10, 15, 8.6, 15.6, 13, 15, 19, 8.6, 18.6, 1.6, 18.6, 1, 13.4], R.b); shape(ctx, [1, 13.4, 3, 9.6, 8, 10, 15, 8.6, 15.6, 13, 15, 19, 8.6, 18.6, 1.6, 18.6, 1, 13.4], null, 1.4); star5(ctx, 6, -17 - h.f * 0.7, 3.6, tone(sk2).b, 1); if (z) shape(ctx, [-12, 6, -8, 4, -6, 8, -7, 13, -11, 12, -14, 10, -12, 6], R.b, 1.2); }
      if (clown) { var q1 = one(L, 16, ['#3d7fe0', '#e25a9b', '#58b947']); shape(ctx, [-3.4, -4, 0.4, -17, 4.6, -4, 5.6, 4, 1.2, 8.6, -4, 4, -3.4, -4], q1, 0.9); shape(ctx, [9, -4, 12, -15, 15, -4, 15, 3, 12, 6.6, 9, 3, 9, -4], q1, 0.9); }
      if (z) {
        var gr = mixTone(S.b, '#d8e04a', 0.4).b, vn = mixTone(S.d, '#1c3a3a', 0.45).b;
        shape(ctx, [-3, 10, 0, 8.4, 2, 10.4, 1, 13, -1.6, 12.6, -3.6, 12, -3, 10], gr); shape(ctx, [9, -13, 12, -15.6, 14, -12, 12, -10.4, 10, -11, 8, -11.6, 9, -13], gr);
        ink(ctx, [-9, -5, -6, -8.6, -7.4, -13], 0.6, vn); ink(ctx, [14.4, 1.6, 12.4, 4.6, 13.4, 8], 0.55, vn); ink(ctx, [4, 19 + c, 5.6, 17, 4.4, 15.6], 0.5, vn);
        for (i = 0; i < WART.length; i += 3) { el(ctx, WART[i], WART[i + 1], WART[i + 2], WART[i + 2] * 0.85, mixTone(S.b, S.d, 0.4).b, 0.8); el(ctx, WART[i] - 0.25, WART[i + 1] - 0.3, WART[i + 2] * 0.35, WART[i + 2] * 0.3, S.l); }
      }
    }
    ctx.restore(); skull(ctx, h); ctx.lineWidth = 2 * K; ctx.strokeStyle = OUT; ctx.stroke();
    var hide = (own(STYLES, L.hair) || STYLES.sidepart).e;
    if (back) {
      ink(ctx, [15, 4, 12.4, 9, 12.8 + h.p, 13 + h.c * 0.5], 0.9); if (L.face !== 'pipe') faceGear(ctx, L, h, true, z); if (!lucha) hairDo(ctx, L, z, true, h, pit); if (!lucha && !hide && hat !== 'football' && hat !== 'crashhelmet') ear(ctx, 9.6, 1, S, z); if (z && !pit && !lucha && (L.scar || 0) < 0.62) brain(ctx, 2, -20 - h.f, back); if (hat && !lucha) hat2(ctx, hat, L, true, h, z, false); gearTop(ctx, L, h, true); return;
    }
    if (!lucha) ink(ctx, [-9.4 - h.j * 0.3, 7, -8 - h.j * 0.3, 12.4 + h.c * 0.3, -3.4 - h.j * 0.3, 14.6 + h.c * 0.5], 0.9); // jaw line
    if (!z && !L.lash) { ink(ctx, [-4.8, 0.4, -6, 0.8, -6.8, 2], 0.8, S.d); ink(ctx, [-5, -1, -6.4, -1, -7.6, -0.2], 0.8, S.d); }
    if ((male || z) && !lucha) ink(ctx, [5.2, 9.4, 1.8, 11, 1.6, 14.6 + h.c * 0.3], 1.1); // cheek fold
    if (z || mood === 'angry') { ink(ctx, [2, -13.4, 7, -12, 12.4, -13.8], 0.9); ink(ctx, [4, -16, 8, -15, 12, -16.4], 0.8); }
    var wide = P.wide || mood === 'scared', ang = mood === 'angry' || P.red, lid = P.shut ? 1 : wide ? 0.06 : z ? Math.min(0.34, es[2]) : ang ? Math.max(0.42, es[2]) : mood === 'happy' ? es[2] * 0.75 : es[2], sl = wide ? 0 : ang || bs === 'angry' ? 1.9 : z ? 1.9 : bs === 'sad' ? -1 : 0.5, g = L.glasses, patch = L.face === 'eyepatch';
    var shade = L.lash && !z ? one(L, 17, ['#3f8fc0', '#8a4fc0', '#c04f86', '#3fa08a', '#6a6f8f']) : null;
    if (g !== 'sun') {
      if (shade) { shape(ctx, [-5.4, -1, -4.4, -8.4, 1.6, -9, 7.4, -8, 7.2, -2, 1, -5, -5.4, -1], shade); shape(ctx, [8.6, -3, 9, -8.6, 12.4, -8.8, 16.4, -8, 16, -2, 12, -5, 8.6, -3], shade); }
      eye2(ctx, 11.9, -1.6, wide ? es[3] + 0.4 : es[3], wide ? 5.6 : es[4], S, z, lid, sl, true, L.lash, wide);
      if (!patch) eye2(ctx, 1.4, -1.6, wide ? es[0] + 0.6 : es[0], wide ? 6.2 : es[1], S, z, lid, sl, false, L.lash, wide);
      if (es === EYEW.tired || aged) { ink(ctx, [-2.4, 4.4, 1.4, 6.6, 5, 4.4], 0.9); ink(ctx, [10, 3.8, 12, 5.2, 14.4, 3.6], 0.8); }
    }
    var W = { flat: 2.9, bushy: 4.4, thin: 1.4, angry: 3.2, sad: 2.4, arch: 1.9, mono: 3.6 }[bs] * (L.lash ? 0.7 : 1), bc = mixTone(z ? hairTone(L, z).d : hc.d, OUT, 0.35).b, by = (wide ? -11.8 : -7.4) - (es[1] - 4.6) * 0.9 - (bs === 'arch' ? 1.4 : 0), d = ang || z || bs === 'angry' ? 2.6 : wide || bs === 'sad' ? -2.2 : bs === 'arch' ? -0.4 : 0.6;
    if (!lucha) { if (clown) bc = '#3a2a33'; if (!patch) brow(ctx, -5.8, by - d * 0.35, 5.8, by + d, W, bc); brow(ctx, 16.4, by - d * 0.5 - (z || ang ? 0 : 1.2), 9.8, by + d - (z || ang ? 0 : 0.8), W, bc); if (bs === 'mono' && !patch) ink(ctx, [5, by + d - 0.4, 7.6, by + d + 0.6, 10.4, by + d - 1], W * 0.8, bc); }
    ctx.save(); ctx.translate(h.p * 0.4, h.c * 0.42);
    if (clown) shape(ctx, [-1, 12, 3, 8.6, 8, 10.6, 14, 7.6, 17, 11.4, 15.6, 19.4, 8.6, 19.6, 0, 19.6, -1, 12], '#e8383f', 1);
    if (beard) beard2(ctx, L, beard, h, z, false);
    var mo = P.mouth === 'wavy' ? 'frown' : P.mouth || (mood === 'angry' || mood === 'scared' ? 'frown' : z ? 'rot' : mood === 'happy' ? 'grin' : 'flat');
    mouth2(ctx, mo, L, lucha ? R : S, z, ms);
    if (beard === 'stache' || beard === 'handlebar' || beard === 'full') stache(ctx, L, beard, z);
    ctx.restore();
    if (!lucha) nose(ctx, L, S, clown); else nose(ctx, { noseStyle: 'button' }, S);
    if (L.freckles && !z) for (i = 0; i < 6; i++) el(ctx, -3 + (i * 5.1) % 18, 5.2 + (i % 3) * 1.3, 0.6, 0.55, S.d);
    if (rnd(L, 18) < 0.16 && !lucha) { el(ctx, L.lash ? 14 : -2, L.lash ? 10 : 9, 0.9, 0.9, '#4a2a22'); } // mole
    if (male && rnd(L, 19) < 0.14 && !z && !lucha) { ink(ctx, [-3.6, 4, -2.4, 8, -3.4, 12], 1.2, mixTone(S.d, '#b03a3a', 0.4).b); for (i = 0; i < 3; i++) line(ctx, -4.8, 5.4 + i * 2.2, -1.4, 5 + i * 2.2, OUT, 0.8); } // old scar
    if (g) specs(ctx, g, L, z);
    if (!lucha) { hairDo(ctx, L, z, false, h, pit); if (L.hair === 'bald' || L.hair === 'topknot' || (own(STYLES, L.hair) || {}).skin) if (!pit) { el(ctx, 6, -17 - h.f, 4.6, 2, S.l, 0, 0.25); ink(ctx, [-9, -15 - h.f, -5, -19 - h.f, 0, -19.6 - h.f], 0.8, S.l); } }
    if (!hide && !lucha && hat !== 'football' && hat !== 'crashhelmet') { ear(ctx, -10.6, 1, S, z); if (L.lash && !clown) hoop(ctx, L, h); else if (/^(punk|rocker|pirate)$/.test(L.type)) hoop(ctx, L, h); } else if (hide && L.lash) hoop(ctx, L, h, 1);
    if (z && !lucha) { ink(ctx, [-6, 2.6, -4.6, 6, -5.4, 9.6], 1.1); for (i = 0; i < 3; i++) line(ctx, -7, 4 + i * 2.2, -3.4, 3.6 + i * 2.2, OUT, 0.9); } // stitches
    if (z && !pit && !lucha && (L.scar || 0) < 0.62) brain(ctx, L.hair === 'bald' ? 2 : -5, -22 - h.f, back);
    if (z && cls === 'embalmer') { ink(ctx, [-17, 0, -4, -11, 16, -10], 5 + 2, OUT); ink(ctx, [-17, 0, -4, -11, 16, -10], 5, '#efe4c4'); ink(ctx, [-16, 0.6, -4, -10, 15, -9], 0.8, '#b9a878'); }
    if (z && cls === 'bruiser' && mo === 'rot') { ctx.save(); ctx.translate(0, h.c * 0.42); poly(ctx, [2.6, 17, 4, 10, 6, 17], '#efe7b4', 1); poly(ctx, [11, 16.4, 13, 9.4, 14.4, 15.6], '#efe7b4', 1); ctx.restore(); }
    faceGear(ctx, L, h, false, z);
    if (hat && !lucha) hat2(ctx, hat, L, false, h, z, false);
    gearTop(ctx, L, h, false);
  }
  function hoop(ctx, L, h, low) { var r = 2.4 + rnd(L, 20) * 3, x = -12.4, y = (low ? 12 : 7.4) + r; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.lineWidth = 2.3 * K + 0.8; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 1.3; ctx.strokeStyle = one(L, 21, ['#ffd257', '#ffd257', '#e6e9f2', '#e25a9b']); ctx.stroke(); }
  function brain(ctx, x, y, back) {
    var a = lobes(x, y + 2, 7.4, 5, 0.1, -PI - 0.1, 5, 1.2); shape(ctx, [x - 9, y + 4, x - 7, y - 2, x, y - 1, x + 7, y - 2.6, x + 9, y + 3, x, y + 8.4, x - 9, y + 4], '#5a1a34', 1.4);
    a.push(x, y + 6, a[0], a[1]); shape(ctx, a, '#ef7fae', 1.5); ink(ctx, [x - 5, y + 1, x - 3, y - 3, x - 0.6, y, x + 1, y + 3, x + 3, y - 1, x + 4.6, y - 3, x + 6, y + 1], 1.2, '#a8325a'); ink(ctx, [x - 4, y - 2, x - 1, y - 4.4, x + 2, y - 3.4], 1, '#ffc4dc');
  }
  // beards follow the jaw, moustaches sit on the lip
  function beard2(ctx, L, b, h, z, back) {
    var T = hairTone(L, z), c = h.c * 0.58, j = h.j * 0.5, p = h.p * 0.6, big = /^(viking|pirate|hipster|builder)$/.test(L.type) ? 9 : 0, a, st = [], i, q;
    if (back) { shape(ctx, [8, 8, 13, 9, 16, 8, 17 + p, 17 + c, 13, 23 + c + big, 6, 24 + c + big, 3, 16], T.b, 1.6); return; }
    if (b === 'full') {
      a = [-13, 3, -9, 4, -6, 8, -2, 10.4, 2, 9.6, 8, 7.6, 14, 9.4, 16.4, 8, 17, 5, 20 + j + p, 14 + c, 15 + p, 21 + c + big * 0.6, 11, 27 + c + big * 1.3, 5, 25 + c + big, -2 - j, 25 + c + big * 0.5, -8 - j, 17 + c, -14 - j, 12, -13, 3];
      for (i = 0; i < 9; i++) { q = i / 8; st.push([-10 + q * 25, 8 + sin(q * PI) * 6, -10 + q * 25 + 1, 15 + c * 0.6 + big * 0.4, -5 + q * 18, 18 + c + sin(q * PI) * 6 + big]); }
      mass(ctx, a, st, T, z); return;
    }
    if (b === 'goatee') { a = [4, 16.4, 8.4, 14.6, 13, 16, 15 + p, 20 + c, 10 + p, 26 + c, 7, 28 + c, 4.4, 23 + c, 3, 19, 4, 16.4]; mass(ctx, a, [[6, 17, 6.6, 21, 8, 25 + c], [9, 16.6, 9.6, 21, 9, 25 + c], [12, 17, 12, 20, 10, 24 + c]], T, z); ink(ctx, [2, 9.6, 0.6, 14, 3.6, 18], 1.6, T.d); ink(ctx, [14.4, 9.4, 16, 13, 13.6, 17], 1.4, T.d); }
  }
  function stache(ctx, L, b, z) {
    var T = hairTone(L, z), hb = b === 'handlebar', a = hb ? [9, 8.8, 4, 8, 0, 11.4, -4, 14, -7, 9, -9, 13, -5, 16, 2, 17, 9, 12.4, 13, 15.6, 18, 13.4, 21, 11, 20, 7.6, 18, 11, 15, 10, 12, 8, 9, 8.8] : [9, 8.6, 3, 8, -0.6, 12, -2, 15, -0.6, 16, 4, 15.4, 8.6, 13, 13, 15.6, 16.4, 14.6, 17, 11.6, 14.4, 9.6, 12, 8, 9, 8.6];
    mass(ctx, a, [[8, 9.6, 4, 10, 0, 14], [8.4, 11, 5, 12, 2, 14.6], [10, 10, 13, 10.4, 15, 13.6]], T, z);
  }
  function specs(ctx, g, L, z) {
    var fr = g === 'big' ? '#c2407a' : g === 'round' ? '#b08a3a' : '#1c1a22', w = g === 'thick' ? 3.4 : 2, i, r, x, y = -1.4;
    function lens(x, rx, ry, sq) { ctx.beginPath(); if (sq) { ctx.moveTo(x - rx, y - ry + 1); ctx.lineTo(x + rx, y - ry - 0.2); ctx.lineTo(x + rx - 0.6, y + ry); ctx.lineTo(x - rx + 0.8, y + ry); ctx.closePath(); } else ctx.ellipse(x, y, rx, ry, 0, 0, TAU); }
    var sz = { round: [6.6, 6.6, 0], big: [7.8, 7.4, 0], square: [7, 5.6, 1], thick: [7.6, 7, 1], sun: [8, 6.4, 1] }[g] || [6.6, 6.6, 0];
    for (i = 0; i < 2; i++) {
      x = i ? 0.8 : 12.8; r = i ? 1 : 0.68; lens(x, sz[0] * r, sz[1], sz[2]);
      ctx.fillStyle = g === 'sun' ? '#1d1a26' : g === 'thick' ? 'rgba(150,225,240,.42)' : 'rgba(205,235,255,.22)'; ctx.fill(); ctx.lineWidth = w + 1.3; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = w; ctx.strokeStyle = fr; ctx.stroke();
      ctx.save(); lens(x, sz[0] * r - 0.8, sz[1] - 0.8, sz[2]); ctx.clip(); ctx.beginPath(); ctx.moveTo(x - 1, y - 9); ctx.lineTo(x + 2.4, y - 9); ctx.lineTo(x - 3.4 * r, y + 9); ctx.lineTo(x - 7 * r, y + 9); ctx.closePath(); ctx.fillStyle = g === 'sun' ? 'rgba(150,130,220,.55)' : 'rgba(255,255,255,.5)'; ctx.fill(); ctx.restore();
    }
    line(ctx, -7 - (sz[0] - 6.6), y - 1.4, -12, y - 0.6, OUT, 4); line(ctx, -7 - (sz[0] - 6.6), y - 1.4, -12, y - 0.6, fr, 1.5); if (g === 'thick') { ctx.fillStyle = '#f4efe2'; ctx.fillRect(6.2, -3, 2.6, 2.6); } // tape in the middle
    if (z && g !== 'sun') ink(ctx, [2, -7, 0, -2, 3, 1, -1, 2, -2, 5], 0.9);
  }
  // pipe, patch and so on
  function faceGear(ctx, L, h, back, z) {
    var f = L.face, y = h.c * 0.42; if (!f) return;
    if (f === 'eyepatch') { if (back) { ink(ctx, [15, -6, 0, -14, -19, -2], 2.6); return; } ink(ctx, [-15, -6, -4, -9, 2, -6, 8, -10, 15, -14], 2.6); shape(ctx, [-5.4, -5, 1, -9, 7.4, -6, 8, 3, 2, 6, -4.6, 5, -5.4, -5], '#26222c', 1.6); ink(ctx, [-2, -4.6, 1, -6, 4, -5], 1, '#6a6478'); }
    else if (f === 'pipe') { if (back) { ink(ctx, [4, 12 + y, 14, 16 + y, 20, 12 + y], 3, OUT); shape(ctx, [18, 7 + y, 20, 14 + y, 24, 14 + y, 28, 14 + y, 28, 6 + y, 23, 5 + y, 18, 7 + y], '#8a4a26', 1.6); return; } ink(ctx, [11, 14 + y, 17, 16 + y, 20, 14 + y], 1.6 + 2, OUT); ink(ctx, [11, 14 + y, 17, 16 + y, 20, 14 + y], 1.6, '#4a3a34'); shape(ctx, [18, 5 + y, 17.6, 17 + y, 23, 17.4 + y, 28.4, 17 + y, 28, 4.4 + y, 23, 6 + y, 18, 5 + y], '#a8602e', 1.8); shape(ctx, [19.4, 8 + y, 19.4, 14 + y, 22, 15 + y, 20.4, 11 + y, 19.4, 8 + y], '#d8935a'); el(ctx, 23, 5 + y, 5, 1.7, '#3a2018', 1.4); el(ctx, 23.4, 5 + y, 2.6, 0.8, '#ff8a3a'); }
    else if (f === 'cigar' && !back) { ink(ctx, [11, 14 + y, 17, 15 + y, 23, 14.6 + y], 5.6); ink(ctx, [11, 14 + y, 17, 15 + y, 22, 14.6 + y], 3.6, '#8a5a30'); el(ctx, 22.6, 14.6 + y, 1.6, 2, '#ff7a3a', 0.8); ink(ctx, [15.6, 12.6 + y, 16, 14.6 + y, 15.6, 16.6 + y], 1.6, '#ffd257'); ink(ctx, [24, 11 + y, 28, 7 + y, 25, 2 + y], 1.4, 'rgba(240,240,240,.7)'); }
    else if (f === 'toothpick' && !back) { line(ctx, 11, 14 + y, 20, 11.6 + y, OUT, 3); line(ctx, 11, 14 + y, 20, 11.6 + y, '#e8c88a', 1.1); }
    else if (f === 'bandaid' && !back) { ctx.save(); ctx.translate(11.4, 1.6); ctx.rotate(-0.24); ctx.beginPath(); ctx.rect(-5, -1.8, 10, 3.6); ctx.fillStyle = '#f0c49a'; ctx.fill(); ctx.lineWidth = 0.9; ctx.strokeStyle = OUT; ctx.stroke(); ctx.fillStyle = '#d8a070'; ctx.fillRect(-1.8, -1.5, 3.6, 3); ctx.restore(); }
  }
  function gearTop(ctx, L, h, back) { // over the hair
    var f = L.face, y = -11 - h.f * 0.6, i;
    if (f === 'goggles') { ink(ctx, [-20, y + 5, -2, y - 3, 17, y + 1], 4 + 2, OUT); ink(ctx, [-20, y + 5, -2, y - 3, 17, y + 1], 4, '#6a4a34'); if (!back) for (i = 0; i < 2; i++) { var x = i ? 2 : 13; el(ctx, x, y - 2, i ? 6.6 : 4.8, 6, '#c9a13a', 1.7); el(ctx, x, y - 2, i ? 4.6 : 3.2, 4.2, '#7fe0d8', 1.2); el(ctx, x - 1, y - 3.6, 1.5, 1.2, '#ffffff'); } }
    else if (f === 'headphones') { ink(ctx, [-12, 0, -16, -30 - h.f * 1.6, 2, -26 - h.f * 1.2, 12, -25 - h.f, 14, -16 - h.f], 3.6 + 2, OUT); ink(ctx, [-12, 0, -16, -30 - h.f * 1.6, 2, -26 - h.f * 1.2, 12, -25 - h.f, 14, -16 - h.f], 3.6, '#e8483f'); i = back ? 9.6 : -11.4; el(ctx, i, 1, 6, 8, '#26222c', 1.7); el(ctx, i - 0.8, 1, 4, 6, '#e8483f', 1.2); el(ctx, i - 1.8, -1.4, 1.2, 2, '#ff9a8a'); }
  }
  // hats: hair above the rim line is hidden, `under` draws the part behind the head
  var RIM = { cap: [-5, -11, -11], camocap: [-5, -11, -11], beanie: [-3, -11, -9], hardhat: [-6, -11, -11], toque: [-8, -13, -12], bandana: [-3, -11, -9], policecap: [-6, -12, -11], firehat: [-7, -12, -11], football: [60, 60, 60], crashhelmet: [60, 60, 60], cowboy: [-8, -13, -11], beret: [-6, -14, -12], pirate: [-7, -13, -11], viking: [-6, -12, -10], tophat: [-9, -14, -12], fedora: [-8, -13, -11], luchamask: [60, 60, 60] };
  function dome2(ctx, h, top, T, back) { // crown with a shadow side and a shine
    var a = fit([17.4, -10, 20, -22 - top * 0.5, 13, -22 - top, 5, -25 - top, -6, -24 - top, -21, -22 - top, -21.6, -5, -10, -13, 0, -12.6, 10, -13, 17.4, -10], h);
    shape(ctx, a, T.b); ctx.save(); ctx.clip(); shape(ctx, fit([-24, -34 - top, -14, -20 - top, -9, -8, -16, 0, -26, 0, -30, -14, -24, -34 - top], h), T.d); shape(ctx, fit([4, -20 - top, 10, -20 - top, 13, -14, 9, -16 - top * 0.5, 4, -20 - top], h), T.l); ctx.restore(); shape(ctx, a, null, 2);
  }
  function band2(ctx, h, col, w, y) { var a = fit([-21.4, -6 + y, 0, -14 + y, 17.6, -11 + y], h); ink(ctx, a, w + 2, OUT); ink(ctx, a, w, col); }
  function bill(ctx, h, T, side) { // peak of a cap, side -1 when worn backwards
    var a = fit(side < 0 ? [-20, -8, -30, -12, -35, -5, -36, -1, -31, 0, -25, 0, -20, -3, -20, -8] : [4, -13.4, 18, -17, 28, -11, 33, -7, 30, -4.4, 24, -7, 16, -8.4, 10, -9, 4, -9.6, 4, -13.4], h);
    shape(ctx, a, T.b, 1.9); if (side < 0) ink(ctx, fit([-22, -6, -28, -8, -33, -3], h), 1, T.l); else { shape(ctx, fit([10, -10, 20, -10, 30, -5.4, 24, -7, 16, -8.4, 12, -9, 10, -10], h), T.d); ink(ctx, fit([10, -13, 20, -14.4, 27, -9.6], h), 1.1, T.l); }
  }
  function hat2(ctx, hat, L, back, h, z, under) {
    var T = tone(L.hatColor || L.shirt2 || '#e8483f'), i, a, k, D;
    if (z) T = mixTone(T.b, '#3a3a2a', 0.22);
    if (under) {
      if (hat === 'firehat') { D = tone('#b8322c'); shape(ctx, fit([-14, -16, -32, -14, -38, 0, -36, 5, -26, 2, -16, 0, -10, -6], h), D.d, 2); }
      else if (hat === 'cowboy' || hat === 'fedora') { shape(ctx, fit(hat === 'cowboy' ? [-14, -14, -34, -26, -36, -14, -34, -4, -10, -6, 14, -8, 24, -8, 14, -16, -14, -14] : [-14, -14, -28, -14, -29, -6, -26, 0, -8, -5, 10, -8, 20, -10, 10, -16, -14, -14], h), T.d, 2); }
      else if (hat === 'bandana') { D = tone(L.hatColor || '#3d9fe0'); shape(ctx, fit([-17, -9, -27, -14, -33, -9, -28, -6, -30, 2, -24, 0, -22, 8, -17, 4, -16, -4], h), D.b, 1.8); ink(ctx, fit([-18, -8, -24, -8, -29, -8], h), 1); ink(ctx, fit([-18, -6, -22, -2, -23, 4], h), 1); }
      return;
    }
    if (hat === 'headband') { a = fit([-18, -3, -2, -12, 16.4, -10], h); ink(ctx, a, 4.8 + 2, OUT); ink(ctx, a, 4.8, T.b); ink(ctx, fit([-17, -4, -2, -13, 16, -11], h), 1.2, '#ffffff'); if (back) { shape(ctx, fit([-16, -4, -24, -4, -27, 4, -22, 3, -20, 8, -17, 2, -16, -4], h), T.b, 1.5); } }
    else if (hat === 'nursecap') { shape(ctx, fit([-10, -20, -14, -32, -15, -33, 0, -38, 16, -33, 16, -28, 13, -19, 2, -24, -10, -20], h), '#fffaf0', 1.9); shape(ctx, fit([-10, -20, -13, -29, -14, -31, -8, -28, -4, -22, -8, -22, -10, -20], h), '#cfc7da'); if (!back) { ctx.save(); ctx.translate(3 * (1 + h.t), -29 - h.f); ctx.fillStyle = '#e8383f'; ctx.fillRect(-1.6, -4, 3.2, 8); ctx.fillRect(-4, -1.6, 8, 3.2); ctx.restore(); } }
    else if (hat === 'beanie') {
      dome2(ctx, h, 7, T, back); for (i = 0; i < 6; i++) ink(ctx, fit([-16 + i * 6, -10, -15 + i * 5.6, -20, -9 + i * 3, -29], h), 0.9, i % 2 ? T.d : T.l);
      a = fit([-21.6, -4, 0, -11, 18, -8.6], h); ink(ctx, a, 7.6 + 2, OUT); ink(ctx, a, 7.6, T.d); for (i = 0; i < 12; i++) { k = at(a, (i + 0.5) / 12); line(ctx, k[0] - 0.4, k[1] - 3, k[0] + 0.4, k[1] + 3, i % 2 ? T.b : mixTone(T.d, OUT, 0.3).b, 1.1); }
      if (rnd(L, 22) < 0.5) { a = lobes(-4, -36 - h.f, 5, 4.6, 0, -TAU, 7, 0.9); shape(ctx, a, '#fffaf0', 1.6); }
    } else if (hat === 'cap' || hat === 'camocap') {
      var rev = hat === 'cap' && rnd(L, 23) < 0.4; if (hat === 'camocap') T = tone('#6f8544'); if (back !== rev) bill(ctx, h, T, rev ? -1 : 1); dome2(ctx, h, 4, T, back);
      if (hat === 'camocap') { ctx.save(); for (i = 0; i < 5; i++) { k = fit([-14 + i * 6.4, -13 - (i * 5.3) % 11], h); el(ctx, k[0], k[1], 3.6, 2.2, i % 2 ? '#47592e' : '#a29a5c', 0, i); } ctx.restore(); }
      ink(ctx, fit([-3, -28, 5, -22, 5, -12.6], h), 1); ink(ctx, fit([-3, -28, -11, -22, -13, -9.6], h), 1); k = fit([-3, -28.6], h); el(ctx, k[0], k[1], 2, 1.3, T.d, 1.2);
      if (hat === 'cap' && !back && !rev) { k = fit([11, -19], h); el(ctx, k[0], k[1], 4.2, 4.6, '#fffaf0', 1.3); star5(ctx, k[0], k[1], 3, T.b); }
      if (back === rev || !back && !rev) bill(ctx, h, T, rev ? -1 : 1);
    } else if (hat === 'hardhat') {
      T = tone(z ? '#d9ae2a' : '#ffc928'); if (back) shape(ctx, fit([-22, -8, -4, -15, 20, -11, 24, -8, 0, -9, -24, -3, -25, -6], h), T.d, 1.8);
      dome2(ctx, h, 5, T, back); a = fit([-20, -13, -14, -32, 0, -32, 12, -31, 16, -14], h); ink(ctx, a, 4 + 2, OUT); ink(ctx, a, 4, T.l); ink(ctx, fit([-16, -9, -10, -25, 0, -26], h), 0.9, T.d);
      if (!back) { shape(ctx, fit([-24, -5, -10, -15, 6, -14, 22, -15, 28, -8, 18, -9.6, 4, -10, -12, -9, -23, -2, -25, -3, -24, -5], h), T.b, 1.9); ink(ctx, fit([-20, -6, -8, -13, 8, -12.6, 18, -12.4, 23, -9.6], h), 1, T.l); k = fit([7, -20], h); el(ctx, k[0], k[1], 3.8, 3.4, '#e8483f', 1.2); }
      if (z) ink(ctx, fit([-10, -24, -6, -20, -9, -17, -4, -16, -6, -12], h), 1.3);
    } else if (hat === 'toque') {
      a = fit([15, -13, 19, -26, 22, -28, 30, -40, 17, -45, 12, -56, -1, -50, -13, -57, -18, -45, -31, -42, -24, -29, -21, -25, -18, -9, -6, -15, 2, -15, 10, -16, 15, -13], h); shape(ctx, a, '#fffaf0'); ctx.save(); ctx.clip(); shape(ctx, fit([-32, -48, -14, -40, -12, -26, -10, -14, -20, -6, -34, -20, -32, -48], h), '#cfc7da'); ctx.restore(); shape(ctx, a, null, 2);
      for (i = 0; i < 5; i++) ink(ctx, fit([-13 + i * 6.4, -16, -14 + i * 7, -26, -16 + i * 8, -36 - i % 2 * 4], h), i % 2 ? 0.8 : 1.3); ink(ctx, fit([-21, -24, 0, -31, 21, -26], h), 1.2);
      if (z) { k = fit([6, -34], h); el(ctx, k[0], k[1], 3.4, 2.6, '#9c2a3a'); el(ctx, k[0] + 4, k[1] + 3, 1.2, 1.4, '#9c2a3a'); }
    } else if (hat === 'bandana') {
      T = tone(L.hatColor || '#3d9fe0'); dome2(ctx, h, 2, T, back); for (i = 0; i < 8; i++) { k = fit([-14 + (i * 7.7) % 28, -12 - (i * 5.1) % 12], h); el(ctx, k[0], k[1], 1.5, 1.4, '#ffffff'); } band2(ctx, h, T.d, 3, 1); if (back) hat2(ctx, hat, L, back, h, z, true);
    } else if (hat === 'policecap') {
      T = tone('#2f3f78'); if (back) { shape(ctx, fit([4, -12, 18, -15, 24, -9, 14, -9, 4, -12], h), '#1b1d2a', 1.6); }
      a = fit([18, -13, 30, -23, 24, -31, 12, -40, -8, -36, -28, -36, -30, -22, -27, -14, -21, -8, -4, -16, 18, -13], h); shape(ctx, a, T.b); ctx.save(); ctx.clip(); shape(ctx, fit([-34, -34, -14, -30, -6, -22, 10, -20, 28, -20, 18, -10, -24, -2], h), T.d); ctx.restore(); shape(ctx, a, null, 2); ink(ctx, fit([-27, -20, -4, -26, 25, -23], h), 1.1); ink(ctx, fit([-20, -30, 0, -34.6, 18, -31], h), 1.3, T.l);
      band2(ctx, h, '#1b1d2a', 5, 0); band2(ctx, h, '#ffd257', 1, 1.6); if (!back) { shape(ctx, fit([3, -12, 16, -15, 25, -9, 27, -5, 20, -5, 12, -8.6, 3, -9], h), '#1b1d2a', 1.8); ink(ctx, fit([9, -11.4, 17, -11.6, 22, -7.4], h), 1.3, '#8f9cc8'); k = fit([7, -24], h); star5(ctx, k[0], k[1], 6, '#ffd257', 1.4); el(ctx, k[0], k[1], 1.8, 1.8, '#d99a20'); }
    } else if (hat === 'firehat') {
      T = tone(z ? '#a83a30' : '#d8352c'); dome2(ctx, h, 6, T, back); a = fit([-20, -12, -17, -34, -2, -34, 12, -33, 16, -15], h); ink(ctx, a, 4.4 + 2, OUT); ink(ctx, a, 4.4, T.l); ink(ctx, fit([-15, -10, -9, -26, -1, -28], h), 1.1); ink(ctx, fit([8, -12, 9, -24, 1, -29], h), 1.1);
      shape(ctx, fit([-25, -5, -10, -16, 5, -14.6, 22, -17, 27, -9, 18, -10, 4, -10, -12, -9, -24, -1, -28, -2, -25, -5], h), T.b, 1.9); band2(ctx, h, '#ffd257', 1.4, -3.4);
      if (!back) { shape(ctx, fit([3, -34, 9, -37, 15, -34, 17, -24, 9, -16, 1, -24, 3, -34], h), '#ffd257', 1.7); shape(ctx, fit([9, -33, 13, -28, 12, -24, 11, -20, 8.6, -20, 5, -21, 6, -26, 7, -28, 9, -33], h), '#e8483f', 1); }
    } else if (hat === 'football' || hat === 'crashhelmet') {
      var fb = hat === 'football'; T = tone(z ? mixHex(L.hatColor || (fb ? '#2f6fd1' : '#d8352c'), '#3a3a2a', 0.25) : L.hatColor || (fb ? '#2f6fd1' : '#d8352c'));
      a = fit(back ? [15, -8, 24, -22, 8, -32, -6, -36, -20, -27, -28, -14, -23, 2, -21, 14, -12, 15, 0, 17, 9, 11, 15, 6, 15, -8] : [16, -10, 22, -23, 8, -31, -6, -36, -20, -27, -28, -14, -23, 3, -20, 16, -8, 15, -2, 14, -3, 6, -7, 2, -6, -8, 0, -12, 16, -10], h);
      shape(ctx, a, T.b); ctx.save(); ctx.clip(); shape(ctx, fit([-30, -34, -16, -24, -13, -8, -12, 6, -4, 18, -30, 20, -30, -34], h), T.d); ink(ctx, fit(back ? [-2, -36, -8, -10, -7, 16] : [-16, 4, -22, -32, 14, -26], h), 5.6, '#fffaf0'); shape(ctx, fit([4, -27, 12, -26, 15, -17, 10, -22, 4, -27], h), T.l); if (!fb) { star5(ctx, -11, -8, 6, '#ffd257', 1.2); } ctx.restore(); shape(ctx, a, null, 2.1);
      if (!back) { if (fb) { el(ctx, -9.6, 3, 2.6, 2.8, OUT); [[-6, 7, 8, 14, 22, 9], [-6, 11, 8, 19, 21, 14], [21, 3, 24, 10, 20, 16]].forEach(function (b) { ink(ctx, b, 1.8 + 2, OUT); ink(ctx, b, 1.8, '#e6e9f2'); }); } else { shape(ctx, fit([-7, -13, 6, -17, 19, -15, 28, -21, 24, -26, 8, -31, -9, -25, -12, -18, -7, -13], h), z ? '#8fb0a0' : '#7fd8f0', 1.8); shape(ctx, fit([0, -18, 10, -22, 20, -20, 16, -24, 6, -26, 0, -23, 0, -18], h), '#ffffff'); } }
      if (z) { ink(ctx, fit([-12, -28, -8, -23, -11, -19, -5, -17, -8, -12], h), 1.5); }
    } else if (hat === 'cowboy' || hat === 'fedora') {
      var cw = hat === 'cowboy'; a = fit(cw ? [15, -12, 16, -30, 14, -39, 6, -36, 0, -39, -8, -45, -15, -36, -20, -22, -19, -8, 0, -14, 15, -12] : [15, -12, 17, -27, 14, -34, 7, -33, 1, -37, -8, -40, -14, -33, -20, -22, -19, -8, 0, -14, 15, -12], h);
      shape(ctx, a, T.b); ctx.save(); ctx.clip(); shape(ctx, fit([-24, -44, -12, -32, -8, -10, -24, -4, -24, -44], h), T.d); shape(ctx, fit([1, -38, 6, -30, 4, -22, 1, -30, 1, -38], h), T.d); shape(ctx, fit([9, -32, 13, -28, 12, -18, 9, -24, 9, -32], h), T.l); ctx.restore(); shape(ctx, a, null, 2);
      a = fit([-18, -12, 0, -18.6, 15.6, -16], h); ink(ctx, a, 5 + 2, OUT); ink(ctx, a, 5, cw ? '#4a2c1d' : '#23232b'); if (cw && !back) { k = fit([11, -17], h); el(ctx, k[0], k[1], 2.6, 2.6, '#ffd257', 1.1); }
      shape(ctx, fit(cw ? [-20, -8, 0, -16, 16, -13, 30, -20, 37, -20, 34, -6, 18, -5.6, 2, -8, -16, -2, -34, 2, -41, -14, -30, -6, -20, -8] : [-20, -8, 0, -16, 16, -13, 27, -13, 31, -6, 24, -5, 16, -6.6, 2, -9, -16, -1, -26, 3, -29, -3, -26, -7, -20, -8], h), T.b, 2); ink(ctx, fit(cw ? [2, -12.6, 20, -10, 33, -17] : [2, -13, 18, -11, 26, -8.6], h), 1.2, T.l); ink(ctx, fit([-28, -2, -18, -3, -8, -7], h), 1.4, T.d);
    } else if (hat === 'beret') {
      a = fit([17, -12, 24, -22, 14, -28, 2, -36, -14, -31, -34, -28, -33, -14, -30, -6, -20, -6, -4, -14, 17, -12], h); shape(ctx, a, T.b); ctx.save(); ctx.clip(); shape(ctx, fit([-38, -26, -20, -24, -10, -17, 4, -14, 20, -10, -20, 0, -38, -26], h), T.d); ink(ctx, fit([-4, -28, 6, -28, 14, -23], h), 2.4, T.l); ctx.restore(); shape(ctx, a, null, 2); band2(ctx, h, '#23232b', 2.6, 1); ink(ctx, fit([-12, -31, -11, -36, -8, -37], h), 2.2); if (!back) { k = fit([8, -20], h); star5(ctx, k[0], k[1], 4.4, '#ffd257', 1.2); }
    } else if (hat === 'pirate') {
      T = tone('#2b2633'); a = fit([19, -9, 30, -15, 34, -25, 22, -24, 14, -36, 4, -45, -8, -39, -20, -34, -23, -23, -34, -24, -41, -14, -30, -7, -22, -4, 0, -12, 19, -9], h); shape(ctx, a, T.b); ctx.save(); ctx.clip(); shape(ctx, fit([-42, -20, -22, -18, -10, -24, -6, -14, -20, 0, -42, 0, -42, -20], h), T.d); ink(ctx, fit([6, -38, 16, -30, 24, -22], h), 2.2, T.l); ctx.restore(); shape(ctx, a, null, 2); ink(ctx, fit([-38, -14.6, -24, -19, -18, -29, -6, -39, 4, -40.6, 14, -32, 20, -22, 26, -21, 31, -22.6], h), 1.7, '#ffd257');
      if (!back) { k = fit([5, -25], h); ctx.save(); ctx.translate(k[0], k[1]); for (i = -1; i < 2; i += 2) { line(ctx, -7, 5 * i, 7, -5 * i, OUT, 5); line(ctx, -7, 5 * i, 7, -5 * i, '#f4efe2', 2.2); } shape(ctx, [-5, -2, -5, -8, 0, -8, 5, -8, 5, -2, 4, 2, 2.6, 5, 0, 6, -2.6, 5, -4, 2, -5, -2], '#f4efe2', 1.4); el(ctx, -1.8, -1.6, 1.3, 1.6, OUT); el(ctx, 2.2, -1.6, 1.3, 1.6, OUT); ctx.restore(); } else { shape(ctx, fit([-12, -30, -26, -44, -38, -40, -30, -36, -28, -32, -20, -28, -12, -30], h), '#e8483f', 1.6); }
    } else if (hat === 'viking') {
      for (i = 0; i < 2; i++) { a = fit(i ? [-15, -18, -30, -18, -33, -31, -35, -40, -27, -48, -27, -36, -20, -32, -14, -30, -11, -28, -15, -18] : [13, -18, 25, -18, 28, -30, 30, -38, 24, -46, 22, -36, 17, -32, 14, -30, 10, -28, 13, -18], h); shape(ctx, a, '#f1e6c8', 2); ink(ctx, fit(i ? [-17, -21, -27, -22, -30, -33] : [15, -21, 23, -22, 25.6, -32], h), 1.6, '#b8a478'); }
      T = tone('#9aa3b5'); dome2(ctx, h, 5, T, back); a = fit([-4, -31, 6, -27, 6, -12], h); ink(ctx, a, 4.2 + 2, OUT); ink(ctx, a, 4.2, '#c9943a'); a = fit([-21.4, -5, 0, -13, 17.6, -10], h); ink(ctx, a, 5.6 + 2, OUT); ink(ctx, a, 5.6, '#c9943a'); for (i = 0; i < 6; i++) { k = at(a, (i + 0.5) / 6); el(ctx, k[0], k[1], 1.4, 1.4, '#ffe6a0', 0.9); } if (!back) shape(ctx, [7, -13 - h.f * 0.5, 9.6, -14 - h.f * 0.5, 11, -12 - h.f * 0.5, 11, 0, 9.4, 1, 7.4, 0, 7, -13 - h.f * 0.5], '#c9943a', 1.5);
    } else if (hat === 'tophat') {
      T = tone('#2b2838'); a = fit([15, -13, 14, -28, 19, -43, 0, -46, -20, -42, -16, -28, -18, -9, 0, -16, 15, -13], h); shape(ctx, a, T.b); ctx.save(); ctx.clip(); shape(ctx, fit([-24, -46, -11, -42, -10, -28, -9, -10, -24, -4], h), T.d); shape(ctx, fit([8, -40, 13, -40, 11, -30, 11, -18, 8, -18, 7, -30, 8, -40], h), '#7f7aa8'); ctx.restore(); shape(ctx, a, null, 2); shape(ctx, fit([19, -43, 0, -39, -20, -42, 0, -48, 19, -43], h), T.l, 1.6);
      a = fit([-17.6, -14, 0, -21, 15, -18], h); ink(ctx, a, 6.6 + 2, OUT); ink(ctx, a, 6.6, '#c8324a'); shape(ctx, fit([-21, -9, 0, -16.6, 16, -13, 26, -13, 27, -9, 18, -7.4, 2, -9.6, -16, -3, -27, 1, -27, -5, -25, -7], h), T.b, 2); ink(ctx, fit([2, -13, 16, -11.6, 23, -10], h), 1.2, '#7f7aa8');
    }
  }

  // ---------- Halloween staff: the bones, hands and ink of everybody else, with a body, outfit and head of their own ----------
  var GOLD = '#ffc83a', OWNHAT = { witch: 1, wizard: 1, pumpkin: 1 };
  var FEET = { dracula: 'smart', witch: 'curl', wizard: 'curl', pumpkin: 'boot', skeleton: 'boot', werewolf: 'claws', frank: 'slab' };
  var TORN = { skeleton: 0.6, werewolf: 0.62 }, SHORTCUT = { frank: 0.74 }; // trousers and sleeves that end early
  function tufts(x, y, rx, ry, a0, a1, n, d) { // edge of fur, leaves or torn cloth: sharp tips, round valleys
    var o = [x + cos(a0) * rx, y + sin(a0) * ry], i, a, m, e; for (i = 1; i <= n; i++) { a = a0 + (a1 - a0) * i / n; m = a - (a1 - a0) / n * 0.62; e = d * (0.75 + 0.35 * sin(i * 2.3)); o.push(x + cos(m) * rx * 0.96, y + sin(m) * ry * 0.96, x + cos(a) * (rx + e), y + sin(a) * (ry + e)); } return o;
  }
  function glow(ctx, x, y, r, col, a) { var g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, col + '00'); ctx.save(); ctx.globalAlpha *= a; el(ctx, x, y, r, r, g); ctx.restore(); }
  function clipIn(ctx, a, fn) { ctx.save(); curve(ctx, a); ctx.clip(); fn(); ctx.restore(); }
  function drop(ctx, x, y, h, col) { shape(ctx, [x, y, x - h * 0.42, y + h * 0.6, x - h * 0.2, y + h * 0.86, x, y + h, x + h * 0.2, y + h * 0.86, x + h * 0.42, y + h * 0.6, x, y], col, 0.8); }
  function patch(ctx, x, y, w, h, a, col, thread) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); poly(ctx, [-w, -h, w, -h * 0.9, w * 0.92, h, -w * 0.96, h * 0.92], col, 1); for (var i = -1; i < 2; i++) hatch(ctx, [i * w * 0.6, -h - 0.9, i * w * 0.6, -h + 0.9, i * w * 0.6, h - 0.9, i * w * 0.6, h + 0.9, -w - 0.9, i * h * 0.6, -w + 0.9, i * h * 0.6, w - 0.9, i * h * 0.6, w + 0.9, i * h * 0.6], 0.6, thread); ctx.restore(); }
  function staples(ctx, a, n, w, col) { // a seam with cross stitches
    ink(ctx, a, 1.3, col); for (var i = 0; i < n; i++) { var p = at(a, (i + 0.5) / n), q = at(a, Math.min(1, (i + 0.7) / n)), dx = q[0] - p[0], dy = q[1] - p[1], d = Math.sqrt(dx * dx + dy * dy) || 1; line(ctx, p[0] - dy / d * w, p[1] + dx / d * w, p[0] + dy / d * w, p[1] - dx / d * w, col || OUT, col ? 0.9 : 1.6); }
  }

  // limbs
  function bone(ctx, x0, y0, x1, y1, w, S) { // a shaft with two knobs on each end
    var dx = x1 - x0, dy = y1 - y0, d = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / d, ny = dx / d, r = w * 0.72, i, j;
    for (i = 0; i < 2; i++) {
      ctx.strokeStyle = ctx.fillStyle = i ? S.b : OUT; ctx.lineWidth = w + (i ? 0 : 1.7); ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.beginPath();
      for (j = 0; j < 4; j++) { var X = (j < 2 ? x0 : x1) + nx * r * 0.85 * (j & 1 ? 1 : -1), Y = (j < 2 ? y0 : y1) + ny * r * 0.85 * (j & 1 ? 1 : -1), R = r + (i ? 0 : 0.85); ctx.moveTo(X + R, Y); ctx.arc(X, Y, R, 0, TAU); } ctx.fill();
    }
    line(ctx, x0 - w * 0.3, y0, x1 - w * 0.3, y1, S.d, w * 0.42); line(ctx, x0 + w * 0.26, y0 + dy * 0.12, x1 - dx * 0.3 + w * 0.26, y1 - dy * 0.3, '#ffffff', w * 0.2);
  }
  function bonelimb(ctx, x0, y0, xm, ym, x1, y1, S, k) { // one bone above the joint, two below it
    var ax = xm - x0, ay = ym - y0, bx = x1 - xm, by = y1 - ym, a = Math.sqrt(ax * ax + ay * ay) || 1, b = Math.sqrt(bx * bx + by * by) || 1, nx = -by / b, ny = bx / b; bx /= b; by /= b;
    bone(ctx, xm - nx * 0.9, ym - ny * 0.9, xm + bx * b * k - nx * 1, ym + by * b * k - ny * 1, 1.1, S); bone(ctx, xm + nx * 0.9, ym + ny * 0.9, xm + bx * b * k + nx * 1, ym + by * b * k + ny * 1, 1.3, S); bone(ctx, x0, y0, xm, ym, 2.1, S); el(ctx, xm + 0.3, ym, 1.7, 1.7, S.b, 1.2); el(ctx, xm + 0.6, ym - 0.4, 0.6, 0.5, '#ffffff');
    B.x = xm; B.y = ym; B.ex = x1; B.ey = y1; B.nx = nx; B.ny = ny; B.bx = bx; B.by = by; B.ax = ax / a; B.ay = ay / a; B.mx = -B.ay; B.my = B.ax;
  }
  function shag(ctx, x0, y0, x1, y1, S) { // fur standing out along a forearm or shin
    var dx = x1 - x0, dy = y1 - y0, i, q, s, d = Math.sqrt(dx * dx + dy * dy) || 1, nx = dy / d, ny = -dx / d; if (nx > 0) { nx = -nx; ny = -ny; } dx /= d; dy /= d;
    for (i = 0; i < 4; i++) { q = d * (0.02 + i * 0.25); s = 3.1 - i * 0.35; var X = x0 + dx * q + nx * s * 0.8, Y = y0 + dy * q + ny * s * 0.8; shape(ctx, [X - dx * 1.2, Y - dy * 1.2, X + nx * 2, Y + ny * 2, X + nx * 2.6 + dx * 3.4, Y + ny * 2.6 + dy * 3.4, X + nx * 0.4 + dx * 2.6, Y + ny * 0.4 + dy * 2.6, X - nx * 1.6 + dx * 2.4, Y - ny * 1.6 + dy * 2.4], S.b); ink(ctx, [X - dx * 1.2, Y - dy * 1.2, X + nx * 2, Y + ny * 2, X + nx * 2.6 + dx * 3.4, Y + ny * 2.6 + dy * 3.4, X + nx * 0.4 + dx * 2.8, Y + ny * 0.4 + dy * 2.8, X - nx * 0.2 + dx * 2.6, Y - ny * 0.2 + dy * 2.6], 1.4); }
    hatch(ctx, [x0 + 0.6, y0 + 2, x0 + 0.2 + dx * 2, y0 + 2 + dy * 2.4, x0 + 1.4 + dx * d * 0.4, y0 + dy * d * 0.4, x0 + 0.8 + dx * d * 0.6, y0 + dy * d * 0.6, x0 + dx * d * 0.6, y0 + dy * d * 0.55, x0 - 0.6 + dx * d * 0.8, y0 + dy * d * 0.78], 0.6, S.l);
  }
  function ragged(ctx, T, w) { // torn end of the last limb drawn by bones()
    function p(n, b) { return [B.ex + B.nx * w * n + B.bx * b, B.ey + B.ny * w * n + B.by * b]; }
    var a = [].concat(p(-1.1, -1), p(-1.2, 1), p(-0.9, 2.4), p(-0.6, 0.4), p(-0.3, 1.2), p(0, 1), p(0.1, 3), p(0.35, 0.6), p(0.6, 1), p(0.9, 1.2), p(1.1, 2), p(1.2, 0), p(1.1, -1)); shape(ctx, a, T.b); ink(ctx, a, 1.5);
  }
  var TIPS = [[3.2, 0.2, 3.5, 1.7, 2.6, 3.2], [-2.5, 7.2, -1.2, 8.2, 0.2, 8.6, 1.9, 8.3], [-1.9, 6.6, -0.6, 7.5, 0.7, 7.9, 2.5, 7.4], [-2.8, 6.8, -1.5, 7.8, 0.2, 8.5, 2, 8.1]];
  function paw(ctx, L, S, v) { // hands: grip, near, far, seen from behind
    var m = P.mon, a = TIPS[v], i, x, y, u, w;
    if (m === 'skeleton' || m === 'pumpkin') { // finger bones, or twigs
      var tw = m === 'pumpkin', col = tw ? '#8d5e33' : S.b, lo = tw ? '#5a3a1e' : S.d, k = tw ? 1.12 : 1.04, n = a.length / 2;
      for (u = 0; u < 2; u++) {
        ctx.strokeStyle = ctx.fillStyle = u ? col : OUT; ctx.beginPath();
        for (i = 0; i < n; i++) { x = a[i * 2] * k; y = a[i * 2 + 1] * k; ctx.moveTo(v ? x * 0.36 : -1.4, v ? 1.4 : y - 0.4); ctx.lineTo(x * 0.96 + (tw ? (i & 1 ? 0.7 : -0.6) : 0), y * 0.56); ctx.lineTo(x, y); }
        if (v) { ctx.moveTo(1, 1.4); ctx.lineTo(3.9, 2.8); ctx.lineTo(4.3, 5.4); } else { ctx.moveTo(-1.6, 0); ctx.lineTo(1, 4.2); }
        ctx.lineWidth = u ? (tw ? 1.15 : 1.05) : (tw ? 2.5 : 2.3); ctx.stroke(); el(ctx, 0, 1.2, u ? 2 : 2.7, u ? 1.7 : 2.4, u ? col : OUT); if (tw) line(ctx, 0, -2.6, 0, 1, u ? col : OUT, u ? 2.2 : 3.6 / K);
      }
      for (i = 0; i < n; i++) { x = a[i * 2] * k; y = a[i * 2 + 1] * k; if (tw) { el(ctx, x * 0.9, y * 0.56, 0.75, 0.6, lo); if (v && !(i % 2)) line(ctx, x * 0.94, y * 0.7, x * 0.94 - 1.2, y * 0.82, OUT, 1.3); } else { el(ctx, x * 0.8, y * 0.5, 0.8, 0.65, col, 0.8); el(ctx, x * 0.94, y * 0.78, 0.62, 0.5, col, 0.7); } }
      el(ctx, -0.5, 1.5, 1, 0.8, lo); if (tw) { line(ctx, -0.6, -2, -0.6, 1, lo, 0.6); leaf(ctx, -2.2, 0.2, 2.6, 1.3, 0.5); } return;
    }
    fist(ctx, S, false, v);
    u = m === 'werewolf' ? 3.4 : m === 'dracula' ? 2 : m === 'witch' ? 2.7 : 0; if (m === 'werewolf') hatch(ctx, [-1.6, 0, -2.2, 2, 0.2, 0.4, -0.2, 2.4, 1.6, 0.4, 1.6, 2, -0.8, 2, -1.2, 3.6], 0.6, S.l);
    if (u) for (i = 0; i < a.length; i += 2) { // claws and long nails
      x = a[i]; y = a[i + 1]; w = m === 'werewolf' ? 0.95 : 0.55; if (v) shape(ctx, [x - w, y - 0.8, x - w * 1.1, y + u * 0.4, x + (m === 'werewolf' ? 0.5 : 0.1), y + u, x + w * 1.1, y + u * 0.4, x + w, y - 0.8, x, y - 1.3, x - w, y - 0.8], m === 'werewolf' ? '#efe4c4' : m === 'witch' ? '#7a2fc0' : '#9c1b34', 0.8);
      else shape(ctx, [x - 0.4, y - w, x + u * 0.5, y - w, x + u * 0.8, y + 0.9, x + u * 0.3, y + w, x - 0.4, y + w, x - 0.8, y, x - 0.4, y - w], m === 'werewolf' ? '#efe4c4' : m === 'witch' ? '#7a2fc0' : '#9c1b34', 0.8);
    }
    if (m === 'dracula' && v !== 2) { el(ctx, v ? 0.4 : 1.8, v ? 5.6 : 1.4, 1.1, 0.8, GOLD, 0.8); el(ctx, v ? 0.4 : 1.8, v ? 5.5 : 1.3, 0.5, 0.45, '#e0182c'); }
    if (m === 'wizard' && v !== 2) { el(ctx, v ? -1 : 1.8, v ? 5.4 : 1.4, 1.1, 0.9, GOLD, 0.8); el(ctx, v ? -1 : 1.8, v ? 5.3 : 1.3, 0.55, 0.5, '#6ff0ff'); }
    if (m === 'frank') { staples(ctx, [-2, 0.4, 0, 1.2, 2.2, 0.4], 4, 0.6); if (v !== 0) ink(ctx, [-1.8, 3.4, -0.2, 4.4, 0.8, 3], 0.7, S.d); }
  }
  function leaf(ctx, x, y, r, w, a, col) { // a pumpkin leaf with a point and a rib
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); shape(ctx, [-r, 0, -r * 0.6, -w * 1.5, 0, -w, r * 0.5, -w * 0.9, r * 1.1, 0, r * 0.5, w * 0.9, 0, w, -r * 0.6, w * 1.5, -r, 0], col || '#6fae3c', 1.1); ink(ctx, [-r, 0, 0, w * 0.2, r * 0.8, 0], 0.5, '#3f7326'); ctx.restore();
  }
  function monShoe(ctx, k, T, S, L, dk, shine) {
    var i, wz = L.type === 'wizard';
    if (k === 'claws') { // a wolf's hind foot
      shape(ctx, [-3.8, 0.4, -5, -4, -3, -8.4, 0, -10, 3, -8, 7, -7.8, 10.8, -4.6, 12.6, -2, 11.4, 0.6, 4, 1.6, -3.8, 0.4], S.b, 1.7); shape(ctx, [-3.6, 0.2, -4.6, -4, -3, -8, -1.4, -4, 1, -1.8, 6, -0.6, 11, -0.4, 4, 1.4, -3.6, 0.2], S.d);
      hatch(ctx, [-1, -7.6, -0.6, -5.6, 1.4, -7.4, 2, -5.4, 4, -6.6, 4.8, -4.8], 0.7, S.l); for (i = 0; i < 3; i++) { ink(ctx, [6.2 + i * 1.9, -4.8 + i * 1, 5.6 + i * 2.2, -2.6, 7 + i * 1.7, -0.2], 0.9); shape(ctx, [6.6 + i * 2, -0.9 - i * 0.5, 9 + i * 2, -1.6 - i * 0.4, 10 + i * 2, 1 - i * 0.3, 8 + i * 2, 1 - i * 0.3, 6.6 + i * 2, 0.6 - i * 0.4], '#efe4c4', 0.9); } return;
    }
    if (k === 'slab') { // heavy lab boots on thick soles, steel toes
      shape(ctx, [-4, -2, -4.4, -7, -4.2, -11.4, 0, -12.6, 4.2, -11.4, 4, -8.6, 7.4, -9, 11.6, -7.6, 12.4, -4, 11.6, -2, 4, -0.8, -4, -2], T.b, 1.7); shape(ctx, [-3.8, -2, -4.2, -7, -4, -11.4, -2, -11.6, -1.2, -7, 1, -4, 6, -3, 11, -3.4, 4, -1, -3.8, -2], T.d);
      shape(ctx, [6.4, -2, 5.6, -5.4, 7, -8.6, 11.4, -8, 12.6, -4.6, 12.2, -2.4, 9, -1.6, 6.4, -2], '#8f99a8', 1.2); ink(ctx, [7.4, -7.4, 10, -7.2, 11.6, -5], 0.9, '#e4ecf4'); el(ctx, 8, -3.4, 0.5, 0.5, OUT); el(ctx, 11, -3.6, 0.5, 0.5, OUT);
      shape(ctx, [-4.6, -2.6, 4, -1.2, 12.6, -2.6, 13.4, -0.4, 12.6, 1.4, 4, 2.6, -4.8, 1.6, -5.4, -0.4, -4.6, -2.6], dk, 1.4); hatch(ctx, [-3, 0, -3, 1.6, -0.6, 0.3, -0.6, 1.9, 2, 0.4, 2, 2, 4.6, 0.4, 4.6, 2, 7.2, 0.2, 7.2, 1.8, 9.8, -0.1, 9.8, 1.4], 0.7, OUT); hatch(ctx, [0.4, -11, 4, -10, 0.6, -9, 4.2, -8, 1.4, -7.2, 5.2, -6.6], 0.9, '#c9b48a'); return;
    }
    shape(ctx, wz ? [-3.6, -0.8, -4.2, -4, -3.4, -7, 0, -7.8, 3, -6.8, 6, -6.4, 9.6, -4, 13.4, -2.4, 13.6, -6.6, 13.4, -9.4, 11, -8.4, 10.6, -10.6, 14, -11, 16, -8.6, 15.4, -3.6, 14.6, 0.6, 8, 0.6, 3, 1, -3.6, -0.8]
      : [-3.4, -1, -3.8, -5, -3.6, -10.8, 0, -11.8, 3.5, -10.8, 3, -8, 3.8, -6.4, 7, -5.6, 10, -3.2, 13, -2.6, 13.2, -5.8, 12, -7.4, 13.6, -8.4, 15.4, -6.6, 15.2, -3, 14.2, 0.4, 8, 0.6, 4, 0.6, 3, -0.4, 1.4, 1.2, -3.4, 1.2, -3.6, 0, -3.4, -1], T.b, 1.6);
    shape(ctx, wz ? [-3.4, -1, -3.8, -4, -3.2, -6.6, -1.4, -4, 2, -2, 8, -0.8, 12, -0.4, 3, 0.8, -3.4, -1] : [-3.4, -1, -3.6, -5, -3.4, -10.6, -2, -10.6, -1.4, -6, 0.6, -3.4, 4, -2, 11, -1.4, 4, 0, -3.4, -1], T.d); ink(ctx, wz ? [1, -6.4, 6, -5.4, 10, -2.8] : [2.4, -10, 1.8, -7, 4, -5.4], 0.9, shine);
    if (wz) { el(ctx, 12.6, -10, 1.5, 1.5, GOLD, 0.9); star5(ctx, 4.4, -3.6, 2, '#ffe680'); ink(ctx, [-3.6, -6.8, 0, -5.8, 3.4, -6.8], 1.5, GOLD); }
    else { ink(ctx, [-3.7, -10.6, 0, -9.4, 3.6, -10.6], 1.5, '#b06af0'); poly(ctx, [1.6, -5.6, 5.4, -5, 5, -1.8, 1.4, -2.2], GOLD, 1.1); poly(ctx, [2.6, -4.5, 4.3, -4.2, 4.1, -2.8, 2.5, -3], T.d, 0.7); }
  }
  function stockings(ctx, L, hx, hy, kx, ky, ax, ay) { // striped, on the legs under a skirt or robe
    var wz = L.type === 'wizard', i, q, x, y, u; ctx.fillStyle = wz ? '#6a4fb8' : '#241a38'; ctx.fillRect(Math.min(hx, kx, ax) - 9, hy - 6, 40, 34);
    if (!wz) for (i = 0; i < 7; i++) { q = (i + 0.3) / 7; u = q < 0.5 ? q * 2 : q * 2 - 1; x = q < 0.5 ? hx + (kx - hx) * u : kx + (ax - kx) * u; y = q < 0.5 ? hy + (ky - hy) * u : ky + (ay - ky) * u; ink(ctx, [x - 5, y - 0.4, x, y + 1, x + 5, y - 0.4], 1.25, L.hairColor === '#f28c28' ? '#f28c28' : '#b06af0'); }
  }
  function monHem(ctx, L, T, x0, y0, x1, y1, top) { // pattern on a skirt or robe
    var i, q, x, y, g; function p(u, v) { return [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u - v]; }
    if (L.type === 'witch') { // spider web in silver thread
      for (i = 0; i < 6; i++) { q = p(i / 5, 0); ink(ctx, [0, top, q[0] * 0.5, (q[1] + top) / 2, q[0], q[1]], 0.45, '#a884e0'); }
      for (g = 0; g < 3; g++) for (i = 0; i < 5; i++) { x = p(i / 5, 2 + g * 4); y = p((i + 1) / 5, 2 + g * 4); q = 1 - g * 0.18; ink(ctx, [x[0] * q, x[1], (x[0] + y[0]) / 2 * q, x[1] - 1.8, y[0] * q, y[1]], 0.45, '#a884e0'); }
      ink(ctx, [x0 - 1, y0 - 0.6, (x0 + x1) / 2, (y0 + y1) / 2 + 1, x1 + 1, y1 - 0.6], 1.2, '#7a45c8'); return;
    }
    q = p(0, 2); g = p(1, 2); ink(ctx, [q[0] - 2, q[1], (q[0] + g[0]) / 2, (q[1] + g[1]) / 2 + 1.6, g[0] + 2, g[1]], 3, GOLD); ink(ctx, [q[0] - 2, q[1] - 2, (q[0] + g[0]) / 2, (q[1] + g[1]) / 2 - 0.4, g[0] + 2, g[1] - 2], 0.7, '#b8791a');
    for (i = 0; i < 7; i++) { x = p((i + 0.5) / 7, 1.6); poly(ctx, [x[0], x[1] - 0.9, x[0] + 0.9, x[1] + 0.3, x[0], x[1] + 1.5, x[0] - 0.9, x[1] + 0.3], '#3a6ff0'); }
    [[0.18, 7, 2.4], [0.36, 11, 1.4], [0.8, 7.4, 2], [0.93, 11.6, 1.2], [0.1, 13, 1.2]].forEach(function (s) { x = p(s[0], s[1]); star5(ctx, x[0], x[1], s[2], '#ffe680'); });
    x = p(0.62, 8); if (!P.back) { ink(ctx, [x[0] - 4.4, top, x[0] - 5, (top + x[1]) / 2, x[0] - 5.4, y0], 1.4, GOLD); ink(ctx, [x[0] - 1.4, top, x[0] - 1.2, (top + x[1]) / 2, x[0] - 1, y0], 1.4, GOLD); }
  }
  function monCuff(ctx, L, sl, hx, hy) {
    var m = L.type, bx = B.bx, by = B.by, nx = B.nx, ny = B.ny, x = B.ex, y = B.ey, w = form(L).long[3] + 0.3, i; function p(n, b) { return [x + nx * n + bx * b, y + ny * n + by * b]; }
    if (m === 'skeleton') { x = hx; y = hy; band(ctx, hx - bx * 2.2, hy - by * 2.2, bx, by, 2.9, 3.4, '#2b2733'); for (i = -1; i < 2; i++) { var s = p(i * 2.1, -3.9); poly(ctx, [s[0] - bx * 0.9 + nx * 0.2, s[1] - by * 0.9, s[0] + nx * (i || 0.8) * 2, s[1] + ny * (i || 0.8) * 2, s[0] + bx * 0.9, s[1] + by * 0.9], '#dfe6ee', 0.9); } return; }
    if (m === 'witch' || m === 'wizard') { // wide sleeves that hang open
      var wz = m === 'wizard', a = wz ? [].concat(p(-2.6, -6), p(-4.4, -2), p(-5.6, 2), p(-1, 3.8), p(3.8, 2.4), p(3.4, -2), p(2.6, -6)) : [].concat(p(-2.4, -6), p(-4, -2), p(-6, 2.6), p(-3.4, 1), p(-2.6, 3.8), p(-1, 1.6), p(0.6, 3.8), p(1.4, 1.4), p(4.4, 2.6), p(3, -2), p(2.4, -6));
      shape(ctx, a, sl.b, 1.6); clipIn(ctx, a, function () { shape(ctx, [].concat(p(-8, -8), p(-2.4, -6), p(-2, 4), p(-6, 6), p(-9, 4), p(-9, 0), p(-8, -8)), sl.d); if (wz) { ink(ctx, [].concat(p(-7, 1.4), p(-1, 3), p(5, 1.6)), 2, GOLD); s = p(0.4, -2); star5(ctx, s[0], s[1], 1.5, '#ffe680'); } else ink(ctx, [].concat(p(-7, 1), p(-1, 1.6), p(5, 1)), 0.9, '#b06af0'); });
      ink(ctx, [].concat(p(-0.6, 0.6), p(-0.6, -2), p(0, -5)), 0.8); return;
    }
    if (m === 'dracula') { band(ctx, x + bx * 1.8, y + by * 1.8, bx, by, w + 0.3, 2, '#fffaf0'); band(ctx, x - bx * 0.2, y - by * 0.2, bx, by, w + 0.7, 3.6, '#8f1c34'); band(ctx, x - bx * 3.6, y - by * 3.6, bx, by, w + 0.7, 0.7, GOLD); i = p(0.4, -1.9); el(ctx, i[0], i[1], 0.7, 0.7, GOLD, 0.7); return; }
    if (m === 'pumpkin') { hatch(ctx, [].concat(p(-2, -1), p(-3.4, 3.2), p(-0.8, -1), p(-1.4, 4), p(0.4, -1), p(0.6, 3.6), p(1.4, -1), p(2.6, 3.6), p(2.2, -1), p(3.8, 2)), 1.9, OUT); hatch(ctx, [].concat(p(-2, -1), p(-3.4, 3.2), p(-0.8, -1), p(-1.4, 4), p(0.4, -1), p(0.6, 3.6), p(1.4, -1), p(2.6, 3.6), p(2.2, -1), p(3.8, 2)), 1, '#f0cf6a'); band(ctx, x, y, bx, by, w + 0.7, 3.4, mixTone(sl.b, sl.l, 0.3).b); line(ctx, x - bx * 0.6 - nx * w, y - by * 0.6 - ny * w, x - bx * 0.6 + nx * w, y - by * 0.6 + ny * w, '#e8851e', 0.9); return; }
    if (m === 'frank') { ragged(ctx, sl, 3.2 * form(L).a * 0.9); x = hx; y = hy; band(ctx, hx - bx * 0.6, hy - by * 0.6, bx, by, form(L).arm[3] + 0.9, 3, '#8f99a8'); band(ctx, hx - bx * 0.9, hy - by * 0.9, bx, by, form(L).arm[3] + 0.9, 0.8, '#dfe8f0'); el(ctx, hx - bx * 2.2 + 0.4, hy - by * 2.2, 0.7, 0.7, '#4c5564', 0.6); if (!P.behind && !P.held) for (i = 0; i < 3; i++) el(ctx, hx - 3.4 - i * 0.3, hy - by * 1 + 1.6 + i * 2.1, i & 1 ? 0.7 : 1.2, 1.4, null, 2.1); return; }
    if (m === 'werewolf') { x = B.x; y = B.y; bx = B.ax; by = B.ay; nx = B.mx; ny = B.my; w = form(L).tee[1] * 0.98; i = [].concat(p(-1.05 * w, -1.6), p(-1.1 * w, 0), p(-0.95 * w, 2.6), p(-0.6 * w, 0), p(-0.3 * w, 0.8), p(-0.1 * w, 0.4), p(0.1 * w, 3), p(0.4 * w, 0.2), p(0.6 * w, 0.8), p(0.9 * w, 0.6), p(1.1 * w, 2), p(1.15 * w, 0), p(1.05 * w, -1.6)); shape(ctx, i, sl.b); ink(ctx, i, 1.5); }
  }

  // outfits: WEAR is cut off at the edge of the body, OVER lies on top of it
  function monTorso(ctx, L, S, back) {
    var m = L.type, F = form(L), T = m === 'werewolf' ? S : tone(L.shirt); P.form = F.b;
    if (m === 'skeleton') { ribcage(ctx, L, S, back); P.form = null; return; }
    torsoPath(ctx); ctx.fillStyle = T.b; ctx.fill(); ctx.save(); ctx.clip(); WEAR[m](ctx, L, S, F, T, back); folds(ctx, F);
    curve(ctx, F.b.slice(16), true); ctx.lineWidth = 2.6; ctx.strokeStyle = T.l; ctx.globalAlpha *= 0.8; ctx.stroke(); ctx.restore();
    torsoPath(ctx); ctx.lineWidth = 1.7 * K; ctx.strokeStyle = OUT; ctx.stroke(); if (OVER[m]) OVER[m](ctx, L, S, F, T, back); P.form = null;
  }
  var WEAR = {
    dracula: function (ctx, L, S, F, T, back) {
      if (back) { ink(ctx, [0, -44, 0.6, -30, 0, -14], 1); return; }
      inside(ctx, '#9c1b34', -4, 9.6); ctx.save(); ctx.globalAlpha *= 0.8; for (var i = 0; i < 6; i++) { var x = -1.6 + (i % 2) * 6.4, y = -31 + i * 2.5; ink(ctx, [x - 1.8, y, x - 0.6, y - 2.4, x + 0.8, y - 0.4, x + 1.4, y + 1.4, x - 0.2, y + 0.8], 0.6, '#e8627a'); } ctx.restore();
      ink(ctx, [2.6, -34, 3, -26, 2.8, -17], 1); buttons(ctx, 1.2, -29.6, 4, 3.3, 0.75, GOLD); buttons(ctx, 4.8, -29.8, 4, 3.3, 0.75, GOLD); poly(ctx, [-8, -17.4, -1, -15.6, 1.4, -13.6, 3, -16, 4.6, -13.8, 7, -16, 12, -18, 12, -8, -8, -8], tone(L.pants).b, 1.2); lapels(ctx, T, '#d8243c');
    },
    witch: function (ctx, L, S, F, T, back) {
      var C = tone('#241a38'), i; shape(ctx, [-12, -31.6, -4, -30, 1, -33.6, 4, -31.4, 7, -33.8, 11, -31, 14, -31, 14, -20, 12, -8, 0, -6, -12, -8, -14, -20, -12, -31.6], C.b, 1.4);
      if (back) { for (i = 0; i < 4; i++) hatch(ctx, [-2, -29 + i * 3, 2.4, -26.6 + i * 3, 2.4, -29 + i * 3, -2, -26.6 + i * 3], 0.7, '#c79af5'); belt(ctx, F, -21, 3.2, '#5a3a24', null); return; }
      shape(ctx, [-1.4, -45, 3.4, -36.4, 8, -45], S.b, 1); ink(ctx, [2.4, -41, 3.6, -38.6, 3.6, -36.8], 0.7, S.d);
      ink(ctx, [-5.4, -30, -3, -24, -4, -17], 0.8, C.l); ink(ctx, [9, -30, 7, -24, 8, -17], 0.8, C.l); poly(ctx, [0.8, -32, 6.4, -32, 5.6, -17, 1.4, -17], '#7a45c8', 1); for (i = 0; i < 4; i++) hatch(ctx, [1.2, -30.6 + i * 3.3, 5.8, -28.2 + i * 3.3, 5.8, -30.6 + i * 3.3, 1.2, -28.2 + i * 3.3], 0.8, '#f4e6ff'); belt(ctx, F, -21, 3.2, '#5a3a24', GOLD, 2.3);
    },
    pumpkin: function (ctx, L, S, F, T, back) {
      if (back) { ink(ctx, [0, -44, 0.8, -30, 0, -14], 1.1); patch(ctx, -4, -27, 3, 2.8, 0.2, '#8a5a30', '#f0cf6a'); ink(ctx, [9, -42, 1, -34, 6, -28, 10, -24, 2, -19], 1.6, '#5d9a34'); leaf(ctx, 4.6, -29, 2.8, 1.5, 0.8); belt(ctx, F, -21.6, 3.4, '#4a3526', null); return; }
      inside(ctx, '#c9762a', -3.4, 9.4); for (var i = 0; i < 4; i++) ink(ctx, [-6, -37 + i * 5.4, 3, -35 + i * 5.4, 12, -37 + i * 5.4], 1.1, '#f0a24a'); ink(ctx, [3, -40, 3.4, -28, 3, -14], 0.9); buttons(ctx, 3.2, -32, 3, 4.4, 1, '#4a3526'); lapels(ctx, T, '#e8851e'); patch(ctx, -6.6, -23, 2.3, 2.3, 0.15, '#8a5a30', '#f0cf6a'); belt(ctx, F, -21.6, 3.4, '#4a3526', GOLD, 2.6);
    },
    werewolf: function (ctx, L, S, F, T, back) {
      var C = tone(L.shirt), fr = mixTone(S.b, '#f0dfc4', 0.62), i;
      if (back) { shape(ctx, [-20, -48, 20, -48, 20, -8, 8, -8, 4, -24, 2, -36, -1, -30, -5, -18, -9, -8, -20, -8], S.b); cloth(ctx, [-20, -48, 0, -46, 20, -48, 20, -30, 17, -22, 12, -27, 9, -20, 5, -28, 2, -24, -1, -30, -4, -22, -8, -26, -13, -19, -20, -30, -20, -48], C, 0); ink(ctx, [-20, -30, -13, -19, -8, -26, -4, -22, -1, -30, 2, -24, 5, -28, 9, -20, 12, -27, 17, -22, 20, -30], 1.5); hatch(ctx, [-5, -21, -4, -17, 0, -23, 0.6, -19, 5, -21, 5.6, -17], 0.7, S.l); belt(ctx, F, -20.4, 3, '#4a2f1e', null); return; }
      var a = [-7, -46, -9, -36, -5, -30, -6, -24, -2, -16, 3, -13, 7, -17, 9, -24, 8, -30, 13, -37, 10, -46]; shape(ctx, a, fr.b); for (i = 0; i < 14; i++) { var X = -4.6 + (i * 4.3) % 14, Y = -37 + i * 1.5; ink(ctx, [X - 1.2, Y, X - 0.6, Y + 1.6, X, Y + 2.4, X + 0.4, Y + 1.4, X + 1.1, Y + 0.2], 0.8, i & 1 ? fr.d : S.b); }
      ink(ctx, [-6, -30, -1, -26.4, 2.8, -29.4], 1); ink(ctx, [3.2, -29.4, 8, -26.6, 13, -30.6], 1); ink(ctx, [3, -36, 3.4, -32, 3, -29.4], 0.8);
      var l = [-20, -48, -8, -47, -6, -40, -9.6, -34, -6.6, -29, -9.4, -24, -6.4, -20, -10, -16, -20, -14, -24, -30, -20, -48], r = [20, -48, 11, -47, 9.6, -41, 13, -36, 10, -31, 12.4, -26, 9, -21, 13, -14, 24, -20, 24, -36, 20, -48]; cloth(ctx, l, C, 0.05); shape(ctx, l, null, 1.5); cloth(ctx, r, C, -0.05); shape(ctx, r, null, 1.5); belt(ctx, F, -20.4, 3, '#4a2f1e', '#c9d2dc', 2.4);
    },
    frank: function (ctx, L, S, F, T, back) {
      if (back) { ink(ctx, [0, -45, 0.8, -30, 0, -13], 1.2); staples(ctx, [-13, -36, 0, -33, 13, -36], 9, 1.2, '#c9b48a'); patch(ctx, 5, -24, 3.6, 3.4, -0.15, '#7a4f3c', '#e0c890'); belt(ctx, F, -20.4, 3.6, '#5a4a34', null); return; }
      inside(ctx, '#cfc4a0', -4.4, 10.4); for (var i = 0; i < 7; i++) ink(ctx, [-8, -37 + i * 3.6, 3, -34.8 + i * 3.6, 14, -37 + i * 3.6], 1.5, '#7a3038'); shape(ctx, [-3.6, -46, -1.4, -36, 3.4, -31, 7.4, -36, 9.4, -46], S.b, 1.2); staples(ctx, [0.6, -43, 3.2, -38, 3.4, -31.8], 4, 1.4); lapels(ctx, T); patch(ctx, -9, -24, 3, 3, 0.12, '#7a4f3c', '#e0c890'); belt(ctx, F, -20.4, 3.6, '#5a4a34', '#aab4c0', 3);
    },
    wizard: function (ctx, L, S, F, T, back) {
      var g; for (g = 0; g < 9; g++) el(ctx, -8 + (g * 6.1) % 17, -40 + (g * 7.7) % 25, 0.45, 0.45, '#cfe4ff'); star5(ctx, -6.4, -30, 1.9, '#ffe680'); star5(ctx, 8.8, -24, 1.7, '#ffe680');
      if (back) { star5(ctx, 1, -31, 4.6, '#ffe680', 1); ink(ctx, [-3.6, -26, 1, -24, 5.4, -26], 0.8, '#ffe680'); belt(ctx, F, -22, 2.8, '#7a4a24', null); return; } ink(ctx, [-0.6, -46, -0.8, -30, -1, -10], 1.4, GOLD); ink(ctx, [5.4, -46, 5.6, -30, 5.4, -10], 1.4, GOLD); belt(ctx, F, -22, 2.8, '#7a4a24', GOLD, 2.3);
    }
  };
  var OVER = {
    dracula: function (ctx, L, S, F, T, back) {
      if (back) return; ink(ctx, [-3.4, -24.6, -0.6, -21.4, 2.6, -24], 1.1, GOLD); ink(ctx, [-3.6, -26, 0, -20, 4, -25.2], 0.8, GOLD);
      shape(ctx, [-0.6, -43, -2.6, -38, 0.2, -34.6, -0.6, -31.4, 2.4, -29.6, 3.8, -27.6, 5.2, -29.6, 8, -31.4, 7.2, -34.6, 10, -38, 8, -43], '#fffaf0', 1.4); hatch(ctx, [1.4, -36, 1, -32, 3.6, -35.6, 3.8, -30, 5.8, -36, 6.4, -32], 0.7, '#a99fb8'); el(ctx, 3.7, -37.4, 2.2, 2, GOLD, 1); el(ctx, 3.7, -37.4, 1.3, 1.2, '#e0182c', 0.6); el(ctx, 3.2, -37.9, 0.4, 0.35, '#ffffff');
      shape(ctx, [-11.6, -43, -12.6, -37, -8.4, -35.4, -5, -36.4, -3.4, -39.6, -4, -44, -7, -47, -11.6, -43], '#2b2140', 1.6); shape(ctx, [10.6, -43, 12, -38, 9.8, -36.6, 8.8, -39, 7.8, -44, 9, -46, 10.6, -43], '#2b2140', 1.5); ink(ctx, [-10.6, -42, -11, -38, -8, -36.8], 0.9, '#5a4a80'); // the cape over the shoulders
    },
    witch: function (ctx, L, S, F, T, back) {
      var i, b; if (back) return;
      [[-5.6, -17.4, '#7dff5a'], [8, -17.6, '#ff6ad0']].forEach(function (q) { b = q[2]; ctx.save(); ctx.translate(q[0], q[1]); shape(ctx, [-0.8, -2, -0.9, 0, -2.4, 1.2, -2.8, 3.4, -1.8, 5.6, 0, 5.6, 1.8, 5.6, 2.8, 3.4, 2.4, 1.2, 0.9, 0, 0.8, -2], '#dff3ff', 1.2); shape(ctx, [-2.4, 2.4, 0, 1.8, 2.4, 2.4, 2.4, 5, 0, 5.2, -2.4, 5, -2.4, 2.4], b); el(ctx, -1, 3.4, 0.5, 0.5, '#ffffff'); poly(ctx, [-1, -3.4, 1, -3.4, 0.8, -1.6, -0.8, -1.6], '#a8703a', 0.8); ctx.restore(); });
      shape(ctx, [-9.6, -42.6, -11, -38.6, -7.6, -36.8, -5.4, -38.4, -3.6, -36.2, -1, -37.6, 1, -35, 3.4, -37, 5.4, -35.4, 7, -37.6, 9.4, -36.8, 11, -40, 9, -43, 6, -40.6, 3.4, -39.6, 0, -40.6, -4, -44.4, -9.6, -42.6], '#7a45c8', 1.4); ink(ctx, [-8, -41, -3, -38.6, 3.4, -38.2], 0.7, '#c79af5'); // ruffled neck and a moon pin
      shape(ctx, [3, -39.8, 0, -38.6, 1.4, -35.8, 3, -33.8, 5.8, -35, 3.4, -35.4, 3.2, -37.2, 3, -38.6, 5, -39.6], GOLD, 1);
    },
    pumpkin: function (ctx, L, S, F, T, back) {
      if (back) return; ink(ctx, [-9, -40, -1, -33, -7, -28, -11, -23, -4, -20], 1.7, '#3f7326'); ink(ctx, [-9, -40, -1, -33, -7, -28, -11, -23, -4, -20], 1, '#6fae3c'); leaf(ctx, -5.4, -32.6, 2.6, 1.4, 0.4); leaf(ctx, -7.6, -25.6, 2.2, 1.2, 2.4);
      ctx.save(); ctx.translate(9.6, -13.6); ctx.scale(0.82, 0.82); line(ctx, 0, -7, 0, -4, OUT, 1.6); shape(ctx, [-4, -3, -6.6, 0, -4, 3.6, 0, 4.8, 4, 3.6, 6.6, 0, 4, -3, 0, -4.6, -4, -3], '#ff931f', 1.4); ink(ctx, [-1.6, -3.6, -3, 0, -1.6, 4], 0.7, '#c9560d'); ink(ctx, [2, -3.6, 3.4, 0, 2, 4], 0.7, '#c9560d'); poly(ctx, [-3, 0, -1.8, -2, -0.6, 0], '#fff08a', 0.7); poly(ctx, [1, 0, 2.2, -2, 3.4, 0], '#fff08a', 0.7); poly(ctx, [-3, 1.2, 0, 2, 3.6, 1.2, 2, 3, 0.6, 2.4, -1.2, 3.2], '#fff08a', 0.7); ctx.restore(); // a small lantern on the belt
    },
    werewolf: function (ctx, L, S, F, T, back) {
      if (back) return; ink(ctx, [-6, -42, 2, -29, 10.6, -42], 2.2, OUT); ink(ctx, [-6, -42, 2, -29, 10.6, -42], 1.1, '#c9d2dc'); shape(ctx, [0.4, -36, 1, -33.4, 2.2, -31, 3.6, -33.4, 4, -36, 2.2, -37, 0.4, -36], '#efe4c4', 1.1); // a tooth on a chain
    },
    frank: function (ctx, L, S, F, T, back) {
      if (!back) { el(ctx, -7.6, -33.6, 0.9, 0.9, '#aab4c0', 0.8); ink(ctx, [-11.4, -35.4, -8.6, -34.4, -5.6, -35.6], 0.9); staples(ctx, [10.6, -40, 11.4, -35, 13, -31], 4, 1, '#c9b48a'); }
    },
    wizard: function (ctx, L, S, F, T, back) {
      var M = tone('#3b2c8f'), a = back ? [-11, -42, -13.4, -36, -10, -30.4, 0, -26.6, 10, -30.4, 12.6, -36, 10.4, -42, 0, -46, -11, -42] : [-11, -42.6, -13.6, -36, -11, -31, -5, -29.6, 0.6, -31.6, 2.4, -36, 3.6, -38, 6, -34.6, 10, -32, 12.4, -34, 11.8, -39, 9.6, -43, 0, -46, -11, -42.6]; shape(ctx, a, M.b, 1.6); // short shoulder cape with a gold edge
      clipIn(ctx, a, function () { shape(ctx, [-16, -46, -8, -44, -9, -36, -6, -28, -16, -28, -18, -38, -16, -46], M.d); ink(ctx, back ? [-13, -35, -9, -29.6, 0, -28, 9, -29.6, 12.4, -35] : [-13, -35.6, -10, -30.6, -4.6, -31, 0.4, -32, 2.6, -37], 1.7, GOLD); if (!back) ink(ctx, [4.6, -37, 7, -34, 12, -34.6], 1.5, GOLD); }); if (back) return;
      poly(ctx, [-9.4, -19, -4.4, -18.4, -5, -11.6, -10, -12.4], '#8f2f3c', 1.2); ink(ctx, [-9, -18, -9.4, -15, -9.6, -12.6], 0.8, '#fff3d0'); star5(ctx, -7, -15.4, 1.5, GOLD); // spell book on the belt
    }
  };
  function ribcage(ctx, L, S, back) { // open chest, open vest
    var T = tone(L.shirt), i, y, w, a = form(L).b; shape(ctx, [-5, -43, -9.4, -38, -9, -31, -7.4, -25.4, -4, -22.4, 1, -20, 6, -22.4, 8.6, -26, 10, -32, 9.8, -38, 6, -43, 1, -44, -5, -43], '#2a1a3c');
    for (i = 0; i < 6; i++) { el(ctx, back ? 0.4 : 1.4 - i * 0.1, -41 + i * 4.3, 1.9, 1.7, S.b, 1.3); el(ctx, back ? 0 : 1 - i * 0.1, -40.6 + i * 4.3, 0.9, 0.6, S.d); } // backbone
    for (i = 0; i < 5; i++) { y = -39.6 + i * 3.6; w = [8, 9.2, 9.2, 8.2, 6.4][i]; if (back) { ink(ctx, [-w, y + 2.4, -w * 0.6, y - 1.8, 0, y], 2.9, OUT); ink(ctx, [-w, y + 2.4, -w * 0.6, y - 1.8, 0, y], 1.6, S.d); ink(ctx, [w, y + 2.4, w * 0.6, y - 1.8, 0, y], 2.9, OUT); ink(ctx, [w, y + 2.4, w * 0.6, y - 1.8, 0, y], 1.6, S.b); } else { ink(ctx, [2.6, y + 0.4, -3.4, y + 3.8, -w + 0.4, y], 2.9, OUT); ink(ctx, [2.6, y + 0.4, -3.4, y + 3.8, -w + 0.4, y], 1.7, S.b); ink(ctx, [4, y + 0.4, 7, y + 3.4, w + 0.8, y], 2.9, OUT); ink(ctx, [4, y + 0.4, 7, y + 3.4, w + 0.8, y], 1.7, S.b); ink(ctx, [0, y + 1, -3.4, y + 2.8, -w + 1.6, y - 0.2], 0.4, '#ffffff'); } }
    if (!back) { shape(ctx, [1.8, -41, 1.6, -34, 2.4, -26, 3.4, -22.4, 4.4, -26, 5, -34, 4.8, -41, 3.4, -42.4, 1.8, -41], S.b, 1.3); ink(ctx, [2.6, -40, 2.6, -32, 3, -26], 0.7, S.d); ink(ctx, [3, -41, -3, -41.4, -8.4, -43], 3.3, OUT); ink(ctx, [3, -41, -3, -41.4, -8.4, -43], 2, S.b); ink(ctx, [4, -41, 7, -41.4, 9.4, -42.6], 3.3, OUT); ink(ctx, [4, -41, 7, -41.4, 9.4, -42.6], 2, S.b); }
    shape(ctx, [-6.6, -21.6, -7.4, -17.6, -4, -16, 0, -14.6, 5, -16, 7.6, -17.6, 6.8, -21.6, 4, -18.6, 0.4, -18.4, -3.4, -18.6, -6.6, -21.6], S.b, 1.4); // hip bone
    if (back) { // studded vest with a patch of its own
      shape(ctx, a, T.b); clipIn(ctx, a, function () { folds(ctx, form(L)); shape(ctx, [-4.6, -30, -5, -36, 0.6, -36.4, 6, -36, 5.6, -30, 5, -27.6, 3.4, -27, 3, -24.6, 0.4, -24.6, -2.2, -24.6, -2.4, -27, -4.2, -27.6, -4.6, -30], S.b, 1.2); el(ctx, -1.8, -31, 1.5, 1.7, '#1fa8ff', 1); el(ctx, 2.8, -31, 1.5, 1.7, '#1fa8ff', 1); hatch(ctx, [-0.8, -26.8, -0.8, -24.8, 0.7, -26.8, 0.7, -24.8, 2, -26.8, 2, -24.8], 0.7, OUT); ink(ctx, [-8.4, -40, 0, -37.6, 8.4, -40], 0.8, T.l); belt(ctx, form(L), -20, 2.6, '#17130f', null); }); shape(ctx, a, null, 1.7);
    } else {
      w = [-4.6, -44.6, -9.6, -44, -11, -38, -11, -31, -9.4, -25, -8.6, -18.4, -6, -17, -4.4, -17.4, -4.4, -24, -5.6, -30, -5, -37, -3, -41, -4.6, -44.6]; shape(ctx, w, T.b, 1.6); shape(ctx, [-7, -44, -10.4, -38, -10.2, -31, -8.4, -25, -7.8, -18, -7, -18, -7.2, -26, -8.6, -32, -7.6, -38, -7, -44], T.d); ink(ctx, [-4.2, -42, -6, -37, -6, -30], 0.9, T.l);
      shape(ctx, [6.8, -44.6, 10.6, -43.6, 11.4, -38, 11.6, -32, 10, -26, 8.6, -18.4, 7.6, -17.4, 6.4, -18, 7, -25, 8.4, -31, 8, -37, 7.4, -41, 6.8, -44.6], T.b, 1.6); buttons(ctx, -7.2, -35, 3, 5, 0.8, '#dfe6ee'); clipIn(ctx, a, function () { belt(ctx, form(L), -19.4, 2.6, '#17130f', '#dfe6ee', 2.2); }); for (i = 0; i < 3; i++) el(ctx, -6.6 + i * 2.7, -17.2 + i * 0.5, 0.6, 0.6, '#dfe6ee'); for (i = 0; i < 6; i++) el(ctx, 5.6 + i * 0.95, -14.6 + sin(i / 5 * PI) * 3.6, 0.8, 0.7, '#c9d2dc', 0.9);
    }
    [[-10, -44, -1], [9.8, -44, 1]].forEach(function (s) { for (i = -1; i < 2; i++) { ctx.save(); ctx.translate(s[0] + s[2] * (i + 1) * 0.7, s[1] + (i + 1) * 1.3); ctx.rotate(s[2] * (0.35 + i * 0.35)); shape(ctx, [-1.2, 0.6, -0.4, -2, 0, -4.4, 0.4, -2, 1.2, 0.6, 0, 1.2, -1.2, 0.6], '#dfe6ee', 1); ctx.restore(); } }); // spikes on the shoulders
  }
  function wingHem(a, x0, x1, y, n, up) { // points and hollows like a bat's wing
    for (var i = 1; i <= n; i++) a.push(x0 + (x1 - x0) * (i - 0.5) / n, y - up, x0 + (x1 - x0) * i / n, y + (i & 1 ? 0.9 : -0.5)); return a;
  }
  function cape(ctx, L, back) {
    var sw = P.sit ? 0 : (P.lnx + 5) * 0.3, y = P.sit ? -8 : -2.4, i, a, x, w = P.sit ? -5 : 0;
    a = wingHem([-6, -46, -13, -45, -14.6, -35, -18, -20, -24 + sw - w, y], -24 + sw - w, 23 + sw + w, y, 5, 6); a.push(18, -20, 14, -35, 12, -45, 6, -46, 0, -48, -6, -46);
    shape(ctx, a, back ? '#2b2140' : '#a81a32', 1.8); clipIn(ctx, a, function () {
      if (back) { for (i = 0; i < 5; i++) { x = -19 + i * 9.4 + sw; shape(ctx, [x - 3, y + 2, x * 0.7 - 1, -24, x * 0.3, -42, x * 0.6 + 2, -24, x + 1.6, y + 2, x, y + 4, x - 3, y + 2], '#17102a'); ink(ctx, [x + 3.4, y, x * 0.7 + 3, -22, x * 0.4 + 1.6, -40], 1.1, '#5f4c8c'); } ink(ctx, wingHem([-24 + sw - w, y - 0.9], -24 + sw - w, 23 + sw + w, y - 0.9, 5, 6), 1.6, '#d8243c'); }
      else { for (i = 0; i < 6; i++) { x = -20 + i * 8 + sw; ink(ctx, [x, y + 2, x * 0.75, -22, x * 0.5, -42], 2.6, '#6d0f22'); ink(ctx, [x + 2.4, y + 2, x * 0.75 + 2, -22, x * 0.5 + 1, -42], 0.9, '#e24a60'); } shape(ctx, [-32, -48, -11, -47, -13, -34, -15, -20, -20 + sw - w, y + 3, -34, 4, -40, -24, -32, -48], '#2b2140', 1.2); shape(ctx, [32, -48, 10, -47, 12.6, -34, 15.6, -20, 20 + sw + w, y + 3, 34, 4, 40, -24, 32, -48], '#2b2140', 1.2); }
    }); curve(ctx, a); ctx.lineWidth = 1.8 * K; ctx.strokeStyle = OUT; ctx.stroke();
  }
  function wolfTail(ctx, t, back) {
    var s = sin(t * 4) * 2.4, T = tone(ZC.werewolf.c), d = back ? 6 : 0, a = [-5 + d, -23, -14 + d, -25, -20 + d + s * 0.5, -17, -24 + d + s, -12, -27 + d + s, -4, -22.6 + d + s, -6.4, -21.6 + d + s, -2.4, -19 + d + s, -5.8, -16.4 + d + s, -3.4, -14 + d + s * 0.6, -9, -9 + d, -13, -5 + d, -15, -2 + d, -17, -2 + d, -21, -5 + d, -23];
    shape(ctx, a, T.b, 1.7); clipIn(ctx, a, function () { shape(ctx, [-30 + d + s, -4, -22 + d + s, -10, -17 + d + s, -5, -18 + d + s, 0, -30 + d + s, 0], '#e6d6bc'); ink(ctx, [-7 + d, -21, -16 + d, -21, -20 + d + s, -9], 1, T.l); ink(ctx, [-5 + d, -17, -12 + d, -15, -15 + d + s, -7], 1.8, T.d); });
  }
  function collar(ctx, L, S, back) { // stands up behind the head when seen from the front, covers the nape from behind
    var m = L.type, T = tone(L.shirt), a, i;
    if (m === 'dracula') {
      a = back ? [-25, -67, -24, -50, -15, -39, 0, -34, 14.6, -39, 23, -50, 24, -67, 14, -59.6, 0, -57, -14, -59.6, -25, -67] : [-28, -72, -26.4, -53, -14, -42, 0, -36, 13, -42, 24, -53, 26, -72, 18, -63, 12, -58, 0, -56, -13, -58, -20, -63, -28, -72];
      shape(ctx, a, back ? '#2b2140' : '#c01f38', 2); if (!back) { clipIn(ctx, a, function () { ink(ctx, [-30, -72, -27.6, -52, -13, -40.4], 4.4, '#2b2140'); ink(ctx, [28, -72, 25.6, -52, 12, -40.4], 4.4, '#2b2140'); for (i = 0; i < 3; i++) { ink(ctx, [-23 + i * 3, -63 + i * 3, -17 + i * 2, -52, -8, -43], 0.7, '#7c1024'); ink(ctx, [21 - i * 3, -63 + i * 3, 15 - i * 2, -52, 7, -43], 0.7, '#7c1024'); } }); } else { ink(ctx, [-23.6, -64, -14, -57.6, 0, -55, 14, -57.6, 22.6, -64], 1.5, '#e0304a'); ink(ctx, [-17, -58, -13, -49, -6, -41], 1, '#5f4c8c'); ink(ctx, [0, -55, 0.6, -46, 0, -38], 1); ink(ctx, [15, -58, 12, -49, 6, -41], 1, '#17102a'); }
      curve(ctx, a); ctx.lineWidth = 1.8 * K; ctx.strokeStyle = OUT; ctx.stroke(); return;
    }
    if (m === 'pumpkin') { // torn coat collar and a ruff of leaves
      a = back ? [-11.4, -39, -13, -44, -12.6, -48.6, -8, -45.4, -5, -47.4, 0, -44.6, 5, -47.8, 8, -45.4, 11.8, -48.6, 12.4, -44, 10.8, -39, 0, -35.6, -11.4, -39] : [-9, -40, -16, -46, -17.4, -56, -12, -52, -10, -47, 0, -44, 10, -47, 12, -52, 17, -55, 15, -46, 9, -40, 0, -36, -9, -40]; shape(ctx, a, back ? T.b : T.d, 1.6); if (back) ink(ctx, [-10, -42, 0, -39, 10, -42], 0.8, T.l);
      for (i = 0; i < 6; i++) leaf(ctx, -10.6 + i * 4.3, -41.6 + sin(i / 5 * PI) * 3.4, 3.8, 1.9, 2.1 - i * 0.24, i & 1 ? '#8fc452' : '#5d9a34'); return;
    }
    if (m === 'skeleton') { if (back) { shape(ctx, [-8.6, -41, -10, -47, -8, -52, -2, -49, 0, -49, 3, -49, 8.6, -52, 10, -47, 8.6, -41, 0, -37.6, -8.6, -41], T.b, 1.5); ink(ctx, [-7.6, -50, 0, -46.6, 8, -50], 0.9, T.l); return; } for (i = 0; i < 3; i++) { el(ctx, 1.4, -44 - i * 3, 2.3, 1.7, S.b, 1.2); } shape(ctx, [-3.6, -40.6, -9, -44, -12, -52, -7, -49.6, -4.6, -46, -2.6, -43, -3.6, -40.6], T.b, 1.5); shape(ctx, [7, -41, 10.6, -44, 13, -51, 9, -49, 7.6, -45, 6, -43, 7, -41], T.b, 1.5); return; }
    if (m === 'werewolf') { // mane
      a = tufts(0, -49, back ? 13 : 16, back ? 9 : 13, back ? -0.2 : 0.3, back ? PI + 0.2 : PI * 2 - 0.3, back ? 9 : 15, 5); T = tone(L.hairColor); if (!back) { shape(ctx, a, T.b, 1.7); return; } shape(ctx, a, S.b); ink(ctx, a, 1.7); a = tufts(0, -50, 5, 10, -0.4, PI + 0.4, 9, 3.4); shape(ctx, a, T.b); ink(ctx, a, 1.1); hatch(ctx, [-2, -49, -2.4, -43, 1.6, -50, 1.6, -44], 0.8, T.l); return;
    }
    if (m === 'frank') { if (back) { shape(ctx, [-15, -33, -16, -39, -14, -42.6, 0, -38.6, 13, -42.6, 15.4, -39, 14.4, -33, 0, -28.6, -15, -33], T.b, 1.6); ink(ctx, [-13.4, -40.6, 0, -36.8, 12.8, -40.6], 0.9, T.l); } return; }
  }

  // things that move by themselves around them, in head units. over: in front of the head
  function flame(ctx, x, y, w, h, t, rot, cols) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); for (var i = 0; i < 3; i++) { var k = 1 - i * 0.3, s = sin(t * 9 + x + i * 0.8) * w * 0.35, H = h * k * (0.92 + 0.12 * sin(t * 13 + x * 3)); shape(ctx, [-w * k, 0, -w * k * 1.3, -H * 0.42, -w * 0.2 * k + s * 0.4, -H * 0.62, -w * 0.1 + s * 0.6, -H * 0.8, s, -H, w * 0.35 * k + s * 0.7, -H * 0.68, w * k * 0.7 + s * 0.3, -H * 0.5, w * 1.25 * k, -H * 0.24, w * k, 0, 0, w * 0.6 * k, -w * k, 0], cols[i]); if (!i) { ctx.lineWidth = 0.9; ctx.strokeStyle = '#0f2f86'; ctx.stroke(); } } ctx.restore();
  }
  var COLD = ['#1f7ff0', '#4fd6ff', '#eafcff'];
  function bat(ctx, x, y, k, f) {
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k); for (var s = -1; s < 2; s += 2) shape(ctx, [0, -1, s * 4, -4 - f * 4, s * 9, -2 - f * 6, s * 8, 0 - f * 2, s * 7.4, 2 - f * 3, s * 6, 0, s * 4.6, 2.4 - f, s * 3, 0.6, 0, 2.6], '#3a2a5c', 1.7); el(ctx, 0, 0.4, 2, 2.6, '#241a38', 1.2); poly(ctx, [-1.8, -1.4, -1.4, -4, -0.2, -2], '#241a38', 0.8); poly(ctx, [1.8, -1.4, 1.4, -4, 0.2, -2], '#241a38', 0.8); el(ctx, -0.7, -0.4, 0.45, 0.45, '#ff3b4a'); el(ctx, 0.8, -0.4, 0.45, 0.45, '#ff3b4a'); ctx.restore();
  }
  function spook(ctx, m, back, t, role, over) {
    var i, a, x, y, q, hat = role === 'cook' || role === 'clean';
    if (m === 'dracula') for (i = 0; i < 2; i++) { a = t * 1.15 + i * 2.6; if (sin(a) > 0 === over) bat(ctx, cos(a) * 36, -31 - i * 7 + sin(a * 2 + i) * 3 + sin(a) * 2, 0.8 + sin(a) * 0.16, sin(t * 15 + i * 2)); }
    else if (m === 'wizard') for (i = 0; i < 3; i++) { a = t * 0.95 + i * TAU / 3; if (sin(a) > 0 === over) { x = cos(a) * 37; y = -25 + sin(a) * 6 - i * 4; q = ['#ffd84a', '#6ff0ff', '#ff8ae0'][i]; glow(ctx, x, y, 6.6 + sin(t * 5 + i), q, 0.26); star5(ctx, x, y, 3.6, q, 1); star5(ctx, x, y, 1.6, '#ffffff'); } }
    else if (m === 'skeleton') { if (!over && !hat) for (i = 0; i < 6; i++) { a = -0.62 - i * 0.44; flame(ctx, 0 + cos(a) * 15, -6 + sin(a) * 14, 5, 17 + (i % 2) * 5 + sin(i * 2) * 2, t + i, (a + PI / 2) * 0.62 - 0.24, COLD); } }
    else if (m === 'pumpkin') {
      if (!over) { glow(ctx, 2, 0, 34 + sin(t * 6) * 1.6, '#ff9a2a', 0.13); return; }
      for (i = 0; i < 4; i++) { q = (t * 0.55 + i / 4) % 1; ctx.save(); ctx.globalAlpha *= 1 - q; el(ctx, -12 + i * 9 + sin(t * 3 + i * 2) * 3, -15 - q * 25, 1.5 - q * 0.7, 1.7 - q * 0.8, i & 1 ? '#ffd84a' : '#ff8a2a'); ctx.restore(); }
    } else if (m === 'witch' && over) {
      for (i = 0; i < 4; i++) { q = (t * 0.4 + i / 4) % 1; ctx.save(); ctx.globalAlpha *= sin(q * PI); x = [-30, 27, -24, 31][i] + sin(t * 2 + i) * 3; y = 16 - q * 46; el(ctx, x, y, 1.8, 1.8, i & 1 ? '#8dff6a' : '#d78bff'); el(ctx, x - 0.5, y - 0.5, 0.6, 0.6, '#ffffff'); ctx.restore(); }
      x = 32; y = -1 + sin(t * 1.6) * 4; line(ctx, x, -11, x, y, '#e6dcf5', 0.6); for (i = -1; i < 2; i += 2) hatch(ctx, [x, y, x + i * 3, y - 2.4, x + i * 3, y - 2.4, x + i * 3.8, y + 0.4, x, y + 0.6, x + i * 3.4, y + 0.6, x + i * 3.4, y + 0.6, x + i * 3.6, y + 3.4], 0.8, OUT); el(ctx, x, y + 0.8, 2, 2.2, '#3a2a5c', 0.9); el(ctx, x, y + 1.2, 0.7, 0.7, '#ff5ad0');
    } else if (m === 'frank' && over && !hat) {
      q = (t * 0.9) % 1; if (q < 0.5) for (i = 0; i < 2; i++) { a = [-13, -30]; for (x = 1; x < 7; x++) a.push(-13 + x * 3.7, -30 - sin(x / 7 * PI) * 7 + (x % 2 ? 3 : -3) * sin(t * 40 + x * 5 + i) - 1); a.push(13, -30); ctx.beginPath(); ctx.moveTo(a[0], a[1]); for (x = 2; x < a.length; x += 2) ctx.lineTo(a[x], a[x + 1]); ctx.lineWidth = i ? 1 : 2.8; ctx.strokeStyle = i ? '#f2fdff' : '#38c6ff'; ctx.stroke(); }
      glow(ctx, -13, -30, 4, '#6fe0ff', 0.3); glow(ctx, 13, -30, 4, '#6fe0ff', 0.3);
    } else if (m === 'werewolf' && over && !back) { q = (t * 0.45) % 1; if (q < 0.6) { ctx.save(); ctx.globalAlpha *= 0.5 * (1 - q / 0.6); el(ctx, 31 + q * 14, 4 - q * 6, 2 + q * 5, 1.6 + q * 4, '#ffffff'); el(ctx, 28 + q * 12, 6 - q * 4, 1.4 + q * 4, 1.2 + q * 3, '#ffffff'); ctx.restore(); } }
  }

  // faces
  function jaws(mood) { // o: how far the mouth is open, c: corners up or down
    var m = P.mouth; return { o: m === 'roar' || m === 'scream' ? 1 : m === 'open' ? 0.7 : m === 'o' ? 0.4 : m === 'chew' ? 0.2 + P.chew * 0.2 : 0, c: m === 'frown' || m === 'wavy' || !m && (mood === 'angry' || mood === 'scared') ? -1 : m === 'grin' || !m && mood === 'happy' ? 1 : 0.35 };
  }
  function stare(ctx, x, y, rx, ry, E, S, mood, far) { // E: w white, i iris, d socket, lid, sl slant, slit
    var wide = P.wide || mood === 'scared', ang = mood === 'angry' || P.red, lid = P.shut ? 1 : wide ? 0.03 : ang ? Math.max(0.4, E.lid) : mood === 'happy' ? E.lid * 0.75 : E.lid, s = (wide ? 0 : ang ? 2.3 : E.sl) * (far ? -1 : 1), ir = P.red ? '#ff3a1c' : E.i, r = ry * (wide ? 0.55 : 0.78), px = x + (far ? 0.1 : 0.7) + P.look * 0.9, py = y + 0.5, yl = y - ry + lid * ry * 2 - s, yr = y - ry + lid * ry * 2 + s;
    if (wide) { rx += 0.5; ry += 0.8; }
    el(ctx, x + (far ? 0.5 : -0.5), y + 0.6, rx + 2.5, ry + 2.5, E.d); ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fillStyle = P.red ? '#ffd9a0' : E.w; ctx.fill(); ctx.save(); ctx.clip();
    el(ctx, px, py, r, r * 1.08, ir); el(ctx, px, py + r * 0.3, r * 0.72, r * 0.62, tone(ir).l); if (E.slit) el(ctx, px, py, 0.75, r * 0.95, OUT); else el(ctx, px, py, r * 0.42, r * 0.46, OUT); el(ctx, px - r * 0.4, py - r * 0.42, 0.85, 0.85, '#ffffff');
    ctx.beginPath(); ctx.moveTo(x - rx - 1, y - ry - 2); ctx.lineTo(x - rx - 1, yl); ctx.lineTo(x + rx + 1, yr); ctx.lineTo(x + rx + 1, y - ry - 2); ctx.closePath(); ctx.fillStyle = E.up || S.d; ctx.fill(); line(ctx, x - rx - 1, yl, x + rx + 1, yr, OUT, 2.1); ctx.restore();
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.lineWidth = 0.9; ctx.strokeStyle = OUT; ctx.stroke(); ink(ctx, [x - rx * 0.8, y + ry + 1.3, x + 0.3, y + ry + 2.7, x + rx * 0.8, y + ry + 1], 0.8);
  }
  function planes(ctx, h, S) { // the flat shadows and lights every face has
    var c = h.c, deep = mixTone(S.d, OUT, 0.22).b, mid = mixTone(S.b, S.d, 0.5).b;
    shape(ctx, [-24, -12, -6, -12, -5.4, -3, -4, 5, 1.6, 8.4, 3.4, 14, 9, 25 + c, -10, 36, -26, 16, -28, 0, -24, -12], mid); shape(ctx, [-24, -12 - h.f, -9, -10, -7.6, -2, -6.6, 5, -1.6, 9, 0.4, 14, 5, 24 + c, -10, 36, -26, 16, -28, 0, -24, -12 - h.f], S.d);
    shape(ctx, [-14, 9, -7, 15 + c * 0.5, 0, 17 + c * 0.75, 6, 18.6 + c, 13 + h.p, 18.4 + c, 14, 36, -20, 36], deep); hatch(ctx, SIDE, 0.45, deep); shape(ctx, [-5, -6.6, 1, -9, 7, -5.4, 10, -8, 17, -6, 15, -1, 8, -0.4, 2, 0, -5, -6.6], S.d); shape(ctx, [7, -4, 5.8, 1, 4, 6.4, 4.4, 9, 7, 9.6, 8.6, 6, 7, -4], mid);
    shape(ctx, [3, -13 - h.f * 0.8, 9, -19 - h.f * 0.9, 14.6, -11 - h.f * 0.4, 10, -13.6 - h.f * 0.5, 3, -13 - h.f * 0.8], S.l); el(ctx, 13.8 + h.k * 0.6, 4.2, 1.7, 2.6, S.l); el(ctx, 8.8 + h.p, 17.4 + c, 3, 1.3, S.l); ink(ctx, [16.4 + h.k * 0.4, 0, 16 + h.k * 0.5, 6, 13 + h.p, 12.4 + c * 0.5], 0.9, S.l);
  }
  function base(ctx, S, h, back) { // head shape with its shading and outline
    skull(ctx, h); ctx.fillStyle = S.b; ctx.fill(); ctx.save(); ctx.clip(); if (back) { ctx.fillStyle = mixTone(S.b, S.d, 0.6).b; ctx.fillRect(-24, -30, 60, 70); } else planes(ctx, h, S); ctx.restore(); skull(ctx, h); ctx.lineWidth = 2 * K; ctx.strokeStyle = OUT; ctx.stroke();
  }
  function elfear(ctx, S, len, ring) { // long pointed ear, swept back
    var a = [-8, -3.6, -12, -7, -13 - len * 0.5, -9 - len * 0.5, -13 - len, -14 - len * 0.5, -13.6 - len * 0.3, -3, -14, 4, -10.6, 7.4, -9, 8, -8, 4]; shape(ctx, a, S.b, 1.6); shape(ctx, [-9.6, -2, -13, -5, -11 - len * 0.7, -10.6 - len * 0.3, -13, -2, -12, 3, -10.6, 4, -9.6, -2], S.d); ink(ctx, [-9.4, 1, -12, -0.6, -11.6, 3], 0.9); if (ring) { ctx.beginPath(); ctx.arc(-11.4, 9.4, 2, 0, TAU); ctx.lineWidth = 2.2; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 1.1; ctx.strokeStyle = GOLD; ctx.stroke(); drop(ctx, -11.4, 11, 4, ring); }
  }
  function fang(ctx, x, y, h, w) { shape(ctx, [x - w, y, x - w * 0.8, y + h * 0.5, x + 0.2, y + h, x + w * 0.9, y + h * 0.5, x + w, y - 0.3, x, y - 0.6, x - w, y], '#fffbe8', 0.9); }
  var FACES = {
    dracula: function (ctx, L, S, h, back, mood, hat) {
      var H = tone('#221a2e'), j = jaws(mood), rim = hat ? 1 : 0, q;
      if (hat) hat2(ctx, hat, L, back, h, false, true); if (!back) elfear(ctx, S, 7, '#e0182c'); base(ctx, S, h, back);
      if (back) {
        mass(ctx, [15.6, -9, 18, -20, 6, -24, -4, -27, -15, -23, -23, -17, -20, -4, -18, 8, -12, 14, -6, 17, 0, 14, 6, 17, 10, 12, 15, 8, 15.6, -9], [[8, -20, -8, -18, -12, 8], [11, -16, 0, -10, -4, 12], [13, -12, 7, -4, 4, 12], [-2, -26, -18, -18, -16, 4]], H, false, '#b9b2cc'); ctx.save(); ctx.translate(-1.4, 0); ctx.scale(-1, 1); elfear(ctx, S, 7, '#e0182c'); ctx.restore();
      } else {
        shape(ctx, [-6, 8, 0, 9.4, 3, 14.6, -2, 15, -6, 8], mixTone(S.d, '#5b4a86', 0.4).b); ink(ctx, [-5.6, 7.6, 0.4, 9.4, 3, 14.6], 0.8, mixTone(S.d, OUT, 0.4).b); // sunken cheek
        var E = { w: '#fff0d8', i: '#e8182c', d: '#7a5a92', up: '#5a3f74', lid: 0.36, sl: 1.7, slit: 1 }; stare(ctx, 11.9, -1.4, 3.7, 4.3, E, S, mood, true); stare(ctx, 1.4, -1.4, 5.4, 4.8, E, S, mood, false);
        q = P.wide || mood === 'scared' ? -3 : mood === 'angry' ? 1.4 : 0; shape(ctx, [6.4, -6 + q, 2, -9.4 + q, -3.6, -11 + q * 0.4, -7.4, -14.4, -5, -9, -1, -7.6 + q, 5.6, -4.4 + q, 6.6, -5 + q, 6.4, -6 + q], H.b, 0.9); shape(ctx, [9.4, -5.6 + q, 12, -9 + q, 15, -10 + q * 0.4, 18, -13.4, 16.8, -8.4, 14, -7.2 + q, 10, -4.2 + q, 9.2, -4.6 + q, 9.4, -5.6 + q], H.b, 0.9);
        ctx.save(); ctx.translate(0.8, h.c * 0.42);
        if (j.o > 0.12) { q = j.o * 4.6; shape(ctx, [1.4, 11.4, 8, 9.6, 14.6, 10.4, 15, 13 + q, 9.6, 15.4 + q, 3.6, 15 + q, 1.4, 11.4], '#4a0a18', 1.5); clipIn(ctx, [1.4, 11.4, 8, 9.6, 14.6, 10.4, 15, 13 + q, 9.6, 15.4 + q, 3.6, 15 + q, 1.4, 11.4], function () { el(ctx, 9, 15.6 + q, 4, 2.2, '#c2384e'); }); fang(ctx, 4.2, 11, 3 + q * 0.5, 1.2); fang(ctx, 12.4, 10.4, 2.8 + q * 0.5, 1.1); }
        else { q = j.c * 1.7; ink(ctx, [0.4, 12.6 - q, 4, 14.4, 8, 13.8 + q * 0.2, 12, 13.6, 15.4, 11.4 - q], 1.9); ink(ctx, [-0.6, 10.6 - q, -1.4, 12.6 - q, 0.6, 13.6 - q], 0.9); ink(ctx, [5.6, 16.8, 8.6, 17.6, 11, 16.6], 0.9, S.d); fang(ctx, 4, 13.4, 4.6, 1.2); fang(ctx, 12.2, 12.8, 4.2, 1.1); }
        drop(ctx, 4.2, 17 + j.o * 2, 4.4, '#d3142c'); shape(ctx, [6.6, 19.6 + j.o * 2, 9, 18.4 + j.o * 2, 11.4, 19.4 + j.o * 2, 11, 23, 9.4, 27 + j.o * 2, 7, 23, 6.6, 19.6 + j.o * 2], H.b, 1.2); ctx.restore(); nose(ctx, { noseStyle: 'long' }, S);
        q = [[13, -13, 4, -23, -13, -18], [8, -12, -4, -21, -19, -9], [3, -10, -10, -18, -20, -2], [-6, -11, -14, -12, -16, 4]];
        if (!rim) mass(ctx, [15.6, -10, 17.6, -20, 7, -23.4, -4, -27, -15, -23, -23.4, -18, -21.4, -6, -21, 4, -17, 9, -14, 8, -12, 5, -11.6, -1, -9.4, -5, -8.4, -13, -2, -16.4, 3, -15.6, 7.6, -7, 9.6, -15, 12, -17.4, 14, -14, 15.6, -10], q, H, false, '#b9b2cc');
        shape(ctx, [-12, -4, -8, -5, -8, 1, -7, 7, -1.6, 11.4, -7.4, 9.6, -10, 5, -12, 1, -12, -4], H.b, 1.1);
      }
      if (hat) hat2(ctx, hat, L, back, h, false, false);
    },
    witch: function (ctx, L, S, h, back, mood) {
      var j = jaws(mood), q, R = '#7a2fc0'; var H = tone(L.hairColor), sk = L.hairColor === '#f28c28' ? '#ffd76a' : '#e59bff';
      if (!back) { lock(ctx, [-6, -12, -24, -14, -23, 0, -22, 8, -29, 13, -26, 19, -21, 23, -31, 29, -26, 38, -22, 33, -18, 38, -18, 30, -11, 36, -11, 26, -5, 22, -7, 6, -6, -12], 4, H, false, sk); lock(ctx, [11, -10, 20, -8, 19.6, 4, 19, 12, 25, 18, 20, 25, 25, 30, 17, 33, 15, 24, 11, 22, 13, 8, 11, 0, 11, -10], 2, H, false, sk); onHead(ctx, function () { shape(ctx, fit([-14, -14, -40, -18, -46, -6, -38, 3, -10, -6, 14, -8, 28, -8, 14, -16, -14, -14], h), '#1c1430', 2); }); }
      base(ctx, S, h, back); if (back) { mass(ctx, [-15, -12, -24, 0, -20, 12, -25, 20, -21, 26, -26, 34, -17, 36, -13, 30, -9, 40, -4, 31, 2, 40, 7, 31, 13, 38, 15, 30, 24, 30, 19, 20, 22, 10, 18, 0, 16, -12, 0, -20, -15, -12], [[-10, -12, -16, 8, -17, 28], [-5, -12, -9, 10, -8, 34], [0, -12, -2, 10, -1, 32], [5, -12, 5, 10, 4, 34], [9, -12, 12, 8, 11, 32], [13, -12, 17, 8, 17, 26]], H, false, sk); witchHat(ctx, L, h, true); return; }
      clipIn(ctx, [-10, 30, -14, -20, 20, -24, 24, 20, -10, 30], function () { el(ctx, -1, 7.4, 3.4, 1.9, mixTone(S.b, '#e05a8a', 0.34).b); for (q = 0; q < 6; q++) el(ctx, -3.6 + (q * 5.1) % 19, 5.4 + (q % 3) * 1.3, 0.5, 0.45, S.d); });
      shape(ctx, [-5.6, -1, -7.4, -9.4, 1.4, -9.6, 7.4, -8, 7.2, -2, 1, -5, -5.6, -1], '#8a45d0'); shape(ctx, [8.6, -3, 9, -9, 12.6, -9.4, 18, -9.6, 16.4, -2, 12, -5, 8.6, -3], '#8a45d0');
      var E = { w: '#fffbe0', i: '#b03af0', d: '#4f8a3c', up: '#6a2fb0', lid: 0.3, sl: 1.3, slit: 1 }; stare(ctx, 11.9, -1.4, 4, 4.9, E, S, mood, true); stare(ctx, 1.4, -1.4, 5.8, 5.5, E, S, mood, false);
      ink(ctx, [-3.4, -4.4, -6, -5.6, -8.2, -8.4], 1.7); ink(ctx, [-4, -2.6, -7, -3.4, -9.2, -5.2], 1.4); ink(ctx, [15.2, -4.6, 17.2, -5.6, 18.6, -8], 1.4);
      q = P.wide || mood === 'scared' ? -2.6 : mood === 'angry' ? 1.6 : 0; brow(ctx, -6.4, -11.4 - q * 0.3, 5.6, -7.6 + q, 1.8, '#2a1c3c'); brow(ctx, 17.4, -12 - q * 0.3, 10, -7.6 + q, 1.6, '#2a1c3c');
      ctx.save(); ctx.translate(1, h.c * 0.42);
      if (j.o > 0.12) { q = j.o * 4; shape(ctx, [2.4, 11.6, 8, 9.8, 14, 10.6, 14.6, 13 + q, 9, 15.6 + q, 4, 15 + q, 2.4, 11.6], '#3c1048', 2.4); el(ctx, 8.8, 14 + q, 3, 1.5, '#c2509a'); poly(ctx, [5.2, 10.8, 7.8, 10.4, 7.4, 13.2, 5.6, 13.4], '#fffbe8', 0.8); }
      else { q = j.c * 2; shape(ctx, [1.4, 13 - q, 5, 12.6, 7.8, 12.2, 9.4, 13, 11, 12, 13.6, 12, 15.6, 10.8 - q, 14, 16.4, 9.4, 16.6, 4.6, 17, 1.4, 13 - q], R, 1.3); ink(ctx, [1.4, 13 - q, 8.6, 15, 15.6, 10.8 - q], 1.3); poly(ctx, [10.2, 13.8, 12.4, 13.4, 12, 16.2, 10.6, 16.2], '#fffbe8', 0.8); el(ctx, 6.6, 15.8, 1.4, 0.5, '#c79af5'); ink(ctx, [0.6, 10.4 - q, -0.4, 12.6 - q, 1, 14.4 - q], 0.9); }
      ctx.restore(); nose(ctx, { noseStyle: 'hook' }, S); el(ctx, 16.4, 6.4, 1.2, 1.1, '#5f9a3a', 0.9); hatch(ctx, [16.6, 5.6, 17.8, 4.2], 0.5, OUT); elfear(ctx, S, 5, '#7dff5a'); lock(ctx, [-6, -14, -13, -10, -12, -2, -9, 4, -13, 10, -14, 17, -9, 21, -10, 27, -6, 22, -6, 17, -9, 11, -5, 5, -6, -2, -3, -8, -6, -14], 2, H, false, sk); lock(ctx, [12, -15, 17, -12, 17, -6, 19.4, 0, 18, 6, 21, 11, 17, 14, 16.4, 7, 15.4, 3, 16, -4, 12, -9, 12, -15], 1, H, false, sk); witchHat(ctx, L, h, false);
    },
    wizard: function (ctx, L, S, h, back, mood) {
      var H = tone('#f1eefa'), G = { b: '#f1eefa', d: '#a9a2cc', l: '#ffffff' }, j = jaws(mood), q, pit = [-12, -17, -15], a; if (!back) { hairUnder(ctx, L, false, h); onHead(ctx, function () { shape(ctx, fit([-14, -14, -32, -17, -36, -7, -30, 1, -10, -6, 14, -8, 26, -8, 14, -16, -14, -14], h), '#1d2f7c', 2); }); }
      base(ctx, S, h, back); if (back) { mass(ctx, [-15, -12, -22, 0, -21, 14, -23, 26, -17, 32, -11, 30, -5, 36, 2, 33, 9, 36, 14, 30, 21, 30, 21, 14, 21, 0, 16, -12, 0, -20, -15, -12], [[-10, -12, -15, 8, -16, 26], [-5, -12, -8, 10, -7, 31], [1, -12, 0, 10, 1, 30], [6, -12, 8, 10, 8, 31], [12, -12, 15, 8, 16, 26]], G); wizardHat(ctx, h, true); return; }
      el(ctx, -1.4, 6.6, 3.6, 2, mixTone(S.b, '#e0503a', 0.32).b); ink(ctx, [-5, 1.4, -7, 2, -8.4, 4.4], 0.8); ink(ctx, [-4.6, 3.4, -6.4, 4.8, -7, 7], 0.7);
      var E = { w: '#eafcff', i: '#1fb4f0', d: mixTone(S.b, S.d, 0.8).b, lid: 0.26, sl: 0.4 }; stare(ctx, 11.9, -1, 3.9, 4.6, E, S, mood, true); stare(ctx, 1.4, -1, 5.6, 5.2, E, S, mood, false);
      hairDo(ctx, L, false, false, h, pit);
      a = [-11.6, 3, -15, 14, -13, 24, -13, 34, -5, 40, -1, 44, 3, 49, 5, 42, 9, 38, 17, 30, 16.6, 20, 18, 11, 15.6, 5, 13, 11, 8, 10.6, 0, 11.4, -5, 8, -9, 6, -11.6, 3]; q = j.o * 2.6;
      mass(ctx, a, [[-9, 9, -9, 22, -5, 35], [-4, 12, -3, 26, 0, 40], [1, 17 + q, 2, 28, 3, 44], [8, 18 + q, 7, 30, 5, 40], [13, 13, 13, 24, 10, 34], [-11, 8, -13, 20, -9, 30]], G); ink(ctx, [-3.4, 41, 2.6, 38.4, 7.6, 40.4], 4.6, OUT); ink(ctx, [-3.4, 41, 2.6, 38.4, 7.6, 40.4], 3, GOLD); el(ctx, 2.6, 39.6, 1, 1, '#3a6ff0', 0.6);
      if (j.o > 0.12) { el(ctx, 8.4, 15 + q * 0.6, 4, 2 + q * 1.1, '#5c1420', 1.4); el(ctx, 8.6, 16.6 + q, 2.2, 1.1, '#d2606a'); } else { ink(ctx, [4, 15.4 - j.c * 1.4, 8.2, 17 + j.c * 0.6, 12.4, 14.8 - j.c * 1.4], 1.7); }
      a = [9, 8.6, 4, 7, -2, 9.6, -9, 13, -12.6, 23, -6, 20.6, -1, 18.4, 6, 16.4, 9, 11.6]; shape(ctx, a, G.b, 1.6); ink(ctx, [6.4, 10, -1, 11.4, -8.4, 19.6], 1, G.d); ink(ctx, [7, 12, 2, 14, -4, 18], 0.8); a = [9, 8.6, 13, 6.8, 16, 9.4, 20, 13, 20.6, 21.4, 16.6, 19, 14, 17, 10.4, 15, 9, 11.6]; shape(ctx, a, G.b, 1.5); ink(ctx, [11, 10, 16, 11.6, 18.6, 18.4], 1, G.d);
      nose(ctx, { noseStyle: 'bulb' }, S); el(ctx, 14, 7.6, 3.4, 2, mixTone(S.b, '#e0503a', 0.34).b); ink(ctx, NOSES.bulb, 1.6);
      ctx.strokeStyle = GOLD; for (q = 0; q < 2; q++) { ctx.beginPath(); ctx.arc(q ? 13.6 : 1.8, 1.6, q ? 4.6 : 6.2, 0.05, PI - 0.05); ctx.lineWidth = 2.4; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 1.2; ctx.strokeStyle = GOLD; ctx.stroke(); } line(ctx, 7.6, 2, 9.4, 1.6, GOLD, 1.2); line(ctx, -4.4, 1.6, -10.4, 0, GOLD, 1.1); // half-moon glasses
      q = P.wide || mood === 'scared' ? -3 : mood === 'angry' ? 1.8 : 0; shape(ctx, [6.6, -5.4 + q, 4, -10.6 + q, -3, -11 + q * 0.5, -10, -12, -14.6, -6.6, -9, -7.4, -6.6, -4.4, -4, -6.6, -1, -4.6 + q, 3, -4 + q, 6.6, -5.4 + q], G.b, 1.4); shape(ctx, [9.2, -5.4 + q, 12, -10.4 + q, 16, -10.4, 21, -11, 23.6, -5, 19, -6.4, 17.4, -3.6, 14.4, -5, 12, -4 + q, 9.2, -5.4 + q], G.b, 1.3); hatch(ctx, [4, -7 + q, -2, -8.6, 0, -6 + q, -7, -8.4, 12, -7 + q, 17, -8.6], 0.8, G.d); wizardHat(ctx, h, false);
    },
    skeleton: function (ctx, L, S, h, back, mood, hat) {
      var j = jaws(mood), o = j.o * 6.5, i, a, cr = [-9, 9, -13, 10, -14.6, 5, -21.6, 2, -20, -9, -18, -23, -2, -24, 14, -24.6, 17, -11, 17.8, -7, 16.4, -3.4, 19.4, -0.6, 18, 4.4, 16.6, 8, 14.6, 9.6, 8, 12, 1, 11, -4, 12, -9, 9]; if (hat) hat2(ctx, hat, L, back, h, false, true);
      if (back) { shape(ctx, cr, S.b, 2); clipIn(ctx, cr, function () { shape(ctx, [-26, -26, -12, -22, -12, -4, -12, 8, 0, 14, -26, 20, -28, 0, -26, -26], S.d); ink(ctx, [6, -20, 12, -18, 14, -10], 1.6, '#ffffff'); }); ink(ctx, [-4, -23, 0, -18, -3, -14, -5, -10, -1, -5], 1.2); ink(ctx, [-3, -14, 2, -13, 4, -10], 0.9); ink(ctx, [-12, 5, 0, 9, 13, 5], 1, S.d); if (hat) hat2(ctx, hat, L, true, h, false, false); return; }
      a = [-9.6, 5, -10.4, 12, -8.4, 15.6 + o * 0.7, -5, 20 + o, 3, 22 + o, 11, 22.6 + o, 14, 18.4 + o, 15.6, 15 + o, 15, 10, 4, 14, -9.6, 5]; shape(ctx, a, S.b, 1.9); clipIn(ctx, a, function () { shape(ctx, [-12, 4, -5, 10, -4, 16 + o, 2, 21 + o, 10, 26 + o, -14, 30 + o, -16, 10, -12, 4], S.d); el(ctx, 9.6, 20 + o, 3, 1, '#ffffff'); }); // jaw
      if (o > 0.8) { shape(ctx, [-3.4, 10, 5, 12, 14.4, 9.6, 14.6, 13 + o, 13, 15 + o * 0.92, 5, 17 + o, -2, 14.6 + o * 0.8, -3.6, 12, -3.4, 10], '#2a1230', 1.2); }
      for (i = 0; i < 7; i++) { a = -2 + i * 2.35; poly(ctx, [a, 13.4 + o + sin(i * 0.5) * 1.2, a + 2, 13.6 + o + sin(i * 0.5) * 1.2, a + 1.8, 16.4 + o + sin(i * 0.5) * 1.2, a + 0.2, 16.4 + o + sin(i * 0.5) * 1.2], i === 2 ? S.d : '#fffdf2', 0.9); }
      shape(ctx, cr, S.b, 2); clipIn(ctx, cr, function () { shape(ctx, [-26, -26, -10, -20, -9.6, -8, -9, 2, -4, 6, 0, 12, -10, 20, -30, 10, -26, -26], S.d); shape(ctx, [-26, -14, -16, -10, -14.6, 0, -14, 10, -26, 12, -30, 0, -26, -14], mixTone(S.d, OUT, 0.18).b); shape(ctx, [2, -16, 8, -22, 14, -15, 9, -17.6, 2, -16], '#ffffff'); el(ctx, 15.4, 3, 1.5, 2, '#ffffff'); hatch(ctx, [-15, -14, -11, -11, -16, -10, -12, -7, -16, -6, -13, -3.4], 0.5, mixTone(S.d, OUT, 0.3).b); });
      for (i = 0; i < 7; i++) { a = -2.4 + i * 2.4; poly(ctx, [a, 10 + sin(i * 0.5) * 0.8, a + 2.1, 10 + sin(i * 0.5) * 0.8, a + 1.9, 13.4 + sin(i * 0.5) * 1.1, a + 0.2, 13.4 + sin(i * 0.5) * 1.1], i === 4 ? GOLD : '#fffdf2', 0.9); } // one gold tooth
      var g = P.red ? '#ff5a2a' : '#37c8ff', w = P.wide || mood === 'scared' ? 1 : 0, an = mood === 'angry' || P.red ? 1 : 0;
      shape(ctx, [-5.6, -4 + an, -4, -9.6 - w, 1.4, -8.6 - w + an * 2, 6.4, -7 + an * 2, 6.4, -1, 6, 4, 0.6, 4.6 + w, -5.8, 5, -5.6, -4 + an], '#1f1030', 1.4); shape(ctx, [9.4, -2 + an, 9.4, -7.6 - w + an * 2, 13, -8.4 - w + an, 16.6, -8.6 - w, 16.4, -2.4, 16.4, 3, 12.6, 3.8 + w, 9, 3.6, 9.4, -2 + an], '#1f1030', 1.4);
      if (P.shut) { ink(ctx, [-3, -1, 0.6, 1.4, 4, -1], 1.6, g); ink(ctx, [11, -1, 13, 1, 15, -1], 1.5, g); } else { a = P.look * 0.8; glow(ctx, 0.8 + a, -1.6, 4.4, g, 0.4); glow(ctx, 12.8 + a, -1.8, 3.4, g, 0.4); el(ctx, 0.8 + a, -1.6, 2 - w * 0.5, 2.1 - w * 0.5, g); el(ctx, 12.8 + a, -1.8, 1.7 - w * 0.4, 1.9 - w * 0.4, g); el(ctx, 0.8 + a, -1.6, 0.95, 1, '#ffffff'); el(ctx, 12.8 + a, -1.8, 0.8, 0.9, '#ffffff'); }
      ink(ctx, [-6.6, -8 - w * 2 - an, 0, -12 - w * 2 + an * 2, 6.6, -8.4 - w + an * 2.4], 1.5); ink(ctx, [9, -8.4 - w + an * 2.4, 13, -11.6 - w * 2 + an, 17, -9.4 - w * 2 - an], 1.4); shape(ctx, [8, 1.4, 6.6, 5, 5.4, 6.6, 7.4, 6.4, 8, 5.4, 9, 6.6, 10.4, 6, 9.6, 3, 8, 1.4], '#1f1030', 1);
      ink(ctx, [-6, -23, -4, -18, -7, -16, -9, -14, -6, -11], 1.2); ink(ctx, [-6.6, -16, -3, -15.6, -1.6, -13.6], 0.9); ink(ctx, [-13, 5, -9, 6.6, -8.4, 10.4], 1.1); ink(ctx, [-7, 7.4, -1, 6, 3, 8.4], 0.9, S.d); el(ctx, -14.4, -1, 1.3, 2, mixTone(S.d, OUT, 0.35).b); if (hat) hat2(ctx, hat, L, false, h, false, false);
    },
    pumpkin: function (ctx, L, S, h, back, mood) {
      var R = tone('#ff8a1c'), j = jaws(mood), o = j.o * 4.4, i, a, lo = '#c9500c', fl = '#ffce7a', f = Math.floor(P.t * 7) % 3, gl = P.red ? '#ff8a3a' : ['#ffe04a', '#ffd23a', '#ffea70'][f], X = back ? 0 : 3.4;
      var ribs = back ? [[-19, 8.6, 14.6], [19, 8.6, 14.6], [-12.4, 9.6, 17.4], [12.4, 9.6, 17.4], [0, 10.6, 19]] : [[-18.6, 8.6, 14.6], [21.4, 6.4, 13.6], [-11.6, 9.8, 17.6], [16, 8.6, 16.8], [X, 12, 19.4]];
      ctx.beginPath(); ribs.forEach(function (r) { ctx.moveTo(r[0] + r[1], 1); ctx.ellipse(r[0], 1, r[1], r[2], 0, 0, TAU); }); ctx.lineWidth = 4.2 * K; ctx.strokeStyle = OUT; ctx.stroke();
      ribs.forEach(function (r, n) { var T = mixTone(R.b, lo, n < 1 ? 0.55 : n < 2 ? 0.2 : n < 3 ? 0.3 : 0.04); el(ctx, r[0], 1, r[1], r[2], T.b); ctx.save(); ctx.clip(); el(ctx, r[0] + r[1] * 0.4, 0, r[1] * 1.02, r[2] * 1.08, mixTone(R.b, lo, n < 1 ? 0.3 : n < 3 && n !== 1 ? 0.1 : 0).b); ink(ctx, [r[0] + r[1] * 0.3, -r[2] * 0.76, r[0] + r[1] * 0.74, -4, r[0] + r[1] * 0.62, 6], n === 4 ? 2 : 1.3, '#ffc36a'); hatch(ctx, [r[0] - 1, 12, r[0] - 0.4, 16, r[0] + 2, 13, r[0] + 2, 16.4, r[0] - 3.4, 11, r[0] - 3, 14.6], 0.6, lo); ctx.restore(); if (n > 1) ink(ctx, [r[0] - r[1] * 0.5, 1 - r[2] * 0.86, r[0] - r[1] * 1.32, 1, r[0] - r[1] * 0.5, 1 + r[2] * 0.86], 1.3); if (n > 1) ink(ctx, [r[0] + r[1] * 0.5, 1 - r[2] * 0.86, r[0] + r[1] * 1.32, 1, r[0] + r[1] * 0.5, 1 + r[2] * 0.86], 1.3); });
      [[-14, 8, 1.1], [-17.6, 3, 0.8], [17, -10, 1], [-9, -11, 0.9]].forEach(function (w) { el(ctx, w[0], w[1], w[2], w[2] * 0.85, '#e8a04a', 0.8); });
      if (!back) {
        var cutout = function (p, dx, dy) { poly(ctx, p, lo, 2.2); var q = p.map(function (v, k) { return v + (k & 1 ? dy : dx); }); ctx.save(); ctx.beginPath(); ctx.moveTo(p[0], p[1]); for (var k = 2; k < p.length; k += 2) ctx.lineTo(p[k], p[k + 1]); ctx.closePath(); ctx.fillStyle = fl; ctx.fill(); ctx.clip(); poly(ctx, q, '#ff9a1c', 0); ctx.translate(dx * 0.8, dy * 0.8); poly(ctx, p, gl, 0); ctx.restore(); }; // thick rind, light inside
        var an = mood === 'angry' || P.red ? 2.4 : 0, w = P.wide || mood === 'scared' ? 1 : 0;
        if (P.shut) { cutout([-9.6, -1.6, -3, 0.6, 3.4, -0.4, 3, 1.6, -3.4, 2.8, -8.6, 1], 0.6, 0.7); cutout([10, -0.4, 14, 0.4, 19, -1.8, 18.4, 0.8, 14, 2.6, 10.2, 1.6], 0.5, 0.7); }
        else if (w) { cutout([-8, -3, -4.6, -9.4, 1, -9.4, 3.8, -3, 1, 2.4, -5, 2.4], 1, 0.9); cutout([10, -3, 12, -9, 16, -9, 18.4, -3.4, 16, 1.8, 12, 2], 0.8, 0.9); el(ctx, -1.6, -2.6, 1.6, 1.7, '#4a1a08'); el(ctx, 14.4, -2.8, 1.4, 1.6, '#4a1a08'); }
        else { cutout([-11.4, -9.6 - an * 0.4, -5, -7.4, 4.4, -2 + an * 0.4, 3, 2.6, -4.6, 2.8, -8.6, -1.6], 1, 1); cutout([19.6, -10 - an * 0.4, 15, -7.4, 9.4, -2 + an * 0.4, 10.6, 2.2, 16, 2, 18.6, -2.4], 0.7, 1); i = P.look * 0.9; shape(ctx, [-1.6 + i, -4.4, -0.2 + i, -1.4, -1.6 + i, 1.8, -3 + i, -1.4, -1.6 + i, -4.4], '#5a1c06'); shape(ctx, [14.2 + i, -4.8, 15.4 + i, -1.8, 14.2 + i, 1.2, 13 + i, -1.8, 14.2 + i, -4.8], '#5a1c06'); }
        cutout([7.2, 1.6, 10, 6.4, 4.6, 6.6], 0.5, 0.6); i = -j.c * 2.2; // the grin turns over when things go badly
        cutout([-10, 7.6 + i, -6, 9.6 + i * 0.6, -4.6, 7.4 + i * 0.5, -2, 10.8, 0.6, 11.2, 2, 8.6, 5, 11.6, 8, 11.4, 9.4, 8.6, 12, 10.8, 14.4, 10, 15.4, 7.4 + i * 0.5, 17.6, 8.8 + i * 0.7, 20, 6.6 + i, 18.4, 12.4 + o * 0.6 + i * 0.3, 15.4, 15 + o, 13.2, 12.6 + o, 11.4, 16.6 + o, 7, 17.4 + o, 5.4, 14.4 + o, 2.6, 17.2 + o, -2, 16.2 + o, -3.4, 13.2 + o, -5.6, 14.6 + o, -8.8, 11.6 + o * 0.6 + i * 0.3], 0.8, 1);
        ink(ctx, [-6, -15, -4, -12.6, -6.6, -11], 1); ink(ctx, [-13, -4, -11, -2, -12.6, 0.6], 0.9);
      }
      a = [X - 4.6, -16.4, X - 3, -20, X - 6.4, -26, X - 7, -31, X - 1, -33.4, X + 4, -35.4, X + 6.6, -31, X + 3, -31.6, X + 1.4, -28.4, X + 2, -22, X + 5.6, -16.2, X + 0.4, -14.4, X - 4.6, -16.4]; shape(ctx, a, '#6d8f36', 1.9); clipIn(ctx, a, function () { shape(ctx, [X - 8, -14, X - 1, -20, X - 4, -28, X - 3, -34, X - 12, -34], '#42601f'); ink(ctx, [X + 2, -16, X - 1.4, -24, X + 0.4, -31], 0.9, '#a9cc5a'); });
      leaf(ctx, X - 11, -16.6, 7.6, 3.6, 2.9, '#5d9a34'); leaf(ctx, X + 11, -15.6, 6.4, 3.2, 0.35, '#7dbb42'); ctx.beginPath(); ctx.moveTo(X + 4, -17); ctx.bezierCurveTo(X + 16, -26, X + 22, -18, X + 15, -20); ctx.bezierCurveTo(X + 10, -22, X + 20, -30, X + 24, -23); ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 1.4; ctx.strokeStyle = '#7dbb42'; ctx.stroke();
    },
    werewolf: function (ctx, L, S, h, back, mood, hat) {
      var H = tone(L.hairColor), lt = tone('#dcc9ab'), j = jaws(mood), o = j.o * 8, i, a, dk = mixTone(S.d, OUT, 0.3).b; if (hat) hat2(ctx, hat, L, back, h, false, true);
      function ears() {
        a = [-17, -8, -21, -22, -18.6, -34, -14, -31, -11.6, -26, -9.4, -27, -9, -24, -6, -20, -4, -15]; shape(ctx, a, S.b, 1.9); if (!back) { shape(ctx, [-14.4, -14, -18, -22, -16.6, -29, -11, -25, -8, -17, -11, -16, -14.4, -14], '#b8717a', 0.8); hatch(ctx, [-13, -14, -15, -21, -11, -15, -12.6, -21, -9.4, -16, -10.4, -20], 0.9, lt.b); } // torn near the tip
        a = [3, -17, 5, -26, 10.4, -35, 14.6, -28, 14.6, -12]; shape(ctx, a, S.b, 1.9); if (!back) { shape(ctx, [6.6, -17, 7.4, -24, 10.4, -29.6, 12.6, -24, 12.4, -15, 9, -17, 6.6, -17], '#b8717a', 0.8); hatch(ctx, [7.8, -17, 8.6, -22, 10, -16, 10.6, -22], 0.9, lt.b); } else ink(ctx, [5.6, -20, 8, -28, 10.4, -31], 0.9, S.l);
        ctx.beginPath(); ctx.arc(-17.8, -17, 1.9, 0, TAU); ctx.lineWidth = 2.1; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 1; ctx.strokeStyle = GOLD; ctx.stroke();
      }
      if (!hat) ears(); a = tufts(0, 0, 17, 18, back ? 0.1 : 0.9, back ? PI * 2 + 0.1 : PI * 1.42, back ? 17 : 9, 5.5); if (!back) a.push(-2, -23, 6, -19.6, 12, -19, 15, -11, 16, 0, 10, 14); shape(ctx, a, S.b, 2);
      if (back) { a = tufts(0, -4, 9, 13, 0, TAU, 13, 4); shape(ctx, a, H.b, 1.1); hatch(ctx, [-4, -12, -5, -5, 0, -14, 0, -6, 4, -12, 5, -5, -3, -2, -3.6, 5, 2, -2, 2.4, 5], 0.9, H.l); if (hat) { hat2(ctx, hat, L, true, h, false, false); ears(); } return; }
      clipIn(ctx, a, function () { shape(ctx, [-26, -24, -9, -20, -9, -6, -8, 4, -2, 9, 2, 20, -30, 30, -34, 0, -26, -24], S.d); hatch(ctx, [-16, -10, -12, -6, -17, -4, -12.6, -1, -16, 3, -11.6, 4.6, -13, 9, -9, 9.4, -8, 13, -5, 12], 0.9, dk); hatch(ctx, [-9, -14, -6, -9, -11, -9, -8, -4, -10, 0, -7.4, 4, -4, -17, -2, -12], 0.9, S.l); });
      a = tufts(-1, 9, 6, 6, 0.9, PI + 0.5, 6, 4); a.push(-1, 6, 6, 5); shape(ctx, a, mixTone(S.b, lt.b, 0.7).b); ink(ctx, a.slice(0, 26), 1); // cheek fur
      a = [0, 9, 3, 13 + o * 0.5, 7, 17 + o, 14, 19.6 + o, 22, 16.4 + o * 0.9, 24, 13 + o * 0.8, 22, 10, 10, 11, 0, 9]; shape(ctx, a, lt.d, 1.8); shape(ctx, [6, 17 + o, 12, 17.4 + o, 20, 15.8 + o * 0.9, 14, 19.4 + o, 6, 17 + o], lt.b); // lower jaw
      if (o > 0.8) { shape(ctx, [3, 9.6, 14, 11.6, 24.4, 8.4, 23.4, 12 + o * 0.6, 21, 14 + o * 0.84, 14, 16.4 + o, 7, 14.4 + o, 4, 12 + o * 0.4, 3, 9.6], '#4a1020', 1.2); shape(ctx, [8, 13.6 + o, 14, 9.6 + o, 21, 12.8 + o * 0.86, 15, 16.4 + o, 8, 13.6 + o], '#d2606a', 0.8); }
      for (i = 0; i < 4; i++) shape(ctx, [8 + i * 3.8, 14.4 + o * 0.94 - i * 0.3, 8.6 + i * 3.8, 11.6 + o * 0.94, 9.4 + i * 3.8, (i === 3 ? 8 : 10.2) + o * 0.94, 10.2 + i * 3.8, 12 + o * 0.94, 10.8 + i * 3.8, 14.2 + o * 0.92 - i * 0.3], '#fffbe8', 0.9);
      a = [6, -5, 12, -4.6, 18, -1.6, 27, 0.4, 28.6, 3.4, 28.6, 8.6, 24, 11, 15, 13.4, 6, 11.4, 0, 9.6, -2, 5, -1, 0, 6, -5]; shape(ctx, a, S.b, 1.9); clipIn(ctx, a, function () { shape(ctx, [-4, 6, 8, 5.4, 18, 5.4, 26, 5, 32, 5, 30, 16, 0, 18, -4, 6], lt.b); shape(ctx, [-4, 9, 10, 10, 22, 8.6, 20, 14, 0, 16, -4, 9], lt.d); ink(ctx, [9, -3, 17, -0.4, 25, 1.6], 1.5, S.l); }); ink(ctx, [15, 0, 13.4, 1.6, 13.6, 3.4], 0.9); ink(ctx, [18.4, 0.8, 17, 2.2, 17.2, 4], 0.9); // wrinkled snout
      for (i = 0; i < 6; i++) el(ctx, 15 + (i % 3) * 2.6, 6.4 + Math.floor(i / 3) * 1.8, 0.4, 0.4, OUT); ink(ctx, [1.6, 8.8 - j.c * 1.2, 6, 11.6, 14, 12.6, 21, 12, 26.4, 9.4], 1.5);
      fang(ctx, 7.4, 11.4, 3, 0.9); fang(ctx, 11, 12.2, 2.6, 0.8); fang(ctx, 15.4, 12.2, 2.8, 0.9); fang(ctx, 22.6, 10.6, 5.6, 1.3);
      shape(ctx, [22.6, 1, 24, -2.4, 28, -1.8, 31, -0.8, 30.4, 2.6, 29, 5.4, 26.6, 5, 23, 4.4, 22.6, 1], '#241a22', 1.4); el(ctx, 26, -0.2, 1.7, 0.8, '#8f8396', 0, 0.15); el(ctx, 28.6, 2.9, 0.9, 0.7, OUT);
      var E = { w: '#fff3b0', i: '#ffa61a', d: dk, lid: 0.34, sl: 2, slit: 0 }; stare(ctx, 12, -6, 3.4, 3.7, E, S, mood, true); stare(ctx, 2, -5.6, 4.9, 4.3, E, S, mood, false);
      i = P.wide || mood === 'scared' ? -3 : mood === 'angry' || P.red ? 1.2 : 0; shape(ctx, [7.4, -7.4 + i, 4, -11.6 + i, -1, -12 + i, -6, -14, -9.6, -12, -6, -10.4, -6.4, -7.6, -3, -9, -0.6, -8.4 + i, 4, -7.6 + i, 7.4, -7.4 + i], H.b, 1.2); shape(ctx, [8.6, -7.8 + i, 11, -11.8 + i, 14, -11.6 + i, 17, -13.4, 18.6, -10.6, 16, -9.6, 15.4, -7.6, 13, -8.6 + i, 8.6, -7.8 + i], H.b, 1.1);
      ink(ctx, [-3.4, -12, -1, -5, -2.6, 2.4], 1.2, '#d99a8a'); hatch(ctx, [-3.4, -9, 0, -9.6, -3.4, 0, -0.4, -0.4], 0.8, '#d99a8a'); // old scar through the eye
      if (!hat) { a = [-12, -16, -11, -20, -7, -26, -6, -22, -3, -29, 0, -23, 4, -28.6, 5.4, -22, 9.6, -25, 9.4, -17, 7, -13, 5.4, -17, 3, -11, 0.6, -16, -3, -10.6, -5, -15, -9, -10, -9.6, -14, -12, -16]; shape(ctx, soft(a), H.b, 1.6); hatch(ctx, [-6, -22, -5, -15, -1, -25, -0.6, -17, 4, -24, 4.4, -17], 1, H.l); } else { hat2(ctx, hat, L, false, h, false, false); ears(); }
    },
    frank: function (ctx, L, S, h, back, mood, hat) {
      var H = tone('#221a28'), S2 = mixTone(S.b, '#6fa0a0', 0.42), j = jaws(mood), o = j.o * 4.4, i, a = [-15.6, -19, -5, -22.6, 4, -22, 13, -22.4, 17, -19.4, 18, -14, 17.4, -9, 19.6, -5.6, 16.6, -2.6, 18.6, 2, 17.4, 7, 19, 13, 16.6, 18 + o, 12, 24.4 + o, 4, 23.6 + o, -4, 23.6 + o * 0.8, -8.6, 18 + o * 0.6, -13, 12, -13, 4, -16, 0, -16.4, -8, -17.6, -14, -15.6, -19]; if (hat) hat2(ctx, hat, L, back, h, false, true);
      if (!hat) for (i = -1; i < 2; i += 2) { line(ctx, i * 12, -20, i * 13, -29, OUT, 4 / K); line(ctx, i * 12, -20, i * 13, -29, '#8f99a8', 2.7); for (var k = 0; k < 3; k++) line(ctx, i * 12 - 2.2, -22.4 - k * 2.2, i * 12.6 + 2.2, -23 - k * 2.2, '#c98a3a', 1); el(ctx, i * 13, -30, 2.4, 2.2, '#c3ccd8', 1.3); } // two electrodes
      for (i = -1; i < 2; i += 2) { k = i < 0 ? -18 : 22; line(ctx, i * 10, 11, k, 10.4, OUT, 5.4 / K); line(ctx, i * 10, 11, k, 10.4, '#9aa5b4', 4); line(ctx, i * 10, 10, k, 9.4, '#dfe8f0', 1); line(ctx, k + i, 7.4, k + i, 13.4, OUT, 4 / K); line(ctx, k + i, 7.4, k + i, 13.4, '#c3ccd8', 2.6); }
      shape(ctx, a, S.b, 2); clipIn(ctx, a, function () {
        if (back) { ctx.fillStyle = mixTone(S.b, S.d, 0.6).b; ctx.fillRect(-24, -30, 60, 80); return; } shape(ctx, [-24, -26, -9, -20, -8.6, -6, -8, 4, -5, 14, -2, 30, -30, 40, -34, 0, -24, -26], S.d); shape(ctx, [-6, 16 + o, 4, 19.4 + o, 14, 18.4 + o, 20, 16, 22, 40, -10, 40, -6, 16 + o], S.d);
        shape(ctx, [8, -30, 9.6, -14, 8.4, -9, 13, -7.6, 26, -8, 26, -20, 26, -30], S2.b); shape(ctx, [-20, 6, -6, 6.4, -4, 12, -2, 20, -8, 34, -30, 30, -20, 6], S2.d); shape(ctx, [-8, -9, 4, -11.4, 9, -8, 14, -10.6, 22, -8, 18, -2.6, 9, -3.4, 0, -2.4, -8, -9], S.d); ink(ctx, [-6, -11.4, 4, -13.4, 8.6, -10.6, 14, -12.6, 18, -10.6], 1.6, S.l); el(ctx, 15.6, 6, 1.6, 2.6, S.l); el(ctx, 7, 21 + o, 4.4, 1.2, S.l);
      }); shape(ctx, a, null, 2);
      if (back) { a = [-17, -18, -18, -8, -16, 4, -12, 1, -10, 6, -6, 2, -3, 7, 1, 2, 4.6, 6.4, 8, 1.4, 12, 5, 15, 0, 17.6, 2, 19, -8, 17, -20, 0, -26, -17, -18]; mass(ctx, soft(a), [[-10, -18, -13, -8, -11, 2], [-2, -20, -4, -8, -3, 3], [6, -20, 6, -8, 6, 3], [12, -18, 14, -8, 13, 1]], H, false, null); staples(ctx, [-12, 13, 0, 15.4, 14, 13], 7, 1.8); if (hat) hat2(ctx, hat, L, true, h, false, false); return; }
      ink(ctx, [-7, -9.6, 3, -10.6, 8.6, -7.4], 1.3); ink(ctx, [9.4, -7.6, 14, -10, 19.4, -5.6], 1.3); // heavy brow
      var E = { w: '#f6efb4', i: '#5fae3a', d: '#5f5872', lid: 0.46, sl: 0.6 }, E2 = { w: '#f6efb4', i: '#e8a01a', d: '#5f5872', lid: 0.34, sl: 0.6 }; stare(ctx, 12.8, -2, 3.3, 3.5, E2, S, mood, true); stare(ctx, 1.6, -1.6, 5, 4.2, E, S, mood, false); // the eyes come from two people
      i = P.wide || mood === 'scared' ? -3.4 : mood === 'angry' || P.red ? 1.4 : 0; brow(ctx, -6, -8.4 + (i < 0 ? i : 0), 6.6, -6.4 + i, 4.6, H.b); brow(ctx, 18, -8.8 + (i < 0 ? i : 0), 9.6, -6.4 + i, 4, H.b);
      if (o > 0.6) { shape(ctx, [0, 12.4, 7, 10.4, 15, 11.6, 16.4, 14 + o, 13, 16.6 + o, 7, 18 + o, 1, 17 + o, -1, 14, 0, 12.4], '#4a1420', 1.6); el(ctx, 8, 16 + o, 3.6, 1.4, '#c2606a'); } else { i = j.c * 1.3; ink(ctx, [-1.6, 14.6 - i, 4, 14.4, 8, 14.2 + i * 0.4, 13, 14, 16.6, 13 - i], 2); ink(ctx, [-2.6, 12.4 - i, -3.6, 14.6 - i, -2, 16.6 - i], 1); }
      [[3, 14.6], [12.6, 14.2]].forEach(function (q) { shape(ctx, [q[0] - 1.4, q[1] + o * 0.8 + 0.6, q[0] - 1.3, q[1] + o * 0.8 - 2.4, q[0] + 0.1, q[1] + o * 0.8 - 3.6, q[0] + 1.4, q[1] + o * 0.8 - 2.2, q[0] + 1.4, q[1] + o * 0.8 + 0.6], '#f1e6b8', 1); }); ink(ctx, [3, 19.4 + o, 7.6, 20.6 + o, 12, 19.2 + o], 1, S.d);
      nose(ctx, { noseStyle: 'flat' }, S); staples(ctx, [9.2, -20, 10.4, -14, 8.8, -8.6], 3, 1.7); staples(ctx, [-12.6, 6, -5.6, 5.6, -4.4, 11, -3, 15, -5.6, 21], 5, 1.7);
      if (!hat) { a = [-16.6, 1, -19, -8, -18.4, -20, -10, -25, 2, -25, 14, -25.4, 18.6, -20.6, 19.4, -15, 17.4, -11.4, 15.6, -16, 14, -13, 12, -17.4, 9.6, -12.4, 7.6, -17, 5, -11.4, 3, -16.4, 0, -11.6, -2, -16.6, -5.6, -12, -7.4, -15, -9.6, -9, -10, -3, -12.6, -0.6, -13, -4, -16.6, 1]; mass(ctx, soft(a), [[-6, -23, -12, -14, -14, -4], [0, -23, -3, -18, -4, -14], [6, -23, 5, -18, 4, -13], [12, -23, 13, -18, 13, -15]], H, false, '#e9e4f2'); } ear(ctx, -11.6, 2, S, false); if (hat) hat2(ctx, hat, L, false, h, false, false);
    }
  };
  function crooked(ctx, h, a, sh, T, band, y) { // pointed hat: crown, shadow side, band
    a = fit(a, h); shape(ctx, a, T.b); clipIn(ctx, a, function () { shape(ctx, fit(sh, h), T.d); }); shape(ctx, a, null, 2); a = fit([-18, y, 0, y - 7.4, 15.8, y - 4.4], h); ink(ctx, a, 7.4, OUT); ink(ctx, a, 5.6, band);
  }
  function onHead(ctx, fn) { ctx.save(); ctx.translate(0, -7.4); ctx.scale(0.88, 0.88); fn(); ctx.restore(); } // sits high enough to leave the eyes free
  function witchHat(ctx, L, h, back) { onHead(ctx, function () { witchCrown(ctx, L, h, back); }); }
  function wizardHat(ctx, h, back) { onHead(ctx, function () { wizardCrown(ctx, h, back); }); }
  function witchCrown(ctx, L, h, back) {
    var T = tone('#33254f'), a, B2 = L.hairColor === '#f28c28' ? '#7a45c8' : '#f28c28', k;
    crooked(ctx, h, [16, -12, 15, -24, 9, -34, 8, -43, -2, -47, -12, -52, -24, -48, -33, -44, -37, -33, -31, -37, -24, -37.6, -17, -38, -16, -32, -16.6, -22, -19, -8, 0, -14, 16, -12], [-24, -4, -12, -10, -10, -24, -9, -36, -20, -42, -32, -46, -44, -36, -34, -20, -24, -4], T, B2, -11.4);
    ink(ctx, fit([-15, -34, -6, -37, 3, -34], h), 1.2); ink(ctx, fit([-13, -39, -6, -42, 5, -39], h), 1); ink(ctx, fit([-22, -40, -22, -45, -17, -48], h), 1); ink(ctx, fit([6, -37, 11, -28, 12, -19], h), 1.6, T.l); el(ctx, -37, -31.6 - h.f, 2.2, 2.4, GOLD, 1.1);
    if (!back) { a = [7, -17.6]; poly(ctx, [a[0] - 4, a[1] - 3.6, a[0] + 4, a[1] - 3.4, a[0] + 4, a[1] + 4, a[0] - 4, a[1] + 3.6], GOLD, 1.3); poly(ctx, [a[0] - 2, a[1] - 1.6, a[0] + 2, a[1] - 1.5, a[0] + 2, a[1] + 2, a[0] - 2, a[1] + 1.8], T.d, 0.9); ctx.save(); ctx.translate(-9, -22 - h.f); ctx.rotate(-0.5); for (k = 0; k < 2; k++) { shape(ctx, [0, 3, -3.4 + k * 5, -5, -1 + k * 6, -15 + k * 3, 3.4 + k * 4, -6, 0, 3], k ? '#8dff6a' : '#b06af0', 1.2); ink(ctx, [0, 2, -0.6 + k * 4, -5, -0.8 + k * 5, -12 + k * 3], 0.6, OUT); } ctx.restore(); } // two feathers
    patch(ctx, back ? 2 : 1.4, -29 - h.f, 2.8, 2.6, -0.2, '#7a45c8', '#f4e6ff');
    a = fit([-20, -6, 0, -14.6, 16, -12, 31, -18, 42, -13, 37, -4, 20, -5, 2, -8, -16, -1, -37, 7, -46, -4, -38, -9, -20, -6], h); shape(ctx, a, T.b, 2); ink(ctx, fit([3, -11.6, 20, -9.6, 37, -12], h), 1.3, T.l); ink(ctx, fit([-38, -2, -24, -3, -10, -7], h), 1.6, T.d); hatch(ctx, fit([-30, 1, -28, -2.4, 26, -6, 25, -9], h), 0.9, OUT);
  }
  function wizardCrown(ctx, h, back) {
    var T = tone('#2f55c4'), a, s;
    a = [16, -12, 17, -24, 12, -33, 11, -40, 17, -43, 24, -46, 31, -38, 29, -50, 17, -55, 4, -60, -5, -47, -12, -38, -13, -28, -18, -18, -18.6, -8, 0, -14, 16, -12]; crooked(ctx, h, a, [-24, -4, -10, -8, -8, -22, -6, -34, 4, -46, -20, -46, -24, -4], T, GOLD, -11.4);
    ink(ctx, fit([-10, -28, 0, -31.6, 12, -27.6], h), 1.2); ink(ctx, fit([-5, -36, 3, -39, 11.6, -35], h), 1); ink(ctx, fit([11, -41, 11, -48, 16, -53], h), 1); ink(ctx, fit([17, -44, 19, -48, 23, -50], h), 1); ink(ctx, fit([8, -44, 9, -32, 12.6, -20], h), 1.7, T.l);
    [[-9, -22, 2.2], [9.4, -23, 1.6], [2, -44, 1.6], [14, -30, 1.2], [-1, -34, 1.4]].forEach(function (q) { star5(ctx, q[0], q[1] - h.f, q[2], '#ffe680'); }); if (!back) { shape(ctx, [3.6, -29, -1.4, -27, -0.6, -23, 1, -19.4, 5.8, -20.6, 2.6, -22, 2.4, -25, 2.4, -27.6, 3.6, -29], '#ffe680', 1); }
    glow(ctx, 31.6, -37 - h.f, 9, '#6ff0ff', 0.7); star5(ctx, 31.6, -37 - h.f, 4, '#d8fbff', 1.1);
    for (s = 0; s < 5; s++) { a = at(fit([-18, -11.4, 0, -18.8, 15.8, -15.8], h), (s + 0.5) / 5); poly(ctx, [a[0], a[1] - 1.8, a[0] + 1.4, a[1], a[0], a[1] + 1.8, a[0] - 1.4, a[1]], s & 1 ? '#e0304a' : '#3a6ff0', 0.7); }
    a = fit([-20, -6, 0, -14.6, 16, -12, 27, -16, 34, -10, 28, -4, 18, -5, 2, -8, -16, -1, -28, 5, -35, -4, -30, -8, -20, -6], h); shape(ctx, a, T.b, 2); clipIn(ctx, a, function () { ink(ctx, fit([-35, -4, -28, 5, -16, -1, 2, -8, 18, -5, 28, -4, 34, -10], h), 3, GOLD); }); ink(ctx, fit([3, -11.4, 18, -9.6, 29, -11.4], h), 1.2, T.l);
  }
  function monHead(ctx, L, S, back, mood, role, t) {
    var h = HEADS[L.head]; P.t = t; ctx.save(); ctx.scale(h.w, 1); ctx.translate(0, -h.c * 0.85); FACES[L.type](ctx, L, S, h, back, mood, own(OWNHAT, L.type) ? null : role === 'cook' ? 'toque' : role === 'clean' ? 'bandana' : null); ctx.restore();
  }

  // ---------- detailed heads and bodies are drawn once per expression and size, then reused ----------
  var baked = typeof WeakMap === 'function' ? new WeakMap() : null;
  function crisp(ctx) { // picture size for the current zoom, in a few steps so zooming does not redraw everything all the time
    var m = ctx.getTransform(), q = Math.sqrt(Math.max(m.a * m.a + m.b * m.b, m.c * m.c + m.d * m.d)) - 0.02; return q > 3 ? 4 : q > 2 ? 3 : q > 1.5 ? 2 : q > 1 ? 1.5 : 1;
  }
  function forget(b) { for (var k in b) if (b[k] && b[k].getContext) b[k].width = b[k].height = 0; return { n: 0, sz: b && b.sz }; } // phones only give the memory back once a canvas is emptied
  function bake(ctx, L, key, x, y, w, h, paint) {
    if (!baked || !ctx.getTransform) return paint(ctx);
    var r = crisp(ctx), b = baked.get(L), c, g; key += '|' + r;
    if (!b || b.n > 60) baked.set(L, b = forget(b)); // 60 pictures a person is plenty; start again past that
    if (!(c = b[key])) {
      c = b[key] = document.createElement('canvas'); b.n++; c.width = Math.ceil(w * r); c.height = Math.ceil(h * r);
      g = c.getContext('2d', { willReadFrequently: true }); g.setTransform(r, 0, 0, r, -x * r, -y * r); /* kept off the graphics chip: copying it back for each picture of a person was ten times slower */ g.lineJoin = 'round'; g.lineCap = 'round'; paint(g);
    }
    ctx.drawImage(c, x, y, c.width / r, c.height / r);
  }

  // ---------- public: draw ----------
  function draw(ctx, c, t) {
    c = c || {}; t = t || 0;
    var L = c.look || DEFLOOK, z = !!c.zombie, dir = c.dir | 0, back = dir === 2 || dir === 3, flip = dir === 1 || dir === 2;
    var a = c.anim || 'idle', ph = typeof c.phase === 'number' ? c.phase : t, sd = L.seed || 0, cls = z ? (c.skinTone || L.skinTone || 'shambler') : null, mon = MON.hasOwnProperty(L.type) ? L.type : MON.hasOwnProperty(cls) ? cls : null;
    if (mon) { cls = mon; L = special(L, mon); }
    var Z = ZC[cls] || ZC.shambler;
    var base = tone(L.skin).b, S = z || mon ? tone(Z.c) : c.infect > 0 ? mixTone(base, ZC.shambler.c, c.infect) : tone(base);
    if (a === 'sleep') back = false;
    var f = back ? -1 : 1, sx = (z || mon ? Z.sx : 1) * (L.build || 1), sy = z || mon ? Z.sy : 1, mood = c.mood || 'ok', role = c.role;
    pose(a, ph, t, z && (a === 'fight' || UPRIGHT[mon] !== 1), sd, f, c); if (mon) z = false; // ripped clothes and dead skin are for ordinary zombies
    P.mon = mon; P.back = back; P.behind = false; K = 0.55;
    ctx.save();
    if (typeof c.alpha === 'number') ctx.globalAlpha *= c.alpha < 0 ? 0 : c.alpha > 1 ? 1 : c.alpha;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    var sh = 1 + P.jump * 0.02, wide = P.sleep ? 2.3 : 1;
    el(ctx, 0, 0, 18 * sx * sh * wide, 7.5 * sh, 'rgba(20,18,16,.12)'); el(ctx, 0, 0, 14 * sx * sh * wide, 5.4 * sh, 'rgba(20,18,16,.26)');
    ctx.save();
    if (flip) ctx.scale(-1, 1);
    if (baked && ctx.getTransform) { var sz = crisp(ctx), bk = baked.get(L); if (bk && bk.sz !== sz) { if (bk.sz) baked.set(L, bk = forget(bk)); bk.sz = sz; } } // zoomed: let go of the other size, or a phone runs out of memory
    ctx.scale(sx, sy);
    if (P.sleep) { ctx.translate(44, -10); ctx.rotate(-PI / 2); }
    ctx.translate(P.x, P.jump);
    var hy = -19 + P.y;
    if (mon && !back) { ctx.save(); ctx.translate(0, P.y); if (mon === 'dracula') cape(ctx, L, false); else if (mon === 'werewolf') wolfTail(ctx, t, false); ctx.restore(); }
    var F = form(L), hw = F.hw, sw = F.sw; // hips and shoulders
    if (!P.front && !P.over && !P.held && !P.sit) { P.nx -= F.out; P.fx += F.out; }
    var tuck = back && !P.front && !P.held; // from behind, the arm on the far side hangs partly behind the body
    if (tuck) P.nx -= 2.6; else if (!back && !P.front && !P.over) P.fx += 1.4;
    if (!back) gearBack(ctx, L, S, z, false); hips(ctx, hy, L, true, z);
    if (back) { leg(ctx, -hw, hy - 1.8, P.lnx, P.lny, L, S, z, f); leg(ctx, hw, hy, P.lfx, P.lfy, L, S, z, f); }
    else { leg(ctx, hw, hy - 1.8, P.lfx, P.lfy, L, S, z, f); leg(ctx, -hw, hy, P.lnx, P.lny, L, S, z, f); } hips(ctx, hy, L, false, z);
    P.tilt = P.lean + F.stoop; ctx.translate(0, -20 + P.y); ctx.rotate(P.tilt); ctx.translate(0, 20);
    var h1 = P.held === 'claw' ? 'claw' : null;
    function body(bk) { bake(ctx, L, ['b', S.b, z, bk, role, cls, L.shirtStyle === 'sequin' ? Math.floor(t * 5) % 4 : 0].join(), mon ? -26 : -20, mon ? -62 : -56, mon ? 52 : 40, mon ? 62 : 52, function (g) { torso(g, L, S, z, bk, role, L.shirtStyle === 'sequin' ? Math.floor(t * 5) % 4 / 5 + 0.01 : t, cls); }); }
    if (back) {
      if (P.front) { arm(ctx, sw, -37, P.fx, P.fy, P.fb, L, S, z, c, t, P.held2 || h1, 0); arm(ctx, -sw, -37, P.nx, P.ny, P.nb, L, S, z, c, t, P.held, P.ha); }
      if (tuck) { P.behind = true; arm(ctx, -sw - 1.6, -37, P.nx, P.ny, P.nb, L, S, z, c, t, null, 0); P.behind = false; }
      body(true); if (L.gear !== 'cape') gearBack(ctx, L, S, z, true);
      if (!P.front) { if (!tuck) arm(ctx, -sw, -37, P.nx, P.ny, P.nb, L, S, z, c, t, P.held, P.ha); arm(ctx, sw, -37, P.fx, P.fy, P.fb, L, S, z, c, t, null, 0); }
      if (L.gear === 'cape') gearBack(ctx, L, S, z, true); else if (mon === 'dracula') cape(ctx, L, true); else if (mon === 'werewolf') wolfTail(ctx, t, true);
    } else {
      if (!P.over) { P.behind = true; arm(ctx, sw, -37, P.fx, P.fy, P.fb, L, S, z, c, t, P.held2 || h1, 0); P.behind = false; }
      body(false);
      if (P.over === 1) arm(ctx, sw, -37, P.fx, P.fy, P.fb, L, S, z, c, t, P.held2 || h1, 0);
      if (P.held === 'bat' && a !== 'fight') { arm(ctx, -sw, -37, P.nx, P.ny, P.nb, L, S, z, c, t, P.held, P.ha); }
    }
    if (back && !mon) { ctx.save(); ctx.translate(0.4, 5); bake(ctx, L, 'nape' + S.b, -11, -49, 22, 12, function (g) { nape(g, L, S); }); ctx.restore(); } // the collar shows just below the head
    if (mon && !back) collar(ctx, L, S, false);
    ctx.save(); ctx.translate(1 + P.hx, HEADY + P.hy); ctx.rotate(P.hr); ctx.scale(HEAD, HEAD); ctx.translate(0, -15);
    P.look = Math.round(P.look); P.chew = Math.round(P.chew);
    if (mon && !P.sleep) spook(ctx, mon, back, t, role, false);
    var top = mon ? 66 : Math.ceil(47 + lift(L, role) * 0.87), hw2 = mon ? 54 : /^(pirate|viking|cowboy|firehat|fedora|policecap)$/.test(L.hat) || /^(wild|mohawk|spiky|ponytail|waves|dreads|messy|beehive)$/.test(L.hair) ? 54 : 43; // room for the hat and hair, no more
    bake(ctx, L, ['h', S.b, z, back, mood, P.mouth, P.shut, P.wide, P.red, P.look, P.chew, role, cls, mon === 'pumpkin' ? Math.floor(t * 7) % 3 : 0].join(), -hw2, -top, hw2 * 2, top + (mon ? 52 : 42), function (g) { head(g, L, S, z, back, mood, role, t, cls); }); if (mon && !P.sleep) spook(ctx, mon, back, t, role, true); ctx.restore();
    if (mon && back) collar(ctx, L, S, true);
    if (!back) {
      if (!(P.held === 'bat' && a !== 'fight')) arm(ctx, -sw, -37, P.nx, P.ny, P.nb, L, S, z, c, t, P.held, P.ha);
      if (P.over === 2) arm(ctx, sw, -37, P.fx, P.fy, P.fb, L, S, z, c, t, h1, 0);
    }
    ctx.restore();
    if (c.infect > 0 && a === 'infect') for (var i = 0; i < 5; i++) { // toxic bubbles
      var q = (t * 1.1 + i * 0.2) % 1; el(ctx, sin(i * 2.4 + t) * 20, -14 - q * 70, 2 + (i % 3), 2 + (i % 3), '#a6ef4f', 1.3);
    }
    if (P.zzz) { if (P.sleep) zzz(ctx, flip ? 24 : -26, -30, t); else zzz(ctx, flip ? -14 : 12, -82, t); }
    ctx.restore();
  }

  // how far a tall hat or hairdo sticks out above a normal head, so names and bars can move up
  var TALLHAT = { tophat: 14, toque: 14, viking: 12, pirate: 12, cowboy: 10, fedora: 6, firehat: 3, policecap: 5, nursecap: 4 }, TALLHAIR = { beehive: 22, spiky: 9, mohawk: 11, topknot: 8, pompadour: 6, flattop: 6, waves: 4, afro: 5, wild: 4 };
  function lift(L, role) {
    if (!L) return 0; if (own(MON, L.type)) return role === 'cook' && !own(OWNHAT, L.type) ? 14 : ALOFT[L.type]; var hat = role === 'cook' ? 'toque' : role === 'clean' ? 'bandana' : L.hat, h = HEADS[headName(L)];
    return Math.max(0, Math.min(30, (own(RIM, hat) ? own(TALLHAT, hat) || 0 : Math.max(own(TALLHAT, hat) || 0, own(TALLHAIR, L.hair) || 0)) + h.f + h.c * 0.85));
  }

  // ---------- public: portrait ----------
  function portrait(ctx, look, zombie, size, t, mood) {
    var L = look || DEFLOOK, z = !!zombie; t = t || 0; size = size || 64;
    var cls = z ? (L.skinTone || 'shambler') : null, mon = MON.hasOwnProperty(L.type) ? L.type : MON.hasOwnProperty(cls) ? cls : null;
    if (mon) { cls = mon; L = special(L, mon); }
    var Z = ZC[cls] || ZC.shambler, S = z || mon ? tone(ZC[cls] ? Z.c : L.skin) : tone(L.skin), den = 74 + lift(L, L.role), k = size / den, tt = t + (L.seed || 0);
    resetPose(); P.shut = (tt % 3.7) < 0.13; P.look = sin(tt * 0.7) * 0.8; P.drool = z && mood === 'angry'; P.mon = mon; P.back = P.behind = false; K = 0.55; if (mon) z = false;
    ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.rect(-size / 2, -size / 2, size, size); ctx.clip();
    ctx.scale(k, k); ctx.translate(-1, den / 2 + 26.5);
    ctx.save(); ctx.translate(0, sin(tt * 2.2) * 0.5); if (z || mon) ctx.scale(1 + (Z.sx - 1) * 0.4, 1);
    if (mon === 'dracula') cape(ctx, L, false);
    { gearBack(ctx, L, S, z, false); arm(ctx, form(L).sw + 0.6, -37, 9.8 + form(L).out, -20.4, 3, L, S, z, {}, t, null, 0); }
    torso(ctx, L, S, z, false, L.role || null, t, cls);
    arm(ctx, -form(L).sw, -37, -7.6 - form(L).out, -19.2, -3, L, S, z, {}, t, null, 0);
    if (mon) collar(ctx, L, S, false);
    ctx.translate(1, HEADY); ctx.rotate(sin(tt * 1.1) * (z ? 0.06 : 0.025)); ctx.scale(HEAD, HEAD); ctx.translate(0, -15); if (mon) spook(ctx, mon, false, t, L.role, false);
    head(ctx, L, S, z, false, mood || 'ok', L.role || null, t, cls); if (mon) spook(ctx, mon, false, t, L.role, true);
    ctx.restore(); ctx.restore();
  }

  DH.Chars = { randomLook: randomLook, draw: draw, portrait: portrait, lift: lift, hairStyles: HAIRS, zombieClasses: ZC };
})();
