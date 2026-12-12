// The planes on the map: where they are parked, flying them and crashing them.
const Planes = (() => {
  const { MODELS, AIRLINES, size, draw: drawModel } = PlaneModels;
  const MAX_PITCH = 0.55;
  const RESPAWN_TIME = 12;

  const approach = (v, target, step) => v < target ? Math.min(v + step, target) : Math.max(v - step, target);

  let fleet = [];
  let crashes = [];   // reports not yet collected by the game

  // Park planes nose to tail inside every airport, cycling through all models.
  function reset() {
    fleet = [];
    crashes = [];
    Crash.clear();
    let n = World.settings.seed;
    for (const airport of World.airports) {
      let x = airport.from + 120;
      while (true) {
        const model = MODELS[n % MODELS.length];
        const { length } = size(model);
        if (x + length > airport.to - 60) break;
        fleet.push(create(model, AIRLINES[n % AIRLINES.length], x + length / 2));
        x += length + 130;
        n++;
      }
    }
  }

  function create(model, airline, x) {
    return {
      model, airline, home: x, ...size(model),
      x, y: World.groundY(x), facing: 1, speed: 0, throttle: 0, pitch: 0,
      onGround: true, sink: 0, wreckTimer: 0, gear: true,
      aboard: Math.round(model.seats * (0.55 + Math.random() * 0.4)),
    };
  }

  // The closest parked plane the player is standing next to, if any.
  function nearest(x, y) {
    let best = null;
    for (const p of fleet) {
      if (p.wreckTimer || !p.onGround || p.speed > 20 || Math.abs(y - p.y) > 80) continue;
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
    p.wreckTimer = RESPAWN_TIME;

    // The harder the hit, the fewer people on board make it. (You always do.)
    const share = Math.min(1, Math.pow(severity, 1.7) * (0.85 + Math.random() * 0.3));
    const died = Math.round(p.aboard * share);
    const radius = p.length * 0.35 + severity * 350;
    crashes.push({
      x: p.x, radius, severity, died,
      survived: p.aboard - died,
      name: `${p.airline.name} ${p.model.name}`,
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

    // D / A move the throttle (A also brakes on the ground), whichever way you face.
    if (!controls) p.throttle = 0;
    else p.throttle = Math.min(1, Math.max(0, p.throttle + c.throttle * 0.7 * dt));

    // The wheels can only be raised or lowered in the air.
    if (c.gear && !p.onGround) p.gear = !p.gear;

    const braking = p.onGround && (c.throttle < 0 || !controls);
    const drag = braking ? accel * 2 : accel * 0.45;
    const target = p.throttle * maxSpeed * (!p.onGround && p.gear ? 0.82 : 1);   // wheels out = drag
    p.speed = approach(p.speed, target, (target > p.speed ? accel : drag) * dt);

    const lift = c.pitch;

    if (p.onGround) {
      if (c.turn && p.speed < 60) turnAround(p);
      p.pitch = 0;
      p.sink = 0;
      p.x += p.facing * p.speed * dt;
      p.y = World.groundY(p.x);
      if (lift > 0 && p.speed >= takeoff) {
        p.onGround = false;
        p.pitch = 0.12;
        p.y -= 3;
      }
    } else {
      if (c.turn) turnAround(p);
      if (lift) p.pitch += lift * 0.5 * dt;
      else p.pitch = approach(p.pitch, 0, 0.3 * dt);

      // Too slow to stay up: the nose drops and the plane sinks.
      const stall = takeoff * 0.82;
      if (p.speed < stall) {
        p.sink = Math.min(500, p.sink + (stall - p.speed) * 2 * dt);
        p.pitch = approach(p.pitch, -0.25, 0.2 * dt);
      } else {
        p.sink = approach(p.sink, 0, 300 * dt);
      }
      p.pitch = Math.min(MAX_PITCH, Math.max(-MAX_PITCH, p.pitch));

      const fall = p.sink - Math.sin(p.pitch) * p.speed;   // positive = going down
      p.x += p.facing * Math.cos(p.pitch) * p.speed * dt;
      p.y = Math.max(-3500, p.y + fall * dt);

      const floor = World.groundY(p.x);
      if (p.y >= floor) {
        p.y = floor;
        if (!p.gear || fall > 220 || p.pitch < -0.3) {
          const severity = clamp((fall - 100) / 350 + Math.max(0, p.speed - 400) / 1000
            + (p.pitch < -0.3 ? 0.15 : 0) + (p.gear ? 0 : 0.05));
          crash(p, p.facing * Math.cos(p.pitch) * p.speed, fall, severity);
          return;
        }
        else {
          p.onGround = true;
          p.pitch = 0;
        }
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
    fleet.forEach((p, i) => {
      if (p.wreckTimer) {
        p.wreckTimer = Math.max(0, p.wreckTimer - dt);
        if (!p.wreckTimer) fleet[i] = create(p.model, p.airline, p.home);
        return;
      }
      if (p !== piloted && p.onGround && p.speed === 0) return;
      step(p, p === piloted ? intent : null, dt);
      if (p === piloted && p.wreckTimer) pilotCrashed = true;
    });
    Crash.update(dt);
    return pilotCrashed;
  }

  function draw(ctx, cam, view) {
    for (const p of fleet) {
      if (p.wreckTimer || p.x + p.length < cam.x || p.x - p.length > cam.x + view.w) continue;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(-p.pitch * p.facing);
      drawModel(ctx, p.model, p.airline, { facing: p.facing, gearDown: p.gear, paint: World.paint, line: World.lineColor });
      ctx.restore();
    }

    Crash.draw(ctx);
  }

  // Hand over the crash reports since the last call.
  const takeCrashes = () => crashes.splice(0);

  return { reset, nearest, update, draw, takeCrashes, get fleet() { return fleet; } };
})();
