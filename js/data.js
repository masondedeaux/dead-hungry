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
    // themed dishes, one pair for each of the Pub, Pirate and Space sets
    bangers_gnash:   { name: 'Bangers & Gnash',     lvl: 7,  cost: 235,  time: 70,  serv: 32, price: 19, xp: 52,  spoil: 130, desc: 'The sausages bite back.' },
    fish_hips:       { name: 'Fish & Hips',         lvl: 9,  cost: 330,  time: 90,  serv: 38, price: 23, xp: 78,  spoil: 150, desc: 'Battered. The fish is fine.' },
    kraken_rings:    { name: 'Kraken Rings',        lvl: 11, cost: 480,  time: 125, serv: 45, price: 27, xp: 115, spoil: 180, desc: 'Still holding on to the plate.' },
    scurvy_pie:      { name: 'Scurvy Dog Pie',      lvl: 15, cost: 1020, time: 250, serv: 72, price: 35, xp: 260, spoil: 320, desc: 'Contains one lime. For health.' },
    meteor_balls:    { name: 'Meteor Meatballs',    lvl: 20, cost: 1700, time: 340, serv: 92, price: 44, xp: 420, spoil: 400, desc: 'Best eaten before they land.' },
    abduction_nachos: { name: 'Abduction Nachos',   lvl: 26, cost: 2800, time: 370, serv: 105, price: 59, xp: 640, spoil: 400, desc: 'The cheese comes down in a beam of light.' },
    // slow dishes: they simmer without a cook, on real time, also while the game is closed. `slow` is how many batches one counts for in stars, `keep` the seconds it stays fresh on a counter
    swamp_stew:      { name: 'Slow Swamp Stew',     lvl: 5,  cost: 380,  time: 1800,  serv: 80,  price: 13, xp: 100,  spoil: 7200, slow: 2,  keep: 3600, desc: 'Ready in half an hour. The frog says sooner.' },
    crypt_brisket:   { name: 'Crypt Brisket',       lvl: 9,  cost: 1000, time: 7200,  serv: 130, price: 20, xp: 220,  spoil: 7200, slow: 3,  keep: 3600, desc: 'Two hours in the smoke, two hundred years in the ground.' },
    midnight_pudding: { name: 'Overnight Ooze Pudding', lvl: 13, cost: 2100, time: 28800, serv: 200, price: 26, xp: 450, spoil: 7200, slow: 5, keep: 3600, desc: 'Put it on before bed. It will still be moving.' },
    mummy_ham:       { name: 'Day-Dead Ham',        lvl: 17, cost: 4300, time: 86400, serv: 320, price: 34, xp: 1200, spoil: 7200, slow: 10, keep: 3600, desc: 'Wrapped for a whole day. Unwrapped by nobody.' }
  };
  // dish versions: every number multiplies the plain dish. `eat` is how long customers sit over it. `open` reads the save, so nothing extra is stored
  const versions = {
    quick: { name: 'Quick', time: .75, cost: 1.25, serv: 1, price: 1,    xp: .8,  eat: 1,  color: '#8fe0ff', desc: 'Ready 25% sooner, costs a bit more.',             how: 'Reach level 5',                                   open: S => S.level >= 5 },
    bulk:  { name: 'Bulk',  time: 1.6, cost: 2,    serv: 2, price: 1,    xp: 1.6, eat: 1,  color: '#c8ff6a', desc: 'Twice the food for twice the cost. Takes longer.', how: 'Reach level 8',                                   open: S => S.level >= 8 },
    spicy: { name: 'Spicy', time: 1,   cost: 1.2,  serv: 1, price: 1.1,  xp: 1,   eat: .6, color: '#ff9a62', desc: 'Sells for 10% more, and customers eat faster.',    how: 'Win 3 raids',                                     open: S => (S.stats.raidsWon || 0) >= 3 },
    fancy: { name: 'Fancy', time: 1.25, cost: 1.6, serv: 1, price: 1.35, xp: 1.2, eat: 1,  color: '#ffe27a', desc: 'Sells for 35% more. Costs more and takes longer.', how: 'Win 10 raids, or collect 3 tips by visiting friends', open: S => (S.stats.raidsWon || 0) >= 10 || (S.stats.visits || 0) >= 3 }
  };
  // stolen dishes can teach their recipe this many levels before it unlocks. Higher values let raids skip the levelling
  const learnEarly = 3;
  // recipe mastery: batches cooked for each star. Every star adds 5% to the price, and always at least $1
  const mastery = [10, 30, 75];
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
    table_pub:     { name: 'Pub Table',        cat: 'table',  cost: 700,  lvl: 7, charm: 5, tip: .24, desc: 'Sticky since 1743. +24% pay.' },
    table_pirate:  { name: 'Captain\'s Table', cat: 'table',  cost: 2800, lvl: 12, charm: 10, tip: .38, desc: 'The map on it is wrong. +38% pay.' },
    table_space:   { name: 'Hover Table',      cat: 'table',  cost: 9500, lvl: 19, charm: 16, tip: .46, desc: 'No legs. No refunds. +46% pay.' },
    chair_crate:   { name: 'Crate Chair',      cat: 'chair',  cost: 25,   lvl: 1, charm: 0, desc: 'Point it at a table.' },
    chair_diner:   { name: 'Diner Chair',      cat: 'chair',  cost: 90,   lvl: 2, charm: 1, pat: .12, desc: 'Comfy vinyl. +12% patience.' },
    chair_bone:    { name: 'Bone Chair',       cat: 'chair',  cost: 280,  lvl: 5, charm: 3, pat: .25, desc: 'Good back support. +25% patience.' },
    chair_throne:  { name: 'Crypt Throne',     cat: 'chair',  cost: 850,  lvl: 9, charm: 6, pat: .45, desc: '+45% patience.' },
    chair_pub:     { name: 'Pub Stool',        cat: 'chair',  cost: 480,  lvl: 7, charm: 4, pat: .32, desc: 'Wobbles so you do not have to. +32% patience.' },
    chair_pirate:  { name: 'Shipwreck Chair',  cat: 'chair',  cost: 1900, lvl: 12, charm: 8, pat: .5, desc: 'Went down with the ship. +50% patience.' },
    chair_space:   { name: 'Launch Seat',      cat: 'chair',  cost: 6500, lvl: 19, charm: 12, pat: .56, desc: 'Please stay seated. +56% patience.' },
    stove_rusty:   { name: 'Rusty Stove',      cat: 'stove',  cost: 180,  lvl: 1, charm: 0, speed: 1,   desc: 'It works. Mostly.' },
    stove_gas:     { name: 'Gas Range',        cat: 'stove',  cost: 550,  lvl: 4, charm: 1, speed: 1.3, desc: 'Cooks 30% faster.' },
    stove_cauldron:{ name: 'Witch Cauldron',   cat: 'stove',  cost: 1500, lvl: 7, charm: 4, speed: 1.6, bonus: .15, desc: '60% faster, +15% servings.' },
    stove_inferno: { name: 'Inferno Oven',     cat: 'stove',  cost: 4200, lvl: 11,charm: 5, speed: 2.1, bonus: .25, desc: '110% faster, +25% servings.' },
    counter_wood:  { name: 'Wood Counter',     cat: 'counter',cost: 70,   lvl: 1, charm: 0, fresh: 1,   desc: 'Holds one dish.' },
    counter_steel: { name: 'Steel Counter',    cat: 'counter',cost: 260,  lvl: 3, charm: 1, fresh: 1.5, desc: 'Food stays fresh 50% longer.' },
    counter_marble:{ name: 'Mausoleum Marble', cat: 'counter',cost: 900,  lvl: 8, charm: 4, fresh: 2.2, desc: 'Food stays fresh 120% longer.' },
    counter_pub:   { name: 'Bar Counter',      cat: 'counter',cost: 620,  lvl: 7, charm: 3, fresh: 1.8, desc: 'Food stays fresh 80% longer.' },
    counter_pirate:{ name: 'Cargo Counter',    cat: 'counter',cost: 2600, lvl: 13, charm: 7, fresh: 2.4, desc: 'Food stays fresh 140% longer.' },
    counter_space: { name: 'Cryo Counter',     cat: 'counter',cost: 8000, lvl: 20, charm: 12, fresh: 2.7, desc: 'Food stays fresh 170% longer.' },
    sink:          { name: 'Slop Sink',        cat: 'appliance', cost: 220, lvl: 2, charm: 1, max: 3, desc: 'All cleaning 25% faster.' },
    coffin:        { name: 'Nap Coffin',       cat: 'appliance', cost: 260, lvl: 2, charm: 2, w: 2, h: 1, desc: 'Zombies rest 3x faster here.' },
    fridge:        { name: 'Morgue Fridge',    cat: 'appliance', cost: 380, lvl: 3, charm: 1, max: 3, store: 4, desc: 'Keeps 4 stolen dishes fresh for later. All food spoils 35% slower.' },
    vending:       { name: 'Organ Vendor',     cat: 'appliance', cost: 650, lvl: 4, charm: 2, income: 3, desc: 'Earns $3 every 20 seconds.' },
    jukebox:       { name: 'Boo-kbox',         cat: 'appliance', cost: 750, lvl: 5, charm: 6, max: 2, desc: 'All customers wait 20% longer.' },
    arcade:        { name: 'Zombie Arcade',    cat: 'appliance', cost: 1300,lvl: 7, charm: 8, income: 7, desc: 'Earns $7 every 20 seconds.' },
    plant_dead:    { name: 'Dead Plant',       cat: 'decor',  cost: 35,   lvl: 1, charm: 2, desc: 'Low maintenance.' },
    rug_blood:     { name: 'Mystery Stain',    cat: 'decor',  cost: 45,   lvl: 1, charm: 2, flat: true, desc: 'Ketchup. Let us say ketchup.' },
    barrel_toxic:  { name: 'Toxic Barrel',     cat: 'decor',  cost: 80,   lvl: 2, charm: 3, desc: 'Ambient lighting.' },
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
    dartboard:     { name: 'Eyeball Darts',    cat: 'decor',  cost: 600,  lvl: 7, charm: 14, desc: 'Aim for the pupil.' },
    bar_cabinet:   { name: 'Bottle Cabinet',   cat: 'decor',  cost: 950,  lvl: 8, charm: 20, desc: 'Aged in the cellar. So was the barman.' },
    parrot_bones:  { name: 'Ex-Parrot',        cat: 'decor',  cost: 2400, lvl: 11, charm: 37, desc: 'It knows one word: "Braaains."' },
    treasure_chest:{ name: 'Cursed Treasure',  cat: 'decor',  cost: 3200, lvl: 12, charm: 44, desc: 'Finders keepers. Keepers weepers.' },
    cannon:        { name: 'Deck Cannon',      cat: 'decor',  cost: 4400, lvl: 13, charm: 54, desc: 'For guests who will not pay.' },
    planet_globe:  { name: 'Dead Planet',      cat: 'decor',  cost: 9000, lvl: 19, charm: 76, desc: 'One star. No atmosphere.' },
    alien_tube:    { name: 'Specimen 51',      cat: 'decor',  cost: 12000, lvl: 20, charm: 88, desc: 'It waves when nobody is looking.' },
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
    tavern: { name: 'Sticky Parquet', cost: 2400, charm: 28 }, deck: { name: 'Haunted Deck', cost: 6000, charm: 46 }, station: { name: 'Dead Station', cost: 15000, charm: 66 }
  };
  const walls = {
    rundown: { name: 'Condemned', cost: 0, charm: 0 }, diner: { name: 'Retro Diner', cost: 250, charm: 5 }, purple: { name: 'Purple Haze', cost: 500, charm: 9 },
    brick: { name: 'Old Brick', cost: 900, charm: 14 }, crypt: { name: 'Crypt Stone', cost: 1800, charm: 22 }, gold: { name: 'Gilded Doom', cost: 4000, charm: 38 },
    snug: { name: 'Pub Snug', cost: 2700, charm: 30 }, hull: { name: 'Ghost Ship Hull', cost: 6500, charm: 48 }, airlock: { name: 'Orbit Panels', cost: 16000, charm: 68 }
  };
  const windows = {
    boarded: { name: 'Boarded Up', cost: 0, charm: 0 }, gingham: { name: 'Diner Curtains', cost: 200, charm: 4 }, neon: { name: 'Neon Frames', cost: 500, charm: 9 },
    stained: { name: 'Stained Skull', cost: 1100, charm: 16 }, gothic: { name: 'Gothic Arch', cost: 2200, charm: 25 }, golden: { name: 'Gilded Glass', cost: 4500, charm: 40 }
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
    { id: 'pub',   name: 'The Rotten Pint', charm: 22, items: { table_pub: 2, chair_pub: 4, counter_pub: 1, dartboard: 1, bar_cabinet: 1 } },
    { id: 'toxic', name: 'Toxic Lounge',   charm: 26, items: { table_neon: 2, barrel_toxic: 2, tv: 1, arcade: 1, aquarium: 1 } },
    { id: 'pirate', name: 'Ghost Ship',    charm: 50, items: { table_pirate: 2, chair_pirate: 4, counter_pirate: 1, parrot_bones: 1, treasure_chest: 1, cannon: 1 } },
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
  return { recipes, versions, learnEarly, mastery, catering, favour, ingredients, furniture, floors, walls, windows, expansions, classes, monsters, customers, names, roles, rivals, perks, premium, review, daily, sets, goals, achievements, xpNeed };
})();
