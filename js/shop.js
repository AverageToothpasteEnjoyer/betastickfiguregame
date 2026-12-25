// Going inside: every proper building, plus the dealership and the shop. A room
// is its own layer (`player.inShop`, with `player.building` saying which one and
// `player.floor` how far from the street). Ordinary buildings go up, one floor
// per storey. The dealership and the shop go down, into basements.
const Shop = (() => {
  const FLOOR_H = 100;           // one storey
  const DOOR_REACH = 36;
  const STAIR_REACH = 30;
  const MAX_FLOORS = 8;
  const CARS_AT = [-125, 125];   // the two display spots on each showroom floor

  // What the shops sell: food and drink in the first basement, health and gear in the second.
  const ITEMS = [
    { floor: 1, at: -150, id: 'water', name: 'Water', note: 'restores 10 health', price: 3, apply: () => NPCs.heal(10) },
    { floor: 1, at: -50, id: 'soda', name: 'Soda', note: 'restores 20 health', price: 6, apply: () => NPCs.heal(20) },
    { floor: 1, at: 50, id: 'burger', name: 'Burger', note: 'restores 35 health', price: 12, apply: () => NPCs.heal(35) },
    { floor: 1, at: 150, id: 'pizza', name: 'Pizza', note: 'restores 60 health', price: 22, apply: () => NPCs.heal(60) },
    { floor: 2, at: -150, id: 'medkit', name: 'First aid kit', note: 'restores all health', price: 40, apply: () => NPCs.heal(100) },
    { floor: 2, at: -50, id: 'energy', name: 'Energy drink', note: 'run faster for 30 seconds', price: 30, apply: () => NPCs.boost(30) },
    { floor: 2, at: 50, id: 'armor', name: 'Body armor', note: 'soaks up damage', price: 120, apply: () => NPCs.giveArmor(60) },
    { floor: 2, at: 150, id: 'knuckles', name: 'Knuckles', note: 'your punches hit 50% harder, for good', price: 150, owned: () => NPCs.might > 1, apply: () => NPCs.arm(1.5), once: true },
  ];
  // The gun store sells guns, one basement down. They go on your hotbar and you can only carry one of each.
  Object.entries(Guns.SPECS).forEach(([id, g], i) => ITEMS.push({
    type: 'gunstore', floor: 1, at: -150 + i * 100, id, name: g.name, note: g.note, price: g.price, gun: true,
    owned: () => Inventory.has(id), apply: () => {},
  }));
  const SHELVES = { 1: 'Food & drink', 2: 'Health & gear' };
  // The goods of the shop you are in (the gun store has its own).
  const goods = b => ITEMS.filter(i => (i.type === 'gunstore') === (b.type === 'gunstore'));
  const CLERKS = ['Dev', 'Imani', 'Pete', 'Mina', 'Luca', 'Hana', 'Otis', 'Greta', 'Sami', 'Wren'];
  const isShop = type => type === 'store' || type === 'shop' || type === 'gunstore';
  const SIGNS = { house: 'House', cabin: 'Cabin', lodge: 'Ski lodge', building: 'Apartments', skyscraper: 'Offices', warehouse: 'Warehouse', church: 'Church', school: 'School', hospital: 'Hospital', bank: 'Bank', hotel: 'Hotel', firestation: 'Fire station', cafe: 'Cafe', cinema: 'Cinema', townhall: 'Town hall', factory: 'Factory', barn: 'Barn', hangar: 'Hangar', tower: 'Control tower' };

  let staff = {};                // the person working in each shop
  let note = null;               // a short message after you buy (or cannot)

  // Cars on display, two to a floor: cheapest at street level, dearer the further down.
  const lots = type => type === 'dealership' || type === 'ebikes';
  const stock = (type = 'dealership') => CarModels.MODELS.filter(m => m.price && Boolean(m.bike) === (type === 'ebikes')).map((model, i) => ({
    model,
    color: model.bike ? model.color : CarModels.COLORS[i % CarModels.COLORS.length],
    floor: Math.floor(i / 2),
    at: CARS_AT[i % 2],
  }));

  // The shape of the inside of something: { type, x, half, floors, dir }.
  // dir is -1 when further floors are upstairs, 1 when they are basements.
  function plan(thing) {
    if (Work.isPlace(thing.type)) return { type: thing.type, x: thing.x, half: 260, floors: 1, dir: 1 };
    // Story Mode's buildings have rooms of their own shape (June's Diner is one long room).
    const custom = typeof Story !== 'undefined' && Story.roomPlan(thing);
    if (custom) return { type: thing.type, x: thing.x, dir: -1, ...custom };
    if (lots(thing.type)) return { type: thing.type, x: thing.x, half: 280, floors: Math.ceil(stock(thing.type).length / 2), dir: 1 };
    if (isShop(thing.type)) return { type: thing.type, x: thing.x, half: 300, floors: thing.type === 'gunstore' ? 2 : 3, dir: 1 };
    return {
      type: thing.type, x: thing.x, dir: -1,
      half: Math.max(110, thing.w / 2),
      floors: Math.max(1, Math.min(MAX_FLOORS, Math.floor(thing.h / FLOOR_H))),
    };
  }

  const floorY = (b, floor) => World.groundY(b.x) + floor * FLOOR_H * b.dir;
  const stairs = b => b.half - 32;      // stairs onward at +, stairs back at -

  function reset() {
    staff = {};
    note = null;
    for (const [type, at, hat, name, kind] of [['dealership', -32, '#7c3aed', 'Marty', 'salesman'], ['ebikes', -32, '#0ea5e9', 'Volt', 'biker'], ['store', -110, '#16a34a', 'Rosa', 'clerk'], ['shop', -110, '#0e7490', 'Dev', 'clerk'], ['gunstore', -110, '#7f1d1d', 'Rusty', 'clerk'], ...Work.JOBS.filter(j => j.boss).map(j => [j.place, 225, j.boss[1], j.boss[0], 'boss'])]) {
      // The shops out in the towns all share one clerk, who moves in when you walk through the door.
      const shop = type === 'shop' ? { type, x: 0 } : World.shops.find(s => s.type === type);
      if (!shop) continue;
      const b = plan(shop);
      const body = Player.create(World.wrap(b.x + at));
      Object.assign(body, { inShop: type, building: b, floor: 0, floorY: floorY(b, 0) });
      body.y = body.floorY;
      body.hat = hat;
      body.look.color = '#8a8f98';
      staff[type] = { body, name, kind };
    }
  }

  // Walls at both ends of the room you are in.
  function barriers(body) {
    const b = body.building;
    return b ? [{ x: World.wrap(b.x - b.half + 8), height: 9999 }, { x: World.wrap(b.x + b.half - 8), height: 9999 }] : [];
  }

  function place(player, b, x, floor) {
    const inside = floor !== null;
    const y = inside ? floorY(b, floor) : World.groundY(x);
    Object.assign(player, {
      x: World.wrap(x), y, vx: 0, vy: 0, grounded: true, spin: 0, parachute: false, attack: null,
      inShop: inside ? b.type : null, building: inside ? b : null, floor: inside ? floor : 0, floorY: inside ? y : null,
      inHome: false, inPrison: false,
    });
  }

  // Someone else (an officer) taking the door or the stairs. floor null = outside.
  const move = (body, b, floor) => place(body, b, floor === null ? b.x : body.x, floor);
  const stairsAt = (b, onward) => World.wrap(b.x + (onward ? stairs(b) : -stairs(b)));

  const enter = (player, thing) => {
    const b = plan(thing);
    note = null;
    const clerk = staff[b.type];
    if (b.type === 'shop' && clerk && clerk.at !== b.x) {
      const y = floorY(b, 0);
      Object.assign(clerk.body, { x: World.wrap(b.x - 110), y, building: b, floorY: y });
      clerk.name = CLERKS[Math.floor(Math.random() * CLERKS.length)];
      clerk.talkAgain = 0;
      clerk.at = b.x;
    }
    place(player, b, b.x, 0);
    if (!isShop(b.type) && !lots(b.type) && !Work.isPlace(b.type)) NPCs.populate(b);
  };

  // What is within reach: { kind: 'door' | 'stairs' | 'car' | 'item', ... } or null.
  function reachable(player) {
    const b = player.building;
    if (!player.inShop || !b) return null;
    const from = World.dx(b.x, player.x), floor = player.floor;
    if (floor === 0 && Math.abs(from) < DOOR_REACH) return { kind: 'door' };
    const word = dir => (dir * b.dir > 0 ? 'downstairs' : 'upstairs');
    if (floor < b.floors - 1 && Math.abs(from - stairs(b)) < STAIR_REACH) return { kind: 'stairs', to: floor + 1, word: word(1) };
    if (floor > 0 && Math.abs(from + stairs(b)) < STAIR_REACH) return { kind: 'stairs', to: floor - 1, word: word(-1) };
    const job = Work.stationAt(player, b);
    if (job) return job;
    if (lots(b.type)) {
      const car = stock(b.type).find(c => c.floor === floor && Math.abs(from - c.at) < Math.max(40, c.model.length / 2));
      return car ? { kind: 'car', ...car } : null;
    }
    const item = isShop(b.type) && goods(b).find(i => i.floor === floor && Math.abs(from - i.at) < 36);
    return item ? { kind: 'item', item } : null;
  }

  const say = text => { note = { text, time: 2.5 }; };

  // X: leave by the door, take the stairs, or buy what you are standing at.
  function use(player, viaDoorKey = false) {
    const thing = reachable(player);
    if (!thing) return;
    if ((thing.kind === 'door') !== Boolean(viaDoorKey)) return;   // G for the door, X for the rest
    const b = player.building;
    if (thing.kind === 'door') {
      place(player, b, b.x, null);
    } else if (thing.kind === 'stairs') {
      place(player, b, player.x, thing.to);
    } else if (thing.kind === 'work') {
      Work.use(player, thing);
    } else if (thing.kind === 'car') {
      const result = Cars.buy(thing.model.id);
      say(result.ok ? 'Sold! It is parked outside.' : result.reason);
    } else if (thing.item.owned && thing.item.owned()) {
      say('You already have those');
    } else if (!thing.item.once && !Inventory.roomFor(thing.item.id)) {
      say('Your hotbar is full');
    } else if (NPCs.spend(thing.item.price)) {
      if (thing.item.once) {
        thing.item.apply();
        say(`${thing.item.name}: thank you!`);
      } else {
        Inventory.add(thing.item.id);
        say(`${thing.item.name}: on your hotbar`);
      }
    } else {
      say('Not enough money');
    }
  }

  function prompt(player) {
    if (note) return note.text;
    const thing = reachable(player);
    if (!thing) return '';
    if (thing.kind === 'door') return 'Press G: go outside';
    if (thing.kind === 'stairs') return `Press X: go ${thing.word}`;
    if (thing.kind === 'work') return Work.prompt(thing);
    if (thing.kind === 'car') return `Press X: buy the ${thing.model.title} for $${thing.model.price}`;
    return `Press X: buy ${thing.item.name} for $${thing.item.price}`;
  }

  // The person working here, if you are standing near them.
  function staffNear(player) {
    const person = player.inShop && player.floor === 0 && staff[player.inShop];
    if (person && typeof Story !== 'undefined' && Story.active && Story.staffHidden(player.inShop, player.building && player.building.x, person.body.x)) return null;
    return person && Math.abs(World.dx(player.x, person.body.x)) < 55 ? person : null;
  }

  function update(dt, player) {
    if (note && (note.time -= dt) <= 0) note = null;
    Work.update(dt, player);
    for (const person of Object.values(staff)) {
      const toward = Math.sign(World.dx(person.body.x, player.x)) || 1;
      Player.update(person.body, { move: 0, face: toward }, dt);
    }
  }

  // ------------------------------------------------------------------ drawing

  function box(ctx, x, y, w, h, fill) {
    ctx.fillStyle = World.paint(fill);
    ctx.fillRect(x, y, w, h);
    ctx.strokeRect(x, y, w, h);
  }

  function words(ctx, text, x, y, size, fill) {
    ctx.fillStyle = fill;
    ctx.font = `bold ${size}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(text, x, y);
  }

  function door(ctx, x, y) {
    box(ctx, x - 22, y - 70, 44, 70, '#7a5232');
    box(ctx, x - 20, y - 87, 40, 13, '#166534');
    words(ctx, 'EXIT', x, y - 77, 9, '#ffffff');
  }

  // A flight of steps going up to the right (rise > 0) or down to the right.
  function flight(ctx, x, y, up, label) {
    const STEPS = 7, RUN = 8, RISE = 8, RAIL = 30, left = x - (STEPS * RUN) / 2;
    const top = i => RISE * (up ? i + 1 : STEPS - i);   // height of the tread at step i
    // the solid staircase, drawn as one stepped shape
    ctx.fillStyle = World.paint('#b08a5e');
    ctx.beginPath();
    ctx.moveTo(left, y);
    for (let i = 0; i < STEPS; i++) {
      ctx.lineTo(left + i * RUN, y - top(i));
      ctx.lineTo(left + (i + 1) * RUN, y - top(i));
    }
    ctx.lineTo(left + STEPS * RUN, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // the front of each step, a shade darker
    ctx.fillStyle = World.paint('#8f6c46');
    for (let i = 0; i < STEPS; i++) {
      const lower = i === 0 ? 0 : top(i - 1);
      const from = up ? lower : top(i), height = Math.abs(top(i) - lower) || RISE;
      if (up) ctx.fillRect(left + i * RUN, y - top(i), 2, RISE);
      else ctx.fillRect(left + (i + 1) * RUN - 2, y - top(i), 2, RISE);
    }
    // a handrail on three posts, parallel to the slope
    const post = i => [left + i * RUN + RUN / 2, y - top(i) - RAIL];
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(...post(0));
    ctx.lineTo(...post(STEPS - 1));
    ctx.stroke();
    for (const i of [0, 3, STEPS - 1]) {
      ctx.beginPath();
      ctx.moveTo(post(i)[0], y - top(i));
      ctx.lineTo(...post(i));
      ctx.stroke();
    }
    // a small sign above the stairs
    const sign = y - Math.max(top(0), top(STEPS - 1)) - RAIL - 14;
    ctx.fillStyle = World.paint('#ffffff');
    ctx.fillRect(x - 24, sign - 12, 48, 16);
    ctx.strokeRect(x - 24, sign - 12, 48, 16);
    words(ctx, label, x, sign, 10, '#1f2937');
  }

  function tag(ctx, x, y, lines, fill) {
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    const w = Math.max(...lines.map(t => ctx.measureText(t).width || 60)) + 14;
    ctx.fillStyle = World.paint('#ffffff');
    ctx.fillRect(x - w / 2, y, w, lines.length * 13 + 6);
    ctx.strokeRect(x - w / 2, y, w, lines.length * 13 + 6);
    ctx.fillStyle = fill;
    lines.forEach((t, i) => ctx.fillText(t, x, y + 14 + i * 13));
  }

  // The goods on the shelves, standing on the shelf at (x, y).
  function drawGood(ctx, id, x, y) {
    const pic = Inventory.image(id);
    if (pic) { ctx.drawImage(pic, x - 26, y - 52, 52, 52); return; }
    if (id === 'burger') {
      for (const [fill, top, w] of [['#d99a4e', 16, 24], ['#4caf50', 9, 28], ['#6b3a1f', 7, 26], ['#d99a4e', 4, 24]]) box(ctx, x - w / 2, y - top, w, top === 16 ? 7 : 4, fill);
    } else if (id === 'medkit') {
      box(ctx, x - 14, y - 20, 28, 20, '#ffffff');
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(x - 3, y - 17, 6, 14);
      ctx.fillRect(x - 7, y - 13, 14, 6);
    } else if (id === 'armor') {
      ctx.fillStyle = World.paint('#374151');
      ctx.beginPath();
      for (const [dx, dy] of [[-14, 0], [-14, 22], [-8, 28], [-4, 18], [4, 18], [8, 28], [14, 22], [14, 0]]) ctx.lineTo(x + dx, y - dy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (id === 'water') {
      box(ctx, x - 6, y - 26, 12, 26, '#9fd8f5');
      box(ctx, x - 3, y - 31, 6, 5, '#2563eb');
    } else if (id === 'soda' || id === 'energy') {
      box(ctx, x - 7, y - 24, 14, 24, id === 'soda' ? '#c0262d' : '#22c55e');
      box(ctx, x - 7, y - 16, 14, 6, id === 'soda' ? '#ffffff' : '#facc15');
    } else if (id === 'pizza') {
      ctx.fillStyle = World.paint('#f2b84b');
      ctx.beginPath();
      ctx.moveTo(x - 20, y - 4); ctx.lineTo(x + 20, y - 4); ctx.lineTo(x, y - 30);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = World.paint('#c0392b');
      for (const [dx, dy] of [[-6, -9], [6, -9], [0, -19]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, 3, 0, Math.PI * 2); ctx.fill(); }
    } else if (id === 'knuckles') {
      ctx.fillStyle = World.paint('#9ca3af');
      for (const dx of [-15, -5, 5, 15]) { ctx.beginPath(); ctx.arc(x + dx, y - 9, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
      box(ctx, x - 20, y - 5, 40, 5, '#9ca3af');
    }
  }

  function furniture(ctx, b, floor, x, y) {
    const spot = x + (floor % 2 ? 42 : -42);
    const t = b.type;
    if (t === 'warehouse' || t === 'factory' || t === 'hangar') {
      for (const [dx, dy] of [[-24, 30], [8, 30], [-8, 60]]) {
        box(ctx, spot + dx, y - dy, 30, 30, '#b88a52');
        ctx.beginPath();
        ctx.moveTo(spot + dx, y - dy); ctx.lineTo(spot + dx + 30, y - dy + 30);
        ctx.stroke();
      }
    } else if (t === 'church') {
      for (const dx of [-44, -12, 20, 52]) { box(ctx, spot + dx - 10, y - 20, 20, 8, '#8a5a3a'); box(ctx, spot + dx - 10, y - 32, 5, 20, '#8a5a3a'); }
      box(ctx, spot - 6, y - 70, 12, 70, '#cbb68a');
    } else if (t === 'school') {
      for (const dx of [-50, -10, 30]) { box(ctx, spot + dx, y - 22, 30, 5, '#9a6b45'); box(ctx, spot + dx + 3, y - 17, 4, 17, '#6b7280'); box(ctx, spot + dx + 23, y - 17, 4, 17, '#6b7280'); }
      box(ctx, spot + 60, y - 56, 50, 30, '#1f4d3a');
    } else if (t === 'hospital') {
      for (const dx of [-40, 36]) { box(ctx, spot + dx - 30, y - 22, 60, 14, '#e8eef2'); box(ctx, spot + dx - 30, y - 8, 4, 8, '#6b7280'); box(ctx, spot + dx + 26, y - 8, 4, 8, '#6b7280'); box(ctx, spot + dx - 30, y - 36, 10, 14, '#d92d2d'); }
    } else if (t === 'bank') {
      box(ctx, spot - 40, y - 30, 80, 8, '#9a8f73');
      for (const dx of [-34, 0, 34]) box(ctx, spot + dx - 2, y - 30, 4, 30, '#9a8f73');
      box(ctx, spot + 50, y - 62, 30, 62, '#4b5563');
      box(ctx, spot + 60, y - 36, 10, 10, '#d4a42a');
    } else if (t === 'cafe') {
      for (const dx of [-50, 10]) { box(ctx, spot + dx, y - 26, 34, 5, '#8a5a3a'); box(ctx, spot + dx + 15, y - 21, 4, 21, '#8a5a3a'); box(ctx, spot + dx + 36, y - 40, 8, 8, '#e8e8ec'); }
      box(ctx, spot + 60, y - 30, 56, 30, '#7a5232');
    } else if (t === 'cinema') {
      box(ctx, spot - 46, y - 80, 92, 56, '#e8e8ec');
      for (let dx = -44; dx < 40; dx += 26) { box(ctx, spot + dx, y - 22, 20, 16, '#b3202a'); box(ctx, spot + dx, y - 6, 20, 6, '#7a1620'); }
    } else if (t === 'firestation') {
      box(ctx, spot - 50, y - 36, 100, 22, '#c0392b');
      box(ctx, spot - 20, y - 52, 40, 16, '#e8e8ec');
      ctx.fillStyle = '#222';
      ctx.beginPath(); ctx.arc(spot - 32, y - 12, 8, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(spot + 32, y - 12, 8, 0, Math.PI * 2); ctx.fill();
    } else if (t === 'townhall') {
      box(ctx, spot - 60, y - 34, 120, 10, '#7a5232');
      box(ctx, spot - 54, y - 24, 6, 24, '#7a5232'); box(ctx, spot + 48, y - 24, 6, 24, '#7a5232');
      box(ctx, spot - 12, y - 66, 24, 32, '#1f2937');
    } else if (t === 'barn') {
      for (const [dx, dy] of [[-30, 22], [6, 22], [-12, 44]]) box(ctx, spot + dx, y - dy, 36, 22, '#e3b94f');
    } else if (t === 'skyscraper' || t === 'tower') {
      box(ctx, spot - 30, y - 30, 60, 6, '#6b7280');
      box(ctx, spot - 26, y - 24, 6, 24, '#6b7280');
      box(ctx, spot + 20, y - 24, 6, 24, '#6b7280');
      box(ctx, spot - 14, y - 52, 28, 20, '#1f2937');
      box(ctx, spot - 3, y - 32, 6, 3, '#1f2937');
    } else if (floor % 2) {
      box(ctx, spot - 34, y - 22, 68, 16, '#6b8cc7');          // bed
      box(ctx, spot - 34, y - 36, 7, 36, '#8a5a3a');
      box(ctx, spot - 25, y - 30, 20, 8, '#ffffff');
    } else {
      box(ctx, spot - 34, y - 24, 68, 18, '#c0504d');          // sofa
      box(ctx, spot - 34, y - 40, 68, 18, '#a84340');
      box(ctx, spot - 30, y - 6, 6, 6, '#3f3f46');
      box(ctx, spot + 24, y - 6, 6, 6, '#3f3f46');
    }
    if (t === 'cabin' || t === 'lodge') {
      const fx = x + (floor % 2 ? -44 : 44);
      box(ctx, fx - 20, y - 44, 40, 44, '#8b8f98');
      box(ctx, fx - 11, y - 26, 22, 26, '#27272a');
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(fx - 8, y); ctx.lineTo(fx, y - 20); ctx.lineTo(fx + 8, y);
      ctx.fill();
    }
  }

  // The room you are in (drawn on top of the darkened street), all floors at once.
  function draw(ctx, cam, view, player) {
    const b = player.building;
    if (!b || b.x + b.half < cam.x || b.x - b.half > cam.x + view.w) return;
    const shop = lots(b.type) || isShop(b.type) || Work.isPlace(b.type);
    const wall = { dealership: '#e8edf3', ebikes: '#e6f1f6', store: '#f3e9d2', gunstore: '#e9e0d0', shop: '#f3e9d2', warehouse: '#d6d3cc', factory: '#d6d3cc', hangar: '#d9dee5', barn: '#e9d3bb', cabin: '#e4cdb0', lodge: '#e4cdb0', skyscraper: '#e3e8ef', church: '#efe7d6', school: '#f0e4d0', hospital: '#f2f6f8', bank: '#eee8d8', hotel: '#f1e6ee', firestation: '#f1dad6', cafe: '#f3e6d2', cinema: '#3d3547', townhall: '#eee6d2', tower: '#e3e8ef' }[b.type] || (Work.PLACES[b.type] && Work.PLACES[b.type].wall) || '#efe6d2';
    const left = b.x - b.half, width = b.half * 2;
    ctx.save();
    ctx.strokeStyle = World.lineColor;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    for (let floor = 0; floor < b.floors; floor++) {
      const y = floorY(b, floor);
      if (y - FLOOR_H > cam.y + view.h || y < cam.y) continue;
      box(ctx, left, y - FLOOR_H, width, FLOOR_H, wall);
      box(ctx, left, y - 4, width, 4, '#8a6a4a');
      const storyRoom = typeof Story !== 'undefined' && Story.drawRoom(ctx, b, floor, y - 4);
      if (!shop && !storyRoom) {
        for (const dx of [-b.half * 0.45, b.half * 0.45]) box(ctx, b.x + dx - 16, y - 82, 32, 26, '#c3dcee');
        furniture(ctx, b, floor, b.x, y - 4);
      }
      if (floor === 0) door(ctx, b.x, y - 4);
      if (floor === 0) Work.drawRoom(ctx, b, y - 4);
      if (floor) words(ctx, b.dir > 0 ? `Basement ${floor}${isShop(b.type) ? ' · ' + (b.type === 'gunstore' ? 'Firearms' : SHELVES[floor]) : ''}` : `Floor ${floor + 1}`, b.x, y - FLOOR_H + 14, 10, '#4b5563');
      if (floor < b.floors - 1) flight(ctx, b.x + stairs(b), y - 4, b.dir < 0, b.dir < 0 ? 'UP ▲' : 'DOWN ▼');
      if (floor > 0) flight(ctx, b.x - stairs(b), y - 4, b.dir > 0, b.dir < 0 ? 'DOWN ▼' : 'UP ▲');
      if (lots(b.type)) {
        for (const { model, color, at } of stock(b.type).filter(c => c.floor === floor)) {
          const zoom = 1;
          box(ctx, b.x + at - (model.length * zoom) / 2 - 4, y - 9, model.length * zoom + 8, 5, '#b8c0ca');
          ctx.save();
          ctx.translate(b.x + at, y - 9);
          ctx.scale(zoom, zoom);
          CarModels.draw(ctx, model, { color, lights: false, paint: World.paint, line: World.lineColor, driver: null });
          ctx.restore();
          tag(ctx, b.x + at, y - FLOOR_H + 3, [model.title, `$${model.price} · ${model.spec || model.mph + ' mph'}`], NPCs.money >= model.price ? '#166534' : '#9f1239');
        }
      } else if (isShop(b.type) && floor > 0) {
        for (const item of goods(b).filter(i => i.floor === floor)) {
          const x = b.x + item.at;
          box(ctx, x - 26, y - 28, 52, 5, '#9a6b45');
          box(ctx, x - 22, y - 23, 4, 19, '#9a6b45');
          box(ctx, x + 18, y - 23, 4, 19, '#9a6b45');
          drawGood(ctx, item.id, x, y - 28);
          tag(ctx, x, y - FLOOR_H + 20, [item.name, `$${item.price}`], NPCs.money >= item.price ? '#166534' : '#9f1239');
        }
      }
    }
    // Who works here, and the shop's counter in front of them.
    const person = staff[b.type];
    // In Story Mode, a character from the story may be standing in for them (Rosa, Gus, Marty...).
    const stoodIn = typeof Story !== 'undefined' && Story.active && Story.staffHidden(b.type, b.x, person && person.body.x);
    if (person && !stoodIn) {
      Player.draw(ctx, person.body);
      if (isShop(b.type)) box(ctx, b.x - 148, floorY(b, 0) - 28, 76, 24, '#7a5232');
    }
    // The name over the top of it all.
    const top = floorY(b, b.dir > 0 ? 0 : b.floors - 1) - FLOOR_H;
    const name = b.type === 'dealership' ? 'STICK MOTORS' : b.type === 'ebikes' ? 'VOLT CYCLES' : b.type === 'store' ? 'THE CONVENIENTLY PLACED CONVENIENCE STORE' : b.type === 'shop' ? 'SHOP' : b.type === 'gunstore' ? 'GUN STORE' : (Work.PLACES[b.type] && Work.PLACES[b.type].sign) || (b.sign) || SIGNS[b.type] || 'Inside';
    box(ctx, left, top - 26, width, 26, '#1f2937');
    words(ctx, name, b.x, top - 8, 15, '#ffffff');
    ctx.restore();
  }

  return { say, itemById: id => ITEMS.find(i => i.id === id), reset, update, draw, enter, use, prompt, reachable, staffNear, barriers, plan, move, stairsAt, FLOOR_H, get staff() { return staff; } };
})();
