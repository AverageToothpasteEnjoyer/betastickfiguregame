// Your hotbar: five slots along the bottom. Things bought in the shops go into a
// slot (one kind per slot, up to nine of each). Press 1-5, click or scroll to pick a
// slot, then hold the right mouse button (or press and hold the slot on a touch screen) to use it.
const Inventory = (() => {
  const SLOTS = 5;
  const STACK = 9;
  const PICS = {"pistol":"<svg viewBox=\"0 0 32 32\" width=\"38\" height=\"38\" stroke=\"#15151a\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M4 10h21v6H15l-1.5 9H8l1.5-9H4z\" fill=\"#4b5563\"/><path d=\"M25 11h3\"/></svg>","shotgun":"<svg viewBox=\"0 0 32 32\" width=\"38\" height=\"38\" stroke=\"#15151a\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M2 21l5-4h4l3-2h15v4H14l-2 3H2z\" fill=\"#8b5a2b\"/><path d=\"M14 15h15\" stroke=\"#374151\" stroke-width=\"3.2\"/></svg>","smg":"<svg viewBox=\"0 0 32 32\" width=\"38\" height=\"38\" stroke=\"#15151a\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M3 12h22v5H17v8h-4v-8H9l-3 5H3z\" fill=\"#374151\"/><path d=\"M25 13h5\"/></svg>","rifle":"<svg viewBox=\"0 0 32 32\" width=\"38\" height=\"38\" stroke=\"#15151a\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M1 20l5-5h6l2-2h16v3H14l-2 3H8l-2 4H1z\" fill=\"#6b4423\"/><path d=\"M13 13h18\" stroke=\"#374151\" stroke-width=\"3\"/><path d=\"M18 11h5\"/></svg>","ak47":"<svg viewBox=\"0 0 32 32\" width=\"38\" height=\"38\" stroke=\"#15151a\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M1 18l6-4h15v4h-8l-2 2H8l-4 3H1z\" fill=\"#8b5a2b\"/><path d=\"M17 18c0 5 2 8 6 10l3-3c-3-2-4-4-4-7z\" fill=\"#374151\"/><path d=\"M22 15h9M28 15v-3\"/></svg>","rpg":"<svg viewBox=\"0 0 32 32\" width=\"38\" height=\"38\" stroke=\"#15151a\" stroke-width=\"2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M2 14h20v6H2z\" fill=\"#4d7c0f\"/><path d=\"M22 13l4-2 5 6-5 6-4-2z\" fill=\"#b91c1c\"/><path d=\"M9 20l-2 7h4l2-7M17 20v5\" fill=\"#6b4423\"/></svg>","water":"<svg viewBox=\"0 0 32 32\" width=\"38\" height=\"38\" stroke=\"#15151a\" stroke-width=\"2.2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M13 3h6v4l2 3v17a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2V10l2-3z\" fill=\"#bfe6ff\"/><path d=\"M11 17h10v10a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2z\" fill=\"#4aa8e8\"/><rect x=\"12.5\" y=\"1.5\" width=\"7\" height=\"3\" rx=\"1\" fill=\"#fff\"/><path d=\"M11 12h10\" fill=\"none\"/></svg>","soda":"<svg viewBox=\"0 0 32 32\" width=\"38\" height=\"38\" stroke=\"#15151a\" stroke-width=\"2.2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M9 7h14l-1 20a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2z\" fill=\"#e5383b\"/><path d=\"M9.6 14h12.8l-.3 7H9.9z\" fill=\"#fff\" stroke=\"none\"/><ellipse cx=\"16\" cy=\"7\" rx=\"7\" ry=\"2\" fill=\"#d9d9d9\"/><path d=\"M19 4l3-2\" fill=\"none\"/></svg>","burger":"<svg viewBox=\"0 0 32 32\" width=\"38\" height=\"38\" stroke=\"#15151a\" stroke-width=\"2.2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M5 14C5 7 10 4 16 4s11 3 11 10z\" fill=\"#f2a541\"/><path d=\"M4 17c3 2 5-2 8 0s5-2 8 0 5-2 8 0v1H4z\" fill=\"#58b947\"/><rect x=\"4\" y=\"18\" width=\"24\" height=\"3.5\" rx=\"1.5\" fill=\"#7a3b1c\"/><path d=\"M5 22h22v1a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z\" fill=\"#f2a541\"/><path d=\"M11 8h.1M16 7h.1M21 8h.1\" stroke-width=\"2.4\" fill=\"none\"/></svg>","pizza":"<svg viewBox=\"0 0 32 32\" width=\"38\" height=\"38\" stroke=\"#15151a\" stroke-width=\"2.2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M16 29L4 8c8-5 16-5 24 0z\" fill=\"#ffd166\"/><path d=\"M4 8c8-5 16-5 24 0\" fill=\"none\" stroke-width=\"4\" stroke=\"#d98b3a\"/><circle cx=\"12\" cy=\"12\" r=\"2.2\" fill=\"#d62828\"/><circle cx=\"19\" cy=\"13\" r=\"2.2\" fill=\"#d62828\"/><circle cx=\"15.5\" cy=\"19\" r=\"2.2\" fill=\"#d62828\"/></svg>","medkit":"<svg viewBox=\"0 0 32 32\" width=\"38\" height=\"38\" stroke=\"#15151a\" stroke-width=\"2.2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M12 8V6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2\" fill=\"none\"/><rect x=\"3\" y=\"8\" width=\"26\" height=\"20\" rx=\"3.5\" fill=\"#fff\"/><path d=\"M13 12h6v4h4v6h-4v4h-6v-4H9v-6h4z\" fill=\"#e5383b\" transform=\"translate(0 -2) scale(1 .95)\"/></svg>","energy":"<svg viewBox=\"0 0 32 32\" width=\"38\" height=\"38\" stroke=\"#15151a\" stroke-width=\"2.2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M10 6h12v21a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2z\" fill=\"#7ad63a\"/><rect x=\"10\" y=\"3.5\" width=\"12\" height=\"3.5\" rx=\"1\" fill=\"#d9d9d9\"/><path d=\"M18 9l-5.5 9h4l-1.5 8 6.5-10.5h-4.2z\" fill=\"#ffe14a\"/></svg>","armor":"<svg viewBox=\"0 0 32 32\" width=\"38\" height=\"38\" stroke=\"#15151a\" stroke-width=\"2.2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M16 3l11 4v8c0 7-5 11-11 14C10 26 5 22 5 15V7z\" fill=\"#5b7fa6\"/><path d=\"M16 3v26\" fill=\"none\" stroke-width=\"1.6\"/><path d=\"M5 12h22\" fill=\"none\" stroke-width=\"1.6\"/><path d=\"M16 9l2 4h4l-3.2 2.6 1.2 4-4-2.4-4 2.4 1.2-4L10 13h4z\" fill=\"#ffd93b\" stroke-width=\"1.6\"/></svg>","knuckles":"<svg viewBox=\"0 0 32 32\" width=\"38\" height=\"38\" stroke=\"#15151a\" stroke-width=\"2.2\" stroke-linejoin=\"round\" stroke-linecap=\"round\"><path d=\"M5 14c0-3 2-4 4-4h14c3 0 4 2 4 5v3c0 4-3 6-6 6H11c-3 0-6-2-6-5z\" fill=\"#aeb4bd\"/><circle cx=\"10\" cy=\"13\" r=\"2.6\" fill=\"#7b8490\"/><circle cx=\"16\" cy=\"13\" r=\"2.6\" fill=\"#7b8490\"/><circle cx=\"22\" cy=\"13\" r=\"2.6\" fill=\"#7b8490\"/><path d=\"M9 20h14\" fill=\"none\"/></svg>"};

  let slots = Array.from({ length: SLOTS }, () => null);   // { id, n } or null
  let chosen = 0;
  let bar = null, tip = null, tipTimer = 0;
  let cells = [];

  // The same drawings as pictures, for the goods on the shop shelves.
  const images = {};
  function image(id) {
    if (!images[id] && PICS[id]) {
      images[id] = new Image();
      images[id].src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(PICS[id].replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
    }
    const img = images[id];
    return img && img.complete && img.naturalWidth ? img : null;
  }

  function build() {
    bar = document.getElementById('hotbar');
    if (!bar || cells.length) return;
    tip = Object.assign(document.createElement('div'), { className: 'tip' });
    bar.append(tip);
    for (let i = 0; i < SLOTS; i++) {
      const cell = document.createElement('button');
      cell.className = 'slot empty';
      cell.innerHTML = '<span class="num"></span><span class="pic"></span><span class="qty"></span><i class="fill"></i>';
      cell.children[0].textContent = i + 1;
      cell.onclick = () => pick(i);
      cell.onmousedown = e => e.preventDefault();   // keep the game's keys working
      cell.onpointerdown = e => { if (e.pointerType !== 'mouse') { pick(i); startHold(); } };
      cell.onpointerup = cell.onpointercancel = cell.onpointerleave = e => { if (e.pointerType !== 'mouse') stopHold(); };
      bar.append(cell);
      cells.push(cell);
    }
    render();
  }

  function render() {
    cells.forEach((cell, i) => {
      const s = slots[i];
      cell.classList.toggle('empty', !s);
      cell.classList.toggle('on', i === chosen);
      cell.children[1].innerHTML = s ? PICS[s.id] || '' : '';
      cell.children[2].textContent = s && s.n > 1 ? s.n : '';
      cell.title = s ? Shop.itemById(s.id).name + ': ' + Shop.itemById(s.id).note + '. Hold right click to use' : 'Empty slot';
    });
  }

  function say(text) {
    if (!tip) return;
    tip.textContent = Device.text(text);
    tip.classList.add('show');
    clearTimeout(tipTimer);
    tipTimer = setTimeout(() => tip.classList.remove('show'), 1800);
  }

  function flash(i) {
    const cell = cells[i];
    if (!cell) return;
    cell.classList.remove('pop');
    void cell.offsetWidth;
    cell.classList.add('pop');
  }

  const roomFor = id => slots.some(s => s && s.id === id && s.n < STACK) || slots.some(s => !s);

  function add(id) {
    let i = slots.findIndex(s => s && s.id === id && s.n < STACK);
    if (i < 0) i = slots.findIndex(s => !s);
    if (i < 0) return false;
    if (slots[i]) slots[i].n++; else slots[i] = { id, n: 1 };
    render();
    flash(i);
    return true;
  }

  function use(i) {
    const s = slots[i];
    if (!s) return;
    const item = Shop.itemById(s.id);
    if (/^(water|soda|burger|pizza|medkit)$/.test(s.id) && NPCs.health >= 100) { say('You are already at full health'); return; }
    if (item.gun) { say(item.name + ': click to shoot'); return; }
    item.apply();
    say('Used ' + item.name);
    if (--s.n <= 0) slots[i] = null;
    render();
    flash(i);
  }

  // Pick a slot, and say what is in it.
  function pick(i) {
    stopHold();
    chosen = i;
    render();
    const s = slots[i];
    say(s ? `${Shop.itemById(s.id).name}: ${Shop.itemById(s.id).note}${Shop.itemById(s.id).gun ? '' : '. Hold right click to use'}` : 'Empty slot');
  }

  // Hold to use: a ring fills in the slot, and the item is used when it is full.
  const HOLD = 700;
  let holdFrom = 0, holdTimer = 0, holdSlot = -1;
  function startHold() {
    if (holdTimer || !slots[chosen]) return false;
    holdSlot = chosen;
    holdFrom = performance.now();
    holdTimer = setInterval(() => {
      const f = Math.min(1, (performance.now() - holdFrom) / HOLD);
      if (cells[holdSlot]) cells[holdSlot].style.setProperty('--hold', f);
      if (f >= 1) { const i = holdSlot; stopHold(); use(i); }
    }, 30);
    return true;
  }
  function stopHold() {
    clearInterval(holdTimer);
    holdTimer = 0;
    if (cells[holdSlot]) cells[holdSlot].style.setProperty('--hold', 0);
    holdSlot = -1;
  }

  addEventListener('mousedown', e => { if (e.button === 2 && Input.active && e.target.tagName === 'CANVAS') startHold(); });
  addEventListener('mouseup', e => { if (e.button === 2) stopHold(); });
  addEventListener('blur', stopHold);

  // Empty the hotbar and hand back what was in it: [{ id, n }].
  function drain() {
    const all = slots.filter(Boolean).map(s => ({ id: s.id, n: s.n }));
    slots = Array.from({ length: SLOTS }, () => null);
    render();
    return all;
  }

  function reset() {
    slots = Array.from({ length: SLOTS }, () => null);
    chosen = 0;
    build();
    render();
  }

  addEventListener('keydown', e => {
    if (!Input.active || e.repeat || e.ctrlKey || e.metaKey || e.altKey || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return;
    const m = /^Digit([1-5])$/.exec(e.code);
    if (m) pick(+m[1] - 1);
  });
  addEventListener('wheel', e => {
    if (!Input.active || !e.target || e.target.tagName !== 'CANVAS') return;
    chosen = (chosen + (e.deltaY > 0 ? 1 : SLOTS - 1)) % SLOTS;
    render();
  }, { passive: true });
  document.addEventListener('DOMContentLoaded', build);

  return { wantsRight: () => Boolean(slots[chosen]) && !Guns.SPECS[slots[chosen].id], has: id => slots.some(s => s && s.id === id), heldGun: () => (slots[chosen] && Guns.SPECS[slots[chosen].id] ? slots[chosen].id : null), pic: id => PICS[id] || '', image, add, use, roomFor, reset, drain, say, get items() { const o = {}; for (const s of slots) if (s) o[s.id] = (o[s.id] || 0) + s.n; return o; } };
})();
