// What turns up after a plane crash: tape round the site, ambulances and
// paramedics, news helicopters and reporters, and when it hit buildings, fire
// engines and firefighters too. It all stays until you have been
// away from the area for 10 minutes (coming back resets the clock).
// Ordinary people and ordinary
// traffic cannot get past the tape; you and the police can.
const Aftermath = (() => {
  const LINES = ['Breaking news...', 'We are live at the scene', 'Back to you, studio', 'Witnesses say...', 'Unbelievable scenes here'];

  const WATCH_RANGE = 2200;   // closer than this counts as being in the area
  const CLEAR_AFTER = 600;    // seconds away before it is all cleared up

  let sites = [];

  const rand = (min, max) => min + Math.random() * (max - min);
  const approach = (v, target, step) => v < target ? Math.min(v + step, target) : Math.max(v - step, target);
  const idle = () => ({ move: 0, run: false, crouch: false, jump: false });

  function reset() { sites = []; }

  function person(x, hat, color = '#8a8f98') {
    const body = Player.create(World.wrap(x));
    body.hat = hat;
    body.look.color = color;   // grey, like everyone else
    return body;
  }

  // Walk towards x. True once there.
  function walkTo(body, x, intent, run = false) {
    const gap = World.dx(body.x, x);
    if (Math.abs(gap) <= 8) return true;
    intent.move = Math.sign(gap);
    intent.run = run;
    return false;
  }

  function add({ x, radius, hits = [] }) {
    // The tape goes round any buildings that were hit, too.
    const spread = hits.reduce((far, h) => Math.max(far, Math.abs(World.dx(x, h.x)) + h.w / 2), 0);
    const half = Math.max(260, Math.min(520, radius), Math.min(700, spread + 40));
    const site = { x, half, age: 0, away: 0, ambulances: [], medics: [], reporters: [], choppers: [], trucks: [], fighters: [], fires: [] };
    // Each building that was hit is on fire until the firefighters put it out.
    for (const h of hits.slice(0, 6)) {
      const hp = rand(18, 30);
      site.fires.push({ x: h.x, w: h.w, h: Math.max(30, h.h * (h.keep ?? 1)), hp, hp0: hp, out: 0, spray: 0 });
    }
    for (const side of site.fires.length ? [-1, 1] : []) {
      site.trucks.push({ side, x: World.wrap(x + side * (half + 1300)), park: World.wrap(x + side * (half + 150)), facing: -side, vx: 0, parked: false });
    }
    for (const side of [-1, 1]) {
      site.ambulances.push({ side, x: World.wrap(x + side * (half + 900)), park: World.wrap(x + side * (half - 90)), facing: -side, vx: 0, parked: false });
      const spot = x + side * (half + 45);
      site.reporters.push({ role: 'anchor', side, spot, body: person(spot + side * 420, '#1d4ed8'), talk: rand(2, 5) });
      site.reporters.push({ role: 'camera', side, spot: spot + side * 55, body: person(spot + side * 500, '#111827'), talk: 0 });
      site.choppers.push({
        side, x: World.wrap(x + side * 1500), y: World.groundY(x) - 620, vx: 0, facing: -side, rotor: rand(0, 6), phase: side * 1.6,
        height: 330 + (side > 0 ? 90 : 0),
        livery: side > 0 ? { body: '#f2f4f8', trim: '#c2410c', label: 'NEWS 7' } : { body: '#fde68a', trim: '#7c2d12', label: 'STICK TV' },
      });
    }
    sites.push(site);
  }

  // Would going from one x to another take you through the tape, into a site?
  function blocks(from, to) {
    return sites.some(s => Math.abs(World.dx(s.x, from)) >= s.half && Math.abs(World.dx(s.x, to)) < s.half);
  }

  // Someone lying at the site whom nobody is seeing to yet.
  function casualty(site, medic) {
    let best = null, bestGap = Infinity;
    for (const npc of NPCs.people) {
      if (npc.mood !== 'out' || npc.treated || Math.abs(World.dx(site.x, npc.body.x)) > site.half + 120) continue;
      if (site.medics.some(m => m !== medic && m.patient === npc)) continue;
      const gap = Math.abs(World.dx(medic.body.x, npc.body.x));
      if (gap < bestGap) [best, bestGap] = [npc, gap];
    }
    return best;
  }

  function updateMedic(site, medic, dt) {
    const intent = idle();
    {
      if (!medic.patient || !NPCs.people.includes(medic.patient) || medic.patient.mood !== 'out') {
        medic.patient = casualty(site, medic);
        medic.work = 0;
      }
      const patient = medic.patient;
      if (patient) {
        if (walkTo(medic.body, patient.body.x - 16, intent, true)) {
          intent.crouch = true;
          intent.face = 1;
          medic.work += dt;
          if (medic.work > 3) {
            patient.treated = true;
            if (patient.temporary) patient.out = 999;   // taken away
            medic.patient = null;
          }
        }
      } else if (walkTo(medic.body, medic.van.x + medic.offset, intent)) {
        intent.face = -medic.van.side;
      }
    }
    Player.update(medic.body, intent, dt);
  }

  // A fire that still burns and has fewer than two firefighters on it, the nearest to this one.
  function blaze(site, fighter) {
    let best = null, bestGap = Infinity;
    for (const fire of site.fires) {
      if (fire.hp <= 0 || site.fighters.filter(f => f !== fighter && f.fire === fire).length >= 2) continue;
      const gap = Math.abs(World.dx(fighter.body.x, fire.x));
      if (gap < bestGap) [best, bestGap] = [fire, gap];
    }
    return best;
  }

  function updateFighter(site, f, dt) {
    const intent = idle();
    f.spray = false;
    if (!f.fire || f.fire.hp <= 0) f.fire = blaze(site, f);
    const fire = f.fire;
    if (fire) {
      // Stand off from the building, on the side the engine came from, and soak it.
      const spot = fire.x + f.truck.side * (fire.w / 2 + 60 + f.slot * 50);
      if (walkTo(f.body, spot, intent, true)) {
        intent.face = Math.sign(World.dx(f.body.x, fire.x)) || 1;
        intent.aim = true;
        f.spray = true;
        fire.hp -= dt * 1.2;
        fire.spray = 0.3;
      }
    } else if (walkTo(f.body, f.truck.x + f.slot * 40 - 20, intent)) {
      intent.face = -f.truck.side;
    }
    Player.update(f.body, intent, dt);
  }

  function update(dt, focus = 0) {
    for (const site of sites) {
      site.age += dt;
      // Being nearby keeps it all there; 10 minutes away and it is cleared up, wreckage and all.
      site.away = Math.abs(World.dx(site.x, focus)) < WATCH_RANGE ? 0 : site.away + dt;
      site.sweep = (site.sweep || 0) - dt;
      if (site.sweep <= 0) { Crash.hold(site.x, site.half + 800); site.sweep = 1; }
    }
    for (const site of sites.filter(s => s.away > CLEAR_AFTER)) Crash.release(site.x, site.half + 800);
    sites = sites.filter(s => s.away <= CLEAR_AFTER);
    for (const site of sites) site.choppers = site.choppers.filter(c => !c.gone);
    for (const site of sites) {

      for (const van of site.ambulances) {
        const gap = World.dx(van.x, van.park);
        const speed = Math.sign(gap) * Math.min(460, Math.abs(gap) * 2.5);
        van.vx = approach(van.vx, speed, 900 * dt);
        van.x = World.wrap(van.x + van.vx * dt);
        if (Math.abs(van.vx) > 20) van.facing = Math.sign(van.vx);
        if (!van.parked && Math.abs(gap) < 6) {
          van.parked = true;
          for (const offset of [-30, 30]) {
            site.medics.push({ van, offset, body: person(van.x + offset, '#dc2626'), patient: null, work: 0 });
          }
        }
      }

      for (const medic of site.medics) updateMedic(site, medic, dt);

      for (const truck of site.trucks) {
        const gap = World.dx(truck.x, truck.park);
        const speed = Math.sign(gap) * Math.min(420, Math.abs(gap) * 2.2);
        truck.vx = approach(truck.vx, speed, 800 * dt);
        truck.x = World.wrap(truck.x + truck.vx * dt);
        if (Math.abs(truck.vx) > 20) truck.facing = Math.sign(truck.vx);
        if (!truck.parked && Math.abs(gap) < 6) {
          truck.parked = true;
          for (const slot of [0, 1]) site.fighters.push({ truck, slot, body: person(truck.x + slot * 30, '#eab308', '#7c2d12'), fire: null, spray: false });
        }
      }
      for (const f of site.fighters) updateFighter(site, f, dt);
      // The flames: strongest at first, dying down as they are hosed.
      for (const fire of site.fires) {
        fire.spray = Math.max(0, fire.spray - dt);
        if (Math.abs(World.dx(focus, fire.x)) > 1600) continue;
        const gy = World.groundY(fire.x);
        if (fire.hp > 0) {
          const strength = 0.3 + 0.7 * (fire.hp / fire.hp0);
          if (Math.random() < dt * 15 * strength) Crash.flame(fire.x + (Math.random() - 0.5) * fire.w * 0.8, gy - 8 - Math.random() * fire.h * 0.8);
        } else {
          fire.out += dt;
          if (fire.out < 12 && Math.random() < dt * 4) Crash.smoke(fire.x + (Math.random() - 0.5) * fire.w * 0.6, gy - 10 - Math.random() * fire.h * 0.5, 14);
        }
      }

      for (const reporter of site.reporters) {
        const intent = idle();
        if (walkTo(reporter.body, World.wrap(reporter.spot), intent, true)) {
          intent.face = -reporter.side;
          intent.aim = true;                  // holding up the microphone or camera
          if (reporter.role === 'anchor' && (reporter.talk -= dt) <= 0) {
            NPCs.say(reporter.body.x, reporter.body.y - 80, LINES[Math.floor(Math.random() * LINES.length)], '#1d4ed8');
            reporter.talk = rand(3.5, 7);
          }
        }
        Player.update(reporter.body, intent, dt);
      }

      for (const c of site.choppers) {
        if (c.crashed) {   // brought down by a plane
          c.vy = (c.vy || 0) + 760 * dt;
          c.y += c.vy * dt;
          c.x = World.wrap(c.x + c.vx * dt);
          c.rotor += dt * 6;
          if (Math.random() < dt * 40) Crash.flame(c.x + rand(-26, 26), c.y + rand(-12, 14));
          const ground = World.groundY(c.x) - 20;
          if (c.y >= ground) { Crash.boom(c.x, ground, 1.1); Crash.bump(12); c.gone = true; }
          continue;
        }
        c.rotor += dt * 42;
        const tx = site.x + Math.sin(site.age * 0.4 + c.phase) * site.half * 0.8;
        const ty = World.groundY(site.x) - c.height + Math.sin(site.age * 1.1 + c.phase) * 14;
        const want = Math.max(-420, Math.min(420, World.dx(c.x, tx) * 1.5));
        c.vx = approach(c.vx, want, 500 * dt);
        c.x = World.wrap(c.x + c.vx * dt);
        c.y += Math.max(-220, Math.min(220, (ty - c.y) * 1.5)) * dt;
        // While filming they face the wreck.
        const look = Math.abs(c.vx) > 140 ? c.vx : World.dx(c.x, site.x);
        if (Math.abs(look) > 20) c.facing = Math.sign(look);
      }
    }
  }

  // ------------------------------------------------------------------ drawing

  function drawTape(ctx, x) {
    const gy = World.groundY(x);
    ctx.strokeStyle = World.lineColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (const dx of [-26, 26]) { ctx.moveTo(x + dx, gy); ctx.lineTo(x + dx, gy - 38); }
    ctx.stroke();
    for (const top of [34, 20]) {
      ctx.fillStyle = World.paint('#facc15');
      ctx.fillRect(x - 30, gy - top, 60, 8);
      ctx.fillStyle = '#18181b';
      for (let i = -30; i < 28; i += 12) ctx.fillRect(x + i, gy - top, 5, 8);
      ctx.strokeRect(x - 30, gy - top, 60, 8);
    }
  }

  function drawAmbulance(ctx, van, age) {
    const gy = World.groundY(van.x);
    ctx.save();
    ctx.translate(van.x, gy);
    ctx.scale(van.facing, 1);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = World.lineColor;
    ctx.lineWidth = 1.8;
    const shape = (points, fill) => {
      ctx.beginPath();
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
    };
    shape([[-84, -14], [-84, -78], [32, -78], [32, -14]], World.paint('#f8fafc'));                            // box
    shape([[32, -14], [32, -64], [56, -64], [74, -42], [86, -36], [86, -14]], World.paint('#f8fafc'));        // cab
    shape([[39, -59], [54, -59], [68, -42], [39, -42]], World.paint('#9cc7e0'));
    ctx.fillStyle = World.paint('#dc2626');
    ctx.fillRect(-83, -36, 168, 8);
    ctx.fillRect(-44, -70, 9, 27);
    ctx.fillRect(-53, -61, 27, 9);
    ctx.fillStyle = '#18181b';
    ctx.font = 'bold 9px sans-serif';
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(2, -52);
    ctx.scale(van.facing, 1);
    ctx.fillText('AMBULANCE', 0, 0);
    ctx.restore();
    const red = Math.floor(age * 6) % 2;
    for (const [x, on] of [[-70, red], [18, !red]]) {
      ctx.fillStyle = on ? '#ff2a2a' : '#2a6bff';
      ctx.fillRect(x, -85, 14, 7);
      ctx.fillStyle = on ? 'rgba(255, 42, 42, 0.25)' : 'rgba(42, 107, 255, 0.25)';
      ctx.beginPath();
      ctx.arc(x + 7, -82, 17, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const x of [-56, 58]) {
      for (const [r, fill] of [[14, '#17171a'], [7, World.paint('#c9ced6')], [2.5, '#555a63']]) {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.arc(x, -13, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawFireEngine(ctx, van, age) {
    const gy = World.groundY(van.x);
    ctx.save();
    ctx.translate(van.x, gy);
    ctx.scale(van.facing, 1);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = World.lineColor;
    ctx.lineWidth = 1.8;
    const shape = (points, fill) => {
      ctx.beginPath();
      points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.stroke();
    };
    shape([[-100, -14], [-100, -72], [30, -72], [30, -14]], World.paint('#c81e1e'));                       // body
    shape([[30, -14], [30, -66], [60, -66], [80, -44], [94, -38], [94, -14]], World.paint('#c81e1e'));      // cab
    shape([[37, -61], [58, -61], [73, -44], [37, -44]], World.paint('#9cc7e0'));
    ctx.fillStyle = World.paint('#fde047');
    ctx.fillRect(-99, -40, 192, 6);
    ctx.fillStyle = World.paint('#c9ced6');                                                                  // ladder on top
    ctx.fillRect(-92, -84, 118, 6);
    ctx.strokeRect(-92, -84, 118, 6);
    ctx.beginPath();
    for (let x = -84; x < 24; x += 14) { ctx.moveTo(x, -84); ctx.lineTo(x, -78); }
    ctx.stroke();
    ctx.strokeStyle = World.lineColor;
    ctx.beginPath();                                                                                             // hose reel and lockers
    ctx.arc(-70, -56, 9, 0, Math.PI * 2);
    ctx.moveTo(-40, -70); ctx.lineTo(-40, -42); ctx.moveTo(-8, -70); ctx.lineTo(-8, -42);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 8px sans-serif';
    ctx.textAlign = 'center';
    ctx.save();
    ctx.translate(-24, -26);
    ctx.scale(van.facing, 1);
    ctx.fillText('FIRE DEPT', 0, 0);
    ctx.restore();
    const red = Math.floor(age * 6) % 2;
    for (const [x, on] of [[-90, red], [20, !red]]) {
      ctx.fillStyle = on ? '#ff2a2a' : '#2a6bff';
      ctx.fillRect(x, -77, 14, 6);
    }
    for (const x of [-64, 60]) {
      for (const [r, fill] of [[14, '#17171a'], [7, World.paint('#c9ced6')], [2.5, '#555a63']]) {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.arc(x, -13, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Water from a hose, in a few arcs that shimmer.
  function drawSpray(ctx, body, fire) {
    const f = body.facing;
    const sx = body.x + f * 16, sy = body.y - 36;
    const tx = fire.x + (Math.random() - 0.5) * fire.w * 0.5, ty = World.groundY(fire.x) - 20 - Math.random() * fire.h * 0.6;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      const peak = Math.min(sy, ty) - 30 - Math.random() * 30;
      ctx.strokeStyle = i % 2 ? 'rgba(147, 197, 253, 0.8)' : 'rgba(219, 234, 254, 0.9)';
      ctx.lineWidth = 2 + Math.random() * 2;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo((sx + tx) / 2, peak, tx + (Math.random() - 0.5) * 20, ty);
      ctx.stroke();
    }
    ctx.lineCap = 'butt';
  }

  const onScreen = (x, cam, view, margin) => x > cam.x - margin && x < cam.x + view.w + margin;

  // Everything standing on the ground.
  function draw(ctx, cam, view) {
    for (const site of sites) {
      for (const side of [-1, 1]) {
        const x = World.wrap(site.x + side * site.half);
        if (onScreen(x, cam, view, 60)) drawTape(ctx, x);
      }
      for (const van of site.ambulances) if (onScreen(van.x, cam, view, 120)) drawAmbulance(ctx, van, site.age);
      for (const truck of site.trucks) if (onScreen(truck.x, cam, view, 140)) drawFireEngine(ctx, truck, site.age);
      for (const f of site.fighters) {
        if (!onScreen(f.body.x, cam, view, 200)) continue;
        Player.draw(ctx, f.body);
        if (f.spray && f.fire) drawSpray(ctx, f.body, f.fire);
      }
      for (const medic of site.medics) {
        if (!onScreen(medic.body.x, cam, view, 60)) continue;
        Player.draw(ctx, medic.body);
        ctx.fillStyle = '#fff';                 // the medical bag
        ctx.fillRect(medic.body.x - 16, medic.body.y - (medic.body.crouching ? 10 : 30), 12, 10);
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(medic.body.x - 11.5, medic.body.y - (medic.body.crouching ? 8.5 : 28.5), 3, 7);
        ctx.fillRect(medic.body.x - 13.5, medic.body.y - (medic.body.crouching ? 6.5 : 26.5), 7, 3);
      }
      for (const { body, role } of site.reporters) {
        if (!onScreen(body.x, cam, view, 60)) continue;
        Player.draw(ctx, body);
        if (!body.aiming) continue;
        const f = body.facing;
        ctx.fillStyle = '#18181b';
        if (role === 'anchor') {
          ctx.beginPath();
          ctx.arc(body.x + f * 17, body.y - 38, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(body.x + f * 17 - 1.5, body.y - 36, 3, 8);
        } else {
          ctx.fillRect(body.x + f * 8 - 8, body.y - 50, 16, 11);
          ctx.fillRect(body.x + f * 18 - 3, body.y - 48, 6, 7);
          ctx.fillStyle = '#ff2a2a';
          ctx.fillRect(body.x + f * 4 - 2, body.y - 53, 4, 3);
        }
      }
    }
  }

  // The news helicopters, up in the sky.
  function drawSky(ctx, cam, view) {
    for (const site of sites) {
      for (const c of site.choppers) if (onScreen(c.x, cam, view, 200)) Police.drawHelicopter(ctx, c);
    }
  }

  // Hit by a plane: it falls.
  function bringDown(c) { if (c && !c.crashed) Object.assign(c, { crashed: true, vy: 0 }); Crash.boom(c.x, c.y, 0.55); }
  const choppers = () => sites.flatMap(s => s.choppers).filter(c => !c.crashed);

  return { reset, add, update, draw, drawSky, blocks, bringDown, choppers, get sites() { return sites; } };
})();
