// The planes on the map: where they are parked, flying them and crashing them.
const Planes = (() => {
  const { MODELS, size, draw: drawModel } = PlaneModels;
  const FLEET = MODELS.filter(m => !m.story);   // what airlines fly (Story Mode's own planes are lent, never parked)
  // Flight model: thrust, drag, gravity and lift act on the plane's speed and its flight path.
  // A model's `pace` scales the speeds, gravity and heights below, so a quicker plane handles like a slow one.
  const G = 420;                 // gravity (game units per second squared)
  const ENGINE = 1.2;            // full thrust, as a multiple of the model's accel (drag balances it at top speed)
  const GEAR_DRAG = 1.8;         // wheels out: extra drag
  const A_STALL = 0.3;           // nose this far above the flight path and the wings stall
  const MAX_G = 3.2;             // the most lift the airframe can take, in G
  const SPOOL_RATE = 0.55;       // engines take a moment to spool up or down (whole range per second)
  const THROTTLE_RATE = 1.2;     // how fast the throttle lever moves (whole range per second)
  const PITCH_RATE = 1.0;        // how fast the nose swings while you hold a pitch key (at full control authority)
  const LEVEL_RATE = 0.9;        // how fast the nose follows the autotrim when you let go
  const LEVEL_ASSIST = 0.6;      // hands off: how firmly the plane eases back toward level flight
  const STALL_FRACTION = 0.68;   // stall speed as a share of takeoff speed
  const GEAR_STALL = 0.5;        // ...but with the wheels down (and flaps out) they can fly slower
  const GLIDE_ANGLE = 0.1;       // landing with the throttle low: it settles onto this descent angle
  const CLIMB_ANGLE = 0.2;       // after takeoff, it holds this climb angle
  const ROTATE_PITCH = 0.2;      // nose angle when rotating on the runway
  const ROTATE_RATE = 0.35;      // how fast the nose comes up on the runway
  const ROLL_FRICTION = 22;      // speed lost per second just rolling on the wheels
  const TAIL_STRIKE = 0.6;       // nose this high on touchdown and it is a crash
  const AUTO_GEAR = 150;         // low and slowing with the wheels up: they come down by themselves
  const FLARE_HEIGHT = 90;       // the plane eases the descent out by itself when landing, from this high
  const CRASH_FALL = 320;        // sinking faster than this on touchdown is a crash
  const BELLY_FALL = 170;        // gear up, but touching down gently and level: a belly landing you can walk away from
  const BELLY_PITCH = 0.22;
  const STEEP = 0.5;             // rolling into a rise steeper than this at speed is a crash
  const CRASH_PITCH = 0.45;      // so is landing nose-down by more than this
  const CLIMB_OUT = 560;         // after takeoff, it climbs this high by itself (above the tallest buildings in town)
  const TURN_SPEED = 3.5;        // how quickly the plane swings round when turning back

  const approach = (v, target, step) => v < target ? Math.min(v + step, target) : Math.max(v - step, target);
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  // Move an angle toward a target by the shorter way round.
  const approachAngle = (a, target, step) => wrap(a + Math.max(-step, Math.min(step, wrap(target - a))));
  const clampTo = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  // Lift (in game units of acceleration) for a given angle of attack: grows with speed squared and with the
  // angle, until the wings stall and it collapses.
  function liftFor(speed, stall, aoa, gravity) {
    let cl = clampTo(aoa / A_STALL, -1, 1);
    if (Math.abs(aoa) > A_STALL) cl = Math.sign(aoa) * Math.max(0.3, 1 - (Math.abs(aoa) - A_STALL) * 3);
    return clampTo(gravity * (speed / stall) ** 2 * cl, -MAX_G * gravity, MAX_G * gravity);
  }

  let fleet = [];
  let crashes = [];   // reports not yet collected by the game

  // Multiplayer: the host runs every plane. Guests see copies, and take one over while flying it.
  const isGuest = () => Net.active && !Net.isHost;
  const isHost = () => Net.active && Net.isHost;
  let nextId = 0;
  let ownPlane = null;   // the one you are flying
  let adoptUntil = 0;    // a new host: other players are still reconnecting to their planes

  // Park planes nose to tail inside every airport, cycling through all models.
  function reset() {
    fleet = [];
    crashes = [];
    parkedAt = new Set();
    airfields = new Map();
    flights = [];
    overflightIn = 10 + Math.random() * 10;
    Crash.clear();
    stream(World.spawnX);
  }

  // The map is endless: each airport is filled with planes the first time you get near it.
  let parkedAt = new Set();
  function stream(x) {
    watchers = [x, ...(isHost() ? [...Net.players.values()].map(p => p.state.x) : [])];
    if (isGuest()) return;
    for (const airport of watchers.flatMap(at => World.airportsIn(at - 7000, at + 7000))) {
      if (parkedAt.has(airport.i)) continue;
      parkedAt.add(airport.i);
      let n = World.settings.seed + Math.abs(airport.i) * 5;
      let at = airport.from + 120;
      while (true) {
        const model = FLEET[n % FLEET.length];
        const { length } = size(model);
        // Parked in the first half; the rest of the strip is kept clear to take off and land on.
        if (at + length > airport.from + (airport.to - airport.from) * 0.55) break;
        fleet.push(create(model, at + length / 2));
        at += length + 130;
        n++;
      }
      airfields.set(airport.i, { ...airport, parkEnd: at, wait: 3 + Math.random() * 6 });
    }
  }

  function create(model, x) {
    return {
      id: ++nextId, model, home: x, ...size(model),
      x, y: World.groundY(x), facing: 1, drawFacing: 1, speed: 0, throttle: 0, pitch: 0, gamma: 0, spool: 0, stalled: false, fall: 0, climbOut: false,
      onGround: true, wrecked: false, gear: true,
      aboard: Math.round(model.seats * (0.55 + Math.random() * 0.4)),
    };
  }

  // God mode: a parked plane of the chosen model, beside the player.
  function spawnAt(index, x) {
    const model = MODELS[index];
    if (!model) return null;
    const plane = create(model, World.wrap(x));
    fleet.push(plane);
    return plane;
  }

  // ------------------------------------------------------------ air traffic
  // Other aircraft going about their business: taking off from the airport, landing at it,
  // and flying over. They are for show: you cannot board them, and they cannot crash.
  let flights = [];
  let airfields = new Map();   // each airport: where the parked planes end, and when the next plane is due
  let watchers = [0];          // where the players are, so only what someone can see is kept going
  const fromWatchers = x => Math.min(...watchers.map(at => Math.abs(x - at)));
  let overflightIn = 20;

  const randomBetween = (a, b) => a + Math.random() * (b - a);
  const randomModel = () => FLEET[Math.floor(Math.random() * FLEET.length)];

  function newFlight(phase, x, y, facing, extra = {}) {
    const model = randomModel();
    return { model, ...size(model), phase, x, y, facing, speed: 0, pitch: 0, gear: true, alpha: 1, t: 0, ...extra };
  }

  // Departures: the last plane in the parking line pulls out and takes off (if nobody is using it).
  // With nothing parked, a plane just turns up at the end of the line.
  function startDeparture(field) {
    const idle = fleet.filter(p => !p.wrecked && !p.busy && !p.heldBy && !p.claimed && !p.remote && !p.disabled && p !== ownPlane
      && p.onGround && p.speed < 5 && p.x >= field.from && p.x < field.to).sort((a, b) => b.x - a.x)[0];
    if (idle) {
      fleet = fleet.filter(p => p !== idle);
      field.parkEnd = Math.max(field.from + 120, idle.x - idle.length / 2);
      flights.push({ ...newFlight('roll', idle.x, idle.y, 1, { field, cruise: randomBetween(900, 2200) }), model: idle.model, ...size(idle.model) });
      return;
    }
    const f = newFlight('roll', 0, 0, 1, { field, alpha: 0, cruise: randomBetween(900, 2200) });
    f.x = field.parkEnd + f.length / 2 + 120;   // lined up just beyond the parked planes
    f.y = World.groundY(f.x);
    flights.push(f);
  }

  // Where an arriving plane parks: the next space in the line, if there is room left.
  const parkingFor = f => {
    const x = f.field.parkEnd + f.length / 2;
    return x + f.length / 2 <= f.field.from + (f.field.to - f.field.from) * 0.55 ? x : null;
  };

  function startArrival(field) {
    const f = newFlight('approach', field.to + 7600, 0, -1, { field, touchdown: field.to - 500 });
    f.speed = f.model.takeoff * 1.3;
    flights.push(f);
  }

  function startOverflight() {
    const way = Math.random() < 0.5 ? 1 : -1;
    const focus = watchers[Math.floor(Math.random() * watchers.length)];
    const f = newFlight('over', focus - way * 8000, 0, way, { gear: false, seen: focus });
    f.speed = f.model.speed * randomBetween(0.7, 0.9);
    f.y = World.groundY(f.x) - randomBetween(650, 2300);
    flights.push(f);
  }

  const DESCENT = 0.105;   // the glide path in to land, as a slope

  function fly(f, dt) {
    const ground = World.groundY(f.x);
    if (f.phase === 'roll') {                 // accelerating down the runway
      f.alpha = Math.min(1, f.alpha + dt);
      f.speed += f.model.accel * 0.6 * dt;
      f.x += f.speed * dt;
      if (f.speed >= f.model.takeoff * 0.92) f.phase = 'climb';
    } else if (f.phase === 'climb') {         // nose up, wheels up, up to cruising height
      f.pitch = approach(f.pitch, CLIMB_ANGLE, 0.12 * dt);
      f.speed = approach(f.speed, f.model.speed * 0.75, f.model.accel * 0.4 * dt);
      f.x += f.facing * f.speed * Math.cos(f.pitch) * dt;
      f.y = Math.min(ground, f.y - f.speed * Math.sin(f.pitch) * dt);
      if (ground - f.y > 70) f.gear = false;
      if (ground - f.y > f.cruise) f.phase = 'leave';
    } else if (f.phase === 'leave') {         // levelled off
      f.pitch = approach(f.pitch, 0, 0.2 * dt);
      f.x += f.facing * f.speed * dt;
      f.y -= f.speed * Math.sin(f.pitch) * dt;
    } else if (f.phase === 'approach') {      // gliding in to land
      f.x += f.facing * f.speed * dt;
      const height = Math.max(0, (f.x - f.touchdown) * DESCENT);
      f.y = World.groundY(f.x) - height;
      f.gear = height < 520;
      f.pitch = height < 55 ? approach(f.pitch, 0.07, 0.25 * dt) : -DESCENT;   // flare
      f.speed = approach(f.speed, f.model.takeoff * 1.05, 20 * f.model.pace * dt);
      if (height <= 0) { f.phase = 'rollout'; f.y = World.groundY(f.x); }
    } else if (f.phase === 'rollout') {       // braking on the runway
      f.pitch = approach(f.pitch, 0, 0.3 * dt);
      f.speed = Math.max(25, f.speed - 85 * f.model.pace * dt);
      f.x += f.facing * f.speed * dt;
      f.y = World.groundY(f.x);
      if (f.speed <= 25) {
        f.phase = 'taxi';
        f.t = 0;
        f.spot = parkingFor(f);
        if (f.spot === null || f.spot > f.x) f.spot = null;   // no room: it drives off and goes
      }
    } else if (f.phase === 'taxi') {          // slowly off to the terminal
      f.t += dt;
      f.y = World.groundY(f.x);
      if (f.spot !== null && f.spot !== undefined) {
        // Taxi to the end of the parking line, turn round and stay there, ready to be flown.
        f.speed = Math.max(f.speed, 60);
        f.x += f.facing * f.speed * dt;
        if (f.x <= f.spot) {
          const p = create(f.model, f.spot);
          p.facing = 1;
          p.drawFacing = f.facing;   // swings round to face the runway
          p.aboard = Math.round(f.model.seats * 0.2);
          fleet.push(p);
          f.field.parkEnd = f.spot + f.length / 2 + 130;
          f.done = true;
        }
      } else {
        f.x += f.facing * f.speed * dt;
        if (f.t > 1.2) f.alpha -= dt / 2.5;
        if (f.alpha <= 0) f.done = true;
      }
    } else {                                  // 'over': straight and level
      f.x += f.facing * f.speed * dt;
    }
    // Gone once out of sight.
    if (fromWatchers(f.x) > 18000) f.done = true;
    else if (f.phase === 'over' ? (f.x - f.seen) * f.facing > 9000 : (f.phase === 'climb' || f.phase === 'leave') && fromWatchers(f.x) > 9000) f.done = true;
  }

  function updateFlights(dt) {
    for (const field of airfields.values()) {
      if (fromWatchers((field.from + field.to) / 2) > 9000) continue;   // nobody is watching
      field.wait -= dt;
      if (field.wait <= 0 && !flights.some(f => f.field === field && f.phase !== 'leave')) {
        const parked = fleet.filter(p => !p.wrecked && p.x >= field.from && p.x < field.to).length;
        const room = field.parkEnd + 400 < field.from + (field.to - field.from) * 0.55;
        // Keep a few planes parked: below that only arrivals, and with no room left only departures.
        (parked <= 2 && room ? startArrival : !room ? startDeparture : Math.random() < 0.5 ? startDeparture : startArrival)(field);
        field.wait = randomBetween(18, 40);
      }
    }
    if ((overflightIn -= dt) <= 0) {
      startOverflight();
      overflightIn = randomBetween(25, 60);
    }
    for (const f of flights) fly(f, dt);
    flights = flights.filter(f => !f.done);
  }

  // The closest parked plane the player is standing next to, if any.
  function nearest(x, y) {
    let best = null;
    for (const p of fleet) {
      if (p.wrecked || p.busy || p.heldBy || !p.onGround || p.speed > 20 || Math.abs(y - p.y) > 80) continue;
      const dist = Math.abs(World.dx(p.x, x));
      if (dist < p.length * 0.5 && (!best || dist < Math.abs(World.dx(best.x, x)))) best = p;
    }
    return best;
  }

  const turnAround = p => { p.facing *= -1; };

  const clamp = v => Math.min(1, Math.max(0.03, v));

  // (vx, vy) = how the plane was moving on impact. severity: 0 gentle, 1 total.
  function crash(p, vx, vy, severity) {
    Crash.wreck(p, vx, vy, severity);
    if (p.rammed !== undefined) Prison.crashAt(p.rammed);   // flew into a prison: it is out of action
    p.rammed = undefined;
    p.severity = severity;
    p.wrecked = true;   // for good: it does not come back

    if (p.claimed) {   // a guest's own crash: tell the host, which shows it to everyone else
      Net.toHost({ wrecked: [p.netId, p.x, p.y, vx, vy, severity, p.pitch, p.facing] });
      p.claimed = false;
    } else if (isHost()) announce(p, vx, vy, severity, 0);

    // The harder the hit, the fewer people on board make it. (You always do.)
    const share = Math.min(1, Math.pow(severity, 1.7) * (0.85 + Math.random() * 0.3));
    const died = Math.round(p.aboard * share);
    const radius = p.length * 0.35 + severity * 350;
    const damaged = World.damage(p.x, p.y, radius);
    const hits = World.lastHits();
    crashes.push({
      by: p === ownPlane ? 0 : p.lastPilot || 0,   // whose doing it was
      x: p.x, radius, severity, died,
      survived: p.aboard - died,
      name: p.model.name,
      damaged, hits,
      trapped: hits.flatMap(World.occupants).slice(0, 10),   // people inside the buildings it hit
    });
  }

  // Check points along the top and bottom of the fuselage against buildings.
  function hitsBuilding(p) {
    const angle = -p.pitch * p.facing;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    for (let f = -0.5; f <= 0.501; f += 0.05) {
      const x = f * p.length * p.facing;
      for (const y of [p.bottom, p.top]) {
        const px = p.x + x * cos - y * sin, py = p.y + x * sin + y * cos;
        if (Prison.hits(px, py)) { p.rammed = px; return true; }   // remember where, in case it was the prison
        if (World.hitsSolid(px, py)) return true;
      }
    }
    return false;
  }

  // Helicopters (the police ones and the news ones) are in the way of a plane too: the fuselage
  // against the body and the spinning rotor. Gives { heli, news } for the one it hit.
  function hitsHelicopter(p) {
    const police = Police.helicopters.filter(h => !h.crashed).map(h => ({ heli: h, news: false }));
    const all = police.concat(Aftermath.choppers().map(h => ({ heli: h, news: true })));
    if (!all.length) return null;
    const angle = -p.pitch * p.facing;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    for (let f = -0.5; f <= 0.501; f += 0.1) {
      const x = f * p.length * p.facing;
      for (const y of [p.bottom, 0, p.top]) {
        const px = p.x + x * cos - y * sin, py = p.y + x * sin + y * cos;
        for (const hit of all) {
          const dx = World.dx(hit.heli.x, px), dy = py - hit.heli.y;
          if ((Math.abs(dx) < 56 && dy > -30 && dy < 38) || (Math.abs(dx) < 92 && Math.abs(dy + 34) < 10)) return hit;
        }
      }
    }
    return null;
  }

  // controls = the pilot's intent, or null when nobody is flying.
  function step(p, controls, dt) {
    const { takeoff, accel, speed: maxSpeed, pace } = p.model;
    const gravity = G * pace;
    const c = controls ?? { throttle: 0, pitch: 0, turn: false, gear: false };
    const stall = takeoff * (p.gear ? GEAR_STALL : STALL_FRACTION);

    // Shift / Space move the throttle lever; the engines follow it with a delay.
    if (!controls) p.throttle = 0;
    else p.throttle = clampTo(p.throttle + c.throttle * THROTTLE_RATE * dt, 0, 1);
    p.spool = approach(p.spool, p.throttle, SPOOL_RATE * dt);

    // The wheels can only be raised or lowered in the air.
    if (c.gear && !p.onGround) p.gear = !p.gear;

    // F turns back the other way (in the air, or on the ground once nearly stopped). The plane swings round, rather than flipping.
    if (c.turn && (!p.onGround || p.speed < 40)) turnAround(p);
    p.drawFacing = approach(p.drawFacing, p.facing, TURN_SPEED * dt);

    const height = World.groundY(p.x) - p.y;
    const thrust = p.disabled ? 0 : p.spool * accel * ENGINE;
    const dragBase = accel * ENGINE * (p.speed / maxSpeed) ** 2 * (p.gear ? GEAR_DRAG : 1);

    if (p.climbOut && height >= CLIMB_OUT) {   // settled into the climb: wheels up
      p.climbOut = false;
      p.gear = false;
    }
    // Low and coming down with the wheels up and the throttle closed: put them down.
    if (!p.onGround && !p.gear && height < AUTO_GEAR * pace && p.fall > 0 && p.throttle < 0.5) p.gear = true;

    if (p.onGround) {
      p.gamma = 0;
      p.fall = 0;
      p.stalled = false;
      // Wheel brakes (A / Space) and a parked, unattended plane stop it much faster than rolling on its own.
      const braking = c.throttle < 0 || !controls;
      const rolling = p.speed > 0 ? ROLL_FRICTION * pace : 0;
      p.speed = Math.max(0, p.speed + (thrust - dragBase - rolling - (braking ? accel * 2 : 0) - (p.disabled ? accel * 1.1 : 0)) * dt);
      if (p.disabled && p.speed > 30) Crash.scrape(p.x, World.groundY(p.x), p.speed, dt);
      p.x += p.facing * p.speed * dt;
      p.y = World.groundY(p.x);
      // Driving into a hillside: the ground ahead climbs too steeply to follow.
      const rise = (World.groundY(p.x) - World.groundY(p.x + p.facing * 45)) / 45;
      if (rise > STEEP && p.speed > 140 * pace) {
        crash(p, p.facing * p.speed * 0.5, 0, clamp(0.2 + p.speed / pace / 900));
        return;
      }

      // Rotate: the nose comes up when you pull back past takeoff speed, or by itself once it is going fast
      // with the throttle open. It leaves the ground when the wings carry the weight.
      const auto = controls && p.throttle >= 0.6 && p.speed >= takeoff * 1.12;
      const rotate = (c.pitch > 0 || auto) && p.speed >= takeoff;
      p.pitch = approach(p.pitch, rotate ? ROTATE_PITCH : 0, (rotate ? ROTATE_RATE : 0.6) * dt);
      if (rotate && liftFor(p.speed, stall, p.pitch, gravity) >= gravity) {
        p.onGround = false;
        p.y -= 3;
        p.climbOut = true;
      }
    } else {
      p.pitch = wrap(p.pitch);   // the pitch is a full circle: hold a key long enough and you loop the loop
      p.gamma = wrap(p.gamma);
      const aoa = wrap(p.pitch - p.gamma);
      p.stalled = p.speed < stall || Math.abs(aoa) > A_STALL;
      // The elevators work on airflow: sluggish when slow.
      const authority = clampTo(p.speed / (stall * 1.3), 0.25, 1);

      if (c.pitch) {
        p.pitch += c.pitch * PITCH_RATE * authority * dt;
        p.climbOut = false;
      } else {
        // Hands off: autotrim finds the nose angle that holds the flight path, and the plane eases toward
        // the path it wants: a climb out after takeoff, a gentle descent when landing, else level.
        let aim = 0, assist = LEVEL_ASSIST;
        if (p.climbOut && height < CLIMB_OUT) {
          aim = p.speed > stall * 1.3 ? CLIMB_ANGLE : 0;   // too slow to climb: level off and build speed
        } else if (p.gear && p.throttle < 0.5 && height < 500) {
          p.climbOut = false;
          aim = -GLIDE_ANGLE;
          if (height < FLARE_HEIGHT * pace) {   // flare: ease the descent out just before the wheels meet the runway
            aim = -GLIDE_ANGLE * Math.max(0.15, height / (FLARE_HEIGHT * pace));
            assist = 1.2;
          }
        } else {
          p.climbOut = false;
        }
        const trim = clampTo(A_STALL * Math.max(0, Math.cos(p.gamma)) * (stall / p.speed) ** 2, 0.02, A_STALL * 0.8);
        const assisted = Math.abs(p.gamma) < 1.0;
        const desired = p.gamma + trim + (assisted ? (aim - p.gamma) * assist : 0);
        p.pitch = approachAngle(p.pitch, desired, LEVEL_RATE * authority * dt);
      }

      // Stalled wings: the nose drops by itself, which is also how you recover.
      if (p.stalled) p.pitch = approachAngle(p.pitch, p.gamma - 0.1, 0.6 * dt);

      // Forces along the flight path: thrust, drag (more when stalled or with the wheels out) and gravity.
      const aoaNow = wrap(p.pitch - p.gamma);
      const lift = liftFor(p.speed, stall, aoaNow, gravity);
      const drag = dragBase * (1 + 5 * aoaNow * aoaNow);
      p.speed = clampTo(p.speed + (thrust - drag - gravity * Math.sin(p.gamma)) * dt, 25, maxSpeed * 1.3);

      // Lift beyond the weight curves the flight path upward; too little and it curves down.
      p.gamma = wrap(p.gamma + ((lift - gravity * Math.cos(p.gamma)) / Math.max(p.speed, 120 * pace)) * dt);

      const fall = -Math.sin(p.gamma) * p.speed;   // positive = going down
      p.fall = fall;
      p.x += p.facing * Math.cos(p.gamma) * p.speed * dt;
      p.y = p.y + fall * dt;

      const floor = World.groundY(p.x);
      if (p.y >= floor) {
        p.y = floor;
        // What counts is how hard it meets the ground itself, so flying into a slope is a crash even in level flight.
        const sl = (World.groundY(p.x + 8) - World.groundY(p.x - 8)) / 16;
        const along = p.facing * Math.cos(p.gamma) * p.speed;
        const closing = (fall - along * sl) / Math.sqrt(1 + sl * sl);
        const rel = p.pitch + Math.atan(sl * p.facing);   // the nose against the ground ahead
        const belly = !p.gear && closing < BELLY_FALL * pace && Math.abs(rel) < BELLY_PITCH && p.speed < p.model.takeoff * 1.7;
        if ((!p.gear && !belly) || closing > CRASH_FALL * pace || rel < -CRASH_PITCH || rel > TAIL_STRIKE) {
          const severity = clamp((closing / pace - 100) / 350 + Math.max(0, p.speed / pace - 400) / 1000
            + (rel < -CRASH_PITCH ? 0.15 : 0) + (p.gear ? 0 : 0.05));
          crash(p, along, fall, severity);
          return;
        }
        if (belly) { p.disabled = true; p.throttle = 0; }   // scrapes to a stop and is going nowhere
        p.onGround = true;
        p.speed *= Math.cos(p.gamma);
        p.gamma = 0;
        p.climbOut = false;
      }
    }

    if (p.speed > 30 && !p.onGround) {
      const hit = hitsHelicopter(p);
      if (hit) {
        // Both come down: the helicopter burning, the plane crashing where it was hit.
        const mine = p === ownPlane;
        if (hit.news) Aftermath.bringDown(hit.heli);
        else if (isGuest()) { Police.bringDown(hit.heli, mine); Net.toHost({ heliDown: [hit.heli.x, hit.heli.y] }); }
        else Police.bringDown(hit.heli, mine);
        crash(p, p.facing * p.speed * 0.3, 0, clamp(0.4 + p.speed / pace / 800));
        return;
      }
    }

    if (p.speed > 60 && hitsBuilding(p)) {
      // Wreckage rebounds off the wall.
      crash(p, -p.facing * p.speed * 0.25, 0, clamp(0.25 + p.speed / pace / 1000));
      return;
    }

    p.x = World.wrap(p.x);
  }

  // Returns true if the plane being flown crashed during this step.
  function update(piloted, intent, dt) {
    let pilotCrashed = false;
    ownPlane = piloted;
    if (isHost() && performance.now() < adoptUntil) reclaim();
    if (isGuest()) for (const f of flights) f.x += f.facing * f.speed * dt;
    else if (!Rules.frozen) updateFlights(dt);
    fleet.forEach(p => {
      if (p.wrecked) return;
      if (Rules.frozen && p !== piloted) return;   // god mode: only yours moves
      if (p.remote) { glide(p, dt); return; }
      if (p.heldBy && follow(p)) return;
      if (p !== piloted && performance.now() < p.waitUntil) return;
      if (p !== piloted && p.onGround && p.speed === 0) return;
      step(p, p === piloted ? intent : null, dt);
      if (p === piloted && p.wrecked) pilotCrashed = true;
    });
    Crash.update(dt);
    return pilotCrashed;
  }

  function draw(ctx, cam, view) {
    for (const p of fleet) {
      if (p.wrecked || p.x + p.length < cam.x || p.x - p.length > cam.x + view.w) continue;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(-p.pitch * p.facing);
      drawModel(ctx, p.model, { facing: p.drawFacing, gearDown: p.gear, paint: World.paint, line: World.lineColor });
      ctx.restore();
    }

    for (const f of flights) {
      if (f.x + f.length < cam.x || f.x - f.length > cam.x + view.w) continue;
      ctx.save();
      ctx.globalAlpha = f.alpha;
      ctx.translate(f.x, f.y);
      ctx.rotate(-f.pitch * f.facing);
      drawModel(ctx, f.model, { facing: f.facing, gearDown: f.gear, paint: World.paint, line: World.lineColor });
      ctx.restore();
    }

    Crash.draw(ctx);
  }

  // ---- multiplayer

  const round = v => Math.round(v * 100) / 100;
  const byName = name => MODELS.find(m => m.name === name);

  // Take the controls, and hand them back.
  function claim(p) {
    if (p.remote) {
      Net.toHost({ fly: p.netId });
      Object.assign(p, { remote: false, claimed: true, throttle: 0, gamma: 0, fall: 0 });
    }
    return p;
  }
  function release(p) {
    if (!p.claimed) return;
    Net.toHost({ land: [p.netId, p.x, p.y, p.speed, p.facing, p.pitch, p.gamma, p.gear ? 1 : 0, p.onGround ? 1 : 0] });
    Object.assign(p, { claimed: false, remote: true, aimAt: { x: p.x, y: p.y }, handedBack: performance.now() });
  }

  // You have become the host: the copies are now yours to run. Air traffic starts afresh.
  function adopt() {
    adoptUntil = performance.now() + 15000;
    flights = [];
    for (const p of fleet) {
      if (!p.netId) continue;
      nextId = Math.max(nextId, p.netId);
      // Someone else's plane in the air waits a moment for its pilot to reconnect.
      const waitUntil = p.busy && !p.onGround && !p.claimed ? performance.now() + 10000 : 0;
      Object.assign(p, { id: p.netId, remote: false, claimed: false, busy: false, gamma: 0, fall: 0, waitUntil });
    }
    // The airports you can already see are stocked: do not park a second lot.
    for (const at of watchers) {
      for (const airport of World.airportsIn(at - 7000, at + 7000)) {
        parkedAt.add(airport.i);
        airfields.set(airport.i, { ...airport, parkEnd: airport.from + (airport.to - airport.from) * 0.55, wait: 8 });
      }
    }
  }

  function reclaim() {
    for (const guest of Others.proxies()) {
      const p = fleet.find(p => p.id === guest.plane?.id);
      if (p && !p.heldBy && !p.wrecked && p !== ownPlane) Object.assign(p, { heldBy: guest.id, lastPilot: guest.id, heldAt: performance.now() });
    }
  }

  // Host: a plane a guest is flying goes where they say.
  function follow(p) {
    const guest = Others.proxies().find(g => g.id === p.heldBy);
    const state = guest?.plane;
    if (!guest || (state?.id !== p.id && performance.now() - p.heldAt > 1500)) {
      p.heldBy = 0;
      return false;
    }
    if (state?.id === p.id) {
      Object.assign(p, { x: World.wrap(guest.x), y: guest.y, pitch: state.pitch, drawFacing: state.facing, facing: state.facing < 0 ? -1 : 1,
        gear: state.gear, speed: state.speed, spool: state.spool, onGround: state.onGround });
    }
    return true;
  }

  function glide(p, dt) {
    const t = 1 - Math.exp(-14 * dt);
    p.aimAt.x += p.facing * p.speed * Math.cos(p.pitch) * dt;
    p.x = World.wrap(p.x + World.dx(p.x, p.aimAt.x) * t);
    p.y += (p.aimAt.y - p.y) * t;
  }

  // Host: what one guest can see, apart from the plane they are flying.
  function snapshot(x, guestId) {
    const gap = p => Math.abs(World.dx(x, p.x));
    return {
      fleet: fleet.filter(p => !p.wrecked && p.heldBy !== guestId && gap(p) < 9000).sort((a, b) => gap(a) - gap(b)).slice(0, 24)
        .map(p => [p.id, p.model.name, ...[p.x, p.y, p.facing, p.drawFacing, p.pitch, p.gear ? 1 : 0, p.speed, p.spool, p.onGround ? 1 : 0, p.aboard,
          p === ownPlane || p.heldBy ? 1 : 0].map(round)]),
      flights: flights.filter(f => gap(f) < 9000).slice(0, 12)
        .map(f => [f.model.name, ...[f.x, f.y, f.facing, f.pitch, f.gear ? 1 : 0, f.alpha, f.speed].map(round)]),
    };
  }

  const numbers = (list, length) => list.length === length && list.every(Number.isFinite);

  // Guest: bring the copies up to date.
  function sync(data) {
    if (!isGuest() || !Array.isArray(data?.fleet) || !Array.isArray(data?.flights)) return;
    const have = new Map(fleet.filter(p => p.netId).map(p => [p.netId, p]));
    const next = fleet.filter(p => p.netId && !p.remote);
    for (const [netId, name, ...v] of data.fleet.slice(0, 24).filter(Array.isArray)) {
      const model = byName(name);
      if (!model || !numbers(v, 11)) continue;
      const [x, y, facing, drawFacing, pitch, gear, speed, spool, onGround, aboard, busy] = v;
      let p = have.get(netId);
      if (p?.claimed || p?.wrecked) continue;
      if (!p) p = Object.assign(create(model, x), { netId, remote: true, y });
      Object.assign(p, { facing: facing < 0 ? -1 : 1, drawFacing, pitch, gear: Boolean(gear), speed, spool, onGround: Boolean(onGround), aboard,
        busy: Boolean(busy), aimAt: { x, y } });
      next.push(p);
    }
    for (const p of have.values()) if (performance.now() - p.handedBack < 600 && !next.includes(p)) next.push(p);
    fleet = next;
    flights = data.flights.slice(0, 12).filter(Array.isArray).flatMap(([name, ...v]) => {
      const model = byName(name);
      if (!model || !numbers(v, 7)) return [];
      const [x, y, facing, pitch, gear, alpha, speed] = v;
      return [{ model, ...size(model), x, y, facing: facing < 0 ? -1 : 1, pitch, gear: Boolean(gear), alpha, speed }];
    });
  }

  // Host: show a crash to everyone who has not already seen it.
  function announce(p, vx, vy, severity, except) {
    for (const id of Net.players.keys()) {
      if (id === except) continue;
      Net.toGuest(id, { wreck: [p.id, p.model.name, p.x, p.y, p.facing, p.pitch, vx, vy, severity, id === p.lastPilot ? 1 : 0] });
    }
  }

  // Someone else's crash: the wreckage, the damage and the scene, without the blame.
  function wreckage(p, vx, vy, severity) {
    Crash.wreck(p, vx, vy, severity);
    Prison.crashAt(p.x, p.length * 0.45);   // someone else's crash: close enough to a prison counts
    p.severity = severity;
    p.wrecked = true;
    const radius = p.length * 0.35 + severity * 350;
    const damaged = World.damage(p.x, p.y, radius);
    const report = { x: p.x, radius, severity, died: 0, survived: 0, name: p.model.name, damaged, hits: World.lastHits(), trapped: [] };
    Aftermath.add(report);
    return report;
  }

  function fromHost(message) {
    const w = message.wreck;
    if (!Array.isArray(w)) return;
    const [netId, name, ...v] = w;
    const model = byName(name);
    if (!model || !numbers(v, 8)) return;
    const [x, y, facing, pitch, vx, vy, severity, yours] = v;
    const p = fleet.find(q => q.netId === netId) || Object.assign(create(model, x), { netId, remote: true });
    if (p.wrecked) return;
    Object.assign(p, { x, y, facing, pitch });
    const report = wreckage(p, vx, vy, severity);
    if (yours) Wanted.crime(25 + severity * 70 + report.damaged * 3, x, { loud: true, what: 'crash' });   // you bailed out of it
  }

  // Host: what a guest did with a plane.
  function fromGuest(guest, message) {
    const { fly: take, land, wrecked, heliDown } = message;
    const near = (x, range) => Math.abs(World.dx(guest.x, x)) < range;
    if (take !== undefined) {
      const p = fleet.find(p => p.id === take);
      if (p && !p.wrecked && !p.heldBy && p !== ownPlane && near(p.x, 500)) Object.assign(p, { heldBy: guest.id, lastPilot: guest.id, heldAt: performance.now() });
    } else if (Array.isArray(land) && land.every(Number.isFinite)) {
      const [id, x, y, speed, facing, pitch, gamma, gear, onGround] = land;
      const p = fleet.find(p => p.id === id);
      if (!p || p.heldBy !== guest.id) return;
      Object.assign(p, { heldBy: 0, throttle: 0, speed: Math.max(0, Math.min(speed, p.model.speed * 1.3)), facing: facing < 0 ? -1 : 1, pitch, gamma, gear: Boolean(gear), onGround: Boolean(onGround) });
      p.drawFacing = p.facing;
      if (near(x, 800)) Object.assign(p, { x: World.wrap(x), y });
    } else if (Array.isArray(heliDown) && heliDown.length === 2 && heliDown.every(Number.isFinite) && near(heliDown[0], 1500)) {
      Police.bringDownAt(heliDown[0], heliDown[1], true);
    } else if (Array.isArray(wrecked) && wrecked.every(Number.isFinite)) {
      const [id, x, y, vx, vy, severity, pitch, facing] = wrecked;
      const p = fleet.find(p => p.id === id);
      if (!p || p.wrecked || p.heldBy !== guest.id || !near(x, 1500)) return;
      Object.assign(p, { heldBy: 0, x: World.wrap(x), y, pitch, facing: facing < 0 ? -1 : 1 });
      const hit = Math.max(0.03, Math.min(1, severity));
      p.lastPilot = guest.id;
      announce(p, vx, vy, hit, guest.id);
      wreckage(p, vx, vy, hit);
    }
  }

  // Hand over the crash reports since the last call.
  const takeCrashes = () => crashes.splice(0);

  return { spawnAt, reset, stream, nearest, update, draw, takeCrashes, claim, release, adopt, snapshot, sync, fromHost, fromGuest, get flights() { return flights; }, get fleet() { return fleet; } };
})();
