// Cars on the street: parked ones you can steal, traffic you can carjack,
// ones you buy at the dealership, and driving them (and crashing them).
const Cars = (() => {
  const SELL_RANGE = 280;       // how close to the dealership you must be to sell a car
  const CAR_FIRE_TIME = 3.5;    // seconds a wrecked car burns before it blows up
  const WRECK_TIME = 70;        // how long the burnt-out shell stays
  const DOOR_REACH = 26;        // how far beyond the bumpers you can still reach the door

  let cars = [];
  let driving = null;           // the car you are in
  let events = [];
  let thePlayer = null;
  let clock = 0;
  let drawnAt = 0;

  const rand = (min, max) => min + Math.random() * (max - min);
  // Multiplayer: the host runs every car. Guests see copies, and take one over while driving it.
  const isGuest = () => Net.active && !Net.isHost;
  const isHost = () => Net.active && Net.isHost;
  const myId = () => (Net.active ? Net.id : 0);
  let nextId = 0;
  let adoptUntil = 0;   // a new host: other players are still reconnecting to the cars they were in
  const CAR_GRAVITY = 420;   // floaty on purpose, so a hill at speed is a jump
  const approach = (v, target, step) => v < target ? Math.min(v + step, target) : Math.max(v - step, target);
  const pickWeighted = list => {
    let roll = Math.random() * list.reduce((n, [, w]) => n + w, 0);
    for (const [id, w] of list) { roll -= w; if (roll < 0) return CarModels.byId[id]; }
    return CarModels.byId.corolla;
  };

  function make(model, x, extra = {}) {
    x = World.wrap(x);
    return {
      id: ++nextId, owner: 0, model, x, y: World.groundY(x), vx: 0, facing: Math.random() < 0.5 ? -1 : 1, angle: 0, wheel: 0,
      color: model.color || CarModels.COLORS[Math.floor(Math.random() * CarModels.COLORS.length)],
      hp: model.hp, driver: null, owned: false, home: x, burning: 0, wreck: 0, honk: 0, stuck: 0,
      sf: 0, sr: 0, sfv: 0, srv: 0, vxPrev: 0, vygPrev: 0, gear: 1, rpm: 0, manual: false, stalled: false, air: false, vy: 0, vyg: 0, mode: 'parked', lane: 'front', dir: 1, bounds: null, cruise: 0, lights: false, ...extra,
    };
  }

  // The map is endless, so cars are put out a stretch at a time along the town roads
  // as you get near, and taken away again once you are far off. Cars you own stay.
  const CHUNK = 1000, NEAR = 3200, FAR = 5200;
  let chunks = new Set();
  let blocked = [];   // places a car must not be put
  let sweep = 0;

  const free = x => !World.offLimits(x) && blocked.every(([c, r]) => Math.abs(c - x) > r);
  // Not parked across a doorway you might want to walk into.
  const clearOfDoors = x => !World.shops.some(s => Math.abs(World.dx(s.x, x)) < 120) && ![-90, -45, 0, 45, 90].some(o => World.buildingNear(x + o));

  function fill(k) {
    if (isGuest()) return;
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
        if (x < span.from + 100 || x > span.to - 100 || !free(x) || !clearOfDoors(x)) continue;
        const car = make(pickWeighted(CarModels.COMMON), x, { lane: 'back', chunk: k });
        if (cars.filter(o => o.lane === 'back').every(o => Math.abs(o.x - car.x) > (o.model.length + car.model.length) / 2 + 24)) cars.push(car);
      }
    }
  }

  // Call every step with where you are (or where your plane is).
  function stream(x) {
    const around = [x, ...(isHost() ? [...Net.players.values()].map(p => p.state.x) : [])];
    for (const at of around) {
      for (let k = Math.floor((at - NEAR) / CHUNK); k <= Math.floor((at + NEAR) / CHUNK); k++) {
        if (!chunks.has(k)) { chunks.add(k); fill(k); }
      }
    }
    if (++sweep < 60) return;
    sweep = 0;
    const far = new Set([...chunks].filter(k => around.every(at => Math.abs((k + 0.5) * CHUNK - at) > FAR)));
    if (!far.size) return;
    cars = cars.filter(c => !(far.has(c.chunk) && !c.owned && c !== driving && c.mode !== 'police'));
    for (const k of far) chunks.delete(k);
  }

  function reset() {
    cars = [];
    driving = null;
    events = [];
    chunks = new Set();
    blocked = [];
    Wheelie.reset();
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
    if (amount <= 0 || car.wreck || car.burning || car.remote || car.heldBy) return;   // someone else's to work out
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
      tell(car.owner, `Your ${car.model.title} was destroyed.`);   // and that is that: no replacement
    }
  }

  // A message for whoever owns a car.
  function tell(owner, text) {
    if (owner) Net.toGuest(owner, { note: text });
    else events.push(text);
  }

  // Springs under a bike. Compression runs from 0 (resting) up to 1 (squashed) and below 0 (stretched). Bumps in the road,
  // hills, braking, acceleration and landings all push on them.
  function springs(car, dt) {
    const m = car.model;
    if (!m.bike || dt <= 0) return;
    const speed = Math.abs(car.vx), wb = m.length * 0.7;
    const rough = (x) => 0.5 * Math.sin(x * 0.19) + 0.3 * Math.sin(x * 0.53 + 1) + 0.2 * Math.sin(x * 1.3 + 2);
    const road = Math.min(1, speed / 250) * 0.3;
    const ax = ((car.vx - (car.vxPrev || 0)) / dt) * (car.facing || 1);                  // forward acceleration
    const climb = ((car.vyg || 0) - (car.vygPrev || 0)) / dt;                           // the ground curving under us
    car.vxPrev = car.vx; car.vygPrev = car.vyg || 0;
    const pitch = Math.max(-0.5, Math.min(0.5, ax * 0.0011));                           // squat on the throttle, dive on the brakes
    const bump = Math.max(-0.4, Math.min(0.5, -climb * 0.0003));
    let uF = road * rough(car.x + wb / 2) - pitch + bump, uR = road * rough(car.x - wb / 2) + pitch + bump;
    if (car.air) { uF = -0.35; uR = -0.35; }
    else if (car.tilt > 0.12 && !car.flop) { uF = -0.5; uR += 0.3; }   // up on the back wheel: the fork hangs, the rear squats
    const k = 190, c = 13;
    car.sfv += (-k * (car.sf - uF) - c * car.sfv) * dt; car.sf += car.sfv * dt;
    car.srv += (-k * (car.sr - uR) - c * car.srv) * dt; car.sr += car.srv * dt;
    car.sf = Math.max(-0.7, Math.min(1.2, car.sf)); car.sr = Math.max(-0.7, Math.min(1.2, car.sr));
  }

  // Back on the ground after a jump: a hard landing hurts.
  function land(car, gy) {
    const hit = car.vy;
    car.air = false; car.vy = 0; car.vyg = 0; car.y = gy;
    car.sfv += hit * 0.0045; car.srv += hit * 0.0045;   // the springs take the hit
    if (hit > 260) {
      sparks(car, car.x, Math.min(14, Math.round(hit / 60)));
      Crash.smoke(car.x, car.y - 3, 10);
      Crash.bump(Math.min(14, hit / 55));
      if (hit > 640) damage(car, (hit - 600) * 0.06, car.byPlayer || car === driving);
    }
  }

  // ---- wheelies: the balancing is in wheelie.js. Go over backwards and the bike loops out:
  // you come off, and the bike is damaged.
  function wheelie(car, intent, brake, dt) {
    const ctl = { pull: intent.clutch, move: intent.move, brake, trick: intent.crouch };
    if (Wheelie.step(car, ctl, dt) === 'loop') loopOut(car);
  }

  function loopOut(car) {
    const speed = Math.abs(car.vx);
    const lost = Wheelie.drop(car);
    car.tilt = Wheelie.LOOP_OUT;
    car.flop = 0;
    // The bike takes a beating (harder the faster you were going), and the rider is thrown off.
    damage(car, Math.round(car.model.hp * 0.12 + speed / 100), true);
    Crash.bump(Math.min(14, 6 + speed / 90));
    sparks(car, World.wrap(car.x - car.facing * length(car) * 0.4), 8);
    Crash.smoke(car.x - car.facing * length(car) * 0.4, car.y - 8, 12);
    if (driving === car) {
      bailOut(car, true);
      NPCs.hurtPlayer(thePlayer, Math.round(2 + speed / 150), car.x);
      events.push('You looped out!' + (lost >= 8 ? ` That was ${lost} m, for nothing.` : '') + (car.owned ? ' Your bike is worse for it.' : ''));
    }
  }

  // The bike falls over backwards and stands up again a moment later.
  function flopping(car, dt) {
    car.flop += dt;
    const t = car.flop;
    const over = Wheelie.LOOP_OUT;
    car.tilt = t < 0.35 ? over + (2.0 - over) * (t / 0.35) : t < 2.0 ? 2.0 : t < 2.4 ? 2.0 * (1 - (t - 2.0) / 0.4) : 0;
    if (t >= 2.4) { car.flop = null; car.tilt = 0; }
  }

  // The player gets out. force = thrown out (a crash, a fire).
  function exit(player, force = false) {
    const car = driving;
    if (!car) return;
    driving = null;
    car.driver = null;
    car.parkSoon = true;
    Wheelie.drop(car);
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
    if (car.claimed) {   // hand it back to the host
      Net.toHost({ leave: [car.netId, car.x, car.vx, car.facing, car.hp, car.flop != null ? 1 : 0] });   // the last one: it looped out
      Object.assign(car, { claimed: false, remote: true, aimAt: { x: car.x, y: car.y }, handedBack: performance.now() });
    }
    if (force) NPCs.hurtPlayer(player, 12, car.x);
  }
  const bailOut = (car, force) => { if (driving === car) exit(thePlayer, force); };

  // A carjacking: the driver is dragged out. A civilian runs for it; a police officer fights.
  function dragOut(car, thief) {
    if (car.driver !== 'npc') return;
    const doorX = car.x - car.facing * (car.model.length / 2 + 10);
    if (car.mode === 'police') NPCs.dispatchOfficer(doorX, 'cop', thief);
    else NPCs.spawnCivilian(doorX, 'flee');
  }

  function enter(player, car) {
    if (car.remote) {   // drive it here, and have the host follow along
      Net.toHost({ enter: car.netId });
      Object.assign(car, { remote: false, claimed: true });
    } else dragOut(car, 0);
    car.lastDriver = 0;   // the number of the last guest to drive it: you are not one
    car.parkSoon = false;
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
      if (!alive(car) || car.flop != null || car.storyCar || (car.driver && !(car.driver === 'npc' && Math.abs(car.vx) < 45))) continue;
      const gap = Math.abs(World.dx(car.x, player.x));
      if (gap < length(car) / 2 + DOOR_REACH && gap < bestGap) { best = car; bestGap = gap; }
    }
    return best;
  }

  // ---------------------------------------------------------------- moving

  // ---- gearbox. Each gear can carry the car up to a share of its top speed.
  const RATIOS_5 = [0, 0.2, 0.37, 0.56, 0.77, 1];
  const RATIOS_6 = [0, 0.16, 0.29, 0.43, 0.59, 0.78, 1];
  const ratios = m => (m.mph >= 149 ? RATIOS_6 : RATIOS_5);   // the really fast ones get a sixth gear
  const topGear = m => ratios(m).length - 1;
  const gearTop = (car, g = car.gear) => car.model.top * ratios(car.model)[g];
  const autoGear = car => {                     // the lowest gear with room left
    const R = ratios(car.model), v = Math.abs(car.vx);
    let g = car.gear || 1;
    while (g < R.length - 1 && v > car.model.top * R[g] * 0.93) g++;
    while (g > 1 && v < car.model.top * R[g - 1] * 0.7) g--;
    return g;
  };
  // What the dashboard shows.
  function dash(car) {
    const m = car.model;
    const mph = Math.round(Speed.mph(Math.abs(car.vx)));
    if (m.bike) return { mph, text: `${mph} mph`, hint: 'A/D or ←/→ drive · hold Q to wheelie, tap to balance · S trick · Space brake · J get out' };
    const rpm = Math.round(900 + (car.rpm || 0) * 6600);
    if (!car.manual) return { mph, text: `${mph} mph · AUTO D${car.gear || 1} · ${rpm} rpm`, hint: 'A/D or ←/→ drive · Space brake · R manual · J get out · Esc menu' };
    const state = car.stalled ? ' · STALLED (hold Q)' : car.grind > 0 ? ' · hold Q to shift!' : '';
    return { mph, text: `${mph} mph · MANUAL gear ${car.gear} · ${rpm} rpm${state}`, hint: 'A/D gas · hold Q clutch · ↑/↓ shift · Space brake · R auto · J get out' };
  }

  // Four-wheel drive keeps more of its grip on ice, and trucks have low-gear grunt to pull away uphill.
  const traction = (m, grip) => (m.awd ? 0.8 + 0.2 * grip : 0.5 + 0.5 * grip);
  const grunt = (m, speed) => 1 + (m.crawl || 0) * Math.max(0, 1 - speed / (m.top * 0.3));

  function drive(car, move, brake, dt, ctl = {}) {
    const m = car.model;
    let v = car.vx;
    const grip = World.grip;   // on ice you slide: brakes and tyres bite less
    const manual = car.manual && !m.bike;
    const R = ratios(m);
    if (!car.gear) car.gear = 1;
    car.grind = Math.max(0, (car.grind || 0) - dt);
    if (!manual) {
      car.stalled = false;
      car.gear = m.bike ? 1 : autoGear(car);
      if (brake) v = approach(v, 0, 1100 * grip * dt);
      else if (move !== 0) {
        if (v * move < 0) v = approach(v, 0, 1300 * grip * dt);   // brake first, then reverse
        else {
          const room = Math.max(0.12, 1 - Math.abs(v) / m.top);
          v = Math.max(-m.top, Math.min(m.top, v + move * m.accel * room * traction(m, grip) * grunt(m, Math.abs(v)) * dt));
        }
      } else {
        v = approach(v, 0, (55 + Math.abs(v) * 0.25) * grip * dt);   // coasting
      }
      const gt = Math.max(1, gearTop(car));
      car.rpm = approach(car.rpm || 0, move ? Math.min(1, 0.2 + 0.8 * Math.abs(v) / gt) : 0.15 + 0.5 * Math.abs(v) / gt, 3 * dt);
    } else {
      // shifting needs the clutch in
      if (ctl.shiftUp || ctl.shiftDown) {
        if (ctl.clutch || Math.abs(v) < 30) car.gear = Math.max(1, Math.min(R.length - 1, car.gear + (ctl.shiftUp ? 1 : -1)));
        else car.grind = 0.8;
      }
      if (ctl.clutch) car.stalled = false;
      const gt = gearTop(car);
      const speed = Math.abs(v);
      const engaged = !ctl.clutch && !car.stalled;
      if (engaged && car.gear >= 2 && move !== 0 && speed < gt * 0.12) car.stalled = true;   // too high a gear for this speed
      if (car.stalled) car.stalled = !(ctl.clutch);
      if (brake) v = approach(v, 0, 1100 * grip * dt);
      else if (move !== 0 && engaged && !car.stalled) {
        if (v * move < 0) v = approach(v, 0, 1300 * grip * dt);
        else if (speed < gt) {
          const room = Math.max(0.1, 1 - speed / gt);
          v += move * m.accel * room * (1.55 - R[car.gear]) * traction(m, grip) * grunt(m, speed) * dt;
          if (Math.abs(v) > gt) v = Math.sign(v) * gt;
        } else v = approach(v, Math.sign(v) * gt, 500 * dt);       // rev limiter
      } else {
        // coasting, or clutch in: the engine brakes you when it is connected
        const eb = engaged && !car.stalled ? 40 + (1 - R[car.gear]) * 110 : 0;
        v = approach(v, 0, (55 + speed * 0.25 + eb) * grip * dt);
      }
      // downshifted too far: the engine screams and drags you down
      if (engaged && !car.stalled && Math.abs(v) > gt * 1.06) {
        v = approach(v, Math.sign(v) * gt, 900 * dt);
        if (Math.random() < dt * 20) Crash.smoke(car.x - car.facing * length(car) * 0.4, car.y - 6, 5);
      }
      const free = ctl.clutch || car.stalled || car.gear < 1;
      const target = car.stalled ? 0 : free ? (move ? 0.95 : 0.15) : 0.12 + 0.88 * Math.min(1.1, Math.abs(v) / Math.max(1, gt));
      car.rpm = approach(car.rpm || 0, Math.min(1, target), 4 * dt);
    }
    const slope = (World.groundY(car.x + 12) - World.groundY(car.x - 12)) / 24;
    v += slope * 420 * dt;        // rolls downhill
    car.vx = v;
    if (Math.abs(v) > 25) car.facing = Math.sign(v);
    else if (move) car.facing = move;
  }

  // Traffic: cruise along, slow for people in the way (not players), turn round at the ends.
  function traffic(car, dt) {
    const reach = 50 + (Math.abs(car.vx) * 0.65) / World.grip + length(car) / 2;   // stops sooner when it is slippery
    let blocked = false;
    for (const b of NPCs.bodies()) {   // never for players: traffic drives on with you in the road
      const gap = World.dx(car.x, b.x) * car.dir;
      if (gap > 0 && gap < reach && Math.abs(b.y - car.y) < 40 && Player.layerOf(b) === 0) { blocked = true; break; }
    }
    if (!blocked) {
      for (const other of cars) {
        if (other === car || other.lane === 'back' || other.driver === 'player') continue;   // never waits for a driver
        const gap = World.dx(car.x, other.x) * car.dir;
        if (gap > 0 && gap < reach + length(other) / 2) { blocked = true; break; }
      }
    }
    car.stuck = blocked ? car.stuck + dt : 0;
    car.honk = Math.max(0, car.honk - dt);
    if (blocked && car.honk === 0 && car.stuck > 1.2) {
      NPCs.say(car.x, car.y - car.model.height - 16, 'Beep!', '#555');
      car.honk = 3.5;
    }
    if (car.stuck > 9) { car.dir *= -1; car.stuck = 0; }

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
    const suspect = thePlayer && Others.targets(thePlayer, true).find(t => t.id === (car.for || 0));
    const p = suspect?.who;
    // Five stars: always. From two stars: while you are driving, and once a car is on you it stays on you.
    const hunting = p && (suspect.level >= 5 || (suspect.level >= 2 && (p.inCar || car.engaged)));
    if (hunting && p.inCar) car.engaged = true;
    const chase = hunting && !p.inHome && !p.inPrison && !p.inShop && !suspect.down;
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
        NPCs.dispatchOfficer(car.x + side * (car.model.length / 2 + 10), 'cop', car.for);
        NPCs.dispatchOfficer(car.x - side * (car.model.length / 2 + 10), 'cop', car.for);
        car.driver = null;
        car.mode = 'parked';
        car.lane = 'front';
      }
    } else {
      drive(car, Math.sign(gap) || 1, false, dt);
    }
  }

  // Send a patrol car at you from off screen.
  function spawnPolice(x, forId = 0) {
    const car = make(CarModels.byId.police, x, { mode: 'police', driver: 'npc', for: forId });
    car.facing = Math.sign(World.dx(car.x, thePlayer ? thePlayer.x : x)) || 1;
    cars.push(car);
    return car;
  }

  // A car with a player at the wheel drives straight past the others, so nobody gets stuck behind anyone.
  // Running into a police car or a story chase car still damages you both, once each time.
  function ram(a, b, side) {
    const other = a.driver === 'player' ? b : a;
    const target = other.storyCar || (other.mode === 'police' && other.driver === 'npc');
    const closing = (a.vx - b.vx) * side;
    if (!target || closing <= 90 || other.rammed > clock) return;
    other.rammed = clock + 1;
    const hit = (closing - 80) * 0.09;
    damage(a, hit, b.driver === 'player');
    damage(b, hit, a.driver === 'player');
    sparks(a, World.wrap(a.x + side * length(a) / 2), 6);
    Crash.bump(Math.min(14, closing / 50));
  }

  // Fences stop cars dead, and traffic bumps into each other.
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
        if (a.driver === 'player' || b.driver === 'player') { ram(a, b, side); continue; }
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
    if (driving && intent.trans && !driving.model.bike) {
      driving.manual = !driving.manual;
      if (driving.manual) { driving.gear = autoGear(driving); driving.stalled = false; }
    }
    if (isHost() && performance.now() < adoptUntil) reclaim();
    for (const car of cars) {
      car.laneT = approach(car.laneT ?? (car.lane === 'back' ? 1 : 0), car.lane === 'back' ? 1 : 0, 3 * dt);   // slides between the road and the kerb
      if (car.remote) { glide(car, dt); continue; }
      if (Rules.frozen && car !== driving) continue;   // god mode: only yours moves
      if (car.flop !== null && car.flop !== undefined) flopping(car, dt);
      else if (car.tilt && car !== driving) { car.tilt = Math.max(0, car.tilt - 1.5 * dt); car.wspin = 0; }   // nobody on it: the front wheel drops
      // A car you got out of pulls in to the kerb once it has stopped, so traffic can get by.
      if (car.parkSoon && !car.driver && !car.heldBy && car !== driving && !car.air && !car.wreck && !car.burning) {
        car.parkWait = Math.abs(car.vx) < 40 ? (car.parkWait || 0) + dt : 0;
        if (car.parkWait > 0.6) {
          car.parkSoon = false;
          car.parkWait = 0;
          car.lane = 'back';
          if (car.mode === 'player') car.mode = 'parked';
        }
      }
      if (car.heldBy && follow(car)) continue;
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
        const manual = car.manual && !car.model.bike;
        const brake = Boolean(manual ? intent.handbrake : intent.up);
        if (car.model.bike) wheelie(car, intent, brake, dt);
        if (!car.air) drive(car, intent.move, brake, dt, intent);
        // Hold the handbrake and turn: smoke from the tyres.
        if (brake && !car.air && Math.abs(car.vx) > 150 && Math.random() < dt * 30) Crash.smoke(car.x, car.y - 4, 8);
      } else if (car.mode === 'police' && car.driver === 'npc') {
        policeDrive(car, dt);
      } else if (car.mode === 'traffic' && car.driver === 'npc') {
        traffic(car, dt);
      } else if (car.mode === 'story') {
        // Story Mode drives this one (a getaway car, a race rival): it says how fast, every step.
        car.vx = approach(car.vx, car.storyVx || 0, (car.storyAccel || 900) * dt);
        if (Math.abs(car.vx) > 25) car.facing = Math.sign(car.vx);
        const gt = Math.max(1, gearTop(car));
        car.rpm = Math.min(1, 0.2 + 0.8 * Math.abs(car.vx) / gt);
      } else {
        car.vx = approach(car.vx, 0, 700 * dt);   // parked: the handbrake is on
      }

      if (car.hp < car.model.hp * 0.4 && !car.wreck && Math.random() < dt * (car.hp < car.model.hp * 0.2 ? 14 : 5)) {
        Crash.smoke(car.x + car.facing * length(car) * 0.3, car.y - car.model.height * 0.7, 10);
      }

      car.x = World.wrap(car.x + car.vx * dt);
      const slope = (World.groundY(car.x + 14) - World.groundY(car.x - 14)) / 28;
      const gy = World.groundY(car.x);
      if (car.air) {
        // in the air: gravity, and the nose follows the way it is going
        car.vy += CAR_GRAVITY * dt;
        car.y += car.vy * dt;
        const want = Math.abs(car.vx) > 20 ? Math.atan(car.vy / car.vx) * 0.9 : 0;
        car.angle += (want - car.angle) * Math.min(1, 5 * dt);
        if (car.y >= gy) land(car, gy);
      } else {
        // The ground may fall away faster than the car does: the car carries on upwards and you get air.
        const vyg = car.vyg || 0, ball = car.y + vyg * dt + 0.5 * CAR_GRAVITY * dt * dt;
        if (car === driving && vyg < -60 && Math.abs(car.vx) > 280 && ball < gy - 0.03) {
          car.air = true; car.vy = vyg * 1.12; car.y = ball; car.vyg = 0;
          Crash.smoke(car.x, car.y, 6);
        } else {
          car.vyg = Math.abs(gy - car.y) > 30 ? 0 : (gy - car.y) / dt;
          car.y = gy;
          car.angle = Math.atan(slope) * 0.9;
        }
      }
      car.wheel += (car.vx * dt) / car.model.radius;
      springs(car, dt);
      car.lights = World.dark;
    }
    collide(dt);
    for (const car of cars) if (!car.air && !car.remote && !car.heldBy) car.y = World.groundY(car.x);
    cars = cars.filter(c => !(c.leave && c !== driving));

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
    if (car.owned || car.mode === 'police' || car.storyCar) { cars = cars.filter(c => c !== car); return; }   // gone for good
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
    // A guest is only paid once the host has taken the car away, so it cannot be sold twice.
    if (isGuest()) Net.toHost({ sell: car.netId });
    else paid(price, car.model);
    return price;
  }

  function paid(price, model) {
    NPCs.earn(price);
    events.push(`Sold the ${model.title} for $${price}.`);
  }

  // God mode: a car of any model, dropped beside the player, free.
  function spawnAt(id, x, exact = false) {
    const model = CarModels.byId[id];
    if (!model) return null;
    const side = 1;
    x = World.wrap(x);
    for (let tries = 0; !exact && tries < 8 && cars.some(c => Math.abs(World.dx(c.x, x)) < (c.model.length + model.length) / 2 + 12); tries++) x += side * (model.length + 24);
    const car = make(model, x, { owned: true, color: model.bike ? model.color : CarModels.COLORS[Math.floor(Math.random() * 4)] });
    car.facing = side;
    cars.push(car);
    return car;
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
    if (isGuest()) Net.toHost({ buy: [model.id, car.x, car.color, side] });
    else cars.push(car);
    events.push(`Bought a ${model.title} for $${model.price}. It is parked outside.`);
    return { ok: true, car };
  }

  // ---------------------------------------------------------------- multiplayer

  const SHARE_RANGE = 2600, SHARE_MOST = 50;
  const round = v => Math.round(v * 100) / 100;
  const MODES = ['parked', 'traffic', 'player', 'police'];

  // Yours to get into without stealing it. (The host's list holds other players' cars too.)
  const mine = car => car.owned && !(isHost() && car.owner);

  // You have become the host: the copies are now yours to run.
  function adopt(oldId) {
    adoptUntil = performance.now() + 15000;
    const near = thePlayer?.x ?? World.spawnX;
    chunks = new Set([...chunks].filter(k => Math.abs((k + 0.5) * CHUNK - near) < SHARE_RANGE));
    for (const car of cars) {
      if (!car.netId) continue;
      nextId = Math.max(nextId, car.netId);
      Object.assign(car, { id: car.netId, remote: false, claimed: false, chunk: Math.floor(car.x / CHUNK) });
      chunks.add(car.chunk);
      // The old host's cars are nobody's now.
      car.owned = car.owner > 0;
      car.owner = car.owner === oldId ? 0 : Math.max(0, car.owner);
      if (car === driving) continue;
      if (car.driver === 'player') car.driver = null;
      if (car.mode === 'traffic' && car.driver === 'npc') {
        const road = World.roadSpansIn(car.x - 1, car.x + 1)[0];
        if (road) Object.assign(car, { bounds: [road.from + 80, road.to - 80], dir: car.facing, cruise: rand(150, 240) });
        else Object.assign(car, { mode: 'parked', driver: null });
      }
    }
  }

  // Host: notice the cars that reconnecting players are still driving.
  function reclaim() {
    for (const guest of Others.proxies()) {
      const car = cars.find(c => c.id === guest.car?.id);
      if (car && !car.heldBy && car !== driving) Object.assign(car, { driver: 'player', mode: 'player', lane: 'front', heldBy: guest.id, lastDriver: guest.id, heldAt: performance.now() });
    }
  }

  // Host: a car a guest is driving goes where they say. False once they have left the game.
  function follow(car) {
    const guest = Others.proxies().find(g => g.id === car.heldBy);
    const state = guest?.car;
    if (!guest || (state?.id !== car.id && performance.now() - car.heldAt > 1500)) {
      car.heldBy = 0;
      car.driver = null;
      return false;
    }
    if (state?.id === car.id) {
      car.vx = Math.max(-2000, Math.min(2000, guest.vx));
      Object.assign(car, { x: World.wrap(guest.x), y: guest.y, facing: state.facing, angle: state.angle, wheel: state.wheel,
        tilt: state.tilt || 0, trick: state.trick || 0, sf: state.sf, sr: state.sr, lights: state.lights, hp: Math.min(car.hp, Math.max(1, state.hp)) });
    }
    return true;
  }

  function glide(car, dt) {
    const t = 1 - Math.exp(-14 * dt);
    car.aimAt.x = World.wrap(car.aimAt.x + car.vx * dt);
    car.x = World.wrap(car.x + World.dx(car.x, car.aimAt.x) * t);
    car.y += (car.aimAt.y - car.y) * t;
    car.wheel += (car.vx * dt) / car.model.radius;
    if (car.tiltAim !== undefined) car.tilt = (car.tilt || 0) + (car.tiltAim - (car.tilt || 0)) * t;   // the front wheel, as the host says
  }

  // Host: the cars around one guest, apart from the one they are driving.
  function snapshot(x, guestId) {
    const gap = c => Math.abs(World.dx(x, c.x));
    return cars.filter(c => c.heldBy !== guestId && gap(c) < SHARE_RANGE)
      .sort((a, b) => gap(a) - gap(b)).slice(0, SHARE_MOST)
      .map(c => [c.id, c.model.id, c.color, c.driver || '', c.mode, c.lane,
        ...[c.owned ? c.owner : -1, c.x, c.y, c.vx, c.facing, c.angle, c.wheel, c.hp, c.wreck, c.burning, c.lights ? 1 : 0, c.sf, c.sr].map(round)]);
  }

  // Host: which bikes are up on one wheel (car id -> radians), and who is showing off on one, sent along with the cars.
  function snapshotTilts(x, guestId) {
    const tilts = {};
    for (const c of cars) if (c.tilt > 0.01 && c.heldBy !== guestId && Math.abs(World.dx(x, c.x)) < SHARE_RANGE) tilts[c.id] = round(c.tilt);
    return tilts;
  }
  function snapshotTricks(x, guestId) {
    const tricks = {};
    for (const c of cars) if (c.trick && c.heldBy !== guestId && Math.abs(World.dx(x, c.x)) < SHARE_RANGE) tricks[c.id] = c.trick;
    return tricks;
  }

  // Guest: tilt the bikes the host says are on one wheel, and let the rest down.
  function syncTilt(tilts, tricks) {
    if (!isGuest() || !tilts || typeof tilts !== 'object') return;
    for (const c of cars) {
      if (!c.remote || !c.netId) continue;
      const v = Number(tilts[c.netId]);
      c.tiltAim = Number.isFinite(v) ? Math.max(0, Math.min(2.6, v)) : 0;
      const trick = tricks && tricks[c.netId];
      c.trick = trick === 1 || trick === 2 ? trick : 0;
    }
  }

  const known = id => Object.prototype.hasOwnProperty.call(CarModels.byId, id);
  const colour = v => (typeof v === 'string' && /^#[0-9a-f]{3,8}$/i.test(v) ? v : '#888888');

  // Guest: bring the copies up to date.
  function sync(list) {
    if (!isGuest() || !Array.isArray(list)) return;
    const have = new Map(cars.filter(c => c.netId).map(c => [c.netId, c]));
    const next = cars.filter(c => !c.remote);
    for (const row of list.slice(0, SHARE_MOST)) {
      if (!Array.isArray(row)) continue;
      const [netId, modelId, color, driver, mode, lane, ...numbers] = row;
      if (!known(modelId) || !MODES.includes(mode) || numbers.length !== 13 || !numbers.every(Number.isFinite)) continue;
      const [owner, x, y, vx, facing, angle, wheel, hp, wreck, burning, lights, sf, sr] = numbers;
      let car = have.get(netId);
      if (car?.claimed) continue;
      if (!car) car = Object.assign(make(CarModels.byId[modelId], x), { netId, remote: true, y, wheel });
      Object.assign(car, { owner, model: CarModels.byId[modelId], color: colour(color), driver: driver === 'npc' || driver === 'player' ? driver : null,
        mode, lane: lane === 'back' ? 'back' : 'front', owned: owner === myId(), vx, facing: facing < 0 ? -1 : 1, angle, hp, wreck, burning,
        lights: Boolean(lights), sf, sr, aimAt: { x, y } });
      next.push(car);
    }
    for (const c of have.values()) if (performance.now() - c.handedBack < 600 && !next.includes(c)) next.push(c);
    cars = next;
  }

  // Host: what a guest did with a car. Checked, since it comes from another computer.
  function fromGuest(guest, message) {
    const near = (x, range) => Math.abs(World.dx(guest.x, x)) < range;
    const find = id => cars.find(c => c.id === id);
    const { enter: take, leave, sell: sold, buy: bought } = message;
    if (take !== undefined) {
      const car = find(take);
      if (!car || !near(car.x, 300) || !alive(car) || car.heldBy || car === driving) { Net.toGuest(guest.id, { kick: take }); return; }
      dragOut(car, guest.id);
      Object.assign(car, { driver: 'player', mode: 'player', lane: 'front', heldBy: guest.id, lastDriver: guest.id, heldAt: performance.now() });
    } else if (Array.isArray(leave) && leave.every(Number.isFinite)) {
      const [id, x, vx, facing, hp, looped] = leave;
      const car = find(id);
      if (!car || car.heldBy !== guest.id) return;
      car.parkSoon = true;
      Object.assign(car, { heldBy: 0, driver: null, facing: facing < 0 ? -1 : 1, vx: Math.max(-2000, Math.min(2000, vx)), hp: Math.max(0, Math.min(car.hp, hp)) });
      if (near(x, 500)) car.x = World.wrap(x);
      car.y = World.groundY(car.x);
      if (looped === 1 && car.model.bike) Object.assign(car, { flop: 0, tilt: Wheelie.LOOP_OUT });   // the guest looped out: it falls over here for everyone
      if (car.hp <= 0) car.burning = CAR_FIRE_TIME;
    } else if (sold !== undefined) {
      // Stolen cars can be sold too: what counts is that they were the last to drive it.
      const car = find(sold);
      if (!car || car === driving || car.heldBy || !alive(car) || !inSellZone(car)) return;
      if (car.lastDriver !== guest.id && !(car.owned && car.owner === guest.id)) return;
      cars = cars.filter(c => c !== car);
      Net.toGuest(guest.id, { paid: [sellPrice(car), car.model.id] });
    } else if (Array.isArray(bought)) {
      const [modelId, x, color, facing] = bought;
      if (!known(modelId) || !Number.isFinite(x) || cars.filter(c => c.owned && c.owner === guest.id).length >= 6) return;
      const car = make(CarModels.byId[modelId], x, { owned: true, owner: guest.id, color: colour(color) });
      car.facing = facing < 0 ? -1 : 1;
      cars.push(car);
    }
  }

  // Guest: the host's word about your own cars.
  function fromHost(message) {
    if (typeof message.note === 'string') events.push(message.note.slice(0, 100));
    const sale = message.paid;
    if (Array.isArray(sale) && Number.isFinite(sale[0]) && known(sale[1])) paid(sale[0], CarModels.byId[sale[1]]);
    if (message.kick !== undefined && driving?.netId === message.kick && thePlayer) {
      const car = driving;
      car.claimed = false;
      exit(thePlayer);
      Object.assign(car, { remote: true, aimAt: { x: car.x, y: car.y } });
    }
  }

  // Host: a guest's plane or explosion damages the cars there.
  function blast(x, amount, byPlayer = false) {
    for (const car of cars) if (Math.abs(World.dx(x, car.x)) < 160) damage(car, amount, byPlayer);
  }

  // Is there a car at this spot? (Not the one you are in.)
  const at = (x, y) => cars.some(c => c !== driving && Math.abs(World.dx(x, c.x)) < length(c) / 2 && y > c.y - c.model.height && y < c.y + 4);

  // ---------------------------------------------------------------- drawing

  function draw(ctx, cam, view) {
    const depth = c => (c.driver === 'player' ? 2 : c.lane === 'back' ? 0 : 1);   // yours is drawn in front as you pass
    const ordered = [...cars].sort((a, b) => depth(a) - depth(b));
    for (const car of ordered) {
      if (car.x + 300 < cam.x || car.x - 300 > cam.x + view.w) continue;
      const m = car.model;
      ctx.save();
      const kerb = car.laneT ?? (car.lane === 'back' ? 1 : 0);
      ctx.translate(car.x, car.y + 1 - 7 * kerb);
      ctx.rotate(car.angle);
      ctx.scale(1 - 0.07 * kerb, 1 - 0.07 * kerb);
      if (car.tilt) {   // up on the back wheel: turn about where it meets the road
        const rear = -car.facing * length(car) * 0.33;
        ctx.translate(rear, 0);
        ctx.rotate(-car.tilt * car.facing);
        ctx.translate(-rear, 0);
      }
      const charred = car.wreck > 0;
      if (charred) World.setCharred(true);
      CarModels.draw(ctx, m, {
        color: car.color, facing: car.facing, wheel: car.wheel, susF: car.sf, susR: car.sr, lights: car.lights,
        tilt: car.tilt || 0, trick: car.trick || 0,
        siren: car.mode === 'police' && car.driver === 'npc' ? Math.floor(clock * 4) % 2 : null,
        driver: car.driver === 'player' ? World.lineColor : car.driver === 'npc' ? '#7d7d89' : null,
        paint: World.paint, line: World.lineColor,
      });
      if (charred) World.setCharred(false);
      ctx.restore();
    }
    Wheelie.draw(ctx, driving && driving.model.bike ? driving : null, Math.min(0.1, clock - drawnAt));
    drawnAt = clock;
  }

  // What to say when someone is standing at a car.
  function prompt(car) {
    if (mine(car)) return `Press J to get in your ${car.model.title}`;
    if (car.model.police && !car.driver) return 'Hold J to steal the police car';
    if (car.driver === 'npc') return `Hold J to carjack the ${car.model.title}`;
    return `Hold J to steal the ${car.model.title}`;
  }

  return {
    reset, update, dash, stream, draw, mine, adopt, snapshot, sync, fromGuest, fromHost, snapshotTilts, snapshotTricks, syncTilt, blast, at, nearest, enter, exit, sell, buy, spawnAt, prompt, sellPrice, inSellZone, spawnPolice,
    takeEvents: () => events.splice(0),
    // Story Mode: a car it drives itself (never yours to steal), and taking such cars away again.
    storyCar(id, x, extra = {}) {
      const model = CarModels.byId[id];
      if (!model) return null;
      const car = make(model, x, { storyCar: true, mode: 'story', driver: 'npc', lane: 'front', storyVx: 0, ...extra });
      cars.push(car);
      return car;
    },
    remove(test) { cars = cars.filter(c => c === driving || !test(c)); },
    get driving() { return driving; },
    get cars() { return cars; },
  };
})();
