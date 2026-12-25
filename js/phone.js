// Your phone. A round button in the bottom right corner (or press P) opens it; the game keeps
// running while you scroll. This file is the phone itself: the screen, the home screen, the
// notifications, the battery and the money ledger. Each app lives in its own phone-*.js file and
// registers itself here with Phone.register().
const Phone = (() => {
  const KEY = 'kravix.phone';
  const apps = new Map();
  const handlers = {};
  let data = {};
  try { data = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { data = {}; }

  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* storage is full or off */ } };
  // Each app keeps what it wants to remember under its own name.
  const store = {
    get: (key, fallback) => (data[key] === undefined ? fallback : data[key]),
    set: (key, value) => { data[key] = value; save(); },
  };

  // Tiny DOM helper: h('div.card', { onclick }, 'text', child)
  function h(spec, props, ...kids) {
    const [tag, ...classes] = spec.split('.');
    const el = document.createElement(tag || 'div');
    if (classes.length) el.className = classes.join(' ');
    if (props && (props.nodeType || typeof props === 'string' || typeof props === 'number' || Array.isArray(props))) { kids.unshift(props); props = null; }
    for (const [k, v] of Object.entries(props || {})) {
      if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.startsWith('on')) el[k] = v;
      else if (k === 'text') el.textContent = v;
      else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat(3)) if (kid !== null && kid !== undefined && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    return el;
  }

  // The phone builds lists of lists, so replaceChildren is allowed to take arrays and blanks.
  const nativeReplace = Element.prototype.replaceChildren;
  Element.prototype.replaceChildren = function (...kids) {
    return nativeReplace.apply(this, kids.flat(3).filter(k => k !== null && k !== undefined && k !== false));
  };

  const WALLPAPERS = [
    ['Sunrise', 'linear-gradient(160deg, #ff9a5a 0%, #ff5e7e 45%, #5b3df5 100%)'],
    ['Ocean', 'linear-gradient(160deg, #38bdf8 0%, #2563eb 55%, #1e1b4b 100%)'],
    ['Meadow', 'linear-gradient(160deg, #bef264 0%, #22c55e 50%, #14532d 100%)'],
    ['Night', 'linear-gradient(160deg, #312e81 0%, #1e1b4b 50%, #020617 100%)'],
    ['Candy', 'linear-gradient(160deg, #f9a8d4 0%, #c084fc 50%, #6366f1 100%)'],
    ['Paper', 'linear-gradient(160deg, #fbf7ea 0%, #e8dcc0 100%)'],
  ];

  let open = false, current = null, running = null, unread = 0, tickClock = 0;
  let battery = 100, lowWarned = false;
  let money = null, ledger = [];
  let notes = [];            // everything that buzzed, newest first
  const unreadBy = {};
  let root, btn, badge, toast, panel, view, statusTime, statusBat, statusFill, toastTimer = 0, waypoint = null, pill;

  // ------------------------------------------------------------------ events between the game and the apps
  const on = (kind, fn) => { (handlers[kind] = handlers[kind] || []).push(fn); };
  const event = (kind, payload) => { for (const fn of handlers[kind] || []) { try { fn(payload); } catch (e) { console.warn('phone', kind, e); } } };

  // ------------------------------------------------------------------ notifications
  function notify(app, title, text) {
    if (store.get('mute', false)) return;
    notes.unshift({ app, title, text, at: Date.now() });
    notes.length = Math.min(notes.length, 40);
    if (!(open && current === app)) {
      unread++;
      unreadBy[app] = (unreadBy[app] || 0) + 1;
    }
    refreshBadges();
    if (!open && toast) {
      const meta = apps.get(app);
      toast.replaceChildren(h('b', { style: { background: meta ? meta.bg : '#444' } }, meta ? meta.icon : '!'), h('div', h('strong', title), h('span', text)));
      toast.dataset.app = app;
      toast.classList.add('show');
      btn.classList.add('buzz');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { toast.classList.remove('show'); btn.classList.remove('buzz'); }, 5000);
    }
    if (open && !current) renderHome();
  }

  function refreshBadges() {
    badge.textContent = unread > 9 ? '9+' : unread;
    badge.hidden = unread === 0;
  }

  // ------------------------------------------------------------------ money
  // Apps that spend or earn go through here, so the StickPay ledger knows what it was for.
  function addLedger(label, amount) {
    ledger.unshift({ label, amount, at: Date.now() });
    ledger.length = Math.min(ledger.length, 60);
    event('ledger', { label, amount });
  }
  function spend(amount, label) {
    if (!NPCs.spend(amount)) return false;
    money = NPCs.money;
    addLedger(label, -amount);
    return true;
  }
  function earn(amount, label) {
    NPCs.earn(amount);
    money = NPCs.money;
    addLedger(label, amount);
  }

  // ------------------------------------------------------------------ the screen
  const timeText = () => new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M/i, '');

  function build() {
    root = h('div', { id: 'phone-root' });
    btn = h('button', { id: 'phone-btn', title: 'Phone (P)', 'aria-label': 'Phone', onclick: () => toggle() });
    btn.innerHTML = '<svg viewBox="0 0 32 40" width="26" height="32" aria-hidden="true"><rect x="5" y="2" width="22" height="36" rx="5" fill="#f4f1e6" stroke="#15151a" stroke-width="3"/><rect x="9" y="7" width="14" height="22" rx="1.5" fill="#15151a"/><circle cx="16" cy="33.5" r="2" fill="#15151a"/></svg>';
    badge = h('i', { id: 'phone-badge', hidden: true });
    btn.append(badge);
    pill = h('button', { id: 'phone-pill', hidden: true, title: 'Your Maps waypoint', onclick: () => toggleTo('maps') });
    toast = h('div', { id: 'phone-toast', onclick: () => { const app = toast.dataset.app; toast.classList.remove('show'); openApp(app); } });
    statusTime = h('span', timeText());
    statusFill = h('i');
    statusBat = h('span.bat', h('b', statusFill), h('em', '100'));
    view = h('div.view');
    panel = h('div', { id: 'phone', hidden: true, role: 'dialog', 'aria-label': 'Phone' },
      h('div.shell',
        h('div.notch'),
        h('div.pscreen',
          h('div.status', statusTime, h('span.net', h('span.bars', h('i'), h('i'), h('i'), h('i')), ' StickTel'), statusBat),
          view,
          h('button.homebar', { title: 'Home', 'aria-label': 'Home', onclick: () => (current ? goHome() : null) }, h('i')))));
    root.append(pill, toast, panel, btn);
    document.body.append(root);
  }

  const toggleTo = id => { toggle(true); openApp(id); };

  function wallpaper() {
    const pick = Math.min(WALLPAPERS.length - 1, Math.max(0, store.get('wallpaper', 0)));
    return WALLPAPERS[pick][1];
  }

  function renderHome() {
    destroyApp();
    current = null;
    panel.classList.remove('in-app');
    const now = new Date();
    const date = now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
    const list = [...apps.values()];
    const dock = ['messages', 'news', 'sticktok', 'camera'].map(id => apps.get(id)).filter(Boolean);
    const tile = (app, label = true) => h('button.app', { onclick: () => openApp(app.id), title: app.name },
      h('b', { style: { background: app.bg } }, app.icon),
      label ? h('span', app.name) : null,
      unreadBy[app.id] ? h('i.dot', unreadBy[app.id] > 9 ? '9+' : unreadBy[app.id]) : null);
    view.replaceChildren(h('div.home' + (store.get('wallpaper', 0) === 5 ? '.paper' : ''), { style: { background: wallpaper() } },
      h('div.clock', h('strong', timeText()), h('span', date)),
      notes.length ? h('div.recent', notes.slice(0, 1).map(n => h('button', { onclick: () => openApp(n.app) },
        h('b', { style: { background: (apps.get(n.app) || {}).bg || '#444' } }, (apps.get(n.app) || {}).icon || '!'),
        h('div', h('strong', n.title), h('span', n.text))))) : null,
      h('div.grid', list.filter(a => !dock.includes(a)).map(a => tile(a))),
      h('div.dock', dock.map(a => tile(a, false)))));
  }

  function destroyApp() {
    if (running && running.destroy) { try { running.destroy(); } catch (e) { console.warn('phone app', e); } }
    running = null;
  }

  function openApp(id) {
    const app = apps.get(id);
    if (!app) return;
    if (!open) toggle(true);
    if (battery <= 0) { renderDead(); return; }
    destroyApp();
    current = id;
    unread = Math.max(0, unread - (unreadBy[id] || 0));
    unreadBy[id] = 0;
    refreshBadges();
    panel.classList.add('in-app');
    const screen = h('div.appscreen', { 'data-app': id });
    view.replaceChildren(screen);
    try { running = app.open(screen, api) || null; } catch (e) { console.warn('phone app', id, e); screen.textContent = 'This app crashed. Sorry!'; }
  }

  function goHome() { renderHome(); }

  function toggle(force) {
    const want = typeof force === 'boolean' ? force : !open;
    if (want === open) return;
    if (want && document.getElementById('hud').hidden) return;
    open = want;
    panel.hidden = !open;
    btn.classList.toggle('on', open);
    toast.classList.remove('show');
    btn.classList.remove('buzz');
    if (open) {
      if (battery <= 0) renderDead(); else if (current && apps.get(current)) openApp(current); else renderHome();
    } else {
      destroyApp();
      if (typeof Menu !== 'undefined' && !Menu.paused && !document.getElementById('hud').hidden) Input.setActive(true);
    }
  }

  function renderDead() {
    destroyApp();
    view.replaceChildren(h('div.dead', h('b', '🔋'), h('strong', 'Battery dead'), h('span', 'Close the phone for a bit and it will recharge.')));
  }

  // ------------------------------------------------------------------ every step
  function tick(dt, ctx) {
    if (!root) return;
    // The phone belongs to a game that is on screen.
    if (open && document.getElementById('hud').hidden) toggle(false);
    tickClock -= dt;
    if (tickClock <= 0) {
      tickClock = 1;
      statusTime.textContent = timeText();
      // Battery: drains while you use it, charges in your pocket (quickly in your house).
      const home = ctx.player && ctx.player.inHome;
      if (open) battery = Math.max(0, battery - 1 / 22);
      else battery = Math.min(100, battery + (home ? 1 : 0.35));
      statusFill.style.width = Math.round(battery) + '%';
      statusBat.lastChild.textContent = Math.round(battery);
      statusBat.classList.toggle('low', battery < 20);
      if (battery < 20 && !lowWarned) { lowWarned = true; if (open) say('Battery low'); }
      if (battery > 40) lowWarned = false;
      if (open && battery <= 0) renderDead();
      // Anything that changed your money without going through an app.
      if (money === null) money = NPCs.money;
      if (NPCs.money !== money) {
        const delta = NPCs.money - money;
        money = NPCs.money;
        addLedger(delta > 0 ? (ctx.player.inShop ? 'Refund' : 'Cash picked up') : ctx.player.inShop ? 'Shop' : 'Bought something', delta);
      }
      event('second', ctx);
    }
    event('tick', { dt, ...ctx });
    if (open && running && running.tick && battery > 0) running.tick(dt);
    if (waypoint && ctx.player) {
      const d = Math.round(Math.abs(waypoint.x - ctx.player.x));
      pill.hidden = open;
      pill.textContent = '📍 ' + (d >= 1000 ? (d / 1000).toFixed(1) + 'k' : d);
      if (d < 60) { notify('maps', 'You have arrived', waypoint.name); waypoint = null; pill.hidden = true; }
    } else pill.hidden = true;
  }

  // A short message at the bottom of the screen.
  function say(text) {
    const old = panel.querySelector('.snack');
    if (old) old.remove();
    const el = h('div.snack', text);
    panel.querySelector('.pscreen').append(el);
    setTimeout(() => el.remove(), 2200);
  }

  // Things the phone puts out in the world (like a delivery rider), drawn with the street.
  const drawWorld = (ctx, player) => event('draw', { ctx, player });

  function reset() {
    notes = [];
    ledger = [];
    unread = 0;
    for (const k of Object.keys(unreadBy)) delete unreadBy[k];
    money = null;
    waypoint = null;
    if (root) { refreshBadges(); if (open) toggle(false); pill.hidden = true; }
    event('reset');
  }

  function register(app) { apps.set(app.id, app); }

  function init() {
    build();
    addEventListener('keydown', e => {
      if (e.code === 'Escape' && open) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (current) goHome(); else toggle(false);
        return;
      }
      if (e.code === 'KeyP' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) {
        if (open || Input.active) { e.preventDefault(); toggle(); }
      }
    }, true);
    for (const el of [panel, btn, toast, pill]) el.addEventListener('mousedown', e => e.stopPropagation());
    // You can walk about with the phone open; only typing in a box takes the keys away from your figure.
    const typing = e => /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '');
    panel.addEventListener('focusin', e => { if (typing(e)) Input.setActive(false); });
    panel.addEventListener('focusout', e => { if (typing(e) && typeof Menu !== 'undefined' && !Menu.paused && !document.getElementById('hud').hidden) Input.setActive(true); });
    panel.addEventListener('wheel', e => e.stopPropagation(), { passive: true });
  }
  document.addEventListener('DOMContentLoaded', init);

  const api = {
    h, store, say, notify, spend, earn, on, event, WALLPAPERS,
    home: goHome, open: openApp,
    get money() { return NPCs.money; },
    get ledger() { return ledger; },
    get notes() { return notes; },
    get waypoint() { return waypoint; },
    get battery() { return battery; },
    setWaypoint(x, name) { waypoint = x === null ? null : { x, name }; pill.hidden = true; },
    refreshHome() { if (open && !current) renderHome(); },
  };

  Object.assign(api, { register, tick, reset, toggle, drawWorld });
  Object.defineProperties(api, { isOpen: { get: () => open }, apps: { get: () => [...apps.values()] } });
  return api;
})();
