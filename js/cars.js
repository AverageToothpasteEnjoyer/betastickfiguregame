// Cars on the street: parked ones you can steal, traffic you can carjack,
// ones you buy at the dealership, and driving them (and crashing them).
const Cars = (() => {
  const SELL_RANGE = 280;       // how close to the dealership you must be to sell a car
  const CAR_FIRE_TIME = 3.5;    // seconds a wrecked car burns before it blows up
  const WRECK_TIME = 70;        // how long the burnt-out shell stays
  const REPLACE_TIME = 30;      // an owned car that is destroyed is replaced this much later
  const DOOR_REACH = 26;        // how far beyond the bumpers you can still reach the door

  let cars = [];
  let driving = null;           // the car you are in
  let replacements = [];        // owned cars on their way back to your driveway
  let events = [];
  let thePlayer = null;
  let clock = 0;

  const rand = (min, max) => min + Math.random() * (max - min);
  const approach = (v, target, step) => v < target ? Math.min(v + step, target) : Math.max(v - step, target);
  const pickWeighted = list => {
    let roll = Math.random() * list.reduce((n, [, w]) => n + w, 0);
    for (const [id, w] of list) { roll -= w; if (roll < 0) return CarModels.byId[id]; }
    return CarModels.byId.corolla;
  };

  function make(model, x, extra = {}) {
    x = World.wrap(x);
    return {
      model, x, y: World.groundY(x), vx: 0, facing: Math.random() < 0.5 ? -1 : 1, angle: 0, wheel: 0,
      color: model.color || CarModels.COLORS[Math.floor(Math.random() * CarModels.COLORS.length)],
      hp: model.hp, driver: null, owned: false, home: x, burning: 0, wreck: 0, honk: 0, stuck: 0,
      mode: 'parked', lane: 'front', pullOver: 0, dir: 1, bounds: null, cruise: 0, lights: false, ...extra,
    };
  }

  // The map is endless, so cars are put out a stretch at a time along the town roads
  // as you get near, and taken away again once you are far off. Cars you own stay.
  const CHUNK = 1000, NEAR = 3200, FAR = 5200;
  let chunks = new Set();
  let blocked = [];   // places a car must not be put
  let sweep = 0;

  const free = x => !World.offLimits(x) && blocked.every(([c, r]) => Math.abs(c - x) > r);

  function fill(k) {
    const lo = k * CHUNK, hi = lo + CHUNK;
    for (const span of World.roadSpansIn(lo, hi)) {
      const from = Math.max(span.from, lo), to = Math.min(span.to, hi);
      // Traffic, driving up and down the road.
      const count = Rules.npcs ? Math.floor(((to - from) / 800) * World.traffic + Math.random()) : 0;   // no people, no drivers
      for (let i = 0; i < count; i++) {
        const x = rand(Math.max(from, span.from + 120), Math.min(to, span.to - 120));
        if (!(x > span.from) || !free(x)) continue;
        const car = make(pickWeighted(CarModels.COMMON), x, { mode: 'traffic', driver: 'npc', bounds: [span.from + 80, span.to - 80], dir: Math.random() < 0.5 ? -1 : 1, cruise: rand(150, 240), chunk: k });
        car.facing = car.dir;
        if (cars.every(o => Math.abs(o.x - car.x) > (o.model.length + car.model.length) / 2 + 60)) { cars.push(car); }
      }
      // Parked cars along the far kerb: traffic drives past in front of them.
      for (let x = from + rand(0, 300); x < to; x += rand(300, 560)) {
        if (x < span.from + 100 || x > span.to - 100 || !free(x)) continue;
        const car = make(pickWeighted(CarModels.COMMON), x, { lane: 'back', chunk: k });
        if (cars.filter(o => o.lane === 'back').every(o => Math.abs(o.x - car.x) > (o.model.length + car.model.length) / 2 + 24)) cars.push(car);
      }
    }
  }

  // Call every step with where you are (or where your plane is).
  function stream(x) {
    for (let k = Math.floor((x - NEAR) / CHUNK); k <= Math.floor((x + NEAR) / CHUNK); k++) {
      if (!chunks.has(k)) { chunks.add(k); fill(k); }
    }
    if (++sweep < 60) return;
    sweep = 0;
    const far = new Set([...chunks].filter(k => Math.abs((k + 0.5) * CHUNK - x) > FAR));
    if (!far.size) return;
    cars = cars.filter(c => !(far.has(c.chunk) && !c.owned && c !== driving && c.mode !== 'police'));
    for (const k of far) chunks.delete(k);
  }

  function reset() {
    cars = [];
    driving = null;
    replacements = [];
    events = [];
    chunks = new Set();
    blocked = [];
    if (Home.exists) blocked.push([Home.x, Home.half + 70]);
    for (const shop of World.shops) blocked.push([shop.x, shop.w / 2 + 70]);
    stream(World.spawnX);
  }

  // ---------------------------------------------------------------- the rules of the road

  const length = car => car.model.length;
  const alive = car => !car.wreck && !car.burning;

  function sparks(car, x, n = 6) {
    Crash.sparks(x, World.groundY(x) - 14, car.vx, n);
  }

  function damage(car, amount, byPlayer = false) {
    if (amount <= 0 || car.wreck || car.burning) return;
    car.hp -= amount;
    if (car.hp <= 0) {
      car.hp = 0;
      car.burning = CAR_FIRE_TIME;
      car.byPlayer = byPlayer || car.driver === 'player';
      if (driving === car) bailOut(car, true);
    }
  }

  function explode(car) {
    const x = car.x, y = car.y - car.model.height * 0.5;
    Crash.boom(x, y, 0.7 + car.model.length / 400);
    NPCs.explode(x, 170, 70, car.byPlayer);
    for (const other of cars) {
      if (other !== car && Math.abs(World.dx(x, other.x)) < 160) damage(other, 60, car.byPlayer);
    }
    if (!car.driver || car.driver === 'npc') car.driver = null;
    car.burning = 0;
    car.wreck = WRECK_TIME;
    car.vx = 0;
    if (car.owned) {
      replacements.push({ model: car.model, color: car.color, time: REPLACE_TIME });
      events.push(`Your ${car.model.title} was destroyed. A replacement is on the way.`);
    }
  }

  // The player gets out. force = thrown out (a crash, a fire).
  function exit(player, force = false) {
    const car = driving;
    if (!car) return;
    driving = null;
    car.driver = null;
    const fast = Math.abs(car.vx) > 200;
    player.inCar = false;
    player.carSpeed = 0;
    player.x = World.wrap(car.x - car.facing * 10);
    player.y = World.groundY(player.x);
    player.vx = car.vx * 0.35;
    player.vy = 0;
    player.grounded = true;
    player.facing = car.facing;
    if (force || fast) player.stun = force ? 1.0 : 0.5;
    if (force) NPCs.hurtPlayer(player, 12, car.x);
  }
  const bailOut = (car, force) => { if (driving === car) exit(thePlayer, force); };

  function enter(player, car) {
    if (car.driver === 'npc') {
      // A carjacking: the driver is dragged out. A civilian runs for it; a police officer fights.
      const doorX = car.x - car.facing * (car.model.length / 2 + 10);
      if (car.mode === 'police') NPCs.dispatchOfficer(doorX, 'cop');
      else NPCs.spawnCivilian(doorX, 'flee');
    }
    car.driver = 'player';
    car.mode = 'player';
    car.lane = 'front';
    driving = car;
    player.inCar = true;
    player.grounded = true;
    player.x = car.x;
    player.y = car.y;
    player.vx = car.vx;
    player.stun = 0;
  }

  // The closest car whose door you can reach on foot.
  function nearest(player) {
    if (driving || !player.grounded || player.inHome || player.inPrison || player.inShop) return null;
    let best = null, bestGap = Infinity;
    for (const car of cars) {
      if (!alive(car) || (car.driver && !(car.driver === 'npc' && Math.abs(car.vx) < 45))) continue;
      const gap = Math.abs(World.dx(car.x, player.x));
      if (gap < length(car) / 2 + DOOR_REACH && gap < bestGap) { best = car; bestGap = gap; }
    }
    return best;
  }

  // ---------------------------------------------------------------- moving

  function drive(car, move, brake, dt) {
    const m = car.model;
    let v = car.vx;
    const grip = World.grip;   // on ice you slide: brakes and tyres bite less
    if (brake) v = approach(v, 0, 1100 * grip * dt);
    else if (move !== 0) {
      if (v * move < 0) v = approach(v, 0, 1300 * grip * dt);   // brake first, then reverse
      else {
        const room = Math.max(0.12, 1 - Math.abs(v) / m.top);
        v = Math.max(-m.top, Math.min(m.top, v + move * m.accel * room * (0.5 + 0.5 * grip) * dt));
      }
    } else {
      v = approach(v, 0, (55 + Math.abs(v) * 0.25) * grip * dt);   // coasting
    }
    const slope = (World.groundY(car.x + 12) - World.groundY(car.x - 12)) / 24;
    v += slope * 420 * dt;        // rolls downhill
    car.vx = v;
    if (Math.abs(v) > 25) car.facing = Math.sign(v);
    else if (move) car.facing = move;
  }

  // Traffic: cruise along, slow for anyone in the way, turn round at the ends.
  function traffic(car, dt) {
    // Someone coming up fast: pull over onto the kerb and let them through.
    if (car.pullOver > 0) {
      car.pullOver -= dt;
      car.lane = 'back';
      car.vx = approach(car.vx, 0, 700 * dt);
      if (car.pullOver <= 0) {
        // Only rejoin the road once there is room.
        const roomy = cars.every(o => o === car || o.lane !== 'front' || Math.abs(World.dx(o.x, car.x)) > (length(o) + length(car)) / 2 + 20);
        if (roomy) car.lane = 'front';
        else car.pullOver = 0.3;
      }
      return;
    }
    if (driving && Math.abs(driving.vx) > 100 && Math.abs(World.dx(car.x, driving.x)) < 260) {
      car.pullOver = 2.5;
      return;
    }
    const reach = 50 + (Math.abs(car.vx) * 0.65) / World.grip + length(car) / 2;   // stops sooner when it is slippery
    let blocked = false;
    let blocker = null;
    for (const b of thePlayer && !thePlayer.inCar ? [...NPCs.bodies(), thePlayer] : NPCs.bodies()) {
      const gap = World.dx(car.x, b.x) * car.dir;
      if (gap > 0 && gap < reach && Math.abs(b.y - car.y) < 40 && Player.layerOf(b) === 0) { blocked = true; break; }
    }
    if (!blocked) {
      for (const other of cars) {
        if (other === car || other.lane === 'back') continue;
        const gap = World.dx(car.x, other.x) * car.dir;
        if (gap > 0 && gap < reach + length(other) / 2) { blocked = true; blocker = other; break; }
      }
    }
    car.stuck = blocked ? car.stuck + dt : 0;
    car.honk = Math.max(0, car.honk - dt);
    if (blocked && car.honk === 0 && car.stuck > 1.2) {
      NPCs.say(car.x, car.y - car.model.height - 16, 'Beep!', '#555');
      car.honk = 3.5;
    }
    if (car.stuck > 9) { car.dir *= -1; car.stuck = 0; }
    // Stuck behind someone slow for a while? Pull over.
    if (blocker && blocker.driver === 'player' && car.stuck > 1.5) { car.pullOver = 2.5; car.stuck = 0; }

    const [lo, hi] = car.bounds;
    const at = World.wrap(car.x);
    if (at < lo && car.dir < 0) car.dir = 1;
    if (at > hi && car.dir > 0) car.dir = -1;
    if (Aftermath.blocks(car.x, car.x + car.dir * (length(car) / 2 + 40))) {
      car.dir *= -1;
      car.vx = 0;
    }
    drive(car, blocked ? 0 : car.dir, blocked, dt);
    if (blocked) car.vx = approach(car.vx, 0, 500 * dt);
    else car.vx = Math.min(Math.abs(car.vx), car.cruise) * Math.sign(car.vx || car.dir);
  }

  // A patrol car: race at you, ram if you drive, stop and put officers out if you do not.
  function policeDrive(car, dt) {
    const p = thePlayer;
    const chase = p && Wanted.level >= 5 && !p.inHome && !p.inPrison && !p.inShop && NPCs.health > 0;
    const gap = p ? World.dx(car.x, p.x) : 0;
    if (!chase) {
      // The heat is off: head home.
      drive(car, -Math.sign(gap) || 1, false, dt);
      if (!p || Math.abs(gap) > 1300) car.leave = true;
      return;
    }
    const target = p.inCar ? p.carSpeed : Math.abs(p.vx);
    if (Math.abs(gap) < 170 && target < 90) {
      drive(car, 0, true, dt);
      if (Math.abs(car.vx) < 40 && NPCs.dispatchedCount() < 10) {
        // Two officers pile out and the car is left empty.
        const side = Math.sign(gap) || 1;
        NPCs.dispatchOfficer(car.x + side * (car.model.length / 2 + 10), 'cop');
        NPCs.dispatchOfficer(car.x - side * (car.model.length / 2 + 10), 'cop');
        car.driver = null;
        car.mode = 'parked';
        car.lane = 'front';
      }
    } else {
      drive(car, Math.sign(gap) || 1, false, dt);
    }
  }

  // Send a patrol car at you from off screen.
  function spawnPolice(x) {
    const car = make(CarModels.byId.police, x, { mode: 'police', driver: 'npc' });
    car.facing = Math.sign(World.dx(car.x, thePlayer ? thePlayer.x : x)) || 1;
    cars.push(car);
    return car;
  }

  // Fences stop cars dead, and cars bump into each other.
  function collide(dt) {
    for (const car of cars) {
      if (car.wreck && !car.vx) continue;
      const half = length(car) / 2;
      for (const fence of World.fences) {
        const gap = World.dx(car.x, fence.x);
        if (Math.abs(gap) < half + 5 && gap * car.vx > 0) {
          const speed = Math.abs(car.vx);
          if (speed > 110) { damage(car, (speed - 100) * 0.18, car.driver === 'player'); sparks(car, fence.x, 8); Crash.bump(Math.min(14, speed / 60)); }
          car.vx = -car.vx * 0.2;
          car.x = World.wrap(fence.x - Math.sign(gap) * (half + 5.5));
        }
      }
    }
    for (let i = 0; i < cars.length; i++) {
      for (let j = i + 1; j < cars.length; j++) {
        const a = cars[i], b = cars[j];
        if (a.lane !== b.lane) continue;
        const reach = (length(a) + length(b)) / 2 * 0.93;
        const gap = World.dx(a.x, b.x);
        if (Math.abs(gap) >= reach) continue;
        const push = (reach - Math.abs(gap)) / 2;
        const side = Math.sign(gap) || 1;
        const closing = (a.vx - b.vx) * side;
        // Wrecks and parked cars do not move aside easily, so they take more of the push.
        const wa = a.wreck ? 0.2 : 1, wb = b.wreck ? 0.2 : 1;
        a.x = World.wrap(a.x - side * push * (wa / (wa + wb)) * 2);
        b.x = World.wrap(b.x + side * push * (wb / (wa + wb)) * 2);
        if (closing > 20) {
          const ma = length(a) * (a.wreck ? 8 : 1), mb = length(b) * (b.wreck ? 8 : 1);
          const e = 0.3;
          const va = a.vx, vb = b.vx;
          a.vx = ((ma - e * mb) * va + (1 + e) * mb * vb) / (ma + mb);
          b.vx = ((mb - e * ma) * vb + (1 + e) * ma * va) / (ma + mb);
          if (closing > 90) {
            const hit = (closing - 80) * 0.09;
            damage(a, hit, b.driver === 'player');
            damage(b, hit, a.driver === 'player');
            sparks(a, World.wrap(a.x + side * length(a) / 2), 6);
            if (a.driver === 'player' || b.driver === 'player') Crash.bump(Math.min(14, closing / 50));
          }
        }
      }
    }
  }

  // ---------------------------------------------------------------- the loop

  // intent = your keys while driving: move (-1, 0, 1) and `up` (brake).
  function update(dt, intent, player) {
    thePlayer = player;
    clock += dt;
    for (const car of cars) {
      if (car.wreck) {
        car.wreck -= dt;
        car.vx = approach(car.vx, 0, 600 * dt);
        if (car.wreck <= 0) respawn(car, player);
      } else if (car.burning) {
        car.burning -= dt;
        car.vx = approach(car.vx, 0, 300 * dt);
        if (Math.random() < dt * 20) Crash.flame(car.x + rand(-1, 1) * length(car) / 3, car.y - car.model.height * 0.6);
        if (car.burning <= 0) explode(car);
      } else if (car === driving) {
        drive(car, intent.move, Boolean(intent.up), dt);
        // Hold the handbrake and turn: smoke from the tyres.
        if (intent.up && Math.abs(car.vx) > 150 && Math.random() < dt * 30) Crash.smoke(car.x, car.y - 4, 8);
      } else if (car.mode === 'police' && car.driver === 'npc') {
        policeDrive(car, dt);
      } else if (car.mode === 'traffic' && car.driver === 'npc') {
        traffic(car, dt);
      } else {
        car.vx = approach(car.vx, 0, 700 * dt);   // parked: the handbrake is on
      }

      if (car.hp < car.model.hp * 0.4 && !car.wreck && Math.random() < dt * (car.hp < car.model.hp * 0.2 ? 14 : 5)) {
        Crash.smoke(car.x + car.facing * length(car) * 0.3, car.y - car.model.height * 0.7, 10);
      }

      car.x = World.wrap(car.x + car.vx * dt);
      const slope = (World.groundY(car.x + 14) - World.groundY(car.x - 14)) / 28;
      car.y = World.groundY(car.x);
      car.angle = Math.atan(slope) * 0.9;
      car.wheel += (car.vx * dt) / car.model.radius;
      car.lights = World.dark;
    }
    collide(dt);
    for (const car of cars) car.y = World.groundY(car.x);
    cars = cars.filter(c => !(c.leave && c !== driving));

    // Replacements for your destroyed cars show up at your front door.
    for (const r of replacements) r.time -= dt;
    const ready = replacements.find(r => r.time <= 0);
    if (ready && Home.exists) {
      replacements = replacements.filter(r => r !== ready);
      const car = make(ready.model, Home.x + Home.half + 150, { owned: true, color: ready.color });
      car.facing = 1;
      cars.push(car);
      events.push(`Your ${ready.model.title} is back outside your house.`);
    }

    if (driving) {
      const car = driving;
      player.x = car.x;
      player.y = car.y;
      player.vx = car.vx;
      player.vy = 0;
      player.facing = car.facing;
      player.grounded = true;
      player.inCar = true;
      player.carSpeed = Math.abs(car.vx);
    }
  }

  // Put a destroyed car back after a while, but not in front of you.
  function respawn(car, player) {
    if (car.owned || car.mode === 'police') { cars = cars.filter(c => c !== car); return; }   // replaced at your house, or just gone
    if (Math.abs(World.dx(player.x, car.home)) < 700) { car.wreck = 5; return; }
    car.x = car.home;
    car.hp = car.model.hp;
    car.wreck = 0;
    car.burning = 0;
    car.vx = 0;
    car.driver = car.mode === 'traffic' ? 'npc' : null;
    car.lane = car.mode === 'traffic' ? 'front' : 'back';
    if (car.mode === 'player') car.mode = 'parked';
  }

  // ---------------------------------------------------------------- the player and the dealership

  const sellPrice = car => Math.max(15, Math.round(car.model.value * (0.35 + 0.65 * car.hp / car.model.hp)));
  const inSellZone = car => World.shops.some(s => s.type === (car.model.bike ? 'ebikes' : 'dealership') && Math.abs(World.dx(s.x, car.x)) < SELL_RANGE);

  function sell(player) {
    const car = driving;
    if (!car || !inSellZone(car)) return 0;
    const price = sellPrice(car);
    exit(player);
    cars = cars.filter(c => c !== car);
    NPCs.earn(price);
    events.push(`Sold the ${car.model.title} for $${price}.`);
    return price;
  }

  // Buy a new car: it is delivered to the dealership's forecourt.
  function buy(id) {
    const model = CarModels.byId[id];
    const shop = World.shops.find(s => s.type === (model && model.bike ? 'ebikes' : 'dealership'));
    if (!model || !model.price || !shop) return { ok: false, reason: 'Not for sale' };
    if (NPCs.money < model.price) return { ok: false, reason: 'Not enough money' };
    // Find a free space on the forecourt, to the right of the showroom.
    // Bikes are delivered to the left of the bike shop (the airport is on its right).
    const side = model.bike ? -1 : 1;
    let x = shop.x + side * (shop.w / 2 + model.length / 2 + 50);
    for (let tries = 0; tries < 8 && cars.some(c => Math.abs(World.dx(c.x, x)) < (c.model.length + model.length) / 2 + 12); tries++) {
      x += side * (model.length + 24);
    }
    NPCs.spend(model.price);
    const car = make(model, x, { owned: true, color: model.bike ? model.color : CarModels.COLORS[Math.floor(Math.random() * 4)] });
    car.facing = side;
    cars.push(car);
    events.push(`Bought a ${model.title} for $${model.price}. It is parked outside.`);
    return { ok: true, car };
  }

  // ---------------------------------------------------------------- drawing

  function draw(ctx, cam, view) {
    const ordered = [...cars].sort((a, b) => (a.lane === 'back' ? 0 : 1) - (b.lane === 'back' ? 0 : 1));
    for (const car of ordered) {
      if (car.x + 300 < cam.x || car.x - 300 > cam.x + view.w) continue;
      const m = car.model;
      ctx.save();
      ctx.translate(car.x, car.y + (car.lane === 'back' ? -6 : 1));
      ctx.rotate(car.angle);
      if (car.lane === 'back') ctx.scale(0.93, 0.93);
      const charred = car.wreck > 0;
      if (charred) World.setCharred(true);
      CarModels.draw(ctx, m, {
        color: car.color, facing: car.facing, wheel: car.wheel, lights: car.lights,
        siren: car.mode === 'police' && car.driver === 'npc' ? Math.floor(clock * 4) % 2 : null,
        driver: car.driver === 'player' ? World.lineColor : car.driver === 'npc' ? '#7d7d89' : null,
        paint: World.paint, line: World.lineColor,
      });
      if (charred) World.setCharred(false);
      ctx.restore();
    }
  }

  // What to say when someone is standing at a car.
  function prompt(car) {
    if (car.owned) return `Press J to get in your ${car.model.title}`;
    if (car.model.police && !car.driver) return 'Hold J to steal the police car';
    if (car.driver === 'npc') return `Hold J to carjack the ${car.model.title}`;
    return `Hold J to steal the ${car.model.title}`;
  }

  return {
    reset, update, stream, draw, nearest, enter, exit, sell, buy, prompt, sellPrice, inSellZone, spawnPolice,
    takeEvents: () => events.splice(0),
    get driving() { return driving; },
    get cars() { return cars; },
  };
})();
