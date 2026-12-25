// On-screen buttons for phones and tablets. Each one stands in for a key, so the game
// does not need to know whether you are touching or typing.
const TouchPad = (() => {
  const $ = id => document.getElementById(id);
  // [key, label, the keyboard letter the game's hints mention]
  const LAYOUTS = {
    foot: {
      left: [['KeyA', '◀'], ['KeyD', '▶'], ['KeyS', 'Duck']],
      right: [['run', 'Run'], ['KeyE', 'Talk', 'E'], ['KeyJ', 'Car', 'J'], ['KeyG', 'Door', 'G'], ['KeyF', 'Block', 'F'], ['KeyK', 'Kick'], ['KeyX', 'Punch', 'X'], ['KeyW', 'Jump']],
    },
    car: {
      left: [['KeyA', '◀'], ['KeyD', '▶']],
      right: [['KeyJ', 'Get out', 'J'], ['KeyW', 'Brake']],
    },
    bike: {
      left: [['KeyA', '◀'], ['KeyD', '▶']],
      right: [['KeyJ', 'Get out', 'J'], ['KeyS', 'Trick', 'S'], ['KeyQ', 'Wheelie', 'Q'], ['KeyW', 'Brake']],
    },
    plane: {
      left: [['ArrowLeft', 'Nose up'], ['ArrowRight', 'Nose down']],
      right: [['KeyG', 'Wheels', 'G'], ['ShiftLeft', 'Power +'], ['KeyF', 'Turn', 'F'], ['KeyJ', 'Get out', 'J'], ['Space', 'Power −']],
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
  }

  function button([code, label, letter]) {
    const el = document.createElement('button');
    el.type = 'button';
    el.dataset.code = code;
    el.textContent = label;
    if (letter) el.append(Object.assign(document.createElement('small'), { textContent: letter }));
    if (code === 'run') el.setAttribute('aria-pressed', running);
    const up = () => {
      if (!held.delete(code)) return;
      Input.release(code);
      el.classList.remove('down');
    };
    el.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (code === 'run') {
        running = !running;
        el.setAttribute('aria-pressed', running);
        if (!running) Input.release('ShiftLeft');
        return;
      }
      try { el.setPointerCapture(e.pointerId); } catch { /* the finger has already gone */ }
      held.add(code);
      Input.press(code);
      el.classList.add('down');
    });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(end, up);
    return el;
  }

  // Keep the buttons matched to what you are doing.
  function refresh() {
    const playing = !$('hud').hidden && $('pause').hidden;
    const next = !playing ? null : Cars.driving ? (Cars.driving.model.bike ? 'bike' : 'car') : !$('flight').hidden ? 'plane' : 'foot';
    if (next !== mode) {
      releaseAll();
      mode = next;
      for (const side of ['left', 'right']) $('touch-' + side).replaceChildren(...(mode ? LAYOUTS[mode][side].map(button) : []));
      $('touch').dataset.mode = mode || '';
      $('touch').hidden = !mode;
    }
    if (mode === 'foot' && running) Input.press('ShiftLeft');   // again after a pause or chat
  }

  function enable() {
    if (on) return;
    on = true;
    document.body.classList.add('touch');
    $('chat-open').textContent = 'Tap to chat';
    refresh();
    setInterval(refresh, 100);
  }

  function init() {
    if (matchMedia('(pointer: coarse)').matches) enable();
    else addEventListener('touchstart', enable, { once: true });   // a laptop with a touch screen
    addEventListener('blur', releaseAll);
  }

  return { init, enable };
})();
