// The planes on the map: where they are parked, flying them and crashing them.
const Planes = (() => {
  const { MODELS, size, draw: drawModel } = PlaneModels;
  // Flight model: thrust, drag, gravity and lift act on the plane's speed and its flight path.
  const G = 420;                 // gravity (game units per second squared)
  const ENGINE = 1.2;            // full thrust, as a multiple of the model's accel (drag balances it at top speed)
  const GEAR_DRAG = 1.8;         // wheels out: extra drag
  const A_STALL = 0.3;           // nose this far above the flight path and the wings stall
  const MAX_G = 3.2;             // the most lift the airframe can take, in G
  const SPOOL_RATE = 0.55;       // engines take a moment to spool up or down (whole range per second)
  const CEILING = 2000;          // the highest you can fly (the Y readout)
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
  function liftFor(speed, stall, aoa) {
    let cl = clampTo(aoa / A_STALL, -1, 1);
    if (Math.abs(aoa) > A_STALL) cl = Math.sign(aoa) * Math.max(0.3, 1 - (Math.abs(aoa) - A_STALL) * 3);
    return clampTo(G * (speed / stall) ** 2 * cl, -MAX_G * G, MAX_G * G);
  }

  let fleet = [];
  let crashes = [];   // reports not yet collected by the game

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
    focus = x;
    for (const airport of World.airportsIn(x - 7000, x + 7000)) {
      if (parkedAt.has(airport.i)) continue;
      parkedAt.add(airport.i);
      let n = World.settings.seed + Math.abs(airport.i) * 5;
      let at = airport.from + 120;
      while (true) {
        const model = MODELS[n % MODELS.length];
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
      model, home: x, ...size(model),
      x, y: World.groundY(x), facing: 1, drawFacing: 1, speed: 0, throttle: 0, pitch: 0, gamma: 0, spool: 0, stalled: false, fall: 0, climbOut: false,
      onGround: true, wrecked: false, gear: true,
      aboard: Math.round(model.seats * (0.55 + Math.random() * 0.4)),
    };
  }

  // ------------------------------------------------------------ air traffic
  // Other aircraft going about their business: taking off from the airport, landing at it,
  // and flying over. They are for show: you cannot board them, and they cannot crash.
  let flights = [];
  let airfields = new Map();   // each airport: where the parked planes end, and when the next plane is due
  let focus = 0;               // where you are, so only what you can see is kept going
  let overflightIn = 20;

  const randomBetween = (a, b) => a + Math.random() * (b - a);
  const randomModel = () => MODELS[Math.floor(Math.random() * MODELS.length)];

  function newFlight(phase, x, y, facing, extra = {}) {
    const model = randomModel();
    return { model, ...size(model), phase, x, y, facing, speed: 0, pitch: 0, gear: true, alpha: 1, t: 0, ...extra };
  }

  function startDeparture(field) {
    const f = newFlight('roll', 0, 0, 1, { field, alpha: 0, cruise: randomBetween(900, 2200) });
    f.x = field.parkEnd + f.length / 2 + 120;   // lined up just beyond the parked planes
    f.y = World.groundY(f.x);
    flights.push(f);
  }

  function startArrival(field) {
    const f = newFlight('approach', field.to + 7600, 0, -1, { field, touchdown: field.to - 500 });
    f.speed = f.model.takeoff * 1.3;
    flights.push(f);
  }

  function startOverflight() {
    const way = Math.random() < 0.5 ? 1 : -1;
    const f = newFlight('over', focus - way * 8000, 0, way, { gear: false });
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
      f.speed = approach(f.speed, f.model.takeoff * 1.05, 20 * dt);
      if (height <= 0) { f.phase = 'rollout'; f.y = World.groundY(f.x); }
    } else if (f.phase === 'rollout') {       // braking on the runway
      f.pitch = approach(f.pitch, 0, 0.3 * dt);
      f.speed = Math.max(25, f.speed - 85 * dt);
      f.x += f.facing * f.speed * dt;
      f.y = World.groundY(f.x);
      if (f.speed <= 25) { f.phase = 'taxi'; f.t = 0; }
    } else if (f.phase === 'taxi') {          // slowly off to the terminal
      f.t += dt;
      f.x += f.facing * f.speed * dt;
      f.y = World.groundY(f.x);
      if (f.t > 1.2) f.alpha -= dt / 2.5;
      if (f.alpha <= 0) f.done = true;
    } else {                                  // 'over': straight and level
      f.x += f.facing * f.speed * dt;
    }
    // Gone once out of sight.
    if (Math.abs(f.x - focus) > 18000) f.done = true;
    else if (f.phase === 'over' ? (f.x - focus) * f.facing > 9000 : (f.phase === 'climb' || f.phase === 'leave') && Math.abs(f.x - focus) > 9000) f.done = true;
  }

  function updateFlights(dt) {
    for (const field of airfields.values()) {
      if (Math.abs((field.from + field.to) / 2 - focus) > 9000) continue;   // nobody is watching
      field.wait -= dt;
      if (field.wait <= 0 && !flights.some(f => f.field === field && f.phase !== 'leave')) {
        (Math.random() < 0.5 ? startDeparture : startArrival)(field);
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
      if (p.wrecked || !p.onGround || p.speed > 20 || Math.abs(y - p.y) > 80) continue;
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
    p.severity = severity;
    p.wrecked = true;   // for good: it does not come back

    // The harder the hit, the fewer people on board make it. (You always do.)
    const share = Math.min(1, Math.pow(severity, 1.7) * (0.85 + Math.random() * 0.3));
    const died = Math.round(p.aboard * share);
    const radius = p.length * 0.35 + severity * 350;
    crashes.push({
      x: p.x, radius, severity, died,
      survived: p.aboard - died,
      name: p.model.name,
      damaged: World.damage(p.x, p.y, radius),
    });
  }

  // Check points along the top and bottom of the fuselage against buildings.
  function hitsBuilding(p) {
    const angle = -p.pitch * p.facing;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    for (let f = -0.5; f <= 0.501; f += 0.05) {
      const x = f * p.length * p.facing;
      for (const y of [p.bottom, p.top]) {
        if (World.hitsSolid(p.x + x * cos - y * sin, p.y + x * sin + y * cos)) return true;
      }
    }
    return false;
  }

  // controls = the pilot's intent, or null when nobody is flying.
  function step(p, controls, dt) {
    const { takeoff, accel, speed: maxSpeed } = p.model;
    const c = controls ?? { throttle: 0, pitch: 0, turn: false, gear: false };
    const stall = takeoff * (p.gear ? GEAR_STALL : STALL_FRACTION);

    // Shift / Space move the throttle lever; the engines follow it with a delay.
    if (!controls) p.throttle = 0;
    else p.throttle = clampTo(p.throttle + c.throttle * THROTTLE_RATE * dt, 0, 1);
    p.spool = approach(p.spool, p.throttle, SPOOL_RATE * dt);

    // The wheels can only be raised or lowered in the air.
    if (c.gear && !p.onGround) p.gear = !p.gear;

    // Turning back swings the plane round, rather than flipping it.
    p.drawFacing = approach(p.drawFacing, p.facing, TURN_SPEED * dt);

    const height = World.groundY(p.x) - p.y;
    const thrust = p.spool * accel * ENGINE;
    const dragBase = accel * ENGINE * (p.speed / maxSpeed) ** 2 * (p.gear ? GEAR_DRAG : 1);

    if (p.climbOut && height >= CLIMB_OUT) {   // settled into the climb: wheels up
      p.climbOut = false;
      p.gear = false;
    }
    // Low and coming down with the wheels up and the throttle closed: put them down.
    if (!p.onGround && !p.gear && height < AUTO_GEAR && p.fall > 0 && p.throttle < 0.5) p.gear = true;

    if (p.onGround) {
      p.gamma = 0;
      p.fall = 0;
      p.stalled = false;
      // Wheel brakes (A / Space) and a parked, unattended plane stop it much faster than rolling on its own.
      const braking = c.throttle < 0 || !controls;
      const rolling = p.speed > 0 ? ROLL_FRICTION : 0;
      p.speed = Math.max(0, p.speed + (thrust - dragBase - rolling - (braking ? accel * 2 : 0)) * dt);
      p.x += p.facing * p.speed * dt;
      p.y = World.groundY(p.x);

      // Rotate: the nose comes up when you pull back past takeoff speed, or by itself once it is going fast
      // with the throttle open. It leaves the ground when the wings carry the weight.
      const auto = controls && p.throttle >= 0.6 && p.speed >= takeoff * 1.12;
      const rotate = (c.pitch > 0 || auto) && p.speed >= takeoff;
      p.pitch = approach(p.pitch, rotate ? ROTATE_PITCH : 0, (rotate ? ROTATE_RATE : 0.6) * dt);
      if (rotate && liftFor(p.speed, stall, p.pitch) >= G) {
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
          if (height < FLARE_HEIGHT) {   // flare: ease the descent out just before the wheels meet the runway
            aim = -GLIDE_ANGLE * Math.max(0.15, height / FLARE_HEIGHT);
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
      const lift = liftFor(p.speed, stall, aoaNow);
      const drag = dragBase * (1 + 5 * aoaNow * aoaNow);
      p.speed = clampTo(p.speed + (thrust - drag - G * Math.sin(p.gamma)) * dt, 25, maxSpeed * 1.3);

      // Lift beyond the weight curves the flight path upward; too little and it curves down.
      p.gamma = wrap(p.gamma + ((lift - G * Math.cos(p.gamma)) / Math.max(p.speed, 120)) * dt);

      const fall = -Math.sin(p.gamma) * p.speed;   // positive = going down
      p.fall = fall;
      p.x += p.facing * Math.cos(p.gamma) * p.speed * dt;
      p.y = p.y + fall * dt;
      // Height limit: 2000 on the altitude readout. At the ceiling it just stops climbing.
      const ceiling = World.BASE_Y - CEILING;
      if (p.y < ceiling) {
        p.y = ceiling;
        if (p.gamma > 0 && p.gamma < Math.PI / 2) p.gamma = 0;
      }

      const floor = World.groundY(p.x);
      if (p.y >= floor) {
        p.y = floor;
        if (!p.gear || fall > CRASH_FALL || p.pitch < -CRASH_PITCH || p.pitch > TAIL_STRIKE) {
          const severity = clamp((fall - 100) / 350 + Math.max(0, p.speed - 400) / 1000
            + (p.pitch < -CRASH_PITCH ? 0.15 : 0) + (p.gear ? 0 : 0.05));
          crash(p, p.facing * Math.cos(p.gamma) * p.speed, fall, severity);
          return;
        }
        p.onGround = true;
        p.speed *= Math.cos(p.gamma);
        p.gamma = 0;
        p.climbOut = false;
      }
    }

    if (p.speed > 60 && hitsBuilding(p)) {
      // Wreckage rebounds off the wall.
      crash(p, -p.facing * p.speed * 0.25, 0, clamp(0.25 + p.speed / 1000));
      return;
    }

    p.x = World.wrap(p.x);
  }

  // Returns true if the plane being flown crashed during this step.
  function update(piloted, intent, dt) {
    let pilotCrashed = false;
    updateFlights(dt);
    fleet.forEach(p => {
      if (p.wrecked) return;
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

  // Hand over the crash reports since the last call.
  const takeCrashes = () => crashes.splice(0);

  return { reset, stream, nearest, update, draw, takeCrashes, get flights() { return flights; }, get fleet() { return fleet; } };
})();
