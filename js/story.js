// Story Mode: "The Long Way Home". Twenty-five chapters on their own map (the valley of Kravix).
//
// A chapter is a list of steps (the main story) plus a few side jobs and things to find. Each kind
// of step (talk to someone, deliver something, win a race, lose the police...) is defined in
// story-steps.js; this file runs them, and owns everything around them: the people in the story,
// their conversations, the objective box, chapter cards, and remembering exactly where you are
// (every few seconds, in localStorage) so you can carry on later, or take it with you as a file.
const Story = (() => {
  const KEY = 'kravix.story';
  const KIND = 'kravix-story-save';
  const VERSION = 1;
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const TYPE_SPEED = 52;            // letters a second in conversations
  const TALK_REACH = 72;
  const AUTOSAVE = 3;               // seconds between saves
  const DIFF = {                    // police, how tough fights are, how long timers run
    relaxed: { police: 'veryeasy', foe: 0.75, time: 1.3, label: 'Relaxed' },
    normal: { police: 'easy', foe: 1, time: 1, label: 'Normal' },
    tough: { police: 'medium', foe: 1.3, time: 0.85, label: 'Tough' },
  };

  let active = false;
  let S = null;                     // the save: everything needed to carry on exactly here
  let me = null;                    // your body
  let flying = null;                // the plane you are flying, if any
  let main = null;                  // the main track: { id, steps, i, data, rt, entered, wait }
  let sides = [];                   // side jobs that are open
  const cast = new Map();           // id -> { id, def, body, room, mode, ... }
  let dlg = null, queue = [];       // the conversation on screen, and the ones waiting
  let card = null;                  // a chapter card covering the screen
  let fade = null;                  // fading to black and back
  let letter = null, credits = null;
  let saveIn = AUTOSAVE, hudIn = 0, sinceStart = 0;
  let lastDead = false, lastServing = false;
  const keys = { useHeld: false, crouch: false, run: false };
  let ui = null;
  let foeTag = 0;

  // ------------------------------------------------------------------ definitions
  const chapters = () => StoryData.chapters;
  const chapter = () => chapters()[S.ch] || null;
  // A chapter can bring its own minor characters (people: {...}) and places (places: {...}).
  const castDef = id => (id === 'you' ? { name: S ? S.name : 'You', color: '#15151a', face: '🙂', you: true, acc: S && S.look }
    : (chapter() && chapter().people && chapter().people[id]) || StoryData.cast[id]) || { name: id, color: '#555', face: '🙂' };
  const fill = text => Device.text(String(text ?? '')).replace(/\{name\}/g, S ? S.name : 'you');
  const diff = () => DIFF[S && S.diff] || DIFF.normal;

  // ------------------------------------------------------------------ places
  // A place is a street position, or a spot inside a building, at home, or in the prison:
  //   { x, room: null | { kind: 'home' } | { kind: 'building', bx, floor } | { kind: 'prison' }, label }
  function where(spec, inChapter = null) {
    if (spec === null || spec === undefined) return null;
    if (typeof spec === 'number') return { x: spec, room: null, label: World.areaName(spec) };
    if (typeof spec === 'object' && spec.who) {
      const c = cast.get(spec.who);
      return c ? { x: c.body.x, room: c.room, label: fill(castDef(spec.who).name), who: spec.who } : null;
    }
    const ctx = inChapter || (S && chapter());
    const local = typeof spec === 'string' && ctx && ctx.places && ctx.places[spec];
    const p = typeof spec === 'string' ? (local || StoryData.places[spec] || (World.landmark(spec) ? { lm: spec } : null)) : spec;
    if (!p) { console.warn('Story: unknown place', spec); return null; }
    let base = 0, label = p.label;
    if (p.lm) { const l = World.landmark(p.lm); if (!l) return null; base = l.x; }
    else if (p.shop) { const s = World.shops.find(s => s.type === p.shop); if (!s) return null; base = s.x; label = label || (Work.PLACES[p.shop] && Work.PLACES[p.shop].name); }
    else if (p.home) base = World.house;
    else if (p.prison) { const c = World.prisonsIn(-50000, 80000)[0]; base = c ? c.x0 : 0; }
    else base = p.x || 0;
    const x = base + (p.dx || 0);
    let room = null;
    if (p.home) room = { kind: 'home' };
    else if (p.prison) room = { kind: 'prison' };
    else if (p.inside) room = { kind: 'building', bx: base, floor: p.floor || 0 };
    return { x, room, label: fill(label || World.areaName(x)) };
  }

  // The name of a building, from its type (June's Diner, Rosa's store) or the x of its door.
  let buildingNames = null;
  function buildingName(typeOrX) {
    if (!buildingNames) {
      buildingNames = {};
      for (const p of Object.values(StoryData.places)) {
        const type = p.lm || p.shop;
        if (type && (p.inside || p.shop) && p.label && !buildingNames[type]) buildingNames[type] = p.label;
      }
    }
    let type = typeOrX;
    if (typeof typeOrX === 'number') {
      // A landmark of the story's own (Harmon's barn, Vane's hangar) goes by the name the story gives it.
      for (const p of Object.values(StoryData.places)) {
        if (!p.lm || !p.inside || !p.label) continue;
        const l = World.landmark(p.lm);
        if (l && Math.abs(l.x - typeOrX) < 2) return fill(p.label);
      }
      const b = World.shops.find(s => Math.abs(s.x - typeOrX) < 2) || World.buildingNear(typeOrX);
      type = b && b.type;
    }
    if (!type) return null;
    const name = buildingNames[type] || (Work.PLACES[type] && Work.PLACES[type].name);
    return name ? fill(name) : null;
  }

  // Which layer a body is in, as a room: null = the street.
  function roomOf(body) {
    if (body.inHome) return { kind: 'home' };
    if (body.inPrison) return { kind: 'prison' };
    if (body.inShop && body.building) return { kind: 'building', bx: body.building.x, floor: body.floor || 0 };
    return null;
  }
  const sameRoom = (a, b) => (!a && !b) || (a && b && a.kind === b.kind && (a.kind !== 'building' || (Math.abs(a.bx - b.bx) < 2 && (a.floor || 0) === (b.floor || 0))));
  const sameBuilding = (a, b) => a && b && a.kind === 'building' && b.kind === 'building' && Math.abs(a.bx - b.bx) < 2;
  const subjectX = () => (flying ? flying.x : me ? me.x : 0);

  // Are you at this place (within reach), in the right room? `how`: 'car', 'foot', 'plane' or anything.
  function isAt(spec, reach = 90, how = null) {
    const w = spec && spec.x !== undefined && spec.room !== undefined ? spec : where(spec);
    if (!w || !me) return false;
    if (how === 'car' && !Cars.driving) return false;
    if (how === 'foot' && (Cars.driving || flying)) return false;
    if (how === 'plane' && !flying) return false;
    if (flying) return !w.room && Math.abs(flying.x - w.x) < reach;
    if (!sameRoom(roomOf(me), w.room)) return false;
    return Math.abs(World.dx(me.x, w.x)) < reach;
  }

  // ------------------------------------------------------------------ the people in the story
  function bodyFor(id) {
    const def = castDef(id);
    const body = Player.create(0, { color: def.color || '#555' });
    body.hat = def.hat || null;
    body.size = def.size || 1;
    body.accessory = StoryArt.accessory(def.acc, def);
    body.facing = -1;
    return body;
  }

  // Put a body into a room (or out on the street) at x.
  function putIn(body, x, room) {
    Object.assign(body, { x, vx: 0, vy: 0, grounded: true, stun: 0, spin: 0, inHome: false, inPrison: false, inShop: null, building: null, floor: 0, floorY: null });
    if (room && room.kind === 'building') {
      const thing = World.itemAt(room.bx) || World.shops.find(s => Math.abs(s.x - room.bx) < 2);
      if (thing) {
        const b = Shop.plan(thing);
        body.x = clamp(x, b.x - b.half + 20, b.x + b.half - 20);
        Shop.move(body, b, Math.min(room.floor || 0, b.floors - 1));
        return;
      }
    }
    body.y = World.groundY(x);
    if (room && room.kind === 'home') body.inHome = true;
    if (room && room.kind === 'prison') body.inPrison = true;
  }

  // spec: a place, or { at, mode: 'idle' | 'lie' | 'sit' | 'hidden', face, name }
  function placeCast(id, spec) {
    if (spec === null || spec === false) { cast.delete(id); return; }
    const opts = typeof spec === 'object' && !Array.isArray(spec) && (spec.at !== undefined) ? spec : { at: spec };
    const w0 = where(opts.at);
    if (!w0) return;
    const w = opts.dx ? { ...w0, x: w0.x + opts.dx } : w0;   // { at: 'storeDoor', dx: 90 }: a little to one side
    let c = cast.get(id);
    if (!c) { c = { id, def: castDef(id), body: bodyFor(id), mode: 'idle', chat: 0 }; cast.set(id, c); }
    c.spec = opts;
    c.mode = opts.mode || 'idle';
    c.goal = null;
    c.room = w.room;
    putIn(c.body, w.x, w.room);
    c.body.facing = opts.face || (me ? Math.sign(World.dx(w.x, me.x)) || -1 : -1);
    c.body.hat = opts.hat !== undefined ? opts.hat : c.def.hat || null;
    c.body.spin = c.mode === 'lie' ? -Math.PI / 2 : 0;
  }

  // Who should be where: the chapter's people, then the open side jobs', then the main step's.
  function wantedCast() {
    const ch = chapter();
    const out = {};
    if (!ch) { if (S && S.postgame && StoryData.epilogue) Object.assign(out, StoryData.epilogue.cast); return out; }
    Object.assign(out, ch.cast || {});
    // A step with `who` and `at` (talk to Milo at the garage) puts that person there.
    const add = st => { if (!st) return; if (st.who && st.at !== undefined && st.type !== 'tail') out[st.who] = st.at; if (st.cast) Object.assign(out, st.cast); };
    for (const t of sides) add(t.steps[t.i]);
    const cur = main && !main.done ? main.steps[main.i] : null;
    add(cur);
    // The person you are walking with, or flying, stays where they are when the step begins (the step takes them from there).
    const carried = cur && (cur.type === 'escort' ? cur.who : cur.type === 'fly' ? cur.passenger : null);
    if (carried && cast.get(carried) && !(cur.cast && carried in cur.cast)) out[carried] = cast.get(carried).spec;
    for (const k of Object.keys(out)) if (out[k] === null) delete out[k];
    return out;
  }
  function refreshCast(force = false) {
    const want = wantedCast();
    for (const id of [...cast.keys()]) {
      const c = cast.get(id);
      if (!(id in want) && !c.script) cast.delete(id);
    }
    for (const [id, spec] of Object.entries(want)) {
      const c = cast.get(id);
      if (c && c.script) continue;   // a step is moving them about
      if (!force && c && JSON.stringify(c.spec) === JSON.stringify(typeof spec === 'object' && spec.at !== undefined ? spec : { at: spec })) continue;
      placeCast(id, spec);
    }
  }

  function updateCast(dt) {
    for (const c of cast.values()) {
      const b = c.body;
      if (c.mode === 'hidden') continue;
      if (c.mode === 'lie') {
        b.spin = -Math.PI / 2; b.grounded = true; Player.update(b, { move: 0 }, dt); b.spin = -Math.PI / 2;
        // up on the bed, in a hospital (or as high as the step says: { mode: 'lie', lift: 16 })
        const lift = c.spec && c.spec.lift !== undefined ? c.spec.lift : b.inShop === 'hospital' ? 16 : 0;
        b.y -= lift;
        continue;
      }
      const intent = { move: 0, run: false, crouch: c.mode === 'sit' };
      if (c.goal !== null && c.goal !== undefined) {
        const gap = World.dx(b.x, c.goal);
        // A scene's walk-on hurries over long distances; someone a step is moving (a tail, an escort) keeps the pace it was given.
        if (Math.abs(gap) > 6) { intent.move = Math.sign(gap); intent.run = c.run || (!c.script && Math.abs(gap) > 400); }
        else { c.goal = null; if (c.arrive) { const f = c.arrive; c.arrive = null; f(); } }
      } else if (me && sameRoom(roomOf(me), c.room) && Math.abs(World.dx(b.x, me.x)) < 260) {
        intent.face = Math.sign(World.dx(b.x, me.x)) || b.facing;
      }
      if (c.speed) b.speedScale = c.speed;
      Player.update(b, intent, dt);
    }
  }

  // Someone in the story, close enough to talk to.
  function castNear(player) {
    let best = null, gap = TALK_REACH;
    for (const c of cast.values()) {
      if (c.mode === 'hidden' || c.noTalk || !sameRoom(roomOf(player), c.room)) continue;
      const d = Math.abs(World.dx(player.x, c.body.x));
      if (d < gap && Math.abs(c.body.y - player.y) < 60) { best = c; gap = d; }
    }
    return best;
  }

  // ------------------------------------------------------------------ conversations
  // lines: ['nana', 'text'], ['you', 'text'], ['*', 'narration'], or an action object:
  //   { choice: [...], replies: [[lines], ...], flags: [...] }   { fade: 'caption', time, tp: place }
  //   { time: 'night' } { weather: 'rain' } { go: id, to: place } { show: id, at: place } { hide: id }
  //   { lie: id } { stand: id } { flag: 'name' } { sfx: 'door' } { shake: 6 } { wait: 1 } { money: 100 }
  //   { give: 'medkit' } { sms: {...} } { news: {...} } { boom: place } { cast: { id: place } }
  function say(lines, opts = {}) {
    const list = (Array.isArray(lines) ? lines : []).filter(Boolean);
    if (!list.length) { if (opts.done) opts.done(); return; }
    const entry = { lines: list.slice(), i: -1, shown: 0, radio: Boolean(opts.radio), shout: Boolean(opts.shout), done: opts.done || null, wait: 0, timer: 0 };
    // A real conversation cuts a phone call short (a call never waits in front of one).
    if (dlg && dlg.radio && !entry.radio) {
      const cut = dlg;
      dlg = null;
      queue = queue.filter(q => !q.radio);
      if (cut.done) cut.done();
    }
    if (dlg) { queue.push(entry); return; }
    dlg = entry;
    next();
  }

  function next() {
    if (!dlg) return;
    while (true) {
      dlg.i++;
      dlg.shown = 0;
      dlg.timer = 0;
      dlg.choices = null;
      if (dlg.i >= dlg.lines.length) { endTalk(); return; }
      const line = dlg.lines[dlg.i];
      if (Array.isArray(line)) { Sound.play('blip', voiceOf(line[0])); return; }
      if (line.choice) { dlg.choices = line; return; }
      if (act(line)) return;   // something that takes time
    }
  }

  function endTalk() {
    const done = dlg && dlg.done;
    dlg = null;
    if (queue.length) { dlg = queue.shift(); next(); }
    if (done) done();
  }

  const voiceOf = who => (who === '*' ? 300 : who === 'you' ? 420 : castDef(who).voice || 420);

  // Does an action object; true if the conversation should wait for it.
  function act(a) {
    if (a.wait) { dlg.wait = a.wait; return true; }
    if (a.fade) {
      const d = dlg;
      startFade(fill(a.fade), a.hold || (typeof a.time === 'number' ? a.time : 2.2), () => { if (a.tp) teleport(a.tp); if (a.set) applyActs(a.set); }, () => { if (dlg === d) { d.wait = 0; next(); } });
      dlg.wait = Infinity;
      return true;
    }
    applyActs(a);
    return false;
  }
  function applyActs(a) {
    if (a.time) setTime(a.time);
    if (a.weather !== undefined) setWeather(a.weather);
    if (a.show) placeCast(a.show, a.at !== undefined ? { at: a.at, mode: a.mode, dx: a.dx } : a.spec);
    if (a.hide) { const c = cast.get(a.hide); if (c) c.mode = 'hidden'; }
    if (a.unhide) { const c = cast.get(a.unhide); if (c) c.mode = 'idle'; }
    if (a.go) { const c = cast.get(a.go); const w = where(a.to); if (c && w) { c.goal = w.x; c.run = Boolean(a.run); } }
    if (a.lie) { const c = cast.get(a.lie); if (c) c.mode = 'lie'; }
    if (a.stand) { const c = cast.get(a.stand); if (c) { c.mode = 'idle'; c.body.spin = 0; } }
    if (a.face) { const c = cast.get(a.face); if (c) c.body.facing = a.dir || (me ? Math.sign(World.dx(c.body.x, me.x)) || 1 : 1); }
    if (a.cast) for (const [id, spec] of Object.entries(a.cast)) placeCast(id, spec);
    if (a.flag) for (const f of [].concat(a.flag)) S.flags[f] = true;
    if (a.unflag) for (const f of [].concat(a.unflag)) delete S.flags[f];
    if (a.sfx) Sound.play(a.sfx);
    if (a.shake) Crash.bump(a.shake);
    if (a.money) reward({ money: a.money });
    if (a.give) reward({ items: [].concat(a.give) });
    if (a.reward) reward(a.reward);
    if (a.sms) text(a.sms);
    if (a.news) news(a.news);
    if (a.tp && !a.fade) teleport(a.tp);
    if (a.boom) { const w = where(a.boom); if (w) { Crash.boom(w.x, World.groundY(w.x) - 30, 0.6); Crash.bump(14); } }
    if (a.wanted !== undefined) Wanted.set(a.wanted);
    if (a.heal) NPCs.fill();
    if (a.look !== undefined) setLook(a.look);
    if (a.plane) lendPlane(a.plane === true ? {} : a.plane);
  }

  // What you are wearing over your head: null, 'hood', 'scrubs', 'cap'... (a disguise; it stays in the save).
  function setLook(kind) {
    if (!S) return;
    S.look = kind || null;
    if (me) me.accessory = StoryArt.accessory(S.look);
  }

  function advance() {
    if (!dlg || dlg.radio) return;
    if (dlg.choices) return;
    const line = dlg.lines[dlg.i];
    if (!Array.isArray(line)) return;
    const text = fill(line[1]);
    if (dlg.shown < text.length) dlg.shown = text.length;
    else next();
  }

  function choose(n) {
    if (!dlg || !dlg.choices) return;
    const c = dlg.choices;
    if (n < 0 || n >= c.choice.length) return;
    if (c.flags && c.flags[n]) S.flags[c.flags[n]] = true;
    if (c.set) S.flags[c.set] = n;
    const reply = (c.replies && c.replies[n]) || [];
    dlg.lines.splice(dlg.i + 1, 0, ['you', c.choice[n]], ...reply);
    dlg.choices = null;
    next();
  }

  function updateTalk(dt) {
    if (!dlg) return;
    if (dlg.wait > 0) { if (dlg.wait !== Infinity && (dlg.wait -= dt) <= 0) { dlg.wait = 0; next(); } return; }
    const line = dlg.lines[dlg.i];
    if (!Array.isArray(line)) return;
    const len = fill(line[1]).length;
    dlg.shown = Math.min(len, dlg.shown + TYPE_SPEED * dt * (dlg.radio ? 1.15 : 1));
    if (dlg.radio && dlg.shown >= len && (dlg.timer += dt) > 1.4 + len * 0.025) next();
  }

  // ------------------------------------------------------------------ the screen: boxes, cards, fades
  function build() {
    if (ui) return;
    const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
    ui = {};
    ui.hud = h('div', '', '<div class="sh-ch"></div><div class="sh-goal"><i>&#9656;</i><span></span><em></em></div><div class="sh-hint"></div><div class="sh-way"></div><ul class="sh-sides"></ul>');
    ui.hud.id = 'story-hud';
    ui.talk = h('div', '', '<canvas width="130" height="140"></canvas><div class="st-body"><b class="st-name"></b><p class="st-text"></p><div class="st-choices"></div><span class="st-hint">E / Space &#9656;</span></div>');
    ui.talk.id = 'story-talk';
    ui.toasts = h('div'); ui.toasts.id = 'story-toasts';
    ui.banner = h('div', '', '<b></b><span></span>'); ui.banner.id = 'story-banner';
    ui.card = h('div'); ui.card.id = 'story-card';
    ui.fade = h('div', '', '<span></span>'); ui.fade.id = 'story-fade';
    ui.letter = h('div'); ui.letter.id = 'story-letter';
    ui.credits = h('div'); ui.credits.id = 'story-credits';
    ui.flash = h('div'); ui.flash.id = 'story-flash';
    for (const el of [ui.hud, ui.talk, ui.toasts, ui.banner, ui.card, ui.fade, ui.letter, ui.credits, ui.flash]) { el.hidden = true; document.body.append(el); }
    ui.toasts.hidden = false;
    ui.talk.addEventListener('mousedown', e => { e.stopPropagation(); e.preventDefault(); if (!e.target.closest('button')) advance(); });
    ui.card.addEventListener('mousedown', e => e.stopPropagation());
    ui.letter.addEventListener('mousedown', e => e.stopPropagation());
    ui.credits.addEventListener('mousedown', e => e.stopPropagation());
    // Number keys pick an answer while there is a question on screen (before the hotbar sees them).
    addEventListener('keydown', e => {
      if (!active) return;
      if (dlg && dlg.choices) {
        const n = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3 }[e.code];
        if (n !== undefined) { e.stopImmediatePropagation(); e.preventDefault(); choose(n); }
      }
      if ((card || letter) && (e.code === 'Enter' || e.code === 'Space') && !e.repeat) { e.preventDefault(); if (card) closeCard(); else if (letter) closeLetter(); }
    }, true);
  }

  function toast(text, kind = '') {
    build();
    const el = document.createElement('div');
    el.className = 'st-toast ' + kind;
    el.textContent = fill(text);
    ui.toasts.append(el);
    setTimeout(() => el.classList.add('out'), 3000);
    setTimeout(() => el.remove(), 3700);
    while (ui.toasts.children.length > 3) ui.toasts.firstChild.remove();
  }

  let bannerTimer = 0;
  function banner(title, sub = '', kind = '') {
    build();
    ui.banner.className = kind;
    ui.banner.firstChild.textContent = title;
    ui.banner.lastChild.textContent = fill(sub);
    ui.banner.hidden = false;
    clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => { ui.banner.hidden = true; }, 2800);
  }

  function flash() {
    build();
    ui.flash.hidden = false;
    ui.flash.classList.remove('go');
    void ui.flash.offsetWidth;
    ui.flash.classList.add('go');
    setTimeout(() => { ui.flash.hidden = true; }, 700);
  }

  // A card over the whole screen: a chapter starting or ending. buttons: [[label, fn, primary]]
  function showCard(html, buttons, auto = 0, then = null) {
    build();
    card = { then, auto };
    ui.card.innerHTML = '<div class="sc-paper">' + html + '<div class="sc-buttons"></div></div>';
    const row = ui.card.querySelector('.sc-buttons');
    for (const [label, fn, primary] of buttons) {
      const b = document.createElement('button');
      b.textContent = label;
      if (primary) b.className = 'primary';
      b.onclick = () => { if (fn) fn(); else closeCard(); };
      row.append(b);
    }
    ui.card.hidden = false;
    ui.card.classList.remove('out');
  }
  function closeCard() {
    if (!card) return;
    const then = card.then;
    card = null;
    ui.card.classList.add('out');
    setTimeout(() => { if (!card) ui.card.hidden = true; }, 400);
    if (then) then();
  }

  function startFade(caption, hold, middle, done) {
    build();
    fade = { t: 0, hold, middle, done, caption, did: false };
    ui.fade.firstChild.textContent = caption || '';
    ui.fade.hidden = false;
    ui.fade.style.opacity = 0;
  }
  function updateFade(dt) {
    if (!fade) return;
    fade.t += dt;
    const IN = 0.7, OUT = 0.8, t = fade.t;
    let o;
    if (t < IN) o = t / IN;
    else if (t < IN + fade.hold) { o = 1; if (!fade.did) { fade.did = true; if (fade.middle) fade.middle(); } }
    else o = 1 - (t - IN - fade.hold) / OUT;
    ui.fade.style.opacity = clamp(o, 0, 1);
    ui.fade.firstChild.style.opacity = clamp(Math.min(t - IN * 0.6, IN + fade.hold - t + 0.2) * 2, 0, 1);
    if (t >= IN + fade.hold + OUT) {
      const f = fade;
      fade = null;
      ui.fade.hidden = true;
      if (!f.did && f.middle) f.middle();
      if (f.done) f.done();
    }
  }

  function showLetter(title, body, sign, done) {
    build();
    letter = { done };
    ui.letter.innerHTML = '<div class="sl-paper"><h3></h3><div class="sl-body"></div><p class="sl-sign"></p><button class="primary">Fold it away</button></div>';
    ui.letter.querySelector('h3').textContent = fill(title || '');
    const bodyEl = ui.letter.querySelector('.sl-body');
    for (const p of body || []) { const e = document.createElement('p'); e.textContent = fill(p); bodyEl.append(e); }
    ui.letter.querySelector('.sl-sign').textContent = fill(sign || '');
    ui.letter.querySelector('button').onclick = closeLetter;
    ui.letter.hidden = false;
  }
  function closeLetter() {
    if (!letter) return;
    const done = letter.done;
    letter = null;
    ui.letter.hidden = true;
    if (done) done();
  }

  function showCredits(lines, done) {
    build();
    credits = { done, t: 0 };
    const inner = (lines || []).map(l => (Array.isArray(l) ? `<div class="cr-row"><small>${esc(fill(l[0]))}</small><b>${esc(fill(l[1]))}</b></div>` : l.startsWith('#') ? `<h2>${esc(fill(l.slice(1)))}</h2>` : `<p>${esc(fill(l))}</p>`)).join('');
    ui.credits.innerHTML = `<div class="cr-roll">${inner}</div><button class="cr-skip">Skip ▸</button>`;
    ui.credits.querySelector('.cr-skip').onclick = endCredits;
    ui.credits.hidden = false;
    const roll = ui.credits.querySelector('.cr-roll');
    roll.style.animationDuration = Math.max(40, lines.length * 2.2) + 's';
    roll.addEventListener('animationend', endCredits);
  }
  function endCredits() {
    if (!credits) return;
    const done = credits.done;
    credits = null;
    ui.credits.hidden = true;
    if (done) done();
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ------------------------------------------------------------------ the world: time of day, weather, phone
  function setTime(name) { if (!S) return; S.world.theme = name; World.setTheme(name); }
  function setWeather(kind) { if (!S) return; S.world.weather = kind || null; World.setWeather(kind || null); }

  function text(sms) {
    if (!sms) return;
    const list = Array.isArray(sms) ? sms : [sms];
    for (const m of list) {
      const def = castDef(m.from);
      const entry = { who: 'story-' + m.from, name: fill(def.name), face: def.face || '🙂', hue: def.hue ?? 200, text: fill(m.text) };
      S.msgs.push(entry);
      if (S.msgs.length > 60) S.msgs.shift();
      Phone.event('story-text', { ...entry, replies: m.replies ? m.replies.map(([a, b]) => [fill(a), b ? fill(b) : null]) : null });
    }
  }
  function news(n) {
    if (!n) return;
    for (const a of Array.isArray(n) ? n : [n]) {
      const art = { cat: a.cat || 'local', head: fill(a.head), body: (a.body || []).map(fill), breaking: Boolean(a.breaking) };
      S.news.push(art);
      if (S.news.length > 30) S.news.shift();
      Phone.event('story-news', art);
    }
  }

  // ------------------------------------------------------------------ rewards
  function reward(r) {
    if (!r) return;
    if (r.money) { Phone.earn(r.money, 'Story: ' + (chapter() ? chapter().title : 'reward')); toast('+$' + r.money.toLocaleString(), 'money'); }
    for (const id of r.items || []) {
      if (!Inventory.add(id)) Loot.drop([{ id, n: 1 }], me.x, me.y - 30, me.inShop && me.building ? me.building.x : null, me.inShop ? me.floorY : null);
      else toast('Got: ' + ((Shop.itemById(id) || {}).name || id));
    }
    if (r.armor) NPCs.giveArmor(r.armor);
    if (r.knuckles) NPCs.arm(1.5);
    if (r.heal) NPCs.fill();
    if (r.car) giveCar(r.car);
  }

  function giveCar(spec) {
    const w = where(spec.at || subjectX() + 160) || { x: subjectX() + 160 };
    const car = Cars.spawnAt(spec.id, w.x, true);
    if (!car) return;
    car.owned = true;
    if (spec.color) car.color = spec.color;
    car.facing = spec.facing || 1;
    if (spec.name) car.storyName = spec.name;
    toast((spec.name ? spec.name + ': ' : '') + 'a ' + car.model.title + ' is yours', 'money');
  }

  // Sal's plane (or another the story lends you): parked, unlocked, yours to fly.
  //   tag: 'sal' (Sal's old crop duster), 'goose' (Milo's homemade Tin Goose), 'jet' (a private jet)
  const PLANE_PRESETS = { sal: { model: 'Crop Duster', at: 'salplane' }, goose: { model: 'Tin Goose', at: 'goose' }, jet: { model: 'Learjet 75', at: 'runway' } };
  function lendPlane(spec = {}) {
    const tag = spec.tag || 'sal', preset = PLANE_PRESETS[tag] || PLANE_PRESETS.sal;
    const w = where(spec.at || preset.at) || where('salplane') || { x: 12060 };
    let p = Planes.fleet.find(q => q.story === tag && !q.wrecked);
    if (p && p !== flying && Math.abs(p.x - w.x) > 1500 && Math.abs(subjectX() - p.x) > 2000) {
      // Sal flew it home: back on the strip, facing the way it was parked
      Object.assign(p, { x: w.x, y: World.groundY(w.x), speed: 0, throttle: 0, spool: 0, onGround: true, gear: true, pitch: 0, gamma: 0, fall: 0, stalled: false, disabled: false, facing: spec.facing || 1, drawFacing: spec.facing || 1 });
    }
    if (p) return p;
    const names = PlaneModels.MODELS.map(m => m.name);
    let index = typeof spec.model === 'number' ? spec.model : names.indexOf(spec.model || preset.model);
    if (index < 0) index = names.indexOf('Learjet 75');
    p = Planes.spawnAt(index, w.x);
    if (!p) return null;
    Object.assign(p, { permitted: true, story: tag, facing: spec.facing || 1, drawFacing: spec.facing || 1, aboard: 1 });
    return p;
  }

  function teleport(spec) {
    const w = where(spec);
    if (!w || !me) return;
    if (Cars.driving) Cars.exit(me);
    putIn(me, w.x, w.room);
    me.facing = 1;
  }

  // ------------------------------------------------------------------ tracks and steps
  const TYPES = {};
  function defineType(name, handler) { TYPES[name] = handler; }
  const handlerOf = step => TYPES[step && step.type] || TYPES.scene;

  // What a step handler is given: the step, its saved data, its runtime things, and helpers.
  const api = {
    get me() { return me; }, get plane() { return flying; }, get story() { return S; },
    where, isAt, roomOf, sameRoom, fill, say, toast, banner, flash, reward, text, news, setTime, setWeather, teleport, lendPlane, setLook,
    get look() { return S ? S.look : null; },
    get diff() { return diff(); },
    castOf: id => cast.get(id) || null,
    placeCast, subjectX,
    keys,
    showLetter, showCredits, startFade,
    flag: name => S.flags[name],
    setFlag: (name, v = true) => { S.flags[name] = v; },
    near: (spec, reach = 90) => { const w = where(spec); return w ? Math.abs(World.dx(subjectX(), w.x)) < reach : false; },
    distTo: spec => { const w = where(spec); return w ? Math.abs(World.dx(subjectX(), w.x)) : Infinity; },
    foe: (spec, x, tag) => spawnFoe(spec, x, tag),
    foesLeft: tag => NPCs.people.filter(n => n.storyTag === tag && n.mood !== 'out').length,
    foesOf: tag => NPCs.people.filter(n => n.storyTag === tag),
    clearFoes: tag => NPCs.remove(n => n.storyTag === tag),
    newTag: () => 'f' + (++foeTag) + '_' + Math.random().toString(36).slice(2, 6),
    bodyFor, putIn,
    stat: (key, n = 1) => { S.stats[key] = (S.stats[key] || 0) + n; },
  };
  const context = t => Object.assign(Object.create(api), { step: t.steps[t.i], data: t.data, rt: t.rt, track: t });

  function makeTrack(id, steps, saved, side = null) {
    return { id, steps, side, i: saved ? saved.i : 0, data: saved && saved.data ? saved.data : null, done: Boolean(saved && saved.done), rt: {}, entered: false, wait: 0, retry: false };
  }

  function initData(t) {
    const step = t.steps[t.i];
    const h = handlerOf(step);
    t.data = Object.assign({}, h.init ? h.init(step, api) : {});
  }

  // A step begins (or carries on after loading): its scene first, then the step itself.
  function enterStep(t) {
    const step = t.steps[t.i];
    if (!step) return;
    if (!t.data) initData(t);
    t.entered = true;
    t.rt = {};
    const fresh = !t.data.started;
    t.data.started = true;
    if (t === main) checkpoint();
    if (step.time) setTime(step.time);
    if (step.weather !== undefined) setWeather(step.weather);
    refreshCast();
    if (fresh) {
      if (step.sms) text(step.sms);
      if (step.news) news(step.news);
      if (step.wanted !== undefined) Wanted.set(step.wanted);
      if (step.give) reward(step.give);
      if (step.look !== undefined) setLook(step.look);
      if (step.plane) lendPlane(step.plane === true ? {} : step.plane);
    } else if (step.plane) lendPlane(step.plane === true ? {} : step.plane);
    if (t.data.complete) {
      // You left during the lines after the step: play them again, so a choice made in them still counts.
      if (step.after) { t.wait = Infinity; say(step.after, { done: () => finishStep(t) }); return; }
      finishStep(t); return;
    }
    const go = () => {
      const h = handlerOf(step);
      if (h.enter) h.enter(context(t));
      if (step.radio && !t.data.radioDone) { t.data.radioDone = true; say(step.radio, { radio: true }); }
    };
    if (step.before && !t.data.intro) {
      t.wait = Infinity;
      say(step.before, { done: () => { t.data.intro = true; t.wait = 0; go(); save(); } });
    } else go();
  }

  function leaveStep(t) {
    const step = t.steps[t.i];
    const h = handlerOf(step);
    if (h.leave && t.entered) { try { h.leave(context(t)); } catch (e) { console.warn('story leave', e); } }
    t.entered = false;
  }

  function completeStep(t) {
    const step = t.steps[t.i];
    t.data.complete = true;
    leaveStep(t);
    save();
    if (step.after) { t.wait = Infinity; say(step.after, { done: () => finishStep(t) }); }
    else finishStep(t);
  }

  function finishStep(t) {
    const step = t.steps[t.i];
    t.wait = 0;
    if (step.flag) for (const f of [].concat(step.flag)) S.flags[f] = true;
    if (step.unflag) for (const f of [].concat(step.unflag)) delete S.flags[f];
    if (step.reward) reward(step.reward);
    if (step.smsAfter) text(step.smsAfter);
    if (step.newsAfter) news(step.newsAfter);
    if (step.timeAfter) setTime(step.timeAfter);
    if (step.lookAfter !== undefined) setLook(step.lookAfter);
    if (step.weatherAfter !== undefined) setWeather(step.weatherAfter);
    if (!step.quiet && !handlerOf(step).quiet) {
      Sound.play('done');
      if (t === main) toast('✓ ' + (step.doneText ? fill(step.doneText) : objectiveText(step, t.data)), 'done');
    }
    t.i++;
    t.data = null;
    t.entered = false;
    if (t.i >= t.steps.length) {
      t.done = true;
      if (t === main) { save(); endChapter(); return; }
      sideDone(t);
    } else {
      initData(t);
      enterStep(t);
    }
    refreshCast();
    save();
  }

  function failStep(t, reason) {
    const step = t.steps[t.i];
    leaveStep(t);
    banner('MISSION FAILED', reason || 'Try again', 'bad');
    Sound.play('spend');
    const fails = ((t.data && t.data.fails) || 0) + 1;
    initData(t);
    Object.assign(t.data, { started: true, intro: true, radioDone: true, fails });
    t.retry = true;
    t.wait = 2.5;
    if (step.retry) say(step.retry);
  }

  function sideDone(t) {
    const side = t.side;
    S.sides[side.id] = { i: t.i, data: null, done: true };
    if (side.reward) reward(side.reward);
    banner('SIDE JOB DONE', side.title, 'good');
    sides = sides.filter(s => s !== t);
    S.stats.sides = (S.stats.sides || 0) + 1;
  }

  function runTrack(t, dt) {
    if (t.done) return;
    const step = t.steps[t.i];
    if (!step) return;
    if (!t.entered && !t.wait) { enterStep(t); return; }
    if (t.wait) {
      if (t.wait === Infinity) return;
      if (t.retry && (NPCs.dead || (Prison.serving && step.type !== 'breakout'))) return;   // wait until you are back on your feet
      if ((t.wait -= dt) > 0) return;
      t.wait = 0;
      if (t.retry) { t.retry = false; t.entered = false; enterStep(t); }
      return;
    }
    if (t.data.complete) return;
    const h = handlerOf(step);
    let result;
    try { result = h.update ? h.update(context(t), dt) : true; } catch (e) { console.warn('story step', step.type, e); result = undefined; }
    if (result === true || result === 'done') completeStep(t);
    else if (typeof result === 'string' && result.startsWith('fail')) failStep(t, result.slice(5).trim());
  }

  // Knocked out or arrested in the middle of something that cannot survive it.
  const SURVIVES = new Set(['talk', 'goto', 'enter', 'wait', 'sleep', 'shift', 'gig', 'earn', 'pay', 'buy', 'collect', 'scene', 'read', 'jail', 'breakout', 'drive', 'credits']);
  function checkSetbacks() {
    const dead = NPCs.dead, serving = Prison.serving;
    // An ambush on the way is never the reason a step fails.
    const ambushed = Boolean(trouble);
    const tracks = [main, ...sides].filter(t => t && !t.done && t.entered && !t.wait && t.data && !t.data.complete);
    if (dead && !lastDead) {
      diedInside = lastServing;   // knocked out while a prisoner: you come round in your cell, not out in the world
      for (const t of tracks) { const st = t.steps[t.i]; if (!SURVIVES.has(st.type) && st.failOnDeath !== false && !(ambushed && TRAVEL.has(st.type))) failStep(t, st.deathText || 'You were knocked out'); }
    }
    if (serving && !lastServing) {
      for (const t of tracks) { const st = t.steps[t.i]; if (!SURVIVES.has(st.type) && st.type !== 'breakout') failStep(t, 'You were arrested'); }
    }
    lastDead = dead;
    lastServing = serving;
  }

  function objectiveText(step, data = null) {
    if (!step) return '';
    const h = handlerOf(step);
    if (data && data.stage && step.text2) return fill(step.text2);   // a second line for the second half (deliver: "now bring it to...")
    if (step.text && !(data && data.stage && h.staged)) return fill(step.text);
    return fill(h.text ? h.text(step, api, data) : step.type);
  }

  // ------------------------------------------------------------------ chapters
  function openSides() {
    const ch = chapter();
    if (!ch) return;
    for (const side of ch.sides || []) {
      const saved = S.sides[side.id];
      if (saved && saved.done) continue;
      if (sides.some(t => t.side === side)) continue;
      if ((side.unlock || 0) > (main ? main.i : 0)) continue;
      const t = makeTrack('side:' + side.id, side.steps, saved, side);
      sides.push(t);
      if (!saved) { toast('New side job: ' + side.title, 'side'); S.sides[side.id] = { i: 0, data: null, done: false }; }
    }
  }

  function loadChapter() {
    const ch = chapter();
    cast.clear();
    sides = [];
    main = ch ? makeTrack('main', ch.steps, S.main) : null;
    if (main && main.i >= main.steps.length) main.done = true;
    openSides();
    refreshCast(true);
  }

  function chapterTitleHtml(ch) {
    return `<small>CHAPTER ${ch.n}</small><h2>${esc(fill(ch.title))}</h2>${ch.quote ? `<p class="sc-quote">${esc(fill(ch.quote))}</p>` : ''}`;
  }

  function beginChapter(index, withCard = true) {
    S.ch = index;
    S.main = { i: 0, data: null };
    S.sides = {};
    S.chStart = S.played;
    S.introPending = true;
    const ch = chapter();
    if (!ch) { finishStory(); return; }
    // A new chapter never starts behind bars (the story puts you there itself when it wants to).
    if (!(ch.steps || []).some(s => s.type === 'breakout' || s.type === 'jail')) {
      if (me && me.inPrison) Prison.release(me);
      Prison.pardon();
    }
    endTrouble(false);
    setTime(ch.time || 'day');
    setWeather(ch.weather || null);
    loadChapter();
    main.wait = Infinity;   // nothing starts until the card and the opening scene are done
    const start = () => {
      if (ch.start) teleport(ch.start);
      checkpoint();
      refreshCast(true);
      say(ch.intro || [], { done: () => { main.wait = 0; S.introPending = false; save(); } });
    };
    if (withCard) {
      Sound.play('star');
      showCard(chapterTitleHtml(ch) + `<p class="sc-act">${esc(actName(ch.n))}</p>`, [['Begin ▸', null, true]], 6, () => (ch.startFade ? startFade(fill(ch.startFade), 1.6, start, null) : start()));
    } else start();
    save();
    // What you had when the chapter began, for "Restart chapter" (so its rewards can't be collected twice).
    S.chSnap = JSON.parse(JSON.stringify({ ch: S.ch, you: S.you || null, cars: S.cars || [], flags: S.flags, career: S.career || null, stats: S.stats }));
    save();
  }

  const actName = n => (n <= 5 ? 'Part One · Coming Home' : n <= 12 ? 'Part Two · The Fight for Old Town' : n <= 18 ? 'Part Three · On the Run' : n <= 23 ? 'Part Four · The Storm' : 'Part Five · Home');

  function endChapter() {
    const ch = chapter();
    main.wait = Infinity;
    say(ch.outro || [], {
      done: () => {
        if (ch.reward) reward(ch.reward);
        if (ch.flag) for (const f of [].concat(ch.flag)) S.flags[f] = true;
        if (!S.done.includes(S.ch)) S.done.push(S.ch);
        const time = Math.max(0, S.played - (S.chStart || 0));
        S.chTime[ch.n] = Math.round(time);
        save();
        if (ch.n >= chapters().length) { finishStory(); return; }
        const r = ch.reward || {};
        const rewards = [r.money ? '$' + r.money.toLocaleString() : null, r.car ? 'a car' : null, r.armor ? 'body armor' : null, r.knuckles ? 'knuckles' : null, ...(r.items || []).map(id => (Shop.itemById(id) || {}).name)].filter(Boolean);
        const sidesAll = (ch.sides || []).length, sidesDone = (ch.sides || []).filter(sd => S.sides[sd.id] && S.sides[sd.id].done).length;
        const findsAll = ch.collect ? ch.collect.items.length : 0, findsGot = (S.got[ch.n] || []).length;
        showCard(`<small>CHAPTER ${ch.n} COMPLETE</small><h2>${esc(fill(ch.title))}</h2>`
          + `<p class="sc-stats">Time: ${clock(time)} · Total: ${clock(S.played)}${rewards.length ? ' · Reward: ' + esc(rewards.join(', ')) : ''}</p>`
          + (sidesAll || findsAll ? `<p class="sc-stats">${sidesAll ? `Side jobs: ${sidesDone}/${sidesAll}` : ''}${sidesAll && findsAll ? ' · ' : ''}${findsAll ? `${esc(ch.collect.icon || '★')} ${esc(fill(ch.collect.name))}: ${findsGot}/${findsAll}` : ''}${sidesDone === sidesAll && findsGot === findsAll ? ' · <b>100%!</b>' : ''}</p>` : '')
          + (ch.summary ? `<p class="sc-quote">${esc(fill(ch.summary))}</p>` : '')
          + '<p class="sc-saved">Progress saved on this device.</p>',
          [['Save to a file', () => exportSave(), false], ['Next chapter ▸', null, true]], 0,
          () => beginChapter(S.ch + 1));
      },
    });
  }

  function finishStory() {
    endTrouble(false);
    NPCs.remove(n => n.storyTag);
    S.postgame = true;
    S.ch = chapters().length;
    main = null;
    sides = [];
    S.flags.memorial = true;
    save();
    refreshCast(true);
    toast('The story is over. The valley is yours to roam.', 'done');
  }

  const clock = s => { s = Math.round(s); const hh = Math.floor(s / 3600), mm = Math.floor((s % 3600) / 60); return hh ? `${hh}h ${mm}m` : `${mm}m ${s % 60}s`; };

  // ------------------------------------------------------------------ talking, pressing, holding
  // A step that wants this person (the main story wins).
  function talkStep(c) {
    for (const t of [main, ...sides]) {
      if (!t || t.done || !t.entered || t.wait || !t.data || t.data.complete) continue;
      const h = handlerOf(t.steps[t.i]);
      if (h.talk && h.talk(context(t), c.id)) return true;
    }
    return false;
  }
  function talkTo(c) {
    if (talkStep(c)) return true;
    // Otherwise, a word in passing.
    const ch = chapter();
    const pool = (ch && ch.chatter && ch.chatter[c.id]) || (!ch && S.postgame && StoryData.epilogue && StoryData.epilogue.chatter[c.id]) || c.def.chatter || null;
    if (!pool || !pool.length) { say([[c.id, c.def.busy || '...']]); return true; }
    const set = pool[c.chat % pool.length];
    c.chat++;
    say(typeof set[0] === 'string' ? [[c.id, set[0]], ...(set[1] ? [[c.id, set[1]]] : [])] : set);
    return true;
  }

  function press(kind) {
    for (const t of [main, ...sides]) {
      if (!t || t.done || !t.entered || t.wait || !t.data || t.data.complete) continue;
      const h = handlerOf(t.steps[t.i]);
      if (h[kind] && h[kind](context(t))) return true;
    }
    return false;
  }

  const neutral = intent => {
    for (const k of ['move', 'throttle', 'pitch']) intent[k] = 0;
    for (const k of ['run', 'crouch', 'up', 'jump', 'hijack', 'vehicle', 'use', 'useHeld', 'turn', 'gear', 'handbrake', 'clutch', 'shiftUp', 'shiftDown', 'trans', 'talk', 'punch', 'kick', 'door', 'guard', 'wheelie', 'shoot']) intent[k] = false;
  };

  function input(intent, player, plane) {
    me = player;
    flying = plane;
    keys.useHeld = intent.useHeld;
    keys.crouch = intent.crouch;
    keys.run = intent.run;
    if (card || letter || credits || fade) { if ((intent.talk || intent.use) && card) closeCard(); neutral(intent); return; }
    if (dlg && !dlg.radio) {
      if (intent.talk || intent.jump || intent.use || intent.punch) advance();
      neutral(intent);
      return;
    }
    // E: someone a step needs, then the thing you are standing at, and only then a chat with whoever is near.
    const near = intent.talk && !plane && !Cars.driving ? castNear(player) : null;
    if (near && talkStep(near)) intent.talk = false;
    if (intent.talk && press('press')) intent.talk = false;
    if (intent.talk && near && talkTo(near)) intent.talk = false;
    if (intent.use && press('use')) { intent.use = false; intent.punch = false; }
    if (intent.useHeld && press('holding')) intent.punch = false;
  }

  // ------------------------------------------------------------------ every step
  // ------------------------------------------------------------------ trouble on the road
  // Between objectives the Grey Coats come looking for you: an ambush on the street, a car that
  // tries to run you off the road, and (while you are on the run) a patrol that recognises you.
  // None of it fails a step; it is there to keep the journey lively. Quiet in the cosy opening
  // and in the last two chapters; a chapter can set `action: 0..1.5` to choose for itself.
  const TRAVEL = new Set(['goto', 'deliver', 'drive', 'collect', 'rounds', 'talk', 'interact', 'enter', 'pay', 'buy', 'snap', 'search', 'earn', 'hold']);
  const AMBUSH_LINES = [
    [['courier', 'There they are! Mr. Vane says hello!']],
    [['courier', 'Nice day for a walk. Shame about the ending.']],
    [['knox', 'You keep turning up where you are not wanted, {name}. Boys? Fix that.']],
    [['courier', 'Vane pays double if you bring them in limping!']],
    [['courier', 'That\'s the one from the diner! Get them!']],
    [['courier', 'Nobody told you this street belongs to Vane now?']],
  ];
  let trouble = null, troubleIn = 90, diedInside = false;
  const actionLevel = () => {
    const ch = chapter();
    if (!ch) return 0;
    if (ch.action !== undefined) return ch.action;
    const n = ch.n;
    return n <= 1 ? 0 : n <= 3 ? 0.6 : n <= 7 ? 0.85 : n <= 23 ? 1.1 : 0;
  };
  const rand = (a, b) => a + Math.random() * (b - a);

  function startTrouble(level) {
    const ch = chapter();
    const fugitive = ch.n >= 12 && ch.n <= 18;
    const dir = me.facing || 1;
    if (fugitive && Math.random() < 0.35) {   // a patrol recognises you
      Wanted.set(level >= 1 ? 2 : 1);
      banner('SPOTTED!', 'A patrol recognised you. Lose them!', 'bad');
      troubleIn = rand(80, 140) / level;
      return;
    }
    const tag = api.newTag();
    trouble = { tag, t: 0, car: null, out: false };
    if (Cars.driving && Math.random() < 0.75) {
      // a car full of Grey Coats comes up behind you and tries to ram you
      const car = Cars.storyCar(['camaro', 'mustang', 'tahoe', 'm3'][Math.floor(Math.random() * 4)], Cars.driving.x - dir * 1100, { color: '#3f3f46' });
      if (car) { car.facing = dir; trouble.car = car; }
      say([['courier', ['Pull over! Mr. Vane wants a word!', 'Ram them! RAM THEM!', 'You can\'t outrun us forever!'][Math.floor(Math.random() * 3)]]], { radio: true, shout: true });
      toast('A car full of Grey Coats is on your tail!', 'side');
    } else {
      const count = 2 + Math.floor(level * 2 * Math.random() + level);
      for (let i = 0; i < count; i++) {
        const kind = level >= 1 && i === count - 1 && Math.random() < 0.35 ? 'brute' : i % 2 ? 'civilian' : 'tough';
        spawnFoe({ kind, name: kind === 'brute' ? 'Grey Coat heavy' : 'Grey Coat', hp: kind === 'brute' ? 150 : 55 + ch.n * 3, power: kind === 'brute' ? 12 : 7 + Math.floor(ch.n / 6), cash: 15 + ch.n * 2 }, me.x + dir * (360 + i * 45), tag);
      }
      trouble.out = true;
      say(AMBUSH_LINES[Math.floor(Math.random() * AMBUSH_LINES.length)], { radio: true, shout: true });
      toast('Ambush! Grey Coats ahead!', 'side');
    }
  }

  function endTrouble(won) {
    if (!trouble) return;
    const t = trouble;
    trouble = null;
    if (t.car) Cars.remove(c => c === t.car);
    if (won) {
      const ch = chapter();
      reward({ money: 40 + (ch ? ch.n * 6 : 0) });
      toast('Grey Coats sent packing', 'done');
      api.stat('ambushes');
    } else NPCs.remove(n => n.storyTag === t.tag);
    troubleIn = rand(90, 160) / Math.max(0.3, actionLevel());
  }

  function updateTrouble(dt) {
    const level = actionLevel();
    if (!trouble) {
      if (!level || !me || !main || main.done || !main.entered || main.wait || dlg && !dlg.radio || flying || Prison.serving || NPCs.dead) return;
      const step = main.steps[main.i];
      if (!step || !TRAVEL.has(step.type) || step.fragile || roomOf(me) || Wanted.level > 0 || step.calm || !chapter() || chapter().calm) return;
      if (NPCs.people.some(n => n.storyTag && n.mood === 'fight')) return;   // a fight is already going on
      if ((troubleIn -= dt) <= 0) startTrouble(level);
      return;
    }
    trouble.t += dt;
    if (NPCs.dead || Prison.serving) { endTrouble(false); return; }
    const car = trouble.car;
    if (car && !trouble.out) {
      const target = Cars.driving || me;
      const gap = World.dx(car.x, target.x);
      const speed = Cars.driving ? Math.min(820, Math.abs(Cars.driving.vx) + 180) : 260;
      car.storyVx = Math.sign(gap) * speed;
      car.storyAccel = 1300;
      // close enough, or you stopped, or it is wrecked: they pile out and fight
      const close = Math.abs(gap) < car.model.length / 2 + 60;
      trouble.stuck = Math.abs(car.vx) < 60 && Math.abs(gap) > 200 && trouble.t > 3 ? (trouble.stuck || 0) + dt : 0;   // blocked by traffic: they get out and run
      if (car.wreck || car.burning || car.hp < car.model.hp * 0.4 || (close && (!Cars.driving || Math.abs(Cars.driving.vx) < 120)) || trouble.stuck > 2 || trouble.t > 30) {
        car.storyVx = 0;
        car.driver = null;
        for (let i = 0; i < 2 + Math.round(level); i++) spawnFoe({ kind: i ? 'civilian' : 'tough', name: 'Grey Coat', hp: 60 + (chapter() ? chapter().n : 20) * 3, cash: 25 }, car.x + (i % 2 ? 1 : -1) * (car.model.length / 2 + 20 + i * 15), trouble.tag);
        trouble.out = true;
      } else if (Math.abs(gap) > 2600 && trouble.t > 8) { endTrouble(false); return; }
      return;
    }
    const left = NPCs.people.filter(n => n.storyTag === trouble.tag && n.mood !== 'out');
    if (!left.length) { endTrouble(true); return; }
    if (left.every(n => Math.abs(World.dx(n.body.x, subjectX())) > 1900)) endTrouble(false);   // you got away
  }

  function update(dt, ctx) {
    if (!active || !S) return;
    me = ctx.player;
    flying = ctx.plane;
    S.played += dt;
    sinceStart += dt;
    updateFade(dt);
    updateTalk(dt);
    updateCast(dt);
    if (!card && !letter && !credits) {
      checkSetbacks();
      try { updateTrouble(dt); } catch (e) { console.warn('story trouble', e); trouble = null; }
      // The story's enemies never just lose interest: walk back towards them and they come for you again.
      if (me && !NPCs.dead) for (const n of NPCs.people) {
        if (n.storyTag && n.mood !== 'out' && n.mood !== 'fight' && Math.abs(World.dx(n.body.x, me.x)) < 1400 && sameRoom(roomOf(n.body), roomOf(me))) { n.mood = 'fight'; n.grudge = 1e9; n.foe = 0; }
      }
      const stepDt = dlg && !dlg.radio ? 0 : dt;   // the world is frozen while someone talks to you: so are the clocks
      if (main) runTrack(main, stepDt);
      openSides();
      for (const t of sides.slice()) runTrack(t, stepDt);
      collectibles();
    }
    if ((saveIn -= dt) <= 0) { saveIn = AUTOSAVE; save(); }
  }

  // ------------------------------------------------------------------ things to find (one set per chapter)
  // The current chapter's set; after the credits, every set you did not finish, all over the valley.
  const findSets = () => (S.postgame ? chapters().filter(c => c && c.collect) : chapter() && chapter().collect ? [chapter()] : []);
  function collectibles() {
    if (!me || flying) return;
    for (const ch of findSets()) {
      const got = S.got[ch.n] = S.got[ch.n] || [];
      if (got.length >= ch.collect.items.length) continue;
      ch.collect.items.forEach((item, i) => {
        if (got.includes(i)) return;
        const w = where(item.at !== undefined ? item.at : item, ch);
        if (!w || !sameRoom(roomOf(me), w.room)) return;
        if (Math.abs(World.dx(me.x, w.x)) < 34 && Math.abs(me.y - (w.room && w.room.kind === 'building' ? me.y : World.groundY(w.x))) < 70) {
          got.push(i);
          Sound.play('coin');
          toast(`${ch.collect.icon || '★'} ${fill(ch.collect.name)} ${got.length}/${ch.collect.items.length}${item.note ? ': ' + fill(item.note) : ''}`, 'find');
          if (got.length >= ch.collect.items.length) {
            banner('ALL FOUND', fill(ch.collect.name), 'good');
            if (ch.collect.reward) reward(ch.collect.reward);
            if (ch.collect.flag) S.flags[ch.collect.flag] = true;
          }
          save();
        }
      });
    }
  }

  function drawCollectibles(g, layerRoom) {
    const t = performance.now() / 1000;
    for (const ch of findSets()) {
      const got = S.got[ch.n] || [];
      ch.collect.items.forEach((item, i) => {
        if (got.includes(i)) return;
        const w = where(item.at !== undefined ? item.at : item, ch);
        if (!w || !sameRoom(layerRoom, w.room)) return;
        const y = (w.room && w.room.kind === 'building' && me && me.floorY !== null ? me.floorY : World.groundY(w.x)) - 26 + Math.sin(t * 3 + i) * 4;
        StoryArt.sparkle(g, w.x, y, ch.collect.icon || '★', t + i);
      });
    }
  }

  // ------------------------------------------------------------------ drawing
  function drawCastIn(g, room, hide) {
    const talkable = me ? castNear(me) : null;   // only the one E would talk to gets "Press E"
    for (const c of cast.values()) {
      if (c.mode === 'hidden' || !sameRoom(room, c.room)) continue;
      if (hide && hide(c.body.x)) continue;
      Player.draw(g, c.body);
      const near = me && sameRoom(roomOf(me), c.room) && Math.abs(World.dx(me.x, c.body.x)) < 320;
      const quest = isQuestPerson(c.id);
      const fighting = NPCs.people.some(n => n.storyTag && n.mood === 'fight' && Math.abs(World.dx(n.body.x, me.x)) < 400);
      if (near || quest) StoryArt.nameTag(g, c.body, fill(c.def.name), quest && !fighting, c === talkable && !dlg && !fighting);
    }
  }
  function isQuestPerson(id) {
    for (const t of [main, ...sides]) {
      if (!t || t.done || !t.entered || t.wait || !t.data) continue;
      const st = t.steps[t.i];
      const h = handlerOf(st);
      if (h.wants && h.wants(context(t), id)) return true;
    }
    return false;
  }
  function drawSteps(g, layer, room) {
    for (const t of [main, ...sides]) {
      if (!t || t.done || !t.entered || !t.data || t.data.complete) continue;
      const h = handlerOf(t.steps[t.i]);
      if (h.draw) { try { h.draw(context(t), g, layer, room); } catch (e) { console.warn('story draw', e); } }
    }
  }
  function drawFoeTags(g, room) {
    for (const n of NPCs.people) {
      if (!n.storyName || n.mood === 'out' || !sameRoom(room, roomOf(n.body))) continue;
      StoryArt.foeTag(g, n);
    }
  }

  function drawStreet(g, cam, view, hide) {
    if (!S) return;
    drawSteps(g, 'street', null);
    drawCollectibles(g, null);
    drawCastIn(g, null, hide);
    drawFoeTags(g, null);
    beacon(g, null);
  }
  function drawHome(g) { if (!S) return; drawSteps(g, 'home', { kind: 'home' }); drawCollectibles(g, { kind: 'home' }); drawCastIn(g, { kind: 'home' }); beacon(g, { kind: 'home' }); }
  function drawPrison(g) { if (!S) return; drawCastIn(g, { kind: 'prison' }); drawFoeTags(g, { kind: 'prison' }); }
  function drawRoomLayer(g, cam, view, player) {
    if (!S) return;
    const room = roomOf(player);
    drawSteps(g, 'room', room);
    drawCollectibles(g, room);
    drawCastIn(g, room);
    drawFoeTags(g, room);
    beacon(g, room);
  }

  // Where the main objective is, if it is somewhere.
  function mainTarget() {
    if (!main || main.done || !main.entered || !main.data || main.data.complete || main.wait) return null;
    const step = main.steps[main.i];
    const h = handlerOf(step);
    const tg = h.target ? h.target(context(main)) : null;
    return tg ? (typeof tg === 'object' && tg.x !== undefined && tg.room !== undefined ? tg : where(tg)) : null;
  }

  // Turn a target into where to go next from where you are: through a door, up the stairs...
  function nextHop(tg) {
    if (!me || !tg) return null;
    const mine = roomOf(me);
    if (flying) return tg.room ? null : { x: tg.x, room: null, label: tg.label };
    if (sameRoom(mine, tg.room)) return tg;
    if (mine && mine.kind === 'building') {
      const b = me.building;
      if (sameBuilding(mine, tg.room)) {
        const up = (tg.room.floor || 0) > (me.floor || 0);
        return { x: Shop.stairsAt(b, up), room: mine, label: (b.dir < 0) === up ? 'Go upstairs' : 'Go downstairs', hop: true };
      }
      return { x: b.x, room: mine, label: 'Go outside', hop: true };
    }
    if (mine && mine.kind === 'home') return { x: Home.doorX, room: mine, label: 'Go outside', hop: true };
    if (mine && mine.kind === 'prison') return null;
    if (tg.room && tg.room.kind === 'home') return { x: Home.doorX, room: null, label: 'Go home: ' + tg.label, hop: true };
    if (tg.room && tg.room.kind === 'building') return { x: tg.room.bx, room: null, label: 'Go into ' + (buildingName(tg.room.bx) || tg.label), hop: true };
    return tg;
  }

  function beacon(g, room) {
    const hop = nextHop(mainTarget());
    if (!hop || !sameRoom(room, hop.room)) return;
    const y = hop.room && hop.room.kind === 'building' && me.floorY !== null ? me.floorY : World.groundY(hop.x);
    StoryArt.beacon(g, hop.x, y);
  }

  // The arrow on the screen, the objective box, and the conversation box.
  function overlay(g, view, cam, player, plane) {
    me = player;
    flying = plane;
    const hop = nextHop(mainTarget());
    // Standing right at it? The ring on the ground is enough; the arrow would sit on top of the door prompts.
    const there = hop && sameRoom(roomOf(me), hop.room) && Math.abs(World.dx(subjectX(), hop.x)) < 110 && !flying;
    if (hop && !dlg && !card && !there) {
      const y = hop.room && hop.room.kind === 'building' && me.floorY !== null ? me.floorY : flying && !hop.room ? World.groundY(hop.x) : World.groundY(hop.x);
      g.save();
      g.setTransform(view.scale, 0, 0, view.scale, 0, 0);
      StoryArt.arrow(g, view, cam, hop.x, y - 150, hop.label || '', subjectX());
      g.restore();
    }
    render();
  }

  function render() {
    build();
    const playing = active && !$('hud').hidden;
    ui.hud.hidden = !playing || Boolean(card) || Boolean(credits);
    renderTalk(playing);
    if (playing && (hudIn -= 1 / 60) <= 0) { hudIn = 0.2; renderHud(); }
  }

  let lastHud = '';
  function renderHud() {
    // The game's own hint line (prison, planes) sits where this box does: move down under it.
    const pr = $('prompt');
    const top = pr && !pr.hidden && pr.textContent ? Math.round(pr.getBoundingClientRect().bottom + 8) + 'px' : '';
    if (ui.hud.style.top !== top) ui.hud.style.top = top;
    const ch = chapter();
    const parts = [];
    let chText = '', goal = '', em = '', hint = '', way = '';
    if (!ch) {
      chText = S && S.postgame ? 'THE END · FREE ROAM' : '';
      goal = S && S.postgame ? 'Kravix is yours. Visit the diner.' : '';
      if (S && S.postgame) {
        const missing = chapters().reduce((n, c) => n + (c && c.collect ? c.collect.items.length - (S.got[c.n] || []).length : 0), 0);
        if (missing) parts.push(`<li>✨ Memories still hidden around the valley: ${missing}</li>`);
        else parts.push('<li class="ok">✨ Every memory found. She would be proud.</li>');
      }
    }
    else {
      chText = `<b>CHAPTER ${ch.n}</b> ${esc(fill(ch.title))}`;
      const step = main && !main.done ? main.steps[main.i] : null;
      if (step && main.entered && !main.wait) {
        goal = esc(objectiveText(step, main.data));
        const h = handlerOf(step);
        em = h.status ? esc(h.status(context(main)) || '') : '';
        hint = step.hint ? esc(fill(step.hint)) : '';
        const tg = mainTarget();
        if (tg && me) {
          const d = Math.round(Math.abs(World.dx(subjectX(), tg.x)));
          const hop = nextHop(tg);
          if (hop && hop.hop) way = esc(hop.label);
          else if (d > 120) way = `${tg.x > subjectX() ? '→' : '←'} ${d >= 1000 ? (d / 1000).toFixed(1) + 'k' : d} · ${esc(tg.label || '')}`;
        }
      } else if (main && main.retry) { goal = 'Get ready to try again…'; }
      else if (dlg) goal = '…';
      else goal = '…';
    }
    if (ch) {
      if (ch.collect) {
        const got = (S.got[ch.n] || []).length, all = ch.collect.items.length;
        parts.push(`<li class="${got >= all ? 'ok' : ''}">${esc(ch.collect.icon || '★')} ${esc(fill(ch.collect.name))} ${got}/${all}</li>`);
      }
      for (const t of sides) {
        const st = t.steps[t.i];
        if (!st) continue;
        const h = handlerOf(st);
        const s = t.entered && h.status ? h.status(context(t)) : '';
        parts.push(`<li>${esc(t.side.icon || '◇')} ${esc(fill(t.side.title))}: ${esc(objectiveText(st, t.data))}${s ? ' <em>' + esc(s) + '</em>' : ''}</li>`);
      }
    }
    const html = [chText, goal, em, hint, way, parts.join('')].join('|');
    if (html === lastHud) return;
    lastHud = html;
    ui.hud.querySelector('.sh-ch').innerHTML = chText;
    ui.hud.querySelector('.sh-goal span').innerHTML = goal;
    ui.hud.querySelector('.sh-goal em').innerHTML = em;
    ui.hud.querySelector('.sh-goal').hidden = !goal;
    ui.hud.querySelector('.sh-hint').innerHTML = hint;
    ui.hud.querySelector('.sh-hint').hidden = !hint;
    ui.hud.querySelector('.sh-way').innerHTML = way;
    ui.hud.querySelector('.sh-way').hidden = !way;
    ui.hud.querySelector('.sh-sides').innerHTML = parts.join('');
    ui.hud.querySelector('.sh-sides').hidden = !parts.length;
  }

  let shownKey = '';
  function renderTalk(playing) {
    const box = ui.talk;
    if (!dlg || !playing || dlg.wait || !Array.isArray(dlg.lines[dlg.i]) && !dlg.choices) {
      box.hidden = true;
      shownKey = '';
      return;
    }
    box.hidden = false;
    box.classList.toggle('radio', dlg.radio);
    box.classList.toggle('choosing', Boolean(dlg.choices));
    const line = dlg.choices ? null : dlg.lines[dlg.i];
    const who = line ? line[0] : 'you';
    const def = castDef(who);
    const narr = who === '*';
    const textAll = line ? fill(line[1]) : '';
    const key = dlg.i + ':' + who + ':' + Math.floor(dlg.shown) + ':' + Boolean(dlg.choices);
    if (key === shownKey) return;
    shownKey = key;
    box.classList.toggle('narr', narr);
    const canvas = box.querySelector('canvas');
    canvas.hidden = narr;
    if (!narr) StoryArt.portrait(canvas, who === 'you' ? { color: '#15151a', hat: me && me.hat, acc: S.look || null } : def, who);
    box.querySelector('.st-name').textContent = narr ? '' : (dlg.radio && !dlg.shout && def.phone !== false && !narr ? '📞 ' : '') + fill(def.name);
    box.querySelector('.st-text').textContent = dlg.choices ? '' : textAll.slice(0, Math.floor(dlg.shown));
    const ch = box.querySelector('.st-choices');
    ch.replaceChildren();
    if (dlg.choices) {
      dlg.choices.choice.forEach((label, i) => {
        const b = document.createElement('button');
        b.innerHTML = `<b>${i + 1}</b> `;
        b.append(document.createTextNode(fill(label)));
        b.onmousedown = e => { e.stopPropagation(); e.preventDefault(); };
        b.onclick = () => choose(i);
        ch.append(b);
      });
    }
    box.querySelector('.st-hint').textContent = dlg.choices ? Device.text('Pick an answer: click or press 1-' + dlg.choices.choice.length) : dlg.radio ? '' : Device.text('E / Space ▸');
  }

  // ------------------------------------------------------------------ saving
  function blank(name, diffKey) {
    return {
      kind: KIND, v: VERSION, name: String(name || 'Sam').slice(0, 16), diff: DIFF[diffKey] ? diffKey : 'normal',
      created: Date.now(), saved: Date.now(), played: 0, chStart: 0,
      ch: 0, main: { i: 0, data: null }, sides: {}, got: {}, flags: {}, done: [], chTime: {}, stats: {},
      msgs: [], news: [], world: { theme: 'day', weather: null }, you: null, cars: [], career: null, postgame: false, look: null,
    };
  }

  // What you are carrying and where you are, written into the save.
  function capture() {
    if (!S || !me) return;
    const car = Cars.driving;
    const room = roomOf(me);
    const where0 = flying ? { x: flying.x, y: World.groundY(flying.x), room: null } : { x: car ? car.x : me.x, room };
    const slots = [];
    const items = Inventory.items;
    for (const id of Object.keys(items)) slots.push({ id, n: items[id] });
    S.you = {
      x: Math.round(where0.x), facing: me.facing, room: where0.room, area: World.areaName(where0.x),
      hp: NPCs.health, money: NPCs.money, armor: NPCs.armor, might: NPCs.might, items: slots,
      wanted: Wanted.level,
      car: car ? { id: car.model.id, color: car.color, hp: Math.round(car.hp), facing: car.facing, owned: Boolean(car.owned), name: car.storyName || null } : null,
      prison: Prison.serving ? { left: Prison.sentence, life: Prison.life } : null,
      flying: Boolean(flying),
      plane: flying ? { model: flying.model.name, tag: flying.story || null, x: Math.round(flying.x), y: Math.round(flying.y), speed: flying.speed, throttle: flying.throttle, gear: flying.gear, facing: flying.facing, pitch: flying.pitch, onGround: flying.onGround } : null,
    };
    S.cars = Cars.cars.filter(c => c.owned && c !== car && !c.wreck && !c.burning).slice(0, 12).map(c => ({ id: c.model.id, x: Math.round(c.x), color: c.color, hp: Math.round(c.hp), facing: c.facing, name: c.storyName || null }));
    const career = Work.state();
    S.career = { job: career.job, shifts: career.shifts, made: career.made };
    if (main) S.main = { i: main.i, data: main.data };
    for (const t of sides) S.sides[t.side.id] = { i: t.i, data: t.data, done: t.done };
  }

  function save() {
    if (!active || !S) return;
    try {
      capture();
      S.saved = Date.now();
      localStorage.setItem(KEY, JSON.stringify(S));
    } catch (e) { console.warn('Story: could not save', e); }
  }

  function read() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      return valid(s) ? s : null;
    } catch { return null; }
  }
  const valid = s => Boolean(s && s.kind === KIND && typeof s.ch === 'number' && s.main && typeof s.name === 'string');

  // Fill in anything an older save did not have.
  function upgrade(s) {
    const b = blank(s.name, s.diff);
    const out = { ...b, ...s };
    for (const k of ['sides', 'got', 'flags', 'chTime', 'stats', 'world']) out[k] = { ...b[k], ...(s[k] || {}) };
    for (const k of ['done', 'msgs', 'news', 'cars']) out[k] = Array.isArray(s[k]) ? s[k] : [];
    out.ch = clamp(Math.floor(out.ch), 0, StoryData.chapters.length);
    return out;
  }

  // Put you back exactly as you were. Called by the game right after it has reset the world.
  function restore(player) {
    me = player;
    build();
    cast.clear();
    dlg = null; queue = []; card = null; fade = null; letter = null; credits = null;
    for (const el of [ui.card, ui.fade, ui.letter, ui.credits, ui.talk]) el.hidden = true;
    lastDead = false; lastServing = false;
    trouble = null; troubleIn = 60;
    player.accessory = S.look ? StoryArt.accessory(S.look) : null;
    setTime(S.world.theme || 'day');
    setWeather(S.world.weather || null);
    Rules.npcs = true; Rules.police = true; Rules.patrols = false; Rules.god = false; Rules.difficulty = diff().police;

    const you = S.you;
    if (you) {
      NPCs.earn(Math.max(0, Math.round(you.money || 0)));
      NPCs.setHealth(you.hp || 100);
      if (you.armor) NPCs.giveArmor(you.armor);
      if (you.might > 1) NPCs.arm(you.might);
      for (const s of you.items || []) for (let i = 0; i < Math.min(9, s.n); i++) Inventory.add(s.id);
    }
    if (S.career && S.career.job === 'mechanic') Work.save({ job: S.career.job, shifts: S.career.shifts || 0, cool: {}, made: S.career.made || 0, last: 0 });
    for (const c of S.cars || []) {
      const car = Cars.spawnAt(c.id, c.x, true);
      if (car) Object.assign(car, { color: c.color || car.color, hp: c.hp || car.hp, facing: c.facing || 1, storyName: c.name || null });
    }
    for (const m of S.msgs) Phone.event('story-text', { ...m, quiet: true });
    for (const a of S.news) Phone.event('story-news', { ...a, quiet: true });

    // Where you were.
    if (you && you.prison) {
      player.x = (World.prisonsIn(-50000, 80000)[0] || { x0: 16600 }).x0 + 900;
      Prison.lock(player, Math.max(10, you.prison.left || 30), Boolean(you.prison.life));
    } else if (you) {
      putIn(player, you.x, you.room);
      player.facing = you.facing || 1;
      if (you.room && you.room.kind === 'building' && player.building) NPCs.populate(player.building);
      if (you.car) {
        const car = Cars.spawnAt(you.car.id, you.x, true);
        if (car) {
          Object.assign(car, { color: you.car.color || car.color, hp: you.car.hp || car.hp, facing: you.car.facing || 1, owned: you.car.owned !== false, storyName: you.car.name || null });
          Cars.enter(player, car);
        }
      }
      if (you.flying && you.plane && Story.onBoard) {
        const names = PlaneModels.MODELS.map(m => m.name);
        const p = Planes.spawnAt(Math.max(0, names.indexOf(you.plane.model)), you.plane.x);
        if (p) {
          Object.assign(p, { y: Math.min(you.plane.y, World.groundY(p.x)), speed: you.plane.speed || 0, throttle: you.plane.throttle || 0, gear: you.plane.gear !== false, facing: you.plane.facing || 1, drawFacing: you.plane.facing || 1, pitch: you.plane.pitch || 0, onGround: Boolean(you.plane.onGround), permitted: true, story: you.plane.tag || undefined, aboard: 1 });
          Story.onBoard(p);
        }
      } else if (you.flying) { player.y = World.groundY(player.x) - 600; player.grounded = false; player.parachute = true; }
      if (you.wanted) Wanted.set(you.wanted);
    } else {
      // (nothing saved yet: the chapter's start)
      const ch = chapter();
      putIn(player, 0, null);
      if (ch && ch.start) teleport(ch.start);
    }

    if (S.fresh) {
      delete S.fresh;
      beginChapter(S.ch, true);
    } else if (chapter() && S.done.includes(S.ch)) {
      beginChapter(S.ch + 1, true);   // you left on the chapter-complete card: on to the next one
    } else if (chapter()) {
      loadChapter();
      toast(`Chapter ${chapter().n}: ${fill(chapter().title)}. Welcome back, {name}.`, 'side');
      if (main && main.done) endChapter();   // you left during the ending: play it again
      else if (S.introPending) {
        if (chapter().start) teleport(chapter().start);
        checkpoint();
        main.wait = Infinity; say(chapter().intro || [], { done: () => { main.wait = 0; S.introPending = false; save(); } });
      }
    } else if (S.postgame) {
      loadChapter();
      toast('Free roam. The diner is open.', 'side');
    }
    saveIn = AUTOSAVE;
  }

  // A checkpoint: where you were when this part of the story began. Knocked out, you come round there.
  function checkpoint() {
    if (!S || !me || me.inPrison || NPCs.dead || flying) return;   // in the air, keep the last one on the ground
    S.checkpoint = { x: Math.round(subjectX()), room: flying ? null : roomOf(me) };
    // A fight, chase, race or sneak out on the street: come round just short of it, not back where you set off.
    const step = main && main.steps[main.i];
    const spot = step && ['fight', 'chase', 'race', 'stealth', 'tail', 'survive', 'escape', 'hold', 'search', 'snap'].includes(step.type) ? where(step.at ?? step.start ?? (step.path && step.path[0])) : null;
    if (spot && !spot.room) S.checkpoint = { x: Math.round(spot.x + (Math.sign(subjectX() - spot.x) || -1) * 450), room: null };
  }

  // Where you wake up after being knocked out: the step's own spot, else the last checkpoint, else the chapter's.
  function wake(player) {
    if (diedInside) {
      diedInside = false;
      Prison.lock(player, 600, true);
      toast('Back in your cell', 'side');
      return true;
    }
    const ch = chapter();
    const step = main && main.steps[main.i];
    let w = step && step.respawn ? where(step.respawn) : null;
    if (!w && S && S.checkpoint) w = { x: S.checkpoint.x, room: S.checkpoint.room };
    if (!w && ch && ch.respawn) w = where(ch.respawn);
    if (!w) return false;
    Object.assign(player, { stun: 0, hurt: 0, tased: 0, spin: 0, parachute: false, attack: null, vx: 0, vy: 0 });
    putIn(player, World.wrap(w.x), w.room);
    if (w.room && w.room.kind === 'building' && player.building) NPCs.populate(player.building);
    player.facing = 1;
    toast('Back at the last checkpoint', 'side');
    return true;
  }

  // ------------------------------------------------------------------ the menu's side of things
  function summary(s = read()) {
    if (!s) return null;
    const ch = StoryData.chapters[s.ch];
    const stepCount = ch ? ch.steps.length : 0;
    return {
      name: s.name, diff: (DIFF[s.diff] || DIFF.normal).label, chapter: ch ? ch.n : StoryData.chapters.length, title: ch ? fill2(ch.title, s.name) : 'The End',
      step: Math.min(stepCount, (s.main && s.main.i) || 0), steps: stepCount, played: clock(s.played || 0), saved: s.saved, postgame: Boolean(s.postgame),
      done: s.done || [], area: (s.you && s.you.area) || 'Old Town', found: Object.values(s.got || {}).reduce((n, l) => n + l.length, 0),
    };
  }
  const fill2 = (t, name) => String(t).replace(/\{name\}/g, name);

  // Get ready to play: the story's map and rules. mode: 'continue', or a fresh { name, diff }.
  function begin(fresh = null) {
    if (fresh) {
      S = blank(fresh.name, fresh.diff);
      S.fresh = true;
      try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* not saved */ }
    } else {
      const s = read();
      if (!s) return false;
      S = upgrade(s);
    }
    active = true;
    sinceStart = 0;
    World.configure({ area: 'story', size: 'large', terrain: 'hills', theme: S.world.theme || 'day', density: 'medium', seed: 7 });
    Rules.npcs = true; Rules.police = true; Rules.patrols = false; Rules.god = false; Rules.difficulty = diff().police; Rules.frozen = false;
    return true;
  }

  // Leaving to the main menu: save, and put everything away.
  function stop() {
    if (!active) return;
    save();
    active = false;
    Rules.patrols = true;
    cast.clear();
    main = null;
    sides = [];
    dlg = null; queue = []; card = null; fade = null; letter = null; credits = null;
    if (ui) for (const el of [ui.hud, ui.talk, ui.card, ui.fade, ui.letter, ui.credits, ui.banner]) el.hidden = true;
    World.setWeather(null);
  }

  function restartChapter() {
    const s = read();
    if (!s) return false;
    s.main = { i: 0, data: null };
    s.sides = {};
    s.got[s.ch + 1] = [];
    s.done = (s.done || []).filter(c => c !== s.ch);
    s.postgame = false;
    const snap = s.chSnap;
    if (snap && snap.ch === s.ch) {
      if (snap.you) s.you = snap.you;
      s.cars = snap.cars || [];
      s.flags = snap.flags || s.flags;
      if (snap.career) s.career = snap.career;
      if (snap.stats) s.stats = snap.stats;
    }
    s.fresh = true;
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { return false; }
    return true;
  }

  function wipe() { try { localStorage.removeItem(KEY); } catch { /* nothing */ } }

  // A save file: the same thing that is in localStorage, as a download.
  function exportSave() {
    if (active) save();
    const s = active ? S : read();
    if (!s) return false;
    const ch = StoryData.chapters[s.ch];
    const blob = new Blob([JSON.stringify({ ...s, exported: Date.now() }, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    const name = String(s.name).replace(/[^\w-]+/g, '') || 'save';
    a.download = `kravix-story-${name}-chapter${ch ? ch.n : 'end'}.kravix.json`;
    document.body.append(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    if (active) toast('Save file downloaded', 'side');
    return true;
  }

  function importSave(textIn) {
    let s;
    try { s = JSON.parse(textIn); } catch { return 'That file is not a Kravix save.'; }
    if (!valid(s)) return 'That file is not a Kravix story save.';
    if (s.v > VERSION) return 'That save is from a newer version of the game.';
    delete s.exported;
    try { localStorage.setItem(KEY, JSON.stringify(upgrade(s))); } catch { return 'Could not store the save (is storage full or blocked?).'; }
    return null;
  }

  // Save on the way out of the page, too.
  addEventListener('beforeunload', () => save());
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });

  // ------------------------------------------------------------------ for the rest of the game
  function roomPlan(thing) { return World.isStory ? StoryArt.roomPlan(thing) : null; }
  function drawRoom(g, b, floor, y) { return World.isStory && StoryArt.room(g, b, floor, y); }

  function spawnFoe(spec, x, tag) {
    const kind = spec.kind || 'tough';
    const npc = NPCs.spawnPerson(x, kind);
    if (!npc) return null;
    const mult = diff().foe * (spec.boss ? 1 : 1);
    const hp = Math.round((spec.hp || npc.type.hp) * mult);
    npc.type = { ...npc.type, hp, power: Math.round((spec.power || npc.type.power) * (0.85 + 0.15 * mult)), flee: 0, rich: 1, color: spec.color || npc.type.color };
    Object.assign(npc, { hp, story: true, storyTag: tag, storyName: fill(spec.name || 'Grey Coat'), mood: spec.calm ? 'calm' : 'fight', grudge: 1e9, foe: 0, money: spec.cash ?? 20, home: x });
    npc.body.hat = spec.hat === undefined ? '#4b5563' : spec.hat;
    if (spec.size) npc.body.size = spec.size;
    if (spec.acc) npc.body.accessory = StoryArt.accessory(spec.acc, spec);
    if (spec.room) { const w = where(spec.room); if (w) putIn(npc.body, x, w.room); }
    return npc;
  }

  // Watch the money and the news the game itself makes, for the steps that care.
  Phone.on('ledger', ({ label, amount }) => {
    if (!active) return;
    for (const t of [main, ...sides]) {
      if (!t || t.done || !t.entered || !t.data || t.data.complete) continue;
      const h = handlerOf(t.steps[t.i]);
      if (h.ledger) h.ledger(context(t), label, amount);
    }
  });
  Phone.on('text', textIn => {
    if (!active) return;
    for (const t of [main, ...sides]) {
      if (!t || t.done || !t.entered || !t.data || t.data.complete) continue;
      const h = handlerOf(t.steps[t.i]);
      if (h.event) h.event(context(t), textIn);
    }
  });

  return {
    defineType, where, isAt, roomOf, sameRoom,
    begin, stop, restore, wake, input, update, overlay,
    drawStreet, drawHome, drawRoomLayer, drawPrison, drawRoom, roomPlan,
    summary, read, exportSave, importSave, restartChapter, wipe, DIFF,
    flag: name => Boolean(S && S.flags[name]),
    nameOf: id => fill(castDef(id).name),
    buildingName,   // a person's name (the chapter's own people included)
    // Is somebody from the story standing where this shop's own staff member stands?
    staffHidden(type, bx, staffX) {
      for (const c of cast.values()) {
        if (c.mode === 'hidden' || !c.room || c.room.kind !== 'building' || c.body.inShop !== type) continue;
        if (bx !== undefined && Math.abs(c.room.bx - bx) > 2) continue;
        if (staffX === undefined || Math.abs(c.body.x - staffX) < 90) return true;
      }
      return false;
    },
    get active() { return active; },
    get frozen() { return active && Boolean((dlg && !dlg.radio) || card || fade || letter || credits); },
    onBoard: null,   // set by the game: puts you in a plane's cockpit
    get airportPass() { const st = main && main.steps[main.i]; return !(st && st.airportPass === false) && !(chapter() && chapter().airportPass === false); },
    get state() { return S; },
    get chapterIndex() { return S ? S.ch : 0; },
    // For testing: jump to a chapter, or finish the current step.
    debug: {
      skip() { if (main && !main.done && !main.wait && !(main.data && main.data.complete)) { if (!main.entered) enterStep(main); completeStep(main); } },
      skipSide() { const t = sides[0]; if (t && !t.done && !t.wait) { if (!t.entered) enterStep(t); completeStep(t); } },
      chapter(n) { if (!S) return; beginChapter(clamp(n - 1, 0, chapters().length - 1), false); },
      // Finish whatever is on the screen right now: cards, fades, letters, conversations (first answer).
      flush() {
        let guard = 0;
        while ((dlg || card || fade || letter || credits) && guard++ < 2000) {
          if (card) closeCard();
          else if (letter) closeLetter();
          else if (credits) endCredits();
          else if (fade) { const f = fade; fade = null; ui.fade.hidden = true; if (f.middle && !f.did) f.middle(); if (f.done) f.done(); }
          else if (dlg) { if (dlg.choices) choose(0); else { dlg.wait = 0; next(); } }
        }
      },
      tp: spec => teleport(spec),
      get me() { return me; },
      plane: tag => lendPlane({ tag }),
      drive: id => { const car = Cars.spawnAt(id || 'corolla', me.x + 60, true); if (car) Cars.enter(me, car); return Boolean(car); },
      trouble: () => { if (!trouble) startTrouble(1); return Boolean(trouble); },
      get troubleState() { return trouble ? { out: trouble.out, car: Boolean(trouble.car), foes: NPCs.people.filter(n => n.storyTag === trouble.tag && n.mood !== 'out').length } : null; },
      where,
      state: () => ({ ch: S && S.ch, step: main && main.i, type: main && main.steps[main.i] && main.steps[main.i].type, entered: Boolean(main && main.entered), wait: main && main.wait, done: Boolean(main && main.done), sides: sides.map(t => t.side.id + ':' + t.i), cast: [...cast.keys()].join(','), postgame: Boolean(S && S.postgame) }),
      get main() { return main; }, get sides() { return sides; }, get cast() { return cast; },
    },
  };
})();
