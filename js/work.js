// Jobs. Stick Jobs (on the phone) is where you apply; this is where you work. Each job has a real
// building on the street. Walk in, and your shift starts by itself: do the tasks that light up around
// the room. Finish them for your pay, and for a tip if you miss none. Arrows point you there.
const Work = (() => {
  const LENGTH = 8;                 // tasks in a shift
  const TASK_TIME = 11;             // seconds to walk over and do each one
  const BREAK_MS = 20000;
  const REACH = 40;
  const RANKS = ['', 'Senior ', 'Lead ', 'Head '];

  // The places. `store` already exists (the convenience store); the rest are built just for work.
  const PLACES = {
    store:       { name: 'Convenience store', icon: '🛒' },
    burgerjoint: { name: 'Stick Burger Co', icon: '🍔', sign: 'STICK BURGER CO', wall: '#fde7b0' },
    pizzeria:    { name: 'Slice Slice Baby', icon: '🍕', sign: 'SLICE SLICE BABY', wall: '#f4ead0' },
    garage:      { name: 'Stick Garage', icon: '🔧', sign: 'STICK GARAGE', wall: '#d6dae0' },
    secoffice:   { name: 'Stick Shield Security', icon: '🛡️', sign: 'STICK SHIELD SECURITY', wall: '#dfe5ee' },
    eatsdepot:   { name: 'Stick Eats Depot', icon: '🛵', sign: 'STICK EATS DEPOT', wall: '#ffe9d2' },
    musichall:   { name: 'Stick Stage', icon: '🎸', sign: 'STICK STAGE', wall: '#3f3454' },
  };
  // Where the boss stands, from the middle of the room: talk to them to get the job.
  const bossAt = job => (job.place === 'store' ? -110 : 225);
  const isPlace = type => Boolean(PLACES[type] && PLACES[type].sign);   // the new ones (the store is a shop already)

  // need = how many of the 2 interview answers you must get right.
  // stations: where in the room each task happens (offset from the middle) and what you do there.
  const JOBS = [
    { id: 'cashier', cat: 'Food', icon: '🛒', title: 'Cashier', co: 'Convenience store', place: 'store', pay: 60, need: 1,
      blurb: 'Ring things up, stock the shelves, mop the floor. Say "have a nice day" about four hundred times.',
      stations: [{ at: -200, verb: 'Ring it up!', prop: 'register' }, { at: 150, verb: 'Stock the shelf!', prop: 'shelf' }, { at: 235, verb: 'Mop the floor!', prop: 'mop' }],
      q: [['A customer is rude to you. You…', ['Stay polite and help them', 'Beep them aggressively', 'Hide under the till'], 0], ['The till is $2 over at closing. You…', ['Pocket it', 'Report it to the manager', 'Blame Dev'], 1]] },
    { id: 'burger', cat: 'Food', icon: '🍔', title: 'Burger Flipper', co: 'Stick Burger Co', place: 'burgerjoint', pay: 75, need: 1,
      boss: ['Big Pete', '#c0392b'], blurb: 'Fast hands wanted. Spatula supplied. Hat is mandatory.',
      stations: [{ at: -200, verb: 'Flip the burgers!', prop: 'grill' }, { at: -110, verb: 'Stack a burger!', prop: 'prep' }, { at: 160, verb: 'Drop the fries!', prop: 'fryer' }],
      q: [['The patty hits the floor. You…', ['Bin it and cook a new one', 'Serve it fast', 'Eat it'], 0], ['How long should you wash your hands?', ['One second', 'About twenty seconds', 'Hands wash themselves'], 1]] },
    { id: 'pizza', cat: 'Food', icon: '🍕', title: 'Pizza Chef', co: 'Slice Slice Baby', place: 'pizzeria', pay: 85, need: 1,
      boss: ['Tony', '#16a34a'], blurb: 'Make dough. Throw dough. Catch dough (optional).',
      stations: [{ at: -200, verb: 'Toss the dough!', prop: 'dough' }, { at: -110, verb: 'Check the oven!', prop: 'oven' }, { at: 160, verb: 'Box the pizza!', prop: 'boxes' }],
      q: [['Pineapple on pizza is…', ['A crime', 'A personal choice you serve with a smile', 'Both, honestly'], 1], ['The oven alarm goes off. You…', ['Take the pizza out', 'Turn the radio up', 'Go home'], 0]] },
    { id: 'courier', cat: 'Driving', icon: '🛵', title: 'Stick Eats Courier', co: 'Stick Eats Depot', place: 'eatsdepot', pay: 110, need: 1,
      boss: ['Dana', '#f97316'], blurb: 'Get the orders out of the depot and on to the scooters.',
      stations: [{ at: -200, verb: 'Pick up the orders!', prop: 'pickup' }, { at: -110, verb: 'Load the scooter!', prop: 'scooter' }, { at: 160, verb: 'Answer dispatch!', prop: 'dispatch' }],
      q: [['The customer is not home. You…', ['Call them', 'Eat the food', 'Throw it at the door'], 0], ['The speed limit is…', ['A suggestion', 'A rule you follow', 'Only for cars'], 1]] },
    { id: 'mechanic', cat: 'Skilled', icon: '🔧', title: 'Mechanic', co: 'Stick Garage', place: 'garage', pay: 140, need: 2,
      boss: ['Gus', '#f59e0b'], blurb: 'Fix cars, mostly the ones other sticks have crashed.',
      stations: [{ at: -200, verb: 'Fix the car!', prop: 'lift' }, { at: -110, verb: 'Change the tyre!', prop: 'tyres' }, { at: 160, verb: 'Tool cabinet', prop: 'toolbox', cabinet: true }],
      q: [['The check engine light is on. You…', ['Cover it with tape', 'Plug in the diagnostic reader', 'Add more oil'], 1], ['You loosen a wheel nut by turning it…', ['Anticlockwise', 'Clockwise', 'Sideways'], 0]] },
    { id: 'guard', cat: 'Skilled', icon: '🛡️', title: 'Security Guard', co: 'Stick Shield Security', place: 'secoffice', pay: 120, need: 1,
      boss: ['Chief Vance', '#1e3a8a'], blurb: 'Watch the cameras. Look serious. Lock up.',
      stations: [{ at: -200, verb: 'Check the cameras!', prop: 'monitors' }, { at: -110, verb: 'Lock the door!', prop: 'lockdoor' }, { at: 160, verb: 'Radio it in!', prop: 'radio' }],
      q: [['You see a fight break out. You…', ['Join in', 'Call it in and step between them if safe', 'Film it'], 1], ['A visitor has no ID. You…', ['Let them through', 'Politely refuse entry', 'Ask them to guess a number'], 1]] },
    { id: 'busker', cat: 'Entertainment', icon: '🎸', title: 'Stage Performer', co: 'Stick Stage', place: 'musichall', pay: 55, need: 0,
      boss: ['Mick', '#7c3aed'], blurb: 'No interview. Walk on stage and play. Pay depends on the crowd.',
      stations: [{ at: -200, verb: 'Strum the guitar!', prop: 'guitar' }, { at: -110, verb: 'Sing!', prop: 'mic' }, { at: 160, verb: 'Hit the drums!', prop: 'drums' }],
      q: [] },
  ];
  const byId = id => JOBS.find(j => j.id === id);
  // In Story Mode you work at the garage, with Gus and Milo. Nowhere else is hiring.
  const storyOn = () => typeof Story !== 'undefined' && Story.active;
  const allowed = job => Boolean(job) && (!storyOn() || job.id === 'mechanic');
  const jobAt = type => JOBS.find(j => j.place === type);

  // ---------------------------------------------------------------- your career
  // Your job lasts for one game only: leave to the menu and rejoin (or reload the page) and you are unemployed again.
  const fresh = () => ({ job: null, shifts: 0, cool: {}, made: 0, last: 0 });
  let career = fresh();
  Phone.store.set('jobs', undefined);   // forget anything an earlier version saved
  // A job you took in an older version (one that has since been taken off the list) counts as no job.
  const state = () => {
    const s = career;
    if (s.job && !byId(s.job)) { s.job = null; s.shifts = 0; }
    if (!s.cool) s.cool = {};
    return s;
  };
  const save = s => { career = s; };
  const rankOf = s => Math.min(3, Math.floor(s.shifts / 5));
  const payOf = (job, s = state()) => Math.round(job.pay * (1 + rankOf(s) * 0.2));
  const titleOf = (job, s = state()) => RANKS[rankOf(s)] + job.title;
  const placeOf = job => World.shops.find(s => s.type === job.place) || null;   // null on a map that has no room for it

  let shift = null;            // { job, n, hits, left, gap, task, last }
  let banner = null;           // { text, time } shown on screen after a shift
  let lastX = 0;
  const say = text => Shop.say(text);

  // ---------------------------------------------------------------- the shift
  function start(job) {
    shift = { job, n: 0, hits: 0, left: 0, gap: 1, task: -1, last: -1, held: null, need: null, verb: null };
    say('Shift started!');
  }

  function next() {
    const job = shift.job;
    let i;
    const tasks = job.stations.map((st, k) => k).filter(k => !job.stations[k].cabinet);
    do i = tasks[Math.floor(Math.random() * tasks.length)]; while (i === shift.last && tasks.length > 1);
    shift.task = shift.last = i;
    // The mechanic's jobs each need one particular tool from the cabinet.
    const variants = MECH[job.stations[i].prop];
    const pick = variants ? variants[Math.floor(Math.random() * variants.length)] : null;
    shift.verb = pick ? pick[0] : null;
    shift.need = pick ? pick[1] : null;
    shift.left = TASK_TIME + (pick ? 9 : 7) - rankOf(state()) * 0.6;   // time to walk, think and do it
    shift.span = shift.left;
  }

  function finish(early) {
    closeGame();
    const { job, hits } = shift, s = state();
    shift = null;
    if (!hits) {
      if (!early) { s.last = Date.now(); save(s); }   // still a break before the next one
      banner = { text: early ? 'You left your shift early. No tasks done, no pay.' : 'Shift over. You missed everything, so no pay.', time: 6 };
      return;
    }
    const base = payOf(job, s), earned = Math.round(base * hits / LENGTH), perfect = hits === LENGTH && !early, tip = perfect ? Math.round(base * 0.25) : 0;
    const total = earned + tip, before = rankOf(s);
    s.shifts++; s.last = Date.now(); s.made += total;
    save(s);
    Phone.earn(total, 'Stick Jobs: ' + job.title);
    const promoted = rankOf(s) > before;
    banner = { text: `${early ? 'Left early' : 'Shift over'}: ${hits}/${LENGTH} tasks · +$${total}${tip ? ' (tip $' + tip + ')' : ''}${promoted ? ' · PROMOTED to ' + titleOf(job, s) + '!' : ''}`, time: 7 };
    if (promoted) Phone.notify('jobs', 'You were promoted!', `You are now ${titleOf(job, s)}. Pay is up 20%.`);
  }

  function update(dt, player) {
    lastX = player.x;
    if (game) {
      if (game.place === undefined) game.place = player.inShop;
      if (player.inShop !== game.place || NPCs.dead) closeGame();   // walked out, or knocked out
      else {
        Input.setActive(false);   // the phone, chat or pause menu may have turned it back on behind the popup
        if (game.clock && shift) { const t = Math.ceil(Math.max(0, shift.left)) + 's left'; if (game.clock.textContent !== t) game.clock.textContent = t; }
      }
    }
    if (iv && player.inShop !== iv.job.place) endInterview();
    if (banner && (banner.time -= dt) <= 0) banner = null;
    if (!shift) {
      // Work here and be inside, and the shift starts by itself once your break is over.
      const s = state(), job = s.job && byId(s.job);
      if (job && allowed(job) && !iv && player.inShop === job.place && player.floor === 0 && s.last + BREAK_MS <= Date.now()) start(job);
      return;
    }
    if (player.inShop !== shift.job.place) { closeGame(); finish(true); return; }   // you walked out
    if (shift.gap > 0) {
      if ((shift.gap -= dt) <= 0) { if (shift.n >= LENGTH) finish(false); else next(); }
      return;
    }
    if ((shift.left -= dt) <= 0) {
      closeGame();
      shift.n++; shift.task = -1; shift.gap = 0.8;
      say('Too slow!');
    }
  }

  function reset() { closeGame(); shift = null; banner = null; endInterview(); career = fresh(); }   // a new game starts, so a new career
  Phone.on('reset', reset);
  // Dying costs you your job too.
  Phone.on('died', () => {
    closeGame();
    if (typeof Story !== 'undefined' && Story.active) return;   // in the story, your boss is more forgiving
    const had = career.job && byId(career.job);
    reset();
    if (had) Phone.notify('jobs', 'You lost your job', `You were out cold, so ${had.co} let you go.`);
  });

  // ---------------------------------------------------------------- inside the building
  // What you could do where you stand: talk to the boss about the job, or the task that is lit up.
  function stationAt(player, b) {
    const job = jobAt(b.type);
    if (!job || player.floor !== 0) return null;
    const from = World.dx(b.x, player.x);
    if (Math.abs(from - bossAt(job)) < REACH + 15 && state().job !== job.id) return allowed(job) ? { kind: 'work', role: 'boss', job } : null;
    if (shift && shift.job === job && shift.task >= 0 && Math.abs(from - job.stations[shift.task].at) < REACH) return { kind: 'work', role: 'task', job, st: job.stations[shift.task] };
    const cab = shift && shift.job === job && job.stations.find(st => st.cabinet && Math.abs(from - st.at) < REACH);
    if (cab) return { kind: 'work', role: 'cabinet', job, st: cab };
    return null;
  }

  function prompt(thing) {
    const { job } = thing, s = state();
    if (thing.role === 'cabinet') return 'Press X: open the tool cabinet' + (shift && shift.held ? ` (holding: ${shift.held})` : '');
    if (thing.role === 'task') return 'Press X: ' + (shift && shift.verb || thing.st.verb);
    if (s.job !== job.id) {
      if (s.job) return `Press X: you work at ${byId(s.job).co}`;
      const cd = (s.cool[job.id] || 0) - Date.now();
      return cd > 0 ? `Come back in ${Math.ceil(cd / 1000)}s to try again` : job.need ? `Press X: interview for ${job.title}` : `Press X: start work as ${job.title}`;
    }
    return '';
  }

  function use(player, thing) {
    const { job } = thing, s = state();
    if (thing.role === 'cabinet') { openGame(toolPicker(), null); return; }
    if (thing.role === 'task') {
      const verb = (shift.verb || thing.st.verb).replace('!', '');
      if (shift.need) {   // the mechanic: the right tool, or try again
        if (!shift.held) { say(`You need a tool for that. Get one from the cabinet (${shift.need}?)`.replace(` (${shift.need}?)`, '')); return; }
        if (shift.held !== shift.need) { shift.left = Math.max(0.5, shift.left - 3); say(`Wrong tool! A ${shift.held} won't do it.`); return; }
        taskDone(verb);
        return;
      }
      const game = GAMES[thing.st.prop];
      if (!game) { taskDone(verb); return; }
      openGame(game(), ok => { if (ok) taskDone(verb); else taskMissed(); });
      return;
    }
    if (s.job !== job.id) {
      if (s.job) { say(`You already work at ${byId(s.job).co}`); return; }
      const cd = (s.cool[job.id] || 0) - Date.now();
      if (cd > 0) { say(`They said to try again in ${Math.ceil(cd / 1000)}s`); return; }
      if (!job.need) { hire(job); return; }
      startInterview(job);
      return;
    }
  }

  // ---------------------------------------------------------------- the real work
  // Each station asks something small of you: the right tool, the right change, the right box,
  // a pattern of keys. Get it right and the task is done; get it wrong and it is missed.
  const TOOLS = [['tyre iron', '🔩'], ['air pump', '🎈'], ['brake spanner', '🔧'], ['socket set', '🧰'], ['oil drain wrench', '🛢️'], ['torque wrench', '⚙️'], ['screwdriver', '🔹'], ['wheel weights', '⚖️']];
  const MECH = {
    lift: [['Fix the brakes!', 'brake spanner'], ['Change the oil!', 'oil drain wrench'], ['Replace the battery!', 'socket set'], ['Tighten the engine mounts!', 'torque wrench'], ['Fit a new headlight!', 'screwdriver']],
    tyres: [['Change the tyre!', 'tyre iron'], ['Pump up the tyre!', 'air pump'], ['Balance the wheel!', 'wheel weights']],
  };
  const pickOne = list => list[Math.floor(Math.random() * list.length)];
  const shuffle = list => list.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(p => p[1]);
  const ARROWS = ['←', '→', '↑', '↓'];
  const arrows = n => Array.from({ length: n }, () => pickOne(ARROWS));
  const choice = (title, q, right, wrong) => { const options = shuffle([right, ...wrong]); return { kind: 'choice', title, q, options, ok: options.indexOf(right) }; };
  const money = v => '$' + v.toFixed(2);
  const GAMES = {
    register() {
      const price = Math.round((3 + Math.random() * 16) * 20) / 20, paid = price < 5 ? 5 : price < 10 ? 10 : 20, change = paid - price;
      return choice('Ring it up', `The total is ${money(price)}. They hand you ${money(paid)}. How much change?`, money(change), [money(change + 1), money(Math.max(0.05, change - 0.5))]);
    },
    shelf() {
      const [item, aisle] = pickOne([['Soda', 'Drinks'], ['Crisps', 'Snacks'], ['Bleach', 'Cleaning'], ['Milk', 'Fridge'], ['Batteries', 'Hardware'], ['Bread', 'Bakery']]);
      return choice('Stock the shelf', `Where does the ${item.toLowerCase()} go?`, aisle, shuffle(['Drinks', 'Snacks', 'Cleaning', 'Fridge', 'Hardware', 'Bakery'].filter(a => a !== aisle)).slice(0, 2));
    },
    mop: () => ({ kind: 'seq', title: 'Mop the floor', q: 'Scrub in this pattern:', keys: arrows(5) }),
    grill: () => ({ kind: 'seq', title: 'Flip the burgers', q: 'Flip them in this order:', keys: arrows(4) }),
    prep() {
      const all = ['bun', 'patty', 'cheese', 'lettuce', 'tomato', 'onion', 'pickles', 'bacon'];
      const want = ['bun', 'patty', ...shuffle(all.slice(2)).slice(0, 2), 'bun'];
      const swap = () => { const w = want.slice(); w[2] = pickOne(all.slice(2).filter(i => !want.includes(i))); return w.join(' · '); };
      const swap2 = () => { const w = want.slice(); w[3] = pickOne(all.slice(2).filter(i => !want.includes(i))); return w.join(' · '); };
      return choice('Stack a burger', 'The ticket says: ' + want.slice(2, 4).join(' and ') + '. Which stack is right?', want.join(' · '), [swap(), swap2()]);
    },
    fryer: () => choice('Drop the fries', 'Pull them out when they are...', 'golden and crisp', ['pale and floppy', 'black and smoking']),
    dough: () => ({ kind: 'seq', title: 'Toss the dough', q: 'Spin it like this:', keys: arrows(4) }),
    oven: () => choice('Check the oven', 'Which pizza is ready to come out?', 'golden crust, bubbling cheese', ['pale crust, cold cheese', 'black crust, smoke everywhere']),
    boxes() {
      const n = 10 + Math.floor(Math.random() * 89), r = String(n).split('').reverse().join('');
      return choice('Box the pizza', `The ticket says order #${n}. Which box?`, `#${n}`, [`#${r === String(n) ? n + 11 : r}`, `#${n + 3}`]);
    },
    pickup() {
      const n = 100 + Math.floor(Math.random() * 899), street = pickOne(['Maple Row', 'Old Town', 'Midtown', 'Frost Peak', 'Harmon Farms']);
      return choice('Pick up the orders', `Next out: order ${n} for ${street}. Which bag?`, `${n} · ${street}`, [`${n + 10} · ${street}`, `${n} · ${street === 'Midtown' ? 'Maple Row' : 'Midtown'}`]);
    },
    scooter() {
      const [street, zone] = pickOne([['Maple Row', 'West'], ['Harbor Park', 'West'], ['Harmon Farms', 'East'], ['Pinewood', 'East'], ['Frost Peak', 'Mountains'], ['The Docks', 'Harbour']]);
      return choice('Load the scooter', `This one goes to ${street}. Which delivery zone?`, zone, ['West', 'East', 'Mountains', 'Harbour'].filter(z => z !== zone).slice(0, 2));
    },
    dispatch: () => pickOne([
      () => choice('Answer dispatch', 'A customer says their food arrived cold.', 'Apologise and send a refund', ['Tell them to microwave it', 'Hang up']),
      () => choice('Answer dispatch', 'A rider has a flat tyre on Maple Row.', 'Send the nearest rider to take over', ['Tell them to push the scooter', 'Cancel the whole order']),
      () => choice('Answer dispatch', 'The customer is not answering the door.', 'Call them and wait two minutes', ['Throw it over the fence', 'Eat it']),
    ])(),
    monitors() {
      const feeds = shuffle(['an empty corridor', 'a cat on the bins', 'rain on the car park']);
      const at = Math.floor(Math.random() * 3);
      const list = feeds.slice(0, 3); list.splice(at, 0, 'someone climbing the fence');
      return { kind: 'choice', title: 'Check the cameras', q: 'Which camera shows trouble?', options: list.map((f, i) => `Cam ${i + 1}: ${f}`), ok: at };
    },
    lockdoor: () => { const code = Array.from({ length: 4 }, () => String(1 + Math.floor(Math.random() * 9))); return { kind: 'seq', title: 'Lock the door', q: 'Type the door code:', keys: code }; },
    radio: () => pickOne([
      () => choice('Radio it in', 'You saw an intruder at the north gate.', 'Code 2, north gate, one person', ['Code 9, all clear', 'Code 2, south car park']),
      () => choice('Radio it in', 'A fire alarm is going off on floor three.', 'Code 7, floor three, alarm', ['Code 7, floor one', 'Code 1, coffee break']),
    ])(),
    guitar: () => ({ kind: 'seq', title: 'Strum the guitar', q: 'Play the riff:', keys: arrows(6) }),
    mic: () => ({ kind: 'seq', title: 'Sing!', q: 'Hit the notes:', keys: arrows(5) }),
    drums: () => ({ kind: 'seq', title: 'Hit the drums', q: 'Keep the beat:', keys: arrows(6) }),
  };
  // One task on its own, outside a shift (the story uses this): done(true) if you got it right.
  function play(prop, done) {
    const make = GAMES[prop];
    if (!make || game) return false;
    openGame(make(), ok => done && done(ok));
    return true;
  }
  const toolPicker = () => ({ kind: 'tools', title: 'Tool cabinet', q: shift && shift.verb ? `Job: ${shift.verb.replace('!', '')}. Take the right tool:` : 'Take a tool:', options: TOOLS.map(([n, i]) => `${i} ${n}`), ok: -1 });

  function taskDone(verb) {
    shift.hits++; shift.n++; shift.task = -1; shift.gap = 0.8; shift.held = null;
    say(`${verb} ✓  ${shift.hits}/${LENGTH}`);
  }
  function taskMissed() {
    shift.n++; shift.task = -1; shift.gap = 0.8;
    say('Wrong! Task missed.');
  }

  // The little popup where the work happens. Number keys pick an answer; arrow keys or digits play a pattern.
  let game = null, gameBox = null;
  function openGame(g, done) {
    if (!gameBox) { gameBox = document.createElement('div'); gameBox.id = 'jobgame'; gameBox.hidden = true; document.body.append(gameBox); gameBox.addEventListener('mousedown', e => e.stopPropagation()); }
    game = { ...g, done, typed: 0, picked: -1 };
    Input.setActive(false);
    drawGame();
  }
  // Hand the controls back only if nothing else (menu, phone, a chat box) has them.
  const canResume = () => !document.getElementById('hud').hidden && !(typeof Menu !== 'undefined' && Menu.paused) && !Phone.isOpen && !/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '');
  function closeGame() {
    if (!game) return;
    game = null;
    if (gameBox) gameBox.hidden = true;
    if (canResume()) Input.setActive(true);
  }
  function drawGame() {
    const g = game;
    gameBox.hidden = false;
    gameBox.classList.toggle('tools', g.kind === 'tools');
    g.clock = Phone.h('span', shift ? `${Math.ceil(shift.left)}s left` : '');
    const head = Phone.h('div.iwho', Phone.h('i', g.kind === 'tools' ? '🧰' : '🛠️'), Phone.h('strong', g.title), g.clock);
    const away = Phone.h('button.jaway', { onclick: () => closeGame() }, 'Step away');
    if (g.kind === 'seq') {
      // Buttons as well as keys, so it works on a touch screen.
      const digits = g.keys[0] >= '0' && g.keys[0] <= '9';
      const pads = (digits ? ['1', '2', '3', '4', '5', '6', '7', '8', '9'] : ['←', '↑', '↓', '→']).map(k => Phone.h('button', { onclick: () => playKey(k) }, k));
      gameBox.replaceChildren(head, Phone.h('p', g.q), Phone.h('div.jseq', g.keys.map((k, i) => Phone.h('b' + (i < g.typed ? '.done' : i === g.typed ? '.now' : ''), k))),
        Phone.h('div.jpad' + (digits ? '.digits' : ''), pads),
        Phone.h('small', Device.text((digits ? 'Type or tap the numbers' : 'Press or tap the arrows') + ' in order · Esc to step away')), away);
    } else {
      gameBox.replaceChildren(head, Phone.h('p', g.q),
        g.options.map((o, i) => Phone.h('button' + (g.picked >= 0 ? (i === g.ok ? '.good' : i === g.picked ? '.bad' : '') : ''), { onclick: () => answerGame(i) }, Phone.h('b', String(i + 1)), o)),
        Phone.h('small', Device.text(`Click or press 1-${g.options.length} · Esc to step away`)), away);
    }
  }
  function answerGame(i) {
    const g = game;
    if (!g || g.picked >= 0) return;
    if (g.kind === 'tools') {
      if (!shift) { closeGame(); return; }   // the shift ended while the cabinet was open
      if (i < 0 || i >= TOOLS.length) return;
      shift.held = TOOLS[i][0];
      say(`Took the ${shift.held}`);
      closeGame();
      return;
    }
    if (i < 0 || i >= g.options.length) return;
    g.picked = i;
    drawGame();
    setTimeout(() => { if (game !== g) return; closeGame(); if (g.done) g.done(i === g.ok); }, 650);
  }
  function keyGame(code) {
    const g = game;
    const key = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' }[code] || (/^(Digit|Numpad)(\d)$/.exec(code) || [])[2];
    if (!key) return false;
    if (g.kind !== 'seq') { if (/\d/.test(key)) answerGame(Number(key) - 1); return true; }
    playKey(key);
    return true;
  }
  function playKey(key) {
    const g = game;
    if (!g || g.kind !== 'seq') return;
    if (key === g.keys[g.typed]) {
      g.typed++;
      if (g.typed >= g.keys.length) { closeGame(); if (g.done) g.done(true); return; }
      drawGame();
    } else { closeGame(); if (g.done) g.done(false); }
  }
  window.addEventListener('keydown', e => {
    if (!game || e.repeat) return;
    if (/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName || '')) return;   // typing in the chat box
    if (e.code === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); closeGame(); return; }
    if (keyGame(e.code)) { e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);

  // ---------------------------------------------------------------- the interview, in person
  let iv = null, ivBox = null, ivWasActive = true;

  function hire(job) {
    if (!allowed(job)) { say(job.co + ' is not hiring right now'); return; }
    const s = state();
    s.job = job.id; s.shifts = 0; s.last = 0;
    save(s);
    Phone.setWaypoint(null);
    Phone.notify('jobs', 'You got the job!', `${job.title} at ${job.co}. Your shift starts as soon as you are inside.`);
    say('You are hired! Your shift starts now.');
  }

  const bossOf = job => (Shop.staff[job.place] && Shop.staff[job.place].name) || (job.place === 'store' ? 'Rosa' : 'The manager');

  function ivElements() {
    if (ivBox) return ivBox;
    ivBox = document.createElement('div');
    ivBox.id = 'interview';
    ivBox.hidden = true;
    document.body.append(ivBox);
    return ivBox;
  }

  function ivDraw() {
    const { job } = iv, [q, opts, ok] = job.q[iv.n], answered = iv.picked >= 0;
    const box = ivElements();
    box.hidden = false;
    box.replaceChildren(
      Phone.h('div.iwho', Phone.h('i', '🙂'), Phone.h('strong', bossOf(job)), Phone.h('span', `Job interview · ${job.title} · question ${iv.n + 1} of ${job.q.length}`)),
      Phone.h('p', q),
      opts.map((o, i) => Phone.h('button' + (answered ? (i === ok ? '.good' : i === iv.picked ? '.bad' : '') : ''), { onclick: () => answer(i) }, Phone.h('b', String(i + 1)), o)),
      Phone.h('small', Device.text('Click an answer or press 1, 2 or 3 · Esc to walk out')));
  }

  function startInterview(job) {
    iv = { job, n: 0, right: 0, picked: -1 };
    ivWasActive = true;
    Input.setActive(false);
    ivDraw();
  }

  function answer(i) {
    if (!iv || iv.picked >= 0) return;
    const { job } = iv;
    iv.picked = i;
    if (i === job.q[iv.n][2]) iv.right++;
    ivDraw();
    const mine = iv;
    setTimeout(() => {
      if (iv !== mine) return;
      iv.n++; iv.picked = -1;
      if (iv.n < job.q.length) { ivDraw(); return; }
      const passed = iv.right >= job.need;
      endInterview();
      if (passed) hire(job);
      else {
        const s = state();
        s.cool[job.id] = Date.now() + 60000;
        save(s);
        banner = { text: `${bossOf(job)}: "${REJECTED[Math.floor(Math.random() * REJECTED.length)]}" Try again in a minute.`, time: 7 };
      }
    }, 900);
  }

  function endInterview() {
    if (!iv) return;
    iv = null;
    if (ivBox) ivBox.hidden = true;
    if (canResume()) Input.setActive(true);
  }
  const REJECTED = ['We loved your energy, but we went with someone else.', 'Thanks for coming in! We will keep your CV on file (the bin).', 'Unfortunately you were not what we were looking for.'];

  // 1, 2 and 3 answer, Esc walks out. This runs before the hotbar and the menu see the keys.
  window.addEventListener('keydown', e => {
    if (!iv) return;
    const n = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[e.code];
    if (n !== undefined) { e.stopImmediatePropagation(); e.preventDefault(); answer(n); }
    else if (e.code === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); endInterview(); }
  }, true);

  // ---------------------------------------------------------------- drawing
  const bx = (ctx, x, y, w, h, fill) => { ctx.fillStyle = World.paint(fill); ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); };
  const disc = (ctx, x, y, r, fill) => { ctx.fillStyle = World.paint(fill); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); };
  const PROPS = {
    register(c, x, g) { bx(c, x - 36, g - 30, 72, 30, '#7a5232'); bx(c, x - 14, g - 46, 28, 16, '#e5e7eb'); bx(c, x - 9, g - 42, 18, 6, '#16a34a'); },
    shelf(c, x, g) { bx(c, x - 36, g - 60, 72, 60, '#9a6b45'); for (const [dy, f] of [[-54, '#ef4444'], [-34, '#3b82f6'], [-14, '#facc15']]) for (let i = 0; i < 4; i++) bx(c, x - 32 + i * 17, g + dy, 12, 14, f); },
    mop(c, x, g) { bx(c, x - 12, g - 16, 24, 16, '#3b82f6'); c.beginPath(); c.moveTo(x + 4, g - 16); c.lineTo(x + 16, g - 70); c.stroke(); bx(c, x + 8, g - 74, 16, 6, '#d1d5db'); },
    grill(c, x, g) { bx(c, x - 34, g - 28, 68, 28, '#4b5563'); bx(c, x - 30, g - 34, 60, 6, '#111827'); for (const d of [-18, 0, 18]) disc(c, x + d, g - 38, 6, '#7a3b1d'); },
    prep(c, x, g) { bx(c, x - 36, g - 28, 72, 28, '#cbd5e1'); bx(c, x - 14, g - 36, 28, 8, '#d99a4e'); bx(c, x - 12, g - 41, 24, 5, '#4caf50'); },
    fryer(c, x, g) { bx(c, x - 26, g - 32, 52, 32, '#9ca3af'); bx(c, x - 18, g - 44, 36, 12, '#374151'); c.beginPath(); c.moveTo(x - 18, g - 44); c.lineTo(x - 30, g - 56); c.stroke(); },
    dough(c, x, g) { bx(c, x - 36, g - 28, 72, 6, '#9a6b45'); bx(c, x - 32, g - 22, 6, 22, '#9a6b45'); bx(c, x + 26, g - 22, 6, 22, '#9a6b45'); disc(c, x, g - 33, 13, '#f6e7c1'); },
    oven(c, x, g) { bx(c, x - 38, g - 56, 76, 56, '#7f1d1d'); bx(c, x - 26, g - 42, 52, 26, '#fbbf24'); bx(c, x - 26, g - 50, 52, 4, '#450a0a'); },
    boxes(c, x, g) { for (const [dx, dy] of [[-22, 0], [-22, 18], [4, 0]]) bx(c, x + dx, g - dy - 18, 36, 18, '#c69c6d'); },
    pickup(c, x, g) { bx(c, x - 36, g - 52, 72, 5, '#9a6b45'); bx(c, x - 36, g - 26, 72, 5, '#9a6b45'); for (const [dx, dy] of [[-30, 52], [0, 52], [-20, 26], [12, 26]]) bx(c, x + dx, g - dy - 18, 24, 18, '#f97316'); },
    scooter(c, x, g) { disc(c, x - 26, g - 12, 12, '#1f2937'); disc(c, x + 26, g - 12, 12, '#1f2937'); bx(c, x - 18, g - 34, 44, 14, '#f97316'); c.beginPath(); c.moveTo(x + 22, g - 34); c.lineTo(x + 22, g - 52); c.lineTo(x + 32, g - 52); c.stroke(); bx(c, x - 40, g - 52, 22, 18, '#ffedd5'); },
    dispatch(c, x, g) { bx(c, x - 32, g - 28, 64, 6, '#9a6b45'); bx(c, x - 28, g - 22, 6, 22, '#9a6b45'); bx(c, x + 22, g - 22, 6, 22, '#9a6b45'); bx(c, x - 12, g - 44, 24, 16, '#1f2937'); bx(c, x - 16, g - 30, 14, 4, '#e5e7eb'); },
    lift(c, x, g) { bx(c, x - 52, g - 72, 8, 72, '#6b7280'); bx(c, x + 44, g - 72, 8, 72, '#6b7280'); bx(c, x - 52, g - 44, 104, 6, '#f59e0b'); bx(c, x - 40, g - 62, 80, 18, '#2c6fbb'); disc(c, x - 24, g - 44, 6, '#111827'); disc(c, x + 24, g - 44, 6, '#111827'); },
    tyres(c, x, g) { disc(c, x - 12, g - 12, 12, '#1f2937'); disc(c, x + 14, g - 12, 12, '#1f2937'); disc(c, x, g - 34, 12, '#1f2937'); disc(c, x, g - 34, 4, '#9ca3af'); },
    toolbox(c, x, g) { bx(c, x - 28, g - 32, 56, 32, '#dc2626'); bx(c, x - 28, g - 22, 56, 3, '#7f1d1d'); c.beginPath(); c.moveTo(x - 12, g - 32); c.lineTo(x - 12, g - 40); c.lineTo(x + 12, g - 40); c.lineTo(x + 12, g - 32); c.stroke(); },
    monitors(c, x, g) { bx(c, x - 40, g - 24, 80, 24, '#374151'); for (const d of [-30, -4, 22]) { bx(c, x + d, g - 54, 24, 22, '#0f172a'); bx(c, x + d + 3, g - 51, 18, 16, '#14532d'); } },
    lockdoor(c, x, g) { bx(c, x - 20, g - 74, 40, 74, '#374151'); disc(c, x + 10, g - 38, 5, '#facc15'); bx(c, x - 14, g - 66, 28, 12, '#1f2937'); },
    radio(c, x, g) { bx(c, x - 28, g - 24, 56, 6, '#9a6b45'); bx(c, x - 14, g - 48, 28, 24, '#1f2937'); c.beginPath(); c.moveTo(x + 8, g - 48); c.lineTo(x + 14, g - 72); c.stroke(); disc(c, x - 4, g - 36, 5, '#9ca3af'); },
    guitar(c, x, g) { c.beginPath(); c.moveTo(x - 8, g); c.lineTo(x - 8, g - 20); c.stroke(); bx(c, x - 24, g - 30, 36, 8, '#7a5232'); disc(c, x - 8, g - 48, 14, '#b45309'); disc(c, x - 8, g - 48, 4, '#1f2937'); c.beginPath(); c.moveTo(x - 8, g - 62); c.lineTo(x - 8, g - 90); c.stroke(); },
    mic(c, x, g) { c.beginPath(); c.moveTo(x, g); c.lineTo(x, g - 64); c.stroke(); bx(c, x - 12, g, 24, 4, '#374151'); disc(c, x, g - 68, 7, '#9ca3af'); },
    drums(c, x, g) { disc(c, x - 20, g - 22, 15, '#dc2626'); disc(c, x + 20, g - 22, 15, '#dc2626'); disc(c, x, g - 44, 12, '#dc2626'); bx(c, x - 34, g - 62, 22, 3, '#facc15'); bx(c, x + 12, g - 62, 22, 3, '#facc15'); },
  };

  // The props, the time clock, and the lit-up task. Called by the room drawer with y on the floor.
  function drawRoom(ctx, b, g) {
    const job = jobAt(b.type);
    if (!job) return;
    ctx.lineWidth = 2;
    for (const st of job.stations) PROPS[st.prop](ctx, b.x + st.at, g);
    ctx.textAlign = 'center';
    // the lit-up task
    const mine = state().job === job.id;
    const t = performance.now() / 1000;
    if (shift && shift.job === job && shift.task >= 0) {
      const st = job.stations[shift.task], x = b.x + st.at, bob = Math.sin(t * 7) * 4;
      ctx.fillStyle = `rgba(250, 204, 21, ${0.22 + 0.14 * Math.sin(t * 7)})`;
      ctx.fillRect(x - 46, g - 96, 92, 96);
      ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#7c5a00';
      ctx.beginPath(); ctx.moveTo(x, g - 100 + bob); ctx.lineTo(x - 10, g - 116 + bob); ctx.lineTo(x + 10, g - 116 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = World.lineColor;
      ctx.font = 'bold 13px sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = '#111827'; ctx.fillStyle = '#facc15';
      const label = shift.verb || st.verb;
      ctx.strokeText(label, x, g - 122 + bob); ctx.fillText(label, x, g - 122 + bob);
      // the mechanic without the right tool: the cabinet glows blue
      const cab = job.stations.find(c => c.cabinet);
      if (cab && shift.need && shift.held !== shift.need) {
        const cx = b.x + cab.at;
        ctx.fillStyle = `rgba(59, 130, 246, ${0.2 + 0.14 * Math.sin(t * 7)})`;
        ctx.fillRect(cx - 46, g - 96, 92, 96);
        ctx.font = 'bold 12px sans-serif'; ctx.lineWidth = 3; ctx.strokeStyle = '#111827'; ctx.fillStyle = '#93c5fd';
        ctx.strokeText('TOOL CABINET', cx, g - 104); ctx.fillText('TOOL CABINET', cx, g - 104);
      }
      ctx.lineWidth = 2; ctx.strokeStyle = World.lineColor;
    } else if (!mine && !iv) {
      // no job yet: the boss is the one to talk to
      const x = b.x + bossAt(job), bob = Math.sin(t * 5) * 3;
      ctx.fillStyle = '#22c55e'; ctx.strokeStyle = '#14532d';
      ctx.beginPath(); ctx.moveTo(x, g - 100 + bob); ctx.lineTo(x - 9, g - 116 + bob); ctx.lineTo(x + 9, g - 116 + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = World.lineColor;
    }
  }

  // ---------------------------------------------------------------- the screen overlay: HUD and arrows
  function panel(ctx, view, lines, bar) {
    const w = 330, x = (view.w - w) / 2, y = 66, h = 18 + lines.length * 17 + (bar === undefined ? 0 : 10);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
    ctx.textAlign = 'center';
    lines.forEach(([t, color, size], i) => { ctx.fillStyle = color || '#fff'; ctx.font = `bold ${size || 14}px sans-serif`; ctx.fillText(t, view.w / 2, y + 22 + i * 17); });
    if (bar !== undefined) {
      ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(x + 14, y + h - 14, w - 28, 6);
      ctx.fillStyle = bar < 0.3 ? '#ef4444' : '#facc15'; ctx.fillRect(x + 14, y + h - 14, (w - 28) * Math.max(0, bar), 6);
    }
  }

  // A bouncing arrow over the thing, or an arrow on the screen edge pointing the way to it.
  function arrow(ctx, view, cam, x, y, label, color) {
    const t = performance.now() / 1000, sx = x - cam.x, onscreen = sx > 60 && sx < view.w - 60;
    ctx.save();
    ctx.lineWidth = 3; ctx.strokeStyle = '#111827'; ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.font = 'bold 14px sans-serif';
    if (onscreen) {
      const sy = y - cam.y + Math.sin(t * 5) * 6;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - 16, sy - 28); ctx.lineTo(sx - 6, sy - 28); ctx.lineTo(sx - 6, sy - 50); ctx.lineTo(sx + 6, sy - 50); ctx.lineTo(sx + 6, sy - 28); ctx.lineTo(sx + 16, sy - 28); ctx.closePath();
      ctx.stroke(); ctx.fill();
      ctx.strokeText(label, sx, sy - 58); ctx.fillStyle = '#fff'; ctx.fillText(label, sx, sy - 58);
    } else {
      const right = sx > 0, ex = right ? view.w - 46 : 46, ey = view.h * 0.4 + Math.sin(t * 5) * 4, d = right ? 1 : -1;
      ctx.beginPath(); ctx.moveTo(ex + 30 * d, ey); ctx.lineTo(ex + 8 * d, ey - 20); ctx.lineTo(ex + 8 * d, ey - 8); ctx.lineTo(ex - 26 * d, ey - 8); ctx.lineTo(ex - 26 * d, ey + 8); ctx.lineTo(ex + 8 * d, ey + 8); ctx.lineTo(ex + 8 * d, ey + 20); ctx.closePath();
      ctx.stroke(); ctx.fill();
      const text = `${label} · ${Math.round(Math.abs(x - lastX))} m`;
      ctx.textAlign = right ? 'right' : 'left';
      const tx = right ? view.w - 12 : 12;
      ctx.strokeText(text, tx, ey + 42); ctx.fillStyle = '#fff'; ctx.fillText(text, tx, ey + 42);
    }
    ctx.restore();
  }

  function overlay(ctx, view, cam, player) {
    ctx.save();
    ctx.setTransform(view.scale, 0, 0, view.scale, 0, 0);
    // Where your waypoint is (set by Stick Jobs or Maps). Outdoors only.
    const wp = Phone.waypoint;
    if (wp && !player.inShop && !player.inHome && !player.inPrison) {
      const place = World.shops.find(s => Math.abs(s.x - wp.x) < 5);
      arrow(ctx, view, cam, wp.x, World.groundY(wp.x) - 140, (place && PLACES[place.type] ? PLACES[place.type].icon + ' ' : '') + wp.name, '#22c55e');
    }
    if (shift) {
      const job = shift.job;
      panel(ctx, view, [[`${titleOf(job)} · task ${Math.min(LENGTH, shift.n + 1)}/${LENGTH} · done ${shift.hits}`, '#fff', 14], [shift.task >= 0 ? (shift.verb || job.stations[shift.task].verb) + (shift.need ? `  ·  in hand: ${shift.held || 'nothing'}` : '') : 'Get ready…', '#facc15', 15]], shift.task >= 0 ? shift.left / shift.span : 1);
      // The lit-up task is off the screen: point at it.
      if (shift.task >= 0 && player.building) {
        const sx = player.building.x + job.stations[shift.task].at;
        if (sx - cam.x < 30 || sx - cam.x > view.w - 30) arrow(ctx, view, cam, sx, player.floorY - 60, shift.verb || job.stations[shift.task].verb, '#facc15');
      }
    }
    if (!shift && !banner && !iv) {
      const st = state(), job = st.job && byId(st.job), wait = job ? st.last + BREAK_MS - Date.now() : 0;
      if (job && player.inShop === job.place && wait > 0) panel(ctx, view, [[`On break · next shift in ${Math.ceil(wait / 1000)}s`, '#fff', 14]]);
    }
    if (banner) panel(ctx, view, [[banner.text, '#a7f3d0', 14]]);
    ctx.restore();
  }

  return { JOBS, PLACES, byId, jobAt, isPlace, state, save, rankOf, payOf, titleOf, placeOf, update, reset, stationAt, prompt, use, drawRoom, overlay, BREAK_MS, LENGTH, hire, allowed, play, get playing() { return Boolean(game); }, get shift() { return shift; }, get interviewing() { return Boolean(iv); }, get lastX() { return lastX; } };
})();
