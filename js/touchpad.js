// On-screen buttons for phones and tablets. Each one stands in for a key, so the game
// does not need to know whether you are touching or typing.
const TouchPad = (() => {
  const $ = id => document.getElementById(id);
  // [key, label, small print under it]
  const LAYOUTS = {
    foot: {
      left: [['KeyA', '◀'], ['KeyD', '▶'], ['KeyS', 'Duck']],
      right: [['run', 'Run'], ['KeyE', 'Talk'], ['KeyJ', 'Car/Fly'], ['KeyG', 'Door'], ['KeyF', 'Block'], ['KeyK', 'Kick'], ['KeyX', 'Use', 'punch'], ['KeyW', 'Jump']],
    },
    car: {
      left: [['KeyA', '◀'], ['KeyD', '▶']],
      right: [['KeyR', 'Manual'], ['KeyJ', 'Get out'], ['KeyW', 'Brake']],
    },
    manual: {
      left: [['KeyA', '◀'], ['KeyD', '▶']],
      right: [['KeyR', 'Auto'], ['ArrowUp', 'Gear ▲'], ['KeyJ', 'Get out'], ['KeyQ', 'Clutch'], ['ArrowDown', 'Gear ▼'], ['KeyW', 'Brake']],
    },
    bike: {
      left: [['KeyA', '◀'], ['KeyD', '▶']],
      right: [['KeyJ', 'Get out'], ['KeyS', 'Trick'], ['KeyQ', 'Wheelie'], ['KeyW', 'Brake']],
    },
    plane: {
      left: [['ArrowLeft', 'Nose up'], ['ArrowRight', 'Nose down']],
      right: [['KeyG', 'Wheels'], ['ShiftLeft', 'Power +'], ['KeyF', 'Turn'], ['KeyJ', 'Get out'], ['Space', 'Power −']],
    },
  };

  let on = false;
  let mode = null;       // which layout is showing
  let running = false;   // Run stays on until tapped again
  const held = new Set();

  function releaseAll() {
    for (const code of held) Input.release(code);
    held.clear();
    Input.release('ShiftLeft');
    for (const el of $('touch').querySelectorAll('.down')) el.classList.remove('down');
  }

  function press(el) {
    held.add(el.dataset.code);
    Input.press(el.dataset.code);
    el.classList.add('down');
    Device.buzz(8);
  }
  function lift(el) {
    if (!el || !held.delete(el.dataset.code)) return;
    Input.release(el.dataset.code);
    el.classList.remove('down');
  }

  function button([code, label, small]) {
    const el = document.createElement('button');
    el.type = 'button';
    el.dataset.code = code;
    el.textContent = label;
    if (small) el.append(Object.assign(document.createElement('small'), { textContent: small }));
    if (code === 'run') el.setAttribute('aria-pressed', running);
    let finger = null, under = null;   // the finger on this button, and the button it is over now
    el.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (code === 'run') {
        running = !running;
        el.setAttribute('aria-pressed', running);
        if (!running) Input.release('ShiftLeft');
        Device.buzz(8);
        return;
      }
      try { el.setPointerCapture(e.pointerId); } catch { /* the finger has already gone */ }
      finger = e.pointerId;
      under = el;
      press(el);
    });
    // Left side: slide your thumb from one arrow to the other without lifting it.
    el.addEventListener('pointermove', e => {
      if (e.pointerId !== finger || !el.closest('#touch-left')) return;
      const at = document.elementFromPoint(e.clientX, e.clientY);
      const over = at && at.closest('#touch-left button');
      if (!over || over === under) return;
      lift(under);
      under = over;
      press(over);
    });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(end, e => {
      if (e.pointerId !== finger) return;
      lift(under);
      finger = under = null;
    });
    return el;
  }

  // Keep the buttons matched to what you are doing.
  function refresh() {
    const phoneOpen = Phone.isOpen;
    document.body.classList.toggle('phone-open', phoneOpen);
    const playing = !$('hud').hidden && $('pause').hidden && !(Device.phone && phoneOpen);
    const car = Cars.driving;
    const next = !playing ? null : car ? (car.model.bike ? 'bike' : car.manual ? 'manual' : 'car') : !$('flight').hidden ? 'plane' : 'foot';
    if (next !== mode) {
      // Only swap the side that changes, so a thumb on the arrows stays down when you switch gearbox.
      for (const side of ['left', 'right']) {
        const want = next ? LAYOUTS[next][side] : [];
        const box = $('touch-' + side);
        if (box.dataset.layout === JSON.stringify(want)) continue;
        for (const el of box.children) lift(el);
        box.dataset.layout = JSON.stringify(want);
        box.replaceChildren(...want.map(button));
      }
      if (!next || next === 'plane') releaseAll();
      mode = next;
      $('touch').dataset.mode = mode || '';
      $('touch').hidden = !mode;
    }
    if (mode === 'foot' && running) Input.press('ShiftLeft');   // again after a pause or chat
  }

  function enable() {
    if (on) return;
    on = true;
    Device.enableTouch();
    document.body.classList.add('touch');
    $('chat-open').textContent = 'Tap to chat';
    refresh();
    setInterval(refresh, 100);
  }

  function init() {
    if (Device.touch) enable();
    else addEventListener('touchstart', enable, { once: true });   // a laptop with a touch screen
    addEventListener('blur', releaseAll);
  }

  return { init, enable };
})();
