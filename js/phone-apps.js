// The rest of the phone's apps: Messages, Maps, StickPay, StickCoin, Grub, Scanner, Camera,
// Photos, Weather, Notes, Calculator, Snake and Settings.
(() => {
  const h = Phone.h;
  const money = n => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n * 100) / 100).toLocaleString(undefined, { maximumFractionDigits: 2 });
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const clock = at => new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  let here = null;                         // where you were a second ago: { player }
  Phone.on('second', ctx => { here = ctx; });
  const isIn = id => Phone.apps.some(a => a.id === id);
  const typeLabel = x => { const t = World.typeAt(x); return t && Scenery.DISTRICTS[t] ? (Scenery.DISTRICTS[t].label === 'City' ? 'Stick City' : Scenery.DISTRICTS[t].label) : 'Somewhere'; };

  // ================================================================== Messages
  const CONTACTS = {
    marty: { name: 'Marty (Stick Motors)', face: '🚗', hue: 265 },
    rosa: { name: 'Rosa', face: '🛒', hue: 140 },
    unknown: { name: 'Unknown number', face: '❓', hue: 0 },
  };
  let threads = {};           // contact -> [{ me, text }]
  let pending = {};           // contact -> quick replies waiting
  let cooldown = {};
  const say = (who, text, replies) => {
    (threads[who] = threads[who] || []).push({ me: false, text });
    pending[who] = replies || null;
    Phone.notify('messages', CONTACTS[who].name, text);
  };
  const ready = (key, seconds) => { const now = Date.now(); if (cooldown[key] && now - cooldown[key] < seconds * 1000) return false; cooldown[key] = now; return true; };

  Phone.on('second', ctx => {
    const level = Wanted.level;
    if (level >= 3 && ready('news', 240)) {
      say('rosa', 'Is that you on the NEWS?? The shop is not hiding anybody. Stay safe!', [['It is not me', 'Funny, because it looks exactly like you.'], ['It is me', 'Wow. Please do not come in with the police behind you. Dev just mopped.'], ['Gotta go', 'Run faster!!']]);
    } else if (NPCs.health < 30 && !NPCs.dead && ready('hurt', 200)) {
      say('rosa', 'You look hurt. There is food in the basement. Eat something!', [['I am fine', 'Eat a burger. I am serious.'], ['On my way', 'Mind the stairs. They are the real workout.']]);
    } else if (NPCs.money < 10 && ready('broke', 300)) {
      say('marty', 'Heard you are short on cash. Stick Jobs is hiring, it is the briefcase on your phone. Even I do shifts.', [['Thanks Marty', 'Anytime. Then buy a car.'], ['Not for me', 'Suit yourself. The Supra will wait.']]);
    } else if (ready('spam', 280) && Math.random() < 0.5) {
      say('unknown', pick(['Your package could not be delivered. Tap here to pay a $1 fee.', 'You won a free cruise! Reply YES.', 'Hi, it is me. New number. Send gift cards.']), [['Ignore', null], ['Block', 'Number blocked. (You feel safer.)'], ['Reply YES', 'Congratulations! Your cruise is a rowing boat. Please bring a paddle.']]);
    } else if (ready('marty', 400) && Math.random() < 0.4) {
      say('marty', pick(['New cars in at Stick Motors. Come and have a look. No pressure.', 'There is a GR Supra with your name on it. Okay, it has nobody\'s name on it.', 'Trade-ins welcome! Even the ones missing a door.']), [['On my way', 'Great. I will put the kettle on.'], ['Not now', 'No pressure! (Some pressure.)']]);
    } else if (ready('rosa', 500) && Math.random() < 0.3) {
      say('rosa', 'Fresh pizza at the shop. Come by before it is gone!', [['Save me a slice', 'Saved. Do not tell Dev.'], ['I am full', 'Impossible.']]);
    }
  });
  Phone.on('text', text => {
    if (/^Bought a/.test(text)) say('marty', 'Congrats on the new ride! Keep it out of the sea this time.', [['Thanks Marty', 'Anytime. Tell your friends.']]);
    else if (/^BUSTED/.test(text)) say('marty', 'Heard you got arrested. I do not do bail. I do trade-ins.', [['Funny', 'Call me when you are out.']]);
  });
  Phone.on('reset', () => { threads = {}; pending = {}; cooldown = { news: Date.now() - 100000 }; });
  // Story Mode: texts from the people in the story. quiet = put back an old one without a buzz.
  Phone.on('story-text', ({ who, name, face, hue, text, replies, quiet, me }) => {
    if (!who || !text) return;
    CONTACTS[who] = CONTACTS[who] || { name: name || who, face: face || '💬', hue: hue ?? 200 };
    if (quiet) { (threads[who] = threads[who] || []).push({ me: Boolean(me), text }); return; }
    say(who, text, replies);
  });

  Phone.register({
    id: 'messages', name: 'Messages', icon: '💬', bg: 'linear-gradient(145deg, #4ade80, #15803d)',
    open(screen, P) {
      if (!Object.keys(threads).length) {
        threads.rosa = [{ me: false, text: 'Welcome to your first phone! Remember to call. Or text. Or exist.' }];
        threads.marty = [{ me: false, text: 'Marty here from Stick Motors. Save my number, you will want it.' }];
      }
      let who = null;
      const body = h('div.msgs');
      screen.append(body);
      const draw = () => {
        if (!who) {
          body.replaceChildren(h('header', h('strong', 'Messages')),
            Object.keys(threads).map(k => { const t = threads[k], last = t[t.length - 1], c = CONTACTS[k]; return h('button.thread', { onclick: () => { who = k; draw(); } }, h('i', { style: { background: `hsl(${c.hue}, 60%, 55%)` } }, c.face), h('div', h('strong', c.name), h('span', (last.me ? 'You: ' : '') + last.text)), pending[k] ? h('em.dot') : null); }));
          return;
        }
        const c = CONTACTS[who];
        const bubbles = h('div.bubbles', threads[who].map(m => h('div.b' + (m.me ? '.me' : ''), m.text)));
        const quick = pending[who] ? h('div.quick', pending[who].map(([label, response]) => h('button', { onclick: () => {
          threads[who].push({ me: true, text: label });
          pending[who] = null;
          const who0 = who;
          draw();
          if (response) {
            bubbles.append(h('div.b.typing', '• • •'));
            setTimeout(() => { threads[who0].push({ me: false, text: response }); if (who === who0 && P.isOpen) draw(); }, 1100);
          }
        } }, label))) : h('div.quick', h('span', 'No reply needed'));
        body.replaceChildren(h('header', h('button.back', { onclick: () => { who = null; draw(); } }, '‹'), h('i', { style: { background: `hsl(${c.hue}, 60%, 55%)` } }, c.face), h('strong', c.name)), bubbles, quick);
        bubbles.scrollTop = bubbles.scrollHeight;
      };
      draw();
      return {};
    },
  });

  // ================================================================== Maps
  Phone.register({
    id: 'maps', name: 'Maps', icon: '🗺️', bg: 'linear-gradient(145deg, #4ade80, #0ea5e9)',
    open(screen, P) {
      const W = 262, MH = 168;
      const canvas = h('canvas', { width: W * 2, height: MH * 2 });
      const g = canvas.getContext('2d');
      g.scale(2, 2);
      let span = 6000, center = here ? here.player.x : 0, follow = true, filter = 'All', drag = null;
      const list = h('div.places');
      const me = () => (here ? here.player.x : 0);

      let memo = null, memoAt = 0;
      const places = () => {
        if (memo && performance.now() - memoAt < 700) return memo;
        memoAt = performance.now();
        return (memo = scan());
      };
      const scan = () => {
        const x = me(), out = [];
        out.push({ name: 'Your house', x: World.house, icon: '🏠', cat: 'Home' });
        for (const s of World.shops) out.push({ name: { dealership: 'Stick Motors', store: 'Convenience store', ebikes: 'Volt Cycles', gunstore: 'Gun store' }[s.type] || (Work.PLACES[s.type] && Work.PLACES[s.type].name) || 'Shop', x: s.x, icon: { dealership: '🚗', store: '🛒', ebikes: '🛴', gunstore: '🔫' }[s.type] || (Work.PLACES[s.type] && Work.PLACES[s.type].icon) || '🏪', cat: Work.isPlace(s.type) ? 'Workplaces' : 'Shops' });
        for (const a of World.airportsIn(x - 30000, x + 30000)) out.push({ name: 'Airport', x: (a.from + a.to) / 2, icon: '✈️', cat: 'Transport' });
        for (const p of World.prisonsIn(x - 30000, x + 30000)) out.push({ name: 'Prison', x: p.x0 + 950, icon: '🚔', cat: 'Transport' });
        let last = null;
        for (const d of World.districtsIn(x - 12000, x + 12000)) {
          const info = Scenery.DISTRICTS[d.type];
          if (info && info.town && d.type !== last) out.push({ name: info.label === 'City' ? 'Stick City' : info.label, x: (d.from + d.to) / 2, icon: '🏙️', cat: 'Towns' });
          last = d.type;
        }
        if (typeof Net !== 'undefined' && Net.active) for (const [, p] of Net.players) if (p.state) out.push({ name: p.name, x: p.state.x, icon: '🧍', cat: 'Players' });
        return out.map(o => ({ ...o, d: Math.abs(o.x - x) })).sort((a, b) => a.d - b.d);
      };

      const draw = () => {
        const x = me();
        if (follow) center = x;
        const left = center - span / 2, per = span / W;
        g.fillStyle = '#cfe8f7'; g.fillRect(0, 0, W, MH);
        // the ground, coloured by what is there, with the hills as its top edge
        const hs = [];
        for (let px = 0; px <= W; px += 2) hs.push(World.groundY(left + px * per));
        const lo = Math.min(...hs), hi = Math.max(...hs), rng = Math.max(60, hi - lo);
        for (let px = 0; px < W; px += 2) {
          const wx = left + px * per, t = World.typeAt(wx), col = (Scenery.DISTRICTS[t] && Scenery.DISTRICTS[t].ground) || '#9ccf7c';
          const y = 40 + ((hs[px / 2] - lo) / rng) * -30 + 50;
          g.fillStyle = col; g.fillRect(px, y, 2, MH - y);
          if (Scenery.DISTRICTS[t] && Scenery.DISTRICTS[t].town) { g.fillStyle = 'rgba(30,41,59,.55)'; g.fillRect(px, y - 8 - ((px * 7) % 11), 2, 8 + ((px * 7) % 11)); }
        }
        g.fillStyle = 'rgba(255,255,255,.7)'; g.font = '9px sans-serif';
        let lastLabel = null;
        for (let px = 0; px < W; px += 3) {
          const t = World.typeAt(left + px * per);
          if (t !== lastLabel && Scenery.DISTRICTS[t]) { g.fillStyle = 'rgba(21,21,26,.75)'; g.fillText(Scenery.DISTRICTS[t].label, px + 2, MH - 6); lastLabel = t; }
        }
        // pins
        for (const p of places()) {
          const px = (p.x - left) / per;
          if (px < -10 || px > W + 10) continue;
          const y = 40 + ((World.groundY(p.x) - lo) / rng) * -30 + 50;
          g.font = '14px sans-serif'; g.textAlign = 'center'; g.fillText(p.icon, px, y - 14); g.textAlign = 'start';
        }
        if (Phone.waypoint) { const px = (Phone.waypoint.x - left) / per; if (px > -10 && px < W + 10) { g.fillStyle = '#ef4444'; g.beginPath(); g.moveTo(px, 28); g.lineTo(px - 6, 14); g.lineTo(px + 6, 14); g.fill(); } }
        const mx = (x - left) / per;
        g.fillStyle = '#2563eb'; g.strokeStyle = '#fff'; g.lineWidth = 2;
        g.beginPath(); g.arc(Math.max(6, Math.min(W - 6, mx)), 52 + 30, 6, 0, 7); g.fill(); g.stroke();
        g.fillStyle = 'rgba(21,21,26,.8)'; g.font = 'bold 10px sans-serif';
        g.fillText(Math.round(x) + ' · ' + typeLabel(x), 6, 12);
      };

      const render = () => {
        const x = me();
        const all = places();
        const shown = all.filter(p => filter === 'All' || p.cat === filter).slice(0, 9);
        const wp = Phone.waypoint;
        list.replaceChildren(
          wp ? h('div.route', h('b', '📍'), h('div', h('strong', wp.name), h('span', `${Math.round(Math.abs(wp.x - x))} away · head ${wp.x > x ? 'east →' : '← west'}`)), h('button', { onclick: () => { P.setWaypoint(null); render(); } }, 'Clear')) : null,
          shown.map(p => h('button.place', { onclick: () => { P.setWaypoint(p.x, p.name); P.say('Waypoint set: ' + p.name); render(); } }, h('b', p.icon), h('div', h('strong', p.name), h('span', p.cat)), h('em', (p.d >= 1000 ? (p.d / 1000).toFixed(1) + 'k' : Math.round(p.d)) + (p.x > x ? ' →' : ' ←')))));
      };

      const chips = h('div.cats', ['All', 'Shops', 'Workplaces', 'Transport', 'Towns', 'Players'].map(c => h('button' + (c === filter ? '.on' : ''), { onclick: e => { filter = c; chips.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.textContent === c)); render(); } }, c)));
      canvas.onpointerdown = e => { drag = { x: e.clientX, c: center }; canvas.setPointerCapture(e.pointerId); };
      canvas.onpointermove = e => { if (!drag) return; follow = false; center = drag.c - (e.clientX - drag.x) * (span / W) * (W / canvas.getBoundingClientRect().width); };
      canvas.onpointerup = () => { drag = null; };
      const zoom = f => { span = Math.max(1200, Math.min(40000, span * f)); };
      screen.append(h('div.maps', h('header', h('strong', 'Maps')), canvas,
        h('div.mapbtns', h('button', { onclick: () => zoom(0.6) }, '＋'), h('button', { onclick: () => zoom(1.6) }, '－'), h('button', { onclick: () => { follow = true; } }, '◎ Me')),
        chips, list));
      render();
      let n = 0;
      return { tick() { draw(); if (++n % 60 === 0) render(); } };
    },
  });

  // ================================================================== StickPay
  Phone.register({
    id: 'pay', name: 'StickPay', icon: '💳', bg: 'linear-gradient(145deg, #34d399, #047857)',
    open(screen, P) {
      const body = h('div.pay');
      screen.append(body);
      const coin = P.store.get('coin', { held: 0, cost: 0 });
      const draw = () => {
        const led = P.ledger;
        const cash = NPCs.money;
        const holdings = coin.held * (window.__stickcoin ? window.__stickcoin() : 0);
        const max = Math.max(10, ...led.slice(0, 10).map(l => Math.abs(l.amount)));
        body.replaceChildren(
          h('div.card', h('span', 'Balance'), h('strong', money(cash)), h('div.sub', h('span', 'Net worth'), h('b', money(cash + holdings))), h('i', '▮▮▮▮ ' + (typeof Net !== 'undefined' && Net.username ? Net.username : 'STICK HOLDER'))),
          h('div.bars', led.slice(0, 10).reverse().map(l => h('i' + (l.amount < 0 ? '.out' : ''), { style: { height: Math.max(6, Math.abs(l.amount) / max * 100) + '%' }, title: l.label + ' ' + money(l.amount) }))),
          h('h4', 'Recent activity'),
          led.length ? led.slice(0, 14).map(l => h('div.tx', h('b', l.amount < 0 ? '↗' : '↙'), h('div', h('strong', l.label), h('span', clock(l.at))), h('em' + (l.amount < 0 ? '.out' : '.in'), (l.amount < 0 ? '' : '+') + money(l.amount)))) : h('p.phint', 'No activity yet. Earn something, spend something.'));
      };
      draw();
      let n = 0;
      return { tick() { if (++n % 30 === 0) draw(); } };
    },
  });

  // ================================================================== StickCoin
  const coin = { price: 100, hist: Array.from({ length: 80 }, () => 100), mom: 0 };
  window.__stickcoin = () => coin.price;
  Phone.on('second', () => {
    coin.mom = coin.mom * 0.85 + (Math.random() - 0.5) * 0.02;
    let move = coin.mom + (Math.random() - 0.5) * 0.025;
    if (Math.random() < 0.03) move += (Math.random() - 0.5) * 0.2;
    coin.price = Math.max(1, Math.min(5000, coin.price * (1 + move)));
    coin.hist.push(coin.price);
    if (coin.hist.length > 80) coin.hist.shift();
  });
  Phone.on('headline', a => {
    if (a.cat === 'crash') { coin.price *= 0.93; coin.mom -= 0.015; }
    else if (a.breaking) { coin.price *= 0.97; }
    else if (a.cat === 'money') { coin.mom += 0.012; }
  });

  Phone.register({
    id: 'coin', name: 'StickCoin', icon: '💰', bg: 'linear-gradient(145deg, #fbbf24, #b45309)',
    open(screen, P) {
      const pos = P.store.get('coin', { held: 0, cost: 0 });
      const canvas = h('canvas', { width: 520, height: 260 });
      const g = canvas.getContext('2d');
      g.scale(2, 2);
      const info = h('div.cinfo');
      const trade = h('div.trade');
      screen.append(h('div.coin', h('header', h('strong', 'StickCoin'), h('span', '$STK')), info, canvas, trade, h('p.phint', 'Prices move on their own, and bad news makes them wobble. Not financial advice.')));
      const draw = () => {
        const hi = Math.max(...coin.hist), lo = Math.min(...coin.hist), r = Math.max(1, hi - lo);
        const up = coin.hist[coin.hist.length - 1] >= coin.hist[0];
        g.clearRect(0, 0, 260, 130);
        const grad = g.createLinearGradient(0, 0, 0, 130);
        grad.addColorStop(0, up ? 'rgba(34,197,94,.35)' : 'rgba(239,68,68,.35)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
        g.beginPath();
        coin.hist.forEach((v, i) => { const x = i / (coin.hist.length - 1) * 260, y = 120 - (v - lo) / r * 100; if (i) g.lineTo(x, y); else g.moveTo(x, y); });
        g.strokeStyle = up ? '#16a34a' : '#dc2626'; g.lineWidth = 2; g.stroke();
        g.lineTo(260, 130); g.lineTo(0, 130); g.fillStyle = grad; g.fill();
        const change = (coin.price / coin.hist[0] - 1) * 100;
        const value = pos.held * coin.price;
        info.replaceChildren(h('strong', money(coin.price)), h('em' + (change >= 0 ? '.in' : '.out'), (change >= 0 ? '▲ ' : '▼ ') + Math.abs(change).toFixed(1) + '%'),
          h('div.hold', h('span', `You hold ${pos.held} · ${money(value)}`), pos.held ? h('b' + (value >= pos.cost ? '.in' : '.out'), (value >= pos.cost ? '+' : '') + money(value - pos.cost) + ' all-time') : null));
        buttons();
      };
      const buy = n => {
        const cost = Math.ceil(coin.price * n * 1.01);
        if (!P.spend(cost, `Bought ${n} StickCoin`)) { P.say('Not enough money'); return; }
        pos.held += n; pos.cost += cost; P.store.set('coin', pos); draw();
      };
      const sell = n => {
        n = Math.min(n, pos.held);
        if (!n) return;
        const take = Math.floor(coin.price * n * 0.99), frac = n / pos.held;
        pos.cost = Math.max(0, pos.cost - pos.cost * frac); pos.held -= n; P.store.set('coin', pos);
        P.earn(take, `Sold ${n} StickCoin`); draw();
      };
      const buttons = () => {
        const maxBuy = Math.floor(NPCs.money / (coin.price * 1.01));
        trade.replaceChildren(h('div', h('b', 'Buy'), [1, 5, 'max'].map(n => h('button.buy', { onclick: () => buy(n === 'max' ? Math.max(1, maxBuy) : n) }, n === 'max' ? 'Max' : n))),
          h('div', h('b', 'Sell'), [1, 5, 'all'].map(n => h('button.sell', { onclick: () => sell(n === 'all' ? pos.held : n) }, n === 'all' ? 'All' : n))));
      };
      draw();
      let n = 0;
      return { tick() { if (++n % 30 === 0) draw(); } };
    },
  });

  // ================================================================== Stick Eats (food delivery)
  const MENU = [['burger', '🍔', 'Stick Burger Co'], ['pizza', '🍕', 'Slice Slice Baby'], ['soda', '🥤', 'Fizz Hut'], ['water', '💧', 'Wet Stuff'], ['energy', '⚡', 'Zap Drinks'], ['medkit', '🩹', 'Eats Pharmacy']];
  const FEE = 4;
  const START = 650;                         // how far away the driver starts, in game units
  let orders = [];
  // The driver is a real thing on the street with a place of their own. They ride toward wherever you
  // are now, fast enough to be there on time, so they reach you on foot, in a car, in a plane or in a building.
  Phone.on('tick', ({ dt, player }) => {
    for (const o of orders) {
      o.t = Math.min(o.time, o.t + dt);
      if (o.x == null) o.x = player.x + o.dir * START;
      const gap = player.x - o.x;
      o.dist = Math.abs(gap);
      if (o.dist > 30) {
        const left = o.time - o.t;
        const speed = left > 0.4 ? Math.max(90, o.dist / left) : Math.max(900, o.dist * 3);   // late: catch up fast
        o.x += Math.sign(gap) * Math.min(o.dist, speed * dt);
        o.face = Math.sign(gap);
        o.arrived = false;
        continue;
      }
      o.arrived = true;
      if (Inventory.roomFor(o.id)) {
        Inventory.add(o.id);
        o.done = true;
        Phone.notify('eats', 'Your order has arrived', `The driver handed you your ${o.name}. It is on your hotbar.`);
      } else if (!o.waiting) {
        o.waiting = true;
        Phone.notify('eats', 'Driver is waiting', `Free up a hotbar slot and your ${o.name} is yours.`);
      }
    }
    orders = orders.filter(o => !o.done);
  });
  Phone.on('reset', () => { orders = []; });

  // The delivery rider, on the street beside you.
  const rider = (() => { let a = null; return () => a || (a = Player.create(0)); })();
  Phone.on('draw', ({ ctx, player }) => {
    if (!orders.length || player.inShop || player.inHome || player.inPrison) return;
    const now = performance.now() / 1000;
    for (const o of orders) {
      const x = o.x, y = World.groundY(x);
      const face = o.face || -o.dir, moving = !o.arrived;
      ctx.save();
      ctx.translate(x, y);
      ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = World.lineColor; ctx.fillStyle = '#f97316';
      for (const wx of [-18, 20]) { ctx.beginPath(); ctx.arc(wx * face, -9, 9, 0, 7); ctx.stroke(); ctx.beginPath(); const a = now * (moving ? 18 : 0) + wx; ctx.moveTo(wx * face, -9); ctx.lineTo(wx * face + Math.cos(a) * 9, -9 + Math.sin(a) * 9); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(-18 * face, -9); ctx.lineTo(-4 * face, -22); ctx.lineTo(14 * face, -22); ctx.lineTo(20 * face, -9); ctx.moveTo(14 * face, -22); ctx.lineTo(12 * face, -36); ctx.lineTo(20 * face, -36); ctx.stroke();
      ctx.fillRect(-28 * face - 11, -42, 22, 18); ctx.strokeRect(-28 * face - 11, -42, 22, 18);
      const r = rider();
      Object.assign(r.pose, { thigh1: 1.45, knee1: 1.3, thigh2: 1.25, knee2: 1.5, arm1: 1.5, elbow1: 0.2, arm2: 1.4, elbow2: 0.2, lean: 0.1, air: 0 });
      Object.assign(r, { x: -2 * face, y: -20, facing: face, grounded: true, hat: '#f97316', bruises: [], attack: null, spin: 0 });
      r.look.color = World.lineColor;
      Player.draw(ctx, r);
      ctx.restore();
      if (o.arrived) { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#15151a'; ctx.font = 'bold 13px sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeText('Delivery!', x, y - 92); ctx.fillText('Delivery!', x, y - 92); ctx.textAlign = 'start'; }
    }
  });

  Phone.register({
    id: 'eats', name: 'Stick Eats', icon: '🛵', bg: 'linear-gradient(145deg, #fb923c, #c2410c)',
    open(screen, P) {
      const body = h('div.grub');
      screen.append(body);
      let checkout = null;
      const card = () => h('div.paycard', h('b', '💳'), h('div', h('strong', 'StickPay'), h('span', 'Balance ' + money(NPCs.money))));
      const place = ([id, icon, shop]) => {
        const item = Shop.itemById(id), total = item.price + FEE;
        if (!Inventory.roomFor(id)) { P.say('Your hotbar is full'); return; }
        if (!P.spend(total, 'Stick Eats: ' + item.name)) { P.say('Not enough in StickPay'); return; }
        orders.push({ id, name: item.name, paid: total, t: 0, time: 10 + Math.random() * 5, dist: START, dir: Math.random() < 0.5 ? -1 : 1 });
        P.say('Paid with StickPay. Driver on the way!');
        checkout = null;
        draw();
      };
      const draw = () => {
        if (checkout) {
          const [id, icon, shop] = checkout, item = Shop.itemById(id), total = item.price + FEE, enough = NPCs.money >= total;
          body.replaceChildren(h('header', h('button.back', { onclick: () => { checkout = null; draw(); } }, '‹'), h('strong', 'Checkout')),
            h('div.sheet', h('div.line', h('b', icon), h('div', h('strong', item.name), h('span', shop))), h('div.sum', h('span', 'Item'), h('b', money(item.price))), h('div.sum', h('span', 'Delivery fee'), h('b', money(FEE))), h('div.sum.total', h('span', 'Total'), h('b', money(total))),
              card(),
              h('button.pay' + (enough ? '' : '.off'), { onclick: () => place(checkout) }, enough ? 'Pay with StickPay · ' + money(total) : 'Not enough in StickPay'),
              h('p.phint', 'Your driver reaches you wherever you are.')));
          return;
        }
        body.replaceChildren(h('header', h('strong', 'Stick Eats'), h('span', 'paid with StickPay')),
          orders.map(o => h('div.track', h('strong', (o.arrived ? 'Driver is here: ' : 'On the way: ') + o.name),
            h('div.road', h('i', { style: { left: Math.min(92, Math.max(0, 1 - o.dist / START) * 92) + '%' } }, '🛵')),
            h('span', o.arrived ? (o.waiting ? 'Free up a hotbar slot to take it' : 'Handing it over…') : `${Math.round(o.dist)} m away · ${Math.max(1, Math.ceil(o.time - o.t))}s`))),
          MENU.map(entry => {
            const [id, icon, shop] = entry, item = Shop.itemById(id);
            return h('button.dish', { onclick: () => { checkout = entry; draw(); } }, h('b', icon), h('div', h('strong', item.name), h('span', `${shop} · ${item.note}`)), h('em', money(item.price + FEE)));
          }), h('p.phint', `Includes a $${FEE} delivery fee. Arrives in about 12 seconds.`));
      };
      draw();
      let n = 0;
      return { tick() { if (++n % 15 === 0 && !checkout) draw(); } };
    },
  });

  // ================================================================== Scanner
  let radio = [];
  const log = text => { radio.unshift({ text, at: Date.now() }); radio.length = 30; };
  const IDLE = ['Dispatch, unit 12: cat in a tree on Pencil Lane. Over.', 'All units, reminder: the donut shop closes at nine.', 'Unit 4, report of a shopping cart roaming free.', 'Dispatch, signal 10: nothing to report. Beautiful day.', 'Unit 9 clear. Heading for lunch.', 'Noise complaint: a man is "singing very badly." Unit 3 responding.'];
  const CHASE = ['Dispatch, suspect is {mode}, heading {dir}.', 'Unit {n}, in pursuit. Suspect {mode}.', 'All units: suspect last seen {dist} to the {dir}.', 'Requesting backup. Suspect is {mode}.', 'Unit {n}, I have eyes on the suspect. Do not lose them.', 'Suspect is wanted at level {lvl}. Use caution.'];
  let lastLvl = 0, radioClock = 3;
  Phone.on('second', ctx => {
    const lvl = Wanted.level;
    if (lvl !== lastLvl) {
      log(lvl === 0 ? 'Dispatch: suspect lost. Stand down, all units.' : lvl > lastLvl ? `Dispatch: all units, a level ${lvl} warrant is active.` : `Dispatch: threat downgraded to level ${lvl}.`);
      lastLvl = lvl;
    }
    if (--radioClock > 0) return;
    radioClock = lvl ? 3 + Math.random() * 2 : 9 + Math.random() * 12;
    if (!lvl) { log(pick(IDLE)); return; }
    const p = ctx.player;
    const mode = p.inCar || (typeof Cars !== 'undefined' && Cars.driving) ? 'in a vehicle' : 'on foot';
    log(pick(CHASE).replace('{mode}', mode).replace('{dir}', Math.random() < 0.5 ? 'east' : 'west').replace('{n}', rnd(2, 19)).replace('{dist}', rnd(1, 9) * 100 + ' metres').replace('{lvl}', lvl));
  });
  Phone.on('reset', () => { radio = []; lastLvl = 0; });

  Phone.register({
    id: 'scanner', name: 'Scanner', icon: '📡', bg: 'linear-gradient(145deg, #3b82f6, #1e3a8a)',
    open(screen, P) {
      const body = h('div.scanner');
      screen.append(body);
      const draw = () => {
        const lvl = Wanted.level;
        body.replaceChildren(h('header', h('strong', 'Police scanner'), h('span.live', 'LIVE')),
          h('div.status' + (lvl ? '.hot' : ''), h('strong', lvl ? '★'.repeat(lvl) + '☆'.repeat(5 - lvl) : 'All quiet'), h('span', lvl ? `${NPCs.dispatchedCount()} units after you` : 'No active warrants')),
          h('div.wave', Array.from({ length: 24 }, (_, i) => h('i', { style: { animationDelay: (i * 0.07) + 's', height: lvl ? '' : '8%' } }))),
          h('div.feed', radio.length ? radio.slice(0, 14).map(r => h('p', h('em', clock(r.at)), r.text)) : h('p.phint', 'Waiting for chatter…')));
      };
      draw();
      let n = 0;
      return { tick() { if (++n % 20 === 0) draw(); } };
    },
  });

  // ================================================================== Camera and Photos
  const photos = [];
  Phone.register({
    id: 'camera', name: 'Camera', icon: '📷', bg: 'linear-gradient(145deg, #94a3b8, #334155)',
    open(screen, P) {
      const W = 262, VH = 330;
      const canvas = h('canvas', { width: W * 2, height: VH * 2 });
      const g = canvas.getContext('2d');
      const FILTERS = [['Normal', 'none'], ['Noir', 'grayscale(1) contrast(1.15)'], ['Warm', 'sepia(.55) saturate(1.3)'], ['Pop', 'saturate(1.9) contrast(1.1)'], ['Fade', 'contrast(.8) brightness(1.15) saturate(.8)']];
      let f = 0, flash = h('div.flash');
      const src = () => document.getElementById('game');
      const crop = (c, w, hgt) => {
        const s = src(), r = Math.max(w / s.width, hgt / s.height);
        const sw = w / r, sh = hgt / r;
        c.drawImage(s, (s.width - sw) / 2, (s.height - sh) / 2, sw, sh, 0, 0, w, hgt);
      };
      const thumb = h('button.last', { onclick: () => P.open('photos'), title: 'Photos' });
      const refreshThumb = () => { const p = photos[0]; thumb.style.backgroundImage = p ? `url(${p.url})` : 'none'; };
      const chips = h('div.filters', FILTERS.map(([n], i) => h('button' + (i === f ? '.on' : ''), { onclick: () => { f = i; chips.querySelectorAll('button').forEach((b, k) => b.classList.toggle('on', k === i)); canvas.style.filter = FILTERS[i][1]; } }, n)));
      const shutter = h('button.shutter', { 'aria-label': 'Take photo', onclick: () => {
        const out = document.createElement('canvas');
        out.width = 720; out.height = Math.round(720 * VH / W);
        const c = out.getContext('2d');
        c.filter = FILTERS[f][1];
        crop(c, out.width, out.height);
        photos.unshift({ url: out.toDataURL('image/jpeg', 0.85), at: Date.now() });
        photos.length = Math.min(photos.length, 24);
        flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
        refreshThumb();
        Phone.event('photo');
      } }, h('i'));
      screen.append(h('div.camera', h('div.view', canvas, flash, h('div.grid3')), chips, h('div.controls', thumb, shutter, h('span', ''))));
      refreshThumb();
      return { tick() { crop(g, W * 2, VH * 2); } };
    },
  });

  Phone.register({
    id: 'photos', name: 'Photos', icon: '🖼️', bg: 'linear-gradient(145deg, #f472b6, #7c3aed)',
    open(screen, P) {
      const body = h('div.photos');
      screen.append(body);
      let viewing = null;
      const draw = () => {
        if (viewing !== null && photos[viewing]) {
          const p = photos[viewing];
          body.replaceChildren(h('header', h('button.back', { onclick: () => { viewing = null; draw(); } }, '‹'), h('strong', clock(p.at))),
            h('img.big', { src: p.url }), h('div.pactions',
              h('a.btn', { href: p.url, download: `stickphoto-${p.at}.jpg` }, '⬇ Save'),
              h('button', { onclick: () => { photos.splice(viewing, 1); viewing = null; draw(); } }, '🗑 Delete')));
          return;
        }
        body.replaceChildren(h('header', h('strong', 'Photos'), h('span', photos.length + ' photos')),
          photos.length ? h('div.pgrid', photos.map((p, i) => h('button', { style: { backgroundImage: `url(${p.url})` }, onclick: () => { viewing = i; draw(); } }))) : h('p.phint', 'Nothing here. Open the Camera app and take something.'));
      };
      draw();
      return {};
    },
  });

  // ================================================================== Weather
  Phone.register({
    id: 'weather', name: 'Weather', icon: '⛅', bg: 'linear-gradient(145deg, #38bdf8, #1d4ed8)',
    open(screen) {
      const snowy = World.grip < 1, night = World.dark;
      const x = here ? here.player.x : 0;
      const place = typeLabel(x);
      const base = snowy ? -5 : night ? 14 : 23;
      const r = (seed) => { const s = Math.sin(seed * 12.9898 + Math.floor(Date.now() / 3600000) * 78.233) * 43758.5453; return s - Math.floor(s); };
      const icon = (v) => snowy ? (v < 0.5 ? '🌨️' : '❄️') : night ? (v < 0.6 ? '🌙' : '☁️') : (v < 0.5 ? '☀️' : v < 0.8 ? '⛅' : '🌧️');
      const hour = new Date().getHours();
      const cond = snowy ? 'Snowing' : night ? 'Clear night' : 'Sunny spells';
      screen.append(h('div.weather' + (night ? '.night' : snowy ? '.snow' : ''),
        h('header', h('strong', place), h('span', 'My location')),
        h('div.now', h('b', icon(0.1)), h('strong', base + Math.round(r(1) * 3) + '°'), h('span', cond), h('em', `H ${base + 5}°  L ${base - 6}°`)),
        h('div.hours', Array.from({ length: 7 }, (_, i) => h('div', h('span', i ? ((hour + i) % 24) + ':00' : 'Now'), h('b', icon(r(i + 5))), h('strong', base + Math.round(r(i + 20) * 4 - 1) + '°')))),
        h('div.days', ['Today', 'Mon', 'Tue', 'Wed', 'Thu'].map((d, i) => h('div', h('span', d), h('b', icon(r(i + 40))), h('em', `${base - 6 + Math.round(r(i + 60) * 2)}°`), h('strong', `${base + 3 + Math.round(r(i + 80) * 4)}°`)))),
        h('div.facts', h('div', h('span', 'WIND'), h('strong', Math.round(8 + r(3) * 14) + ' km/h')), h('div', h('span', 'GRIP'), h('strong', snowy ? 'Icy' : 'Good')), h('div', h('span', 'UV'), h('strong', night ? '0' : String(Math.round(2 + r(4) * 7)))))));
    },
  });

  // ================================================================== Notes
  Phone.register({
    id: 'notes', name: 'Notes', icon: '📝', bg: 'linear-gradient(145deg, #fde047, #ca8a04)',
    open(screen, P) {
      let list = P.store.get('notes', [{ id: 1, text: 'Welcome to Notes\nThings to do:\n- buy a car\n- not get arrested' }]);
      let editing = null;
      const body = h('div.notes');
      screen.append(body);
      const saveAll = () => P.store.set('notes', list);
      const draw = () => {
        if (editing) {
          const n = list.find(x => x.id === editing);
          const area = h('textarea', { placeholder: 'Write something…' });
          area.value = n.text;
          area.onkeydown = e => e.stopPropagation();
          area.oninput = () => { n.text = area.value; saveAll(); };
          body.replaceChildren(h('header', h('button.back', { onclick: () => { if (!n.text.trim()) list = list.filter(x => x !== n); saveAll(); editing = null; draw(); } }, '‹ Notes'), h('button', { onclick: () => { list = list.filter(x => x !== n); saveAll(); editing = null; draw(); } }, '🗑')), area);
          area.focus();
          return;
        }
        body.replaceChildren(h('header', h('strong', 'Notes'), h('button', { onclick: () => { const id = Date.now(); list.unshift({ id, text: '' }); editing = id; draw(); } }, '＋')),
          list.map(n => { const [first, ...rest] = (n.text || 'New note').split('\n'); return h('button.pnote', { onclick: () => { editing = n.id; draw(); } }, h('strong', first || 'New note'), h('span', rest.join(' ').slice(0, 60) || 'No more text')); }),
          !list.length ? h('p.phint', 'No notes. Tap ＋.') : null);
      };
      draw();
      return {};
    },
  });

  // ================================================================== Calculator
  Phone.register({
    id: 'calc', name: 'Calculator', icon: '🧮', bg: 'linear-gradient(145deg, #475569, #0f172a)',
    open(screen) {
      let cur = '0', acc = null, op = null, fresh = true, expr = '';
      const display = h('div.disp', h('small', ''), h('strong', '0'));
      const show = () => { display.lastChild.textContent = cur.length > 11 ? Number(cur).toExponential(4) : cur; display.firstChild.textContent = expr; };
      const calc = (a, b, o) => (o === '+' ? a + b : o === '−' ? a - b : o === '×' ? a * b : o === '÷' ? (b === 0 ? NaN : a / b) : b);
      const press = k => {
        if (/\d/.test(k)) { cur = fresh || cur === '0' ? k : cur + k; fresh = false; }
        else if (k === '.') { if (fresh) { cur = '0.'; fresh = false; } else if (!cur.includes('.')) cur += '.'; }
        else if (k === 'C') { cur = '0'; acc = op = null; fresh = true; expr = ''; }
        else if (k === '±') cur = String(-Number(cur));
        else if (k === '%') cur = String(Number(cur) / 100);
        else if (k === '=') { if (op) { const r = calc(acc, Number(cur), op); expr = `${acc} ${op} ${cur} =`; cur = Number.isNaN(r) ? 'Error' : String(+r.toPrecision(10)); acc = op = null; fresh = true; } }
        else { if (op && !fresh) { const r = calc(acc, Number(cur), op); cur = Number.isNaN(r) ? 'Error' : String(+r.toPrecision(10)); } acc = Number(cur); op = k; expr = `${cur} ${k}`; fresh = true; }
        show();
      };
      const keys = ['C', '±', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '0', '.', '='];
      screen.append(h('div.calc', display, h('div.pkeys', keys.map(k => h('button' + (/[÷×−+=]/.test(k) ? '.op' : /[C±%]/.test(k) ? '.fn' : '') + (k === '0' ? '.zero' : ''), { onclick: () => press(k) }, k)))));
      show();
      return {};
    },
  });

  // ================================================================== Snake
  Phone.register({
    id: 'snake', name: 'Snake', icon: '🐍', bg: 'linear-gradient(145deg, #84cc16, #3f6212)',
    open(screen, P) {
      const N = 15, S = 17;
      const canvas = h('canvas', { width: N * S, height: N * S });
      const g = canvas.getContext('2d');
      const score = h('strong', '0'), best = h('span', 'Best ' + P.store.get('snake', 0));
      let snake, dir, nextDir, food, dead, acc, points, running = false;
      const reset = () => { snake = [[7, 7], [6, 7], [5, 7]]; dir = nextDir = [1, 0]; dead = false; acc = 0; points = 0; running = false; place(); score.textContent = '0'; };
      const place = () => { do { food = [rnd(0, N - 1), rnd(0, N - 1)]; } while (snake.some(s => s[0] === food[0] && s[1] === food[1])); };
      const turn = (dx, dy) => { if (dx !== -dir[0] || dy !== -dir[1]) nextDir = [dx, dy]; running = true; };
      const keys = e => {
        const map = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
        if (map[e.code]) { e.preventDefault(); if (dead) reset(); turn(...map[e.code]); }
      };
      addEventListener('keydown', keys);
      const step = () => {
        dir = nextDir;
        const head = [snake[0][0] + dir[0], snake[0][1] + dir[1]];
        if (head[0] < 0 || head[1] < 0 || head[0] >= N || head[1] >= N || snake.some(s => s[0] === head[0] && s[1] === head[1])) {
          dead = true;
          if (points > P.store.get('snake', 0)) { P.store.set('snake', points); best.textContent = 'Best ' + points; }
          return;
        }
        snake.unshift(head);
        if (head[0] === food[0] && head[1] === food[1]) { points++; score.textContent = points; place(); } else snake.pop();
      };
      const draw = () => {
        g.fillStyle = '#14301a'; g.fillRect(0, 0, N * S, N * S);
        g.fillStyle = 'rgba(255,255,255,.04)';
        for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) if ((x + y) % 2) g.fillRect(x * S, y * S, S, S);
        g.fillStyle = '#ef4444'; g.beginPath(); g.arc(food[0] * S + S / 2, food[1] * S + S / 2, S / 2 - 3, 0, 7); g.fill();
        snake.forEach((s, i) => { g.fillStyle = i ? '#86efac' : '#bef264'; g.fillRect(s[0] * S + 1, s[1] * S + 1, S - 2, S - 2); });
        if (dead || !running) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, N * S, N * S); g.fillStyle = '#fff'; g.font = 'bold 18px sans-serif'; g.textAlign = 'center'; g.fillText(dead ? 'Game over' : 'Tap or press a key', N * S / 2, N * S / 2); g.font = '12px sans-serif'; if (dead) g.fillText('score ' + points, N * S / 2, N * S / 2 + 20); g.textAlign = 'start'; }
      };
      const pad = h('div.dpad', h('button.u', { onclick: () => { if (dead) reset(); turn(0, -1); } }, '▲'), h('button.l', { onclick: () => { if (dead) reset(); turn(-1, 0); } }, '◀'), h('button.r', { onclick: () => { if (dead) reset(); turn(1, 0); } }, '▶'), h('button.d', { onclick: () => { if (dead) reset(); turn(0, 1); } }, '▼'));
      reset();
      screen.append(h('div.snake', h('header', h('strong', 'Snake'), score, best), canvas, pad));
      return { tick(dt) { if (running && !dead) { acc += dt; const speed = Math.max(0.06, 0.16 - points * 0.003); while (acc > speed) { acc -= speed; step(); } } draw(); }, destroy() { removeEventListener('keydown', keys); } };
    },
  });

  // ================================================================== Settings
  Phone.register({
    id: 'settings', name: 'Settings', icon: '⚙️', bg: 'linear-gradient(145deg, #9ca3af, #4b5563)',
    open(screen, P) {
      const body = h('div.settings');
      screen.append(body);
      const draw = () => {
        const cur = P.store.get('wallpaper', 0);
        body.replaceChildren(h('header', h('strong', 'Settings')),
          h('h4', 'Wallpaper'),
          h('div.walls', P.WALLPAPERS.map(([name, css], i) => h('button' + (i === cur ? '.on' : ''), { title: name, style: { background: css }, onclick: () => { P.store.set('wallpaper', i); draw(); } }))),
          h('label.prow', h('span', 'Mute notifications'), h('input', { type: 'checkbox', checked: P.store.get('mute', false) || null, onchange: e => P.store.set('mute', e.target.checked) })),
          h('div.prow', h('span', 'Battery'), h('strong', Math.round(P.battery) + '%')),
          h('div.prow', h('span', 'Photos stored'), h('strong', photos.length)),
          h('div.prow', h('span', 'Software'), h('strong', 'StickOS 1.0')),
          h('button.danger', { onclick: () => { P.store.set('notes', undefined); P.store.set('tok', undefined); P.store.set('coin', undefined); P.store.set('snake', 0); P.say('Erased. Reload the game to finish.'); } }, 'Erase app data'),
          h('p.phint', Device.text('Press P to open or close the phone. Esc goes back.')));
      };
      draw();
      return {};
    },
  });
})();
