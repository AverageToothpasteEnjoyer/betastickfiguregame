// Your house. You start the game asleep in your bed, and wake up in it
// whenever you are knocked out. Like the prison, it is a separate layer: from
// the street you see the outside of the house; once you are in (`player.inHome`)
// the front is cut away so you can see the room.
const Home = (() => {
  const HALF = 130;          // half the width of the house
  const WALL_H = 112;        // height of the walls
  const DOOR_AT = -92;       // the front door, from the middle of the house
  const BED_AT = 72;
  const REACH = 46;          // how close you must be to the door to use it

  let centre = null;

  function reset() {
    centre = World.house;   // null if the map has no house
  }

  const exists = () => centre !== null;
  const doorX = () => centre + DOOR_AT;
  const rel = x => World.dx(centre, x);
  const contains = x => exists() && Math.abs(rel(x)) <= HALF;

  // Solid walls at both ends of the room (you leave by the door, with X).
  function barriers() {
    return exists() ? [{ x: centre - HALF + 8, height: 9999 }, { x: centre + HALF - 8, height: 9999 }] : [];
  }

  function place(player, x, inside) {
    Object.assign(player, {
      x: World.wrap(x), y: World.groundY(x), vx: 0, vy: 0, grounded: true,
      stun: 0, hurt: 0, tased: 0, spin: 0, parachute: false, attack: null,
      inHome: inside, inPrison: false, inShop: null, building: null, floor: 0, floorY: null,
    });
  }

  // Wake up in your bed, rested and unhurt. With other players about, you turn up
  // somewhere random just outside instead, so you are not all on one spot.
  function wake(player) {
    // Story Mode may have you wake up somewhere else (a hideout, a hospital bed).
    if (typeof Story !== 'undefined' && Story.active && Story.wake(player)) return;
    if (Net.active) {
      const away = Math.random() * 320;
      const left = Math.random() < 0.5;
      place(player, left ? doorX() - 30 - away : centre + HALF + 40 + away, false);
      player.facing = left ? 1 : -1;   // looking at the house
      return;
    }
    place(player, centre + BED_AT, true);
    player.facing = -1;
  }

  function toggle(player) {
    if (player.inHome) {
      place(player, doorX() - 6, false);
      player.facing = -1;
    } else {
      place(player, doorX() + 26, true);
      player.facing = 1;
    }
  }

  // Standing at the front door, outside or in.
  const nearDoor = player => exists() && !player.inPrison && !player.inShop && player.grounded && Math.abs(World.dx(doorX(), player.x)) < REACH;

  // ------------------------------------------------------------------ drawing

  function roof(ctx, x, gy) {
    ctx.fillStyle = World.paint('#b0503f');
    ctx.beginPath();
    ctx.moveTo(x - HALF - 14, gy - WALL_H);
    ctx.lineTo(x, gy - WALL_H - 62);
    ctx.lineTo(x + HALF + 14, gy - WALL_H);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  function outside(ctx, cam, view) {
    const x = centre, gy = World.groundY(x);
    ctx.fillStyle = World.paint('#8a6a58');
    ctx.fillRect(x + 60, gy - WALL_H - 66, 18, 40);            // chimney
    ctx.strokeRect(x + 60, gy - WALL_H - 66, 18, 40);
    ctx.fillStyle = World.paint('#ecdcb6');
    ctx.fillRect(x - HALF + 8, gy - WALL_H, HALF * 2 - 16, WALL_H);
    ctx.strokeRect(x - HALF + 8, gy - WALL_H, HALF * 2 - 16, WALL_H);
    roof(ctx, x, gy);
    // Front door, with steps and a number.
    ctx.fillStyle = World.paint('#7a5232');
    ctx.fillRect(x + DOOR_AT - 17, gy - 68, 34, 68);
    ctx.strokeRect(x + DOOR_AT - 17, gy - 68, 34, 68);
    ctx.fillStyle = '#e8c547';
    ctx.beginPath();
    ctx.arc(x + DOOR_AT + 9, gy - 34, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = World.paint('#cfc7b4');
    ctx.fillRect(x + DOOR_AT - 24, gy - 6, 48, 6);
    ctx.strokeRect(x + DOOR_AT - 24, gy - 6, 48, 6);
    // Windows.
    for (const wx of [x - 22, x + 52]) {
      ctx.fillStyle = World.paint('#d6efff');
      ctx.fillRect(wx, gy - 84, 40, 34);
      ctx.strokeRect(wx, gy - 84, 40, 34);
      ctx.beginPath();
      ctx.moveTo(wx + 20, gy - 84); ctx.lineTo(wx + 20, gy - 50);
      ctx.moveTo(wx, gy - 67); ctx.lineTo(wx + 40, gy - 67);
      ctx.stroke();
    }
    ctx.fillStyle = World.lineColor;
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('HOME', x + DOOR_AT, gy - 74);
  }

  // The front is cut away: the back wall, the furniture, the roof overhead.
  function cutaway(ctx, cam, view) {
    const x = centre, gy = World.groundY(x);
    ctx.fillStyle = World.paint('#8a6a58');
    ctx.fillRect(x + 60, gy - WALL_H - 66, 18, 40);
    ctx.strokeRect(x + 60, gy - WALL_H - 66, 18, 40);
    ctx.fillStyle = World.paint('#efe6d2');
    ctx.fillRect(x - HALF + 8, gy - WALL_H, HALF * 2 - 16, WALL_H);
    ctx.strokeRect(x - HALF + 8, gy - WALL_H, HALF * 2 - 16, WALL_H);
    roof(ctx, x, gy);
    ctx.fillStyle = World.paint('#c9b48a');
    ctx.fillRect(x - HALF + 8, gy - 4, HALF * 2 - 16, 4);      // floor boards
    // Window with curtains.
    ctx.fillStyle = World.paint('#d6efff');
    ctx.fillRect(x - 28, gy - 90, 44, 38);
    ctx.strokeRect(x - 28, gy - 90, 44, 38);
    ctx.fillStyle = World.paint('#c0504d');
    ctx.fillRect(x - 34, gy - 94, 10, 46);
    ctx.fillRect(x + 12, gy - 94, 10, 46);
    // Front door, from the inside.
    ctx.fillStyle = World.paint('#7a5232');
    ctx.fillRect(x + DOOR_AT - 17, gy - 68, 34, 68);
    ctx.strokeRect(x + DOOR_AT - 17, gy - 68, 34, 68);
    // Wardrobe, bed, bedside lamp, rug.
    ctx.fillStyle = World.paint('#8a6a4a');
    ctx.fillRect(x - 6, gy - 72, 34, 72);
    ctx.strokeRect(x - 6, gy - 72, 34, 72);
    ctx.beginPath();
    ctx.moveTo(x + 11, gy - 72); ctx.lineTo(x + 11, gy);
    ctx.stroke();
    ctx.fillStyle = World.paint('#6b8cc7');
    ctx.fillRect(x + 36, gy - 28, 88, 18);                     // mattress and blanket
    ctx.strokeRect(x + 36, gy - 28, 88, 18);
    ctx.fillStyle = World.paint('#8a5a3a');
    ctx.fillRect(x + 34, gy - 46, 7, 46);                      // headboard
    ctx.strokeRect(x + 34, gy - 46, 7, 46);
    ctx.fillRect(x + 122, gy - 36, 5, 36);
    ctx.fillStyle = World.paint('#ffffff');
    ctx.fillRect(x + 42, gy - 36, 24, 9);                      // pillow
    ctx.strokeRect(x + 42, gy - 36, 24, 9);
    ctx.fillStyle = World.paint('#e8c547');
    ctx.beginPath();
    ctx.arc(x - 18, gy - 36, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = World.paint('#c0504d');
    ctx.fillRect(x - 66, gy - 2, 54, 2);
  }

  // inside = the viewer is in the house.
  function drawBack(ctx, cam, view, inside) {
    if (!exists() || centre + HALF + 40 < cam.x || centre - HALF - 40 > cam.x + view.w) return;
    ctx.save();
    ctx.strokeStyle = World.lineColor;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    if (inside) cutaway(ctx, cam, view);
    else outside(ctx, cam, view);
    ctx.restore();
  }

  return {
    reset, wake, toggle, nearDoor, contains, barriers, drawBack,
    get exists() { return exists(); },
    get x() { return centre; },
    get doorX() { return exists() ? doorX() : 0; },
    get half() { return HALF; },
  };
})();
