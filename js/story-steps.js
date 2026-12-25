// The kinds of step a Story Mode chapter is made of. Each one is a small object:
//   init(step)        -> its saved state (numbers and strings only: it goes in the save)
//   enter(K)          -> set up what it needs in the world (it is called again after loading)
//   update(K, dt)     -> true when done, 'fail <reason>' to make you try again
//   target(K)         -> where to go (a place, or { who }) for the arrow
//   text(step, api, data) / status(K) -> the objective line and its progress
//   talk(K, who) / press(K) / use(K) / holding(K) -> E on someone, E, X, and X held down
//   wants(K, who)     -> true if that person should have a "!" over their head
//   draw(K, g, layer, room) / leave(K)
// K has the step, its data (saved), rt (not saved) and helpers (see `api` in story.js).
(() => {
  const T = Story.defineType;
  const rand = (a, b) => a + Math.random() * (b - a);
  const clock = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const who = id => (id === 'you' ? 'yourself' : Story.nameOf(id));
  const label = (spec, api) => { const w = api.where(spec); return w ? w.label : 'there'; };
  const xOf = (K, spec) => { const w = K.where(spec); return w ? w.x : null; };
  const floorAt = (K, w) => (w && w.room && w.room.kind === 'building' && K.me.floorY !== null ? K.me.floorY : World.groundY(w ? w.x : K.me.x));
  const inRoomOf = (K, spec) => { const w = K.where(spec); return Boolean(w) && K.sameRoom(K.roomOf(K.me), w.room); };
  const nearest = (K, list) => {
    let best = null, gap = Infinity;
    for (const spec of list) { const w = K.where(spec); if (!w) continue; const d = Math.abs(World.dx(K.subjectX(), w.x)) + (K.sameRoom(K.roomOf(K.me), w.room) ? 0 : 5000); if (d < gap) { gap = d; best = w; } }
    return best;
  };

  // ---------------------------------------------------------------- talking and being told things
  T('scene', {
    quiet: true,
    text: () => '…',
    enter(K) { K.rt.playing = true; K.say(K.step.lines || [], { done: () => { K.data.done = true; } }); },
    update: K => K.data.done === true,
  });

  T('talk', {
    text: (s, api) => `Talk to ${api.fill(who(s.who))}`,
    target: K => ({ who: K.step.who }),
    wants: (K, id) => id === K.step.who,
    talk(K, id) {
      if (id !== K.step.who || K.rt.talking) return false;
      K.rt.talking = true;
      K.say(K.step.lines || [], { done: () => { K.data.done = true; } });
      return true;
    },
    update: K => K.data.done === true,
  });

  // Press E at a spot: ring a bell, leave flowers, read a sign.
  T('interact', {
    text: (s, api) => `${s.verb || 'Look'} at ${label(s.at, api)}`,
    target: K => K.where(K.step.at),
    press(K) {
      if (K.rt.busy || !K.isAt(K.step.at, K.step.radius || 70)) return false;
      K.rt.busy = true;
      K.say(K.step.lines || [], { done: () => { K.data.done = true; } });
      return true;
    },
    update: K => K.data.done === true,
    draw(K, g, layer, room) {
      const w = K.where(K.step.at);
      if (!w || !K.sameRoom(room, w.room) || K.rt.busy) return;
      StoryArt.icon(g, K.step.icon || '✋', w.x, floorAt(K, w) - 30 + Math.sin(performance.now() / 200) * 3, 22);
      if (K.isAt(K.step.at, K.step.radius || 70)) StoryArt.bubble(g, w.x, floorAt(K, w) - 60, 'E: ' + (K.step.verb || 'Look'));
    },
  });

  T('read', {
    quiet: true,
    text: () => 'Read the letter',
    enter(K) { K.showLetter(K.step.title, K.step.body, K.step.sign, () => { K.data.done = true; }); },
    update: K => K.data.done === true,
  });

  T('credits', {
    quiet: true,
    text: () => 'The End',
    enter(K) { K.showCredits(K.step.lines || [], () => { K.data.done = true; }); },
    update: K => K.data.done === true,
  });

  T('wait', {
    init: s => ({ left: s.seconds || 5 }),
    text: s => s.text || 'Wait',
    update(K, dt) { return (K.data.left -= dt) <= 0; },
    status: K => clock(K.data.left),
  });

  // ---------------------------------------------------------------- getting about
  T('goto', {
    init: (s, api) => ({ left: s.limit ? s.limit * api.diff.time : null }),
    text: (s, api) => `Go to ${label(s.at, api)}${s.by === 'car' ? ' (in a car)' : s.by === 'foot' ? ' (on foot)' : ''}`,
    target: K => K.where(K.step.at),
    update(K, dt) {
      if (K.data.left !== null) { K.data.left -= dt; if (K.data.left <= 0) return 'fail Out of time'; }
      return K.isAt(K.step.at, K.step.radius || 100, K.step.by || null);
    },
    status: K => (K.data.left !== null ? '⏱ ' + clock(K.data.left) : ''),
  });

  T('enter', {
    text: (s, api) => `Go inside ${label(s.at, api)}`,
    target: K => K.where(K.step.at),
    update: K => inRoomOf(K, K.step.at),
  });

  T('drive', {
    text: (s, api) => (s.to ? `Drive to ${label(s.to, api)}` : s.car === 'own' ? 'Get in your car' : 'Get in a car'),
    target(K) {
      if (Cars.driving) return K.step.to ? K.where(K.step.to) : null;
      const mine = Cars.cars.filter(c => c.owned && (!K.step.car || K.step.car === 'own' || K.step.car === 'any' || c.model.id === K.step.car));
      if (!mine.length) return null;
      mine.sort((a, b) => Math.abs(a.x - K.me.x) - Math.abs(b.x - K.me.x));
      return { x: mine[0].x, room: null, label: mine[0].storyName || mine[0].model.title };
    },
    update(K) {
      const car = Cars.driving;
      if (!car) return false;
      if (K.step.car === 'own' && !car.owned) return false;
      if (K.step.car && !['own', 'any'].includes(K.step.car) && car.model.id !== K.step.car) return false;
      return !K.step.to || K.isAt(K.step.to, K.step.radius || 160, 'car');
    },
  });

  T('sleep', {
    text: () => 'Go home and sleep: press E at your bed',
    target: K => K.where('bed'),
    press(K) {
      if (K.rt.busy || !K.isAt('bed', 70)) return false;
      K.rt.busy = true;
      K.startFade(K.fill(K.step.caption || 'The next morning…'), K.step.hold || 2.6, () => {
        K.setTime(K.step.wake || 'day');
        NPCs.fill();
        if (K.step.weather !== undefined) K.setWeather(K.step.weather);
      }, () => { K.data.done = true; });
      return true;
    },
    update: K => K.data.done === true,
    draw(K, g, layer) {
      if (layer !== 'home' || K.rt.busy) return;
      const w = K.where('bed');
      if (w && K.isAt('bed', 70)) StoryArt.bubble(g, w.x, World.groundY(w.x) - 50, 'E: sleep');
      else if (w) StoryArt.icon(g, '💤', w.x, World.groundY(w.x) - 46 + Math.sin(performance.now() / 300) * 3, 20);
    },
  });

  // ---------------------------------------------------------------- money and work
  T('shift', {
    init: () => ({ n: 0 }),
    text: (s) => { const job = Work.byId(s.job); return `Work ${s.count || 1} shift${(s.count || 1) > 1 ? 's' : ''} as ${job ? job.title : 'staff'}`; },
    enter(K) {
      const job = Work.byId(K.step.job);
      if (K.step.hire && job && Work.state().job !== job.id) Work.hire(job);
    },
    target(K) { const job = Work.byId(K.step.job); return job ? K.where({ shop: job.place, inside: true, label: Work.PLACES[job.place].name }) : null; },
    ledger(K, labelIn, amount) { const job = Work.byId(K.step.job); if (job && labelIn === 'Stick Jobs: ' + job.title && amount > 0) K.data.n++; },
    update: K => K.data.n >= (K.step.count || 1),
    status: K => `${K.data.n}/${K.step.count || 1}`,
  });

  // A one-off bit of work for the story (a night on the cameras, a concert) without taking the job:
  // the job's own little tasks, played in order inside the building. tasks: [[prop, 'Label'], ...].
  const gigSpot = K => ({ shop: K.step.place, inside: true, label: Work.PLACES[K.step.place].name });
  function gigPress(K) {
    if (!inRoomOf(K, gigSpot(K)) || Work.playing || K.data.n >= K.step.tasks.length) return false;
    const d = K.data, task = K.step.tasks[d.n];
    Work.play(task[0], ok => {
      if (ok) { d.n++; Sound.play('coin'); Shop.say(`${task[1]} ✓  ${d.n}/${K.step.tasks.length}`); }
      else Shop.say('Not quite. Try again.');
    });
    return true;
  }
  T('gig', {
    init: () => ({ n: 0, paid: false }),
    text: (s, api) => s.text || `Help out at ${label({ shop: s.place }, api)}`,
    target: K => (inRoomOf(K, gigSpot(K)) ? null : K.where(gigSpot(K))),
    press: gigPress,   // E, or X like any job
    use: gigPress,
    update(K) {
      if (K.data.n < K.step.tasks.length) return false;
      if (!K.data.paid && K.step.pay) Phone.earn(K.step.pay, K.fill(K.step.payLabel || Work.PLACES[K.step.place].name));
      K.data.paid = true;
      return true;
    },
    status: K => `${K.data.n}/${K.step.tasks.length}`,
    draw(K, g, layer, room) {
      const w = K.where(gigSpot(K));
      if (!w || !K.sameRoom(room, w.room) || Work.playing || K.data.n >= K.step.tasks.length || Shop.prompt(K.me)) return;   // a message is showing there
      StoryArt.bubble(g, K.me.x, K.me.y - 92, 'X: ' + K.step.tasks[K.data.n][1]);
    },
  });

  T('earn', {
    init: () => ({ got: 0 }),
    text: s => `Earn $${s.amount.toLocaleString()} (any way you like)`,
    ledger(K, labelIn, amount) {
      if (amount > 0 && !String(labelIn).startsWith('Story:')) K.data.got += amount;
      else if (amount < 0 && NPCs.dead) K.data.got = Math.max(0, K.data.got + amount);   // dropped when knocked out: picking it up again is not earning it
    },
    update: K => K.data.got >= K.step.amount,
    status: K => `$${Math.min(K.data.got, K.step.amount).toLocaleString()} / $${K.step.amount.toLocaleString()}`,
  });

  function tryPay(K) {
    const amount = K.step.amount;
    if (!K.data.paid) {   // saved, so leaving mid-conversation never charges you twice
      if (NPCs.money < amount) {
        K.say(K.step.short || [[K.step.who || '*', `That's $${amount.toLocaleString()}. You've only got $${NPCs.money.toLocaleString()} on you.`]]);
        return true;
      }
      Phone.spend(amount, K.fill(K.step.label || 'Payment'));
      K.data.paid = true;
    }
    K.rt.paying = true;
    K.say(K.step.lines || [], { done: () => { K.data.done = true; } });
    return true;
  }
  T('pay', {
    text: (s, api) => `Pay $${s.amount.toLocaleString()} ${s.who ? 'to ' + api.fill(who(s.who)) : 'at ' + label(s.at, api)}`,
    target: K => (K.step.who ? { who: K.step.who } : K.where(K.step.at)),
    wants: (K, id) => id === K.step.who,
    talk(K, id) { if (id !== K.step.who || K.rt.paying) return false; return tryPay(K); },
    press(K) { if (K.step.who || K.rt.paying || !K.isAt(K.step.at, 80)) return false; return tryPay(K); },
    update: K => K.data.done === true,
    status: K => `$${Math.min(NPCs.money, K.step.amount).toLocaleString()} / $${K.step.amount.toLocaleString()}`,
  });

  const countOf = id => (CarModels.byId[id] ? Cars.cars.filter(c => c.owned && c.model.id === id).length : id === 'knuckles' ? (NPCs.might > 1 ? 1 : 0) : (Inventory.items[id] || 0));
  const sellerOf = id => (CarModels.byId[id] ? (CarModels.byId[id].bike ? 'ebikes' : 'dealership') : Guns.SPECS[id] ? 'gunstore' : 'store');
  T('buy', {
    init: () => ({ got: 0, last: null }),
    text: s => `Buy ${(s.count || 1) > 1 ? s.count + ' × ' : ''}${CarModels.byId[s.item] ? 'a ' + CarModels.byId[s.item].title : ((Shop.itemById(s.item) || {}).name || s.item)}`,
    enter(K) { if (K.data.last === null) K.data.last = countOf(K.step.item); },
    target: K => K.where({ shop: sellerOf(K.step.item), inside: true, floor: CarModels.byId[K.step.item] ? 0 : ((Shop.itemById(K.step.item) || {}).floor || 0) }),
    update(K) {
      const now = countOf(K.step.item);
      if (now > K.data.last && K.me.inShop === sellerOf(K.step.item)) K.data.got += now - K.data.last;   // bought, not picked up off the street
      K.data.last = now;
      return K.data.got >= (K.step.count || 1);
    },
    status: K => ((K.step.count || 1) > 1 ? `${K.data.got}/${K.step.count}` : ''),
  });

  // ---------------------------------------------------------------- carrying things about
  // from / to: a place, or { who: 'nana' }. auto: walk into it instead of pressing E.
  const isWho = spec => spec && typeof spec === 'object' && spec.who;
  T('deliver', {
    staged: true,
    init: () => ({ stage: 0, left: null }),
    text: (s, api, d) => (!d || d.stage === 0 ? `Pick up ${s.item} ${isWho(s.from) ? 'from ' + api.fill(who(s.from.who)) : 'at ' + label(s.from, api)}` : `Bring ${s.item} to ${isWho(s.to) ? api.fill(who(s.to.who)) : label(s.to, api)}`),
    target: K => (K.data.stage === 0 ? K.where(K.step.from) : K.where(K.step.to)),
    wants: (K, id) => (K.data.stage === 0 ? isWho(K.step.from) && K.step.from.who === id : isWho(K.step.to) && K.step.to.who === id),
    talk(K, id) {
      const spot = K.data.stage === 0 ? K.step.from : K.step.to;
      if (!isWho(spot) || spot.who !== id || K.rt.busy) return false;
      advanceDelivery(K);
      return true;
    },
    press(K) {
      const spot = K.data.stage === 0 ? K.step.from : K.step.to;
      if (isWho(spot) || K.rt.busy || !K.isAt(spot, 80)) return false;
      advanceDelivery(K);
      return true;
    },
    update(K, dt) {
      const spot = K.data.stage === 0 ? K.step.from : K.step.to;
      if (K.step.auto && !isWho(spot) && !K.rt.busy && K.isAt(spot, 70)) advanceDelivery(K);
      if (K.data.stage === 1) {
        if (K.data.left !== null) { K.data.left -= dt; if (K.data.left <= 0) return 'fail ' + (K.step.lateText || 'Too late!'); }
        if (K.step.fragile) {
          const car = Cars.driving;
          if (car) { if (K.rt.hp !== undefined && K.rt.car === car && K.rt.hp - car.hp > 6) return 'fail ' + K.fill(K.step.brokeText || `You broke the ${K.step.item}!`); K.rt.hp = car.hp; K.rt.car = car; }
          else K.rt.car = null;
          if (NPCs.sinceHit < 0.05) return 'fail ' + K.fill(K.step.brokeText || `You dropped the ${K.step.item}!`);
        }
      }
      return K.data.stage === 2;
    },
    status: K => (K.data.stage === 1 && K.data.left !== null ? '⏱ ' + clock(K.data.left) : K.data.stage === 1 ? '📦' : ''),
    draw(K, g, layer, room) {
      if (K.data.stage !== 1 || !K.me || !K.sameRoom(room, K.roomOf(K.me)) || Cars.driving) return;
      StoryArt.icon(g, K.step.icon || '📦', K.me.x, K.me.y - 84, 18);
    },
  });
  function advanceDelivery(K) {
    const lines = K.data.stage === 0 ? K.step.pickup : K.step.dropoff;
    K.rt.busy = true;
    const go = () => {
      K.rt.busy = false;
      K.data.stage++;
      if (K.data.stage === 1) {
        if (K.step.limit) K.data.left = K.step.limit * K.diff.time;
        K.toast(`Picked up ${K.step.item}`);
        K.rt.hp = undefined;
      }
    };
    if (lines && lines.length) K.say(lines, { done: go }); else go();
  }

  // Several stops, in any order: { at | who, lines }.
  T('rounds', {
    init: () => ({ done: [] }),
    text: (s) => s.text || `Deliver ${s.item || 'them'} to ${s.stops.length} places`,
    target(K) {
      const open = K.step.stops.map((s, i) => [s, i]).filter(([, i]) => !K.data.done.includes(i));
      return nearest(K, open.map(([s]) => s.who ? { who: s.who } : s.at));
    },
    wants: (K, id) => K.step.stops.some((s, i) => s.who === id && !K.data.done.includes(i)),
    talk(K, id) {
      const i = K.step.stops.findIndex((s, n) => s.who === id && !K.data.done.includes(n));
      if (i < 0 || K.rt.busy) return false;
      stopAt(K, i);
      return true;
    },
    press(K) {
      if (K.rt.busy) return false;
      const i = K.step.stops.findIndex((s, n) => !s.who && !K.data.done.includes(n) && K.isAt(s.at, 70));
      if (i < 0) return false;
      stopAt(K, i);
      return true;
    },
    update(K) {
      if (K.step.auto && !K.rt.busy) {
        const i = K.step.stops.findIndex((s, n) => !s.who && !K.data.done.includes(n) && K.isAt(s.at, 60));
        if (i >= 0) stopAt(K, i);
      }
      return K.data.done.length >= (K.step.need || K.step.stops.length) && !K.rt.busy;
    },
    status: K => `${K.data.done.length}/${K.step.need || K.step.stops.length}`,
    draw(K, g, layer, room) {
      K.step.stops.forEach((s, i) => {
        if (s.who || K.data.done.includes(i)) return;
        const w = K.where(s.at);
        if (!w || !K.sameRoom(room, w.room)) return;
        StoryArt.icon(g, K.step.icon || '📦', w.x, floorAt(K, w) - 34 + Math.sin(performance.now() / 220 + i) * 3, 22);
      });
    },
  });
  function stopAt(K, i) {
    const s = K.step.stops[i];
    K.rt.busy = true;
    const done = () => { K.rt.busy = false; K.data.done.push(i); Sound.play('coin'); };
    if (s.lines && s.lines.length) K.say(s.lines, { done }); else done();
  }

  // ---------------------------------------------------------------- finding and catching
  T('collect', {
    init: () => ({ got: [] }),
    text: s => s.text || `Find ${s.need || s.items.length} ${s.name || 'things'}`,
    target(K) { return nearest(K, K.step.items.filter((_, i) => !K.data.got.includes(i)).map(it => (it.at !== undefined ? it.at : it))); },
    update(K) {
      K.step.items.forEach((it, i) => {
        if (K.data.got.includes(i) || K.plane) return;
        const w = K.where(it.at !== undefined ? it.at : it);
        if (!w || !K.sameRoom(K.roomOf(K.me), w.room)) return;
        if (Math.abs(World.dx(K.me.x, w.x)) < 36) {
          K.data.got.push(i);
          Sound.play('coin');
          K.toast(`${K.step.icon || '★'} ${K.fill(K.step.name || 'Found')} ${K.data.got.length}/${K.step.need || K.step.items.length}${it.note ? ': ' + K.fill(it.note) : ''}`);
          if (it.lines) K.say(it.lines);
        }
      });
      return K.data.got.length >= (K.step.need || K.step.items.length);
    },
    status: K => `${K.data.got.length}/${K.step.need || K.step.items.length}`,
    draw(K, g, layer, room) {
      const t = performance.now() / 1000;
      K.step.items.forEach((it, i) => {
        if (K.data.got.includes(i)) return;
        const w = K.where(it.at !== undefined ? it.at : it);
        if (!w || !K.sameRoom(room, w.room)) return;
        StoryArt.sparkle(g, w.x, floorAt(K, w) - 26 + Math.sin(t * 3 + i) * 4, K.step.icon || '★', t + i);
      });
    },
  });

  // Catch animals that run away from you: walk into them. area: [x0, x1] (or at + span).
  T('catch', {
    init: () => ({ caught: 0 }),
    text: s => s.text || `Catch ${s.count} ${s.name || 'chickens'}`,
    enter(K) {
      const [x0, x1] = areaOf(K);
      K.rt.critters = [];
      for (let i = K.data.caught; i < K.step.count; i++) K.rt.critters.push({ x: rand(x0 + 40, x1 - 40), y: 0, dir: Math.random() < 0.5 ? -1 : 1, vx: 0, t: Math.random() * 5, think: 0, color: (K.step.colors || ['#ffffff', '#f5d0a0', '#c8a27a'])[i % 3] });
    },
    target(K) {
      if (!K.rt.critters || !K.rt.critters.length) return null;
      const c = K.rt.critters.slice().sort((a, b) => Math.abs(a.x - K.me.x) - Math.abs(b.x - K.me.x))[0];
      return { x: c.x, room: null, label: K.step.name || 'chickens' };
    },
    update(K, dt) {
      const [x0, x1] = areaOf(K);
      const me = K.me, onFoot = !Cars.driving && !K.plane && !me.inShop && !me.inHome;
      for (const c of K.rt.critters) {
        c.t += dt;
        const dx = World.dx(me.x, c.x), close = onFoot && Math.abs(dx) < 230;
        c.think -= dt;
        if (close) {
          const speed = (K.step.speed || 205) * (Math.abs(dx) < 90 ? 1.1 : 0.9);
          if (c.think <= 0) { c.dir = Math.sign(dx) || 1; c.think = rand(0.5, 1.4); if (Math.random() < (K.step.juke ?? 0.22) && Math.abs(dx) < 120) c.dir *= -1; }
          c.vx = c.dir * speed;
        } else {
          if (c.think <= 0) { c.dir = Math.random() < 0.5 ? -1 : 1; c.vx = Math.random() < 0.5 ? 0 : c.dir * 40; c.think = rand(1, 3); }
        }
        c.x += c.vx * dt;
        if (c.x < x0) { c.x = x0; c.dir = 1; c.vx = Math.abs(c.vx); }
        if (c.x > x1) { c.x = x1; c.dir = -1; c.vx = -Math.abs(c.vx); }
        c.y = World.groundY(c.x) - (Math.abs(c.vx) > 60 ? Math.abs(Math.sin(c.t * 14)) * 6 : 0);
        if (onFoot && Math.abs(World.dx(me.x, c.x)) < 24 && Math.abs(me.y - c.y) < 50) c.caught = true;
      }
      const got = K.rt.critters.filter(c => c.caught);
      if (got.length) {
        K.data.caught += got.length;
        for (const c of got) { Crash.smoke(c.x, c.y - 10, 8); Sound.play('coin'); }
        K.rt.critters = K.rt.critters.filter(c => !c.caught);
        K.toast(`Caught! ${K.data.caught}/${K.step.count}`);
      }
      return K.data.caught >= K.step.count;
    },
    status: K => `${K.data.caught}/${K.step.count}`,
    draw(K, g, layer) { if (layer === 'street' && K.rt.critters) for (const c of K.rt.critters) StoryArt.chicken(g, c); },
  });
  function areaOf(K) {
    if (K.step.area) return K.step.area;
    const x = xOf(K, K.step.at) || 0, span = K.step.span || 500;
    return [x - span, x + span];
  }

  // Look in several places for one thing (E at each). answer: an index, or 'random'.
  T('search', {
    init: s => ({ checked: [], answer: s.answer === 'random' ? Math.floor(Math.random() * s.spots.length) : (s.answer ?? s.spots.length - 1) }),
    text: s => s.text || `Search for ${s.item || 'it'}`,
    target: K => nearest(K, K.step.spots.filter((_, i) => !K.data.checked.includes(i)).map(s => s.at)),
    press(K) {
      if (K.rt.busy) return false;
      const i = K.step.spots.findIndex((s, n) => !K.data.checked.includes(n) && K.isAt(s.at, 60));
      if (i < 0) return false;
      K.data.checked.push(i);
      K.rt.busy = true;
      const spot = K.step.spots[i];
      if (i === K.data.answer) K.say(K.step.found || [['*', 'Found it!']], { done: () => { K.data.done = true; } });
      else K.say(spot.empty || [['*', (K.step.empty || ['Nothing here.', 'Not here either.', 'Just dust.', 'Nope.'])[K.data.checked.length % 4]]], { done: () => { K.rt.busy = false; } });
      return true;
    },
    update: K => K.data.done === true || (K.data.checked.includes(K.data.answer) && !K.rt.busy),   // (found it, then left before the lines finished)
    status: K => `${K.data.checked.length}/${K.step.spots.length} searched`,
    draw(K, g, layer, room) {
      K.step.spots.forEach((s, i) => {
        if (K.data.checked.includes(i)) return;
        const w = K.where(s.at);
        if (!w || !K.sameRoom(room, w.room)) return;
        const y = floorAt(K, w);
        StoryArt.icon(g, '🔍', w.x, y - 40 + Math.sin(performance.now() / 250 + i) * 3, 20);
        if (K.isAt(s.at, 60)) StoryArt.bubble(g, w.x, y - 64, 'E: ' + (s.verb || 'search'));
      });
    },
  });

  // Hold X at each spot until it is done: defuse, put out, fix, paint. time: for all of them.
  T('hold', {
    init: (s, api) => ({ done: [], left: s.limit ? s.limit * api.diff.time : null }),
    text: s => s.text || `${s.verb || 'Fix'} ${s.spots.length} ${s.name || 'things'} (hold X)`,
    target: K => nearest(K, K.step.spots.filter((_, i) => !K.data.done.includes(i)).map(s => s.at || s)),
    holding: K => !Cars.driving && K.step.spots.some((s, i) => !K.data.done.includes(i) && K.isAt(s.at || s, 50)),
    use: K => !Cars.driving && K.step.spots.some((s, i) => !K.data.done.includes(i) && K.isAt(s.at || s, 50)),
    update(K, dt) {
      if (K.data.left !== null) { K.data.left -= dt; if (K.data.left <= 0) return 'fail ' + (K.step.lateText || 'Out of time'); }
      K.rt.progress = K.rt.progress || {};
      K.step.spots.forEach((s, i) => {
        if (K.data.done.includes(i)) return;
        const here = K.isAt(s.at || s, 50) && !Cars.driving;
        let p = K.rt.progress[i] || 0;
        if (here && K.keys.useHeld) p += dt / (K.step.hold || 2);
        else p = Math.max(0, p - dt * 0.5);
        K.rt.progress[i] = p;
        if (p >= 1) { K.data.done.push(i); Sound.play('done'); K.toast(`${K.step.doneIcon || '✓'} ${K.data.done.length}/${K.step.spots.length}`); }
      });
      return K.data.done.length >= K.step.spots.length;
    },
    status: K => `${K.data.done.length}/${K.step.spots.length}${K.data.left !== null ? ' · ⏱ ' + clock(K.data.left) : ''}`,
    draw(K, g, layer, room) {
      K.step.spots.forEach((s, i) => {
        const w = K.where(s.at || s);
        if (!w || !K.sameRoom(room, w.room)) return;
        const y = floorAt(K, w);
        if (K.data.done.includes(i)) { StoryArt.icon(g, K.step.doneIcon || '✅', w.x, y - 30, 18); return; }
        StoryArt.icon(g, K.step.icon || '🔧', w.x, y - 32 + Math.sin(performance.now() / 160 + i) * 2, 26);
        const p = (K.rt.progress || {})[i] || 0;
        if (p > 0) StoryArt.bar(g, w.x, y - 62, 50, p, '#facc15');
        else if (K.isAt(s.at || s, 50)) StoryArt.bubble(g, w.x, y - 62, 'Hold X: ' + (K.step.verb || 'fix'));
      });
    },
  });

  T('snap', {
    text: s => `Photograph ${s.subject || 'it'} (press E)`,
    target: K => K.where(K.step.at),
    press(K) {
      if (K.data.done || !K.isAt(K.step.at, K.step.radius || 110)) return false;
      K.flash();
      Sound.play('click');
      K.toast('📷 Photo taken');
      K.data.done = true;
      if (K.step.lines) { K.data.done = false; K.say(K.step.lines, { done: () => { K.data.done = true; } }); }
      return true;
    },
    update: K => K.data.done === true,
    draw(K, g, layer, room) {
      const w = K.where(K.step.at);
      if (!w || !K.sameRoom(room, w.room)) return;
      if (K.isAt(K.step.at, K.step.radius || 110)) StoryArt.bubble(g, K.me.x, K.me.y - 96, 'E: 📷');
    },
  });

  // ---------------------------------------------------------------- trouble
  // enemies: [{ kind, name, hp, power, hat, color, acc, size, cash }], or waves: [[...], [...]].
  T('fight', {
    init: () => ({ wave: 0, spawned: false }),
    text: s => s.text || 'Win the fight',
    enter(K) {
      K.rt.tag = K.newTag();
      K.data.spawned = false;   // after loading, the wave you were on comes back (the waves you beat stay beaten)
    },
    target(K) {
      if (K.data.spawned) {
        const foes = K.foesOf(K.rt.tag).filter(n => n.mood !== 'out').sort((a, b) => Math.abs(a.body.x - K.me.x) - Math.abs(b.body.x - K.me.x));
        if (foes.length) return { x: foes[0].body.x, room: K.roomOf(foes[0].body), label: foes[0].storyName };
      }
      return K.where(K.step.at);
    },
    update(K) {
      const waves = K.step.waves || [K.step.enemies || []];
      const at = K.where(K.step.at);
      if (!at) return true;
      if (!K.data.spawned) {
        if (!K.sameRoom(K.roomOf(K.me), at.room) || Math.abs(World.dx(K.subjectX(), at.x)) > (K.step.trigger || 650)) return false;
        const list = (waves[K.data.wave] || []).slice();
        // More of them as the story goes on (chapter 4+: one extra grunt a wave, chapter 12+: two).
        const n = K.story && K.story.ch + 1, extra = K.step.noExtra || !n ? 0 : n >= 12 && n <= 23 ? 2 : n >= 4 && n <= 23 ? 1 : 0;
        const like = list.find(s => !s.boss && (s.hp || 100) < 250) || { name: 'Grey Coat', hat: '#4b5563' };
        for (let e = 0; e < extra; e++) list.push({ kind: e % 2 ? 'civilian' : 'tough', name: like.name || 'Grey Coat', hat: like.hat === undefined ? '#4b5563' : like.hat, color: like.color, hp: Math.min(like.hp || 90, 60 + n * 2), power: 8, cash: 15 });
        list.forEach((spec, i) => {
          const side = i % 2 ? 1 : -1, x = at.x + side * (110 + Math.floor(i / 2) * 60) * (at.room ? 0.6 : 1) + (K.step.offset || 0);
          K.foe({ ...spec, room: at.room ? K.step.at : null }, x, K.rt.tag);
        });
        K.data.spawned = true;
        const shout = (K.step.shouts || [])[K.data.wave];
        if (shout) K.say(shout, { radio: true, shout: true });
        return false;
      }
      if (K.foesLeft(K.rt.tag) === 0) {
        K.data.wave++;
        K.data.spawned = false;
        K.stat('fights');
        if (K.data.wave >= waves.length) return true;
        K.toast('Here come more!');
        return false;
      }
      // Running off no longer resets the fight: they stay where they are (and come at you again when you're back).
      return false;
    },
    leave(K) { K.clearFoes(K.rt.tag); },
    status(K) {
      const waves = K.step.waves || [K.step.enemies || []];
      return K.data.spawned ? `${K.foesLeft(K.rt.tag)} left${waves.length > 1 ? ` · wave ${K.data.wave + 1}/${waves.length}` : ''}` : '';
    },
  });

  // Chase someone and catch them. target: { name, car: modelId, color } (no car: on foot).
  // path: x positions they run along. then: enemies to fight once caught (optional).
  T('chase', {
    staged: true,
    init: () => ({ stage: 0, i: 0 }),
    text: (s, api, d) => (d && d.stage === 2 ? s.fightText || 'Beat them' : s.text || `Catch ${s.target && s.target.name || 'them'}`),
    enter(K) {
      K.rt.tag = K.newTag();
      K.rt.lost = 0;
      K.data.stage = 0;   // a chase always starts again from the beginning
      K.data.i = 0;
    },
    target(K) {
      if (K.data.stage === 2) { const f = K.foesOf(K.rt.tag).find(n => n.mood !== 'out'); return f ? { x: f.body.x, room: null, label: f.storyName } : null; }
      const x = K.rt.car ? K.rt.car.x : K.rt.body ? K.rt.body.x : K.step.path[0];
      return { x, room: null, label: K.step.target.name || 'them' };
    },
    update(K, dt) {
      const s = K.step, path = s.path, tgt = s.target || {};
      if (K.data.stage === 2) return K.foesLeft(K.rt.tag) === 0;
      // Not started: they wait until you are close.
      if (!K.rt.car && !K.rt.body) {
        if (Math.abs(World.dx(K.subjectX(), path[0])) > (s.wake || 900)) return false;
        if (tgt.car) {
          K.rt.car = Cars.storyCar(tgt.car, path[0], { color: tgt.color || '#26262b' });
          K.rt.car.facing = Math.sign(path[1] - path[0]) || 1;
        } else {
          K.rt.body = Player.create(path[0], { color: tgt.color || '#7d7d89' });
          K.rt.body.hat = tgt.hat || '#4b5563';
          if (tgt.acc) K.rt.body.accessory = StoryArt.accessory(tgt.acc);
        }
        if (s.shout) K.say(s.shout, { radio: true, shout: true });
        K.data.stage = 1;
      }
      const x = K.rt.car ? K.rt.car.x : K.rt.body.x;
      const gap = Math.abs(World.dx(K.subjectX(), x));
      // along the path, with a little give so a slow car can still catch up
      const goal = path[Math.min(K.data.i + 1, path.length - 1)];
      const atEnd = K.data.i >= path.length - 1;
      if (!atEnd && Math.abs(World.dx(x, goal)) < 40) K.data.i++;
      const base = tgt.car ? (s.speed || 470) : (s.speed || 235);
      const give = gap > (tgt.car ? 900 : 450) ? 0.72 : gap < (tgt.car ? 220 : 90) ? 1.12 : 1;
      const dir = atEnd ? 0 : Math.sign(World.dx(x, goal));
      if (K.rt.car) {
        K.rt.car.storyVx = dir * base * give;
        if (K.rt.car.wreck || K.rt.car.burning || K.rt.car.hp < K.rt.car.model.hp * 0.45) return caught(K);
        const reach = K.rt.car.model.length / 2 + (Cars.driving ? Cars.driving.model.length / 2 + 12 : 40);
        if (gap < reach) { K.rt.close = (K.rt.close || 0) + dt; if (K.rt.close > (Cars.driving ? 1.2 : 0.4)) return caught(K); } else K.rt.close = 0;
      } else {
        const b = K.rt.body;
        Player.update(b, { move: dir, run: true }, dt);
        b.speedScale = (base * give) / 260;
        if (gap < 30 && !Cars.driving) return caught(K);
      }
      if (atEnd && gap < 160) return caught(K);
      if (gap > (s.escape || 1900)) { K.rt.lost += dt; if (K.rt.lost > 3) return 'fail ' + K.fill(s.lostText || `${tgt.name || 'They'} got away`); } else K.rt.lost = 0;
      return false;
    },
    leave(K) {
      if (K.rt.car) Cars.remove(c => c === K.rt.car);
      K.rt.car = null; K.rt.body = null;
      K.clearFoes(K.rt.tag);
    },
    status: K => (K.data.stage === 2 ? `${K.foesLeft(K.rt.tag)} left` : ''),
    draw(K, g, layer) {
      if (layer !== 'street' || !K.rt.body || K.data.stage !== 1) return;
      Player.draw(g, K.rt.body);
      StoryArt.foeTag(g, { body: K.rt.body, storyName: K.fill(K.step.target.name || 'Runner') });
    },
  });
  function caught(K) {
    const s = K.step;
    const x = K.rt.car ? K.rt.car.x : K.rt.body.x;
    if (K.rt.car) { K.rt.car.storyVx = 0; K.rt.car.driver = null; }
    K.rt.body = null;
    if (s.caught) K.say(s.caught);
    if (s.enemies && s.enemies.length) {
      s.enemies.forEach((spec, i) => K.foe(spec, x + (i % 2 ? 50 : -50) + i * 10, K.rt.tag));
      K.data.stage = 2;
      return false;
    }
    K.stat('chases');
    return true;
  }

  // Follow someone without being seen. who: a person in the story; path: where they walk.
  // near: closer than this and they notice you; see: how far they see when they turn round.
  T('tail', {
    init: () => ({ i: 0, sus: 0 }),
    text: (s, api) => s.text || `Follow ${api.fill(who(s.who))} without being seen`,
    enter(K) {
      const c = ensureScripted(K, K.step.who, K.data.x !== undefined ? K.data.x : K.step.path[0]);
      K.rt.c = c;
      K.rt.look = rand(4, 7);
      K.rt.lookFor = 0;
      K.rt.lost = 0;
    },
    target: K => (K.rt.c ? { x: K.rt.c.body.x, room: K.rt.c.room, label: K.fill(who(K.step.who)) } : null),
    update(K, dt) {
      const c = K.rt.c, s = K.step;
      if (!c) return false;
      const b = c.body;
      const path = s.path;
      const atEnd = K.data.i >= path.length - 1;
      const gap = World.dx(b.x, K.subjectX()), dist = Math.abs(gap);
      // they walk the route, and now and then stop and look behind them
      if (K.rt.lookFor > 0) {
        K.rt.lookFor -= dt;
        c.goal = null;
        b.facing = Math.sign(gap) || b.facing;
      } else if (!atEnd) {
        const goal = path[K.data.i + 1];
        c.goal = goal;
        c.run = s.speed === 'run';
        c.speed = s.speed === 'run' ? 0.9 : 1;
        if (Math.abs(World.dx(b.x, goal)) < 12) K.data.i++;
        if ((K.rt.look -= dt) <= 0) { K.rt.look = rand(4, 8); K.rt.lookFor = 1.6; }
      }
      K.data.x = b.x;
      const crouched = K.keys.crouch && !Cars.driving;
      const looking = K.rt.lookFor > 0 || dist < (s.near || 140);
      const sees = looking && dist < (K.rt.lookFor > 0 ? (s.see || 420) * (crouched ? 0.4 : 1) : (s.near || 140)) && K.sameRoom(K.roomOf(K.me), c.room);
      K.data.sus = Math.max(0, Math.min(1, K.data.sus + (sees ? dt * (dist < 200 ? 2.2 : 1.2) : -dt * 0.35)));
      if (K.data.sus >= 1) return 'fail ' + K.fill(s.spottedText || 'You were spotted!');
      if (dist > (s.far || 1100)) { K.rt.lost += dt; if (K.rt.lost > 5) return 'fail ' + K.fill(s.lostText || 'You lost them'); } else K.rt.lost = 0;
      return atEnd && Math.abs(World.dx(b.x, path[path.length - 1])) < 20 && dist < (s.far || 1100);
    },
    leave(K) { releaseScripted(K, K.step.who); },
    status: K => (K.data.sus > 0.05 ? `👁 ${Math.round(K.data.sus * 100)}%` : 'unseen'),
    draw(K, g, layer, room) {
      const c = K.rt.c;
      if (!c || !K.sameRoom(room, c.room)) return;
      if (K.rt.lookFor > 0) StoryArt.cone(g, c.body.x, c.body.y, c.body.facing, K.step.see || 420, K.data.sus);
      else if (K.data.sus > 0.05) StoryArt.cone(g, c.body.x, c.body.y, c.body.facing, 60, K.data.sus);
    },
  });

  // A person a step moves about itself (so the chapter's placements leave them alone meanwhile).
  // x: put them on the street there. Without x they stay where they are (or turn up beside you).
  function ensureScripted(K, id, x) {
    let c = K.castOf(id);
    if (!c) {
      K.placeCast(id, x !== undefined ? x : K.me.x - 50);
      c = K.castOf(id);
      if (x === undefined) { K.putIn(c.body, K.me.x - 50, K.roomOf(K.me)); c.room = K.roomOf(K.me); }
    }
    c.script = true;
    c.mode = 'idle';
    c.body.spin = 0;
    if (x !== undefined && !c.moved && (Math.abs(c.body.x - x) > 1 || c.room)) { K.putIn(c.body, x, null); c.room = null; }
    c.moved = true;
    return c;
  }
  function releaseScripted(K, id) {
    const c = K.castOf(id);
    if (!c) return;
    c.script = false;
    c.moved = false;
    c.goal = null;
    c.speed = 0;
    c.run = false;
    c.body.speedScale = 1;
  }

  // Someone walks with you to a place (and rides along if you drive). ambush: { at: x, enemies }.
  T('escort', {
    init: () => ({ ambushed: false }),
    text: (s, api) => s.text || `Take ${api.fill(who(s.who))} to ${label(s.to, api)}`,
    enter(K) {
      const c = ensureScripted(K, K.step.who);
      K.rt.c = c;
      K.rt.tag = K.newTag();
      c.noTalk = true;
      if (K.data.ambushed && !K.data.cleared) K.data.ambushed = false;   // reloaded mid-ambush: the attackers weren't saved, so they come again
      if (K.data.cx !== undefined) {   // carrying on after a reload: they are where they were
        if (K.data.riding && (Cars.driving || K.plane)) c.mode = 'hidden';
        else { K.putIn(c.body, K.data.riding ? K.me.x - 40 : K.data.cx, K.data.riding ? K.roomOf(K.me) : K.data.croom); c.room = K.data.riding ? K.roomOf(K.me) : K.data.croom; }
      }
    },
    target(K) {
      const c = K.rt.c;
      if (c && c.mode !== 'hidden' && (Math.abs(World.dx(c.body.x, K.me.x)) > 600 || !K.sameRoom(c.room, K.roomOf(K.me)))) return { x: c.body.x, room: c.room, label: K.fill(who(K.step.who)) };
      return K.where(K.step.to);
    },
    update(K, dt) {
      const c = K.rt.c, me = K.me, s = K.step;
      if (!c) return false;
      const b = c.body;
      const myRoom = K.roomOf(me);
      // riding along
      if (Cars.driving || K.plane) {
        if (c.mode !== 'hidden' && Math.abs(World.dx(b.x, K.subjectX())) < (K.plane ? 400 : 160) && K.sameRoom(c.room, null)) { c.mode = 'hidden'; K.toast(K.fill(who(s.who)) + ' hops in'); }
      } else if (c.mode === 'hidden') {
        c.mode = 'idle';
        b.spin = 0;
        K.putIn(b, me.x - me.facing * 40, myRoom);
        c.room = myRoom;
      }
      if (c.mode !== 'hidden') {
        // through doors with you (from a room they come a bit further: they saw you leave)
        if (!K.sameRoom(c.room, myRoom) && Math.abs(World.dx(b.x, me.x)) < (c.room ? 340 : 140)) { K.putIn(b, me.x - me.facing * 40, myRoom); c.room = myRoom; }
        const gap = World.dx(b.x, me.x);
        if (K.sameRoom(c.room, myRoom) && Math.abs(gap) > 60) { c.goal = me.x - Math.sign(gap) * 45; c.run = Math.abs(gap) > 220; c.speed = s.speed || 1; }
        else c.goal = null;
      }
      if (s.ambush && !K.data.ambushed && Math.abs(World.dx(me.x, s.ambush.at)) < 260) {
        K.data.ambushed = true;
        s.ambush.enemies.forEach((spec, i) => K.foe(spec, s.ambush.at + (i % 2 ? 1 : -1) * (140 + i * 30), K.rt.tag));
        if (s.ambush.lines) K.say(s.ambush.lines, { radio: true, shout: true });
      }
      if (K.data.ambushed && K.foesLeft(K.rt.tag) > 0) return false;
      if (K.data.ambushed) K.data.cleared = true;
      K.data.cx = Math.round(b.x); K.data.croom = c.room; K.data.riding = c.mode === 'hidden';
      const with_ = c.mode === 'hidden' || (K.sameRoom(c.room, myRoom) && Math.abs(World.dx(b.x, me.x)) < 160);
      return with_ && K.isAt(s.to, s.radius || 140);
    },
    leave(K) {
      const c = K.rt.c;
      if (c) { c.noTalk = false; if (c.mode === 'hidden') { c.mode = 'idle'; K.putIn(c.body, K.me.x + 40, K.roomOf(K.me)); c.room = K.roomOf(K.me); } }
      releaseScripted(K, K.step.who);
      K.clearFoes(K.rt.tag);
    },
    status(K) { return K.data.ambushed && K.foesLeft(K.rt.tag) > 0 ? `${K.foesLeft(K.rt.tag)} attackers` : ''; },
  });

  // ---------------------------------------------------------------- the police
  T('escape', {
    init: () => ({ t: 0 }),
    text: s => s.text || 'Lose the police',
    enter(K) { if (K.step.stars && Wanted.level < K.step.stars) Wanted.set(K.step.stars); },
    update(K, dt) { K.data.t += dt; return K.data.t > 1.5 && Wanted.level === 0; },
    status: () => (Wanted.level ? '★'.repeat(Wanted.level) : ''),
  });

  T('survive', {
    init: s => ({ left: s.seconds || 60 }),
    text: s => s.text || `Hold out for ${s.seconds} seconds`,
    enter(K) {
      if (K.step.stars && Wanted.level < K.step.stars) Wanted.set(K.step.stars);
      K.rt.tag = K.newTag();
      K.rt.next = 2;
    },
    update(K, dt) {
      if (K.step.foes) {
        if ((K.rt.next -= dt) <= 0 && K.foesLeft(K.rt.tag) < (K.step.foes.most || 4)) {
          K.rt.next = K.step.foes.every || 8;
          const spec = K.step.foes.list[Math.floor(Math.random() * K.step.foes.list.length)];
          K.foe(spec, K.me.x + (Math.random() < 0.5 ? -1 : 1) * rand(320, 520), K.rt.tag);
        }
      }
      if (K.step.stars && Wanted.level < K.step.stars) Wanted.set(K.step.stars);
      return (K.data.left -= dt) <= 0;
    },
    leave(K) { K.clearFoes(K.rt.tag); },
    status: K => '⏱ ' + clock(K.data.left),
  });

  T('jail', {
    quiet: true,
    text: () => 'Busted',
    enter(K) {
      if (!Prison.serving) Prison.lock(K.me, K.step.sentence || 600, K.step.life !== false);
      K.data.done = true;
    },
    update: K => K.data.done === true,
  });

  T('breakout', {
    text: () => 'Break out of Blackrock Prison',
    // Started without being locked up (the chapter picked again, an old save): in you go.
    enter(K) { if (!Prison.serving && !K.me.inPrison && !K.data.out) Prison.lock(K.me, 600, true); },
    target(K) { const c = World.prisonsIn(-50000, 80000)[0]; return c ? { x: c.x0 - 120, room: null, label: 'the front gate' } : null; },
    update: K => !NPCs.dead && !Prison.serving && !K.me.inPrison,
    // Moved on some other way (skipped, a chapter picked from the list): don't stay a prisoner.
    leave(K) { if (K.me.inPrison) Prison.release(K.me); Prison.pardon(); },
  });

  // Get past guards without being seen. guards: [{ x0, x1, see }]; to: where to get to.
  // onSpotted: 'fail' (default) or 'fight' (they all come for you, and you carry on).
  T('stealth', {
    init: () => ({ loud: false }),
    text: (s, api) => s.text || `Sneak to ${label(s.to, api)} without being seen`,
    enter(K) {
      const room = K.step.room ? K.where(K.step.room) : null;
      K.rt.room = room ? room.room : null;
      K.rt.tag = K.newTag();
      K.rt.guards = (K.step.guards || []).map((gd, i) => {
        const body = Player.create(gd.x0, { color: '#7d7d89' });
        body.hat = gd.hat || '#4b5563';
        if (K.rt.room) K.putIn(body, gd.x0 + (gd.x1 - gd.x0) * ((i * 0.37) % 1), K.rt.room);
        else body.x = gd.x0 + (gd.x1 - gd.x0) * ((i * 0.37) % 1);
        body.speedScale = 0.55;
        return { body, gd, dir: i % 2 ? -1 : 1, pause: 0, meter: 0 };
      });
      if (K.data.loud) { K.data.loud = false; }
    },
    target: K => K.where(K.step.to),
    update(K, dt) {
      const me = K.me, s = K.step;
      if (K.data.loud) {
        if (K.foesLeft(K.rt.tag) > 0) return false;
        return K.isAt(s.to, s.radius || 90);
      }
      const crouched = K.keys.crouch && !Cars.driving;
      for (const gd of K.rt.guards) {
        const b = gd.body;
        if (gd.pause > 0) { gd.pause -= dt; Player.update(b, { move: 0 }, dt); }
        else {
          Player.update(b, { move: gd.dir }, dt);
          if ((gd.dir > 0 && b.x >= gd.gd.x1) || (gd.dir < 0 && b.x <= gd.gd.x0)) { gd.dir *= -1; gd.pause = rand(1.2, 2.6); }
          else if (Math.random() < dt * 0.12) { gd.pause = rand(0.8, 1.6); gd.dir *= -1; }
        }
        const dx = World.dx(b.x, me.x), see = (gd.gd.see || 300) * (s.disguise && K.look === s.disguise ? 0.35 : 1);
        const same = K.sameRoom(K.roomOf(me), K.rt.room);
        const inFront = dx * b.facing > 0 && Math.abs(dx) < see && Math.abs(me.y - b.y) < 70;
        const hidden = crouched && Math.abs(dx) > see * 0.45;
        const seen = same && !K.plane && inFront && !hidden;
        gd.meter = Math.max(0, Math.min(1, gd.meter + (seen ? dt * (Math.abs(dx) < see * 0.5 ? 2.6 : 1.4) : -dt * 0.6)));
        if (gd.meter >= 1) {
          if (s.onSpotted === 'fight') {
            K.data.loud = true;
            for (const other of K.rt.guards) K.foe({ kind: 'tough', name: s.guardName || 'Guard', hat: other.gd.hat || '#4b5563', room: s.room || null }, other.body.x, K.rt.tag);
            K.rt.guards = [];
            K.banner('SPOTTED!', 'Fight your way through', 'bad');
            return false;
          }
          return 'fail ' + K.fill(s.spottedText || 'A guard saw you!');
        }
      }
      return K.isAt(s.to, s.radius || 90);
    },
    leave(K) { K.rt.guards = []; K.clearFoes(K.rt.tag); },
    status: K => (K.data.loud ? `${K.foesLeft(K.rt.tag)} guards` : (K.keys.crouch ? 'sneaking (S)' : 'hold S to sneak')),
    draw(K, g, layer, room) {
      if (!K.rt.guards || !K.sameRoom(room, K.rt.room)) return;
      const disguised = K.step.disguise && K.look === K.step.disguise;
      const b = K.rt.room && K.me.building;
      for (const gd of K.rt.guards) {
        let len = (gd.gd.see || 300) * (disguised ? 0.35 : 1);
        if (b) len = Math.max(10, Math.min(len, gd.body.facing > 0 ? b.x + b.half - gd.body.x : gd.body.x - (b.x - b.half)));   // not through the walls
        StoryArt.cone(g, gd.body.x, gd.body.y, gd.body.facing, len, gd.meter);
        gd.body.look.color = '#7d7d89';
        Player.draw(g, gd.body);
      }
    },
  });

  // ---------------------------------------------------------------- races
  // start: where it begins; checkpoints: x positions in order; time: seconds; by: 'car' | 'bike' | 'foot' | null.
  // rival: { car, color, name, time } races you along the same route.
  T('race', {
    staged: true,
    init: () => ({ stage: 0, cp: 0, left: 0 }),
    text: (s, api, d) => (!d || d.stage === 0 ? s.text || `Line up at the start (${label(s.start, api)})${s.by === 'car' ? ' in a car' : s.by === 'bike' ? ' on a bike' : ''}` : s.goText || 'Race! Hit every checkpoint'),
    enter(K) { K.rt.count = 0; if (K.data.stage !== 0) { K.data.stage = 0; K.data.cp = 0; } },
    target(K) {
      if (K.data.stage === 0) return K.where(K.step.start);
      const x = K.step.checkpoints[K.data.cp];
      return { x, room: null, label: K.data.cp === K.step.checkpoints.length - 1 ? 'Finish' : `Checkpoint ${K.data.cp + 1}` };
    },
    update(K, dt) {
      const s = K.step;
      const vehicleOk = () => (s.by === 'car' ? Cars.driving && !Cars.driving.model.bike : s.by === 'bike' ? Cars.driving && Cars.driving.model.bike : s.by === 'foot' ? !Cars.driving : true);
      if (K.data.stage === 0) {
        const ready = K.isAt(s.start, 140) && vehicleOk() && (!Cars.driving || Math.abs(Cars.driving.vx) < 80);
        if (!ready) { K.rt.count = 0; return false; }
        if (!K.rt.count) { K.rt.count = 3.4; if (s.rival) spawnRival(K); }
        const before = Math.ceil(K.rt.count - 0.4);
        K.rt.count -= dt;
        const now = Math.ceil(K.rt.count - 0.4);
        if (now !== before && now > 0) { K.banner(String(now), K.fill(s.name || 'Get ready'), ''); Sound.play('blip', 520); }
        if (K.rt.count <= 0.4) {
          K.data.stage = 1;
          K.data.left = (s.limit || 60) * K.diff.time;
          K.data.cp = 0;
          K.banner('GO!', '', 'good');
          Sound.play('star');
        }
        return false;
      }
      K.data.left -= dt;
      if (K.data.left <= 0) { cleanRace(K); return 'fail Out of time'; }
      if (!vehicleOk() && s.by && s.by !== 'foot') { K.rt.off = (K.rt.off || 0) + dt; if (K.rt.off > 4) { cleanRace(K); return 'fail You left your vehicle'; } } else K.rt.off = 0;
      const cx = s.checkpoints[K.data.cp];
      if (Math.abs(World.dx(K.subjectX(), cx)) < 90) {
        K.data.cp++;
        Sound.play('coin');
        if (K.data.cp >= s.checkpoints.length) {
          if (K.rt.rival && K.rt.rivalDone) { cleanRace(K); return 'fail ' + K.fill((s.rival.name || 'Your rival') + ' won'); }
          cleanRace(K);
          K.stat('races');
          return true;
        }
      }
      if (K.rt.rival) {
        driveRival(K, dt);
        if (K.rt.rivalDone && !K.rt.toldRival) { K.rt.toldRival = true; cleanRace(K); return 'fail ' + K.fill((s.rival.name || 'Your rival') + ' won'); }
      }
      return false;
    },
    leave(K) { cleanRace(K); },
    status: K => (K.data.stage === 1 ? `⏱ ${clock(K.data.left)} · ${K.data.cp}/${K.step.checkpoints.length}` : K.rt.count ? 'Get ready…' : ''),
    draw(K, g, layer) {
      if (layer !== 'street') return;
      const s = K.step;
      if (K.data.stage === 0) { const w = K.where(s.start); if (w) StoryArt.gate(g, w.x, World.groundY(w.x), 'START', true); }
      s.checkpoints.forEach((x, i) => {
        if (K.data.stage === 1 && i < K.data.cp) return;
        StoryArt.gate(g, x, World.groundY(x), i === s.checkpoints.length - 1 ? 'FINISH' : String(i + 1), K.data.stage === 1 && i === K.data.cp);
      });
    },
  });
  function spawnRival(K) {
    const s = K.step, w = K.where(s.start);
    if (K.rt.rival || !w) return;
    const model = s.rival.car || 'mustang';
    K.rt.rival = s.by === 'foot' ? null : Cars.storyCar(model, w.x + (s.checkpoints[0] > w.x ? -1 : 1) * 70, { color: s.rival.color || '#c0392b' });
    if (K.rt.rival) K.rt.rival.lane = 'back';
    K.rt.rivalCp = 0;
    K.rt.rivalDone = false;
    let len = 0, at = w.x;
    for (const x of s.checkpoints) { len += Math.abs(x - at); at = x; }
    K.rt.rivalSpeed = len / Math.max(5, (s.rival.time || (s.limit || 60) * 0.8) * K.diff.time);
  }
  function driveRival(K, dt) {
    const car = K.rt.rival, s = K.step;
    if (!car || K.data.stage !== 1) { if (car) car.storyVx = 0; return; }
    const goal = s.checkpoints[K.rt.rivalCp];
    if (goal === undefined) { car.storyVx = 0; K.rt.rivalDone = true; return; }
    const gap = World.dx(car.x, goal);
    const ahead = World.dx(K.subjectX(), car.x) * Math.sign(gap);
    const give = ahead > 900 ? 0.8 : ahead < -400 ? 1.15 : 1;
    car.storyVx = Math.sign(gap) * K.rt.rivalSpeed * give;
    car.storyAccel = 1600;
    if (Math.abs(gap) < 60) K.rt.rivalCp++;
  }
  function cleanRace(K) { if (K.rt.rival) { const r = K.rt.rival; Cars.remove(c => c === r); K.rt.rival = null; } }

  // ---------------------------------------------------------------- flying
  // to: where to fly; altitude: how high (above the ground) you must be there; land: where to touch down.
  T('fly', {
    staged: true,
    init: () => ({ stage: 0 }),
    text: (s, api, d) => (!d || d.stage === 0 ? s.boardText || (s.planeTag === 'any' ? 'Get in a plane (hold J beside it)' : "Get in Sal's plane (hold J beside it)") : d.stage === 1 && s.to !== undefined ? s.text || `Fly to ${label(s.to, api)}${s.altitude ? ' (stay above ' + Math.round(s.altitude * 0.23) + ' ft)' : ''}` : s.landText || `Land at ${label(s.land, api)}`),
    enter(K) {
      if (K.step.planeTag !== 'any') K.lendPlane(K.step.planeSpec || {});
      if (K.step.passenger) { const c = K.castOf(K.step.passenger); if (c) { c.script = true; c.noTalk = true; } }
    },
    leave(K) {
      const c = K.step.passenger && K.castOf(K.step.passenger);
      if (c) { c.script = false; c.noTalk = false; if (c.mode === 'hidden') { c.mode = 'idle'; K.putIn(c.body, K.me.x + 40, K.roomOf(K.me)); c.room = K.roomOf(K.me); } }
    },
    target(K) {
      if (!K.plane) {
        if (K.data.stage >= 3) return null;
        const p = Planes.fleet.find(q => q.story === ((K.step.planeSpec && K.step.planeSpec.tag) || 'sal') && !q.wrecked);
        return p ? { x: p.x, room: null, label: 'the plane' } : null;
      }
      if (K.data.stage <= 1 && K.step.to !== undefined) return K.where(K.step.to);
      return K.step.land ? K.where(K.step.land) : null;
    },
    update(K) {
      const p = K.plane, s = K.step;
      if (!p) {
        if (K.data.stage === 3) return true;
        const mine = Planes.fleet.find(q => q.story === ((s.planeSpec && s.planeSpec.tag) || 'sal') && !q.wrecked);   // (an old wreck from a try before doesn't count)
        if (s.planeTag !== 'any' && !mine && K.data.stage > 0) return 'fail ' + K.fill(s.crashText || 'You wrecked the plane!');
        return false;
      }
      if (K.data.stage === 0) K.data.stage = 1;
      if (s.passenger) { const c = K.castOf(s.passenger); if (c && c.mode !== 'hidden') { c.mode = 'hidden'; K.toast(K.fill(who(s.passenger)) + ' climbs in beside you'); } }
      const height = World.groundY(p.x) - p.y;
      if (K.data.stage === 1) {
        if (s.to === undefined) K.data.stage = 2;
        else {
          const w = K.where(s.to);
          if (w && Math.abs(World.dx(p.x, w.x)) < (s.radius || 450) && height >= (s.altitude || 0)) {
            K.data.stage = 2;
            if (s.overLines) K.say(s.overLines, { radio: true });
            if (!s.land) return true;
          }
        }
      }
      if (K.data.stage === 2 && s.land) {
        const w = K.where(s.land);
        if (w && p.onGround && p.speed < 45 && Math.abs(World.dx(p.x, w.x)) < (s.landRadius || 700)) { K.data.stage = 3; return true; }
      }
      return false;
    },
    status(K) {
      if (!K.plane) return '';
      const h = Math.round((World.groundY(K.plane.x) - K.plane.y) * 0.23);
      return `${h} ft`;
    },
  });

  // Chase a plane in the air: stay close (within `near`) for `seconds` in total.
  // path: [[x, height], ...] where it flies.
  T('airchase', {
    init: () => ({ close: 0, i: 0 }),
    text: (s, api, d) => (s.text || 'Chase the jet: stay close behind it'),
    enter(K) {
      K.lendPlane(K.step.planeSpec || {});
      K.rt.lost = 0;
    },
    target(K) {
      if (!K.plane) { const p = Planes.fleet.find(q => q.story === 'sal' && !q.wrecked); return p ? { x: p.x, room: null, label: 'the plane' } : null; }
      return K.rt.jet ? { x: K.rt.jet.x, room: null, label: K.fill(K.step.name || 'the jet') } : null;
    },
    update(K, dt) {
      const s = K.step;
      if (!K.plane) { if (K.rt.jet) { removeJet(K); return 'fail You left the plane'; } return false; }
      if (!K.rt.jet) K.rt.jet = makeJet(K);
      const jet = K.rt.jet;
      const pt = s.path[Math.min(K.data.i, s.path.length - 1)];
      const gx = pt[0], gy = World.groundY(gx) - pt[1];
      const dx = gx - jet.x, dy = gy - jet.y;
      if (Math.hypot(dx, dy) < 160 && K.data.i < s.path.length - 1) K.data.i++;
      const gap = Math.hypot(K.plane.x - jet.x, K.plane.y - jet.y);
      const v = (s.speed || 640) * (gap > (s.far || 2200) * 0.6 ? 0.78 : gap < 300 ? 1.12 : 1);
      const len = Math.hypot(dx, dy) || 1;
      jet.x += (dx / len) * v * dt;
      jet.y += (dy / len) * v * dt;
      jet.facing = dx >= 0 ? 1 : -1;
      jet.pitch += ((-dy / len) * 0.5 - jet.pitch) * Math.min(1, dt * 2);
      if (gap < (s.near || 700)) K.data.close += dt;
      if (gap > (s.far || 2200)) { K.rt.lost += dt; if (K.rt.lost > 6) { removeJet(K); return 'fail ' + K.fill(s.lostText || 'He got away'); } } else K.rt.lost = 0;
      if (K.data.close >= (s.seconds || 30)) { K.rt.ending = true; return true; }
      return false;
    },
    leave(K) {
      const jet = K.rt.jet;
      if (jet && K.rt.ending) {
        jet.phase = 'story';
        jet.falling = true;
        // it goes down in the canyon, trailing smoke
        const fall = setInterval(() => {
          if (!jet || jet.done || !Story.active) { clearInterval(fall); return; }
          jet.x += jet.facing * 6; jet.y += 7; jet.pitch = -0.35;
          Crash.smoke(jet.x - jet.facing * 30, jet.y, 14);
          if (jet.y >= World.groundY(jet.x) - 10) { Crash.boom(jet.x, World.groundY(jet.x) - 20, 0.8); jet.done = true; clearInterval(fall); }
        }, 33);
      } else removeJet(K);
    },
    status: K => (K.plane ? `close: ${Math.min(K.step.seconds || 30, Math.round(K.data.close))}/${K.step.seconds || 30}s` : ''),
  });
  function makeJet(K) {
    const s = K.step;
    const temp = Planes.spawnAt(s.model ?? 7, -9e5);
    const i = Planes.fleet.indexOf(temp);
    if (i >= 0) Planes.fleet.splice(i, 1);
    const start = s.path[Math.min(K.data.i || 0, s.path.length - 1)];   // after loading a save, from where the chase had got to
    const jet = { ...temp, phase: 'story', x: start[0], y: World.groundY(start[0]) - start[1], facing: 1, speed: 0, pitch: 0, gear: false, alpha: 1, t: 0, done: false };
    Planes.flights.push(jet);
    return jet;
  }
  function removeJet(K) { if (K.rt.jet) { K.rt.jet.done = true; K.rt.jet = null; } }

  // ---------------------------------------------------------------- June's Diner
  // Orders come in at the tables; cook or pour what they want at the counter (X), then take it over (X).
  const DISH = { pancakes: { icon: '🥞', at: 'grill', name: 'Thunder Pancakes' }, eggs: { icon: '🍳', at: 'stove', name: 'eggs' }, coffee: { icon: '☕', at: 'coffee', name: 'coffee' }, pie: { icon: '🥧', at: 'pie', name: 'pie' } };
  const STATION_NAME = { grill: 'the grill', stove: 'the stove', coffee: 'the coffee pot', pie: 'the pie case' };
  const dinerRoom = K => { const w = K.where('diner'); return w && K.sameRoom(K.roomOf(K.me), w.room) ? K.me.building : null; };
  T('diner', {
    init: () => ({ served: 0, missed: 0 }),
    text: s => s.text || `Work the counter at June's Diner: serve ${s.orders} orders`,
    enter(K) { K.rt.orders = []; K.rt.next = 1.5; K.rt.hands = []; K.rt.pop = []; },
    target(K) {
      const b = dinerRoom(K);
      if (!b) return K.where('diner');
      const need = neededDish(K);
      if (need) return { x: b.x + StoryArt.DINER[DISH[need].at], room: K.roomOf(K.me), label: STATION_NAME[DISH[need].at] };
      const ready = K.rt.orders.find(o => o.items.every(it => K.rt.hands.includes(it)));
      if (ready) return { x: b.x + StoryArt.DINER.tables[ready.table], room: K.roomOf(K.me), label: `table ${ready.table + 1}` };
      return null;
    },
    use(K) {
      const b = dinerRoom(K);
      if (!b) return false;
      const from = World.dx(b.x, K.me.x);
      for (const [key, dish] of Object.entries(DISH)) {
        if (!(K.step.menu || ['pancakes', 'coffee']).includes(key)) continue;
        if (Math.abs(from - StoryArt.DINER[dish.at]) < 26) {
          if (K.rt.hands.length >= 3) K.rt.hands.shift();
          K.rt.hands.push(key);
          K.rt.pop.push({ text: dish.icon, x: K.me.x, y: K.me.y - 80, t: 0 });
          Sound.play('click');
          return true;
        }
      }
      for (const [i, tx] of StoryArt.DINER.tables.entries()) {
        if (Math.abs(from - tx) > 34) continue;
        const o = K.rt.orders.find(q => q.table === i);
        if (!o) return true;
        if (o.items.every(it => K.rt.hands.includes(it))) {
          for (const it of o.items) K.rt.hands.splice(K.rt.hands.indexOf(it), 1);
          K.rt.orders = K.rt.orders.filter(q => q !== o);
          K.data.served++;
          const tip = Math.round(4 + 10 * (o.left / o.patience));
          Phone.earn(tip, 'June\'s Diner: tips');
          K.rt.pop.push({ text: '+$' + tip, x: b.x + tx, y: K.me.y - 90, t: 0, color: '#2f9e44' });
          Sound.play('coin');
        } else {
          K.rt.pop.push({ text: 'Not that!', x: b.x + tx, y: K.me.y - 90, t: 0, color: '#b91c1c' });
        }
        return true;
      }
      if (Math.abs(from + (b.half - 22)) < 26 && K.rt.hands.length) { K.rt.hands = []; K.rt.pop.push({ text: '🗑', x: K.me.x, y: K.me.y - 80, t: 0 }); return true; }
      return false;
    },
    update(K, dt) {
      for (const p of K.rt.pop) p.t += dt;
      K.rt.pop = K.rt.pop.filter(p => p.t < 1.1);
      if (!dinerRoom(K)) return false;
      const s = K.step, menu = s.menu || ['pancakes', 'coffee'];
      const total = s.orders || 6, open = s.open || 2;
      K.rt.next -= dt;
      const pending = K.data.served + K.rt.orders.length;
      if (K.rt.next <= 0 && K.rt.orders.length < open && pending < total) {
        const free = [0, 1, 2].filter(t => !K.rt.orders.some(o => o.table === t));
        if (free.length) {
          const table = free[Math.floor(Math.random() * free.length)];
          const n = 1 + Math.floor(Math.random() * Math.min(s.most || 2, menu.length));
          const items = [];
          while (items.length < n) { const d = menu[Math.floor(Math.random() * menu.length)]; if (!items.includes(d) || menu.length < n) items.push(d); }
          const patience = (s.patience || 40) * K.diff.time;
          K.rt.orders.push({ table, items, patience, left: patience, hat: ['#c0392b', '#2c6fbb', '#2e8b57', '#8e44ad', null][Math.floor(Math.random() * 5)] });
          K.rt.next = rand(s.gap ? s.gap * 0.7 : 3, s.gap ? s.gap * 1.3 : 7);
        }
      }
      for (const o of K.rt.orders) o.left -= dt;
      const gone = K.rt.orders.filter(o => o.left <= 0);
      if (gone.length) {
        K.data.missed += gone.length;
        K.rt.orders = K.rt.orders.filter(o => o.left > 0);
        const b = dinerRoom(K);
        for (const o of gone) K.rt.pop.push({ text: 'Hmph!', x: b.x + StoryArt.DINER.tables[o.table], y: K.me.y - 90, t: 0, color: '#b91c1c' });
        if (s.maxMissed && K.data.missed >= s.maxMissed) return 'fail ' + K.fill(s.missText || 'Too many customers walked out');
      }
      return K.data.served >= total;
    },
    status: K => `${K.data.served}/${K.step.orders || 6} served${K.data.missed ? ' · ' + K.data.missed + ' left' : ''}`,
    draw(K, g, layer) {
      if (layer !== 'room') return;
      const b = dinerRoom(K);
      if (!b) return;
      const y = K.me.floorY, t = performance.now() / 1000;
      const menu = K.step.menu || ['pancakes', 'coffee'];
      if (!K.rt.orders) return;   // (the lines before the rush are still playing)
      const need = new Set(K.rt.orders.flatMap(o => o.items).filter(it => !K.rt.hands.includes(it)));
      for (const [key, dish] of Object.entries(DISH)) {
        if (!menu.includes(key)) continue;
        const x = b.x + StoryArt.DINER[dish.at];
        if (need.has(key)) { g.fillStyle = `rgba(250, 204, 21, ${0.2 + 0.14 * Math.sin(t * 7)})`; g.fillRect(x - 26, y - 96, 52, 96); }
        StoryArt.icon(g, dish.icon, x, y - 84, 16);
      }
      StoryArt.icon(g, '🗑', b.x - b.half + 22, y - 16, 16);
      for (const o of K.rt.orders) {
        const x = b.x + StoryArt.DINER.tables[o.table];
        // a customer in the booth
        g.save();
        g.strokeStyle = '#7d7d89'; g.lineWidth = 3; g.lineCap = 'round';
        g.beginPath(); g.moveTo(x - 18, y - 24); g.lineTo(x - 18, y - 46); g.stroke();
        g.beginPath(); g.arc(x - 18, y - 54, 7, 0, Math.PI * 2); g.stroke();
        if (o.hat) { g.fillStyle = o.hat; g.beginPath(); g.arc(x - 18, y - 55, 8, Math.PI, 0); g.fill(); }
        g.restore();
        StoryArt.bubble(g, x, y - 66, o.items.map(it => DISH[it].icon).join(''));
        StoryArt.bar(g, x, y - 104, 44, o.left / o.patience, o.left / o.patience < 0.3 ? '#ef4444' : '#22c55e');
      }
      if (K.rt.hands.length) StoryArt.icon(g, K.rt.hands.map(it => DISH[it].icon).join(''), K.me.x, K.me.y - 84, 16);
      for (const p of K.rt.pop) {
        g.save(); g.globalAlpha = 1 - p.t / 1.1; g.font = 'bold 15px sans-serif'; g.textAlign = 'center'; g.fillStyle = p.color || '#15151a';
        g.fillText(p.text, p.x, p.y - p.t * 30); g.restore();
      }
    },
  });
  function neededDish(K) {
    for (const o of K.rt.orders.slice().sort((a, b) => a.left - b.left)) {
      for (const it of o.items) if (!K.rt.hands.includes(it)) return it;
    }
    return null;
  }
})();
