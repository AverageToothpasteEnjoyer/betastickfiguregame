// The guns you can buy at the gun store. Put one on your hotbar, pick its slot and click
// to shoot (hold the button for the SMG). They never run out of bullets. Shooting is loud
// and counts as a crime, so the police will want a word.
const Guns = (() => {
  const SPECS = {
    pistol:  { name: 'Pistol',  note: 'click to shoot',                       price: 200, damage: 24, push: 150, wait: 0.35,  range: 700,  pierce: 1, len: 9 },
    shotgun: { name: 'Shotgun', note: 'huge up close, hits two people',       price: 450, damage: 60, push: 420, wait: 0.95,  range: 380,  pierce: 2, len: 22, falloff: true },
    smg:     { name: 'SMG',     note: 'hold the button to spray',             price: 600, damage: 11, push: 60,  wait: 0.085, range: 600,  pierce: 1, len: 14, auto: true },
    rifle:   { name: 'Rifle',   note: 'long range, goes through two people',  price: 850, damage: 55, push: 300, wait: 0.7,   range: 1500, pierce: 2, len: 26 },
    ak47:    { name: 'AK-47',   note: 'full auto, hits hard',                 price: 1200, damage: 20, push: 110, wait: 0.11,  range: 900,  pierce: 1, len: 22, auto: true },
    rpg:     { name: 'RPG',     note: 'fires a rocket that explodes',         price: 2500, damage: 90, push: 0,   wait: 1.8,   range: 1100, pierce: 1, len: 24, rocket: true },
  };
  const ROCKET_SPEED = 900, BLAST_RADIUS = 170;
  let rockets = [];          // in the air: { x, y, dir, left, layer }
  let flashes = [];          // explosions indoors
  const NOISE_WAIT = 4;      // one loud crime per burst of shooting, not one per bullet

  let cool = 0, noise = 0, mouse = false;
  addEventListener('mousedown', e => { if (e.button === 0 && e.target.tagName === 'CANVAS') mouse = true; });
  addEventListener('mouseup', e => { if (e.button === 0) mouse = false; });
  addEventListener('blur', () => { mouse = false; });

  const canShoot = player => !player.parachute
    && !(player.stun > 0) && !(player.hurt > 0) && !(player.tased > 0) && !NPCs.dead && !Prison.serving;

  // Called every step, on foot. Takes the click away from the punch when it fires.
  function update(player, intent, dt) {
    cool = Math.max(0, cool - dt);
    noise = Math.max(0, noise - dt);
    const id = Inventory.heldGun();
    player.gun = id;
    if (!id) return;
    intent.aim = true;                        // arms out, holding it
    const spec = SPECS[id];
    if (cool > 0 || !canShoot(player) || Rules.frozen) return;
    if (!(intent.punch || (spec.auto && (mouse || (Device.touch && intent.useHeld)))) || intent.crouch) return;
    intent.punch = false;
    cool = spec.wait;
    if (noise <= 0) {
      noise = NOISE_WAIT;
      Wanted.crime(10, player.x, { loud: true, what: 'gunfire' });
    }
    if (spec.rocket) launch(player, spec);
    else NPCs.shoot(player, id);
  }

  // How far a shot can go before it meets a wall (indoors, or the ends of the story valley).
  function wallGap(player) {
    const room = player.inShop ? Shop.barriers(player) : player.inHome ? Home.barriers() : player.inPrison ? Prison.barriers : [];
    let nearest = Infinity;
    for (const wall of World.fences.concat(room)) {
      const gap = World.dx(player.x, wall.x) * player.facing;
      if (gap > 0 && gap < nearest && !(wall.gate && wall.gate.open)) nearest = gap;
    }
    return nearest;
  }

  function launch(player, spec) {
    const dir = player.facing, wall = wallGap(player);
    const start = Math.min(12, Math.max(0, wall - 2));   // close in, so it cannot skip past someone right in front of you
    rockets.push({ x: World.wrap(player.x + dir * start), y: player.y - (player.crouching ? 22 : 34), dir, left: Math.min(spec.range, wall) - start, damage: spec.damage, layer: Player.layerOf(player) });
    Sound.play('gun');
  }

  // Has the rocket run into someone, a car or a hillside?
  function struck(r) {
    const body = b => Math.abs(World.dx(r.x, b.x)) < 14 && r.y > b.y - 62 && r.y < b.y + 6 && Player.layerOf(b) === r.layer;
    return (r.layer === 0 && (r.y > World.groundY(r.x) - 4 || Cars.at(r.x, r.y)))
      || NPCs.people.some(n => n.mood !== 'out' && body(n.body))
      || (Net.active && Others.proxies().some(o => o.here && !o.inCar && body(o)));
  }

  // Called every step, whatever you are doing: a rocket keeps flying after you put the launcher away.
  function fly(dt) {
    flashes = flashes.filter(f => (f.age += dt) < 0.45);
    rockets = rockets.filter(r => {
      const step = ROCKET_SPEED * dt;
      r.x = World.wrap(r.x + r.dir * step);
      r.left -= step;
      Crash.smoke(r.x - r.dir * 16, r.y, 1);
      if (r.left > 0 && !struck(r)) return true;
      // Indoors the street's fire and smoke would be hidden behind the room, so draw a flash there.
      if (r.layer) flashes.push({ x: r.x, y: r.y, layer: r.layer, age: 0 });
      else Crash.boom(r.x, r.y, 0.9);
      Crash.bump(14);
      NPCs.explode(r.x, BLAST_RADIUS, r.damage, true, r.layer, r.y);   // you too, if you are close
      if (!r.layer) Cars.blast(r.x, 1000, true);
      return false;
    });
  }

  // Draws what is flying about in one place: the street (0), or the inside you are in.
  function draw(ctx, cam, view, layer = 0) {
    NPCs.drawTracers(ctx, layer);
    for (const f of flashes) {
      if (f.layer !== layer) continue;
      const t = f.age / 0.45, x = cam.x + view.w / 2 + World.dx(cam.x + view.w / 2, f.x);
      ctx.globalAlpha = 1 - t;
      for (const [size, colour] of [[75, '#f97316'], [50, '#fbbf24'], [25, '#fff7d6']]) {
        ctx.fillStyle = colour;
        ctx.beginPath(); ctx.arc(x, f.y, size * (0.35 + 0.65 * t), 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    for (const r of rockets) {
      if (r.layer !== layer) continue;
      const x = cam.x + view.w / 2 + World.dx(cam.x + view.w / 2, r.x);
      ctx.save();
      ctx.translate(x, r.y);
      ctx.scale(r.dir, 1);
      ctx.fillStyle = '#f97316';
      ctx.beginPath(); ctx.moveTo(-9, -3); ctx.lineTo(-20 - Math.random() * 7, 0); ctx.lineTo(-9, 3); ctx.fill();
      ctx.fillStyle = '#4d7c0f';
      ctx.fillRect(-9, -3, 18, 6);
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath(); ctx.moveTo(9, -4); ctx.lineTo(18, 0); ctx.lineTo(9, 4); ctx.fill();
      ctx.restore();
    }
  }

  const reset = () => { rockets = []; flashes = []; cool = 0; };

  return { SPECS, update, fly, draw, reset, wallGap, get cooling() { return cool > 0; } };
})();
