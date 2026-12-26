// Other stick people: wandering, fighting, getting knocked out and dropping cash.
const NPCs = (() => {
  // hp = health, power = damage per hit, wait = seconds between their attacks,
  // flee = chance of running away instead of fighting, rich = chance of carrying money,
  // poise = after flinching, how long they power through hits without flinching again.
  // dodge / block = chance of reacting to your swing.
  // brave = chance of joining in when they see you hit someone else.
  // punish = chance of rushing in when your swing misses,
  // spacing = how far they hang back between their own attacks (0 = stay close).
  const TYPES = {
    wimp:     { punish: 0,    spacing: 0,  dodge: 0,    block: 0,    brave: 0,   poise: 0,   share: 25, hp: 30,  power: 4,  wait: 1.3, speed: 0.9,  flee: 0.85, rich: 0.5,  cash: [5, 30] },
    civilian: { punish: 0.3,  spacing: 0,  dodge: 0.15, block: 0.2,  brave: 0.1, poise: 0.7, share: 45, hp: 60,  power: 7,  wait: 1.0, speed: 1,    flee: 0.2,  rich: 0.65, cash: [10, 80] },
    tough:    { punish: 0.7,  spacing: 56, dodge: 0.25, block: 0.25, brave: 0.6, poise: 1.4, share: 22, hp: 110, power: 12, wait: 0.75, speed: 1.1,  flee: 0,    rich: 0.8,  cash: [40, 160] },
    // Police are never picked at random: they patrol cities and chase you when wanted.
    cop:      { police: true, punish: 0.4, spacing: 0, dodge: 0.1,  block: 0.3,  brave: 1,   poise: 1,   share: 0,  hp: 90,  power: 8,  wait: 1.0, speed: 0.95, flee: 0, rich: 0.3, cash: [20, 60],  color: '#3b82f6', tase: 9 },
    swat:     { police: true, punish: 0.6, spacing: 0, dodge: 0.1,  block: 0.35, brave: 1,   poise: 2.5, share: 0,  hp: 160, power: 13, wait: 0.9, speed: 0.95, flee: 0, rich: 0.5, cash: [50, 140], color: '#2f4fb5', tase: 7 },
    // Prison guards: stay inside, raise the alarm, tase and cuff like police, carry keys.
    guard:    { police: true, guard: true, punish: 0.5, spacing: 0, dodge: 0.1, block: 0.3, brave: 1, poise: 2, share: 0, hp: 130, power: 0, wait: 1.0, speed: 0.95, flee: 0, rich: 0.6, cash: [20, 80], color: '#475569', tase: 8 },
    brute:    { punish: 0.5,  spacing: 0,  dodge: 0,    block: 0.25, brave: 0.4, poise: 99,  share: 8,  hp: 130, power: 14, wait: 1.6, speed: 0.85, flee: 0,    rich: 1,    cash: [150, 400] },
  };
  const ATTACKS = {
    punch: { damage: 10, reach: 38, push: 130 },
    kick:  { damage: 16, reach: 48, push: 240 },
    // Guns from the gun store: hitscan, so no reach. A shot loses or keeps its damage by how far it went (scale).
    ...Object.fromEntries(Object.entries(Guns.SPECS).map(([id, g]) => [id, { damage: g.damage, reach: 0, push: g.push, gun: true }])),
  };
  // How hard a blow lands. Guns scale by distance, fists by your knuckles.
  const power = (kind, scale) => Math.round(ATTACKS[kind].damage * (ATTACKS[kind].gun ? Math.max(0.2, Math.min(1, Number(scale) || 1)) : (Number(scale) || 1)));
  const factorOf = (kind, attack) => (ATTACKS[kind].gun ? attack.scale : hero.might);
  let tracers = [];            // bullet trails: { x1, x2, y, t }
  const SPACING = 420;        // roughly one person per this many units of map
  const RESPAWN_TIME = 25;
  const GREY = '#7d7d89';      // everyone looks alike; you find out who is tough by fighting
  const GIVE_UP = 700;        // how far you must run before they lose interest
  const GRUDGE_TIME = 90;     // seconds they remember that you started something
  const SPOT_RANGE = 220;     // how close you get before they recognise you
  const COPS_FOR = [0, 1, 2, 3, 4, 5];   // officers on your tail at each wanted level
  // What the police can do on each difficulty.
  //   cuff: seconds next to you to arrest you    tase: how far a taser reaches (0 = no taser)
  //   speed: how fast they chase, where 1 is your sprint (unset = a bit slower)
  //   gun: at five stars only. damage per hit, and how long they take aim.
  const DIFFICULTY = {
    veryeasy:   { cuff: 1.5,  tase: 0 },
    easy:       { cuff: 1.5,  tase: 60 },
    medium:     { cuff: 1.2,  tase: 150 },
    hard:       { cuff: 0.9,  tase: 150, speed: 1,   gun: { damage: 40, aim: 0.7 } },
    impossible: { cuff: 0.05, tase: 450, speed: 1.2, gun: { kill: true, aim: 0.45 } },
  };
  const skill = () => DIFFICULTY[Rules.difficulty] || DIFFICULTY.easy;
  const GUN_RANGE = 450;
  const GUN_WAIT = 3;          // seconds between one officer's shots
  const BULLET_SPEED = 1400;
  let shots = 0;               // gunshots so far, for the sound
  const CUFF_RANGE = 34;
  const AIM_TIME = 0.4;        // how long they take aim: your chance to dodge
  const DART_SPEED = 800;
  const TASE_STUN = 1.0;
  const TASE_DAMAGE = 5;
  const COP_SPACING = 70;                // chasing officers keep this far apart
  const POLICE_GIVE_UP = 2500;           // police chase much further than civilians

  const rand = (min, max) => min + Math.random() * (max - min);

  let people = [];
  let cash = [];
  let texts = [];             // floating damage numbers and money
  let drops = [];             // blood in the air
  let stains = [];            // small spots left on the ground
  let hero = { hp: 100, money: 0, sinceHit: 99, down: 0 };
  const dispatchTimers = new Map();   // player id -> pause before sending them another officer
  let shownDarts = [];        // guest: darts the host says are in the air
  let darts = [];             // taser darts in flight
  let thePlayer = null;
  let teleported = false;     // set when you are moved across the map
  let arrestBy = null;        // the officer whose cuffs just closed
  let events = [];            // messages for the game to show

  function pickType() {
    let roll = Math.random() * 100;
    for (const [key, type] of Object.entries(TYPES)) {
      roll -= type.share;
      if (roll < 0) return key;
    }
    return 'civilian';
  }

  // ---- multiplayer: the host runs the people and the street police, and guests are shown
  // copies. Prison guards are shared too, but each player has their own alarm, doors and keys.
  const isGuest = () => Net.active && !Net.isHost;
  const isHost = () => Net.active && Net.isHost;
  let nextId = 0;

  function create(x, kind = pickType()) {
    const type = TYPES[kind];
    x = World.wrap(x);
    const body = Player.create(x);
    body.speedScale = type.speed;
    if (type.color) body.hat = type.color;
    body.passGates = Boolean(type.guard);
    body.inPrison = Boolean(type.guard);
    body.attackTime = kind === 'brute' ? 1.5 : 1;   // brutes swing slowly, so you can dodge
    body.facing = Math.random() < 0.5 ? -1 : 1;
    return {
      id: ++nextId, foe: 0, for: 0, kind, type, body, home: x, hp: type.hp, police: Boolean(type.police), warder: Boolean(type.guard), dispatched: false,
      bounds: type.guard && Prison.exists ? Prison.boundsFor(x) : null,
      mood: 'calm', timer: rand(0, 3), cooldown: 0, move: 0, out: 0, braced: 0,
      evade: 0, guard: 0, seen: null, stuck: 0, away: 1, scared: false, side: 0,
      grudge: 0, pressure: 0, winded: 0,
      aim: 0, gun: false, gunWait: 1.5, cuff: 0, taseWait: rand(1.5, 3), missed: null, called: false,
      money: Math.random() < type.rich ? Math.round(rand(...type.cash)) : 0,
    };
  }

  function reset(player) {
    people = [];
    cash = [];
    texts = [];
    drops = [];
    stains = [];
    hero = { hp: 100, money: 0, sinceHit: 99, down: 0, armor: 0, boost: 0, might: 1 };
    dispatchTimers.clear();
    darts = [];
    shownDarts = [];
    events = [];
    Prison.reset();
    Home.reset();
    Wanted.reset();
    player.hp = 100;
    chunks = new Set();
    // Ordinary people, unless you turned them off.
    if (Rules.npcs && !isGuest()) {
      // A couple of people right by the start, so there is always someone around.
      for (const [offset, kind] of [[230, 'civilian'], [-260, 'tough']]) {
        if (!World.onRunway(World.spawnX + offset)) people.push(create(World.spawnX + offset, kind));
      }
    }
    // The police: guards in the prison.
    if (Rules.police && !isGuest()) {
      for (const home of Prison.guardHomes()) people.push(create(home, 'guard'));
    }
    stream(World.spawnX);
  }

  // The world is endless, so people are put out a stretch at a time as you get near
  // (ordinary people, and officers on patrol in built-up areas), and taken away
  // again once you are far off.
  const CHUNK = 1000, NEAR = 2600, FAR = 4500;
  let chunks = new Set();
  let sweep = 0;

  function fill(k) {
    const from = k * CHUNK, to = from + CHUNK;
    const add = (npc) => { npc.chunk = k; people.push(npc); };
    if (Rules.npcs && !isGuest()) {
      for (let x = from + rand(0, SPACING); x < to; x += (rand(0.5, 1.5) * SPACING) / World.crowd) {
        if (Math.abs(x - World.spawnX) > 500 && !World.onRunway(x)) add(create(x));
      }
    }
    if (Rules.police && Rules.patrols !== false && !isGuest()) {
      for (let x = 700 + 1500 * Math.ceil((from - 700) / 1500); x < to; x += 1500) {
        if (World.isTown(x) && Math.abs(x - World.spawnX) > 400) add(create(x, 'cop'));
      }
    }
  }

  // Call every step with where you are (or where your plane is).
  let postWatch = 0;
  function stream(x) {
    // A host keeps people around every player, not just themselves.
    const around = [x, ...(isHost() ? [...Net.players.values()].map(p => p.state.x) : [])];
    // Every prison near anyone gets its guards, the first time someone goes there.
    if (Rules.police && !isGuest() && ++postWatch >= 30) {
      postWatch = 0;
      for (const home of Prison.guardHomes(...around)) {
        if (!people.some(n => n.warder && Math.abs(World.dx(home, n.home)) < 1)) people.push(create(home, 'guard'));
      }
    }
    for (const at of around) {
      for (let k = Math.floor((at - NEAR) / CHUNK); k <= Math.floor((at + NEAR) / CHUNK); k++) {
        if (!chunks.has(k)) { chunks.add(k); fill(k); }
      }
    }
    if (++sweep < 60) return;
    sweep = 0;
    const far = new Set([...chunks].filter(k => around.every(at => Math.abs((k + 0.5) * CHUNK - at) > FAR)));
    if (!far.size) return;
    people = people.filter(n => !far.has(n.chunk));
    for (const k of far) chunks.delete(k);
  }

  const say = (x, y, text, color) => texts.push({ x, y, text, color, age: 0 });
  // In Story Mode your fists are only for the story's fights (and prison guards, for their keys): passers-by are left alone.
  // In the story, passers-by can't be hit: only the story's own enemies, prison guards, and anyone who is fighting you.
  const hittable = n => !(typeof Story !== 'undefined' && Story.active) || Boolean(n.storyTag) || n.warder || n.mood === 'fight' || Boolean(n.dispatched);

  const SHOUT_SIGHT = 700;     // as far as an officer can see a crime
  // The nearest officer who can see it yells at you.
  function shout(x, what) {
    if (!thePlayer || !Yells.LISTS[what]) return;
    const layer = Player.layerOf(thePlayer);
    const cop = people
      .filter(n => n.police && n.mood !== 'out' && Player.layerOf(n.body) === layer && Math.abs(World.dx(x, n.body.x)) < SHOUT_SIGHT)
      .sort((a, b) => Math.abs(World.dx(x, a.body.x)) - Math.abs(World.dx(x, b.body.x)))[0];
    if (!cop || cop.yell?.time > 0.8) return;   // let them finish the last one
    cop.yell = { text: Yells.draw(what), time: 2.2 };
  }

  // Speech bubbles follow the officer who is shouting.
  function drawYell(ctx, npc) {
    const { x, y } = npc.body;
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    const half = (ctx.measureText(npc.yell.text)?.width || 160) / 2 + 9;
    const top = y - 112;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const [px, py] of [[-half, 0], [half, 0], [half, 24], [7, 24], [0, 34], [-4, 24], [-half, 24]]) ctx.lineTo(x + px, top + py);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#b91c1c';
    ctx.fillText(npc.yell.text, x, top + 17);
  }

  // A few drops fly off, away from whoever hit.
  function bleed(body, from) {
    const away = Math.sign(World.dx(from, body.x)) || 1;
    for (let i = 0; i < 5; i++) {
      if (!body.inShop) drops.push({ x: body.x, y: body.y - 48, vx: away * rand(30, 140), vy: rand(-170, -20) });
    }
    Player.bruise(body);
  }

  function updateBlood(dt) {
    for (const d of drops) {
      d.vy += 900 * dt;
      d.x = World.wrap(d.x + d.vx * dt);
      d.y += d.vy * dt;
      if (d.y >= World.groundY(d.x)) {
        d.landed = true;
        stains.push({ x: d.x, size: rand(1.5, 3.5), age: 0 });
      }
    }
    drops = drops.filter(d => !d.landed);
    for (const s of stains) s.age += dt;
    stains = stains.filter(s => s.age < 20).slice(-150);
  }

  // Shove a body; a big hit knocks it off its feet.
  function stagger(body, from, push, knockDown) {
    const away = Math.sign(World.dx(from, body.x)) || 1;
    body.facing = -away;
    body.vx = away * push;
    body.attack = null;
    if (knockDown) {
      body.stun = 0.9;
      body.vy = -260;
      body.grounded = false;
    } else {
      body.hurt = 0.25;
    }
  }

  function dropCash(npc) {
    if (!npc.money) return;
    const bills = Math.min(5, 1 + Math.floor(npc.money / 60));
    for (let i = 0; i < bills; i++) {
      const amount = Math.floor(npc.money / bills) + (i === 0 ? npc.money % bills : 0);
      cash.push({ x: npc.body.x, y: npc.body.y - 30, vx: rand(-90, 90), vy: rand(-300, -150), amount, age: 0,
        room: npc.body.inShop ? npc.body.building.x : null, ground: npc.body.inShop ? npc.body.floorY : null });
    }
    npc.money = 0;
  }

  // Everyone nearby sees it, and either helps out, runs, or stays out of it.
  function alarm(victim, player) {
    for (const other of people) {
      if (other === victim || other.mood !== 'calm' || Math.abs(World.dx(victim.body.x, other.body.x)) > 260) continue;
      if (Math.random() < other.type.brave) {
        other.mood = 'fight';
        other.grudge = GRUDGE_TIME;
        other.foe = player.id || 0;
      } else if (Math.random() < 0.7) startEscape(other, player.x);
    }
  }

  function startEscape(npc, from) {
    npc.mood = 'escape';
    npc.timer = 0;
    npc.away = World.dx(from, npc.body.x) < 0 ? -1 : 1;
  }

  function knockedOutByPlayer(npc) {
    if (npc.warder) {
      Prison.dropKeys(npc.body.x, npc.body.y);
      Prison.noise();
    }
    if (npc.police) Wanted.crime(15, npc.body.x, { loud: true, what: 'officer' });
    else if (npc.mood !== 'fight') Wanted.crime(10, npc.body.x, { victim: npc, what: 'assault' });
  }

  // `guest` is set when another player landed the blow: the crime and the cash are theirs.
  function hitNpc(npc, player, attack, guest = null) {
    const { push } = ATTACKS[attack.kind];
    let damage = power(attack.kind, guest ? guest.might : factorOf(attack.kind, attack));
    const crime = guest ? () => {} : Wanted.crime;
    const knockedOut = () => {
      if (!guest) { knockedOutByPlayer(npc); return; }
      if (npc.warder) Net.toGuest(guest.id, { keys: [npc.body.x, npc.body.y] });
      if (npc.money) Net.toGuest(guest.id, { cash: [npc.money, npc.body.x, npc.body.y] });
      npc.money = 0;
    };
    npc.foe = player.id || 0;
    const blocked = !ATTACKS[attack.kind].gun && npc.body.guarding && World.dx(npc.body.x, player.x) * npc.body.facing >= 0;
    // Hitting someone who was minding their own business is assault. Fighting back
    // against someone already attacking you is not, but police are always police.
    const peaceful = npc.mood === 'calm' || npc.mood === 'flee' || npc.mood === 'escape';
    if (npc.police) {
      crime(npc.assaulted ? 2 : 10, npc.body.x, { loud: true, what: 'officer' });   // the first blow is the offence
      npc.assaulted = true;
    }
    else if (peaceful) {
      crime(npc.assaulted ? 3 : 8, npc.body.x, { victim: npc, what: 'assault' });   // the first blow is the real offence
      npc.assaulted = true;
    }
    if (npc.mood === 'calm') alarm(npc, player);
    if (!npc.temporary && !npc.police) npc.grudge = GRUDGE_TIME;
    if (blocked) {
      damage = Math.round(damage * (attack.kind === 'kick' ? 0.5 : 0.2));
      npc.hp -= damage;
      say(npc.body.x, npc.body.y - 70, 'blocked', '#3b6fd4');
      npc.body.vx = Math.sign(World.dx(player.x, npc.body.x)) * push * 0.6;
      npc.cooldown = Math.min(npc.cooldown, 0.2);   // counter-attack
      if (npc.hp <= 0) {
        knockedOut();
        knockOut(npc, player.x);
        dropCash(npc);
      }
      return;
    }
    npc.hp -= damage;
    npc.cuff = 0;
    npc.aim = 0;
    bleed(npc.body, player.x);
    npc.combo = (npc.combo ?? 0) + 1;
    say(npc.body.x, npc.body.y - 70, `-${damage}`, '#e5484d');

    if (npc.hp <= 0) {
      knockedOut();
      stagger(npc.body, player.x, push * 1.4, true);
      npc.body.stun = Infinity;      // stays down
      npc.mood = 'out';
      npc.out = 0;
      dropCash(npc);
      return;
    }
    // Only some hits make them flinch. Brutes never do, short of being floored.
    const knockDown = npc.combo % (npc.kind === 'brute' ? 6 : 4) === 0;
    if (knockDown || (npc.kind !== 'brute' && npc.braced === 0)) {
      stagger(npc.body, player.x, push, knockDown);
      npc.braced = npc.type.poise;
    }
    if (npc.mood === 'calm' || npc.mood === 'escape') {
      npc.mood = Math.random() < npc.type.flee ? 'flee' : 'fight';
      npc.timer = 0;
    }
    // Weaker people lose their nerve when they are badly hurt.
    if (!npc.scared && npc.hp < npc.type.hp * 0.3 && (npc.kind === 'civilian' || npc.kind === 'wimp')) {
      npc.scared = true;
      npc.mood = 'flee';
      npc.timer = 0;
    }
    if (npc.kind !== 'brute') npc.cooldown = Math.min(npc.cooldown, 0.5);   // hitting them provokes a quick reply
  }

  // Armor soaks most of whatever hits you.
  let god = false;                // god mode: nothing hurts you, nobody can cuff you
  function soak(amount) {
    if (god) return 0;
    if (hero.armor <= 0) return amount;
    const absorbed = Math.min(hero.armor, amount * 0.75);
    hero.armor -= absorbed;
    return amount - absorbed;
  }

  // Dying: everything you were carrying, and all your money, falls where you did. Go back for it.
  function dropEverything(player) {
    const room = player.inShop && player.building ? player.building.x : null, ground = player.inShop ? player.floorY : null;
    const stuff = Inventory.drain();
    if (hero.might > 1) { stuff.push({ id: 'knuckles', n: 1 }); hero.might = 1; }
    if (stuff.length) Loot.drop(stuff, player.x, player.y - 30, room, ground);
    const money = hero.money;
    if (money > 0) {
      const bills = Math.min(6, 1 + Math.floor(money / 60));
      for (let i = 0; i < bills; i++) {
        cash.push({ x: player.x, y: player.y - 30, vx: rand(-120, 120), vy: rand(-340, -180), age: 0, keep: true, room, ground,
          amount: Math.floor(money / bills) + (i === 0 ? money % bills : 0) });
      }
      hero.money = 0;
      say(player.x, player.y - 90, `-$${money}`, '#e5484d');
    }
    if (stuff.length || money > 0) {
      Inventory.say('You dropped your items and money where you fell');
    }
  }

  // You are knocked out: the slate is wiped, and you wake up in bed.
  function killPlayer(player, fromX, shove = 260) {
    if (player.inCar) Cars.exit(player);
    stagger(player, fromX, shove, true);
    player.stun = Infinity;
    const firstTime = hero.down <= 0;
    hero.down = 3;
    hero.armor = 0;
    if (firstTime) { dropEverything(player); Phone.event('died'); }
    // Dying wipes the slate: no stars, the police stand down and forget you,
    // and so does everyone else.
    Wanted.clear();
    Prison.pardon();
    people = people.filter(n => !(n.dispatched && !n.for));
    darts = [];
    for (const other of people) {
      if (other.remote || other.foe) continue;   // their quarrel is with someone else
      if (!other.warder && (other.mood === 'fight' || other.mood === 'flee' || other.mood === 'escape')) other.mood = 'calm';
      other.grudge = 0;
      other.cuff = other.aim = 0;
      other.called = false;
    }
  }

  // Damage that is not a punch: a crash, an explosion.
  function hurtPlayer(player, amount, fromX) {
    const damage = Math.round(soak(amount));
    if (damage <= 0) return;
    hero.hp = Math.max(0, hero.hp - damage);
    hero.sinceHit = 0;
    bleed(player, fromX);
    say(player.x, player.y - 70, `-${damage}`, '#e5484d');
    if (hero.hp === 0) killPlayer(player, fromX);
  }

  const blow = npc => npc.type.power * (npc.body.attack.kind === 'kick' ? 1.3 : 1);
  const hitPlayer = (player, npc) => struck(player, blow(npc), npc.body.x, npc.kind === 'brute');

  function struck(player, power, fromX, heavy) {
    // Blocking (hold F) facing the blow: it mostly glances off, and you keep your feet.
    // A guard wears down: a few blows in a row break it, and it comes back while you rest.
    const now = performance.now() / 1000;
    hero.guard = Math.min(1, (hero.guard === undefined ? 1 : hero.guard) + (now - (hero.guardT || now)) * 0.3);
    hero.guardT = now;
    let blocked = player.guarding && World.dx(player.x, fromX) * player.facing >= 0;
    if (blocked) {
      hero.guard -= heavy ? 0.45 : 0.25;
      if (hero.guard <= 0) { hero.guard = 0; blocked = false; say(player.x, player.y - 90, 'guard broken!', '#b91c1c'); }
    }
    if (blocked) {
      const chip = Math.round(soak(power * 0.2));
      hero.hp = Math.max(0, hero.hp - chip);
      if (hero.hp === 0) { killPlayer(player, fromX); return; }
      hero.sinceHit = 0;
      say(player.x, player.y - 70, 'blocked', '#3b6fd4');
      player.vx = -Math.sign(World.dx(player.x, fromX) || 1) * (heavy ? 160 : 60);
      return;
    }
    const damage = Math.round(soak(power));
    hero.hp = Math.max(0, hero.hp - damage);
    hero.sinceHit = 0;
    bleed(player, fromX);
    say(player.x, player.y - 70, `-${damage}`, '#e5484d');
    if (hero.hp === 0) killPlayer(player, fromX);
    else stagger(player, fromX, heavy ? 280 : 100, heavy);
  }

  // Does this attack, at its moment of impact, reach the target?
  function connects(attacker, target) {
    const dx = World.dx(attacker.x, target.x);
    const reach = ATTACKS[attacker.attack.kind].reach;
    if (Player.layerOf(attacker) !== Player.layerOf(target)) return false;   // different places
    if (target.inCar) return false;                                           // nobody punches through a car door
    return Math.abs(dx) < reach && (dx * attacker.facing > -8) && Math.abs(target.y - attacker.y) < 45 && !target.stun;
  }

  // A plane moving fast, close to the ground and heading this way is worth running from.
  function dangerAt(x) {
    return Planes.fleet.find(p => !p.wrecked && p.speed > 150 && World.groundY(p.x) - p.y < 350
      && Math.abs(World.dx(p.x, x)) < 700 && World.dx(p.x, x) * p.facing > -p.length / 2);
  }

  // Running away: turn round if a wall, fence or map edge is in the way.
  function runAway(npc, intent, dt) {
    npc.stuck = Math.abs(npc.body.vx) < 20 ? npc.stuck + dt : 0;
    if (npc.stuck > 0.35) {
      npc.away *= -1;
      npc.stuck = 0;
    }
    intent.move = npc.away;
    intent.run = true;
  }

  // Watch for your swing and sometimes get out of the way or put a guard up.
  function react(npc, player) {
    const swing = player.attack;
    if (!swing) return;
    const dx = World.dx(player.x, npc.body.x);

    // You swung and missed: that is their opening.
    if (swing.progress > 0.55 && swing !== npc.missed && Math.abs(dx) < 80 && !npc.body.hurt) {
      npc.missed = swing;
      if (Math.abs(dx) >= ATTACKS[swing.kind].reach && Math.random() < npc.type.punish) npc.cooldown = 0;
    }

    if (swing === npc.seen) return;
    if (Math.abs(dx) > 60 || dx * player.facing < 0 || npc.body.attack || npc.body.hurt) return;
    npc.seen = swing;   // one decision per swing
    // The more you spam, the better they get at reading it.
    const wise = 1 + Math.min(2, npc.pressure) * 0.3;
    npc.pressure += 1;
    const roll = Math.random();
    if (roll < npc.type.dodge * wise) npc.evade = 0.22;
    else if (roll < (npc.type.dodge + npc.type.block) * wise) npc.guard = 0.4;
  }

  function fight(npc, player, intent, fighters) {
    const body = npc.body;
    const dx = World.dx(body.x, player.x);
    const toward = Math.sign(dx) || body.facing;
    react(npc, player);

    if (npc.evade > 0) {
      intent.move = -toward;
      intent.face = toward;
      intent.run = true;
      npc.cooldown = Math.min(npc.cooldown, 0.1);   // then come straight back in
      return;
    }
    if (npc.guard > 0) {
      intent.guard = true;
      intent.face = toward;
      return;
    }

    // Gang up from both sides; anyone beyond two waits for an opening.
    const turn = Math.max(0, fighters.indexOf(npc));
    const reach = ATTACKS.punch.reach;
    const ready = npc.cooldown < 0.15 || player.stun > 0 || player.hurt > 0;
    const close = ready || !npc.type.spacing ? reach * 0.7 : npc.type.spacing;
    const spot = player.x + npc.side * (turn < 2 ? close : 95 + turn * 15);
    // Swing when close enough, unless still working round to the other side.
    const onMySide = fighters.length < 2 || -dx * npc.side > 0;

    if (turn < 2 && onMySide && Math.abs(dx) <= reach * 0.9 && (ready || !npc.type.spacing)) {
      intent.face = toward;
      if (npc.cooldown === 0 && !player.stun && !body.hurt) {
        const kick = (npc.kind === 'tough' || npc.kind === 'brute') && Math.random() < 0.3;
        intent[kick ? 'kick' : 'punch'] = true;
        npc.cooldown = npc.type.wait * rand(0.8, 1.4);
      }
    } else if (Math.abs(World.dx(body.x, spot)) > 10) {
      intent.move = Math.sign(World.dx(body.x, spot));
      intent.run = Math.abs(World.dx(body.x, spot)) > 24;   // only the last step into place is a walk
      if (Math.abs(dx) < 120) intent.face = toward;
    } else {
      intent.face = toward;
    }
  }

  // You fire a gun: the bullet goes straight ahead from your chest and hits whoever is in the way first.
  function shoot(player, kind) {
    const spec = Guns.SPECS[kind];
    if (!spec) return;
    shots++;
    const dir = player.facing, y = player.y - (player.crouching ? 22 : 34);
    const layer = Player.layerOf(player);
    const gap = x => World.dx(player.x, x) * dir;
    const range = Math.min(spec.range, Guns.wallGap(player));
    const inLine = (x, feet, crouching, here = true) => here && gap(x) > -6 && gap(x) < range
      && y > feet - (crouching ? 36 : 62) && y < feet + 6;
    const hits = [];
    for (const n of people) {
      if (n.mood !== 'out' && hittable(n) && Player.layerOf(n.body) === layer && inLine(n.body.x, n.body.y, n.body.crouching)) hits.push({ at: gap(n.body.x), npc: n });
    }
    if (Net.active) {
      for (const o of Others.proxies()) {
        if (o.here && !o.inCar && Player.layerOf(o) === layer && inLine(o.x, o.y, o.crouching)) hits.push({ at: gap(o.x), rival: o });
      }
    }
    hits.sort((a, b) => a.at - b.at);
    const struck = hits.slice(0, spec.pierce);
    for (const h of struck) {
      const attack = { kind, scale: spec.falloff ? 1 - 0.75 * (h.at / spec.range) : 1 };
      if (h.rival) hitRival(h.rival, player, attack);
      else if (h.npc.remote) hitShared(h.npc, player, attack);
      else hitNpc(h.npc, player, attack);
    }
    const last = struck[struck.length - 1];
    const x1 = player.x + dir * (14 + spec.len);
    tracers.push({ x1, x2: last ? player.x + dir * last.at : player.x + dir * range, y, t: 0.09, layer, size: spec.len > 20 ? 3 : 0 });
  }

  // Fire a taser dart, or a bullet, straight ahead from chest height.
  function fire(npc, direction) {
    const bullet = npc.gun;
    if (bullet) shots++;
    darts.push({
      x: npc.body.x + direction * 14, y: npc.body.y - 34, dir: direction, travelled: 0, from: npc, layer: Player.layerOf(npc.body),
      bullet, speed: bullet ? BULLET_SPEED : DART_SPEED, range: bullet ? GUN_RANGE + 70 : skill().tase + 15,
    });
  }

  // The cuffs go on. Police take you to prison; guards drag you back to your cell.
  function arrest(player, npc) {
    if (player.inCar) Cars.exit(player);
    if (npc.warder) {
      Prison.recapture(player);
      events.push('Back in your cell: +10 seconds');
    } else {
      const life = Wanted.level >= 5;          // five stars: no sentence, you stay until you break out
      const sentence = 25 + Wanted.level * 8;
      const lost = Math.round(hero.money * 0.5);
      hero.money -= lost;
      Wanted.clear();
      people = people.filter(n => !(n.dispatched && !n.for));
      Prison.lock(player, sentence, life);
      events.push(life ? 'BUSTED! Life sentence: break out to be free' : `BUSTED! Sentence: ${sentence} seconds`);
    }
    player.speedScale = 1;
    player.attack = null;
    for (const other of people) {
      if (other.remote || other.foe) continue;
      if (other.mood === 'fight' && !other.warder) other.mood = 'calm';
      other.cuff = other.aim = 0;
    }
    darts = [];
    teleported = true;
  }

  // Police want to arrest you, not hurt you: tase from a distance, then cuff.
  function copBrain(npc, player, intent, dt) {
    const body = npc.body;
    const dx = World.dx(body.x, player.x);
    const gap = Math.abs(dx);
    const toward = Math.sign(dx) || body.facing;
    npc.taseWait = Math.max(0, npc.taseWait - dt);
    npc.gunWait = Math.max(0, npc.gunWait - dt);
    intent.face = toward;

    if (npc.aim > 0) {
      // Taking aim: stands still with an arm out. This is the warning.
      npc.aim -= dt;
      intent.aim = true;
      if (npc.aim <= 0) {
        fire(npc, toward);
        if (npc.gun) npc.gunWait = GUN_WAIT;
        else npc.taseWait = npc.type.tase;
      }
      return;
    }

    // Cuffing needs them close, steady on their feet, and you still around.
    const sameLayer = sameRoom(body, player);   // not through walls or floors
    // They cannot get hold of you, or aim at you, while you are driving off.
    const driving = player.inCar && player.carSpeed > 40;
    const holding = sameLayer && !driving && gap <= CUFF_RANGE && !body.hurt && !body.stun && !player.parachute;
    if (holding) {
      intent.aim = true;
      // Jumping about makes you hard to hold.
      if (!god) npc.cuff += dt * (player.grounded ? 1 : 0.3);
      if (npc.cuff >= skill().cuff && !player.stun) arrestBy = arrestBy || npc;
      return;
    }
    npc.cuff = Math.max(0, npc.cuff - dt * 2);

    const { gun, tase } = skill();
    const clear = sameLayer && !player.stun && !body.hurt && gap > CUFF_RANGE;
    if (gun && (npc.target ? npc.target.level : Wanted.level) >= 5 && clear && !player.inCar && npc.gunWait === 0 && gap < GUN_RANGE) {
      npc.gun = true;
      npc.aim = gun.aim;
      return;
    }
    if (clear && !(player.inCar && player.carSpeed > 60) && npc.taseWait === 0 && gap < tase && !player.tased) {
      npc.gun = false;
      npc.aim = AIM_TIME;
      return;
    }
    // Officers on the same side queue up behind the closest one instead of piling on you.
    let rank = 0;
    for (const o of people) {
      if (o === npc || !o.police || o.mood !== 'fight' || Player.layerOf(o.body) !== Player.layerOf(body)) continue;
      const od = World.dx(o.body.x, player.x);
      if (Math.sign(od) === Math.sign(dx) && Math.abs(od) < gap - 1 && gap - Math.abs(od) < 400) rank++;
    }
    const stand = rank * COP_SPACING;
    if (gap > Math.max(CUFF_RANGE * 0.7, stand)) {
      intent.move = toward;
      intent.run = true;
    }
  }

  // Jump if there is a fence just ahead in the direction of travel.
  function hopFences(body, intent) {
    if (!intent.move || !body.grounded) return;
    intent.jump = World.fences.some(f => {
      const ahead = World.dx(body.x, f.x) * Math.sign(intent.move);
      return ahead > 0 && ahead < 30;
    });
  }

  // Someone running from you gets a stronger bystander to step in.
  function callForHelp(npc) {
    const helper = people.find(other => other !== npc && other.mood === 'calm' && !other.temporary
      && (other.kind === 'tough' || other.kind === 'brute')
      && Math.abs(World.dx(npc.body.x, other.body.x)) < 170);
    if (!helper) return;
    npc.called = true;
    helper.mood = 'fight';
    helper.grudge = GRUDGE_TIME;
    helper.foe = npc.foe;
    say(npc.body.x, npc.body.y - 75, 'Help!', '#d9480f');
  }

  // They have seen you before: the strong come for you, the rest get away.
  function recognise(npc, player) {
    if (npc.kind === 'tough' || npc.kind === 'brute') {
      npc.mood = 'fight';
      say(npc.body.x, npc.body.y - 75, '!', '#d9480f');
    } else {
      startEscape(npc, player.x);
      say(npc.body.x, npc.body.y - 75, '!', '#d9480f');
    }
  }

  // The nearest spot well clear of the airport or prison grounds.
  function wayOut(x) {
    for (let d = 40; d < 6000; d += 40) {
      for (const side of [-1, 1]) {
        const spot = World.wrap(x + side * (d + 80));
        if (!World.onRunway(World.wrap(x + side * d)) && !World.onRunway(spot)) return spot;
      }
    }
    return x;   // the whole map is off limits: stay put
  }

  // On the same floor of the same place.
  const sameRoom = (a, b) => Player.layerOf(a) === Player.layerOf(b) && (a.floor || 0) === (b.floor || 0)
    && (a.building ? a.building.x : null) === (b.building ? b.building.x : null);

  // Officers come after you into the car dealership and the shop: through the
  // door, up and down the stairs, and back out again once they have lost you.
  // True while that is what they are doing.
  function useDoors(npc, player, intent) {
    const body = npc.body;
    const chasing = npc.mood === 'fight' && Boolean(player.building) && (player.inShop === 'dealership' || player.inShop === 'ebikes' || player.inShop === 'store' || player.inShop === 'shop' || player.inShop === 'gunstore');
    if (!body.inShop && !chasing) return false;
    const b = body.inShop ? body.building : player.building;
    const together = chasing && b.x === player.building.x;
    if (body.inShop && together && body.floor === player.floor) return false;   // same room: carry on chasing

    let spot, floor;
    if (!body.inShop) [spot, floor] = [b.x, 0];
    else if (together) {
      const onward = player.floor > body.floor;
      [spot, floor] = [Shop.stairsAt(b, onward), body.floor + (onward ? 1 : -1)];
    } else if (body.floor > 0) [spot, floor] = [Shop.stairsAt(b, false), body.floor - 1];
    else [spot, floor] = [b.x, null];

    const gap = World.dx(body.x, spot);
    if (Math.abs(gap) > 10) {
      intent.move = Math.sign(gap);
      intent.run = chasing;
    } else if (body.grounded && !body.stun) {
      Shop.move(body, b, floor);
    }
    return true;
  }

  // What this person wants to do, in the same form as keyboard input.
  function think(npc, player, dt, playerHere, fighters) {
    const body = npc.body;
    const intent = { move: 0, run: false, crouch: false, jump: false };
    const dx = World.dx(body.x, player.x);
    npc.timer += dt;
    npc.cooldown = Math.max(0, npc.cooldown - dt);
    npc.braced = Math.max(0, npc.braced - dt);
    npc.evade = Math.max(0, npc.evade - dt);
    npc.guard = Math.max(0, npc.guard - dt);
    npc.grudge = Math.max(0, npc.grudge - dt);
    npc.pressure = Math.max(0, npc.pressure - dt * 1.2);
    npc.winded = Math.max(0, npc.winded - dt);
    // Running scared, people are a bit slower than your sprint, and tire.
    const running = npc.mood === 'flee' || npc.mood === 'escape';
    const chaseSpeed = npc.police && npc.mood === 'fight' && skill().speed;
    body.speedScale = chaseSpeed || npc.type.speed * (running ? 0.85 : 1);

    const danger = dangerAt(body.x);   // officers get out of the way of a plane too
    if (npc.police && npc.mood !== 'out') {
      // Wanted: all officers come for you. Otherwise back to patrolling.
      const level = npc.target ? npc.target.level : Wanted.level;
      const down = npc.target ? npc.target.down : hero.down > 0;
      const ringing = npc.target?.id ? player.alarm : Prison.alarmed;
      const hunting = npc.warder ? !down && Prison.alerted(player, playerHere, ringing) : level > 0 && playerHere && !down;
      if (hunting) { if (!danger) npc.mood = 'fight'; }
      else {
        if (npc.mood === 'fight' || npc.mood === 'flee' || npc.mood === 'escape') npc.mood = 'calm';
        npc.cuff = npc.aim = 0;
      }
    }

    if (danger) startEscape(npc, danger.x);

    if ((npc.talking || npc.guestTalking) && npc.mood === 'calm') {
      intent.face = Math.sign(dx) || body.facing;
      return intent;
    }

    if ((npc.mood === 'fight' || npc.mood === 'flee') && (!playerHere || Math.abs(dx) > (npc.police ? POLICE_GIVE_UP : GIVE_UP))) npc.mood = 'calm';

    if (npc.mood === 'calm' && !npc.police && npc.grudge > 0 && (player.id || 0) === npc.foe && !npc.winded && playerHere && !player.stun && Math.abs(dx) < SPOT_RANGE) {
      recognise(npc, player);
    }
    if (npc.mood === 'flee' && !npc.called) callForHelp(npc);

    if (npc.police && !npc.warder && useDoors(npc, player, intent)) {
      npc.cuff = npc.aim = 0;
      return intent;
    }

    if (npc.mood === 'escape') {
      // Get clear of trouble, then calm down.
      runAway(npc, intent, dt);
      if (npc.timer > 5) {
        npc.mood = 'calm';
        npc.home = body.x;
        npc.winded = 6;
      }
    } else if (npc.mood === 'flee') {
      if (npc.timer <= dt) npc.away = dx > 0 ? -1 : 1;
      runAway(npc, intent, dt);
      if (npc.timer > 4) {
        npc.mood = 'calm';
        npc.winded = 6;       // out of breath: your chance to catch up
      }
    } else if (npc.mood === 'fight') {
      if (npc.police) copBrain(npc, player, intent, dt);
      else fight(npc, player, intent, fighters);
      hopFences(body, intent);
    } else if (!npc.temporary && !npc.warder && World.onRunway(body.x)) {
      // Cooled off after chasing you in here: get back off the airport.
      // (Someone who first appeared in here needs a new spot outside to head for.)
      if (World.onRunway(npc.home)) npc.home = wayOut(body.x);
      intent.move = Math.sign(World.dx(body.x, npc.home));
      hopFences(body, intent);
    } else if (npc.winded) {
      intent.face = Math.sign(dx) || body.facing;     // catching their breath
    } else if (playerHere && Math.abs(dx) < 65) {
      intent.face = Math.sign(dx) || body.facing;     // stop and keep an eye on you
    } else {
      // Stroll somewhere nearby, pausing now and then.
      if (npc.timer > 2.5) {
        npc.timer = rand(0, 1);
        npc.move = Math.random() < 0.4 ? 0 : Math.sign(World.dx(body.x, npc.home) + rand(-250, 250));
      }
      intent.move = npc.move * 0.5;
    }
    return intent;
  }

  // playerHere is false while flying, so nobody chases or hits an empty spot.
  // Returns true on the step where you are moved (to your bed, to prison...).
  // A running jet engine near the ground pulls in anyone standing in front of the intake.
  const SUCTION_REACH = 280;   // how far in front it pulls at full power
  const SUCTION_KILL = 32;     // this close to the intake and that is the end
  function jetSuction(player, playerHere, dt) {
    for (const plane of Planes.fleet) {
      if (plane.wrecked || plane.spool < 0.25 || World.groundY(plane.x) - plane.y > 90) continue;
      const intake = plane.x + plane.facing * plane.length * 0.12;
      const reach = SUCTION_REACH * plane.spool;
      const pulled = body => {
        const d = World.dx(intake, body.x) * plane.facing;   // > 0: in front of the intake
        if (d < -SUCTION_KILL || d > reach || Math.abs(body.y - plane.y) > 70 || Player.layerOf(body) !== 0) return null;
        return d;
      };
      for (const npc of people.slice()) {
        if (npc.mood === 'out' || npc.body.inCar || npc.remote) continue;
        const d = pulled(npc.body);
        if (d === null) continue;
        if (Math.abs(d) < SUCTION_KILL) {
          for (let i = 0; i < 4; i++) bleed(npc.body, intake);
          Crash.sparks(npc.body.x, npc.body.y - 20, 0, 10);
          Wanted.crime(10, npc.body.x, { loud: true, what: 'assault' });
          people = people.filter(n => n !== npc);
          continue;
        }
        npc.body.x = World.wrap(npc.body.x - plane.facing * (100 + 700 * (1 - d / reach)) * dt);
        if (npc.mood !== 'escape') startEscape(npc, intake);
        npc.timer = 0;
      }
      if (playerHere && !player.inCar && hero.down <= 0 && !god) {
        const d = pulled(player);
        if (d === null) continue;
        if (Math.abs(d) < SUCTION_KILL) { hero.hp = 0; bleed(player, intake); killPlayer(player, intake, 0); }
        else player.x = World.wrap(player.x - plane.facing * (100 + 700 * (1 - d / reach)) * dt);
      }
    }
  }

  function update(player, playerHere, dt) {
    thePlayer = player;
    let respawned = false;
    for (const npc of people) {
      if (npc.yell && (npc.yell.time -= dt) <= 0) npc.yell = null;
    }
    hero.sinceHit += dt;
    hero.boost = Math.max(0, hero.boost - dt);
    jetSuction(player, playerHere, dt);

    if (playerHere && player.attack?.impact) {
      // Hit only the closest person in range, whether that is a player or not.
      const gap = x => Math.abs(World.dx(player.x, x));
      const target = people
        .filter(n => n.mood !== 'out' && hittable(n) && connects(player, n.body))
        .sort((a, b) => gap(a.body.x) - gap(b.body.x))[0];
      const rival = (Net.active ? Others.proxies() : [])
        .filter(o => o.here && connects(player, o))
        .sort((a, b) => gap(a.x) - gap(b.x))[0];
      if (rival && (!target || gap(rival.x) <= gap(target.body.x))) hitRival(rival, player, player.attack);
      else if (target?.remote) hitShared(target, player, player.attack);
      else if (target) hitNpc(target, player, player.attack);
      else {
        // Nobody there: maybe you hit a door.
        const door = Prison.hitDoor(player, player.attack);
        if (door) {
          say(door.x, World.groundY(door.x) - 100, door.open ? 'CRASH!' : 'CLANG', '#8a8f98');
          Crash.bump(5);
        }
      }
    }

    // Who each person is dealing with: you, or (when hosting) one of your guests.
    const guests = isHost() ? Others.proxies() : [];
    const everyone = Others.targets(player, playerHere);
    const me = everyone[0];

    // Dispatch: officers turn up off screen, from either side, until there are enough.
    for (const e of isGuest() ? [] : everyone) {
      if (!Rules.police || !e.here || e.level <= 0 || e.down || Rules.frozen) continue;
      const wait = (dispatchTimers.get(e.id) || 0) - dt;
      dispatchTimers.set(e.id, wait);
      const hunters = people.filter(n => n.dispatched && n.for === e.id && n.mood !== 'out').length;
      if (wait <= 0 && hunters < COPS_FOR[e.level]) {
        const swat = e.level >= 4 && Math.random() < 0.4;
        const cop = create(e.who.x + (Math.random() < 0.5 ? -1 : 1) * rand(900, 1200), swat ? 'swat' : 'cop');
        cop.dispatched = true;
        cop.for = e.id;
        cop.mood = 'fight';
        cop.taseWait = rand(2, 4);   // time to see them coming
        people.push(cop);
        dispatchTimers.set(e.id, 1.8);
      }
    }
    // Once the heat is off, the ones you left behind go home.
    people = people.filter(n => {
      if (!n.dispatched) return true;
      if (n.mood === 'out') return n.out <= RESPAWN_TIME;
      const e = everyone.find(e => e.id === n.for);
      if (!e || (e.id && e.down)) return false;
      return !(e.level === 0 && Math.abs(World.dx(e.who.x, n.body.x)) > 1100);
    });

    for (const npc of people) {
      if (npc.remote) continue;
      npc.guestTalking = guests.some(g => g.talk === npc.id);
      if (guests.some(g => g.down && g.id === npc.foe)) {   // whoever they were after is knocked out
        if (npc.mood !== 'out') npc.mood = 'calm';
        npc.grudge = 0;
        npc.foe = 0;
      }
      npc.target = npc.warder ? intruderFor(npc, everyone) : npc.police ? suspectFor(npc, everyone) : targetFor(npc, everyone);
    }

    // Whoever is fighting each player, nearest first.
    for (const n of people) if (n.mood !== 'fight') n.side = 0;
    const groups = new Map();
    for (const entry of everyone) {
      const x = entry.who.x;
      const fighters = people
        .filter(n => !n.remote && n.target === entry && n.mood === 'fight')
        .sort((a, b) => Math.abs(World.dx(x, a.body.x)) - Math.abs(World.dx(x, b.body.x)));
      // Each one picks a side and sticks to it, splitting up evenly.
      for (const n of fighters) {
        if (n.side) continue;
        const balance = fighters.reduce((sum, other) => sum + other.side, 0);
        n.side = balance ? -Math.sign(balance) : Math.sign(World.dx(x, n.body.x)) || 1;
      }
      groups.set(entry, fighters);
    }

    for (let i = 0; i < people.length; i++) {
      const npc = people[i];
      if (npc.remote) { glide(npc, dt); continue; }
      if (Rules.frozen) continue;   // god mode: everyone else stands still
      const { who, here, id } = npc.target || me;   // no target yet: someone who turned up this step
      if (npc.mood === 'out') {
        Player.update(npc.body, { move: 0 }, dt);
        npc.out += dt;
        // Someone new turns up later, but never right in front of you.
        if (!npc.temporary && !npc.dispatched && !npc.story && npc.out > RESPAWN_TIME && everyone.every(e => Math.abs(World.dx(e.who.x, npc.home)) > 900)) {
          people[i] = create(npc.home, npc.police ? npc.kind : undefined);   // patrols come back as police
          people[i].chunk = npc.chunk;
        }
        continue;
      }
      const wasOff = !World.onRunway(npc.body.x);
      const oldX = npc.body.x, oldFacing = npc.body.facing;
      Player.update(npc.body, think(npc, who, dt, here, groups.get(npc.target) || []), dt);
      npc.turnWait = Math.max(0, (npc.turnWait || 0) - dt);
      if (npc.body.facing !== oldFacing) {
        if (npc.turnWait > 0) npc.body.facing = oldFacing;
        else npc.turnWait = 0.3;
      }
      if (npc.warder) {
        // Guards never leave the prison, and stay at their posts until the alarm goes.
        npc.body.x = Prison.keepInside(npc.body.x);
        if (npc.mood !== 'fight' && npc.bounds) npc.body.x = Math.min(Math.max(World.wrap(npc.body.x), npc.bounds[0]), npc.bounds[1]);
      }
      // Locals stay off airport ground, even through a broken fence.
      // The exception is someone angry who is coming after you.
      if (!npc.temporary && npc.mood !== 'fight' && wasOff && World.onRunway(npc.body.x)) {
        npc.body.x = oldX;
        npc.body.vx = 0;
        npc.move = -npc.move;
      }
      // Nor can they get past the tape round a crash site.
      if (!npc.police && !npc.temporary && Player.layerOf(npc.body) === 0 && Aftermath.blocks(oldX, npc.body.x)) {
        npc.body.x = oldX;
        npc.body.vx = 0;
        npc.move = -npc.move;
        npc.away = -npc.away;
      }
      if (here && npc.body.attack?.impact && connects(npc.body, who)) {
        if (id) Net.toGuest(id, { hurt: [blow(npc), npc.body.x, npc.kind === 'brute'] });
        else hitPlayer(player, npc);
      }
    }

    for (const t of tracers) t.t -= dt;
    tracers = tracers.filter(t => t.t > 0);

    // Taser darts. They fly straight and level, so jumping over one works.
    for (const dart of darts) {
      const step = Rules.frozen ? 0 : dart.speed * dt;
      dart.x = World.wrap(dart.x + dart.dir * step);
      dart.travelled += step;
      for (const { id, who, here, down } of everyone) {
        const height = who.crouching ? 36 : 60;
        const shielded = dart.bullet ? who.inCar || down : (who.inCar && who.carSpeed > 60) || who.tased;
        if (here && !shielded && dart.layer === Player.layerOf(who) && !who.stun && Math.abs(World.dx(who.x, dart.x)) < 14
            && dart.y > who.y - height && dart.y < who.y + 6) {
          dart.travelled = dart.range;
          if (id) Net.toGuest(id, { dart: [dart.bullet ? 1 : 0, dart.from.body.x] });
          else darted(player, dart.bullet, dart.from.body.x);
          break;
        }
      }
    }
    darts = darts.filter(d => d.travelled < d.range);

    // Being held makes you slower.
    const cuffing = people.some(n => onMe(n) && n.cuff > 0);
    player.speedScale = (cuffing ? 0.5 : 1) * (hero.boost > 0 ? 1.3 : 1);

    // The prison: sentence, alarm, keys and escapes.
    if (arrestBy) {
      const id = arrestBy.target?.id;
      if (id) {
        Net.toGuest(id, { arrest: arrestBy.warder ? 2 : 1 });
        for (const n of people) if (n.police && n.target?.id === id) n.cuff = n.aim = 0;
        people = people.filter(n => !(n.dispatched && n.for === id));
      } else arrest(player, arrestBy);
      arrestBy = null;
    }
    const guards = people.filter(n => n.warder);
    for (const event of Prison.update(dt, player, guards)) {
      if (event === 'keys') say(player.x, player.y - 80, 'Got the keys!', '#c28a00');
      if (event === 'released') {
        events.push('Released. Try to stay out of trouble.');
        if (!Net.active) respawnGuards();   // shared guards are not yours to reset
        teleported = true;
      }
      if (event === 'escaped') {
        events.push('ESCAPED!');
        Wanted.crime(60, player.x, { loud: true, what: 'escape' });   // an escaped prisoner is a big deal
        for (const guard of guards) if (guard.mood === 'fight') guard.mood = 'calm';
      }
    }

    // Wanted level: do the police have eyes on you?
    // (Hiding in your house, they cannot see you.)
    const seen = playerHere && (Police.sees(player) || people.some(n => n.police && n.mood !== 'out' && Player.layerOf(n.body) === Player.layerOf(player) && Math.abs(World.dx(player.x, n.body.x)) < 650));
    Wanted.update(dt, seen);

    // People from a plane crash are cleared away after a while.
    // The people who were home go back to their lives when you leave.
    people = people.filter(n => !n.resident || (Boolean(player.inShop) && player.building && n.body.building && n.body.building.x === player.building.x));
    people = people.filter(n => !(n.temporary && (n.mood === 'out' ? n.out : n.age += dt) > RESPAWN_TIME));

    // Knocked out: wake up somewhere random, a bit poorer.
    if (hero.down > 0) {
      hero.down -= dt;
      if (hero.down <= 0) {
        // Dying costs you all your money.
        const lost = hero.money;
        hero.money -= lost;
        if (hero.busted) {
          Wanted.clear();
          people = people.filter(n => !n.dispatched);
          hero.busted = false;
          player.speedScale = 1;
        }
        hero.hp = 100;
        player.bruises = [];
        Home.wake(player);   // back in your own bed
        respawned = true;
        if (lost) say(player.x, player.y - 90, `-$${lost}`, '#e5484d');
      }
    } else if (hero.sinceHit > 5) {
      hero.hp = Math.min(100, hero.hp + 8 * dt);
    }

    for (const bill of cash) {
      bill.age += dt;
      const floor = bill.ground || World.groundY(bill.x);
      bill.vy += 900 * dt;
      bill.x = World.wrap(bill.x + bill.vx * dt);
      bill.y = Math.min(floor, bill.y + bill.vy * dt);
      if (bill.y === floor) bill.vx = bill.vy = 0;
      if (playerHere && !player.stun && bill.age > 0.5 && Math.abs(World.dx(player.x, bill.x)) < 24 && Math.abs(bill.y - player.y) < 40) {
        hero.money += bill.amount;
        say(bill.x, bill.y - 40, `+$${bill.amount}`, '#2f9e44');
        bill.taken = true;
      }
    }
    cash = cash.filter(bill => !bill.taken && bill.age < (bill.keep ? 600 : 90));   // yours, dropped when you died, stay longer

    updateBlood(dt);
    for (const t of texts) { t.age += dt; t.y -= 35 * dt; }
    texts = texts.filter(t => t.age < 1);
    respawned = respawned || teleported;
    teleported = false;
    return respawned;
  }

  // Officers go for the closest player who has stars; with nobody wanted, they just watch.
  function suspectFor(npc, everyone) {
    let best = null, bestGap = Infinity;
    for (const e of everyone) {
      const gap = Math.abs(World.dx(npc.body.x, e.who.x));
      if (e.here && !e.down && e.level > 0 && gap < bestGap) [best, bestGap] = [e, gap];
    }
    return best || targetFor(npc, everyone);
  }

  // Guards go for the closest player whose alarm is up; otherwise they just watch.
  function intruderFor(npc, everyone) {
    let best = null, bestGap = Infinity;
    for (const e of everyone) {
      const gap = Math.abs(World.dx(npc.body.x, e.who.x));
      const ringing = e.id ? e.who.alarm : Prison.alarmed;
      if (!e.down && gap < bestGap && Prison.alerted(e.who, e.here, ringing)) [best, bestGap] = [e, gap];
    }
    return best || targetFor(npc, everyone);
  }

  // A dart or a bullet reaches you.
  function darted(player, bullet, fromX) {
    if (god) return;
    if (bullet) {
      const { gun } = skill();
      if (gun && gun.kill) {          // one shot, armor or not
        hero.hp = 0;
        hero.sinceHit = 0;
        bleed(player, fromX);
        killPlayer(player, fromX);
      } else if (gun) hurtPlayer(player, gun.damage, fromX);
      return;
    }
    player.tased = TASE_STUN;
    player.vx = 0;
    player.attack = null;
    hero.hp = Math.max(1, hero.hp - TASE_DAMAGE);
    hero.sinceHit = 0;
    say(player.x, player.y - 70, 'TASED', '#2b8cff');
  }

  // Is this officer after you (and not some other player)?
  const onMe = n => n.police && n.mood !== 'out' && (n.remote || !n.target?.id);

  // ---- player against player
  const blowOf = power;

  function hitRival(rival, player, attack) {
    const factor = factorOf(attack.kind, attack);
    say(rival.x, rival.y - 70, `-${blowOf(attack.kind, factor)}`, '#e5484d');
    Wanted.crime(8, rival.x, { what: 'assault' });
    if (isGuest()) Net.toHost({ pvp: [rival.id, attack.kind, factor] });
    else Net.toGuest(rival.id, { pvp: [blowOf(attack.kind, factor), player.x, attack.kind === 'kick'] });
  }

  // Someone already angry stays on the player who started it; otherwise, the closest.
  function targetFor(npc, everyone) {
    const foe = everyone.find(e => e.id === npc.foe && e.here);
    if (foe && (npc.grudge > 0 || npc.mood === 'fight' || npc.mood === 'flee')) return foe;
    let best = everyone[0], bestGap = Infinity;
    for (const e of everyone) {
      const gap = Math.abs(World.dx(npc.body.x, e.who.x));
      if (e.here && Player.layerOf(e.who) === Player.layerOf(npc.body) && gap < bestGap) [best, bestGap] = [e, gap];
    }
    return best;
  }

  // ---------------------------------------------------------------- multiplayer
  const POSE = ['thigh1', 'knee1', 'thigh2', 'knee2', 'arm1', 'elbow1', 'arm2', 'elbow2', 'lean', 'air'];
  const MOODS = ['calm', 'fight', 'flee', 'escape', 'out'];
  const SHARE_RANGE = 2000, SHARE_MOST = 60;
  const round = v => Math.round(v * 100) / 100;
  const finite = list => Array.isArray(list) && list.every(Number.isFinite);

  // You have become the host: the copies are now yours to run.
  function adopt() {
    const me = thePlayer?.x ?? World.spawnX;
    chunks = new Set([...chunks].filter(k => Math.abs((k + 0.5) * CHUNK - me) < SHARE_RANGE));
    nextId = Math.max(nextId, ...people.map(n => n.netId || 0));
    for (const n of people) {
      if (!n.remote) { n.id = ++nextId; continue; }
      Object.assign(n, { remote: false, id: n.netId, cuff: 0, aim: 0, out: 0 });
      if (n.warder) continue;   // guards keep their posts, and are never cleared away
      Object.assign(n, { home: n.body.x, chunk: Math.floor(n.body.x / CHUNK), dispatched: n.police && n.mood === 'fight' });
      chunks.add(n.chunk);
    }
    // Too far from the prison to have seen a guard: man that post again.
    if (Rules.police) {
      for (const home of Prison.guardHomes(thePlayer?.x ?? World.spawnX)) {
        if (!people.some(n => n.warder && Math.abs(World.dx(home, n.home)) < 1)) people.push(create(home, 'guard'));
      }
    }
    shownDarts = [];
  }

  // Host: the people around one guest, packed small.
  function snapshot(x, guestId) {
    const gap = n => Math.abs(World.dx(x, n.body.x));
    return people.filter(n => gap(n) < SHARE_RANGE)
      .sort((a, b) => gap(a) - gap(b)).slice(0, SHARE_MOST)
      .map(n => {
        const b = n.body, mine = n.target?.id === guestId;
        return [n.id, n.kind, MOODS.indexOf(n.mood), n.yell?.text ?? '',
          ...[b.x, b.y, b.facing, b.spin, b.grounded ? 1 : 0, n.hp, mine ? n.cuff : 0, Math.max(0, n.aim), n.gun ? 1 : 0,
            b.inShop ? b.building.x : 0, n.home, ...POSE.map(k => b.pose[k])].map(round),
          b.inShop || ''];
      });
  }
  const dartSnapshot = () => darts.map(d => [round(d.x), round(d.y), d.dir, d.bullet ? 1 : 0, d.layer]);

  function syncDarts(list) {
    if (!isGuest() || !Array.isArray(list)) return;
    const next = list.slice(0, 40).filter(d => finite(d) && d.length === 5).map(([x, y, dir, bullet, layer]) => ({ x, y, dir, bullet: Boolean(bullet), layer }));
    if (next.filter(d => d.bullet).length > shownDarts.filter(d => d.bullet).length) shots++;   // for the sound
    shownDarts = next;
  }

  // Guest: bring the copies up to date with what the host sent.
  function sync(list) {
    if (!isGuest() || !Array.isArray(list)) return;
    const known = new Map(people.filter(n => n.remote).map(n => [n.netId, n]));
    const next = people.filter(n => !n.remote);
    for (const row of list.slice(0, SHARE_MOST)) {
      if (!Array.isArray(row)) continue;
      const [netId, kind, mood, yell, ...numbers] = row;
      const shop = numbers.pop();
      if (!Object.prototype.hasOwnProperty.call(TYPES, kind) || numbers.length !== 11 + POSE.length || !finite(numbers)) continue;
      const [x, y, facing, spin, grounded, hp, cuff, aim, gun, shopX, home, ...pose] = numbers;
      let npc = known.get(netId);
      if (!npc) {
        // A guard is made at his post, which decides where he strolls.
        npc = Object.assign(create(TYPES[kind].guard ? home : x, kind), { remote: true, netId, money: 0 });
        Object.assign(npc.body, { x: World.wrap(x), y });
      }
      npc.home = home;
      npc.mood = MOODS[mood] || 'calm';
      npc.hp = hp;
      npc.cuff = cuff;
      npc.aim = aim;
      npc.gun = Boolean(gun);
      if (yell) npc.yell = { text: String(yell).slice(0, 80), time: 0.3 };
      npc.body.inShop = shop || null;
      npc.body.building = shop ? { x: shopX } : null;
      npc.aimAt = { x, y };
      Object.assign(npc.body, { facing: facing < 0 ? -1 : 1, spin, grounded: Boolean(grounded), stun: npc.mood === 'out' ? Infinity : 0 });
      POSE.forEach((key, i) => { npc.body.pose[key] = pose[i]; });
      next.push(npc);
    }
    people = next;
  }

  function glide(npc, dt) {
    const t = 1 - Math.exp(-14 * dt);
    npc.body.x = World.wrap(npc.body.x + World.dx(npc.body.x, npc.aimAt.x) * t);
    npc.body.y += (npc.aimAt.y - npc.body.y) * t;
  }

  // Guest: you hit a copy. The host works out what happens to them; the crime is yours.
  function hitShared(npc, player, attack) {
    const factor = factorOf(attack.kind, attack);
    const damage = power(attack.kind, factor);
    const peaceful = npc.mood !== 'fight';
    if (npc.warder && npc.hp <= damage) Prison.noise();
    if (npc.police) {
      Wanted.crime(npc.assaulted ? 2 : 10, npc.body.x, { loud: true, what: 'officer' });
      if (npc.hp <= damage) Wanted.crime(15, npc.body.x, { loud: true, what: 'officer' });
    } else if (peaceful) {
      Wanted.crime(npc.assaulted ? 3 : 8, npc.body.x, { victim: npc, what: 'assault' });
      if (npc.hp <= damage) Wanted.crime(10, npc.body.x, { victim: npc, what: 'assault' });
    }
    npc.assaulted = true;
    bleed(npc.body, player.x);
    say(npc.body.x, npc.body.y - 70, `-${damage}`, '#e5484d');
    Net.toHost({ hit: [npc.netId, attack.kind, factor] });
  }

  // Guest: something the host says happened to you.
  function fromHost(message) {
    if (finite(message.cash)) {
      const [money, x, y] = message.cash;
      dropCash({ money: Math.max(0, Math.min(1000, Math.round(money))), body: { x, y, inShop: null } });
    }
    if (finite(message.keys)) Prison.dropKeys(message.keys[0], message.keys[1]);
    if (!thePlayer || hero.down > 0) return;
    const { hurt, pvp, dart } = message;
    for (const blow of [hurt, pvp]) {
      if (Array.isArray(blow) && finite(blow.slice(0, 2))) struck(thePlayer, Math.max(0, Math.min(60, blow[0])), blow[1], Boolean(blow[2]));
    }
    if (finite(dart)) darted(thePlayer, Boolean(dart[0]), dart[1]);
    // 2: a guard caught you, so back to your cell. 1: the police take you in.
    if (message.arrest === 2) { if (Prison.serving) arrest(thePlayer, { warder: true }); }
    else if (message.arrest && !Prison.serving) arrest(thePlayer, { warder: false });
  }

  // Host: something a guest did to the shared people. Nothing they send is taken on trust.
  function fromGuest(guest, message) {
    const near = (x, range) => Math.abs(World.dx(guest.x, x)) < range;
    const often = (key, wait) => {
      const now = performance.now();
      if (now - (guest.last[key] || 0) < wait) return false;
      guest.last[key] = now;
      return true;
    };
    const { hit, pvp, civilian, crash, boom } = message;
    if (Array.isArray(pvp)) {
      const [id, kind, might] = pvp;
      if (!Object.prototype.hasOwnProperty.call(ATTACKS, kind) || !often('pvp', ATTACKS[kind].gun ? 60 : 200)) return;
      const gun = ATTACKS[kind].gun, reach = gun ? Guns.SPECS[kind].range + 60 : 150;
      const damage = blowOf(kind, gun ? might : might > 1 ? 1.5 : 1);
      if (id === 0) {
        if (thePlayer && near(thePlayer.x, reach) && hero.down <= 0) struck(thePlayer, damage, guest.x, false);
      } else {
        const other = Others.proxies().find(o => o.id === id);
        if (other && near(other.x, reach)) Net.toGuest(id, { pvp: [damage, guest.x, kind === 'kick'] });
      }
    } else if (Array.isArray(hit)) {
      const [id, kind, might] = hit;
      const npc = people.find(n => n.id === id && n.mood !== 'out');
      const gun = Object.prototype.hasOwnProperty.call(ATTACKS, kind) && ATTACKS[kind].gun;
      if (npc && Object.prototype.hasOwnProperty.call(ATTACKS, kind) && near(npc.body.x, gun ? Guns.SPECS[kind].range + 60 : 150) && often('hit', gun ? 60 : 200)) {
        hitNpc(npc, guest, { kind }, { id: guest.id, might: gun ? might : might > 1 ? 1.5 : 1 });
      }
    } else if (Array.isArray(civilian) && Number.isFinite(civilian[0]) && near(civilian[0], 300) && often('civilian', 500)) {
      const npc = spawnCivilian(civilian[0], 'flee');
      if (npc) npc.foe = guest.id;
    } else if (finite(crash) && near(crash[0], 3000) && often('crash', 2000)) {
      const [x, radius, survived, died, ...inside] = crash;
      const trapped = inside.filter(at => Math.abs(World.dx(x, at)) < 900);
      crashSite({ x, radius: Math.max(0, Math.min(600, radius)), survived, died, trapped }, false);
    } else if (finite(boom) && near(boom[0], 3000) && often('boom', 100)) {
      const [x, radius, power, layer, y] = boom;
      const where = [1, 2, 3, 4].includes(layer) && Number.isFinite(y) ? layer : 0;
      blast(x, Math.max(1, Math.min(300, radius)), Math.max(0, Math.min(100, power)), false, where, where ? y : 0);
      if (!where) Cars.blast(x, 60);
    } else {
      Cars.fromGuest(guest, message);
      Planes.fromGuest(guest, message);
    }
  }

  // Put every guard back at his post, rested and unhurt.
  function respawnGuards() {
    people = people.filter(n => !n.warder);
    if (Rules.police) for (const home of Prison.guardHomes(thePlayer?.x ?? World.spawnX)) people.push(create(home, 'guard'));
  }

  function drawTracers(ctx, layer) {
    for (const t of tracers) {
      if (t.layer !== layer) continue;
      ctx.globalAlpha = Math.min(1, t.t / 0.07);
      ctx.strokeStyle = '#ffd34a';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(t.x1, t.y);
      ctx.lineTo(t.x2, t.y);
      ctx.stroke();
      ctx.fillStyle = '#fff3b0';
      ctx.beginPath();
      ctx.arc(t.x1, t.y, 5 + t.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  // The red line is the officer's aim: step out of it, or jump when they fire.
  function drawPolice(ctx, here, layer) {
    for (const npc of people) {
      if (npc.aim <= 0 || npc.mood === 'out' || !here(npc.body)) continue;
      const { body } = npc;
      ctx.strokeStyle = 'rgba(255, 40, 40, ' + (0.35 + 0.4 * (1 - npc.aim / (npc.gun ? skill().gun.aim : AIM_TIME))) + ')';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(body.x + body.facing * 16, body.y - 34);
      ctx.lineTo(body.x + body.facing * (npc.gun ? GUN_RANGE : skill().tase + 15), body.y - 34);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    for (const d of shownDarts.length ? darts.concat(shownDarts) : darts) {
      if (layer ? d.layer !== layer : d.layer === 3 || d.layer === 4) continue;
      ctx.strokeStyle = d.bullet ? '#ff8a1f' : '#ffe14a';
      ctx.lineWidth = d.bullet ? 3.5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x - d.dir * 16, d.y);
      ctx.stroke();
    }
  }

  // inside = draw the people in the prison grounds; otherwise the street and its effects.
  // room = you, when you are in a building: draw what is in there with you.
  function draw(ctx, cam, view, inside = false, hide = null, room = null) {
    const here = body => (room ? Boolean(body.inShop) && body.building.x === room.building.x
      : Boolean(body.inPrison) === inside && !body.inShop);
    const visible = x => x > cam.x - 80 && x < cam.x + view.w + 80;
    if (!inside) drawPolice(ctx, here, room ? Player.layerOf(room) : 0);

    ctx.fillStyle = '#9b111e';
    for (const s of inside || room ? [] : stains) {
      if (!visible(s.x)) continue;
      ctx.globalAlpha = Math.min(0.8, (20 - s.age) / 6);
      ctx.beginPath();
      ctx.ellipse(s.x, World.groundY(s.x) + 1, s.size * 1.6, s.size * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    for (const npc of people) {
      const { body, type } = npc;
      if (!here(body) || !visible(body.x) || (hide && hide(body.x))) continue;
      body.look.color = type.color || GREY;
      Player.draw(ctx, body);

      if (npc.mood !== 'out' && npc.hp < type.hp) {
        const y = body.y - 78;
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.fillRect(body.x - 21, y - 1, 42, 7);
        ctx.fillStyle = '#e5484d';
        ctx.fillRect(body.x - 20, y, 40 * (npc.hp / type.hp), 5);
      }
    }

    for (const npc of people) {
      if (npc.yell && npc.mood !== 'out' && here(npc.body) && visible(npc.body.x)) drawYell(ctx, npc);
    }

    if (inside) return;

    ctx.fillStyle = '#b3121f';
    for (const d of room ? [] : drops) {
      ctx.beginPath();
      ctx.arc(d.x, d.y, 2, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const bill of cash) {
      if (!visible(bill.x) || bill.room !== (room ? room.building.x : null)) continue;
      ctx.fillStyle = '#69c46d';
      ctx.strokeStyle = '#1e5c2a';
      ctx.lineWidth = 1.5;
      ctx.fillRect(bill.x - 10, bill.y - 11, 20, 11);
      ctx.strokeRect(bill.x - 10, bill.y - 11, 20, 11);
      ctx.fillStyle = '#1e5c2a';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('$', bill.x, bill.y - 2);
    }

    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    for (const t of texts) {
      if (room && (Math.abs(World.dx(t.x, room.x)) > room.building.half || Math.abs(t.y - room.y + 50) > 90)) continue;
      ctx.globalAlpha = 1 - t.age;
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }

  // A plane came down: anyone close is caught in it, and passengers appear.
  // Only a handful of figures are shown, whatever the real numbers are.
  function crashSite({ x, radius, survived, died, trapped = [] }, mine = true) {
    if (mine && isGuest()) Net.toHost({ crash: [x, radius, survived, died, ...trapped.slice(0, 10)] });
    let caught = 0;
    for (const npc of people) {
      if (npc.mood === 'out') continue;
      const dist = Math.abs(World.dx(x, npc.body.x));
      if (npc.remote) {
        if (dist <= radius) caught++;
      } else if (dist <= radius) {
        knockOut(npc, x);
        caught++;
      } else if (dist < radius + 600) {
        startEscape(npc, x);
      }
    }
    const add = fallen => {
      const npc = create(x + rand(-radius, radius) * 0.6, 'civilian');
      Object.assign(npc, { temporary: true, age: 0, money: 0 });
      if (fallen) {
        knockOut(npc, x);
      } else {
        startEscape(npc, x);
      }
      people.push(npc);
    };
    if (Rules.npcs && !isGuest() && people.length < 150) {
      for (let i = 0; i < Math.min(12, survived); i++) add(false);
      for (let i = 0; i < Math.min(8, died); i++) add(true);
      // People who were inside the buildings it hit: they are found hurt, for the ambulance crews.
      for (const at of trapped.slice(0, 10)) {
        const npc = create(World.wrap(at), 'civilian');
        Object.assign(npc, { temporary: true, age: 0, money: 0 });
        knockOut(npc, at + (Math.random() < 0.5 ? -40 : 40));
        people.push(npc);
      }
    }
    return caught;
  }

  function knockOut(npc, from) {
    stagger(npc.body, from, 220, true);
    npc.body.stun = Infinity;
    npc.mood = 'out';
    npc.out = 0;
  }

  // Is there someone close enough to be worth swinging at?
  const near = player => {
    const close = b => Player.layerOf(b) === Player.layerOf(player) && Math.abs(World.dx(player.x, b.x)) < 70 && Math.abs(b.y - player.y) < 45;
    return player.grounded && (people.some(n => n.mood !== 'out' && hittable(n) && close(n.body)) || (Net.active && Others.proxies().some(o => o.here && !o.inCar && close(o))));
  };

  // A car ploughs through anyone standing in the road. Returns how many it hit.
  // A blast hurts everyone close: more the nearer they are.
  function explode(x, radius, power, byPlayer, layer = 0, y = 0) {
    if (byPlayer) Wanted.crime(12, x, { loud: true, what: 'explosion' });
    if (isGuest()) Net.toHost({ boom: [x, radius, power, layer, y] });
    blast(x, radius, power, byPlayer, layer, y);
    for (const g of isHost() ? Others.proxies() : []) {
      const gap = Math.abs(World.dx(x, g.x));
      if (g.here && !g.inCar && Player.layerOf(g) === layer && (!layer || Math.abs(g.y - y) < 80) && gap < radius) Net.toGuest(g.id, { hurt: [power * (1 - gap / radius), x, true] });
    }
    if (thePlayer && !thePlayer.inCar && Player.layerOf(thePlayer) === layer && (!layer || Math.abs(thePlayer.y - y) < 80) && Math.abs(World.dx(x, thePlayer.x)) < radius) {
      hurtPlayer(thePlayer, power * (1 - Math.abs(World.dx(x, thePlayer.x)) / radius), x);
    }
  }

  function blast(x, radius, power, byPlayer, layer = 0, y = 0) {
    for (const npc of people) {
      // Indoors it only reaches the floor it went off on.
      if (npc.remote || npc.mood === 'out' || Player.layerOf(npc.body) !== layer || (layer && Math.abs(npc.body.y - y) > 80)) continue;
      const gap = Math.abs(World.dx(x, npc.body.x));
      if (gap > radius) continue;
      const strength = 1 - gap / radius;
      npc.hp -= power * strength;
      bleed(npc.body, x);
      if (npc.hp <= 0) {
        if (byPlayer) knockedOutByPlayer(npc);
        stagger(npc.body, x, 320 * strength + 80, true);
        npc.body.stun = Infinity;
        npc.mood = 'out';
        npc.out = 0;
        dropCash(npc);
      } else {
        stagger(npc.body, x, 260 * strength, strength > 0.3);
        if (npc.mood === 'calm') npc.mood = Math.random() < npc.type.flee ? 'flee' : 'fight';
      }
    }
  }

  // An officer arrives: out of a patrol car, or down a rope from a helicopter.
  function dispatchOfficer(x, kind = 'cop', forId = 0) {
    if (!Rules.police || isGuest()) return null;
    const officer = create(x, kind);
    officer.for = forId;
    officer.dispatched = true;
    officer.mood = 'fight';
    officer.taseWait = rand(1.2, 2.5);
    people.push(officer);
    return officer;
  }

  // Someone steps out of the frame: a driver you pulled out of their car.
  function spawnCivilian(x, mood) {
    if (!Rules.npcs) return null;
    if (isGuest()) { Net.toHost({ civilian: [x] }); return null; }
    const npc = create(x, 'civilian');
    npc.mood = mood;
    npc.timer = 0;
    npc.away = Math.random() < 0.5 ? -1 : 1;
    people.push(npc);
    return npc;
  }

  // God mode: a person or officer, standing there, whatever the settings.
  function spawnPerson(x, kind = 'civilian') {
    if (isGuest()) return null;
    const npc = create(x, kind);
    people.push(npc);
    return npc;
  }

  // Who is home. [fewest, most, hat colour]. They are only there while you are inside, and gone when you leave.
  const RESIDENTS = {
    house: [1, 3], cabin: [1, 2], lodge: [2, 4], cafe: [3, 5], cinema: [4, 8], school: [5, 9, '#2563eb'], hospital: [5, 9, '#e8f1f5'],
    bank: [3, 5, '#374151'], hotel: [4, 7], church: [3, 6], townhall: [3, 5], firestation: [2, 4, '#c0262d'], building: [3, 7],
    skyscraper: [5, 10, '#475569'], warehouse: [2, 4, '#f59e0b'], factory: [3, 5, '#f59e0b'], barn: [0, 2], hangar: [1, 3, '#f59e0b'],
  };
  const RESIDENT_CAP = 12;
  // You walked in: put the people who are home in their rooms.
  function populate(b) {
    people = people.filter(n => !n.resident);
    const row = RESIDENTS[b.type];
    if (!row || isGuest() || !Rules.npcs || people.length > 220) return;
    const count = Math.min(RESIDENT_CAP, row[0] + Math.floor(Math.random() * (row[1] - row[0] + 1)));
    const span = Math.max(20, b.half - 90);
    for (let i = 0; i < count; i++) {
      const npc = create(b.x, 'civilian');
      npc.resident = true;
      npc.body.x = World.wrap(b.x + rand(-span, span));
      if (row[2]) npc.body.hat = row[2];
      Shop.move(npc.body, b, Math.floor(Math.random() * b.floors));
      npc.home = npc.body.x;
      npc.body.facing = Math.random() < 0.5 ? -1 : 1;
      people.push(npc);
    }
  }

  // Messages for the game to show, oldest first.
  const takeEvents = () => events.splice(0);

  return {
    reset, update, stream, draw, near, shoot, populate, crashSite, takeEvents, shout,
    explode, drawTracers, spawnCivilian, spawnPerson, hurtPlayer, say, dispatchOfficer,
    adopt, snapshot, sync, dartSnapshot, syncDarts, fromHost, fromGuest,
    dispatchedCount: () => people.filter(n => n.dispatched && n.mood !== 'out').length,
    // Story Mode: take away the people it put out (its fighters), when a mission ends or restarts.
    remove(test) { people = people.filter(n => !test(n)); },
    bodies: () => people.map(n => n.body),
    earn(amount) { hero.money += amount; },
    spend(amount) { if (hero.money < amount) return false; hero.money -= amount; return true; },
    heal(amount) { hero.hp = Math.min(100, hero.hp + amount); },
    boost(seconds) { hero.boost = seconds; },
    set invincible(on) { god = Boolean(on); if (god) hero.hp = Math.max(hero.hp, 1); },
    get invincible() { return god; },
    fill() { hero.hp = 100; },
    setHealth(v) { hero.hp = Math.max(1, Math.min(100, Number(v) || 100)); },   // Story Mode putting you back as you were
    arm(factor) { hero.might = factor; },
    get might() { return hero.might; },
    get boosted() { return Math.ceil(hero.boost); },
    giveArmor(amount) { hero.armor = Math.min(100, hero.armor + amount); },
    get armor() { return Math.ceil(hero.armor); },
    get health() { return Math.ceil(hero.hp); },
    get dead() { return hero.down > 0; },
    get cuffing() { return Math.max(0, ...people.filter(onMe).map(n => n.cuff)) / skill().cuff; },
    get shots() { return shots; },
    get sinceHit() { return hero.sinceHit; },   // seconds since you last took damage
    get money() { return hero.money; },
    get people() { return people; },
    get cash() { return cash; },
  };
})();
