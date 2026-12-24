// At five stars the police bring everything: patrol cars that chase and ram,
// and helicopters that circle overhead with a searchlight.
const Police = (() => {
  const STARS = 5;                 // the level at which the heavy units arrive
  const MAX_CARS = 3;              // patrol cars out at once (at five stars)
  const CAR_STARS = 2;             // in a car, patrol cars come after you from here
  const carsFor = level => (level >= STARS ? MAX_CARS : level >= 3 ? 2 : 1);
  const MAX_HELICOPTERS = 1;
  const SQUAD_LIMIT = 10;          // no more officers than this out at once
  const CAR_DELAY = 4;             // seconds between sending cars
  const DROP_EVERY = 20;           // seconds between a helicopter lowering officers
  const SIGHT = 1000;              // how far a helicopter sees you from
  const ROPE_SPEED = 520;          // how fast the rope drops and is pulled back up
  const SLIDE_SPEED = 230;         // how fast an officer comes down it
  const HOLD = 26;                 // the rope hangs from this far below the helicopter

  let helicopters = [];
  let timers = new Map();   // player id -> pause before the next patrol car
  let clock = 0;

  const rand = (min, max) => min + Math.random() * (max - min);

  // They arrive from behind you, so there is always a way forward. If you are
  // standing still it could be either side.
  const behind = player => (Math.abs(player.vx) > 60 ? -Math.sign(player.vx) : -(player.facing || 1));
  const approach = (v, target, step) => v < target ? Math.min(v + step, target) : Math.max(v - step, target);

  function reset() {
    helicopters = [];
    timers = new Map();
    clock = 0;
  }

  // Can any of the heavy units see you? (Not if you are indoors.)
  function sees(player) {
    if (player.inHome || player.inPrison || player.inShop) return false;
    if (helicopters.some(h => !h.leaving && Math.abs(World.dx(h.x, player.x)) < SIGHT)) return true;
    return Cars.cars.some(c => c.mode === 'police' && c.driver === 'npc' && !c.wreck && Math.abs(World.dx(c.x, player.x)) < 650);
  }

  function update(dt, me, playerHere) {
    clock += dt;
    if (Net.active && !Net.isHost) {   // the host flies them: just keep the rotors turning
      for (const h of helicopters) {
        h.rotor += dt * 42;
        h.x = World.wrap(h.x + h.vx * dt);
      }
      return;
    }

    const targets = Others.targets(me, playerHere);
    const wanted = t => Boolean(t) && Rules.police && t.here && !t.down && t.level >= STARS;
    // Patrol cars also chase anyone who is driving from two stars up.
    const carChase = t => Boolean(t) && Rules.police && t.here && !t.down && (t.level >= STARS || (t.level >= CAR_STARS && t.who.inCar));

    for (const t of targets) {
      if (!carChase(t)) continue;
      const player = t.who;
      // Patrol cars come in from off screen, one side or the other.
      const wait = (timers.get(t.id) ?? 2) - dt;
      timers.set(t.id, wait);
      if (wait <= 0) {
        const squad = Cars.cars.filter(c => c.mode === 'police' && !c.wreck && !c.burning && (c.for || 0) === t.id);
        if (squad.length < carsFor(t.level) && NPCs.dispatchedCount() < SQUAD_LIMIT) {
          Cars.spawnPolice(player.x + behind(player) * rand(1100, 1500), t.id);
        }
        timers.set(t.id, CAR_DELAY);
      }
      // A helicopter, until the heat is off (five stars only).
      if (wanted(t) && helicopters.filter(h => !h.leaving && h.for === t.id).length < MAX_HELICOPTERS) {
        const side = behind(player);
        const x = World.wrap(player.x + side * 1400);
        helicopters.push({ for: t.id, x, y: World.groundY(x) - 420, vx: 0, vy: 0, facing: -side, rotor: 0, drop: 10, spotX: player.x, phase: rand(0, 6), leaving: false, age: 0 });
      }
    }

    for (const h of helicopters) {
      if (h.crashed) { fall(h, dt); continue; }
      h.age += dt;
      h.rotor += dt * 42;
      const t = targets.find(t => t.id === h.for);
      const player = t ? t.who : { x: h.x, vx: 0, facing: h.facing };
      const playerHere = Boolean(t?.here);
      if (!wanted(t)) h.leaving = true;

      let tx, ty, speed = 640;
      if (h.leaving) {
        // Climb away from the area.
        tx = h.x + (h.facing || 1) * 900;
        ty = World.groundY(h.x) - 900;
        speed = 380;
      } else {
        // Circle over you, a little ahead of whichever way you are going.
        tx = player.x + Math.sin(clock * 0.45 + h.phase) * 170 + (player.vx || 0) * 0.5;
        ty = World.groundY(player.x) - 340 + Math.sin(clock * 0.9 + h.phase) * 22;
        if (h.rope) tx = h.rope.x;   // holds still while officers are on the rope
      }
      const ax = Math.max(-speed, Math.min(speed, World.dx(h.x, tx) * 1.8));
      const ay = Math.max(-240, Math.min(240, (ty - h.y) * 2));
      h.vx = approach(h.vx, ax, 800 * dt);
      h.vy = approach(h.vy, ay, 600 * dt);
      h.x = World.wrap(h.x + h.vx * dt);
      h.y += h.vy * dt;
      if (Math.abs(h.vx) > 50) h.facing = Math.sign(h.vx);
      // The searchlight lags behind, so it sweeps rather than snaps.
      h.spotX += World.dx(h.spotX, player.x) * Math.min(1, dt * 3);
      h.spotX = World.wrap(h.spotX);

      if (h.leaving) h.rope = null;
      else if (h.rope) updateRope(h, dt);

      // Every so often, officers slide down a rope next to you.
      if (!h.leaving && !h.rope && playerHere && !player.inCar && !player.inHome && !player.inPrison && !player.inShop) {
        h.drop -= dt;
        if (h.drop <= 0 && Math.abs(World.dx(h.x, player.x)) < 260 && NPCs.dispatchedCount() < SQUAD_LIMIT) {
          h.rope = lower(h);
          h.drop = DROP_EVERY;
        }
      }
    }
    const from = h => targets.find(t => t.id === h.for)?.who.x ?? me.x;
    helicopters = helicopters.filter(h => !h.gone && !(h.leaving && (h.age > 6 && Math.abs(World.dx(h.x, from(h))) > 1700 || h.y < World.groundY(h.x) - 880)));
  }

  // ---- hit by a plane: it drops out of the sky burning and blows up on the ground.
  function bringDown(h, byPlayer = true) {
    if (!h || h.crashed) return;
    Object.assign(h, { crashed: true, rope: null, leaving: true, byPlayer, vy: Math.min(h.vy || 0, 0) * 0.3 });
    Crash.boom(h.x, h.y, 0.55);
    Crash.bump(8);
  }
  // A guest's plane hit one: the host brings down whichever is there.
  function bringDownAt(x, y, byPlayer = false) {
    const h = helicopters.find(h => !h.crashed && Math.abs(World.dx(h.x, x)) < 140 && Math.abs(h.y - y) < 120);
    if (h) bringDown(h, byPlayer);
  }
  function fall(h, dt) {
    h.age = (h.age || 0) + dt;
    h.vy = (h.vy || 0) + 760 * dt;
    h.vx = approach(h.vx || 0, 0, 90 * dt);
    h.x = World.wrap(h.x + h.vx * dt);
    h.y += h.vy * dt;
    h.rotor += dt * 6;
    if (Math.random() < dt * 40) Crash.flame(h.x + rand(-26, 26), h.y + rand(-12, 14));
    if (Math.random() < dt * 30) Crash.smoke(h.x + rand(-20, 20), h.y - 10, 16);
    const ground = World.groundY(h.x) - 20;
    if (h.y >= ground) {
      Crash.boom(h.x, ground, 1.1);
      Crash.bump(12);
      if (!Net.active || Net.isHost) NPCs.explode(h.x, 220, 80, Boolean(h.byPlayer));
      h.gone = true;
    }
  }

  // A rope goes down with two officers waiting to follow it.
  function lower(h) {
    const officers = [-1, 1].map((side, i) => {
      const body = Player.create(World.wrap(h.x));
      body.hat = '#2f4fb5';
      body.look.color = '#2f4fb5';
      return { body, side, wait: i * 0.7, down: 0, landed: false };
    });
    return { x: h.x, length: 0, officers };
  }

  function updateRope(h, dt) {
    const rope = h.rope;
    const top = h.y + HOLD, full = Math.max(0, World.groundY(h.x) - top);
    if (rope.officers.every(o => o.landed)) {
      rope.length -= ROPE_SPEED * dt;   // everyone is down: haul it back in
      if (rope.length <= 0) h.rope = null;
      return;
    }
    rope.length = Math.min(full, rope.length + ROPE_SPEED * dt);
    if (rope.length < full - 1) return;
    for (const o of rope.officers) {
      if (o.landed || (o.wait -= dt) > 0) continue;
      o.down += SLIDE_SPEED * dt;
      Player.update(o.body, { move: 0 }, dt);
      // Hanging on: feet off the ground, hands up on the rope.
      Object.assign(o.body, { x: h.x, y: top + Math.min(full, o.down), grounded: false, vy: 10 });
      if (o.down >= full) {
        o.landed = true;
        NPCs.dispatchOfficer(World.wrap(h.x + o.side * 30), 'swat', h.for);
      }
    }
  }

  function drawRope(ctx, h) {
    const top = h.y + HOLD;
    ctx.strokeStyle = World.lineColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(h.x, top);
    ctx.lineTo(h.x, top + h.rope.length);
    ctx.stroke();
    for (const o of h.rope.officers) if (!o.landed && o.down > 0) Player.draw(ctx, o.body);
  }

  // ------------------------------------------------------------------ drawing

  function drawHelicopter(ctx, h) {
    const f = h.facing;
    const { body = '#f2f4f8', trim = '#1f3a8a', label = 'POLICE' } = h.livery || {};
    let tilt = Math.max(-0.18, Math.min(0.18, (h.vx / 520) * 0.18));
    if (h.crashed) tilt = (h.tumble = (h.tumble || 0) + 0.07) * f;   // spinning as it falls
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(tilt);
    ctx.scale(f, 1);
    ctx.strokeStyle = World.lineColor;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';

    // Tail boom, fin and tail rotor.
    ctx.fillStyle = World.paint(trim);
    ctx.beginPath();
    ctx.moveTo(-30, -8); ctx.lineTo(-104, -14); ctx.lineTo(-104, -2); ctx.lineTo(-30, 8);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-98, -12); ctx.lineTo(-112, -34); ctx.lineTo(-104, -34); ctx.lineTo(-90, -12);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const blade = Math.sin(h.rotor * 1.7) * 16;
    ctx.moveTo(-108, -26 - blade); ctx.lineTo(-108, -26 + blade);
    ctx.stroke();
    ctx.lineWidth = 2;

    // Body and cockpit glass.
    ctx.fillStyle = World.paint(body);
    ctx.beginPath();
    ctx.ellipse(0, 0, 46, 24, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = World.paint('#9ed0ee');
    ctx.beginPath();
    ctx.ellipse(22, -3, 20, 14, 0, Math.PI, Math.PI * 2.5);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = World.paint(trim);
    ctx.fillRect(-26, 1, 40, 8);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.save();
    ctx.scale(f, 1);        // text must never be mirrored
    ctx.fillText(label, -3 * f, 8);
    ctx.restore();

    // Skids.
    ctx.beginPath();
    ctx.moveTo(-34, 36); ctx.lineTo(40, 36);
    ctx.moveTo(-22, 22); ctx.lineTo(-24, 36);
    ctx.moveTo(24, 22); ctx.lineTo(26, 36);
    ctx.stroke();

    // Main rotor: a blur that seems to spin.
    ctx.fillStyle = 'rgba(40, 40, 50, 0.16)';
    ctx.beginPath();
    ctx.ellipse(0, -34, 92, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 3;
    const reach = Math.abs(Math.cos(h.rotor)) * 90 + 6;
    ctx.beginPath();
    ctx.moveTo(-reach, -34); ctx.lineTo(reach, -34);
    ctx.moveTo(0, -24); ctx.lineTo(0, -34);
    ctx.stroke();

    if (h.livery) {
      // The camera slung under a news helicopter's nose.
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.arc(30, 24, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Red and blue lights flashing under the nose.
      ctx.fillStyle = Math.floor(h.rotor / 3) % 2 ? '#ff3030' : '#3a7bff';
      ctx.beginPath();
      ctx.arc(28, 22, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // A pool of light from the helicopter down to where it is looking.
  function drawSearchlight(ctx, h) {
    const groundX = h.spotX;
    const groundY = World.groundY(groundX);
    const fromX = h.x + h.facing * 26, fromY = h.y + 24;
    const spread = 46;
    const beam = ctx.createLinearGradient(0, fromY, 0, groundY);
    beam.addColorStop(0, 'rgba(255, 246, 200, 0.40)');
    beam.addColorStop(1, 'rgba(255, 246, 200, 0.12)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(fromX - 5, fromY);
    ctx.lineTo(fromX + 5, fromY);
    ctx.lineTo(groundX + spread, groundY);
    ctx.lineTo(groundX - spread, groundY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 250, 220, 0.34)';
    ctx.beginPath();
    ctx.ellipse(groundX, groundY, spread, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- multiplayer
  // You have become the host: fresh helicopters come for whoever is still wanted.
  function adopt() {
    helicopters = [];
    timers = new Map();
  }
  const round = v => Math.round(v * 100) / 100;
  const snapshot = () => helicopters.slice(0, 8).map(h => [h.x, h.y, h.vx, h.facing, h.spotX, h.crashed ? 2 : h.leaving ? 1 : 0,
    h.rope ? h.rope.length : -1, h.rope ? h.rope.x : 0].map(round));

  function sync(list) {
    if (!Net.active || Net.isHost || !Array.isArray(list)) return;
    helicopters = list.slice(0, 8).filter(r => Array.isArray(r) && r.length === 8 && r.every(Number.isFinite))
      .map(([x, y, vx, facing, spotX, leaving, rope, ropeX], i) => ({
        x, y, vx, facing: facing < 0 ? -1 : 1, spotX, leaving: Boolean(leaving), crashed: leaving === 2, rotor: helicopters[i]?.rotor ?? 0,
        rope: rope >= 0 ? { x: ropeX, length: rope, officers: [] } : null,
      }));
  }

  function draw(ctx, cam, view) {
    for (const h of helicopters) {
      if (h.x + 250 < cam.x || h.x - 250 > cam.x + view.w) {
        // Even off to the side its beam may be on screen.
        if (h.spotX + 80 < cam.x || h.spotX - 80 > cam.x + view.w) continue;
      }
      if (!h.leaving && !h.crashed) drawSearchlight(ctx, h);
      if (h.rope) drawRope(ctx, h);
      drawHelicopter(ctx, h);
    }
  }

  return {
    reset, update, draw, sees, drawHelicopter, adopt, snapshot, sync, bringDown, bringDownAt,
    get helicopters() { return helicopters; },
    get siren() { return Math.floor(clock * 4) % 2; },
  };
})();
