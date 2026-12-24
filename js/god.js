// God mode: singleplayer cheats. Turn it on from the map screen, then press ` (or the
// God button) to open the panel: fly, never get hurt, give yourself things, set your
// wanted level, drop in any car or plane, jump to any spot, and more.
// It never runs in a multiplayer game.
const God = (() => {
  const $ = id => document.getElementById(id);
  const FLY_SPEED = 520, FLY_FAST = 1800;

  let open = false;
  let built = false;
  const on = { fly: false, invincible: true, speed: false, lock: false, freeze: false };
  let lockLevel = 0;
  let panel = null;

  const active = () => Rules.god && !Net.active && !(typeof Story !== 'undefined' && Story.active);

  const btn = (text, fn, title = '') => {
    const b = Object.assign(document.createElement('button'), { textContent: text, title, type: 'button' });
    b.onmousedown = e => e.preventDefault();   // do not steal the keys (Space would click it)
    b.onclick = fn;
    return b;
  };
  const section = (name, ...kids) => {
    const s = document.createElement('section');
    s.append(Object.assign(document.createElement('h4'), { textContent: name }), ...kids);
    return s;
  };
  const row = (...kids) => { const d = document.createElement('div'); d.className = 'god-row'; d.append(...kids); return d; };
  const toggle = (label, key, after) => {
    const b = btn('', () => { on[key] = !on[key]; paint(); after && after(); });
    const paint = () => { b.textContent = `${label}: ${on[key] ? 'ON' : 'off'}`; b.classList.toggle('lit', on[key]); };
    paint();
    b.paint = paint;
    return b;
  };
  const field = (placeholder, width = 70) => {
    const i = Object.assign(document.createElement('input'), { placeholder, type: 'number' });
    i.style.width = width + 'px';
    i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') i.blur(); };
    return i;
  };
  const picker = (items) => {
    const s = document.createElement('select');
    items.forEach(([value, label]) => s.append(Object.assign(document.createElement('option'), { value, textContent: label })));
    s.onchange = () => s.blur();
    s.onkeydown = e => e.stopPropagation();
    return s;
  };

  let me = () => null;     // set by main: the player
  let toast = () => {};
  const say = text => toast(text);

  function build(player) {
    built = true;
    panel = document.createElement('div');
    panel.id = 'god';
    panel.hidden = true;
    panel.append(Object.assign(document.createElement('h3'), { textContent: 'God mode' }));

    // body
    const invincible = toggle('Invincible', 'invincible', () => { NPCs.invincible = on.invincible; });
    const fly = toggle('Fly', 'fly', () => { if (!on.fly) me().vy = 0; });
    const speed = toggle('Super speed', 'speed');
    const freeze = toggle('Freeze world', 'freeze');
    panel.append(section('You', row(invincible, fly, speed, freeze),
      row(btn('Full health', () => NPCs.fill()), btn('+60 armor', () => NPCs.giveArmor(60)), btn('+$10,000', () => NPCs.earn(10000))),
      Object.assign(document.createElement('small'), { textContent: 'Flying: A/D move, W or Space up, S down, Shift fast' })));

    // wanted
    const lock = toggle('Hold level', 'lock');
    panel.append(section('Wanted level', row(...[0, 1, 2, 3, 4, 5].map(n => btn(n ? '★'.repeat(n) : 'Clear', () => { lockLevel = n; Wanted.set(n); }))), row(lock)));

    // items
    const ids = ['water', 'soda', 'burger', 'pizza', 'medkit', 'energy', 'armor'];
    const itemRow = row(...ids.map(id => {
      const b = btn('', () => { if (!Inventory.add(id)) say('Hotbar full'); }, Shop.itemById(id).name);
      b.className = 'ico';
      b.innerHTML = Inventory.pic(id);
      return b;
    }));
    panel.append(section('Hotbar', itemRow, row(btn('Fill hotbar', () => ids.slice(0, 5).forEach(id => { for (let i = 0; i < 9; i++) Inventory.add(id); })), btn('Knuckles', () => NPCs.arm(1.5)))));

    // vehicles
    const carPick = picker(CarModels.MODELS.map(m => [m.id, m.title]));
    const planePick = picker(PlaneModels.MODELS.map((m, i) => [i, m.name]).filter(([i]) => !PlaneModels.MODELS[i].story));
    const spawnCar = enter => {
      const p = me();
      if (!p || Cars.driving) return;
      const high = World.groundY(p.x) - p.y > 30;   // in the air: put it on the ground right below, otherwise beside you
      const car = Cars.spawnAt(carPick.value, high ? p.x : p.x + 140, high);
      if (car && enter) { p.inShop = null; Cars.enter(p, car); }
    };
    panel.append(section('Cars & bikes', carPick, row(btn('Spawn', () => spawnCar(false)), btn('Spawn and drive', () => spawnCar(true)))));
    panel.append(section('Planes', planePick, row(btn('Spawn', () => { const p = me(); Planes.spawnAt(+planePick.value, p.x + 500); }, 'Parked in front of you; hold J beside it to fly'))));

    // people
    const spot = () => { const p = me(); const high = World.groundY(p.x) - p.y > 30; return World.wrap(high ? p.x : p.x + p.facing * (110 + Math.random() * 60)); };
    const people = (n, kind) => { if (!me()) return; for (let i = 0; i < n; i++) NPCs.spawnPerson(World.wrap(spot() + i * 34 * (i % 2 ? 1 : -1)), kind); };
    panel.append(section('People', row(btn('Civilian', () => people(1, 'civilian')), btn('×5', () => people(5, 'civilian')), btn('Tough', () => people(1, 'tough')), btn('Brute', () => people(1, 'brute'))), row(btn('Cop', () => people(1, 'cop')), btn('SWAT', () => people(1, 'swat')), btn('Cop ×3', () => people(3, 'cop')))));

    // teleport
    const tx = field('X'), ty = field('Up', 60);
    const go = (x, up = 0) => {
      const p = me();
      if (!p || Cars.driving) return;
      Object.assign(p, { inHome: false, inPrison: false, inShop: null, building: null, floor: 0, floorY: null });
      p.x = World.wrap(x);
      p.y = World.groundY(p.x) - up;
      p.vx = p.vy = 0;
      p.grounded = up === 0;
    };
    const nearestAirport = () => {
      const p = me();
      for (const r of [8000, 30000, 100000]) {
        const list = World.airportsIn(p.x - r, p.x + r);
        if (list.length) return list.sort((a, b) => Math.abs(a.from - p.x) - Math.abs(b.from - p.x))[0];
      }
      return null;
    };
    panel.append(section('Teleport',
      row(tx, ty, btn('Go', () => go(+tx.value || 0, +ty.value || 0))),
      row(btn('Spawn', () => go(World.spawnX)), btn('Airport', () => { const a = nearestAirport(); if (a) go(a.from + 300); else say('No airport nearby'); }), btn('Prison', () => { const p = me(); const c = Prison.prisons.slice().sort((a, b) => Math.abs(a.x0 - p.x) - Math.abs(b.x0 - p.x))[0]; if (c) go(c.x0 - 60); else say('No prison loaded nearby'); })),
      Object.assign(document.createElement('small'), { textContent: 'X is the number in the top-right corner' })));

    // world
    panel.append(section('Other', row(
      btn('Clear police', () => { lockLevel = 0; Wanted.clear(); }),
      btn('Fix my car', () => { const c = Cars.driving; if (c) { c.hp = c.model.hp; c.burning = 0; c.wreck = 0; } }))));
    document.body.append(panel);
  }

  function toggleOpen(force) {
    if (!active() && force !== false) return;
    open = force === undefined ? !open : force;
    if (!built) { if (!open) return; build(); }
    panel.hidden = !open;
  }

  // Called every step from the game loop. Returns true when it moved the player itself.
  function step(player, intent, dt, ctx = {}) {
    const showing = active();
    $('god-btn').hidden = !showing || !ctx.playing;
    // Everyone else also holds still while a Story Mode scene is playing.
    Rules.frozen = (showing && on.freeze) || (typeof Story !== 'undefined' && Story.frozen);
    if (!showing) {
      if (NPCs.invincible) NPCs.invincible = false;
      if (open) toggleOpen(false);
      return false;
    }
    me = () => player;
    if (ctx.say) toast = ctx.say;
    NPCs.invincible = on.invincible;
    if (on.lock && Wanted.level !== lockLevel) Wanted.set(lockLevel);
    if (on.speed && !Cars.driving) player.speedScale = (player.speedScale || 1) * 3;
    if (!on.fly || ctx.plane || Cars.driving || player.inShop || player.inHome || player.inPrison || NPCs.dead) return false;
    const v = (intent.run ? FLY_FAST : FLY_SPEED);
    player.vx = intent.move * v;
    player.vy = ((intent.crouch ? 1 : 0) - (intent.up ? 1 : 0)) * v;
    if (intent.move) player.facing = intent.move;
    player.x = World.wrap(player.x + player.vx * dt);
    player.y = Math.min(World.groundY(player.x), player.y + player.vy * dt);
    player.grounded = player.y >= World.groundY(player.x) - 0.5;
    player.stun = player.hurt = player.tased = 0;
    player.parachute = false;
    return true;
  }

  addEventListener('keydown', e => {
    if (e.code !== 'Backquote' || e.repeat || !Input.active && !open) return;
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    e.preventDefault();
    toggleOpen();
  });
  document.addEventListener('click', e => { if (e.target.id === 'god-btn') toggleOpen(); });

  return { step, toggle: toggleOpen, get open() { return open; }, get enabled() { return active(); } };
})();
