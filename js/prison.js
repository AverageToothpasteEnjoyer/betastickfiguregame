// The prison. When you are arrested you wake up in a cell and serve a sentence,
// unless you break out first.
//
// A whole building, left to right (distances from the compound's left edge, `x0`):
//
//   front gate 0 | yard | yard gate 560 | lobby | security door 940 | mess hall | cell door 1260 | cell | end wall 1500
//
// Four doors stand between you and freedom. You can wear them down with your
// fists (loud: the guards come), or beat a guard and take his keys (quiet).
//
// From the street you only see the outside of the building. Once you are
// inside (`player.inPrison`) the walls are cut away so you can see the rooms.
const Prison = (() => {
  const WALL = 190;
  const SIZE = 1500;                    // width of the compound
  const ROOF = 250;                     // height of the main building
  const CELL_AT = 1385;                 // where you wake up
  const DOORS = [
    { name: 'gate', at: 0,    hp: 220, stone: true },
    { name: 'yard', at: 560,  hp: 160, stone: true },
    { name: 'hall', at: 940,  hp: 180, stone: true },
    { name: 'cell', at: 1260, hp: 120, stone: false },
  ];
  const GUARD_HOMES = [280, 750, 1030, 1170];   // yard, lobby, and two in the mess hall
  const EXTRA_TIME = 10;                // seconds added each time you are dragged back
  const NOISE_TIME = 25;                // how long the guards stay on alert after a bang
  const PICKUP = 26;

  let zone = null;
  let barriers = [];
  let doors = [];
  let serving = false;
  let left = 0;
  let hasKeys = false;
  let alarm = 0;
  let fade = 0;
  let fadeText = '';
  let keys = [];

  const rand = (min, max) => min + Math.random() * (max - min);
  const rel = x => World.dx(zone.x0, x);

  function reset() {
    zone = World.prison;
    serving = false;
    left = 0;
    hasKeys = false;
    alarm = 0;
    fade = 0;
    keys = [];
    barriers = [];
    doors = [];
    if (!zone) return;
    for (const d of DOORS) {
      const door = { ...d, x: zone.x0 + d.at, max: d.hp, open: false };
      doors.push(door);
      barriers.push({ x: door.x, height: 9999, gate: door });
    }
    barriers.push({ x: zone.x0 + SIZE, height: 9999, gate: null });   // the end wall
  }

  function repairDoors() {
    for (const door of doors) {
      door.hp = door.max;
      door.open = false;
    }
  }

  const contains = x => Boolean(zone) && rel(x) >= -4 && rel(x) <= SIZE + 4;
  const inCell = x => Boolean(zone) && rel(x) > 1266 && rel(x) < SIZE - 4;
  const door = name => doors.find(d => d.name === name);

  function place(player, x) {
    Object.assign(player, {
      x: World.wrap(x), y: World.groundY(x), vx: 0, vy: 0, grounded: true,
      stun: 0, hurt: 0, tased: 0, spin: 0, parachute: false, attack: null,
      inPrison: true, inHome: false, inShop: null, building: null, floor: 0, floorY: null,
    });
  }

  // Taken to prison: a fresh cell, locked doors, a sentence.
  function lock(player, seconds) {
    serving = true;
    left = seconds;
    hasKeys = false;
    keys = [];
    alarm = 0;
    repairDoors();
    place(player, zone.x0 + CELL_AT);
    player.facing = -1;
    fade = 1.6;
    fadeText = 'BUSTED';
  }

  // Caught trying to escape: back in the cell with more time on the sentence.
  function recapture(player) {
    left += EXTRA_TIME;
    hasKeys = false;
    keys = [];
    alarm = 0;
    repairDoors();
    place(player, zone.x0 + CELL_AT);
    player.facing = -1;
    fade = 1.0;
    fadeText = 'BACK IN YOUR CELL';
  }

  // Dying ends your sentence: you wake up at home a free person, and stay there.
  function pardon() {
    if (!serving && !hasKeys && !alarm) return;
    serving = false;
    left = 0;
    hasKeys = false;
    keys = [];
    alarm = 0;
    repairDoors();
  }

  // Time served: let out through the front gate.
  function release(player) {
    serving = false;
    hasKeys = false;
    alarm = 0;
    repairDoors();
    place(player, zone.x0 - 90);
    player.inPrison = false;
    player.facing = -1;
    fade = 1.2;
    fadeText = 'RELEASED';
  }

  // Returns what happened this step: 'released', 'escaped', 'keys'.
  function update(dt, player, guards) {
    const events = [];
    fade = Math.max(0, fade - dt);
    alarm = Math.max(0, alarm - dt);
    if (!zone) return events;

    for (const key of keys) {
      key.vy += 900 * dt;
      key.x = World.wrap(key.x + key.vx * dt);
      key.y = Math.min(World.groundY(key.x), key.y + key.vy * dt);
      if (key.y >= World.groundY(key.x)) key.vx = key.vy = 0;
      if (!hasKeys && player.inPrison && Math.abs(World.dx(player.x, key.x)) < PICKUP && Math.abs(key.y - player.y) < 40) {
        hasKeys = true;
        key.taken = true;
        events.push('keys');
      }
    }
    keys = keys.filter(key => !key.taken);

    if (serving) {
      if (player.inPrison && !contains(player.x)) {
        // Out through the gate: back on the street.
        serving = false;
        player.inPrison = false;
        alarm = 0;
        events.push('escaped');
      } else {
        // Wandering the corridors in view of a guard sets off the alarm.
        if (!inCell(player.x) && guards.some(g => g.mood !== 'out' && g.body.inPrison && Math.abs(World.dx(player.x, g.body.x)) < 450)) {
          alarm = Math.max(alarm, 3);
        }
        left -= dt;
        if (left <= 0) {
          release(player);
          events.push('released');
        }
      }
    }
    return events;
  }

  // A punch or kick that lands on a door. Returns the door, if it hit one.
  function hitDoor(player, attack) {
    if (!zone || !player.inPrison) return null;
    for (const d of doors) {
      if (d.open) continue;
      const gap = World.dx(player.x, d.x);
      if (Math.abs(gap) < (attack.kind === 'kick' ? 48 : 38) && gap * player.facing > 0) {
        d.hp -= attack.kind === 'kick' ? 16 : 10;
        alarm = NOISE_TIME;
        if (d.hp <= 0) d.open = true;
        return d;
      }
    }
    return null;
  }

  // A closed door within reach, if you have keys to open it.
  const nearDoor = player => (hasKeys && zone && player.inPrison && doors.find(d => !d.open && Math.abs(World.dx(player.x, d.x)) < 46)) || null;

  function unlock(d) {
    d.open = true;
  }

  function dropKeys(x, y) {
    keys.push({ x, y: y - 30, vx: rand(-60, 60), vy: -220 });
  }

  const noise = () => { alarm = NOISE_TIME; };

  // Guards go hunting while the alarm is up and you are in or near the compound.
  // `ringing` is whether that player's alarm is up: each player has their own.
  const alerted = (player, here, ringing = alarm > 0) => Boolean(zone) && here && ringing && Math.abs(World.dx(zone.x0 + SIZE / 2, player.x)) < 1100;

  // Where a guard may stroll, given where he starts: yard, lobby or mess hall.
  function boundsFor(home) {
    const r = rel(home);
    const [a, b] = r < 540 ? [80, 520] : r < 920 ? [585, 900] : [965, 1220];
    return [zone.x0 + a, zone.x0 + b];
  }
  const guardHomes = () => (zone ? GUARD_HOMES.map(at => zone.x0 + at) : []);
  const keepInside = x => Math.min(Math.max(rel(x), 14), SIZE - 14) + zone.x0;

  // ------------------------------------------------------------------ drawing

  function crackLines(ctx, d, gy, wide) {
    const damage = 1 - d.hp / d.max;
    if (damage <= 0.05) return;
    ctx.save();
    ctx.strokeStyle = '#e0952b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < Math.ceil(damage * 6); i++) {
      const y = gy - 14 - i * (wide ? 18 : 14);
      ctx.moveTo(d.x - 10, y); ctx.lineTo(d.x - 2, y - 6); ctx.lineTo(d.x + 5, y + 2); ctx.lineTo(d.x + 12, y - 5);
    }
    ctx.stroke();
    ctx.restore();
  }

  function bricks(ctx, x, y, w, h) {
    ctx.save();
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.28;
    ctx.beginPath();
    for (let row = 0, yy = y + 14; yy < y + h; row++, yy += 14) {
      ctx.moveTo(x, yy); ctx.lineTo(x + w, yy);
      for (let xx = x + (row % 2 ? 9 : 0); xx < x + w; xx += 18) { ctx.moveTo(xx, yy); ctx.lineTo(xx, yy - 14); }
    }
    ctx.stroke();
    ctx.restore();
  }

  function razorWire(ctx, from, to, y) {
    ctx.save();
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let x = from; x < to; x += 8) ctx.arc(x + 4, y - 5, 5, Math.PI, Math.PI * 2.9);
    ctx.stroke();
    ctx.restore();
  }

  function wallColumn(ctx, x, gy) {
    ctx.fillStyle = World.paint('#8f897e');
    ctx.fillRect(x - 13, gy - WALL, 26, WALL);
    ctx.strokeRect(x - 13, gy - WALL, 26, WALL);
    bricks(ctx, x - 13, gy - WALL, 26, WALL);
    razorWire(ctx, x - 14, x + 14, gy - WALL);
  }

  function drawBars(ctx, d, gy) {
    const top = gy - 132;
    ctx.lineWidth = 3;
    if (d.open) {
      // Swung wide, or torn out: a few bent stumps.
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        ctx.moveTo(d.x - 10, gy - 4 - i * 6);
        ctx.lineTo(d.x - 30 - i * 3, gy - 24 - i * 14);
      }
      ctx.stroke();
      return;
    }
    ctx.beginPath();
    for (let x = d.x - 14; x <= d.x + 14; x += 7) { ctx.moveTo(x, gy); ctx.lineTo(x, top); }
    ctx.moveTo(d.x - 15, top + 4); ctx.lineTo(d.x + 15, top + 4);
    ctx.moveTo(d.x - 15, gy - 55); ctx.lineTo(d.x + 15, gy - 55);
    ctx.stroke();
    crackLines(ctx, d, gy, true);
  }

  function drawGate(ctx, d, gy) {
    wallColumn(ctx, d.x, gy);
    // A steel door set into the wall, or the hole where it was.
    ctx.fillStyle = d.open ? '#2a2723' : World.paint('#5d6670');
    ctx.fillRect(d.x - 11, gy - 82, 22, 82);
    ctx.strokeRect(d.x - 11, gy - 82, 22, 82);
    if (!d.open) {
      ctx.save();
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let y = gy - 74; y < gy - 8; y += 10) { ctx.moveTo(d.x - 9, y); ctx.lineTo(d.x + 9, y); }
      ctx.stroke();
      ctx.restore();
      crackLines(ctx, d, gy, false);
    }
  }

  function barredWindows(ctx, from, to, y, step = 72) {
    for (let wx = from; wx < to; wx += step) {
      ctx.fillStyle = World.paint('#d6efff');
      ctx.fillRect(wx, y, 34, 26);
      ctx.strokeRect(wx, y, 34, 26);
      ctx.beginPath();
      for (let b = 6; b < 34; b += 7) { ctx.moveTo(wx + b, y); ctx.lineTo(wx + b, y + 26); }
      ctx.stroke();
    }
  }

  function sign(ctx, x, y, size = 24) {
    ctx.fillStyle = World.lineColor;
    ctx.font = `bold ${size}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('PRISON', x, y);
  }

  // The perimeter wall and the watchtower: the same from either side.
  function drawYardWall(ctx, o, gy) {
    ctx.fillStyle = World.paint('#b5afa2');
    ctx.fillRect(o, gy - 150, 560, 150);
    ctx.strokeRect(o, gy - 150, 560, 150);
    bricks(ctx, o, gy - 150, 560, 150);
    razorWire(ctx, o, o + 560, gy - 150);

    ctx.fillStyle = World.paint('#9a958a');
    ctx.fillRect(o + 316, gy - 236, 34, 236);
    ctx.strokeRect(o + 316, gy - 236, 34, 236);
    ctx.fillStyle = World.paint('#7f7b72');
    ctx.fillRect(o + 288, gy - 288, 90, 54);
    ctx.strokeRect(o + 288, gy - 288, 90, 54);
    ctx.fillStyle = World.paint('#d6efff');
    ctx.fillRect(o + 298, gy - 276, 70, 22);
    ctx.strokeRect(o + 298, gy - 276, 70, 22);
    ctx.beginPath();
    ctx.moveTo(o + 280, gy - 288); ctx.lineTo(o + 333, gy - 318); ctx.lineTo(o + 386, gy - 288);
    ctx.closePath();
    ctx.fillStyle = World.paint('#6b665e');
    ctx.fill();
    ctx.stroke();
  }

  // Seen from the street: a solid building. Nothing inside can be seen.
  function drawOutside(ctx, o, gy) {
    drawYardWall(ctx, o, gy);

    ctx.fillStyle = World.paint('#a8a29a');
    ctx.fillRect(o + 560, gy - ROOF, 940, ROOF);
    ctx.strokeRect(o + 560, gy - ROOF, 940, ROOF);
    bricks(ctx, o + 560, gy - ROOF, 940, ROOF);
    ctx.fillStyle = World.paint('#7e786f');
    ctx.fillRect(o + 548, gy - ROOF - 16, 964, 16);          // roof slab
    ctx.strokeRect(o + 548, gy - ROOF - 16, 964, 16);
    razorWire(ctx, o + 548, o + 1512, gy - ROOF - 16);
    barredWindows(ctx, o + 590, o + 1480, gy - 218);
    barredWindows(ctx, o + 590, o + 1480, gy - 150);
    ctx.fillStyle = World.paint('#cfc9bc');
    ctx.fillRect(o + 940, gy - 96, 120, 96);                 // the main entrance, blocked up
    ctx.strokeRect(o + 940, gy - 96, 120, 96);
    sign(ctx, o + 1000, gy - 106, 26);
  }

  // From inside: the building is cut away so you can see every room.
  function drawInside(ctx, o, gy) {
    drawYardWall(ctx, o, gy);

    ctx.fillStyle = World.paint('#a8a29a');
    ctx.fillRect(o + 560, gy - ROOF, 940, ROOF);
    ctx.strokeRect(o + 560, gy - ROOF, 940, ROOF);
    ctx.fillStyle = World.paint('#7e786f');
    ctx.fillRect(o + 548, gy - ROOF - 16, 964, 16);
    ctx.strokeRect(o + 548, gy - ROOF - 16, 964, 16);
    barredWindows(ctx, o + 590, o + 920, gy - 236, 72);
    barredWindows(ctx, o + 1100, o + 1480, gy - 236, 72);
    sign(ctx, o + 1010, gy - 214, 30);

    // Rooms: lobby, mess hall, cell block.
    const rooms = [[572, 928, '#e2ddd2'], [952, 1248, '#d8d2c4'], [1272, 1488, '#cbc5b8']];
    for (const [a, b, color] of rooms) {
      ctx.fillStyle = World.paint(color);
      ctx.fillRect(o + a, gy - 170, b - a, 170);
      ctx.strokeRect(o + a, gy - 170, b - a, 170);
    }
    // Lights.
    ctx.fillStyle = World.paint('#ffe9a8');
    for (const lx of [650, 790, 1000, 1100, 1200, 1340, 1430]) {
      ctx.beginPath();
      ctx.arc(o + lx, gy - 160, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    // Lobby: reception desk, clock.
    ctx.fillStyle = World.paint('#8a6f4e');
    ctx.fillRect(o + 690, gy - 38, 120, 38);
    ctx.strokeRect(o + 690, gy - 38, 120, 38);
    ctx.fillStyle = World.paint('#fff');
    ctx.beginPath();
    ctx.arc(o + 750, gy - 128, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(o + 750, gy - 128); ctx.lineTo(o + 750, gy - 140);
    ctx.moveTo(o + 750, gy - 128); ctx.lineTo(o + 758, gy - 124);
    ctx.stroke();
    // Mess hall: long tables with benches.
    for (const tx of [985, 1115]) {
      ctx.fillStyle = World.paint('#9b7b55');
      ctx.fillRect(o + tx, gy - 34, 100, 8);
      ctx.strokeRect(o + tx, gy - 34, 100, 8);
      ctx.beginPath();
      ctx.moveTo(o + tx + 10, gy - 26); ctx.lineTo(o + tx + 10, gy);
      ctx.moveTo(o + tx + 90, gy - 26); ctx.lineTo(o + tx + 90, gy);
      ctx.stroke();
      ctx.fillStyle = World.paint('#7d6a52');
      ctx.fillRect(o + tx + 6, gy - 20, 88, 5);
    }
    // Cell: cot and toilet.
    ctx.fillStyle = World.paint('#6f7d8f');
    ctx.fillRect(o + 1300, gy - 24, 80, 8);
    ctx.strokeRect(o + 1300, gy - 24, 80, 8);
    ctx.beginPath();
    ctx.moveTo(o + 1304, gy - 16); ctx.lineTo(o + 1304, gy);
    ctx.moveTo(o + 1376, gy - 16); ctx.lineTo(o + 1376, gy);
    ctx.stroke();
    ctx.fillStyle = World.paint('#f2f2f2');
    ctx.fillRect(o + 1460, gy - 24, 14, 24);
    ctx.strokeRect(o + 1460, gy - 24, 14, 24);

    // Keys lying around.
    for (const key of keys) {
      ctx.fillStyle = '#f2c12e';
      ctx.strokeStyle = '#7a5a00';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(key.x - 5, key.y - 6, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(key.x - 1, key.y - 8, 12, 3);
    }
  }

  // inside = the viewer is a prisoner in the grounds.
  function drawBack(ctx, cam, view, inside) {
    if (!zone) return;
    const o = zone.x0, gy = World.groundY(o);
    if (cam.x > o + SIZE + 200 || cam.x + view.w < o - 200) return;
    ctx.save();
    ctx.strokeStyle = World.lineColor;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    if (inside) drawInside(ctx, o, gy);
    else drawOutside(ctx, o, gy);
    ctx.restore();
  }

  // In front of the people: walls and doors, so you are visibly behind bars.
  function drawFront(ctx, cam, view, inside) {
    if (!zone) return;
    const o = zone.x0, gy = World.groundY(o);
    if (cam.x > o + SIZE + 200 || cam.x + view.w < o - 200) return;
    ctx.save();
    ctx.strokeStyle = World.lineColor;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    if (!inside) {
      drawGate(ctx, door('gate'), gy);   // the only way in or out, as seen from the street
      ctx.restore();
      return;
    }
    for (const d of doors) {
      if (d.stone) drawGate(ctx, d, gy);
      else {
        ctx.strokeStyle = World.paint('#5d6670');
        drawBars(ctx, d, gy);
        ctx.strokeStyle = World.lineColor;
      }
    }
    wallColumn(ctx, o + SIZE, gy);
    ctx.restore();
  }

  return {
    reset, update, lock, recapture, release, pardon, hitDoor, nearDoor, unlock, dropKeys, noise, alerted,
    contains, inCell, boundsFor, guardHomes, keepInside, drawBack, drawFront,
    get exists() { return Boolean(zone); },
    get barriers() { return barriers; },
    get serving() { return serving; },
    get alarmed() { return alarm > 0; },
    get sentence() { return Math.max(0, Math.ceil(left)); },
    get hasKeys() { return hasKeys; },
    get fade() { return fade; },
    get fadeText() { return fadeText; },
    get doors() { return doors; },
    get alarm() { return alarm; },
    get x0() { return zone ? zone.x0 : 0; },
  };
})();
