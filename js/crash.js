// Crash physics. A plane comes apart into rigid bodies (fuselage sections, fin,
// wing, engines, wheels) that keep their momentum, tumble, scrape, hit buildings
// and come to rest. Wreckage stays on the map for a while.
// This is only visual, so Math.random is fine here.
const Crash = (() => {
  const GRAVITY = 900;
  const LIFE = 90;           // seconds wreckage stays around
  const BURN = 28;           // seconds it keeps burning
  const SUBSTEPS = 4;        // small physics steps keep collisions stable
  const MAX_PIECES = 400;
  const MAX_PARTICLES = 600;
  const MAX_LITTER = 1500;

  let pieces = [];
  let particles = [];        // fire, smoke and flying scraps
  let litter = [];           // scraps that have come to rest
  let blasts = [];           // shockwaves and delayed secondary explosions
  let shake = 0;

  const rand = (min, max) => min + Math.random() * (max - min);
  const approach = (v, target, step) => v < target ? Math.min(v + step, target) : Math.max(v - step, target);

  function spark(x, y, kind, vx, vy, size, life) {
    if (particles.length >= MAX_PARTICLES) particles.shift();
    particles.push({ x, y, vx, vy, size, kind, age: 0, life });
  }

  function explode(x, y, strength) {
    for (let i = 0; i < 60 * strength; i++) {
      const angle = rand(0, Math.PI * 2), speed = rand(40, 400) * strength;
      spark(x, y, 'fire', Math.cos(angle) * speed, Math.sin(angle) * speed - 80, rand(10, 38) * strength, rand(0.4, 1.2));
    }
    for (let i = 0; i < 30 * strength; i++) {
      spark(x + rand(-60, 60), y, 'smoke', rand(-90, 90), rand(-180, -20), rand(18, 44), rand(1.8, 4));
    }
    for (let i = 0; i < 35 * strength; i++) {
      spark(x, y, 'scrap', rand(-550, 550) * strength, rand(-650, 50) * strength, rand(2.5, 8), rand(2, 4));
    }
    blasts.push({ x, y, age: 0, wait: 0, strength, ring: true });
    shake = Math.max(shake, 24 * strength);
  }

  // One rigid body. (lx, ly) is its centre in the plane's own coordinates.
  function addPiece(plane, kind, lx, ly, w, h, motion, extra = {}) {
    const { facing, x, y, pitch } = plane;
    const angle = -pitch * facing;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const cx = lx * facing;
    const { vx, vy, hard } = motion;
    if (pieces.length >= MAX_PIECES) pieces.shift();
    pieces.push({
      kind, w, h, cx, cy: ly, facing,
      model: plane.model,
      x: x + cx * cos - ly * sin,
      y: y + cx * sin + ly * cos,
      angle,
      // Everything keeps most of the plane's momentum, then scatters.
      vx: vx * rand(0.65, 1) + rand(-90, 90) * hard + Math.sign(cx) * rand(0, 70) * hard,
      vy: -Math.abs(vy) * rand(0.15, 0.45) - rand(40, 330) * hard,
      spin: rand(-3.5, 3.5) * hard,
      inertia: (w * w + h * h) / 12,
      tear: Array.from({ length: 8 }, () => rand(-1, 1)),
      age: 0, still: 0, asleep: false, burns: Math.random() < 0.65,
      ...extra,
    });
  }

  // plane = what crashed, (vx, vy) = its speed, severity = 0 gentle .. 1 total.
  function wreck(plane, vx, vy, severity = 0.7) {
    const { model, length: L, height: D, top, bottom, x, y } = plane;
    const E = model.engine * 14, T = model.fin * 14;
    const hard = 0.25 + severity * 1.1;
    const motion = { vx, vy, hard };

    // A gentle crash snaps the fuselage in two or three; a bad one shreds it.
    const count = 2 + Math.round(severity * 5);
    const cuts = [-0.52];
    for (let i = 1; i < count; i++) cuts.push(-0.52 + (1.03 * (i + rand(-0.25, 0.25))) / count);
    cuts.push(0.51);
    for (let i = 0; i < count; i++) {
      const w = (cuts[i + 1] - cuts[i]) * L;
      addPiece(plane, 'body', ((cuts[i] + cuts[i + 1]) / 2) * L, (top + bottom) / 2, w, D, motion);
    }

    addPiece(plane, 'fin', -0.41 * L, top - T / 2, 0.24 * L, T, motion);
    addPiece(plane, 'wing', -0.03 * L, bottom - D * 0.1, 0.27 * L, Math.max(10, D * 0.2), motion);
    for (let i = 0; i < (model.quad ? 4 : 2); i++) {
      addPiece(plane, 'engine', rand(-0.1, 0.1) * L, bottom, E * 1.7, E, motion, { burns: true });
    }
    if (plane.gear) {
      const r = Math.max(6, D * 0.13);
      for (let i = 0; i < 3; i++) addPiece(plane, 'wheel', rand(-0.1, 0.35) * L, -r, r * 2, r * 2, motion, { burns: false });
    }

    explode(x, y + (top + bottom) / 2, 0.45 + severity * 0.8);
    // Fuel tanks going up a moment later.
    for (let i = 0; i < Math.round(severity * 3); i++) {
      blasts.push({ x: x + rand(-L, L) * 0.35, y: y - D / 2, age: 0, wait: rand(0.3, 1.6), strength: rand(0.35, 0.7) });
    }
  }

  // Corners used for collision, relative to the centre, after rotation.
  function corners(p) {
    const cos = Math.cos(p.angle), sin = Math.sin(p.angle);
    const w = p.w / 2, h = p.h / 2;
    // Wheels touch with eight points so they roll instead of landing like a box.
    const local = p.kind === 'wheel'
      ? Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4) * w, Math.sin(i * Math.PI / 4) * w])
      : p.kind === 'fin' ? [[-w, -h], [-w * 0.4, -h], [w, h], [-w * 0.7, h]]
      : [[-w, -h], [w, -h], [w, h], [-w, h]];
    return local.map(([x, y]) => [x * cos - y * sin, x * sin + y * cos]);
  }

  // Standard rigid body contact: push back and add friction at each corner
  // that is in the ground, which is what makes pieces tumble and settle flat.
  // The push is along the slope's own normal, so wreckage bounces off a hillside
  // and slides down it instead of only ever being pushed straight up.
  function collideGround(p) {
    let deepest = 0, impact = 0, touching = false;
    for (const [rx, ry] of corners(p)) {
      const gx = p.x + rx;
      const sunk = p.y + ry - World.groundY(gx);
      if (sunk <= 0) continue;
      touching = true;
      deepest = Math.max(deepest, sunk);
      const sl = (World.groundY(gx + 5) - World.groundY(gx - 5)) / 10;
      const len = Math.sqrt(1 + sl * sl);
      const nx = sl / len, ny = -1 / len;            // out of the ground
      const tx = -ny, ty = nx;                         // along it
      const vcx = p.vx - p.spin * ry, vcy = p.vy + p.spin * rx;   // the corner's own velocity
      const into = -(vcx * nx + vcy * ny);
      if (into <= 0) continue;
      const bounce = into > 160 ? 0.28 : 0;
      const arm = rx * ny - ry * nx;
      const normal = ((1 + bounce) * into) / (1 + (arm * arm) / p.inertia);
      p.vx += normal * nx;
      p.vy += normal * ny;
      p.spin += (normal * arm) / p.inertia;
      const slide = vcx * tx + vcy * ty;
      const lever = rx * ty - ry * tx;
      const grip = p.kind === 'wheel' ? 0.15 : 0.6;
      const limit = grip * normal;
      const friction = Math.max(-limit, Math.min(limit, -slide / (1 + (lever * lever) / p.inertia)));
      p.vx += friction * tx;
      p.vy += friction * ty;
      p.spin += (friction * lever) / p.inertia;
      impact = Math.max(impact, into);
    }
    p.y -= deepest;
    return { touching, impact };
  }

  // Sparks from a plane sliding along on its belly.
  function scrape(x, y, speed, dt) {
    if (Math.random() < dt * Math.min(40, speed / 8)) spark(x + rand(-40, 40), y, 'ember', -Math.sign(speed || 1) * rand(20, 120), rand(-240, -60), rand(1.5, 3.2), rand(0.25, 0.7));
    if (Math.random() < dt * 4) spark(x, y - 6, 'smoke', rand(-30, 10), rand(-60, -20), rand(14, 26), rand(0.8, 1.6));
    shake = Math.max(shake, Math.min(5, speed / 90));
  }

  function movePiece(p, dt) {
    const oldX = p.x;
    p.vy += GRAVITY * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.angle += p.spin * dt;

    // Bounce off buildings.
    const reach = (Math.sign(p.vx) * p.w) / 2;
    if (Math.abs(p.vx) > 40 && World.hitsSolid(p.x + reach, p.y) && !World.hitsSolid(oldX, p.y)) {
      p.x = oldX;
      p.vx *= -0.3;
      p.spin *= -0.5;
    }

    p.x = World.wrap(p.x);
    const { touching, impact } = collideGround(p);
    if (impact > 170) {
      const floor = World.groundY(p.x);
      for (let i = 0; i < 6; i++) spark(p.x, floor, 'scrap', rand(-220, 220), rand(-300, -60), rand(2, 5), rand(0.8, 2));
      spark(p.x, floor - 8, 'smoke', rand(-40, 40), rand(-60, -20), rand(14, 26), rand(0.8, 1.6));
      shake = Math.max(shake, Math.min(14, impact / 60));
    }
    if (!touching) return;

    // Scraping along throws sparks.
    if (Math.abs(p.vx) > 90 && Math.random() < dt * 25) {
      spark(p.x, World.groundY(p.x), 'ember', -p.vx * rand(0.1, 0.5), rand(-200, -40), rand(1.5, 3), rand(0.2, 0.6));
    }
    p.vx *= 1 - 1.1 * dt;      // dragging through dirt
    p.spin *= 1 - 1.8 * dt;
    p.still = Math.abs(p.vx) + Math.abs(p.vy) < 25 && Math.abs(p.spin) < 0.25 ? p.still + dt : 0;
    if (p.still > 0.4) {
      p.asleep = true;
      p.vx = p.vy = p.spin = 0;
    }
  }

  function update(dt) {
    for (const p of pieces) {
      p.age += dt;
      for (let i = 0; i < SUBSTEPS && !p.asleep; i++) movePiece(p, dt / SUBSTEPS);
      // Safety net: nothing should still be moving after this long.
      if (p.age > 12) p.asleep = true;

      if (p.burns && p.age < BURN && Math.random() < dt * 6) {
        const fade = 1 - p.age / BURN;
        spark(p.x + rand(-p.w, p.w) * 0.3, p.y, 'fire', rand(-20, 20), rand(-90, -30), rand(7, 18) * (0.4 + fade), rand(0.3, 0.7));
        if (Math.random() < 0.6) spark(p.x, p.y - 20, 'smoke', rand(-10, 30), rand(-100, -40), rand(10, 22), rand(1.5, 3));
      } else if (p.burns && p.age >= BURN && (p.stay || p.age < LIFE - 20) && Math.random() < dt) {
        spark(p.x, p.y - 8, 'smoke', rand(-5, 20), rand(-50, -20), rand(6, 14), rand(1.5, 3));   // smouldering
      }
    }
    pieces = pieces.filter(p => p.stay || p.age < LIFE);

    for (const b of blasts) {
      if (b.wait > 0) {
        b.wait -= dt;
        if (b.wait <= 0) {
          explode(b.x, b.y, b.strength);
          b.done = true;
        }
      } else {
        b.age += dt;
        if (b.age > 0.45) b.done = true;
      }
    }
    blasts = blasts.filter(b => !b.done);

    for (const s of particles) {
      s.age += dt;
      s.x = World.wrap(s.x + s.vx * dt);
      s.y += s.vy * dt;
      if (s.kind === 'scrap' || s.kind === 'ember') {
        s.vy += GRAVITY * dt;
        const floor = World.groundY(s.x);
        if (s.y > floor) {
          s.y = floor;
          s.vy *= -0.3;
          s.vx *= 0.7;
          // A scrap that has stopped bouncing stays as litter.
          if (s.kind === 'scrap' && Math.abs(s.vy) < 40) {
            if (litter.length >= MAX_LITTER) litter.shift();
            litter.push({ x: s.x, size: s.size, tilt: rand(0, 3), age: 0 });
            s.age = s.life;
          }
        }
      } else {
        s.vx *= 1 - 1.5 * dt;
        s.vy *= 1 - 1.5 * dt;
        if (s.kind === 'smoke') s.vy -= 60 * dt;
      }
    }
    particles = particles.filter(s => s.age < s.life);
    for (const l of litter) l.age += dt;
    litter = litter.filter(l => l.stay || l.age < LIFE);
    shake = approach(shake, 0, 40 * dt);
  }

  // Draw the part of the plane belonging to a body section or the fin.
  function drawSlice(ctx, p) {
    const w = p.w / 2, h = p.h / 2;
    ctx.beginPath();
    if (p.kind === 'fin') {
      ctx.rect(-w - 8, -h - 12, p.w + 16, p.h + 14);
    } else {
      // Ragged edges where it tore.
      const ragged = Math.min(22, p.w * 0.18);
      for (let i = 0; i < 4; i++) ctx.lineTo(-w + p.tear[i] * ragged, -h - 4 + ((p.h + 8) * i) / 3);
      for (let i = 3; i >= 0; i--) ctx.lineTo(w + p.tear[4 + i] * ragged, -h - 4 + ((p.h + 8) * i) / 3);
    }
    ctx.closePath();
    ctx.clip();
    ctx.translate(-p.cx, -p.cy);
    PlaneModels.draw(ctx, p.model, { facing: p.facing, gearDown: false, stripped: true, paint: World.paint, line: World.lineColor });
    ctx.fillStyle = 'rgba(20, 15, 10, 0.4)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(p.cx + p.tear[i] * w * 0.7, p.cy + p.tear[i + 4] * h * 0.6, 6 + Math.abs(p.tear[i]) * 12, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawPart(ctx, p) {
    const w = p.w / 2, h = p.h / 2;
    ctx.strokeStyle = World.lineColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (p.kind === 'wheel') {
      ctx.arc(0, 0, w, 0, Math.PI * 2);
      ctx.fillStyle = World.paint('#333338');
    } else if (p.kind === 'engine') {
      ctx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
      ctx.fillStyle = World.paint('#b9bcc2');
    } else {
      for (const [x, y] of [[-w, 0], [-w * 0.6, -h], [w, -h * 0.4], [w * 0.5, h], [-w * 0.7, h * 0.6]]) ctx.lineTo(x * p.facing, y);
      ctx.closePath();
      ctx.fillStyle = World.paint('#c9ced6');
    }
    ctx.fill();
    ctx.stroke();
    if (p.kind !== 'wing') {
      ctx.beginPath();
      ctx.arc(p.kind === 'engine' ? w * 0.6 : 0, 0, h * 0.4, 0, Math.PI * 2);
      ctx.fillStyle = '#3a3d45';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w * 0.8, 0);
      ctx.stroke();
    }
  }

  function draw(ctx) {
    ctx.fillStyle = World.paint('#6b6762');
    for (const l of litter) {
      ctx.save();
      ctx.globalAlpha = l.stay ? 1 : Math.min(1, (LIFE - l.age) / 5);
      ctx.translate(l.x, World.groundY(l.x) - 1);
      ctx.rotate(l.tilt);
      ctx.fillRect(-l.size, -l.size / 3, l.size * 2, l.size * 0.7);
      ctx.restore();
    }

    for (const p of pieces) {
      ctx.save();
      ctx.globalAlpha = p.stay ? 1 : Math.min(1, (LIFE - p.age) / 4);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      if (p.kind === 'body' || p.kind === 'fin') drawSlice(ctx, p);
      else drawPart(ctx, p);
      ctx.restore();
    }

    for (const s of particles) {
      const t = s.age / s.life;
      ctx.globalAlpha = (1 - t) * (s.kind === 'smoke' ? 0.5 : 1);
      ctx.fillStyle = s.kind === 'smoke' ? '#4a4a4f'
        : s.kind === 'scrap' ? '#33302d'
        : s.kind === 'ember' ? '#ffc247'
        : t < 0.25 ? '#ffe27a' : t < 0.6 ? '#ff8a1f' : '#d83a1a';
      const r = s.kind === 'smoke' ? s.size * (0.6 + t * 1.8) : s.kind === 'fire' ? s.size * (1 - t * 0.6) : s.size;
      ctx.beginPath();
      ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const b of blasts) {
      if (!b.ring || b.wait > 0) continue;
      const t = b.age / 0.45;
      ctx.globalAlpha = Math.max(0, 0.7 * (1 - t));
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 8 * (1 - t) + 1;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 20 + t * 320 * b.strength, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function clear() {
    pieces = [];
    particles = [];
    litter = [];
    blasts = [];
    shake = 0;
  }

  return {
    wreck, update, draw, clear, scrape,
    // Wreckage near a crash site stays until the site is cleared away.
    hold(x, range) { for (const p of pieces) if (Math.abs(p.x - x) < range) p.stay = true; for (const l of litter) if (Math.abs(l.x - x) < range) l.stay = true; },
    release(x, range) { pieces = pieces.filter(p => !(p.stay && Math.abs(p.x - x) < range)); litter = litter.filter(l => !(l.stay && Math.abs(l.x - x) < range)); },
    bump(amount) { shake = Math.max(shake, amount); },
    boom(x, y, strength) { explode(x, y, strength); },
    smoke(x, y, size = 12) { spark(x, y, 'smoke', rand(-12, 12), rand(-90, -40), size, rand(1.2, 2.4)); },
    flame(x, y) {
      spark(x, y, 'fire', rand(-20, 20), rand(-130, -50), rand(8, 16), rand(0.3, 0.6));
      if (Math.random() < 0.5) spark(x, y - 14, 'smoke', rand(-12, 12), rand(-100, -50), rand(12, 22), rand(1.4, 2.6));
    },
    sparks(x, y, vx, count = 6) {
      for (let i = 0; i < count; i++) spark(x, y, 'ember', rand(-220, 220) + vx * 0.2, rand(-280, -40), rand(1.5, 3), rand(0.2, 0.6));
    },
    get shake() { return shake; },
    get pieces() { return pieces; },
    get litter() { return litter; },
  };
})();
