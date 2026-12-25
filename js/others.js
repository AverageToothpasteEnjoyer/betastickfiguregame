// The other players in a multiplayer game: what gets sent about you, and drawing them.
// The host also runs the people, cars, planes and street police.
const Others = (() => {
  const POSE = ['thigh1', 'knee1', 'thigh2', 'knee2', 'arm1', 'elbow1', 'arm2', 'elbow2', 'lean', 'air'];
  const GUESS_AHEAD = 0.15;   // seconds to carry on moving when the next update is late

  const round = v => Math.round(v * 100) / 100;

  function capture(player, plane) {
    const car = Cars.driving;
    const subject = plane || player;
    return {
      x: round(subject.x), y: round(subject.y), facing: player.facing,
      where: Player.layerOf(player),
      down: NPCs.dead, stun: player.stun > 0, hurt: player.hurt > 0, crouching: player.crouching, guarding: Boolean(player.guarding),
      attack: player.attack ? { kind: player.attack.kind, progress: round(player.attack.progress) } : null,
      talk: Talk.current?.speaker.netId ?? null,
      grounded: player.grounded, parachute: player.parachute, spin: round(player.spin),
      tased: player.tased > 0, hat: player.hat, gun: player.gun || null,
      pose: POSE.map(key => round(player.pose[key])),
      wanted: Wanted.level, health: NPCs.health, alarm: Prison.alarmed,
      car: car ? {
        id: car.netId ?? (Net.isHost ? car.id : null), hp: round(car.hp),
        model: car.model.id, color: car.color, facing: car.facing, angle: round(car.angle), wheel: round(car.wheel),
        sf: round(car.sf), sr: round(car.sr), tilt: round(car.tilt || 0), trick: car.trick || 0, back: car.lane === 'back', lights: car.lights,
      } : null,
      plane: plane ? { id: plane.netId ?? (Net.isHost ? plane.id : null), speed: round(plane.speed), spool: round(plane.spool), onGround: plane.onGround, model: plane.model.name, facing: plane.drawFacing, pitch: round(plane.pitch), gear: plane.gear } : null,
    };
  }

  const num = (v, fallback = 0) => (Number.isFinite(v) ? v : fallback);
  const side = v => (v < 0 ? -1 : 1);
  const colour = v => (typeof v === 'string' && /^#[0-9a-f]{3,8}$/i.test(v) ? v : null);

  // Whatever arrives from another computer is checked before it is used.
  function clean(s) {
    if (!s || !Number.isFinite(s.x) || !Number.isFinite(s.y) || !Array.isArray(s.pose)) return null;
    const c = s.car, p = s.plane;
    return {
      x: s.x, y: s.y, facing: side(s.facing), where: num(s.where),
      down: Boolean(s.down), alarm: Boolean(s.alarm), stun: Boolean(s.stun), hurt: Boolean(s.hurt), crouching: Boolean(s.crouching), guarding: Boolean(s.guarding),
      attack: s.attack && (s.attack.kind === 'punch' || s.attack.kind === 'kick') ? { kind: s.attack.kind, progress: num(s.attack.progress) } : null,
      talk: Number.isInteger(s.talk) ? s.talk : null,
      wanted: Math.max(0, Math.min(5, Math.floor(num(s.wanted)))),
      health: Math.max(0, Math.min(100, num(s.health, 100))),
      grounded: Boolean(s.grounded), parachute: Boolean(s.parachute), spin: num(s.spin),
      tased: Boolean(s.tased), hat: colour(s.hat), gun: typeof s.gun === 'string' && Object.prototype.hasOwnProperty.call(Guns.SPECS, s.gun) ? s.gun : null,
      pose: POSE.map((_, i) => num(s.pose[i])),
      car: c && Object.prototype.hasOwnProperty.call(CarModels.byId, c.model) ? {
        id: Number.isInteger(c.id) ? c.id : null, hp: num(c.hp, 1), model: c.model, color: colour(c.color) || '#888888', facing: side(c.facing), angle: num(c.angle), wheel: num(c.wheel),
        sf: num(c.sf), sr: num(c.sr), tilt: Math.max(0, Math.min(2.6, num(c.tilt))), trick: c.trick === 1 || c.trick === 2 ? c.trick : 0, back: Boolean(c.back), lights: Boolean(c.lights),
      } : null,
      plane: p && PlaneModels.MODELS.some(m => m.name === p.model) ? {
        id: Number.isInteger(p.id) ? p.id : null, speed: num(p.speed), spool: num(p.spool), onGround: Boolean(p.onGround),
        model: p.model, facing: num(p.facing, 1), pitch: num(p.pitch), gear: Boolean(p.gear),
      } : null,
    };
  }

  // Host: each guest in the shape the people's behaviour expects of a player.
  function proxy(id, p) {
    const s = p.state;
    const who = p.proxy ??= { id, last: {} };
    // The same object for the whole of one swing, so people decide how to react only once.
    const attack = !s.attack ? null
      : who.attack?.kind === s.attack.kind && s.attack.progress >= who.attack.progress ? Object.assign(who.attack, s.attack)
      : { ...s.attack };
    return Object.assign(who, {
      x: s.x, y: s.y, facing: s.facing, grounded: s.grounded, parachute: s.parachute, crouching: s.crouching, guarding: s.guarding,
      stun: s.stun ? 1 : 0, hurt: s.hurt ? 1 : 0, tased: s.tased ? 1 : 0, attack,
      inPrison: s.where === 1, inHome: s.where === 2, inShop: s.where === 3 ? 'dealership' : s.where === 4 ? 'shop' : null,
      plane: s.plane, inCar: Boolean(s.car), car: s.car, carSpeed: Math.abs(p.velocity.x), vx: p.velocity.x, wanted: s.wanted,
      alarm: s.alarm, down: s.down, talk: s.talk, here: !s.plane && !s.down,
    });
  }
  const proxies = () => [...Net.players].map(([id, p]) => proxy(id, p));

  // Everyone the host's police and people can be dealing with, yourself first.
  const targets = (player, here) => [
    { id: 0, who: player, here, level: Wanted.level, down: NPCs.dead },
    ...(Net.active && Net.isHost ? proxies().map(g => ({ id: g.id, who: g, here: g.here, level: g.wanted, down: g.down })) : []),
  ];

  // Glide toward where each player should be by now, instead of jumping between updates.
  function update(dt) {
    const now = performance.now();
    for (const p of Net.players.values()) {
      const s = p.state;
      const ahead = Math.min((now - p.at) / 1000, GUESS_AHEAD);
      const x = World.wrap(s.x + p.velocity.x * ahead);
      const y = s.y + p.velocity.y * ahead;
      if (!p.shown || Math.abs(World.dx(p.shown.x, x)) > 600) p.shown = { x, y };
      else {
        const t = 1 - Math.exp(-18 * dt);
        p.shown.x = World.wrap(p.shown.x + World.dx(p.shown.x, x) * t);
        p.shown.y += (y - p.shown.y) * t;
      }
    }
  }

  function drawName(ctx, name, x, y) {
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    const half = ctx.measureText(name).width / 2 + 6;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.fillRect(x - half, y - 13, half * 2, 18);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(name, x, y);
  }

  function drawHealth(ctx, health, x, y) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.fillRect(x - 25, y, 50, 8);
    ctx.fillStyle = health > 50 ? '#3fbf5f' : health > 25 ? '#e8a00c' : '#e5484d';
    ctx.fillRect(x - 24, y + 1, 48 * health / 100, 6);
  }

  // `where` picks the street (0) or the room you are in.
  function draw(ctx, cam, view, where) {
    const now = performance.now();
    for (const p of Net.players.values()) {
      const s = p.state;
      if (!p.shown || s.where !== where) continue;
      const { x, y } = p.shown;
      if (x + 400 < cam.x || x - 400 > cam.x + view.w) continue;
      let top = 80;
      if (s.plane && s.plane.id !== null) {
        top = PlaneModels.size(PlaneModels.MODELS.find(m => m.name === s.plane.model)).height + 20;   // drawn with the other planes
      } else if (s.plane) {
        const model = PlaneModels.MODELS.find(m => m.name === s.plane.model);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(-s.plane.pitch * s.plane.facing);
        PlaneModels.draw(ctx, model, { facing: s.plane.facing, gearDown: s.plane.gear, paint: World.paint, line: World.lineColor });
        ctx.restore();
        top = PlaneModels.size(model).height + 20;
      } else if (s.car && s.car.id !== null) {
        top = CarModels.byId[s.car.model].height + 30;   // the shared car is drawn with the traffic
      } else if (s.car) {
        const car = s.car, model = CarModels.byId[car.model];
        ctx.save();
        ctx.translate(x, y + (car.back ? -6 : 1));
        ctx.rotate(car.angle);
        if (car.back) ctx.scale(0.93, 0.93);
        if (car.tilt) { const rear = -car.facing * model.length * 0.33; ctx.translate(rear, 0); ctx.rotate(-car.tilt * car.facing); ctx.translate(-rear, 0); }
        CarModels.draw(ctx, model, {
          color: car.color, facing: car.facing, wheel: car.wheel, susF: car.sf, susR: car.sr, lights: car.lights,
          tilt: car.tilt, trick: car.trick,
          siren: null, driver: World.lineColor, paint: World.paint, line: World.lineColor,
        });
        ctx.restore();
        top = model.height + 30;
      } else {
        Player.draw(ctx, {
          x, y, facing: s.facing, grounded: s.grounded, parachute: s.parachute, spin: s.spin, size: 1,
          tased: s.tased ? 1 : 0, hat: s.hat, gun: s.gun, bruises: [], look: { color: World.lineColor, thickness: 3 },
          pose: Object.fromEntries(POSE.map((key, i) => [key, s.pose[i]])),
        });
      }
      drawName(ctx, p.name, x, y - top - 8);
      drawHealth(ctx, s.health, x, y - top);
      if (p.said && now - p.said.at < 5000) drawName(ctx, p.said.text.slice(0, 60), x, y - top - 30);
    }
  }

  return { capture, clean, update, draw, proxies, proxy, targets };
})();
