// Things lying on the ground that you can pick up: what you were carrying when you died.
// They stay where you fell for ten minutes. Walk over them to take them back.
const Loot = (() => {
  const LIFE = 600;
  const rand = (min, max) => min + Math.random() * (max - min);
  let items = [];   // { id, n, x, y, vx, vy, age, room, ground }

  // list = [{ id, n }]. room is the building's x if you were inside one (else null), ground its floor.
  function drop(list, x, y, room = null, ground = null) {
    list.forEach((s, i) => items.push({
      id: s.id, n: s.n, x, y,
      vx: (i - (list.length - 1) / 2) * 32 + rand(-15, 15), vy: rand(-340, -200),
      age: 0, room, ground,
    }));
  }

  const nameOf = id => (Shop.itemById(id) || { name: id }).name;

  function update(dt, player, canTake) {
    for (const it of items) {
      it.age += dt;
      const floor = it.ground ?? World.groundY(it.x);
      it.vy += 900 * dt;
      it.x += it.vx * dt;
      it.vx *= Math.max(0, 1 - 2.5 * dt);
      it.y = Math.min(floor, it.y + it.vy * dt);
      if (it.y === floor) it.vy = 0;
      if (!canTake || it.age < 1.5) continue;
      const here = player.inShop && player.building ? player.building.x : null;
      if (it.room !== here || player.inHome || player.inPrison) continue;
      if (Math.abs(World.dx(player.x, it.x)) > 30 || Math.abs(it.y - player.y) > 55) continue;
      if (it.id === 'knuckles') {
        if (NPCs.might <= 1) { NPCs.arm(1.5); Inventory.say('You got your knuckles back'); it.n = 0; }
        continue;
      }
      const had = it.n;
      while (it.n > 0 && Inventory.roomFor(it.id)) { Inventory.add(it.id); it.n--; }
      if (it.n < had) Inventory.say(`Picked up ${nameOf(it.id)}${had - it.n > 1 ? ' x' + (had - it.n) : ''}${it.n ? ' (hotbar full: some left)' : ''}`);
    }
    items = items.filter(it => it.n > 0 && it.age < LIFE);
  }

  // room: the x of the building you are in, or null on the street.
  function draw(ctx, cam, view, room) {
    const now = performance.now() / 1000;
    for (const it of items) {
      if (it.room !== room || it.x < cam.x - 40 || it.x > cam.x + view.w + 40) continue;
      const bob = it.vy === 0 ? Math.sin(now * 3 + it.x) * 2.5 : 0;
      const floor = it.ground ?? World.groundY(it.x);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.beginPath(); ctx.ellipse(it.x, floor - 1, 14, 3.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(255, 213, 74, ${0.18 + 0.1 * Math.sin(now * 4)})`;
      ctx.beginPath(); ctx.arc(it.x, it.y - 18 + bob, 24, 0, Math.PI * 2); ctx.fill();
      const pic = Inventory.image(it.id);
      if (pic) ctx.drawImage(pic, it.x - 17, it.y - 36 + bob, 34, 34);
      else { ctx.fillStyle = '#ffd54a'; ctx.fillRect(it.x - 10, it.y - 28 + bob, 20, 20); }
      if (it.n > 1) {
        ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#111';
        ctx.strokeText('x' + it.n, it.x + 14, it.y - 4 + bob); ctx.fillStyle = '#fff'; ctx.fillText('x' + it.n, it.x + 14, it.y - 4 + bob);
      }
    }
  }

  const reset = () => { items = []; };
  return { drop, update, draw, reset, get items() { return items; } };
})();
