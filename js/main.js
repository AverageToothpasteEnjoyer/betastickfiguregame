// Game loop, camera, and getting in and out of planes.
(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const hint = document.getElementById('hint');
  const stats = document.getElementById('stats');
  const report = document.getElementById('report');
  const wantedBox = document.getElementById('wanted');
  const prompt = document.getElementById('prompt');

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
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(innerWidth * dpr);
    canvas.height = Math.round(innerHeight * dpr);
    applyZoom();
  }
  addEventListener('resize', resize);
  resize();

  const camera = { x: 0, y: 0 };
  let playing = false;
  let player;
  let plane = null;          // the plane being flown, or null when on foot
  let demoDirection = 1;     // the figure strolling behind the menus
  let hijack = 0;            // progress, 0 to 1
  let reportTime = 0;        // seconds left to show the crash report
  let mustRelease = false;   // so getting out doesn't start another hijack
  let sellHold = 0;          // how long you have held X in the dealership, in a car
  let shade = 0;             // how dark the outside world is while you are indoors, 0 to 1
  let inAirport = false;     // so trespassing counts once per visit
  let shownLevel = 0;

  function spawn() {
    plane = null;
    hijack = 0;
    player = Player.create(World.spawnX);
    World.repair();
    Planes.reset();
    reportTime = 0;
    report.hidden = true;
    NPCs.reset(player);
    Cars.reset();
    Police.reset();
    Shop.reset();
    shade = 0;
    if (playing) Home.wake(player);   // a new game starts with you asleep in bed
    inAirport = false;
    view.h = FOOT_VIEW;
    applyZoom();
    updateCamera(0, true);
  }

  function demoIntent() {
    if (World.dx(World.spawnX, player.x) > 120) demoDirection = -1;
    if (World.dx(World.spawnX, player.x) < -120) demoDirection = 1;
    return { move: demoDirection, run: false, crouch: false, jump: false };
  }

  // Hold X next to a parked plane to take it.
  function tryHijack(intent, dt) {
    if (!intent.hijack) mustRelease = false;
    const target = player.grounded && !player.stun && !player.hurt && !player.tased && Planes.nearest(player.x, player.y);
    if (!target || !intent.hijack || mustRelease) {
      hijack = 0;
      return;
    }
    hijack += dt / HIJACK_TIME;
    if (hijack >= 1) {
      Wanted.crime(25, target.x);   // grand theft aircraft, if anyone saw
      plane = target;
      hijack = 0;
    }
  }

  // Hold X at a locked door with the keys.
  function tryUnlock(intent, dt) {
    const door = Prison.nearDoor(player);
    if (!door || !intent.hijack || player.stun || player.tased) {
      hijack = 0;
      return;
    }
    hijack += dt / UNLOCK_TIME;
    if (hijack >= 1) {
      Prison.unlock(door);
      hijack = 0;
      mustRelease = true;
    }
  }

  const shopAt = () => (player.grounded && !player.inHome && !player.inPrison ? World.shopNear(player.x) : null);

  // Hold X beside a car to steal it, or tap X to get into your own.
  function tryCar(intent, dt) {
    const car = Cars.nearest(player);
    if (!intent.hijack) mustRelease = false;
    if (car.owned) {
      if (intent.exit) { Cars.enter(player, car); mustRelease = true; }
      hijack = 0;
      return;
    }
    if (!intent.hijack || mustRelease || player.stun || player.tased) {
      hijack = 0;
      return;
    }
    hijack += dt / (car.driver ? 1.2 : 0.8);
    if (hijack >= 1) {
      Wanted.crime(car.driver ? 25 : 12, car.x);   // car theft, if anyone saw
      Cars.enter(player, car);
      hijack = 0;
      mustRelease = true;
    }
  }

  // In a car: X gets you out, and in the dealership's forecourt holding it sells the car.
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
    if (!zone && intent.exit) Cars.exit(player);
  }

  // X while flying: step out, or bail out with a parachute.
  function getOut() {
    if (plane.onGround && plane.speed > 20) return;   // stop first
    player.x = plane.x;
    player.vx = plane.onGround ? 0 : plane.facing * plane.speed * 0.25;
    player.vy = 0;
    player.grounded = plane.onGround;
    player.parachute = !plane.onGround;
    player.y = plane.onGround ? World.groundY(plane.x) : plane.y;
    plane = null;
    mustRelease = true;
  }

  // You survive a crash, but get thrown out of the wreck.
  function eject() {
    player.x = plane.x;
    player.y = Math.min(plane.y, World.groundY(plane.x)) - 40;
    player.facing = plane.facing;
    player.vx = plane.facing * 260;
    player.vy = -520;
    player.grounded = false;
    player.parachute = false;
    player.stun = 1.6;
    plane = null;
  }

  function tick(dt) {
    const intent = Input.read();
    if (playing) {
      if (Cars.driving) {
        driveControls(intent, dt);
      } else if (plane) {
        if (intent.exit) getOut();
      } else if (!NPCs.near(player) && Prison.nearDoor(player)) {
        tryUnlock(intent, dt);
      } else if (!NPCs.near(player) && Home.nearDoor(player)) {
        // Tap X at your front door to go in or out.
        if (intent.exit) Home.toggle(player);
        hijack = 0;
      } else if (shopAt()) {
        // Tap X at the dealership or the shop to look around.
        if (intent.exit) Shop.open(shopAt().type);
        hijack = 0;
      } else if (Cars.nearest(player)) {
        tryCar(intent, dt);
      } else if (NPCs.near(player)) {
        // Next to someone, X is punch instead of hijack.
        if (intent.exit) intent.punch = true;
        if (intent.hijack) mustRelease = true;
        hijack = 0;
      } else {
        tryHijack(intent, dt);
      }
    }

    if (Planes.update(plane, intent, dt)) eject();
    Cars.update(dt, intent, player);
    Police.update(dt, player, playing && !plane);
    for (const crash of Planes.takeCrashes()) {
      showReport(crash, NPCs.crashSite(crash));
      // Explosions get noticed by everyone.
      Wanted.crime(25 + crash.severity * 70 + crash.died * 0.2 + crash.damaged * 3, crash.x, { loud: true });
    }

    // Climbing the airport fence is trespassing.
    const inside = playing && !plane && World.insideAirport(player.x);
    if (inside && !inAirport) Wanted.crime(8, player.x);
    inAirport = inside;
    if (reportTime > 0 && (reportTime -= dt) <= 0) report.hidden = true;

    if (!plane && !Cars.driving) Player.update(player, playing ? intent : demoIntent(), dt);
    const respawned = NPCs.update(player, playing && !plane, dt);
    for (const text of [...NPCs.takeEvents(), ...Cars.takeEvents()]) {
      report.textContent = text;
      report.hidden = false;
      reportTime = 3;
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
    view.h += (wanted - view.h) * (snap ? 1 : 1 - Math.exp(-2 * dt));
    applyZoom();

    const subject = plane ?? player;
    const lookAhead = plane ? plane.facing * plane.speed * 0.3 : player.vx * 0.35;
    // Behind the menus the camera stays put and the ground sits lower.
    const focusX = playing ? subject.x + lookAhead : World.spawnX;
    // Measure the short way round, so crossing the end of the map is seamless.
    const offX = World.dx(camera.x, focusX - view.w / 2);
    const targetY = subject.y - view.h * (playing ? 0.68 : 0.86);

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
    if (element.textContent !== text) element.textContent = text;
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
    setText(stats, `Health ${NPCs.health}  ·  $${NPCs.money}` + (NPCs.armor ? `  ·  Armor ${NPCs.armor}` : '') + (Prison.serving ? `  ·  Sentence ${Prison.sentence}s` + (Prison.hasKeys ? '  ·  Keys' : '') : ''));
    if (plane) {
      const knots = Math.round(plane.speed * 0.35);
      const feet = Math.max(0, Math.round((World.groundY(plane.x) - plane.y) * 0.23));
      setText(hint, 'D/A throttle · ← nose up · → nose down · G landing gear · F turn around · X get out · Esc menu');
      const status = !plane.onGround && plane.speed < plane.model.takeoff * 0.82 ? ' · STALL!'
        : plane.onGround && plane.speed >= plane.model.takeoff ? ' · hold ← to take off' : '';
      setText(prompt, `${plane.model.name} · ${plane.airline.name} · throttle ${Math.round(plane.throttle * 100)}% · ${knots} kts · ${feet} ft · gear ${plane.gear ? 'DOWN' : 'UP'} · ${plane.aboard} on board${status}`);
    } else if (Cars.driving) {
      const car = Cars.driving;
      const sell = Cars.inSellZone(car) ? ` · hold X to sell for $${Cars.sellPrice(car)}` : '';
      setText(hint, 'A/D or ←/→ drive · Space brake · X get out · Esc menu');
      setText(prompt, `${car.model.title} · ${Math.round(Math.abs(car.vx) * 0.24)} km/h · condition ${Math.round(100 * car.hp / car.model.hp)}%${sell}`);
    } else {
      setText(hint, 'A/D or ←/→ move · Shift run · Space/W/↑ jump');
      const near = player.grounded && Planes.nearest(player.x, player.y);
      if (Prison.serving) setText(prompt, Prison.hasKeys ? 'You have the keys: hold X at a door to unlock it' : 'Punch the bars to break out (noisy!), or beat a guard for his keys');
      else setText(prompt, near ? `Hold X to hijack the ${near.airline.name} ${near.model.name}` : '');
    }
    prompt.hidden = !prompt.textContent;
  }

  // The prompt floats over your head, with a bar that fills while you hold X.
  function drawLabel(text, progress) {
    const x = player.x, y = player.y - 100;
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
    const shop = shopAt();
    if (shop && !NPCs.near(player) && !player.stun) {
      drawLabel(shop.type === 'dealership' ? 'Press X: browse the dealership' : 'Press X: step into the shop', 0);
      return;
    }
    const car = Cars.nearest(player);
    if (car && !player.stun) {
      drawLabel(Cars.prompt(car), car.owned ? 0 : hijack);
      return;
    }
    if (Home.nearDoor(player) && !NPCs.near(player) && !player.stun) {
      drawLabel('Press X: ' + (player.inHome ? 'go outside' : 'go inside'), 0);
      return;
    }
    if (!player.grounded || player.stun || NPCs.near(player) || !(unlocking || Planes.nearest(player.x, player.y))) return;
    const x = player.x, y = player.y - 100;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.fillRect(x - 70, y - 24, 140, 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(unlocking ? 'Hold X to unlock' : 'Hold X to hijack', x, y - 5);
    ctx.fillStyle = '#ffd54a';
    ctx.fillRect(x - 70, y + 6, 140 * hijack, 4);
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
    const x = player.x, y = player.y - 142;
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
    if (player.stun || Cars.driving || !NPCs.near(player)) return;
    const x = player.x, y = player.y - 100;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.fillRect(x - 62, y - 20, 124, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('X punch  ·  Y kick', x, y - 2);
  }

  // Indoors, the world outside the walls goes dark and only your room stays lit.
  // This darkens everything drawn so far; the room is drawn afterwards, on top.
  function darkenOutside(toWorld) {
    const target = player.inHome || player.inPrison ? 1 : 0;
    shade += (target - shade) * 0.12;
    if (!playing || shade < 0.01) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);   // screen pixels
    ctx.fillStyle = `rgba(6, 8, 20, ${0.66 * shade})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    toWorld();
  }

  // Near the seam both ends of the map are on screen, so draw each layer
  // again shifted by one map width in either direction.
  function layer(draw) {
    for (const lap of [-1, 0, 1]) {
      const shifted = { x: camera.x - lap * World.WIDTH, y: camera.y };
      if (shifted.x + view.w < -1500 || shifted.x > World.WIDTH + 1500) continue;
      ctx.save();
      ctx.translate(lap * World.WIDTH, 0);
      draw(shifted);
      ctx.restore();
    }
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
    World.drawBackground(ctx, view);
    toWorld();
    World.drawClouds(ctx, camera, view);
    layer(cam => World.drawGround(ctx, cam, view));
    layer(cam => Planes.draw(ctx, cam, view));
    layer(cam => Police.draw(ctx, cam, view));
    layer(cam => World.drawFences(ctx, cam, view));

    // The street. The prison and your house sit behind it, and from the street you
    // only see their outsides. (Whichever one you are in is drawn after the dark pane.)
    const inPrison = player.inPrison, inHome = player.inHome;
    if (!inPrison) layer(cam => Prison.drawBack(ctx, cam, view, false));
    if (!inHome) layer(cam => Home.drawBack(ctx, cam, view, false));
    if (!inPrison) layer(cam => Prison.drawFront(ctx, cam, view, false));
    // From inside your house, people walking past outside are hidden behind its walls.
    const behindWalls = inHome ? x => Math.abs(World.dx(Home.x, x)) < Home.half + 24 : null;
    layer(cam => Cars.draw(ctx, cam, view));
    layer(cam => NPCs.draw(ctx, cam, view, false, behindWalls));
    player.look.color = World.lineColor;   // stays visible on every theme
    if (!plane && !inPrison && !inHome && !player.inCar) layer(() => Player.draw(ctx, player));

    // Indoors: darken all of that, then show the room.
    darkenOutside(toWorld);
    if (inPrison) {
      layer(cam => Prison.drawBack(ctx, cam, view, true));
      layer(cam => NPCs.draw(ctx, cam, view, true));
      if (!plane) layer(() => Player.draw(ctx, player));
      layer(cam => Prison.drawFront(ctx, cam, view, true));
    }
    if (inHome) {
      layer(cam => Home.drawBack(ctx, cam, view, true));
      if (!plane) layer(() => Player.draw(ctx, player));
    }

    if (!plane && playing) {
      layer(() => {
        drawHijackPrompt();
        drawFightPrompt();
        drawCuffBar();
      });
    }
    drawDamageFlash();
    drawJail();
  }

  let last = performance.now();
  let accumulator = 0;
  function frame(now) {
    accumulator += Math.min((now - last) / 1000, 0.25);
    last = now;
    if (Shop.isOpen) accumulator = 0;   // the game waits while you shop
    while (accumulator >= STEP) {
      tick(STEP);
      accumulator -= STEP;
    }
    render();
    if (playing) updateHud();
    requestAnimationFrame(frame);
  }

  Menu.init({
    onMapChange: spawn,
    onPlay() { playing = true; Input.setActive(true); spawn(); },
    onQuit() { playing = false; Input.setActive(false); spawn(); },
  });
  requestAnimationFrame(frame);
})();
