/* DEAD HUNGRY - all game content lives here. Add a row, get a new thing in game. */
window.DH = window.DH || {};
DH.Data = (() => {
  // lvl unlock, cost to cook, seconds, servings, sell price each, xp on finish, seconds before it spoils on the stove
  const recipes = {
    brainburger:     { name: 'Brain Burger',        lvl: 1,  cost: 20,   time: 10,  serv: 8,  price: 8,  xp: 5,   spoil: 90,  desc: 'Medium rare. Extremely thoughtful.' },
    eyeball_soup:    { name: 'Eyeball Soup',        lvl: 1,  cost: 35,   time: 24,  serv: 15, price: 8,  xp: 10,  spoil: 100, desc: 'It watches you while you eat.' },
    finger_fries:    { name: 'Finger Fries',        lvl: 2,  cost: 45,   time: 16,  serv: 12, price: 10, xp: 10,  spoil: 90,  desc: 'Finger food, technically.' },
    toe_jam:         { name: 'Toe Jam Toast',       lvl: 3,  cost: 70,   time: 35,  serv: 20, price: 11, xp: 16,  spoil: 110, desc: 'Spread thick. Do not ask.' },
    maggot_mac:      { name: 'Maggot Mac & Cheese', lvl: 4,  cost: 105,  time: 50,  serv: 26, price: 12, xp: 24,  spoil: 120, desc: 'The noodles are the still ones.' },
    spleen_pizza:    { name: 'Spleen Pizza',        lvl: 5,  cost: 125,  time: 40,  serv: 22, price: 15, xp: 30,  spoil: 110, desc: 'Thin crust, thick spleen.' },
    gut_spaghetti:   { name: 'Gut Spaghetti',       lvl: 6,  cost: 210,  time: 75,  serv: 34, price: 17, xp: 44,  spoil: 140, desc: 'Nonna had a lot of guts.' },
    slime_sushi:     { name: 'Slime Sushi',         lvl: 8,  cost: 250,  time: 60,  serv: 28, price: 22, xp: 60,  spoil: 90,  desc: 'Fresh from the storm drain.' },
    bone_ribs:       { name: 'Boneyard Ribs',       lvl: 10, cost: 420,  time: 110, serv: 45, price: 24, xp: 95,  spoil: 180, desc: 'Slow smoked in a crematorium.' },
    tombstone_steak: { name: 'Tombstone Steak',     lvl: 12, cost: 540,  time: 140, serv: 45, price: 30, xp: 140, spoil: 180, desc: 'Here lies dinner.' },
    rot_roast:       { name: 'Sunday Rot Roast',    lvl: 14, cost: 900, time: 220, serv: 70, price: 32, xp: 210, spoil: 260, desc: 'Aged. And aged. And aged.' },
    embalmed_cake:   { name: 'Embalmed Layer Cake', lvl: 16, cost: 1150, time: 280, serv: 75, price: 38, xp: 310, spoil: 400, desc: 'Will outlive the restaurant.' },
    volcano_wings:   { name: 'Volcano Wings',       lvl: 18, cost: 1500, time: 320, serv: 85, price: 42, xp: 370, spoil: 380, desc: 'Erupts twice. Once on the plate.' },
    circus_corndogs: { name: 'Bigtop Finger Dogs',  lvl: 21, cost: 1900, time: 360, serv: 100, price: 45, xp: 460, spoil: 420, desc: 'Step right up. Bring your own thumbs.' },
    rocket_shake:    { name: 'Rocket Slime Shake',  lvl: 24, cost: 2400, time: 300, serv: 90, price: 56, xp: 520, spoil: 300, desc: 'Three, two, one, brain freeze.' },
    grave_banquet:   { name: 'Grave Banquet',       lvl: 28, cost: 3200, time: 420, serv: 120, price: 62, xp: 760, spoil: 480, desc: 'Dress code: buried in your best.' },
    ghost_curry:     { name: 'Ghost Pepper Curry',  lvl: 3,  cost: 60,   time: 30,  serv: 20, price: 18, xp: 40,  spoil: 160, ingr: { ghost_pepper: 1 }, desc: 'So hot you leave your body.' },
    truffle_brain:   { name: 'Truffled Brain',      lvl: 5,  cost: 130,  time: 45,  serv: 24, price: 28, xp: 80,  spoil: 160, ingr: { grave_truffle: 2 }, desc: 'Pretentious, yet mindless.' },
    midnight_feast:  { name: 'Midnight Feast',      lvl: 8,  cost: 320,  time: 90,  serv: 40, price: 45, xp: 200, spoil: 300, ingr: { ghost_pepper: 1, grave_truffle: 1, moon_salt: 1 }, desc: 'A banquet for the recently departed.' },
    marrow_pie:      { name: 'Moonlit Marrow Pie',  lvl: 12, cost: 620,  time: 130, serv: 48, price: 56, xp: 320, spoil: 300, ingr: { moon_salt: 2, ghost_pepper: 1 }, desc: 'Howls when you cut it.' },
    shock_olates:    { name: 'Box of Shock-olates', lvl: 14, cost: 800,  time: 150, serv: 54, price: 62, xp: 400, spoil: 320, ingr: { grave_truffle: 2, moon_salt: 1 }, desc: 'You never know who you are going to get.' },
    // themed dishes, one pair for each of the Pub, Pirate and Space sets
    bangers_gnash:   { name: 'Bangers & Gnash',     lvl: 7,  cost: 235,  time: 70,  serv: 32, price: 19, xp: 52,  spoil: 130, desc: 'The sausages bite back.' },
    fish_hips:       { name: 'Fish & Hips',         lvl: 9,  cost: 330,  time: 90,  serv: 38, price: 23, xp: 78,  spoil: 150, desc: 'Battered. The fish is fine.' },
    kraken_rings:    { name: 'Kraken Rings',        lvl: 11, cost: 480,  time: 125, serv: 45, price: 27, xp: 115, spoil: 180, desc: 'Still holding on to the plate.' },
    scurvy_pie:      { name: 'Scurvy Dog Pie',      lvl: 15, cost: 1020, time: 250, serv: 72, price: 35, xp: 260, spoil: 320, desc: 'Contains one lime. For health.' },
    meteor_balls:    { name: 'Meteor Meatballs',    lvl: 20, cost: 1700, time: 340, serv: 92, price: 44, xp: 420, spoil: 400, desc: 'Best eaten before they land.' },
    abduction_nachos: { name: 'Abduction Nachos',   lvl: 26, cost: 2800, time: 370, serv: 105, price: 59, xp: 640, spoil: 400, desc: 'The cheese comes down in a beam of light.' },
    // Wild West and Mad Lab pairs, then the late game
    snake_skewers:   { name: 'Rattlesnake Skewers', lvl: 10, cost: 405,  time: 100, serv: 42, price: 24, xp: 88,  spoil: 170, desc: 'Shake before eating. It will shake back.' },
    gulch_chili:     { name: 'Dead Man\'s Chili',   lvl: 13, cost: 720,  time: 180, serv: 58, price: 31, xp: 175, spoil: 240, desc: 'This town is not big enough for the both of you.' },
    petri_jelly:     { name: 'Petri Dish Jelly',    lvl: 17, cost: 1300, time: 300, serv: 80, price: 40, xp: 340, spoil: 380, desc: 'The culture is the flavour.' },
    tube_noodles:    { name: 'Test Tube Noodles',   lvl: 19, cost: 1600, time: 330, serv: 88, price: 43, xp: 395, spoil: 380, desc: 'Peer reviewed. The peers are missing.' },
    bat_tacos:       { name: 'Bat Wing Tacos',      lvl: 22, cost: 2050, time: 350, serv: 100, price: 47, xp: 480, spoil: 400, desc: 'Best served upside down.' },
    mummy_burrito:   { name: 'Mummy Burrito',       lvl: 23, cost: 2200, time: 365, serv: 102, price: 50, xp: 530, spoil: 420, desc: 'It is a wrap.' },
    // two each for the Valentine, Halloween, Christmas, castle and steam sets (one more is a special, one a slow dish)
    heart_tart:      { name: 'Bleeding Heart Tart', lvl: 8,  cost: 280,  time: 80,  serv: 35, price: 21, xp: 65,  spoil: 140, desc: 'Baked with somebody\'s whole heart.' },
    pumpkin_guts:    { name: 'Jack\'s Pumpkin Guts', lvl: 11, cost: 490, time: 125, serv: 46, price: 27, xp: 116, spoil: 180, desc: 'Scooped out while he watched.' },
    gingerdead:      { name: 'Gingerdead Men',      lvl: 12, cost: 600,  time: 150, serv: 53, price: 28, xp: 148, spoil: 220, desc: 'They run slower than they used to.' },
    eye_apples:      { name: 'Candied Eye Apples',  lvl: 16, cost: 1180, time: 270, serv: 76, price: 37, xp: 300, spoil: 340, desc: 'An eye a day keeps the doctor.' },
    dragon_legs:     { name: 'Dragon Drumsticks',   lvl: 18, cost: 1450, time: 320, serv: 84, price: 42, xp: 370, spoil: 380, desc: 'Flame-grilled by its own flame.' },
    steam_dumplings: { name: 'Pressure Dumplings',  lvl: 21, cost: 1900, time: 345, serv: 96, price: 46, xp: 445, spoil: 400, desc: 'Stand clear of the lid.' },
    knight_foil:     { name: 'Knight in Shining Foil', lvl: 27, cost: 3000, time: 380, serv: 111, price: 60, xp: 680, spoil: 420, desc: 'Peel back the visor and enjoy.' },
    gear_gumbo:      { name: 'Grease Gear Gumbo',   lvl: 29, cost: 3350, time: 420, serv: 120, price: 64, xp: 780, spoil: 460, desc: 'Runs like clockwork. So will you.' },
    // two each for the hippie, fiesta, beach, movie, superhero and dojo sets
    foul_afel:       { name: 'Foul-afel Wrap',      lvl: 6,  cost: 195,  time: 52,  serv: 26, price: 18, xp: 40,  spoil: 120, desc: 'Peace, love and chickpeas gone wrong.' },
    quesa_die:       { name: 'Quesa-die-a',         lvl: 8,  cost: 285,  time: 80,  serv: 35, price: 21, xp: 66,  spoil: 140, desc: 'The cheese stretches. So does the scream.' },
    coco_ghoul:      { name: 'Coco-Ghoul Cooler',   lvl: 9,  cost: 335,  time: 90,  serv: 38, price: 23, xp: 78,  spoil: 150, desc: 'Shrunken heads make the best cups.' },
    pop_corpse:      { name: 'Pop-Corpse',          lvl: 10, cost: 410,  time: 102, serv: 42, price: 24, xp: 90,  spoil: 170, desc: 'Jumbo size. It is still popping. And blinking.' },
    groan_ola:       { name: 'Groan-ola Bowl',      lvl: 12, cost: 595,  time: 150, serv: 53, price: 28, xp: 146, spoil: 220, desc: 'All natural. All causes.' },
    toe_males:       { name: 'Toe-males',           lvl: 13, cost: 730,  time: 182, serv: 58, price: 31, xp: 177, spoil: 240, desc: 'Unwrap them one toe at a time.' },
    shark_bites:     { name: 'Shark Bite Basket',   lvl: 14, cost: 890,  time: 218, serv: 69, price: 32, xp: 210, spoil: 260, desc: 'You bite it, it bites you. Fair is fair.' },
    ice_scream:      { name: 'Ice Scream Sundae',   lvl: 17, cost: 1290, time: 298, serv: 80, price: 40, xp: 338, spoil: 360, desc: 'Three scoops of terror with a cherry eye on top.' },
    hero_sub:        { name: 'Super Zero Sub',      lvl: 19, cost: 1610, time: 332, serv: 88, price: 43, xp: 396, spoil: 390, desc: 'Not the hero we wanted. The one on rye.' },
    ninja_ramen:     { name: 'Ninja Toe Ramen',     lvl: 22, cost: 2070, time: 352, serv: 100, price: 47, xp: 482, spoil: 400, desc: 'You never see the toes coming.' },
    power_punch:     { name: 'Radioactive Punch',   lvl: 24, cost: 2400, time: 350, serv: 101, price: 53, xp: 560, spoil: 400, desc: 'Side effects include a cape.' },
    karate_chops:    { name: 'Karate Chops',        lvl: 28, cost: 3180, time: 400, serv: 115, price: 62, xp: 730, spoil: 440, desc: 'Hi-YA. The bone was already broken.' },
    tongue_twister:  { name: 'Tongue Twister Pretzel', lvl: 25, cost: 2650, time: 360, serv: 104, price: 57, xp: 600, spoil: 400, desc: 'It tastes you first.' },
    hydra_hotpot:    { name: 'Hydra Hotpot',        lvl: 30, cost: 3600, time: 440, serv: 126, price: 66, xp: 830, spoil: 480, desc: 'Finish one head and two more are served.' },
    reaper_platter:  { name: 'Reaper\'s Platter',   lvl: 32, cost: 4000, time: 470, serv: 134, price: 70, xp: 930, spoil: 500, desc: 'Everybody orders it once.' },
    // slow dishes: they simmer without a cook, on real time, also while the game is closed. `slow` is how many batches one counts for in stars, `keep` the seconds it stays fresh on a counter
    swamp_stew:      { name: 'Slow Swamp Stew',     lvl: 5,  cost: 380,  time: 1800,  serv: 80,  price: 13, xp: 100,  spoil: 7200, slow: 2,  keep: 3600, desc: 'Ready in half an hour. The frog says sooner.' },
    crypt_brisket:   { name: 'Crypt Brisket',       lvl: 9,  cost: 1000, time: 7200,  serv: 130, price: 20, xp: 220,  spoil: 7200, slow: 3,  keep: 3600, desc: 'Two hours in the smoke, two hundred years in the ground.' },
    ghoulash:        { name: 'Ghoulash',            lvl: 11, cost: 1500, time: 14400, serv: 165, price: 23, xp: 320, spoil: 7200, slow: 4, keep: 3600, desc: 'Four hours on the stove. Four nights in your dreams.' },
    midnight_pudding: { name: 'Overnight Ooze Pudding', lvl: 13, cost: 2100, time: 28800, serv: 200, price: 26, xp: 450, spoil: 7200, slow: 5, keep: 3600, desc: 'Put it on before bed. It will still be moving.' },
    roast_beast:     { name: 'Twelve-Hour Roast Beast', lvl: 15, cost: 2800, time: 43200, serv: 240, price: 29, xp: 650, spoil: 7200, slow: 7, keep: 3600, desc: 'Half a day in the oven. Nobody asked what it is.' },
    mummy_ham:       { name: 'Day-Dead Ham',        lvl: 17, cost: 4300, time: 86400, serv: 320, price: 34, xp: 1200, spoil: 7200, slow: 10, keep: 3600, desc: 'Wrapped for a whole day. Unwrapped by nobody.' }
  };
  const fridges = S => S.items.filter(i => furniture[i.type] && furniture[i.type].store).length;
  // dish versions: every number multiplies the plain dish. `eat` is how long customers sit over it. `open` reads the save, so nothing extra is stored
  const versions = {
    quick: { name: 'Quick', time: .75, cost: 1.25, serv: 1, price: 1,    xp: .8,  eat: 1,  color: '#8fe0ff', desc: 'Ready 25% sooner, costs a bit more.',             how: 'Reach level 5',                                   open: S => S.level >= 5 },
    bulk:  { name: 'Bulk',  time: 1.6, cost: 2,    serv: 2, price: 1,    xp: 1.6, eat: 1,  color: '#c8ff6a', desc: 'Twice the food for twice the cost. Takes longer.', how: 'Reach level 8',                                   open: S => S.level >= 8 },
    spicy: { name: 'Spicy', time: 1,   cost: 1.2,  serv: 1, price: 1.1,  xp: 1,   eat: .6, color: '#ff9a62', desc: 'Sells for 10% more, and customers eat faster.',    how: 'Win 3 raids',                                     open: S => (S.stats.raidsWon || 0) >= 3 },
    fancy: { name: 'Fancy', time: 1.25, cost: 1.6, serv: 1, price: 1.35, xp: 1.2, eat: 1,  color: '#ffe27a', desc: 'Sells for 35% more. Costs more and takes longer.', how: 'Win 10 raids, or collect 3 tips by visiting friends', open: S => (S.stats.raidsWon || 0) >= 10 || (S.stats.visits || 0) >= 3 },
    frozen: { name: 'Frozen', time: 2,  cost: .67,  serv: 1, price: 1,    xp: 1,   eat: 1, keep: 2, color: '#d6ccff', desc: 'A third cheaper and keeps twice as long, but takes twice the time.', how: 'Put a fridge in your café', open: S => fridges(S) > 0 },
    // the second step of each version: `of` names the first
    vquick:  { of: 'quick',  name: 'Very Quick',  time: .55, cost: 1.6, serv: 1, price: 1,   xp: .65, eat: 1,   color: '#4ac6ff', desc: 'Ready 45% sooner, for a lot more money.',               how: 'Reach level 14',                                    open: S => S.level >= 14 },
    vbulk:   { of: 'bulk',   name: 'Very Bulk',   time: 2.2, cost: 3,   serv: 3, price: 1,   xp: 2.2, eat: 1,   color: '#a2f02e', desc: 'Three times the food for three times the cost.',        how: 'Reach level 17',                                    open: S => S.level >= 17 },
    vspicy:  { of: 'spicy',  name: 'Very Spicy',  time: 1,   cost: 1.35, serv: 1, price: 1.2, xp: 1,   eat: .45, color: '#ff6a3a', desc: 'Sells for 20% more, and nobody sits for long.',         how: 'Win 20 raids',                                      open: S => (S.stats.raidsWon || 0) >= 20 },
    vfancy:  { of: 'fancy',  name: 'Very Fancy',  time: 1.5, cost: 2.1, serv: 1, price: 1.7, xp: 1.4, eat: 1,   color: '#ffcf2e', desc: 'Sells for 70% more. Costs far more and takes longer.',  how: 'Win 40 raids, or collect 15 tips by visiting friends', open: S => (S.stats.raidsWon || 0) >= 40 || (S.stats.visits || 0) >= 15 },
    vfrozen: { of: 'frozen', name: 'Very Frozen', time: 3,   cost: .5,  serv: 1, price: 1,   xp: 1,   eat: 1, keep: 3, color: '#b9a6ff', desc: 'Half the cost and keeps three times as long, but takes three times the time.', how: 'Put 2 fridges in your café', open: S => fridges(S) > 1 }
  };
  // stolen dishes can teach their recipe this many levels before it unlocks. Higher values let raids skip the levelling
  const learnEarly = 3;
  // recipe mastery: batches cooked for each star. Every star adds 5% to the price, and always at least $1
  const mastery = [10, 30, 75];
  // cookbooks: every dish is in exactly one. A book has as many stars as its worst dish, and each new book star pays Brains once
  const books = [
    { id: 'diner', name: 'Greasy Classics',  dishes: ['brainburger', 'finger_fries', 'toe_jam', 'maggot_mac', 'spleen_pizza'] },
    { id: 'raid',  name: 'Raider\'s Secrets', dishes: ['ghost_curry', 'truffle_brain', 'midnight_feast', 'marrow_pie', 'shock_olates'] },
    { id: 'world', name: 'Around the Underworld', dishes: ['eyeball_soup', 'gut_spaghetti', 'slime_sushi', 'bat_tacos', 'mummy_burrito', 'tongue_twister', 'hydra_hotpot'] },
    { id: 'slow',  name: 'Low and Slow',     dishes: ['swamp_stew', 'crypt_brisket', 'ghoulash', 'midnight_pudding', 'roast_beast', 'mummy_ham'] },
    { id: 'pub',   name: 'Pub and Pirates',  dishes: ['bangers_gnash', 'fish_hips', 'kraken_rings', 'scurvy_pie'] },
    { id: 'party', name: 'Horrid Holidays',  dishes: ['heart_tart', 'pumpkin_guts', 'gingerdead', 'eye_apples'] },
    { id: 'grave', name: 'Grave Goods',      dishes: ['bone_ribs', 'tombstone_steak', 'rot_roast', 'embalmed_cake', 'grave_banquet', 'reaper_platter'] },
    { id: 'fire',  name: 'Fire and Fangs',   dishes: ['snake_skewers', 'gulch_chili', 'volcano_wings', 'circus_corndogs'] },
    { id: 'lab',   name: 'Mad Science',      dishes: ['petri_jelly', 'tube_noodles', 'meteor_balls', 'rocket_shake', 'abduction_nachos'] },
    { id: 'gear',  name: 'Knights and Gears', dishes: ['dragon_legs', 'steam_dumplings', 'knight_foil', 'gear_gumbo'] },
    { id: 'road',  name: 'Groovy Road Trip', dishes: ['foul_afel', 'groan_ola', 'coco_ghoul', 'shark_bites'] },
    { id: 'show',  name: 'Dinner and a Show', dishes: ['pop_corpse', 'ice_scream', 'hero_sub', 'power_punch'] },
    { id: 'fist',  name: 'Fists and Fiestas', dishes: ['quesa_die', 'toe_males', 'ninja_ramen', 'karate_chops'] }
  ];
  const bookPay = [3, 6, 15];
  // catering: three jobs a day from this level. Size is in batches, pay is a multiple of the menu price
  const catering = { lvl: 5, sizes: [2, 3, 5], pay: 1.3, late: .7, brains: [0, 1, 2], hours: 24, renew: 20, who: ['Rotwood Funeral Home', 'The Crypt Club', 'Mayor Mould', 'Gravediggers Union', 'St. Fester Hospital', 'Count\'s Wedding', 'Bog Monster Prom', 'Werewolf Little League'] };
  // food for friends: portions in one order, what the cook is paid for it, and the most visit tips in a day
  const favour = { n: 10, pay: 1.5, tips: 12 };
  const ingredients = {
    ghost_pepper: { name: 'Ghost Pepper' }, grave_truffle: { name: 'Grave Truffle' }, moon_salt: { name: 'Moon Salt' }
  };
  // cat: table chair stove counter appliance decor. charm raises reputation ceiling and tips.
  const furniture = {
    table_crate:   { name: 'Crate Table',      cat: 'table',  cost: 40,   lvl: 1, charm: 0, desc: 'Splinters are free.' },
    table_diner:   { name: 'Diner Table',      cat: 'table',  cost: 140,  lvl: 2, charm: 2, tip: .08, desc: 'Chrome rim. +8% pay.' },
    table_tomb:    { name: 'Tomb Table',       cat: 'table',  cost: 420,  lvl: 5, charm: 4, tip: .18, desc: 'Rest your elbows in peace. +18% pay.' },
    table_neon:    { name: 'Toxic Glass Table',cat: 'table',  cost: 1200, lvl: 9, charm: 7, tip: .32, desc: 'Glows in the dark. +32% pay.' },
    table_west:    { name: 'Wagon Wheel Table', cat: 'table', cost: 1500, lvl: 9, charm: 8, tip: .34, desc: 'The rest of the wagon is missing. +34% pay.' },
    table_lab:     { name: 'Operating Table',  cat: 'table',  cost: 5200, lvl: 15, charm: 13, tip: .42, desc: 'Wiped down twice a year. +42% pay.' },
    table_love:    { name: 'Heartbreak Table', cat: 'table',  cost: 950,  lvl: 8, charm: 6, tip: .28, desc: 'Table for two. One left in a hurry. +28% pay.' },
    table_spook:   { name: 'Pumpkin Table',    cat: 'table',  cost: 1900, lvl: 10, charm: 8, tip: .35, desc: 'It grins at your dinner. +35% pay.' },
    table_xmas:    { name: 'Creepmas Table',   cat: 'table',  cost: 2400, lvl: 11, charm: 9, tip: .37, desc: 'Laid for the whole ex-family. +37% pay.' },
    table_castle:  { name: 'Round-ish Table',  cat: 'table',  cost: 4000, lvl: 14, charm: 12, tip: .4, desc: 'The knights left. In pieces. +40% pay.' },
    table_steam:   { name: 'Clockwork Table',  cat: 'table',  cost: 7000, lvl: 17, charm: 14, tip: .44, desc: 'Mind your sleeves. +44% pay.' },
    table_pub:     { name: 'Pub Table',        cat: 'table',  cost: 700,  lvl: 7, charm: 5, tip: .24, desc: 'Sticky since 1743. +24% pay.' },
    table_pirate:  { name: 'Captain\'s Table', cat: 'table',  cost: 2800, lvl: 12, charm: 10, tip: .38, desc: 'The map on it is wrong. +38% pay.' },
    table_hippie:  { name: 'Flower Power Table', cat: 'table', cost: 520, lvl: 6, charm: 4, tip: .2, desc: 'He loves me, he eats me. +20% pay.' },
    table_fiesta:  { name: 'Serape Table',     cat: 'table',  cost: 600,  lvl: 6, charm: 5, tip: .22, desc: 'The skull is hand painted. By a hand. +22% pay.' },
    table_beach:   { name: 'Castaway Table',   cat: 'table',  cost: 800,  lvl: 7, charm: 5, tip: .26, desc: 'Washed up, like the owner. +26% pay.' },
    table_movie:   { name: 'Film Reel Table',  cat: 'table',  cost: 2600, lvl: 11, charm: 10, tip: .375, desc: 'Dinner with a plot twist. +37% pay.' },
    table_hero:    { name: 'Table of Justice', cat: 'table',  cost: 4500, lvl: 14, charm: 12, tip: .41, desc: 'Evil may order from the side menu. +41% pay.' },
    table_dojo:    { name: 'Yin and Yuck Table', cat: 'table', cost: 6000, lvl: 15, charm: 13, tip: .43, desc: 'Balance in all things. Mostly plates. +43% pay.' },
    table_space:   { name: 'Hover Table',      cat: 'table',  cost: 9500, lvl: 19, charm: 16, tip: .46, desc: 'No legs. No refunds. +46% pay.' },
    chair_crate:   { name: 'Crate Chair',      cat: 'chair',  cost: 25,   lvl: 1, charm: 0, desc: 'Point it at a table.' },
    chair_diner:   { name: 'Diner Chair',      cat: 'chair',  cost: 90,   lvl: 2, charm: 1, pat: .12, desc: 'Comfy vinyl. +12% patience.' },
    chair_bone:    { name: 'Bone Chair',       cat: 'chair',  cost: 280,  lvl: 5, charm: 3, pat: .25, desc: 'Good back support. +25% patience.' },
    chair_throne:  { name: 'Crypt Throne',     cat: 'chair',  cost: 850,  lvl: 9, charm: 6, pat: .45, desc: '+45% patience.' },
    chair_west:    { name: 'Saddle Seat',      cat: 'chair',  cost: 1100, lvl: 9, charm: 7, pat: .47, desc: 'The horse was not harmed. It was already dead. +47% patience.' },
    chair_lab:     { name: 'Shock Chair',      cat: 'chair',  cost: 3600, lvl: 15, charm: 10, pat: .53, desc: 'Mostly unplugged. +53% patience.' },
    chair_love:    { name: 'Sweetheart Chair', cat: 'chair',  cost: 650,  lvl: 8, charm: 5, pat: .4, desc: 'Hugs back. +40% patience.' },
    chair_spook:   { name: 'Coven Chair',      cat: 'chair',  cost: 1350, lvl: 10, charm: 7, pat: .48, desc: 'Broom parking at the back. +48% patience.' },
    chair_xmas:    { name: 'Naughty List Seat', cat: 'chair', cost: 1600, lvl: 11, charm: 8, pat: .49, desc: 'You know what you did. +49% patience.' },
    chair_castle:  { name: 'Dead King\'s Seat', cat: 'chair', cost: 2800, lvl: 14, charm: 9, pat: .515, desc: 'He is not using it. +51% patience.' },
    chair_steam:   { name: 'Boiler Chair',     cat: 'chair',  cost: 4900, lvl: 17, charm: 11, pat: .545, desc: 'Heated seat. Very heated. +54% patience.' },
    chair_pub:     { name: 'Pub Stool',        cat: 'chair',  cost: 480,  lvl: 7, charm: 4, pat: .32, desc: 'Wobbles so you do not have to. +32% patience.' },
    chair_pirate:  { name: 'Shipwreck Chair',  cat: 'chair',  cost: 1900, lvl: 12, charm: 8, pat: .5, desc: 'Went down with the ship. +50% patience.' },
    chair_hippie:  { name: 'Peace Chair',      cat: 'chair',  cost: 340,  lvl: 6, charm: 3, pat: .28, desc: 'Rest in it. +28% patience.' },
    chair_fiesta:  { name: 'Sugar Skull Chair', cat: 'chair', cost: 400,  lvl: 6, charm: 4, pat: .3, desc: 'Sweet, with a hard back. +30% patience.' },
    chair_beach:   { name: 'Dead Chair',       cat: 'chair',  cost: 560,  lvl: 7, charm: 4, pat: .36, desc: 'Like a deck chair, but deader. +36% patience.' },
    chair_movie:   { name: 'Dead-rector Chair', cat: 'chair', cost: 1750, lvl: 11, charm: 8, pat: .495, desc: 'Lights. Camera. Autopsy. +49% patience.' },
    chair_hero:    { name: 'Caped Chair',      cat: 'chair',  cost: 3200, lvl: 14, charm: 9, pat: .52, desc: 'Nobody knows who it really is. +52% patience.' },
    chair_dojo:    { name: 'Sensei Seat',      cat: 'chair',  cost: 4200, lvl: 15, charm: 10, pat: .54, desc: 'Patience you must have. +54% patience.' },
    chair_space:   { name: 'Launch Seat',      cat: 'chair',  cost: 6500, lvl: 19, charm: 12, pat: .56, desc: 'Please stay seated. +56% patience.' },
    stove_rusty:   { name: 'Rusty Stove',      cat: 'stove',  cost: 180,  lvl: 1, charm: 0, speed: 1,   desc: 'It works. Mostly.' },
    stove_gas:     { name: 'Gas Range',        cat: 'stove',  cost: 550,  lvl: 4, charm: 1, speed: 1.3, desc: 'Cooks 30% faster.' },
    stove_cauldron:{ name: 'Witch Cauldron',   cat: 'stove',  cost: 1500, lvl: 7, charm: 4, speed: 1.6, bonus: .15, desc: '60% faster, +15% servings.' },
    stove_inferno: { name: 'Inferno Oven',     cat: 'stove',  cost: 4200, lvl: 11,charm: 5, speed: 2.1, bonus: .25, desc: '110% faster, +25% servings.' },
    stove_west:    { name: 'Potbelly Stove',   cat: 'stove',  cost: 2600, lvl: 9, charm: 7, speed: 1.8, bonus: .15, desc: '80% faster, +15% servings. Yee-hot.' },
    stove_spook:   { name: 'Pumpkin Oven',     cat: 'stove',  cost: 5200, lvl: 13, charm: 10, speed: 2.1, bonus: .25, desc: '110% faster, +25% servings. It grins when it is hot.' },
    stove_castle:  { name: 'Dragon Hearth',    cat: 'stove',  cost: 8000, lvl: 16, charm: 14, speed: 2.2, bonus: .25, desc: '120% faster, +25% servings. Feed the dragon first.' },
    stove_steam:   { name: 'Steam Range',      cat: 'stove',  cost: 12000, lvl: 20, charm: 18, speed: 2.3, bonus: .25, desc: '130% faster, +25% servings. Whistles while it works.' },
    stove_space:   { name: 'Laser Oven',       cat: 'stove',  cost: 18000, lvl: 24, charm: 22, speed: 2.4, bonus: .3, desc: '140% faster, +30% servings. Do not look into the oven.' },
    counter_wood:  { name: 'Wood Counter',     cat: 'counter',cost: 70,   lvl: 1, charm: 0, fresh: 1,   desc: 'Holds one dish.' },
    counter_steel: { name: 'Steel Counter',    cat: 'counter',cost: 260,  lvl: 3, charm: 1, fresh: 1.5, desc: 'Food stays fresh 50% longer.' },
    counter_marble:{ name: 'Mausoleum Marble', cat: 'counter',cost: 900,  lvl: 8, charm: 4, fresh: 2.2, desc: 'Food stays fresh 120% longer.' },
    counter_west:  { name: 'Saloon Counter',   cat: 'counter',cost: 1500, lvl: 10, charm: 5, fresh: 2.3, desc: 'Food stays fresh 130% longer.' },
    counter_lab:   { name: 'Specimen Counter', cat: 'counter',cost: 4800, lvl: 16, charm: 9, fresh: 2.55, desc: 'Food stays fresh 155% longer.' },
    counter_love:  { name: 'Candy Counter',    cat: 'counter',cost: 1000, lvl: 8, charm: 4, fresh: 2.2, desc: 'Food stays fresh 120% longer.' },
    counter_spook: { name: 'Trick Counter',    cat: 'counter',cost: 1900, lvl: 10, charm: 6, fresh: 2.33, desc: 'Food stays fresh 133% longer.' },
    counter_xmas:  { name: 'Gift Wrap Counter', cat: 'counter',cost: 2200, lvl: 11, charm: 6, fresh: 2.37, desc: 'Food stays fresh 137% longer.' },
    counter_castle:{ name: 'Banquet Counter',  cat: 'counter',cost: 3700, lvl: 14, charm: 8, fresh: 2.48, desc: 'Food stays fresh 148% longer.' },
    counter_steam: { name: 'Pressure Counter', cat: 'counter',cost: 6200, lvl: 18, charm: 10, fresh: 2.62, desc: 'Food stays fresh 162% longer.' },
    counter_pub:   { name: 'Bar Counter',      cat: 'counter',cost: 620,  lvl: 7, charm: 3, fresh: 1.8, desc: 'Food stays fresh 80% longer.' },
    counter_pirate:{ name: 'Cargo Counter',    cat: 'counter',cost: 2600, lvl: 13, charm: 7, fresh: 2.4, desc: 'Food stays fresh 140% longer.' },
    counter_hippie:{ name: 'Magic Bus Counter', cat: 'counter',cost: 420, lvl: 6, charm: 2, fresh: 1.65, desc: 'Food stays fresh 65% longer.' },
    counter_fiesta:{ name: 'Talavera Counter', cat: 'counter',cost: 520,  lvl: 6, charm: 3, fresh: 1.72, desc: 'Food stays fresh 72% longer.' },
    counter_beach: { name: 'Tiki Bar',         cat: 'counter',cost: 760,  lvl: 7, charm: 3, fresh: 2, desc: 'Food stays fresh 100% longer.' },
    counter_movie: { name: 'Concession Stand', cat: 'counter',cost: 2400, lvl: 11, charm: 7, fresh: 2.38, desc: 'Food stays fresh 138% longer.' },
    counter_hero:  { name: 'Comic Counter',    cat: 'counter',cost: 4200, lvl: 14, charm: 8, fresh: 2.52, desc: 'Food stays fresh 152% longer.' },
    counter_dojo:  { name: 'Dojo Counter',     cat: 'counter',cost: 5400, lvl: 15, charm: 9, fresh: 2.58, desc: 'Food stays fresh 158% longer.' },
    counter_space: { name: 'Cryo Counter',     cat: 'counter',cost: 8000, lvl: 20, charm: 12, fresh: 2.7, desc: 'Food stays fresh 170% longer.' },
    sink:          { name: 'Slop Sink',        cat: 'appliance', cost: 220, lvl: 2, charm: 1, max: 3, clean: 1, desc: 'All cleaning 25% faster.' },
    sink_love:     { name: 'Swan Sink',        cat: 'appliance', cost: 1700, lvl: 8, charm: 7, max: 3, clean: 1, desc: 'All cleaning 25% faster. The swans judge you.' },
    sink_pirate:   { name: 'Bilge Basin',      cat: 'appliance', cost: 4200, lvl: 14, charm: 12, max: 3, clean: 1, desc: 'All cleaning 25% faster. Mostly seawater.' },
    sink_space:    { name: 'Zero-G Sink',      cat: 'appliance', cost: 11000, lvl: 23, charm: 19, max: 3, clean: 1, desc: 'All cleaning 25% faster. The water has other plans.' },
    coffin:        { name: 'Nap Coffin',       cat: 'appliance', cost: 260, lvl: 2, charm: 2, w: 2, h: 1, desc: 'Zombies rest 3x faster here.' },
    fridge:        { name: 'Morgue Fridge',    cat: 'appliance', cost: 380, lvl: 3, charm: 1, max: 3, store: 4, desc: 'Keeps 4 stolen dishes fresh for later. All food spoils 35% slower.' },
    fridge_xmas:   { name: 'Igloo Icebox',     cat: 'appliance', cost: 3200, lvl: 12, charm: 10, max: 3, store: 5, desc: 'Keeps 5 stolen dishes fresh for later. All food spoils 35% slower.' },
    fridge_lab:    { name: 'Specimen Fridge',  cat: 'appliance', cost: 9000, lvl: 19, charm: 16, max: 3, store: 6, desc: 'Keeps 6 stolen dishes fresh for later. All food spoils 35% slower.' },
    fridge_space:  { name: 'Cryo Pod',         cat: 'appliance', cost: 16000, lvl: 26, charm: 22, max: 3, store: 8, desc: 'Keeps 8 stolen dishes fresh for later. All food spoils 35% slower.' },
    fridge_magic:  { name: 'Magic Fridge',     cat: 'appliance', brains: 30, lvl: 1, charm: 12, max: 1, store: 4, gift: true, desc: 'One free random dish every day! Also keeps 4 dishes fresh for later.' },
    vending:       { name: 'Organ Vendor',     cat: 'appliance', cost: 650, lvl: 4, charm: 2, income: 3, desc: 'Fills with $3 every 20 seconds. Tap to empty it.' },
    jukebox:       { name: 'Boo-kbox',         cat: 'appliance', cost: 750, lvl: 5, charm: 6, max: 2, desc: 'All customers wait 20% longer.' },
    arcade:        { name: 'Zombie Arcade',    cat: 'appliance', cost: 1300,lvl: 7, charm: 8, income: 7, desc: 'Fills with $7 every 20 seconds. Tap to empty it.' },
    slots:         { name: 'Lucky Organs',     cat: 'appliance', cost: 3400,lvl: 12, charm: 15, income: 10, desc: 'Fills with $10 every 20 seconds. Tap to empty it.' },
    arcade_space:  { name: 'Brain Invaders',   cat: 'appliance', cost: 7500,lvl: 19, charm: 26, income: 14, desc: 'Fills with $14 every 20 seconds. Tap to empty it.' },
    atm:           { name: 'Automated Terror Machine', cat: 'appliance', cost: 14000,lvl: 24, charm: 20, income: 20, desc: 'Fills with $20 every 20 seconds. Tap to empty it.' },
    plant_dead:    { name: 'Dead Plant',       cat: 'decor',  cost: 35,   lvl: 1, charm: 2, desc: 'Low maintenance.' },
    rug_blood:     { name: 'Mystery Stain',    cat: 'decor',  cost: 45,   lvl: 1, charm: 2, flat: true, desc: 'Ketchup. Let us say ketchup.' },
    barrel_toxic:  { name: 'Toxic Barrel',     cat: 'decor',  cost: 80,   lvl: 2, charm: 3, rest: 1, desc: 'Resting zombies recover 10% faster. Up to 3 count.' },
    candles:       { name: 'Seance Candles',   cat: 'decor',  cost: 110,  lvl: 2, charm: 4, desc: 'Romantic. Haunted.' },
    lamp_lantern:  { name: 'Grave Lantern',    cat: 'decor',  cost: 160,  lvl: 3, charm: 5, desc: 'Lights the way out.' },
    rug_web:       { name: 'Web Rug',          cat: 'decor',  cost: 180,  lvl: 3, charm: 6, flat: true, desc: 'Ties the tomb together.' },
    skeleton:      { name: 'Former Manager',   cat: 'decor',  cost: 260,  lvl: 4, charm: 8, desc: 'Still on the payroll.' },
    gumball:       { name: 'Eyeball Machine',  cat: 'decor',  cost: 320,  lvl: 5, charm: 9, desc: 'One quarter per stare.' },
    plant_flytrap: { name: 'Hungry Flytrap',   cat: 'decor',  cost: 420,  lvl: 6, charm: 12, desc: 'Do not pet.' },
    tv:            { name: 'Static TV',        cat: 'decor',  cost: 520,  lvl: 7, charm: 14, desc: 'Nothing good on since the outbreak.' },
    statue_angel:  { name: 'Weeping Angel',    cat: 'decor',  cost: 800,  lvl: 8, charm: 18, desc: 'Did it just move?' },
    aquarium:      { name: 'Mutant Aquarium',  cat: 'decor',  cost: 1200, lvl: 9, charm: 24, desc: 'Three eyes, two fish.' },
    fountain_slime:{ name: 'Slime Fountain',   cat: 'decor',  cost: 2200, lvl: 11, charm: 36, desc: 'Pure class.' },
    cactus_grave:  { name: 'Prickly Grave',    cat: 'decor',  cost: 1600, lvl: 9, charm: 28, desc: 'He should have stopped for water.' },
    steer_skull:   { name: 'Longhorn Totem',   cat: 'decor',  cost: 1900, lvl: 10, charm: 32, desc: 'Turned its nose up at the salad.' },
    ship_wheel:    { name: 'Lost Helm',        cat: 'decor',  cost: 2900, lvl: 12, charm: 41, desc: 'Still steering. Nobody knows what.' },
    tesla_coil:    { name: 'Tesla Coil',       cat: 'decor',  cost: 6200, lvl: 16, charm: 62, desc: 'Good for hair with volume.' },
    brain_vat:     { name: 'Thinking Tank',    cat: 'decor',  cost: 7200, lvl: 17, charm: 68, desc: 'It has notes on the menu.' },
    heart_lamp:    { name: 'Beating Heart Lamp', cat: 'decor', cost: 1000, lvl: 8, charm: 21, desc: 'Thump thump. Lights off, please.' },
    cupid:         { name: 'Undead Cupid',     cat: 'decor',  cost: 1300, lvl: 8, charm: 25, desc: 'Aims for the heart. Eats it after.' },
    jack_pile:     { name: 'Jack Pile',        cat: 'decor',  cost: 2000, lvl: 10, charm: 33, desc: 'Three heads are better than one.' },
    scarecrow:     { name: 'Scare Crew',       cat: 'decor',  cost: 2300, lvl: 10, charm: 36, desc: 'The crows work for him now.' },
    snowman:       { name: 'Abominable Snowman', cat: 'decor', cost: 2600, lvl: 11, charm: 39, desc: 'Do not ask who is inside.' },
    xmas_tree:     { name: 'Creepmas Tree',    cat: 'decor',  cost: 3500, lvl: 12, charm: 46, desc: 'Decked with balls. Eyeballs.' },
    knight_armor:  { name: 'Empty Knight',     cat: 'decor',  cost: 4600, lvl: 14, charm: 55, desc: 'Good knight. Sleep tight.' },
    sword_stone:   { name: 'Sword in the Skull', cat: 'decor', cost: 5000, lvl: 14, charm: 57, desc: 'Whoever pulls it out gets the bill.' },
    phonograph:    { name: 'Groan-o-Phone',    cat: 'decor',  cost: 7800, lvl: 17, charm: 71, desc: 'Plays all the old moans.' },
    steam_engine:  { name: 'Steam Heart',      cat: 'decor',  cost: 8400, lvl: 18, charm: 74, desc: 'Powers nothing. Looks busy.' },
    dartboard:     { name: 'Eyeball Darts',    cat: 'decor',  cost: 600,  lvl: 7, charm: 14, desc: 'Aim for the pupil.' },
    bar_cabinet:   { name: 'Bottle Cabinet',   cat: 'decor',  cost: 950,  lvl: 8, charm: 20, desc: 'Aged in the cellar. So was the barman.' },
    parrot_bones:  { name: 'Ex-Parrot',        cat: 'decor',  cost: 2400, lvl: 11, charm: 37, desc: 'It knows one word: "Braaains."' },
    treasure_chest:{ name: 'Cursed Treasure',  cat: 'decor',  cost: 3200, lvl: 12, charm: 44, desc: 'Finders keepers. Keepers weepers.' },
    cannon:        { name: 'Deck Cannon',      cat: 'decor',  cost: 4400, lvl: 13, charm: 54, desc: 'For guests who will not pay.' },
    planet_globe:  { name: 'Dead Planet',      cat: 'decor',  cost: 9000, lvl: 19, charm: 76, desc: 'One star. No atmosphere.' },
    alien_tube:    { name: 'Specimen 51',      cat: 'decor',  cost: 12000, lvl: 20, charm: 88, desc: 'It waves when nobody is looking.' },
    guitar:        { name: 'Unplugged Guitar', cat: 'decor',  cost: 460,  lvl: 6, charm: 13, desc: 'Strung with the good guts.' },
    lava_lamp:     { name: 'Larva Lamp',       cat: 'decor',  cost: 700,  lvl: 6, charm: 16, desc: 'Far out. And getting closer.' },
    pinata:        { name: 'Pin-yowch-a',      cat: 'decor',  cost: 560,  lvl: 6, charm: 14, desc: 'Full of candy. And some of Steve.' },
    altar:         { name: 'Day of the Undead Altar', cat: 'decor', cost: 850, lvl: 7, charm: 19, desc: 'For those who left, and those who came back.' },
    surfboard:     { name: 'Bitten Surfboard', cat: 'decor',  cost: 680,  lvl: 7, charm: 15, desc: 'One careless owner.' },
    sand_shark:    { name: 'Sand Shark',       cat: 'decor',  cost: 1050, lvl: 8, charm: 22, desc: 'You are going to need a bigger broom.' },
    film_light:    { name: 'Spotlight',        cat: 'decor',  cost: 2700, lvl: 11, charm: 40, desc: 'Ready for its close-up.' },
    golden_ghoul:  { name: 'Golden Ghoul Award', cat: 'decor', cost: 3100, lvl: 12, charm: 43, desc: 'Best Supporting Corpse.' },
    phone_booth:   { name: 'Change Booth',     cat: 'decor',  cost: 4700, lvl: 14, charm: 55, desc: 'Somebody went in as a clerk.' },
    power_suit:    { name: 'Power Suit',       cat: 'decor',  cost: 5600, lvl: 14, charm: 60, desc: 'With great power comes great dry cleaning.' },
    katana_rack:   { name: 'Ninja Weapons',    cat: 'decor',  cost: 5800, lvl: 15, charm: 61, desc: 'For slicing. Vegetables, officer.' },
    blossom_tree:  { name: 'Cherry Doom Tree', cat: 'decor',  cost: 6800, lvl: 16, charm: 66, desc: 'It drops a petal for every lost soul.' },
    // power tombstones: `uses` charges for raids, filled up again a day after the first one is spent
    tomb_str:      { name: 'Tombstone of Strength', cat: 'decor', brains: 15, lvl: 5, charm: 4, max: 1, boost: 'str', uses: 5, desc: 'In a raid: your team hits 50% harder for 5 seconds. 5 uses a day.' },
    tomb_hp:       { name: 'Tombstone of Health', cat: 'decor', brains: 15, lvl: 5, charm: 4, max: 1, boost: 'hp', uses: 5, desc: 'In a raid: heals one zombie completely. 5 uses a day.' },
    tomb_str2:     { name: 'Strength Tombstone II', cat: 'decor', brains: 35, lvl: 12, charm: 9, max: 1, boost: 'str', uses: 7, desc: 'Adds 7 more uses of Strength a day.' },
    tomb_hp2:      { name: 'Health Tombstone II', cat: 'decor', brains: 35, lvl: 12, charm: 9, max: 1, boost: 'hp', uses: 7, desc: 'Adds 7 more uses of Health a day.' },
    gargoyle:      { name: 'Gargoyle',         cat: 'decor',  brains: 12, lvl: 3, charm: 26, rare: true, desc: 'Rare raid loot.' },
    disco:         { name: 'Danse Macabre',    cat: 'decor',  brains: 18, lvl: 5, charm: 40, rare: true, desc: 'Rare raid loot. Dead or alive, dance.' },
    golden_brain:  { name: 'Golden Brain',     cat: 'decor',  brains: 40, lvl: 8, charm: 80, rare: true, desc: 'The ultimate flex.' },
    rocket_statue: { name: 'Rocket Trophy',    cat: 'decor',  brains: 50, lvl: 18, charm: 95, rare: true, desc: 'Rare raid loot from Rocket Burger.' },
    tiki_idol:     { name: 'Volcano Idol',     cat: 'decor',  brains: 60, lvl: 20, charm: 110, rare: true, desc: 'Rare raid loot from the Volcano Tiki Lounge.' },
    brain_jar:     { name: 'The Founder',      cat: 'decor',  brains: 100, lvl: 28, charm: 180, rare: true, desc: 'NutriCorp\'s boss, in a jar. Still gives orders.' }
  };
  const floors = {
    cracked: { name: 'Cracked Tile', cost: 0, charm: 0 }, checker: { name: 'Diner Checker', cost: 250, charm: 5 }, teal: { name: 'Teal Bathroom', cost: 450, charm: 9 },
    wood: { name: 'Coffin Planks', cost: 800, charm: 14 }, slime: { name: 'Slime Flow', cost: 1600, charm: 22 }, marble: { name: 'Mausoleum', cost: 3500, charm: 36 },
    tavern: { name: 'Sticky Parquet', cost: 2400, charm: 28 }, deck: { name: 'Haunted Deck', cost: 6000, charm: 46 }, station: { name: 'Dead Station', cost: 15000, charm: 66 },
    gulch: { name: 'Dry Gulch', cost: 3800, charm: 38 }, labfloor: { name: 'Lab Tile', cost: 9500, charm: 56 },
    petals: { name: 'Love Carpet', cost: 2000, charm: 25 }, patch: { name: 'Pumpkin Patch', cost: 2900, charm: 32 }, snowfloor: { name: 'Fresh Snow', cost: 4600, charm: 42 },
    flagstone: { name: 'Castle Flagstone', cost: 7600, charm: 51 }, brassfloor: { name: 'Brass Plate', cost: 12000, charm: 61 },
    shag: { name: 'Groovy Shag', cost: 1100, charm: 17 }, talavera: { name: 'Painted Tile', cost: 1300, charm: 19 }, sand: { name: 'Beach Sand', cost: 1900, charm: 24 },
    starwalk: { name: 'Walk of Shame', cost: 4800, charm: 43 }, comicfloor: { name: 'Comic Page', cost: 8200, charm: 53 }, tatami: { name: 'Tatami Mats', cost: 10500, charm: 58 }
  };
  const walls = {
    rundown: { name: 'Condemned', cost: 0, charm: 0 }, diner: { name: 'Retro Diner', cost: 250, charm: 5 }, purple: { name: 'Purple Haze', cost: 500, charm: 9 },
    brick: { name: 'Old Brick', cost: 900, charm: 14 }, crypt: { name: 'Crypt Stone', cost: 1800, charm: 22 }, gold: { name: 'Gilded Doom', cost: 4000, charm: 38 },
    snug: { name: 'Pub Snug', cost: 2700, charm: 30 }, hull: { name: 'Ghost Ship Hull', cost: 6500, charm: 48 }, airlock: { name: 'Orbit Panels', cost: 16000, charm: 68 },
    saloon: { name: 'Saloon Boards', cost: 4300, charm: 40 }, labwall: { name: 'Mad Lab Tile', cost: 10000, charm: 58 },
    hearts: { name: 'Broken Hearts', cost: 2300, charm: 27 }, webbed: { name: 'Haunted Paper', cost: 3200, charm: 34 }, giftwrap: { name: 'Candy Cane Cabin', cost: 4900, charm: 43 },
    keep: { name: 'Castle Keep', cost: 8000, charm: 53 }, boilerwall: { name: 'Boiler Room', cost: 12500, charm: 63 },
    groovy: { name: 'Groovy Waves', cost: 1200, charm: 17 }, adobe: { name: 'Fiesta Adobe', cost: 1500, charm: 19 }, shack: { name: 'Surf Shack', cost: 2000, charm: 24 },
    velvet: { name: 'Movie Curtain', cost: 5200, charm: 44 }, skyline: { name: 'Hero City', cost: 8600, charm: 54 }, shoji: { name: 'Paper Screens', cost: 11000, charm: 60 }
  };
  const windows = {
    boarded: { name: 'Boarded Up', cost: 0, charm: 0 }, gingham: { name: 'Diner Curtains', cost: 200, charm: 4 }, neon: { name: 'Neon Frames', cost: 500, charm: 9 },
    stained: { name: 'Stained Skull', cost: 1100, charm: 16 }, gothic: { name: 'Gothic Arch', cost: 2200, charm: 25 }, golden: { name: 'Gilded Glass', cost: 4500, charm: 40 },
    pubglass: { name: 'Pub Glass', cost: 2600, charm: 28 }, shutters: { name: 'Saloon Shutters', cost: 3900, charm: 36 }, porthole: { name: 'Cursed Porthole', cost: 6200, charm: 46 },
    labglass: { name: 'Lab Viewport', cost: 9800, charm: 57 }, starglass: { name: 'Star Window', cost: 15500, charm: 67 },
    loveglass: { name: 'Heart Window', cost: 2200, charm: 26 }, haunted: { name: 'Haunted Window', cost: 3000, charm: 32 }, frosted: { name: 'Frosted Pane', cost: 4700, charm: 41 },
    arrowslit: { name: 'Castle Arch', cost: 7800, charm: 52 }, gearglass: { name: 'Gear Window', cost: 12000, charm: 62 },
    beads: { name: 'Bead Curtain', cost: 1300, charm: 18 }, papel: { name: 'Paper Banners', cost: 1500, charm: 20 }, wave: { name: 'Shark View', cost: 2000, charm: 24 },
    marquee: { name: 'Marquee Lights', cost: 5000, charm: 42 }, signal: { name: 'Brain Signal', cost: 8400, charm: 53 }, moongate: { name: 'Moon Gate', cost: 10500, charm: 58 }
  };
  // things to hang on the walls. Buy a design once and hang it as often as you like, but its charm counts once. Never reuse a floor, wall or window name: they share S.owned
  const wallarts = {
    window: { name: 'Window', cost: 0, lvl: 1, charm: 0 }, chalk: { name: 'Menu Board', cost: 0, lvl: 1, charm: 0 }, lamp: { name: 'Brass Lamp', cost: 0, lvl: 1, charm: 0 }, poster: { name: 'Old Poster', cost: 0, lvl: 1, charm: 0 },
    art_clock: { name: 'Stopped Clock', cost: 120, lvl: 2, charm: 3 }, art_candles: { name: 'Candle Sconce', cost: 240, lvl: 3, charm: 4 }, art_neon: { name: 'Neon EAT Sign', cost: 420, lvl: 4, charm: 5 },
    art_moaner: { name: 'The Moaner Lisa', cost: 900, lvl: 6, charm: 7 }, art_beer: { name: 'Zombrew Sign', cost: 1200, lvl: 7, charm: 8 }, art_hearts: { name: 'Heart Garland', cost: 1500, lvl: 8, charm: 9 },
    art_shoe: { name: 'Unlucky Horseshoe', cost: 1900, lvl: 9, charm: 10 }, art_bats: { name: 'Bat Garland', cost: 2600, lvl: 11, charm: 12 }, art_wreath: { name: 'Dead Wreath', cost: 3100, lvl: 12, charm: 13 },
    art_wheel: { name: 'Haunted Helm', cost: 4300, lvl: 14, charm: 15 }, art_shield: { name: 'Sword and Shield', cost: 5600, lvl: 16, charm: 17 }, art_night: { name: 'Starry Fright', cost: 7000, lvl: 18, charm: 19 },
    art_table: { name: 'Table of Goo', cost: 8000, lvl: 19, charm: 20 }, art_gauges: { name: 'Pressure Gauges', cost: 10500, lvl: 21, charm: 22 }, art_king: { name: 'Portrait of a Skull', cost: 14000, lvl: 25, charm: 25 }, art_nebula: { name: 'Nebula Porthole', cost: 18000, lvl: 28, charm: 28 }
  };
  const expansions = [
    { w: 7, h: 7, cost: 0, lvl: 1 }, { w: 8, h: 8, cost: 400, lvl: 2 }, { w: 9, h: 9, cost: 1500, lvl: 4 }, { w: 10, h: 10, cost: 4500, lvl: 6 },
    { w: 12, h: 11, cost: 14000, lvl: 9 }, { w: 13, h: 13, cost: 40000, lvl: 12 }, { w: 15, h: 15, cost: 110000, lvl: 16 }
  ];
  // spd str en = base stats
  const classes = {
    shambler:  { name: 'Shambler',   color: '#7fc24a', perk: 'Dependable. No weaknesses, no dreams.' },
    runner:    { name: 'Runner',     color: '#c6dd3c', perk: 'Walks 25% faster.' },
    bruiser:   { name: 'Bruiser',    color: '#6f8f35', perk: '+35% power when raiding and guarding.' },
    embalmer:  { name: 'Embalmer',   color: '#8fd0d8', perk: 'Tires 40% slower.' },
    gutbuster: { name: 'Gutbuster',  color: '#e09a3e', perk: 'Cooks 50% faster.' },
    star:      { name: 'Dead Star',  color: '#c083f0', perk: 'Customers served pay 30% more.' },
    chef:      { name: 'Chef',       color: '#f3c89a', perk: 'You! Never tired, never hungry, never raids.' },
    // rare monsters, bought with Brains only. pow = raid power, hp and dmg = raid health and damage
    skeleton:  { name: 'Skeleton',   color: '#e8e2d0', rare: true, perk: 'Never gets hungry. No stomach, no snacks.' },
    witch:     { name: 'Witch',      color: '#7fae3f', rare: true, perk: 'Cooks twice as fast, in any job.' },
    werewolf:  { name: 'Werewolf',   color: '#9a7b5f', rare: true, pow: 1.4, dmg: 1.5, perk: 'Moves 50% faster and hits 50% harder in raids.' },
    pumpkin:   { name: 'Pumpkin Master', color: '#f08a2a', rare: true, perk: 'Customers served pay double.' },
    frank:     { name: 'Stitched Giant', color: '#7f9a86', rare: true, pow: 1.5, hp: 2.5, perk: 'Has 2.5 times the health in raids.' },
    wizard:    { name: 'Wizard',     color: '#5a78d8', rare: true, perk: 'Your food never spoils while the Wizard is home.' },
    dracula:   { name: 'Vampire Lord', color: '#c22f4a', rare: true, pow: 1.4, dmg: 1.2, leech: .35, perk: 'Never sleeps. Every bite in a raid heals him.' }
  };
  // one of each per restaurant. A player earns roughly 55 Brains by level 5, 220 by level 10 and 410 by level 16
  const monsters = {
    skeleton: { who: 'Rattles',       lvl: 5,  brains: 60,  st: [7, 5, 6] },
    witch:    { who: 'Hexabel',       lvl: 7,  brains: 90,  st: [6, 5, 7] },
    werewolf: { who: 'Fenwick',       lvl: 8,  brains: 120, st: [9, 9, 6] },
    pumpkin:  { who: 'Jack O. Grim',  lvl: 10, brains: 150, st: [8, 6, 8] },
    frank:    { who: 'Big Stitches',  lvl: 12, brains: 180, st: [4, 11, 11] },
    wizard:   { who: 'Moldwin',       lvl: 13, brains: 220, st: [7, 7, 10] },
    dracula:  { who: 'Count Dracula', lvl: 16, brains: 300, st: [11, 11, 11] }
  };
  const customers = {
    local:     { name: 'Local',       lvl: 1, w: 10, cls: 'shambler', st: [3, 3, 3], pay: 1,   pat: 1,   cost: 60 },
    granny:    { name: 'Granny',      many: 'Grannies', lvl: 1, w: 4,  cls: 'shambler', st: [1, 2, 6], pay: 1.1, pat: 1.5, cost: 60 },
    couch:     { name: 'Couch Potato', many: 'Couch Potatoes', lvl: 1, w: 3, cls: 'shambler', st: [3, 3, 2], pay: .9, pat: .95, cost: 50 },
    grandpa:   { name: 'Retiree',     lvl: 1, w: 3,  cls: 'shambler', st: [1, 2, 5], pay: 1.1, pat: 1.5, cost: 50 },
    jogger:    { name: 'Jogger',      lvl: 2, w: 5,  cls: 'runner',   st: [6, 2, 3], pay: 1,   pat: .8,  cost: 140 },
    hipster:   { name: 'Hipster',     lvl: 2, w: 5,  cls: 'shambler', st: [3, 2, 4], pay: 1.3, pat: .9,  cost: 110 },
    teen:      { name: 'Teenager',    lvl: 2, w: 3,  cls: 'runner',   st: [5, 3, 2], pay: .9,  pat: .85, cost: 120 },
    builder:   { name: 'Builder',     lvl: 3, w: 5,  cls: 'bruiser',  st: [2, 6, 4], pay: 1.3, pat: .9,  cost: 220 },
    goth:      { name: 'Goth',        lvl: 3, w: 4,  cls: 'embalmer', st: [3, 3, 5], pay: 1.1, pat: 1.3, cost: 200 },
    nerd:      { name: 'Nerd',        lvl: 3, w: 3,  cls: 'embalmer', st: [5, 1, 5], pay: 1.1, pat: 1.4, cost: 200 },
    nurse:     { name: 'Nurse',       lvl: 4, w: 4,  cls: 'embalmer', st: [4, 3, 6], pay: 1.2, pat: 1,   cost: 280 },
    bizman:    { name: 'Businessman', many: 'Businessmen', lvl: 4, w: 3, cls: 'shambler', st: [3, 3, 5], pay: 1.3, pat: 1.1, cost: 220 },
    detective: { name: 'Detective',   lvl: 4, w: 1.5, cls: 'embalmer', st: [4, 4, 7], pay: 1.7, pat: 1.4, cost: 450, repx: 2 },
    inspector: { name: 'Inspector',   lvl: 5, w: 2,  cls: 'shambler', st: [4, 4, 4], pay: 1.5, pat: .7,  cost: 400, repx: 4 },
    bizwoman:  { name: 'Businesswoman', many: 'Businesswomen', lvl: 5, w: 3, cls: 'shambler', st: [4, 3, 5], pay: 1.3, pat: 1.1, cost: 260 },
    teacher:   { name: 'Teacher',     lvl: 5, w: 3,  cls: 'embalmer', st: [3, 3, 6], pay: 1.1, pat: 1.1, cost: 260 },
    chef:      { name: 'Rival Chef',  lvl: 6, w: 3,  cls: 'gutbuster',st: [4, 4, 5], pay: 1.5, pat: .9,  cost: 600 },
    punk:      { name: 'Punk',        lvl: 6, w: 3,  cls: 'runner',   st: [6, 4, 3], pay: .9,  pat: .8,  cost: 380 },
    pirate:    { name: 'Pirate',      lvl: 6, w: 1.5, cls: 'bruiser', st: [4, 6, 5], pay: 2,   pat: .9,  cost: 750, repx: 2 },
    yoga:      { name: 'Yoga Instructor', lvl: 7, w: 3, cls: 'embalmer', st: [4, 4, 7], pay: 1, pat: 1,  cost: 480 },
    cop:       { name: 'Cop',         lvl: 7, w: 3,  cls: 'bruiser',  st: [4, 5, 5], pay: 1,   pat: 1.35, cost: 550 },
    scientist: { name: 'Mad Scientist', lvl: 7, w: 1.5, cls: 'gutbuster', st: [6, 2, 7], pay: 1.9, pat: 1.1, cost: 850, repx: 2 },
    celeb:     { name: 'Celebrity',   many: 'Celebrities', lvl: 8, w: 2,  cls: 'star',     st: [6, 4, 4], pay: 3,   pat: .7,  cost: 1500, repx: 3 },
    boxer:     { name: 'Boxer',       lvl: 8, w: 3,  cls: 'bruiser',  st: [5, 6, 3], pay: .9,  pat: .75, cost: 800 },
    clown:     { name: 'Clown',       lvl: 8, w: 2,  cls: 'gutbuster',st: [5, 4, 5], pay: 1.7, pat: 1,   cost: 800 },
    firefighter: { name: 'Firefighter', lvl: 9, w: 3, cls: 'bruiser', st: [5, 6, 4], pay: 1.1, pat: .85, cost: 900 },
    magician:  { name: 'Magician',    lvl: 9, w: 1.5, cls: 'star',    st: [6, 3, 7], pay: 2.2, pat: 1.1, cost: 1500, repx: 2 },
    diva:      { name: 'Supermodel',  lvl: 10, w: 2, cls: 'runner',   st: [8, 3, 4], pay: 2,   pat: .8,  cost: 1200, repx: 2 },
    lucha:     { name: 'Masked Wrestler', lvl: 10, w: 1.5, cls: 'bruiser', st: [6, 8, 4], pay: 1.6, pat: .9, cost: 1600, repx: 2 },
    rocker:    { name: 'Rocker',      lvl: 11, w: 2, cls: 'star',     st: [6, 4, 6], pay: 1.7, pat: .9,  cost: 1600, repx: 2 },
    viking:    { name: 'Viking',      lvl: 11, w: 1.5, cls: 'bruiser', st: [4, 8, 7], pay: 1.6, pat: .9, cost: 1800, repx: 2 },
    ceo:       { name: 'CEO',         lvl: 12, w: 2, cls: 'shambler', st: [4, 3, 8], pay: 2.4, pat: 1.1, cost: 1300, repx: 2 },
    football:  { name: 'Football Player', lvl: 13, w: 3, cls: 'bruiser', st: [7, 7, 3], pay: .9, pat: .75, cost: 1700 },
    commando:  { name: 'Commando',    lvl: 13, w: 1.5, cls: 'bruiser', st: [6, 7, 7], pay: 1.5, pat: 1.3, cost: 2200, repx: 2 },
    sumo:      { name: 'Sumo Wrestler', lvl: 14, w: 2, cls: 'gutbuster', st: [3, 9, 6], pay: 1, pat: 1.4, cost: 1900 },
    stunt:     { name: 'Rocket Rider', lvl: 15, w: 1.5, cls: 'runner', st: [9, 5, 6], pay: 2,  pat: .9,  cost: 2400, repx: 2 }
  };
  // zombies learn by working. need: experience in total for a level. energy: how much more a zombie can take for each level, in percent
  const growth = { max: 10, need: l => 15 * (l - 1) * (l - 1), energy: 3, serve: 1, clean: 1, cook: 4, raid: 8, win: 8, bite: 2 };
  // leave the rivals alone for `after` seconds of play and one of them takes `share` of your customers, until you win a raid there or `stay` seconds pass
  const poach = { lvl: 4, after: 1200, stay: 900, share: .25 };
  // a cash machine is full after this many payments. While the game is closed it fills at `away` of the speed
  const till = { ticks: 45, away: .25 };
  const locker = { size: 6 };
  // who the player can be. def: how well they guard the cafe when a friend raids it. cls: the kind of zombie, none for people. seed: always the same face
  const chefLvl = 3; // the player gets a chef from this level on
  const chefPay = .7; // what customers served by the chef pay. Keeps earnings where they were before there was a chef
  const chefs = {
    home: { name: 'Home Cook', type: 'local', lvl: 1, def: 6, seed: .35 }, head: { name: 'Head Chef', type: 'chef', lvl: 1, def: 6, seed: .55 }, nana: { name: 'Nana', type: 'granny', lvl: 1, def: 6, seed: .4 }, hip: { name: 'Barista', type: 'hipster', lvl: 1, def: 6, seed: .2 },
    goth: { name: 'Night Cook', type: 'goth', lvl: 3, def: 8, seed: .4 }, punk: { name: 'Pan Punk', type: 'punk', lvl: 6, def: 10, seed: .6 }, pirate: { name: 'Galley Cook', type: 'pirate', lvl: 9, def: 12, seed: .7 }, star: { name: 'TV Chef', type: 'celeb', lvl: 12, def: 12, seed: .3 },
    zhome: { name: 'Rotten Cook', type: 'local', cls: 'shambler', lvl: 2, def: 12, seed: .6 }, zchef: { name: 'Grave Gourmet', type: 'chef', cls: 'gutbuster', lvl: 5, def: 20, seed: .7 }, zbuild: { name: 'Mason of Meat', type: 'builder', cls: 'bruiser', lvl: 8, def: 30, seed: .5 },
    zfire: { name: 'Flame Grilled', type: 'firefighter', cls: 'bruiser', lvl: 12, def: 42, seed: .6 }, zlucha: { name: 'El Carnicero', type: 'lucha', cls: 'bruiser', lvl: 16, def: 54, seed: .5 }, zviking: { name: 'Beard of Doom', type: 'viking', cls: 'bruiser', lvl: 20, def: 66, seed: .6 }
  };
  const names = ['Mortimer','Gladys','Rotley','Bess','Fester','Doris','Igor','Moldred','Stan','Wilma','Clot','Pustina','Gus','Agnes','Rigor','Hazel','Boyd','Ghoulia','Earl','Maude','Gorey','Phlegm','Lurch','Bridget','Decayla','Norm','Zelda','Hank','Coffina','Creaky','Dreadrick','Ada','Limpy','Marrow','Tibia','Skully','Barnaby','Crispin','Ooze','Petra','Mildew','Otis','Fern','Scabby Abby','Tomb','Urna','Vince','Wanda','Dug','Annie Mated'];
  const roles = {
    auto:  { name: 'All-Rounder', icon: 'role_auto',  desc: 'Does a bit of everything, 20% slower. Leaves the stove if nobody else can serve or clean.' },
    cook:  { name: 'Cook',        icon: 'role_cook',  desc: 'Stays at one stove until the food is done, then plates it. Cooks 40% faster.' },
    serve: { name: 'Server',      icon: 'role_serve', desc: 'Carries food to hungry customers.' },
    clean: { name: 'Cleaner',     icon: 'role_clean', desc: 'Clears plates, spills and spoiled food.' },
    guard: { name: 'Guard',       icon: 'role_guard', desc: 'Stops hunters, thieves and raging zombies.' },
    rest:  { name: 'Resting',     icon: 'role_rest',  desc: 'Off the clock, recovering energy.' }
  };
  const rivals = [
    { id: 'sunny',  name: "Sunny's Pancake House", lvl: 2,  def: 16,  cash: [90, 160],   xp: 25,  cd: 120, rec: 25, ingr: ['ghost_pepper'], rare: 'gargoyle', rareP: .06, desc: 'Cheerful. Defenceless. Delicious.' },
    { id: 'bbq',    name: "Big Bubba's BBQ",       lvl: 4,  def: 34,  cash: [180, 300],   xp: 60,  cd: 180, rec: 35, ingr: ['ghost_pepper', 'grave_truffle'], rare: 'gargoyle', rareP: .1, desc: 'They have tongs and are not afraid to use them.' },
    { id: 'sushi',  name: 'Sushi Samurai',         lvl: 6,  def: 58,  cash: [340, 540],  xp: 120, cd: 240, rec: 45, ingr: ['grave_truffle', 'moon_salt'], rare: 'disco', rareP: .1, desc: 'Very sharp knives. Very sharp staff.' },
    { id: 'french', name: 'Chez Snoot',            lvl: 8,  def: 88,  cash: [560, 880], xp: 200, cd: 300, rec: 55, ingr: ['grave_truffle', 'grave_truffle'], rare: 'disco', rareP: .14, desc: 'The waiters wound with words.' },
    { id: 'crab',   name: "Cap'n Crabby's",        lvl: 11, def: 130, cash: [950, 1500], xp: 340, cd: 360, rec: 65, ingr: ['moon_salt', 'ghost_pepper'], rare: 'golden_brain', rareP: .08, desc: 'Guarded by one enormous crab.' },
    { id: 'gold',   name: 'The Golden Fork',       lvl: 14, def: 190, cash: [1900, 3000], xp: 700, cd: 480, rec: 80, ingr: ['moon_salt', 'moon_salt', 'grave_truffle'], rare: 'golden_brain', rareP: .2, desc: 'Three stars. Zero survivors, ideally.' },
    // Gravesend, the second page of the map
    { id: 'pizza',  city: true, name: "Papa Crustoni's",    lvl: 16, def: 235, cash: [2500, 3900],  xp: 900,  cd: 540, rec: 85,  ingr: ['ghost_pepper', 'grave_truffle', 'moon_salt'], rare: 'disco', rareP: .2, desc: 'A family business. A very large, very angry family.' },
    { id: 'rocket', city: true, name: 'Rocket Burger',      lvl: 18, def: 275, cash: [3100, 4800],  xp: 1150, cd: 600, rec: 90,  ingr: ['moon_salt', 'moon_salt', 'ghost_pepper'], rare: 'rocket_statue', rareP: .1, desc: 'Fast food. Faster staff. They are on roller skates.' },
    { id: 'tiki',   city: true, name: 'Volcano Tiki Lounge', lvl: 20, def: 320, cash: [3800, 5900],  xp: 1450, cd: 660, rec: 95,  ingr: ['ghost_pepper', 'ghost_pepper', 'ghost_pepper'], rare: 'tiki_idol', rareP: .1, desc: 'Tiny umbrellas. Enormous bouncers.' },
    { id: 'circus', city: true, name: 'Bigtop Buffet',      lvl: 23, def: 370, cash: [4900, 7500],  xp: 1900, cd: 720, rec: 100, ingr: ['grave_truffle', 'grave_truffle', 'moon_salt'], rare: 'golden_brain', rareP: .15, desc: 'All you can eat, if the clowns let you leave.' },
    { id: 'cloud',  city: true, name: 'Cloud Nine',         lvl: 26, def: 430, cash: [6200, 9500],  xp: 2500, cd: 780, rec: 110, ingr: ['moon_salt', 'moon_salt', 'grave_truffle'], rare: 'golden_brain', rareP: .25, desc: 'Ninety floors up. The view is to die for.' },
    { id: 'corp',   city: true, name: 'NutriCorp Cafeteria', lvl: 30, def: 500, cash: [8500, 13000], xp: 3400, cd: 900, rec: 120, ingr: ['ghost_pepper', 'grave_truffle', 'moon_salt', 'moon_salt'], rare: 'brain_jar', rareP: .12, desc: 'They invented brain-free brains. This one is personal.' }
  ];
  const perks = {
    flyers:  { name: 'Creepy Flyers',   icon: 'chart',     max: 6, cost: 150, mult: 2.1, desc: 'Customers arrive 12% faster per level.' },
    sauce:   { name: 'Secret Sauce',    icon: 'brainburger', max: 6, cost: 220, mult: 2.2, desc: 'All food sells for 8% more per level.' },
    knives:  { name: 'Sharper Cleavers',icon: 'role_cook', max: 5, cost: 260, mult: 2.2, desc: 'Food cooks 10% faster per level.' },
    portions:{ name: 'Bigger Buckets',  icon: 'drumstick', max: 5, cost: 300, mult: 2.3, desc: '+10% servings per level.' },
    bunks:   { name: 'Staff Bunks',     icon: 'staff',     max: 5, cost: 350, mult: 2.4, desc: '+1 zombie employee slot per level.' }
  };
  const premium = {
    energy:  { name: 'Lightning Rod', icon: 'bolt',      brains: 3,  desc: 'Wake, feed and fully re-energise every zombie.' },
    rush:    { name: 'Rush Hour',     icon: 'speed3',    brains: 4,  desc: 'Triple customers for 60 seconds.' },
    instant: { name: 'Hellfire',      icon: 'stove',     brains: 2,  desc: 'Finish every stove right now. Slow dishes jump ahead 30 minutes.' },
    cash_s:  { name: 'Grave Robbery', icon: 'cash',      brains: 5,  desc: 'Cash, scaled to your level.' },
    crate:   { name: 'Coffin Crate',  icon: 'gift',      brains: 10, desc: 'Random ingredients, decor and cash.' }
  };
  const s = (k) => (S) => S.stats[k] || 0;
  const count = (f) => (S) => S.items.filter(i => f(furniture[i.type], i)).length;
  // reviews: from this level, four jobs at a time. A finished set is a bonus star, which brings more customers for a while.
  // hours: how much time the first, second and later stars add. cap: the most time that can be saved up
  const review = {
    lvl: 6, size: 4, max: 3, hours: [48, 36, 24], cap: 168, bribe: 2, more: .1,
    tasks: {
      raid:  { icon: 'role_guard', stat: 'raidsWon', n: l => l < 12 ? 1 : 2, t: n => n > 1 ? `Win ${n} raids` : 'Win a raid' },
      serve: { icon: 'role_serve', stat: 'served', n: l => 30 + 5 * l, t: n => `Serve ${n} customers` },
      cook:  { icon: 'stove', stat: 'cooked', n: l => 6 + Math.floor(l / 2), t: n => `Cook ${n} dishes` },
      spend: { icon: 'build', stat: 'spent', n: l => Math.round(60 * Math.pow(l, 1.6) / 50) * 50, t: n => `Spend $${n.toLocaleString('en-US')} on your café` },
      tips:  { icon: 'staff', stat: 'visits', n: () => 1, t: () => 'Collect tips from a friend', open: S => S.online && S.friends.length > 0 },
      crave: { icon: 'heart', stat: 'cravings', n: l => 10 + 2 * l, t: n => `Satisfy ${n} cravings` },
      clean: { icon: 'role_clean', stat: 'cleaned', n: l => 15 + 2 * l, t: n => `Clean up ${n} messes` },
      cater: { icon: 'recipes', stat: 'catered', n: () => 1, t: () => 'Finish a catering job' },
      train: { icon: 'muscle', stat: 'trained', n: () => 2, t: n => `Train zombies ${n} times` }
    },
    who: ['Ghoulden Ramsay', 'The Rotwood Gazette', 'Mildred Mould', 'Food & Tomb Magazine', 'Baron von Belch', 'Yelp From Beyond'],
    notes: ['"I lost an arm and a leg. Worth it."', '"The soup looked back at me. Lovely eyes."', '"Service was slow, but so was my pulse."', '"I came for lunch and stayed for eternity."', '"To die for. I did."', '"My waiter dropped an ear. He let me keep it."']
  };
  // every day: cook this many dishes for a bonus. Playing `days` days in a row pays Brains, then the count starts over
  const daily = { cook: 5, cash: l => 30 + 15 * l, xp: l => 5 + 2 * l, days: 10, brains: 5 };
  // matching furniture. The whole set in the room gives extra charm
  const sets = [
    { id: 'diner', name: 'Greasy Diner',   charm: 10, items: { table_diner: 2, chair_diner: 4, counter_steel: 1, jukebox: 1, gumball: 1 } },
    { id: 'crypt', name: 'Family Crypt',   charm: 16, items: { table_tomb: 2, chair_bone: 4, coffin: 1, candles: 2, lamp_lantern: 1, skeleton: 1 } },
    { id: 'witch', name: 'Witch Kitchen',  charm: 14, items: { stove_cauldron: 1, candles: 1, rug_web: 1, plant_flytrap: 1 } },
    { id: 'hippie', name: 'Summer of Lunch', charm: 18, items: { table_hippie: 2, chair_hippie: 4, counter_hippie: 1, guitar: 1, lava_lamp: 1 } },
    { id: 'fiesta', name: 'Fiesta of the Undead', charm: 20, items: { table_fiesta: 2, chair_fiesta: 4, counter_fiesta: 1, pinata: 1, altar: 1 } },
    { id: 'beach', name: 'Dead Man\'s Beach', charm: 23, items: { table_beach: 2, chair_beach: 4, counter_beach: 1, surfboard: 1, sand_shark: 1 } },
    { id: 'pub',   name: 'The Rotten Pint', charm: 22, items: { table_pub: 2, chair_pub: 4, counter_pub: 1, dartboard: 1, bar_cabinet: 1 } },
    { id: 'love', name: 'Love at First Bite', charm: 24, items: { table_love: 2, chair_love: 4, counter_love: 1, heart_lamp: 1, cupid: 1 } },
    { id: 'toxic', name: 'Toxic Lounge',   charm: 26, items: { table_neon: 2, barrel_toxic: 2, tv: 1, arcade: 1, aquarium: 1 } },
    { id: 'west',  name: 'Dead Man\'s Gulch', charm: 32, items: { table_west: 2, chair_west: 4, counter_west: 1, cactus_grave: 1, steer_skull: 1 } },
    { id: 'spook', name: 'Halloween Haunt', charm: 36, items: { table_spook: 2, chair_spook: 4, counter_spook: 1, jack_pile: 1, scarecrow: 1 } },
    { id: 'xmas', name: 'Creepmas Eve', charm: 42, items: { table_xmas: 2, chair_xmas: 4, counter_xmas: 1, xmas_tree: 1, snowman: 1 } },
    { id: 'movie', name: 'Horror-wood', charm: 45, items: { table_movie: 2, chair_movie: 4, counter_movie: 1, film_light: 1, golden_ghoul: 1 } },
    { id: 'pirate', name: 'Ghost Ship',    charm: 50, items: { table_pirate: 2, chair_pirate: 4, counter_pirate: 1, parrot_bones: 1, treasure_chest: 1, cannon: 1 } },
    { id: 'castle', name: 'Castle Gravestone', charm: 57, items: { table_castle: 2, chair_castle: 4, counter_castle: 1, knight_armor: 1, sword_stone: 1 } },
    { id: 'hero', name: 'League of Leftovers', charm: 60, items: { table_hero: 2, chair_hero: 4, counter_hero: 1, phone_booth: 1, power_suit: 1 } },
    { id: 'dojo', name: 'Way of the Fist-Full', charm: 67, items: { table_dojo: 2, chair_dojo: 4, counter_dojo: 1, katana_rack: 1, blossom_tree: 1 } },
    { id: 'lab',   name: 'Mad Lab',         charm: 64, items: { table_lab: 2, chair_lab: 4, counter_lab: 1, tesla_coil: 1, brain_vat: 1 } },
    { id: 'steam', name: 'Rust & Steam', charm: 72, items: { table_steam: 2, chair_steam: 4, counter_steam: 1, phonograph: 1, steam_engine: 1 } },
    { id: 'royal', name: 'Royal Mausoleum', charm: 40, items: { chair_throne: 4, counter_marble: 2, statue_angel: 2, fountain_slime: 1 } },
    { id: 'space', name: 'Dead Orbit',     charm: 80, items: { table_space: 2, chair_space: 4, counter_space: 1, planet_globe: 1, alien_tube: 1 } }
  ];
  const goals = [
    { t: 'Cook 2 dishes',              n: 2,   v: s('cooked'),  cash: 60 },
    { t: 'Serve 6 customers',          n: 6,   v: s('served'),  cash: 80, xp: 10 },
    { t: 'Own 3 tables',               n: 3,   v: count(d => d.cat === 'table'), cash: 75, xp: 10 },
    { t: 'Infect a customer',          n: 1,   v: s('infected'), brains: 2, xp: 15 },
    { t: 'Own 4 chairs',               n: 4,   v: count(d => d.cat === 'chair'), cash: 100 },
    { t: 'Give a zombie a job',        n: 1,   v: s('assigned'), cash: 80 },
    { t: 'Place 2 decorations',        n: 2,   v: count(d => d.cat === 'decor'), cash: 100, xp: 15 },
    { t: 'Clean up 10 messes',         n: 10,  v: s('cleaned'), cash: 100, xp: 10 },
    { t: 'Own 2 stoves',               n: 2,   v: count(d => d.cat === 'stove'), brains: 2, xp: 20 },
    { t: 'Expand the restaurant',      n: 1,   v: S => S.exp, brains: 3, xp: 30 },
    { t: 'Train a zombie',             n: 1,   v: s('trained'), cash: 150 },
    { t: 'Win a raid',                 n: 1,   v: s('raidsWon'), brains: 3, xp: 40 },
    { t: 'Reach 3 stars',              n: 60,  v: S => Math.floor(S.rep), cash: 300, xp: 30 },
    { t: 'Serve 60 customers',         n: 60,  v: s('served'),  brains: 3, xp: 40 },
    { t: 'Buy a shop upgrade',         n: 1,   v: S => Object.values(S.perks).reduce((a, b) => a + b, 0), cash: 250 },
    { t: 'Employ 4 zombies',           n: 4,   v: S => S.staff.length, brains: 3 },
    { t: 'Earn $5,000 in total',       n: 5000,v: s('earned'),  brains: 4, xp: 60 },
    { t: 'Own 8 tables',               n: 8,   v: count(d => d.cat === 'table'), cash: 600, xp: 60 },
    { t: 'Reach level 8',              n: 8,   v: S => S.level, brains: 5 },
    { t: 'Win 8 raids',                n: 8,   v: s('raidsWon'), brains: 6, xp: 150 },
    { t: 'Serve 400 customers',        n: 400, v: s('served'),  brains: 8, xp: 300 },
    { t: 'Earn $50,000 in total',      n: 50000, v: s('earned'), brains: 12, xp: 600 },
    { t: 'Win a raid in Gravesend',    n: 1,   v: S => rivals.filter(r => r.city && (S.rivals[r.id] || {}).wins).length, brains: 10, xp: 900 },
    { t: 'Reach level 20',             n: 20,  v: S => S.level, brains: 12 },
    { t: 'Beat every rival in Gravesend', n: 6, v: S => rivals.filter(r => r.city && (S.rivals[r.id] || {}).wins).length, brains: 40, xp: 5000 }
  ];
  const achievements = [
    { id: 'served',   name: 'Bone Appetit',      icon: 'role_serve', d: 'Serve customers',        tiers: [10, 100, 500, 2500], v: s('served') },
    { id: 'cooked',   name: 'Hell\'s Kitchen',   icon: 'stove',      d: 'Cook dishes',            tiers: [5, 30, 120, 500],    v: s('cooked') },
    { id: 'infected', name: 'Going Viral',       icon: 'bite',       d: 'Infect customers',       tiers: [1, 4, 10, 25],       v: s('infected') },
    { id: 'earned',   name: 'Dead Presidents',   icon: 'cash',       d: 'Earn cash',              tiers: [1000, 10000, 100000, 1e6], v: s('earned') },
    { id: 'cleaned',  name: 'Filthy Habits',     icon: 'broom',      d: 'Clean up messes',        tiers: [15, 100, 500, 2000], v: s('cleaned') },
    { id: 'raids',    name: 'Food Fighter',      icon: 'role_guard', d: 'Win raids',              tiers: [1, 5, 20, 75, 200],  v: s('raidsWon') },
    { id: 'level',    name: 'Over the Hill',     icon: 'xp',         d: 'Reach a level',          tiers: [3, 7, 12, 20, 30],       v: S => S.level },
    { id: 'charm',    name: 'Interior Decorator',icon: 'couch',      d: 'Reach a charm score',    tiers: [15, 60, 160, 400],   v: S => DH.Game ? DH.Game.charm() : 0 },
    { id: 'craving',  name: 'Mind Reader',       icon: 'heart',      d: 'Satisfy cravings',       tiers: [5, 40, 200, 800],    v: s('cravings') },
    { id: 'hunters',  name: 'Hunted the Hunter', icon: 'skull',      d: 'Defeat zombie hunters',  tiers: [1, 5, 20, 60],       v: s('hunters') },
    { id: 'trained',  name: 'Dead Lifts',        icon: 'muscle',     d: 'Train zombies',          tiers: [1, 10, 40, 120],     v: s('trained') },
    { id: 'caught',   name: 'Dine and Die',      icon: 'warning',    d: 'Catch runaway diners',   tiers: [1, 8, 30, 100],      v: s('caught') },
    { id: 'mastered', name: 'Master Chef',       icon: 'recipes',    d: 'Master recipes',         tiers: [1, 5, 12],           v: S => Object.values(S.made || {}).filter(n => n >= mastery[2]).length },
    { id: 'catered',  name: 'Meals on Hearses',  icon: 'gift',       d: 'Finish catering jobs',   tiers: [1, 5, 20, 50],       v: s('catered') },
    { id: 'favours',  name: 'Good Neighbour',    icon: 'staff',      d: 'Cook for friends',       tiers: [1, 5, 20],           v: s('favours') }
  ];
  // at normal speed, a player who keeps building takes about 30 minutes to level 5, 3 hours to level 10 and 10 hours to level 16. G.load converts saves made with the old, faster curve
  const xpNeed = (l) => Math.round((30 + 75 * (l - 1) + 50 * Math.pow(l - 1, 2.5)) / 10) * 10;
  return { recipes, versions, learnEarly, mastery, books, bookPay, catering, favour, ingredients, furniture, floors, walls, windows, wallarts, expansions, classes, monsters, growth, poach, till, locker, chefLvl, chefPay, chefs, customers, names, roles, rivals, perks, premium, review, daily, sets, goals, achievements, xpNeed };
})();
