// Wheelies. Hold Q on a bike with the throttle on and the front wheel comes up, and from there it is a
// balancing act: below the balance point the wheel wants to come down, above it the bike wants to go
// over backwards. Tap Q to hold it up; let off the throttle or touch the brake to bring it down.
// Ride it far, on the balance point, scraping the tail or doing a trick, and put the wheel back down
// to get paid. Loop out and it is worth nothing. (Cars runs the bikes and calls in here.)
const Wheelie = (() => {
  const BALANCE = 0.85;     // radians up
  const SWEET = 0.14;       // this close to the balance point counts double
  const SCRAPE = 1.1;       // from here the tail drags and throws sparks: counts triple
  const LOOP_OUT = 1.3;     // and from here there is no saving it
  const GRAVITY = 3.2;      // how hard it tips away from the balance point
  const LIFT = 3.7;         // what pulling on Q adds (less, the higher it already is)
  const BRAKE = 7;          // the rear brake slams the front down
  const ROLL_OFF = 1.2;     // letting off the throttle brings it down more gently
  const DAMP = 2.4;
  const POP = 1.4;          // the kick that snaps the front wheel off the road
  const PAY_PER = 40, PAY_MOST = 25;   // $1 for every 40 points of a landed wheelie, and no more than this
  const METRE = 30;         // game units
  const KEY = 'kravix.wheelie';
  const TRICKS = ['', 'no hands... well, one', 'leg out'];
  const CHEERS = ['Whoa!', 'Show-off!', 'Nice one!', 'Look at you!', 'Get it down!', 'Again!'];

  let popups = [];          // what a finished wheelie came to, floating up and fading
  let best = 0;             // the furthest one you have ever landed, in metres
  try { best = Number(JSON.parse(localStorage.getItem(KEY)).best) || 0; } catch { /* none yet */ }

  // The balance: move the bike's angle on by one step. 'loop' means it has gone over.
  function balance(car, ctl, dt) {
    const speed = Math.abs(car.vx);
    let up = car.tilt || 0, spin = car.wspin || 0;
    const rolling = speed > 60;
    const gas = ctl.move !== 0 && ctl.move === car.facing;
    const pulling = ctl.pull && gas && rolling && !ctl.brake && !car.air;
    const fresh = ctl.pull && !car.pulled;
    car.pulled = ctl.pull;
    if (up <= 0 && !pulling) { car.tilt = 0; car.wspin = 0; return null; }

    if (pulling && fresh && up < 0.1) { spin = Math.max(spin, POP); car.srv += 2.5; }   // snap it up
    let push = -DAMP * spin;
    if (car.air) push -= 0.6;
    else {
      push += GRAVITY * (up - BALANCE);
      if (pulling) push += (LIFT + car.model.accel / 1500) * (1 - 0.45 * Math.min(1, up));
      if (!gas || !rolling) push -= ROLL_OFF;
      if (ctl.brake) push -= BRAKE;
      // the road is never quite still, and a trick throws your weight about
      push += (car.trick ? 1.6 : 1) * (0.3 * Math.sin(car.x * 0.011) + 0.2 * Math.sin(car.x * 0.027 + 1.7));
    }
    spin += push * dt;
    up += spin * dt;
    if (up <= 0) {          // the front wheel comes down
      if (spin < -0.4) car.sfv += Math.min(4, -spin * 1.5);
      up = 0; spin = 0;
    }
    car.tilt = up;
    car.wspin = spin;
    return up >= LOOP_OUT ? 'loop' : null;
  }

  // What the one you are riding is worth, so far.
  function score(car, ctl, dt) {
    const up = car.tilt || 0;
    // Tricks: each new press of the trick key does the next one, for as long as you hold it.
    if (ctl.trick && !car.trickHeld) car.trickNo = (car.trickNo || 0) % (TRICKS.length - 1) + 1;
    car.trickHeld = ctl.trick;
    car.trick = ctl.trick && up > 0.35 ? car.trickNo : 0;

    if (up === 0) { if (car.stunt) land(car); return; }
    if (up < 0.2) return;
    const run = car.stunt || (car.stunt = { time: 0, dist: 0, points: 0, mult: 1, say: '', cheered: false, look: 0 });
    const metres = Math.abs(car.vx) * dt / METRE;
    const scraping = up > SCRAPE, sweet = Math.abs(up - BALANCE) < SWEET;
    run.mult = (scraping ? 3 : sweet ? 2 : 1) * (car.trick ? 2 : 1);
    run.say = car.trick ? TRICKS[car.trick] : scraping ? 'scraping!' : sweet ? 'on the balance point' : '';
    run.time += dt;
    run.dist += metres;
    run.points += metres * run.mult;
    if (scraping && !car.air && Math.random() < dt * 28) {
      const x = World.wrap(car.x - car.facing * car.model.length * 0.45);
      Crash.sparks(x, World.groundY(x) - 3, car.vx * 0.3, 2);
      if (Math.random() < 0.3) Sound.play('scrape');
    }
    // Somebody on the pavement has something to say about it, once a wheelie.
    if (!run.cheered && run.dist > 6 && (run.look -= dt) <= 0) {
      run.look = 0.2;
      const fan = NPCs.people.find(n => n.mood !== 'out' && Math.abs(World.dx(car.x, n.body.x)) < 90 && Math.abs(n.body.y - car.y) < 40);
      if (fan) { run.cheered = true; NPCs.say(fan.body.x, fan.body.y - 78, CHEERS[Math.floor(Math.random() * CHEERS.length)], '#1d4ed8'); }
    }
  }

  // Down safely: add it up.
  function land(car) {
    const run = car.stunt;
    car.stunt = null;
    if (run.time < 1 || run.dist < 8) return;   // a hop, not a wheelie
    const metres = Math.round(run.dist);
    const pay = Math.min(PAY_MOST, Math.floor(run.points / PAY_PER));
    const record = metres > best;
    if (record) {
      best = metres;
      try { localStorage.setItem(KEY, JSON.stringify({ best })); } catch { /* not saved */ }
    }
    if (pay > 0) Phone.earn(pay, 'Wheelie bonus');
    popups.push({
      car, age: 0,   // it rides along above the bike, or you would leave it behind before you read it
      text: `${metres} m wheelie${pay > 0 ? `  +$${pay}` : ''}`,
      sub: record ? 'New best!' : `best ${best} m`,
    });
  }

  // Cars: one step of the bike you are riding. ctl = { pull, move, brake, trick }.
  function step(car, ctl, dt) {
    const result = balance(car, ctl, dt);
    if (!result) score(car, ctl, dt);
    return result;
  }

  // Off the bike, or over backwards: whatever it was worth is gone. Returns the metres lost.
  function drop(car) {
    const lost = car.stunt ? Math.round(car.stunt.dist) : 0;
    car.stunt = null;
    car.wspin = 0;
    car.trick = 0;
    car.pulled = car.trickHeld = false;
    return lost;
  }

  function words(ctx, text, x, y, size, color) {
    ctx.font = `bold ${size}px sans-serif`;
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  // Over the bike you are riding: how far, what it is counting for, and where the balance is.
  function meter(ctx, car) {
    const run = car.stunt, up = car.tilt || 0;
    if (!run || up < 0.2 || car.flop != null) return;
    const x = car.x, y = car.y - 122;
    words(ctx, `${Math.round(run.dist)} m${run.mult > 1 ? `  ×${run.mult}` : ''}`, x, y - 16, 20, run.mult > 1 ? '#fde047' : '#ffffff');
    if (run.say) words(ctx, run.say, x, y - 1, 12, '#ffffff');
    // the gauge: green where it balances, red where the tail scrapes, and past the end you are over
    const w = 96, at = angle => x - w / 2 + w * Math.min(1, angle / LOOP_OUT);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(x - w / 2 - 2, y + 6, w + 4, 11);
    ctx.fillStyle = '#6b7280';
    ctx.fillRect(x - w / 2, y + 8, w, 7);
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(at(BALANCE - SWEET), y + 8, at(BALANCE + SWEET) - at(BALANCE - SWEET), 7);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(at(SCRAPE), y + 8, at(LOOP_OUT) - at(SCRAPE), 7);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(at(up) - 2, y + 4, 4, 15);
  }

  // Cars: everything to do with wheelies that is drawn in the street.
  function draw(ctx, riding, dt) {
    popups = popups.filter(p => (p.age += dt) < 2.6);
    if (!riding && !popups.length) return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    if (riding) meter(ctx, riding);
    for (const p of popups) {
      ctx.globalAlpha = Math.min(1, (2.6 - p.age) / 0.6);
      const x = p.car.x, y = p.car.y - 110 - p.age * 16;
      words(ctx, p.text, x, y, 19, '#86efac');
      words(ctx, p.sub, x, y + 16, 12, '#ffffff');
    }
    ctx.restore();
  }

  function reset() { popups = []; }

  return { step, drop, draw, reset, LOOP_OUT, BALANCE, get best() { return best; } };
})();
