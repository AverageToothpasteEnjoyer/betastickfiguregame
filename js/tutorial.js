// The tutorial: one thing at a time on a small map with no police. Each step
// says what to do, points the way, and moves on once you have done it.
const Tutorial = (() => {
  const PAUSE = 0.9;          // seconds to enjoy finishing a step

  let steps = null;           // null when not in the tutorial
  let index = 0, done = 0, memory = {};
  let box, stepLine, titleLine, textLine, whereLine;

  function elements() {
    if (typeof document === 'undefined') return false;
    box = box || document.getElementById('lesson');
    if (!box) return false;
    stepLine = document.getElementById('lesson-step');
    titleLine = document.getElementById('lesson-title');
    textLine = document.getElementById('lesson-text');
    whereLine = document.getElementById('lesson-where');
    return true;
  }

  const shopOf = type => World.shops.find(s => s.type === type);

  // Each step: title, text, done(player, plane, intent), and optionally
  // begin(player) to set things up and at(player) for the x to head towards.
  function script() {
    const store = shopOf('store');
    const list = [
      {
        title: 'Out of bed', text: 'This is your house. Walk left to the front door (A or ←) and press X to go outside.',
        done: p => !p.inHome,
      },
      {
        title: 'Walking', text: 'Use A and D, or the ← and → arrows, to walk around.',
        done: p => { memory.walked = (memory.walked || 0) + Math.abs(p.vx) / 60; return memory.walked > 220; },
      },
      {
        title: 'Running', text: 'Hold Shift while you walk to run.',
        done: p => { if (Math.abs(p.vx) > 180) memory.ran = (memory.ran || 0) + 1; return memory.ran > 40; },
      },
      {
        title: 'Jumping', text: 'Press Space, W or ↑ to jump.',
        done: p => !p.grounded && !p.inHome,
      },
    ];

    let friend = null;
    const meet = p => {
      if (friend && NPCs.people.includes(friend) && friend.mood === 'calm') return;
      friend = NPCs.spawnCivilian(World.wrap(p.x + 190), 'calm');
    };
    list.push({
      title: 'Talking', text: 'Walk up to someone and press E to chat. Press E again for the next line.',
      begin: meet, at: () => friend && friend.body.x,
      done: p => { meet(p); if (Talk.current) memory.talked = true; return memory.talked && !Talk.current; },
    }, {
      title: 'Fighting', text: 'Press X or left click to punch, Y, K or right click to kick. Try it (they may hit back).',
      done: p => Boolean(p.attack),
    });

    if (store) list.push({
      title: 'Shops', text: 'Go to the corner shop and press X at the door.',
      at: () => store.x,
      // Your sparring partner goes home, and nobody holds a grudge: with someone
      // right next to you, X would punch them instead of opening the door.
      begin: () => {
        const i = NPCs.people.indexOf(friend);
        if (i >= 0) NPCs.people.splice(i, 1);
        for (const npc of NPCs.people) Object.assign(npc, { mood: 'calm', grudge: 0 });
      },
      done: p => p.inShop === 'store',
    }, {
      title: 'Buying things', text: 'Goods are downstairs. Press X at the stairs, stand by a burger and press X to buy it. Here is some money.',
      at: () => store.x,
      begin: () => { NPCs.earn(60); memory.money = NPCs.money; },
      done: () => { const spent = NPCs.money < memory.money; memory.money = NPCs.money; return spent; },
    }, {
      title: 'Leaving', text: 'Take the stairs back up, walk to the door and press X to leave.',
      at: () => store.x,
      done: p => !p.inShop,
    });

    let car = null;
    const park = p => {
      if (car && Cars.cars.includes(car) && !car.wreck && !car.burning) return;
      car = Cars.lend(World.wrap(p.x + 170));
    };
    list.push({
      title: 'Cars', text: 'Here is a car of your own. Stand beside it and press J. (Other people\'s cars: hold J to steal them.)',
      begin: park, at: () => car && car.x,
      done: p => { park(p); return Boolean(Cars.driving); },
    }, {
      title: 'Driving', text: 'A and D, or ← and →, drive. Space brakes. Go for a spin.',
      done: () => { if (Cars.driving) memory.drove = (memory.drove || 0) + Math.abs(Cars.driving.vx) / 60; return memory.drove > 500; },
    }, {
      title: 'Getting out', text: 'Slow down and press J to get out.',
      done: () => !Cars.driving,
    }, {
      title: 'Wanted stars', text: 'Crimes that somebody sees earn stars, shown top right. The police chase you, taser you up close and arrest you. Run, fight or hide. (They are off in this tutorial.) Press Enter.',
      done: (p, plane, intent) => intent.skip,
    });

    const airport = World.airports[0];
    if (airport) list.push({
      title: 'Planes', text: 'Go to the airport, stand beside a plane and hold J to hijack it.',
      at: p => {
        const parked = Planes.fleet.filter(f => f.onGround && !f.wrecked);
        parked.sort((a, b) => Math.abs(World.dx(p.x, a.x)) - Math.abs(World.dx(p.x, b.x)));
        return parked.length ? parked[0].x : airport.from;
      },
      done: (p, plane) => Boolean(plane),
    }, {
      title: 'Taking off', text: 'Hold Shift for throttle (Space slows). When you are fast enough, ← lifts the nose and → lowers it. G raises the wheels.',
      done: (p, plane) => plane && !plane.onGround && World.groundY(plane.x) - plane.y > 220,
    });

    list.push({
      title: 'That is everything', text: 'Land gently, or press J to bail out with a parachute. Esc pauses, and M turns sound on or off. Press Enter to finish.',
      done: (p, plane, intent) => intent.skip, last: true,
    });
    return list;
  }

  function show() {
    if (!elements()) return;
    box.hidden = !steps;
    if (!steps) return;
    const step = steps[index];
    stepLine.textContent = `Tutorial · step ${index + 1} of ${steps.length} · Enter to skip`;
    titleLine.textContent = done ? '✓ ' + step.title : step.title;
    textLine.textContent = step.text;
    whereLine.textContent = '';
  }

  function enterStep(player) {
    memory = {};
    done = 0;
    if (steps[index].begin) steps[index].begin(player);
    show();
  }

  function start(player) {
    steps = script();
    index = 0;
    enterStep(player);
  }

  function stop() {
    steps = null;
    show();
  }

  // "Over there": which way, and roughly how far.
  function point(player, plane) {
    const step = steps[index];
    const x = !plane && !done && step.at ? step.at(player) : null;
    let text = '';
    if (x !== null && x !== undefined) {
      const gap = World.dx(player.x, x);
      if (Math.abs(gap) > 90) text = gap > 0 ? `${Math.round(gap / 20)} m that way →` : `← ${Math.round(-gap / 20)} m that way`;
    }
    if (whereLine && whereLine.textContent !== text) whereLine.textContent = text;
  }

  function update(player, plane, intent) {
    if (!steps) return;
    const step = steps[index];
    // Enter moves straight on, even from the little pause after finishing a step.
    if (!intent.skip) {
      if (done) {
        done -= 1 / 60;
        if (done > 0) return;
      } else if (!step.done(player, plane, intent)) {
        point(player, plane);
        return;
      } else if (!step.last) {
        done = PAUSE;
        Sound.play('done');
        show();
        return;
      }
    }
    if (step.last) { Sound.play('done'); stop(); return; }
    index++;
    enterStep(player);
  }

  return { start, stop, update, get step() { return steps ? index : null; }, get steps() { return steps; } };
})();
