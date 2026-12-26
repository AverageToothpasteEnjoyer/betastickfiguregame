// Game loop, camera, and getting in and out of planes.
(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const hint = document.getElementById('hint');
  const stats = document.getElementById('stats');
  const report = document.getElementById('report');
  const wantedBox = document.getElementById('wanted');
  const coords = document.getElementById('coords');
  const fpsBox = document.getElementById('fps');
  const pingBox = document.getElementById('ping');
  const prompt = document.getElementById('prompt');
  const flightPanel = document.getElementById('flight');
  const flight = Object.fromEntries(['throttle', 'throttleText', 'speed', 'speedText', 'stallMark', 'takeoffMark', 'altitude', 'climb', 'gear', 'warning']
    .map(name => [name, document.getElementById('f-' + name)]));

  const FOOT_VIEW = 600;     // world units visible top to bottom when walking
  const STEP = 1 / 60;       // fixed physics step (important for multiplayer later)
  const HIJACK_TIME = 1;     // seconds you have to hold X
  const UNLOCK_TIME = 0.8;   // seconds to unlock a door with the keys
  const SELL_TIME = 0.9;     // seconds to hold X to sell the car you are in

  const view = { w: 0, h: FOOT_VIEW, scale: 1 };
  function applyZoom() {
    view.scale = canvas.height / view.h;
    view.w = canvas.width / view.scale;
  }
  function resize() {
    // Phones have very dense screens: drawing every last pixel costs frames and battery for nothing you can see.
    const dpr = Math.min(window.devicePixelRatio || 1, Device.mobile ? 2 : Infinity);
    canvas.width = Math.round((canvas.clientWidth || innerWidth) * dpr);
    canvas.height = Math.round((canvas.clientHeight || innerHeight) * dpr);
    applyZoom();
  }
  addEventListener('resize', resize);
  addEventListener('orientationchange', () => setTimeout(resize, 250));   // iOS reports the old size at first
  if (window.visualViewport) visualViewport.addEventListener('resize', resize);
  resize();

  const camera = { x: 0, y: 0 };
  let playing = false;
  let player;
  let plane = null;          // the plane being flown, or null when on foot
  let demoDirection = 1;     // the figure strolling behind the menus
  let hijack = 0;            // progress, 0 to 1
  let unlock = 0;            // the same, for unlocking a prison door
  let blur = 0;              // how blurred the screen is after you die, 0 to 1
  let reportTime = 0;        // seconds left to show the crash report
  let mustRelease = false;   // so getting out doesn't start another hijack
  let sellHold = 0;          // how long you have held X in the dealership, in a car
  let shade = 0;             // how dark the outside world is while you are indoors, 0 to 1
  let seenTrespassing = false;   // someone saw you sneak onto the airport: stealing a plane means five stars
  let inAirport = false;    // so trespassing counts once per visit
  let shownLevel = 0;
  let sendIn = 0;            // steps until your position is next sent to the other players
  let shareIn = 0;           // the same, for a host sending the people round each guest

  function spawn() {
    plane = null;
    flightPanel.hidden = true;
    hijack = 0;
    player = Player.create(World.spawnX);
    World.repair();
    Planes.reset();
    reportTime = 0;
    report.hidden = true;
    NPCs.reset(player);
    Cars.reset();
    Police.reset();
    Aftermath.reset();
    Shop.reset();
    Inventory.reset();
    Loot.reset();
    Guns.reset();
    Phone.reset();
    Talk.close();
    shade = 0;
    // A new game starts with you asleep in bed. Story Mode puts you back exactly where you left off.
    if (playing) {
      if (Story.active) Story.restore(player);
      else Home.wake(player);
    }
    inAirport = false;
    Sound.reset();
    view.h = FOOT_VIEW;
    applyZoom();
    updateCamera(0, true);
  }

  function demoIntent() {
    if (World.dx(World.spawnX, player.x) > 120) demoDirection = -1;
    if (World.dx(World.spawnX, player.x) < -120) demoDirection = 1;
    return { move: demoDirection, run: false, crouch: false, jump: false };
  }

  // Hold J next to a parked plane to take it.
  function tryHijack(intent, dt) {
    if (!intent.hijack) mustRelease = false;
    const target = player.grounded && !player.stun && !player.hurt && !player.tased && Planes.nearest(player.x, player.y);
    if (!target || !intent.hijack || mustRelease) {
      hijack = 0;
      return;
    }
    hijack += dt / HIJACK_TIME;
    if (hijack >= 1) {
      if (!target.permitted) Wanted.crime(25, target.x, { what: 'plane' });   // grand theft aircraft, if anyone saw (unless it is yours to fly)
      plane = Planes.claim(target);
      hijack = 0;
    }
  }

  // Hold X at a locked door with the keys.
  function tryUnlock(intent, dt) {
    const door = Prison.nearDoor(player);
    if (!door || !intent.useHeld || player.stun || player.tased) {
      unlock = 0;
      return;
    }
    unlock += dt / UNLOCK_TIME;
    if (unlock >= 1) {
      Prison.unlock(door);
      unlock = 0;
    }
  }

  const shopAt = () => (player.grounded && !player.inHome && !player.inPrison && !player.inShop ? World.shopNear(player.x) || World.buildingNear(player.x) : null);

  // Hold J beside a car to steal it, or tap J to get into your own.
  function tryCar(intent, dt) {
    const car = Cars.nearest(player);
    if (!intent.hijack) mustRelease = false;
    if (Cars.mine(car)) {
      if (intent.vehicle) { Cars.enter(player, car); mustRelease = true; }
      hijack = 0;
      return;
    }
    if (!intent.hijack || mustRelease || player.stun || player.tased) {
      hijack = 0;
      return;
    }
    hijack += dt / (car.driver ? 1.2 : 0.8);
    if (hijack >= 1) {
      Wanted.crime(car.driver ? 25 : 12, car.x, { what: car.driver ? 'carjack' : 'car' });   // car theft, if anyone saw
      Cars.enter(player, car);
      hijack = 0;
      mustRelease = true;
    }
  }

  // In a car: J gets you out, and in the dealership's forecourt holding it sells the car.
  function driveControls(intent, dt) {
    const car = Cars.driving;
    const zone = Cars.inSellZone(car);
    if (!intent.hijack) {
      if (zone && !mustRelease && sellHold > 0 && sellHold < 0.3) Cars.exit(player);
      sellHold = 0;
      mustRelease = false;
    } else if (zone && !mustRelease) {
      sellHold += dt;
      if (sellHold >= SELL_TIME) {
        Cars.sell(player);
        sellHold = 0;
        mustRelease = true;
      }
    }
    if (!zone && intent.vehicle) Cars.exit(player);
  }

  // J while flying: step out, or bail out with a parachute.
  function getOut() {
    if (plane.onGround && plane.speed > 20) return;   // stop first
    player.x = plane.x;
    player.vx = plane.onGround ? 0 : plane.facing * plane.speed * 0.25;
    player.vy = 0;
    player.grounded = plane.onGround;
    player.parachute = !plane.onGround;
    player.y = plane.onGround ? World.groundY(plane.x) : plane.y;
    Planes.release(plane);
    plane = null;
    mustRelease = true;
  }

  // Thrown out of the wreck, hurt according to how hard you hit. A bad enough crash kills you.
  function eject() {
    player.x = plane.x;
    player.y = Math.min(plane.y, World.groundY(plane.x)) - 40;
    player.facing = plane.facing;
    player.vx = plane.facing * 260;
    player.vy = -520;
    player.grounded = false;
    player.parachute = false;
    player.stun = 1.6;
    NPCs.hurtPlayer(player, 15 + plane.severity * 110, plane.x);
    plane = null;
  }

  function tick(dt) {
    const intent = Input.read();
    // Story Mode first: a scene that is playing holds you still, and E or X may be meant for it.
    if (playing && Story.active) Story.input(intent, player, plane);
    if (playing) {
      if (Cars.driving) {
        driveControls(intent, dt);
      } else if (plane) {
        if (intent.vehicle) getOut();
      } else if (player.inShop) {
        // Inside a shop, X buys what you are standing at, or takes you out.
        const thing = !player.stun && Shop.reachable(player);
        if ((intent.use || intent.door) && thing) {
          Shop.use(player, intent.door);   // G is for the door, X for everything else
          if (thing.kind !== 'door') intent.punch = false;   // X does nothing to a door, so it still punches or shoots
        }
        hijack = 0;
      } else {
        if (Cars.nearest(player)) tryCar(intent, dt);
        else tryHijack(intent, dt);
        // G opens doors even with people about (it punches nobody). X unlocks prison doors, unless someone is in reach.
        if (Prison.nearDoor(player)) {
          if (!NPCs.near(player)) {
            if (Prison.hasKeys) intent.punch = false;
            tryUnlock(intent, dt);
          }
        } else if (Home.nearDoor(player)) {
          if (intent.door && !player.stun) Home.toggle(player);
        } else if (shopAt()) {
          if (intent.door && !player.stun) Shop.enter(player, shopAt());
        }
      }
    }

    if (plane && seenTrespassing) Wanted.maximum();   // flying a stolen plane, after being seen sneaking onto the airport
    if (Planes.update(plane, intent, dt)) eject();
    Cars.update(dt, intent, player);
    if (!Rules.frozen) Police.update(dt, player, playing && !plane);
    for (const crash of Planes.takeCrashes()) {
      const caught = NPCs.crashSite(crash);
      Aftermath.add(crash);
      if (crash.by) continue;   // another player's doing
      showReport(crash, caught);
      Phone.event('crash', { crash, caught });
      // Explosions get noticed by everyone.
      if (!NPCs.dead) Wanted.crime(25 + crash.severity * 70 + crash.died * 0.2 + crash.damaged * 3, crash.x, { loud: true, what: 'crash' });
    }

    // Walking past the sign onto the airport is trespassing.
    const inside = playing && !plane && World.insideAirport(player.x);
    if (inside && !inAirport && !(Story.active && Story.airportPass)) seenTrespassing = Wanted.crime(8, player.x, { what: 'trespass' });
    if (!inside && !plane) seenTrespassing = false;   // nobody saw you, or you left
    inAirport = inside;
    if (reportTime > 0 && (reportTime -= dt) <= 0) report.hidden = true;

    const focus = plane ? plane.x : player.x;   // the world fills in around whatever you are following
    NPCs.stream(focus);
    Cars.stream(focus);
    Planes.stream(focus);
    const flew = playing && God.step(player, intent, dt, { playing, plane, say: text => { report.textContent = text; report.hidden = false; reportTime = 3; } });
    if (playing && !plane && !Cars.driving && !flew) Guns.update(player, intent, dt);
    else player.gun = null;
    if (!Rules.frozen) Guns.fly(dt);
    if (!plane && !Cars.driving && !flew) Player.update(player, playing ? intent : demoIntent(), dt);
    const respawned = NPCs.update(player, playing && !plane, dt);
    Loot.update(dt, player, playing && !plane && !NPCs.dead && !player.stun && !Cars.driving);
    if (playing) Phone.tick(dt, { player, plane });
    if (!Rules.frozen) Aftermath.update(dt, focus);
    Shop.update(dt, player);
    if (playing && intent.talk && !plane && !Cars.driving) Talk.press(player);
    if (plane || Cars.driving) Talk.close();
    Talk.update(dt, player);
    for (const text of [...NPCs.takeEvents(), ...Cars.takeEvents()]) {
      Phone.event('text', text);
      report.textContent = text;
      report.hidden = false;
      reportTime = 3;
    }
    if (playing && Story.active) Story.update(dt, { player, plane });
    Sound.update(dt, player, plane, playing);
    if (Net.active) {
      Others.update(dt);
      if (--sendIn <= 0) {
        Net.send(Others.capture(player, plane));
        sendIn = 3;   // 20 times a second
      }
      if (--shareIn <= 0) {
        Net.sharePeople();
        shareIn = 6;   // 10 times a second
      }
    }
    updateCamera(dt, respawned);   // jump straight there instead of panning across the map
  }

  function showReport(crash, caught) {
    const size = crash.severity < 0.35 ? 'Minor crash' : crash.severity < 0.7 ? 'Serious crash' : 'Catastrophic crash';
    report.textContent = `${size}: ${crash.name}\n`
      + `On board: ${crash.survived} survived · ${crash.died} died\n`
      + `On the ground: ${crash.damaged} structures damaged · ${caught} people hurt`;
    report.hidden = false;
    reportTime = 8;
  }

  function updateCamera(dt, snap) {
    const t = snap ? 1 : 1 - Math.exp(-(Cars.driving ? 9 : 6) * dt);

    // Zoom out to fit whatever you are flying.
    const car = Cars.driving;
    const wanted = plane ? Math.max(850, plane.length * 2.3 * canvas.height / canvas.width)
      : car ? FOOT_VIEW + Math.min(320, Math.abs(car.vx) * 0.45) : FOOT_VIEW;
    // A tall, narrow screen (a phone held upright) zooms out so you can still see ahead.
    const roomy = Math.max(wanted, 520 * canvas.height / canvas.width);
    view.h += (roomy - view.h) * (snap ? 1 : 1 - Math.exp(-2 * dt));
    applyZoom();

    const subject = plane ?? player;
    const lookAhead = plane ? plane.facing * plane.speed * 0.3 : player.vx * 0.35;
    // Behind the menus the camera stays put and the ground sits lower.
    const focusX = playing ? subject.x + lookAhead : World.spawnX;
    // Measure the short way round, so crossing the end of the map is seamless.
    const offX = World.dx(camera.x, focusX - view.w / 2);
    const targetY = subject.y - view.h * (playing ? (plane ? 0.52 : 0.68) : 0.86);   // in the air, see more of what is below

    if (plane) {
      // Planes are fast, so the camera locks on instead of trailing behind.
      const follow = 1 - Math.exp(-12 * dt);
      camera.x += offX * follow + plane.facing * plane.speed * dt * (1 - follow);
      camera.y += (targetY - camera.y) * follow;
    } else {
      camera.x += offX * t;
      camera.y += (targetY - camera.y) * t;
    }
    camera.x = World.wrap(camera.x);
  }

  // Only touch the page when the text actually changes.
  function setText(element, text) {
    text = Device.text(text);
    if (element.textContent !== text) element.textContent = text;
  }

  // The dials: throttle, speed (with the speed you need to take off and to stay up), height, wheels.
  function updateFlightPanel() {
    const p = plane;
    const height = Math.max(0, World.groundY(p.x) - p.y);
    const climb = -p.fall;
    const stall = p.model.takeoff * (p.gear ? 0.5 : 0.68);
    const pace = p.model.pace || 1;   // quicker planes: the warnings come from further up
    flight.throttle.style.width = Math.round(p.throttle * 100) + '%';
    setText(flight.throttleText, Math.round(p.throttle * 100) + '%');
    flight.speed.style.width = Math.min(100, (p.speed / p.model.speed) * 100) + '%';
    flight.stallMark.style.left = (stall / p.model.speed) * 100 + '%';
    flight.takeoffMark.style.left = (p.model.takeoff / p.model.speed) * 100 + '%';
    setText(flight.speedText, Math.round(Speed.mph(p.speed)) + ' mph');
    setText(flight.altitude, Math.round(height * 0.23) + ' ft');
    setText(flight.climb, p.onGround ? 'on the ground' : (climb >= 0 ? '▲ ' : '▼ ') + Math.round(Math.abs(climb) * 0.23 * 60 / 10) * 10 + ' ft/min');
    flight.gear.className = p.gear ? 'down' : 'up';
    setText(flight.gear, p.gear ? 'WHEELS DOWN' : 'WHEELS UP');

    // One message at a time, the most important first.
    let warn = '', level = '';
    const gliding = !p.onGround && p.gear && p.throttle < 0.5 && height < 500;
    if (!p.onGround && p.stalled) { warn = 'STALL: throttle up (Shift) and nose down (→)'; level = 'bad'; }
    else if (!p.onGround && height < 260 * pace && p.fall > 260 * pace) { warn = 'PULL UP (←)'; level = 'bad'; }
    else if (gliding) { warn = 'Landing: it glides down by itself. Keep the throttle low'; level = 'info'; }
    else if (!p.onGround && !p.gear && height < 300 * pace && p.fall > 0) { warn = 'Wheels coming down for landing'; level = 'warn'; }
    else if (p.onGround && p.throttle < 0.6) { warn = 'Open the throttle to take off: hold Shift'; level = 'info'; }
    else if (p.onGround && p.speed < p.model.takeoff) { warn = 'Picking up speed...'; level = 'info'; }
    else if (p.onGround) { warn = 'Lifting off: or pull up now (←)'; level = 'info'; }
    else if (!p.onGround && p.speed < p.model.takeoff * (p.gear ? 0.6 : 1)) { warn = 'Slow: add throttle (Shift)'; level = 'warn'; }
    else if (p.climbOut) { warn = 'Climbing out'; level = 'info'; }
    setText(flight.warning, warn);
    flight.warning.className = level;
  }

  function updateHud() {
    const level = Wanted.level;
    setText(wantedBox, '★'.repeat(level) + '☆'.repeat(5 - level));
    wantedBox.title = level ? 'Wanted level ' + level : 'Not wanted';
    wantedBox.className = level ? 'hot' : '';
    if (level > shownLevel) {   // restart the flash each time it goes up
      wantedBox.classList.remove('rise');
      void wantedBox.offsetWidth;
      wantedBox.classList.add('rise');
    }
    shownLevel = level;
    const subject = plane || player;   // X from your house, Y up from the street
    setText(coords, `X ${Math.round(subject.x)}  Y ${Math.round(World.BASE_Y - subject.y)}`);
    setText(stats, `Health ${NPCs.health}  ·  $${NPCs.money}` + (NPCs.armor ? `  ·  Armor ${NPCs.armor}` : '') + (NPCs.boosted ? `  ·  Boost ${NPCs.boosted}s` : '') + (NPCs.might > 1 ? '  ·  Knuckles' : '') + (Prison.serving ? (Prison.life ? '  ·  Life sentence' : `  ·  Sentence ${Prison.sentence}s`) + (Prison.hasKeys ? '  ·  Keys' : '') : ''));
    flightPanel.hidden = !plane;
    if (plane) {
      setText(hint, 'Shift/Space throttle · ←/→ nose · F turn around · G wheels · J get out');
      setText(prompt, `${plane.model.name} · ${plane.aboard} on board`);
      updateFlightPanel();
    } else if (Cars.driving) {
      const car = Cars.driving;
      const sell = Cars.inSellZone(car) ? ` · hold J to sell for $${Cars.sellPrice(car)}` : '';
      const dash = Cars.dash(car);
      setText(hint, dash.hint);
      setText(prompt, `${car.model.title} · ${dash.text} · condition ${Math.round(100 * car.hp / car.model.hp)}%${sell}`);
    } else {
      setText(hint, 'A/D or ←/→ move · Shift run · Space/W/↑ jump · F block · G door');
      const near = player.grounded && !player.inShop && Planes.nearest(player.x, player.y);
      if (Prison.serving) setText(prompt, Prison.hasKeys ? 'You have the keys: hold X at a door to unlock it' : 'Punch the bars to break out (noisy!), or beat a guard for his keys');
      else setText(prompt, near ? `Hold J to ${near.permitted ? 'climb into' : 'hijack'} the ${near.model.name}` : '');
    }
    prompt.hidden = !prompt.textContent;
  }

  // The prompt floats over your head, with a bar that fills while you hold X.
  function drawLabel(text, progress, lift = 132) {   // high enough to clear the name tags over people's heads
    const x = player.x, y = player.y - lift;
    text = Device.text(text);
    ctx.font = 'bold 15px sans-serif';
    const half = Math.max(74, ctx.measureText(text).width / 2 + 12);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.fillRect(x - half, y - 24, half * 2, 34);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText(text, x, y - 5);
    if (progress) {
      ctx.fillStyle = '#ffd54a';
      ctx.fillRect(x - half, y + 6, half * 2 * progress, 4);
    }
  }

  function drawHijackPrompt() {
    const unlocking = Prison.nearDoor(player);
    if (Cars.driving) return;
    if (player.inShop) {
      const text = Shop.prompt(player);
      // Rooms are low: keep it just over your head, under the sign.
      if (text) drawLabel(text, 0, 88);
      else if (Talk.target(player) && !Talk.current) drawLabel('Press E: talk', 0, 88);
      return;
    }
    const shop = shopAt();
    if (shop && !player.stun) {
      const busy = Cars.nearest(player) || Planes.nearest(player.x, player.y);
      const name = shop.type === 'dealership' ? 'the dealership' : shop.type === 'ebikes' ? 'the bike shop' : shop.type === 'store' ? 'the convenience store' : shop.type === 'shop' ? 'the shop' : shop.type === 'gunstore' ? 'the gun store' : Work.PLACES[shop.type] ? Work.PLACES[shop.type].name : (Story.active && Story.buildingName(shop.type)) || ({ barn: 'the barn', hangar: 'the hangar', church: 'the church', school: 'the school', hospital: 'the hospital', bank: 'the bank', hotel: 'the hotel', cafe: 'the cafe', cinema: 'the cinema', warehouse: 'the warehouse', factory: 'the factory', cabin: 'the cabin', lodge: 'the lodge', house: 'the house', townhall: 'the town hall', firestation: 'the fire station', skyscraper: 'the tower' })[shop.type] || 'the building';
      drawLabel('Press G: go into ' + name, 0, busy ? 170 : 132);
    }
    const car = Cars.nearest(player);
    if (car && !player.stun && !(Story.active && StoryArt.prompting)) {
      drawLabel(Cars.prompt(car), Cars.mine(car) ? 0 : hijack);
      return;
    }
    if (Home.nearDoor(player) && !player.stun) {
      drawLabel('Press G: ' + (player.inHome ? 'go outside' : 'go inside'), 0);
      return;
    }
    const nearPlane = Planes.nearest(player.x, player.y);
    if (!player.grounded || player.stun || !(nearPlane || (unlocking && !NPCs.near(player)))) return;
    const x = player.x, y = player.y - 100;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.fillRect(x - 70, y - 24, 140, 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(Device.text(nearPlane ? (nearPlane.permitted ? 'Hold J to fly' : 'Hold J to hijack') : 'Hold X to unlock'), x, y - 5);
    ctx.fillStyle = '#ffd54a';
    ctx.fillRect(x - 70, y + 6, 140 * (nearPlane ? hijack : unlock), 4);
  }

  // Red flash over the whole screen that fades quickly after you are hit.
  function drawDamageFlash() {
    const strength = 1 - NPCs.sinceHit / 0.4;
    if (!playing || strength <= 0) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);   // screen pixels, not world units
    ctx.fillStyle = `rgba(220, 20, 20, ${0.45 * strength})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  // While an officer is cuffing you, a bar fills. Hit them or jump away.
  function drawCuffBar() {
    const progress = NPCs.cuffing;
    if (progress <= 0 || player.stun) return;
    const x = player.x, y = player.y - (Cars.nearest(player) || Planes.nearest(player.x, player.y) ? 182 : 142);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
    ctx.fillRect(x - 62, y - 22, 124, 34);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Being arrested!', x, y - 7);
    ctx.fillStyle = '#2b8cff';
    ctx.fillRect(x - 56, y + 1, 112 * Math.min(1, progress), 5);
  }

  // The screen goes dark while you serve your time.
  function drawJail() {
    const fade = Prison.fade;
    if (!playing || fade <= 0) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const strength = Math.min(1, fade / 0.8);   // black, then clearing
    ctx.fillStyle = `rgba(0, 0, 0, ${0.92 * strength})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = `rgba(255, 255, 255, ${strength})`;
    ctx.textAlign = 'center';
    ctx.font = `bold ${Math.round(canvas.height / 12)}px sans-serif`;
    ctx.fillText(Prison.fadeText, canvas.width / 2, canvas.height / 2);
  }

  // Shown over your head when someone is within reach.
  function drawFightPrompt() {
    if (player.stun || Cars.driving || Talk.current || !NPCs.near(player)) return;
    // Next to a car or plane too? Its label has this spot, so sit above it.
    const car = Cars.nearest(player) || Planes.nearest(player.x, player.y) || (!player.inShop && (shopAt() || Home.nearDoor(player)));
    const x = player.x, y = player.y - (car ? 176 : 136);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.fillRect(x - 92, y - 20, 184, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(Device.text((Talk.target(player) ? 'E talk  ·  ' : '') + (player.gun ? 'Click shoot  ·  Y kick' : 'X punch  ·  Y kick')), x, y - 2);
  }

  // Indoors, the world outside the walls goes dark and only your room stays lit.
  // This darkens everything drawn so far; the room is drawn afterwards, on top.
  function darkenOutside(toWorld) {
    const target = player.inHome || player.inPrison || player.inShop ? 1 : 0;
    shade += (target - shade) * 0.12;
    if (!playing || shade < 0.01) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);   // screen pixels
    ctx.fillStyle = `rgba(6, 8, 20, ${0.66 * shade})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    toWorld();
  }

  // The map has no seam, so each layer is drawn once.
  function layer(draw) {
    draw(camera);
  }

  function render() {
    // Shake the screen after an impact.
    const shake = playing ? Crash.shake : 0;
    const jitterX = (Math.random() - 0.5) * shake, jitterY = (Math.random() - 0.5) * shake;
    const toWorld = () => {
      ctx.setTransform(view.scale, 0, 0, view.scale, 0, 0);
      ctx.translate(-camera.x + jitterX, -camera.y + jitterY);
    };
    ctx.setTransform(view.scale, 0, 0, view.scale, 0, 0);
    World.drawBackground(ctx, view, camera);
    toWorld();
    World.drawClouds(ctx, camera, view);
    layer(cam => World.drawGround(ctx, cam, view));
    layer(cam => Planes.draw(ctx, cam, view));
    layer(cam => Police.draw(ctx, cam, view));
    layer(cam => Aftermath.drawSky(ctx, cam, view));
    layer(cam => World.drawFences(ctx, cam, view));

    // The street. The prison and your house sit behind it, and from the street you
    // only see their outsides. (Whichever one you are in is drawn after the dark pane.)
    const inPrison = player.inPrison, inHome = player.inHome;
    if (!inPrison) layer(cam => Prison.drawBack(ctx, cam, view, false));
    if (!inHome) layer(cam => Home.drawBack(ctx, cam, view, false));
    if (!inPrison) layer(cam => Prison.drawFront(ctx, cam, view, false));
    // From inside your house, people walking past outside are hidden behind its walls.
    const behindWalls = inHome ? x => Math.abs(World.dx(Home.x, x)) < Home.half + 24 : null;
    if (!player.inShop) layer(cam => Loot.draw(ctx, cam, view, null));
    layer(cam => NPCs.draw(ctx, cam, view, false, behindWalls));   // people are behind the cars
    if (Story.active) layer(cam => Story.drawStreet(ctx, cam, view, behindWalls));   // the story's people, markers and things to find
    layer(cam => Cars.draw(ctx, cam, view));
    layer(cam => Guns.draw(ctx, cam, view, 0));
    layer(cam => Others.draw(ctx, cam, view, 0));
    layer(cam => Aftermath.draw(ctx, cam, view));
    layer(() => Phone.drawWorld(ctx, player));
    player.look.color = World.lineColor;   // stays visible on every theme
    if (!plane && !inPrison && !inHome && !player.inShop && !player.inCar) layer(() => Player.draw(ctx, player));

    // Snow falls over the whole street (and is kept out of the rooms you can go into).
    ctx.setTransform(view.scale, 0, 0, view.scale, 0, 0);
    World.drawWeather(ctx, view, performance.now() / 1000);
    toWorld();

    // Indoors: darken all of that, then show the room.
    darkenOutside(toWorld);
    if (inPrison) {
      layer(cam => Prison.drawBack(ctx, cam, view, true));
      layer(cam => NPCs.draw(ctx, cam, view, true));
      if (Story.active) layer(cam => Story.drawPrison(ctx, cam, view));
      if (!plane) layer(() => Player.draw(ctx, player));
      layer(cam => Prison.drawFront(ctx, cam, view, true));
      layer(cam => Guns.draw(ctx, cam, view, 1));
    }
    if (inHome) {
      layer(cam => Home.drawBack(ctx, cam, view, true));
      if (Story.active) layer(cam => Story.drawHome(ctx, cam, view));
      if (!plane) layer(() => Player.draw(ctx, player));
    }
    if (player.inShop) {
      layer(cam => Shop.draw(ctx, cam, view, player));
      layer(cam => Loot.draw(ctx, cam, view, player.building ? player.building.x : null));
      layer(cam => NPCs.draw(ctx, cam, view, false, null, player));
      if (Story.active) layer(cam => Story.drawRoomLayer(ctx, cam, view, player));
      if (!plane) layer(() => Player.draw(ctx, player));
    }

    if (inHome) layer(cam => Guns.draw(ctx, cam, view, 2));
    if (player.inShop) layer(cam => Guns.draw(ctx, cam, view, Player.layerOf(player)));

    // Players in the same room as you.
    const room = Player.layerOf(player);
    if (room) layer(cam => Others.draw(ctx, cam, view, room));

    if (!plane && playing) {
      layer(() => {
        drawHijackPrompt();
        drawFightPrompt();
        drawCuffBar();
      });
    }
    drawDamageFlash();
    drawJail();
    if (playing) Work.overlay(ctx, view, camera, player);
    if (playing && Story.active) Story.overlay(ctx, view, camera, player, plane);
  }

  let last = performance.now();
  let accumulator = 0;
  function advance(now) {
    accumulator += Math.min((now - last) / 1000, 0.25);
    last = now;
    if (Menu.paused && !Net.active) accumulator = 0;   // you cannot pause other people
    while (accumulator >= STEP) {
      tick(STEP);
      accumulator -= STEP;
    }
  }

  // A hidden window stops drawing frames, which would freeze a multiplayer game (and
  // your prison sentence). A worker's timer keeps ticking, so it drives the game meanwhile.
  const ticker = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 50)'])));
  ticker.onmessage = () => { if (document.hidden && Net.active) advance(performance.now()); };

  let fpsFrames = 0, fpsSince = 0;
  function showFps(now) {
    fpsFrames++;
    if (now - fpsSince < 500) return;
    const fps = Math.round((fpsFrames * 1000) / (now - fpsSince));
    fpsFrames = 0;
    fpsSince = now;
    setText(fpsBox, fps + " FPS");
    fpsBox.style.color = fps < 30 ? "#b3202a" : fps < 50 ? "#a15c00" : "";
    // In a lobby, the ping goes beside it.
    const lat = Net.active ? Net.latency() : null;
    pingBox.hidden = !lat;
    if (lat) {
      setText(pingBox, lat.ms === null ? (lat.host ? 'Ping host' : 'Ping ...') : `Ping ${lat.ms} ms`);
      pingBox.title = lat.host ? 'You are the host. This is the average ping of your guests.' : 'Ping: how long a message takes to reach the host and come back';
      pingBox.style.color = lat.ms === null ? '' : lat.ms > 200 ? '#b3202a' : lat.ms > 100 ? '#a15c00' : '';
    }
  }

  function frame(now) {
    showFps(now);
    Sound.hush(Menu.paused || !playing);
    advance(Math.max(now, last));
    render();
    // Everything goes out of focus when you die, and clears once you are back.
    blur += ((playing && NPCs.dead ? 1 : 0) - blur) * 0.04;
    canvas.style.filter = blur > 0.02 ? `blur(${(blur * 14).toFixed(1)}px)` : '';
    canvas.style.transform = blur > 0.02 ? 'scale(1.06)' : '';   // hides the soft edges
    Talk.render();
    if (Device.touch) Device.stayAwake(playing && !Menu.paused);
    if (playing) updateHud();
    requestAnimationFrame(frame);
  }

  // Story Mode can put you back in the cockpit of the plane you were flying when you saved.
  Story.onBoard = p => { plane = Planes.claim(p); flightPanel.hidden = false; };

  Chat.init();
  TouchPad.init();
  Device.init();
  Menu.init({
    onMapChange: spawn,
    onPlay() { playing = true; Input.setActive(true); spawn(); },
    onQuit() { playing = false; Rules.frozen = false; God.toggle(false); Input.setActive(false); spawn(); },
  });
  requestAnimationFrame(frame);
})();
